(function (root, factory) {
  const isNode = typeof module === 'object' && module.exports;
  const defs = isNode ? require('./defaults.js') : (root.DMX || {});
  const api = factory(defs);
  if (isNode) module.exports = api;
  else (root.DMX = root.DMX || {}).store = api;
})(globalThis, function (defs) {
  'use strict';
  const AREA = (defs && defs.AREA) || {};

  const SYNC_DEBOUNCE_MS = 800;
  const RETRY_MS = 60000;

  function createStore(env = {}) {
    const chromeRef = env.chrome !== undefined ? env.chrome : globalThis.chrome;
    const ls = env.localStorage !== undefined ? env.localStorage : globalThis.localStorage;
    const areaMap = env.AREA || AREA;
    const warn = env.warn || ((...args) => console.warn(...args));

    let pendingSync = {};
    let failedSync = {};
    let debounceTimer = 0;
    let retryTimer = 0;
    let warnedWrite = false;
    let invalidated = false;
    let invalidatedCb = null;

    const hasChromeStorage = () => !!(chromeRef && chromeRef.storage && chromeRef.storage.local && chromeRef.storage.sync);
    const areaOf = (k) => (areaMap[k] === 'sync' ? 'sync' : 'local');

    function isInvalidatedError(err) {
      return !!(err && String(err.message || err).includes('Extension context invalidated'));
    }

    function notifyInvalidated() {
      if (invalidated) return;
      invalidated = true;
      if (debounceTimer) { clearTimeout(debounceTimer); debounceTimer = 0; }
      if (retryTimer) { clearTimeout(retryTimer); retryTimer = 0; }
      if (typeof invalidatedCb === 'function') {
        try { invalidatedCb(); } catch (_) { /* ignore */ }
      }
    }

    function checkContext() {
      if (!hasChromeStorage()) return true;
      if (chromeRef.runtime && chromeRef.runtime.id === undefined) {
        notifyInvalidated();
        return false;
      }
      return true;
    }

    async function get(keys) {
      const list = Array.isArray(keys) ? keys : [keys];
      if (!hasChromeStorage()) {
        const out = {};
        for (const k of list) {
          try {
            const v = ls && ls.getItem('dmx:' + k);
            if (v != null) out[k] = JSON.parse(v);
          } catch (_) { /* ignore */ }
        }
        return out;
      }

      if (!checkContext()) {
        const out = {};
        for (const k of list) {
          if (k in pendingSync) out[k] = pendingSync[k];
          else if (k in failedSync) out[k] = failedSync[k];
        }
        return out;
      }

      const syncKeys = [];
      const localKeys = [];
      for (const k of list) {
        if (areaOf(k) === 'sync') syncKeys.push(k);
        else localKeys.push(k);
      }

      const [syncRes, localRes] = await Promise.all([
        syncKeys.length ? chromeRef.storage.sync.get(syncKeys).catch((err) => {
          if (isInvalidatedError(err)) notifyInvalidated();
          return {};
        }) : Promise.resolve({}),
        localKeys.length ? chromeRef.storage.local.get(localKeys).catch((err) => {
          if (isInvalidatedError(err)) notifyInvalidated();
          return {};
        }) : Promise.resolve({}),
      ]);

      const merged = Object.assign({}, localRes, syncRes);
      for (const k of syncKeys) {
        if (k in failedSync) merged[k] = failedSync[k];
        if (k in pendingSync) merged[k] = pendingSync[k];
      }
      return merged;
    }

    function scheduleRetry() {
      if (retryTimer || invalidated) return;
      retryTimer = setTimeout(() => {
        retryTimer = 0;
        const retryBatch = Object.assign({}, failedSync, pendingSync);
        if (!Object.keys(retryBatch).length) return;
        failedSync = {};
        pendingSync = retryBatch;
        flush();
      }, RETRY_MS);
    }

    async function flush() {
      if (debounceTimer) {
        clearTimeout(debounceTimer);
        debounceTimer = 0;
      }
      const keys = Object.keys(pendingSync);
      if (!keys.length) return;
      if (!hasChromeStorage() || !checkContext()) return;

      const batch = pendingSync;
      pendingSync = {};
      try {
        await chromeRef.storage.sync.set(batch);
        // Nếu ghi thành công thì xóa các khóa đã ghi khỏi failedSync
        for (const k of Object.keys(batch)) delete failedSync[k];
      } catch (err) {
        if (isInvalidatedError(err)) {
          notifyInvalidated();
          return;
        }
        Object.assign(failedSync, batch);
        if (!warnedWrite) {
          warnedWrite = true;
          warn('[DMX] Không thể đồng bộ cài đặt lên chrome.storage.sync:', err);
        }
        scheduleRetry();
      }
    }

    function set(obj) {
      if (!obj || typeof obj !== 'object') return Promise.resolve();
      if (!hasChromeStorage()) {
        for (const [k, v] of Object.entries(obj)) {
          try { if (ls) ls.setItem('dmx:' + k, JSON.stringify(v)); } catch (_) { /* ignore */ }
        }
        return Promise.resolve();
      }

      if (!checkContext()) {
        for (const [k, v] of Object.entries(obj)) {
          if (areaOf(k) === 'sync') pendingSync[k] = v;
        }
        return Promise.resolve();
      }

      const localPatch = {};
      let hasSync = false;
      for (const [k, v] of Object.entries(obj)) {
        if (areaOf(k) === 'sync') {
          pendingSync[k] = v;
          hasSync = true;
        } else {
          localPatch[k] = v;
        }
      }

      const ops = [];
      if (Object.keys(localPatch).length) {
        ops.push(
          chromeRef.storage.local.set(localPatch).catch((err) => {
            if (isInvalidatedError(err)) notifyInvalidated();
          })
        );
      }

      if (hasSync) {
        if (debounceTimer) clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => {
          debounceTimer = 0;
          flush();
        }, SYNC_DEBOUNCE_MS);
      }

      return Promise.all(ops).then(() => {});
    }

    async function migrate() {
      if (!hasChromeStorage() || !checkContext()) return false;
      try {
        const flag = await chromeRef.storage.local.get(['migratedSync']);
        if (flag && flag.migratedSync) return false;

        const syncKeys = Object.keys(areaMap).filter((k) => areaMap[k] === 'sync');
        const [localVals, syncVals] = await Promise.all([
          chromeRef.storage.local.get(syncKeys),
          chromeRef.storage.sync.get(syncKeys),
        ]);

        const toSync = {};
        for (const k of syncKeys) {
          if (localVals[k] !== undefined && syncVals[k] === undefined) {
            toSync[k] = localVals[k];
          }
        }
        if (Object.keys(toSync).length) {
          await chromeRef.storage.sync.set(toSync);
        }
        await chromeRef.storage.local.set({ migratedSync: 1 });
        return true;
      } catch (err) {
        if (isInvalidatedError(err)) notifyInvalidated();
        else if (!warnedWrite) {
          warnedWrite = true;
          warn('[DMX] Di chuyển cài đặt sang storage.sync thất bại:', err);
        }
        return false;
      }
    }

    function onInvalidated(fn) {
      invalidatedCb = fn;
      if (invalidated && typeof fn === 'function') {
        try { fn(); } catch (_) { /* ignore */ }
      }
    }

    async function getLocalAll() {
      if (!hasChromeStorage()) {
        const out = {};
        if (!ls) return out;
        for (let i = 0; i < ls.length; i++) {
          const rawKey = ls.key(i);
          if (!rawKey || !rawKey.startsWith('dmx:')) continue;
          const k = rawKey.slice(4);
          try {
            const v = ls.getItem(rawKey);
            if (v != null) out[k] = JSON.parse(v);
          } catch (_) { /* ignore */ }
        }
        return out;
      }
      if (!checkContext()) return {};
      try {
        return (await chromeRef.storage.local.get(null)) || {};
      } catch (err) {
        if (isInvalidatedError(err)) notifyInvalidated();
        return {};
      }
    }

    async function getByPrefix(prefix) {
      const all = await getLocalAll();
      const out = {};
      for (const [k, v] of Object.entries(all)) {
        if (k.startsWith(prefix)) out[k] = v;
      }
      return out;
    }

    async function remove(keys) {
      const list = Array.isArray(keys) ? keys : [keys];
      if (!list.length) return;
      if (!hasChromeStorage()) {
        for (const k of list) {
          try { if (ls) ls.removeItem('dmx:' + k); } catch (_) { /* ignore */ }
        }
        return;
      }
      if (!checkContext()) return;
      const localKeys = [];
      const syncKeys = [];
      for (const k of list) {
        if (areaOf(k) === 'sync') {
          syncKeys.push(k);
          delete pendingSync[k];
          delete failedSync[k];
        } else {
          localKeys.push(k);
        }
      }
      const ops = [];
      if (localKeys.length) {
        ops.push(chromeRef.storage.local.remove(localKeys).catch((err) => {
          if (isInvalidatedError(err)) notifyInvalidated();
        }));
      }
      if (syncKeys.length) {
        ops.push(chromeRef.storage.sync.remove(syncKeys).catch((err) => {
          if (isInvalidatedError(err)) notifyInvalidated();
        }));
      }
      await Promise.all(ops);
    }

    return { get, set, remove, getLocalAll, getByPrefix, flush, migrate, onInvalidated, areaOf };
  }

  const defaultStore = createStore();
  return Object.assign(defaultStore, { createStore, SYNC_DEBOUNCE_MS, RETRY_MS });
});
