/* Dungmori Study Plus — DMX-15: Enter cho câu điền từ và tự focus ô trống */
(() => {
  'use strict';
  const DMX = (globalThis.DMX = globalThis.DMX || {});
  let ctx = null;
  let lastFocusedQ = null;
  let lastEnter = 0;

  function editableInputs(c, q) {
    if (!c || !q) return [];
    return c.$$(c.SEL.fillInput, q).filter((el) => !el.disabled && !el.readOnly && c.visible(el));
  }

  function onKeyDownCapture(e) {
    if (!ctx || !ctx.S.quizKeys || !ctx.isExercise()) return;
    if (e.isComposing || e.keyCode === 229) return;
    if (e.key !== 'Enter' || e.shiftKey || e.ctrlKey || e.metaKey || e.altKey) return;
    const target = e.target;
    if (!target || typeof target.matches !== 'function' || !target.matches(ctx.SEL.fillInput)) return;

    // Chặn hotkey gốc (handleExerciseHotkey) để không chấm hoặc chuyển câu hai lần
    e.preventDefault();
    e.stopImmediatePropagation();

    if (e.repeat) return;
    const now = Date.now();
    if (now - lastEnter < 350) return;

    const q = (target.closest && target.closest(ctx.SEL.question)) || ctx.currentQuestion();
    const inputs = editableInputs(ctx, q);
    const curIdx = inputs.indexOf(target);

    if (inputs.length && curIdx !== -1) {
      for (let step = 1; step < inputs.length; step++) {
        const cand = inputs[(curIdx + step) % inputs.length];
        if (!cand.value.trim()) {
          lastEnter = now;
          cand.focus();
          return;
        }
      }
    }

    const btn = ctx.checkBtn();
    if (btn && !btn.disabled) {
      lastEnter = now;
      btn.click();
    }
  }

  (DMX.features = DMX.features || []).push({
    id: 'fill-in',
    help: [['Trắc nghiệm', [
      ['Enter (ô điền từ)', 'Sang ô kế / kiểm tra / làm tiếp'],
    ]]],
    init(c) {
      ctx = c;
      document.addEventListener('keydown', onKeyDownCapture, true);
    },
    ensure(c) {
      if (!c.isExercise() || !c.S.quizKeys) return;
      const q = c.currentQuestion();
      if (!q) {
        lastFocusedQ = null;
        return;
      }
      if (q === lastFocusedQ) return;
      const inputs = editableInputs(c, q);
      if (!inputs.length) return;
      const st = c.quizState();
      if (st && st.answered) return;
      if (!c.isTyping(document.activeElement)) {
        lastFocusedQ = q;
        (inputs.find((x) => !x.value.trim()) || inputs[0]).focus();
      }
    },
    onKey(_e, k) {
      if (!ctx || !k.exercise || !ctx.S.quizKeys || k.key !== 'Enter' || k.shift) return false;
      if (k.repeat) return true;
      const q = ctx.currentQuestion();
      if (!q || !ctx.$$(ctx.SEL.fillInput, q).length) return false;
      const st = ctx.quizState();
      if (!st || !st.answered || !st.btn || st.btn.disabled) return false;
      const now = Date.now();
      if (now - lastEnter < 350) return true;
      lastEnter = now;
      st.btn.click();
      return true;
    },
    hint(c) {
      if (!c.isExercise() || !c.S.quizKeys) return '';
      const q = c.currentQuestion();
      if (!q || !c.$$(c.SEL.fillInput, q).length) return '';
      const st = c.quizState();
      return st && st.answered ? 'Enter: làm tiếp' : 'Enter: ô kế / kiểm tra';
    },
  });
})();
