(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const n = (id) => parseFloat($(id).value) || 0;
  const dur = (p) => n(p + '-h') * 3600 + n(p + '-m') * 60 + n(p + '-s');
  const f1 = (x) => (Math.round(x * 10) / 10).toLocaleString();
  function size() {
    const sec = dur('bs'), v = n('bs-video') * ($('bs-unit').value === 'mbps' ? 1000 : 1), a = n('bs-audio');
    if (!(sec > 0) || !(v + a > 0)) { $('bs-out').textContent = '長さとビットレートを入力してください。'; return; }
    const mb = (v + a) * 1000 * sec / 8 / 1e6;
    $('bs-out').innerHTML = `ファイルサイズの目安：<strong class="big">${mb >= 1000 ? f1(mb / 1000) + ' GB' : f1(mb) + ' MB'}</strong><br><span class="hint">（${f1(v + a)} kbps × ${sec.toLocaleString()}秒 ÷ 8。実際のファイルは形式によって数%前後します）</span>`;
  }
  function rate() {
    const sec = dur('br'), mb = n('br-size') * ($('br-unit').value === 'gb' ? 1000 : 1), a = n('br-audio'), margin = n('br-margin') / 100;
    if (!(sec > 0) || !(mb > 0)) { $('br-out').textContent = '長さと目標のサイズを入力してください。'; return; }
    const total = mb * 1e6 * 8 / sec / 1000 * (1 - margin), v = total - a;
    if (v <= 0) { $('br-out').textContent = '音声だけで容量を超えてしまいます。音声のビットレートを下げるか、目標サイズを大きくしてください。'; return; }
    $('br-out').innerHTML = `映像のビットレート：<strong class="big">${v >= 1000 ? f1(v / 1000) + ' Mbps' : Math.floor(v).toLocaleString() + ' kbps'}</strong> 以下<br><span class="hint">（合計 ${Math.floor(total).toLocaleString()} kbps から音声 ${a} kbps を引いた値。余裕 ${Math.round(margin * 100)}% 込み）</span>`;
  }
  document.querySelectorAll('#size input, #size select').forEach((e) => e.addEventListener('input', size));
  document.querySelectorAll('#rate input, #rate select').forEach((e) => e.addEventListener('input', rate));
  size(); rate();
})();
