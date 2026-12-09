(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const r = (x, d = 1) => (Math.round(x * 10 ** d) / 10 ** d).toString();
  const DIA = 0.165; // 1号の標準直径(mm)
  function coef() { return $('ln-type').value === 'pe' ? parseFloat($('ln-pe').value) || 0 : parseFloat($('ln-nylon').value) || 0; }
  function fromGo(go) { return { go, lb: go * coef(), mm: DIA * Math.sqrt(go) }; }
  function show(v, src) {
    if (!(v.go > 0)) { $('ln-out').textContent = '数値を入力してください。'; return; }
    $('ln-out').innerHTML = `<p><strong class="big">${r(v.go, 2)}号</strong> ≒ <strong class="big">${r(v.lb)}lb</strong>（約${r(v.lb * 0.4536)}kg） ／ 標準直径 約${r(v.mm, 3)}mm</p><p class="hint">${src}</p>`;
  }
  function calc(from) {
    const c = coef();
    if (from === 'go') { const go = parseFloat($('ln-go').value); show(fromGo(go), '号数から計算'); }
    if (from === 'lb') { const lb = parseFloat($('ln-lb').value); if (c > 0) show(fromGo(lb / c), 'lbから計算'); }
    if (from === 'mm') { const mm = parseFloat($('ln-mm').value); show(fromGo((mm / DIA) ** 2), '直径から計算'); }
    table();
  }
  let last = 'go';
  ['go', 'lb', 'mm'].forEach((k) => $('ln-' + k).addEventListener('input', () => { last = k; calc(k); }));
  ['ln-type', 'ln-pe', 'ln-nylon'].forEach((id) => $(id).addEventListener('input', () => {
    $('ln-pe-wrap').hidden = $('ln-type').value !== 'pe'; $('ln-nylon-wrap').hidden = $('ln-type').value === 'pe'; calc(last);
  }));
  function table() {
    const gos = $('ln-type').value === 'pe' ? [0.2, 0.3, 0.4, 0.6, 0.8, 1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8] : [0.4, 0.6, 0.8, 1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10, 12, 16];
    $('ln-table').innerHTML = '<thead><tr><th>号数</th><th>強度の目安</th><th>標準直径</th></tr></thead><tbody>' +
      gos.map((g) => { const v = fromGo(g); return `<tr><td>${g}号</td><td>${r(v.lb)}lb</td><td>${r(v.mm, 3)}mm</td></tr>`; }).join('') + '</tbody>';
  }
  // おもり
  $('sk-go').addEventListener('input', () => { const g = parseFloat($('sk-go').value); $('sk-g').value = g > 0 ? r(g * 3.75, 2) : ''; $('sk-oz').value = g > 0 ? r(g * 3.75 / 28.3495, 2) : ''; });
  $('sk-g').addEventListener('input', () => { const g = parseFloat($('sk-g').value); $('sk-go').value = g > 0 ? r(g / 3.75, 2) : ''; $('sk-oz').value = g > 0 ? r(g / 28.3495, 2) : ''; });
  $('sk-oz').addEventListener('input', () => { const o = parseFloat($('sk-oz').value); $('sk-g').value = o > 0 ? r(o * 28.3495, 1) : ''; $('sk-go').value = o > 0 ? r(o * 28.3495 / 3.75, 2) : ''; });
  // ヒロ
  const hiro = () => parseFloat($('hr-size').value) || 1.5;
  $('hr-h').addEventListener('input', () => { const h = parseFloat($('hr-h').value); $('hr-m').value = h > 0 ? r(h * hiro(), 2) : ''; });
  $('hr-m').addEventListener('input', () => { const m = parseFloat($('hr-m').value); $('hr-h').value = m > 0 ? r(m / hiro(), 2) : ''; });
  $('hr-size').addEventListener('input', () => $('hr-h').dispatchEvent(new Event('input')));
  calc('go');
})();
