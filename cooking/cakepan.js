(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  function area(p) {
    const shape = $(p + '-shape').value;
    $(p + '-round').hidden = shape !== 'round'; $(p + '-square').hidden = shape !== 'square';
    if (shape === 'round') { const d = parseFloat($(p + '-dia').value); return d > 0 ? { a: Math.PI * (d / 2) ** 2, label: `直径${d}cmの丸型` } : null; }
    const w = parseFloat($(p + '-w').value), h = parseFloat($(p + '-h').value);
    return w > 0 && h > 0 ? { a: w * h, label: `${w}×${h}cmの角型` } : null;
  }
  ['from', 'to'].forEach((p) => {
    $(p + '-go').addEventListener('input', () => { const g = parseFloat($(p + '-go').value); if (g > 0) $(p + '-dia').value = g * 3; run(); });
    $(p + '-dia').addEventListener('input', () => { const d = parseFloat($(p + '-dia').value); $(p + '-go').value = d > 0 ? Math.round(d / 3 * 10) / 10 : ''; run(); });
  });
  let k = 1;
  function run() {
    const a = area('from'), b = area('to');
    if (!a || !b) { $('cp-out').innerHTML = '<p class="lv-err">2つの型のサイズを入力してください。</p>'; return; }
    k = b.a / a.a;
    $('cp-out').innerHTML = `<p>${a.label} → ${b.label}：材料は <strong class="big">${(Math.round(k * 100) / 100)}倍</strong></p><p class="hint">型の高さが同じ場合の目安です（底面積の比）。卵の数が半端になるときは、溶いた卵の重さ（1個あたり約50g）で量ると調整しやすくなります。</p>`;
    scale();
  }
  // 分量の換算（レシピの分量換算ツールと同じ規則）
  const FR = { '½': 0.5, '⅓': 1 / 3, '⅔': 2 / 3, '¼': 0.25, '¾': 0.75 };
  const NUM = /(\d+(?:\.\d+)?)\s*と\s*(\d+)\s*\/\s*(\d+)|(\d+)\s*\/\s*(\d+)|(\d+(?:\.\d+)?)|([½⅓⅔¼¾])/;
  const val = (m) => (m[1] ? +m[1] + m[2] / m[3] : m[4] ? m[4] / m[5] : m[6] ? +m[6] : FR[m[7]]);
  function spoonFmt(x) {
    const w = Math.floor(x + 1e-9), rest = x - w;
    const f = [[0, ''], [0.25, '1/4'], [1 / 3, '1/3'], [0.5, '1/2'], [2 / 3, '2/3'], [0.75, '3/4'], [1, '']].reduce((p, q) => (Math.abs(q[0] - rest) < Math.abs(p[0] - rest) ? q : p));
    const ww = w + (f[0] === 1 ? 1 : 0);
    return f[1] ? (ww ? `${ww}と${f[1]}` : f[1]) : String(ww || '少々');
  }
  function numFmt(x, after) {
    if (/^\s*(g|ml|cc)/.test(after)) return x >= 100 ? String(Math.round(x / 5) * 5) : String(Math.round(x));
    if (/^\s*(個|本|枚)/.test(after)) return String(Math.round(x * 2) / 2);
    return String(Math.round(x * 10) / 10);
  }
  function scale() {
    $('cp-recipe-out').value = $('cp-recipe').value.split('\n').map((line) => {
      if (/少々|適量|適宜|ひとつまみ/.test(line)) return line;
      const m = line.match(NUM); if (!m) return line;
      const v = val(m) * k, before = line.slice(0, m.index), after = line.slice(m.index + m[0].length);
      return before + (/(大さじ|小さじ|カップ)\s*$/.test(before) ? spoonFmt(v) : numFmt(v, after)) + after;
    }).join('\n');
  }
  document.querySelectorAll('#tool select, #tool input:not([id$="-go"]):not([id$="-dia"])').forEach((e) => e.addEventListener('input', run));
  $('cp-recipe').addEventListener('input', scale);
  const tb = [3, 4, 5, 6, 7, 8].map((g) => `<tr><td>${g}号</td><td>${g * 3}cm</td><td>${(Math.round((g / 5) ** 2 * 100) / 100)}倍</td></tr>`).join('');
  $('cp-table').innerHTML = `<thead><tr><th>号数</th><th>直径</th><th>5号を1としたときの分量</th></tr></thead><tbody>${tb}</tbody>`;
  run();
})();
