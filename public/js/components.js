import { CREATORS } from './data.js';
import { store } from './store.js';

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function formatDuration(seconds) {
  const s = Math.max(0, Math.floor(seconds || 0));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${String(rem).padStart(2, '0')}`;
}

export function formatViews(n) {
  const num = Number(n || 0);
  if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
  if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
  return String(num);
}

export function formatRelativeDays(days) {
  if (days === 0) return 'Today';
  if (days === 1) return '1 day ago';
  if (days < 7) return `${days} days ago`;
  if (days < 30) {
    const w = Math.floor(days / 7);
    return w === 1 ? '1 week ago' : `${w} weeks ago`;
  }
  const m = Math.floor(days / 30);
  return m === 1 ? '1 month ago' : `${m} months ago`;
}

export function getCreator(creatorId) {
  if (creatorId === 'self') {
    const u = store.state.user;
    return {
      id: 'self',
      name: u.name,
      handle: u.handle,
      role: 'Channel Creator',
      bio: u.bio,
      subscribers: 1240,
      avatarUrl: u.avatarUrl,
      accent: u.accentColor || '#8B5CF6',
      isEmerging: true
    };
  }
  return CREATORS.find((c) => c.id === creatorId) || CREATORS[0];
}

export function renderAvatarMarkup(creator) {
  if (creator.avatarUrl) {
    return `<img src="${escapeHtml(creator.avatarUrl)}" alt="${escapeHtml(creator.name)}" referrerpolicy="no-referrer" />`;
  }
  const initials = creator.name
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
  const accent = creator.accent || '#8B5CF6';
  return `
    <svg viewBox="0 0 40 40" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${escapeHtml(creator.name)}">
      <defs>
        <linearGradient id="av-${escapeHtml(creator.id)}" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="${escapeHtml(accent)}" stop-opacity="0.9" />
          <stop offset="100%" stop-color="#1E293B" />
        </linearGradient>
      </defs>
      <rect width="40" height="40" fill="url(#av-${escapeHtml(creator.id)})" />
      <text x="20" y="24.5" text-anchor="middle" fill="#F8FAFC" font-family="Plus Jakarta Sans, sans-serif" font-weight="700" font-size="14">${escapeHtml(initials)}</text>
    </svg>
  `;
}

export function renderArtworkSvg(theme = 'architecture', title = '') {
  const uid = Math.abs(Array.from(title + theme).reduce((a, c) => ((a << 5) - a + c.charCodeAt(0)) | 0, 0));
  const pal = {
    architecture: ['#8B5CF6', '#38BDF8'],
    code: ['#6366F1', '#38BDF8'],
    synth: ['#A855F7', '#0EA5E9'],
    cosmos: ['#38BDF8', '#818CF8'],
    craft: ['#8B5CF6', '#94A3B8'],
    systems: ['#38BDF8', '#8B5CF6'],
    wave: ['#C084FC', '#38BDF8']
  }[theme] || ['#8B5CF6', '#38BDF8'];

  let shapes = '';
  if (theme === 'cosmos') {
    shapes = `
      <circle cx="240" cy="135" r="78" fill="none" stroke="${pal[0]}" stroke-opacity="0.35" stroke-width="1.2" />
      <ellipse cx="240" cy="135" rx="145" ry="48" fill="none" stroke="${pal[1]}" stroke-opacity="0.45" stroke-width="1.4" transform="rotate(-14 240 135)" />
      <circle cx="240" cy="135" r="18" fill="${pal[0]}" fill-opacity="0.85" />
      <circle cx="355" cy="108" r="6" fill="${pal[1]}" />
    `;
  } else if (theme === 'synth' || theme === 'wave') {
    shapes = `
      <path d="M 30 140 Q 95 45, 160 140 T 290 140 T 420 140 T 460 140" fill="none" stroke="url(#g-${uid})" stroke-width="3" />
      <path d="M 30 140 Q 105 215, 180 140 T 330 140 T 460 140" fill="none" stroke="${pal[1]}" stroke-opacity="0.45" stroke-width="1.8" />
    `;
  } else if (theme === 'code' || theme === 'systems') {
    shapes = `
      <rect x="64" y="48" width="150" height="82" rx="10" fill="#161A26" stroke="${pal[0]}" stroke-opacity="0.5" />
      <rect x="240" y="96" width="176" height="96" rx="10" fill="#141824" stroke="${pal[1]}" stroke-opacity="0.55" />
      <line x1="214" y1="88" x2="240" y2="140" stroke="url(#g-${uid})" stroke-width="2" />
      <rect x="82" y="68" width="90" height="8" rx="4" fill="${pal[0]}" fill-opacity="0.7" />
      <rect x="82" y="86" width="114" height="6" rx="3" fill="#475569" />
      <rect x="260" y="120" width="118" height="8" rx="4" fill="${pal[1]}" fill-opacity="0.75" />
      <rect x="260" y="140" width="132" height="6" rx="3" fill="#475569" />
    `;
  } else {
    shapes = `
      <polygon points="240,42 340,95 240,148 140,95" fill="rgba(139,92,246,0.16)" stroke="${pal[0]}" stroke-width="1.5" />
      <polygon points="240,84 340,137 240,190 140,137" fill="rgba(56,189,248,0.12)" stroke="${pal[1]}" stroke-width="1.5" />
      <polygon points="240,126 340,179 240,232 140,179" fill="rgba(255,255,255,0.04)" stroke="rgba(255,255,255,0.18)" stroke-width="1.2" />
    `;
  }

  return `
    <svg viewBox="0 0 480 270" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <linearGradient id="bg-${uid}" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stop-color="#141724" />
          <stop offset="100%" stop-color="#0B0C12" />
        </linearGradient>
        <linearGradient id="g-${uid}" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stop-color="${pal[0]}" />
          <stop offset="100%" stop-color="${pal[1]}" />
        </linearGradient>
      </defs>
      <rect width="480" height="270" fill="url(#bg-${uid})" />
      <g opacity="0.22" stroke="rgba(255,255,255,0.12)" stroke-width="0.6">
        <line x1="0" y1="90" x2="480" y2="90" />
        <line x1="0" y1="180" x2="480" y2="180" />
        <line x1="160" y1="0" x2="160" y2="270" />
        <line x1="320" y1="0" x2="320" y2="270" />
      </g>
      ${shapes}
    </svg>
  `;
}

export function renderThumbnailMarkup(video) {
  if (video.thumbnailUrl) {
    return `<img src="${escapeHtml(video.thumbnailUrl)}" alt="${escapeHtml(video.title)}" referrerpolicy="no-referrer" loading="lazy" />`;
  }
  return renderArtworkSvg(video.visualTheme, video.title);
}

export function renderVideoCard(video, { showProgress = false, progressSec = 0 } = {}) {
  const creator = getCreator(video.creatorId);
  const isSaved = store.state.watchLater.includes(video.id);
  const hasProgress = showProgress && Number(progressSec) > 0;
  const progressPct = hasProgress && video.durationSec > 0
    ? Math.max(4, Math.min(100, Math.round((progressSec / video.durationSec) * 100)))
    : 0;

  return `
    <article class="video-card" data-video-id="${escapeHtml(video.id)}">
      <div class="video-thumb-wrap" data-action="watch" data-id="${escapeHtml(video.id)}" role="button" tabindex="0" aria-label="Watch ${escapeHtml(video.title)}">
        ${renderThumbnailMarkup(video)}
        <div class="video-thumb-scrim"></div>
        <button
          class="video-quick-save ${isSaved ? 'saved' : ''}"
          type="button"
          data-action="toggle-watch-later"
          data-id="${escapeHtml(video.id)}"
          aria-label="${isSaved ? 'Remove from Watch Later' : 'Save to Watch Later'}"
          title="${isSaved ? 'Saved in Watch Later' : 'Save to Watch Later'}"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="${isSaved ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2">
            <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
          </svg>
        </button>
        <span class="video-duration">${formatDuration(video.durationSec)}</span>
        ${hasProgress ? `
          <div class="progress-track" style="position:absolute;left:0;right:0;bottom:0;height:4px;border-radius:0;background:rgba(255,255,255,0.18);z-index:2;" aria-label="Watched ${progressPct}%">
            <div class="progress-fill" style="width:${progressPct}%"></div>
          </div>
        ` : ''}
      </div>
      <div class="video-card-body">
        <div class="creator-avatar-sm" data-action="channel" data-creator-id="${escapeHtml(creator.id)}" role="button" tabindex="0" aria-label="Open ${escapeHtml(creator.name)} channel">
          ${renderAvatarMarkup(creator)}
        </div>
        <div class="video-card-info">
          <div class="video-card-title" data-action="watch" data-id="${escapeHtml(video.id)}" role="button" tabindex="0">${escapeHtml(video.title)}</div>
          <div class="video-card-meta">
            <span class="creator-inline-link" data-action="channel" data-creator-id="${escapeHtml(creator.id)}" role="button" tabindex="0">${escapeHtml(creator.name)}</span>
            <span aria-hidden="true">&middot;</span>
            <span class="tabular-nums">${formatViews(video.views)} views</span>
            <span aria-hidden="true">&middot;</span>
            <span>${formatRelativeDays(video.uploadedDaysAgo)}</span>
            ${hasProgress ? `<span aria-hidden="true">&middot;</span><span class="mono" style="color:var(--accent-blue);font-size:0.76rem;">Resume ${formatDuration(progressSec)}</span>` : ''}
          </div>
        </div>
      </div>
    </article>
  `;
}

export function showToast(message) {
  const root = document.getElementById('toast-root');
  if (!root) return;
  const el = document.createElement('div');
  el.className = 'toast-item';
  el.innerHTML = `
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#38BDF8" stroke-width="2.2"><polyline points="20 6 9 17 4 12"/></svg>
    <span>${escapeHtml(message)}</span>
  `;
  root.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(6px)';
    setTimeout(() => el.remove(), 200);
  }, 3000);
}

export function openModal({ title, bodyHtml, onMount }) {
  const backdrop = document.getElementById('modal-root');
  const dialog = document.getElementById('modal-dialog');
  if (!backdrop || !dialog) return;

  dialog.innerHTML = `
    <div class="modal-header">
      <h2 id="modal-title" style="font-size:1.2rem;">${escapeHtml(title)}</h2>
      <button type="button" class="icon-btn" id="modal-close-btn" aria-label="Close dialog">&times;</button>
    </div>
    <div class="modal-body">${bodyHtml}</div>
  `;

  backdrop.hidden = false;
  const closeBtn = dialog.querySelector('#modal-close-btn');
  closeBtn?.addEventListener('click', closeModal);
  if (onMount) onMount(dialog, closeModal);
}

export function closeModal() {
  const backdrop = document.getElementById('modal-root');
  const dialog = document.getElementById('modal-dialog');
  if (!backdrop || !dialog) return;
  backdrop.hidden = true;
  dialog.innerHTML = '';
}
