(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const RATES = { '23.976': [24, 24000 / 1001, 0], '24': [24, 24, 0], '25': [25, 25, 0], '29.97df': [30, 30000 / 1001, 2], '29.97': [30, 30000 / 1001, 0], '30': [30, 30, 0], '50': [50, 50, 0], '59.94df': [60, 60000 / 1001, 4], '59.94': [60, 60000 / 1001, 0], '60': [60, 60, 0] };
  const rate = () => RATES[$('tc-fps').value];
  const pad = (n, w = 2) => String(n).padStart(w, '0');
  function parse(str) {
    const m = String(str).trim().match(/^(-)?(\d{1,2})[:;.](\d{1,2})[:;.](\d{1,2})[:;.](\d{1,3})$/);
    if (!m) return null;
    const [nom, , drop] = rate();
    const h = +m[2], mi = +m[3], s = +m[4], f = +m[5];
    if (mi > 59 || s > 59 || f >= nom) return null;
    if (drop && s === 0 && f < drop && mi % 10 !== 0) return null; // ドロップフレームで存在しない番号
    let frames = ((h * 60 + mi) * 60 + s) * nom + f;
    if (drop) { const tm = h * 60 + mi; frames -= drop * (tm - Math.floor(tm / 10)); }
    return m[1] ? -frames : frames;
  }
  function format(frames) {
    const [nom, , drop] = rate();
    const neg = frames < 0; let fr = Math.abs(Math.round(frames));
    if (drop) {
      const per10 = nom * 600 - drop * 9, perMin = nom * 60 - drop;
      const d = Math.floor(fr / per10), mo = fr % per10;
      fr += drop * 9 * d + (mo > drop ? drop * Math.floor((mo - drop) / perMin) : 0);
    }
    const f = fr % nom, s = Math.floor(fr / nom) % 60, mi = Math.floor(fr / nom / 60) % 60, h = Math.floor(fr / nom / 3600);
    return `${neg ? '-' : ''}${pad(h)}:${pad(mi)}:${pad(s)}${drop ? ';' : ':'}${pad(f, String(nom - 1).length)}`;
  }
  function secText(sec) {
    const neg = sec < 0; sec = Math.abs(sec);
    const h = Math.floor(sec / 3600), m = Math.floor(sec / 60) % 60, s = sec - h * 3600 - m * 60;
    return `${neg ? '-' : ''}${h ? h + '時間' : ''}${h || m ? m + '分' : ''}${s.toFixed(3)}秒`;
  }
  function err(id, t) { $(id).innerHTML = `<span class="lv-err">${t}</span>`; }
  const fmtHint = () => (rate()[2] ? '「00:10:00;00」の形式（ドロップフレームは最後を ; で区切ります）' : '「00:10:00:00」の形式');
  function toFrames() {
    const fr = parse($('tc-in').value); if (fr === null) return err('tc-out1', `タイムコードを${fmtHint()}で入力してください。フレーム数は0〜${rate()[0] - 1}です。${rate()[2] ? `ドロップフレームでは、10分ごと以外の毎分「;00」〜「;${String(rate()[2] - 1).padStart(2, '0')}」は存在しません。` : ''}`);
    $('tc-out1').innerHTML = `<strong class="big">${fr.toLocaleString()}</strong> フレーム ／ 実時間 ${secText(fr / rate()[1])}`;
  }
  function fromFrames() {
    const n = parseInt($('fr-in').value, 10); if (isNaN(n)) return err('tc-out2', 'フレーム数を入力してください。');
    $('tc-out2').innerHTML = `<strong class="big">${format(n)}</strong> ／ 実時間 ${secText(n / rate()[1])}`;
  }
  function fromSec() {
    const s = parseFloat($('sec-in').value); if (isNaN(s)) return err('tc-out4', '秒数を入力してください。');
    const n = Math.round(s * rate()[1]);
    $('tc-out4').innerHTML = `<strong class="big">${format(n)}</strong>（${n.toLocaleString()} フレーム）`;
  }
  function calc() {
    const a = parse($('ca').value), b = parse($('cb').value);
    if (a === null || b === null) return err('tc-out3', `2つのタイムコードを${fmtHint()}で入力してください。`);
    const r = $('cop').value === '+' ? a + b : a - b;
    $('tc-out3').innerHTML = `<strong class="big">${format(r)}</strong>（${r.toLocaleString()} フレーム、実時間 ${secText(r / rate()[1])}）`;
  }
  function all() { toFrames(); fromFrames(); calc(); fromSec(); }
  $('tc-fps').addEventListener('change', all);
  ['tc-in'].forEach((i) => $(i).addEventListener('input', toFrames));
  $('fr-in').addEventListener('input', fromFrames);
  ['ca', 'cb', 'cop'].forEach((i) => $(i).addEventListener('input', calc));
  $('sec-in').addEventListener('input', fromSec);
  all();
  window.__tc = { parse, format };
})();
