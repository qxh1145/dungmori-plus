(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else (root.DMX = root.DMX || {}).DEFAULTS = api.DEFAULTS;
})(globalThis, function () {
  'use strict';

  const DEFAULTS = Object.freeze({
    quizKeys: true,
    videoKeys: true,
    hints: true,
    tocDock: true,
    theme: 'light', // light | dark | system
    palette: 'forest', // forest | graphite | sepia (bộ màu khi ở chế độ tối)
    rate: 1,
    theater: false,
    chapterLayout: 'vertical', // vertical | horizontal
    tocMode: {}, // bucket -> expanded | rail | hidden
    tocWidth: {}, // bucket -> px
    videoSize: {}, // bucket -> {w, h?}
  });

  return { DEFAULTS };
});
