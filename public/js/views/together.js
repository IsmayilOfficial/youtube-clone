import { store } from '../store.js';
import { createVideoPlayer } from '../player.js';
import { escapeHtml, formatDuration, showToast } from '../components.js';

let activeSocket = null;
let roomPlayer = null;
let currentRoomState = null;
let reconnectTimer = null;
let joinedNickname = '';
let togetherKeyHandler = null;

export function cleanupTogetherView() {
  if (togetherKeyHandler) {
    window.removeEventListener('keydown', togetherKeyHandler);
    togetherKeyHandler = null;
  }
  if (reconnectTimer) {
    clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }
  if (activeSocket) {
    try { activeSocket.close(); } catch {}
    activeSocket = null;
  }
  if (roomPlayer) {
    roomPlayer.destroy();
    roomPlayer = null;
  }
  currentRoomState = null;
  joinedNickname = '';
}

export async function renderTogetherView(container, navigate, queryParams = {}) {
  cleanupTogetherView();

  const initialCode = (queryParams.room || '').trim().toUpperCase();
  let availableRooms = [];
  try {
    const res = await fetch('/api/rooms');
    const data = await res.json();
    availableRooms = data.rooms || [];
  } catch {
    availableRooms = [];
  }

  if (!initialCode) {
    renderLobby(container, navigate, availableRooms, queryParams.videoId);
    return;
  }

  renderNicknameGate(container, navigate, initialCode, queryParams.videoId);
}

function renderLobby(container, navigate, availableRooms, defaultVideoId) {
  const videos = store.getAllVideos();

  container.innerHTML = `
    <div class="container-wide">
      <div class="section-header" style="margin-bottom:20px;">
        <div>
          <div style="font-size:0.82rem;color:var(--accent-blue);font-weight:600;margin-bottom:4px;">Collaborative Viewing</div>
          <h1 style="font-size:1.85rem;">ИСИTube Together</h1>
          <p class="section-subtitle">Create a watch room, invite friends via link, and watch videos with synchronized playback and live room chat.</p>
        </div>
      </div>

      <div class="surface-card" style="margin-bottom:24px;border-color:rgba(56,189,248,0.28);padding:14px 18px;font-size:0.86rem;color:var(--text-secondary);">
        <strong style="color:var(--text-primary);">Real-Time WebSocket Room Server:</strong>
        Watch rooms synchronize playback, participants, and chat over live WebSockets on port 3000. Open a room link in a second browser tab to test multi-user sync directly. Room state is stored in server memory for demonstration and resets if the server restarts.
      </div>

      <div class="split-2col" style="margin-bottom:32px;">
        <section class="surface-card">
          <h2 style="font-size:1.2rem;margin-bottom:6px;">Create a Watch Room</h2>
          <p style="font-size:0.86rem;color:var(--text-secondary);margin-bottom:16px;">Pick a starting video and generate an instant shareable room code.</p>
          <form id="together-create-form">
            <div class="form-field">
              <label class="form-label" for="tr-title">Room Title</label>
              <input id="tr-title" class="input" type="text" placeholder="e.g. Evening Design Systems Watch Party" required />
            </div>
            <div class="form-field">
              <label class="form-label" for="tr-video">Initial Video</label>
              <select id="tr-video" class="select">
                ${videos.map((v) => `<option value="${escapeHtml(v.id)}" ${v.id === defaultVideoId ? 'selected' : ''}>${escapeHtml(v.title)}</option>`).join('')}
              </select>
            </div>
            <button type="submit" class="btn btn-primary">Create & Enter Room</button>
          </form>
        </section>

        <section class="surface-card">
          <h2 style="font-size:1.2rem;margin-bottom:6px;">Join an Existing Room</h2>
          <p style="font-size:0.86rem;color:var(--text-secondary);margin-bottom:16px;">Enter a room code shared by a friend or host.</p>
          <form id="together-join-form" style="display:flex;gap:10px;margin-bottom:22px;">
            <input id="tr-join-code" class="input mono" type="text" placeholder="e.g. LAB-404" required />
            <button type="submit" class="btn btn-secondary">Join Room</button>
          </form>

          <div style="font-size:0.82rem;font-weight:700;color:var(--text-muted);margin-bottom:10px;">Active Rooms on Server</div>
          <div style="display:flex;flex-direction:column;gap:8px;">
            ${availableRooms.length ? availableRooms.map((r) => `
              <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding:10px 12px;border-radius:var(--radius-sm);background:var(--bg-elevated);border:1px solid var(--border-subtle);">
                <div style="min-width:0;">
                  <div style="font-weight:700;font-size:0.9rem;">${escapeHtml(r.title)}</div>
                  <div style="font-size:0.78rem;color:var(--text-muted);">
                    <span class="mono">${escapeHtml(r.code)}</span> &middot; Host: ${escapeHtml(r.hostName)} &middot; <span class="tabular-nums">${r.participantCount} online</span>
                  </div>
                </div>
                <button type="button" class="btn btn-secondary btn-sm" data-enter-room="${escapeHtml(r.code)}">Join</button>
              </div>
            `).join('') : `<p style="font-size:0.85rem;color:var(--text-muted);">No rooms listed yet. Create one on the left!</p>`}
          </div>
        </section>
      </div>
    </div>
  `;

  container.querySelector('#together-create-form')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const title = container.querySelector('#tr-title').value;
    const videoId = container.querySelector('#tr-video').value;
    try {
      const res = await fetch('/api/rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title, videoId, hostName: store.state.user.name })
      });
      const data = await res.json();
      if (data.room?.code) {
        navigate('together', { room: data.room.code });
      }
    } catch {
      showToast('Could not reach room server');
    }
  });

  container.querySelector('#together-join-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const code = container.querySelector('#tr-join-code').value.trim().toUpperCase();
    if (code) navigate('together', { room: code });
  });

  container.querySelectorAll('[data-enter-room]').forEach((btn) => {
    btn.addEventListener('click', () => {
      navigate('together', { room: btn.dataset.enterRoom });
    });
  });
}

