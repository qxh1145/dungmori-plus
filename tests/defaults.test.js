const test = require('node:test');
const assert = require('node:assert/strict');
const { DEFAULTS, AREA } = require('../shared/defaults.js');

test('DEFAULTS is frozen and contains the 24 core settings', () => {
  assert.equal(Object.isFrozen(DEFAULTS), true);
  assert.deepEqual(Object.keys(DEFAULTS).sort(), [
    'chapterLayout',
    'dailyGoal',
    'dictEnabled',
    'dictProvider',
    'furiganaHidden',
    'hints',
    'loopGap',
    'notebookEnabled',
    'palette',
    'pomoBreak',
    'pomoSound',
    'pomoWithFocus',
    'pomoWork',
    'quizKeys',
    'rate',
    'rateStep',
    'statsEnabled',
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
  assert.equal(DEFAULTS.furiganaHidden, false);
  assert.equal(DEFAULTS.tocDock, true);
  assert.equal(DEFAULTS.theme, 'light');
  assert.equal(DEFAULTS.palette, 'forest');
  assert.equal(DEFAULTS.rate, 1);
  assert.equal(DEFAULTS.rateStep, 0.25);
  assert.equal(DEFAULTS.loopGap, 0);
  assert.equal(DEFAULTS.dictEnabled, true);
  assert.equal(DEFAULTS.dictProvider, 'mazii');
  assert.equal(DEFAULTS.notebookEnabled, true);
  assert.equal(DEFAULTS.statsEnabled, true);
  assert.equal(DEFAULTS.dailyGoal, 30);
  assert.equal(DEFAULTS.pomoWork, 25);
  assert.equal(DEFAULTS.pomoBreak, 5);
  assert.equal(DEFAULTS.pomoWithFocus, false);
  assert.equal(DEFAULTS.pomoSound, true);
  assert.equal(DEFAULTS.theater, false);
  assert.equal(DEFAULTS.chapterLayout, 'vertical');
  assert.deepEqual(DEFAULTS.tocMode, {});
  assert.deepEqual(DEFAULTS.tocWidth, {});
  assert.deepEqual(DEFAULTS.videoSize, {});
});

test('AREA maps every DEFAULTS key to sync or local', () => {
  assert.equal(Object.isFrozen(AREA), true);
  assert.deepEqual(Object.keys(AREA).sort(), Object.keys(DEFAULTS).sort());
  for (const [k, area] of Object.entries(AREA)) {
    assert.ok(area === 'sync' || area === 'local', `Invalid area for ${k}: ${area}`);
  }
  assert.equal(AREA.theater, 'local');
  assert.equal(AREA.tocMode, 'local');
  assert.equal(AREA.tocWidth, 'local');
  assert.equal(AREA.videoSize, 'local');
  assert.equal(AREA.theme, 'sync');
  assert.equal(AREA.palette, 'sync');
  assert.equal(AREA.rate, 'sync');
  assert.equal(AREA.rateStep, 'sync');
  assert.equal(AREA.furiganaHidden, 'sync');
  assert.equal(AREA.loopGap, 'sync');
  assert.equal(AREA.dictEnabled, 'sync');
  assert.equal(AREA.dictProvider, 'sync');
  assert.equal(AREA.notebookEnabled, 'sync');
  assert.equal(AREA.statsEnabled, 'sync');
  assert.equal(AREA.dailyGoal, 'sync');
  assert.equal(AREA.pomoWork, 'sync');
  assert.equal(AREA.pomoBreak, 'sync');
  assert.equal(AREA.pomoWithFocus, 'sync');
  assert.equal(AREA.pomoSound, 'sync');
});
