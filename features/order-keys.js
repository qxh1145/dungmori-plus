/* Dungmori Study Plus — DMX-21: phím tắt và đánh số cho câu sắp xếp */
(() => {
  'use strict';
  const DMX = (globalThis.DMX = globalThis.DMX || {});
  let ctx = null;
  let lastEnter = 0;

  function availableChips(c, q) {
    if (!c || !q) return [];
    return c.$$(c.SEL.orderChip, q).filter((el) => !el.classList.contains('bg-[#D9D9D9]') && c.visible(el));
  }

  function isGraded(c, q) {
    if (!c || !q) return false;
    const st = c.quizState();
    return !!(st && st.answered) ||
      q.dataset.graded === '1' ||
      !!q.querySelector('.sentence-jumble-item-result[class*="bg-[#95FF99]"], .sentence-jumble-item-result[class*="bg-[#FDD3D0]"]');
  }

  function clearBadges(root) {
    root.querySelectorAll('.dmx-badge').forEach((n) => n.remove());
  }

  (DMX.features = DMX.features || []).push({
    id: 'order-keys',
    help: [['Trắc nghiệm', [
      ['1 – 9 · ⌫ (câu sắp xếp)', 'Chọn mảnh · bỏ mảnh vừa xếp'],
    ]]],
    init(c) {
      ctx = c;
    },
    ensure(c) {
      if (!c.isExercise() || !c.S.quizKeys) {
        clearBadges(document);
        return;
      }
      const q = c.currentQuestion();
      if (!q || !q.querySelector(c.SEL.orderChip)) {
        clearBadges(document);
        return;
      }
      if (isGraded(c, q)) {
        clearBadges(q);
        return;
      }
      const avail = availableChips(c, q);
      const availSet = new Set(avail.slice(0, 9));
      for (const chip of c.$$(c.SEL.orderChip, q)) {
        const existing = chip.querySelector(':scope > .dmx-badge');
        if (!availSet.has(chip)) {
          if (existing) existing.remove();
        }
      }
      avail.slice(0, 9).forEach((chip, i) => {
        const label = String(i + 1);
        let badge = chip.querySelector(':scope > .dmx-badge');
        if (!badge) {
          badge = c.h('span', { class: 'dmx-badge', 'aria-hidden': 'true', text: label });
          chip.append(badge);
        } else if (badge.textContent !== label) {
          badge.textContent = label;
        }
      });
    },
    onKey(_e, k) {
      if (!ctx || !k.exercise || !ctx.S.quizKeys) return false;
      const q = ctx.currentQuestion();
      if (!q || !q.querySelector(ctx.SEL.orderChip)) return false;
      const graded = isGraded(ctx, q);

      if (!k.shift && /^[1-9]$/.test(k.key)) {
        if (graded) {
          ctx.toast('Câu này đã chấm — nhấn Enter để làm tiếp');
          return true;
        }
        const chip = availableChips(ctx, q)[Number(k.key) - 1];
        if (chip) {
          chip.click();
          ctx.flash(chip);
        }
        return true;
      }

      if (k.key === 'Backspace') {
        if (graded) return true;
        const slots = ctx.$$(ctx.SEL.orderSlot, q);
        if (slots.length) {
          const last = slots[slots.length - 1];
          last.click();
          ctx.flash(last);
        }
        return true;
      }

      if (k.key === 'Enter' && !k.shift) {
        if (k.repeat) return true;
        const now = Date.now();
        if (now - lastEnter < 350) return true;
        const btn = ctx.checkBtn();
        if (btn && !btn.disabled) {
          lastEnter = now;
          btn.click();
          return true;
        }
      }

      return false;
    },
    hint(c) {
      if (!c.isExercise() || !c.S.quizKeys) return '';
      const q = c.currentQuestion();
      if (!q || !q.querySelector(c.SEL.orderChip)) return '';
      if (isGraded(c, q)) return 'Enter: làm tiếp';
      const avail = availableChips(c, q);
      return avail.length
        ? `1–${Math.min(avail.length, 9)}: chọn mảnh · ⌫: bỏ mảnh · Enter: kiểm tra`
        : '⌫: bỏ mảnh · Enter: kiểm tra';
    },
  });
})();
