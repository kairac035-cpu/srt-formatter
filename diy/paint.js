(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const n = (id) => parseFloat($(id).value) || 0;
  const f1 = (x) => (Math.round(x * 10) / 10).toString();
  function run() {
    const mode = $('pt-mode').value;
    $('pt-room').hidden = mode !== 'room'; $('pt-direct').hidden = mode !== 'direct';
    let area;
    if (mode === 'room') {
      const w = n('pt-w'), d = n('pt-d'), h = n('pt-h');
      if (!(w > 0 && d > 0 && h > 0)) return msg('部屋の幅・奥行き・天井の高さを入力してください。');
      area = 2 * (w + d) * h - n('pt-door') * 0.8 * 2.0 - n('pt-win') * n('pt-win-w') * n('pt-win-h');
      if ($('pt-ceil').checked) area += w * d;
    } else area = n('pt-area');
    if (!(area > 0)) return msg('塗る面積を入力してください。');
    const cov = n('pt-cov'), coats = n('pt-coats') || 1, loss = n('pt-loss') / 100, can = n('pt-can');
    if (!(cov > 0)) return msg('塗料の「1Lあたり塗れる面積」をラベルで確認して入力してください。');
    const liters = area * coats / cov * (1 + loss);
    const cans = can > 0 ? Math.ceil(liters / can - 1e-9) : 0;
    $('pt-out').innerHTML = `<p>塗る面積：約${f1(area)}㎡ × ${coats}回塗り</p><p>必要な塗料：<strong class="big">約${f1(liters)}L</strong>（ロス${Math.round(loss * 100)}%込み）${cans ? ` ／ ${can}L缶で <strong>${cans}缶</strong>` : ''}</p>`;
  }
  function msg(t) { $('pt-out').innerHTML = `<p class="lv-err">${t}</p>`; }
  document.querySelectorAll('#tool input, #tool select').forEach((e) => e.addEventListener('input', run));
  run();
})();
