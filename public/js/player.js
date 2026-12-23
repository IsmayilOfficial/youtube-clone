import { escapeHtml, formatDuration } from './components.js';

function getVolumeIconMarkup(vol, isMuted) {
  if (isMuted || vol <= 0) {
    return `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><line x1="22" y1="9" x2="16" y2="15"/><line x1="16" y1="9" x2="22" y2="15"/></svg>`;
  }
  if (vol < 0.5) {
    return `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/></svg>`;
  }
  return `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07"/><path d="M19.07 4.93a10 10 0 0 1 0 14.14"/></svg>`;
}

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
  initialVolume = 0.75,
  initialMuted = false,
  initialPlaybackRate = 1,
  controlsEnabled = true,
  bookmarks = [],
  onTimeUpdate,
  onStateChange,
  onVolumeChange,
  onPlaybackRateChange,
  onEnded,
  onQuickBookmark,
  onToggleDistractionFree,
  onToggleLearningMode,
  isDistractionFree = false,
  isLearningMode = false
}) {
  let currentVideo = video;
  let totalDuration = Math.max(1, Number(video?.durationSec) || 120);
  let playing = autoPlay;
  let currentTime = Math.max(0, Math.min(Number(initialTime) || 0, Math.max(0, totalDuration - 0.5)));
  const allowedRates = [0.5, 1, 1.5, 2];
  let playbackRate = allowedRates.includes(Number(initialPlaybackRate)) ? Number(initialPlaybackRate) : 1;
  let volume = Math.max(0, Math.min(1, Number.isFinite(Number(initialVolume)) ? Number(initialVolume) : 0.75));
  let muted = Boolean(initialMuted) || volume === 0;
  let playbackControlsEnabled = Boolean(controlsEnabled);
  let rafId = null;
  let lastTick = performance.now();
  let audioCtx = null;
  let oscNode = null;
  let gainNode = null;
  let internalVideoAction = false;

  const hasNativeVideo = Boolean(currentVideo?.videoSrc);

  container.innerHTML = `
    <div class="player-frame" id="isi-player-frame">
      <div class="player-stage" id="isi-player-stage">
        ${hasNativeVideo
          ? `<video id="isi-native-video" playsinline preload="metadata" src="${escapeHtml(currentVideo.videoSrc)}"></video>`
          : `<canvas id="isi-stage-canvas" width="960" height="540"></canvas>`
        }
        <button type="button" class="player-center-play ${playing ? 'is-playing' : ''}" id="player-center-btn" aria-label="Play or pause video">
          <div class="player-play-circle">
            <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"/></svg>
          </div>
        </button>
        <div id="player-stage-overlay"></div>
      </div>
      <div class="player-controls">
        <div class="player-scrubber-wrap" id="player-scrubber-wrap">
          <div id="player-scrubber-tooltip" class="player-scrubber-tooltip" hidden></div>
          <input id="player-scrubber" class="player-scrubber" type="range" min="0" max="${totalDuration}" step="0.5" value="${currentTime}" aria-label="Seek video timeline" />
          <div id="player-chapter-markers" class="player-chapter-markers" aria-label="Video chapters"></div>
          <div id="player-bookmark-pins" class="player-bookmark-pins" aria-label="Video timestamp bookmarks"></div>
        </div>
        <div class="player-bar-row">
          <div class="player-bar-group">
            <button type="button" class="player-ctrl-btn" id="p-play-btn" aria-label="Play or pause">${playing ? 'Pause' : 'Play'}</button>
            <button type="button" class="player-ctrl-btn" id="p-back-btn" title="Back 10s (J)">-10s</button>
            <button type="button" class="player-ctrl-btn" id="p-fwd-btn" title="Forward 10s (L)">+10s</button>
            <div class="player-volume-group">
              <button type="button" class="player-ctrl-btn player-mute-btn ${muted ? 'is-muted' : ''}" id="p-mute-btn" aria-label="${muted ? 'Unmute (M)' : 'Mute (M)'}" aria-pressed="${muted}" title="${muted ? 'Unmute (M)' : 'Mute (M)'}">${getVolumeIconMarkup(volume, muted)}</button>
              <input id="p-volume-slider" class="player-volume-slider" type="range" min="0" max="1" step="0.05" value="${muted ? 0 : volume}" aria-label="Volume" title="Volume" />
            </div>
            <span class="mono" style="font-size:0.8rem;color:#A1A9BA;" id="p-time-label">${formatDuration(currentTime)} / ${formatDuration(totalDuration)}</span>
          </div>
          <div class="player-bar-group">
            <div class="player-speed-wrap" id="p-speed-wrap">
              <button
                type="button"
                class="player-ctrl-btn player-speed-btn"
                id="p-speed-btn"
                aria-haspopup="menu"
                aria-expanded="false"
                aria-label="Playback speed: 1x"
                title="Playback speed"
              >1x</button>
              <div class="player-speed-menu" id="p-speed-menu" role="menu" aria-label="Playback speed" hidden>
                ${[0.5, 1, 1.5, 2].map((rate) => `
                  <button
                    type="button"
                    class="player-speed-option ${rate === 1 ? 'is-selected' : ''}"
                    role="menuitemradio"
                    data-speed-rate="${rate}"
                    aria-checked="${rate === 1 ? 'true' : 'false'}"
                  >
                    <span class="mono">${rate}x</span>
                    <span class="player-speed-check" aria-hidden="true">${rate === 1 ? '✓' : ''}</span>
                  </button>
                `).join('')}
              </div>
            </div>
            ${onQuickBookmark ? `<button type="button" class="player-ctrl-btn" id="p-bookmark-btn" title="Bookmark current timestamp (B)">Bookmark</button>` : ''}
            ${onToggleLearningMode ? `<button type="button" class="player-ctrl-btn ${isLearningMode ? 'active' : ''}" id="p-learn-btn">Learning Mode</button>` : ''}
            ${onToggleDistractionFree ? `<button type="button" class="player-ctrl-btn ${isDistractionFree ? 'active' : ''}" id="p-focus-btn">${isDistractionFree ? 'Exit Focus' : 'Focus View'}</button>` : ''}
            <button type="button" class="player-ctrl-btn" id="p-fs-btn" aria-label="Fullscreen (F)" title="Fullscreen (F)">Fullscreen</button>
          </div>
        </div>
      </div>
    </div>
  `;

  const frame = container.querySelector('#isi-player-frame');
  const stageOverlay = container.querySelector('#player-stage-overlay');
  const nativeEl = container.querySelector('#isi-native-video');
  const canvasEl = container.querySelector('#isi-stage-canvas');
  const centerBtn = container.querySelector('#player-center-btn');
  const playBtn = container.querySelector('#p-play-btn');
  const backBtn = container.querySelector('#p-back-btn');
  const fwdBtn = container.querySelector('#p-fwd-btn');
  const muteBtn = container.querySelector('#p-mute-btn');
  const volumeSlider = container.querySelector('#p-volume-slider');
  const scrubber = container.querySelector('#player-scrubber');
  const timeLabel = container.querySelector('#p-time-label');
  const speedWrap = container.querySelector('#p-speed-wrap');
  const speedBtn = container.querySelector('#p-speed-btn');
  const speedMenu = container.querySelector('#p-speed-menu');
  const speedOptions = Array.from(container.querySelectorAll('[data-speed-rate]'));
  const scrubberWrap = container.querySelector('#player-scrubber-wrap');
  const scrubberTooltip = container.querySelector('#player-scrubber-tooltip');
  const chapterMarkersContainer = container.querySelector('#player-chapter-markers');
  const pinsContainer = container.querySelector('#player-bookmark-pins');
  const bookmarkBtn = container.querySelector('#p-bookmark-btn');
  const focusBtn = container.querySelector('#p-focus-btn');
  const learnBtn = container.querySelector('#p-learn-btn');
  const fsBtn = container.querySelector('#p-fs-btn');

  let activeBookmarks = Array.isArray(bookmarks) ? bookmarks : [];
  let chapterMarkerEls = [];

  function closeSpeedMenu() {
    if (!speedMenu || !speedBtn) return;
    speedMenu.hidden = true;
    speedBtn.setAttribute('aria-expanded', 'false');
  }

  function applyControlsEnabled() {
    if (playBtn) playBtn.disabled = !playbackControlsEnabled;
    if (backBtn) backBtn.disabled = !playbackControlsEnabled;
    if (fwdBtn) fwdBtn.disabled = !playbackControlsEnabled;
    if (scrubber) scrubber.disabled = !playbackControlsEnabled;
    if (speedBtn) speedBtn.disabled = !playbackControlsEnabled;
    chapterMarkerEls.forEach((btn) => {
      btn.disabled = !playbackControlsEnabled;
    });
    if (!playbackControlsEnabled) closeSpeedMenu();
    if (centerBtn) {
      centerBtn.disabled = !playbackControlsEnabled;
      centerBtn.classList.toggle('is-locked', !playbackControlsEnabled);
    }
    frame.classList.toggle('controls-locked', !playbackControlsEnabled);
  }

  function getSortedChapters() {
    return (currentVideo?.chapters || [])
      .filter((c) => c && Number.isFinite(Number(c.time)))
      .map((c) => ({ time: Math.max(0, Number(c.time) || 0), title: String(c.title || '').trim() || 'Chapter' }))
      .sort((a, b) => a.time - b.time);
  }

  function showScrubberTooltip(pct, timeSec, labelText) {
    if (!scrubberTooltip) return;
    const clampedPct = Math.max(10, Math.min(90, pct));
    scrubberTooltip.style.left = `${clampedPct}%`;
    scrubberTooltip.textContent = labelText
      ? `${formatDuration(timeSec)} · ${labelText}`
      : formatDuration(timeSec);
    scrubberTooltip.hidden = false;
  }

  function hideScrubberTooltip() {
    if (scrubberTooltip) scrubberTooltip.hidden = true;
  }

  function updateActiveChapterMarker() {
    if (!chapterMarkerEls.length) return;
    const active = getActiveChapter(currentTime);
    chapterMarkerEls.forEach((btn) => {
      const chapTime = Number(btn.dataset.chapterTime);
      btn.classList.toggle('is-active', active && chapTime === Number(active.time));
    });
  }

  function renderChapterMarkers() {
    if (!chapterMarkersContainer) return;
    const dur = Math.max(1, totalDuration || 1);
    const chapters = getSortedChapters();
    chapterMarkersContainer.innerHTML = '';
    chapterMarkerEls = [];

    chapters.forEach((chap) => {
      const pct = Math.max(0, Math.min(100, (chap.time / dur) * 100));
      const marker = document.createElement('button');
      marker.type = 'button';
      marker.className = 'player-chapter-marker';
      marker.style.left = `${pct}%`;
      marker.dataset.chapterTime = String(chap.time);
      marker.dataset.chapterTitle = chap.title;
      marker.disabled = !playbackControlsEnabled;
      marker.title = `${formatDuration(chap.time)} · ${chap.title}`;
      marker.setAttribute('aria-label', `Jump to chapter at ${formatDuration(chap.time)}: ${chap.title}`);

      marker.addEventListener('mouseenter', () => {
        showScrubberTooltip(pct, chap.time, chap.title);
      });
      marker.addEventListener('focus', () => {
        showScrubberTooltip(pct, chap.time, chap.title);
      });
      marker.addEventListener('mouseleave', hideScrubberTooltip);
      marker.addEventListener('blur', hideScrubberTooltip);
      marker.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!playbackControlsEnabled) return;
        seek(chap.time, 'local');
        setPlaying(true, 'local');
      });

      chapterMarkersContainer.appendChild(marker);
      chapterMarkerEls.push(marker);
    });
    updateActiveChapterMarker();
  }

  function renderBookmarkPins() {
    if (!pinsContainer) return;
    const dur = Math.max(1, totalDuration || 1);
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
      pin.addEventListener('mouseenter', () => {
        showScrubberTooltip(pct, bm.timeSec, `Bookmark: ${summary}`);
      });
      pin.addEventListener('focus', () => {
        showScrubberTooltip(pct, bm.timeSec, `Bookmark: ${summary}`);
      });
      pin.addEventListener('mouseleave', hideScrubberTooltip);
      pin.addEventListener('blur', hideScrubberTooltip);
      pin.addEventListener('click', (e) => {
        e.stopPropagation();
        if (!playbackControlsEnabled) return;
        seek(bm.timeSec, 'local');
        setPlaying(true, 'local');
      });
      pinsContainer.appendChild(pin);
    });
  }

  renderChapterMarkers();
  renderBookmarkPins();
  applyControlsEnabled();

  function getSynthGain() {
    if (muted || !playing) return 0;
    return 0.03 * volume;
  }

  function startAmbientSynth() {
    if (hasNativeVideo || muted || !playing || volume <= 0) return;
    try {
      if (!audioCtx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        audioCtx = new AC();
        oscNode = audioCtx.createOscillator();
        gainNode = audioCtx.createGain();
        oscNode.type = 'sine';
        oscNode.frequency.value = 110;
        gainNode.gain.value = getSynthGain();
        oscNode.connect(gainNode);
        gainNode.connect(audioCtx.destination);
        oscNode.start();
      }
      if (audioCtx.state === 'suspended') audioCtx.resume();
      if (gainNode) gainNode.gain.setTargetAtTime(getSynthGain(), audioCtx.currentTime, 0.08);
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

  function applyAudioSettings() {
    if (nativeEl) {
      nativeEl.volume = volume;
      nativeEl.muted = muted;
    } else if (muted || volume <= 0 || !playing) {
      stopAmbientSynth();
    } else {
      startAmbientSynth();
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

    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#0C0E16');
    grad.addColorStop(1, '#121524');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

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

    const pct = Math.min(1, t / Math.max(1, totalDuration));
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(0, h - 4, w, 4);
    ctx.fillStyle = '#8B5CF6';
    ctx.fillRect(0, h - 4, w * pct, 4);
  }

  let lastVolumeIconKey = '';

  function syncUi() {
    scrubber.value = String(currentTime);
    const scrubPct = Math.max(0, Math.min(100, (currentTime / Math.max(1, totalDuration)) * 100));
    scrubber.style.setProperty('--scrub-pct', `${scrubPct}%`);
    timeLabel.textContent = `${formatDuration(currentTime)} / ${formatDuration(totalDuration)}`;
    playBtn.textContent = playing ? 'Pause' : 'Play';
    centerBtn.classList.toggle('is-playing', playing);
    updateActiveChapterMarker();

    const effectiveMuted = muted || volume === 0;
    const effectiveVolume = effectiveMuted ? 0 : volume;
    const iconKey = effectiveMuted ? 'muted' : (effectiveVolume < 0.5 ? 'low' : 'high');
    if (iconKey !== lastVolumeIconKey) {
      lastVolumeIconKey = iconKey;
      muteBtn.innerHTML = getVolumeIconMarkup(effectiveVolume, effectiveMuted);
    }
    const pct = Math.round(effectiveVolume * 100);
    muteBtn.classList.toggle('is-muted', effectiveMuted);
    muteBtn.setAttribute('aria-pressed', String(effectiveMuted));
    muteBtn.setAttribute('aria-label', effectiveMuted ? 'Unmute (M)' : `Mute (M) · ${pct}%`);
    muteBtn.title = effectiveMuted ? 'Unmute (M)' : `Mute (M) · ${pct}%`;

    if (volumeSlider) {
      volumeSlider.value = String(effectiveVolume);
      volumeSlider.style.setProperty('--vol-pct', `${pct}%`);
    }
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
        if (currentTime >= totalDuration) {
          currentTime = totalDuration;
          playing = false;
          stopAmbientSynth();
          syncUi();
          emitState('local');
          if (onTimeUpdate) onTimeUpdate(currentTime);
          if (onEnded) onEnded();
        } else {
          syncUi();
          if (onTimeUpdate) onTimeUpdate(currentTime);
        }
      }
      drawStageFrame(currentTime);
    }
    rafId = requestAnimationFrame(loop);
  }

  if (nativeEl) {
    nativeEl.volume = volume;
    nativeEl.muted = muted;
    nativeEl.playbackRate = playbackRate;

    const applyInitialNativeTime = () => {
      if (Number.isFinite(nativeEl.duration) && nativeEl.duration > 0) {
        totalDuration = nativeEl.duration;
        scrubber.max = String(totalDuration);
        renderChapterMarkers();
        renderBookmarkPins();
      }
      const target = Math.max(0, Math.min(Number(initialTime) || 0, Math.max(0, totalDuration - 0.25)));
      if (target > 0) {
        currentTime = target;
        try {
          nativeEl.currentTime = target;
        } catch {
          // Ignore seek errors before ready
        }
      }
      syncUi();
    };

    if (nativeEl.readyState >= 1) {
      applyInitialNativeTime();
    } else {
      nativeEl.addEventListener('loadedmetadata', applyInitialNativeTime, { once: true });
    }

    nativeEl.addEventListener('timeupdate', () => {
      currentTime = nativeEl.currentTime;
      syncUi();
      if (onTimeUpdate) onTimeUpdate(currentTime);
    });

    nativeEl.addEventListener('play', () => {
      if (internalVideoAction) return;
      if (!playing) {
        playing = true;
        syncUi();
        emitState('local');
      }
    });

    nativeEl.addEventListener('pause', () => {
      if (internalVideoAction) return;
      if (playing) {
        playing = false;
        syncUi();
        emitState('local');
      }
    });

    nativeEl.addEventListener('ended', () => {
      playing = false;
      syncUi();
      emitState('local');
      if (onEnded) onEnded();
    });

    if (playing) {
      nativeEl.play().catch(() => {
        playing = false;
        syncUi();
      });
    }
  } else {
    drawStageFrame(currentTime);
    rafId = requestAnimationFrame(loop);
  }

  function setPlaying(nextPlaying, source = 'local') {
    playing = Boolean(nextPlaying);
    if (playing && currentTime >= totalDuration - 0.5) {
      currentTime = 0;
      if (nativeEl) {
        try { nativeEl.currentTime = 0; } catch {}
      }
    }
    if (nativeEl) {
      internalVideoAction = true;
      if (playing) {
        nativeEl.play().catch(() => {
          playing = false;
          syncUi();
        }).finally(() => { internalVideoAction = false; });
      } else {
        nativeEl.pause();
        internalVideoAction = false;
      }
    } else {
      if (playing) startAmbientSynth();
      else stopAmbientSynth();
    }
    syncUi();
    emitState(source);
  }

  function seek(sec, source = 'local') {
    currentTime = Math.max(0, Math.min(totalDuration, Number(sec) || 0));
    if (nativeEl) {
      try { nativeEl.currentTime = currentTime; } catch {}
    } else {
      drawStageFrame(currentTime);
    }
    syncUi();
    if (onTimeUpdate) onTimeUpdate(currentTime);
    emitState(source);
  }

  function setVolume(nextVol) {
    const clamped = Math.max(0, Math.min(1, Number(nextVol)));
    volume = Number.isFinite(clamped) ? clamped : 0.75;
    muted = volume === 0;
    applyAudioSettings();
    syncUi();
    onVolumeChange?.({ volume, muted });
  }

  function toggleMute() {
    if (muted) {
      muted = false;
      if (volume === 0) volume = 0.5;
    } else {
      muted = true;
    }
    applyAudioSettings();
    syncUi();
    onVolumeChange?.({ volume, muted });
    return muted;
  }

  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      frame.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }

  const togglePlay = () => {
    if (!playbackControlsEnabled) return;
    setPlaying(!playing, 'local');
  };
  centerBtn.addEventListener('click', togglePlay);
  playBtn.addEventListener('click', togglePlay);
  canvasEl?.addEventListener('click', togglePlay);
  nativeEl?.addEventListener('click', togglePlay);

  backBtn.addEventListener('click', () => {
    if (!playbackControlsEnabled) return;
    seek(currentTime - 10, 'local');
  });
  fwdBtn.addEventListener('click', () => {
    if (!playbackControlsEnabled) return;
    seek(currentTime + 10, 'local');
  });

  muteBtn.addEventListener('click', toggleMute);

  volumeSlider?.addEventListener('input', (e) => {
    setVolume(Number(e.target.value));
  });

  scrubber.addEventListener('input', (e) => {
    if (!playbackControlsEnabled) return;
    seek(Number(e.target.value), 'local');
  });

  scrubberWrap?.addEventListener('mousemove', (e) => {
    if (e.target.closest?.('.player-chapter-marker, .player-bookmark-pin')) return;
    const rect = scrubberWrap.getBoundingClientRect();
    if (!rect.width) return;
    const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const hoverTime = ratio * totalDuration;
    const chap = getActiveChapter(hoverTime);
    showScrubberTooltip(ratio * 100, hoverTime, chap?.title || '');
  });

  scrubberWrap?.addEventListener('mouseleave', hideScrubberTooltip);

  function setPlaybackRate(nextRate, source = 'local') {
    const parsed = Number(nextRate);
    playbackRate = allowedRates.includes(parsed) ? parsed : 1;
    if (nativeEl) nativeEl.playbackRate = playbackRate;
    if (speedBtn) {
      speedBtn.textContent = `${playbackRate}x`;
      speedBtn.classList.toggle('active', playbackRate !== 1);
      speedBtn.setAttribute('aria-label', `Playback speed: ${playbackRate}x`);
    }
    speedOptions.forEach((opt) => {
      const optRate = Number(opt.dataset.speedRate);
      const selected = optRate === playbackRate;
      opt.classList.toggle('is-selected', selected);
      opt.setAttribute('aria-checked', String(selected));
      const checkEl = opt.querySelector('.player-speed-check');
      if (checkEl) checkEl.textContent = selected ? '✓' : '';
    });
    if (source === 'local') {
      onPlaybackRateChange?.(playbackRate);
    }
  }

  speedBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    if (!playbackControlsEnabled || !speedMenu) return;
    const willOpen = speedMenu.hidden;
    speedMenu.hidden = !willOpen;
    speedBtn.setAttribute('aria-expanded', String(willOpen));
  });

  speedOptions.forEach((opt) => {
    opt.addEventListener('click', (e) => {
      e.stopPropagation();
      if (!playbackControlsEnabled) return;
      setPlaybackRate(Number(opt.dataset.speedRate), 'local');
      closeSpeedMenu();
      speedBtn?.focus();
    });
  });

  const handleSpeedOutsideClick = (e) => {
    if (speedMenu && !speedMenu.hidden && speedWrap && !speedWrap.contains(e.target)) {
      closeSpeedMenu();
    }
  };
  const handleSpeedEscape = (e) => {
    if (e.key === 'Escape' && speedMenu && !speedMenu.hidden) {
      closeSpeedMenu();
      speedBtn?.focus();
    }
  };
  document.addEventListener('click', handleSpeedOutsideClick);
  document.addEventListener('keydown', handleSpeedEscape);

  bookmarkBtn?.addEventListener('click', () => onQuickBookmark?.(currentTime));
  focusBtn?.addEventListener('click', () => onToggleDistractionFree?.());
  learnBtn?.addEventListener('click', () => onToggleLearningMode?.());

  fsBtn.addEventListener('click', toggleFullscreen);

  setPlaybackRate(playbackRate, 'init');
  syncUi();

  return {
    play: (source = 'local') => setPlaying(true, source),
    pause: (source = 'local') => setPlaying(false, source),
    seek,
    setVolume,
    toggleMute,
    setPlaybackRate,
    getPlaybackRate: () => playbackRate,
    toggleFullscreen,
    setControlsEnabled: (enabled) => {
      playbackControlsEnabled = Boolean(enabled);
      applyControlsEnabled();
    },
    getVolume: () => volume,
    isMuted: () => muted,
    getStageOverlayEl: () => stageOverlay,
    getCurrentTime: () => currentTime,
    isPlaying: () => playing,
    setBookmarks: (nextBookmarks) => {
      activeBookmarks = Array.isArray(nextBookmarks) ? nextBookmarks : [];
      renderBookmarkPins();
    },
    applyRemoteSync: ({ isPlaying, currentTime: remoteTime, playbackRate: remoteRate }) => {
      if (typeof remoteRate === 'number' && allowedRates.includes(remoteRate) && remoteRate !== playbackRate) {
        setPlaybackRate(remoteRate, 'remote');
      }
      const diffThreshold = isPlaying ? 0.8 : 0.2;
      if (typeof remoteTime === 'number' && Math.abs(remoteTime - currentTime) > diffThreshold) {
        seek(remoteTime, 'remote');
      }
      if (typeof isPlaying === 'boolean' && isPlaying !== playing) {
        setPlaying(isPlaying, 'remote');
      }
    },
    destroy: () => {
      document.removeEventListener('click', handleSpeedOutsideClick);
      document.removeEventListener('keydown', handleSpeedEscape);
      if (rafId) cancelAnimationFrame(rafId);
      if (nativeEl) {
        internalVideoAction = true;
        try { nativeEl.pause(); } catch {}
        internalVideoAction = false;
      }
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
