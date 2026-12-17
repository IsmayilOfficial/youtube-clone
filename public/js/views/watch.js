import { store } from '../store.js';
import { createVideoPlayer } from '../player.js';
import {
  escapeHtml,
  formatDuration,
  formatViews,
  formatRelativeDays,
  getCreator,
  renderAvatarMarkup,
  renderThumbnailMarkup,
  openModal,
  showToast
} from '../components.js';

let activePlayer = null;
let keyHandler = null;
let pageLeaveHandler = null;
let visibilityHandler = null;
let flushProgressFn = null;
let autoplayTimer = null;
let pendingAutoplayVideoId = null;

function clearAutoplayTimer() {
  if (autoplayTimer) {
    clearInterval(autoplayTimer);
    autoplayTimer = null;
  }
}

export function cleanupWatchView() {
  clearAutoplayTimer();

  if (flushProgressFn && activePlayer) {
    flushProgressFn(activePlayer.getCurrentTime(), true);
  }
  flushProgressFn = null;

  if (activePlayer) {
    activePlayer.destroy();
    activePlayer = null;
  }
  if (keyHandler) {
    window.removeEventListener('keydown', keyHandler);
    keyHandler = null;
  }
  if (pageLeaveHandler) {
    window.removeEventListener('pagehide', pageLeaveHandler);
    window.removeEventListener('beforeunload', pageLeaveHandler);
    pageLeaveHandler = null;
  }
  if (visibilityHandler) {
    document.removeEventListener('visibilitychange', visibilityHandler);
    visibilityHandler = null;
  }
  document.getElementById('app-shell')?.classList.remove('distraction-free');
}

function parseTimestampInput(value, maxSec) {
  const raw = String(value || '').trim();
  if (!raw) return 0;
  if (/^\d+:\d{1,2}$/.test(raw)) {
    const [m, s] = raw.split(':').map(Number);
    return Math.max(0, Math.min(maxSec, m * 60 + s));
  }
  const num = Number(raw);
  if (Number.isFinite(num)) {
    return Math.max(0, Math.min(maxSec, Math.floor(num)));
  }
  return 0;
}