function renderNicknameGate(container, navigate, roomCode, fallbackVideoId) {
  const defaultNickname = store.state.user.name || '';
  container.innerHTML = `
    <div class="container-wide">
      <div class="surface-card" style="max-width:480px;margin:40px auto;padding:28px;">
        <div style="font-size:0.82rem;color:var(--accent-blue);font-weight:600;margin-bottom:4px;">ИСИTube Together</div>
        <h1 style="font-size:1.5rem;margin-bottom:8px;">Join Room <span class="mono">${escapeHtml(roomCode)}</span></h1>
        <p style="font-size:0.88rem;color:var(--text-secondary);margin-bottom:18px;">
          Choose a nickname to display in the participant list and room chat. The first participant becomes the room host.
        </p>
        <form id="room-nickname-form">
          <div class="form-field">
            <label class="form-label" for="room-nickname-input">Your Nickname</label>
            <input
              id="room-nickname-input"
              class="input"
              type="text"
              maxlength="40"
              value="${escapeHtml(defaultNickname)}"
              placeholder="Enter your nickname..."
              required
            />
          </div>
          <div style="display:flex;gap:10px;justify-content:flex-end;margin-top:18px;">
            <button type="button" class="btn btn-ghost" id="room-nick-cancel">Back to Lobby</button>
            <button type="submit" class="btn btn-primary" id="room-nick-join-btn">Join Room</button>
          </div>
        </form>
      </div>
    </div>
  `;

  const input = container.querySelector('#room-nickname-input');
  input?.focus();
  input?.select();

  container.querySelector('#room-nick-cancel')?.addEventListener('click', () => {
    navigate('together');
  });

  container.querySelector('#room-nickname-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const nickname = (input?.value || '').trim().slice(0, 40);
    if (!nickname) {
      showToast('Please enter a nickname to join');
      input?.focus();
      return;
    }
    joinedNickname = nickname;
    renderRoomWorkspace(container, navigate, roomCode, fallbackVideoId, nickname);
  });
}

