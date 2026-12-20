/* Dungmori Study Plus — content script
 * Mọi selector của trang Dungmori gom ở SEL để dễ sửa khi trang đổi giao diện.
 */
(() => {
  'use strict';
  if (window.__dmxLoaded) return;
  window.__dmxLoaded = true;

  // ---------------------------------------------------------------------------
  // Selectors
  // ---------------------------------------------------------------------------
  const SEL = {
    app: '#application',
    lessonMain: '#lesson-main',
    tabLesson: '#tabLesson',
    tabExercise: '#tabExercise',
    question: '.wrap-question',
    questionAudio: 'audio',
    questionAudioBtn: 'svg.cursor-pointer, .buttonAudio',
    fillInput: '.missingWord',
    orderPool: '.sentence-jumble-item[data-uuid]',
    orderChip: '.sentence-jumble-item[data-uuid]',
    orderSlot: '.wrapper-user-result .sentence-jumble-item-result[data-uuid]',
    checkButton: '#checkButton',
    explainPopup: '#explanationPopup',
    explainOverlay: '#popupOverlay',
    explainBtn: '[id*="explain" i]:not(#explanationPopup):not(#content_explain):not(#iconResultExplanationPopup):not(#textResultExplanationPopup):not(#btn-toggle-explanationPopup-full-screen), [class*="explain" i]:not(#explanationPopup):not(#content_explain), [data-action="explain"], [data-explain]',
    explainClose: '#explanationPopup button[id*="close" i], #explanationPopup button[class*="close" i], #explanationPopup [aria-label*="đóng" i], #explanationPopup [aria-label*="close" i], #explanationPopup .btn-close',
    videoWrapper: '#video-wrapper',
    player: '#my-video',
    video: '#my-video_html5_api, #my-video video',
    controlBar: '#my-video .vjs-control-bar',
    progressHolder: '#my-video .vjs-progress-holder',
    fullscreenBtn: '#my-video .vjs-fullscreen-control',
    toc: '#container-list-course',
    tocScroller: '.overflow-y-auto',
    currentLesson: '#current-lesson',
    lesson: '.lesson',
    groupList: '.group-list',
    lessonName: '.name-lesson',
    headerInner: '.header-inner',
    examApp: '.examApp, #test-online-home, [id*="test-online"]',
    examQuestion: '.examApp .question-item, .examApp .wrap-question, .examApp [data-question-id], .examApp .item-question, #test-online-home .question-item, #test-online-home .wrap-question',
    examOption: '.span-option, .answer-item, .option-item, [data-answer], label',
  };

  // ---------------------------------------------------------------------------
  // Settings / storage
  // ---------------------------------------------------------------------------
  const DEFAULTS = globalThis.DMX.DEFAULTS;
  const AREA = globalThis.DMX.AREA;
  const KEYS = Object.keys(DEFAULTS);
  const hasChrome = typeof chrome !== 'undefined' && chrome.storage && chrome.storage.local;
  const store = globalThis.DMX.store;
  let S = structuredClone(DEFAULTS);
  const save = (obj) => store.set(obj);

  const state = {
    focus: false,
    tocOverride: null, // mode tạm thời khi đang theater / tập trung
    helpOpen: false,
    hoverVideo: false,
    lastEnter: 0,
    chapterSig: '',
  };

  const DOCK_MIN = 1024;
  const bucket = () => (innerWidth >= 1920 ? 'xl' : innerWidth >= 1440 ? 'lg' : 'md');
  const DEF_TOC = { md: 'rail', lg: 'expanded', xl: 'expanded' };
  const DEF_TOCW = { md: 400, lg: 420, xl: 450 };
  const TOC_ORDER = ['expanded', 'rail', 'hidden'];
  const TOC_LABEL = { expanded: 'Mục lục: mở rộng', rail: 'Mục lục: thu gọn', hidden: 'Mục lục: ẩn' };
  const THEME_LABEL = { light: 'Giao diện sáng', dark: 'Giao diện tối', system: 'Giao diện theo hệ thống' };
  const PALETTES = ['forest', 'graphite', 'sepia'];
  const PALETTE_LABEL = { forest: 'Rừng đêm', graphite: 'Than chì', sepia: 'Sepia đêm' };

  // ---------------------------------------------------------------------------
  // Helpers
  // ---------------------------------------------------------------------------
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const root = document.documentElement;
  const cls = (name, on) => root.classList.toggle(name, !!on);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const visible = (el) => !!el && el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
  const norm = (s) => (s || '').replace(/\s+/g, ' ').trim();
  const h = (tag, props = {}, ...kids) => {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(props)) {
      if (k === 'class') el.className = v;
      else if (k === 'text') el.textContent = v;
      else if (k === 'html') el.innerHTML = v; // chỉ dùng cho SVG tĩnh của extension
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else el.setAttribute(k, v);
    }
    for (const kid of kids) if (kid) el.append(kid);
    return el;
  };
  const ICON = {
    menu: '<svg viewBox="0 0 24 24"><path d="M4 6h16M4 12h16M4 18h16"/></svg>',
    theater: '<svg viewBox="0 0 24 24"><rect x="2.5" y="6" width="19" height="12" rx="2"/><path d="M6 10v4M18 10v4"/></svg>',
    focus: '<svg viewBox="0 0 24 24"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>',
    theme: '<svg viewBox="0 0 24 24"><path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/></svg>',
    help: '<svg viewBox="0 0 24 24"><rect x="2.5" y="6" width="19" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/></svg>',
    chevron: '<svg viewBox="0 0 24 24"><path d="M15 6l-6 6 6 6"/></svg>',
  };

  // Toast giữa đáy màn hình
  let toastEl, toastTimer;
  function toast(msg) {
    if (!toastEl) {
      toastEl = h('div', { class: 'dmx-toast', role: 'status' });
      document.body.append(toastEl);
    }
    toastEl.textContent = msg;
    toastEl.classList.add('dmx-show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('dmx-show'), 1400);
  }

  // Thông báo nhỏ giữa video
  function osd(text) {
    const host = $(SEL.player);
    if (!host) return toast(text);
    let el = host.querySelector(':scope > .dmx-osd');
    if (!el) {
      el = h('div', { class: 'dmx-osd' });
      host.append(el);
    }
    el.textContent = text;
    el.classList.remove('dmx-show');
    void el.offsetWidth;
    el.classList.add('dmx-show');
    clearTimeout(el._t);
    el._t = setTimeout(() => el.classList.remove('dmx-show'), 650);
  }

  // ---------------------------------------------------------------------------
  // Ngữ cảnh trang
  // ---------------------------------------------------------------------------
  const isExercise = () => {
    const t = $(SEL.tabExercise);
    return !!t && getComputedStyle(t).display !== 'none';
  };
  const isLesson = () => !isExercise() && visible($(SEL.tabLesson));
  const isMockTest = () => !$(SEL.lessonMain) && (!!$(SEL.examApp) || /^\/test-online(\/|$)/.test(location.pathname));
  const getVideo = () => $(SEL.video);
  const dockable = () => !isMockTest() && S.tocDock && innerWidth >= DOCK_MIN && !!$(SEL.toc);

  // ---------------------------------------------------------------------------
  // Trắc nghiệm
  // ---------------------------------------------------------------------------
  function currentQuestion() {
    const ex = $(SEL.tabExercise);
    if (!ex) return null;
    return $$(SEL.question, ex).find((q) => !q.classList.contains('hidden') && visible(q)) || null;
  }
  function checkBtn() {
    return $$(SEL.checkButton).find(visible) || null;
  }
  function quizState() {
    const q = currentQuestion();
    if (!q) return null;
    const radios = $$('input[type="radio"]', q);
    const labels = radios.map((r) => r.closest('label')).filter(Boolean);
    const btn = checkBtn();
    const text = btn ? btn.textContent.trim().toUpperCase() : '';
    // Trang chấm ngay khi chọn: nút đổi từ KIỂM TRA (khóa) sang LÀM TIẾP (bấm được)
    const answered = !!btn && !btn.disabled && text.includes('TIẾP');
    return { q, isMC: radios.length > 0, labels, btn, answered };
  }
  function flash(el) {
    el.classList.remove('dmx-flash');
    void el.offsetWidth;
    el.classList.add('dmx-flash');
    setTimeout(() => el.classList.remove('dmx-flash'), 450);
  }
  function pickAnswer(n) {
    const st = quizState();
    if (!st || !st.isMC) return false;
    if (st.answered) {
      toast('Câu này đã chấm — nhấn Enter để làm tiếp');
      return true;
    }
    const lab = st.labels[n - 1];
    if (!lab) return true; // phím vượt số đáp án: nuốt phím, không làm gì
    lab.click();
    flash(lab);
    return true;
  }
  function popupPrimary() {
    // Popup của trang (vd. kết thúc bài tập) có nút "Làm tiếp"
    return $$('button').find((b) => b.id !== 'checkButton' && /^làm tiếp$/i.test(norm(b.textContent)) && visible(b)) || null;
  }
  function pressEnter(e) {
    if (e.repeat) return true;
    const now = Date.now();
    if (now - state.lastEnter < 350) return true; // chống bấm đúp
    const pop = popupPrimary();
    if (pop) {
      state.lastEnter = now;
      pop.click();
      return true;
    }
    const st = quizState();
    if (!st || !st.isMC) return false;
    if (!st.answered) {
      toast(`Chọn đáp án bằng phím 1–${clamp(st.labels.length, 1, 9)} trước`);
      return true;
    }
    state.lastEnter = now;
    st.btn.click();
    return true;
  }

  // ---------------------------------------------------------------------------
  // Video
  // ---------------------------------------------------------------------------
  function togglePlay() {
    const v = getVideo();
    if (!v) return false;
    if (v.paused) { v.play().catch(() => {}); osd('▶ Phát'); } else { v.pause(); osd('❚❚ Dừng'); }
    return true;
  }
  function seek(d, play) {
    const v = getVideo();
    if (!v) return false;
    const max = Number.isFinite(v.duration) ? v.duration : Infinity;
    v.currentTime = clamp(v.currentTime + d, 0, max);
    if (play && v.paused) v.play().catch(() => {});
    osd(play ? '↺ Nghe lại 5s' : (d > 0 ? '+' : '−') + Math.abs(d) + 's');
    return true;
  }
  let ignoreRateUntil = 0;
  function applyVideoRate(v = getVideo()) {
    if (!v) return;
    const target = clamp(Number(S.rate) || 1, 0.25, 3);
    if (v.playbackRate !== target) {
      ignoreRateUntil = Date.now() + 1500;
      v.playbackRate = target;
    }
  }
  function setRate(delta) {
    const v = getVideo();
    if (!v) return false;
    const r = clamp(Math.round((v.playbackRate + delta) * 100) / 100, 0.25, 3);
    ignoreRateUntil = Date.now() + 1500;
    v.playbackRate = r;
    S.rate = r;
    save({ rate: r });
    osd(r + 'x');
    return true;
  }
  function setVolume(delta) {
    const v = getVideo();
    if (!v) return false;
    v.muted = false;
    v.volume = clamp(Math.round((v.volume + delta) * 100) / 100, 0, 1);
    osd('Âm lượng ' + Math.round(v.volume * 100) + '%');
    return true;
  }
  function toggleMute() {
    const v = getVideo();
    if (!v) return false;
    v.muted = !v.muted;
    osd(v.muted ? 'Tắt tiếng' : 'Bật tiếng');
    return true;
  }
  function fullscreen() {
    const b = $(SEL.fullscreenBtn);
    if (!b) return false;
    b.click();
    return true;
  }
  const hookedVideos = new WeakSet();
  function hookVideo() {
    const v = getVideo();
    if (!v || hookedVideos.has(v)) return;
    hookedVideos.add(v);
    emit('video:change', { video: v });
    const syncRate = () => {
      if (S.rate && S.rate !== 1) applyVideoRate(v);
    };
    v.addEventListener('loadedmetadata', syncRate);
    v.addEventListener('play', syncRate, { once: true });
    v.addEventListener('ratechange', () => {
      if (Date.now() < ignoreRateUntil) return;
      const r = clamp(Math.round(v.playbackRate * 100) / 100, 0.25, 3);
      if (r !== S.rate) { S.rate = r; save({ rate: r }); }
    });
    if (v.readyState >= 1) syncRate();
  }

  // ---------------------------------------------------------------------------
  // Theater / kích thước video
  // ---------------------------------------------------------------------------
  const dirty = { header: true, chapter: true };

  function setTheater(on) {
    S.theater = !!on;
    save({ theater: S.theater });
    state.tocOverride = null;
    if (S.theater) dirty.chapter = true;
    apply();
    osd(S.theater ? 'Theater mode' : 'Thoát theater mode');
    if (S.theater) {
      const w = $(SEL.videoWrapper);
      if (w) {
        const y = w.getBoundingClientRect().top + scrollY - (state.focus ? 0 : 76) - 12;
        scrollTo({ top: Math.max(0, y), behavior: 'smooth' });
      }
    }
  }

  function startVideoResize(e) {
    if (e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    const w = $(SEL.videoWrapper);
    const main = $(SEL.lessonMain);
    if (!w || !main) return;
    const handle = e.currentTarget;
    handle.setPointerCapture(e.pointerId);
    const r = w.getBoundingClientRect();
    const sx = e.clientX, sy = e.clientY, sw = r.width, sh = r.height;
    const maxW = main.getBoundingClientRect().width;
    cls('dmx-resizing', true);
    const move = (ev) => {
      const vs = { w: Math.round(clamp(sw + 2 * (ev.clientX - sx), 480, maxW)) };
      if (ev.shiftKey) vs.h = Math.round(clamp(sh + (ev.clientY - sy), 240, innerHeight - 80));
      S.videoSize[bucket()] = vs;
      applyVideoSize();
    };
    const up = () => {
      handle.removeEventListener('pointermove', move);
      handle.removeEventListener('pointerup', up);
      handle.removeEventListener('pointercancel', up);
      cls('dmx-resizing', false);
      save({ videoSize: S.videoSize });
    };
    handle.addEventListener('pointermove', move);
    handle.addEventListener('pointerup', up);
    handle.addEventListener('pointercancel', up);
  }
  function resetVideoSize() {
    delete S.videoSize[bucket()];
    save({ videoSize: S.videoSize });
    applyVideoSize();
    osd('Kích thước mặc định');
  }
  function applyVideoSize() {
    const vs = S.videoSize[bucket()];
    cls('dmx-vsize', !!vs && !S.theater);
    cls('dmx-vfree', !!(vs && vs.h) && !S.theater);
    if (vs) root.style.setProperty('--dmx-video-w', vs.w + 'px');
    if (vs && vs.h) root.style.setProperty('--dmx-video-h', vs.h + 'px');
  }

  // ---------------------------------------------------------------------------
  // Mục lục (TOC)
  // ---------------------------------------------------------------------------
  const baseTocMode = () => S.tocMode[bucket()] || DEF_TOC[bucket()];
  function effectiveTocMode() {
    if (state.tocOverride) return state.tocOverride;
    if (state.focus) return 'hidden';
    if (S.theater) return baseTocMode() === 'hidden' ? 'hidden' : 'rail';
    return baseTocMode();
  }
  const tocWidth = () => S.tocWidth[bucket()] || DEF_TOCW[bucket()];
  function setTocMode(m, silent) {
    if (state.focus || S.theater) state.tocOverride = m;
    else {
      S.tocMode[bucket()] = m;
      save({ tocMode: S.tocMode });
    }
    apply();
    if (!silent) toast(TOC_LABEL[m]);
    if (m === 'expanded') setTimeout(scrollTocToCurrent, 300);
  }
  function cycleToc() {
    if (!dockable()) {
      toast(S.tocDock ? 'Màn hình hẹp: dùng nút mục lục của trang' : 'Đang tắt chế độ gắn mục lục (xem popup extension)');
      return;
    }
    const cur = effectiveTocMode();
    setTocMode(TOC_ORDER[(TOC_ORDER.indexOf(cur) + 1) % TOC_ORDER.length]);
  }
  function scrollTocToCurrent() {
    const cur = $(SEL.currentLesson);
    const sc = cur && cur.closest(SEL.tocScroller);
    if (!cur || !sc) return;
    const delta = cur.getBoundingClientRect().top - sc.getBoundingClientRect().top - sc.clientHeight / 2 + cur.offsetHeight / 2;
    sc.scrollBy({ top: delta, behavior: 'smooth' });
  }
  function focusSearch() {
    if (dockable() && effectiveTocMode() !== 'expanded') setTocMode('expanded', true);
    setTimeout(() => {
      const inp = $(SEL.toc + ' input');
      if (inp) { inp.focus(); inp.select(); }
    }, 320);
  }
  function startTocResize(e) {
    if (e.button !== 0) return;
    e.preventDefault();
    const handle = e.currentTarget;
    handle.setPointerCapture(e.pointerId);
    cls('dmx-resizing', true);
    const move = (ev) => {
      const w = Math.round(clamp(innerWidth - ev.clientX, 340, 600));
      S.tocWidth[bucket()] = w;
      root.style.setProperty('--dmx-toc-w', w + 'px');
    };
    const up = () => {
      handle.removeEventListener('pointermove', move);
      handle.removeEventListener('pointerup', up);
      handle.removeEventListener('pointercancel', up);
      cls('dmx-resizing', false);
      save({ tocWidth: S.tocWidth });
    };
    handle.addEventListener('pointermove', move);
    handle.addEventListener('pointerup', up);
    handle.addEventListener('pointercancel', up);
  }

  // ---------------------------------------------------------------------------
  // Chế độ tập trung & giao diện
  // ---------------------------------------------------------------------------
  function setFocus(on) {
    state.focus = !!on;
    state.tocOverride = null;
    apply();
    emit('focus:change', { focus: state.focus });
    toast(state.focus ? 'Chế độ tập trung — Esc hoặc Z để thoát' : 'Thoát chế độ tập trung');
  }
  const mq = matchMedia('(prefers-color-scheme: dark)');
  const isDark = () => S.theme === 'dark' || (S.theme === 'system' && mq.matches);
  function applyTheme() {
    root.dataset.dmxPalette = PALETTES.includes(S.palette) ? S.palette : 'forest';
    cls('dmx-dark', isDark());
  }
  function cyclePalette() {
    S.palette = PALETTES[(PALETTES.indexOf(S.palette) + 1) % PALETTES.length];
    save({ palette: S.palette });
    if (!isDark()) { S.theme = 'dark'; save({ theme: 'dark' }); }
    applyTheme();
    toast('Bộ màu tối: ' + PALETTE_LABEL[S.palette]);
  }
  function cycleTheme() {
    const order = ['light', 'dark', 'system'];
    S.theme = order[(order.indexOf(S.theme) + 1) % order.length];
    save({ theme: S.theme });
    applyTheme();
    toast(THEME_LABEL[S.theme]);
  }
  function markSiteHeader() {
    if (!dirty.header && $('.dmx-site-header')) return;
    const hdr = $(SEL.headerInner);
    const fixed = hdr && hdr.closest('.fixed');
    if (fixed && !fixed.classList.contains('dmx-site-header')) fixed.classList.add('dmx-site-header');
    // Tiêu đề khóa học nổi ("Sơ cấp N5") cũng là phần tử fixed ở đỉnh trang
    for (const el of $$(SEL.app + ' .fixed')) {
      if (el.classList.contains('dmx-site-header') || el.closest(SEL.toc) || el.matches('.btn-show-menu')) continue;
      const r = el.getBoundingClientRect();
      if (r.top < 40 && r.height > 0 && r.height < 90 && r.width < 400) el.classList.add('dmx-site-header');
    }
    if ($('.dmx-site-header')) dirty.header = false;
  }

  // ---------------------------------------------------------------------------
  // Bảng phím tắt
  // ---------------------------------------------------------------------------
  const SHORTCUTS = [
    ['Trắc nghiệm', [
      ['1 – 4 (tới 9)', 'Chọn đáp án — trang chấm đúng/sai ngay'],
      ['Enter', 'Làm tiếp (sang câu kế)'],
    ]],
    ['Video', [
      ['Space / K', 'Phát / dừng'],
      ['J / L', 'Lùi / tua 10 giây'],
      ['← / →', 'Lùi / tua 5 giây'],
      ['R', 'Nghe lại 5 giây vừa qua'],
      ['↑ / ↓', 'Âm lượng (khi trỏ chuột trên video)'],
      ['Shift + < / >', 'Giảm / tăng tốc độ (bước chỉnh trong popup)'],
      ['M', 'Tắt / bật tiếng'],
      ['F', 'Full screen'],
      ['T', 'Theater mode'],
    ]],
    ['Trang', [
      ['B', 'Mục lục: mở rộng → thu gọn → ẩn'],
      ['/', 'Tìm bài học'],
      ['Z', 'Chế độ tập trung'],
      ['Shift + D', 'Sáng / tối / theo hệ thống'],
      ['Shift + P', 'Đổi bộ màu tối: Rừng đêm / Than chì / Sepia'],
      ['?', 'Bảng phím tắt (tab Bài tập: xem giải thích)'],
      ['Esc', 'Đóng bảng / thoát tập trung'],
    ]],
  ];
  // ---------------------------------------------------------------------------
  // Lõi mở rộng (sự kiện, overlay, metrics, registry feature)
  // ---------------------------------------------------------------------------
  const listeners = new Map();
  const on = (ev, fn) => {
    if (!listeners.has(ev)) listeners.set(ev, new Set());
    listeners.get(ev).add(fn);
  };
  const off = (ev, fn) => {
    const set = listeners.get(ev);
    if (set) set.delete(fn);
  };
  const emit = (ev, data) => {
    const set = listeners.get(ev);
    if (!set) return;
    for (const fn of set) {
      try { fn(data); } catch (err) { console.warn('[DMX] event', ev, err); }
    }
  };

  const metrics = { ensureCalls: 0, ensureMs: 0, perFeatureMs: {} };
  const warnedFeatures = new Set();
  const warnOnce = (id, err) => {
    if (warnedFeatures.has(id)) return;
    warnedFeatures.add(id);
    console.warn('[DMX]', id, err);
  };

  let activeOverlay = null;
  const overlay = {
    open(cfg) {
      if (activeOverlay) overlay.close();
      activeOverlay = cfg || {};
    },
    close() {
      if (!activeOverlay) return;
      const o = activeOverlay;
      activeOverlay = null;
      try { if (o.close) o.close(); } catch (err) { console.warn('[DMX] overlay', err); }
    },
    isOpen() { return !!activeOverlay; },
  };

  const lessonKey = () => location.pathname.replace(/\/+$/, '');
  const lessonTitle = () => {
    const cur = $(SEL.currentLesson);
    if (!cur) return '';
    return norm(($(SEL.lessonName, cur) || cur).textContent || '');
  };

  let features = [];
  let lastLessonKey = '';
  let helpMerged = false;

  const ctx = {
    SEL,
    get S() { return S; },
    save,
    $,
    $$,
    h,
    clamp,
    norm,
    visible,
    toast,
    osd,
    flash,
    isTyping: (t) => isTyping(t),
    isLesson,
    isExercise,
    isMockTest,
    getVideo,
    currentQuestion,
    checkBtn,
    quizState,
    lessonKey,
    lessonTitle,
    apply,
    ICON,
    on,
    off,
    emit,
    overlay,
    metrics,
  };

  function mergeHelp() {
    if (helpMerged) return;
    helpMerged = true;
    for (const f of features) {
      if (!Array.isArray(f.help)) continue;
      for (const [sec, rows] of f.help) {
        if (!Array.isArray(rows) || !rows.length) continue;
        let group = SHORTCUTS.find((g) => g[0] === sec);
        if (!group) {
          group = [sec, []];
          SHORTCUTS.push(group);
        }
        group[1].push(...rows);
      }
    }
  }

  let helpEl;
  function openHelp() {
    if (!helpEl) {
      mergeHelp();
      const card = h('div', { class: 'dmx-help-card', role: 'dialog', 'aria-label': 'Phím tắt' },
        h('div', { class: 'dmx-help-head' },
          h('div', { class: 'dmx-help-title', text: 'Phím tắt — Dungmori Study Plus' }),
          h('button', { class: 'dmx-help-close', text: 'Esc', title: 'Đóng', onclick: closeHelp })));
      const grid = h('div', { class: 'dmx-help-grid' });
      for (const [title, rows] of SHORTCUTS) {
        const col = h('div', { class: 'dmx-help-col' }, h('div', { class: 'dmx-help-sec', text: title }));
        for (const [k, d] of rows) col.append(h('div', { class: 'dmx-help-row' }, h('kbd', { text: k }), h('span', { text: d })));
        grid.append(col);
      }
      card.append(grid, h('div', { class: 'dmx-help-foot', text: 'Phím tắt tự tắt khi bạn đang gõ trong ô nhập. Cài đặt: bấm biểu tượng extension trên thanh công cụ.' }));
      helpEl = h('div', { class: 'dmx-help', onclick: (e) => { if (e.target === helpEl) closeHelp(); } }, card);
      document.body.append(helpEl);
    }
    helpEl.classList.add('dmx-show');
    state.helpOpen = true;
  }
  function closeHelp() {
    if (helpEl) helpEl.classList.remove('dmx-show');
    state.helpOpen = false;
  }

  // ---------------------------------------------------------------------------
  // UI của extension (rail, tay nắm, khối "Bài trong chương", gợi ý phím)
  // ---------------------------------------------------------------------------
  let railEl, railPct, pullEl, tocHandle, hintEl;
  function buildChrome() {
    if (!hintEl) {
      hintEl = h('div', { class: 'dmx-hint' });
      document.body.append(hintEl);
    }
    if (isMockTest()) return;
    if (!railEl) {
      const btn = (icon, title, fn) => h('button', { class: 'dmx-rail-btn', title, 'aria-label': title, html: ICON[icon], onclick: fn });
      railPct = h('div', { class: 'dmx-rail-pct', title: 'Tiến độ bài đang học' });
      railEl = h('div', { class: 'dmx-rail' },
        btn('menu', 'Mở mục lục (B)', () => setTocMode('expanded')),
        railPct,
        h('div', { class: 'dmx-rail-sep' }),
        btn('theater', 'Theater mode (T)', () => setTheater(!S.theater)),
        btn('focus', 'Chế độ tập trung (Z)', () => setFocus(!state.focus)),
        btn('theme', 'Sáng / tối (Shift + D)', cycleTheme),
        btn('help', 'Bảng phím tắt (?)', openHelp));
      document.body.append(railEl);
    }
    if (!pullEl) {
      pullEl = h('button', { class: 'dmx-pull', title: 'Hiện mục lục (B)', 'aria-label': 'Hiện mục lục', html: ICON.chevron, onclick: () => setTocMode('rail') });
      document.body.append(pullEl);
    }
    if (!tocHandle) {
      tocHandle = h('div', { class: 'dmx-toc-handle', title: 'Kéo để đổi độ rộng · double-click để về mặc định' });
      tocHandle.addEventListener('pointerdown', startTocResize);
      tocHandle.addEventListener('dblclick', () => {
        delete S.tocWidth[bucket()];
        save({ tocWidth: S.tocWidth });
        root.style.setProperty('--dmx-toc-w', tocWidth() + 'px');
      });
      document.body.append(tocHandle);
    }
  }

  function ensureTheaterButton() {
    const bar = $(SEL.controlBar);
    if (!bar || bar.querySelector('.dmx-theater-btn')) return;
    const b = h('button', {
      class: 'vjs-control vjs-button dmx-theater-btn', type: 'button', title: 'Theater mode (T)', 'aria-label': 'Theater mode',
      html: ICON.theater,
      onclick: (e) => { e.stopPropagation(); setTheater(!S.theater); },
    });
    const fs = bar.querySelector('.vjs-fullscreen-control');
    bar.insertBefore(b, fs || null);
  }

  function ensureVideoHandle() {
    const w = $(SEL.videoWrapper);
    if (!w || w.querySelector(':scope > .dmx-vhandle')) return;
    const hd = h('div', { class: 'dmx-vhandle', title: 'Kéo để đổi kích thước video (giữ Shift: tự do) · double-click: mặc định' });
    hd.addEventListener('pointerdown', startVideoResize);
    hd.addEventListener('dblclick', (e) => { e.stopPropagation(); resetVideoSize(); });
    w.append(hd);
  }

  function updateRail() {
    if (!railPct) return;
    const cur = $(SEL.currentLesson);
    const m = cur && norm(cur.textContent).match(/(\d{1,3})%/);
    const txt = m ? m[1] + '%' : '';
    if (railPct.textContent !== txt) railPct.textContent = txt;
    railEl.querySelector('[title^="Theater"]').classList.toggle('dmx-on', S.theater);
    railEl.querySelector('[title^="Chế độ tập trung"]').classList.toggle('dmx-on', state.focus);
  }

  function updateHint() {
    if (!hintEl) return;
    let txt = '';
    if (S.hints && !state.focus) {
      const parts = [];
      if (isExercise()) {
        const st = quizState();
        if (S.quizKeys && st && st.isMC) parts.push(st.answered ? 'Enter: làm tiếp' : `1–${clamp(st.labels.length, 1, 9)}: chọn đáp án`);
      } else if (isLesson() && S.videoKeys && getVideo()) {
        parts.push('Space: phát/dừng', 'J/L: ±10s', 'T: theater');
      }
      for (const f of features) {
        if (typeof f.hint !== 'function') continue;
        try {
          const extra = f.hint(ctx);
          if (extra) parts.push(String(extra));
        } catch (err) { warnOnce(f.id || 'feature', err); }
      }
      if (parts.length) {
        if (!parts.some((p) => p.startsWith('?:'))) parts.push('?: phím tắt');
        txt = parts.join('  ·  ');
      }
    }
    if (hintEl.textContent === txt) return;
    // Hiện gợi ý khi ngữ cảnh đổi rồi tự ẩn sau vài giây để không che nội dung
    hintEl.textContent = txt;
    hintEl.classList.toggle('dmx-show', !!txt);
    clearTimeout(hintEl._t);
    if (txt) hintEl._t = setTimeout(() => hintEl.classList.remove('dmx-show'), 6000);
  }

  // ---- Khối "Bài trong chương" (hiện trong theater mode) ----
  function readChapter() {
    const cur = $(SEL.currentLesson);
    const toc = $(SEL.toc);
    if (!toc) return null;
    const scroller = (cur && cur.closest(SEL.tocScroller)) || toc;
    const chapterTitle = norm((scroller.firstElementChild || {}).textContent || '').split(' Phần')[0].slice(0, 40);
    const groups = $$(SEL.groupList, scroller).map((g) => {
      const head = g.children[0];
      const leaf = head && Array.from(head.querySelectorAll('*')).find((x) => x.children.length === 0 && norm(x.textContent));
      const lessons = $$(SEL.lesson, g).map((el) => {
        const text = norm(el.textContent);
        return {
          el,
          name: norm(($(SEL.lessonName, el) || el).textContent) || text.slice(0, 60),
          mins: (text.match(/(\d+)\s*phút/) || [])[1] || '',
          pct: (text.match(/(\d{1,3})%/) || [])[1] || '',
          done: !!el.querySelector('img[src*="done"]'),
          current: el.id === 'current-lesson',
        };
      });
      return { title: leaf ? norm(leaf.textContent) : '', lessons };
    }).filter((g) => g.lessons.length);
    return { chapterTitle, groups };
  }
  function thumbOf(el) {
    for (const x of el.querySelectorAll('*')) {
      const bg = getComputedStyle(x).backgroundImage;
      if (bg && bg !== 'none' && bg.includes('url(') && !bg.includes('/icons/')) return bg;
    }
    return '';
  }
  function ensureChapterBlock() {
    let block = $('.dmx-chapter');
    if (!S.theater) { if (block) block.hidden = true; return; }
    const tl = $(SEL.tabLesson);
    const inner = tl && tl.firstElementChild;
    if (!inner) return;
    if (!dirty.chapter && block && inner.contains(block) && !block.hidden) return;
    dirty.chapter = false;
    const data = readChapter();
    if (!data || !data.groups.length) return;
    if (!block || !inner.contains(block)) {
      block = h('section', { class: 'dmx-chapter' });
      const card = Array.from(inner.children).find((c) => /rounded-2xl/.test(c.className));
      inner.insertBefore(block, card || null);
      state.chapterSig = '';
    }
    block.hidden = false;
    const all = data.groups.flatMap((g) => g.lessons);
    const sig = S.chapterLayout + '|' + all.map((l) => l.name + l.pct + l.done + l.current).join(';');
    if (sig === state.chapterSig) return;
    state.chapterSig = sig;
    block.dataset.layout = S.chapterLayout;
    block.replaceChildren();
    const doneCount = all.filter((l) => l.done).length;
    const toggle = h('button', {
      class: 'dmx-ch-toggle', type: 'button',
      title: 'Đổi kiểu hiển thị',
      text: S.chapterLayout === 'vertical' ? '⇆ Hàng ngang' : '⇅ Danh sách dọc',
      onclick: () => {
        S.chapterLayout = S.chapterLayout === 'vertical' ? 'horizontal' : 'vertical';
        save({ chapterLayout: S.chapterLayout });
        state.chapterSig = '';
        ensureChapterBlock();
      },
    });
    block.append(h('div', { class: 'dmx-ch-head' },
      h('div', { class: 'dmx-ch-title', text: 'Bài trong chương' + (data.chapterTitle ? ' · ' + data.chapterTitle : '') }),
      h('div', { class: 'dmx-ch-count', text: `${doneCount}/${all.length} bài đã xong` }),
      toggle));
    const list = h('div', { class: 'dmx-ch-list' });
    let currentItem = null;
    for (const g of data.groups) {
      list.append(h('div', { class: 'dmx-ch-group', text: g.title }));
      for (const l of g.lessons) {
        const meta = [l.mins && l.mins + ' phút', l.pct && l.pct + '%'].filter(Boolean).join(' · ');
        const thumb = h('span', { class: 'dmx-ch-thumb' });
        const bg = thumbOf(l.el);
        if (bg) thumb.style.backgroundImage = bg;
        const item = h('button', {
          class: 'dmx-ch-item' + (l.current ? ' is-current' : '') + (l.done ? ' is-done' : ''),
          type: 'button', title: l.name,
          onclick: () => { if (!l.current) l.el.click(); },
        }, thumb, h('span', { class: 'dmx-ch-body' },
          h('span', { class: 'dmx-ch-gname', text: g.title }),
          h('span', { class: 'dmx-ch-name', text: l.name }),
          h('span', { class: 'dmx-ch-meta', text: meta })),
        h('span', { class: 'dmx-ch-state', text: l.done ? '✓' : l.current ? '●' : '' }));
        if (l.current) currentItem = item;
        list.append(item);
      }
    }
    block.append(list);
    if (currentItem) {
      requestAnimationFrame(() => {
        if (S.chapterLayout === 'horizontal') list.scrollLeft = currentItem.offsetLeft - list.clientWidth / 2 + currentItem.offsetWidth / 2;
        else list.scrollTop = currentItem.offsetTop - list.clientHeight / 2 + currentItem.offsetHeight / 2;
      });
    }
  }

  // ---------------------------------------------------------------------------
  // Áp dụng trạng thái lên trang
  // ---------------------------------------------------------------------------
  function apply() {
    if (isMockTest()) {
      cls('dmx-on', true);
      cls('dmx-dock', false);
      delete root.dataset.dmxToc;
      cls('dmx-theater', false);
      cls('dmx-vsize', false);
      cls('dmx-vfree', false);
      cls('dmx-focus', state.focus);
      applyTheme();
      ensureUI();
      return;
    }
    const dock = dockable();
    const mode = effectiveTocMode();
    cls('dmx-on', true);
    cls('dmx-dock', dock);
    if (dock) root.dataset.dmxToc = mode; else delete root.dataset.dmxToc;
    root.style.setProperty('--dmx-toc-w', tocWidth() + 'px');
    cls('dmx-theater', S.theater);
    cls('dmx-focus', state.focus);
    applyVideoSize();
    applyTheme();
    ensureUI();
  }

  function ensureUI() {
    const t0 = performance.now();
    metrics.ensureCalls++;
    const curKey = lessonKey();
    if (lastLessonKey && curKey !== lastLessonKey) {
      const prev = lastLessonKey;
      lastLessonKey = curKey;
      emit('lesson:change', { key: curKey, prev });
    } else if (!lastLessonKey) {
      lastLessonKey = curKey;
    }
    buildChrome();
    markSiteHeader();
    if (!isMockTest()) {
      ensureTheaterButton();
      ensureVideoHandle();
      hookVideo();
      updateRail();
    }
    updateHint();
    if (!isMockTest()) ensureChapterBlock();
    for (const f of features) {
      if (typeof f.ensure !== 'function') continue;
      const ft0 = performance.now();
      try {
        f.ensure(ctx);
      } catch (err) {
        warnOnce(f.id || 'feature', err);
      }
      const id = f.id || 'feature';
      metrics.perFeatureMs[id] = (metrics.perFeatureMs[id] || 0) + (performance.now() - ft0);
    }
    metrics.ensureMs += performance.now() - t0;
  }

  // ---------------------------------------------------------------------------
  // Bàn phím
  // ---------------------------------------------------------------------------
  const isTyping = (t) => {
    if (!t || t === document.body) return false;
    if (t.isContentEditable) return true;
    if (t.tagName === 'TEXTAREA' || t.tagName === 'SELECT') return true;
    if (t.tagName === 'INPUT') return !/^(radio|checkbox|button|submit|reset|range|color|file|image)$/i.test(t.type);
    return false;
  };
  function stop(e) {
    e.preventDefault();
    e.stopImmediatePropagation();
  }
  function onKey(e) {
    if (e.isComposing || e.keyCode === 229) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (isTyping(e.target)) {
      if (e.key === 'Escape' && e.target.closest && e.target.closest(SEL.toc)) e.target.blur();
      return;
    }
    const key = e.key;
    if (state.helpOpen) {
      if (key === 'Escape' || key === '?') { closeHelp(); stop(e); }
      return;
    }
    const lower = key.length === 1 ? key.toLowerCase() : key;
    const exercise = isExercise();
    const lesson = !exercise && isLesson();
    const k = { key, lower, shift: e.shiftKey, repeat: e.repeat, lesson, exercise };

    if (activeOverlay) {
      let handled = false;
      if (typeof activeOverlay.onKey === 'function') {
        try { handled = !!activeOverlay.onKey(e, k); } catch (err) { console.warn('[DMX] overlay.onKey', err); }
      }
      if (handled) { stop(e); return; }
      if (key === 'Escape') { overlay.close(); stop(e); return; }
    }

    const mock = isMockTest();
    let done = false;

    // Trắc nghiệm
    if (!mock && exercise && S.quizKeys) {
      if (/^[1-9]$/.test(key)) done = pickAnswer(Number(key));
      else if (key === 'Enter') done = pressEnter(e);
    }

    // Video
    if (!mock && !done && S.videoKeys && getVideo()) {
      if (key === ' ' || lower === 'k') done = togglePlay();
      else if (lesson) {
        if (lower === 'j') done = seek(-10);
        else if (lower === 'l') done = seek(10);
        else if (key === 'ArrowLeft') done = seek(-5);
        else if (key === 'ArrowRight') done = seek(5);
        else if (lower === 'r' && !e.shiftKey) done = seek(-5, true);
        else if (key === '>' || (e.shiftKey && key === '.')) done = setRate(Number(S.rateStep) || 0.25);
        else if (key === '<' || (e.shiftKey && key === ',')) done = setRate(-(Number(S.rateStep) || 0.25));
        else if (lower === 'm') done = toggleMute();
        else if (lower === 'f' && !e.shiftKey) done = fullscreen();
        else if (state.hoverVideo && key === 'ArrowUp') done = setVolume(0.05);
        else if (state.hoverVideo && key === 'ArrowDown') done = setVolume(-0.05);
      }
    }

    // Toàn trang
    if (!done) {
      if (!mock && lower === 't' && !e.shiftKey && $(SEL.videoWrapper)) { setTheater(!S.theater); done = true; }
      else if (!mock && lower === 'b' && !e.shiftKey) { cycleToc(); done = true; }
      else if (!mock && key === '/') { focusSearch(); done = true; }
      else if (lower === 'z' && !e.shiftKey) { setFocus(!state.focus); done = true; }
      else if (e.shiftKey && lower === 'd' && !e.repeat) { cycleTheme(); done = true; }
      else if (e.shiftKey && lower === 'p' && !e.repeat) { cyclePalette(); done = true; }
    }

    // Feature mở rộng
    if (!done) {
      for (const f of features) {
        if (typeof f.onKey !== 'function') continue;
        try {
          if (f.onKey(e, k)) { done = true; break; }
        } catch (err) {
          warnOnce(f.id || 'feature', err);
        }
      }
    }

    // Phím dự phòng toàn trang (cho phép feature ưu tiên xử lý ? và Esc theo ngữ cảnh)
    if (!done) {
      if (key === '?') { openHelp(); done = true; }
      else if (key === 'Escape' && state.focus) { setFocus(false); done = true; }
    }
    if (done) stop(e);
  }

  // ---------------------------------------------------------------------------
  // Khởi động
  // ---------------------------------------------------------------------------
  function onClickCapture(e) {
    // Nút "Ẩn" của trang trong mục lục → thu về rail (thay vì giấu hẳn)
    const b = e.target.closest && e.target.closest(SEL.toc + ' button');
    if (b && norm(b.textContent) === 'Ẩn' && dockable()) {
      stop(e);
      setTocMode('rail');
    }
  }

  function isExtensionNode(node) {
    let el = node && node.nodeType === 1 ? node : node && node.parentElement;
    while (el && el !== document.body && el !== document.documentElement) {
      if (el.classList && el.classList.length) {
        for (const c of el.classList) {
          if (c.startsWith('dmx-') && c !== 'dmx-site-header') return true;
        }
      }
      el = el.parentElement;
    }
    return false;
  }

  function onMutations(records) {
    const toc = $(SEL.toc);
    let relevant = false;
    for (const r of records) {
      const t = r.target && r.target.nodeType === 1 ? r.target : r.target && r.target.parentElement;
      if (!t || isExtensionNode(t)) continue;
      if (t.closest && t.closest('.vjs-text-track-display')) continue;
      if (r.type === 'attributes' && t.closest && t.closest('.vjs-control-bar')) continue;
      if (r.type === 'childList' && t.closest && t.closest('.vjs-progress-control, .vjs-time-control, .vjs-volume-panel')) continue;
      relevant = true;
      if (toc && (toc.contains(t) || t.contains(toc))) dirty.chapter = true;
    }
    if (relevant) scheduleEnsure();
  }

  let moTimer = 0;
  function scheduleEnsure() {
    if (moTimer) return;
    moTimer = setTimeout(() => { moTimer = 0; ensureUI(); }, 150);
  }

  function health() {
    if (isMockTest()) {
      return {
        context: 'mock-test',
        items: [
          { name: 'Khung ứng dụng', sel: SEL.app, found: !!$(SEL.app), level: 'error' },
          { name: 'Khu vực thi thử', sel: SEL.examApp, found: !!$(SEL.examApp), level: 'error' },
        ],
      };
    }
    const context = isExercise() ? 'exercise' : isLesson() ? 'lesson' : 'other';
    const items = [
      { name: 'Khung ứng dụng', sel: SEL.app, found: !!$(SEL.app), level: 'error' },
      { name: 'Nội dung bài học', sel: SEL.lessonMain, found: !!$(SEL.lessonMain), level: 'error' },
      { name: 'Mục lục khóa học', sel: SEL.toc, found: !!$(SEL.toc), level: 'error' },
    ];
    if (context === 'lesson') {
      if ($(SEL.videoWrapper)) {
        items.push(
          { name: 'Trình phát video', sel: SEL.player, found: !!$(SEL.player), level: 'error' },
          { name: 'Thẻ video', sel: SEL.video, found: !!$(SEL.video), level: 'error' },
          { name: 'Thanh điều khiển video', sel: SEL.controlBar, found: !!$(SEL.controlBar), level: 'error' },
        );
      } else {
        items.push({ name: 'Bài này không có video', sel: SEL.videoWrapper, found: true, level: 'info' });
      }
    } else if (context === 'exercise') {
      items.push(
        { name: 'Khung câu hỏi', sel: SEL.question, found: !!$(SEL.question), level: 'error' },
        { name: 'Nút kiểm tra / làm tiếp', sel: SEL.checkButton, found: !!$(SEL.checkButton), level: 'error' },
      );
    }
    return { context, items };
  }

  async function init() {
    store.onInvalidated(() => toast('Extension vừa cập nhật — tải lại trang để tiếp tục'));
    window.addEventListener('pagehide', () => { store.flush(); });
    await store.migrate();
    const saved = await store.get(KEYS);
    S = Object.assign(structuredClone(DEFAULTS), saved);
    features = Array.isArray(globalThis.DMX && globalThis.DMX.features) ? globalThis.DMX.features.slice() : [];
    lastLessonKey = lessonKey();
    for (const f of features) {
      if (typeof f.init !== 'function') continue;
      try {
        f.init(ctx);
      } catch (err) {
        warnOnce(f.id || 'feature', err);
      }
    }
    apply();
    window.addEventListener('keydown', onKey, true);
    document.addEventListener('click', onClickCapture, true);
    document.addEventListener('mouseover', (e) => {
      state.hoverVideo = !!(e.target.closest && e.target.closest(SEL.player));
    }, { passive: true });
    let lastBucket = bucket();
    window.addEventListener('resize', () => {
      dirty.header = true;
      if (bucket() !== lastBucket) { lastBucket = bucket(); state.tocOverride = null; }
      apply();
    });
    mq.addEventListener('change', applyTheme);
    new MutationObserver(onMutations).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'disabled', 'style'] });
    if (hasChrome && chrome.storage.onChanged) {
      chrome.storage.onChanged.addListener((changes, area) => {
        if (area !== 'local' && area !== 'sync') return;
        const keys = [];
        for (const [k, { newValue }] of Object.entries(changes)) {
          if (k in DEFAULTS && (AREA[k] || 'local') === area) {
            S[k] = newValue === undefined ? structuredClone(DEFAULTS[k]) : newValue;
            keys.push(k);
          }
        }
        if (keys.length) {
          state.chapterSig = '';
          dirty.chapter = true;
          if (keys.includes('rate')) applyVideoRate();
          apply();
          emit('settings', { keys });
        }
        if (area === 'local') emit('storage:local', { changes });
      });
    }
    if (typeof chrome !== 'undefined' && chrome.runtime && chrome.runtime.onMessage) {
      chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
        if (msg && msg.type === 'dmx:health') sendResponse(health());
      });
    }
    // Cho phép kiểm tra nhanh từ DevTools
    window.__dmx = { get S() { return S; }, state, apply, quizState, features, ctx, metrics, health };
  }

  if ($(SEL.lessonMain) || $(SEL.tabLesson) || $(SEL.tabExercise) || isMockTest()) init();
  else {
    // Trang chưa render xong: chờ phần nội dung bài học hoặc thi thử xuất hiện (tối đa 15 giây)
    const mo = new MutationObserver(() => {
      if ($(SEL.lessonMain) || isMockTest()) { mo.disconnect(); init(); }
    });
    mo.observe(document.documentElement, { childList: true, subtree: true });
    setTimeout(() => mo.disconnect(), 15000);
  }
})();
