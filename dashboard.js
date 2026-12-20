/* Dungmori Study Plus — Trang Sổ tay */
(() => {
  'use strict';

  const store = globalThis.DMX.store;
  const ruby = globalThis.DMX.ruby;
  const csv = globalThis.DMX.csv;

  const PAGE_SIZE = 50;
  let allEntries = [];
  let filterMode = 'unmastered';
  let searchQuery = '';
  let shownCount = PAGE_SIZE;
  let undoState = null;
  let undoTimer = 0;

  function el(tag, props = {}, ...kids) {
    const node = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) {
      if (k === 'class') node.className = v;
      else if (k === 'text') node.textContent = v;
      else if (k.startsWith('on')) node.addEventListener(k.slice(2), v);
      else if (v !== undefined && v !== null && v !== false) node.setAttribute(k, v === true ? '' : String(v));
    }
    for (const kid of kids) if (kid) node.append(kid);
    return node;
  }

  // Dựng <ruby> bằng DOM API — tuyệt đối không dùng innerHTML cho dữ liệu đã lưu
  function appendRuby(parent, str) {
    for (const part of ruby.parse(str || '')) {
      if (part.base != null) {
        const r = document.createElement('ruby');
        r.textContent = part.base;
        const rt = document.createElement('rt');
        rt.textContent = part.rt;
        r.append(rt);
        parent.append(r);
      } else {
        parent.append(document.createTextNode(part.text));
      }
    }
    return parent;
  }

  function fmtDate(ts) {
    if (!ts) return '';
    const d = new Date(ts);
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    return `${dd}/${mm}/${d.getFullYear()}`;
  }

  function downloadFile(name, content, type) {
    const blob = new Blob([content], { type });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function todayCompact() {
    const d = new Date();
    return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  }

  function showUndo(msg, restoreFn) {
    const bar = document.getElementById('undo-bar');
    const msgEl = document.getElementById('undo-msg');
    if (!bar || !msgEl) return;
    undoState = restoreFn;
    msgEl.textContent = msg;
    bar.hidden = false;
    clearTimeout(undoTimer);
    undoTimer = setTimeout(() => {
      bar.hidden = true;
      undoState = null;
    }, 5000);
  }

  function getFiltered() {
    const q = searchQuery.trim().toLowerCase();
    return allEntries.filter((e) => {
      if (filterMode === 'unmastered' && e.mastered) return false;
      if (filterMode === 'mastered' && !e.mastered) return false;
      if (!q) return true;
      const hay = [e.question, e.answer, e.chosen, ...(e.options || [])].join(' ').toLowerCase();
      return hay.includes(q);
    });
  }

  function renderNotebook() {
    const listEl = document.getElementById('nb-list');
    const sumEl = document.getElementById('nb-summary');
    const moreBtn = document.getElementById('nb-more');
    if (!listEl || !sumEl || !moreBtn) return;

    const filtered = getFiltered();
    sumEl.textContent = `${filtered.length} câu phù hợp (tổng ${allEntries.length} câu trong sổ)`;
    listEl.replaceChildren();

    if (!filtered.length) {
      listEl.append(el('div', { class: 'empty', text: 'Chưa có câu sai nào khớp bộ lọc.' }));
      moreBtn.hidden = true;
      return;
    }

    const slice = filtered.slice(0, shownCount);
    const groups = new Map();
    for (const entry of slice) {
      const key = entry.lessonKey || entry.lessonTitle || 'Khác';
      if (!groups.has(key)) groups.set(key, { title: entry.lessonTitle || key, url: entry.lessonUrl || '', items: [] });
      groups.get(key).items.push(entry);
    }

    for (const g of groups.values()) {
      const block = el('div', { class: 'group-block' });
      const head = el('div', { class: 'group-head' });
      if (g.url) {
        head.append(el('a', { href: g.url, target: '_blank', rel: 'noopener', text: g.title }));
      } else {
        head.append(el('strong', { text: g.title }));
      }
      head.append(el('span', { class: 'muted', text: `${g.items.length} câu` }));
      block.append(head);

      for (const item of g.items) {
        const card = el('article', { class: 'card' });
        const qDiv = el('div', { class: 'card-q' });
        appendRuby(qDiv, item.question || '');
        card.append(qDiv);

        if (item.hasMedia) {
          card.append(el('span', { class: 'badge-media', text: '(câu có hình/âm thanh — mở bài để xem)' }));
        }

        const opts = Array.isArray(item.options) ? item.options : [];
        if (opts.length) {
          const ul = el('ul', { class: 'card-opts' });
          for (const opt of opts) {
            const cls = opt === item.answer ? 'is-correct' : (opt === item.chosen && opt !== item.answer ? 'is-wrong' : '');
            const li = el('li', { class: cls });
            appendRuby(li, opt);
            ul.append(li);
          }
          card.append(ul);
        } else {
          const ansDiv = el('div', { class: 'card-ans' });
          if (item.answer) {
            const ok = el('span', { class: 'ok' });
            ok.append(document.createTextNode('Đáp án: '));
            appendRuby(ok, item.answer);
            ansDiv.append(ok);
          }
          if (item.chosen) {
            if (item.answer) ansDiv.append(document.createTextNode(' · '));
            const bad = el('span', { class: 'bad' });
            bad.append(document.createTextNode('Bạn chọn: '));
            appendRuby(bad, item.chosen);
            ansDiv.append(bad);
          }
          card.append(ansDiv);
        }

        const toggleBtn = el('button', {
          type: 'button',
          text: item.mastered ? 'Chưa thuộc' : 'Đã thuộc',
          onclick: async () => {
            const next = Object.assign({}, item, { mastered: !item.mastered });
            await store.set({ ['nb:' + item.id]: next });
            const idx = allEntries.findIndex((x) => x.id === item.id);
            if (idx !== -1) allEntries[idx] = next;
            renderNotebook();
          },
        });

        const delBtn = el('button', {
          type: 'button',
          class: 'btn-danger',
          text: 'Xóa',
          onclick: async () => {
            const snapshot = Object.assign({}, item);
            await store.remove(['nb:' + item.id]);
            allEntries = allEntries.filter((x) => x.id !== item.id);
            renderNotebook();
            showUndo('Đã xóa câu khỏi Sổ tay', async () => {
              await store.set({ ['nb:' + snapshot.id]: snapshot });
              allEntries.push(snapshot);
              allEntries.sort((a, b) => (b.lastAt || 0) - (a.lastAt || 0));
              renderNotebook();
            });
          },
        });

        const foot = el('div', { class: 'card-foot' },
          el('span', { text: `Sai ${item.wrongCount || 1} lần · lần cuối ${fmtDate(item.lastAt)}` }),
          el('div', { class: 'card-actions' }, toggleBtn, delBtn)
        );
        card.append(foot);
        block.append(card);
      }

      listEl.append(block);
    }

    moreBtn.hidden = filtered.length <= shownCount;
  }

  async function loadNotebook() {
    const raw = await store.getByPrefix('nb:');
    allEntries = Object.values(raw)
      .filter((x) => x && typeof x === 'object' && x.id)
      .sort((a, b) => (b.lastAt || 0) - (a.lastAt || 0));
    renderNotebook();
  }

  function activeTab() {
    const h = (location.hash || '#notebook').replace(/^#/, '');
    const tabs = Array.from(document.querySelectorAll('.db-tabs a[data-tab]')).map((a) => a.dataset.tab);
    return tabs.includes(h) ? h : 'notebook';
  }

  function syncTabs() {
    const cur = activeTab();
    for (const a of document.querySelectorAll('.db-tabs a[data-tab]')) {
      a.classList.toggle('is-active', a.dataset.tab === cur);
    }
    for (const p of document.querySelectorAll('.db-panel')) {
      p.hidden = p.id !== 'tab-' + cur;
    }
  }

  document.getElementById('undo-btn').addEventListener('click', async () => {
    const fn = undoState;
    undoState = null;
    clearTimeout(undoTimer);
    document.getElementById('undo-bar').hidden = true;
    if (fn) await fn();
  });

  for (const btn of document.querySelectorAll('[data-filter]')) {
    btn.addEventListener('click', () => {
      filterMode = btn.dataset.filter;
      shownCount = PAGE_SIZE;
      for (const b of document.querySelectorAll('[data-filter]')) {
        b.classList.toggle('is-active', b === btn);
      }
      renderNotebook();
    });
  }

  document.getElementById('nb-search').addEventListener('input', (e) => {
    searchQuery = e.target.value || '';
    shownCount = PAGE_SIZE;
    renderNotebook();
  });

  document.getElementById('nb-more').addEventListener('click', () => {
    shownCount += PAGE_SIZE;
    renderNotebook();
  });

  document.getElementById('nb-export').addEventListener('click', () => {
    const filtered = getFiltered();
    downloadFile(`dungmori-cau-sai-${todayCompact()}.csv`, csv.toAnkiCsv(filtered), 'text/csv;charset=utf-8');
  });

  async function renderBookmarks() {
    const listEl = document.getElementById('bm-list');
    const sumEl = document.getElementById('bm-summary');
    if (!listEl || !sumEl) return;
    const fmt = globalThis.DMX.loopState.fmt;
    const raw = await store.getByPrefix('bm:');
    listEl.replaceChildren();
    let total = 0;
    const groups = Object.entries(raw)
      .filter(([, arr]) => Array.isArray(arr) && arr.length)
      .map(([k, arr]) => {
        total += arr.length;
        return { key: k, lessonKey: k.slice(3), items: arr.slice().sort((a, b) => (a.t || 0) - (b.t || 0)) };
      });
    sumEl.textContent = `${total} mốc video trong ${groups.length} bài học`;
    if (!groups.length) {
      listEl.append(el('div', { class: 'empty', text: 'Chưa có mốc video nào. Nhấn Shift + B khi xem bài học để lưu mốc.' }));
      return;
    }
    for (const g of groups) {
      const sample = g.items[0] || {};
      const title = sample.title || g.lessonKey;
      const baseUrl = sample.url || ('https://dungmori.com' + g.lessonKey);
      const block = el('div', { class: 'group-block' });
      block.append(el('div', { class: 'group-head' },
        el('a', { href: baseUrl, target: '_blank', rel: 'noopener', text: title }),
        el('span', { class: 'muted', text: `${g.items.length} mốc` })));
      for (let i = 0; i < g.items.length; i++) {
        const bm = g.items[i];
        const card = el('div', { class: 'card card-foot' },
          el('a', {
            href: `${baseUrl}#dmx-t=${bm.t}`,
            target: '_blank',
            rel: 'noopener',
            text: `${fmt(bm.t)} · ${bm.note || '(không ghi chú)'}`,
          }),
          el('button', {
            type: 'button',
            class: 'btn-danger',
            text: 'Xóa',
            onclick: async () => {
              const next = g.items.filter((_x, idx) => idx !== i);
              if (next.length) await store.set({ [g.key]: next });
              else await store.remove([g.key]);
              renderBookmarks();
            },
          }));
        block.append(card);
      }
      listEl.append(block);
    }
  }

  async function renderStats() {
    const cardsEl = document.getElementById('stats-cards');
    const chartEl = document.getElementById('stats-chart');
    if (!cardsEl || !chartEl) return;
    const statsLib = globalThis.DMX.stats;
    const got = await store.get(['stats', 'dailyGoal']);
    const stData = (got && got.stats) || { v: 1, days: {} };
    const goalMin = Math.max(1, Number((got && got.dailyGoal) || 30));
    const goalSec = goalMin * 60;
    const today = statsLib.dayKey();
    const days30 = statsLib.lastNDays(stData, today, 30);
    const days7 = days30.slice(-7);
    const weekMin = Math.round(days7.reduce((acc, d) => acc + d.a, 0) / 60);
    const monthMin = Math.round(days30.reduce((acc, d) => acc + d.a, 0) / 60);
    const totalQ = days30.reduce((acc, d) => acc + d.q, 0);
    const totalW = days30.reduce((acc, d) => acc + d.w, 0);
    const curStreak = statsLib.streak(stData, today, goalMin);
    const maxStreak = statsLib.bestStreak(stData, goalMin);

    cardsEl.replaceChildren(
      el('div', { class: 'stat-card' }, el('div', { class: 'stat-val', text: `${weekMin} phút` }), el('div', { class: 'stat-lbl', text: '7 ngày gần nhất' })),
      el('div', { class: 'stat-card' }, el('div', { class: 'stat-val', text: `${monthMin} phút` }), el('div', { class: 'stat-lbl', text: '30 ngày gần nhất' })),
      el('div', { class: 'stat-card' }, el('div', { class: 'stat-val', text: `${curStreak} ngày` }), el('div', { class: 'stat-lbl', text: 'Chuỗi hiện tại' })),
      el('div', { class: 'stat-card' }, el('div', { class: 'stat-val', text: `${maxStreak} ngày` }), el('div', { class: 'stat-lbl', text: 'Chuỗi dài nhất' })),
      el('div', { class: 'stat-card' }, el('div', { class: 'stat-val', text: `${totalQ} / ${totalW}` }), el('div', { class: 'stat-lbl', text: 'Câu đã làm / sai' }))
    );

    const maxSec = Math.max(goalSec, ...days30.map((d) => d.a), 60);
    chartEl.replaceChildren();
    for (const d of days30) {
      const mins = Math.round(d.a / 60);
      const pct = Math.max(d.a > 0 ? 4 : 2, Math.round((d.a / maxSec) * 100));
      const bar = el('div', {
        class: d.a >= goalSec ? 'bar is-goal' : 'bar',
        title: `${d.day} · ${mins} phút`,
      });
      bar.style.height = `${pct}%`;
      chartEl.append(el('div', { class: 'bar-col' }, bar));
    }
  }

  // Tab Sao lưu (DMX-22)
  const backup = globalThis.DMX.backup;
  const DEFAULTS = globalThis.DMX.DEFAULTS;
  let pendingImport = null;

  async function collectCurrentData() {
    const [settings, nbRaw, bmRaw, statsGot] = await Promise.all([
      store.get(Object.keys(DEFAULTS)),
      store.getByPrefix('nb:'),
      store.getByPrefix('bm:'),
      store.get(['stats']),
    ]);
    const notebook = {};
    for (const [k, v] of Object.entries(nbRaw)) {
      if (v && typeof v === 'object') notebook[v.id || k.slice(3)] = v;
    }
    const bookmarks = {};
    for (const [k, v] of Object.entries(bmRaw)) {
      if (Array.isArray(v)) bookmarks[k.slice(3)] = v;
    }
    return {
      settings,
      notebook,
      bookmarks,
      stats: (statsGot && statsGot.stats) || { v: 1, days: {} },
    };
  }

  const expBtn = document.getElementById('exp-btn');
  if (expBtn && backup) {
    expBtn.addEventListener('click', async () => {
      const cur = await collectCurrentData();
      const parts = {};
      if (document.getElementById('exp-settings').checked) parts.settings = cur.settings;
      if (document.getElementById('exp-notebook').checked) parts.notebook = cur.notebook;
      if (document.getElementById('exp-bookmarks').checked) parts.bookmarks = cur.bookmarks;
      if (document.getElementById('exp-stats').checked) parts.stats = cur.stats;
      const version = (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.getManifest)
        ? chrome.runtime.getManifest().version
        : '';
      const doc = backup.build(parts, { version });
      downloadFile(`dungmori-plus-backup-${todayCompact()}.json`, JSON.stringify(doc, null, 2), 'application/json;charset=utf-8');
    });
  }

  const impFile = document.getElementById('imp-file');
  const impMsg = document.getElementById('imp-msg');
  const impPreview = document.getElementById('imp-preview');
  const impSummary = document.getElementById('imp-summary');
  const impConfirm = document.getElementById('imp-confirm');
  const impCancel = document.getElementById('imp-cancel');

  function clearImport() {
    pendingImport = null;
    if (impPreview) impPreview.hidden = true;
    if (impFile) impFile.value = '';
  }

  if (impFile && backup) {
    impFile.addEventListener('change', async () => {
      const file = impFile.files && impFile.files[0];
      if (!file) return;
      impPreview.hidden = true;
      pendingImport = null;
      let parsed;
      try {
        parsed = JSON.parse(await file.text());
      } catch (_) {
        impMsg.textContent = 'File không hợp lệ';
        return;
      }
      const errors = backup.validate(parsed);
      if (errors.length) {
        impMsg.textContent = errors.join(' ');
        return;
      }
      const cur = await collectCurrentData();
      const result = backup.merge(cur, parsed, { settings: true, notebook: true, bookmarks: true, stats: true }, DEFAULTS);
      pendingImport = result;
      const s = result.summary;
      const lines = [
        `Cài đặt: ${s.settingsCount} khóa`,
        `Câu sai: ${s.notebook.total} (${s.notebook.added} mới)`,
        `Mốc video: ${s.bookmarks.total} (${s.bookmarks.added} mới)`,
        `Thống kê: ${s.stats.days} ngày`,
      ];
      impSummary.replaceChildren(el('div', { text: lines.join(' · ') }));
      if (s.ignoredSettings.length) {
        impSummary.append(el('div', {
          class: 'muted',
          text: `Bỏ qua khóa không hợp lệ / sai kiểu: ${s.ignoredSettings.join(', ')}`,
        }));
      }
      impMsg.textContent = '';
      impPreview.hidden = false;
    });
  }

  if (impConfirm) {
    impConfirm.addEventListener('click', async () => {
      if (!pendingImport) return;
      const d = pendingImport.data;
      const patch = {};
      if (d.settings) Object.assign(patch, d.settings);
      if (d.notebook) {
        for (const [id, entry] of Object.entries(d.notebook)) patch['nb:' + id] = entry;
      }
      if (d.bookmarks) {
        for (const [lk, arr] of Object.entries(d.bookmarks)) {
          if (arr.length) patch['bm:' + lk] = arr;
        }
      }
      if (d.stats) patch.stats = d.stats;
      await store.set(patch);
      await store.flush();
      clearImport();
      impMsg.textContent = 'Đã nhập dữ liệu thành công.';
      await Promise.all([loadNotebook(), renderBookmarks(), renderStats()]);
    });
  }

  if (impCancel) {
    impCancel.addEventListener('click', () => {
      clearImport();
      impMsg.textContent = 'Đã hủy nhập.';
    });
  }

  window.addEventListener('hashchange', syncTabs);
  syncTabs();
  loadNotebook();
  renderBookmarks();
  renderStats();

  globalThis.DMX_DASHBOARD = { el, appendRuby, fmtDate, downloadFile, todayCompact, showUndo, loadNotebook, renderBookmarks, renderStats };
})();
