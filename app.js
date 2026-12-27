// 页面交互。牌型规则在 logic.js，文字在 i18n.js，识牌在 ocr.js

const RANKS = ['A','2','3','4','5','6','7','8','9','10','J','Q','K'];
const SUIT_LIST = ['♠','♥','♣','♦']; // 黑桃、红桃、梅花、方块
const HAND_SIZE = 5;
const isRed = suit => suit === '♥' || suit === '♦';

const state = {
  mode: 'bull',
  suit: '♠',
  hands: {bull: [], bj: []},
  selected: {bull: null, bj: null},
  message: '',
  dealt: null, // 刚加入的牌（用于发牌动画）
};

const $ = id => document.getElementById(id);
const hand = () => state.hands[state.mode];

/* ---------- 编辑手牌 ---------- */

// 检查把 card 放进手牌是否冲突（ignore：被替换的位置）
function conflictOf(cards, card, ignore) {
  const others = cards.filter((_, i) => i !== ignore);
  if (others.some(c => c.rank === card.rank && c.suit === card.suit)) {
    return t('err_duplicate', {card: card.rank + card.suit});
  }
  if (others.filter(c => c.rank === card.rank).length >= 4) {
    return t('err_tooManyRank', {rank: card.rank});
  }
  return '';
}

// 要放进手牌的牌。21点不看花色：选中的花色用过了，就自动换一张没用过的
function cardFor(cards, rank, ignore) {
  if (state.mode !== 'bj') return {rank, suit: state.suit};
  const others = cards.filter((_, i) => i !== ignore);
  const free = [state.suit, ...SUIT_LIST].find(s => !others.some(c => c.rank === rank && c.suit === s));
  return {rank, suit: free || state.suit};
}

function placeCard(rank) {
  const cards = hand();
  const sel = state.selected[state.mode];
  const card = cardFor(cards, rank, sel);
  if (sel === null && cards.length >= HAND_SIZE) {
    state.message = t('err_handFull');
    return render();
  }
  const conflict = conflictOf(cards, card, sel);
  if (conflict) {
    state.message = conflict;
    return render();
  }
  if (sel !== null) {
    cards[sel] = card;
    state.selected[state.mode] = null;
    state.dealt = sel;
  } else {
    cards.push(card);
    state.dealt = cards.length - 1;
  }
  state.message = '';
  render();
}

function chooseSuit(suit) {
  state.suit = suit;
  state.message = '';
  // 选中某张牌时，点花色直接改这张牌的花色（用于确认拍照识别的牌）
  const sel = state.selected[state.mode];
  if (sel !== null) {
    const cards = hand();
    const card = {rank: cards[sel].rank, suit};
    const conflict = conflictOf(cards, card, sel);
    if (conflict) {
      state.message = conflict;
    } else {
      cards[sel] = card;
      state.dealt = sel;
    }
  }
  render();
}

function toggleSlot(index) {
  const sel = state.selected[state.mode];
  state.selected[state.mode] = sel === index || index >= hand().length ? null : index;
  if (state.selected[state.mode] !== null) state.suit = hand()[index].suit;
  state.message = '';
  render();
}

function removeCard() {
  const cards = hand();
  const sel = state.selected[state.mode];
  if (sel !== null) cards.splice(sel, 1);
  else cards.pop();
  state.selected[state.mode] = null;
  state.message = '';
  render();
}

function clearHand() {
  state.hands[state.mode] = [];
  state.selected[state.mode] = null;
  state.message = '';
  render();
}

/* ---------- 画面 ---------- */

function cardFace(card, extraClass = '') {
  const color = isRed(card.suit) ? 'red' : 'black';
  return `<span class="card ${color} ${extraClass}">
      <span class="card-index"><span class="card-rank">${card.rank}</span><span class="card-pip">${card.suit}</span></span>
      <span class="card-center" aria-hidden="true">${card.suit}</span>
    </span>`;
}

