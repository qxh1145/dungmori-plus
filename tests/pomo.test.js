const test = require('node:test');
const assert = require('node:assert/strict');
const { idle, start, pause, resume, stop, remainingMs, tick, fmtMs } = require('../lib/pomo.js');

test('start, pause, resume, stop manage remaining time accurately', () => {
  const s1 = start(1000, 25);
  assert.equal(s1.phase, 'work');
  assert.equal(remainingMs(s1, 1000), 25 * 60000);

  const s2 = pause(s1, 1000 + 60000);
  assert.equal(s2.paused, true);
  assert.equal(remainingMs(s2, 999999), 24 * 60000);

  const s3 = resume(s2, 500000);
  assert.equal(s3.paused, false);
  assert.equal(s3.endsAt, 500000 + 24 * 60000);

  assert.deepEqual(stop(), idle());
});

test('tick transitions work -> break -> idle and handles multi-minute lag', () => {
  const w = start(0, 1);
  const still = tick(w, 30000, { pomoBreak: 5 });
  assert.equal(still.event, null);
  assert.equal(still.state.phase, 'work');

  const toBreak = tick(w, 60000, { pomoBreak: 5 });
  assert.equal(toBreak.event, 'workEnd');
  assert.equal(toBreak.expiredAt, 60000);
  assert.equal(toBreak.state.phase, 'break');
  assert.equal(toBreak.state.endsAt, 6 * 60000);

  const toIdle = tick(toBreak.state, 6 * 60000, { pomoBreak: 5 });
  assert.equal(toIdle.event, 'breakEnd');
  assert.equal(toIdle.state.phase, 'idle');

  // Tab bị hãm lâu hơn cả phiên học + giờ nghỉ
  const lagged = tick(w, 10 * 60000, { pomoBreak: 5 });
  assert.equal(lagged.event, 'workEnd');
  assert.equal(lagged.state.phase, 'idle');
});

test('fmtMs rounds up seconds into m:ss', () => {
  assert.equal(fmtMs(0), '0:00');
  assert.equal(fmtMs(1), '0:01');
  assert.equal(fmtMs(61000), '1:01');
  assert.equal(fmtMs(25 * 60000), '25:00');
});
