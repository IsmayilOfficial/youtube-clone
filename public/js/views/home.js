import { HERO_STAGE_IMAGE, CATEGORIES, CREATORS } from '../data.js';
import { store } from '../store.js';
import {
  escapeHtml,
  formatDuration,
  formatViews,
  renderAvatarMarkup,
  renderVideoCard,
  showToast
} from '../components.js';

export function renderHomeView(container, navigate) {
  const allVideos = store.getAllVideos();
  const { activeCategory, searchQuery } = store.state.ui;
  const query = (searchQuery || '').trim().toLowerCase();

  const studyHits = query
    ? store.searchStudyIndex(query)
    : { notes: [], bookmarks: [], chapters: [], matchedVideoIds: new Set() };

  // Filter videos by search, category, and matching study notes/bookmarks/chapters
  const filteredVideos = allVideos.filter((v) => {
    const matchesCat = activeCategory === 'All' || v.category === activeCategory;
    if (!matchesCat) return false;
    if (!query) return true;
    const creatorName = (CREATORS.find((c) => c.id === v.creatorId)?.name || store.state.user.name).toLowerCase();
    return (
      v.title.toLowerCase().includes(query) ||
      v.description.toLowerCase().includes(query) ||
      v.category.toLowerCase().includes(query) ||
      creatorName.includes(query) ||
      (v.tags || []).some((t) => t.toLowerCase().includes(query)) ||
      studyHits.matchedVideoIds.has(v.id)
    );
  });

  // Active Learning Path progress
  const paths = store.getLearningPaths();
  const activePath = paths.find((p) => p.id === store.state.learn.activePathId) || paths[0];
  const completedSet = new Set(store.state.learn.completedLessons);
  const completedCount = activePath.lessons.filter((l) => completedSet.has(l.id)).length;
  const pct = Math.round((completedCount / activePath.lessons.length) * 100);
  const nextLesson = activePath.lessons.find((l) => !completedSet.has(l.id)) || activePath.lessons[0];

  // Discover Beyond spotlight (pick one outside recent watch history)
  const historyIds = new Set(store.state.watchHistory.map((h) => h.videoId));
  const beyondPool = allVideos.filter((v) => !historyIds.has(v.id));
  const beyondPick = beyondPool[0] || allVideos[0];

  // Recently uploaded vs recommended
  const recentVideos = [...allVideos].sort((a, b) => a.uploadedDaysAgo - b.uploadedDaysAgo).slice(0, 4);
  const activeMissions = store.getMissions().filter((m) => m.status === 'Active');
  const renderHomeCard = (video) => {
    const progressSec = store.getWatchProgress(video.id);
    return renderVideoCard(video, { showProgress: progressSec > 0, progressSec });
  };

  container.innerHTML = `
    <div class="container-wide">
      ${query ? `
        <section class="section-block">
          <div class="section-header">
            <div>
              <h1 class="section-title">Search Results for "${escapeHtml(searchQuery)}"</h1>
              <p class="section-subtitle tabular-nums">${filteredVideos.length} ${filteredVideos.length === 1 ? 'video' : 'videos'} matched across ИСИTube</p>
            </div>
            <button type="button" class="btn btn-secondary btn-sm" id="home-clear-search">Clear Search</button>
          </div>
          ${filteredVideos.length
            ? `<div class="video-grid">${filteredVideos.map(renderHomeCard).join('')}</div>`
            : `<div class="empty-state">
                <h3>No matching videos found</h3>
                <p>Try searching for another skill, creator, or click Surprise Me to explore something unexpected.</p>
                <button type="button" class="btn btn-primary" id="home-empty-reset">Reset Filters</button>
              </div>`
          }
          ${(studyHits.notes.length || studyHits.bookmarks.length || studyHits.chapters.length) ? `
            <div class="surface-card" id="home-study-matches" style="margin-top:24px;">
              <h2 style="font-size:1.05rem;margin-bottom:4px;">Matching Notes, Bookmarks &amp; Chapters</h2>
              <p style="font-size:0.84rem;color:var(--text-secondary);margin-bottom:14px;">
                Jump straight to the matching moment inside a video.
              </p>
              <div style="display:flex;flex-direction:column;gap:8px;">
                ${[
                  ...studyHits.notes.map((m) => ({ ...m, tag: 'Note', color: 'var(--accent-blue)' })),
                  ...studyHits.bookmarks.map((m) => ({ ...m, tag: 'Bookmark', color: 'var(--accent-violet)' })),
                  ...studyHits.chapters.map((m) => ({ ...m, tag: 'Chapter', color: 'var(--status-success)' }))
                ].slice(0, 12).map((m) => `
                  <div style="padding:10px 12px;border-radius:var(--radius-sm);background:var(--bg-elevated);border:1px solid var(--border-subtle);display:flex;justify-content:space-between;align-items:center;gap:12px;">
                    <div style="min-width:0;">
                      <div style="font-size:0.78rem;color:var(--text-muted);">
                        <span class="mono" style="color:${m.color};font-weight:700;text-transform:uppercase;">${escapeHtml(m.tag)}</span>
                        &middot; ${escapeHtml(m.videoTitle)}
                      </div>
                      <div style="font-size:0.88rem;font-weight:600;">${escapeHtml(m.title)}</div>
                    </div>
                    <button type="button" class="text-link-btn mono" style="flex-shrink:0;" data-jump-study="${escapeHtml(m.videoId)}" data-time="${m.timeSec}">
                      Play @ ${formatDuration(m.timeSec)}
                    </button>
                  </div>
                `).join('')}
              </div>
            </div>
          ` : ''}
        </section>
      ` : `
        <!-- Welcome Hero Section -->
        <section class="hero-stage" aria-label="Welcome to ИСИTube">
          <div class="hero-content">
            <div class="hero-kicker">ИСИTube Platform</div>
            <h1 class="hero-headline">Discover More. Learn More. Create More.</h1>
            <p class="hero-copy">
              An intentional space for structured video learning, serendipitous discovery, live co-watching rooms, and personal memory capsules.
            </p>
            <div class="hero-actions">
              <button type="button" class="btn btn-primary btn-lg" id="hero-learn-btn">Continue Learning</button>
              <button type="button" class="btn btn-secondary btn-lg" id="hero-surprise-btn">Surprise Me</button>
            </div>
          </div>
          <div class="hero-bg-media">
            <img src="${HERO_STAGE_IMAGE}" alt="ИСИTube creative studio environment" referrerpolicy="no-referrer" />
            <div class="hero-bg-scrim"></div>
          </div>
        </section>

        <!-- Continue Learning & Discover Beyond Highlights -->
        <section class="section-block split-2col">
          <div class="surface-card surface-card-interactive">
            <div class="section-header" style="margin-bottom:12px;">
              <div>
                <div style="font-size:0.8rem;color:var(--accent-blue);font-weight:600;">ИСИTube Learn</div>
                <h2 style="font-size:1.15rem;margin-top:2px;">${escapeHtml(activePath.title)}</h2>
              </div>
              <button type="button" class="text-link-btn" id="home-goto-learn">Open Path</button>
            </div>
            <div style="display:flex;justify-content:space-between;font-size:0.84rem;color:var(--text-secondary);margin-bottom:8px;">
              <span>Next: ${escapeHtml(nextLesson.step)}. ${escapeHtml(nextLesson.title)}</span>
              <span class="mono">${completedCount}/${activePath.lessons.length} (${pct}%)</span>
            </div>
            <div class="progress-track" style="margin-bottom:16px;">
              <div class="progress-fill" style="width:${pct}%"></div>
            </div>
            <button type="button" class="btn btn-secondary btn-sm" id="home-resume-lesson" data-video-id="${escapeHtml(nextLesson.videoId)}">
              Watch Next Lesson
            </button>
          </div>

          <div class="surface-card surface-card-interactive">
            <div class="section-header" style="margin-bottom:12px;">
              <div>
                <div style="font-size:0.8rem;color:var(--accent-violet);font-weight:600;">Discover Beyond</div>
                <h2 style="font-size:1.15rem;margin-top:2px;" id="beyond-spotlight-title">${escapeHtml(beyondPick.title)}</h2>
              </div>
              <button type="button" class="text-link-btn" id="home-goto-beyond">Explore Beyond</button>
            </div>
            <p style="font-size:0.88rem;color:var(--text-secondary);margin-bottom:16px;" id="beyond-spotlight-desc">
              ${escapeHtml(beyondPick.description)}
            </p>
            <div style="display:flex;gap:10px;flex-wrap:wrap;">
              <button type="button" class="btn btn-secondary btn-sm" id="home-watch-beyond" data-video-id="${escapeHtml(beyondPick.id)}">Watch Pick</button>
              <button type="button" class="btn btn-ghost btn-sm" id="home-shuffle-beyond">Surprise Me</button>
            </div>
          </div>
        </section>

        <!-- Categories & Recommended Feed -->
        <section class="section-block">
          <div class="section-header">
            <div>
              <h2 class="section-title">Recommended for Curiosity</h2>
              <p class="section-subtitle">Explore curated videos across engineering, science, sound, and craft.</p>
            </div>
          </div>
          <div class="filter-bar" role="tablist" aria-label="Video categories">
            ${CATEGORIES.map((cat) => `
              <button
                type="button"
                role="tab"
                aria-selected="${activeCategory === cat}"
                class="filter-tab ${activeCategory === cat ? 'active' : ''}"
                data-category="${escapeHtml(cat)}"
              >${escapeHtml(cat)}</button>
            `).join('')}
          </div>
          ${filteredVideos.length
            ? `<div class="video-grid">${filteredVideos.map(renderHomeCard).join('')}</div>`
            : `<div class="empty-state">
                <h3>No videos in "${escapeHtml(activeCategory)}" yet</h3>
                <p>Switch back to All categories or upload your own video in Creator Studio.</p>
                <button type="button" class="btn btn-secondary" id="home-reset-cat">Show All Videos</button>
              </div>`
          }
        </section>

        <!-- Trending Creator Missions -->
        <section class="section-block">
          <div class="section-header">
            <div>
              <h2 class="section-title">Trending Creator Missions</h2>
              <p class="section-subtitle">Weekly community prompts — create, share, and vote on entries.</p>
            </div>
            <button type="button" class="text-link-btn" id="home-goto-missions">All Missions</button>
          </div>
          <div class="split-2col">
            ${activeMissions.map((m) => `
              <div class="surface-card surface-card-interactive" style="display:flex;flex-direction:column;justify-content:space-between;gap:14px;">
                <div>
                  <div style="font-size:0.8rem;color:var(--text-muted);margin-bottom:4px;">${escapeHtml(m.deadline)}</div>
                  <h3 style="font-size:1.08rem;margin-bottom:6px;">${escapeHtml(m.title)}</h3>
                  <p style="font-size:0.88rem;color:var(--text-secondary);">${escapeHtml(m.prompt)}</p>
                </div>
                <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;">
                  <span style="font-size:0.82rem;color:var(--text-muted);" class="tabular-nums">${m.submissions.length} submissions</span>
                  <button type="button" class="btn btn-secondary btn-sm" data-goto-mission="${escapeHtml(m.id)}">View Challenge</button>
                </div>
              </div>
            `).join('')}
          </div>
        </section>

        <!-- Popular Creators -->
        <section class="section-block">
          <div class="section-header">
            <div>
              <h2 class="section-title">Popular & Emerging Creators</h2>
              <p class="section-subtitle">Independent educators, designers, and experimental technologists.</p>
            </div>
          </div>
          <div class="grid-3col">
            ${CREATORS.map((c) => {
              const isSub = store.state.subscriptions.includes(c.id);
              return `
                <div class="surface-card surface-card-interactive" style="display:flex;flex-direction:column;justify-content:space-between;gap:14px;">
                  <div style="display:flex;align-items:center;gap:12px;">
                    <div class="creator-avatar-sm" style="width:46px;height:46px;" data-action="channel" data-creator-id="${escapeHtml(c.id)}" role="button" tabindex="0">
                      ${renderAvatarMarkup(c)}
                    </div>
                    <div style="min-width:0;">
                      <div style="font-weight:700;font-size:0.96rem;cursor:pointer;" data-action="channel" data-creator-id="${escapeHtml(c.id)}">${escapeHtml(c.name)}</div>
                      <div style="font-size:0.8rem;color:var(--text-muted);">${escapeHtml(c.handle)} &middot; <span class="tabular-nums">${formatViews(c.subscribers)} subscribers</span></div>
                    </div>
                  </div>
                  <p style="font-size:0.86rem;color:var(--text-secondary);">${escapeHtml(c.bio)}</p>
                  <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;">
                    <button type="button" class="btn btn-ghost btn-sm" data-action="channel" data-creator-id="${escapeHtml(c.id)}">Channel</button>
                    <button type="button" class="btn ${isSub ? 'btn-active-accent' : 'btn-secondary'} btn-sm" data-action="subscribe-creator" data-creator-id="${escapeHtml(c.id)}">
                      ${isSub ? 'Subscribed' : 'Subscribe'}
                    </button>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        </section>

        <!-- Recently Uploaded -->
        <section class="section-block">
          <div class="section-header">
            <div>
              <h2 class="section-title">Recently Uploaded</h2>
              <p class="section-subtitle">Fresh releases and Studio creations.</p>
            </div>
          </div>
          <div class="video-grid">
            ${recentVideos.map(renderHomeCard).join('')}
          </div>
        </section>
      `}
    </div>
  `;

  // Event Handlers
  container.querySelector('#hero-learn-btn')?.addEventListener('click', () => navigate('learn'));
  container.querySelector('#hero-surprise-btn')?.addEventListener('click', () => navigate('beyond', { surprise: true }));
  container.querySelector('#home-goto-learn')?.addEventListener('click', () => navigate('learn'));
  container.querySelector('#home-goto-beyond')?.addEventListener('click', () => navigate('beyond'));
  container.querySelector('#home-goto-missions')?.addEventListener('click', () => navigate('missions'));

  container.querySelector('#home-resume-lesson')?.addEventListener('click', (e) => {
    navigate(`watch/${e.currentTarget.dataset.videoId}`);
  });

  container.querySelector('#home-watch-beyond')?.addEventListener('click', (e) => {
    navigate(`watch/${e.currentTarget.dataset.videoId}`);
  });

  container.querySelector('#home-shuffle-beyond')?.addEventListener('click', () => {
    const watchBtn = container.querySelector('#home-watch-beyond');
    const titleEl = container.querySelector('#beyond-spotlight-title');
    const descEl = container.querySelector('#beyond-spotlight-desc');
    const currentId = watchBtn?.dataset.videoId;
    const candidates = allVideos.filter((v) => v.id !== currentId);
    const pick = candidates[Math.floor(Math.random() * candidates.length)] || allVideos[0];
    if (pick && watchBtn && titleEl && descEl) {
      watchBtn.dataset.videoId = pick.id;
      titleEl.textContent = pick.title;
      descEl.textContent = pick.description;
      showToast(`Discovered: ${pick.title}`);
    }
  });

  container.querySelectorAll('.filter-tab').forEach((tab) => {
    tab.addEventListener('click', () => {
      store.setActiveCategory(tab.dataset.category);
      renderHomeView(container, navigate);
    });
  });

  container.querySelectorAll('[data-jump-study]').forEach((btn) => {
    btn.addEventListener('click', () => {
      navigate(`watch/${btn.dataset.jumpStudy}`, { t: btn.dataset.time });
    });
  });

  container.querySelector('#home-clear-search')?.addEventListener('click', () => {
    store.setSearchQuery('');
    const input = document.getElementById('global-search-input');
    if (input) input.value = '';
    renderHomeView(container, navigate);
  });

  container.querySelector('#home-empty-reset')?.addEventListener('click', () => {
    store.setSearchQuery('');
    store.setActiveCategory('All');
    const input = document.getElementById('global-search-input');
    if (input) input.value = '';
    renderHomeView(container, navigate);
  });

  container.querySelector('#home-reset-cat')?.addEventListener('click', () => {
    store.setActiveCategory('All');
    renderHomeView(container, navigate);
  });

  container.querySelectorAll('[data-goto-mission]').forEach((btn) => {
    btn.addEventListener('click', () => navigate('missions'));
  });

  container.querySelectorAll('[data-action="subscribe-creator"]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const cid = btn.dataset.creatorId;
      const nowSub = store.toggleSubscribe(cid);
      showToast(nowSub ? 'Subscribed to creator' : 'Unsubscribed');
      renderHomeView(container, navigate);
    });
  });
}
