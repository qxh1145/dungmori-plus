/* Dungmori Study Plus — DMX-12: lặp A–B cho shadowing */
(() => {
  'use strict';
  const DMX = (globalThis.DMX = globalThis.DMX || {});
  const loopState = DMX.loopState;
  let ctx = null;
  let st = loopState.idle();
  let video = null;
  let rafId = 0;
  let gapTimer = 0;
  let waitingGap = false;
  let expectPause = false;
  let markerEl = null;

  function stopRaf() {
    if (rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    }
  }

  function clearGap() {
    if (gapTimer) {
      clearTimeout(gapTimer);
      gapTimer = 0;
    }
    waitingGap = false;
    expectPause = false;
  }

  function removeMarker() {
    if (markerEl) {
      markerEl.remove();
      markerEl = null;
    }
  }

  function renderMarker() {
    if (!ctx || st.phase === 'idle' || !video || !Number.isFinite(video.duration) || video.duration <= 0) {
      removeMarker();
      return;
    }
    const holder = ctx.$(ctx.SEL.progressHolder);
    if (!holder) return;
    if (!markerEl || markerEl.parentElement !== holder) {
      removeMarker();
      markerEl = ctx.h('div', { class: 'dmx-ab-marker', 'aria-hidden': 'true' });
      holder.append(markerEl);
    }
    if (st.phase === 'a') {
      markerEl.className = 'dmx-ab-marker is-pin';
      markerEl.style.left = ctx.clamp((st.a / video.duration) * 100, 0, 100) + '%';
      markerEl.style.width = '';
    } else {
      const leftPct = ctx.clamp((st.a / video.duration) * 100, 0, 100);
      const rightPct = ctx.clamp((st.b / video.duration) * 100, leftPct, 100);
      markerEl.className = 'dmx-ab-marker is-range';
      markerEl.style.left = leftPct + '%';
      markerEl.style.width = Math.max(rightPct - leftPct, 0.5) + '%';
    }
  }

  function jumpToA() {
    if (st.phase !== 'loop' || !video || waitingGap) return;
    const gap = ctx.clamp(Number(ctx.S.loopGap) || 0, 0, 5);
    if (gap > 0) {
      stopRaf();
      waitingGap = true;
      if (!video.paused) {
        expectPause = true;
        video.pause();
      }
      gapTimer = setTimeout(() => {
        gapTimer = 0;
        waitingGap = false;
        expectPause = false;
        if (st.phase !== 'loop' || !video) return;
        video.currentTime = st.a;
        video.play().catch(() => {});
        startRaf();
      }, gap * 1000);
    } else {
      video.currentTime = st.a;
      if (video.paused) video.play().catch(() => {});
    }
  }

  function checkLoop() {
    if (st.phase === 'loop' && video && !waitingGap && video.currentTime >= st.b) {
      jumpToA();
    }
  }

  function tick() {
    rafId = 0;
    if (st.phase !== 'loop' || !video || video.paused || waitingGap) return;
    checkLoop();
    if (st.phase === 'loop' && video && !video.paused && !waitingGap) {
      rafId = requestAnimationFrame(tick);
    }
  }

  function startRaf() {
    stopRaf();
    if (st.phase === 'loop' && video && !video.paused && !waitingGap) {
      rafId = requestAnimationFrame(tick);
    }
  }

  function onTimeUpdate() {
    if (st.phase === 'loop' && !waitingGap && video && !video.paused) checkLoop();
  }

  function onSeeked() {
    if (st.phase === 'loop' && !waitingGap && video && !video.paused) checkLoop();
  }

  function onEnded() {
    if (st.phase === 'loop' && !waitingGap) jumpToA();
  }

  function onPlay() {
    if (waitingGap) clearGap();
    startRaf();
  }

  function onPause() {
    if (expectPause) {
      expectPause = false;
      return;
    }
    clearGap();
    stopRaf();
  }

  function onLoadedMetadata() {
    if (st.phase !== 'idle') renderMarker();
  }

  function bindVideo(v) {
    if (video === v) return;
    if (video) {
      video.removeEventListener('timeupdate', onTimeUpdate);
      video.removeEventListener('seeked', onSeeked);
      video.removeEventListener('ended', onEnded);
      video.removeEventListener('play', onPlay);
      video.removeEventListener('pause', onPause);
      video.removeEventListener('loadedmetadata', onLoadedMetadata);
    }
    video = v || null;
    if (video) {
      video.addEventListener('timeupdate', onTimeUpdate);
      video.addEventListener('seeked', onSeeked);
      video.addEventListener('ended', onEnded);
      video.addEventListener('play', onPlay);
      video.addEventListener('pause', onPause);
      video.addEventListener('loadedmetadata', onLoadedMetadata);
    }
  }

  function reset() {
    st = loopState.idle();
    clearGap();
    stopRaf();
    removeMarker();
  }

  (DMX.features = DMX.features || []).push({
    id: 'ab-loop',
    help: [['Video', [
      ['A', 'Lặp A–B: đặt A → đặt B → tắt'],
    ]]],
    init(c) {
      ctx = c;
      bindVideo(ctx.getVideo());
      ctx.on('lesson:change', reset);
      ctx.on('video:change', ({ video: v }) => {
        reset();
        bindVideo(v);
      });
    },
    onKey(_e, k) {
      if (!ctx || !k.lesson || !ctx.S.videoKeys || k.shift || k.lower !== 'a') return false;
      if (k.repeat) return true;
      const v = ctx.getVideo();
      if (!v) return false;
      if (v !== video) bindVideo(v);
      if (!Number.isFinite(v.duration) || v.duration <= 0) {
        ctx.osd('Video chưa sẵn sàng');
        return true;
      }
      const res = loopState.press(st, v.currentTime);
      st = res.state;
      clearGap();
      stopRaf();
      ctx.osd(res.msg);
      renderMarker();
      if (st.phase === 'loop' && !v.paused) startRaf();
      return true;
    },
    ensure(c) {
      if (st.phase === 'idle') return;
      const holder = c.$(c.SEL.progressHolder);
      if (holder && (!markerEl || markerEl.parentElement !== holder)) renderMarker();
    },
    hint() {
      if (st.phase === 'a') return 'A: đặt điểm B';
      if (st.phase === 'loop') return `A: tắt lặp ${loopState.fmt(st.a)}–${loopState.fmt(st.b)}`;
      return '';
    },
  });
})();
