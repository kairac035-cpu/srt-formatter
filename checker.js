(() => {
  'use strict';

  const PRESETS = {
    translation: { cps: 4, lineLen: 13, maxLines: 2, minDur: 0.5, maxDur: 7 },
    japanese: { cps: 7, lineLen: 16, maxLines: 2, minDur: 0.5, maxDur: 7 },
  };

  const $ = (id) => document.getElementById(id);
  const input = $('chk-input');
  const fileInput = $('chk-file');
  const drop = $('chk-drop');
  const preset = $('chk-preset');
  const fields = {
    cps: $('chk-cps'), lineLen: $('chk-linelen'), maxLines: $('chk-maxlines'),
    minDur: $('chk-mindur'), maxDur: $('chk-maxdur'),
  };
  const halfWidth = $('chk-half');
  const onlyIssues = $('chk-only-issues');
  const summary = $('chk-summary');
  const tbody = $('chk-tbody');
  const resultPanel = $('chk-result');
  let lastRows = [];

  function applyPreset() {
    const p = PRESETS[preset.value];
    if (!p) return;
    for (const k of Object.keys(fields)) fields[k].value = p[k];
  }
  preset.addEventListener('change', applyPreset);
  for (const f of Object.values(fields)) {
    f.addEventListener('input', () => { preset.value = 'custom'; });
  }
  applyPreset();

  // ---- reading files (UTF-8, falls back to Shift_JIS) ----
  function decode(buf) {
    const bytes = new Uint8Array(buf);
    try {
      return new TextDecoder('utf-8', { fatal: true }).decode(bytes).replace(/^﻿/, '');
    } catch (e) {
      try { return new TextDecoder('shift_jis').decode(bytes); }
      catch (e2) { return new TextDecoder('utf-8').decode(bytes).replace(/^﻿/, ''); }
    }
  }
  function loadFile(file) {
    if (!file) return;
    file.arrayBuffer().then((b) => { input.value = decode(b); run(); });
  }
  fileInput.addEventListener('change', () => loadFile(fileInput.files[0]));
  ['dragenter', 'dragover'].forEach((t) => drop.addEventListener(t, (e) => {
    e.preventDefault(); drop.classList.add('dragover');
  }));
  ['dragleave', 'drop'].forEach((t) => drop.addEventListener(t, (e) => {
    e.preventDefault(); drop.classList.remove('dragover');
  }));
  drop.addEventListener('drop', (e) => loadFile(e.dataTransfer.files[0]));

  // ---- parsing SRT / VTT ----
  const TIME_RE = /(\d{1,2}:)?(\d{1,2}):(\d{1,2})[,.](\d{1,3})\s*-->\s*(\d{1,2}:)?(\d{1,2}):(\d{1,2})[,.](\d{1,3})/;
  function toSec(h, m, s, ms) {
    const hh = h ? parseInt(h, 10) : 0;
    return hh * 3600 + parseInt(m, 10) * 60 + parseInt(s, 10) + parseInt(ms.padEnd(3, '0'), 10) / 1000;
  }
  function parse(text) {
    const blocks = text.replace(/\r\n?/g, '\n').split(/\n\s*\n/);
    const cues = [];
    for (const block of blocks) {
      const lines = block.split('\n').filter((l, i, a) => !(i === 0 && l.trim() === '' && a.length > 1));
      const ti = lines.findIndex((l) => TIME_RE.test(l));
      if (ti === -1) continue;
      const m = lines[ti].match(TIME_RE);
      const textLines = lines.slice(ti + 1).filter((l) => l.trim() !== '');
      cues.push({
        no: cues.length + 1,
        start: toSec(m[1] && m[1].slice(0, -1), m[2], m[3], m[4]),
        end: toSec(m[5] && m[5].slice(0, -1), m[6], m[7], m[8]),
        lines: textLines.map(stripTags),
      });
    }
    return cues;
  }
  function stripTags(s) {
    return s.replace(/<[^>]+>/g, '').replace(/\{\\[^}]*\}/g, '');
  }

  // ---- counting (full-width = 1, half-width = 0.5 when enabled) ----
  function isHalf(ch) {
    const c = ch.codePointAt(0);
    return (c >= 0x20 && c <= 0x7e) || (c >= 0xff61 && c <= 0xff9f);
  }
  function count(str) {
    let n = 0;
    for (const ch of str) n += (halfWidth.checked && isHalf(ch)) ? 0.5 : 1;
    return n;
  }
  const fmtN = (n) => (Number.isInteger(n) ? String(n) : n.toFixed(1));
  function fmtTime(sec) {
    const ms = Math.round(sec * 1000);
    const h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, s = Math.floor(ms / 1000) % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')},${String(ms % 1000).padStart(3, '0')}`;
  }

  // ---- checking ----
  function check(cues, o) {
    return cues.map((c, i) => {
      const issues = [];
      const dur = c.end - c.start;
      const lineCounts = c.lines.map(count);
      const total = lineCounts.reduce((a, b) => a + b, 0);
      const cps = dur > 0 ? total / dur : Infinity;
      if (c.lines.length === 0) issues.push({ lv: 'err', msg: '本文が空です' });
      if (dur <= 0) issues.push({ lv: 'err', msg: '終了時刻が開始時刻より前（または同じ）です' });
      else {
        if (dur < o.minDur) issues.push({ lv: 'warn', msg: `表示時間が短すぎます（${dur.toFixed(2)}秒 < ${o.minDur}秒）` });
        if (dur > o.maxDur) issues.push({ lv: 'warn', msg: `表示時間が長すぎます（${dur.toFixed(2)}秒 > ${o.maxDur}秒）` });
        if (cps > o.cps) issues.push({ lv: 'err', msg: `読む速度が速すぎます（毎秒${cps.toFixed(1)}文字 > ${o.cps}文字）。あと約${fmtN(Math.ceil((total - o.cps * dur) * 2) / 2)}文字減らすか、表示を${(total / o.cps - dur).toFixed(2)}秒延ばしてください` });
      }
      if (c.lines.length > o.maxLines) issues.push({ lv: 'err', msg: `行数が多すぎます（${c.lines.length}行 > ${o.maxLines}行）` });
      lineCounts.forEach((n, li) => {
        if (n > o.lineLen) issues.push({ lv: 'err', msg: `${li + 1}行目が長すぎます（${fmtN(n)}文字 > ${o.lineLen}文字）` });
      });
      const prev = cues[i - 1];
      if (prev && c.start < prev.end) issues.push({ lv: 'err', msg: `前の字幕（${prev.no}）と表示時間が重なっています` });
      if (prev && c.start < prev.start) issues.push({ lv: 'warn', msg: '開始時刻が前の字幕より早く、順番が入れ替わっています' });
      return { cue: c, dur, total, cps, issues };
    });
  }

  function readOptions() {
    const v = (k) => parseFloat(fields[k].value);
    return { cps: v('cps'), lineLen: v('lineLen'), maxLines: v('maxLines'), minDur: v('minDur'), maxDur: v('maxDur') };
  }

  function render() {
    tbody.textContent = '';
    const rows = onlyIssues.checked ? lastRows.filter((r) => r.issues.length) : lastRows;
    const frag = document.createDocumentFragment();
    for (const r of rows) {
      const tr = document.createElement('tr');
      const worst = r.issues.some((x) => x.lv === 'err') ? 'err' : (r.issues.length ? 'warn' : 'ok');
      tr.className = 'row-' + worst;
      const td = (t, cls) => { const e = document.createElement('td'); e.textContent = t; if (cls) e.className = cls; return e; };
      tr.appendChild(td(r.cue.no, 'num'));
      tr.appendChild(td(`${fmtTime(r.cue.start)}\n${fmtTime(r.cue.end)}`, 'time'));
      tr.appendChild(td(r.cue.lines.join('\n'), 'text'));
      tr.appendChild(td(`${fmtN(r.total)}字 / ${r.dur > 0 ? r.dur.toFixed(2) : '-'}秒\n毎秒${Number.isFinite(r.cps) ? r.cps.toFixed(1) : '-'}字`, 'stat'));
      const tdI = document.createElement('td');
      if (!r.issues.length) tdI.textContent = 'OK';
      else {
        const ul = document.createElement('ul');
        for (const x of r.issues) {
          const li = document.createElement('li');
          li.textContent = x.msg; li.className = 'lv-' + x.lv;
          ul.appendChild(li);
        }
        tdI.appendChild(ul);
      }
      tr.appendChild(tdI);
      frag.appendChild(tr);
    }
    tbody.appendChild(frag);
  }

  function run() {
    const cues = parse(input.value);
    resultPanel.hidden = false;
    if (!cues.length) {
      summary.textContent = '字幕が見つかりませんでした。SRT または VTT 形式のテキストを入力してください。';
      lastRows = []; render(); return;
    }
    lastRows = check(cues, readOptions());
    const bad = lastRows.filter((r) => r.issues.some((x) => x.lv === 'err')).length;
    const warn = lastRows.filter((r) => r.issues.length && !r.issues.some((x) => x.lv === 'err')).length;
    summary.textContent = `全${lastRows.length}件中、要修正 ${bad}件・要確認 ${warn}件・問題なし ${lastRows.length - bad - warn}件`;
    render();
  }

  function reportText() {
    return lastRows.filter((r) => r.issues.length)
      .map((r) => `#${r.cue.no} ${fmtTime(r.cue.start)} ${r.cue.lines.join(' / ')}\n` + r.issues.map((x) => '  - ' + x.msg).join('\n'))
      .join('\n\n') || '問題は見つかりませんでした。';
  }

  $('chk-run').addEventListener('click', run);
  onlyIssues.addEventListener('change', render);
  halfWidth.addEventListener('change', () => { if (lastRows.length) run(); });
  $('chk-clear').addEventListener('click', () => {
    input.value = ''; lastRows = []; resultPanel.hidden = true; fileInput.value = '';
  });
  $('chk-sample').addEventListener('click', () => {
    input.value = '1\n00:00:01,000 --> 00:00:03,000\nこんにちは、今日は字幕の\nチェック方法を紹介します\n\n2\n00:00:03,000 --> 00:00:03,300\nはい\n\n3\n00:00:03,200 --> 00:00:06,000\n2026年のYouTube動画では\n読みやすさがとても大切です\n';
    run();
  });
  $('chk-copy').addEventListener('click', () => {
    navigator.clipboard.writeText(reportText()).then(() => {
      const b = $('chk-copy'); const t = b.textContent; b.textContent = 'コピーしました'; setTimeout(() => { b.textContent = t; }, 1500);
    });
  });
})();
