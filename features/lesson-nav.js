/* Dungmori Study Plus — DMX-09: N / Shift+N chuyển bài tiếp / bài trước */
(() => {
  'use strict';
  const DMX = (globalThis.DMX = globalThis.DMX || {});
  let ctx = null;

  (DMX.features = DMX.features || []).push({
    id: 'lesson-nav',
    help: [['Trang', [
      ['N / Shift + N', 'Bài tiếp / bài trước'],
    ]]],
    init(c) {
      ctx = c;
    },
    onKey(_e, k) {
      if (!ctx || k.lower !== 'n') return false;
      if (k.repeat) return true;

      const toc = ctx.$(ctx.SEL.toc);
      if (!toc) {
        ctx.toast('Không tìm thấy mục lục');
        return true;
      }
      const lessons = ctx.$$(ctx.SEL.lesson, toc);
      const curIdx = lessons.findIndex((el) => el.id === 'current-lesson');
      if (!lessons.length || curIdx === -1) {
        ctx.toast('Không tìm thấy mục lục');
        return true;
      }

      const nextIdx = k.shift ? curIdx - 1 : curIdx + 1;
      if (nextIdx < 0 || nextIdx >= lessons.length) {
        ctx.toast('Hết chương — mở mục lục (B) để chọn chương tiếp');
        return true;
      }

      const target = lessons[nextIdx];
      const name = ctx.norm((ctx.$(ctx.SEL.lessonName, target) || target).textContent || '');
      ctx.toast((k.shift ? 'Bài trước: ' : 'Bài tiếp: ') + name);
      target.click();
      return true;
    },
  });
})();
