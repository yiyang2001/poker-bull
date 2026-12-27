// 拍照识牌：用 Tesseract.js 读点数，用墨水颜色分红黑花色
// 识别引擎在第一次使用时才从 CDN 加载

const TESSERACT_SRC = 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js';
// CDN 上的文件被改动时浏览器会拒绝执行；升级版本时要一起更新
const TESSERACT_HASH = 'sha384-GJqSu7vueQ9qN0E9yLPb3Wtpd7OrgK8KmYzC8T1IysG1bcvxvIO4qtYR/D3A991F';
const MAX_IMAGE_SIDE = 1800; // 识别用图片的最长边
const RANK_PATTERN = /10|[A2-9JQK]/g;
const MIN_CONFIDENCE = 30;

let tesseractLoading = null;
let workerPromise = null;

function loadTesseract() {
  if (typeof Tesseract !== 'undefined') return Promise.resolve();
  if (!tesseractLoading) {
    tesseractLoading = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = TESSERACT_SRC;
      script.integrity = TESSERACT_HASH;
      script.crossOrigin = 'anonymous';
      script.onload = resolve;
      script.onerror = () => {
        script.remove();
        tesseractLoading = null;
        reject(new Error('could not load tesseract.js'));
      };
      document.head.appendChild(script);
    });
  }
  return tesseractLoading;
}

// 只创建一次 worker，之后重复使用
function getWorker() {
  if (!workerPromise) {
    workerPromise = (async () => {
      await loadTesseract();
      const worker = await Tesseract.createWorker('eng', 1);
      await worker.setParameters({
        tessedit_char_whitelist: 'A23456789JQK10',
        tessedit_pageseg_mode: '11', // 稀疏文字：牌角的点数分散在图里
      });
      return worker;
    })().catch(err => {
      workerPromise = null;
      throw err;
    });
  }
  return workerPromise;
}

// 把图片画到画布上，最长边缩放到 maxSide（小图会放大，利于识别）
function imageToCanvas(source, maxSide = MAX_IMAGE_SIDE) {
  const w = source.videoWidth || source.naturalWidth || source.width;
  const h = source.videoHeight || source.naturalHeight || source.height;
  const scale = maxSide / Math.max(w, h);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  canvas.getContext('2d', {willReadFrequently: true}).drawImage(source, 0, 0, canvas.width, canvas.height);
  return canvas;
}

// Otsu 阈值：把灰度直方图分成暗、亮两类的最佳分界
function otsuThreshold(gray) {
  const hist = new Array(256).fill(0);
  for (let i = 0; i < gray.length; i++) hist[gray[i]]++;
  let sum = 0;
  for (let i = 0; i < 256; i++) sum += i * hist[i];
  let sumB = 0, wB = 0, best = 0, threshold = 128;
  for (let i = 0; i < 256; i++) {
    wB += hist[i];
    if (!wB) continue;
    const wF = gray.length - wB;
    if (!wF) break;
    sumB += i * hist[i];
    const mB = sumB / wB, mF = (sum - sumB) / wF;
    const between = wB * wF * (mB - mF) ** 2;
    if (between > best) { best = between; threshold = i; }
  }
  return threshold;
}

// 牌面（白色）像素：比 Otsu 阈值亮、颜色不鲜艳
function whiteMask(data, count) {
  const gray = new Uint8Array(count);
  for (let i = 0; i < count; i++) {
    gray[i] = Math.round(0.299 * data[i * 4] + 0.587 * data[i * 4 + 1] + 0.114 * data[i * 4 + 2]);
  }
  const threshold = Math.max(110, otsuThreshold(gray));
  const mask = new Uint8Array(count);
  for (let i = 0; i < count; i++) {
    const r = data[i * 4], g = data[i * 4 + 1], b = data[i * 4 + 2];
    mask[i] = gray[i] > threshold && Math.max(r, g, b) - Math.min(r, g, b) < 70 ? 1 : 0;
  }
  return mask;
}

