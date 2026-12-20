/* Dungmori Study Plus — DMX-23: hỗ trợ trang thi thử (không bao giờ tự nộp bài) */
(() => {
  'use strict';
  const DMX = (globalThis.DMX = globalThis.DMX || {});
  const SUBMIT_RE = /nộp|submit|kết thúc|hoàn thành|xác nhận/i;
  let ctx = null;

  function activeQuestion(c) {
    if (!c) return null;
    const qs = c.$$(c.SEL.examQuestion).filter(c.visible);
    if (!qs.length) return null;
    if (qs.length === 1) return qs[0];
    const midY = innerHeight / 2;
    let best = qs[0];
    let bestDist = Infinity;
    for (const q of qs) {
      const r = q.getBoundingClientRect();
      const dist = Math.abs(r.top + r.height / 2 - midY);
      if (dist < bestDist) {
        bestDist = dist;
        best = q;
      }
    }
    return best;
  }

  function questionOptions(c, q) {
    if (!c || !q) return [];
    const raw = c.$$(c.SEL.examOption, q).filter((el) => {
      if (!c.visible(el)) return false;
      const txt = c.norm(el.textContent || '');
      if (!txt || SUBMIT_RE.test(txt)) return false;
      return true;
    });
    return raw.filter((el) => !raw.some((other) => other !== el && other.contains(el)));
  }

  (DMX.features = DMX.features || []).push({
    id: 'mock-test',
    help: [['Thi thử', [
      ['1 – 9', 'Chọn đáp án câu hiện tại (không tự nộp bài)'],
    ]]],
    init(c) {
      ctx = c;
    },
    onKey(_e, k) {
      if (!ctx || !ctx.isMockTest || !ctx.isMockTest()) return false;
      // Tuyệt đối không bao giờ bấm nút nộp bài hoặc xử lý Enter trên trang thi thử
      if (k.key === 'Enter') return false;
      if (!ctx.S.quizKeys || k.shift || !/^[1-9]$/.test(k.key)) return false;

      const q = activeQuestion(ctx);
      if (!q) return false;
      const opts = questionOptions(ctx, q);
      if (!opts.length) return false;

      const target = opts[Number(k.key) - 1];
      if (target) {
        target.click();
        ctx.flash(target);
      }
      return true;
    },
    hint(c) {
      if (!c.isMockTest || !c.isMockTest() || !c.S.quizKeys) return '';
      return activeQuestion(c) ? '1–4: chọn đáp án' : '';
    },
  });
})();
