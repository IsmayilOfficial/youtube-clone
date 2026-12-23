import { CATEGORIES } from '../data.js';
import { store } from '../store.js';
import { escapeHtml, formatViews, formatDuration, openModal, showToast } from '../components.js';

let studioTab = 'overview';

function parseChaptersText(rawText) {
  const lines = String(rawText || '').split('\n').map((l) => l.trim()).filter(Boolean);
  return lines.map((line) => {
    const m = line.match(/^(\d+):(\d{2})\s+(.+)$/);
    if (!m) return { time: 0, title: line };
    return { time: Number(m[1]) * 60 + Number(m[2]), title: m[3].trim() };
  });
}

function formatChaptersText(chapters = []) {
  return (chapters || [])
    .map((c) => `${formatDuration(c.time)} ${c.title}`)
    .join('\n');
}

function readQuizFields(root, prefix) {
  const enabled = root.querySelector(`#${prefix}-quiz-enabled`)?.checked;
  if (!enabled) return { quiz: null, error: null };

  const question = (root.querySelector(`#${prefix}-quiz-question`)?.value || '').trim();
  const rawOptions = [0, 1, 2, 3].map((idx) =>
    (root.querySelector(`#${prefix}-quiz-opt-${idx}`)?.value || '').trim()
  );
  const rawCorrect = Number(root.querySelector(`#${prefix}-quiz-correct`)?.value || 0);
  const explanation = (root.querySelector(`#${prefix}-quiz-explanation`)?.value || '').trim();

  const kept = rawOptions
    .map((text, idx) => ({ text, idx }))
    .filter((item) => Boolean(item.text));

  if (!question) {
    return { quiz: null, error: 'Enter a checkpoint quiz question or uncheck the quiz option.' };
  }
  if (kept.length < 2) {
    return { quiz: null, error: 'Provide at least 2 answer choices for the checkpoint quiz.' };
  }

  const mappedCorrect = kept.findIndex((item) => item.idx === rawCorrect);
  return {
    quiz: {
      question,
      options: kept.map((item) => item.text),
      correctIndex: mappedCorrect >= 0 ? mappedCorrect : 0,
      explanation
    },
    error: null
  };
}

function renderQuizEditorFields(prefix, quiz = null) {
  const hasQuiz = Boolean(quiz && quiz.question && Array.isArray(quiz.options) && quiz.options.length >= 2);
  const opts = quiz?.options || [];
  const correctIdx = Number.isInteger(quiz?.correctIndex) ? quiz.correctIndex : 0;

  return `
    <div style="margin:14px 0 18px;padding:14px;border-radius:var(--radius-md);background:var(--bg-elevated);border:1px solid var(--border-subtle);">
      <label style="display:flex;align-items:center;gap:10px;cursor:pointer;font-weight:600;font-size:0.9rem;">
        <input id="${prefix}-quiz-enabled" type="checkbox" ${hasQuiz ? 'checked' : ''} />
        <span>Include Interactive Checkpoint Quiz</span>
      </label>
      <p style="font-size:0.8rem;color:var(--text-muted);margin:4px 0 0 24px;">
        Appears in the Watch View Learning panel so viewers can verify understanding.
      </p>

      <div id="${prefix}-quiz-fields" ${hasQuiz ? '' : 'hidden'} style="margin-top:14px;display:flex;flex-direction:column;gap:10px;">
        <div class="form-field" style="margin-bottom:0;">
          <label class="form-label" for="${prefix}-quiz-question">Checkpoint Question</label>
          <input id="${prefix}-quiz-question" class="input" type="text" value="${escapeHtml(quiz?.question || '')}" placeholder="e.g. Which constraint reduces state drift in local-first apps?" />
        </div>
        <div class="split-2col" style="gap:10px;">
          ${[0, 1, 2, 3].map((i) => `
            <div class="form-field" style="margin-bottom:0;">
              <label class="form-label" for="${prefix}-quiz-opt-${i}">Choice ${i + 1}${i < 2 ? '' : ' (Optional)'}</label>
              <input id="${prefix}-quiz-opt-${i}" class="input" type="text" value="${escapeHtml(opts[i] || '')}" placeholder="Option ${i + 1}" />
            </div>
          `).join('')}
        </div>
        <div class="split-2col" style="gap:10px;">
          <div class="form-field" style="margin-bottom:0;">
            <label class="form-label" for="${prefix}-quiz-correct">Correct Choice</label>
            <select id="${prefix}-quiz-correct" class="select">
              ${[0, 1, 2, 3].map((i) => `
                <option value="${i}" ${correctIdx === i ? 'selected' : ''}>Choice ${i + 1}</option>
              `).join('')}
            </select>
          </div>
          <div class="form-field" style="margin-bottom:0;">
            <label class="form-label" for="${prefix}-quiz-explanation">Explanation (shown after answer)</label>
            <input id="${prefix}-quiz-explanation" class="input" type="text" value="${escapeHtml(quiz?.explanation || '')}" placeholder="Why this option is right..." />
          </div>
        </div>
      </div>
    </div>
  `;
}

