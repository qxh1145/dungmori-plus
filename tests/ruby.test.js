const test = require('node:test');
const assert = require('node:assert/strict');
const { escapeHtml, fromParts, parse, toRubyHtml } = require('../lib/ruby.js');

test('fromParts encodes ruby tokens with leading space when needed', () => {
  const s = fromParts([
    { text: '私は' },
    { base: '日本', rt: 'にほん' },
    { text: 'に' },
    { base: '行', rt: 'い' },
    { text: 'きます。' },
  ]);
  assert.equal(s, '私は 日本[にほん]に 行[い]きます。');
});

test('fromParts does not duplicate space at start or after whitespace', () => {
  assert.equal(
    fromParts([{ base: '水', rt: 'みず' }, { text: ' ' }, { base: '山', rt: 'やま' }]),
    '水[みず] 山[やま]'
  );
  assert.equal(fromParts([{ base: '空', rt: '' }]), '空');
});

test('parse reverses Anki ruby notation into parts', () => {
  assert.deepEqual(parse('私は 日本[にほん]に 行[い]きます。'), [
    { text: '私は ' },
    { base: '日本', rt: 'にほん' },
    { text: 'に ' },
    { base: '行', rt: 'い' },
    { text: 'きます。' },
  ]);
});

test('toRubyHtml emits safe ruby markup and escapes untrusted HTML', () => {
  assert.equal(
    toRubyHtml('私は 日本[にほん]語'),
    '私は <ruby>日本<rt>にほん</rt></ruby>語'
  );
  assert.equal(
    toRubyHtml('<img src=x onerror=alert(1)> & "test"'),
    '&lt;img src=x onerror=alert(1)&gt; &amp; &quot;test&quot;'
  );
  assert.equal(escapeHtml("'<&>\""), '&#39;&lt;&amp;&gt;&quot;');
});
