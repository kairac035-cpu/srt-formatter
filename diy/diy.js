(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const box = $('dy-parts');
  function addPart(name = '', len = '', n = 1) {
    const r = document.createElement('div'); r.className = 'row-inputs part-row';
    r.innerHTML = `<input type="text" class="p-name" placeholder="パーツ名" aria-label="パーツ名">
      <input class="num p-len" type="number" min="1" step="1" aria-label="長さ（mm）"> mm ×
      <input class="num p-n" type="number" min="1" step="1" aria-label="本数"> 本
      <button type="button" class="p-del" aria-label="このパーツを削除">削除</button>`;
    r.querySelector('.p-name').value = name; r.querySelector('.p-len').value = len; r.querySelector('.p-n').value = n;
    r.querySelector('.p-del').addEventListener('click', () => r.remove());
    box.appendChild(r);
  }
  addPart('天板', 900, 3); addPart('脚', 700, 4); addPart('つなぎ', 400, 4);
  $('dy-add').addEventListener('click', () => addPart());
  $('dy-stock').addEventListener('change', () => { $('dy-custom-wrap').hidden = $('dy-stock').value !== 'custom'; });
  function run() {
    const L = $('dy-stock').value === 'custom' ? parseFloat($('dy-custom').value) : parseFloat($('dy-stock').value);
    const kerf = parseFloat($('dy-kerf').value) || 0, trim = parseFloat($('dy-trim').value) || 0;
    const usable = L - trim;
    const parts = [];
    for (const r of box.querySelectorAll('.part-row')) {
      const len = parseFloat(r.querySelector('.p-len').value), n = parseInt(r.querySelector('.p-n').value, 10) || 1;
      const name = (r.querySelector('.p-name').value || 'パーツ').replace(/[<>&"]/g, '');
      if (len > 0) for (let i = 0; i < n; i++) parts.push({ name, len });
    }
    if (!(usable > 0)) return msg('材の長さを入力してください。');
    if (!parts.length) return msg('パーツの長さを入力してください。');
    const big = parts.find((p) => p.len > usable);
    if (big) return msg(`「${big.name}」（${big.len}mm）が材の長さ（使える長さ${usable}mm）より長いため、取れません。`);
    // 1本ごとに、残りのパーツから「最も長さを使い切れる組み合わせ」を選ぶ（ナップサック）
    const boards = [];
    let rest = parts.slice();
    const cap = Math.floor(usable + kerf);
    while (rest.length) {
      const w = rest.map((p) => Math.ceil(p.len + kerf));
      const best = new Int32Array(cap + 1).fill(-1); best[0] = 0;
      const from = Array.from({ length: rest.length }, () => new Uint8Array(cap + 1));
      for (let i = 0; i < rest.length; i++) {
        for (let c = cap; c >= w[i]; c--) {
          if (best[c - w[i]] >= 0 && best[c - w[i]] + rest[i].len > best[c]) { best[c] = best[c - w[i]] + rest[i].len; from[i][c] = 1; }
        }
      }
      let c = 0; for (let k = 1; k <= cap; k++) if (best[k] > best[c]) c = k;
      const pick = [];
      for (let i = rest.length - 1; i >= 0 && c > 0; i--) if (from[i][c]) { pick.push(i); c -= w[i]; }
      const cuts = pick.map((i) => rest[i]).sort((a, b) => b.len - a.len);
      const used = cuts.reduce((s2, p) => s2 + p.len, 0) + kerf * (cuts.length - 1);
      boards.push({ cuts, left: usable - used });
      const set = new Set(pick); rest = rest.filter((_, i) => !set.has(i));
    }
    const total = parts.reduce((s, p) => s + p.len, 0);
    const html = `<p>必要な材：<strong class="big">${boards.length}本</strong>（${L}mm材）</p>
      <p class="hint">パーツの合計 ${total.toLocaleString()}mm ／ 材の合計 ${(L * boards.length).toLocaleString()}mm ／ 歩留まり ${Math.round(total / (L * boards.length) * 100)}%（刃の厚み${kerf}mm、端の切り落とし${trim}mmを考慮）</p>` +
      boards.map((b, i) => bar(b, i, L, kerf, trim)).join('');
    $('dy-out').innerHTML = html; $('dy-out').hidden = false;
  }
  function bar(b, i, L, kerf, trim) {
    const W = 600, s = W / L, colors = ['#8a5a2b', '#1f6f78', '#a9512f', '#557a26', '#2f6690'];
    const names = [...new Set(b.cuts.map((c) => c.name))];
    let x = trim * s, rects = trim ? `<rect x="0" y="0" width="${trim * s}" height="28" fill="currentColor" fill-opacity=".15"/>` : '';
    b.cuts.forEach((c, j) => {
      if (j) x += kerf * s;
      const col = colors[names.indexOf(c.name) % colors.length];
      rects += `<rect x="${x}" y="0" width="${c.len * s}" height="28" fill="${col}" fill-opacity=".25" stroke="${col}"/><text x="${x + c.len * s / 2}" y="18" font-size="11" text-anchor="middle" fill="currentColor">${c.name} ${c.len}</text>`;
      x += c.len * s;
    });
    return `<div class="board"><p>材${i + 1}：${b.cuts.map((c) => `${c.name} ${c.len}mm`).join('、')}（残り約${Math.max(0, Math.round(b.left))}mm）</p><svg viewBox="-1 -1 ${W + 2} 30" width="100%" role="img" aria-label="材${i + 1}の切り方"><rect x="0" y="0" width="${W}" height="28" fill="none" stroke="currentColor" stroke-dasharray="4 3"/>${rects}</svg></div>`;
  }
  function msg(t) { $('dy-out').innerHTML = `<p class="lv-err">${t}</p>`; $('dy-out').hidden = false; }
  $('dy-run').addEventListener('click', run);
})();
