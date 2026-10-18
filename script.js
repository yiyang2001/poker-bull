// 页面交互：读取输入、显示结果。牌型规则在 logic.js 中（需先加载）

// 转义HTML，防止输入内容被当作标签渲染
function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
}

// 主计算函数
function calculate() {
  // 统一从文本框读取（点选面板会把选中的牌同步到文本框）
  const parsed = parseBullInput(document.getElementById("cards").value);
  if (parsed.error) {
    alert(parsed.error);
    return;
  }
  const cards = parsed.cards;
  const results = evaluateBullHand(cards);
  
  const resultList = document.getElementById("result");
  resultList.innerHTML = "";
  
  if (results.length === 0) {
    const li = document.createElement("div");
    li.className = "result-item";
    li.innerHTML = '<span class="result-main">无牛</span>';
    resultList.appendChild(li);
    return;
  }
  
  // 显示结果（简化版 + Info 按钮）
  results.forEach((info) => {
    const div = document.createElement("div");
    div.className = "result-item";
    
    const group = info.group;
    const twoStr = (group && cards) ? group.two.map(i => cards[i].original).join(', ') : '';
    const threeStr = (group && cards) ? group.three.map(i => cards[i].original).join(', ') : '';
    
    const descSpan = document.createElement("span");
    descSpan.className = "result-desc";
    descSpan.textContent = info.desc;
    
    const cardsCol = document.createElement("div");
    cardsCol.className = "cards-col";
    const top = document.createElement("div");
    top.className = "cards-two";
    top.textContent = twoStr;
    const bot = document.createElement("div");
    bot.className = "cards-three";
    bot.textContent = threeStr;
    cardsCol.appendChild(top);
    cardsCol.appendChild(bot);
    
    // Info 按钮
    const infoBtn = document.createElement("button");
    infoBtn.className = "info-btn";
    infoBtn.textContent = "ℹ️";
    infoBtn.setAttribute("aria-label", "详细解释");
    infoBtn.onclick = () => openInfoModal(info, cards);
    
    div.appendChild(descSpan);
    div.appendChild(cardsCol);
    div.appendChild(infoBtn);
    resultList.appendChild(div);
  });
}

// 打开详细解释弹窗
function openInfoModal(info, cards) {
  const modal = document.getElementById('info-modal');
  const title = document.getElementById('modal-title');
  const body = document.getElementById('modal-body');
  
  title.textContent = info.desc;
  
  const group = info.group;
  let html = '';
  
  if (info.desc.includes('五只公')) {
    const allCards = cards.map(c => escapeHtml(c.original)).join(', ');
    html = `
      <div class="mc-grid">
        <div class="mc-block full">
          <div class="mc-label">五只公</div>
          <div class="mc-cards">${allCards}</div>
          <div class="mc-badge">5倍 · 全部 J/Q/K</div>
        </div>
      </div>
      <div class="mc-footer">${info.desc}</div>
    `;
  } else if (group) {
    const threeCards = group.three.map(i => cards[i]);
    const twoCards = group.two.map(i => cards[i]);
    // 使用实际计算时的点数（含3↔6转换）
    const threeVals = group.threeValues;
    const twoVals = info.twoValues;
    // 被转换的牌标注为 "6♠(当3)"
    const label = (c, v) => escapeHtml(c.original) + (v !== c.value ? `(当${v})` : '');
    const threeStr = threeCards.map((c, i) => label(c, threeVals[i])).join(' + ');
    const twoStr = twoCards.map((c, i) => label(c, twoVals[i])).join(' + ');
    const threeSum = threeVals.reduce((a,b)=>a+b,0);
    const twoSumVal = twoVals.reduce((a,b)=>a+b,0);
    const niuVal = info.niuValue;
    const threeConv = threeCards.some((c, i) => threeVals[i] !== c.value);
    const twoConv = twoCards.some((c, i) => twoVals[i] !== c.value);
    const convNote = (threeConv || twoConv) ? '（已使用 3↔6 转换）' : '';
    const convTag = '<span class="mc-tag">3↔6</span>';

    html = `
      <div class="mc-grid">
        <div class="mc-block">
          <div class="mc-label">三张凑10</div>
          <div class="mc-cards">${threeStr} ${threeConv ? convTag : ''}</div>
          <div class="mc-badge">和 = ${threeSum}</div>
        </div>
        <div class="mc-block">
          <div class="mc-label">剩余两张</div>
          <div class="mc-cards">${twoStr} ${twoConv ? convTag : ''}</div>
          <div class="mc-badge">和 = ${twoSumVal} → ${niuVal === 0 ? '牛牛' : '牛' + niuVal}</div>
        </div>
      </div>
      <div class="mc-footer">${info.desc}${convNote ? ' · ' + convNote.trim() : ''}</div>
    `;
  } else {
    html = '<div class="step">无法解析组合</div>';
  }
  
  body.innerHTML = html;
  modal.classList.add('open');
}

