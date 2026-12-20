/* Dungmori Study Plus — DMX-13: tra từ nhanh Mazii / Jisho khi bôi đen */
(() => {
  'use strict';
  const DMX = (globalThis.DMX = globalThis.DMX || {});
  const lookup = DMX.lookup;
  let ctx = null;
  let bubbleEl = null;

  function isInExtensionUi(node) {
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

  function destroyBubble() {
    if (bubbleEl) {
      bubbleEl.remove();
      bubbleEl = null;
    }
  }

  function positionBubble(el, rect) {
    el.style.left = '0px';
    el.style.top = '0px';
    const br = el.getBoundingClientRect();
    const margin = 8;
    let left = rect.left + (rect.width - br.width) / 2;
    let top = rect.bottom + 8;
    if (top + br.height > innerHeight - margin) {
      top = Math.max(margin, rect.top - br.height - 8);
    }
    left = ctx.clamp(left, margin, Math.max(margin, innerWidth - br.width - margin));
    el.style.left = Math.round(left) + 'px';
    el.style.top = Math.round(top) + 'px';
  }

  function openBubble(q, rect) {
    const providers = ctx.S.dictProvider === 'jisho'
      ? [['jisho', 'Jisho'], ['mazii', 'Mazii']]
      : [['mazii', 'Mazii'], ['jisho', 'Jisho']];

    const el = ctx.h('div', { class: 'dmx-lookup', role: 'dialog', 'aria-label': 'Tra từ nhanh' });
    providers.forEach(([id, label], idx) => {
      const btn = ctx.h('button', {
        type: 'button',
        class: idx === 0 ? 'dmx-lookup-btn is-primary' : 'dmx-lookup-btn',
        text: label,
        onclick: (e) => {
          e.stopPropagation();
          window.open(lookup.buildUrl(id, q), '_blank', 'noopener');
          ctx.overlay.close();
        },
      });
      el.append(btn);
    });
    document.body.append(el);
    bubbleEl = el;
    positionBubble(el, rect);

    ctx.overlay.open({
      onKey(_e, k) {
        if (k.key === 'Escape') {
          ctx.overlay.close();
          return true;
        }
        ctx.overlay.close();
        return false;
      },
      close: destroyBubble,
    });
  }

  function onMouseUp(e) {
    if (!ctx || !ctx.S.dictEnabled) return;
    if (bubbleEl && bubbleEl.contains(e.target)) return;

    const sel = window.getSelection && window.getSelection();
    if (!sel || sel.isCollapsed || !sel.rangeCount) {
      if (bubbleEl) ctx.overlay.close();
      return;
    }

    const range = sel.getRangeAt(0);
    const common = range.commonAncestorContainer;
    const host = common.nodeType === 1 ? common : common.parentElement;
    if (!host) return;
    if (ctx.isTyping(host) || ctx.isTyping(e.target)) return;
    if (isInExtensionUi(host) || isInExtensionUi(e.target)) return;
    const app = ctx.$(ctx.SEL.app);
    if (!app || !app.contains(host)) return;

    const frag = range.cloneContents();
    frag.querySelectorAll('rt, rp').forEach((n) => n.remove());
    const q = lookup.cleanQuery(frag.textContent);
    if (!q || q.length > 30 || !lookup.hasJapanese(q)) {
      if (bubbleEl) ctx.overlay.close();
      return;
    }

    const rects = range.getClientRects();
    const rect = rects.length ? rects[rects.length - 1] : range.getBoundingClientRect();
    if (!rect || (rect.width === 0 && rect.height === 0)) return;
    openBubble(q, rect);
  }

  function onMouseDown(e) {
    if (bubbleEl && !bubbleEl.contains(e.target)) ctx.overlay.close();
  }

  function onScroll() {
    if (bubbleEl) ctx.overlay.close();
  }

  function onSelectionChange() {
    if (!bubbleEl) return;
    const sel = window.getSelection && window.getSelection();
    if (!sel || sel.isCollapsed) ctx.overlay.close();
  }

  (DMX.features = DMX.features || []).push({
    id: 'lookup',
    init(c) {
      ctx = c;
      document.addEventListener('mouseup', onMouseUp);
      document.addEventListener('mousedown', onMouseDown);
      document.addEventListener('scroll', onScroll, { capture: true, passive: true });
      document.addEventListener('selectionchange', onSelectionChange);
      ctx.on('settings', ({ keys }) => {
        if (keys && keys.includes('dictEnabled') && !ctx.S.dictEnabled && bubbleEl) {
          ctx.overlay.close();
        }
      });
    },
  });
})();