// 做给 OCR 的黑字白底图：和图片边缘连着的非白色区域是桌面背景，涂成白色，
// 只留下牌上的墨水；四周再加白边（Tesseract 需要字周围有空白）
// flood=false 时不去背景（裁在牌面内的小图，字可能碰到边，不能当背景擦掉）
function inkImage(colorCanvas, pad = 24, flood = true) {
  const {width, height} = colorCanvas;
  const count = width * height;
  const data = colorCanvas.getContext('2d', {willReadFrequently: true}).getImageData(0, 0, width, height).data;
  const white = whiteMask(data, count);
  const background = new Uint8Array(count);
  const stack = [];
  const seed = i => { if (!white[i] && !background[i]) { background[i] = 1; stack.push(i); } };
  if (flood) {
    for (let x = 0; x < width; x++) { seed(x); seed(count - width + x); }
    for (let y = 0; y < height; y++) { seed(y * width); seed(y * width + width - 1); }
  }
  while (stack.length) {
    const p = stack.pop();
    const x = p % width;
    if (x > 0) seed(p - 1);
    if (x < width - 1) seed(p + 1);
    if (p >= width) seed(p - width);
    if (p < count - width) seed(p + width);
  }
  const out = document.createElement('canvas');
  out.width = width + pad * 2;
  out.height = height + pad * 2;
  const ctx = out.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, out.width, out.height);
  const img = ctx.getImageData(pad, pad, width, height);
  for (let i = 0; i < count; i++) {
    const v = !white[i] && !background[i] ? 0 : 255;
    img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v;
    img.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, pad, pad);
  return out;
}

// 看框内墨水的颜色：'red' / 'black' / null（看不出）
function sampleInkColor(colorCanvas, bbox) {
  const x = Math.max(0, bbox.x0), y = Math.max(0, bbox.y0);
  const w = Math.min(colorCanvas.width - x, bbox.x1 - bbox.x0);
  const h = Math.min(colorCanvas.height - y, bbox.y1 - bbox.y0);
  if (w <= 0 || h <= 0) return null;
  const data = colorCanvas.getContext('2d', {willReadFrequently: true}).getImageData(x, y, w, h).data;
  let ink = 0, redness = 0;
  for (let p = 0; p < data.length; p += 4) {
    const r = data[p], g = data[p + 1], b = data[p + 2];
    if (0.299 * r + 0.587 * g + 0.114 * b > 170) continue; // 跳过白底
    ink++;
    redness += r - Math.max(g, b);
  }
  if (ink < 6) return null;
  return redness / ink > 45 ? 'red' : 'black';
}

// 把 OCR 的词转成点数候选：[{rank, confidence, bbox}]
// words: [{text, confidence, bbox: {x0, y0, x1, y1}}]
function wordsToRanks(words) {
  const found = [];
  for (const word of words) {
    if (word.confidence < MIN_CONFIDENCE) continue;
    const text = word.text.replace(/\s/g, '').toUpperCase();
    const matches = text.match(RANK_PATTERN);
    if (!matches) continue;
    // 一个词里有多个点数时，按字符位置平分框
    const width = word.bbox.x1 - word.bbox.x0;
    let offset = 0;
    for (const rank of matches) {
      const start = text.indexOf(rank, offset);
      offset = start + rank.length;
      found.push({
        rank,
        confidence: word.confidence,
        bbox: {
          x0: word.bbox.x0 + Math.round(width * start / text.length),
          x1: word.bbox.x0 + Math.round(width * offset / text.length),
          y0: word.bbox.y0,
          y1: word.bbox.y1,
        },
      });
    }
  }
  // 同一张牌可能被读到两次（框重叠），保留置信度高的
  const merged = [];
  for (const cand of found.sort((a, b) => b.confidence - a.confidence)) {
    const cx = (cand.bbox.x0 + cand.bbox.x1) / 2, cy = (cand.bbox.y0 + cand.bbox.y1) / 2;
    const size = cand.bbox.y1 - cand.bbox.y0;
    const dup = merged.some(m => m.rank === cand.rank &&
      Math.abs((m.bbox.x0 + m.bbox.x1) / 2 - cx) < size &&
      Math.abs((m.bbox.y0 + m.bbox.y1) / 2 - cy) < size);
    if (!dup) merged.push(cand);
  }
  // 按从左到右排列
  return merged.sort((a, b) => a.bbox.x0 - b.bbox.x0);
}

