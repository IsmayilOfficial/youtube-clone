import { CATEGORIES } from '../data.js';
import { store } from '../store.js';
import { escapeHtml, formatViews, formatDuration, openModal, showToast } from '../components.js';

let studioTab = 'overview';

export function renderStudioView(container, navigate, queryParams = {}) {
  if (queryParams.tab) studioTab = queryParams.tab;
  const allVideos = store.getAllVideos();
  const myVideos = allVideos.filter((v) => v.creatorId === 'self');
  const displayVideos = myVideos.length ? myVideos : allVideos.slice(0, 4);

  const totalViews = myVideos.reduce((acc, v) => acc + v.views, 0) + 18420;
  const totalLikes = myVideos.reduce((acc, v) => acc + v.likes, 0) + 1640;

  // Flatten comments across user's videos + curated sample comments
  const allCommentRows = [];
  Object.entries(store.state.comments).forEach(([vidId, list]) => {
    const vid = store.getVideoById(vidId);
    if (!vid) return;
    list.forEach((c) => allCommentRows.push({ ...c, videoId: vidId, videoTitle: vid.title }));
  });

  const user = store.state.user;
  const missions = store.getMissions().filter((m) => m.status === 'Active');

  container.innerHTML = `
    <div class="container-wide">
      <div class="section-header" style="margin-bottom:18px;">
        <div>
          <div style="font-size:0.82rem;color:var(--accent-blue);font-weight:600;margin-bottom:4px;">Creator Workspace</div>
          <h1 style="font-size:1.85rem;">Creator Studio</h1>
          <p class="section-subtitle">Upload videos, manage your library, customize your channel, and track mission participation.</p>
        </div>
        <button type="button" class="btn btn-primary" id="studio-quick-upload">Upload Video</button>
      </div>

      <div class="surface-card" style="margin-bottom:22px;padding:12px 18px;border-color:rgba(139,92,246,0.35);font-size:0.85rem;color:var(--text-secondary);">
        <strong style="color:var(--text-primary);">Sample Data Notice:</strong>
        Audience reach, watch-time trends, and baseline engagement figures are local sample analytics combined with your real local uploads, edits, and comments.
      </div>

      <!-- Studio Tabs -->
      <div class="filter-bar" role="tablist" aria-label="Creator Studio Sections">
        ${[
          ['overview', 'Overview & Analytics'],
          ['upload', 'Upload Video'],
          ['videos', 'Video Management'],
          ['comments', 'Comments'],
          ['customize', 'Channel Customization']
        ].map(([key, label]) => `
          <button type="button" role="tab" aria-selected="${studioTab === key}" class="filter-tab ${studioTab === key ? 'active' : ''}" data-studio-tab="${key}">
            ${label}
          </button>
        `).join('')}
      </div>

      <div id="studio-tab-panel">
        ${studioTab === 'overview' ? `
          <!-- Engagement KPIs -->
          <div class="grid-4col" style="margin-bottom:24px;">
            <div class="surface-card">
              <div style="font-size:0.8rem;color:var(--text-muted);">Channel Views (Sample + Local)</div>
              <div class="mono" style="font-size:1.65rem;font-weight:700;margin-top:4px;">${formatViews(totalViews)}</div>
            </div>
            <div class="surface-card">
              <div style="font-size:0.8rem;color:var(--text-muted);">Total Reactions</div>
              <div class="mono" style="font-size:1.65rem;font-weight:700;margin-top:4px;">${formatViews(totalLikes)}</div>
            </div>
            <div class="surface-card">
              <div style="font-size:0.8rem;color:var(--text-muted);">Your Published Videos</div>
              <div class="mono" style="font-size:1.65rem;font-weight:700;margin-top:4px;">${myVideos.length}</div>
            </div>
            <div class="surface-card">
              <div style="font-size:0.8rem;color:var(--text-muted);">Joined Creator Missions</div>
              <div class="mono" style="font-size:1.65rem;font-weight:700;margin-top:4px;">${store.state.missions.joinedMissionIds.length}</div>
            </div>
          </div>

          <div class="split-2col" style="margin-bottom:28px;">
            <!-- Audience Overview Bar Chart -->
            <div class="surface-card">
              <h2 style="font-size:1.1rem;margin-bottom:4px;">7-Day Audience Attention (Sample)</h2>
              <p style="font-size:0.84rem;color:var(--text-secondary);margin-bottom:18px;">Average completion rate across learning and discovery viewers.</p>
              <svg viewBox="0 0 420 150" style="width:100%;height:auto;display:block;" aria-label="Sample 7-day views bar chart">
                ${[
                  ['Mon', 58], ['Tue', 72], ['Wed', 64], ['Thu', 88], ['Fri', 94], ['Sat', 110], ['Sun', 102]
                ].map(([day, val], i) => {
                  const x = 18 + i * 56;
                  const h = val;
                  const y = 122 - h;
                  return `
                    <rect x="${x}" y="${y}" width="32" height="${h}" rx="6" fill="${i >= 4 ? '#8B5CF6' : '#38BDF8'}" fill-opacity="0.82" />
                    <text x="${x + 16}" y="142" text-anchor="middle" fill="#A1A9BA" font-family="JetBrains Mono, monospace" font-size="11">${day}</text>
                  `;
                }).join('')}
              </svg>
            </div>

            <!-- Creator Missions Status -->
            <div class="surface-card">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:12px;">
                <h2 style="font-size:1.1rem;">Active Creator Missions</h2>
                <button type="button" class="text-link-btn" id="studio-goto-missions">Open Missions</button>
              </div>
              <div style="display:flex;flex-direction:column;gap:10px;">
                ${missions.map((m) => {
                  const joined = store.state.missions.joinedMissionIds.includes(m.id);
                  return `
                    <div style="padding:12px;border-radius:var(--radius-sm);background:var(--bg-elevated);border:1px solid var(--border-subtle);display:flex;justify-content:space-between;align-items:center;gap:12px;">
                      <div>
                        <div style="font-weight:700;font-size:0.92rem;">${escapeHtml(m.title)}</div>
                        <div style="font-size:0.78rem;color:var(--text-muted);">${escapeHtml(m.deadline)}</div>
                      </div>
                      <span style="font-size:0.8rem;font-weight:600;color:${joined ? 'var(--status-success)' : 'var(--text-muted)'};">
                        ${joined ? 'Participating' : 'Not Joined'}
                      </span>
                    </div>
                  `;
                }).join('')}
              </div>
            </div>
          </div>

          <!-- Content Performance Table -->
          <h2 class="section-title" style="margin-bottom:12px;">Content Performance</h2>
          <div class="data-table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Video</th>
                  <th>Category</th>
                  <th class="num">Duration</th>
                  <th class="num">Views</th>
                  <th class="num">Likes</th>
                </tr>
              </thead>
              <tbody>
                ${displayVideos.map((v) => `
                  <tr>
                    <td style="font-weight:600;cursor:pointer;" data-action="watch" data-id="${escapeHtml(v.id)}">${escapeHtml(v.title)}</td>
                    <td style="color:var(--text-secondary);">${escapeHtml(v.category)}</td>
                    <td class="num">${formatDuration(v.durationSec)}</td>
                    <td class="num">${formatViews(v.views)}</td>
                    <td class="num">${formatViews(v.likes)}</td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        ` : ''}

        ${studioTab === 'upload' ? `
          <section class="surface-card" style="max-width:720px;">
            <h2 style="font-size:1.25rem;margin-bottom:6px;">Publish a New Video</h2>
            <p style="font-size:0.88rem;color:var(--text-secondary);margin-bottom:20px;">
              Attach an optional local MP4/WebM video file or use ИСИTube's interactive chapter stage to publish immediately to the Home feed.
            </p>
            <form id="studio-upload-form">
              <div class="form-field">
                <label class="form-label" for="up-title">Video Title</label>
                <input id="up-title" class="input" type="text" placeholder="e.g. Designing Calm Command Palettes" required />
              </div>
              <div class="split-2col">
                <div class="form-field">
                  <label class="form-label" for="up-cat">Category</label>
                  <select id="up-cat" class="select">
                    ${CATEGORIES.filter((c) => c !== 'All').map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join('')}
                  </select>
                </div>
                <div class="form-field">
                  <label class="form-label" for="up-theme">Visual Stage Theme</label>
                  <select id="up-theme" class="select">
                    <option value="architecture">Isometric Architecture</option>
                    <option value="synth">Audio Waveforms</option>
                    <option value="cosmos">Orbital Mechanics</option>
                    <option value="code">Code & Systems</option>
                  </select>
                </div>
              </div>
              <div class="split-2col">
                <div class="form-field">
                  <label class="form-label" for="up-dur">Duration (seconds)</label>
                  <input id="up-dur" class="input mono" type="number" min="30" max="3600" value="240" required />
                </div>
                <div class="form-field">
                  <label class="form-label" for="up-file">Optional Video File (.mp4 / .webm)</label>
                  <input id="up-file" class="input" type="file" accept="video/mp4,video/webm,video/*" />
                </div>
              </div>
              <div class="form-field">
                <label class="form-label" for="up-desc">Description</label>
                <textarea id="up-desc" class="textarea" rows="3" placeholder="What will viewers learn or discover?" required></textarea>
              </div>
              <div class="form-field">
                <label class="form-label" for="up-chap">Chapters (one per line, e.g. 0:00 Introduction)</label>
                <textarea id="up-chap" class="textarea mono" rows="3">0:00 Introduction
1:15 Core Architecture
2:40 Live Demonstration</textarea>
              </div>
              <button type="submit" class="btn btn-primary" id="up-submit-btn">Publish Video</button>
            </form>
          </section>
        ` : ''}

        ${studioTab === 'videos' ? `
          <div class="data-table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Category</th>
                  <th class="num">Views</th>
                  <th style="text-align:right;">Actions</th>
                </tr>
              </thead>
              <tbody>
                ${allVideos.map((v) => `
                  <tr>
                    <td style="font-weight:600;">${escapeHtml(v.title)}</td>
                    <td style="color:var(--text-secondary);">${escapeHtml(v.category)}</td>
                    <td class="num">${formatViews(v.views)}</td>
                    <td style="text-align:right;white-space:nowrap;">
                      <button type="button" class="btn btn-ghost btn-sm" data-action="watch" data-id="${escapeHtml(v.id)}">Watch</button>
                      <button type="button" class="btn btn-ghost btn-sm" data-edit-vid="${escapeHtml(v.id)}">Edit</button>
                      <button type="button" class="btn btn-ghost btn-sm" data-del-vid="${escapeHtml(v.id)}">Delete</button>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        ` : ''}

        ${studioTab === 'comments' ? `
          <div style="display:flex;flex-direction:column;gap:12px;">
            ${allCommentRows.length ? allCommentRows.map((c) => `
              <div class="surface-card" style="display:flex;justify-content:space-between;align-items:flex-start;gap:16px;">
                <div>
                  <div style="font-size:0.8rem;color:var(--accent-blue);margin-bottom:4px;">On: ${escapeHtml(c.videoTitle)}</div>
                  <div style="font-weight:700;font-size:0.9rem;">${escapeHtml(c.author)}</div>
                  <p style="font-size:0.88rem;color:var(--text-secondary);margin-top:4px;">${escapeHtml(c.text)}</p>
                </div>
                <div style="display:flex;gap:8px;flex-shrink:0;">
                  <button type="button" class="btn btn-secondary btn-sm" data-action="watch" data-id="${escapeHtml(c.videoId)}">Reply</button>
                  <button type="button" class="btn btn-ghost btn-sm" data-mod-del-vid="${escapeHtml(c.videoId)}" data-mod-del-cid="${escapeHtml(c.id)}">Remove</button>
                </div>
              </div>
            `).join('') : `
              <div class="empty-state">
                <h3>No comments to moderate</h3>
                <p>Comments posted across videos will appear here for quick moderation.</p>
              </div>
            `}
          </div>
        ` : ''}

        ${studioTab === 'customize' ? `
          <section class="surface-card" style="max-width:640px;">
            <h2 style="font-size:1.2rem;margin-bottom:14px;">Channel Customization</h2>
            <form id="studio-customize-form">
              <div class="form-field">
                <label class="form-label" for="cust-name">Channel Name</label>
                <input id="cust-name" class="input" type="text" value="${escapeHtml(user.name)}" required />
              </div>
              <div class="form-field">
                <label class="form-label" for="cust-handle">Handle</label>
                <input id="cust-handle" class="input mono" type="text" value="${escapeHtml(user.handle)}" required />
              </div>
              <div class="form-field">
                <label class="form-label" for="cust-bio">Channel Bio</label>
                <textarea id="cust-bio" class="textarea" rows="3">${escapeHtml(user.bio)}</textarea>
              </div>
              <button type="submit" class="btn btn-primary">Save Channel Profile</button>
            </form>
          </section>
        ` : ''}
      </div>
    </div>
  `;

  container.querySelectorAll('[data-studio-tab]').forEach((btn) => {
    btn.addEventListener('click', () => {
      studioTab = btn.dataset.studioTab;
      renderStudioView(container, navigate);
    });
  });

  container.querySelector('#studio-quick-upload')?.addEventListener('click', () => {
    studioTab = 'upload';
    renderStudioView(container, navigate);
  });

  container.querySelector('#studio-goto-missions')?.addEventListener('click', () => navigate('missions'));

  container.querySelector('#studio-upload-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const submitBtn = container.querySelector('#up-submit-btn');
    if (submitBtn) submitBtn.disabled = true;

    try {
      const fileInput = container.querySelector('#up-file');
      const file = fileInput?.files?.[0] || null;

      const rawChapters = container.querySelector('#up-chap').value.split('\n').filter(Boolean);
      const chapters = rawChapters.map((line) => {
        const m = line.trim().match(/^(\d+):(\d{2})\s+(.+)$/);
        if (!m) return { time: 0, title: line.trim() };
        return { time: Number(m[1]) * 60 + Number(m[2]), title: m[3].trim() };
      });

      const created = await store.uploadVideo({
        title: container.querySelector('#up-title').value,
        category: container.querySelector('#up-cat').value,
        visualTheme: container.querySelector('#up-theme').value,
        durationSec: Number(container.querySelector('#up-dur').value),
        description: container.querySelector('#up-desc').value,
        videoFile: file,
        chapters
      });
      showToast('Video published to ИСИTube!');
      navigate(`watch/${created.id}`);
    } catch {
      showToast('Could not save video file');
      if (submitBtn) submitBtn.disabled = false;
    }
  });

  container.querySelectorAll('[data-edit-vid]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const vid = store.getVideoById(btn.dataset.editVid);
      if (!vid) return;
      openModal({
        title: 'Edit Video Details',
        bodyHtml: `
          <form id="edit-vid-form">
            <div class="form-field">
              <label class="form-label" for="ev-title">Title</label>
              <input id="ev-title" class="input" type="text" value="${escapeHtml(vid.title)}" required />
            </div>
            <div class="form-field">
              <label class="form-label" for="ev-cat">Category</label>
              <select id="ev-cat" class="select">
                ${CATEGORIES.filter((c) => c !== 'All').map((c) => `<option value="${escapeHtml(c)}" ${c === vid.category ? 'selected' : ''}>${escapeHtml(c)}</option>`).join('')}
              </select>
            </div>
            <div class="modal-footer">
              <button type="button" class="btn btn-ghost" id="ev-cancel">Cancel</button>
              <button type="submit" class="btn btn-primary">Save Changes</button>
            </div>
          </form>
        `,
        onMount: (dialog, close) => {
          dialog.querySelector('#ev-cancel')?.addEventListener('click', close);
          dialog.querySelector('#edit-vid-form')?.addEventListener('submit', (e) => {
            e.preventDefault();
            store.updateVideo(vid.id, {
              title: dialog.querySelector('#ev-title').value.trim(),
              category: dialog.querySelector('#ev-cat').value
            });
            showToast('Video updated');
            close();
            renderStudioView(container, navigate);
          });
        }
      });
    });
  });

  container.querySelectorAll('[data-del-vid]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      await store.deleteVideo(btn.dataset.delVid);
      showToast('Video removed from library');
      renderStudioView(container, navigate);
    });
  });

  container.querySelectorAll('[data-mod-del-cid]').forEach((btn) => {
    btn.addEventListener('click', () => {
      store.deleteComment(btn.dataset.modDelVid, btn.dataset.modDelCid);
      showToast('Comment removed');
      renderStudioView(container, navigate);
    });
  });

  container.querySelector('#studio-customize-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    store.updateChannelProfile({
      name: container.querySelector('#cust-name').value.trim(),
      handle: container.querySelector('#cust-handle').value.trim(),
      bio: container.querySelector('#cust-bio').value.trim()
    });
    showToast('Channel profile saved');
    renderStudioView(container, navigate);
  });
}
