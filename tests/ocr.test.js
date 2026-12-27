// 识牌辅助函数（不需要浏览器）
const test = require('node:test');
const assert = require('node:assert/strict');
const {wordsToRanks, assignSuits, mergeHits} = require('../ocr.js');

const word = (text, x, confidence = 90, y = 10) =>
  ({text, confidence, bbox: {x0: x, y0: y, x1: x + 20 * text.length, y1: y + 30}});

test('wordsToRanks 读出点数并按从左到右排列', () => {
  const ranks = wordsToRanks([word('K', 300), word('10', 100), word('A', 20)]);
  assert.deepEqual(ranks.map(r => r.rank), ['A', '10', 'K']);
});

test('wordsToRanks 忽略低置信度和无关字符', () => {
  const ranks = wordsToRanks([word('7', 10, 10), word('1', 60), word('0', 120), word('Q', 200)]);
  assert.deepEqual(ranks.map(r => r.rank), ['Q']);
});

test('wordsToRanks 拆开一个词里的多个点数', () => {
  const ranks = wordsToRanks([word('K10', 0)]);
  assert.deepEqual(ranks.map(r => r.rank), ['K', '10']);
  assert.ok(ranks[0].bbox.x1 <= ranks[1].bbox.x0);
});

test('wordsToRanks 合并同一位置重复读到的牌', () => {
  const ranks = wordsToRanks([word('J', 100, 80), word('J', 104, 95), word('J', 400, 90)]);
  assert.equal(ranks.length, 2);
});

test('assignSuits 按红黑分花色且不重复', () => {
  const cards = assignSuits([
    {rank: 'K', color: 'black'}, {rank: 'K', color: 'black'},
    {rank: '5', color: 'red'}, {rank: '5', color: 'red'}, {rank: 'A', color: null},
  ], 5);
  assert.deepEqual(cards.map(c => c.rank + c.suit), ['K♣', 'K♠', '5♦', '5♥', 'A♣']);
  assert.ok(cards.every(c => c.uncertain));
});

test('assignSuits 黑色A先给♣，避免误判牛冬菇', () => {
  assert.equal(assignSuits([{rank: 'A', color: 'black'}], 5)[0].suit, '♣');
});

test('assignSuits 限制张数，同点数最多4张', () => {
  const many = Array.from({length: 6}, () => ({rank: '9', color: 'red'}));
  const cards = assignSuits(many, 5);
  assert.equal(cards.length, 4);
  assert.equal(new Set(cards.map(c => c.suit)).size, 4);
  assert.equal(assignSuits(many.slice(0, 3).concat([{rank: '2', color: 'red'}]), 2).length, 2);
});

test('mergeHits 合并几次读到的同一张牌，按从左到右排列', () => {
  const hit = (rank, cx, confidence, color = 'black') => ({rank, cx, cy: 50, size: 40, confidence, color});
  const merged = mergeHits([hit('J', 300, 90), hit('6', 120, 95), hit('J', 310, 97, 'red'), hit('6', 600, 80)]);
  assert.deepEqual(merged, [
    {rank: '6', color: 'black'}, {rank: 'J', color: 'red'}, {rank: '6', color: 'black'},
  ]);
});
