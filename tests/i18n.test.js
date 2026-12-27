// 界面文字：中英文要对得上，页面和代码用到的 key 要存在
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {STRINGS} = require('../i18n.js');

const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const placeholders = str => (str.match(/\{\w+\}/g) || []).sort();

test('中英文的 key 和占位符一致', () => {
  assert.deepEqual(Object.keys(STRINGS.en).sort(), Object.keys(STRINGS.zh).sort());
  for (const key of Object.keys(STRINGS.zh)) {
    // en 的 '×{n}' 和 zh 的 '{n}倍' 这类只比较占位符名字
    assert.deepEqual(placeholders(STRINGS.en[key]), placeholders(STRINGS.zh[key]), key);
  }
});

test('index.html 和 app.js 直接用到的 key 都有翻译', () => {
  const used = [
    ...[...read('index.html').matchAll(/data-i18n(?:-label)?="(\w+)"/g)].map(m => m[1]),
    ...[...read('app.js').matchAll(/\bt\('(\w+)'[,)]/g)].map(m => m[1]),
  ];
  assert.ok(used.length > 20);
  for (const key of used) assert.ok(key in STRINGS.zh, `缺少翻译: ${key}`);
});
