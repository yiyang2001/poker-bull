// 牌型计算核心逻辑（不依赖页面，可在浏览器和 Node 中使用）
// 浏览器：<script src="logic.js"> 后函数挂在全局
// Node：const logic = require('./logic.js')

/* ========== 牛牛 ========== */

const SUITS = ['♠', '♥', '♣', '♦']; // 黑桃、红桃、梅花、方块

// 解析单张牌字符串，返回 {rank, suit, value, original}
// 例如: "A♠" -> {rank:"A", suit:"♠", value:1, original:"A♠"}
//      "10♥" -> {rank:"10", suit:"♥", value:10, original:"10♥"}
//      "As" -> {rank:"A", suit:"♠", value:1, original:"As"}  // 向后兼容
function parseCard(str) {
  str = str.trim();
  if (str.length === 0) return null;
  // 检查最后一个字符是否为花色符号
  const suitChar = str[str.length - 1];
  let suit = '';
  let rankStr = str;
  if (SUITS.includes(suitChar)) {
    suit = suitChar;
    rankStr = str.slice(0, -1);
  }
  // 也接受 "As" 代表黑桃A（向后兼容）
  if (rankStr.toLowerCase() === 'as') {
    rankStr = 'A';
    suit = '♠';
  }
  rankStr = rankStr.toUpperCase();
  let value;
  if (rankStr === 'A') value = 1;
  else if (rankStr === 'J' || rankStr === 'Q' || rankStr === 'K') value = 10;
  else if (rankStr === '10') value = 10;
  else {
    const n = parseInt(rankStr, 10);
    if (!isNaN(n) && n >= 2 && n <= 9 && String(n) === rankStr) value = n;
    else value = 0; // 未知牌面
  }
  return {rank: rankStr, suit: suit, value: value, original: str};
}

// 解析并校验5张牌的输入，返回 {cards} 或 {error}
function parseBullInput(input) {
  if (!input.trim()) return {error: '请输入5张牌！', code: 'empty'};
  const parts = input.split(',').map(s => s.trim());
  if (parts.length !== 5) return {error: '请输入恰好5张牌，用逗号分隔！', code: 'count'};
  const cards = [];
  const seenCards = new Set();
  const rankCounts = {};
  for (const p of parts) {
    const card = parseCard(p);
    if (!card || card.value === 0) {
      return {error: `无法识别牌面："${p}"。请使用如 A♠, 2♥, 10♦, J♣, Q♥ 等格式。`, code: 'unknown', params: {card: p}};
    }
    // 同一张牌（同点数同花色）不能出现两次
    if (card.suit) {
      const key = card.rank + card.suit;
      if (seenCards.has(key)) return {error: `牌 "${key}" 重复了，一副牌只有一张。`, code: 'duplicate', params: {card: key}};
      seenCards.add(key);
    }
    // 同一点数最多4张
    rankCounts[card.rank] = (rankCounts[card.rank] || 0) + 1;
    if (rankCounts[card.rank] > 4) return {error: `"${card.rank}" 超过4张，一副牌只有4张。`, code: 'tooManyRank', params: {rank: card.rank}};
    cards.push(card);
  }
  return {cards};
}

// 获取牌的可能点数值（考虑3↔6转换，原始点数在前）
function getPossibleValues(card) {
  if (card.rank === '3') return [3, 6];
  if (card.rank === '6') return [6, 3];
  return [card.value];
}

// 列出一组牌在3↔6转换下的所有点数组合（原始点数优先）
function getValueCombos(cardList) {
  return cardList.reduce(
    (acc, card) => acc.flatMap(vals => getPossibleValues(card).map(v => [...vals, v])),
    [[]]
  );
}

// 找出三张牌通过3↔6转换后和为10、20或30的点数组合，找不到返回null
function findThreeCardValues(threeCards) {
  const targets = [10, 20, 30];
  return getValueCombos(threeCards).find(vals => targets.includes(vals.reduce((a, b) => a + b, 0))) || null;
}

// 找到所有有效的三张牌组合（索引），返回数组，每元素为 {three, two, threeValues}
function findAllValidThreeCardGroups(cards) {
  const results = [];
  const indices = [0,1,2,3,4];
  for (let i = 0; i < 5; i++) {
    for (let j = i+1; j < 5; j++) {
      for (let k = j+1; k < 5; k++) {
        const threeIdx = [i,j,k];
        const threeValues = findThreeCardValues(threeIdx.map(idx => cards[idx]));
        if (threeValues) {
          const twoIdx = indices.filter(idx => !threeIdx.includes(idx));
          results.push({three: threeIdx, two: twoIdx, threeValues});
        }
      }
    }
  }
  return results;
}

