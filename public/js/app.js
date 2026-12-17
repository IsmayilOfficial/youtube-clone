import { CREATORS } from './data.js';
import { store } from './store.js';
import { escapeHtml, showToast } from './components.js';
import { renderHomeView } from './views/home.js';
import { renderWatchView, cleanupWatchView } from './views/watch.js';
import { renderLearnView } from './views/learn.js';
import { renderBeyondView } from './views/beyond.js';
import { renderTogetherView, cleanupTogetherView } from './views/together.js';
import { renderMissionsView } from './views/missions.js';
import { renderCapsuleView } from './views/capsule.js';
import { renderStudioView } from './views/studio.js';
import {
  renderChannelView,
  renderProfileView,
  renderSubscriptionsView,
  renderHistoryView,
  renderWatchLaterView,
  renderPlaylistsView
} from './views/library.js';

const appShell = document.getElementById('app-shell');
const viewport = document.getElementById('main-viewport');
const sidebarToggleBtn = document.getElementById('sidebar-toggle-btn');
const sidebarBackdrop = document.getElementById('sidebar-backdrop');
const searchForm = document.getElementById('global-search-form');
const searchInput = document.getElementById('global-search-input');
const searchClearBtn = document.getElementById('search-clear-btn');
const suggestionsBox = document.getElementById('search-suggestions');
const notifBtn = document.getElementById('notifications-btn');
const notifBadge = document.getElementById('notifications-count');
const notifPopover = document.getElementById('notifications-popover');
const topbarUploadBtn = document.getElementById('topbar-upload-btn');
const profileMenuBtn = document.getElementById('profile-menu-btn');
const streakDaysEl = document.getElementById('sidebar-streak-days');

function parseHashRoute() {
  const raw = window.location.hash.replace(/^#\/?/, '');
  const [pathPart, queryStr] = raw.split('?');
  const parts = (pathPart || 'home').split('/').filter(Boolean);
  const query = {};
  if (queryStr) {
    new URLSearchParams(queryStr).forEach((val, key) => {
      query[key] = val;
    });
  }
  return {
    route: parts[0] || 'home',
    param: parts[1] || null,
    query
  };
}

export function navigate(routePath, queryParams = {}) {
  const clean = String(routePath || 'home').replace(/^#?\/?/, '');
  const qs = new URLSearchParams(queryParams).toString();
  const targetHash = `#/${clean}${qs ? `?${qs}` : ''}`;
  if (window.location.hash === targetHash) {
    renderRoute();
  } else {
    window.location.hash = targetHash;
  }
  closeMobileSidebar();
}

function closeMobileSidebar() {
  appShell?.classList.remove('mobile-sidebar-open');
  if (sidebarBackdrop) sidebarBackdrop.hidden = true;
}

function updateChromeState(activeRoute) {
  document.querySelectorAll('.nav-item, .mobile-nav-btn').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.route === activeRoute);
  });

  if (streakDaysEl) {
    streakDaysEl.textContent = String(store.state.user.learningStreakDays);
  }

  const unreadCount = store.state.notifications.filter((n) => !n.read).length;
  if (notifBadge) {
    notifBadge.hidden = unreadCount === 0;
    notifBadge.textContent = String(unreadCount);
  }
}

function renderRoute() {
  cleanupWatchView();
  cleanupTogetherView();

  const { route, param, query } = parseHashRoute();
  updateChromeState(route);

  if (route === 'watch' && param) {
    renderWatchView(viewport, param, navigate, query);
  } else if (route === 'learn') {
    renderLearnView(viewport, navigate);
  } else if (route === 'beyond') {
    renderBeyondView(viewport, navigate, query);
  } else if (route === 'together') {
    renderTogetherView(viewport, navigate, query);
  } else if (route === 'missions') {
    renderMissionsView(viewport, navigate);
  } else if (route === 'capsule') {
    renderCapsuleView(viewport, navigate);
  } else if (route === 'studio') {
    renderStudioView(viewport, navigate, query);
  } else if (route === 'channel' && param) {
    renderChannelView(viewport, param, navigate);
  } else if (route === 'profile') {
    renderProfileView(viewport, navigate);
  } else if (route === 'subscriptions') {
    renderSubscriptionsView(viewport, navigate);
  } else if (route === 'history') {
    renderHistoryView(viewport, navigate);
  } else if (route === 'watch-later') {
    renderWatchLaterView(viewport, navigate);
  } else if (route === 'playlists') {
    renderPlaylistsView(viewport, navigate);
  } else {
    renderHomeView(viewport, navigate);
  }

  window.scrollTo({ top: 0, behavior: 'instant' });
}

