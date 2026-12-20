(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else (root.DMX = root.DMX || {}).loopState = api;
})(globalThis, function () {
  'use strict';

  const MIN_SPAN = 0.5;

  function idle() {
    return { phase: 'idle', a: null, b: null };
  }

  function fmt(sec) {
    if (!Number.isFinite(sec) || sec < 0) return '0:00';
    const total = Math.floor(sec);
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;
    const ss = String(s).padStart(2, '0');
    if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${ss}`;
    return `${m}:${ss}`;
  }

  function press(state, t) {
    const cur = state && state.phase ? state : idle();
    if (!Number.isFinite(t) || t < 0) {
      return { state: cur, msg: 'Video chưa sẵn sàng' };
    }
    if (cur.phase === 'idle') {
      return { state: { phase: 'a', a: t, b: null }, msg: `A = ${fmt(t)}` };
    }
    if (cur.phase === 'a') {
      if (t >= cur.a + MIN_SPAN) {
        return {
          state: { phase: 'loop', a: cur.a, b: t },
          msg: `Lặp ${fmt(cur.a)} – ${fmt(t)}`,
        };
      }
      return { state: cur, msg: 'Điểm B phải sau A ít nhất 0,5 giây' };
    }
    return { state: idle(), msg: 'Tắt lặp A–B' };
  }

  return { MIN_SPAN, idle, fmt, press };
});