export function renderStudioView(container, navigate, queryParams = {}) {
  if (queryParams.tab) studioTab = queryParams.tab;
  const allVideos = store.getAllVideos();
  const myVideos = allVideos.filter((v) => v.creatorId === 'self');
  const displayVideos = myVideos.length ? myVideos : allVideos.slice(0, 4);

  const totalViews = myVideos.reduce((acc, v) => acc + v.views, 0) + 18420;
  const totalLikes = myVideos.reduce((acc, v) => acc + v.likes, 0) + 1640;
  const quizCount = allVideos.filter((v) => Boolean(v.quiz)).length;
  const studySignalsCount = (store.state.learn.notes || []).length + (store.state.videoBookmarks || []).length;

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
          <p class="section-subtitle">Upload videos, author interactive checkpoint quizzes, manage chapters, and customize your channel.</p>
        </div>
        <button type="button" class="btn btn-primary" id="studio-quick-upload">Upload Video</button>
      </div>

      <div class="surface-card" style="margin-bottom:22px;padding:12px 18px;border-color:rgba(139,92,246,0.35);font-size:0.85rem;color:var(--text-secondary);">
        <strong style="color:var(--text-primary);">Local Creator Workspace:</strong>
        Uploads, chapters, and custom checkpoint quizzes persist locally in IndexedDB and browser storage, combined with baseline channel analytics.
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
              <div style="font-size:0.8rem;color:var(--text-muted);">Your Published Videos</div>
              <div class="mono" style="font-size:1.65rem;font-weight:700;margin-top:4px;">${myVideos.length}</div>
            </div>
            <div class="surface-card">
              <div style="font-size:0.8rem;color:var(--text-muted);">Videos With Checkpoints</div>
              <div class="mono" style="font-size:1.65rem;font-weight:700;margin-top:4px;">${quizCount} / ${allVideos.length}</div>
            </div>
            <div class="surface-card">
              <div style="font-size:0.8rem;color:var(--text-muted);">Study Notes &amp; Bookmarks</div>
              <div class="mono" style="font-size:1.65rem;font-weight:700;margin-top:4px;">${studySignalsCount}</div>
            </div>
          </div>

          <div class="split-2col" style="margin-bottom:28px;">
            <!-- Audience Overview Bar Chart -->
            <div class="surface-card">
              <h2 style="font-size:1.1rem;margin-bottom:4px;">7-Day Audience Attention (Sample)</h2>
              <p style="font-size:0.84rem;color:var(--text-secondary);margin-bottom:18px;">Average completion rate across learning and discovery viewers (${formatViews(totalLikes)} total reactions).</p>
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
          <section class="surface-card" style="max-width:760px;">
            <h2 style="font-size:1.25rem;margin-bottom:6px;">Publish a New Video</h2>
            <p style="font-size:0.88rem;color:var(--text-secondary);margin-bottom:20px;">
              Attach an optional local MP4/WebM video file or use ИСИTube's interactive chapter stage, and optionally attach a checkpoint quiz.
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
                  <input id="up-dur" class="input mono" type="number" min="1" max="7200" value="240" required />
                </div>
                <div class="form-field">
                  <label class="form-label" for="up-file">Optional Video File (.mp4 / .webm)</label>
                  <input id="up-file" class="input" type="file" accept="video/mp4,video/webm,video/*" />
                  <div id="up-file-meta" style="font-size:0.78rem;color:var(--text-muted);margin-top:4px;"></div>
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
              ${renderQuizEditorFields('up', null)}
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
                  <th>Learning</th>
                  <th class="num">Views</th>
                  <th style="text-align:right;">Actions</th>
                </tr>
              </thead>
              <tbody>
                ${allVideos.map((v) => `
                  <tr>
                    <td style="font-weight:600;">${escapeHtml(v.title)}</td>
                    <td style="color:var(--text-secondary);">${escapeHtml(v.category)}</td>
                    <td style="font-size:0.8rem;color:${v.quiz ? 'var(--status-success)' : 'var(--text-muted)'};">
                      ${v.chapters?.length || 0} chapters &middot; ${v.quiz ? 'Quiz ready' : 'No quiz'}
                    </td>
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

  // Toggle optional checkpoint quiz fields on upload form
  const upQuizToggle = container.querySelector('#up-quiz-enabled');
  const upQuizFields = container.querySelector('#up-quiz-fields');
  upQuizToggle?.addEventListener('change', () => {
    if (upQuizFields) upQuizFields.hidden = !upQuizToggle.checked;
  });

  // Auto-detect video duration from uploaded MP4/WebM metadata
  container.querySelector('#up-file')?.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    const metaEl = container.querySelector('#up-file-meta');
    const durInput = container.querySelector('#up-dur');
    if (!file) {
      if (metaEl) metaEl.textContent = '';
      return;
    }
    const probeUrl = URL.createObjectURL(file);
    const probe = document.createElement('video');
    probe.preload = 'metadata';
    probe.src = probeUrl;
    probe.onloadedmetadata = () => {
      const detected = Math.max(1, Math.round(probe.duration || 0));
      if (detected && durInput) {
        durInput.value = String(detected);
      }
      if (metaEl && detected) {
        metaEl.textContent = `Detected video length: ${formatDuration(detected)} (${detected}s)`;
      }
      URL.revokeObjectURL(probeUrl);
    };
    probe.onerror = () => {
      URL.revokeObjectURL(probeUrl);
    };
  });

  container.querySelector('#studio-upload-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const { quiz, error } = readQuizFields(container, 'up');
    if (error) {
      showToast(error);
      return;
    }

    const submitBtn = container.querySelector('#up-submit-btn');
    if (submitBtn) submitBtn.disabled = true;

    try {
      const fileInput = container.querySelector('#up-file');
      const file = fileInput?.files?.[0] || null;
      const chapters = parseChaptersText(container.querySelector('#up-chap').value);

      const created = await store.uploadVideo({
        title: container.querySelector('#up-title').value,
        category: container.querySelector('#up-cat').value,
        visualTheme: container.querySelector('#up-theme').value,
        durationSec: Number(container.querySelector('#up-dur').value),
        description: container.querySelector('#up-desc').value,
        videoFile: file,
        chapters,
        quiz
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
        title: 'Edit Video & Learning Checkpoint',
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
            <div class="form-field">
              <label class="form-label" for="ev-desc">Description</label>
              <textarea id="ev-desc" class="textarea" rows="2">${escapeHtml(vid.description || '')}</textarea>
            </div>
            <div class="form-field">
              <label class="form-label" for="ev-chap">Chapters (one per line, e.g. 0:00 Intro)</label>
              <textarea id="ev-chap" class="textarea mono" rows="3">${escapeHtml(formatChaptersText(vid.chapters))}</textarea>
            </div>
            ${renderQuizEditorFields('ev', vid.quiz || null)}
            <div class="modal-footer">
              <button type="button" class="btn btn-ghost" id="ev-cancel">Cancel</button>
              <button type="submit" class="btn btn-primary" id="ev-save-btn">Save Changes</button>
            </div>
          </form>
        `,
        onMount: (dialog, close) => {
          const evQuizToggle = dialog.querySelector('#ev-quiz-enabled');
          const evQuizFields = dialog.querySelector('#ev-quiz-fields');
          evQuizToggle?.addEventListener('change', () => {
            if (evQuizFields) evQuizFields.hidden = !evQuizToggle.checked;
          });

          dialog.querySelector('#ev-cancel')?.addEventListener('click', close);
          dialog.querySelector('#edit-vid-form')?.addEventListener('submit', (e) => {
            e.preventDefault();
            const { quiz, error } = readQuizFields(dialog, 'ev');
            if (error) {
              showToast(error);
              return;
            }
            const parsedChapters = parseChaptersText(dialog.querySelector('#ev-chap').value);
            store.updateVideo(vid.id, {
              title: dialog.querySelector('#ev-title').value.trim(),
              category: dialog.querySelector('#ev-cat').value,
              description: dialog.querySelector('#ev-desc').value.trim(),
              chapters: parsedChapters.length ? parsedChapters : [{ time: 0, title: 'Introduction' }],
              quiz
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