function isFace(card) {
  return card.rank === 'J' || card.rank === 'Q' || card.rank === 'K';
}

// 根据剩余两张牌和全牌判断牌型
function evaluateHandType(cards, threeIdx, twoIdx) {
  const twoCards = twoIdx.map(i => cards[i]);
  const isSpadeAce = card => card.rank === 'A' && card.suit === '♠';

  // 五只公：五张牌都是J/Q/K
  const isWuZhiGong = cards.every(isFace);

  // 牛冬菇：剩余两张牌为♠A + J/K/Q（任意顺序）
  const isNiuDongGu = (
    (isSpadeAce(twoCards[0]) && isFace(twoCards[1])) ||
    (isSpadeAce(twoCards[1]) && isFace(twoCards[0]))
  );

  // 孖宝：剩余两张牌牌面完全相同（3和6、J和Q都不算）
  const isSameRank = twoCards[0].rank === twoCards[1].rank;
  const isShuangAZiBao = isSameRank && twoCards[0].rank === 'A';
  const isZiBao = isSameRank && !isShuangAZiBao;

  // 剩余两张牌也可以3↔6转换：优先凑成10/20（十点），否则取个位最大的组合
  // 孖宝按牌面算，不需要转换，用原点数（getValueCombos 第一项）
  const twoCombos = isSameRank ? getValueCombos(twoCards).slice(0, 1) : getValueCombos(twoCards);
  const twoSumOf = vals => vals[0] + vals[1];
  const tenCombo = twoCombos.find(vals => twoSumOf(vals) % 10 === 0);
  const twoValues = tenCombo || twoCombos.reduce((best, vals) =>
    twoSumOf(vals) % 10 > twoSumOf(best) % 10 ? vals : best);
  const niuValue = twoSumOf(twoValues) % 10;
  const isShiDian = Boolean(tenCombo);

  const base = {twoValues, niuValue};

  // 按优先级返回牌型
  if (isNiuDongGu) return {...base, key: 'niuDongGu', type: '牛冬菇', multiplier: 5, desc: '牛冬菇 (5倍)'};
  if (isWuZhiGong) return {...base, key: 'wuZhiGong', type: '五只公', multiplier: 5, desc: '五只公 (5倍)'};
  if (isShuangAZiBao) return {...base, key: 'pairAces', type: '孖宝（双A）', multiplier: 4, desc: '孖宝（双A） (4倍)'};
  if (isZiBao) return {...base, key: 'pair', type: '孖宝', multiplier: 3, desc: '孖宝 (3倍)'};
  if (isShiDian) return {...base, key: 'ten', type: '十点／牛十', multiplier: 2, desc: '十点／牛十 (2倍)'};
  // 否则为普通牛：牛值为剩余两张牌点数和取个位
  return {...base, key: 'niu', type: '普通牛', multiplier: 1, desc: `牛${niuValue} (1倍)`};
}

// 计算一手5张牌的所有可能牌型（去重，最优在前）；空数组表示无牛
// 每个结果: {type, multiplier, desc, niuValue, twoValues, group: {three, two, threeValues}}
function evaluateBullHand(cards) {
  const shown = new Set();
  const results = [];
  for (const group of findAllValidThreeCardGroups(cards)) {
    const handInfo = evaluateHandType(cards, group.three, group.two);
    if (!shown.has(handInfo.desc)) {
      shown.add(handInfo.desc);
      results.push({...handInfo, group});
    }
  }
  // 按倍数降序排序，相同倍数时牛值大的在前
  results.sort((a,b) => b.multiplier - a.multiplier || b.niuValue - a.niuValue);
  return results;
}

/* ========== 21点 ========== */

const BJ_RANKS = ['A','2','3','4','5','6','7','8','9','10','J','Q','K'];

// 解析21点手牌输入（逗号分隔，忽略花色），返回 {cards} 或 {error}
// 每张牌: {rank, val, original}
function parseBlackjackInput(input) {
  if (!input.trim()) return {error: '请输入手牌', code: 'empty'};
  const cards = [];
  for (const raw of input.split(',').map(s => s.trim()).filter(Boolean)) {
    const rank = raw.toUpperCase().replace(/SPADE|HEART|DIAMOND|CLUB/g, '').replace(/[^A-Z0-9]/g, '');
    if (!BJ_RANKS.includes(rank)) continue;
    const val = rank === 'A' ? 11 : (['J','Q','K'].includes(rank) ? 10 : parseInt(rank, 10));
    cards.push({rank, val, original: raw});
  }
  if (cards.length > 5) return {error: '手牌不能超过5张（最多五龙规则）', code: 'tooManyCards'};
  if (cards.length === 0) return {error: '无法识别牌值', code: 'unknown'};
  return {cards};
}

