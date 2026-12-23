'use strict';
(() => {
  const $ = (id) => document.getElementById(id);
  const IG = /^https:\/\/www\.instagram\.com\/(reel|p|tv)\/[A-Za-z0-9_-]{5,40}\/$/;
  const IMG = /^c\/[A-Za-z0-9_-]{5,60}\.jpg$/;
  const desktop = matchMedia('(hover:hover) and (pointer:fine)').matches;
  let D = null;
  let byId = {};
  const DAY = /^\d{4}-\d{2}-\d{2}$/;
  const NEW_DAYS = 7;
  let sortBy = 'rec';
  try { sortBy = localStorage.getItem('pb-sort') || 'rec'; } catch (e) { /* 用預設 */ }
  if (!['rec', 'new', 'add'].includes(sortBy)) sortBy = 'rec';

  const day = (s) => (DAY.test(s || '') ? s : '');
  const isNew = (v) => { const a = day(v.a); return a && a >= day(D && D.n) && (Date.now() - new Date(a + 'T00:00:00+08:00')) < NEW_DAYS * 864e5; };
  // 推薦：重點優先，其餘 IG 發佈日期新→舊；發佈日期：新→舊；最近收錄：收錄日新→舊
  const cmp = {
    rec: (x, y) => (y.star - x.star) || day(y.d).localeCompare(day(x.d)),
    new: (x, y) => day(y.d).localeCompare(day(x.d)),
    add: (x, y) => day(y.a).localeCompare(day(x.a)) || day(y.d).localeCompare(day(x.d)),
  };
  const sorted = (vs) => vs.slice().sort(cmp[sortBy]);

  // 用 DOM 組畫面（不用 innerHTML 塞資料），資料裡的文字一律當純文字
  function el(tag, attrs, ...kids) {
    const e = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v === undefined || v === null || v === false) continue;
      if (k === 'text') e.textContent = v;
      else if (k === 'on') e.addEventListener('click', v);
      else e.setAttribute(k, v);
    }
    for (const c of kids) if (c) e.append(c);
    return e;
  }

  function card(v) {
    if (!IG.test(v.url)) return null;
    // 手機上同一分頁開啟，系統會直接跳到 IG App；電腦開新分頁
    const a = el('a', { class: 'v', href: v.url, rel: 'noopener noreferrer', target: desktop ? '_blank' : null,
      'aria-label': v.title + '（在 Instagram 觀看）' });
    const im = el('div', { class: 'im' });
    if (v.cover && IMG.test(v.cover)) im.append(el('img', { src: v.cover, alt: '', loading: 'lazy', decoding: 'async' }));
    if (v.star) im.append(el('span', { class: 'star', text: '重點' }));
    if (isNew(v)) im.append(el('span', { class: 'new', text: 'NEW' }));
    im.append(el('span', { class: 'play', 'aria-hidden': 'true' }));
    const d = day(v.d);
    a.append(im, el('div', { class: 'tx' }, el('div', { class: 't', text: v.title }), v.note ? el('div', { class: 'n', text: v.note }) : null,
      d ? el('div', { class: 'd', text: d.replace(/-/g, '/') + ' 發佈' }) : null));
    return a;
  }

  const put = (...xs) => $('main').replaceChildren(...xs.filter(Boolean));
  const grid = (vs) => el('div', { class: 'grid' }, ...vs.map(card));
  const vids = (ids) => sorted(ids.map((id) => byId[id]).filter(Boolean));

  function route() {
    const p = new URLSearchParams(location.hash.slice(1));
    return { c: +p.get('c') || 0, q: p.get('q') || '' };
  }
  function go(c) {
    $('q').value = '';
    location.hash = c ? 'c=' + c : '';
    if (!c) history.replaceState(null, '', location.pathname + location.search);
    render();
    scrollTo({ top: 0 });
  }

  function chips(cur) {
    const box = $('chips');
    box.replaceChildren(
      el('button', { type: 'button', role: 'tab', 'aria-pressed': String(!cur), on: () => go(0) }, '全部'),
      ...D.categories.filter((c) => c.videos.length).map((c) =>
        el('button', { type: 'button', role: 'tab', 'aria-pressed': String(cur === c.id), 'data-c': c.id, on: () => go(c.id) },
          c.name, el('small', { text: String(c.videos.length) }))),
    );
    const on = box.querySelector('[aria-pressed=true]');
    if (on) on.scrollIntoView({ block: 'nearest', inline: 'center' });
  }

  function render() {
    const { c, q } = route();
    const m = $('main');
    const query = ($('q').value || q).trim().toLowerCase();
    chips(query ? -1 : c);
    if (query) {
      const names = Object.fromEntries(D.categories.map((k) => [k.id, k.name]));
      const hit = sorted(D.videos).filter((v) => (v.title + '\n' + v.note + '\n' + v.cats.map((x) => names[x]).join(' ')).toLowerCase().includes(query));
      put(el('h2', null, '搜尋結果', el('small', { text: hit.length + ' 支' })),
        hit.length ? grid(hit) : el('div', { class: 'empty', text: '找不到相關影片' }));
      return;
    }
    const cat = D.categories.find((k) => k.id === c);
    if (cat) {
      const vs = vids(cat.videos);
      put(
        el('h2', null, cat.name, el('small', { text: vs.length + ' 支' })),
        cat.tips ? el('div', { class: 'tips' }, el('b', { text: '動作要點' }), cat.tips) : null,
        grid(vs),
      );
      document.title = cat.name + '｜匹克球動作庫';
      return;
    }
    document.title = '匹克球動作庫';
    const parts = [];
    for (const k of D.categories) {
      const vs = vids(k.videos);
      if (!vs.length) continue;
      const more = vs.length > 4;
      parts.push(el('h2', null, k.name, el('small', { text: vs.length + ' 支' }),
        more ? el('button', { type: 'button', on: () => go(k.id), text: '看全部 ›' }) : null));
      parts.push(grid(vs.slice(0, 4)));
    }
    put(...(parts.length ? parts : [el('div', { class: 'empty', text: '還沒有影片' })]));
  }

  // 深色／淺色切換
  function paintMode() {
    const dark = document.documentElement.dataset.theme !== 'light';
    $('mode').textContent = dark ? '☀' : '☾';
    $('mode').setAttribute('aria-label', dark ? '切換成淺色模式' : '切換成深色模式');
    $('mode').title = $('mode').getAttribute('aria-label');
  }
  $('mode').addEventListener('click', () => {
    const next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem('pb-theme', next); } catch (e) { /* 存不了就只在這次有效 */ }
    paintMode();
  });
  paintMode();

  $('sort').value = sortBy;
  $('sort').addEventListener('change', () => {
    sortBy = $('sort').value in cmp ? $('sort').value : 'rec';
    try { localStorage.setItem('pb-sort', sortBy); } catch (e) { /* 只在這次有效 */ }
    render();
  });

  let t;
  $('q').addEventListener('input', () => { clearTimeout(t); t = setTimeout(render, 150); });
  addEventListener('hashchange', render);

  fetch('data.json', { cache: 'no-cache' })
    .then((r) => { if (!r.ok) throw new Error(); return r.json(); })
    .then((d) => {
      D = d;
      byId = Object.fromEntries(d.videos.map((v) => [v.id, v]));
      $('foot').textContent = '共 ' + d.videos.length + ' 支影片・更新於 ' + d.updated + '・點影片會在 Instagram 開啟';
      const fresh = d.videos.filter(isNew).length;
      $('upd').textContent = '資料更新於 ' + String(d.updated || '').replace(/^\d{4}\//, '') + (fresh ? '・最近 7 天新增 ' + fresh + ' 支' : '');
      render();
    })
    .catch(() => { $('main').replaceChildren(el('div', { class: 'empty', text: '載入失敗，請確認網路後重新整理' })); });

  // 「加到主畫面」需要 service worker；後台預覽時不註冊
  if ('serviceWorker' in navigator && !location.pathname.startsWith('/preview/')) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
})();
