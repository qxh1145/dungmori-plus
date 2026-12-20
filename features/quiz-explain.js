/* Dungmori Study Plus — phím ? bật/tắt giải thích câu hỏi ở tab Bài tập */
(() => {
  'use strict';
  const DMX = (globalThis.DMX = globalThis.DMX || {});
  const EXPLAIN_TEXT_RE = /^(xem\s+)?giải\s+thích(\s+đáp\s+án)?$/i;
  const EXPLAIN_LABEL_RE = /giải\s+thích/i;
  const CLOSE_TEXT_RE = /^(đóng|close|×|✕|x)$/i;
  let ctx = null;

  function isExplainOpen(c) {
    const pop = c.$(c.SEL.explainPopup);
    if (!pop || pop.classList.contains('hidden')) return false;
    const cs = getComputedStyle(pop);
    if (cs.display === 'none' || cs.visibility === 'hidden' || cs.opacity === '0') return false;
    const r = pop.getBoundingClientRect();
    return r.width > 0 && r.height > 0 && r.top < innerHeight - 2 && r.bottom > 2;
  }

  function isInsideExcluded(el, pop, overlay) {
    if (!el || !el.closest) return true;
    if (pop && pop.contains(el)) return true;
    if (overlay && overlay.contains(el)) return true;
    if (el.closest('#checkButton, .span-option')) return true;
    let cur = el;
    while (cur && cur !== document.body && cur !== document.documentElement) {
      if (cur.classList && cur.classList.length) {
        for (const cls of cur.classList) {
          if (cls.startsWith('dmx-') && cls !== 'dmx-site-header') return true;
        }
      }
      cur = cur.parentElement;
    }
    return false;
  }

  function findExplainBtn(c) {
    if (!c) return null;
    const scope = c.$(c.SEL.tabExercise) || c.$(c.SEL.lessonMain);
    if (!scope) return null;
    const pop = c.$(c.SEL.explainPopup);
    const overlay = c.$(c.SEL.explainOverlay);
    const curQ = c.currentQuestion();

    const isUsable = (el) => {
      if (!c.visible(el) || el.disabled || isInsideExcluded(el, pop, overlay)) return false;
      const r = el.getBoundingClientRect();
      return r.width > 0 && r.height > 0 && r.height <= 120;
    };

    const pickBest = (candidates) => {
      if (!candidates.length) return null;
      if (curQ) {
        const inside = candidates.find((el) => curQ.contains(el));
        if (inside) return inside;
      }
      return candidates[0];
    };

    // Pass 1: nhận diện theo text / aria-label / title tiếng Việt
    const interactiveSel = 'button, a, [role="button"], [class*="cursor-pointer"]';
    const textMatches = c.$$(interactiveSel, scope).filter((el) => {
      if (!isUsable(el)) return false;
      const txt = c.norm(el.textContent || '');
      const aria = el.getAttribute('aria-label') || '';
      const title = el.getAttribute('title') || '';
      return EXPLAIN_TEXT_RE.test(txt) || EXPLAIN_LABEL_RE.test(aria) || EXPLAIN_LABEL_RE.test(title);
    });
    const byText = pickBest(textMatches);
    if (byText) return byText;

    // Pass 2: fallback theo SEL.explainBtn
    const selMatches = c.$$(c.SEL.explainBtn, scope).filter(isUsable);
    const selInteractive = selMatches.filter((el) => el.matches(interactiveSel));
    return pickBest(selInteractive.length ? selInteractive : selMatches);
  }

  function closeExplain(c) {
    const closeBtn = c.$$(c.SEL.explainClose).find(c.visible);
    if (closeBtn) {
      closeBtn.click();
      return true;
    }
    const pop = c.$(c.SEL.explainPopup);
    if (pop) {
      const btn = c.$$('button, [role="button"]', pop).find((el) => {
        if (!c.visible(el)) return false;
        if (el.id === 'btn-toggle-explanationPopup-full-screen' || el.id === 'buttonAudio') return false;
        const txt = c.norm(el.textContent || '');
        const aria = el.getAttribute('aria-label') || '';
        const title = el.getAttribute('title') || '';
        return CLOSE_TEXT_RE.test(txt) || CLOSE_TEXT_RE.test(aria) || CLOSE_TEXT_RE.test(title);
      });
      if (btn) {
        btn.click();
        return true;
      }
    }
    const overlay = c.$(c.SEL.explainOverlay);
    if (overlay && c.visible(overlay)) {
      overlay.click();
      return true;
    }
    const trigger = findExplainBtn(c);
    if (trigger) trigger.click();
    return true;
  }

  (DMX.features = DMX.features || []).push({
    id: 'quiz-explain',
    help: [['Trắc nghiệm', [
      ['?', 'Bật / tắt giải thích câu hiện tại'],
    ]]],
    init(c) {
      ctx = c;
    },
    onKey(_e, k) {
      if (!ctx || !k.exercise || !ctx.S.quizKeys) return false;
      if (k.key === 'Escape') {
        if (isExplainOpen(ctx)) {
          closeExplain(ctx);
          return true;
        }
        return false;
      }
      if (k.key === '?') {
        if (k.repeat) return true;
        if (isExplainOpen(ctx)) {
          closeExplain(ctx);
          return true;
        }
        const btn = findExplainBtn(ctx);
        if (btn) {
          btn.click();
          ctx.flash(btn);
          return true;
        }
        const q = ctx.currentQuestion();
        if (!q) return false;
        const st = ctx.quizState();
        const graded = !!(st && st.answered) || q.dataset.graded === '1';
        ctx.toast(graded ? 'Câu này không có giải thích' : 'Trả lời câu hỏi trước để xem giải thích');
        return true;
      }
      return false;
    },
    hint(c) {
      if (!c.isExercise() || !c.S.quizKeys) return '';
      if (isExplainOpen(c)) return '?: đóng giải thích';
      return findExplainBtn(c) ? '?: giải thích' : '';
    },
  });
})();
