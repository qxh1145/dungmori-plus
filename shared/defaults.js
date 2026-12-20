(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else {
    const DMX = (root.DMX = root.DMX || {});
    DMX.DEFAULTS = api.DEFAULTS;
    DMX.AREA = api.AREA;
  }
})(globalThis, function () {
  'use strict';

  const DEFAULTS = Object.freeze({
    quizKeys: true,
    videoKeys: true,
    hints: true,
    furiganaHidden: false,
    tocDock: true,
    theme: 'light', // light | dark | system
    palette: 'forest', // forest | graphite | sepia (bộ màu khi ở chế độ tối)
    rate: 1,
    rateStep: 0.25,
    loopGap: 0,
    dictEnabled: true,
    dictProvider: 'mazii',
    notebookEnabled: true,
    statsEnabled: true,
    dailyGoal: 30,
    pomoWork: 25,
    pomoBreak: 5,
    pomoWithFocus: false,
    pomoSound: true,
    theater: false,
    chapterLayout: 'vertical', // vertical | horizontal
    tocMode: {}, // bucket -> expanded | rail | hidden
    tocWidth: {}, // bucket -> px
    videoSize: {}, // bucket -> {w, h?}
  });

  const AREA = Object.freeze({
    quizKeys: 'sync',
    videoKeys: 'sync',
    hints: 'sync',
    furiganaHidden: 'sync',
    tocDock: 'sync',
    theme: 'sync',
    palette: 'sync',
    rate: 'sync',
    rateStep: 'sync',
    loopGap: 'sync',
    dictEnabled: 'sync',
    dictProvider: 'sync',
    notebookEnabled: 'sync',
    statsEnabled: 'sync',
    dailyGoal: 'sync',
    pomoWork: 'sync',
    pomoBreak: 'sync',
    pomoWithFocus: 'sync',
    pomoSound: 'sync',
    chapterLayout: 'sync',
    theater: 'local',
    tocMode: 'local',
    tocWidth: 'local',
    videoSize: 'local',
  });

  return { DEFAULTS, AREA };
});
