(() => {
  'use strict';

  const q = (s, r = document) => r.querySelector(s);
  const qa = (s, r = document) => Array.from(r.querySelectorAll(s));

  function currentQuestion() {
    const ex = q('#tabExercise');
    if (!ex) return null;
    return qa('.wrap-question', ex).find((el) => !el.classList.contains('hidden')) || null;
  }

  function setCheckButton(disabled, text) {
    const btn = q('#checkButton');
    if (!btn) return;
    btn.disabled = disabled;
    btn.textContent = text;
    if (disabled) {
      btn.classList.add('text-[#B3B3B3]', 'bg-[#D9D9D9]');
      btn.classList.remove('bg-[#57D061]', 'text-white');
    } else {
      btn.classList.remove('text-[#B3B3B3]', 'bg-[#D9D9D9]');
      btn.classList.add('bg-[#57D061]', 'text-white');
    }
  }

  function normalizeFillIn(text) {
    return String(text == null ? '' : text)
      .replace(/[！-～]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) - 0xfee0))
      .replace(/　/g, ' ')
      .trim()
      .toLowerCase();
  }

  function gradeMC(questionEl, clickedInput) {
    const spans = qa('.span-option', questionEl);
    for (const sp of spans) {
      const inp = sp.previousElementSibling;
      sp.classList.remove('border-[#F4F5FA]', 'border-[#B2EEFA]');
      if (sp.dataset.result === '1') {
        sp.classList.add('border-[#57D061]', 'text-black', 'bg-[#95FF99]');
      } else if (inp && inp === clickedInput) {
        sp.classList.add('border-[#FF7C79]', 'text-black', 'bg-[#FDD3D0]');
      }
    }
    questionEl.dataset.graded = '1';
    setCheckButton(false, 'LÀM TIẾP');
    const expBtn = q('#explainButton');
    if (expBtn) expBtn.classList.remove('hidden');
  }

  function gradeFillIn(questionEl) {
    const inputs = qa('.missingWord', questionEl);
    for (const inp of inputs) {
      inp.classList.remove('bg-[#D9D9D9]');
      inp.disabled = true;
      if (normalizeFillIn(inp.dataset.result) === normalizeFillIn(inp.value)) {
        inp.style.border = '3px solid #57D061';
        inp.style.background = '#95FF99';
      } else {
        inp.style.border = '3px solid #FF7C79';
        inp.style.background = '#FDD3D0';
      }
    }
    questionEl.dataset.graded = '1';
    setCheckButton(false, 'LÀM TIẾP');
    const expBtn = q('#explainButton');
    if (expBtn) expBtn.classList.remove('hidden');
  }

  function gradeJumble(questionEl) {
    const expected = (questionEl.dataset.order || '').split(',').filter(Boolean);
    const slots = qa('.wrapper-user-result .sentence-jumble-item-result', questionEl);
    slots.forEach((slot, i) => {
      slot.classList.remove('bg-[#F5F5F5]');
      if (expected[i] && slot.dataset.uuid === expected[i]) {
        slot.classList.add('bg-[#95FF99]', 'border-[#57D061]');
      } else {
        slot.classList.add('bg-[#FDD3D0]', 'border-[#FF7C79]');
      }
    });
    questionEl.dataset.graded = '1';
    setCheckButton(false, 'LÀM TIẾP');
    const expBtn = q('#explainButton');
    if (expBtn) expBtn.classList.remove('hidden');
  }

  function closeExplain() {
    const ov = q('#popupOverlay');
    const pop = q('#explanationPopup');
    if (ov) ov.classList.add('hidden');
    if (pop) pop.classList.add('hidden');
  }

  function nextQuestion() {
    closeExplain();
    const expBtn = q('#explainButton');
    if (expBtn) expBtn.classList.add('hidden');
    const ex = q('#tabExercise');
    const qs = ex ? qa('.wrap-question', ex) : [];
    const curIdx = qs.findIndex((el) => !el.classList.contains('hidden'));
    if (curIdx === -1) return;
    if (curIdx < qs.length - 1) {
      qs[curIdx].classList.add('hidden');
      qs[curIdx + 1].classList.remove('hidden');
      setCheckButton(true, 'KIỂM TRA');
    } else {
      const done = q('#fixtureDone');
      if (done) done.hidden = false;
      setCheckButton(true, 'ĐÃ XONG');
    }
  }

  // Click delegation cho mục lục, trắc nghiệm, sắp xếp, nút kiểm tra
  document.addEventListener('click', (e) => {
    // 1. Chuyển bài trong mục lục (mô phỏng đổi lesson pathname để test lesson:change)
    const lesson = e.target.closest('#container-list-course .lesson');
    if (lesson) {
      const prev = q('#current-lesson');
      if (prev) prev.removeAttribute('id');
      lesson.id = 'current-lesson';
      const slug = lesson.dataset.slug || 'lesson';
      const base = location.pathname.startsWith('/dev/fixture/lesson.html')
        ? '/dev/fixture/lesson.html/' + slug
        : location.pathname;
      if (base !== location.pathname) history.pushState(null, '', base);
      return;
    }

    // 2. Chọn đáp án trắc nghiệm (chấm ngay khi chọn)
    const label = e.target.closest('.wrap-question label');
    if (label) {
      const qEl = label.closest('.wrap-question');
      const inp = q('input[type="radio"]', label);
      if (!qEl || !inp || qEl.dataset.graded === '1') return;
      inp.checked = true;
      gradeMC(qEl, inp);
      return;
    }

    // 3. Câu sắp xếp: chọn mảnh từ kho
    const poolChip = e.target.closest('.sentence-jumble-item');
    if (poolChip) {
      const qEl = poolChip.closest('.wrap-question');
      if (!qEl || qEl.dataset.graded === '1') return;
      if (poolChip.classList.contains('bg-[#D9D9D9]')) return;
      const uuid = poolChip.dataset.uuid;
      poolChip.classList.remove('bg-[#F5F5F5]', 'text-black');
      poolChip.classList.add('bg-[#D9D9D9]', 'border-[#D9D9D9]', 'text-[#D9D9D9]', 'select-none');
      const p = q('p', poolChip);
      if (p) p.style.opacity = '0';

      const wrap = q('.wrapper-user-result', qEl);
      if (wrap) {
        const slot = document.createElement('div');
        slot.className = 'sentence-jumble-item-result bg-[#F5F5F5] border-[3px] rounded-[12px] m-2 p-3 text-2xl cursor-pointer select-none';
        slot.dataset.uuid = uuid;
        const txt = document.createElement('p');
        txt.textContent = poolChip.textContent.trim();
        slot.appendChild(txt);
        wrap.appendChild(slot);
        setCheckButton(false, 'KIỂM TRA');
      }
      return;
    }

    // 4. Câu sắp xếp: bỏ mảnh đã xếp về kho
    const slotChip = e.target.closest('.sentence-jumble-item-result');
    if (slotChip) {
      const qEl = slotChip.closest('.wrap-question');
      if (!qEl || qEl.dataset.graded === '1') return;
      const uuid = slotChip.dataset.uuid;
      slotChip.remove();
      const orig = q(`.sentence-jumble-item[data-uuid="${uuid}"]`, qEl);
      if (orig) {
        orig.classList.add('bg-[#F5F5F5]', 'text-black');
        orig.classList.remove('bg-[#D9D9D9]', 'border-[#D9D9D9]', 'text-[#D9D9D9]', 'select-none');
        const p = q('p', orig);
        if (p) p.style.opacity = '1';
      }
      if (!qa('.sentence-jumble-item-result', qEl).length) {
        setCheckButton(true, 'KIỂM TRA');
      }
      return;
    }

    // 5. Nút #checkButton: KIỂM TRA -> chấm, LÀM TIẾP -> sang câu kế
    const btn = e.target.closest('#checkButton');
    if (btn && !btn.disabled) {
      const qEl = currentQuestion();
      if (!qEl) return;
      if (btn.textContent.trim().toUpperCase().includes('TIẾP')) {
        nextQuestion();
      } else if (qa('.missingWord', qEl).length) {
        gradeFillIn(qEl);
      } else if (qa('.sentence-jumble-item', qEl).length) {
        gradeJumble(qEl);
      }
      return;
    }

    // 6. Nút Giải thích & đóng popup giải thích
    if (e.target.closest('#explainButton')) {
      const ov = q('#popupOverlay');
      const pop = q('#explanationPopup');
      const show = pop && pop.classList.contains('hidden');
      if (ov) ov.classList.toggle('hidden', !show);
      if (pop) pop.classList.toggle('hidden', !show);
      return;
    }
    if (e.target.closest('#popupOverlay') || e.target.closest('#closeExplanationPopup')) {
      closeExplain();
      return;
    }

    // 7. Chuyển tab giả lập (nếu có)
    const tabBtn = e.target.closest('[data-fixture-tab]');
    if (tabBtn) {
      const target = tabBtn.dataset.fixtureTab;
      const tl = q('#tabLesson');
      const te = q('#tabExercise');
      if (tl) tl.style.display = target === 'lesson' ? '' : 'none';
      if (te) te.style.display = target === 'exercise' ? '' : 'none';
    }
  });

  // Bật nút KIỂM TRA khi tất cả ô điền từ trong câu đều có giá trị
  document.addEventListener('input', (e) => {
    const inp = e.target.closest('.missingWord');
    if (!inp) return;
    const qEl = inp.closest('.wrap-question');
    if (!qEl || qEl.dataset.graded === '1') return;
    const allFilled = qa('.missingWord', qEl).every((x) => x.value.trim() !== '');
    setCheckButton(!allFilled, 'KIỂM TRA');
  });
})();
