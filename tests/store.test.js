const test = require('node:test');
const assert = require('node:assert/strict');
const { createStore, SYNC_DEBOUNCE_MS, RETRY_MS } = require('../shared/store.js');
const { AREA } = require('../shared/defaults.js');

function makeStorageArea(opts = {}) {
  const data = Object.assign({}, opts.initial);
  const calls = { get: 0, set: 0, batches: [] };
  let failNext = opts.failCount || 0;
  return {
    data,
    calls,
    async get(keys) {
      calls.get++;
      if (keys == null) return Object.assign({}, data);
      const list = Array.isArray(keys) ? keys : [keys];
      const out = {};
      for (const k of list) if (k in data) out[k] = data[k];
      return out;
    },
    async remove(keys) {
      const list = Array.isArray(keys) ? keys : [keys];
      for (const k of list) delete data[k];
    },
    async set(obj) {
      calls.set++;
      calls.batches.push(Object.assign({}, obj));
      if (failNext > 0) {
        failNext--;
        throw new Error('QUOTA_BYTES_PER_ITEM quota exceeded');
      }
      Object.assign(data, obj);
    },
  };
}

function makeChrome(opts = {}) {
  const local = makeStorageArea({ initial: opts.local });
  const sync = makeStorageArea({ initial: opts.sync, failCount: opts.syncFailCount });
  const runtime = { id: 'runtimeId' in opts ? opts.runtimeId : 'ext-id-1' };
  return { storage: { local, sync }, runtime };
}

test('routes sync and local keys to the right storage area', async () => {
  const chrome = makeChrome();
  const s = createStore({ chrome, AREA, warn: () => {} });

  await s.set({ theater: true, tocWidth: { md: 420 }, theme: 'dark', rate: 1.25 });
  assert.equal(chrome.storage.local.data.theater, true);
  assert.deepEqual(chrome.storage.local.data.tocWidth, { md: 420 });
  assert.equal('theme' in chrome.storage.local.data, false);
  assert.equal('rate' in chrome.storage.sync.data, false);

  await s.flush();
  assert.equal(chrome.storage.sync.data.theme, 'dark');
  assert.equal(chrome.storage.sync.data.rate, 1.25);

  const got = await s.get(['theater', 'theme', 'rate']);
  assert.deepEqual(got, { theater: true, theme: 'dark', rate: 1.25 });
});

test('debounces rapid sync writes and writes <= 2 times over 5s', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const chrome = makeChrome();
  const s = createStore({ chrome, AREA, warn: () => {} });

  // Mô phỏng giữ phím tăng tốc độ liên tục 5 giây (mỗi 400ms)
  for (let i = 1; i <= 12; i++) {
    s.set({ rate: 1 + i * 0.25 });
    t.mock.timers.tick(400);
  }
  t.mock.timers.tick(SYNC_DEBOUNCE_MS);
  await Promise.resolve();
  assert.ok(chrome.storage.sync.calls.set <= 2, `Expected <= 2 sync writes, got ${chrome.storage.sync.calls.set}`);
  assert.equal(chrome.storage.sync.data.rate, 4);
});

test('migrate copies missing sync keys from local without deleting local and is idempotent', async () => {
  const chrome = makeChrome({
    local: { theme: 'dark', palette: 'sepia', rate: 1.5, theater: true },
    sync: { palette: 'graphite' },
  });
  const s = createStore({ chrome, AREA, warn: () => {} });

  assert.equal(await s.migrate(), true);
  assert.equal(chrome.storage.local.data.migratedSync, 1);
  assert.equal(chrome.storage.sync.data.theme, 'dark');
  assert.equal(chrome.storage.sync.data.rate, 1.5);
  assert.equal(chrome.storage.sync.data.palette, 'graphite'); // không ghi đè sync đã có
  assert.equal('theater' in chrome.storage.sync.data, false);
  // Không xóa bản cũ ở local
  assert.equal(chrome.storage.local.data.theme, 'dark');
  assert.equal(chrome.storage.local.data.rate, 1.5);

  // Chạy lần 2 phải bỏ qua
  const setBefore = chrome.storage.sync.calls.set;
  assert.equal(await s.migrate(), false);
  assert.equal(chrome.storage.sync.calls.set, setBefore);
});

test('handles sync write error by keeping memory value, warning once, and retrying after 60s', async (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const warns = [];
  const chrome = makeChrome({ syncFailCount: 1 });
  const s = createStore({ chrome, AREA, warn: (...a) => warns.push(a) });

  s.set({ theme: 'dark' });
  await s.flush();
  assert.equal(warns.length, 1);
  assert.equal((await s.get(['theme'])).theme, 'dark');
  assert.equal('theme' in chrome.storage.sync.data, false);

  t.mock.timers.tick(RETRY_MS);
  await new Promise((r) => setImmediate(r));
  assert.equal(chrome.storage.sync.data.theme, 'dark');
});

test('notifies once when extension context is invalidated and does not throw', async () => {
  let called = 0;
  const chrome = makeChrome({ runtimeId: undefined });
  const s = createStore({ chrome, AREA, warn: () => {} });
  s.onInvalidated(() => called++);
  await s.set({ theme: 'dark' });
  await s.flush();
  assert.equal(called, 1);
  assert.equal((await s.get(['theme'])).theme, 'dark');
});

test('falls back to localStorage when chrome.storage is unavailable', async () => {
  const mem = new Map();
  const fakeLs = {
    getItem: (k) => (mem.has(k) ? mem.get(k) : null),
    setItem: (k, v) => mem.set(k, v),
    removeItem: (k) => mem.delete(k),
    key: (i) => Array.from(mem.keys())[i] || null,
    get length() { return mem.size; },
  };
  const s = createStore({ chrome: null, localStorage: fakeLs, AREA, warn: () => {} });
  await s.set({ theme: 'dark', theater: true, 'nb:1': { id: '1' } });
  assert.equal(mem.get('dmx:theme'), '"dark"');
  assert.deepEqual(await s.get(['theme', 'theater']), { theme: 'dark', theater: true });
  assert.deepEqual(await s.getByPrefix('nb:'), { 'nb:1': { id: '1' } });
  await s.remove(['nb:1']);
  assert.deepEqual(await s.getByPrefix('nb:'), {});
  assert.equal(await s.migrate(), false);
});

test('getLocalAll, getByPrefix, and remove work with chrome.storage', async () => {
  const chrome = makeChrome({
    local: { theater: true, 'nb:a': { id: 'a' }, 'nb:b': { id: 'b' }, 'bm:/l': [] },
    sync: { theme: 'dark' },
  });
  const s = createStore({ chrome, AREA, warn: () => {} });
  assert.deepEqual(await s.getByPrefix('nb:'), { 'nb:a': { id: 'a' }, 'nb:b': { id: 'b' } });
  const all = await s.getLocalAll();
  assert.equal(all.theater, true);
  assert.equal('nb:a' in all, true);
  await s.remove(['nb:a', 'theme']);
  assert.deepEqual(await s.getByPrefix('nb:'), { 'nb:b': { id: 'b' } });
  assert.equal('theme' in chrome.storage.sync.data, false);
});