function renderHand() {
  const cards = hand();
  const sel = state.selected[state.mode];
  const slots = [];
  for (let i = 0; i < HAND_SIZE; i++) {
    const card = cards[i];
    const n = i + 1;
    if (card) {
      const classes = ['slot', 'filled'];
      if (i === sel) classes.push('selected');
      if (card.uncertain) classes.push('uncertain');
      if (i === state.dealt) classes.push('dealt');
      slots.push(`<button type="button" class="${classes.join(' ')}" data-slot="${i}" style="--i:${i}"
          aria-pressed="${i === sel}" aria-label="${t('slotLabel', {n})}: ${card.rank}${card.suit}">${cardFace(card)}</button>`);
    } else {
      slots.push(`<button type="button" class="slot empty" data-slot="${i}" style="--i:${i}" tabindex="-1"
          aria-label="${t('slotEmptyLabel', {n})}"><span class="slot-plus" aria-hidden="true">+</span></button>`);
    }
  }
  $('hand').innerHTML = slots.join('');
  state.dealt = null;

  let status = state.message;
  if (!status && sel !== null) status = t('selectedSlot', {n: sel + 1});
  if (!status && cards.some(c => c.uncertain)) status = t('uncertainHint');
  $('hand-status').textContent = status;
  $('hand-status').classList.toggle('is-error', Boolean(state.message));
}

function renderPicker() {
  const cards = hand();
  const sel = state.selected[state.mode];
  $('suits').innerHTML = SUIT_LIST.map(s => `
    <button type="button" role="radio" class="suit-btn ${isRed(s) ? 'red' : 'black'}" data-suit="${s}"
      aria-checked="${s === state.suit}" tabindex="${s === state.suit ? 0 : -1}">${s}</button>`).join('');

  const full = sel === null && cards.length >= HAND_SIZE;
  const rankButtons = RANKS.map(r => {
    const taken = conflictOf(cards, cardFor(cards, r, sel), sel) !== '';
    return `<button type="button" class="rank-btn ${isRed(state.suit) ? 'red' : 'black'}" data-rank="${r}"
      ${taken || full ? 'disabled' : ''} aria-label="${r}${state.suit}">${r}</button>`;
  });
  const removeLabel = sel !== null ? t('removeSelected') : t('removeLast');
  rankButtons.push(`<button type="button" class="rank-btn remove-btn" data-remove ${cards.length ? '' : 'disabled'}
      aria-label="${removeLabel}" title="${removeLabel}">
      <svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22"><path fill="currentColor" d="M21 5H9.4a2 2 0 0 0-1.5.7L2.6 12l5.3 6.3a2 2 0 0 0 1.5.7H21a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1Zm-4.3 10.3-1.4 1.4L13 14.4l-2.3 2.3-1.4-1.4 2.3-2.3-2.3-2.3 1.4-1.4 2.3 2.3 2.3-2.3 1.4 1.4-2.3 2.3 2.3 2.3Z"/></svg>
    </button>`);
  $('ranks').innerHTML = rankButtons.join('');
  $('clear-btn').disabled = cards.length === 0;
}

// logic.js 的错误转成当前语言（没有对应翻译时用原文）
function errorText(parsed) {
  const key = 'err_' + parsed.code;
  const text = t(key, parsed.params);
  return text === key ? parsed.error : text;
}

function miniCard(card, value) {
  const swapped = value !== undefined && value !== parseCard(card.rank).value;
  return `<span class="mini-wrap">${cardFace(card, 'mini')}${swapped ? `<span class="swap-tag">${t('asValue', {v: value})}</span>` : ''}</span>`;
}

function handName(info) {
  return info.key === 'niu' ? t('hand_niu', {n: info.niuValue}) : t('hand_' + info.key);
}

function splitView(cards, info) {
  const three = info.group.three.map(i => cards[i]);
  const two = info.group.two.map(i => cards[i]);
  const threeSum = info.group.threeValues.reduce((a, b) => a + b, 0);
  const twoSum = info.twoValues[0] + info.twoValues[1];
  return `<div class="split">
      <div class="split-group">
        <h3>${t('makeTen')}</h3>
        <div class="minis">${three.map((c, i) => miniCard(c, info.group.threeValues[i])).join('')}</div>
        <p>${t('sumIs', {n: threeSum})}</p>
      </div>
      <div class="split-group">
        <h3>${t('remaining')}</h3>
        <div class="minis">${two.map((c, i) => miniCard(c, info.twoValues[i])).join('')}</div>
        <p>${t('sumIs', {n: twoSum})}</p>
      </div>
    </div>`;
}

