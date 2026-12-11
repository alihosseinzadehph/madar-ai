(() => {
  const root = document.getElementById('student-panel');
  if (!root) return;
  const loginPanel = root.querySelector('#login-panel');
  const lessonsPanel = root.querySelector('#lessons-panel');
  const loginStatus = root.querySelector('#login-status');
  const lessonStatus = root.querySelector('#lesson-status');
  const form = root.querySelector('#login-form');
  const button = root.querySelector('#login-button');
  const username = root.querySelector('#username');
  const password = root.querySelector('#password');
  const unavailable = 'ورود به جلسات هنوز فعال نشده است. لطفاً بعداً دوباره مراجعه کنید.';

  function setEnabled(enabled) {
    button.disabled = !enabled;
    username.disabled = !enabled;
    password.disabled = !enabled;
  }
  async function request(url, options = {}) {
    const response = await fetch(url, { credentials: 'same-origin', cache: 'no-store', signal: AbortSignal.timeout(15000), ...options });
    if (!response.headers.get('content-type')?.includes('application/json')) throw new Error(unavailable);
    const data = await response.json();
    if (!response.ok) {
      const error = new Error(data.error || 'خطای ارتباط با سامانه؛ دوباره تلاش کنید.');
      error.status = response.status;
      throw error;
    }
    return data;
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
    lessonStatus.textContent = '';
    loginPanel.hidden = true;
    lessonsPanel.hidden = false;
  }
  form.addEventListener('submit', async event => {
    event.preventDefault();
    setEnabled(false);
    loginStatus.textContent = 'در حال بررسی ورود…';
    try {
      await request('/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: username.value, password: password.value }) });
      password.value = '';
      showLessons(await request('/api/lessons'));
      loginStatus.textContent = '';
      root.querySelector('#logout').focus();
    } catch (error) {
      loginStatus.textContent = error.name === 'TimeoutError' || error instanceof TypeError ? 'ارتباط با بخش دانشجویان برقرار نشد؛ دوباره تلاش کنید.' : error.message;
    } finally { setEnabled(true); }
  });
  root.querySelector('#logout').addEventListener('click', async event => {
    const logout = event.currentTarget;
    logout.disabled = true;
    try {
      await request('/api/logout', { method: 'POST' });
      showLogin();
      username.focus();
    } catch { lessonStatus.textContent = 'خروج انجام نشد. دوباره تلاش کنید.'; }
    finally { logout.disabled = false; }
  });
  document.querySelectorAll('a[href="#student-panel"]').forEach(link => link.addEventListener('click', () => {
    const dialog = document.getElementById('course-dialog');
    if (dialog?.open) dialog.close();
  }));
  async function restoreSession() {
    setEnabled(false);
    try {
      showLessons(await request('/api/lessons'));
      setEnabled(true);
    } catch (error) {
      showLogin();
      if (error.status === 401) {
        loginStatus.textContent = '';
        setEnabled(true);
      } else {
        loginStatus.textContent = unavailable;
      }
    }
  }
  window.addEventListener('pageshow', event => { if (event.persisted) restoreSession(); });
  restoreSession();
})();
