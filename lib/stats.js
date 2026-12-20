(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else (root.DMX = root.DMX || {}).stats = api;
})(globalThis, function () {
  'use strict';

  function dayKey(date = new Date()) {
    const d = date instanceof Date ? date : new Date(date);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function shiftDay(dayStr, deltaDays) {
    const [y, m, d] = String(dayStr).split('-').map(Number);
    return dayKey(new Date(y, m - 1, d + deltaDays));
  }

  function ensureStats(stats) {
    if (!stats || typeof stats !== 'object') return { v: 1, days: {} };
    if (!stats.days || typeof stats.days !== 'object') return { v: 1, days: {} };
    return stats;
  }

  function add(stats, day, field, n) {
    const s = ensureStats(stats);
    const amt = Number(n) || 0;
    if (!s.days[day]) s.days[day] = { a: 0, v: 0, q: 0, w: 0 };
    s.days[day][field] = (Number(s.days[day][field]) || 0) + amt;
    return s;
  }

  function metGoal(entry, goalSec) {
    return !!entry && (Number(entry.a) || 0) >= goalSec;
  }

  function streak(stats, todayKey, goalMin) {
    const s = ensureStats(stats);
    const goalSec = Math.max(1, Number(goalMin) || 30) * 60;
    let cursor = metGoal(s.days[todayKey], goalSec) ? todayKey : shiftDay(todayKey, -1);
    let count = 0;
    while (metGoal(s.days[cursor], goalSec)) {
      count++;
      cursor = shiftDay(cursor, -1);
    }
    return count;
  }

  function bestStreak(stats, goalMin) {
    const s = ensureStats(stats);
    const goalSec = Math.max(1, Number(goalMin) || 30) * 60;
    const keys = Object.keys(s.days)
      .filter((k) => metGoal(s.days[k], goalSec))
      .sort();
    let best = 0;
    let cur = 0;
    let prev = null;
    for (const k of keys) {
      if (prev && shiftDay(prev, 1) === k) cur++;
      else cur = 1;
      if (cur > best) best = cur;
      prev = k;
    }
    return best;
  }

  function lastNDays(stats, todayKey, n) {
    const s = ensureStats(stats);
    const count = Math.max(1, Number(n) || 30);
    const out = [];
    for (let i = count - 1; i >= 0; i--) {
      const day = shiftDay(todayKey, -i);
      const d = s.days[day] || {};
      out.push({
        day,
        a: Number(d.a) || 0,
        v: Number(d.v) || 0,
        q: Number(d.q) || 0,
        w: Number(d.w) || 0,
      });
    }
    return out;
  }

  function prune(stats, todayKey, keepDays = 400) {
    const s = ensureStats(stats);
    const cutoff = shiftDay(todayKey, -(Math.max(1, keepDays) - 1));
    for (const k of Object.keys(s.days)) {
      if (k < cutoff) delete s.days[k];
    }
    return s;
  }

  return { dayKey, shiftDay, add, streak, bestStreak, lastNDays, prune };
});
