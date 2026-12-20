/* Dungmori Study Plus — DMX-11: ẩn/hiện furigana (Shift + F) */
(() => {
  'use strict';
  const DMX = (globalThis.DMX = globalThis.DMX || {});
  let ctx = null;

  function applyFurigana() {
    document.documentElement.classList.toggle('dmx-nofuri', !!(ctx && ctx.S.furiganaHidden));
  }

  (DMX.features = DMX.features || []).push({
    id: 'furigana',
    help: [['Trang', [
      ['Shift + F', 'Ẩn / hiện furigana'],
    ]]],
    init(c) {
      ctx = c;
      applyFurigana();
      ctx.on('settings', ({ keys }) => {
        if (keys && keys.includes('furiganaHidden')) applyFurigana();
      });
    },
    onKey(_e, k) {
      if (!ctx || !k.shift || k.lower !== 'f') return false;
      if (k.repeat) return true;
      const next = !ctx.S.furiganaHidden;
      ctx.S.furiganaHidden = next;
      ctx.save({ furiganaHidden: next });
      applyFurigana();
      ctx.toast(next ? 'Ẩn furigana — rê chuột lên chữ để xem' : 'Hiện furigana');
      return true;
    },
  });
})();