function renderRoomWorkspace(container, navigate, roomCode, fallbackVideoId, nickname) {
  const allVideos = store.getAllVideos();

  container.innerHTML = `
    <div class="container-wide">
      <div class="section-header" style="margin-bottom:18px;">
        <div>
          <div style="display:flex;align-items:center;gap:12px;margin-bottom:4px;flex-wrap:wrap;">
            <span class="live-indicator" id="room-conn-status">
              <span class="live-indicator-dot"></span>
              <span id="room-conn-text">Connecting to room ${escapeHtml(roomCode)}...</span>
            </span>
            <span id="room-role-badge" class="room-role-badge">Connecting...</span>
          </div>
          <h1 style="font-size:1.5rem;" id="room-heading">Watch Room &middot; <span class="mono">${escapeHtml(roomCode)}</span></h1>
        </div>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="btn btn-secondary btn-sm" id="room-copy-link">Copy Room Link</button>
          <a href="/#/together?room=${encodeURIComponent(roomCode)}" target="_blank" rel="noopener" class="btn btn-secondary btn-sm">Open 2nd Tab to Test Sync</a>
          <button type="button" class="btn btn-ghost btn-sm" id="room-leave-btn">Leave Room</button>
        </div>
      </div>

      <div class="watch-layout">
        <div>
          <div id="together-player-mount">
            <div class="skeleton" style="aspect-ratio:16/9;width:100%;"></div>
          </div>

          <div class="surface-card" style="margin-top:16px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;">
            <div>
              <div style="font-size:0.78rem;color:var(--text-muted);" id="room-control-hint">Now Watching in Sync</div>
              <div style="font-weight:700;font-size:1.05rem;" id="room-video-title">Loading room video...</div>
            </div>
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              <select id="room-video-select" class="select" style="width:auto;min-width:220px;" aria-label="Switch room video" disabled>
                ${allVideos.map((v) => `<option value="${escapeHtml(v.id)}">${escapeHtml(v.title)}</option>`).join('')}
              </select>
              <button type="button" class="btn btn-secondary btn-sm" id="room-switch-vid-btn" disabled>Switch Video</button>
            </div>
          </div>

          <section class="surface-card" style="margin-top:16px;" aria-label="Shared Room Queue">
            <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:12px;margin-bottom:12px;">
              <div>
                <h2 style="font-size:1rem;">Shared Room Queue</h2>
                <div style="font-size:0.78rem;color:var(--text-muted);" id="room-queue-subtitle">Up Next &middot; <span class="mono" id="room-queue-count">0 queued</span></div>
              </div>
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                <select id="room-queue-select" class="select" style="width:auto;min-width:200px;" aria-label="Pick video to queue" disabled>
                  ${allVideos.map((v) => `<option value="${escapeHtml(v.id)}">${escapeHtml(v.title)}</option>`).join('')}
                </select>
                <button type="button" class="btn btn-secondary btn-sm" id="room-queue-add-btn" disabled>Add to Queue</button>
                <button type="button" class="btn btn-primary btn-sm" id="room-queue-next-btn" disabled>Play Next</button>
              </div>
            </div>
            <div id="room-queue-list" style="display:flex;flex-direction:column;gap:8px;"></div>
          </section>
        </div>

        <aside style="display:flex;flex-direction:column;gap:16px;">
          <!-- Participants -->
          <div class="surface-card">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
              <h2 style="font-size:1rem;">Participants</h2>
              <span class="mono" style="font-size:0.82rem;color:var(--accent-blue);" id="room-part-count">0 online</span>
            </div>
            <div id="room-participants-list" style="display:flex;flex-direction:column;gap:6px;font-size:0.86rem;"></div>
          </div>

          <!-- Room Chat -->
          <div class="surface-card" style="display:flex;flex-direction:column;height:420px;">
            <h2 style="font-size:1rem;margin-bottom:10px;">Room Chat</h2>
            <div id="room-chat-log" style="flex:1;overflow-y:auto;display:flex;flex-direction:column;gap:8px;padding-right:4px;margin-bottom:12px;"></div>
            <form id="room-chat-form" style="display:flex;gap:8px;">
              <input id="room-chat-input" class="input" type="text" placeholder="Message room..." required />
              <button type="submit" class="btn btn-primary btn-sm">Send</button>
            </form>
          </div>
        </aside>
      </div>
    </div>
  `;

  const connStatus = container.querySelector('#room-conn-status');
  const connText = container.querySelector('#room-conn-text');
  const roleBadgeEl = container.querySelector('#room-role-badge');
  const controlHintEl = container.querySelector('#room-control-hint');
  const roomHeading = container.querySelector('#room-heading');
  const videoTitleEl = container.querySelector('#room-video-title');
  const videoSelectEl = container.querySelector('#room-video-select');
  const switchVidBtn = container.querySelector('#room-switch-vid-btn');
  const queueSelectEl = container.querySelector('#room-queue-select');
  const queueAddBtn = container.querySelector('#room-queue-add-btn');
  const queueNextBtn = container.querySelector('#room-queue-next-btn');
  const queueCountEl = container.querySelector('#room-queue-count');
  const queueListEl = container.querySelector('#room-queue-list');
  const partCountEl = container.querySelector('#room-part-count');
  const partListEl = container.querySelector('#room-participants-list');
  const chatLogEl = container.querySelector('#room-chat-log');

  function isSelfHost() {
    return Boolean(
      currentRoomState &&
      currentRoomState.selfId &&
      currentRoomState.hostId &&
      currentRoomState.selfId === currentRoomState.hostId
    );
  }

  function renderQueue(queue = []) {
    const items = Array.isArray(queue) ? queue : [];
    const host = isSelfHost();
    if (queueCountEl) queueCountEl.textContent = `${items.length} queued`;
    if (queueNextBtn) queueNextBtn.disabled = !host || items.length === 0;
    if (!queueListEl) return;

    if (!items.length) {
      queueListEl.innerHTML = `<p style="font-size:0.84rem;color:var(--text-muted);">${host ? 'Queue is empty. Add videos above to line up what plays next for everyone.' : 'No upcoming videos queued yet. The host manages the shared queue.'}</p>`;
      return;
    }

    queueListEl.innerHTML = items.map((entry, idx) => {
      const vid = store.getVideoById(entry.videoId);
      const title = vid?.title || entry.videoId;
      const dur = vid ? formatDuration(vid.durationSec) : '--:--';
      return `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;padding:8px 12px;border-radius:var(--radius-sm);background:var(--bg-elevated);border:1px solid var(--border-subtle);">
          <div style="display:flex;align-items:center;gap:10px;min-width:0;">
            <span class="mono" style="font-size:0.78rem;color:var(--accent-blue);min-width:20px;">#${idx + 1}</span>
            <div style="min-width:0;">
              <div style="font-weight:600;font-size:0.88rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(title)}</div>
              <div class="mono" style="font-size:0.74rem;color:var(--text-muted);">${escapeHtml(dur)}</div>
            </div>
          </div>
          ${host ? `
            <div style="display:flex;gap:6px;flex-shrink:0;">
              <button type="button" class="btn btn-secondary btn-sm" data-queue-play="${escapeHtml(entry.id)}" data-queue-vid="${escapeHtml(entry.videoId)}">Play Now</button>
              <button type="button" class="btn btn-ghost btn-sm" data-queue-remove="${escapeHtml(entry.id)}">Remove</button>
            </div>
          ` : ''}
        </div>
      `;
    }).join('');

    queueListEl.querySelectorAll('[data-queue-play]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!isSelfHost() || activeSocket?.readyState !== WebSocket.OPEN) return;
        activeSocket.send(JSON.stringify({
          type: 'video:change',
          payload: {
            videoId: btn.dataset.queueVid,
            fromQueueEntryId: btn.dataset.queuePlay
          }
        }));
      });
    });

    queueListEl.querySelectorAll('[data-queue-remove]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!isSelfHost() || activeSocket?.readyState !== WebSocket.OPEN) return;
        activeSocket.send(JSON.stringify({
          type: 'queue:remove',
          payload: { entryId: btn.dataset.queueRemove }
        }));
      });
    });
  }

  function updateHostControlsUi() {
    const host = isSelfHost();
    if (videoSelectEl) videoSelectEl.disabled = !host;
    if (switchVidBtn) switchVidBtn.disabled = !host;
    if (queueSelectEl) queueSelectEl.disabled = !host;
    if (queueAddBtn) queueAddBtn.disabled = !host;
    if (roomPlayer) roomPlayer.setControlsEnabled(host);

    if (roleBadgeEl) {
      roleBadgeEl.textContent = host
        ? 'Role: Host (Playback, Speed & Queue Control)'
        : `Role: Viewer (Host: ${currentRoomState?.hostName || 'Host'})`;
      roleBadgeEl.classList.toggle('is-host', host);
    }
    if (controlHintEl) {
      controlHintEl.textContent = host
        ? 'You are Host · Play, pause, seek, speed & queue sync for everyone'
        : `Synced to ${currentRoomState?.hostName || 'Host'} · Only host controls playback, speed & queue`;
    }
    renderQueue(currentRoomState?.queue || []);
  }

  function renderParticipants(participants) {
    const selfIsHost = isSelfHost();
    partCountEl.textContent = `${participants.length} online`;
    partListEl.innerHTML = participants.length
      ? participants.map((p) => {
          const isMe = p.id === currentRoomState?.selfId;
          const isParticipantHost = p.id === currentRoomState?.hostId;
          const tags = [isParticipantHost ? 'Host' : 'Viewer'];
          if (isMe) tags.push('You');
          return `
            <div style="padding:6px 10px;border-radius:var(--radius-sm);background:var(--bg-elevated);display:flex;justify-content:space-between;align-items:center;gap:8px;">
              <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeHtml(p.name)}</span>
              <div style="display:flex;align-items:center;gap:8px;flex-shrink:0;">
                <span style="font-size:0.75rem;color:${isParticipantHost ? 'var(--accent-blue)' : 'var(--text-muted)'};font-weight:${isParticipantHost ? '700' : '500'};">${escapeHtml(tags.join(' · '))}</span>
                ${selfIsHost && !isParticipantHost && !isMe ? `
                  <button type="button" class="btn btn-secondary btn-sm" style="padding:2px 8px;font-size:0.74rem;" data-transfer-host="${escapeHtml(p.id)}">Make Host</button>
                ` : ''}
              </div>
            </div>
          `;
        }).join('')
      : `<span style="color:var(--text-muted);">Waiting for participants...</span>`;

    partListEl.querySelectorAll('[data-transfer-host]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (!isSelfHost() || activeSocket?.readyState !== WebSocket.OPEN) return;
        activeSocket.send(JSON.stringify({
          type: 'room:transfer_host',
          payload: { targetId: btn.dataset.transferHost }
        }));
      });
    });
  }

  function appendChatMessage(msg) {
    if (!msg || !chatLogEl || chatLogEl.querySelector(`[data-msg-id="${CSS.escape(msg.id)}"]`)) return;
    const div = document.createElement('div');
    div.dataset.msgId = msg.id;
    div.style.padding = msg.isSystem ? '6px 8px' : '8px 10px';
    div.style.borderRadius = 'var(--radius-sm)';
    div.style.background = msg.isSystem ? 'transparent' : 'var(--bg-elevated)';
    div.style.fontSize = '0.84rem';
    if (msg.isSystem) {
      div.style.color = 'var(--text-muted)';
      div.textContent = msg.text;
    } else {
      const time = new Date(msg.timestamp || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      div.innerHTML = `
        <div style="display:flex;justify-content:space-between;margin-bottom:2px;">
          <strong style="font-size:0.8rem;color:var(--accent-blue);">${escapeHtml(msg.author)}</strong>
          <span class="mono" style="font-size:0.72rem;color:var(--text-muted);">${escapeHtml(time)}</span>
        </div>
        <div style="color:var(--text-primary);">${escapeHtml(msg.text)}</div>
      `;
    }
    chatLogEl.appendChild(div);
    chatLogEl.scrollTop = chatLogEl.scrollHeight;
  }

  function mountRoomPlayer(videoId, initialTime = 0, isPlaying = false, initialPlaybackRate = 1) {
    const vid = store.getVideoById(videoId) || allVideos[0];
    if (!vid) return;
    if (roomPlayer) roomPlayer.destroy();
    videoTitleEl.textContent = vid.title;
    if (videoSelectEl) videoSelectEl.value = vid.id;

    const mount = container.querySelector('#together-player-mount');
    roomPlayer = createVideoPlayer(mount, {
      video: vid,
      initialTime,
      autoPlay: isPlaying,
      initialVolume: store.state.ui.playerVolume,
      initialMuted: store.state.ui.playerMuted,
      initialPlaybackRate,
      controlsEnabled: isSelfHost(),
      onVolumeChange: ({ volume, muted }) => {
        store.setPlayerVolume(volume);
        store.setPlayerMuted(muted);
      },
      onPlaybackRateChange: (rate) => {
        if (!isSelfHost()) return;
        if (currentRoomState) currentRoomState.playbackRate = rate;
        if (activeSocket?.readyState === WebSocket.OPEN) {
          activeSocket.send(JSON.stringify({
            type: 'player:sync',
            payload: {
              isPlaying: roomPlayer ? roomPlayer.isPlaying() : false,
              currentTime: roomPlayer ? roomPlayer.getCurrentTime() : 0,
              playbackRate: rate
            }
          }));
        }
      },
      onStateChange: ({ isPlaying: nextPlay, currentTime: nextTime }) => {
        if (!isSelfHost()) return;
        if (activeSocket?.readyState === WebSocket.OPEN) {
          activeSocket.send(JSON.stringify({
            type: 'player:sync',
            payload: {
              isPlaying: nextPlay,
              currentTime: nextTime,
              playbackRate: roomPlayer ? roomPlayer.getPlaybackRate() : 1
            }
          }));
        }
      },
      onEnded: () => {
        if (!isSelfHost()) return;
        if (currentRoomState?.queue?.length && activeSocket?.readyState === WebSocket.OPEN) {
          activeSocket.send(JSON.stringify({ type: 'queue:next', payload: {} }));
        }
      }
    });
    updateHostControlsUi();
  }

  function connectSocket() {
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${proto}//${window.location.host}/ws`);
    activeSocket = ws;

    ws.addEventListener('open', () => {
      if (connStatus) connStatus.style.color = 'var(--status-success)';
      if (connText) connText.textContent = `Live Room Sync · ${roomCode}`;
      ws.send(JSON.stringify({
        type: 'room:join',
        payload: {
          code: roomCode,
          userName: nickname || joinedNickname,
          videoId: fallbackVideoId || 'vid-web-arch'
        }
      }));
    });

    ws.addEventListener('message', (event) => {
      let msg;
      try { msg = JSON.parse(event.data); } catch { return; }
      const { type, payload } = msg;

      if (type === 'room:state') {
        currentRoomState = payload;
        if (roomHeading) roomHeading.textContent = payload.title || `Watch Room · ${roomCode}`;
        renderParticipants(payload.participants || []);
        if (chatLogEl) chatLogEl.innerHTML = '';
        (payload.messages || []).forEach(appendChatMessage);
        mountRoomPlayer(payload.videoId, payload.currentTime, payload.isPlaying, payload.playbackRate || 1);
      } else if (type === 'room:presence') {
        const wasHost = isSelfHost();
        if (currentRoomState) {
          if (payload.hostId !== undefined) currentRoomState.hostId = payload.hostId;
          if (payload.hostName !== undefined) currentRoomState.hostName = payload.hostName;
          currentRoomState.participants = payload.participants || [];
        }
        renderParticipants(payload.participants || []);
        updateHostControlsUi();
        const sysList = Array.isArray(payload.systemMessages)
          ? payload.systemMessages
          : (payload.systemMessage ? [payload.systemMessage] : []);
        const wasManualTransfer = sysList.some((m) => String(m?.text || '').includes('transferred host controls'));
        if (!wasHost && isSelfHost()) {
          showToast(wasManualTransfer ? 'Host controls were transferred to you' : 'Previous host left — you are now the room host');
        } else if (wasHost && !isSelfHost()) {
          showToast(`Transferred host controls to ${payload.hostName || 'viewer'}`);
        }
        sysList.forEach(appendChatMessage);
      } else if (type === 'player:sync') {
        if (currentRoomState && payload.playbackRate !== undefined) {
          currentRoomState.playbackRate = payload.playbackRate;
        }
        roomPlayer?.applyRemoteSync({
          isPlaying: payload.isPlaying,
          currentTime: payload.currentTime,
          playbackRate: payload.playbackRate
        });
      } else if (type === 'video:change') {
        if (currentRoomState) {
          currentRoomState.videoId = payload.videoId;
          if (Array.isArray(payload.queue)) currentRoomState.queue = payload.queue;
          if (payload.playbackRate !== undefined) currentRoomState.playbackRate = payload.playbackRate;
        }
        if (payload.systemMessage) appendChatMessage(payload.systemMessage);
        mountRoomPlayer(payload.videoId, 0, payload.isPlaying, payload.playbackRate || currentRoomState?.playbackRate || 1);
      } else if (type === 'room:queue') {
        if (currentRoomState) {
          currentRoomState.queue = payload.queue || [];
        }
        renderQueue(payload.queue || []);
        if (payload.systemMessage) appendChatMessage(payload.systemMessage);
      } else if (type === 'chat:message') {
        appendChatMessage(payload);
      } else if (type === 'room:error') {
        showToast(payload?.message || 'Action restricted to host');
      }
    });

    ws.addEventListener('close', () => {
      if (activeSocket !== ws) return;
      if (connStatus) connStatus.style.color = 'var(--status-warning)';
      if (connText) connText.textContent = 'Reconnecting...';
      reconnectTimer = setTimeout(connectSocket, 2000);
    });
  }

  connectSocket();

  container.querySelector('#room-copy-link')?.addEventListener('click', () => {
    const link = `${window.location.origin}/#/together?room=${encodeURIComponent(roomCode)}`;
    navigator.clipboard?.writeText(link).catch(() => {});
    showToast(`Copied invite link for room ${roomCode}`);
  });

  container.querySelector('#room-leave-btn')?.addEventListener('click', () => {
    cleanupTogetherView();
    navigate('together');
  });

  switchVidBtn?.addEventListener('click', () => {
    if (!isSelfHost()) {
      showToast('Only the host can change the video');
      return;
    }
    const nextId = videoSelectEl?.value;
    if (nextId && activeSocket?.readyState === WebSocket.OPEN) {
      activeSocket.send(JSON.stringify({ type: 'video:change', payload: { videoId: nextId } }));
    }
  });

  queueAddBtn?.addEventListener('click', () => {
    if (!isSelfHost()) {
      showToast('Only the host can update the queue');
      return;
    }
    const videoId = queueSelectEl?.value;
    if (videoId && activeSocket?.readyState === WebSocket.OPEN) {
      activeSocket.send(JSON.stringify({ type: 'queue:add', payload: { videoId } }));
    }
  });

  queueNextBtn?.addEventListener('click', () => {
    if (!isSelfHost()) {
      showToast('Only the host can advance the queue');
      return;
    }
    if (activeSocket?.readyState === WebSocket.OPEN) {
      activeSocket.send(JSON.stringify({ type: 'queue:next', payload: {} }));
    }
  });

  container.querySelector('#room-chat-form')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const input = container.querySelector('#room-chat-input');
    const text = input.value.trim();
    if (!text) return;
    if (activeSocket?.readyState === WebSocket.OPEN) {
      activeSocket.send(JSON.stringify({
        type: 'chat:message',
        payload: { id: `chat-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, text }
      }));
      input.value = '';
    }
  });

  togetherKeyHandler = (e) => {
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
    if (!roomPlayer) return;
    const lower = e.key.toLowerCase();
    if (lower === 'm') {
      e.preventDefault();
      roomPlayer.toggleMute();
    } else if (lower === 'f') {
      e.preventDefault();
      roomPlayer.toggleFullscreen();
    }
  };
  window.addEventListener('keydown', togetherKeyHandler);
}