function renderBullResult() {
  const cards = hand();
  if (cards.length < HAND_SIZE) {
    const text = cards.length === 0 ? t('bullStart') : t('bullNeedMore', {n: HAND_SIZE - cards.length});
    return `<p class="result-empty">${text}</p>`;
  }
  const parsed = parseBullInput(cards.map(c => c.rank + c.suit).join(','));
  if (parsed.error) return `<p class="result-empty is-error">${errorText(parsed)}</p>`;
  const results = evaluateBullHand(parsed.cards);
  if (results.length === 0) {
    return `<div class="verdict"><span class="verdict-name">${t('noBull')}</span></div>
      <p class="verdict-note">${t('noBullHint')}</p>`;
  }
  const [best, ...others] = results;
  const usesSwap = results.some(r =>
    r.group.threeValues.some((v, i) => v !== parsed.cards[r.group.three[i]].value) ||
    r.twoValues.some((v, i) => v !== parsed.cards[r.group.two[i]].value));
  let html = `<div class="verdict">
      <span class="verdict-name">${handName(best)}</span>
      <span class="stamp stamp-${best.multiplier}">${t('times', {n: best.multiplier})}</span>
    </div>
    <p class="verdict-note">${t('handNote_' + best.key, {n: best.niuValue})}${usesSwap ? `<span class="note-sep"></span>${t('swapNote')}` : ''}</p>
    ${splitView(parsed.cards, best)}`;
  if (others.length) {
    html += `<details class="others">
        <summary>${t('otherCombos', {n: others.length})}</summary>
        <ul>${others.map(o => `<li>
          <div class="other-head"><span>${handName(o)}</span><span class="stamp stamp-small">${t('times', {n: o.multiplier})}</span></div>
          ${splitView(parsed.cards, o)}
        </li>`).join('')}</ul>
      </details>`;
  }
  return html;
}

function renderBjResult() {
  const cards = hand();
  if (cards.length === 0) return `<p class="result-empty">${t('bjStart')}</p>`;
  if (cards.length === 1) return `<p class="result-empty">${t('bjNeedMore')}</p>`;
  const parsed = parseBlackjackInput(cards.map(c => c.rank).join(','));
  if (parsed.error) return `<p class="result-empty is-error">${errorText(parsed)}</p>`;
  const score = blackjackBestScore(parsed.cards);
  const type = blackjackHandType(parsed.cards, score.sum);
  const odds = blackjackNextCardOdds(parsed.cards);
  const pct = (odds.bustProb * 100).toFixed(1);
  const busted = score.sum > 21;

  let advice = '';
  if (type.key === 'twoAces') advice = t('adviceTwoAces', {m: type.mult});
  else if (type.key === 'fiveDragon21') advice = t('adviceFiveDragon21', {m: type.mult});
  else if (type.key === 'fiveDragon') advice = t('adviceFiveDragon', {m: type.mult});
  else if (type.key === 'fiveBust') advice = t('adviceFiveBust', {m: type.mult});
  else if (busted) advice = t('adviceBust');
  else if (score.sum === 15) advice = t('advice15', {p: pct});
  else if (score.sum === 16) advice = t('advice16', {p: pct});

  const rule = t('rule_' + score.ruleKey, {n: score.high});
  const canDraw = cards.length < HAND_SIZE && !busted;
  return `<div class="verdict">
      <span class="total ${busted ? 'is-bust' : ''}"><span class="total-num">${score.sum}</span><span class="total-label">${busted ? t('bust') : t('total')}</span></span>
      <span class="stamp stamp-${type.mult}">${t('times', {n: type.mult})}</span>
    </div>
    <p class="verdict-note">${t('bjType_' + type.key)}${rule ? `<span class="note-sep"></span>${rule}` : ''}</p>
    ${canDraw ? `<div class="meter" role="img" aria-label="${t('bustChance')}: ${pct}%">
        <div class="meter-head"><span>${t('bustChance')}</span><strong>${pct}%</strong></div>
        <div class="meter-track"><div class="meter-fill" style="width:${pct}%"></div></div>
      </div>` : ''}
    ${advice ? `<p class="advice">${advice}</p>` : ''}
    ${canDraw ? `<details class="others">
        <summary>${t('oddsTable')}</summary>
        <table class="odds">
          <tbody>${odds.outcomes.map(o => `<tr>
            <th scope="row">${o.label}</th>
            <td>${t('afterDraw', {n: o.finalSum})}</td>
            <td class="${o.bust ? 'is-bust' : 'is-safe'}">${o.bust ? t('busted') : t('safe')}</td>
            <td class="num">${(o.prob * 100).toFixed(1)}%</td>
          </tr>`).join('')}</tbody>
        </table>
      </details>` : ''}`;
}

