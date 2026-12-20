const test = require('node:test');
const assert = require('node:assert/strict');
const { MIN_SPAN, idle, fmt, press } = require('../lib/loop-state.js');

test('fmt formats seconds as m:ss and h:mm:ss', () => {
  assert.equal(fmt(0), '0:00');
  assert.equal(fmt(9.9), '0:09');
  assert.equal(fmt(65), '1:05');
  assert.equal(fmt(3599), '59:59');
  assert.equal(fmt(3600), '1:00:00');
  assert.equal(fmt(3665.8), '1:01:05');
  assert.equal(fmt(-5), '0:00');
  assert.equal(fmt(NaN), '0:00');
  assert.equal(fmt(Infinity), '0:00');
});

test('press transitions idle -> a -> loop -> idle without mutating previous state', () => {
  const s0 = idle();
  const r1 = press(s0, 10.2);
  assert.deepEqual(s0, { phase: 'idle', a: null, b: null });
  assert.deepEqual(r1.state, { phase: 'a', a: 10.2, b: null });
  assert.equal(r1.msg, 'A = 0:10');

  const r2 = press(r1.state, 15.8);
  assert.deepEqual(r1.state, { phase: 'a', a: 10.2, b: null });
  assert.deepEqual(r2.state, { phase: 'loop', a: 10.2, b: 15.8 });
  assert.equal(r2.msg, 'Lặp 0:10 – 0:15');

  const r3 = press(r2.state, 12);
  assert.deepEqual(r2.state, { phase: 'loop', a: 10.2, b: 15.8 });
  assert.deepEqual(r3.state, { phase: 'idle', a: null, b: null });
  assert.equal(r3.msg, 'Tắt lặp A–B');
});

test('press enforces minimum 0.5s span between A and B', () => {
  assert.equal(MIN_SPAN, 0.5);
  const { state: sA } = press(idle(), 10);

  for (const badB of [10, 10.49, 8]) {
    const res = press(sA, badB);
    assert.deepEqual(res.state, sA);
    assert.equal(res.msg, 'Điểm B phải sau A ít nhất 0,5 giây');
  }

  const exact = press(sA, 10.5);
  assert.deepEqual(exact.state, { phase: 'loop', a: 10, b: 10.5 });
  assert.equal(exact.msg, 'Lặp 0:10 – 0:10');
});

test('press handles invalid time safely', () => {
  const s0 = idle();
  const rNan = press(s0, NaN);
  assert.deepEqual(rNan.state, s0);
  assert.equal(rNan.msg, 'Video chưa sẵn sàng');

  const sA = press(s0, 12).state;
  const rNeg = press(sA, -1);
  assert.deepEqual(rNeg.state, sA);
  assert.equal(rNeg.msg, 'Video chưa sẵn sàng');
});
