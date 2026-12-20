(() => {
  'use strict';
  const DMX = (globalThis.DMX = globalThis.DMX || {});
  let threw = false;
  let C = null;

  (DMX.features = DMX.features || []).push({
    id: 'probe',
    help: [['Trang', [['Shift + Q', 'Thử nghiệm probe']]]],
    init(ctx) {
      C = ctx;
      window.__dmxProbe = { lessonChanges: [], closedOverlays: 0 };
      ctx.on('lesson:change', (ev) => window.__dmxProbe.lessonChanges.push(ev));
      window.__dmxOpenProbeOverlay = () => {
        ctx.overlay.open({
          close() { window.__dmxProbe.closedOverlays++; },
        });
      };
    },
    onKey(_e, k) {
      if (k.shift && k.lower === 'q' && !k.repeat) {
        if (C) C.toast('probe');
        return true;
      }
      return false;
    },
    ensure() {
      if (!threw) {
        threw = true;
        throw new Error('probe test error');
      }
    },
  });
})();
