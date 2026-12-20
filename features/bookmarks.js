/* Dungmori Study Plus — DMX-18: mốc video kèm ghi chú (Shift + B) */
(() => {
  'use strict';
  const DMX = (globalThis.DMX = globalThis.DMX || {});
  const fmt = DMX.loopState.fmt;
  const store = DMX.store;
  let ctx = null;
  let items = [];
  let loadedKey = '';
  let editorEl = null;
  let listEl = null;
  let boundVideo = null;
  let pendingSeek = null;

  const storageKey = () => 'bm:' + ctx.lessonKey();

  function parseHashTime() {
    const m = location.hash.match(/^#dmx-t=(\d+(?:\.\d+)?)$/);
    return m ? Number(m[1]) : null;
  }

  function applyPendingSeek(v) {
    if (pendingSeek == null || !v || v.readyState < 1) return;
    const t = Number.isFinite(v.duration) ? ctx.clamp(pendingSeek, 0, v.duration) : pendingSeek;
    pendingSeek = null;
    v.currentTime = t;
    history.replaceState(history.state, '', location.pathname + location.search);
  }

  function onVideoMeta() {
    applyPendingSeek(boundVideo);
    renderPins();
  }

  function bindVideo(v) {
    if (boundVideo === v) return;
    if (boundVideo) boundVideo.removeEventListener('loadedmetadata', onVideoMeta);
    boundVideo = v || null;
    if (boundVideo) {
      boundVideo.addEventListener('loadedmetadata', onVideoMeta);
      if (boundVideo.readyState >= 1) applyPendingSeek(boundVideo);
    }
  }

  async function loadBookmarks() {
    if (!ctx) return;
    loadedKey = ctx.lessonKey();
    const got = await store.get([storageKey()]);
    const raw = got && got[storageKey()];
    items = Array.isArray(raw) ? raw.slice().sort((a, b) => (a.t || 0) - (b.t || 0)) : [];
    renderPins();
    renderList();
  }

  async function persist() {
    items.sort((a, b) => (a.t || 0) - (b.t || 0));
    const key = storageKey();
    if (items.length) await store.set({ [key]: items });
    else await store.remove([key]);
    renderPins();
    renderList();
  }

  function renderPins() {
    if (!ctx) return;
    const holder = ctx.$(ctx.SEL.progressHolder);
    if (!holder) return;
    holder.querySelectorAll('.dmx-bm-pin').forEach((n) => n.remove());
    const v = ctx.getVideo();
    if (!v || !Number.isFinite(v.duration) || v.duration <= 0 || !items.length) return;
    for (const item of items) {
      const pct = ctx.clamp((Number(item.t) / v.duration) * 100, 0, 100);
      const label = item.note ? `${fmt(item.t)} · ${item.note}` : fmt(item.t);
      const pin = ctx.h('span', { class: 'dmx-bm-pin', title: label });
      pin.style.left = pct + '%';
      holder.append(pin);
    }
  }

  function renderList() {
    if (!ctx) return;
    const wrap = ctx.$(ctx.SEL.videoWrapper);
    if (!wrap) {
      if (listEl) listEl.hidden = true;
      return;
    }
    if (!items.length) {
      if (listEl) listEl.hidden = true;
      return;
    }
    if (!listEl || !listEl.isConnected) {
      listEl = ctx.h('section', { class: 'dmx-bm-list' });
      wrap.insertAdjacentElement('afterend', listEl);
    }
    listEl.hidden = false;
    listEl.replaceChildren();
    listEl.append(ctx.h('div', { class: 'dmx-bm-head', text: `Mốc của bài này (${items.length})` }));
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      const jump = ctx.h('button', {
        type: 'button',
        class: 'dmx-bm-jump',
        onclick: () => {
          const v = ctx.getVideo();
          if (!v) return;
          v.currentTime = Number(item.t) || 0;
          v.play().catch(() => {});
        },
      },
      ctx.h('span', { class: 'dmx-bm-time', text: fmt(item.t) }),
      ctx.h('span', { class: 'dmx-bm-note', text: item.note || '(không ghi chú)' }));
      const del = ctx.h('button', {
        type: 'button',
        class: 'dmx-bm-del',
        title: 'Xóa mốc',
        'aria-label': 'Xóa mốc',
        text: '×',
        onclick: async (e) => {
          e.stopPropagation();
          items.splice(i, 1);
          await persist();
        },
      });
      listEl.append(ctx.h('div', { class: 'dmx-bm-item' }, jump, del));
    }
  }

  function closeEditor(resumeVideo, v) {
    if (editorEl) {
      editorEl.remove();
      editorEl = null;
    }
    if (resumeVideo && v) v.play().catch(() => {});
  }

  function openEditor(v) {
    if (editorEl) closeEditor(false, v);
    const wrap = ctx.$(ctx.SEL.videoWrapper);
    if (!wrap) return;
    const t = Math.round(v.currentTime * 10) / 10;
    const wasPlaying = !v.paused;
    if (wasPlaying) v.pause();

    const input = ctx.h('input', {
      type: 'text',
      maxlength: '200',
      placeholder: 'Ghi chú (Enter lưu · Esc bỏ)',
    });
    editorEl = ctx.h('div', { class: 'dmx-bm-editor' },
      ctx.h('span', { class: 'dmx-bm-label', text: `Mốc ${fmt(t)} — ghi chú (Enter lưu · Esc bỏ)` }),
      input);
    wrap.insertAdjacentElement('afterend', editorEl);

    input.addEventListener('keydown', async (e) => {
      if (e.isComposing || e.keyCode === 229) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        closeEditor(wasPlaying, v);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
        const note = (input.value || '').trim().slice(0, 200);
        items.push({
          t,
          note,
          at: Date.now(),
          title: ctx.lessonTitle() || ctx.lessonKey(),
          url: location.origin + location.pathname,
        });
        closeEditor(wasPlaying, v);
        await persist();
        ctx.toast(`Đã lưu mốc ${fmt(t)}`);
      }
    });
    input.focus();
  }

  (DMX.features = DMX.features || []).push({
    id: 'bookmarks',
    help: [['Video', [
      ['Shift + B', 'Đánh dấu mốc video kèm ghi chú'],
    ]]],
    init(c) {
      ctx = c;
      pendingSeek = parseHashTime();
      bindVideo(ctx.getVideo());
      loadBookmarks();
      c.on('lesson:change', () => {
        if (editorEl) closeEditor(false, boundVideo);
        loadBookmarks();
      });
      c.on('video:change', ({ video }) => {
        bindVideo(video);
        renderPins();
      });
      c.on('storage:local', ({ changes }) => {
        const key = storageKey();
        if (changes && key in changes) {
          const nv = changes[key].newValue;
          items = Array.isArray(nv) ? nv.slice().sort((a, b) => (a.t || 0) - (b.t || 0)) : [];
          renderPins();
          renderList();
        }
      });
    },
    onKey(_e, k) {
      if (!ctx || !k.lesson || !k.shift || k.lower !== 'b') return false;
      if (k.repeat) return true;
      const v = ctx.getVideo();
      if (!v) return false;
      if (!Number.isFinite(v.duration) || v.duration <= 0) {
        ctx.toast('Video chưa sẵn sàng');
        return true;
      }
      openEditor(v);
      return true;
    },
    ensure(c) {
      if (c.lessonKey() !== loadedKey) loadBookmarks();
      if (!items.length) return;
      const holder = c.$(c.SEL.progressHolder);
      if (holder && !holder.querySelector('.dmx-bm-pin')) renderPins();
    },
  });
})();
