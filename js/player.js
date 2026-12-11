import { formatDuration } from './components.js';

/**
 * Interactive Media Player supporting:
 * 1) Real HTML5 <video> playback when a videoSrc (uploaded file or MP4) exists
 * 2) Synchronized 60fps HTML5 <canvas> Chapter Visual Engine with optional Web Audio ambient tone
 *    so built-in videos always play smoothly and scrub accurately even offline.
 */
export function createVideoPlayer(container, {
  video,
  initialTime = 0,
  autoPlay = false,
  bookmarks = [],
  onTimeUpdate,
  onStateChange,
  onQuickBookmark,
  onToggleDistractionFree,
  onToggleLearningMode,
  isDistractionFree = false,
  isLearningMode = false
}) {
  let currentVideo = video;
  let playing = autoPlay;
  let currentTime = Math.min(initialTime || 0, Math.max(1, (video?.durationSec || 120) - 1));
  let playbackRate = 1;
  let muted = true;
  let rafId = null;
  let lastTick = performance.now();
  let audioCtx = null;
  let oscNode = null;
  let gainNode = null;

  const hasNativeVideo = Boolean(currentVideo?.videoSrc);

  container.innerHTML = `
    <div class="player-frame" id="isi-player-frame">
      <div class="player-stage" id="isi-player-stage">
        ${hasNativeVideo
          ? `<video id="isi-native-video" playsinline preload="metadata" src="${currentVideo.videoSrc}"></video>`
          : `<canvas id="isi-stage-canvas" width="960" height="540"></canvas>`
        }
        <button type="button" class="player-center-play ${playing ? 'is-playing' : ''}" id="player-center-btn" aria-label="Play or pause video">
          <div class="player-play-circle">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"/></svg>
          </div>
        </button>
      </div>
      <div class="player-controls">
        <div class="player-scrubber-wrap">
          <input id="player-scrubber" class="player-scrubber" type="range" min="0" max="${currentVideo.durationSec}" step="0.5" value="${currentTime}" aria-label="Seek video timeline" />
          <div id="player-bookmark-pins" class="player-bookmark-pins" aria-label="Video timestamp bookmarks"></div>
        </div>
        <div class="player-bar-row">
          <div class="player-bar-group">
            <button type="button" class="player-ctrl-btn" id="p-play-btn" aria-label="Play or pause">${playing ? 'Pause' : 'Play'}</button>
            <button type="button" class="player-ctrl-btn" id="p-back-btn" title="Back 10s">-10s</button>
            <button type="button" class="player-ctrl-btn" id="p-fwd-btn" title="Forward 10s">+10s</button>
            <button type="button" class="player-ctrl-btn" id="p-mute-btn" aria-label="Toggle audio">${muted ? 'Audio Off' : 'Audio On'}</button>
            <span class="mono" style="font-size:0.8rem;color:#A1A9BA;" id="p-time-label">${formatDuration(currentTime)} / ${formatDuration(currentVideo.durationSec)}</span>
          </div>
          <div class="player-bar-group">
            <select id="p-speed-select" class="player-ctrl-btn" style="background:#181B25;border:1px solid rgba(255,255,255,0.1);" aria-label="Playback speed">
              <option value="0.75">0.75x</option>
              <option value="1" selected>1.0x</option>
              <option value="1.25">1.25x</option>
              <option value="1.5">1.5x</option>
              <option value="2">2.0x</option>
            </select>
            ${onQuickBookmark ? `<button type="button" class="player-ctrl-btn" id="p-bookmark-btn" title="Bookmark current timestamp (B)">Bookmark</button>` : ''}
            ${onToggleLearningMode ? `<button type="button" class="player-ctrl-btn ${isLearningMode ? 'active' : ''}" id="p-learn-btn">Learning Mode</button>` : ''}
            ${onToggleDistractionFree ? `<button type="button" class="player-ctrl-btn ${isDistractionFree ? 'active' : ''}" id="p-focus-btn">${isDistractionFree ? 'Exit Focus' : 'Focus View'}</button>` : ''}
            <button type="button" class="player-ctrl-btn" id="p-fs-btn" aria-label="Fullscreen">Fullscreen</button>
          </div>
        </div>
      </div>
    </div>
  `;

  const frame = container.querySelector('#isi-player-frame');
  const nativeEl = container.querySelector('#isi-native-video');
  const canvasEl = container.querySelector('#isi-stage-canvas');
  const centerBtn = container.querySelector('#player-center-btn');
  const playBtn = container.querySelector('#p-play-btn');
  const backBtn = container.querySelector('#p-back-btn');
  const fwdBtn = container.querySelector('#p-fwd-btn');
  const muteBtn = container.querySelector('#p-mute-btn');
  const scrubber = container.querySelector('#player-scrubber');
  const timeLabel = container.querySelector('#p-time-label');
  const speedSelect = container.querySelector('#p-speed-select');
  const pinsContainer = container.querySelector('#player-bookmark-pins');
  const bookmarkBtn = container.querySelector('#p-bookmark-btn');
  const focusBtn = container.querySelector('#p-focus-btn');
  const learnBtn = container.querySelector('#p-learn-btn');
  const fsBtn = container.querySelector('#p-fs-btn');

  let activeBookmarks = Array.isArray(bookmarks) ? bookmarks : [];

  function renderBookmarkPins() {
    if (!pinsContainer) return;
    const dur = Math.max(1, currentVideo.durationSec || 1);
    pinsContainer.innerHTML = '';
    activeBookmarks.forEach((bm) => {
      const pct = Math.max(0, Math.min(100, (bm.timeSec / dur) * 100));
      const pin = document.createElement('button');
      pin.type = 'button';
      pin.className = 'player-bookmark-pin';
      pin.style.left = `${pct}%`;
      const summary = bm.label || bm.note || 'Bookmark';
      pin.title = `${formatDuration(bm.timeSec)} · ${summary}`;
      pin.setAttribute('aria-label', `Jump to bookmark at ${formatDuration(bm.timeSec)}: ${summary}`);
      pin.addEventListener('click', (e) => {
        e.stopPropagation();
        seek(bm.timeSec, 'local');
        setPlaying(true, 'local');
      });
      pinsContainer.appendChild(pin);
    });
  }

  renderBookmarkPins();

  function startAmbientSynth() {
    if (hasNativeVideo || muted || !playing) return;
    try {
      if (!audioCtx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        audioCtx = new AC();
        oscNode = audioCtx.createOscillator();
        gainNode = audioCtx.createGain();
        oscNode.type = 'sine';
        oscNode.frequency.value = 110;
        gainNode.gain.value = 0.015;
        oscNode.connect(gainNode);
        gainNode.connect(audioCtx.destination);
        oscNode.start();
      }
      if (audioCtx.state === 'suspended') audioCtx.resume();
      if (gainNode) gainNode.gain.setTargetAtTime(0.015, audioCtx.currentTime, 0.08);
    } catch {
      // Audio context blocked or unsupported
    }
  }

  function stopAmbientSynth() {
    if (gainNode && audioCtx) {
      try {
        gainNode.gain.setTargetAtTime(0, audioCtx.currentTime, 0.05);
      } catch {
        // ignore
      }
    }
  }

  function getActiveChapter(t) {
    const chaps = currentVideo.chapters || [];
    let active = chaps[0] || { time: 0, title: currentVideo.title };
    for (const c of chaps) {
      if (t >= c.time) active = c;
    }
    return active;
  }

  function drawStageFrame(t) {
    if (!canvasEl) return;
    const ctx = canvasEl.getContext('2d');
    if (!ctx) return;
    const w = canvasEl.width;
    const h = canvasEl.height;

    // Deep charcoal canvas backdrop
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#0C0E16');
    grad.addColorStop(1, '#121524');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle architectural grid
    ctx.strokeStyle = 'rgba(255,255,255,0.04)';
    ctx.lineWidth = 1;
    for (let x = 0; x < w; x += 60) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
    }
    for (let y = 0; y < h; y += 60) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }

    const theme = currentVideo.visualTheme || 'architecture';
    const phase = t * 1.4;

    if (theme === 'synth' || theme === 'wave') {
      // Animated oscilloscope waves
      for (let layer = 0; layer < 3; layer++) {
        ctx.beginPath();
        ctx.strokeStyle = layer === 0 ? '#38BDF8' : layer === 1 ? '#8B5CF6' : 'rgba(167,139,250,0.4)';
        ctx.lineWidth = layer === 0 ? 3 : 2;
        for (let x = 0; x <= w; x += 8) {
          const amp = 48 + layer * 18;
          const freq = 0.012 + layer * 0.004;
          const y = h * 0.52 + Math.sin(x * freq + phase + layer) * amp * Math.cos(phase * 0.35 + x * 0.002);
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }
    } else if (theme === 'cosmos') {
      // Orbital mechanics rings
      const cx = w * 0.54;
      const cy = h * 0.52;
      for (let r = 70; r <= 230; r += 40) {
        ctx.beginPath();
        ctx.ellipse(cx, cy, r * 1.35, r * 0.52, -0.18, 0, Math.PI * 2);
        ctx.strokeStyle = r === 150 ? 'rgba(56,189,248,0.55)' : 'rgba(139,92,246,0.28)';
        ctx.lineWidth = 1.5;
        ctx.stroke();
        const angle = phase * (160 / r);
        const px = cx + Math.cos(angle) * r * 1.35 * Math.cos(-0.18) - Math.sin(angle) * r * 0.52 * Math.sin(-0.18);
        const py = cy + Math.cos(angle) * r * 1.35 * Math.sin(-0.18) + Math.sin(angle) * r * 0.52 * Math.cos(-0.18);
        ctx.beginPath();
        ctx.arc(px, py, r === 150 ? 7 : 4.5, 0, Math.PI * 2);
        ctx.fillStyle = r === 150 ? '#38BDF8' : '#C4B5FD';
        ctx.fill();
      }
      ctx.beginPath();
      ctx.arc(cx, cy, 22, 0, Math.PI * 2);
      ctx.fillStyle = '#8B5CF6';
      ctx.fill();
    } else {
      // Isometric / architectural floating planes
      for (let i = 0; i < 3; i++) {
        const yOff = 150 + i * 68 + Math.sin(phase + i * 0.9) * 8;
        ctx.beginPath();
        ctx.moveTo(w * 0.52, yOff);
        ctx.lineTo(w * 0.72, yOff + 46);
        ctx.lineTo(w * 0.52, yOff + 92);
        ctx.lineTo(w * 0.32, yOff + 46);
        ctx.closePath();
        ctx.fillStyle = i === 0 ? 'rgba(139,92,246,0.16)' : i === 1 ? 'rgba(56,189,248,0.12)' : 'rgba(255,255,255,0.04)';
        ctx.fill();
        ctx.strokeStyle = i === 0 ? '#8B5CF6' : i === 1 ? '#38BDF8' : 'rgba(255,255,255,0.22)';
        ctx.lineWidth = 1.8;
        ctx.stroke();
      }
    }

    // Chapter HUD Scrim & Editorial Caption
    const chap = getActiveChapter(t);
    ctx.fillStyle = 'rgba(11, 12, 16, 0.78)';
    ctx.fillRect(36, 34, 520, 82);
    ctx.strokeStyle = 'rgba(255,255,255,0.1)';
    ctx.strokeRect(36, 34, 520, 82);

    ctx.fillStyle = '#38BDF8';
    ctx.font = '600 13px "JetBrains Mono", monospace';
    ctx.fillText(`CHAPTER · ${formatDuration(chap.time)}`, 54, 62);

    ctx.fillStyle = '#F1F4F9';
    ctx.font = '700 20px "Plus Jakarta Sans", sans-serif';
    const label = chap.title.length > 44 ? chap.title.slice(0, 41) + '...' : chap.title;
    ctx.fillText(label, 54, 94);

    // Subtle playback bar inside bottom edge
    const pct = Math.min(1, t / Math.max(1, currentVideo.durationSec));
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(0, h - 4, w, 4);
    ctx.fillStyle = '#8B5CF6';
    ctx.fillRect(0, h - 4, w * pct, 4);
  }

  function syncUi() {
    scrubber.value = String(currentTime);
    timeLabel.textContent = `${formatDuration(currentTime)} / ${formatDuration(currentVideo.durationSec)}`;
    playBtn.textContent = playing ? 'Pause' : 'Play';
    centerBtn.classList.toggle('is-playing', playing);
    muteBtn.textContent = muted ? 'Audio Off' : 'Audio On';
  }

  function emitState(source = 'local') {
    if (onStateChange && source === 'local') {
      onStateChange({ isPlaying: playing, currentTime });
    }
  }

  function loop(now) {
    const dt = (now - lastTick) / 1000;
    lastTick = now;
    if (!hasNativeVideo) {
      if (playing) {
        currentTime += dt * playbackRate;
        if (currentTime >= currentVideo.durationSec) {
          currentTime = currentVideo.durationSec;
          playing = false;
          stopAmbientSynth();
          syncUi();
          emitState('local');
        } else {
          syncUi();
        }
        if (onTimeUpdate) onTimeUpdate(currentTime);
      }
      drawStageFrame(currentTime);
    }
    rafId = requestAnimationFrame(loop);
  }

  if (nativeEl) {
    nativeEl.muted = muted;
    nativeEl.playbackRate = playbackRate;
    nativeEl.currentTime = currentTime;
    nativeEl.addEventListener('timeupdate', () => {
      currentTime = nativeEl.currentTime;
      syncUi();
      if (onTimeUpdate) onTimeUpdate(currentTime);
    });
    nativeEl.addEventListener('ended', () => {
      playing = false;
      syncUi();
      emitState('local');
    });
    if (playing) nativeEl.play().catch(() => {});
  } else {
    drawStageFrame(currentTime);
    rafId = requestAnimationFrame(loop);
  }

  function setPlaying(nextPlaying, source = 'local') {
    playing = Boolean(nextPlaying);
    if (playing && currentTime >= currentVideo.durationSec - 0.5) {
      currentTime = 0;
    }
    if (nativeEl) {
      if (playing) nativeEl.play().catch(() => {});
      else nativeEl.pause();
    } else {
      if (playing) startAmbientSynth();
      else stopAmbientSynth();
    }
    syncUi();
    emitState(source);
  }

  function seek(sec, source = 'local') {
    currentTime = Math.max(0, Math.min(currentVideo.durationSec, Number(sec) || 0));
    if (nativeEl) nativeEl.currentTime = currentTime;
    else drawStageFrame(currentTime);
    syncUi();
    if (onTimeUpdate) onTimeUpdate(currentTime);
    emitState(source);
  }

  // Event bindings
  const togglePlay = () => setPlaying(!playing, 'local');
  centerBtn.addEventListener('click', togglePlay);
  playBtn.addEventListener('click', togglePlay);
  canvasEl?.addEventListener('click', togglePlay);
  nativeEl?.addEventListener('click', togglePlay);

  backBtn.addEventListener('click', () => seek(currentTime - 10, 'local'));
  fwdBtn.addEventListener('click', () => seek(currentTime + 10, 'local'));

  muteBtn.addEventListener('click', () => {
    muted = !muted;
    if (nativeEl) nativeEl.muted = muted;
    else if (muted) stopAmbientSynth();
    else startAmbientSynth();
    syncUi();
  });

  scrubber.addEventListener('input', (e) => {
    seek(Number(e.target.value), 'local');
  });

  speedSelect.addEventListener('change', (e) => {
    playbackRate = Number(e.target.value) || 1;
    if (nativeEl) nativeEl.playbackRate = playbackRate;
  });

  bookmarkBtn?.addEventListener('click', () => onQuickBookmark?.(currentTime));
  focusBtn?.addEventListener('click', () => onToggleDistractionFree?.());
  learnBtn?.addEventListener('click', () => onToggleLearningMode?.());

  fsBtn.addEventListener('click', () => {
    if (!document.fullscreenElement) {
      frame.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  });

  return {
    play: (source = 'local') => setPlaying(true, source),
    pause: (source = 'local') => setPlaying(false, source),
    seek,
    getCurrentTime: () => currentTime,
    isPlaying: () => playing,
    setBookmarks: (nextBookmarks) => {
      activeBookmarks = Array.isArray(nextBookmarks) ? nextBookmarks : [];
      renderBookmarkPins();
    },
    applyRemoteSync: ({ isPlaying, currentTime: remoteTime }) => {
      if (typeof remoteTime === 'number' && Math.abs(remoteTime - currentTime) > 1.5) {
        seek(remoteTime, 'remote');
      }
      if (typeof isPlaying === 'boolean' && isPlaying !== playing) {
        setPlaying(isPlaying, 'remote');
      }
    },
    destroy: () => {
      if (rafId) cancelAnimationFrame(rafId);
      stopAmbientSynth();
      if (oscNode) {
        try { oscNode.stop(); } catch {}
      }
      if (audioCtx) {
        try { audioCtx.close(); } catch {}
      }
    }
  };
}
