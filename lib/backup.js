(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else (root.DMX = root.DMX || {}).backup = api;
})(globalThis, function () {
  'use strict';

  const SCHEMA = 1;
  const isPlainObject = (v) => !!v && typeof v === 'object' && !Array.isArray(v);

  function sameSettingType(val, defVal) {
    if (isPlainObject(defVal)) return isPlainObject(val);
    if (Array.isArray(defVal)) return Array.isArray(val);
    if (typeof defVal === 'number') return typeof val === 'number' && Number.isFinite(val);
    return typeof val === typeof defVal;
  }

  function build(parts, meta = {}) {
    const out = {
      app: 'dungmori-plus',
      schema: SCHEMA,
      version: meta.version || '',
      exportedAt: meta.exportedAt || new Date().toISOString(),
    };
    const p = parts || {};
    if (p.settings !== undefined) out.settings = p.settings;
    if (p.local !== undefined) out.local = p.local;
    if (p.notebook !== undefined) out.notebook = p.notebook;
    if (p.bookmarks !== undefined) out.bookmarks = p.bookmarks;
    if (p.stats !== undefined) out.stats = p.stats;
    return out;
  }

  function validate(obj) {
    const errors = [];
    if (!isPlainObject(obj)) {
      errors.push('File không hợp lệ (không phải đối tượng JSON).');
      return errors;
    }
    if (obj.app !== 'dungmori-plus') {
      errors.push('File không thuộc Dungmori Study Plus.');
    }
    if (obj.schema !== SCHEMA) {
      errors.push('Phiên bản schema sao lưu không được hỗ trợ.');
    }
    if (obj.settings !== undefined && !isPlainObject(obj.settings)) {
      errors.push('Phần "settings" không hợp lệ.');
    }
    if (obj.local !== undefined && !isPlainObject(obj.local)) {
      errors.push('Phần "local" không hợp lệ.');
    }
    if (obj.notebook !== undefined && !isPlainObject(obj.notebook) && !Array.isArray(obj.notebook)) {
      errors.push('Phần "notebook" không hợp lệ.');
    }
    if (obj.bookmarks !== undefined && !isPlainObject(obj.bookmarks)) {
      errors.push('Phần "bookmarks" không hợp lệ.');
    }
    if (obj.stats !== undefined && (!isPlainObject(obj.stats) || (obj.stats.days !== undefined && !isPlainObject(obj.stats.days)))) {
      errors.push('Phần "stats" không hợp lệ.');
    }
    return errors;
  }

  function toNotebookMap(src) {
    const map = {};
    if (Array.isArray(src)) {
      for (const e of src) {
        if (isPlainObject(e) && e.id) map[String(e.id)] = e;
      }
    } else if (isPlainObject(src)) {
      for (const [k, e] of Object.entries(src)) {
        if (!isPlainObject(e)) continue;
        const id = e.id ? String(e.id) : k.replace(/^nb:/, '');
        if (id) map[id] = Object.assign({}, e, { id });
      }
    }
    return map;
  }

  function merge(current, incoming, selectedParts, defaults) {
    const cur = current || {};
    const inc = incoming || {};
    const sel = selectedParts || {
      settings: true,
      notebook: true,
      bookmarks: true,
      stats: true,
    };
    const defs = defaults || {};
    const data = {};
    const summary = {
      settingsCount: 0,
      ignoredSettings: [],
      notebook: { added: 0, updated: 0, total: 0 },
      bookmarks: { added: 0, total: 0 },
      stats: { days: 0 },
    };

    if (sel.settings && (isPlainObject(inc.settings) || isPlainObject(inc.local))) {
      const mergedSettings = Object.assign({}, isPlainObject(cur.settings) ? cur.settings : {});
      const sources = [];
      if (isPlainObject(inc.settings)) sources.push(inc.settings);
      if (isPlainObject(inc.local)) sources.push(inc.local);
      for (const src of sources) {
        for (const [k, v] of Object.entries(src)) {
          if (!(k in defs) || !sameSettingType(v, defs[k])) {
            summary.ignoredSettings.push(k);
            continue;
          }
          mergedSettings[k] = v;
          summary.settingsCount++;
        }
      }
      data.settings = mergedSettings;
    }

    if (sel.notebook && (inc.notebook !== undefined)) {
      const curMap = toNotebookMap(cur.notebook);
      const incMap = toNotebookMap(inc.notebook);
      const outMap = Object.assign({}, curMap);
      for (const [id, item] of Object.entries(incMap)) {
        if (!outMap[id]) {
          outMap[id] = Object.assign({}, item, { id });
          summary.notebook.added++;
        } else {
          const prev = outMap[id];
          const prevLast = Number(prev.lastAt) || 0;
          const incLast = Number(item.lastAt) || 0;
          const prevFirst = Number(prev.firstAt) || 0;
          const incFirst = Number(item.firstAt) || 0;
          const firstAt = prevFirst && incFirst ? Math.min(prevFirst, incFirst) : (prevFirst || incFirst);
          const lastAt = Math.max(prevLast, incLast);
          const wrongCount = Math.max(Number(prev.wrongCount) || 1, Number(item.wrongCount) || 1);
          const mastered = incLast >= prevLast ? !!item.mastered : !!prev.mastered;
          const chosen = incLast >= prevLast ? (item.chosen || prev.chosen || '') : (prev.chosen || item.chosen || '');
          const merged = Object.assign({}, prev, item, {
            id,
            firstAt,
            lastAt,
            wrongCount,
            mastered,
            chosen,
          });
          outMap[id] = merged;
          summary.notebook.updated++;
        }
      }
      summary.notebook.total = Object.keys(outMap).length;
      data.notebook = outMap;
    }

    if (sel.bookmarks && isPlainObject(inc.bookmarks)) {
      const curBm = isPlainObject(cur.bookmarks) ? cur.bookmarks : {};
      const outBm = {};
      for (const [lessonKey, arr] of Object.entries(curBm)) {
        if (Array.isArray(arr)) outBm[lessonKey] = arr.map((x) => Object.assign({}, x));
      }
      for (const [lessonKey, arr] of Object.entries(inc.bookmarks)) {
        if (!Array.isArray(arr)) continue;
        const list = outBm[lessonKey] ? outBm[lessonKey].slice() : [];
        for (const item of arr) {
          if (!isPlainObject(item) || !Number.isFinite(Number(item.t))) continue;
          const t = Number(item.t);
          const dupIdx = list.findIndex((existing) => Math.abs(Number(existing.t) - t) < 1);
          if (dupIdx === -1) {
            list.push(Object.assign({}, item, { t }));
            summary.bookmarks.added++;
          } else {
            const ex = list[dupIdx];
            const pickInc = (Number(item.at) || 0) > (Number(ex.at) || 0) ||
              (!ex.note && !!item.note);
            if (pickInc) list[dupIdx] = Object.assign({}, ex, item, { t });
          }
        }
        list.sort((a, b) => Number(a.t) - Number(b.t));
        outBm[lessonKey] = list;
      }
      for (const list of Object.values(outBm)) summary.bookmarks.total += list.length;
      data.bookmarks = outBm;
    }

    if (sel.stats && isPlainObject(inc.stats)) {
      const curDays = isPlainObject(cur.stats && cur.stats.days) ? cur.stats.days : {};
      const incDays = isPlainObject(inc.stats.days) ? inc.stats.days : {};
      const outDays = {};
      for (const [day, val] of Object.entries(curDays)) {
        if (isPlainObject(val)) outDays[day] = { a: Number(val.a) || 0, v: Number(val.v) || 0, q: Number(val.q) || 0, w: Number(val.w) || 0 };
      }
      for (const [day, val] of Object.entries(incDays)) {
        if (!isPlainObject(val)) continue;
        const prev = outDays[day] || { a: 0, v: 0, q: 0, w: 0 };
        outDays[day] = {
          a: Math.max(prev.a, Number(val.a) || 0),
          v: Math.max(prev.v, Number(val.v) || 0),
          q: Math.max(prev.q, Number(val.q) || 0),
          w: Math.max(prev.w, Number(val.w) || 0),
        };
      }
      summary.stats.days = Object.keys(outDays).length;
      data.stats = { v: 1, days: outDays };
    }

    return { data, summary };
  }

  return { SCHEMA, build, validate, merge };
});