// 计算最佳点数，返回 {sum, rule}
// 2张：A可为11或10；3张：每张A可各自为11或1；4张及以上：A固定为1
function blackjackBestScore(cards) {
  const aceCount = cards.filter(c => c.rank === 'A').length;
  const total = cards.reduce((a, c) => a + (c.rank === 'A' ? 11 : c.val), 0);
  if (cards.length >= 4) {
    return {sum: total - aceCount*10, rule: 'A固定为1', ruleKey: 'aceFixed1'};
  }
  if (cards.length === 3) {
    // 先全部当1，再逐张升为11，取不爆点的最大值
    const s1 = total - aceCount*10;
    if (aceCount === 0) return {sum: s1, rule: '无A', ruleKey: 'noAce'};
    for (let high = aceCount; high >= 0; high--) {
      const s = s1 + high*10;
      if (s <= 21) {
        const rule = high === aceCount ? 'A=11' : (high === 0 ? 'A=1' : high + '张A=11，其余A=1');
        const ruleKey = high === aceCount ? 'ace11' : (high === 0 ? 'ace1' : 'aceMixed');
        return {sum: s, rule, ruleKey, high};
      }
    }
    return {sum: s1, rule: 'A可变为11或1（均爆点）', ruleKey: 'ace11or1Bust'};
  }
  if (cards.length === 2) {
    if (aceCount === 0) return {sum: total, rule: '无A', ruleKey: 'noAce'};
    const s10 = total - 1;
    if (total <= 21) return {sum: total, rule: 'A可变为11或10', ruleKey: 'ace11or10'};
    if (s10 <= 21) return {sum: s10, rule: 'A=10', ruleKey: 'ace10'};
    return {sum: s10, rule: 'A可变为11或10（均爆点）', ruleKey: 'ace11or10Bust'};
  }
  return {sum: 0, rule: '无', ruleKey: 'none'};
}

// 特殊牌型与倍数，返回 {mult, label, twoAces}
function blackjackHandType(cards, sum) {
  const n = cards.length;
  const twoAces = n === 2 && cards.every(c => c.rank === 'A');
  if (twoAces) return {key: 'twoAces', mult: 3, label: '双A特殊 · 3倍', twoAces};
  if (n === 5 && sum === 21) return {key: 'fiveDragon21', mult: 5, label: '五龙21点 · 顶级5倍', twoAces};
  if (n === 5 && sum <= 21) return {key: 'fiveDragon', mult: 3, label: '五龙 · 3倍', twoAces};
  if (n === 5) return {key: 'fiveBust', mult: 3, label: '五张爆点 · 惩罚3倍', twoAces};
  return {key: 'regular', mult: 1, label: '常规', twoAces};
}

// 下一张牌的各种可能（单副52张，扣除已出的牌）
// 返回 {outcomes: [{label, prob, finalSum, bust}], bustProb}
function blackjackNextCardOdds(cards) {
  const categories = [
    {val: 2, label: '2', count: 4}, {val: 3, label: '3', count: 4}, {val: 4, label: '4', count: 4},
    {val: 5, label: '5', count: 4}, {val: 6, label: '6', count: 4}, {val: 7, label: '7', count: 4},
    {val: 8, label: '8', count: 4}, {val: 9, label: '9', count: 4},
    {val: 10, label: '10 / JQK', count: 16}, {val: 11, label: 'A', count: 4},
  ];
  const remainingDeck = Math.max(0, 52 - cards.length);
  let bustProb = 0;
  const outcomes = categories.map(cat => {
    const drawn = cards.filter(c => c.val === cat.val).length;
    const prob = remainingDeck > 0 ? Math.max(0, cat.count - drawn) / remainingDeck : 0;
    const rank = cat.val === 11 ? 'A' : String(cat.val);
    const finalSum = blackjackBestScore([...cards, {rank, val: cat.val, original: cat.label}]).sum;
    const bust = finalSum > 21;
    if (bust) bustProb += prob;
    return {label: cat.label, prob, finalSum, bust};
  });
  return {outcomes, bustProb};
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {
    parseCard, parseBullInput, getPossibleValues, getValueCombos, findThreeCardValues,
    findAllValidThreeCardGroups, evaluateHandType, evaluateBullHand,
    parseBlackjackInput, blackjackBestScore, blackjackHandType, blackjackNextCardOdds,
  };
}
