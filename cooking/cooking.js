(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  // 大さじ1(15ml)あたりの重さ(g)の一般的な目安
  const G = [['水・酒・酢', 15], ['しょうゆ', 18], ['みりん', 18], ['みそ', 18], ['上白糖', 9], ['グラニュー糖', 12], ['塩（精製塩）', 18], ['塩（あら塩）', 15], ['はちみつ', 21], ['サラダ油・オリーブ油', 12], ['バター', 12], ['マヨネーズ', 12], ['トマトケチャップ', 15], ['ウスターソース', 18], ['牛乳', 15], ['生クリーム', 15], ['薄力粉・強力粉', 9], ['片栗粉', 9], ['ベーキングパウダー', 12], ['パン粉', 3], ['粉チーズ', 6], ['いりごま', 9]];
  const sel = $('sp-item');
  G.forEach(([n, g], i) => { const o = document.createElement('option'); o.value = i; o.textContent = n; sel.appendChild(o); });
  const r1 = (x) => (Math.round(x * 10) / 10).toString();
  function spoon() {
    const [name, g] = G[sel.value], amt = parseFloat($('sp-amt').value) || 0, unit = $('sp-unit').value;
    const per = unit === 'big' ? g : g / 3;
    $('sp-out').innerHTML = amt > 0 ? `${name} ${unit === 'big' ? '大さじ' : '小さじ'}${amt} ＝ <strong class="big">約${r1(per * amt)}g</strong>` : '-';
    const w = parseFloat($('sp-g').value);
    $('sp-rev').innerHTML = w > 0 ? `${name} ${w}g ＝ 大さじ約<strong>${r1(w / g)}</strong>（小さじ約${r1(w / (g / 3))}）` : '-';
  }
  ['sp-item', 'sp-amt', 'sp-unit', 'sp-g'].forEach((id) => $(id).addEventListener('input', spoon));
  $('sp-table').innerHTML = '<thead><tr><th>材料</th><th>小さじ1（5ml）</th><th>大さじ1（15ml）</th></tr></thead><tbody>' + G.map(([n, g]) => `<tr><td>${n}</td><td>${r1(g / 3)}g</td><td>${g}g</td></tr>`).join('') + '</tbody>';

  // 分量換算
  const FR = { '½': 0.5, '⅓': 1 / 3, '⅔': 2 / 3, '¼': 0.25, '¾': 0.75 };
  const NUM = /(\d+(?:\.\d+)?)\s*と\s*(\d+)\s*\/\s*(\d+)|(\d+)\s*\/\s*(\d+)|(\d+(?:\.\d+)?)|([½⅓⅔¼¾])/;
  function val(m) { if (m[1]) return +m[1] + m[2] / m[3]; if (m[4]) return m[4] / m[5]; if (m[6]) return +m[6]; return FR[m[7]]; }
  function spoonFmt(x) {
    const whole = Math.floor(x + 1e-9), rest = x - whole;
    const f = [[0, ''], [0.25, '1/4'], [1 / 3, '1/3'], [0.5, '1/2'], [2 / 3, '2/3'], [0.75, '3/4'], [1, '']].reduce((a, b) => (Math.abs(b[0] - rest) < Math.abs(a[0] - rest) ? b : a));
    let w = whole + (f[0] === 1 ? 1 : 0);
    if (!f[1]) return String(w || (x > 0 ? '少々' : 0));
    return w ? `${w}と${f[1]}` : f[1];
  }
  function numFmt(x, unitAfter) {
    if (/^\s*(g|ml|cc|グラム)/.test(unitAfter)) return x >= 100 ? String(Math.round(x / 5) * 5) : String(Math.round(x));
    if (/^\s*(個|本|枚|片|かけ|株|束|切れ|尾|房|粒|玉|パック|袋|缶|丁)/.test(unitAfter)) return String(Math.round(x * 2) / 2).replace(/\.5$/, '.5');
    return (Math.round(x * 10) / 10).toString();
  }
  function scale() {
    const from = parseFloat($('rc-from').value), to = parseFloat($('rc-to').value);
    if (!(from > 0 && to > 0)) { $('rc-out').value = ''; return; }
    const k = to / from;
    $('rc-ratio').textContent = `×${(Math.round(k * 100) / 100)}`;
    $('rc-out').value = $('rc-in').value.split('\n').map((line) => {
      if (/少々|適量|適宜|ひとつまみ|お好み/.test(line)) return line;
      const m = line.match(NUM); if (!m) return line;
      const v = val(m) * k, before = line.slice(0, m.index), after = line.slice(m.index + m[0].length);
      const isSpoon = /(大さじ|小さじ|カップ)\s*$/.test(before);
      return before + (isSpoon ? spoonFmt(v) : numFmt(v, after)) + after;
    }).join('\n');
  }
  ['rc-in', 'rc-from', 'rc-to'].forEach((id) => $(id).addEventListener('input', scale));
  // 米
  function rice() {
    const go = parseFloat($('ri-go').value) || 0;
    $('ri-out').innerHTML = go > 0 ? `米 ${go}合 ＝ 約<strong>${Math.round(go * 150)}g</strong>（${Math.round(go * 180)}ml）／ 水の目安 約<strong>${Math.round(go * 180 * 1.2)}ml</strong> ／ 炊き上がり 約${Math.round(go * 330)}g` : '-';
  }
  $('ri-go').addEventListener('input', rice);
  spoon(); scale(); rice();
})();
