const test = require('node:test');
const assert = require('node:assert/strict');
const { dayKey, shiftDay, add, streak, bestStreak, lastNDays, prune } = require('../lib/stats.js');

test('dayKey uses local calendar date and shiftDay crosses month/year boundaries', () => {
  assert.equal(dayKey(new Date(2026, 11, 21, 23, 59)), '2026-12-21');
  assert.equal(shiftDay('2026-01-01', -1), '2025-12-31');
  assert.equal(shiftDay('2026-02-28', 1), '2026-03-01');
});

test('streak keeps yesterday streak when today not yet met and resets on gaps', () => {
  let s = { v: 1, days: {} };
  add(s, '2026-12-18', 'a', 1800);
  add(s, '2026-12-19', 'a', 1900);
  add(s, '2026-12-20', 'a', 1800);
  add(s, '2026-12-21', 'a', 600); // chưa đạt hôm nay

  assert.equal(streak(s, '2026-12-21', 30), 3);
  add(s, '2026-12-21', 'a', 1200); // đủ 30 phút hôm nay
  assert.equal(streak(s, '2026-12-21', 30), 4);

  // Ngày trống làm đứt chuỗi
  add(s, '2026-12-16', 'a', 2000);
  assert.equal(streak(s, '2026-12-21', 30), 4);
  assert.equal(bestStreak(s, 30), 4);
});

test('lastNDays and prune handle ranges cleanly', () => {
  let s = { v: 1, days: {} };
  add(s, '2025-01-01', 'a', 600);
  add(s, '2026-12-20', 'v', 300);
  add(s, '2026-12-21', 'q', 5);
  add(s, '2026-12-21', 'w', 2);

  const days = lastNDays(s, '2026-12-21', 3);
  assert.equal(days.length, 3);
  assert.deepEqual(days[0], { day: '2026-12-19', a: 0, v: 0, q: 0, w: 0 });
  assert.equal(days[1].v, 300);
  assert.equal(days[2].q, 5);
  assert.equal(days[2].w, 2);

  prune(s, '2026-12-21', 400);
  assert.equal('2025-01-01' in s.days, false);
  assert.equal('2026-12-20' in s.days, true);
});
