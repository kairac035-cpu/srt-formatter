(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const TSUBO = 400 / 121; // 1坪 = 約3.3058㎡
  const TYPES = [['不動産広告の表示（1.62㎡）', 1.62], ['京間（本間）95.5×191cm', 0.955 * 1.91], ['中京間 91×182cm', 0.91 * 1.82], ['江戸間（関東間）88×176cm', 0.88 * 1.76], ['団地間 85×170cm', 0.85 * 1.7]];
  const f2 = (x) => (Math.round(x * 100) / 100).toLocaleString();
  const sel = $('tt-type');
  TYPES.forEach(([n], i) => { const o = document.createElement('option'); o.value = i; o.textContent = n; sel.appendChild(o); });
  function from(unit) {
    const v = parseFloat($('tt-' + unit).value);
    const per = TYPES[sel.value][1];
    if (!(v > 0)) { ['m2', 'tsubo', 'jo'].forEach((u) => { if (u !== unit) $('tt-' + u).value = ''; }); table(null); return; }
    const m2 = unit === 'm2' ? v : unit === 'tsubo' ? v * TSUBO : v * per;
    if (unit !== 'm2') $('tt-m2').value = f2(m2).replace(/,/g, '');
    if (unit !== 'tsubo') $('tt-tsubo').value = f2(m2 / TSUBO).replace(/,/g, '');
    if (unit !== 'jo') $('tt-jo').value = f2(m2 / per).replace(/,/g, '');
    table(m2);
  }
  let last = 'm2';
  ['m2', 'tsubo', 'jo'].forEach((u) => $('tt-' + u).addEventListener('input', () => { last = u; from(u); }));
  sel.addEventListener('change', () => from(last === 'jo' ? 'jo' : last));
  function table(m2) {
    $('tt-table').innerHTML = '<thead><tr><th>畳のサイズ</th><th>1畳の広さ</th><th>' + (m2 ? `${f2(m2)}㎡ は何畳か` : '6畳の広さ') + '</th></tr></thead><tbody>' +
      TYPES.map(([n, a]) => `<tr><td>${n}</td><td>${f2(a)}㎡</td><td>${m2 ? f2(m2 / a) + '畳' : f2(a * 6) + '㎡'}</td></tr>`).join('') + '</tbody>';
  }
  function room() {
    const w = parseFloat($('rm-w').value), d = parseFloat($('rm-d').value);
    if (!(w > 0 && d > 0)) { $('rm-out').textContent = '部屋の縦と横（m）を入力してください。'; return; }
    const m2 = w * d;
    $('rm-out').innerHTML = `${w}m × ${d}m ＝ <strong class="big">${f2(m2)}㎡</strong>（${f2(m2 / TSUBO)}坪、不動産表示で約${f2(m2 / 1.62)}畳、江戸間で約${f2(m2 / (0.88 * 1.76))}畳）`;
  }
  ['rm-w', 'rm-d'].forEach((i) => $(i).addEventListener('input', room));
  from('m2'); room();
})();
