(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const fmt = (sec) => { sec = Math.round(sec); const m = Math.floor(sec / 60), s = sec % 60; return m ? `${m}分${String(s).padStart(2, '0')}秒` : `${s}秒`; };
  function count(t) {
    const noSpace = t.replace(/\s/g, '');
    const sentences = (t.match(/[。．！？!?]/g) || []).length;
    return { chars: noSpace.length, sentences, lines: t.split(/\n/).filter((l) => l.trim()).length };
  }
  function speed() { const v = $('rt-speed').value; return v === 'custom' ? parseFloat($('rt-custom').value) : parseFloat(v); }
  function run() {
    const c = count($('rt-text').value), sp = speed(), pause = parseFloat($('rt-pause').value) || 0;
    $('rt-chars').textContent = c.chars.toLocaleString();
    if (!(sp > 0)) { $('rt-time').textContent = '-'; return; }
    const sec = c.chars / sp * 60 + c.sentences * pause;
    $('rt-time').textContent = c.chars ? fmt(sec) : '0秒';
    $('rt-detail').textContent = c.chars ? `${c.chars}文字 ÷ 毎分${sp}文字${pause ? ` ＋ 文の区切り${c.sentences}か所 × ${pause}秒` : ''}` : '';
  }
  function reverse() {
    const sp = speed(), sec = (parseFloat($('rt-min').value) || 0) * 60 + (parseFloat($('rt-sec').value) || 0);
    $('rt-target').textContent = sp > 0 && sec > 0 ? `約${Math.floor(sp * sec / 60).toLocaleString()}文字` : '-';
  }
  ['input', 'change'].forEach((ev) => {
    $('rt-text').addEventListener(ev, run); $('rt-speed').addEventListener(ev, () => { $('rt-custom-wrap').hidden = $('rt-speed').value !== 'custom'; run(); reverse(); });
    $('rt-custom').addEventListener(ev, () => { run(); reverse(); }); $('rt-pause').addEventListener(ev, run);
    $('rt-min').addEventListener(ev, reverse); $('rt-sec').addEventListener(ev, reverse);
  });
  run(); reverse();
})();