// 重画会换掉按钮，之后把焦点放回原来那个（键盘和读屏用户需要）
function keepFocus(update) {
  const el = document.activeElement;
  const attr = el && ['data-slot', 'data-suit', 'data-rank', 'data-remove'].find(a => el.hasAttribute(a));
  const selector = attr && `[${attr}="${el.getAttribute(attr)}"]`;
  update();
  if (!selector || el.isConnected) return;
  let next = document.querySelector(selector);
  // 原来的按钮变成不可用时，移到同一排下一个可用的
  if (next && next.disabled) {
    const buttons = [...next.parentElement.children];
    const i = buttons.indexOf(next);
    next = [...buttons.slice(i + 1), ...buttons.slice(0, i)].find(b => !b.disabled);
  }
  if (next) next.focus();
}

function render() {
  document.querySelectorAll('.tab').forEach(tab => {
    const active = tab.dataset.mode === state.mode;
    tab.setAttribute('aria-selected', String(active));
    tab.tabIndex = active ? 0 : -1;
    if (active) $('game').setAttribute('aria-labelledby', tab.id);
  });
  keepFocus(() => {
    renderHand();
    renderPicker();
  });
  // 只在手牌或语言变化时重画结果，避免收起已展开的"其他摆法"
  const resultKey = [state.mode, getLang(), hand().map(c => c.rank + c.suit).join(',')].join('|');
  if (resultKey !== render.lastResultKey) {
    render.lastResultKey = resultKey;
    $('result').innerHTML = state.mode === 'bull' ? renderBullResult() : renderBjResult();
  }
}

/* ---------- 拍照识牌 ---------- */

// session：每次开相机、拍照、选图、关闭都加一。异步结果回来时号码对不上就丢掉
const scan = {stream: null, cards: [], session: 0, queue: Promise.resolve()};

function setScanView(view) {
  // view: 'camera' | 'still' | 'review'
  $('scan-video').hidden = view !== 'camera';
  $('scan-still').hidden = view === 'camera';
  $('shutter-btn').hidden = view !== 'camera';
  $('use-btn').hidden = view !== 'review' || scan.cards.length === 0;
  $('retake-btn').hidden = view !== 'review';
  $('scan-found').hidden = view !== 'review' || scan.cards.length === 0;
}

const stopStream = stream => stream.getTracks().forEach(track => track.stop());

function stopCamera() {
  if (scan.stream) stopStream(scan.stream);
  scan.stream = null;
  $('scan-video').srcObject = null;
}

async function startCamera() {
  const id = ++scan.session;
  stopCamera();
  scan.cards = [];
  setScanView('camera');
  const status = $('scan-status');
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    status.textContent = t('cameraUnsupported');
    $('shutter-btn').hidden = true;
    return;
  }
  status.textContent = t('cameraStarting');
  try {
    const stream = await navigator.mediaDevices.getUserMedia({video: {facingMode: 'environment', width: {ideal: 1920}}})
      .catch(() => navigator.mediaDevices.getUserMedia({video: true}));
    // 等权限的时候用户可能已经关掉弹窗或改从相册选图，这时要马上关掉相机
    if (id !== scan.session) return stopStream(stream);
    scan.stream = stream;
    $('scan-video').srcObject = stream;
    status.textContent = '';
  } catch (err) {
    if (id !== scan.session) return;
    status.textContent = t('cameraUnavailable', {msg: err.message || err.name});
    $('shutter-btn').hidden = true;
  }
}

function openScan() {
  $('scan-dialog').showModal();
  getWorker().catch(() => {}); // 先下载识别引擎；失败的话识别时会再试一次并提示
  startCamera();
}

function closeScan() {
  scan.session++;
  stopCamera();
}

// 把照片画到预览画布；手机大图先缩小，超过浏览器画布上限会变成空白
function showStill(source) {
  const still = $('scan-still');
  const w = source.videoWidth || source.naturalWidth;
  const h = source.videoHeight || source.naturalHeight;
  const scale = Math.min(1, MAX_IMAGE_SIDE / Math.max(w, h));
  still.width = Math.round(w * scale);
  still.height = Math.round(h * scale);
  still.getContext('2d').drawImage(source, 0, 0, still.width, still.height);
  setScanView('still');
  return still;
}

function runOcr(source) {
  const id = ++scan.session;
  const stale = () => id !== scan.session;
  const status = $('scan-status');
  scan.cards = [];
  status.textContent = typeof Tesseract === 'undefined' ? t('ocrLoading') : t('ocrWorking', {p: 0});
  // 识别引擎一次只能处理一张图，所以排队；轮到时已经过时的直接跳过
  scan.queue = scan.queue.then(async () => {
    if (stale()) return;
    try {
      const detected = await recognizeCards(source, p => {
        if (!stale()) status.textContent = t('ocrWorking', {p: Math.round(p * 100)});
      });
      if (stale()) return;
      scan.cards = assignSuits(detected, HAND_SIZE);
      if (scan.cards.length === 0) {
        status.textContent = t('ocrNone');
      } else {
        status.textContent = t('ocrFound', {n: scan.cards.length}) +
          (detected.length > HAND_SIZE ? ' ' + t('ocrMore', {n: HAND_SIZE}) : '');
        $('scan-cards').innerHTML = scan.cards.map(c => cardFace(c, 'mini')).join('');
      }
    } catch (err) {
      if (stale()) return;
      status.textContent = t('ocrFailed', {msg: err.message || String(err)});
    }
    setScanView('review');
  });
  return scan.queue;
}

