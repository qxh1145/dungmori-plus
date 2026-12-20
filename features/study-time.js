/* Dungmori Study Plus — DMX-19: theo dõi thời gian học, chuỗi ngày và mục tiêu ngày */
(() => {
  'use strict';
  const DMX = (globalThis.DMX = globalThis.DMX || {});
  const statsLib = DMX.stats;
  const store = DMX.store;
  let ctx = null;
  let lastTick = Date.now();
  let lastInteraction = Date.now();
  let lastMoveMark = 0;
  let buf = { a: 0, v: 0, q: 0, w: 0 };
  let celebratedDay = '';
  let flushing = false;

  function markInteraction() {
    lastInteraction = Date.now();
  }

  function onMouseMove() {
    const now = Date.now();
    if (now - lastMoveMark >= 2000) {
      lastMoveMark = now;
      lastInteraction = now;
    }
  }

  function sample() {
    const now = Date.now();
    const delta = Math.min(Math.max(0, (now - lastTick) / 1000), 60);
    lastTick = now;
    if (!ctx || !ctx.S.statsEnabled || delta <= 0) return;

    const v = ctx.getVideo();
    const videoPlaying = !!(v && !v.paused && !v.ended && v.readyState >= 2);
    const videoAudible = videoPlaying && !v.muted && v.volume > 0;
    const activeFocus = document.visibilityState === 'visible' &&
      document.hasFocus() &&
      (now - lastInteraction <= 60000);

    if (activeFocus || videoAudible) buf.a += delta;
    if (videoPlaying) buf.v += delta;
  }

  async function flushStats() {
    if (!ctx || flushing) return;
    sample();
    const snap = {
      a: Math.round(buf.a),
      v: Math.round(buf.v),
      q: buf.q,
      w: buf.w,
    };
    if (!snap.a && !snap.v && !snap.q && !snap.w) return;
    buf = { a: buf.a - snap.a, v: buf.v - snap.v, q: 0, w: 0 };
    flushing = true;
    try {
      const today = statsLib.dayKey();
      const got = await store.get(['stats']);
      const cur = (got && got.stats && typeof got.stats === 'object') ? got.stats : { v: 1, days: {} };
      const goalMin = Math.max(1, Number(ctx.S.dailyGoal) || 30);
      const goalSec = goalMin * 60;
      const beforeA = Number((cur.days && cur.days[today] && cur.days[today].a) || 0);

      if (snap.a) statsLib.add(cur, today, 'a', snap.a);
      if (snap.v) statsLib.add(cur, today, 'v', snap.v);
      if (snap.q) statsLib.add(cur, today, 'q', snap.q);
      if (snap.w) statsLib.add(cur, today, 'w', snap.w);
      statsLib.prune(cur, today, 400);
      await store.set({ stats: cur });

      const afterA = Number((cur.days[today] && cur.days[today].a) || 0);
      if (beforeA < goalSec && afterA >= goalSec && celebratedDay !== today) {
        celebratedDay = today;
        ctx.toast(`Đã đạt mục tiêu hôm nay: ${goalMin} phút 🎉`);
      }
    } catch (err) {
      console.warn('[DMX] study-time', err);
    } finally {
      flushing = false;
    }
  }

  (DMX.features = DMX.features || []).push({
    id: 'study-time',
    init(c) {
      ctx = c;
      lastTick = Date.now();
      lastInteraction = Date.now();
      window.addEventListener('keydown', markInteraction, { passive: true });
      window.addEventListener('pointerdown', markInteraction, { passive: true });
      window.addEventListener('scroll', markInteraction, { passive: true });
      window.addEventListener('wheel', markInteraction, { passive: true });
      window.addEventListener('mousemove', onMouseMove, { passive: true });
      c.on('quiz:graded', (ev) => {
        if (!ctx.S.statsEnabled) return;
        buf.q += 1;
        if (ev && ev.correct === false) buf.w += 1;
      });
      setInterval(sample, 5000);
      setInterval(flushStats, 30000);
      window.addEventListener('pagehide', flushStats);
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden') flushStats();
      });
    },
  });
})();
