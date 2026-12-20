const test = require('node:test');
const assert = require('node:assert/strict');
const { csvEscape, toAnkiCsv } = require('../lib/csv.js');

test('csvEscape handles commas, double quotes, and newlines per RFC 4180', () => {
  assert.equal(csvEscape('simple'), 'simple');
  assert.equal(csvEscape('a,b'), '"a,b"');
  assert.equal(csvEscape('say "hi"'), '"say ""hi"""');
  assert.equal(csvEscape('line1\nline2'), '"line1\nline2"');
  assert.equal(csvEscape('line1\r\nline2'), '"line1\r\nline2"');
});

test('toAnkiCsv outputs Anki 2.1.54+ header, escaped HTML, ruby tags, and stable GUID', () => {
  const csv = toAnkiCsv([
    {
      id: 'abc123',
      question: 'Chọn nghĩa của 日本[にほん]語, "dễ" & <hay>\ndòng 2',
      options: ['Tiếng Nhật', 'Tiếng Anh'],
      answer: 'Tiếng Nhật',
      chosen: 'Tiếng Anh',
      lessonTitle: 'Bài 1: Từ vựng',
      lessonKey: '/khoa-hoc/n5/lesson/1-tu-vung',
    },
  ]);
  const lines = csv.trimEnd().split('\n');
  assert.equal(lines[0], '#separator:Comma');
  assert.equal(lines[1], '#html:true');
  assert.equal(lines[2], '#tags column:3');
  assert.equal(lines[3], '#guid column:4');

  const body = lines.slice(4).join('\n');
  assert.ok(body.includes('<ruby>日本<rt>にほん</rt></ruby>語'));
  assert.ok(body.includes('&lt;hay&gt;'));
  assert.ok(body.includes('&amp;'));
  assert.ok(body.includes('&quot;dễ&quot;'));
  assert.ok(body.startsWith('"'));
  assert.ok(body.includes('A. Tiếng Nhật<br>B. Tiếng Anh'));
  assert.ok(body.includes('Bạn đã chọn: Tiếng Anh'));
  assert.ok(body.includes('dungmori Bài_1_Từ_vựng'));
  assert.ok(body.endsWith(',dmx-abc123'));
});
