// 界面文字（中文 / English）。用法：t('key', {param: value})

const STRINGS = {
  zh: {
    appTitle: '牛牛 & 21点',
    langSwitch: 'EN',
    langSwitchLabel: 'Switch to English',
    tabBull: '牛牛',
    tabBj: '21点',
    yourHand: '你的手牌',
    suit: '花色',
    picker: '选牌',
    pickerHint: '先选花色，再点点数。点手牌里的某张可替换。',
    removeSelected: '删除选中的牌',
    removeLast: '删除最后一张',
    clear: '清空',
    scan: '拍照识牌',
    slotLabel: '第{n}张',
    slotEmptyLabel: '第{n}张：空',
    selectedSlot: '正在替换第{n}张，点一个点数换牌',
    uncertainHint: '虚线框的牌花色未确定，点它再选花色确认。',

    // 牛牛结果
    bullNeedMore: '再加 {n} 张牌就能算牌型',
    bullStart: '选 5 张牌，自动算出最好的牌型',
    noBull: '无牛',
    noBullHint: '任何三张牌加起来都凑不成 10、20 或 30。',
    makeTen: '凑十',
    remaining: '剩下两张',
    sumIs: '和 {n}',
    asValue: '当{v}',
    otherCombos: '其他摆法（{n}）',
    times: '{n}倍',
    hand_niuDongGu: '牛冬菇',
    hand_wuZhiGong: '五只公',
    hand_pairAces: '孖宝（双A）',
    hand_pair: '孖宝',
    hand_ten: '十点／牛十',
    hand_niu: '牛{n}',
    handNote_niuDongGu: '剩下 ♠A 配 J/Q/K',
    handNote_wuZhiGong: '五张全是 J/Q/K',
    handNote_pairAces: '剩下两张都是 A',
    handNote_pair: '剩下两张点数一样',
    handNote_ten: '剩下两张加起来是 10 或 20',
    handNote_niu: '剩下两张加起来个位是 {n}',
    swapNote: '3 和 6 可以互换',

    // 21点结果
    bjStart: '选 2 到 5 张牌，看总分和爆牌机会',
    bjNeedMore: '再选一张牌',
    total: '总分',
    bust: '爆了',
    bustChance: '下一张爆牌的机会',
    oddsTable: '每种补牌的结果',
    afterDraw: '补到后 {n}',
    safe: '安全',
    busted: '爆牌',
    rule_noAce: '没有 A',
    rule_aceFixed1: '4 张以上，A 只能当 1',
    rule_ace11: 'A 当 11',
    rule_ace1: 'A 当 1',
    rule_aceMixed: '{n} 张 A 当 11，其余当 1',
    rule_ace11or1Bust: 'A 当 11 或 1 都爆',
    rule_ace11or10: '两张牌，A 当 11',
    rule_ace10: '两张牌，A 当 10',
    rule_ace11or10Bust: 'A 当 11 或 10 都爆',
    rule_none: '',
    bjType_twoAces: '双A',
    bjType_fiveDragon21: '五龙21点',
    bjType_fiveDragon: '五龙',
    bjType_fiveBust: '五张爆点（罚）',
    bjType_regular: '普通',
    advice15: '15 分可以撤退保底。补牌爆牌机会约 {p}%。',
    advice16: '16 分已到起步线。爆牌机会约 {p}%，稳一点就停牌。',
    adviceBust: '超过 21 分了。',
    adviceFiveBust: '五张爆牌，罚 {m} 倍。',
    adviceFiveDragon21: '五张刚好 21 分，最高 {m} 倍！',
    adviceFiveDragon: '五张没爆，五龙 {m} 倍。',
    adviceTwoAces: '两张都是 A，{m} 倍。',

    // 拍照
    scanTitle: '拍照识牌',
    scanIntro: '把牌摊开放平，点数朝上，光线充足。',
    takePhoto: '拍照',
    choosePhoto: '从相册选',
    close: '关闭',
    useCards: '用这些牌',
    retake: '重拍',
    cameraStarting: '正在打开相机…',
    cameraUnavailable: '打不开相机（{msg}）。可以从相册选一张照片。',
    cameraUnsupported: '这个浏览器不能直接用相机，可以从相册选一张照片。',
    ocrLoading: '第一次使用要下载识别引擎，请稍等…',
    ocrWorking: '正在识别… {p}%',
    ocrFound: '认出 {n} 张牌。花色只能分出红黑，虚线框的请确认。',
    ocrNone: '没认出牌。靠近一点、让点数更清楚，再拍一次。',
    ocrFailed: '识别失败：{msg}',
    ocrMore: '认出的牌超过 {n} 张，只用前 {n} 张。',
    ocrPreview: '识别结果',
    photoUnreadable: '这张图片打不开，换一张 JPG 或 PNG 试试。',

    err_duplicate: '{card} 已经在手牌里了',
    err_tooManyRank: '{rank} 最多只有 4 张',
    err_handFull: '手牌已满，先删除一张',
  },
  en: {
    appTitle: 'Bull & 21',
    langSwitch: '中',
    langSwitchLabel: '切换到中文',
    tabBull: 'Bull',
    tabBj: '21',
    yourHand: 'Your hand',
    suit: 'Suit',
    picker: 'Card picker',
    pickerHint: 'Pick a suit, then tap a rank. Tap a card in your hand to replace it.',
    removeSelected: 'Remove selected card',
    removeLast: 'Remove last card',
    clear: 'Clear',
    scan: 'Scan cards',
    slotLabel: 'Card {n}',
    slotEmptyLabel: 'Card {n}: empty',
    selectedSlot: 'Replacing card {n}. Tap a rank to swap it.',
    uncertainHint: 'Cards with a dashed outline have an unconfirmed suit. Tap one and pick its suit.',

    bullNeedMore: 'Add {n} more to see your hand',
    bullStart: 'Pick 5 cards to get your best hand',
    noBull: 'No bull',
    noBullHint: 'No three cards add up to 10, 20 or 30.',
    makeTen: 'Makes ten',
    remaining: 'Last two',
    sumIs: 'Sum {n}',
    asValue: 'as {v}',
    otherCombos: 'Other ways to split ({n})',
    times: '×{n}',
    hand_niuDongGu: 'Niu Dong Gu',
    hand_wuZhiGong: 'Five Faces',
    hand_pairAces: 'Pair of Aces',
    hand_pair: 'Pair',
    hand_ten: 'Bull Ten',
    hand_niu: 'Bull {n}',
    handNote_niuDongGu: '♠A with J, Q or K left over',
    handNote_wuZhiGong: 'All five are J, Q or K',
    handNote_pairAces: 'Both leftover cards are aces',
    handNote_pair: 'Both leftover cards share a rank',
    handNote_ten: 'Leftover cards add to 10 or 20',
    handNote_niu: 'Leftover cards end in {n}',
    swapNote: '3 and 6 can swap',

    bjStart: 'Pick 2 to 5 cards to see your total and bust chance',
    bjNeedMore: 'Pick one more card',
    total: 'Total',
    bust: 'Bust',
    bustChance: 'Bust chance on the next card',
    oddsTable: 'What each next card does',
    afterDraw: 'Goes to {n}',
    safe: 'Safe',
    busted: 'Bust',
    rule_noAce: 'No aces',
    rule_aceFixed1: '4+ cards: aces count as 1',
    rule_ace11: 'Ace counts as 11',
    rule_ace1: 'Ace counts as 1',
    rule_aceMixed: '{n} ace(s) as 11, the rest as 1',
    rule_ace11or1Bust: 'Bust with aces as 11 or 1',
    rule_ace11or10: 'Two cards: ace counts as 11',
    rule_ace10: 'Two cards: ace counts as 10',
    rule_ace11or10Bust: 'Bust with ace as 11 or 10',
    rule_none: '',
    bjType_twoAces: 'Double aces',
    bjType_fiveDragon21: 'Five Dragon 21',
    bjType_fiveDragon: 'Five Dragon',
    bjType_fiveBust: 'Five-card bust (penalty)',
    bjType_regular: 'Regular',
    advice15: 'At 15 you can retreat safely. Drawing busts about {p}% of the time.',
    advice16: 'At 16 you meet the minimum. Bust chance is about {p}%; stand to play it safe.',
    adviceBust: 'Over 21.',
    adviceFiveBust: 'Five cards and over 21: the penalty is ×{m}.',
    adviceFiveDragon21: 'Five cards totalling exactly 21: the top payout, ×{m}.',
    adviceFiveDragon: 'Five cards without busting: Five Dragon, ×{m}.',
    adviceTwoAces: 'Two aces: ×{m}.',

    scanTitle: 'Scan cards',
    scanIntro: 'Spread the cards flat, ranks facing up, in good light.',
    takePhoto: 'Take photo',
    choosePhoto: 'Choose photo',
    close: 'Close',
    useCards: 'Use these cards',
    retake: 'Retake',
    cameraStarting: 'Opening camera…',
    cameraUnavailable: 'Can’t open the camera ({msg}). Choose a photo instead.',
    cameraUnsupported: 'This browser can’t use the camera directly. Choose a photo instead.',
    ocrLoading: 'Downloading the reader for first use…',
    ocrWorking: 'Reading cards… {p}%',
    ocrFound: 'Found {n} card(s). Suits are read as red or black only; confirm the dashed ones.',
    ocrNone: 'No cards found. Move closer so the ranks are sharp, then try again.',
    ocrFailed: 'Reading failed: {msg}',
    ocrMore: 'Found more than {n} cards; using the first {n}.',
    ocrPreview: 'What was read',
    photoUnreadable: 'Can’t open that image. Try a JPG or PNG.',

    err_duplicate: '{card} is already in your hand',
    err_tooManyRank: 'There are only four {rank}s',
    err_handFull: 'Your hand is full. Remove a card first.',
  },
};

function detectLang() {
  try {
    const saved = localStorage.getItem('pb-lang');
    if (saved === 'zh' || saved === 'en') return saved;
  } catch (e) { /* 存储不可用时忽略 */ }
  return (navigator.language || '').toLowerCase().startsWith('zh') ? 'zh' : 'en';
}

let currentLang = detectLang();

function t(key, params) {
  const table = STRINGS[currentLang] || STRINGS.zh;
  let str = key in table ? table[key] : (STRINGS.zh[key] ?? key);
  if (params) {
    str = str.replace(/\{(\w+)\}/g, (m, name) => (name in params ? params[name] : m));
  }
  return str;
}

function setLang(lang) {
  currentLang = lang;
  try { localStorage.setItem('pb-lang', lang); } catch (e) { /* 忽略 */ }
  document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
  document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll('[data-i18n-label]').forEach(el => { el.setAttribute('aria-label', t(el.dataset.i18nLabel)); });
  document.title = t('appTitle');
}

function getLang() {
  return currentLang;
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {STRINGS};
}
