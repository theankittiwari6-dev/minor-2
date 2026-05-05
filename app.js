// ─── DATA HELPERS ───────────────────────────────────────────
const NOTICES_KEY = 'eb_notices';
const SESSION_KEY = 'eb_session';

const CATEGORIES = ['General', 'Exam', 'Event', 'Placement', 'Holiday', 'Fee'];

const ADMIN = { username: 'admin', password: 'admin@2025' };

function getNotices() {
  try { return JSON.parse(localStorage.getItem(NOTICES_KEY)) || []; }
  catch { return []; }
}

function saveNotices(notices) {
  localStorage.setItem(NOTICES_KEY, JSON.stringify(notices));
}

function getSession() {
  try { return JSON.parse(sessionStorage.getItem(SESSION_KEY)); }
  catch { return null; }
}

function setSession(data) {
  sessionStorage.setItem(SESSION_KEY, JSON.stringify(data));
}

function clearSession() {
  sessionStorage.removeItem(SESSION_KEY);
}

function isAdmin() {
  const s = getSession();
  return s && s.role === 'admin';
}

function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

// ─── NOTICE HELPERS ─────────────────────────────────────────
function isExpired(notice) {
  if (!notice.expiryDate) return false;
  return new Date(notice.expiryDate) < new Date();
}

function isScheduled(notice) {
  if (!notice.publishDate) return false;
  return new Date(notice.publishDate) > new Date();
}

function getVisibleNotices() {
  return getNotices().filter(n => !isExpired(n) && !isScheduled(n));
}

function daysUntilExpiry(notice) {
  if (!notice.expiryDate) return null;
  const diff = new Date(notice.expiryDate) - new Date();
  return Math.ceil(diff / (1000 * 60 * 60 * 24));
}

function formatDate(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

function categoryBadgeClass(cat) {
  const map = {
    'Exam': 'badge-exam', 'Event': 'badge-event', 'Placement': 'badge-placement',
    'Holiday': 'badge-holiday', 'Fee': 'badge-fee', 'General': 'badge-general'
  };
  return map[cat] || 'badge-general';
}

function categoryIcon(cat) {
  // Returns an empty string — no emoji stickers used
  return '';
}

function typeIcon(type) {
  // Returns an empty string — no emoji stickers used
  return '';
}

// ─── TOAST ──────────────────────────────────────────────────
function toast(msg, type = 'success') {
  let container = document.getElementById('toast');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast';
    document.body.appendChild(container);
  }
  const el = document.createElement('div');
  el.className = `toast-msg ${type}`;
  const label = type === 'success' ? 'Done' : type === 'error' ? 'Error' : 'Info';
  el.innerHTML = `<span style="font-weight:800;font-size:0.8rem;text-transform:uppercase;letter-spacing:0.05em">${label}</span> ${msg}`;
  container.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transform = 'translateX(100%)';
    el.style.transition = '0.3s';
    setTimeout(() => el.remove(), 300);
  }, 3000);
}

// ─── NAV ACTIVE ─────────────────────────────────────────────
function setActiveNav() {
  const path = location.pathname.split('/').pop();
  document.querySelectorAll('.nav-links a').forEach(a => {
    const href = a.getAttribute('href');
    if (href === path || (path === '' && href === 'index.html')) {
      a.classList.add('active');
    }
  });
}

// ─── NOTICE CARD RENDERER ───────────────────────────────────
function renderNoticeCard(notice) {
  let mediaHTML = '';
  if (notice.type === 'image') {
    mediaHTML = `<img class="notice-media" src="${notice.content}" alt="${notice.title}" loading="lazy" onerror="this.style.display='none'">`;
  } else if (notice.type === 'text') {
    mediaHTML = `<div class="notice-media text-preview">${notice.content}</div>`;
  } else if (notice.type === 'voice') {
    mediaHTML = `<div style="padding:1rem;background:var(--surface2)"><audio controls src="${notice.content}"></audio></div>`;
  } else if (notice.type === 'video') {
    mediaHTML = `<video class="notice-media" controls src="${notice.content}" style="height:180px"></video>`;
  }

  const days = daysUntilExpiry(notice);
  const expiryWarn = (days !== null && days <= 3)
    ? `<span class="expiry-warning">Expires in ${days}d</span>` : '';

  // Only admin sees delete button
  const deleteBtn = isAdmin()
    ? `<button class="btn btn-danger btn-sm" onclick="deleteNotice('${notice.id}')">Delete</button>` : '';

  return `
    <div class="notice-card" id="notice-${notice.id}">
      ${mediaHTML}
      <div class="notice-body">
        <div class="notice-meta">
          <span class="badge ${categoryBadgeClass(notice.category)}">${notice.category}</span>
          <span class="type-badge type-${notice.type}">${notice.type}</span>
          ${expiryWarn}
        </div>
        <div class="notice-title">${notice.title}</div>
        ${notice.description ? `<div style="font-size:0.85rem;color:var(--text-muted);line-height:1.5">${notice.description}</div>` : ''}
        <div class="notice-footer">
          <div>
            <div class="notice-date">Posted: ${formatDate(notice.createdAt)}</div>
            ${notice.expiryDate ? `<div class="notice-date">Expires: ${formatDate(notice.expiryDate)}</div>` : ''}
          </div>
          <div class="notice-actions">${deleteBtn}</div>
        </div>
      </div>
    </div>`;
}

function deleteNotice(id) {
  if (!isAdmin()) { toast('Only admin can delete notices', 'error'); return; }
  if (!confirm('Delete this notice?')) return;
  saveNotices(getNotices().filter(n => n.id !== id));
  document.getElementById('notice-' + id)?.remove();
  toast('Notice deleted');
}

// ─── INIT NAV ────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  setActiveNav();

  const adminLink = document.getElementById('adminNavLink');
  const logoutBtn = document.getElementById('logoutBtn');
  const loginLink = document.getElementById('loginNavLink');

  if (isAdmin()) {
    if (adminLink) adminLink.style.display = 'inline-flex';
    if (logoutBtn) logoutBtn.style.display = 'inline-flex';
    if (loginLink) loginLink.style.display = 'none';
  } else {
    if (adminLink) adminLink.style.display = 'none';
    if (logoutBtn) logoutBtn.style.display = 'none';
    if (loginLink) loginLink.style.display = 'inline-flex';
  }

  if (logoutBtn) {
    logoutBtn.addEventListener('click', () => {
      clearSession();
      toast('Logged out');
      setTimeout(() => location.href = 'index.html', 800);
    });
  }
});