// 关闭弹窗
function closeInfoModal() {
  const modal = document.getElementById('info-modal');
  modal.classList.remove('open');
}

// 点击遮罩关闭
document.addEventListener('click', (e) => {
  const modal = document.getElementById('info-modal');
  if (e.target === modal) {
    modal.classList.remove('open');
  }
});

// 为了向后兼容，保留全局函数名 calculate
window.calculate = calculate;
/* 21点助手 */
function switchTab(mode) {
  document.getElementById('bull-panel').classList.toggle('hidden', mode !== 'bull');
  document.getElementById('blackjack-panel').classList.toggle('hidden', mode !== '21');
  document.getElementById('tab-bull').classList.toggle('active', mode === 'bull');
  document.getElementById('tab-bull').setAttribute('aria-selected', mode === 'bull');
  document.getElementById('tab-21').classList.toggle('active', mode === '21');
  document.getElementById('tab-21').setAttribute('aria-selected', mode === '21');
}

function calculateBlackjack() {
  var parsed = parseBlackjackInput(document.getElementById('bj-cards').value);
  if (parsed.error) { document.getElementById('bj-result').innerHTML = '<div style="color:#c62828">' + escapeHtml(parsed.error) + '</div>'; return; }
  var cardObjs = parsed.cards;
  var n = cardObjs.length;
  var bestInfo = blackjackBestScore(cardObjs);
  var sum = bestInfo.sum;
  var aRule = bestInfo.rule;
  var handType = blackjackHandType(cardObjs, sum);
  var mult = handType.mult;
  var label = handType.label;
  var twoAces = handType.twoAces;
  var odds = blackjackNextCardOdds(cardObjs);
  var bustProb = odds.bustProb;
  var probTable = odds.outcomes.map(function(o) {
    return '<div class="prob-row"><span class="prob-label">' + o.label + '</span><span class="prob-val">补到后 ' + o.finalSum + ' 分' + (o.bust ? ' <span style="color:#c62828;font-weight:700;">爆牌</span>' : ' <span style="color:#2e7d32;font-weight:700;">安全</span>') + '</span><span class="prob-tag">' + (o.prob*100).toFixed(1) + '%</span></div>';
  }).join('');
  var pct = (bustProb * 100).toFixed(1);
  var resultHTML = '<div style="font-size:0.95rem;line-height:1.6;"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:0.5rem;"><strong>当前总分：<span style="font-size:1.25rem;color:' + (sum > 21 ? '#c62828' : '#111827') + '">' + sum + '</span></strong><span style="font-weight:700;color:' + (mult > 1 ? '#c62828' : '#111827') + '">' + mult + '倍 · ' + label + '</span></div><div style="font-size:0.8rem;color:#555;margin-bottom:0.35rem;"><strong>A 规则：</strong> ' + aRule + '</div><div style="font-size:0.8rem;color:#555;margin-bottom:0.35rem;"><strong>手牌数：</strong> ' + n + ' 张</div><div style="font-size:0.85rem;color:#555;margin-bottom:0.5rem;"><strong>爆牌概率（下一张）：</strong> <span style="font-weight:700;color:' + (parseFloat(pct) > 50 ? '#c62828' : '#2e7d32') + '">' + pct + '%</span></div>';
  if (sum === 15) {
    resultHTML += '<div style="font-size:0.8rem;padding:0.35rem;background:#fff8e1;border-radius:0.5rem;border-left:3px solid #f59e0b;"><strong>15分节点建议：</strong> 撤退保底（安全），补牌爆牌风险约 <strong>' + pct + '%</strong>。建议：若无把握，优先撤退。</div>';
  } else if (sum === 16) {
    resultHTML += '<div style="font-size:0.8rem;padding:0.35rem;background:#fff8e1;border-radius:0.5rem;border-left:3px solid #f59e0b;"><strong>16分节点建议：</strong> 已达起步线，爆牌风险约 <strong>' + pct + '%</strong>。建议：优先停牌保本；追求收益时谨慎补牌。</div>';
  } else if (sum > 21) {
    resultHTML += '<div style="font-size:0.8rem;padding:0.35rem;background:#ffebee;border-radius:0.5rem;border-left:3px solid #c62828;"><strong>已爆点：</strong> 当前总分超过 21。若为 5 张牌，适用爆点惩罚规则（' + mult + '倍）。</div>';
  } else if (n === 5 && sum === 21) {
    resultHTML += '<div style="font-size:0.8rem;padding:0.35rem;background:#e8f5e9;border-radius:0.5rem;border-left:3px solid #2e7d32;"><strong>顶级牌型：</strong> 五龙21点（' + mult + '倍）！</div>';
  } else if (n === 5 && sum <= 21) {
    resultHTML += '<div style="font-size:0.8rem;padding:0.35rem;background:#e8f5e9;border-radius:0.5rem;border-left:3px solid #2e7d32;"><strong>五龙达成：</strong> 5 张未爆点（' + mult + '倍）。</div>';
  }
  if (twoAces) {
    resultHTML += '<div style="font-size:0.8rem;padding:0.35rem;background:#e3f2fd;border-radius:0.5rem;border-left:3px solid #2196f3;margin-top:0.35rem;"><strong>特殊牌型：</strong> 双 A（' + mult + '倍）！</div>';
  }
  resultHTML += '</div>';
  document.getElementById('bj-result').innerHTML = resultHTML;
  window._21probTable = probTable;
  window._21sum = sum;
  window._21pct = pct;
  window._21mult = mult;
  window._21label = label;
}

