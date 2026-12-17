import { store } from '../store.js';
import {
  escapeHtml,
  getCreator,
  renderThumbnailMarkup,
  openModal,
  showToast
} from '../components.js';

export function renderMissionsView(container, navigate) {
  const missions = store.getMissions();
  const activeMissions = missions.filter((m) => m.status === 'Active');
  const completedMissions = missions.filter((m) => m.status === 'Completed');
  const joinedSet = new Set(store.state.missions.joinedMissionIds);
  const votedSet = new Set(store.state.missions.votedSubmissionIds);

  container.innerHTML = `
    <div class="container-wide">
      <div class="section-header" style="margin-bottom:24px;">
        <div>
          <div style="font-size:0.82rem;color:var(--accent-blue);font-weight:600;margin-bottom:4px;">Community Creativity Prompts</div>
          <h1 style="font-size:1.85rem;">Creator Missions</h1>
          <p class="section-subtitle">Participate in weekly creative challenges, submit short explainers, and vote on standout work.</p>
        </div>
        <button type="button" class="btn btn-primary" id="missions-submit-btn">Submit Entry</button>
      </div>

      <!-- Active Weekly Missions -->
      <div style="display:flex;flex-direction:column;gap:24px;margin-bottom:36px;">
        ${activeMissions.map((m) => {
          const isJoined = joinedSet.has(m.id);
          return `
            <section class="surface-card">
              <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-start;gap:16px;padding-bottom:18px;border-bottom:1px solid var(--border-subtle);margin-bottom:18px;">
                <div>
                  <div style="font-size:0.82rem;color:var(--accent-blue);font-weight:600;margin-bottom:4px;">
                    ${escapeHtml(m.deadline)} &middot; ${escapeHtml(m.reward)}
                  </div>
                  <h2 style="font-size:1.35rem;margin-bottom:6px;">${escapeHtml(m.title)}</h2>
                  <p style="font-size:0.92rem;color:var(--text-secondary);max-width:68ch;">${escapeHtml(m.prompt)}</p>
                </div>
                <div style="display:flex;gap:10px;align-items:center;">
                  <button type="button" class="btn ${isJoined ? 'btn-active-accent' : 'btn-secondary'} btn-sm" data-join-mission="${escapeHtml(m.id)}">
                    ${isJoined ? 'Participating' : 'Join Mission'}
                  </button>
                  <button type="button" class="btn btn-primary btn-sm" data-submit-mission="${escapeHtml(m.id)}">
                    Submit to Mission
                  </button>
                </div>
              </div>

              <div style="font-size:0.84rem;font-weight:700;color:var(--text-muted);margin-bottom:12px;">
                Community Submissions (<span class="tabular-nums">${m.submissions.length}</span>)
              </div>
              ${m.submissions.length ? `
                <div class="split-2col">
                  ${m.submissions.map((sub) => {
                    const vid = store.getVideoById(sub.videoId);
                    const creator = getCreator(sub.creatorId);
                    const hasVoted = votedSet.has(sub.id);
                    const totalVotes = sub.votes + (hasVoted && !sub.id.startsWith('sub-user') ? 1 : 0);
                    return `
                      <div style="display:grid;grid-template-columns:160px minmax(0,1fr);gap:14px;padding:14px;border-radius:var(--radius-md);background:var(--bg-elevated);border:1px solid var(--border-subtle);align-items:center;">
                        <div class="video-thumb-wrap" style="border-radius:var(--radius-sm);" data-action="watch" data-id="${escapeHtml(sub.videoId)}" role="button" tabindex="0">
                          ${vid ? renderThumbnailMarkup(vid) : ''}
                        </div>
                        <div style="min-width:0;">
                          <div style="font-weight:700;font-size:0.98rem;margin-bottom:4px;cursor:pointer;" data-action="watch" data-id="${escapeHtml(sub.videoId)}">${escapeHtml(sub.title)}</div>
                          <div style="font-size:0.8rem;color:var(--text-muted);margin-bottom:6px;">by ${escapeHtml(sub.creatorName || creator.name)}</div>
                          <p style="font-size:0.84rem;color:var(--text-secondary);margin-bottom:10px;">${escapeHtml(sub.summary)}</p>
                          <div style="display:flex;gap:8px;align-items:center;">
                            <button type="button" class="btn ${hasVoted ? 'btn-active-accent' : 'btn-secondary'} btn-sm" data-vote-sub="${escapeHtml(sub.id)}">
                              ${hasVoted ? 'Voted' : 'Vote'} &middot; <span class="tabular-nums">${totalVotes}</span>
                            </button>
                            <button type="button" class="btn btn-ghost btn-sm" data-action="watch" data-id="${escapeHtml(sub.videoId)}">Watch</button>
                          </div>
                        </div>
                      </div>
                    `;
                  }).join('')}
                </div>
              ` : `
                <p style="font-size:0.88rem;color:var(--text-muted);">No submissions yet. Be the first to submit a response!</p>
              `}
            </section>
          `;
        }).join('')}
      </div>

      <!-- Past Winners Section -->
      <section class="section-block">
        <div class="section-header">
          <div>
            <h2 class="section-title">Past Mission Winners</h2>
            <p class="section-subtitle">Top community-voted creations from previous weekly prompts.</p>
          </div>
        </div>
        <div class="split-2col">
          ${completedMissions.map((cm) => {
            const w = cm.winner;
            if (!w) return '';
            const creator = getCreator(w.creatorId);
            const vid = store.getVideoById(w.videoId);
            return `
              <div class="surface-card" style="display:grid;grid-template-columns:180px minmax(0,1fr);gap:16px;align-items:center;">
                <div class="video-thumb-wrap" style="border-radius:var(--radius-sm);" data-action="watch" data-id="${escapeHtml(w.videoId)}" role="button" tabindex="0">
                  ${vid ? renderThumbnailMarkup(vid) : ''}
                </div>
                <div>
                  <div style="font-size:0.78rem;color:var(--status-success);font-weight:700;margin-bottom:4px;">Winner &middot; ${escapeHtml(cm.title)}</div>
                  <h3 style="font-size:1.05rem;margin-bottom:4px;">${escapeHtml(w.title)}</h3>
                  <div style="font-size:0.84rem;color:var(--text-secondary);margin-bottom:10px;">
                    by ${escapeHtml(creator.name)} &middot; <span class="tabular-nums">${w.votes} community votes</span>
                  </div>
                  <button type="button" class="btn btn-secondary btn-sm" data-action="watch" data-id="${escapeHtml(w.videoId)}">Watch Winning Entry</button>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </section>
    </div>
  `;

  function openSubmissionModal(defaultMissionId = activeMissions[0]?.id) {
    const videos = store.getAllVideos();
    openModal({
      title: 'Submit Creator Mission Entry',
      bodyHtml: `
        <form id="mission-submit-form">
          <div class="form-field">
            <label class="form-label" for="ms-mission">Select Active Mission</label>
            <select id="ms-mission" class="select">
              ${activeMissions.map((m) => `<option value="${escapeHtml(m.id)}" ${m.id === defaultMissionId ? 'selected' : ''}>${escapeHtml(m.title)}</option>`).join('')}
            </select>
          </div>
          <div class="form-field">
            <label class="form-label" for="ms-title">Entry Title</label>
            <input id="ms-title" class="input" type="text" placeholder="e.g. How Fourier Transforms Work in 60s" required />
          </div>
          <div class="form-field">
            <label class="form-label" for="ms-video">Attach Video</label>
            <select id="ms-video" class="select">
              ${videos.map((v) => `<option value="${escapeHtml(v.id)}">${escapeHtml(v.title)}</option>`).join('')}
            </select>
          </div>
          <div class="form-field">
            <label class="form-label" for="ms-summary">Short Pitch</label>
            <textarea id="ms-summary" class="textarea" rows="3" placeholder="What will viewers learn or experience?" required></textarea>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-ghost" id="ms-cancel">Cancel</button>
            <button type="submit" class="btn btn-primary">Publish Entry</button>
          </div>
        </form>
      `,
      onMount: (dialog, close) => {
        dialog.querySelector('#ms-cancel')?.addEventListener('click', close);
        dialog.querySelector('#mission-submit-form')?.addEventListener('submit', (e) => {
          e.preventDefault();
          store.submitMissionEntry({
            missionId: dialog.querySelector('#ms-mission').value,
            title: dialog.querySelector('#ms-title').value,
            videoId: dialog.querySelector('#ms-video').value,
            summary: dialog.querySelector('#ms-summary').value
          });
          showToast('Mission entry submitted!');
          close();
          renderMissionsView(container, navigate);
        });
      }
    });
  }

  container.querySelector('#missions-submit-btn')?.addEventListener('click', () => openSubmissionModal());
  container.querySelectorAll('[data-submit-mission]').forEach((btn) => {
    btn.addEventListener('click', () => openSubmissionModal(btn.dataset.submitMission));
  });

  container.querySelectorAll('[data-join-mission]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const joined = store.toggleMissionJoin(btn.dataset.joinMission);
      showToast(joined ? 'Joined weekly mission' : 'Left mission');
      renderMissionsView(container, navigate);
    });
  });

  container.querySelectorAll('[data-vote-sub]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const voted = store.toggleMissionVote(btn.dataset.voteSub);
      showToast(voted ? 'Vote recorded' : 'Vote removed');
      renderMissionsView(container, navigate);
    });
  });
}
