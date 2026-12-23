import { CREATORS } from '../data.js';
import { store } from '../store.js';
import {
  escapeHtml,
  formatViews,
  getCreator,
  renderAvatarMarkup,
  renderVideoCard,
  openModal,
  showToast
} from '../components.js';

export function renderChannelView(container, creatorId, navigate) {
  const creator = getCreator(creatorId);
  const videos = store.getAllVideos().filter((v) => v.creatorId === creator.id);
  const isSub = store.state.subscriptions.includes(creator.id);

  container.innerHTML = `
    <div class="container-wide">
      <div class="surface-card" style="margin-bottom:28px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:20px;">
        <div style="display:flex;align-items:center;gap:18px;">
          <div class="creator-avatar-sm" style="width:72px;height:72px;">
            ${renderAvatarMarkup(creator)}
          </div>
          <div>
            <h1 style="font-size:1.6rem;">${escapeHtml(creator.name)}</h1>
            <div style="font-size:0.88rem;color:var(--text-muted);margin:4px 0 8px;">
              ${escapeHtml(creator.handle)} &middot; <span class="tabular-nums">${formatViews(creator.subscribers)} subscribers</span> &middot; <span class="tabular-nums">${videos.length} videos</span>
            </div>
            <p style="font-size:0.92rem;color:var(--text-secondary);max-width:60ch;">${escapeHtml(creator.bio)}</p>
          </div>
        </div>
        <div>
          ${creator.id === 'self'
            ? `<button type="button" class="btn btn-primary" id="channel-open-studio">Manage in Creator Studio</button>`
            : `<button type="button" class="btn ${isSub ? 'btn-active-accent' : 'btn-primary'}" id="channel-sub-btn">${isSub ? 'Subscribed' : 'Subscribe'}</button>`
          }
        </div>
      </div>

      <h2 class="section-title" style="margin-bottom:18px;">Published Videos</h2>
      ${videos.length
        ? `<div class="video-grid">${videos.map((v) => renderVideoCard(v)).join('')}</div>`
        : `<div class="empty-state">
            <h3>No videos published yet</h3>
            <p>Upload your first video in Creator Studio to showcase it on your channel.</p>
            <button type="button" class="btn btn-primary" id="channel-upload-btn">Open Creator Studio</button>
          </div>`
      }
    </div>
  `;

  container.querySelector('#channel-sub-btn')?.addEventListener('click', () => {
    const subbed = store.toggleSubscribe(creator.id);
    showToast(subbed ? `Subscribed to ${creator.name}` : 'Unsubscribed');
    renderChannelView(container, creator.id, navigate);
  });
  container.querySelector('#channel-open-studio')?.addEventListener('click', () => navigate('studio'));
  container.querySelector('#channel-upload-btn')?.addEventListener('click', () => navigate('studio'));
}