// 给识别出的牌分配花色：只知道红黑，所以先选不会误判出特殊牌型的花色
// （黑色先给♣，避免误判牛冬菇的♠A），并避免同一张牌出现两次
// detected: [{rank, color}]，返回 [{rank, suit, uncertain: true}]
function assignSuits(detected, limit) {
  const pools = {red: ['♦', '♥'], black: ['♣', '♠'], unknown: ['♣', '♦', '♠', '♥']};
  const used = new Set();
  const rankCount = {};
  const cards = [];
  for (const d of detected) {
    if (cards.length >= limit) break;
    if ((rankCount[d.rank] || 0) >= 4) continue;
    const pool = pools[d.color] || pools.unknown;
    const suit = pool.find(s => !used.has(d.rank + s)) || pools.unknown.find(s => !used.has(d.rank + s));
    used.add(d.rank + suit);
    rankCount[d.rank] = (rankCount[d.rank] || 0) + 1;
    cards.push({rank: d.rank, suit, uncertain: true});
  }
  return cards;
}

// 找出图里白色的牌面区域（连通块），返回 [{x, y, w, h}]（原图坐标，从左到右）
function findCardBoxes(colorCanvas) {
  const scale = 320 / Math.max(colorCanvas.width, colorCanvas.height);
  const w = Math.round(colorCanvas.width * scale), h = Math.round(colorCanvas.height * scale);
  const small = document.createElement('canvas');
  small.width = w;
  small.height = h;
  const ctx = small.getContext('2d', {willReadFrequently: true});
  ctx.drawImage(colorCanvas, 0, 0, w, h);
  const data = ctx.getImageData(0, 0, w, h).data;
  const mask = whiteMask(data, w * h);
  const boxes = [];
  const stack = [];
  for (let start = 0; start < mask.length; start++) {
    if (mask[start] !== 1) continue;
    let x0 = w, y0 = h, x1 = 0, y1 = 0, area = 0;
    mask[start] = 2;
    stack.push(start);
    while (stack.length) {
      const p = stack.pop();
      const x = p % w, y = (p - x) / w;
      area++;
      if (x < x0) x0 = x; if (x > x1) x1 = x;
      if (y < y0) y0 = y; if (y > y1) y1 = y;
      for (const q of [p - 1, p + 1, p - w, p + w]) {
        if (q < 0 || q >= mask.length || mask[q] !== 1) continue;
        if ((q === p - 1 || q === p + 1) && Math.floor(q / w) !== y) continue;
        mask[q] = 2;
        stack.push(q);
      }
    }
    const bw = x1 - x0 + 1, bh = y1 - y0 + 1;
    // 太小的是杂点；占满整张图的说明背景本身是白的，不适合用这个方法
    if (area < w * h * 0.004 || bw * bh > w * h * 0.8) continue;
    boxes.push({x: x0 / scale, y: y0 / scale, w: bw / scale, h: bh / scale});
  }
  return boxes.sort((a, b) => a.x - b.x);
}

// 裁出一块并放大到 targetHeight 高
function cropCanvas(src, x, y, w, h, targetHeight) {
  const scale = targetHeight / h;
  const out = document.createElement('canvas');
  out.width = Math.max(1, Math.round(w * scale));
  out.height = Math.max(1, Math.round(h * scale));
  out.getContext('2d', {willReadFrequently: true}).drawImage(src, x, y, w, h, 0, 0, out.width, out.height);
  return out;
}

// 读一张牌左上角的点数，返回 {rank, color} 或 null
// 单个字的整页置信度常是 0，所以这里不看置信度：读错的牌用户可以在手牌里改
async function readCorner(worker, colorCanvas, box) {
  // 点数在左上角，下面是小花色；略微内缩避开牌的圆角和桌面
  const inset = box.w * 0.025;
  const corner = cropCanvas(colorCanvas, box.x + inset, box.y + inset, box.w * 0.42, box.h * 0.34, 200);
  await worker.setParameters({tessedit_pageseg_mode: '6'}); // 文字块：点数一行、花色一行
  const {data} = await worker.recognize(inkImage(corner, 24, false));
  // 取最上面一行的第一个点数（下面的小花色可能被误读成字母）
  // 牌角不会有单独的 1，读到 1 就是 10 的 0 没认出来
  for (const line of (data.text || '').toUpperCase().split('\n')) {
    const match = line.replace(/\s/g, '').match(/10|[A2-9JQK]|1/);
    if (match) {
      const rank = match[0] === '1' ? '10' : match[0];
      return {rank, color: sampleInkColor(corner, {x0: 0, y0: 0, x1: corner.width, y1: corner.height})};
    }
  }
  return null;
}

