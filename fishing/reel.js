(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const r0 = (x) => Math.round(x);
  function cap() {
    const g = parseFloat($('rl-go').value), m = parseFloat($('rl-m').value);
    if (!(g > 0 && m > 0)) { $('rl-out').innerHTML = '<p class="lv-err">リールの糸巻き量（号数とm）を入力してください。</p>'; return; }
    const list = [0.4, 0.6, 0.8, 1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10];
    $('rl-out').innerHTML = `<p>このスプールには、号数ごとにおよそ次の長さが巻けます（同じ種類の糸の場合）。</p>
      <div class="table-wrap"><table class="data-table"><thead><tr><th>号数</th><th>巻ける長さ</th></tr></thead><tbody>${list.map((x) => `<tr${x === g ? ' class="hit"' : ''}><td>${x}号</td><td>約${r0(m * g / x)}m</td></tr>`).join('')}</tbody></table></div>`;
    under();
  }
  function under() {
    const g = parseFloat($('rl-go').value), m = parseFloat($('rl-m').value);
    const mg = parseFloat($('ul-main-go').value), mm = parseFloat($('ul-main-m').value), ug = parseFloat($('ul-go').value);
    if (!(g > 0 && m > 0 && mg > 0 && mm > 0 && ug > 0)) { $('ul-out').textContent = '数値を入力してください。'; return; }
    const capMain = m * g / mg; // メインラインの号数で換算した容量
    if (mm >= capMain) { $('ul-out').innerHTML = `メインライン${mg}号は約${r0(capMain)}mでいっぱいになるため、下巻きはいりません${mm > capMain ? '（巻きすぎになります）' : ''}。`; return; }
    const rest = (capMain - mm) * mg / ug;
    $('ul-out').innerHTML = `下巻きに <strong>${ug}号</strong> を <strong class="big">約${r0(rest)}m</strong> 巻いてから、メインライン${mg}号を${mm}m巻きます。`;
  }
  ['rl-go', 'rl-m'].forEach((i) => $(i).addEventListener('input', cap));
  ['ul-main-go', 'ul-main-m', 'ul-go'].forEach((i) => $(i).addEventListener('input', under));
  cap();
})();
