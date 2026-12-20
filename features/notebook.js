/* Dungmori Study Plus — DMX-16: tự động lưu câu làm sai vào Sổ tay cục bộ */
(() => {
  'use strict';
  const DMX = (globalThis.DMX = globalThis.DMX || {});
  const hash = DMX.hash;
  const store = DMX.store;
  const MAX_ENTRIES = 2000;
  let ctx = null;
  let toastedThisSession = false;

  async function enforceCap() {
    const all = await store.getByPrefix('nb:');
    const keys = Object.keys(all);
    if (keys.length <= MAX_ENTRIES) return;
    const sorted = keys
      .map((k) => ({ k, e: all[k] || {} }))
      .sort((a, b) => {
        const am = a.e.mastered ? 0 : 1;
        const bm = b.e.mastered ? 0 : 1;
        if (am !== bm) return am - bm; // xóa mục đã thuộc cũ nhất trước
        return (a.e.lastAt || 0) - (b.e.lastAt || 0);
      });
    const drop = sorted.slice(0, keys.length - MAX_ENTRIES).map((x) => x.k);
    if (drop.length) await store.remove(drop);
  }

  async function recordWrong(ev) {
    if (!ctx || !ctx.S.notebookEnabled || !ev || ev.correct !== false) return;
    if (ctx.isMockTest && ctx.isMockTest()) return;

    const options = Array.isArray(ev.options) ? ev.options : [];
    const id = hash.cyrb53(`${ev.lessonKey}|${ev.question}|${options.join('|')}`);
    const key = 'nb:' + id;
    const now = Date.now();
    const got = await store.get([key]);
    const prev = got && got[key];

    const entry = prev && typeof prev === 'object'
      ? Object.assign({}, prev, {
        chosen: ev.chosen || '',
        answer: ev.answer || prev.answer || '',
        hasMedia: !!(ev.hasMedia || prev.hasMedia),
        wrongCount: (Number(prev.wrongCount) || 1) + 1,
        lastAt: now,
        mastered: false,
      })
      : {
        v: 1,
        id,
        type: ev.type || 'other',
        lessonKey: ev.lessonKey || '',
        lessonTitle: ev.lessonTitle || '',
        lessonUrl: ev.lessonUrl || '',
        question: ev.question || '',
        options,
        chosen: ev.chosen || '',
        answer: ev.answer || '',
        hasMedia: !!ev.hasMedia,
        wrongCount: 1,
        firstAt: now,
        lastAt: now,
        mastered: false,
      };

    await store.set({ [key]: entry });
    await enforceCap();
    if (!toastedThisSession) {
      toastedThisSession = true;
      ctx.toast('Đã lưu câu sai vào Sổ tay');
    }
  }

  (DMX.features = DMX.features || []).push({
    id: 'notebook',
    init(c) {
      ctx = c;
      c.on('quiz:graded', (ev) => {
        recordWrong(ev).catch((err) => console.warn('[DMX] notebook', err));
      });
    },
  });
})();
