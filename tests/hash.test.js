const test = require('node:test');
const assert = require('node:assert/strict');
const { cyrb53 } = require('../lib/hash.js');

test('cyrb53 is deterministic and returns hex string', () => {
  const a = cyrb53('hello');
  const b = cyrb53('hello');
  assert.equal(a, b);
  assert.match(a, /^[0-9a-f]+$/);
  assert.equal(cyrb53(''), cyrb53(''));
  assert.equal(a, '106f3a63cd7226');
});

test('cyrb53 differentiates distinct and Unicode inputs', () => {
  assert.notEqual(cyrb53('日本語'), cyrb53('にほんご'));
  assert.notEqual(cyrb53('abc'), cyrb53('abd'));
  assert.notEqual(cyrb53('hello', 0), cyrb53('hello', 1));
});
