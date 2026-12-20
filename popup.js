const DEFAULTS = { quizKeys: true, videoKeys: true, tocDock: true, hints: true, theater: false, theme: 'light', palette: 'forest' };

(async () => {
  const saved = await chrome.storage.local.get(Object.keys(DEFAULTS));
  const s = { ...DEFAULTS, ...saved };
  for (const el of document.querySelectorAll('[data-key]')) {
    const key = el.dataset.key;
    if (el.type === 'checkbox') el.checked = !!s[key];
    else el.value = s[key];
    el.addEventListener('change', () => {
      chrome.storage.local.set({ [key]: el.type === 'checkbox' ? el.checked : el.value });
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
      chrome.storage.local.set(patch);
    });
  }
  const msg = document.getElementById('msg');
  document.getElementById('reset').addEventListener('click', async () => {
    await chrome.storage.local.set({ videoSize: {}, tocWidth: {}, tocMode: {} });
    msg.textContent = 'Đã đặt lại';
    setTimeout(() => (msg.textContent = ''), 1500);
  });
})();
