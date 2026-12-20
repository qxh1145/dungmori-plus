(function (root, factory) {
  const isNode = typeof module === 'object' && module.exports;
  const ruby = isNode ? require('./ruby.js') : (root.DMX && root.DMX.ruby);
  const api = factory(ruby);
  if (isNode) module.exports = api;
  else (root.DMX = root.DMX || {}).csv = api;
})(globalThis, function (ruby) {
  'use strict';

  function csvEscape(val) {
    const s = String(val == null ? '' : val);
    if (/[",\r\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
    return s;
  }

  function slugTag(str) {
    return String(str || '')
      .trim()
      .replace(/\s+/g, '_')
      .replace(/[^\p{L}\p{N}_-]+/gu, '');
  }

  function toAnkiCsv(entries) {
    const list = Array.isArray(entries) ? entries : [];
    const lines = [
      '#separator:Comma',
      '#html:true',
      '#tags column:3',
      '#guid column:4',
    ];
    for (const e of list) {
      if (!e) continue;
      const options = Array.isArray(e.options) ? e.options : [];
      const optHtml = options
        .map((opt, idx) => `${String.fromCharCode(65 + idx)}. ${ruby.toRubyHtml(opt)}`)
        .join('<br>');
      const front = ruby.toRubyHtml(e.question || '') + (optHtml ? `<br>${optHtml}` : '');
      const back = ruby.toRubyHtml(e.answer || '') +
        (e.chosen ? `<br>Bạn đã chọn: ${ruby.toRubyHtml(e.chosen)}` : '');
      const tag = slugTag(e.lessonTitle || e.lessonKey || '');
      const tags = tag ? `dungmori ${tag}` : 'dungmori';
      const guid = `dmx-${e.id || ''}`;
      lines.push([front, back, tags, guid].map(csvEscape).join(','));
    }
    return lines.join('\n') + '\n';
  }

  return { csvEscape, slugTag, toAnkiCsv };
});
