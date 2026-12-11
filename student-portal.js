(() => {
  const root = document.getElementById('student-panel');
  if (!root) return;
  const loginPanel = root.querySelector('#login-panel');
  const lessonsPanel = root.querySelector('#lessons-panel');
  const loginStatus = root.querySelector('#login-status');
  const form = root.querySelector('#login-form');
  const button = root.querySelector('#login-button');
  const username = root.querySelector('#username');
  const password = root.querySelector('#password');
  const moduleReady = import('./student-access.mjs?v=20261211-static1');
  let catalog;

  function setEnabled(enabled) {
    button.disabled = !enabled;
    username.disabled = !enabled;
    password.disabled = !enabled;
  }
  function showLogin() {
    lessonsPanel.hidden = true;
    loginPanel.hidden = false;
    loginStatus.textContent = '';
    password.value = '';
    root.querySelector('#lesson-list').replaceChildren();
    root.querySelector('#student-name').textContent = '';
  }
  function showLessons(data) {
    const list = root.querySelector('#lesson-list');
    list.replaceChildren();
    for (const lesson of data.lessons) {
      const url = new URL(lesson.url);
      if (url.protocol !== 'https:') continue;
      const card = document.createElement('article');
      card.className = 'student-lesson';
      const day = document.createElement('small');
      day.textContent = lesson.day;
      const title = document.createElement('h4');
      title.textContent = lesson.title;
      const link = document.createElement('a');
      link.href = url.href;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.textContent = 'مشاهدهٔ جلسه ↗';
      card.append(day, title, link);
      list.append(card);
    }
    root.querySelector('#student-name').textContent = data.username;
    loginPanel.hidden = true;
    lessonsPanel.hidden = false;
  }
  form.addEventListener('submit', async event => {
    event.preventDefault();
    setEnabled(false);
    loginStatus.textContent = 'در حال بررسی ورود…';
    try {
      const { unlockCourse } = await moduleReady;
      const data = await unlockCourse(catalog, username.value.trim().toLowerCase(), password.value);
      password.value = '';
      showLessons(data);
      loginStatus.textContent = '';
      root.querySelector('#logout').focus();
    } catch (error) {
      password.value = '';
      loginStatus.textContent = error.message || 'ورود انجام نشد؛ دوباره تلاش کنید.';
    } finally { setEnabled(true); }
  });
  root.querySelector('#logout').addEventListener('click', () => {
    showLogin();
    username.focus();
  });
  document.querySelectorAll('a[href="#student-panel"]').forEach(link => link.addEventListener('click', () => {
    const dialog = document.getElementById('course-dialog');
    if (dialog?.open) dialog.close();
  }));
  async function prepareAccess() {
    setEnabled(false);
    try {
      if (!window.isSecureContext || !window.crypto?.subtle) throw new Error('سایت را با HTTPS در مرورگر به‌روز باز کنید.');
      const response = await fetch('assets/course/student-access.json?v=20261211-static1', { cache: 'no-store' });
      if (!response.ok) throw new Error('فایل دسترسی جلسات دریافت نشد؛ صفحه را تازه کنید.');
      catalog = await response.json();
      await moduleReady;
      if (catalog.version !== 1 || !catalog.accounts) throw new Error('فایل دسترسی جلسات معتبر نیست.');
      showLogin();
      setEnabled(true);
    } catch (error) {
      showLogin();
      loginStatus.textContent = error.message || 'دریافت اطلاعات ورود انجام نشد؛ صفحه را تازه کنید.';
    }
  }
  window.addEventListener('pagehide', showLogin);
  window.addEventListener('pageshow', event => { if (event.persisted) showLogin(); });
  prepareAccess();
})();
