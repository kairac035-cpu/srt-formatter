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
  const SELECT_OPTS = { encoding: 'opt-encoding' };
  const ENCODINGS = ['utf8', 'utf8bom', 'sjis'];

  const DEFAULTS = {
    trim: true, collapseBlank: true, zen2han: true, hankana: true,
    stripTags: false, filler: false, renumber: true, fixTime: true,
    removeEmptyCue: true, sort: false, toText: false,
    maxLen: 0, offset: 0, replace: '', encoding: 'utf8',
  };

  function readOptions() {
    const o = {};
    for (const [k, id] of Object.entries(CHECKBOX_OPTS)) o[k] = $(id).checked;
    for (const [k, id] of Object.entries(NUMBER_OPTS)) {
      const n = parseInt($(id).value, 10);
      o[k] = Number.isFinite(n) ? n : 0;
    }
    for (const [k, id] of Object.entries(TEXT_OPTS)) o[k] = $(id).value;
    for (const [k, id] of Object.entries(SELECT_OPTS)) o[k] = $(id).value;
    if (!ENCODINGS.includes(o.encoding)) o.encoding = 'utf8';
    return o;
  }

  function applyOptions(o) {
    for (const [k, id] of Object.entries(CHECKBOX_OPTS)) if (k in o) $(id).checked = !!o[k];
    for (const [k, id] of Object.entries(NUMBER_OPTS)) if (k in o) $(id).value = o[k];
    for (const [k, id] of Object.entries(TEXT_OPTS)) if (k in o) $(id).value = o[k];
    if ('encoding' in o && ENCODINGS.includes(o.encoding)) $('opt-encoding').value = o.encoding;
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

  // フィラーは「語の切れ目」にあるものだけを消す。
  // ・言いよどみとして形が決まっているもの（えーと、あのー 等）：直前が行頭・空白・句読点・括弧のとき
  // ・伸ばし音だけのもの（えー、あー、んー）：さらに直後も行末・空白・句読点・括弧のとき
  //   （「ねえー」「まあー」「あーあ」のような言葉の一部は残す）
  // 古いブラウザで動かない後読み（?<=）は使わず、直前の文字はグループで受けて残す。
  const FILLER_EDGE = '\\s、。，．,.!?！？「」『』（）()…・';
  const FILLER_FIXED_RE = new RegExp(
    `(^|[${FILLER_EDGE}])(?:えーっと|えーと|えっと|あのー+|あの〜+|あの～+|うーん|うーむ)[、，,…\\s]*`, 'g');
  const FILLER_LONG_RE = new RegExp(
    `(^|[${FILLER_EDGE}])(?:えー+|あー+|んー+)(?=$|[${FILLER_EDGE}])[、，,…\\s]*`, 'g');
  function removeFiller(s) {
    // 「えー、えーと、」のように続く場合に備え、変化がなくなるまで繰り返す（最大5回）
    for (let i = 0; i < 5; i++) {
      const next = s.replace(FILLER_FIXED_RE, '$1').replace(FILLER_LONG_RE, '$1');
      if (next === s) break;
      s = next;
    }
    return s;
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

  // WebVTT のヘッダーや注記のブロック（字幕ではないので出力しなくてよいもの）
  const VTT_META_RE = /^(WEBVTT|NOTE|STYLE|REGION)(\s|$)/;

  // 戻り値：{ cues, issues }
  // issues.merged … 空行が抜けて、1つのブロックに複数の字幕が入っていた箇所
  // issues.orphans … タイムコードがなく、字幕として読めなかったブロック
  function parseSrt(text) {
    const blocks = text.replace(/\r\n?/g, '\n').split(/\n[ \t]*\n/);
    const cues = [];
    const issues = { merged: [], orphans: [] };
    for (const block of blocks) {
      const lines = block.split('\n');
      const times = [];
      lines.forEach((l, i) => { if (TIME_RE.test(l)) times.push(i); });
      if (!times.length) {
        const first = lines.find((l) => l.trim() !== '');
        if (first !== undefined && !VTT_META_RE.test(first.trim())) issues.orphans.push(first.trim());
        continue;
      }
      times.forEach((ti, k) => {
        const m = lines[ti].match(TIME_RE);
        const idxLine = ti > 0 ? lines[ti - 1].trim() : '';
        // 次のタイムコード行の直前が番号なら、それは次の字幕の番号なので本文に含めない
        let endLine = k + 1 < times.length ? times[k + 1] : lines.length;
        if (k + 1 < times.length && /^\d+$/.test(lines[endLine - 1].trim()) && endLine - 1 > ti) endLine -= 1;
        const cue = {
          index: /^\d+$/.test(idxLine) ? idxLine : '',
          pos: cues.length + 1,
          startRaw: m[1],
          endRaw: m[2],
          start: timeToMs(m[1]),
          end: timeToMs(m[2]),
          text: lines.slice(ti + 1, endLine),
        };
        if (k > 0) issues.merged.push(cue);
        cues.push(cue);
      });
    }
    return { cues, issues };
  }

  // 字幕の呼び名：元の番号があればそれ、なければ何番目か
  const cueLabel = (c) => (c.index ? c.index : `${c.pos}番目`);
  function listCues(list, max = 8) {
    const names = list.slice(0, max).map(cueLabel).join('、');
    return list.length > max ? `${names} ほか${list.length - max}個` : names;
  }

  function formatSrt(text, o, rules) {
    const parsed = parseSrt(text);
    let cues = parsed.cues;
    const reformatTime = o.fixTime || o.offset !== 0 || o.sort;
    const warnings = [];

    // 構造の異常（黙って直さず、何をしたかを知らせる）
    if (parsed.issues.merged.length) {
      warnings.push(`字幕の区切りの空行が抜けている箇所が${parsed.issues.merged.length}か所ありました。`
        + `タイムコードの位置で別の字幕として分けています（分けた字幕：${listCues(parsed.issues.merged)}）。元のファイルと見比べて確認してください。`);
    }
    if (parsed.issues.orphans.length) {
      const sample = parsed.issues.orphans.slice(0, 3).map((s) => `「${s.length > 20 ? s.slice(0, 20) + '…' : s}」`).join('、');
      warnings.push(`タイムコードがないため字幕として読めない部分が${parsed.issues.orphans.length}か所あり、結果に含まれていません（${sample}）。`
        + '元のファイルで、タイムコードの書き方や空行の位置を確認してください。');
    }

    const negative = [];
    for (const c of cues) {
      c.start += o.offset;
      c.end += o.offset;
      if (c.start < 0 || c.end < 0) {
        negative.push(c);
        c.start = Math.max(0, c.start);
        c.end = Math.max(0, c.end);
      }
      let lines = [];
      for (const l of c.text) lines.push(...transformLine(l, o, rules));
      // SRT では字幕内の空行は区切りとみなされるため常に除去する
      c.text = lines.filter((l) => l.trim() !== '');
    }

    if (o.removeEmptyCue) cues = cues.filter((c) => c.text.length > 0);
    if (o.sort) cues = cues.map((c, i) => ({ c, i })).sort((a, b) => a.c.start - b.c.start || a.i - b.i).map((x) => x.c);

    const stats = { cues: cues.length };

    // 時間の異常（本文だけを取り出すときは時間を出力しないので知らせない）
    if (!o.toText) {
      if (negative.length) {
        warnings.push(`時間をずらした結果、${negative.length}個の字幕が0秒より前になりました（${listCues(negative)}）。`
          + 'SRTでは0秒より前を表せないため、0秒に切り詰めています。ずらす量を見直してください。');
      }
      const reversed = cues.filter((c) => c.start > c.end);
      if (reversed.length) {
        warnings.push(`終了時刻が開始時刻より前になっている字幕が${reversed.length}個あります（${listCues(reversed)}）。`
          + 'このままでは表示されないソフトがあります。時刻は変更していないので、元のファイルを確認してください。');
      }
      const zero = cues.filter((c) => c.start === c.end);
      if (zero.length) {
        warnings.push(`表示時間が0秒の字幕が${zero.length}個あります（${listCues(zero)}）。画面に表示されない可能性があります。`);
      }
    }

    if (o.toText) {
      return { output: cues.map((c) => c.text.join('\n')).join('\n') + '\n', type: 'text', stats, warnings };
    }

    const out = cues.map((c, i) => {
      const num = o.renumber || !c.index ? String(i + 1) : c.index;
      const time = reformatTime
        ? `${msToTime(c.start)} --> ${msToTime(c.end)}`
        : `${c.startRaw} --> ${c.endRaw}`;
      return `${num}\n${time}\n${c.text.join('\n')}`;
    });
    return { output: out.join('\n\n') + '\n', type: 'srt', stats, warnings };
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
    return { output: lines.join('\n') + '\n', type: 'text', stats: { lines: lines.length }, warnings: [] };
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

  // 受け取ったファイル一覧は、読み込み前に配列へ写しておく。
  // ファイル選択欄は直後に空にされ、ドロップの一覧もイベント終了後は読めなくなるため、
  // 写さずに読み込むと2件目以降が失われる。
  async function addFiles(fileList) {
    const list = Array.from(fileList || []);
    if (!list.length) return;
    const loaded = await Promise.all(list.map(async (f) => {
      try {
        return { name: f.name, text: decode(await f.arrayBuffer()) };
      } catch (_) {
        return { name: f.name, error: true };
      }
    }));
    const failed = [];
    for (const r of loaded) {
      if (r.error) failed.push(r.name);
      else files.push(r);
    }
    renderFileList();
    updateDetected();
    if (failed.length) {
      $('summary').textContent = `読み込めなかったファイルがあります：${failed.join('、')}`;
    }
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

  // ---------- 保存する文字コード ----------
  // Shift_JIS の変換表は、ブラウザ自身の Shift_JIS 読み取り機能から組み立てる（外部ライブラリなし）。
  // 規格どおり、NEC選定IBM拡張（先頭バイト 0xED〜0xEF）は使わず、同じ文字はIBM拡張側の番号で書き出す。
  let sjisTable = null;
  function getSjisTable() {
    if (sjisTable) return sjisTable;
    const dec = new TextDecoder('shift_jis');
    const map = new Map();
    for (let b = 0xA1; b <= 0xDF; b++) map.set(dec.decode(new Uint8Array([b])), [b]); // 半角カナ
    for (let lead = 0x81; lead <= 0xFC; lead++) {
      if ((lead >= 0xA0 && lead <= 0xDF) || (lead >= 0xED && lead <= 0xEF)) continue;
      for (let t = 0x40; t <= 0xFC; t++) {
        if (t === 0x7F) continue;
        const s = dec.decode(new Uint8Array([lead, t]));
        if (s.length !== 1 || s === '\uFFFD') continue;
        if (!map.has(s)) map.set(s, [lead, t]);
      }
    }
    // JIS とWindowsで文字の割り当てが違うものは、Windowsで同じ見た目になる番号へ
    [['\u301C', 0x81, 0x60], ['\u2016', 0x81, 0x61], ['\u2212', 0x81, 0x7C], ['\u00A2', 0x81, 0x91],
      ['\u00A3', 0x81, 0x92], ['\u00AC', 0x81, 0xCA], ['\u2014', 0x81, 0x5C]]
      .forEach(([c, a, b]) => { if (!map.has(c)) map.set(c, [a, b]); });
    // 「¥」「‾」は 0x5C・0x7E にすると Windows では「\」「~」として読まれ、文字が変わってしまうため
    // 変換表に入れない（保存できない文字として知らせる）
    sjisTable = map;
    return map;
  }

  // 戻り値：{ bytes } または { unsupported: [{ ch, line }] }
  function encodeOutput(text, enc) {
    if (enc === 'sjis') {
      const table = getSjisTable();
      const out = [];
      const bad = [];
      const seen = new Set();
      let line = 1;
      for (const ch of text) {
        const cp = ch.codePointAt(0);
        if (cp < 0x80) { out.push(cp); if (cp === 10) line++; continue; }
        const b = table.get(ch);
        if (b) { out.push(...b); continue; }
        if (!seen.has(ch)) { seen.add(ch); bad.push({ ch, line }); }
      }
      return bad.length ? { unsupported: bad } : { bytes: new Uint8Array(out) };
    }
    const body = new TextEncoder().encode(text);
    if (enc !== 'utf8bom') return { bytes: body };
    const withBom = new Uint8Array(body.length + 3);
    withBom.set([0xEF, 0xBB, 0xBF]);
    withBom.set(body, 3);
    return { bytes: withBom };
  }

  function describeUnsupported(list, max = 8) {
    const shown = list.slice(0, max).map(({ ch, line }) => {
      const cp = ch.codePointAt(0).toString(16).toUpperCase().padStart(4, '0');
      return `「${ch}」（U+${cp}、${line}行目）`;
    }).join('、');
    return list.length > max ? `${shown} ほか${list.length - max}種類` : shown;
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

  const ENC_LABEL = { utf8: 'UTF-8', utf8bom: 'UTF-8（BOM付き）', sjis: 'Shift_JIS' };

  function showSaveError(msg) {
    const box = $('save-error');
    box.textContent = msg || '';
    box.hidden = !msg;
  }

  function download(r) {
    const enc = readOptions().encoding;
    const encoded = encodeOutput(r.output, enc);
    if (encoded.unsupported) {
      // 文字化けしたファイルを作らない：保存を止めて理由を示す
      showSaveError(`${outputName(r.name, r.type)} は保存していません。Shift_JIS で表せない文字があります：`
        + `${describeUnsupported(encoded.unsupported)}。`
        + 'これらの文字を置き換えるか、「保存する文字コード」で UTF-8（BOM付き）を選んでください。');
      return;
    }
    showSaveError('');
    const charset = enc === 'sjis' ? 'shift_jis' : 'utf-8';
    const blob = new Blob([encoded.bytes], { type: `text/plain;charset=${charset}` });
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
      span.textContent = outputName(r.name, r.type)
        + (r.warnings && r.warnings.length ? `（注意 ${r.warnings.length}件）` : '');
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

    showSaveError('');
    if (!sources.length) {
      $('summary').textContent = 'ファイルを読み込むか、テキストを貼り付けてください。';
      results = [];
      renderWarnings();
      renderOutputFiles();
      showResult(-1);
      return;
    }

    results = sources.map((s) => ({ name: s.name, ...formatAny(s.text, o) }));
    if (o.encoding === 'sjis') {
      for (const r of results) {
        const enc = encodeOutput(r.output, 'sjis');
        if (enc.unsupported) {
          r.warnings.push(`Shift_JIS で表せない文字があるため、このままでは Shift_JIS で保存できません：${describeUnsupported(enc.unsupported)}。`);
        }
      }
    }
    const srt = results.filter((r) => r.stats.cues !== undefined);
    const cueTotal = srt.reduce((n, r) => n + r.stats.cues, 0);
    const warnTotal = results.reduce((n, r) => n + r.warnings.length, 0);
    let msg = `${results.length}件を整形しました。`;
    if (srt.length) msg += ` SRT ${srt.length}件（字幕 合計${cueTotal}個）。`;
    if (warnTotal) msg += ` 確認が必要な点が${warnTotal}件あります（下に表示）。`;
    if (results.length > 1) msg += ' 下の一覧からファイルごとに表示・ダウンロードできます。';
    $('summary').textContent = msg;
    renderWarnings();
    renderOutputFiles();
    showResult(0);
  }

  // 注意点の一覧。利用者が読めるように、ファイル名ごとに並べる
  function renderWarnings() {
    const box = $('warnings');
    box.innerHTML = '';
    const withWarn = results.filter((r) => r.warnings && r.warnings.length);
    if (!withWarn.length) { box.hidden = true; return; }
    const title = document.createElement('p');
    title.className = 'srt-warnings-title';
    title.textContent = '確認が必要な点';
    box.appendChild(title);
    for (const r of withWarn) {
      if (results.length > 1) {
        const name = document.createElement('p');
        name.className = 'srt-warnings-file';
        name.textContent = r.name === 'pasted.txt' ? '貼り付けたテキスト' : r.name;
        box.appendChild(name);
      }
      const ul = document.createElement('ul');
      for (const w of r.warnings) {
        const li = document.createElement('li');
        li.textContent = w;
        ul.appendChild(li);
      }
      box.appendChild(ul);
    }
    box.hidden = false;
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
    dz.addEventListener('drop', (e) => addFiles(Array.from(e.dataTransfer ? e.dataTransfer.files : [])));
    dz.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); $('file-input').click(); }
    });
    $('file-input').addEventListener('change', (e) => {
      const picked = Array.from(e.target.files || []); // 空にする前に写す
      e.target.value = '';
      addFiles(picked);
    });

    $('input-text').addEventListener('input', updateDetected);
    document.querySelectorAll('.options-grid input, .options-grid textarea')
      .forEach((el) => el.addEventListener('change', saveOptions));

    $('btn-run').addEventListener('click', run);
    $('opt-encoding').addEventListener('change', () => { saveOptions(); showSaveError(''); });
    $('btn-clear').addEventListener('click', () => {
      files.length = 0;
      results = [];
      $('input-text').value = '';
      $('summary').textContent = '';
      showSaveError('');
      renderWarnings();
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

    updateDetected();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
