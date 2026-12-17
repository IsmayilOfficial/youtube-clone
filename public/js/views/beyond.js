import { BEYOND_TOPICS, CREATORS } from '../data.js';
import { store } from '../store.js';
import {
  escapeHtml,
  formatDuration,
  formatViews,
  getCreator,
  renderAvatarMarkup,
  renderThumbnailMarkup,
  renderVideoCard,
  showToast
} from '../components.js';

let currentBeyondVideoId = null;

export function renderBeyondView(container, navigate, queryParams = {}) {
  const allVideos = store.getAllVideos();
  const historyIds = new Set(store.state.watchHistory.map((h) => h.videoId));
  const emergingCreators = CREATORS.filter((c) => c.isEmerging);
  const emergingVideos = allVideos.filter((v) => v.isEmergingCreator);

  if (!currentBeyondVideoId || queryParams.surprise) {
    const fresh = allVideos.filter((v) => v.id !== currentBeyondVideoId && !historyIds.has(v.id));
    const pool = fresh.length ? fresh : allVideos.filter((v) => v.id !== currentBeyondVideoId);
    const chosen = pool[Math.floor(Math.random() * pool.length)] || allVideos[0];
    currentBeyondVideoId = chosen?.id;
  }

  const featured = store.getVideoById(currentBeyondVideoId) || allVideos[0];
  const featuredCreator = getCreator(featured.creatorId);

  container.innerHTML = `
    <div class="container-wide">
      <div class="section-header" style="margin-bottom:24px;">
        <div>
          <div style="font-size:0.82rem;color:var(--accent-violet);font-weight:600;margin-bottom:4px;">Break Out of Your Algorithm</div>
          <h1 style="font-size:1.85rem;">Discover Beyond</h1>
          <p class="section-subtitle">Explore unfamiliar disciplines, smaller independent creators, and serendipitous ideas.</p>
        </div>
        <button type="button" class="btn btn-primary btn-lg" id="beyond-surprise-btn">Surprise Me</button>
      </div>

      <!-- Featured Unexpected Pick -->
      <section class="surface-card" style="margin-bottom:32px;display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:24px;align-items:center;" id="beyond-featured-panel">
        <div class="video-thumb-wrap" style="border-radius:var(--radius-md);" data-action="watch" data-id="${escapeHtml(featured.id)}" role="button" tabindex="0">
          ${renderThumbnailMarkup(featured)}
          <div class="video-thumb-scrim"></div>
          <span class="video-duration">${formatDuration(featured.durationSec)}</span>
        </div>
        <div>
          <div style="font-size:0.8rem;color:var(--accent-blue);font-weight:600;margin-bottom:6px;">
            Unexpected Recommendation &middot; ${escapeHtml(featured.category)}
          </div>
          <h2 style="font-size:1.45rem;margin-bottom:10px;">${escapeHtml(featured.title)}</h2>
          <p style="font-size:0.92rem;color:var(--text-secondary);margin-bottom:16px;">${escapeHtml(featured.description)}</p>
          <div style="display:flex;align-items:center;gap:10px;margin-bottom:18px;">
            <div class="creator-avatar-sm" data-action="channel" data-creator-id="${escapeHtml(featuredCreator.id)}" role="button" tabindex="0">
              ${renderAvatarMarkup(featuredCreator)}
            </div>
            <div style="font-size:0.86rem;">
              <strong>${escapeHtml(featuredCreator.name)}</strong>
              <span style="color:var(--text-muted);"> &middot; ${formatViews(featured.views)} views</span>
            </div>
          </div>
          <div style="display:flex;gap:10px;flex-wrap:wrap;">
            <button type="button" class="btn btn-primary" data-action="watch" data-id="${escapeHtml(featured.id)}">Watch Now</button>
            <button type="button" class="btn btn-secondary" id="beyond-next-surprise">Another Topic</button>
          </div>
        </div>
      </section>

      <!-- Topic-Based Discovery -->
      <section class="section-block">
        <div class="section-header">
          <div>
            <h2 class="section-title">Explore a New Topic</h2>
            <p class="section-subtitle">Curated doorways into disciplines outside your recent watch history.</p>
          </div>
        </div>
        <div class="grid-4col">
          ${BEYOND_TOPICS.map((t) => `
            <div class="surface-card surface-card-interactive" style="display:flex;flex-direction:column;justify-content:space-between;gap:12px;">
              <div>
                <h3 style="font-size:1.02rem;margin-bottom:6px;">${escapeHtml(t.title)}</h3>
                <p style="font-size:0.84rem;color:var(--text-secondary);">${escapeHtml(t.teaser)}</p>
              </div>
              <button type="button" class="btn btn-secondary btn-sm" data-action="watch" data-id="${escapeHtml(t.videoId)}">Explore Topic</button>
            </div>
          `).join('')}
        </div>
      </section>

      <!-- Emerging & Smaller Creators -->
      <section class="section-block">
        <div class="section-header">
          <div>
            <h2 class="section-title">Voices From Smaller Creators</h2>
            <p class="section-subtitle">Original craftsmanship from independent studios under 15K subscribers.</p>
          </div>
        </div>
        <div class="grid-3col" style="margin-bottom:20px;">
          ${emergingCreators.map((c) => {
            const isSub = store.state.subscriptions.includes(c.id);
            return `
              <div class="surface-card" style="display:flex;align-items:center;justify-content:space-between;gap:12px;">
                <div style="display:flex;align-items:center;gap:12px;min-width:0;">
                  <div class="creator-avatar-sm" data-action="channel" data-creator-id="${escapeHtml(c.id)}" role="button" tabindex="0">
                    ${renderAvatarMarkup(c)}
                  </div>
                  <div style="min-width:0;">
                    <div style="font-weight:700;font-size:0.92rem;cursor:pointer;" data-action="channel" data-creator-id="${escapeHtml(c.id)}">${escapeHtml(c.name)}</div>
                    <div style="font-size:0.78rem;color:var(--text-muted);" class="tabular-nums">${formatViews(c.subscribers)} subscribers</div>
                  </div>
                </div>
                <button type="button" class="btn ${isSub ? 'btn-active-accent' : 'btn-secondary'} btn-sm" data-beyond-sub="${escapeHtml(c.id)}">
                  ${isSub ? 'Subscribed' : 'Subscribe'}
                </button>
              </div>
            `;
          }).join('')}
        </div>
        <div class="video-grid">
          ${emergingVideos.slice(0, 4).map((v) => renderVideoCard(v)).join('')}
        </div>
      </section>

      <!-- Trending Discussions -->
      <section class="section-block">
        <div class="section-header">
          <div>
            <h2 class="section-title">Trending Discussions</h2>
            <p class="section-subtitle">Cross-disciplinary conversations happening across ИСИTube.</p>
          </div>
        </div>
        <div class="split-2col">
          ${store.state.discussions.map((d) => `
            <div class="surface-card">
              <div style="font-size:0.78rem;color:var(--text-muted);margin-bottom:4px;">Started by ${escapeHtml(d.author)}</div>
              <h3 style="font-size:1.05rem;margin-bottom:12px;">${escapeHtml(d.topic)}</h3>
              <div style="display:flex;flex-direction:column;gap:8px;margin-bottom:14px;">
                ${d.replies.map((r) => `
                  <div style="padding:10px;border-radius:var(--radius-sm);background:var(--bg-elevated);font-size:0.85rem;">
                    <span style="font-weight:700;">${escapeHtml(r.author)}</span>
                    <span style="color:var(--text-muted);margin-left:6px;">${escapeHtml(r.time)}</span>
                    <div style="color:var(--text-secondary);margin-top:2px;">${escapeHtml(r.text)}</div>
                  </div>
                `).join('')}
              </div>
              <form class="beyond-disc-form" data-disc-id="${escapeHtml(d.id)}" style="display:flex;gap:8px;">
                <input class="input" type="text" placeholder="Add your perspective..." required />
                <button type="submit" class="btn btn-secondary btn-sm">Reply</button>
              </form>
            </div>
          `).join('')}
        </div>
      </section>
    </div>
  `;

  // Responsive adjustment for featured panel on smaller viewports
  if (window.innerWidth <= 900) {
    const fp = container.querySelector('#beyond-featured-panel');
    if (fp) fp.style.gridTemplateColumns = '1fr';
  }

  const pickSurprise = () => {
    const candidates = allVideos.filter((v) => v.id !== currentBeyondVideoId);
    const next = candidates[Math.floor(Math.random() * candidates.length)] || allVideos[0];
    currentBeyondVideoId = next.id;
    showToast(`Surprise pick: ${next.title}`);
    renderBeyondView(container, navigate);
  };

  container.querySelector('#beyond-surprise-btn')?.addEventListener('click', pickSurprise);
  container.querySelector('#beyond-next-surprise')?.addEventListener('click', pickSurprise);

  container.querySelectorAll('[data-beyond-sub]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const subbed = store.toggleSubscribe(btn.dataset.beyondSub);
      showToast(subbed ? 'Subscribed' : 'Unsubscribed');
      renderBeyondView(container, navigate);
    });
  });

  container.querySelectorAll('.beyond-disc-form').forEach((form) => {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const input = form.querySelector('input');
      store.addDiscussionReply(form.dataset.discId, input.value);
      showToast('Perspective added to discussion');
      renderBeyondView(container, navigate);
    });
  });
}
