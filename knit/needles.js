(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const JP = []; for (let i = 0; i <= 15; i++) JP.push({ name: `${i}号`, mm: Math.round((2.1 + 0.3 * i) * 10) / 10 });
  const JPL = [7, 8, 9, 10, 12, 15].map((v) => ({ name: `${v}mm`, mm: v }));
  const HOOK = [['2/0号', 2.0], ['3/0号', 2.3], ['4/0号', 2.5], ['5/0号', 3.0], ['6/0号', 3.5], ['7/0号', 4.0], ['7.5/0号', 4.5], ['8/0号', 5.0], ['9/0号', 5.5], ['10/0号', 6.0]].map(([n, m]) => ({ name: n, mm: m }));
  const LACE = [['0号', 1.75], ['2号', 1.5], ['4号', 1.25], ['6号', 1.0], ['8号', 0.9], ['10号', 0.75], ['12号', 0.6], ['14号', 0.5]].map(([n, m]) => ({ name: n, mm: m }));
  const US = [['US 0', 2.0], ['US 1', 2.25], ['US 1.5', 2.5], ['US 2', 2.75], ['US 2.5', 3.0], ['US 3', 3.25], ['US 4', 3.5], ['US 5', 3.75], ['US 6', 4.0], ['US 7', 4.5], ['US 8', 5.0], ['US 9', 5.5], ['US 10', 6.0], ['US 10.5', 6.5], ['US 11', 8.0], ['US 13', 9.0], ['US 15', 10.0], ['US 17', 12.0]].map(([n, m]) => ({ name: n, mm: m }));
  const nearest = (arr, mm) => arr.reduce((a, b) => (Math.abs(b.mm - mm) < Math.abs(a.mm - mm) ? b : a));
  function table(id, rows, cols) {
    if ($(id).querySelector('tbody')) return;
    $(id).innerHTML = `<thead><tr>${cols.map((c) => `<th>${c}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr data-mm="${r[1]}">${r.map((x) => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody>`;
  }
  const knitRows = [...JP, ...JPL].map((j) => { const u = nearest(US, j.mm); return [j.name, j.mm.toFixed(j.mm < 7 ? 1 : 0), Math.abs(u.mm - j.mm) <= 0.15 ? u.name : `${u.name}（${u.mm}mm）に近い`]; });
  table('tb-knit', knitRows, ['日本の号数', '太さ（mm）', 'USサイズ']);
  table('tb-hook', HOOK.map((h) => [h.name, h.mm.toFixed(1)]), ['号数', '太さ（mm）']);
  table('tb-lace', LACE.map((h) => [h.name, h.mm.toFixed(2)]), ['号数', '太さ（mm）']);
  function look() {
    const mm = parseFloat($('nd-mm').value);
    document.querySelectorAll('tr[data-mm]').forEach((tr) => tr.classList.remove('hit'));
    if (!(mm > 0)) { $('nd-out').textContent = '太さ（mm）を入力すると、近い号数を表示します。'; return; }
    const k = nearest([...JP, ...JPL], mm), h = nearest(HOOK, mm), u = nearest(US, mm);
    $('nd-out').innerHTML = `${mm}mm に近いのは：棒針 <strong>${k.name}</strong>（${k.mm}mm）、かぎ針 <strong>${h.name}</strong>（${h.mm}mm）、USサイズ <strong>${u.name.replace('US ', '')}</strong>（${u.mm}mm）`;
    document.querySelectorAll('tr[data-mm]').forEach((tr) => { const v = parseFloat(tr.dataset.mm); if ([k.mm, h.mm].includes(v)) tr.classList.add('hit'); });
  }
  $('nd-mm').addEventListener('input', look); look();
})();
