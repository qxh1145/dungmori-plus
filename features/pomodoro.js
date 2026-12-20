/* Dungmori Study Plus — DMX-20: Pomodoro gắn với chế độ tập trung */
(() => {
  'use strict';
  const DMX = (globalThis.DMX = globalThis.DMX || {});
  const pomo = DMX.pomo;
  const store = DMX.store;
  let ctx = null;
  let st = pomo.idle();
  let chipEl = null;
  let audioCtx = null;
  let baseTitle = document.title;
  let titleMarked = false;
  let handlingAlert = false;

  function unlockAudio() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      if (!audioCtx) audioCtx = new AC();
      if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
    } catch (_) { /* ignore */ }
  }

  function beep() {
    if (!ctx || !ctx.S.pomoSound) return;
    try {
      unlockAudio();
      if (!audioCtx || audioCtx.state !== 'running') return;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.value = 660;
      gain.gain.setValueAtTime(0.001, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.18, audioCtx.currentTime + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.45);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.48);
    } catch (_) { /* ignore */ }
  }

  function clearTitleMark() {
    if (!titleMarked) return;
    titleMarked = false;
    document.title = baseTitle;
  }

  function markHiddenTitle() {
    if (document.visibilityState === 'visible' || titleMarked) return;
    baseTitle = document.title.replace(/^⏰\s+/, '');
    document.title = '⏰ ' + baseTitle;
    titleMarked = true;
  }

  function renderChip() {
    if (!ctx) return;
    const active = st.phase !== 'idle';
    document.documentElement.classList.toggle('dmx-pomo-on', active);
    if (!active) {
      if (chipEl) chipEl.hidden = true;
      return;
    }
    if (!chipEl || !chipEl.isConnected) {
      chipEl = ctx.h('button', {
        type: 'button',
        class: 'dmx-pomo',
        title: 'Bấm để tạm dừng / tiếp tục · Shift + Z để dừng',
        onclick: async () => {
          unlockAudio();
          const now = Date.now();
          st = st.paused ? pomo.resume(st, now) : pomo.pause(st, now);
          await store.set({ pomo: st });
          renderChip();
        },
      });
      document.body.append(chipEl);
    }
    chipEl.hidden = false;
    const label = st.paused ? '⏸' : (st.phase === 'work' ? 'Học' : 'Nghỉ');
    chipEl.textContent = `${label} ${pomo.fmtMs(pomo.remainingMs(st, Date.now()))}`;
    chipEl.classList.toggle('is-break', st.phase === 'break');
    chipEl.classList.toggle('is-paused', !!st.paused);
  }

  function openBreakOverlay(breakMin) {
    let overlayEl = null;
    const skipBtn = ctx.h('button', {
      type: 'button',
      class: 'dmx-pomo-skip',
      text: 'Bỏ qua nghỉ',
      onclick: async () => {
        ctx.overlay.close();
        unlockAudio();
        st = pomo.start(Date.now(), ctx.S.pomoWork);
        await store.set({ pomo: st });
        renderChip();
        ctx.toast(`Bắt đầu phiên học ${ctx.S.pomoWork} phút`);
      },
    });
    const card = ctx.h('div', { class: 'dmx-pomo-card', role: 'dialog', 'aria-label': 'Giờ nghỉ Pomodoro' },
      ctx.h('div', { class: 'dmx-pomo-title', text: `Giờ nghỉ ${breakMin} phút` }),
      ctx.h('p', { class: 'dmx-pomo-desc', text: 'Hãy đứng dậy thư giãn mắt. Nhấn Esc để đóng thông báo, giờ nghỉ vẫn tiếp tục.' }),
      skipBtn);
    overlayEl = ctx.h('div', {
      class: 'dmx-pomo-overlay',
      onclick: (e) => { if (e.target === overlayEl) ctx.overlay.close(); },
    }, card);
    document.body.append(overlayEl);
    ctx.overlay.open({
      onKey(_e, k) {
        if (k.key === 'Escape') {
          ctx.overlay.close();
          return true;
        }
        return false;
      },
      close: () => { if (overlayEl) overlayEl.remove(); },
    });
  }

  async function notifyExpiry(event, expiredAt) {
    if (handlingAlert) return;
    handlingAlert = true;
    try {
      const v = ctx.getVideo();
      const playingHere = !!(v && !v.paused);
      // Mọi tab đang phát video đều tạm dừng khi hết phiên học
      if (event === 'workEnd' && playingHere) v.pause();
      if (document.visibilityState !== 'visible') {
        markHiddenTitle();
        if (!playingHere) {
          await new Promise((r) => setTimeout(r, 600));
        }
      }
      const got = await store.get(['pomo']);
      const latest = (got && got.pomo) || st;
      if (latest.alerted === expiredAt) return;
      const nextState = Object.assign({}, st, { alerted: expiredAt });
      st = nextState;
      await store.set({ pomo: nextState });

      beep();
      if (event === 'workEnd') {
        const breakMin = Math.max(1, Number(ctx.S.pomoBreak) || 5);
        ctx.toast(`Hết phiên học — nghỉ ${breakMin} phút`);
        if (st.phase === 'break') openBreakOverlay(breakMin);
      } else if (event === 'breakEnd') {
        ctx.toast('Hết giờ nghỉ — Shift+Z để bắt đầu phiên mới');
      }
    } finally {
      handlingAlert = false;
    }
  }

  async function onTick() {
    if (!ctx || st.phase === 'idle') {
      renderChip();
      return;
    }
    const res = pomo.tick(st, Date.now(), ctx.S);
    if (res.event) {
      st = res.state;
      await store.set({ pomo: st });
      renderChip();
      await notifyExpiry(res.event, res.expiredAt);
      return;
    }
    renderChip();
  }

  async function startWork() {
    unlockAudio();
    st = pomo.start(Date.now(), ctx.S.pomoWork);
    await store.set({ pomo: st });
    renderChip();
    ctx.toast(`Pomodoro: học ${ctx.S.pomoWork} phút`);
  }

  async function stopPomo() {
    st = pomo.stop();
    await store.set({ pomo: st });
    renderChip();
    ctx.toast('Dừng Pomodoro');
  }

  (DMX.features = DMX.features || []).push({
    id: 'pomodoro',
    help: [['Trang', [
      ['Shift + Z', 'Bật / tắt Pomodoro'],
    ]]],
    init(c) {
      ctx = c;
      store.get(['pomo']).then((got) => {
        if (got && got.pomo && typeof got.pomo === 'object') {
          st = got.pomo;
          renderChip();
          if (st.phase !== 'idle') {
            window.addEventListener('keydown', unlockAudio, { once: true, passive: true });
            window.addEventListener('pointerdown', unlockAudio, { once: true, passive: true });
          }
        }
      }).catch(() => {});

      c.on('storage:local', ({ changes }) => {
        if (changes && 'pomo' in changes) {
          st = changes.pomo.newValue || pomo.idle();
          renderChip();
        }
      });
      c.on('focus:change', ({ focus }) => {
        if (focus && ctx.S.pomoWithFocus && st.phase === 'idle') {
          startWork();
        }
      });
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') {
          clearTitleMark();
          onTick();
        }
      });
      setInterval(onTick, 1000);
    },
    onKey(_e, k) {
      if (!ctx || !k.shift || k.lower !== 'z') return false;
      if (k.repeat) return true;
      if (st.phase === 'idle') startWork();
      else stopPomo();
      return true;
    },
  });
})();
