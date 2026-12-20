(() => {
  'use strict';

  function loadScript(src) {
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = src;
      s.async = false;
      s.onload = () => resolve();
      s.onerror = () => reject(new Error('Failed to load ' + src));
      document.head.appendChild(s);
    });
  }

  function loadCss(href) {
    return new Promise((resolve) => {
      const l = document.createElement('link');
      l.rel = 'stylesheet';
      l.href = href;
      l.onload = () => resolve();
      l.onerror = () => resolve();
      document.head.appendChild(l);
    });
  }

  (async () => {
    const res = await fetch('/manifest.json', { cache: 'no-store' });
    const manifest = await res.json();
    const cs = (manifest.content_scripts && manifest.content_scripts[0]) || { js: [], css: [] };

    for (const css of cs.css || []) {
      await loadCss('/' + css.replace(/^\/+/, ''));
    }

    const params = new URLSearchParams(location.search);
    const extras = (params.get('extra') || '')
      .split(',')
      .map((s) => s.trim())
      .filter((s) => /^[a-z0-9_-]+$/i.test(s))
      .map((name) => '/dev/fixture/' + name + '.js');

    const jsList = (cs.js || []).map((f) => '/' + f.replace(/^\/+/, ''));
    const idx = jsList.findIndex((f) => f === '/content.js' || f.endsWith('/content.js'));
    if (idx !== -1 && extras.length) {
      jsList.splice(idx, 0, ...extras);
    } else if (extras.length) {
      jsList.push(...extras);
    }

    for (const src of jsList) {
      await loadScript(src);
    }
    window.__dmxFixtureReady = true;
    document.dispatchEvent(new CustomEvent('dmx-fixture-ready'));
  })().catch((err) => console.error('[fixture load]', err));
})();
