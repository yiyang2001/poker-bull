// 运行：npm test（或 node --test）
const test = require('node:test');
const assert = require('node:assert/strict');
const {
  parseCard, parseBullInput, evaluateBullHand,
  parseBlackjackInput, blackjackBestScore, blackjackHandType, blackjackNextCardOdds,
} = require('../logic.js');

// 返回一手牌所有结果的描述（最优在前）；无牛返回 []
function bull(input) {
  const {cards, error} = parseBullInput(input);
  if (error) throw new Error(error);
  return evaluateBullHand(cards).map(r => r.desc);
}

function best(input) {
  return bull(input)[0] || '无牛';
}

/* ---------- 牛牛：解析 ---------- */

test('parseCard 识别点数、花色和 As 简写', () => {
  assert.deepEqual(parseCard('10♥'), {rank: '10', suit: '♥', value: 10, original: '10♥'});
  assert.deepEqual(parseCard('As'), {rank: 'A', suit: '♠', value: 1, original: 'As'});
  assert.equal(parseCard('k♣').rank, 'K');
  assert.equal(parseCard('7').value, 7);
  assert.equal(parseCard('X').value, 0);
  assert.equal(parseCard('7X').value, 0);
});

test('parseBullInput 拒绝错误输入', () => {
  assert.match(parseBullInput('').error, /请输入5张牌/);
  assert.match(parseBullInput('A,2,3,4').error, /恰好5张/);
  assert.match(parseBullInput('A,2,3,4,X').error, /无法识别/);
  assert.match(parseBullInput('A♠,A♠,3,4,5').error, /重复/);
  assert.match(parseBullInput('A,A,A,A,A').error, /超过4张/);
  assert.equal(parseBullInput('A,A,A,A,5').cards.length, 5);
});

/* ---------- 牛牛：牌型 ---------- */

test('无牛', () => {
  assert.deepEqual(bull('K♠,7♥,2♣,10♦,9♥'), []);
});

test('五只公', () => {
  assert.equal(best('J♥,Q♦,K♣,J♠,K♥'), '五只公 (5倍)');
});

test('牛冬菇：剩余♠A + J/Q/K', () => {
  assert.equal(best('K♠,10♥,Q♣,A♠,J♥'), '牛冬菇 (5倍)');
  // 非黑桃A不算
  assert.equal(best('K♠,10♥,Q♣,A♥,J♥'), '牛1 (1倍)');
});

test('孖宝（双A）', () => {
  assert.equal(best('K♠,10♥,Q♣,A♦,A♥'), '孖宝（双A） (4倍)');
});

test('孖宝：剩余两张牌面完全相同', () => {
  assert.equal(best('K♠,10♥,Q♣,3♦,3♥'), '孖宝 (3倍)');
  assert.equal(best('5♠,5♥,K♣,3♦,7♥'), '孖宝 (3倍)');
});

test('孖宝：3和6、J和Q不算对子', () => {
  assert.equal(best('K♠,10♥,Q♣,3♦,6♥'), '牛9 (1倍)');
  assert.equal(best('K♠,9♥,A♣,J♦,Q♥'), '十点／牛十 (2倍)');
});

test('十点／牛十', () => {
  assert.equal(best('K♠,10♥,Q♣,2♦,8♥'), '十点／牛十 (2倍)');
});

test('普通牛', () => {
  assert.equal(best('K♠,10♥,Q♣,2♦,9♥'), '牛1 (1倍)');
});

/* ---------- 牛牛：3↔6 转换 ---------- */

test('3↔6：三张凑10时可转换', () => {
  // 6当3：3+7+K=20
  const {cards} = parseBullInput('6♠,7♥,K♣,2♦,9♥');
  const [r] = evaluateBullHand(cards);
  assert.equal(r.desc, '牛1 (1倍)');
  assert.deepEqual(r.group.threeValues, [3, 7, 10]);
});

test('3↔6：剩余两张也可转换', () => {
  // 剩余3,4 → 6+4=10 十点
  assert.equal(best('6♠,7♥,K♣,3♦,4♥'), '十点／牛十 (2倍)');
  const {cards} = parseBullInput('K♠,10♥,Q♣,3♦,4♥');
  const [r] = evaluateBullHand(cards);
  assert.deepEqual(r.twoValues, [6, 4]);
});

test('3↔6：剩余两张取最大牛值', () => {
  // 3+5=8 优于 6+5=11→1
  assert.equal(best('K♠,10♥,Q♣,3♦,5♥'), '牛8 (1倍)');
});

test('3↔6：孖宝按原点数显示，不做转换', () => {
  for (const [input, values] of [['K♠,10♥,Q♣,3♦,3♥', [3, 3]], ['K♠,10♥,Q♣,6♦,6♥', [6, 6]]]) {
    const [r] = evaluateBullHand(parseBullInput(input).cards);
    assert.equal(r.key, 'pair');
    assert.deepEqual(r.twoValues, values);
  }
});

