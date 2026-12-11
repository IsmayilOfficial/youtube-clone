import { store } from '../store.js';
import {
  escapeHtml,
  formatDuration,
  renderThumbnailMarkup,
  renderVideoCard,
  showToast
} from '../components.js';

export function renderLearnView(container, navigate) {
  const paths = store.getLearningPaths();
  const activePath = paths.find((p) => p.id === store.state.learn.activePathId) || paths[0];
  const completedSet = new Set(store.state.learn.completedLessons);
  const completedInPath = activePath.lessons.filter((l) => completedSet.has(l.id)).length;
  const pct = Math.round((completedInPath / activePath.lessons.length) * 100);

  const bookmarkedVideos = store.state.learn.bookmarks
    .map((id) => store.getVideoById(id))
    .filter(Boolean);

  const notes = store.state.learn.notes
    .map((n) => ({ ...n, video: store.getVideoById(n.videoId) }))
    .filter((n) => Boolean(n.video));

  container.innerHTML = `
    <div class="container-wide">
      <div class="section-header" style="margin-bottom:24px;">
        <div>
          <div style="font-size:0.82rem;color:var(--accent-blue);font-weight:600;margin-bottom:4px;">Structured Knowledge Journeys</div>
          <h1 style="font-size:1.85rem;">ИСИTube Learn</h1>
          <p class="section-subtitle">Follow curated video paths, capture timestamped notes, and verify mastery with mini-quizzes.</p>
        </div>
        <div class="surface-card" style="padding:14px 20px;display:flex;gap:24px;align-items:center;">
          <div>
            <div style="font-size:0.76rem;color:var(--text-muted);">Learning Streak</div>
            <div class="mono" style="font-size:1.25rem;font-weight:700;color:var(--accent-blue);">${store.state.user.learningStreakDays} days</div>
          </div>
          <div style="width:1px;height:32px;background:var(--border-subtle);"></div>
          <div>
            <div style="font-size:0.76rem;color:var(--text-muted);">Completed Lessons</div>
            <div class="mono" style="font-size:1.25rem;font-weight:700;">${completedSet.size}</div>
          </div>
        </div>
      </div>

      <!-- Path Selector Tabs -->
      <div class="filter-bar" role="tablist" aria-label="Learning Paths">
        ${paths.map((p) => `
          <button
            type="button"
            role="tab"
            aria-selected="${p.id === activePath.id}"
            class="filter-tab ${p.id === activePath.id ? 'active' : ''}"
            data-select-path="${escapeHtml(p.id)}"
          >${escapeHtml(p.title)}</button>
        `).join('')}
      </div>

      <!-- Active Learning Journey -->
      <section class="surface-card" style="margin-bottom:32px;">
        <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-end;gap:16px;margin-bottom:18px;">
          <div>
            <div style="font-size:0.82rem;color:var(--text-muted);margin-bottom:4px;">${escapeHtml(activePath.level)} &middot; ${escapeHtml(activePath.estimatedHours)}</div>
            <h2 style="font-size:1.4rem;">${escapeHtml(activePath.title)}</h2>
            <p style="font-size:0.9rem;color:var(--text-secondary);margin-top:4px;">${escapeHtml(activePath.subtitle)}</p>
          </div>
          <div style="min-width:220px;text-align:right;">
            <div class="mono" style="font-size:0.86rem;color:var(--text-secondary);margin-bottom:6px;">
              ${completedInPath} of ${activePath.lessons.length} lessons completed (${pct}%)
            </div>
            <div class="progress-track">
              <div class="progress-fill" style="width:${pct}%"></div>
            </div>
          </div>
        </div>

        <!-- Journey Steps -->
        <div style="display:flex;flex-direction:column;gap:14px;">
          ${activePath.lessons.map((lesson) => {
            const vid = store.getVideoById(lesson.videoId);
            const isDone = completedSet.has(lesson.id);
            const quizScore = vid ? store.state.learn.quizScores[vid.id] : null;

            return `
              <div style="display:grid;grid-template-columns:minmax(0,1fr) auto;gap:16px;align-items:center;padding:16px;border-radius:var(--radius-md);background:var(--bg-elevated);border:1px solid ${isDone ? 'rgba(16,185,129,0.35)' : 'var(--border-subtle)'};">
                <div style="display:flex;gap:16px;align-items:center;min-width:0;">
                  <div class="mono" style="width:42px;height:42px;border-radius:10px;display:flex;align-items:center;justify-content:center;font-weight:700;flex-shrink:0;background:${isDone ? 'rgba(16,185,129,0.16)' : 'rgba(139,92,246,0.16)'};color:${isDone ? 'var(--status-success)' : '#DDD6FE'};">
                    ${isDone ? 'Done' : escapeHtml(lesson.step)}
                  </div>
                  <div style="min-width:0;">
                    <div style="font-weight:700;font-size:1rem;">${escapeHtml(lesson.title)}</div>
                    <div style="font-size:0.85rem;color:var(--text-secondary);margin-top:2px;">${escapeHtml(lesson.summary)}</div>
                    ${vid ? `
                      <div style="font-size:0.78rem;color:var(--text-muted);margin-top:6px;">
                        ${escapeHtml(vid.title)} &middot; <span class="mono">${formatDuration(vid.durationSec)}</span>
                        ${quizScore ? ` &middot; <span style="color:${quizScore.correct ? 'var(--status-success)' : 'var(--status-warning)'};">${quizScore.correct ? 'Quiz Passed' : 'Quiz Attempted'}</span>` : ''}
                      </div>
                    ` : ''}
                  </div>
                </div>
                <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end;">
                  ${vid ? `<button type="button" class="btn btn-primary btn-sm" data-watch-lesson="${escapeHtml(vid.id)}">Watch Lesson</button>` : ''}
                  <button type="button" class="btn ${isDone ? 'btn-active-accent' : 'btn-secondary'} btn-sm" data-toggle-lesson="${escapeHtml(lesson.id)}">
                    ${isDone ? 'Completed' : 'Mark Complete'}
                  </button>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </section>

      <!-- Mini-Quizzes & Timestamped Notes -->
      <section class="split-2col" style="margin-bottom:32px;">
        <div class="surface-card">
          <h2 style="font-size:1.15rem;margin-bottom:6px;">Path Checkpoint Quizzes</h2>
          <p style="font-size:0.86rem;color:var(--text-secondary);margin-bottom:16px;">Test your understanding for each lesson in ${escapeHtml(activePath.title)}.</p>
          <div style="display:flex;flex-direction:column;gap:16px;">
            ${activePath.lessons.map((l) => {
              const vid = store.getVideoById(l.videoId);
              if (!vid?.quiz) return '';
              const res = store.state.learn.quizScores[vid.id];
              return `
                <div style="padding:14px;border-radius:var(--radius-sm);background:var(--bg-elevated);border:1px solid var(--border-subtle);">
                  <div style="font-size:0.76rem;color:var(--accent-blue);font-weight:600;margin-bottom:4px;">Lesson ${escapeHtml(l.step)} &middot; ${escapeHtml(l.title)}</div>
                  <div style="font-weight:600;font-size:0.9rem;margin-bottom:10px;">${escapeHtml(vid.quiz.question)}</div>
                  <div style="display:flex;flex-direction:column;gap:6px;">
                    ${vid.quiz.options.map((opt, idx) => {
                      const picked = res?.selectedIndex === idx;
                      const isCorrect = idx === vid.quiz.correctIndex;
                      let style = '';
                      if (res && picked) {
                        style = isCorrect
                          ? 'border-color:var(--status-success);background:rgba(16,185,129,0.14);'
                          : 'border-color:var(--status-danger);background:rgba(239,68,68,0.14);';
                      }
                      return `<button type="button" class="btn btn-ghost btn-sm" style="justify-content:flex-start;text-align:left;white-space:normal;${style}" data-learn-quiz="${escapeHtml(vid.id)}" data-opt="${idx}">${escapeHtml(opt)}</button>`;
                    }).join('')}
                  </div>
                  ${res ? `<p style="font-size:0.8rem;color:var(--text-secondary);margin-top:8px;">${res.correct ? 'Correct — ' : 'Review — '}${escapeHtml(vid.quiz.explanation)}</p>` : ''}
                </div>
              `;
            }).join('')}
          </div>
        </div>

        <div class="surface-card">
          <h2 style="font-size:1.15rem;margin-bottom:6px;">Timestamped Study Notes</h2>
          <p style="font-size:0.86rem;color:var(--text-secondary);margin-bottom:16px;">Jump straight back to the exact video second where you captured an insight.</p>
          ${notes.length ? `
            <div style="display:flex;flex-direction:column;gap:12px;">
              ${notes.map((n) => `
                <div style="padding:14px;border-radius:var(--radius-sm);background:var(--bg-elevated);border:1px solid var(--border-subtle);">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;">
                    <span style="font-size:0.84rem;font-weight:700;">${escapeHtml(n.video.title)}</span>
                    <button type="button" class="text-link-btn mono" data-jump-note="${escapeHtml(n.video.id)}" data-time="${n.timeSec}">
                      Play @ ${formatDuration(n.timeSec)}
                    </button>
                  </div>
                  <p style="font-size:0.86rem;color:var(--text-secondary);margin-bottom:8px;">${escapeHtml(n.text)}</p>
                  <button type="button" class="text-link-btn" style="color:var(--text-muted);font-size:0.76rem;" data-del-note="${escapeHtml(n.id)}">Delete note</button>
                </div>
              `).join('')}
            </div>
          ` : `
            <div class="empty-state" style="padding:28px;">
              <h3>No study notes captured yet</h3>
              <p>Open any lesson and add timestamped notes in the right-hand Learning panel.</p>
            </div>
          `}
        </div>
      </section>

      <!-- Bookmarked Lessons & Timestamp Bookmarks -->
      <section class="section-block">
        <div class="section-header">
          <div>
            <h2 class="section-title">Bookmarked Moments & Study Videos</h2>
            <p class="section-subtitle tabular-nums">
              ${(store.state.videoBookmarks || []).length} timestamp bookmarks &middot; ${bookmarkedVideos.length} pinned videos
            </p>
          </div>
        </div>
        ${(store.state.videoBookmarks || []).length ? `
          <div class="split-2col" style="margin-bottom:24px;">
            ${(store.state.videoBookmarks || []).map((bm) => {
              const bvid = store.getVideoById(bm.videoId);
              if (!bvid) return '';
              return `
                <div class="surface-card" style="display:flex;flex-direction:column;gap:8px;">
                  <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                    <span style="font-size:0.82rem;color:var(--accent-blue);font-weight:600;">${escapeHtml(bvid.title)}</span>
                    <button type="button" class="text-link-btn mono" data-jump-note="${escapeHtml(bvid.id)}" data-time="${bm.timeSec}">
                      Play @ ${formatDuration(bm.timeSec)}
                    </button>
                  </div>
                  <div style="font-weight:700;font-size:0.95rem;">${escapeHtml(bm.label)}</div>
                  ${bm.note ? `<p style="font-size:0.85rem;color:var(--text-secondary);">${escapeHtml(bm.note)}</p>` : ''}
                </div>
              `;
            }).join('')}
          </div>
        ` : ''}
        ${bookmarkedVideos.length
          ? `<div class="video-grid">${bookmarkedVideos.map((v) => renderVideoCard(v)).join('')}</div>`
          : `<div class="empty-state">
              <h3>No pinned study videos</h3>
              <p>Click "Pin Video" while watching any video to pin it to your Learning reference shelf.</p>
            </div>`
        }
      </section>
    </div>
  `;

  container.querySelectorAll('[data-select-path]').forEach((btn) => {
    btn.addEventListener('click', () => {
      store.setActivePath(btn.dataset.selectPath);
      renderLearnView(container, navigate);
    });
  });

  container.querySelectorAll('[data-watch-lesson]').forEach((btn) => {
    btn.addEventListener('click', () => {
      store.setLearningMode(true);
      navigate(`watch/${btn.dataset.watchLesson}`);
    });
  });

  container.querySelectorAll('[data-toggle-lesson]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const done = store.toggleLessonComplete(btn.dataset.toggleLesson);
      showToast(done ? 'Lesson marked complete!' : 'Lesson marked incomplete');
      renderLearnView(container, navigate);
    });
  });

  container.querySelectorAll('[data-learn-quiz]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const vidId = btn.dataset.learnQuiz;
      const optIdx = Number(btn.dataset.opt);
      const vid = store.getVideoById(vidId);
      if (!vid?.quiz) return;
      const correct = optIdx === vid.quiz.correctIndex;
      store.saveQuizResult(vidId, optIdx, correct);
      showToast(correct ? 'Checkpoint passed!' : 'Incorrect option — check explanation');
      renderLearnView(container, navigate);
    });
  });

  container.querySelectorAll('[data-jump-note]').forEach((btn) => {
    btn.addEventListener('click', () => {
      navigate(`watch/${btn.dataset.jumpNote}`, { t: btn.dataset.time });
    });
  });

  container.querySelectorAll('[data-del-note]').forEach((btn) => {
    btn.addEventListener('click', () => {
      store.deleteNote(btn.dataset.delNote);
      showToast('Note removed');
      renderLearnView(container, navigate);
    });
  });
}
