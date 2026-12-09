(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const box = $('sw-parts');
  function addPart(name = '', w = '', h = '', n = 1) {
    const r = document.createElement('div'); r.className = 'row-inputs part-row';
    r.innerHTML = `<input type="text" class="p-name" placeholder="パーツ名" aria-label="パーツ名">
      <input class="num p-w" type="number" min="0" step="0.5" aria-label="幅（cm）"> ×
      <input class="num p-h" type="number" min="0" step="0.5" aria-label="長さ（cm）"> cm ×
      <input class="num p-n" type="number" min="1" step="1" aria-label="枚数"> 枚
      <button type="button" class="p-del" aria-label="このパーツを削除">削除</button>`;
    r.querySelector('.p-name').value = name; r.querySelector('.p-w').value = w; r.querySelector('.p-h').value = h; r.querySelector('.p-n').value = n;
    r.querySelector('.p-del').addEventListener('click', () => r.remove());
    box.appendChild(r);
  }
  addPart('前', 25, 60, 2); addPart('後ろ', 25, 60, 2); addPart('ポケット', 15, 18, 2);
  $('sw-add').addEventListener('click', () => addPart());
  $('sw-width').addEventListener('change', () => { $('sw-custom-wrap').hidden = $('sw-width').value !== 'custom'; });
  function run() {
    const W = $('sw-width').value === 'custom' ? parseFloat($('sw-custom').value) : parseFloat($('sw-width').value);
    const sa = parseFloat($('sw-sa').value) || 0, rot = $('sw-rot').checked, margin = (parseFloat($('sw-margin').value) || 0) / 100;
    if (!(W > 0)) return msg('生地幅を入力してください。');
    const pieces = [];
    for (const r of box.querySelectorAll('.part-row')) {
      const w = parseFloat(r.querySelector('.p-w').value), h = parseFloat(r.querySelector('.p-h').value), n = parseInt(r.querySelector('.p-n').value, 10) || 1;
      const name = (r.querySelector('.p-name').value || 'パーツ').replace(/[<>&"]/g, '');
      if (w > 0 && h > 0) for (let i = 0; i < n; i++) pieces.push({ name, w: w + sa * 2, h: h + sa * 2 });
    }
    if (!pieces.length) return msg('パーツの幅と長さを入力してください。');
    for (const p of pieces) {
      if (p.w > W) { if (rot && p.h <= W) { [p.w, p.h] = [p.h, p.w]; } else return msg(`「${p.name}」（縫い代込み幅${p.w}cm）が生地幅${W}cmに収まりません。${rot ? '' : '「向きを変えて配置してよい」にチェックを入れるか、'}パーツを分けてください。`); }
      else if (rot && p.h <= W && p.w < p.h && p.h > p.w * 1.0) { /* 長い辺を横に寝かせると段の高さが下がる */ if (p.h <= W) [p.w, p.h] = [p.h, p.w]; }
    }
    // 棚詰め（高さの高い順に、横に並べる）
    pieces.sort((a, b) => b.h - a.h || b.w - a.w);
    const rows = [];
    for (const p of pieces) {
      let row = rows.find((r) => r.used + p.w <= W && p.h <= r.h);
      if (!row) { row = { h: p.h, used: 0, items: [] }; rows.push(row); }
      p.x = row.used; row.used += p.w; row.items.push(p);
    }
    let y = 0; rows.forEach((r) => { r.y = y; y += r.h; });
    const need = y * (1 + margin), m = Math.ceil(need / 10) / 10;
    $('sw-out').innerHTML = `<p>必要な生地の長さ：<strong class="big">${m.toFixed(1)}m</strong>（生地幅${W}cm）</p>
      <p class="hint">配置した長さ ${Math.round(y)}cm ＋ 余裕${Math.round(margin * 100)}% を、10cm単位で切り上げています。パーツ数 ${pieces.length}枚。</p>` + svg(rows, W, y);
    $('sw-out').hidden = false;
  }
  function svg(rows, W, H) {
    const s = 300 / W, colors = ['#1f6f78', '#a9512f', '#557a26', '#2f6690', '#8a5a2b'];
    let names = [...new Set(rows.flatMap((r) => r.items.map((i) => i.name)))];
    const rects = rows.flatMap((r) => r.items.map((p) => `<rect x="${p.x * s}" y="${r.y * s}" width="${p.w * s}" height="${p.h * s}" fill="${colors[names.indexOf(p.name) % colors.length]}" fill-opacity=".25" stroke="${colors[names.indexOf(p.name) % colors.length]}"/><text x="${(p.x + p.w / 2) * s}" y="${(r.y + p.h / 2) * s}" font-size="10" text-anchor="middle" dominant-baseline="middle" fill="currentColor">${p.name}</text>`)).join('');
    return `<figure class="layout"><svg viewBox="-1 -1 ${W * s + 2} ${H * s + 2}" width="${Math.min(320, W * s + 2)}" role="img" aria-label="パーツの配置図"><rect x="0" y="0" width="${W * s}" height="${H * s}" fill="none" stroke="currentColor" stroke-dasharray="4 3"/>${rects}</svg><figcaption class="hint">配置の一例（左右が生地幅）。実際の裁断では柄の向きや地の目を確認してください。</figcaption></figure>`;
  }
  function msg(t) { $('sw-out').innerHTML = `<p class="lv-err">${t}</p>`; $('sw-out').hidden = false; }
  $('sw-run').addEventListener('click', run);
})();
