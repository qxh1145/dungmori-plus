const test = require('node:test');
const assert = require('node:assert/strict');
const { SCHEMA, build, validate, merge } = require('../lib/backup.js');
const { DEFAULTS } = require('../shared/defaults.js');

test('build includes only requested parts with metadata', () => {
  const doc = build({ settings: { theme: 'dark' } }, { version: '0.19.0', exportedAt: '2026-12-21T00:00:00Z' });
  assert.equal(doc.app, 'dungmori-plus');
  assert.equal(doc.schema, SCHEMA);
  assert.equal(doc.version, '0.19.0');
  assert.deepEqual(doc.settings, { theme: 'dark' });
  assert.equal('stats' in doc, false);
});

test('validate detects invalid JSON shapes, app mismatch, and schema mismatch', () => {
  assert.deepEqual(validate(build({ settings: {}, stats: { v: 1, days: {} } })), []);
  assert.ok(validate(null).length > 0);
  assert.ok(validate('str').length > 0);
  assert.ok(validate({ app: 'other', schema: 1 }).some((e) => e.includes('Dungmori Study Plus')));
  assert.ok(validate({ app: 'dungmori-plus', schema: 99 }).some((e) => e.includes('schema')));
  assert.ok(validate({ app: 'dungmori-plus', schema: 1, settings: [] }).length > 0);
  assert.ok(validate({ app: 'dungmori-plus', schema: 1, stats: { days: [] } }).length > 0);
});

test('merge filters invalid settings, deduplicates notebook/bookmarks, maxes stats, and is idempotent', () => {
  const current = {
    settings: { theme: 'light', rate: 1 },
    notebook: {
      a: { id: 'a', wrongCount: 2, firstAt: 100, lastAt: 200, mastered: false, chosen: 'old' },
    },
    bookmarks: {
      '/l1': [{ t: 10, note: 'old note', at: 1 }],
    },
    stats: {
      v: 1,
      days: { '2026-12-20': { a: 600, v: 300, q: 5, w: 2 } },
    },
  };
  const incoming = build({
    settings: { theme: 5, unknownKey: true, rate: 1.5, furiganaHidden: true },
    notebook: {
      a: { id: 'a', wrongCount: 1, firstAt: 50, lastAt: 300, mastered: true, chosen: 'new' },
      b: { id: 'b', wrongCount: 1, firstAt: 400, lastAt: 400, mastered: false, chosen: 'x' },
    },
    bookmarks: {
      '/l1': [
        { t: 10.4, note: 'updated note', at: 5 },
        { t: 25, note: 'second', at: 6 },
      ],
    },
    stats: {
      v: 1,
      days: {
        '2026-12-20': { a: 400, v: 500, q: 3, w: 4 },
        '2026-12-21': { a: 900, v: 100, q: 2, w: 0 },
      },
    },
  });

  const sel = { settings: true, notebook: true, bookmarks: true, stats: true };
  const first = merge(current, incoming, sel, DEFAULTS);
  assert.deepEqual(first.summary.ignoredSettings.sort(), ['theme', 'unknownKey']);
  assert.equal(first.data.settings.theme, 'light');
  assert.equal(first.data.settings.rate, 1.5);
  assert.equal(first.data.settings.furiganaHidden, true);

  assert.equal(first.data.notebook.a.wrongCount, 2);
  assert.equal(first.data.notebook.a.firstAt, 50);
  assert.equal(first.data.notebook.a.lastAt, 300);
  assert.equal(first.data.notebook.a.mastered, true);
  assert.equal(first.summary.notebook.added, 1);
  assert.equal(first.summary.notebook.total, 2);

  assert.equal(first.data.bookmarks['/l1'].length, 2);
  assert.equal(first.data.bookmarks['/l1'][0].note, 'updated note');
  assert.equal(first.summary.bookmarks.added, 1);

  assert.deepEqual(first.data.stats.days['2026-12-20'], { a: 600, v: 500, q: 5, w: 4 });
  assert.deepEqual(first.data.stats.days['2026-12-21'], { a: 900, v: 100, q: 2, w: 0 });

  // Nhập lại lần 2 phải bất biến (idempotent)
  const second = merge(first.data, incoming, sel, DEFAULTS);
  assert.equal(second.summary.notebook.added, 0);
  assert.equal(second.summary.bookmarks.added, 0);
  assert.deepEqual(second.data.stats, first.data.stats);
  assert.deepEqual(second.data.bookmarks, first.data.bookmarks);
});
