(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else (root.DMX = root.DMX || {}).pomo = api;
})(globalThis, function () {
  'use strict';

  function idle() {
    return { phase: 'idle', endsAt: 0, remain: 0, paused: false, alerted: 0 };
  }

  function start(now, workMin) {
    const mins = Math.max(1, Number(workMin) || 25);
    return { phase: 'work', endsAt: now + mins * 60000, remain: 0, paused: false, alerted: 0 };
  }

  function stop() {
    return idle();
  }

  function pause(state, now) {
    if (!state || state.phase === 'idle' || state.paused) return state || idle();
    const remain = Math.max(0, state.endsAt - now);
    return { phase: state.phase, endsAt: 0, remain, paused: true, alerted: state.alerted || 0 };
  }

  function resume(state, now) {
    if (!state || state.phase === 'idle' || !state.paused) return state || idle();
    return { phase: state.phase, endsAt: now + Math.max(0, state.remain), remain: 0, paused: false, alerted: state.alerted || 0 };
  }

  function remainingMs(state, now) {
    if (!state || state.phase === 'idle') return 0;
    if (state.paused) return Math.max(0, state.remain);
    return Math.max(0, state.endsAt - now);
  }

  function tick(state, now, cfg) {
    if (!state || state.phase === 'idle' || state.paused) {
      return { state: state || idle(), event: null, expiredAt: 0 };
    }
    if (now < state.endsAt) {
      return { state, event: null, expiredAt: 0 };
    }
    const expiredAt = state.endsAt;
    if (state.phase === 'work') {
      const breakMs = Math.max(1, Number(cfg && cfg.pomoBreak) || 5) * 60000;
      const nextEnds = expiredAt + breakMs;
      if (now < nextEnds) {
        return {
          state: { phase: 'break', endsAt: nextEnds, remain: 0, paused: false, alerted: state.alerted || 0 },
          event: 'workEnd',
          expiredAt,
        };
      }
      return { state: idle(), event: 'workEnd', expiredAt };
    }
    return { state: idle(), event: 'breakEnd', expiredAt };
  }

  function fmtMs(ms) {
    const totalSec = Math.max(0, Math.ceil(ms / 1000));
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    return `${m}:${String(s).padStart(2, '0')}`;
  }

  return { idle, start, pause, resume, stop, remainingMs, tick, fmtMs };
});
