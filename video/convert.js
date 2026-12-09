(() => {
  'use strict';
  const $ = (id) => document.getElementById(id);
  const TIME = /(?:(\d{1,2}):)?(\d{1,2}):(\d{1,2})[,.](\d{1,3})\s*(?:-->|,)\s*(?:(\d{1,2}):)?(\d{1,2}):(\d{1,2})[,.](\d{1,3})/;
  const toMs = (h, m, s, ms) => ((+h || 0) * 3600 + +m * 60 + +s) * 1000 + +ms.padEnd(3, '0');
  function detect(t) {
    if (/^﻿?WEBVTT/.test(t)) return 'vtt';
    if (/\d{1,2}:\d{2}:\d{2}[.,]\d{1,3}\s*-->/.test(t)) return 'srt';
    if (/^\d{1,2}:\d{2}:\d{2}\.\d{3},\d{1,2}:\d{2}:\d{2}\.\d{3}/m.test(t)) return 'sbv';
    return null;
  }
  function parse(t) {
    const blocks = t.replace(/^﻿/, '').replace(/\r\n?/g, '\n').split(/\n\s*\n/);
    const cues = [];
    for (const b of blocks) {
      const lines = b.split('\n');
      const i = lines.findIndex((l) => TIME.test(l));
      if (i < 0) continue;
      const m = lines[i].match(TIME);
      const text = lines.slice(i + 1).filter((l) => l.trim() !== '').join('\n');
      cues.push({ start: toMs(m[1], m[2], m[3], m[4]), end: toMs(m[5], m[6], m[7], m[8]), text });
    }
    return cues;
  }
  const pad = (n, w = 2) => String(n).padStart(w, '0');
  function ts(ms, sep, hourPad = 2) { const h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, s = Math.floor(ms / 1000) % 60; return `${hourPad ? pad(h, hourPad) : h}:${pad(m)}:${pad(s)}${sep}${pad(ms % 1000, 3)}`; }
  const strip = (s) => s.replace(/<[^>]+>/g, '').replace(/\{\\[^}]*\}/g, '');
  function out(cues, f) {
    if (f === 'srt') return cues.map((c, i) => `${i + 1}\n${ts(c.start, ',')} --> ${ts(c.end, ',')}\n${c.text}`).join('\n\n') + '\n';
    if (f === 'vtt') return 'WEBVTT\n\n' + cues.map((c) => `${ts(c.start, '.')} --> ${ts(c.end, '.')}\n${c.text}`).join('\n\n') + '\n';
    if (f === 'sbv') return cues.map((c) => `${ts(c.start, '.', 0)},${ts(c.end, '.', 0)}\n${c.text}`).join('\n\n') + '\n';
    if (f === 'txt') return cues.map((c) => strip(c.text).replace(/\n/g, $('cv-join').checked ? '' : '\n')).join('\n') + '\n';
    if (f === 'csv') return '開始,終了,テキスト\n' + cues.map((c) => `${ts(c.start, '.')},${ts(c.end, '.')},"${strip(c.text).replace(/"/g, '""').replace(/\n/g, ' ')}"`).join('\n') + '\n';
  }
  let last = '';
  function run() {
    const t = $('cv-in').value, f = detect(t);
    $('cv-detected').textContent = f ? { srt: 'SRT', vtt: 'WebVTT', sbv: 'SBV（YouTube）' }[f] : '判定できません';
    const cues = parse(t);
    if (!cues.length) { $('cv-out').value = ''; $('cv-info').textContent = '字幕が見つかりませんでした。SRT・VTT・SBV のいずれかの形式で入力してください。'; return; }
    last = out(cues, $('cv-to').value);
    $('cv-out').value = last;
    $('cv-info').textContent = `${cues.length}件の字幕を変換しました。`;
  }
  function decode(buf) { const b = new Uint8Array(buf); try { return new TextDecoder('utf-8', { fatal: true }).decode(b); } catch (e) { return new TextDecoder('shift_jis').decode(b); } }
  $('cv-file').addEventListener('change', (e) => { const f = e.target.files[0]; if (f) f.arrayBuffer().then((b) => { $('cv-in').value = decode(b); run(); }); });
  $('cv-run').addEventListener('click', run);
  $('cv-to').addEventListener('change', () => { $('cv-join-wrap').hidden = $('cv-to').value !== 'txt'; if ($('cv-in').value) run(); });
  $('cv-join').addEventListener('change', () => { if ($('cv-in').value) run(); });
  $('cv-copy').addEventListener('click', () => navigator.clipboard.writeText($('cv-out').value));
  $('cv-dl').addEventListener('click', () => {
    const f = $('cv-to').value; if (!$('cv-out').value) return;
    const blob = new Blob([$('cv-out').value], { type: f === 'csv' ? 'text/csv' : 'text/plain' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'subtitle.' + f; a.click(); URL.revokeObjectURL(a.href);
  });
})();