function takePhoto() {
  const video = $('scan-video');
  if (!video.videoWidth) return;
  const still = showStill(video);
  stopCamera();
  runOcr(still);
}

function choosePhoto(file) {
  if (!file) return;
  const id = ++scan.session;
  stopCamera();
  const img = new Image();
  const url = URL.createObjectURL(file);
  img.onload = () => {
    URL.revokeObjectURL(url);
    if (id === scan.session) runOcr(showStill(img));
  };
  img.onerror = () => {
    URL.revokeObjectURL(url);
    if (id !== scan.session) return;
    scan.cards = [];
    setScanView('review');
    $('scan-status').textContent = t('photoUnreadable');
  };
  img.src = url;
}

function useScannedCards() {
  state.hands[state.mode] = scan.cards.map(c => ({...c}));
  state.selected[state.mode] = null;
  state.message = '';
  $('scan-dialog').close();
  render();
}

/* ---------- 事件 ---------- */

// 单选组和标签页：方向键在选项间移动并选中
function arrowNav(container, selector, activate) {
  container.addEventListener('keydown', e => {
    const step = {ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1}[e.key];
    if (!step) return;
    const items = [...container.querySelectorAll(selector)];
    const i = items.indexOf(document.activeElement);
    if (i < 0) return;
    e.preventDefault();
    const next = items[(i + step + items.length) % items.length];
    next.focus();
    activate(next);
  });
}

function chooseMode(mode) {
  state.mode = mode;
  state.message = '';
  render();
}

function bindEvents() {
  $('lang-btn').addEventListener('click', () => {
    setLang(getLang() === 'zh' ? 'en' : 'zh');
    state.message = ''; // 提示文字是旧语言的
    render();
  });
  document.querySelectorAll('.tab').forEach(tab => {
    tab.addEventListener('click', () => chooseMode(tab.dataset.mode));
  });
  arrowNav(document.querySelector('.tabs'), '.tab', tab => chooseMode(tab.dataset.mode));
  arrowNav($('suits'), '[data-suit]', btn => chooseSuit(btn.dataset.suit));
  $('hand').addEventListener('click', e => {
    const slot = e.target.closest('[data-slot]');
    if (slot) toggleSlot(Number(slot.dataset.slot));
  });
  $('suits').addEventListener('click', e => {
    const btn = e.target.closest('[data-suit]');
    if (btn) chooseSuit(btn.dataset.suit);
  });
  $('ranks').addEventListener('click', e => {
    const btn = e.target.closest('button');
    if (!btn || btn.disabled) return;
    if (btn.hasAttribute('data-remove')) removeCard();
    else placeCard(btn.dataset.rank);
  });
  $('clear-btn').addEventListener('click', clearHand);
  $('scan-btn').addEventListener('click', openScan);
  $('scan-close').addEventListener('click', () => $('scan-dialog').close());
  $('scan-dialog').addEventListener('close', closeScan);
  $('shutter-btn').addEventListener('click', takePhoto);
  $('retake-btn').addEventListener('click', startCamera);
  $('use-btn').addEventListener('click', useScannedCards);
  $('file-input').addEventListener('change', e => {
    choosePhoto(e.target.files[0]);
    e.target.value = '';
  });

  // 键盘：S/H/D/C 选花色，A 2-9 0(或T) J Q K 选点数，退格删除
  document.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey || $('scan-dialog').open) return;
    if (e.target.closest('input, textarea')) return;
    const key = e.key.toUpperCase();
    const suitKeys = {S: '♠', H: '♥', D: '♦', C: '♣'};
    if (suitKeys[key]) { chooseSuit(suitKeys[key]); return; }
    if (key === 'BACKSPACE' || key === 'DELETE') { removeCard(); return; }
    if (key === '0' || key === 'T') { placeCard('10'); return; }
    if (RANKS.includes(key)) placeCard(key);
  });
}

setLang(getLang());
bindEvents();
render();