export function renderProfileView(container, navigate) {
  const user = store.state.user;
  const myVideos = store.getAllVideos().filter((v) => v.creatorId === 'self');
  const completedCount = store.state.learn.completedLessons.length;
  const capsuleCount = store.state.capsule.memories.length;

  container.innerHTML = `
    <div class="container-wide">
      <div class="surface-card" style="margin-bottom:28px;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:20px;">
        <div style="display:flex;align-items:center;gap:18px;">
          <div class="creator-avatar-sm" style="width:76px;height:76px;">
            <img src="${escapeHtml(user.avatarUrl)}" alt="${escapeHtml(user.name)}" referrerpolicy="no-referrer" />
          </div>
          <div>
            <h1 style="font-size:1.6rem;">${escapeHtml(user.name)}</h1>
            <div style="font-size:0.88rem;color:var(--text-muted);margin:4px 0 8px;">${escapeHtml(user.handle)} &middot; Personal Learning & Creator Profile</div>
            <p style="font-size:0.92rem;color:var(--text-secondary);max-width:58ch;">${escapeHtml(user.bio)}</p>
          </div>
        </div>
        <div style="display:flex;gap:10px;flex-wrap:wrap;">
          <button type="button" class="btn btn-secondary" id="profile-studio-btn">Creator Studio</button>
          <button type="button" class="btn btn-primary" id="profile-learn-btn">Open Learning Paths</button>
        </div>
      </div>

      <div class="grid-4col" style="margin-bottom:32px;">
        <div class="surface-card">
          <div style="font-size:0.8rem;color:var(--text-muted);">Learning Streak</div>
          <div style="font-size:1.7rem;font-weight:700;margin-top:4px;" class="tabular-nums">${user.learningStreakDays} days</div>
        </div>
        <div class="surface-card">
          <div style="font-size:0.8rem;color:var(--text-muted);">Completed Lessons</div>
          <div style="font-size:1.7rem;font-weight:700;margin-top:4px;" class="tabular-nums">${completedCount}</div>
        </div>
        <div class="surface-card">
          <div style="font-size:0.8rem;color:var(--text-muted);">Time Capsule Memories</div>
          <div style="font-size:1.7rem;font-weight:700;margin-top:4px;" class="tabular-nums">${capsuleCount}</div>
        </div>
        <div class="surface-card">
          <div style="font-size:0.8rem;color:var(--text-muted);">Subscriptions</div>
          <div style="font-size:1.7rem;font-weight:700;margin-top:4px;" class="tabular-nums">${store.state.subscriptions.length}</div>
        </div>
      </div>

      <section class="surface-card" style="margin-bottom:32px;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:16px;">
        <div>
          <h2 style="font-size:1.1rem;margin-bottom:4px;">Local Backup &amp; Portability</h2>
          <p style="font-size:0.86rem;color:var(--text-secondary);max-width:62ch;">
            Export your watch progress, timestamp bookmarks, study notes, playlists, and Time Capsule memories as JSON, or restore from a previous backup file.
          </p>
        </div>
        <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center;">
          <button type="button" class="btn btn-secondary btn-sm" id="profile-export-backup">Export Backup (JSON)</button>
          <button type="button" class="btn btn-secondary btn-sm" id="profile-import-backup-btn">Import Backup (JSON)</button>
          <input type="file" id="profile-import-file" accept=".json,application/json" hidden />
        </div>
      </section>

      <h2 class="section-title" style="margin-bottom:16px;">Your Uploaded Videos</h2>
      ${myVideos.length
        ? `<div class="video-grid">${myVideos.map((v) => renderVideoCard(v)).join('')}</div>`
        : `<div class="empty-state">
            <h3>You have not uploaded any videos yet</h3>
            <p>Head to Creator Studio to publish your first video or mission entry.</p>
            <button type="button" class="btn btn-primary" id="profile-empty-upload">Go to Creator Studio</button>
          </div>`
      }
    </div>
  `;

  container.querySelector('#profile-studio-btn')?.addEventListener('click', () => navigate('studio'));
  container.querySelector('#profile-learn-btn')?.addEventListener('click', () => navigate('learn'));
  container.querySelector('#profile-empty-upload')?.addEventListener('click', () => navigate('studio'));

  container.querySelector('#profile-export-backup')?.addEventListener('click', () => {
    const json = store.exportStateBackup();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `isitube-backup-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast('Exported ИСИTube backup JSON');
  });

  const importBtn = container.querySelector('#profile-import-backup-btn');
  const importInput = container.querySelector('#profile-import-file');
  importBtn?.addEventListener('click', () => importInput?.click());
  importInput?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const summary = await store.importStateBackup(text);
      showToast(`Backup restored (${summary.bookmarks} bookmarks, ${summary.history} watched)`);
      renderProfileView(container, navigate);
    } catch (err) {
      showToast(err?.message || 'Failed to import backup JSON');
      importInput.value = '';
    }
  });
}

export function renderSubscriptionsView(container, navigate) {
  const subIds = store.state.subscriptions;
  const subCreators = CREATORS.filter((c) => subIds.includes(c.id));
  const videos = store.getAllVideos().filter((v) => subIds.includes(v.creatorId));

  container.innerHTML = `
    <div class="container-wide">
      <div class="section-header">
        <div>
          <h1 class="section-title">Subscriptions</h1>
          <p class="section-subtitle tabular-nums">${subCreators.length} channels followed</p>
        </div>
      </div>
      ${subCreators.length ? `
        <div class="filter-bar" style="margin-bottom:24px;">
          ${subCreators.map((c) => `
            <button type="button" class="filter-tab" data-action="channel" data-creator-id="${escapeHtml(c.id)}">
              ${escapeHtml(c.name)}
            </button>
          `).join('')}
        </div>
        <div class="video-grid">${videos.map((v) => renderVideoCard(v)).join('')}</div>
      ` : `
        <div class="empty-state">
          <h3>No channel subscriptions yet</h3>
          <p>Subscribe to creators from the homepage or video watch page to build your personal feed.</p>
          <button type="button" class="btn btn-primary" id="subs-explore-btn">Explore Creators</button>
        </div>
      `}
    </div>
  `;
  container.querySelector('#subs-explore-btn')?.addEventListener('click', () => navigate('home'));
}

export function renderHistoryView(container, navigate) {
  const entries = store.state.watchHistory
    .map((h) => ({ ...h, video: store.getVideoById(h.videoId) }))
    .filter((h) => Boolean(h.video));

  container.innerHTML = `
    <div class="container-wide">
      <div class="section-header">
        <div>
          <h1 class="section-title">Watch History</h1>
          <p class="section-subtitle tabular-nums">${entries.length} recently watched videos</p>
        </div>
        ${entries.length ? `<button type="button" class="btn btn-secondary btn-sm" id="clear-history-btn">Clear History</button>` : ''}
      </div>
      ${entries.length
        ? `<div class="video-grid">${entries.map((e) => renderVideoCard(e.video, { showProgress: true, progressSec: e.progressSec })).join('')}</div>`
        : `<div class="empty-state">
            <h3>Your watch history is empty</h3>
            <p>Videos you watch across ИСИTube will appear here with your playback progress.</p>
            <button type="button" class="btn btn-primary" id="hist-home-btn">Browse Home Feed</button>
          </div>`
      }
    </div>
  `;

  container.querySelector('#hist-home-btn')?.addEventListener('click', () => navigate('home'));
  container.querySelector('#clear-history-btn')?.addEventListener('click', () => {
    openModal({
      title: 'Clear Watch History?',
      bodyHtml: `
        <p style="color:var(--text-secondary);">This removes all watched video records from your local history.</p>
        <div class="modal-footer">
          <button type="button" class="btn btn-ghost" id="hist-cancel">Cancel</button>
          <button type="button" class="btn btn-primary" id="hist-confirm">Clear History</button>
        </div>
      `,
      onMount: (dialog, close) => {
        dialog.querySelector('#hist-cancel')?.addEventListener('click', close);
        dialog.querySelector('#hist-confirm')?.addEventListener('click', () => {
          store.clearHistory();
          showToast('Watch history cleared');
          close();
          renderHistoryView(container, navigate);
        });
      }
    });
  });
}

export function renderWatchLaterView(container, navigate) {
  const videos = store.state.watchLater
    .map((id) => store.getVideoById(id))
    .filter(Boolean);

  container.innerHTML = `
    <div class="container-wide">
      <div class="section-header">
        <div>
          <h1 class="section-title">Watch Later</h1>
          <p class="section-subtitle tabular-nums">${videos.length} queued videos</p>
        </div>
      </div>
      ${videos.length
        ? `<div class="video-grid">${videos.map((v) => renderVideoCard(v)).join('')}</div>`
        : `<div class="empty-state">
            <h3>Watch Later queue is empty</h3>
            <p>Click the bookmark button on any video card to save it here for uninterrupted viewing later.</p>
            <button type="button" class="btn btn-primary" id="wl-home-btn">Discover Videos</button>
          </div>`
      }
    </div>
  `;
  container.querySelector('#wl-home-btn')?.addEventListener('click', () => navigate('home'));
}

export function renderPlaylistsView(container, navigate) {
  const playlists = store.state.playlists;

  container.innerHTML = `
    <div class="container-wide">
      <div class="section-header">
        <div>
          <h1 class="section-title">Playlists</h1>
          <p class="section-subtitle">Curate personal learning sequences and thematic collections.</p>
        </div>
        <button type="button" class="btn btn-primary btn-sm" id="create-playlist-btn">New Playlist</button>
      </div>

      ${playlists.length ? `
        <div style="display:flex;flex-direction:column;gap:28px;">
          ${playlists.map((pl) => {
            const vids = pl.videoIds.map((id) => store.getVideoById(id)).filter(Boolean);
            return `
              <section class="surface-card">
                <div class="section-header" style="margin-bottom:14px;">
                  <div>
                    <h2 style="font-size:1.15rem;">${escapeHtml(pl.name)}</h2>
                    <p style="font-size:0.86rem;color:var(--text-secondary);margin-top:2px;">
                      ${escapeHtml(pl.description || 'Custom playlist')} &middot; <span class="tabular-nums">${vids.length} videos</span>
                    </p>
                  </div>
                </div>
                ${vids.length
                  ? `<div class="video-grid">${vids.map((v) => renderVideoCard(v)).join('')}</div>`
                  : `<p style="font-size:0.88rem;color:var(--text-muted);">No videos added to this playlist yet. Use "Save to Playlist" on any video watch page.</p>`
                }
              </section>
            `;
          }).join('')}
        </div>
      ` : `
        <div class="empty-state">
          <h3>No playlists created yet</h3>
          <p>Create your first playlist to organize tutorials, creative inspiration, and weekend deep dives.</p>
        </div>
      `}
    </div>
  `;

  container.querySelector('#create-playlist-btn')?.addEventListener('click', () => {
    openModal({
      title: 'Create New Playlist',
      bodyHtml: `
        <form id="new-pl-form">
          <div class="form-field">
            <label class="form-label" for="pl-name">Playlist Title</label>
            <input id="pl-name" class="input" type="text" placeholder="e.g. Sound Design Foundations" required />
          </div>
          <div class="form-field">
            <label class="form-label" for="pl-desc">Description</label>
            <textarea id="pl-desc" class="textarea" rows="2" placeholder="What connects these videos?"></textarea>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-ghost" id="pl-cancel">Cancel</button>
            <button type="submit" class="btn btn-primary">Create Playlist</button>
          </div>
        </form>
      `,
      onMount: (dialog, close) => {
        dialog.querySelector('#pl-cancel')?.addEventListener('click', close);
        dialog.querySelector('#new-pl-form')?.addEventListener('submit', (e) => {
          e.preventDefault();
          store.createPlaylist(
            dialog.querySelector('#pl-name').value,
            dialog.querySelector('#pl-desc').value
          );
          showToast('Playlist created');
          close();
          renderPlaylistsView(container, navigate);
        });
      }
    });
  });
}