/* ---------- 牛牛：排序与去重 ---------- */

test('结果按倍数、牛值降序且不重复', () => {
  const R = ['A','2','3','4','5','6','7','8','9','10','J','Q','K'];
  const S = ['♠','♥','♦','♣'];
  const deck = R.flatMap(r => S.map(s => r + s));
  // 固定种子的伪随机，保证可重复
  let seed = 42;
  const rand = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  for (let n = 0; n < 5000; n++) {
    const d = deck.slice();
    const hand = Array.from({length: 5}, () => d.splice(Math.floor(rand() * d.length), 1)[0]);
    const {cards} = parseBullInput(hand.join(','));
    const results = evaluateBullHand(cards);
    const descs = results.map(r => r.desc);
    assert.equal(new Set(descs).size, descs.length, `重复结果: ${hand}`);
    for (let i = 1; i < results.length; i++) {
      const a = results[i - 1], b = results[i];
      const ordered = a.multiplier > b.multiplier ||
        (a.multiplier === b.multiplier && a.niuValue >= b.niuValue);
      assert.ok(ordered, `排序错误: ${hand} → ${descs}`);
    }
  }
});

/* ---------- 21点 ---------- */

function bjScore(input) {
  return blackjackBestScore(parseBlackjackInput(input).cards).sum;
}

test('parseBlackjackInput', () => {
  assert.match(parseBlackjackInput('').error, /请输入手牌/);
  assert.match(parseBlackjackInput('X').error, /无法识别/);
  assert.match(parseBlackjackInput('2,3,4,5,6,7').error, /不能超过5张/);
  assert.deepEqual(parseBlackjackInput('A♠,K').cards.map(c => c.val), [11, 10]);
});

test('21点：2张时A为11或10', () => {
  assert.equal(bjScore('A,K'), 21);
  assert.equal(bjScore('A,A'), 21);
  assert.equal(bjScore('K,Q'), 20);
});

test('21点：3张时每张A各自为11或1', () => {
  assert.equal(bjScore('A,A,9'), 21);
  assert.equal(bjScore('A,A,A'), 13);
  assert.equal(bjScore('A,5,5'), 21);
  assert.equal(bjScore('K,Q,A'), 21);
  assert.equal(bjScore('K,Q,5'), 25);
});

test('21点：4张及以上A固定为1', () => {
  assert.equal(bjScore('A,2,3,4'), 10);
  assert.equal(bjScore('A,A,9,10'), 21);
});

test('21点：特殊牌型倍数', () => {
  const type = input => {
    const cards = parseBlackjackInput(input).cards;
    return blackjackHandType(cards, blackjackBestScore(cards).sum);
  };
  assert.equal(type('A,A').mult, 3);
  assert.equal(type('A,2,3,5,10').label, '五龙21点 · 顶级5倍');
  assert.equal(type('A,2,3,4,5').label, '五龙 · 3倍');
  assert.equal(type('K,Q,J,2,3').label, '五张爆点 · 惩罚3倍');
  assert.equal(type('K,9').mult, 1);
});

test('21点：下一张爆牌概率', () => {
  const {outcomes, bustProb} = blackjackNextCardOdds(parseBlackjackInput('K,Q').cards);
  // 已出2张10点牌：剩50张，只有补A不爆（3张时A当1 → 21）
  const total = outcomes.reduce((a, o) => a + o.prob, 0);
  assert.ok(Math.abs(total - 1) < 1e-9);
  assert.ok(Math.abs(bustProb - 46 / 50) < 1e-9);
  assert.equal(outcomes.find(o => o.label === 'A').finalSum, 21);
});

/* ---------- 语言无关的 key（界面翻译用） ---------- */

test('结果带有语言无关的 key 和错误码', () => {
  const key = input => evaluateBullHand(parseBullInput(input).cards)[0].key;
  assert.equal(key('K♠,10♥,Q♣,A♠,J♥'), 'niuDongGu');
  assert.equal(key('J♥,Q♦,K♣,J♠,K♥'), 'wuZhiGong');
  assert.equal(key('K♠,10♥,Q♣,A♦,A♥'), 'pairAces');
  assert.equal(key('K♠,10♥,Q♣,3♦,3♥'), 'pair');
  assert.equal(key('K♠,10♥,Q♣,2♦,8♥'), 'ten');
  assert.equal(key('K♠,10♥,Q♣,2♦,9♥'), 'niu');
  assert.deepEqual(parseBullInput('A♠,A♠,3,4,5').params, {card: 'A♠'});
  assert.equal(parseBullInput('A♠,A♠,3,4,5').code, 'duplicate');
  assert.equal(parseBlackjackInput('').code, 'empty');
  const cards = parseBlackjackInput('A,A,9').cards;
  assert.equal(blackjackBestScore(cards).ruleKey, 'aceMixed');
  assert.equal(blackjackBestScore(cards).high, 1);
  assert.equal(blackjackHandType(cards, 21).key, 'regular');
});
