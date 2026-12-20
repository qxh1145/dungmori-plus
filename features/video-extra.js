/* Dungmori Study Plus — DMX-08: phím 0–9 tua theo %, phím I bật Picture-in-Picture */
(() => {
  'use strict';
  const DMX = (globalThis.DMX = globalThis.DMX || {});
  const PIP_ERROR = 'Không bật được Picture-in-Picture cho video này';
  let ctx = null;

  (DMX.features = DMX.features || []).push({
    id: 'video-extra',
    help: [['Video', [
      ['0 – 9', 'Tua tới 0–90% video'],
      ['I', 'Picture-in-Picture'],
    ]]],
    init(c) {
      ctx = c;
    },
    onKey(_e, k) {
      if (!ctx || !k.lesson || !ctx.S.videoKeys) return false;
      const v = ctx.getVideo();
      if (!v) return false;

      if (!k.shift && /^[0-9]$/.test(k.key)) {
        if (!Number.isFinite(v.duration) || v.duration <= 0) {
          ctx.osd('Video chưa sẵn sàng');
          return true;
        }
        const n = Number(k.key);
        v.currentTime = (v.duration * n) / 10;
        ctx.osd((n * 10) + '%');
        return true;
      }

      if (!k.shift && k.lower === 'i') {
        if (k.repeat) return true;
        if (!document.pictureInPictureEnabled) {
          ctx.toast(PIP_ERROR);
          return true;
        }
        if (document.pictureInPictureElement) {
          document.exitPictureInPicture().catch(() => ctx.toast(PIP_ERROR));
          return true;
        }
        if (v.disablePictureInPicture || v.hasAttribute('disablePictureInPicture')) {
          v.disablePictureInPicture = false;
          v.removeAttribute('disablePictureInPicture');
        }
        if (typeof v.requestPictureInPicture !== 'function') {
          ctx.toast(PIP_ERROR);
          return true;
        }
        v.requestPictureInPicture().catch(() => ctx.toast(PIP_ERROR));
        return true;
      }

      return false;
    },
  });
})();
