(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const num = (id) => parseFloat($(id).value);
  const int = (id) => parseInt($(id).value, 10);
  const fmt = (n, d = 1) => (Math.round(n * 10 ** d) / 10 ** d).toString();

  function show(id, html) { $(id).innerHTML = html; $(id).hidden = false; }
  function err(id, msg) { show(id, `<p class="lv-err">${msg}</p>`); }

  // ---------- 1. ゲージ計算 ----------
  function gauge() {
    const gs = num('g-st'), gr = num('g-row');
    const w = num('g-w'), l = num('g-l');
    if (!(gs > 0) || !(gr > 0)) return err('g-out', 'ゲージ（10cmあたりの目数・段数）を入力してください。');
    const out = [];
    if (w > 0) {
      const raw = gs * w / 10;
      out.push(`<li>幅 ${fmt(w)}cm → <strong>${Math.round(raw)}目</strong>（計算値 ${fmt(raw, 2)}目）</li>`);
    }
    if (l > 0) {
      const raw = gr * l / 10;
      out.push(`<li>丈 ${fmt(l)}cm → <strong>${Math.round(raw)}段</strong>（計算値 ${fmt(raw, 2)}段）</li>`);
    }
    const ps = num('g-p-st'), pr = num('g-p-row'), pc = num('g-p-count'), prc = num('g-p-rows');
    if (ps > 0 && pc > 0) {
      const cm = pc / ps * 10, mine = pc * gs / ps;
      out.push(`<li>編み図の ${pc}目（${fmt(cm)}cm）→ あなたのゲージでは <strong>${Math.round(mine)}目</strong>（計算値 ${fmt(mine, 2)}目）</li>`);
    }
    if (pr > 0 && prc > 0) {
      const cm = prc / pr * 10, mine = prc * gr / pr;
      out.push(`<li>編み図の ${prc}段（${fmt(cm)}cm）→ あなたのゲージでは <strong>${Math.round(mine)}段</strong>（計算値 ${fmt(mine, 2)}段）</li>`);
    }
    const cs = num('g-c-st'), cr = num('g-c-row');
    if (cs > 0) out.push(`<li>${cs}目 → 幅 <strong>${fmt(cs / gs * 10)}cm</strong></li>`);
    if (cr > 0) out.push(`<li>${cr}段 → 丈 <strong>${fmt(cr / gr * 10)}cm</strong></li>`);
    if (!out.length) return err('g-out', '幅・丈、編み図の目数・段数、または目数・段数のいずれかを入力してください。');
    show('g-out', `<ul>${out.join('')}</ul><p class="hint">目数は模様の繰り返しや左右対称に合わせて、偶数・奇数を調整してください。</p>`);
  }

  // ---------- 2. 段の割り出し（○段ごとに○目×○回） ----------
  function rows() {
    const total = int('r-st');       // 片側で増減する目数
    const per = int('r-per') || 1;   // 1回に増減する目数
    const n = int('r-rows');         // 増減する範囲の段数
    const flat = int('r-flat') || 0; // 最後の段平
    const type = $('r-type').value;  // inc / dec
    const wideFirst = $('r-wide-first').checked;
    if (!(total > 0) || !(n > 0)) return err('r-out', '増減する目数と段数を入力してください。');
    if (total % per !== 0) return err('r-out', `増減する目数（${total}目）が「1回に増減する目数」（${per}目）で割り切れません。どちらかを調整してください。`);
    const times = total / per;
    const usable = n - flat;
    if (usable < times) return err('r-out', `段数が足りません。${times}回の${type === 'inc' ? '増し目' : '減らし目'}には、段平を除いて少なくとも${times}段が必要です。`);
    const q = Math.floor(usable / times), r = usable % times;
    // groups: r回 at (q+1)段ごと, (times-r)回 at q段ごと
    let groups = [];
    if (r > 0) groups.push({ every: q + 1, count: r });
    if (times - r > 0) groups.push({ every: q, count: times - r });
    if (!wideFirst) groups.reverse();
    const word = type === 'inc' ? '増す' : '減らす';
    const notation = groups.map((g) => `${g.every}-${per}-${g.count}`);
    // 編み図は下から上へ読むので、表記は上（最後）から並べる
    const notationLines = [];
    if (flat > 0) notationLines.push(`段平 ${flat}段`);
    notationLines.push(...[...notation].reverse());
    const explain = groups.map((g) => `<li><strong>${g.every}段ごとに${per}目${word}</strong>（${g.count}回・${g.every * g.count}段）</li>`).join('');
    // 段ごとのリスト
    const list = [];
    let row = 0, st = 0;
    for (const g of groups) for (let i = 0; i < g.count; i++) { row += g.every; st += per; list.push(`${row}段目`); }
    show('r-out', `
      <p>片側で${total}目を${n}段のあいだに${word}場合（${times}回）：</p>
      <ul>${explain}${flat > 0 ? `<li>最後に<strong>${flat}段は増減なし</strong>（段平）</li>` : ''}</ul>
      <p>編み図の表記（下から上へ読みます）：</p>
      <pre class="knit-notation">${notationLines.join('\n')}</pre>
      <p>${word === '増す' ? '増し目' : '減らし目'}をする段：${list.join('、')}</p>
      <p class="hint">左右両側で増減する場合は、同じ段で両端に行います（1段あたり合計${per * 2}目）。平編みで表側の段だけで増減したい場合は、段数の間隔が偶数になるよう段数を調整してください。</p>`);
  }

  // ---------- 3. 目の割り出し（1段の中で均等に増減） ----------
  function compress(seq) {
    // seq: array of segment sizes. returns [{n, times}]
    const out = [];
    for (const s of seq) {
      const last = out[out.length - 1];
      if (last && last.n === s) last.times++; else out.push({ n: s, times: 1 });
    }
    return out;
  }
  function spread(total, parts) {
    // split total into `parts` near-equal integers, larger ones spread evenly
    const q = Math.floor(total / parts), r = total % parts;
    const res = [];
    let acc = 0;
    for (let i = 0; i < parts; i++) {
      const target = Math.round(((i + 1) * r) / parts);
      res.push(q + (target > acc ? 1 : 0));
      acc = target;
    }
    return res;
  }
  function stitches() {
    const s = int('s-st'), k = int('s-k');
    const type = $('s-type').value;
    if (!(s > 0) || !(k > 0)) return err('s-out', '今の目数と、増減する目数を入力してください。');
    let html = '';
    if (type === 'inc') {
      // k回の増し目で s目を k+1 区間に分け、両端の区間は半分ずつにする
      const segs = spread(s, k); // k segments
      // 最初の区間を半分に割って両端へ
      const first = segs[0];
      const head = Math.floor(first / 2), tail = first - head;
      const middle = segs.slice(1);
      const steps = [];
      if (head > 0) steps.push(`${head}目編む`);
      steps.push('1目増す');
      for (const g of compress(middle)) steps.push(`（${g.n}目編んで1目増す）を${g.times}回`);
      if (tail > 0) steps.push(`${tail}目編む`);
      html = `<p>${s}目 → <strong>${s + k}目</strong>（${k}目増し）</p><ol class="knit-steps">${steps.map((x) => `<li>${x}</li>`).join('')}</ol>`;
    } else {
      if (k * 2 > s) return err('s-out', `減らす目数が多すぎます。2目一度で減らす場合、減らせるのは最大${Math.floor(s / 2)}目です。`);
      const segs = spread(s, k); // each segment ends with 2目一度
      const groups = compress(segs);
      const steps = groups.map((g) => `（${g.n - 2}目編んで2目一度）を${g.times}回`);
      html = `<p>${s}目 → <strong>${s - k}目</strong>（${k}目減らし）</p><ol class="knit-steps">${steps.map((x) => `<li>${x}</li>`).join('')}</ol>`;
    }
    show('s-out', html + '<p class="hint">輪編みの場合も同じ配置で使えます。模様に合わせて前後にずらしても問題ありません。</p>');
  }


  // ---------- 4. 毛糸の必要量 ----------
  const partsBox = $('y-parts');
  function addPart(name = '', w = '', h = '', n = 1) {
    const row = document.createElement('div');
    row.className = 'part-row';
    row.innerHTML = `<input type="text" class="p-name" placeholder="パーツ名" aria-label="パーツ名">
      <input class="num p-w" type="number" min="0" step="0.5" aria-label="幅（cm）"> ×
      <input class="num p-h" type="number" min="0" step="0.5" aria-label="丈（cm）"> cm ×
      <input class="num p-n" type="number" min="1" step="1" aria-label="枚数"> 枚
      <button type="button" class="p-del" aria-label="このパーツを削除">削除</button>`;
    row.querySelector('.p-name').value = name;
    row.querySelector('.p-w').value = w;
    row.querySelector('.p-h').value = h;
    row.querySelector('.p-n').value = n;
    row.querySelector('.p-del').addEventListener('click', () => row.remove());
    partsBox.appendChild(row);
  }
  addPart('前身頃'); addPart('後ろ身頃'); addPart('袖', '', '', 2);
  $('y-add').addEventListener('click', () => addPart());
  function yarn() {
    const sw = num('y-sw'), sh = num('y-sh'), sg = num('y-sg'), ball = num('y-ball');
    const margin = (num('y-margin') || 0) / 100;
    if (!(sw > 0 && sh > 0 && sg > 0)) return err('y-out', '試し編みの大きさと重さを入力してください。');
    if (!(ball > 0)) return err('y-out', '毛糸1玉の重さを入力してください。');
    let area = 0; const lines = [];
    partsBox.querySelectorAll('.part-row').forEach((r) => {
      const w = parseFloat(r.querySelector('.p-w').value), h = parseFloat(r.querySelector('.p-h').value);
      const n = parseInt(r.querySelector('.p-n').value, 10) || 1;
      if (w > 0 && h > 0) {
        area += w * h * n;
        const nm = r.querySelector('.p-name').value.trim() || 'パーツ';
        lines.push(`${nm.replace(/[<>&]/g, '')}：${fmt(w)}×${fmt(h)}cm × ${n}枚`);
      }
    });
    if (!area) return err('y-out', 'パーツの幅と丈を1つ以上入力してください。');
    const gPerCm2 = sg / (sw * sh);
    const base = area * gPerCm2, total = base * (1 + margin);
    const balls = Math.ceil(total / ball);
    show('y-out', `
      <p>作品の面積：約${Math.round(area).toLocaleString()}cm²（${lines.join('、')}）</p>
      <p>必要な毛糸：約<strong>${Math.round(total)}g</strong>（予備${Math.round(margin * 100)}%込み、計算値${Math.round(base)}g）</p>
      <p>1玉${fmt(ball)}gの毛糸で <strong>${balls}玉</strong></p>
      <p class="hint">同じ色の毛糸は製造ロットで色味が変わることがあるため、必要な玉数はまとめて買っておくと安心です。</p>`);
    if ($('y-pr').querySelector('a')) $('y-pr').hidden = false;
  }
  $('y-run').addEventListener('click', yarn);

  $('g-run').addEventListener('click', gauge);
  $('r-run').addEventListener('click', rows);
  $('s-run').addEventListener('click', stitches);
  $('r-type').addEventListener('change', () => { if (!$('r-out').hidden) rows(); });
  $('s-type').addEventListener('change', () => { if (!$('s-out').hidden) stitches(); });
})();
