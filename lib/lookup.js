(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else (root.DMX = root.DMX || {}).lookup = api;
})(globalThis, function () {
  'use strict';

  const JP_RE = /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uf900-\ufaff\uff66-\uff9f]/;
  const TRIM_PUNCT_RE = /^[\s.,!?;:'"()[\]{}「」『』（）【】、。！？・…～〜—―\-–]+|[\s.,!?;:'"()[\]{}「」『』（）【】、。！？・…～〜—―\-–]+$/g;

  function hasJapanese(s) {
    return JP_RE.test(String(s || ''));
  }

  function cleanQuery(s) {
    return String(s || '')
      .replace(/\s+/g, ' ')
      .trim()
      .replace(TRIM_PUNCT_RE, '')
      .trim();
  }

  function buildUrl(provider, q) {
    const encoded = encodeURIComponent(String(q || ''));
    if (provider === 'jisho') return `https://jisho.org/search/${encoded}`;
    return `https://mazii.net/vi-VN/search/word/javi/${encoded}`;
  }

  return { hasJapanese, cleanQuery, buildUrl };
});
