const DEFAULTS = globalThis.DMX.DEFAULTS;
const store = globalThis.DMX.store;
const ISSUE_URL = 'https://github.com/qxh1145/dungmori-plus/issues/new';

function setStatusIdle(el) {
  el.className = 'status is-idle';
  el.textContent = 'Mở (hoặc tải lại) một trang bài học Dungmori để dùng extension.';
}

function renderHealthResult(el, res) {
  if (!res || !Array.isArray(res.items)) {
    setStatusIdle(el);
    return;
  }
  el.replaceChildren();
  const missing = res.items.filter((x) => x.level === 'error' && !x.found);
  if (missing.length) {
    el.className = 'status is-warn';
    const title = document.createElement('strong');
    title.textContent = 'Không tìm thấy một số thành phần trên trang:';
    const ul = document.createElement('ul');
    ul.className = 'status-list';
    for (const item of missing) {
      const li = document.createElement('li');
      li.textContent = item.name;
      ul.appendChild(li);
    }
    const link = document.createElement('a');
    link.href = ISSUE_URL;
    link.target = '_blank';
    link.rel = 'noopener';
    link.textContent = 'Báo lỗi';
    el.append(title, ul, link);
    return;
  }
  el.className = 'status is-ok';
  const ok = document.createElement('span');
  ok.textContent = '✓ Đang hoạt động trên tab này';
  el.appendChild(ok);
  const infos = res.items.filter((x) => x.level === 'info');
  for (const info of infos) {
    const note = document.createElement('span');
    note.className = 'status-note';
    note.textContent = info.name;
    el.appendChild(note);
  }
}

async function renderHealth() {
  const el = document.getElementById('status');
  if (!el) return;
  if (typeof chrome === 'undefined' || !chrome.tabs || !chrome.tabs.query) {
    setStatusIdle(el);
    return;
  }
  try {
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    const tab = tabs && tabs[0];
    if (!tab || tab.id == null) {
      setStatusIdle(el);
      return;
    }
    const res = await chrome.tabs.sendMessage(tab.id, { type: 'dmx:health' });
    renderHealthResult(el, res);
  } catch (_) {
    setStatusIdle(el);
  }
}

(async () => {
  renderHealth();
  await store.migrate();
  const saved = await store.get(Object.keys(DEFAULTS));
  const s = { ...DEFAULTS, ...saved };
  // Ghi ngay, không chờ debounce: Firefox hủy popup trước khi flush lúc đóng kịp ghi
  const saveNow = (patch) => { store.set(patch); store.flush(); };
  for (const el of document.querySelectorAll('[data-key]')) {
    const key = el.dataset.key;
    const isNum = el.dataset.type === 'number';
    if (el.type === 'checkbox') {
      el.checked = !!s[key];
    } else if (isNum && el.tagName === 'SELECT') {
      const targetNum = Number(s[key]);
      const opts = Array.from(el.options);
      let match = opts.find((opt) => Number(opt.value) === targetNum);
      if (!match && key === 'rate' && Number.isFinite(targetNum)) {
        match = document.createElement('option');
        match.value = String(targetNum);
        match.textContent = String(targetNum).replace('.', ',') + 'x';
        const before = opts.find((opt) => Number(opt.value) > targetNum);
        el.insertBefore(match, before || null);
      }
      el.value = match ? match.value : String(s[key]);
    } else {
      el.value = s[key];
    }
    el.addEventListener('change', () => {
      const val = el.type === 'checkbox' ? el.checked : isNum ? Number(el.value) : el.value;
      saveNow({ [key]: val });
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
      saveNow(patch);
    });
  }
  const nbCountEl = document.getElementById('nb-count');
  if (nbCountEl && typeof store.getByPrefix === 'function') {
    store.getByPrefix('nb:').then((entries) => {
      const unmastered = Object.values(entries).filter((e) => e && !e.mastered).length;
      nbCountEl.textContent = `${unmastered} câu chưa thuộc`;
    }).catch(() => {});
  }
  const openDashBtn = document.getElementById('open-dashboard');
  if (openDashBtn) {
    openDashBtn.addEventListener('click', () => {
      if (typeof chrome !== 'undefined' && chrome.tabs && chrome.tabs.create && chrome.runtime && chrome.runtime.getURL) {
        chrome.tabs.create({ url: chrome.runtime.getURL('dashboard.html#notebook') });
      } else {
        window.open('dashboard.html#notebook', '_blank', 'noopener');
      }
    });
  }
  const statsBox = document.getElementById('stats-box');
  const statsText = document.getElementById('stats-text');
  const statsFill = document.getElementById('stats-fill');
  const statsLib = globalThis.DMX && globalThis.DMX.stats;
  if (statsBox && statsText && statsFill && statsLib) {
    store.get(['stats']).then((got) => {
      const stData = (got && got.stats) || { v: 1, days: {} };
      const today = statsLib.dayKey();
      const todaySec = (stData.days && stData.days[today] && Number(stData.days[today].a)) || 0;
      const goalMin = Math.max(1, Number(s.dailyGoal) || 30);
      const mins = Math.round(todaySec / 60);
      const strk = statsLib.streak(stData, today, goalMin);
      statsText.textContent = `Hôm nay ${mins}/${goalMin} phút · Chuỗi ${strk} ngày`;
      statsFill.style.width = `${Math.min(100, Math.round((mins / goalMin) * 100))}%`;
      statsBox.hidden = false;
    }).catch(() => {});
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
