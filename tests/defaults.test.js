const test = require('node:test');
const assert = require('node:assert/strict');
const { DEFAULTS } = require('../shared/defaults.js');

test('DEFAULTS is frozen and contains the 12 core settings', () => {
  assert.equal(Object.isFrozen(DEFAULTS), true);
  assert.deepEqual(Object.keys(DEFAULTS).sort(), [
    'chapterLayout',
    'hints',
    'palette',
    'quizKeys',
    'rate',
    'theater',
    'theme',
    'tocDock',
    'tocMode',
    'tocWidth',
    'videoKeys',
    'videoSize',
  ]);
  assert.equal(DEFAULTS.quizKeys, true);
  assert.equal(DEFAULTS.videoKeys, true);
  assert.equal(DEFAULTS.hints, true);
  assert.equal(DEFAULTS.tocDock, true);
  assert.equal(DEFAULTS.theme, 'light');
  assert.equal(DEFAULTS.palette, 'forest');
  assert.equal(DEFAULTS.rate, 1);
  assert.equal(DEFAULTS.theater, false);
  assert.equal(DEFAULTS.chapterLayout, 'vertical');
  assert.deepEqual(DEFAULTS.tocMode, {});
  assert.deepEqual(DEFAULTS.tocWidth, {});
  assert.deepEqual(DEFAULTS.videoSize, {});
});