function open21Info() {
  var body = document.getElementById('modal-body');
  var title = document.getElementById('modal-title');
  title.textContent = '21点 — 抽牌概率详情';
  var tbl = window._21probTable || '<div>请先计算</div>';
  body.innerHTML = '<div style="display:block;padding:0.25rem 0;"><div style="font-size:0.85rem;line-height:1.5;">' + tbl + '</div></div>';
  if (window._21label) {
    body.innerHTML += '<div style="margin-top:0.75rem;padding-top:0.5rem;border-top:1px solid var(--border);font-weight:700;font-size:1rem;color:var(--text-main);">' + window._21label + ' · 当前 ' + window._21sum + ' 分 · 爆牌风险 ' + window._21pct + '%</div>';
  }
  document.getElementById('info-modal').classList.add('open');
}

// clear21 / undo21 定义在 index.html 的21点点选面板中（与选牌状态放在一起）
window.switchTab = switchTab;
window.calculateBlackjack = calculateBlackjack;

window.openCamModal = function() {
  var modal = document.getElementById('cam-modal');
  var video = document.getElementById('cam-video');
  modal.style.display = 'flex';
  if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
    navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } })
      .catch(function() { return navigator.mediaDevices.getUserMedia({ video: true }); })
      .then(function(stream) {
        video.srcObject = stream;
        video.play();
        document.getElementById('cam-status').textContent = '实时取景中 — 对准手牌，点击快门拍照';
        window.camStream = stream;
      })
      .catch(function(err) {
        document.getElementById('cam-status').textContent = '无法访问相机：' + err.message + '（请检查权限）';
      });
  } else {
    document.getElementById('cam-status').textContent = '浏览器不支持相机访问';
  }
};
window.closeCamModal = function() {
  var modal = document.getElementById('cam-modal');
  var video = document.getElementById('cam-video');
  modal.style.display = 'none';
  if (window.camStream) { window.camStream.getTracks().forEach(function(t){ t.stop(); }); window.camStream = null; }
  video.srcObject = null;
};
window.shutterCapture = function() {
  var video = document.getElementById('cam-video');
  var canvas = document.createElement('canvas');
  canvas.width = video.videoWidth || 640;
  canvas.height = video.videoHeight || 480;
  var ctx = canvas.getContext('2d');
  ctx.drawImage(video, 0, 0);
  // Best-effort: try basic parsing via a quick visual count (not real AI) + manual fallback
  var status = document.getElementById('cam-status');
  status.innerHTML = '已捕获（内存处理，不保存相册）<br>识别功能需后端模型，本模块暂提供手动输入支持';
  // Try to fill a basic result using image data URL (for future integration)
  try {
    var dataURL = canvas.toDataURL('image/png');
    // For demo: just log that image is captured (real parsing requires backend)
    console.log('Captured frame length:', dataURL.length);
  } catch(e) {}
  // Auto-close after brief delay
  setTimeout(function(){ window.closeCamModal(); }, 2500);
};

window.open21Info = open21Info;