// Sidebar Navigation & Mobile Toggle
sidebarToggleBtn?.addEventListener('click', () => {
  if (window.innerWidth <= 900) {
    const opening = !appShell.classList.contains('mobile-sidebar-open');
    appShell.classList.toggle('mobile-sidebar-open', opening);
    if (sidebarBackdrop) sidebarBackdrop.hidden = !opening;
  } else {
    appShell.classList.toggle('sidebar-collapsed');
  }
});

sidebarBackdrop?.addEventListener('click', closeMobileSidebar);

document.querySelectorAll('.nav-item, .mobile-nav-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    if (btn.dataset.route === 'home') {
      store.setSearchQuery('');
      if (searchInput) searchInput.value = '';
    }
    navigate(btn.dataset.route);
  });
});

// Topbar Primary Actions
topbarUploadBtn?.addEventListener('click', () => navigate('studio', { tab: 'upload' }));
profileMenuBtn?.addEventListener('click', () => navigate('profile'));

// Global Search & Live Suggestions
function renderSuggestions(val) {
  const q = val.trim().toLowerCase();
  if (!q) {
    suggestionsBox.hidden = true;
    suggestionsBox.innerHTML = '';
    return;
  }

  const videoMatches = store.getAllVideos()
    .filter((v) => v.title.toLowerCase().includes(q) || v.category.toLowerCase().includes(q) || (v.tags || []).some((t) => t.toLowerCase().includes(q)))
    .slice(0, 4)
    .map((v) => ({ type: 'Video', label: v.title, meta: v.category, action: () => navigate(`watch/${v.id}`) }));

  const pathMatches = store.getLearningPaths()
    .filter((p) => p.title.toLowerCase().includes(q) || p.lessons.some((l) => l.title.toLowerCase().includes(q)))
    .slice(0, 2)
    .map((p) => ({ type: 'Learning Path', label: p.title, meta: 'ИСИTube Learn', action: () => { store.setActivePath(p.id); navigate('learn'); } }));

  const creatorMatches = CREATORS
    .filter((c) => c.name.toLowerCase().includes(q) || c.handle.toLowerCase().includes(q))
    .slice(0, 2)
    .map((c) => ({ type: 'Creator', label: c.name, meta: c.handle, action: () => navigate(`channel/${c.id}`) }));

  const items = [...videoMatches, ...pathMatches, ...creatorMatches];
  if (!items.length) {
    suggestionsBox.hidden = true;
    return;
  }

  suggestionsBox.innerHTML = items.map((item, idx) => `
    <button type="button" class="suggestion-item" role="option" data-sugg-idx="${idx}">
      <span>${escapeHtml(item.label)}</span>
      <span class="suggestion-meta">${escapeHtml(item.type)} &middot; ${escapeHtml(item.meta)}</span>
    </button>
  `).join('');

  suggestionsBox.hidden = false;
  suggestionsBox.querySelectorAll('[data-sugg-idx]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.suggIdx);
      suggestionsBox.hidden = true;
      items[idx]?.action();
    });
  });
}

searchInput?.addEventListener('input', (e) => {
  const val = e.target.value;
  if (searchClearBtn) searchClearBtn.hidden = !val;
  renderSuggestions(val);
});

searchClearBtn?.addEventListener('click', () => {
  searchInput.value = '';
  searchClearBtn.hidden = true;
  suggestionsBox.hidden = true;
  store.setSearchQuery('');
  if (parseHashRoute().route === 'home') renderRoute();
});

searchForm?.addEventListener('submit', (e) => {
  e.preventDefault();
  suggestionsBox.hidden = true;
  store.setSearchQuery(searchInput.value);
  navigate('home');
});