// 叠在一起的牌（扇形）：每张牌的左上角沿着这一块的上沿排开。
// 用几种裁法各读一次，按位置合并。返回 [{rank, color}]（从左到右）
const REGION_PASSES = [
  {band: 0.6, psm: '6'},
  {band: 0.35, psm: '6'},
  {band: 0.35, psm: '11'},
];
const REGION_CARD_HEIGHT = 600; // 缩放到单张牌约这么高时 Tesseract 读得最好

async function readRegion(worker, colorCanvas, box, onStep) {
  const pad = 24;
  const scale = REGION_CARD_HEIGHT / (box.h * 0.85);
  const hits = [];
  for (const pass of REGION_PASSES) {
    const crop = cropCanvas(colorCanvas, box.x, box.y, box.w, box.h * pass.band, box.h * pass.band * scale);
    const k = crop.height / (box.h * pass.band); // 实际缩放比例
    await worker.setParameters({tessedit_pageseg_mode: pass.psm});
    const {data} = await worker.recognize(inkImage(crop, pad));
    for (const c of wordsToRanks(data.words || [])) {
      const b = {x0: c.bbox.x0 - pad, y0: c.bbox.y0 - pad, x1: c.bbox.x1 - pad, y1: c.bbox.y1 - pad};
      hits.push({
        rank: c.rank,
        confidence: c.confidence,
        // 换回原图坐标，不同裁法读到的同一个字才能对上
        cx: box.x + (b.x0 + b.x1) / 2 / k,
        cy: box.y + (b.y0 + b.y1) / 2 / k,
        size: (b.y1 - b.y0) / k,
        color: sampleInkColor(crop, b),
      });
    }
    if (onStep) onStep();
  }
  return mergeHits(hits);
}

// 合并几次读到的同一个字：同点数、位置相近的只留置信度最高的
function mergeHits(hits) {
  const kept = [];
  for (const h of hits.slice().sort((a, b) => b.confidence - a.confidence)) {
    const dup = kept.some(k => k.rank === h.rank && Math.hypot(k.cx - h.cx, k.cy - h.cy) < Math.max(k.size, h.size) * 1.2);
    if (!dup) kept.push(h);
  }
  return kept.sort((a, b) => a.cx - b.cx).map(h => ({rank: h.rank, color: h.color}));
}

// 识别一张图里的牌，返回 [{rank, color}]（从左到右）
// 1. 找出每张白色牌面：单张竖放的读左上角
// 2. 叠在一起（扇形）的读那一块的上半部分（下半部分是倒着的点数，6 会读成 9）
// 3. 都没找到就把整张图当一块来读
async function recognizeCards(source, onProgress) {
  const colorCanvas = imageToCanvas(source);
  const worker = await getWorker();
  const boxes = findCardBoxes(colorCanvas);
  const isPortrait = box => box.w / box.h < 0.95; // 单张竖放的牌约 0.71
  // 进度按识别次数算：单张读一次，叠牌区域每种裁法读一次
  const total = boxes.reduce((n, box) => n + (isPortrait(box) ? 1 : REGION_PASSES.length), 0) || REGION_PASSES.length;
  let done = 0;
  const step = () => { if (onProgress) onProgress(Math.min(1, ++done / total)); };
  const found = [];
  for (const box of boxes) {
    if (isPortrait(box)) {
      const card = await readCorner(worker, colorCanvas, box);
      if (card) found.push(card);
      step();
    } else {
      found.push(...await readRegion(worker, colorCanvas, box, step));
    }
  }
  if (found.length === 0) {
    const whole = {x: 0, y: 0, w: colorCanvas.width, h: colorCanvas.height};
    found.push(...await readRegion(worker, colorCanvas, whole, step));
  }
  return found;
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = {wordsToRanks, assignSuits, mergeHits};
}
