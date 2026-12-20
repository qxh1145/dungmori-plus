/* Dungmori Study Plus — DMX-14: phím R nghe lại audio câu hỏi (tab Bài tập) */
(() => {
  'use strict';
  const DMX = (globalThis.DMX = globalThis.DMX || {});
  let ctx = null;

  function findTarget(c, q) {
    if (!c || !q) return null;
    const audios = c.$$(c.SEL.questionAudio, q);
    if (audios.length) {
      const playing = audios.find((a) => !a.paused && !a.ended);
      return { kind: 'audio', el: playing || audios[0] };
    }
    const btns = c.$$(c.SEL.questionAudioBtn, q).filter(c.visible);
    if (!btns.length) return null;
    const preferred = btns.find((el) => {
      const r = el.getBoundingClientRect();
      return r.width >= 32 || (el.closest && el.closest('.content-question'));
    });
    return { kind: 'btn', el: preferred || btns[0] };
  }

  (DMX.features = DMX.features || []).push({
    id: 'quiz-audio',
    help: [['Trắc nghiệm', [
      ['R', 'Nghe lại audio câu hỏi'],
    ]]],
    init(c) {
      ctx = c;
    },
    onKey(_e, k) {
      if (!ctx || !k.exercise || !ctx.S.quizKeys || k.shift || k.lower !== 'r') return false;
      if (k.repeat) return true;
      const q = ctx.currentQuestion();
      if (!q) return false;
      const target = findTarget(ctx, q);
      if (!target) {
        ctx.toast('Câu này không có audio');
        return true;
      }
      if (target.kind === 'audio') {
        target.el.currentTime = 0;
        target.el.play().catch(() => {});
      } else {
        target.el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }));
      }
      ctx.toast('↺ Nghe lại');
      return true;
    },
    hint(c) {
      if (!c.isExercise() || !c.S.quizKeys) return '';
      return findTarget(c, c.currentQuestion()) ? 'R: nghe lại' : '';
    },
  });
})();
