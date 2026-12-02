(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);
  const STORAGE_KEY = 'srt-formatter-options-v1';

  // ---------- オプション ----------
  const CHECKBOX_OPTS = {
    trim: 'opt-trim',
    collapseBlank: 'opt-collapse-blank',
    zen2han: 'opt-zen2han',
    hankana: 'opt-hankana',
    stripTags: 'opt-strip-tags',
    filler: 'opt-filler',
    renumber: 'opt-renumber',
    fixTime: 'opt-fix-time',
    removeEmptyCue: 'opt-remove-empty-cue',
    sort: 'opt-sort',
    toText: 'opt-to-text',
  };
  const NUMBER_OPTS = { maxLen: 'opt-maxlen', offset: 'opt-offset' };
  const TEXT_OPTS = { replace: 'opt-replace' };

  const DEFAULTS = {
    trim: true, collapseBlank: true, zen2han: true, hankana: true,
    stripTags: false, filler: false, renumber: true, fixTime: true,
    removeEmptyCue: true, sort: false, toText: false,
    maxLen: 0, offset: 0, replace: '',
  };

  function readOptions() {
    const o = {};
    for (const [k, id] of Object.entries(CHECKBOX_OPTS)) o[k] = $(id).checked;
    for (const [k, id] of Object.entries(NUMBER_OPTS)) {
      const n = parseInt($(id).value, 10);
      o[k] = Number.isFinite(n) ? n : 0;
    }
    for (const [k, id] of Object.entries(TEXT_OPTS)) o[k] = $(id).value;
    return o;
  }

  function applyOptions(o) {
    for (const [k, id] of Object.entries(CHECKBOX_OPTS)) if (k in o) $(id).checked = !!o[k];
    for (const [k, id] of Object.entries(NUMBER_OPTS)) if (k in o) $(id).value = o[k];
    for (const [k, id] of Object.entries(TEXT_OPTS)) if (k in o) $(id).value = o[k];
  }

  function saveOptions() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(readOptions())); } catch (_) { /* 無視 */ }
  }

  function loadOptions() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (saved && typeof saved === 'object') applyOptions(saved);
    } catch (_) { /* 無視 */ }
  }

  // ---------- 文字列変換 ----------
  const KEEP_FULLWIDTH = new Set(['！', '？', '（', '）', '～']);

  function zenToHan(s) {
    return s
      .replace(/[！-～]/g, (c) => (KEEP_FULLWIDTH.has(c) ? c : String.fromCharCode(c.charCodeAt(0) - 0xFEE0)))
      .replace(/　/g, ' ');
  }

  // 半角カナ（濁点・半濁点含む）を全角に。NFKC を半角カナ部分だけに適用する
  function hanKanaToZen(s) {
    return s.replace(/[｡-ﾟ]+/g, (m) => m.normalize('NFKC'));
  }

  function stripTags(s) {
    return s.replace(/<\/?[a-zA-Z][^>]*>/g, '').replace(/\{\\[^}]*\}/g, '');
  }

  const FILLER_RE = /(えーっと|えーと|えっと|えー+|あのー+|あの〜+|うーん|んー+|あー+)[、，,…\s]*/g;
  function removeFiller(s) {
    return s.replace(FILLER_RE, '');
  }

  function parseReplaceRules(src) {
    const rules = [];
    for (const line of src.split(/\r?\n/)) {
      const idx = line.indexOf('=>');
      if (idx < 0) continue;
      const from = line.slice(0, idx).trim();
      const to = line.slice(idx + 2).trim();
      if (from) rules.push([from, to]);
    }
    return rules;
  }

  function applyRules(s, rules) {
    for (const [from, to] of rules) s = s.split(from).join(to);
    return s;
  }

  const BREAK_AFTER = '、。，．,.!?！？ 　)）」』';
  function wrapLine(line, max) {
    if (!max || max <= 0 || line.length <= max) return [line];
    const out = [];
    let rest = line;
    while (rest.length > max) {
      let cut = -1;
      for (let i = max - 1; i >= Math.floor(max / 2); i--) {
        if (BREAK_AFTER.includes(rest[i])) { cut = i + 1; break; }
      }
      if (cut < 0) cut = max;
      out.push(rest.slice(0, cut).trimEnd());
      rest = rest.slice(cut).trimStart();
    }
    if (rest) out.push(rest);
    return out;
  }

  // 1行単位の変換。戻り値は行の配列（改行で増えることがある）
  function transformLine(line, o, rules) {
    if (o.stripTags) line = stripTags(line);
    if (o.hankana) line = hanKanaToZen(line);
    if (o.zen2han) line = zenToHan(line);
    if (o.filler) line = removeFiller(line);
    if (rules.length) line = applyRules(line, rules);
    if (o.trim) line = line.trim();
    return wrapLine(line, o.maxLen);
  }

  // ---------- SRT ----------
  const TIME_RE = /((?:\d+:)?\d{1,2}:\d{1,2}[,.]\d{1,3})\s*-->\s*((?:\d+:)?\d{1,2}:\d{1,2}[,.]\d{1,3})(.*)$/;

  function isSrt(text) {
    return TIME_RE.test(text.split(/\r?\n/).find((l) => l.includes('-->')) || '');
  }

  function timeToMs(t) {
    const [hms, frac] = t.split(/[,.]/);
    const parts = hms.split(':').map(Number);
    while (parts.length < 3) parts.unshift(0);
    const [h, m, s] = parts;
    const ms = parseInt((frac || '0').padEnd(3, '0').slice(0, 3), 10);
    return ((h * 60 + m) * 60 + s) * 1000 + ms;
  }

  function msToTime(ms) {
    ms = Math.max(0, Math.round(ms));
    const h = Math.floor(ms / 3600000);
    const m = Math.floor((ms % 3600000) / 60000);
    const s = Math.floor((ms % 60000) / 1000);
    const r = ms % 1000;
    const p = (n, w = 2) => String(n).padStart(w, '0');
    return `${p(h)}:${p(m)}:${p(s)},${p(r, 3)}`;
  }

  function parseSrt(text) {
    const blocks = text.replace(/\r\n?/g, '\n').split(/\n[ \t]*\n/);
    const cues = [];
    for (const block of blocks) {
      const lines = block.split('\n');
      const ti = lines.findIndex((l) => TIME_RE.test(l));
      if (ti < 0) continue; // WEBVTT ヘッダーや NOTE など
      const m = lines[ti].match(TIME_RE);
      const idxLine = ti > 0 ? lines[ti - 1].trim() : '';
      cues.push({
        index: /^\d+$/.test(idxLine) ? idxLine : '',
        startRaw: m[1],
        endRaw: m[2],
        start: timeToMs(m[1]),
        end: timeToMs(m[2]),
        text: lines.slice(ti + 1),
      });
    }
    return cues;
  }

  function formatSrt(text, o, rules) {
    let cues = parseSrt(text);
    const reformatTime = o.fixTime || o.offset !== 0 || o.sort;

    for (const c of cues) {
      c.start += o.offset;
      c.end += o.offset;
      let lines = [];
      for (const l of c.text) lines.push(...transformLine(l, o, rules));
      // SRT では字幕内の空行は区切りとみなされるため常に除去する
      c.text = lines.filter((l) => l.trim() !== '');
    }

    if (o.removeEmptyCue) cues = cues.filter((c) => c.text.length > 0);
    if (o.sort) cues = cues.map((c, i) => ({ c, i })).sort((a, b) => a.c.start - b.c.start || a.i - b.i).map((x) => x.c);

    const stats = { cues: cues.length };

    if (o.toText) {
      return { output: cues.map((c) => c.text.join('\n')).join('\n') + '\n', type: 'text', stats };
    }

    const out = cues.map((c, i) => {
      const num = o.renumber || !c.index ? String(i + 1) : c.index;
      const time = reformatTime
        ? `${msToTime(c.start)} --> ${msToTime(c.end)}`
        : `${c.startRaw} --> ${c.endRaw}`;
      return `${num}\n${time}\n${c.text.join('\n')}`;
    });
    return { output: out.join('\n\n') + '\n', type: 'srt', stats };
  }

  // ---------- プレーンテキスト ----------
  function formatText(text, o, rules) {
    const src = text.replace(/\r\n?/g, '\n').split('\n');
    let lines = [];
    for (const l of src) {
      if (l.trim() === '') { lines.push(''); continue; }
      lines.push(...transformLine(l, o, rules));
    }
    if (o.collapseBlank) {
      lines = lines.filter((l, i) => !(l.trim() === '' && i > 0 && lines[i - 1].trim() === ''));
      while (lines.length && lines[0].trim() === '') lines.shift();
    }
    while (lines.length && lines[lines.length - 1].trim() === '') lines.pop();
    return { output: lines.join('\n') + '\n', type: 'text', stats: { lines: lines.length } };
  }

  function formatAny(text, o) {
    const rules = parseReplaceRules(o.replace);
    return isSrt(text) ? formatSrt(text, o, rules) : formatText(text, o, rules);
  }

  // ---------- ファイル読み込み ----------
  const files = []; // { name, text }
  let results = []; // { name, output, type, stats }
  let current = -1;

  function decode(buf) {
    const bytes = new Uint8Array(buf);
    try {
      return new TextDecoder('utf-8', { fatal: true }).decode(bytes).replace(/^﻿/, '');
    } catch (_) {
      try {
        return new TextDecoder('shift_jis').decode(bytes);
      } catch (_) {
        return new TextDecoder('utf-8').decode(bytes).replace(/^﻿/, '');
      }
    }
  }

  async function addFiles(fileList) {
    for (const f of fileList) {
      const text = decode(await f.arrayBuffer());
      files.push({ name: f.name, text });
    }
    renderFileList();
    updateDetected();
  }

  function renderFileList() {
    const ul = $('file-list');
    ul.innerHTML = '';
    files.forEach((f, i) => {
      const li = document.createElement('li');
      const span = document.createElement('span');
      span.textContent = `${f.name}（${isSrt(f.text) ? 'SRT' : 'テキスト'}）`;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.textContent = '削除';
      btn.addEventListener('click', () => {
        files.splice(i, 1);
        renderFileList();
        updateDetected();
      });
      li.append(span, btn);
      ul.appendChild(li);
    });
  }

  function updateDetected() {
    const parts = [];
    const pasted = $('input-text').value;
    if (pasted.trim()) parts.push(`貼り付けテキスト: ${isSrt(pasted) ? 'SRT' : 'テキスト'}`);
    if (files.length) {
      const srt = files.filter((f) => isSrt(f.text)).length;
      parts.push(`ファイル ${files.length}件（SRT ${srt}件 / テキスト ${files.length - srt}件）`);
    }
    $('detected-type').textContent = parts.length ? parts.join('、') : '-';
  }

  // ---------- 出力 ----------
  function outputName(name, type) {
    const base = name.replace(/\.[^.]+$/, '');
    return `${base}_formatted.${type === 'srt' ? 'srt' : 'txt'}`;
  }

  function showResult(i) {
    current = i;
    const r = results[i];
    $('output-text').value = r ? r.output : '';
    [...$('output-files').children].forEach((li, j) => li.classList.toggle('active', j === i));
  }

  function download(r) {
    const blob = new Blob([r.output], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = outputName(r.name, r.type);
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function renderOutputFiles() {
    const ul = $('output-files');
    ul.innerHTML = '';
    if (results.length < 2) return;
    results.forEach((r, i) => {
      const li = document.createElement('li');
      const span = document.createElement('span');
      span.textContent = outputName(r.name, r.type);
      const wrap = document.createElement('span');
      const show = document.createElement('button');
      show.type = 'button';
      show.textContent = '表示';
      show.addEventListener('click', () => showResult(i));
      const dl = document.createElement('button');
      dl.type = 'button';
      dl.textContent = 'ダウンロード';
      dl.addEventListener('click', () => download(r));
      wrap.append(show, ' ', dl);
      li.append(span, wrap);
      ul.appendChild(li);
    });
  }

  function run() {
    const o = readOptions();
    saveOptions();
    const sources = [];
    const pasted = $('input-text').value;
    if (pasted.trim()) sources.push({ name: 'pasted.txt', text: pasted });
    sources.push(...files);

    if (!sources.length) {
      $('summary').textContent = 'ファイルを読み込むか、テキストを貼り付けてください。';
      results = [];
      renderOutputFiles();
      showResult(-1);
      return;
    }

    results = sources.map((s) => ({ name: s.name, ...formatAny(s.text, o) }));
    const srt = results.filter((r) => r.stats.cues !== undefined);
    const cueTotal = srt.reduce((n, r) => n + r.stats.cues, 0);
    let msg = `${results.length}件を整形しました。`;
    if (srt.length) msg += ` SRT ${srt.length}件（字幕 合計${cueTotal}個）。`;
    if (results.length > 1) msg += ' 下の一覧からファイルごとに表示・ダウンロードできます。';
    $('summary').textContent = msg;
    renderOutputFiles();
    showResult(0);
  }

  async function copyOutput() {
    const text = $('output-text').value;
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
    } catch (_) {
      const ta = $('output-text');
      ta.select();
      document.execCommand('copy');
    }
    const btn = $('btn-copy');
    const label = btn.textContent;
    btn.textContent = 'コピーしました';
    setTimeout(() => { btn.textContent = label; }, 1500);
  }

  // ---------- イベント ----------
  function init() {
    loadOptions();

    const dz = $('dropzone');
    ['dragenter', 'dragover'].forEach((ev) => dz.addEventListener(ev, (e) => {
      e.preventDefault();
      dz.classList.add('dragover');
    }));
    ['dragleave', 'drop'].forEach((ev) => dz.addEventListener(ev, (e) => {
      e.preventDefault();
      dz.classList.remove('dragover');
    }));
    dz.addEventListener('drop', (e) => addFiles(e.dataTransfer.files));
    dz.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('file-input').click(); }
    });
    $('file-input').addEventListener('change', (e) => {
      addFiles(e.target.files);
      e.target.value = '';
    });

    $('input-text').addEventListener('input', updateDetected);
    document.querySelectorAll('.options-grid input, .options-grid textarea')
      .forEach((el) => el.addEventListener('change', saveOptions));

    $('btn-run').addEventListener('click', run);
    $('btn-clear').addEventListener('click', () => {
      files.length = 0;
      results = [];
      $('input-text').value = '';
      $('summary').textContent = '';
      renderFileList();
      renderOutputFiles();
      showResult(-1);
      updateDetected();
    });
    $('btn-reset').addEventListener('click', () => {
      applyOptions(DEFAULTS);
      saveOptions();
    });
    $('btn-copy').addEventListener('click', copyOutput);
    $('btn-download').addEventListener('click', () => {
      if (results[current]) download(results[current]);
    });

    $('tip-link').addEventListener('click', (e) => {
      if ($('tip-link').getAttribute('href') === '#') e.preventDefault();
    });

    updateDetected();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
