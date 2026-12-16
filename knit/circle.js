(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const TYPES = { sc6: ['細編み', 6], sc8: ['細編み', 8], hdc8: ['中長編み', 8], dc12: ['長編み', 12] };
  function run() {
    const [name, s] = TYPES[$('cc-type').value];
    const rows = parseFloat($('cc-gauge').value);
    let n = parseInt($('cc-rounds').value, 10);
    const dia = parseFloat($('cc-dia').value);
    const mode = $('cc-mode').value;
    $('cc-rounds-wrap').hidden = mode !== 'rounds'; $('cc-dia-wrap').hidden = mode !== 'dia';
    if (mode === 'dia') {
      if (!(rows > 0 && dia > 0)) { $('cc-out').innerHTML = '<p class="lv-err">ゲージ（10cmあたりの段数）と、作りたい直径を入力してください。</p>'; return; }
      n = Math.max(1, Math.round((dia / 2) / (10 / rows)));
    }
    if (!(n >= 1 && n <= 60)) { $('cc-out').innerHTML = '<p class="lv-err">段数は1〜60で入力してください。</p>'; return; }
    const shift = $('cc-shift').checked;
    const lines = [];
    for (let r = 1; r <= n; r++) {
      let how;
      if (r === 1) how = `輪の作り目に${name}を${s}目編み入れる`;
      else if (r === 2) how = `全目に増し目（1目に2目ずつ）×${s}`;
      else if (shift && r % 2 === 0) { const a = Math.floor((r - 2) / 2); how = `${name}${a}目、増し目、${name}${r - 2 - a}目 をくり返す ×${s}`; }
      else how = `${name}${r - 2}目、増し目 をくり返す ×${s}`;
      lines.push(`<tr><td>${r}段目</td><td>${s * r}目</td><td>${how}</td></tr>`);
    }
    const diaEst = rows > 0 ? `／ 直径の目安 約${(n * 2 * 10 / rows).toFixed(1)}cm` : '';
    $('cc-out').innerHTML = `<p><strong class="big">${n}段・${s * n}目</strong>（${name}・${s}目始まり）${diaEst}</p>
      <div class="table-wrap"><table class="data-table"><thead><tr><th>段</th><th>目数</th><th>編み方</th></tr></thead><tbody>${lines.join('')}</tbody></table></div>
      <p class="hint">円の大きさで止めたいときはここで終わり、筒状（あみぐるみの胴・帽子）にしたいときは、次の段から増減なしで${s * n}目を編み続けます。</p>`;
  }
  document.querySelectorAll('#tool input, #tool select').forEach((e) => e.addEventListener('input', run));
  run();
})();
