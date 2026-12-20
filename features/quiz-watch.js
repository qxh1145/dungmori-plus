/* Dungmori Study Plus — DMX-16: theo dõi câu đã chấm và phát sự kiện quiz:graded */
(() => {
  'use strict';
  const DMX = (globalThis.DMX = globalThis.DMX || {});
  const ruby = DMX.ruby;
  const gradedSet = new WeakSet();

  function collectParts(node, out) {
    if (!node) return;
    if (node.nodeType === 3) {
      if (node.nodeValue) out.push({ text: node.nodeValue });
      return;
    }
    if (node.nodeType !== 1) return;
    const tag = node.tagName;
    if (tag === 'RP' || tag === 'SCRIPT' || tag === 'STYLE') return;
    if (tag === 'RUBY') {
      let base = '';
      let rt = '';
      for (const child of node.childNodes) {
        if (child.nodeType === 3) base += child.nodeValue || '';
        else if (child.nodeType === 1 && child.tagName === 'RT') rt += child.textContent || '';
        else if (child.nodeType === 1 && child.tagName !== 'RP') base += child.textContent || '';
      }
      out.push({ base, rt });
      return;
    }
    for (const child of node.childNodes) collectParts(child, out);
  }

  function extractRubyText(el) {
    if (!el) return '';
    const parts = [];
    collectParts(el, parts);
    return ruby.fromParts(parts).replace(/\s+/g, ' ').trim();
  }

  function stripOptionPrefix(text) {
    return String(text || '').replace(/^\d+[.)]\s*/, '').trim();
  }

  function isFillCorrect(inp) {
    const style = (inp.getAttribute('style') || '').toLowerCase();
    const cls = inp.className || '';
    if (style.includes('rgb(87, 208, 97)') || style.includes('#57d061') || cls.includes('bg-[#95FF99]')) return true;
    if (style.includes('rgb(255, 124, 121)') || style.includes('#ff7c79') || cls.includes('bg-[#FDD3D0]')) return false;
    return null;
  }

  function extractQuestion(q) {
    const content = q.querySelector('.content-question');
    if (content) return extractRubyText(content).slice(0, 1000);
    const clone = q.cloneNode(true);
    clone.querySelectorAll('#options, .pool, .wrapper-user-result, input').forEach((n) => n.remove());
    return extractRubyText(clone).slice(0, 1000);
  }

  function readMC(c, q, st) {
    const spans = c.$$('.span-option', q);
    const isGraded = !!(st && st.answered) ||
      q.dataset.graded === '1' ||
      spans.some((sp) => sp.className.includes('bg-[#95FF99]') || sp.className.includes('bg-[#FDD3D0]'));
    if (!isGraded) return null;

    const options = spans.map((sp) => stripOptionPrefix(extractRubyText(sp)));
    const answerSpan = spans.find((sp) => sp.dataset.result === '1' || sp.className.includes('bg-[#95FF99]'));
    const checked = q.querySelector('input[type="radio"]:checked');
    const checkedSpan = (checked && checked.closest('label') && checked.closest('label').querySelector('.span-option')) ||
      spans.find((sp) => sp.className.includes('bg-[#FDD3D0]'));
    const hasWrong = spans.some((sp) => sp.className.includes('bg-[#FDD3D0]') || sp.className.includes('border-[#FF7C79]'));

    let correct = null;
    if (hasWrong) correct = false;
    else if ((checked && checked.dataset.result === '1') || (checkedSpan && checkedSpan === answerSpan)) correct = true;

    return {
      type: 'mc',
      correct,
      options,
      chosen: checkedSpan ? stripOptionPrefix(extractRubyText(checkedSpan)) : '',
      answer: answerSpan ? stripOptionPrefix(extractRubyText(answerSpan)) : '',
    };
  }

  function readFill(c, q, st) {
    const inputs = c.$$('.missingWord', q);
    if (!inputs.length) return null;
    const states = inputs.map(isFillCorrect);
    const isGraded = !!(st && st.answered) ||
      q.dataset.graded === '1' ||
      states.some((x) => x !== null);
    if (!isGraded) return null;

    let correct = null;
    if (states.some((x) => x === false)) correct = false;
    else if (states.length && states.every((x) => x === true)) correct = true;

    return {
      type: 'fill',
      correct,
      options: [],
      chosen: inputs.map((i) => (i.value || '').trim()).join(' / '),
      answer: inputs.map((i) => (i.dataset.result || '').trim()).join(' / '),
    };
  }

  function readOrder(c, q, st) {
    const pool = c.$$('.sentence-jumble-item', q);
    if (!pool.length) return null;
    const slots = c.$$('.wrapper-user-result .sentence-jumble-item-result', q);
    const hasGreen = slots.some((el) => el.className.includes('bg-[#95FF99]'));
    const hasRed = slots.some((el) => el.className.includes('bg-[#FDD3D0]') || el.className.includes('border-[#FF7C79]'));
    const isGraded = !!(st && st.answered) || q.dataset.graded === '1' || hasGreen || hasRed;
    if (!isGraded) return null;

    let correct = null;
    if (hasRed) correct = false;
    else if (slots.length && slots.every((el) => el.className.includes('bg-[#95FF99]'))) correct = true;

    return {
      type: 'order',
      correct,
      options: pool.map((el) => extractRubyText(el)),
      chosen: slots.map((el) => extractRubyText(el)).join(' '),
      answer: '',
    };
  }

  (DMX.features = DMX.features || []).push({
    id: 'quiz-watch',
    ensure(c) {
      if (!c.isExercise()) return;
      const q = c.currentQuestion();
      if (!q || gradedSet.has(q)) return;
      const st = c.quizState();
      const info = (q.querySelector('input[type="radio"]') && readMC(c, q, st)) ||
        (q.querySelector('.missingWord') && readFill(c, q, st)) ||
        (q.querySelector('.sentence-jumble-item') && readOrder(c, q, st));
      if (!info) return;

      gradedSet.add(q);
      const hasMedia = !!q.querySelector('img, audio, video, svg.cursor-pointer');
      c.emit('quiz:graded', {
        type: info.type,
        correct: info.correct,
        question: extractQuestion(q),
        options: info.options,
        chosen: info.chosen,
        answer: info.answer,
        hasMedia,
        lessonKey: c.lessonKey(),
        lessonTitle: c.lessonTitle(),
        lessonUrl: location.origin + location.pathname,
      });
    },
  });
})();
