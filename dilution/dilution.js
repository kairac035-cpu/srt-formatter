(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const ml = (x) => (x >= 1000 ? `${Math.round(x) / 1000}L` : x >= 10 ? `${Math.round(x * 10) / 10}ml` : `${Math.round(x * 100) / 100}ml`);
  const vol = (id, u) => (parseFloat($(id).value) || 0) * ($(u).value === 'l' ? 1000 : 1);
  function spoons(x) { return x < 50 ? `（小さじ約${Math.round(x / 5 * 10) / 10}杯分）` : ''; }
  function times() {
    const k = parseFloat($('dt-k').value), V = vol('dt-v', 'dt-vu');
    if (!(k > 1) || !(V > 0)) { $('dt-out').textContent = '倍率（1より大きい数）と、作りたい量を入力してください。'; return; }
    const a = V / k;
    $('dt-out').innerHTML = `原液 <strong class="big">${ml(a)}</strong>${spoons(a)} ＋ 水 <strong>${ml(V - a)}</strong> ＝ ${ml(V)}（${k}倍）`;
  }
  function timesRev() {
    const k = parseFloat($('dr-k').value), a = vol('dr-a', 'dr-au');
    $('dr-out').innerHTML = k > 1 && a > 0 ? `水を <strong class="big">${ml(a * (k - 1))}</strong> 加えると、全体で ${ml(a * k)} の${k}倍液になります。` : '倍率と原液の量を入力してください。';
  }
  function pct() {
    const c0 = parseFloat($('dp-c0').value), c1 = parseFloat($('dp-c1').value), V = vol('dp-v', 'dp-vu');
    if (!(c0 > 0 && c1 > 0 && V > 0)) { $('dp-out').textContent = '濃度と作りたい量を入力してください。'; return; }
    if (c1 >= c0) { $('dp-out').textContent = '目標の濃度は、原液の濃度より低くしてください。'; return; }
    const a = V * c1 / c0;
    $('dp-out').innerHTML = `原液 <strong class="big">${ml(a)}</strong>${spoons(a)} ＋ 水 <strong>${ml(V - a)}</strong> ＝ ${ml(V)}（${c1}%、約${Math.round(c0 / c1)}倍）`;
  }
  document.querySelectorAll('#times input, #times select').forEach((e) => e.addEventListener('input', times));
  document.querySelectorAll('#times-rev input, #times-rev select').forEach((e) => e.addEventListener('input', timesRev));
  document.querySelectorAll('#percent input, #percent select').forEach((e) => e.addEventListener('input', pct));
  times(); timesRev(); pct();
})();
