const DEFAULTS = globalThis.DMX.DEFAULTS;
const store = globalThis.DMX.store;

(async () => {
  await store.migrate();
  const saved = await store.get(Object.keys(DEFAULTS));
  const s = { ...DEFAULTS, ...saved };
  for (const el of document.querySelectorAll('[data-key]')) {
    const key = el.dataset.key;
    if (el.type === 'checkbox') el.checked = !!s[key];
    else el.value = s[key];
    el.addEventListener('change', () => {
      store.set({ [key]: el.type === 'checkbox' ? el.checked : el.value });
    });
  }
  for (const r of document.querySelectorAll('input[name="palette"]')) {
    r.checked = r.value === s.palette;
    r.addEventListener('change', () => {
      if (!r.checked) return;
      const patch = { palette: r.value };
      // Chọn bộ màu tối thì bật luôn giao diện tối nếu đang ở giao diện sáng
      const themeSel = document.querySelector('[data-key="theme"]');
      if (themeSel.value === 'light') { themeSel.value = 'dark'; patch.theme = 'dark'; }
      store.set(patch);
    });
  }
  const msg = document.getElementById('msg');
  document.getElementById('reset').addEventListener('click', async () => {
    await store.set({ videoSize: {}, tocWidth: {}, tocMode: {} });
    msg.textContent = 'Đã đặt lại';
    setTimeout(() => (msg.textContent = ''), 1500);
  });
  // Đảm bảo không mất thao tác đang debounce khi đóng popup
  window.addEventListener('pagehide', () => { store.flush(); });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') store.flush();
  });
})();
