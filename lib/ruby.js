(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else (root.DMX = root.DMX || {}).ruby = api;
})(globalThis, function () {
  'use strict';

  function escapeHtml(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function fromParts(parts) {
    if (!Array.isArray(parts)) return '';
    let out = '';
    for (const p of parts) {
      if (!p) continue;
      if (p.base != null && p.rt != null) {
        const base = String(p.base).trim();
        const rt = String(p.rt).trim();
        if (!base) continue;
        if (out && !/\s$/.test(out)) out += ' ';
        out += rt ? `${base}[${rt}]` : base;
      } else if (p.text != null) {
        out += String(p.text);
      }
    }
    return out;
  }

  // Định dạng Anki: `base[rt]` (base là chuỗi ký tự không phải khoảng trắng đứng trước `[rt]`)
  const RUBY_RE = /([^\s[\]]+)\[([^\]\r\n]+)\]/g;

  function parse(str) {
    const s = String(str == null ? '' : str);
    const parts = [];
    let last = 0;
    RUBY_RE.lastIndex = 0;
    let m;
    while ((m = RUBY_RE.exec(s)) !== null) {
      if (m.index > last) parts.push({ text: s.slice(last, m.index) });
      parts.push({ base: m[1], rt: m[2] });
      last = m.index + m[0].length;
    }
    if (last < s.length) parts.push({ text: s.slice(last) });
    return parts;
  }

  function toRubyHtml(str) {
    return parse(str)
      .map((p) => (p.base != null
        ? `<ruby>${escapeHtml(p.base)}<rt>${escapeHtml(p.rt)}</rt></ruby>`
        : escapeHtml(p.text)))
      .join('');
  }

  return { escapeHtml, fromParts, parse, toRubyHtml };
});