export function renderWatchView(container, videoId, navigate, queryParams = {}) {
  cleanupWatchView();

  const shouldAutoPlay =
    pendingAutoplayVideoId === videoId || queryParams.autoplay === '1';
  pendingAutoplayVideoId = null;

  const video = store.getVideoById(videoId);
  if (!video) {
    container.innerHTML = `
      <div class="container-wide">
        <div class="empty-state">
          <h3>Video not found</h3>
          <p>This video may have been removed or the link is incorrect.</p>
          <button type="button" class="btn btn-primary" id="watch-back-home">Return to Home</button>
        </div>
      </div>
    `;
    container.querySelector('#watch-back-home')?.addEventListener('click', () => navigate('home'));
    return;
  }

  const hasExplicitTime =
    queryParams.t !== undefined &&
    queryParams.t !== '' &&
    Number.isFinite(Number(queryParams.t));
  const savedSec = store.getWatchProgress(video.id);
  const startSec = hasExplicitTime ? Math.max(0, Number(queryParams.t)) : savedSec;

  // Preserve saved progress when opening without ?t=
  store.recordHistory(video.id, hasExplicitTime ? startSec : undefined);

  const creator = getCreator(video.creatorId);
  const allVideos = store.getAllVideos();
  const currentIdx = allVideos.findIndex((v) => v.id === video.id);
  const orderedQueue = currentIdx >= 0
    ? [...allVideos.slice(currentIdx + 1), ...allVideos.slice(0, currentIdx)]
    : allVideos.filter((v) => v.id !== video.id);
  const related = orderedQueue.slice(0, 6);
  const nextVideo = related[0] || null;

  const isLiked = store.state.likes.includes(video.id);
  const isDisliked = store.state.dislikes.includes(video.id);
  const isSub = store.state.subscriptions.includes(creator.id);
  const isWatchLater = store.state.watchLater.includes(video.id);
  const isBookmarked = store.state.learn.bookmarks.includes(video.id);
  const isDistractionFree = store.state.ui.distractionFree;
  const isLearningMode = store.state.ui.learningMode;

  document.getElementById('app-shell')?.classList.toggle('distraction-free', isDistractionFree);

  const likeTotal = video.likes + (isLiked ? 1 : 0);
  const dislikeTotal = video.dislikes + (isDisliked ? 1 : 0);
  const notes = store.state.learn.notes.filter((n) => n.videoId === video.id);
  const bookmarks = store.getVideoBookmarks(video.id);
  const comments = store.state.comments[video.id] || [];
  const quizResult = store.state.learn.quizScores[video.id];

  container.innerHTML = `
    <div class="container-wide">
      ${isDistractionFree ? `
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;">
          <span style="font-size:0.88rem;color:var(--text-secondary);">Distraction-Free Viewing Mode</span>
          <button type="button" class="btn btn-secondary btn-sm" id="exit-focus-banner-btn">Exit Focus View</button>
        </div>
      ` : ''}

      <div class="watch-layout ${isDistractionFree ? 'distraction-free' : ''}">
        <div class="watch-primary">
          <div id="watch-player-mount"></div>

          <div class="watch-header-block">
            <div style="font-size:0.82rem;color:var(--accent-blue);font-weight:600;margin-bottom:6px;">
              ${escapeHtml(video.category)} &middot; <span class="tabular-nums">${formatViews(video.views)} views</span> &middot; ${formatRelativeDays(video.uploadedDaysAgo)}
            </div>
            <h1 class="watch-title">${escapeHtml(video.title)}</h1>

            <div class="watch-actions-bar">
              <div class="watch-creator-row">
                <div class="creator-avatar-sm" style="width:42px;height:42px;" data-action="channel" data-creator-id="${escapeHtml(creator.id)}" role="button" tabindex="0">
                  ${renderAvatarMarkup(creator)}
                </div>
                <div>
                  <div style="font-weight:700;cursor:pointer;" data-action="channel" data-creator-id="${escapeHtml(creator.id)}">${escapeHtml(creator.name)}</div>
                  <div style="font-size:0.8rem;color:var(--text-muted);" class="tabular-nums">${formatViews(creator.subscribers)} subscribers</div>
                </div>
                ${creator.id !== 'self' ? `
                  <button type="button" class="btn ${isSub ? 'btn-active-accent' : 'btn-primary'} btn-sm" id="watch-sub-btn" style="margin-left:8px;">
                    ${isSub ? 'Subscribed' : 'Subscribe'}
                  </button>
                ` : ''}
              </div>

              <div class="watch-action-buttons">
                <button type="button" class="btn ${isLiked ? 'btn-active-accent' : 'btn-secondary'} btn-sm" id="watch-like-btn">
                  Like &middot; <span class="tabular-nums">${formatViews(likeTotal)}</span>
                </button>
                <button type="button" class="btn ${isDisliked ? 'btn-active-accent' : 'btn-secondary'} btn-sm" id="watch-dislike-btn">
                  Dislike &middot; <span class="tabular-nums">${dislikeTotal}</span>
                </button>
                <button type="button" class="btn ${isWatchLater ? 'btn-active-accent' : 'btn-secondary'} btn-sm" id="watch-later-btn">
                  ${isWatchLater ? 'In Watch Later' : 'Watch Later'}
                </button>
                <button type="button" class="btn btn-secondary btn-sm" id="watch-ts-bookmark-btn">
                  Bookmark Timestamp &middot; <span class="tabular-nums" id="watch-ts-count">${bookmarks.length}</span>
                </button>
                <button type="button" class="btn btn-secondary btn-sm" id="watch-playlist-btn">Save to Playlist</button>
                <button type="button" class="btn btn-secondary btn-sm" id="watch-capsule-btn">Save to Time Capsule</button>
                <button type="button" class="btn btn-secondary btn-sm" id="watch-together-btn">Watch Together</button>
                <button type="button" class="btn btn-ghost btn-sm" id="watch-share-btn">Share</button>
              </div>
            </div>
          </div>

          <!-- Description & Chapters -->
          <div class="surface-card" style="margin-top:18px;">
            <p style="color:var(--text-secondary);font-size:0.94rem;margin-bottom:16px;">${escapeHtml(video.description)}</p>
            ${video.chapters?.length ? `
              <div>
                <div style="font-size:0.82rem;font-weight:700;color:var(--text-muted);margin-bottom:10px;">Video Chapters</div>
                <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:8px;">
                  ${video.chapters.map((c) => `
                    <button type="button" class="btn btn-ghost btn-sm" style="justify-content:flex-start;text-align:left;" data-seek-sec="${c.time}">
                      <span class="mono" style="color:var(--accent-blue);">${formatDuration(c.time)}</span>
                      <span style="overflow:hidden;text-overflow:ellipsis;">${escapeHtml(c.title)}</span>
                    </button>
                  `).join('')}
                </div>
              </div>
            ` : ''}
          </div>

          ${!isDistractionFree ? `
            <!-- Comments & Replies -->
            <section style="margin-top:28px;">
              <h2 style="font-size:1.15rem;margin-bottom:14px;">Discussion &middot; <span class="tabular-nums">${comments.length}</span></h2>
              <form id="comment-form" style="display:flex;gap:10px;margin-bottom:20px;">
                <input id="comment-input" class="input" type="text" placeholder="Share a thoughtful note, timestamp, or question..." required />
                <button type="submit" class="btn btn-primary">Comment</button>
              </form>
              <div style="display:flex;flex-direction:column;gap:14px;">
                ${comments.length ? comments.map((c) => `
                  <div class="surface-card" style="padding:16px;">
                    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
                      <span style="font-weight:700;font-size:0.9rem;">${escapeHtml(c.author)}</span>
                      <span style="font-size:0.78rem;color:var(--text-muted);">${new Date(c.createdAt).toLocaleDateString()}</span>
                    </div>
                    <p style="font-size:0.9rem;color:var(--text-secondary);margin-bottom:10px;">${escapeHtml(c.text)}</p>
                    <div style="display:flex;gap:10px;align-items:center;">
                      <button type="button" class="btn btn-ghost btn-sm" data-like-comment="${escapeHtml(c.id)}">
                        ${c.likedByMe ? 'Liked' : 'Like'} &middot; <span class="tabular-nums">${c.likes}</span>
                      </button>
                      <button type="button" class="btn btn-ghost btn-sm" data-reply-toggle="${escapeHtml(c.id)}">Reply</button>
                      ${c.isSelf ? `<button type="button" class="btn btn-ghost btn-sm" data-delete-comment="${escapeHtml(c.id)}">Delete</button>` : ''}
                    </div>
                    <form class="reply-form" data-reply-form="${escapeHtml(c.id)}" hidden style="display:flex;gap:8px;margin-top:10px;">
                      <input class="input" type="text" placeholder="Write a reply..." required />
                      <button type="submit" class="btn btn-secondary btn-sm">Send</button>
                    </form>
                    ${c.replies?.length ? `
                      <div style="margin-top:12px;padding-top:12px;border-top:1px solid var(--border-subtle);display:flex;flex-direction:column;gap:10px;">
                        ${c.replies.map((r) => `
                          <div style="font-size:0.86rem;">
                            <span style="font-weight:700;color:var(--text-primary);">${escapeHtml(r.author)}</span>
                            <span style="color:var(--text-muted);margin-left:6px;">${new Date(r.createdAt).toLocaleDateString()}</span>
                            <div style="color:var(--text-secondary);margin-top:2px;">${escapeHtml(r.text)}</div>
                          </div>
                        `).join('')}
                      </div>
                    ` : ''}
                  </div>
                `).join('') : `
                  <div class="empty-state" style="padding:28px;">
                    <h3>Start the conversation</h3>
                    <p>No comments on this video yet. Leave the first insight or timestamp question.</p>
                  </div>
                `}
              </div>
            </section>
          ` : ''}
        </div>

        ${!isDistractionFree ? `
          <aside class="watch-sidebar" style="display:flex;flex-direction:column;gap:20px;">
            <!-- Video Timestamp Bookmarks Panel -->
            <div class="surface-card" id="watch-bookmarks-card" style="${isLearningMode ? 'border-color:rgba(139,92,246,0.55);' : ''}">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
                <div>
                  <h2 style="font-size:1.05rem;">Timestamp Bookmarks</h2>
                  <div style="font-size:0.78rem;color:var(--text-muted);" id="ts-bm-subtitle">
                    <span class="tabular-nums">${bookmarks.length}</span> saved ${bookmarks.length === 1 ? 'moment' : 'moments'}
                  </div>
                </div>
                <button type="button" class="btn ${isBookmarked ? 'btn-active-accent' : 'btn-ghost'} btn-sm" id="watch-bookmark-btn" title="Pin video to Learn shelf">
                  ${isBookmarked ? 'Video Pinned' : 'Pin Video'}
                </button>
              </div>

              <form id="ts-bookmark-form" style="display:flex;flex-direction:column;gap:8px;margin-bottom:14px;">
                <div style="display:flex;gap:8px;align-items:center;">
                  <input id="ts-bm-time" class="input mono" type="text" value="${formatDuration(startSec)}" placeholder="MM:SS" style="width:92px;flex-shrink:0;" aria-label="Bookmark timestamp" required />
                  <button type="button" class="btn btn-secondary btn-sm" id="ts-capture-now-btn" style="flex:1;">Use Current Time</button>
                </div>
                <input id="ts-bm-label" class="input" type="text" placeholder="Short bookmark label (optional)" maxlength="80" />
                <textarea id="ts-bm-note" class="textarea" rows="2" placeholder="Add a custom note for this timestamp..." required></textarea>
                <button type="submit" class="btn btn-primary btn-sm">Save Timestamp Bookmark</button>
              </form>

              <div id="ts-bookmarks-list" style="display:flex;flex-direction:column;gap:8px;"></div>
            </div>

            <!-- Personal Notes & Learning Mode Panel -->
            <div class="surface-card" style="${isLearningMode ? 'border-color:rgba(139,92,246,0.55);' : ''}">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
                <h2 style="font-size:1.05rem;">Quick Study Notes</h2>
              </div>
              <form id="note-form" style="display:flex;flex-direction:column;gap:8px;margin-bottom:14px;">
                <textarea id="note-input" class="textarea" rows="2" placeholder="Capture a quick note at the current timestamp..." required></textarea>
                <button type="submit" class="btn btn-secondary btn-sm">Add Note at Current Time</button>
              </form>
              <div style="display:flex;flex-direction:column;gap:8px;">
                ${notes.length ? notes.map((n) => `
                  <div style="padding:10px;border-radius:var(--radius-sm);background:var(--bg-elevated);border:1px solid var(--border-subtle);">
                    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
                      <button type="button" class="text-link-btn mono" data-seek-sec="${n.timeSec}">${formatDuration(n.timeSec)}</button>
                      <button type="button" class="text-link-btn" style="color:var(--text-muted);font-size:0.76rem;" data-delete-note="${escapeHtml(n.id)}">Remove</button>
                    </div>
                    <p style="font-size:0.84rem;color:var(--text-secondary);">${escapeHtml(n.text)}</p>
                  </div>
                `).join('') : `<p style="font-size:0.84rem;color:var(--text-muted);">No quick notes yet for this video.</p>`}
              </div>

              ${video.quiz ? `
                <div style="margin-top:16px;padding-top:16px;border-top:1px solid var(--border-subtle);">
                  <div style="font-size:0.82rem;font-weight:700;color:var(--accent-blue);margin-bottom:6px;">Mini-Quiz Check</div>
                  <p style="font-size:0.88rem;font-weight:600;margin-bottom:10px;">${escapeHtml(video.quiz.question)}</p>
                  <div style="display:flex;flex-direction:column;gap:6px;">
                    ${video.quiz.options.map((opt, idx) => {
                      const picked = quizResult?.selectedIndex === idx;
                      const isCorrect = idx === video.quiz.correctIndex;
                      let style = '';
                      if (quizResult && picked) {
                        style = isCorrect
                          ? 'border-color:var(--status-success);background:rgba(16,185,129,0.14);'
                          : 'border-color:var(--status-danger);background:rgba(239,68,68,0.14);';
                      }
                      return `<button type="button" class="btn btn-ghost btn-sm" style="justify-content:flex-start;text-align:left;white-space:normal;${style}" data-quiz-opt="${idx}">${escapeHtml(opt)}</button>`;
                    }).join('')}
                  </div>
                  ${quizResult ? `<p style="font-size:0.8rem;color:var(--text-secondary);margin-top:8px;">${quizResult.correct ? 'Correct — ' : 'Try again — '}${escapeHtml(video.quiz.explanation)}</p>` : ''}
                </div>
              ` : ''}
            </div>

            <!-- Related Videos -->
            <div class="surface-card">
              <h2 style="font-size:1.05rem;margin-bottom:12px;">Up Next on ИСИTube</h2>
              <div style="display:flex;flex-direction:column;gap:12px;">
                ${related.map((rv) => {
                  const rc = getCreator(rv.creatorId);
                  return `
                    <div style="display:flex;gap:10px;cursor:pointer;align-items:flex-start;" data-action="watch" data-id="${escapeHtml(rv.id)}" role="button" tabindex="0">
                      <div style="width:132px;aspect-ratio:16/9;border-radius:var(--radius-sm);overflow:hidden;flex-shrink:0;position:relative;background:var(--bg-elevated);">
                        ${renderThumbnailMarkup(rv)}
                        <span class="video-duration" style="right:4px;bottom:4px;font-size:0.68rem;">${formatDuration(rv.durationSec)}</span>
                      </div>
                      <div style="min-width:0;">
                        <div style="font-size:0.86rem;font-weight:700;line-height:1.3;margin-bottom:4px;">${escapeHtml(rv.title)}</div>
                        <div style="font-size:0.78rem;color:var(--text-muted);">${escapeHtml(rc.name)} &middot; ${formatViews(rv.views)}</div>
                      </div>
                    </div>
                  `;
                }).join('')}
              </div>
            </div>
          </aside>
        ` : ''}
      </div>
    </div>
  `;

  let lastProgressSaveMs = performance.now();
  let lastSavedSec = Math.floor(startSec);

  function persistProgress(sec, force = false) {
    const floored = Math.max(0, Math.floor(Number(sec) || 0));
    if (!force && floored === lastSavedSec) return;
    if (force && floored === lastSavedSec) return;
    lastSavedSec = floored;
    lastProgressSaveMs = performance.now();
    store.saveWatchProgress(video.id, floored);
  }

  flushProgressFn = persistProgress;

  function cancelAutoplay() {
    clearAutoplayTimer();
    const overlay = activePlayer?.getStageOverlayEl();
    if (overlay) overlay.innerHTML = '';
  }

  function startAutoplayCountdown() {
    if (!nextVideo || !activePlayer) return;
    const overlay = activePlayer.getStageOverlayEl();
    if (!overlay) return;

    clearAutoplayTimer();
    let secondsLeft = 5;
    const nextCreator = getCreator(nextVideo.creatorId);

    overlay.innerHTML = `
      <div class="player-autoplay-overlay" role="region" aria-label="Up Next Autoplay">
        <div class="player-autoplay-card">
          <div class="player-autoplay-kicker">Up Next &middot; Playing in <span id="autoplay-countdown" class="mono">${secondsLeft}</span>s</div>
          <div class="player-autoplay-title">${escapeHtml(nextVideo.title)}</div>
          <div class="player-autoplay-meta">${escapeHtml(nextCreator.name)} &middot; ${formatDuration(nextVideo.durationSec)}</div>
          <div class="player-autoplay-actions">
            <button type="button" class="btn btn-primary btn-sm" id="autoplay-now-btn">Play Now</button>
            <button type="button" class="btn btn-secondary btn-sm" id="autoplay-cancel-btn">Cancel</button>
          </div>
        </div>
      </div>
    `;

    const playNextNow = () => {
      clearAutoplayTimer();
      pendingAutoplayVideoId = nextVideo.id;
      navigate(`watch/${nextVideo.id}`);
    };

    overlay.querySelector('#autoplay-now-btn')?.addEventListener('click', (e) => {
      e.stopPropagation();
      playNextNow();
    });

    overlay.querySelector('#autoplay-cancel-btn')?.addEventListener('click', (e) => {
      e.stopPropagation();
      cancelAutoplay();
      showToast('Autoplay cancelled');
    });

    autoplayTimer = setInterval(() => {
      secondsLeft -= 1;
      const cdEl = overlay.querySelector('#autoplay-countdown');
      if (cdEl) cdEl.textContent = String(Math.max(0, secondsLeft));
      if (secondsLeft <= 0) {
        playNextNow();
      }
    }, 1000);
  }

  // Mount Player
  const mount = container.querySelector('#watch-player-mount');
  activePlayer = createVideoPlayer(mount, {
    video,
    initialTime: startSec,
    autoPlay: shouldAutoPlay,
    initialVolume: store.state.ui.playerVolume,
    initialMuted: store.state.ui.playerMuted,
    bookmarks,
    isDistractionFree,
    isLearningMode,
    onTimeUpdate: (t) => {
      if (autoplayTimer && t < Math.max(0, (video.durationSec || 0) - 1)) {
        cancelAutoplay();
      }
      const now = performance.now();
      if (now - lastProgressSaveMs >= 5000) {
        persistProgress(t, true);
      }
    },
    onStateChange: ({ isPlaying, currentTime }) => {
      if (isPlaying) {
        cancelAutoplay();
      } else {
        persistProgress(currentTime, true);
      }
    },
    onVolumeChange: ({ volume, muted }) => {
      store.setPlayerVolume(volume);
      store.setPlayerMuted(muted);
    },
    onEnded: () => {
      startAutoplayCountdown();
    },
    onQuickBookmark: (t) => openBookmarkModal({ timeSec: Math.floor(t) }),
    onToggleDistractionFree: () => {
      store.setDistractionFree(!store.state.ui.distractionFree);
      renderWatchView(container, video.id, navigate, { t: activePlayer?.getCurrentTime() || 0 });
    },
    onToggleLearningMode: () => {
      const next = !store.state.ui.learningMode;
      store.setLearningMode(next);
      showToast(next ? 'Learning Mode enabled' : 'Learning Mode disabled');
      renderWatchView(container, video.id, navigate, { t: activePlayer?.getCurrentTime() || 0 });
    }
  });

  pageLeaveHandler = () => {
    if (activePlayer) {
      persistProgress(activePlayer.getCurrentTime(), true);
    }
  };
  visibilityHandler = () => {
    if (document.visibilityState === 'hidden' && activePlayer) {
      persistProgress(activePlayer.getCurrentTime(), true);
    }
  };
  window.addEventListener('pagehide', pageLeaveHandler);
  window.addEventListener('beforeunload', pageLeaveHandler);
  document.addEventListener('visibilitychange', visibilityHandler);

  function refreshBookmarksPanel() {
    const list = store.getVideoBookmarks(video.id);
    activePlayer?.setBookmarks(list);

    const countEl = container.querySelector('#watch-ts-count');
    if (countEl) countEl.textContent = String(list.length);

    const subEl = container.querySelector('#ts-bm-subtitle');
    if (subEl) subEl.innerHTML = `<span class="tabular-nums">${list.length}</span> saved ${list.length === 1 ? 'moment' : 'moments'}`;

    const listEl = container.querySelector('#ts-bookmarks-list');
    if (!listEl) return;

    if (!list.length) {
      listEl.innerHTML = `<p style="font-size:0.84rem;color:var(--text-muted);">No timestamp bookmarks yet. Capture a moment above or press B while watching.</p>`;
      return;
    }

    listEl.innerHTML = list.map((bm) => `
      <div style="padding:11px 12px;border-radius:var(--radius-sm);background:var(--bg-elevated);border:1px solid var(--border-subtle);">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:4px;">
          <button type="button" class="text-link-btn mono" data-bm-jump="${bm.timeSec}" title="Jump to ${formatDuration(bm.timeSec)}">
            ${formatDuration(bm.timeSec)} &middot; Jump
          </button>
          <div style="display:flex;gap:8px;">
            <button type="button" class="text-link-btn" style="font-size:0.75rem;color:var(--text-secondary);" data-bm-copy="${bm.timeSec}">Link</button>
            <button type="button" class="text-link-btn" style="font-size:0.75rem;color:var(--text-secondary);" data-bm-edit="${escapeHtml(bm.id)}">Edit</button>
            <button type="button" class="text-link-btn" style="font-size:0.75rem;color:var(--text-muted);" data-bm-del="${escapeHtml(bm.id)}">Delete</button>
          </div>
        </div>
        <div style="font-weight:700;font-size:0.86rem;margin-bottom:2px;">${escapeHtml(bm.label)}</div>
        ${bm.note ? `<p style="font-size:0.83rem;color:var(--text-secondary);">${escapeHtml(bm.note)}</p>` : ''}
      </div>
    `).join('');

    listEl.querySelectorAll('[data-bm-jump]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activePlayer?.seek(Number(btn.dataset.bmJump) || 0);
        activePlayer?.play();
      });
    });

    listEl.querySelectorAll('[data-bm-copy]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const sec = Number(btn.dataset.bmCopy) || 0;
        const url = `${window.location.origin}/#/watch/${video.id}?t=${sec}`;
        navigator.clipboard?.writeText(url).catch(() => {});
        showToast(`Copied bookmark link at ${formatDuration(sec)}`);
      });
    });

    listEl.querySelectorAll('[data-bm-edit]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const existing = store.getVideoBookmarks(video.id).find((b) => b.id === btn.dataset.bmEdit);
        if (existing) openBookmarkModal(existing);
      });
    });

    listEl.querySelectorAll('[data-bm-del]').forEach((btn) => {
      btn.addEventListener('click', () => {
        store.deleteVideoBookmark(btn.dataset.bmDel);
        showToast('Bookmark deleted');
        refreshBookmarksPanel();
      });
    });
  }

  function openBookmarkModal(prefill = {}) {
    const isEdit = Boolean(prefill.id);
    const defaultSec = prefill.timeSec !== undefined
      ? Math.floor(prefill.timeSec)
      : Math.floor(activePlayer?.getCurrentTime() || 0);
    openModal({
      title: isEdit ? 'Edit Timestamp Bookmark' : 'Bookmark Video Timestamp',
      bodyHtml: `
        <form id="modal-ts-bm-form">
          <div class="form-field">
            <label class="form-label" for="mbm-time">Timestamp (MM:SS or seconds)</label>
            <input id="mbm-time" class="input mono" type="text" value="${formatDuration(defaultSec)}" required />
          </div>
          <div class="form-field">
            <label class="form-label" for="mbm-label">Bookmark Label</label>
            <input id="mbm-label" class="input" type="text" value="${escapeHtml(prefill.label || '')}" placeholder="e.g. Key Architecture Insight" maxlength="80" />
          </div>
          <div class="form-field">
            <label class="form-label" for="mbm-note">Custom Note</label>
            <textarea id="mbm-note" class="textarea" rows="3" placeholder="Why is this moment worth saving?" required>${escapeHtml(prefill.note || '')}</textarea>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-ghost" id="mbm-cancel">Cancel</button>
            <button type="submit" class="btn btn-primary">${isEdit ? 'Save Changes' : 'Save Bookmark'}</button>
          </div>
        </form>
      `,
      onMount: (dialog, close) => {
        dialog.querySelector('#mbm-cancel')?.addEventListener('click', close);
        dialog.querySelector('#modal-ts-bm-form')?.addEventListener('submit', (e) => {
          e.preventDefault();
          const sec = parseTimestampInput(dialog.querySelector('#mbm-time').value, video.durationSec);
          const label = dialog.querySelector('#mbm-label').value;
          const note = dialog.querySelector('#mbm-note').value;
          if (isEdit) {
            store.updateVideoBookmark(prefill.id, { timeSec: sec, label, note });
            showToast(`Updated bookmark at ${formatDuration(sec)}`);
          } else {
            store.addVideoBookmark({ videoId: video.id, timeSec: sec, label, note });
            showToast(`Bookmarked ${formatDuration(sec)}`);
          }
          close();
          refreshBookmarksPanel();
        });
      }
    });
  }

  refreshBookmarksPanel();

  // Keyboard shortcuts (ignored while typing)
  keyHandler = (e) => {
    const activeEl = document.activeElement;
    const tag = activeEl?.tagName;
    const inputType = tag === 'INPUT' ? (activeEl.type || 'text').toLowerCase() : '';
    const isTypingInput =
      tag === 'TEXTAREA' ||
      tag === 'SELECT' ||
      activeEl?.isContentEditable ||
      (tag === 'INPUT' && !['range', 'button', 'checkbox', 'radio'].includes(inputType));
    if (e.isComposing || e.ctrlKey || e.metaKey || e.altKey || isTypingInput) {
      return;
    }
    if (!activePlayer) return;

    const onSlider = tag === 'INPUT' && inputType === 'range';
    const lower = e.key.toLowerCase();
    if (e.code === 'Space' || lower === 'k') {
      e.preventDefault();
      if (activePlayer.isPlaying()) activePlayer.pause('local');
      else activePlayer.play('local');
    } else if (e.key === 'ArrowLeft' && !onSlider) {
      e.preventDefault();
      cancelAutoplay();
      activePlayer.seek(activePlayer.getCurrentTime() - 5, 'local');
    } else if (e.key === 'ArrowRight' && !onSlider) {
      e.preventDefault();
      cancelAutoplay();
      activePlayer.seek(activePlayer.getCurrentTime() + 5, 'local');
    } else if (lower === 'j') {
      cancelAutoplay();
      activePlayer.seek(activePlayer.getCurrentTime() - 10, 'local');
    } else if (lower === 'l') {
      cancelAutoplay();
      activePlayer.seek(activePlayer.getCurrentTime() + 10, 'local');
    } else if (lower === 'm') {
      e.preventDefault();
      activePlayer.toggleMute();
    } else if (lower === 'f') {
      e.preventDefault();
      activePlayer.toggleFullscreen();
    } else if (lower === 'b') {
      e.preventDefault();
      openBookmarkModal({ timeSec: Math.floor(activePlayer.getCurrentTime()) });
    }
  };
  window.addEventListener('keydown', keyHandler);

  container.querySelector('#exit-focus-banner-btn')?.addEventListener('click', () => {
    store.setDistractionFree(false);
    renderWatchView(container, video.id, navigate, { t: activePlayer?.getCurrentTime() || 0 });
  });

  // Chapter & Note seeks
  container.querySelectorAll('[data-seek-sec]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const sec = Number(btn.dataset.seekSec) || 0;
      cancelAutoplay();
      activePlayer?.seek(sec);
      activePlayer?.play();
    });
  });

  // Actions
  container.querySelector('#watch-like-btn')?.addEventListener('click', () => {
    const liked = store.toggleLike(video.id);
    showToast(liked ? 'Added to liked videos' : 'Like removed');
    renderWatchView(container, video.id, navigate, { t: activePlayer?.getCurrentTime() || 0 });
  });

  container.querySelector('#watch-dislike-btn')?.addEventListener('click', () => {
    store.toggleDislike(video.id);
    renderWatchView(container, video.id, navigate, { t: activePlayer?.getCurrentTime() || 0 });
  });

  container.querySelector('#watch-sub-btn')?.addEventListener('click', () => {
    const subbed = store.toggleSubscribe(creator.id);
    showToast(subbed ? `Subscribed to ${creator.name}` : `Unsubscribed from ${creator.name}`);
    renderWatchView(container, video.id, navigate, { t: activePlayer?.getCurrentTime() || 0 });
  });

  container.querySelector('#watch-later-btn')?.addEventListener('click', () => {
    const saved = store.toggleWatchLater(video.id);
    showToast(saved ? 'Saved to Watch Later' : 'Removed from Watch Later');
    renderWatchView(container, video.id, navigate, { t: activePlayer?.getCurrentTime() || 0 });
  });

  container.querySelector('#watch-bookmark-btn')?.addEventListener('click', () => {
    const b = store.toggleBookmark(video.id);
    showToast(b ? 'Video pinned to Learn shelf' : 'Video unpinned');
    renderWatchView(container, video.id, navigate, { t: activePlayer?.getCurrentTime() || 0 });
  });

  container.querySelector('#watch-ts-bookmark-btn')?.addEventListener('click', () => {
    openBookmarkModal({ timeSec: Math.floor(activePlayer?.getCurrentTime() || 0) });
  });

  container.querySelector('#ts-capture-now-btn')?.addEventListener('click', () => {
    const input = container.querySelector('#ts-bm-time');
    if (input) input.value = formatDuration(activePlayer?.getCurrentTime() || 0);
  });

  container.querySelector('#ts-bookmark-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const timeVal = container.querySelector('#ts-bm-time')?.value;
    const labelEl = container.querySelector('#ts-bm-label');
    const noteEl = container.querySelector('#ts-bm-note');
    const sec = parseTimestampInput(timeVal, video.durationSec);
    if (store.addVideoBookmark({
      videoId: video.id,
      timeSec: sec,
      label: labelEl?.value || '',
      note: noteEl?.value || ''
    })) {
      if (labelEl) labelEl.value = '';
      if (noteEl) noteEl.value = '';
      showToast(`Timestamp bookmarked at ${formatDuration(sec)}`);
      refreshBookmarksPanel();
    }
  });

  container.querySelector('#watch-share-btn')?.addEventListener('click', () => {
    const t = Math.floor(activePlayer?.getCurrentTime() || 0);
    const shareUrl = `${window.location.origin}/#/watch/${video.id}?t=${t}`;
    navigator.clipboard?.writeText(shareUrl).catch(() => {});
    showToast(`Copied link at ${formatDuration(t)}`);
  });

  container.querySelector('#watch-together-btn')?.addEventListener('click', async () => {
    try {
      const res = await fetch('/api/rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: video.title,
          videoId: video.id,
          hostName: store.state.user.name
        })
      });
      const data = await res.json();
      if (data.room?.code) {
        navigate('together', { room: data.room.code });
      }
    } catch {
      navigate('together', { videoId: video.id });
    }
  });

  // Save to Playlist Modal
  container.querySelector('#watch-playlist-btn')?.addEventListener('click', () => {
    openModal({
      title: 'Save to Playlist',
      bodyHtml: `
        <div style="display:flex;flex-direction:column;gap:10px;margin-bottom:18px;">
          ${store.state.playlists.map((pl) => {
            const checked = pl.videoIds.includes(video.id);
            return `
              <label style="display:flex;align-items:center;justify-content:space-between;padding:10px 12px;border-radius:var(--radius-sm);background:var(--bg-elevated);cursor:pointer;">
                <span>${escapeHtml(pl.name)} <span style="color:var(--text-muted);font-size:0.8rem;">(${pl.videoIds.length})</span></span>
                <input type="checkbox" data-pl-id="${escapeHtml(pl.id)}" ${checked ? 'checked' : ''} />
              </label>
            `;
          }).join('')}
        </div>
        <form id="modal-new-pl-form" style="display:flex;gap:8px;">
          <input class="input" id="modal-new-pl-name" type="text" placeholder="Create new playlist..." required />
          <button type="submit" class="btn btn-primary btn-sm">Create</button>
        </form>
      `,
      onMount: (dialog, close) => {
        dialog.querySelectorAll('[data-pl-id]').forEach((cb) => {
          cb.addEventListener('change', () => {
            const added = store.toggleVideoInPlaylist(cb.dataset.plId, video.id);
            showToast(added ? 'Added to playlist' : 'Removed from playlist');
          });
        });
        dialog.querySelector('#modal-new-pl-form')?.addEventListener('submit', (e) => {
          e.preventDefault();
          const name = dialog.querySelector('#modal-new-pl-name').value;
          const pl = store.createPlaylist(name);
          if (pl) {
            store.toggleVideoInPlaylist(pl.id, video.id);
            showToast(`Saved to "${pl.name}"`);
            close();
          }
        });
      }
    });
  });

  // Save to Time Capsule Modal
  container.querySelector('#watch-capsule-btn')?.addEventListener('click', () => {
    const t = Math.floor(activePlayer?.getCurrentTime() || 0);
    const defaultRevisit = new Date(Date.now() + 180 * 86400 * 1000).toISOString().slice(0, 10);
    openModal({
      title: 'Save to Time Capsule',
      bodyHtml: `
        <form id="capsule-save-form">
          <div class="form-field">
            <label class="form-label" for="cap-col">Collection</label>
            <select id="cap-col" class="select">
              ${store.state.capsule.collections.map((c) => `<option value="${escapeHtml(c.id)}">${escapeHtml(c.name)}</option>`).join('')}
            </select>
          </div>
          <div class="form-field">
            <label class="form-label" for="cap-time">Captured Timestamp (seconds)</label>
            <input id="cap-time" class="input mono" type="number" min="0" value="${t}" />
          </div>
          <div class="form-field">
            <label class="form-label" for="cap-revisit">Revisit Date</label>
            <input id="cap-revisit" class="input mono" type="date" value="${defaultRevisit}" />
          </div>
          <div class="form-field">
            <label class="form-label" for="cap-note">Personal Reflection Note</label>
            <textarea id="cap-note" class="textarea" rows="3" placeholder="Why do you want future-you to revisit this moment?" required></textarea>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-ghost" id="cap-cancel">Cancel</button>
            <button type="submit" class="btn btn-primary">Seal Memory</button>
          </div>
        </form>
      `,
      onMount: (dialog, close) => {
        dialog.querySelector('#cap-cancel')?.addEventListener('click', close);
        dialog.querySelector('#capsule-save-form')?.addEventListener('submit', (e) => {
          e.preventDefault();
          store.addCapsuleMemory({
            videoId: video.id,
            collectionId: dialog.querySelector('#cap-col').value,
            timestampSec: Number(dialog.querySelector('#cap-time').value),
            revisitDate: dialog.querySelector('#cap-revisit').value,
            note: dialog.querySelector('#cap-note').value
          });
          showToast('Saved to your Time Capsule');
          close();
        });
      }
    });
  });

  // Notes Form
  container.querySelector('#note-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = container.querySelector('#note-input').value;
    const t = activePlayer?.getCurrentTime() || 0;
    if (store.addNote(video.id, t, text)) {
      showToast(`Note saved at ${formatDuration(t)}`);
      renderWatchView(container, video.id, navigate, { t });
    }
  });

  container.querySelectorAll('[data-delete-note]').forEach((btn) => {
    btn.addEventListener('click', () => {
      store.deleteNote(btn.dataset.deleteNote);
      renderWatchView(container, video.id, navigate, { t: activePlayer?.getCurrentTime() || 0 });
    });
  });

  // Mini-Quiz
  container.querySelectorAll('[data-quiz-opt]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.quizOpt);
      const correct = idx === video.quiz.correctIndex;
      store.saveQuizResult(video.id, idx, correct);
      showToast(correct ? 'Quiz answered correctly!' : 'Not quite — review and try again');
      renderWatchView(container, video.id, navigate, { t: activePlayer?.getCurrentTime() || 0 });
    });
  });

  // Comments
  container.querySelector('#comment-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const input = container.querySelector('#comment-input');
    if (store.addComment(video.id, input.value)) {
      showToast('Comment posted');
      renderWatchView(container, video.id, navigate, { t: activePlayer?.getCurrentTime() || 0 });
    }
  });

  container.querySelectorAll('[data-like-comment]').forEach((btn) => {
    btn.addEventListener('click', () => {
      store.toggleCommentLike(video.id, btn.dataset.likeComment);
      renderWatchView(container, video.id, navigate, { t: activePlayer?.getCurrentTime() || 0 });
    });
  });

  container.querySelectorAll('[data-delete-comment]').forEach((btn) => {
    btn.addEventListener('click', () => {
      store.deleteComment(video.id, btn.dataset.deleteComment);
      showToast('Comment deleted');
      renderWatchView(container, video.id, navigate, { t: activePlayer?.getCurrentTime() || 0 });
    });
  });

  container.querySelectorAll('[data-reply-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const form = container.querySelector(`[data-reply-form="${btn.dataset.replyToggle}"]`);
      if (form) form.hidden = !form.hidden;
    });
  });

  container.querySelectorAll('[data-reply-form]').forEach((form) => {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const cid = form.dataset.replyForm;
      const val = form.querySelector('input').value;
      store.addReply(video.id, cid, val);
      showToast('Reply added');
      renderWatchView(container, video.id, navigate, { t: activePlayer?.getCurrentTime() || 0 });
    });
  });
}
