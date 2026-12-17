import { store } from '../store.js';
import {
  escapeHtml,
  formatDuration,
  renderThumbnailMarkup,
  openModal,
  showToast
} from '../components.js';

let activeCapsuleFilter = 'all';

export function renderCapsuleView(container, navigate) {
  const { collections, memories } = store.state.capsule;
  const nowMs = Date.now();
  const sixMonthsMs = 175 * 86400 * 1000;
  const todayIso = new Date().toISOString().slice(0, 10);

  const filtered = memories.filter((m) => {
    if (activeCapsuleFilter === 'all') return true;
    if (activeCapsuleFilter === 'six-months') {
      return nowMs - new Date(m.savedAt).getTime() >= sixMonthsMs;
    }
    if (activeCapsuleFilter === 'due') {
      return m.revisitDate && m.revisitDate <= todayIso;
    }
    return m.collectionId === activeCapsuleFilter;
  });

  const sixMonthCount = memories.filter((m) => nowMs - new Date(m.savedAt).getTime() >= sixMonthsMs).length;

  container.innerHTML = `
    <div class="container-wide">
      <div class="section-header" style="margin-bottom:24px;">
        <div>
          <div style="font-size:0.82rem;color:var(--accent-violet);font-weight:600;margin-bottom:4px;">Temporal Video Library</div>
          <h1 style="font-size:1.85rem;">Time Capsule</h1>
          <p class="section-subtitle">Preserve video moments, personal reflections, and revisit dates for your future self.</p>
        </div>
        <div style="display:flex;gap:10px;flex-wrap:wrap;">
          <button type="button" class="btn btn-secondary" id="cap-new-col-btn">New Collection</button>
          <button type="button" class="btn btn-primary" id="cap-add-mem-btn">Save Memory</button>
        </div>
      </div>

      <!-- Smart Memory Prompts & Collection Filters -->
      <div class="filter-bar" role="tablist" aria-label="Time Capsule Filters">
        <button type="button" class="filter-tab ${activeCapsuleFilter === 'all' ? 'active' : ''}" data-cap-filter="all">
          All Memories (${memories.length})
        </button>
        <button type="button" class="filter-tab ${activeCapsuleFilter === 'six-months' ? 'active' : ''}" data-cap-filter="six-months">
          Saved 6+ Months Ago (${sixMonthCount})
        </button>
        <button type="button" class="filter-tab ${activeCapsuleFilter === 'due' ? 'active' : ''}" data-cap-filter="due">
          Ready to Revisit
        </button>
        ${collections.map((c) => `
          <button type="button" class="filter-tab ${activeCapsuleFilter === c.id ? 'active' : ''}" data-cap-filter="${escapeHtml(c.id)}">
            ${escapeHtml(c.name)}
          </button>
        `).join('')}
      </div>

      ${filtered.length ? `
        <div class="split-2col">
          ${filtered.map((mem) => {
            const vid = store.getVideoById(mem.videoId);
            const col = collections.find((c) => c.id === mem.collectionId);
            const savedDate = new Date(mem.savedAt).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
            const isSixMo = nowMs - new Date(mem.savedAt).getTime() >= sixMonthsMs;
            return `
              <article class="surface-card" style="display:flex;flex-direction:column;gap:14px;">
                <div style="display:grid;grid-template-columns:168px minmax(0,1fr);gap:14px;align-items:center;">
                  <div class="video-thumb-wrap" style="border-radius:var(--radius-sm);" data-jump-mem="${escapeHtml(mem.videoId)}" data-time="${mem.timestampSec}" role="button" tabindex="0">
                    ${vid ? renderThumbnailMarkup(vid) : ''}
                    <span class="video-duration">${formatDuration(mem.timestampSec)}</span>
                  </div>
                  <div style="min-width:0;">
                    <div style="font-size:0.78rem;color:var(--accent-blue);font-weight:600;margin-bottom:4px;">
                      ${escapeHtml(col?.name || 'Collection')} ${isSixMo ? '&middot; Saved 6+ months ago' : ''}
                    </div>
                    <h2 style="font-size:1.05rem;line-height:1.35;cursor:pointer;" data-jump-mem="${escapeHtml(mem.videoId)}" data-time="${mem.timestampSec}">
                      ${escapeHtml(vid?.title || 'Saved Video')}
                    </h2>
                    <div style="font-size:0.78rem;color:var(--text-muted);margin-top:6px;">
                      Saved ${escapeHtml(savedDate)} &middot; Revisit ${escapeHtml(mem.revisitDate || 'Anytime')}
                    </div>
                  </div>
                </div>
                <div style="padding:12px 14px;border-radius:var(--radius-sm);background:var(--bg-elevated);border:1px solid var(--border-subtle);font-size:0.88rem;color:var(--text-secondary);">
                  "${escapeHtml(mem.note)}"
                </div>
                <div style="display:flex;justify-content:space-between;align-items:center;">
                  <button type="button" class="btn btn-secondary btn-sm" data-jump-mem="${escapeHtml(mem.videoId)}" data-time="${mem.timestampSec}">
                    Revisit @ ${formatDuration(mem.timestampSec)}
                  </button>
                  <button type="button" class="btn btn-ghost btn-sm" data-del-mem="${escapeHtml(mem.id)}">Delete</button>
                </div>
              </article>
            `;
          }).join('')}
        </div>
      ` : `
        <div class="empty-state">
          <h3>No memories in this Time Capsule view</h3>
          <p>Save any video moment with a personal reflection note and revisit date to grow your archive.</p>
          <button type="button" class="btn btn-primary" id="cap-empty-add">Seal First Memory</button>
        </div>
      `}
    </div>
  `;

  container.querySelectorAll('[data-cap-filter]').forEach((tab) => {
    tab.addEventListener('click', () => {
      activeCapsuleFilter = tab.dataset.capFilter;
      renderCapsuleView(container, navigate);
    });
  });

  container.querySelectorAll('[data-jump-mem]').forEach((el) => {
    el.addEventListener('click', () => {
      navigate(`watch/${el.dataset.jumpMem}`, { t: el.dataset.time });
    });
  });

  container.querySelectorAll('[data-del-mem]').forEach((btn) => {
    btn.addEventListener('click', () => {
      store.deleteCapsuleMemory(btn.dataset.delMem);
      showToast('Memory removed from Time Capsule');
      renderCapsuleView(container, navigate);
    });
  });

  container.querySelector('#cap-new-col-btn')?.addEventListener('click', () => {
    openModal({
      title: 'Create Time Capsule Collection',
      bodyHtml: `
        <form id="cap-col-form">
          <div class="form-field">
            <label class="form-label" for="cc-name">Collection Name</label>
            <input id="cc-name" class="input" type="text" placeholder="e.g. Creative Breakthroughs" required />
          </div>
          <div class="form-field">
            <label class="form-label" for="cc-desc">Description</label>
            <textarea id="cc-desc" class="textarea" rows="2" placeholder="What kind of moments belong here?"></textarea>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-ghost" id="cc-cancel">Cancel</button>
            <button type="submit" class="btn btn-primary">Create Collection</button>
          </div>
        </form>
      `,
      onMount: (dialog, close) => {
        dialog.querySelector('#cc-cancel')?.addEventListener('click', close);
        dialog.querySelector('#cap-col-form')?.addEventListener('submit', (e) => {
          e.preventDefault();
          store.createCapsuleCollection(
            dialog.querySelector('#cc-name').value,
            dialog.querySelector('#cc-desc').value
          );
          showToast('Collection created');
          close();
          renderCapsuleView(container, navigate);
        });
      }
    });
  });

  const openMemoryModal = () => {
    const videos = store.getAllVideos();
    const defaultRevisit = new Date(Date.now() + 180 * 86400 * 1000).toISOString().slice(0, 10);
    openModal({
      title: 'Seal a Time Capsule Memory',
      bodyHtml: `
        <form id="cap-mem-form">
          <div class="form-field">
            <label class="form-label" for="cm-video">Video</label>
            <select id="cm-video" class="select">
              ${videos.map((v) => `<option value="${escapeHtml(v.id)}">${escapeHtml(v.title)}</option>`).join('')}
            </select>
          </div>
          <div class="form-field">
            <label class="form-label" for="cm-col">Collection</label>
            <select id="cm-col" class="select">
              ${collections.map((c) => `<option value="${escapeHtml(c.id)}">${escapeHtml(c.name)}</option>`).join('')}
            </select>
          </div>
          <div class="form-field">
            <label class="form-label" for="cm-sec">Timestamp (seconds)</label>
            <input id="cm-sec" class="input mono" type="number" min="0" value="60" />
          </div>
          <div class="form-field">
            <label class="form-label" for="cm-date">Revisit Date</label>
            <input id="cm-date" class="input mono" type="date" value="${defaultRevisit}" />
          </div>
          <div class="form-field">
            <label class="form-label" for="cm-note">Personal Note</label>
            <textarea id="cm-note" class="textarea" rows="3" placeholder="Write a message for your future self..." required></textarea>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-ghost" id="cm-cancel">Cancel</button>
            <button type="submit" class="btn btn-primary">Seal Memory</button>
          </div>
        </form>
      `,
      onMount: (dialog, close) => {
        dialog.querySelector('#cm-cancel')?.addEventListener('click', close);
        dialog.querySelector('#cap-mem-form')?.addEventListener('submit', (e) => {
          e.preventDefault();
          store.addCapsuleMemory({
            videoId: dialog.querySelector('#cm-video').value,
            collectionId: dialog.querySelector('#cm-col').value,
            timestampSec: Number(dialog.querySelector('#cm-sec').value),
            revisitDate: dialog.querySelector('#cm-date').value,
            note: dialog.querySelector('#cm-note').value
          });
          showToast('Memory sealed in Time Capsule');
          close();
          renderCapsuleView(container, navigate);
        });
      }
    });
  };

  container.querySelector('#cap-add-mem-btn')?.addEventListener('click', openMemoryModal);
  container.querySelector('#cap-empty-add')?.addEventListener('click', openMemoryModal);
}