document.addEventListener('click', (e) => {
  if (!e.target.closest('.topbar-zone-search')) {
    if (suggestionsBox) suggestionsBox.hidden = true;
  }
  if (!e.target.closest('.popover-anchor')) {
    if (notifPopover) notifPopover.hidden = true;
  }
});

// Notifications Popover
function renderNotificationsPopover() {
  const list = store.state.notifications;
  notifPopover.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;padding:12px 16px;border-bottom:1px solid var(--border-subtle);">
      <strong style="font-size:0.92rem;">Notifications</strong>
      <button type="button" class="text-link-btn" id="notif-mark-read" style="font-size:0.78rem;">Mark all read</button>
    </div>
    <div style="max-height:340px;overflow-y:auto;">
      ${list.length ? list.map((n) => `
        <button type="button" class="suggestion-item" style="flex-direction:column;align-items:flex-start;gap:4px;background:${n.read ? 'transparent' : 'rgba(139,92,246,0.08)'};" data-notif-route="${escapeHtml(n.route)}">
          <div style="font-weight:700;font-size:0.86rem;">${escapeHtml(n.title)}</div>
          <div style="font-size:0.8rem;color:var(--text-secondary);">${escapeHtml(n.body)}</div>
        </button>
      `).join('') : `<div style="padding:20px;text-align:center;color:var(--text-muted);font-size:0.86rem;">You are all caught up.</div>`}
    </div>
  `;

  notifPopover.querySelector('#notif-mark-read')?.addEventListener('click', () => {
    store.markAllNotificationsRead();
    renderNotificationsPopover();
    updateChromeState(parseHashRoute().route);
  });

  notifPopover.querySelectorAll('[data-notif-route]').forEach((btn) => {
    btn.addEventListener('click', () => {
      store.markAllNotificationsRead();
      notifPopover.hidden = true;
      updateChromeState(parseHashRoute().route);
      navigate(btn.dataset.notifRoute);
    });
  });
}

notifBtn?.addEventListener('click', () => {
  const opening = notifPopover.hidden;
  if (opening) renderNotificationsPopover();
  notifPopover.hidden = !opening;
  notifBtn.setAttribute('aria-expanded', String(opening));
});

// Global Delegated Card & Link Actions
viewport.addEventListener('click', (e) => {
  const saveBtn = e.target.closest('[data-action="toggle-watch-later"]');
  if (saveBtn) {
    e.stopPropagation();
    const saved = store.toggleWatchLater(saveBtn.dataset.id);
    saveBtn.classList.toggle('saved', saved);
    showToast(saved ? 'Saved to Watch Later' : 'Removed from Watch Later');
    return;
  }

  const channelTarget = e.target.closest('[data-action="channel"]');
  if (channelTarget) {
    e.stopPropagation();
    navigate(`channel/${channelTarget.dataset.creatorId}`);
    return;
  }

  const watchTarget = e.target.closest('[data-action="watch"]');
  if (watchTarget) {
    navigate(`watch/${watchTarget.dataset.id}`);
  }
});

viewport.addEventListener('keydown', (e) => {
  if (e.key !== 'Enter' && e.key !== ' ') return;
  const target = e.target.closest('[data-action="watch"], [data-action="channel"]');
  if (target && target.tagName !== 'BUTTON') {
    e.preventDefault();
    target.click();
  }
});

// Modal Escape & Backdrop Dismiss
document.getElementById('modal-root')?.addEventListener('click', (e) => {
  if (e.target.id === 'modal-root') {
    e.target.hidden = true;
    document.getElementById('modal-dialog').innerHTML = '';
  }
});

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    const modal = document.getElementById('modal-root');
    if (modal && !modal.hidden) {
      modal.hidden = true;
      document.getElementById('modal-dialog').innerHTML = '';
    }
  }
});

// Store updates sync badge & streak
store.subscribe(() => {
  updateChromeState(parseHashRoute().route);
});

window.addEventListener('hashchange', renderRoute);

async function initApp() {
  await store.hydrateUploadedMedia().catch(() => {});
  renderRoute();
}

initApp();
