const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const manifest = require('../manifest.json');

test('cài đặt Firefox: id cố định và không thu thập dữ liệu', () => {
  const { gecko } = manifest.browser_specific_settings;
  // đổi id là mất toàn bộ dữ liệu người dùng Firefox
  assert.strictEqual(gecko.id, 'dungmori-plus@qxh1145');
  assert.deepStrictEqual(gecko.data_collection_permissions.required, ['none']);
});

test('mọi file khai trong manifest đều tồn tại, content.js nạp sau cùng', () => {
  const [cs] = manifest.content_scripts;
  const files = [
    ...manifest.content_scripts.flatMap((c) => [...(c.js || []), ...(c.css || [])]),
    ...Object.values(manifest.icons),
    manifest.action.default_popup,
  ];
  for (const f of files) assert.ok(fs.existsSync(path.join(__dirname, '..', f)), `thiếu file ${f}`);
  assert.strictEqual(cs.js.at(-1), 'content.js');
});
