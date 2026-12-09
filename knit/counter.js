(() => {
  'use strict';
  const KEY = 'kairac-counters-v1';
  const list = document.getElementById('ct-list');
  let data;
  function load() { try { data = JSON.parse(localStorage.getItem(KEY)) || null; } catch (e) { data = null; } if (!Array.isArray(data) || !data.length) data = [{ name: '段数', n: 0, goal: '' }]; }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { /* 保存できない環境ではメモリ上のみ */ } }
  function render() {
    list.textContent = '';
    data.forEach((c, i) => {
      const el = document.createElement('section');
      el.className = 'counter';
      el.innerHTML = `
        <div class="counter-head">
          <input type="text" class="ct-name" aria-label="カウンターの名前">
          <label class="ct-goal-wrap">目標 <input type="number" class="num ct-goal" min="0" aria-label="目標の数"></label>
        </div>
        <button type="button" class="ct-plus" aria-label="1つ増やす"><span class="ct-value"></span><span class="ct-sub">タップで＋1</span></button>
        <p class="ct-progress" aria-live="polite"></p>
        <div class="counter-actions">
          <button type="button" class="ct-minus">−1</button>
          <button type="button" class="ct-reset">0に戻す</button>
          ${data.length > 1 ? '<button type="button" class="ct-del">削除</button>' : ''}
        </div>`;
      const name = el.querySelector('.ct-name'), goal = el.querySelector('.ct-goal'), val = el.querySelector('.ct-value'), prog = el.querySelector('.ct-progress');
      name.value = c.name; goal.value = c.goal;
      const upd = () => {
        val.textContent = c.n;
        const g = parseInt(c.goal, 10);
        prog.textContent = g > 0 ? (c.n >= g ? `目標の${g}に到達しました` : `目標まであと${g - c.n}`) : '';
        el.classList.toggle('done', g > 0 && c.n >= g);
      };
      upd();
      name.addEventListener('input', () => { c.name = name.value; save(); });
      goal.addEventListener('input', () => { c.goal = goal.value; save(); upd(); });
      el.querySelector('.ct-plus').addEventListener('click', () => { c.n++; save(); upd(); if (navigator.vibrate) navigator.vibrate(15); });
      el.querySelector('.ct-minus').addEventListener('click', () => { if (c.n > 0) c.n--; save(); upd(); });
      const reset = el.querySelector('.ct-reset');
      reset.addEventListener('click', () => {
        if (reset.dataset.armed) { c.n = 0; save(); upd(); reset.textContent = '0に戻す'; delete reset.dataset.armed; return; }
        reset.dataset.armed = '1'; reset.textContent = 'もう一度押すと0に戻ります';
        setTimeout(() => { reset.textContent = '0に戻す'; delete reset.dataset.armed; }, 3000);
      });
      const del = el.querySelector('.ct-del');
      if (del) del.addEventListener('click', () => { data.splice(i, 1); save(); render(); });
      list.appendChild(el);
    });
  }
  document.getElementById('ct-add').addEventListener('click', () => { data.push({ name: `カウンター${data.length + 1}`, n: 0, goal: '' }); save(); render(); });
  // 画面を消さない
  let lock = null;
  const wl = document.getElementById('ct-wake');
  if (!('wakeLock' in navigator)) { wl.closest('label').hidden = true; }
  wl.addEventListener('change', async () => {
    try { if (wl.checked) { lock = await navigator.wakeLock.request('screen'); } else if (lock) { await lock.release(); lock = null; } } catch (e) { wl.checked = false; }
  });
  document.addEventListener('visibilitychange', async () => { if (wl.checked && document.visibilityState === 'visible') { try { lock = await navigator.wakeLock.request('screen'); } catch (e) { /* noop */ } } });
  load(); render();
})();
