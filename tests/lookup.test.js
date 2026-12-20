const test = require('node:test');
const assert = require('node:assert/strict');
const { hasJapanese, cleanQuery, buildUrl } = require('../lib/lookup.js');

test('hasJapanese detects hiragana, katakana, kanji, and half-width katakana', () => {
  assert.equal(hasJapanese('にほん'), true);
  assert.equal(hasJapanese('テスト'), true);
  assert.equal(hasJapanese('日本語'), true);
  assert.equal(hasJapanese('ｱｲｳ'), true);
  assert.equal(hasJapanese('hello 日本'), true);
  assert.equal(hasJapanese('Tiếng Việt'), false);
  assert.equal(hasJapanese('Hello world 123'), false);
  assert.equal(hasJapanese(''), false);
  assert.equal(hasJapanese(null), false);
});

test('cleanQuery collapses whitespace and trims ASCII/Japanese punctuation', () => {
  assert.equal(cleanQuery('  「日本語。」  '), '日本語');
  assert.equal(cleanQuery('  食べ\n\tます！ '), '食べ ます');
  assert.equal(cleanQuery('...（テスト）...'), 'テスト');
  assert.equal(cleanQuery('   '), '');
  assert.equal(cleanQuery('---'), '');
});

test('buildUrl generates encoded Mazii and Jisho search URLs', () => {
  assert.equal(
    buildUrl('mazii', '日本語'),
    'https://mazii.net/vi-VN/search/word/javi/%E6%97%A5%E6%9C%AC%E8%AA%9E'
  );
  assert.equal(
    buildUrl('jisho', '日本語'),
    'https://jisho.org/search/%E6%97%A5%E6%9C%AC%E8%AA%9E'
  );
  assert.equal(
    buildUrl('unknown', '食べる'),
    'https://mazii.net/vi-VN/search/word/javi/%E9%A3%9F%E3%81%B9%E3%82%8B'
  );
});
