import { VIDEOS, LEARNING_PATHS, MISSIONS, INITIAL_DISCUSSIONS } from './data.js';
import { saveVideoFile, getAllVideoFiles, deleteVideoFile } from './mediaDb.js';

const STORAGE_KEY = 'isitube_platform_state_v1';

function daysAgoIso(days) {
  return new Date(Date.now() - days * 86400 * 1000).toISOString();
}

function futureDaysIso(days) {
  return new Date(Date.now() + days * 86400 * 1000).toISOString().slice(0, 10);
}

function migrateAssetUrl(url) {
  if (typeof url === 'string' && url.startsWith('/src/assets/images/')) {
    return url.replace('/src/assets/images/', '/assets/images/');
  }
  return url;
}

function createInitialState() {
  return {
    user: {
      name: 'Alexey Morozov',
      handle: '@amorozov',
      bio: 'Building expressive web tools, collecting synthesis techniques, and learning orbital physics.',
      avatarUrl: '/assets/images/avatar_creator_lead_1797011480254.jpg',
      accentColor: '#8B5CF6',
      learningStreakDays: 5,
      lastStudyDate: new Date().toISOString().slice(0, 10)
    },
    customVideos: [],
    videoEdits: {},
    deletedVideoIds: [],
    likes: ['vid-web-arch', 'vid-orbital-mechanics'],
    dislikes: [],
    subscriptions: ['creator-elena', 'creator-nina'],
    watchHistory: [
      { videoId: 'vid-web-arch', watchedAt: daysAgoIso(1), progressSec: 185 },
      { videoId: 'vid-orbital-mechanics', watchedAt: daysAgoIso(3), progressSec: 410 }
    ],
    watchLater: ['vid-modular-synth', 'vid-anodized-geometry'],
    playlists: [
      {
        id: 'pl-weekend',
        name: 'Weekend Deep Dives',
        description: 'Long-form systems and physics videos to study uninterrupted.',
        videoIds: ['vid-orbital-mechanics', 'vid-local-first-sync']
      },
      {
        id: 'pl-design-craft',
        name: 'Interface & Material Craft',
        description: 'References for clean layout rhythm and hardware tactility.',
        videoIds: ['vid-css-systems', 'vid-anodized-geometry', 'vid-kinetic-typography']
      }
    ],
    comments: {
      'vid-web-arch': [
        {
          id: 'c-101',
          author: 'Marcus Koval',
          text: 'The breakdown at 03:50 on native form landmarks immediately simplified our audio console UI.',
          createdAt: daysAgoIso(2),
          likes: 19,
          likedByMe: false,
          replies: [
            {
              id: 'r-101',
              author: 'Elena Vance',
              text: 'Glad it helped! Native semantics save so much custom ARIA maintenance.',
              createdAt: daysAgoIso(1)
            }
          ]
        }
      ],
      'vid-modular-synth': [
        {
          id: 'c-102',
          author: 'Alina Volkova',
          text: 'That resonant sweep right after 02:05 pairs wonderfully with SDF shader reactivity.',
          createdAt: daysAgoIso(1),
          likes: 11,
          likedByMe: false,
          replies: []
        }
      ]
    },
    learn: {
      activePathId: 'path-web-dev',
      completedLessons: ['lesson-html'],
      quizScores: {
        'vid-web-arch': { correct: true, selectedIndex: 1 }
      },
      bookmarks: ['vid-css-systems', 'vid-modular-synth'],
      notes: [
        {
          id: 'note-1',
          videoId: 'vid-web-arch',
          timeSec: 95,
          text: 'Always place a single <main> landmark before secondary sidebars so keyboard focus skips navigation cleanly.',
          createdAt: daysAgoIso(1)
        }
      ]
    },
    videoBookmarks: [
      {
        id: 'vbm-1',
        videoId: 'vid-web-arch',
        timeSec: 230,
        label: 'Native Form Validation',
        note: 'Using native HTML constraint attributes eliminates custom error-state boilerplate.',
        createdAt: daysAgoIso(2)
      },
      {
        id: 'vbm-2',
        videoId: 'vid-modular-synth',
        timeSec: 125,
        label: 'Resonant Filter Sweep',
        note: 'Key harmonic sweet spot when modulating cutoff frequency with a slow triangle LFO.',
        createdAt: daysAgoIso(1)
      }
    ],
    capsule: {
      collections: [
        { id: 'col-insights', name: 'Deep Insights', description: 'Ideas worth revisiting months from now.' },
        { id: 'col-builds', name: 'Future Builds', description: 'Technical patterns to prototype later.' }
      ],
      memories: [
        {
          id: 'mem-6mo-1',
          videoId: 'vid-memory-palace',
          collectionId: 'col-insights',
          timestampSec: 115,
          note: 'Anchor personal reflections directly to the video moment so future-me remembers why it resonated.',
          savedAt: daysAgoIso(186),
          revisitDate: new Date().toISOString().slice(0, 10)
        },
        {
          id: 'mem-6mo-2',
          videoId: 'vid-generative-shaders',
          collectionId: 'col-builds',
          timestampSec: 145,
          note: 'Try smooth-minimum SDF blending for the ИСИTube spatial visualizer background.',
          savedAt: daysAgoIso(192),
          revisitDate: futureDaysIso(14)
        },
        {
          id: 'mem-recent-1',
          videoId: 'vid-modular-synth',
          collectionId: 'col-insights',
          timestampSec: 125,
          note: 'Subtle filter resonance sweep creates movement without cluttering the mix.',
          savedAt: daysAgoIso(4),
          revisitDate: futureDaysIso(30)
        }
      ]
    },
    missions: {
      joinedMissionIds: ['mission-60s'],
      votedSubmissionIds: ['sub-1'],
      userSubmissions: []
    },
    discussions: INITIAL_DISCUSSIONS,
    notifications: [
      {
        id: 'notif-1',
        title: 'Time Capsule Revisit Due',
        body: 'A memory you saved 6 months ago on "Spaced Reflection" is ready to revisit.',
        route: 'capsule',
        read: false,
        createdAt: daysAgoIso(0)
      },
      {
        id: 'notif-2',
        title: 'Weekly Mission: 60-Second Explainer',
        body: '148 community votes cast so far. Submit your entry before Sunday.',
        route: 'missions',
        read: false,
        createdAt: daysAgoIso(1)
      },
      {
        id: 'notif-3',
        title: 'Continue "Learn Web Development"',
        body: 'Next up: Lesson 02 — CSS Fundamentals.',
        route: 'learn',
        read: true,
        createdAt: daysAgoIso(2)
      }
    ],
    ui: {
      activeCategory: 'All',
      searchQuery: '',
      distractionFree: false,
      learningMode: false,
      playerVolume: 0.75,
      playerMuted: false
    }
  };
}

class Store {
  constructor() {
    this.listeners = new Set();
    this.sessionBlobUrls = new Map();
    this.state = this.load();
  }

  load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return createInitialState();
      return this.normalizeState(JSON.parse(raw));
    } catch {
      return createInitialState();
    }
  }

  normalizeState(parsed) {
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return createInitialState();
    }
    const base = createInitialState();
    const mergedUser = { ...base.user, ...(parsed.user && typeof parsed.user === 'object' ? parsed.user : {}) };
    mergedUser.avatarUrl = migrateAssetUrl(mergedUser.avatarUrl);
    return {
      ...base,
      ...parsed,
      user: mergedUser,
      customVideos: Array.isArray(parsed.customVideos) ? parsed.customVideos : base.customVideos,
      videoEdits: parsed.videoEdits && typeof parsed.videoEdits === 'object' ? parsed.videoEdits : base.videoEdits,
      deletedVideoIds: Array.isArray(parsed.deletedVideoIds) ? parsed.deletedVideoIds : base.deletedVideoIds,
      likes: Array.isArray(parsed.likes) ? parsed.likes : base.likes,
      dislikes: Array.isArray(parsed.dislikes) ? parsed.dislikes : base.dislikes,
      subscriptions: Array.isArray(parsed.subscriptions) ? parsed.subscriptions : base.subscriptions,
      watchHistory: Array.isArray(parsed.watchHistory) ? parsed.watchHistory : base.watchHistory,
      watchLater: Array.isArray(parsed.watchLater) ? parsed.watchLater : base.watchLater,
      playlists: Array.isArray(parsed.playlists) ? parsed.playlists : base.playlists,
      comments: parsed.comments && typeof parsed.comments === 'object' ? parsed.comments : base.comments,
      learn: { ...base.learn, ...(parsed.learn && typeof parsed.learn === 'object' ? parsed.learn : {}) },
      videoBookmarks: Array.isArray(parsed.videoBookmarks) ? parsed.videoBookmarks : base.videoBookmarks,
      capsule: { ...base.capsule, ...(parsed.capsule && typeof parsed.capsule === 'object' ? parsed.capsule : {}) },
      missions: { ...base.missions, ...(parsed.missions && typeof parsed.missions === 'object' ? parsed.missions : {}) },
      discussions: Array.isArray(parsed.discussions) ? parsed.discussions : base.discussions,
      notifications: Array.isArray(parsed.notifications) ? parsed.notifications : base.notifications,
      ui: { ...base.ui, ...(parsed.ui && typeof parsed.ui === 'object' ? parsed.ui : {}) }
    };
  }

  exportStateBackup() {
    const payload = {
      app: 'ИСИTube',
      version: 1,
      exportedAt: new Date().toISOString(),
      state: this.state
    };
    return JSON.stringify(payload, null, 2);
  }

  async importStateBackup(rawJson) {
    let parsed;
    try {
      parsed = JSON.parse(String(rawJson || ''));
    } catch {
      throw new Error('Invalid JSON file.');
    }

    const candidate = parsed && typeof parsed === 'object' && parsed.state && typeof parsed.state === 'object'
      ? parsed.state
      : parsed;

    const knownKeys = ['user', 'watchHistory', 'videoBookmarks', 'learn', 'capsule', 'playlists'];
    const looksValid = Boolean(
      candidate &&
      typeof candidate === 'object' &&
      !Array.isArray(candidate) &&
      knownKeys.some((k) => k in candidate)
    );

    if (!looksValid) {
      throw new Error('This file is not a valid ИСИTube backup.');
    }

    this.state = this.normalizeState(candidate);
    this.save();
    await this.hydrateUploadedMedia().catch(() => {});

    return {
      bookmarks: this.state.videoBookmarks.length,
      history: this.state.watchHistory.length,
      memories: this.state.capsule.memories.length,
      playlists: this.state.playlists.length
    };
  }

  save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.state));
    } catch {
      // Ignore quota errors cleanly
    }
    this.notify();
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  notify() {
    this.listeners.forEach((fn) => fn(this.state));
  }

  async hydrateUploadedMedia() {
    try {
      const records = await getAllVideoFiles();
      const deleted = new Set(this.state.deletedVideoIds || []);
      const activeCustomIds = new Set(
        (this.state.customVideos || []).map((v) => v.id)
      );

      let updated = false;
      for (const rec of records) {
        if (!rec || !rec.id) continue;
        if (deleted.has(rec.id) || !activeCustomIds.has(rec.id)) {
          deleteVideoFile(rec.id).catch(() => {});
          continue;
        }
        if (rec.blob instanceof Blob) {
          const prevUrl = this.sessionBlobUrls.get(rec.id);
          if (prevUrl) {
            try { URL.revokeObjectURL(prevUrl); } catch {}
          }
          const objectUrl = URL.createObjectURL(rec.blob);
          this.sessionBlobUrls.set(rec.id, objectUrl);
          updated = true;
        }
      }
      if (updated) {
        this.notify();
      }
    } catch {
      // Ignore IndexedDB unavailability cleanly
    }
  }

  getAllVideos() {
    const deleted = new Set(this.state.deletedVideoIds || []);
    const merged = [...(this.state.customVideos || []), ...VIDEOS]
      .filter((v) => !deleted.has(v.id))
      .map((v) => {
        const edits = this.state.videoEdits?.[v.id];
        const sessionBlob = this.sessionBlobUrls.get(v.id);
        return {
          ...v,
          ...(edits || {}),
          videoSrc: sessionBlob || v.videoSrc || null
        };
      });
    return merged;
  }

  getVideoById(id) {
    return this.getAllVideos().find((v) => v.id === id) || null;
  }

  getMissions() {
    return MISSIONS.map((m) => {
      const extra = (this.state.missions.userSubmissions || []).filter((s) => s.missionId === m.id);
      return {
        ...m,
        submissions: [...extra, ...m.submissions]
      };
    });
  }

  getLearningPaths() {
    return LEARNING_PATHS;
  }

  // Reactions & Subscriptions
  toggleLike(videoId) {
    const likes = new Set(this.state.likes);
    const dislikes = new Set(this.state.dislikes);
    if (likes.has(videoId)) {
      likes.delete(videoId);
    } else {
      likes.add(videoId);
      dislikes.delete(videoId);
    }
    this.state.likes = Array.from(likes);
    this.state.dislikes = Array.from(dislikes);
    this.save();
    return likes.has(videoId);
  }

  toggleDislike(videoId) {
    const likes = new Set(this.state.likes);
    const dislikes = new Set(this.state.dislikes);
    if (dislikes.has(videoId)) {
      dislikes.delete(videoId);
    } else {
      dislikes.add(videoId);
      likes.delete(videoId);
    }
    this.state.likes = Array.from(likes);
    this.state.dislikes = Array.from(dislikes);
    this.save();
    return dislikes.has(videoId);
  }

  toggleSubscribe(creatorId) {
    const subs = new Set(this.state.subscriptions);
    if (subs.has(creatorId)) {
      subs.delete(creatorId);
    } else {
      subs.add(creatorId);
    }
    this.state.subscriptions = Array.from(subs);
    this.save();
    return subs.has(creatorId);
  }

  // Comments
  addComment(videoId, text) {
    const trimmed = String(text || '').trim();
    if (!trimmed) return null;
    const list = this.state.comments[videoId] || [];
    const entry = {
      id: `c-${Date.now()}`,
      author: this.state.user.name,
      isSelf: true,
      text: trimmed,
      createdAt: new Date().toISOString(),
      likes: 0,
      likedByMe: false,
      replies: []
    };
    this.state.comments[videoId] = [entry, ...list];
    this.save();
    return entry;
  }

  addReply(videoId, commentId, text) {
    const trimmed = String(text || '').trim();
    if (!trimmed) return;
    const list = this.state.comments[videoId] || [];
    const target = list.find((c) => c.id === commentId);
    if (!target) return;
    target.replies = target.replies || [];
    target.replies.push({
      id: `r-${Date.now()}`,
      author: this.state.user.name,
      text: trimmed,
      createdAt: new Date().toISOString()
    });
    this.save();
  }

  toggleCommentLike(videoId, commentId) {
    const list = this.state.comments[videoId] || [];
    const target = list.find((c) => c.id === commentId);
    if (!target) return;
    target.likedByMe = !target.likedByMe;
    target.likes += target.likedByMe ? 1 : -1;
    this.save();
  }

  deleteComment(videoId, commentId) {
    const list = this.state.comments[videoId] || [];
    this.state.comments[videoId] = list.filter((c) => c.id !== commentId);
    this.save();
  }

  // History, Watch Progress, Watch Later & Playlists
  getWatchProgress(videoId) {
    const entry = this.state.watchHistory.find((h) => h.videoId === videoId);
    return entry ? Math.max(0, Number(entry.progressSec) || 0) : 0;
  }

  recordHistory(videoId, progressSec = undefined) {
    const existing = this.state.watchHistory.find((h) => h.videoId === videoId);
    const nextProgress = progressSec === undefined || progressSec === null
      ? (existing ? Math.max(0, Math.floor(Number(existing.progressSec) || 0)) : 0)
      : Math.max(0, Math.floor(Number(progressSec) || 0));

    const filtered = this.state.watchHistory.filter((h) => h.videoId !== videoId);
    filtered.unshift({
      videoId,
      watchedAt: new Date().toISOString(),
      progressSec: nextProgress
    });
    this.state.watchHistory = filtered.slice(0, 40);
    this.save();
  }

  saveWatchProgress(videoId, progressSec) {
    this.recordHistory(videoId, Math.max(0, Math.floor(Number(progressSec) || 0)));
  }

  clearHistory() {
    this.state.watchHistory = [];
    this.save();
  }

  toggleWatchLater(videoId) {
    const set = new Set(this.state.watchLater);
    if (set.has(videoId)) {
      set.delete(videoId);
    } else {
      set.add(videoId);
    }
    this.state.watchLater = Array.from(set);
    this.save();
    return set.has(videoId);
  }

  createPlaylist(name, description = '') {
    const trimmed = String(name || '').trim();
    if (!trimmed) return null;
    const pl = {
      id: `pl-${Date.now()}`,
      name: trimmed,
      description: String(description || '').trim(),
      videoIds: []
    };
    this.state.playlists.unshift(pl);
    this.save();
    return pl;
  }

  toggleVideoInPlaylist(playlistId, videoId) {
    const pl = this.state.playlists.find((p) => p.id === playlistId);
    if (!pl) return false;
    const idx = pl.videoIds.indexOf(videoId);
    if (idx >= 0) {
      pl.videoIds.splice(idx, 1);
      this.save();
      return false;
    } else {
      pl.videoIds.push(videoId);
      this.save();
      return true;
    }
  }

  // ИСИTube Learn
  setActivePath(pathId) {
    this.state.learn.activePathId = pathId;
    this.save();
  }

  toggleLessonComplete(lessonId) {
    const set = new Set(this.state.learn.completedLessons);
    let completed = false;
    if (set.has(lessonId)) {
      set.delete(lessonId);
    } else {
      set.add(lessonId);
      completed = true;
      this.bumpStreak();
    }
    this.state.learn.completedLessons = Array.from(set);
    this.save();
    return completed;
  }

  saveQuizResult(videoId, selectedIndex, correct) {
    this.state.learn.quizScores[videoId] = { selectedIndex, correct };
    if (correct) this.bumpStreak();
    this.save();
  }

  bumpStreak() {
    const today = new Date().toISOString().slice(0, 10);
    if (this.state.user.lastStudyDate !== today) {
      this.state.user.learningStreakDays += 1;
      this.state.user.lastStudyDate = today;
    }
  }

  toggleBookmark(videoId) {
    const set = new Set(this.state.learn.bookmarks);
    if (set.has(videoId)) {
      set.delete(videoId);
    } else {
      set.add(videoId);
    }
    this.state.learn.bookmarks = Array.from(set);
    this.save();
    return set.has(videoId);
  }

  addNote(videoId, timeSec, text) {
    const trimmed = String(text || '').trim();
    if (!trimmed) return null;
    const note = {
      id: `note-${Date.now()}`,
      videoId,
      timeSec: Math.max(0, Math.floor(timeSec || 0)),
      text: trimmed,
      createdAt: new Date().toISOString()
    };
    this.state.learn.notes.unshift(note);
    this.save();
    return note;
  }

  deleteNote(noteId) {
    this.state.learn.notes = this.state.learn.notes.filter((n) => n.id !== noteId);
    this.save();
  }

  // Video Timestamp Bookmarks
  getVideoBookmarks(videoId) {
    return (this.state.videoBookmarks || [])
      .filter((b) => b.videoId === videoId)
      .sort((a, b) => a.timeSec - b.timeSec);
  }

  addVideoBookmark({ videoId, timeSec, label = '', note = '' }) {
    const trimmedNote = String(note || '').trim();
    const trimmedLabel = String(label || '').trim();
    if (!trimmedNote && !trimmedLabel) return null;
    const entry = {
      id: `vbm-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      videoId,
      timeSec: Math.max(0, Math.floor(Number(timeSec) || 0)),
      label: trimmedLabel || 'Bookmarked Moment',
      note: trimmedNote,
      createdAt: new Date().toISOString()
    };
    this.state.videoBookmarks = [entry, ...(this.state.videoBookmarks || [])];
    this.save();
    return entry;
  }

  updateVideoBookmark(bookmarkId, { timeSec, label, note }) {
    const list = this.state.videoBookmarks || [];
    const target = list.find((b) => b.id === bookmarkId);
    if (!target) return null;
    if (timeSec !== undefined) target.timeSec = Math.max(0, Math.floor(Number(timeSec) || 0));
    if (label !== undefined) target.label = String(label).trim() || 'Bookmarked Moment';
    if (note !== undefined) target.note = String(note).trim();
    this.save();
    return target;
  }

  deleteVideoBookmark(bookmarkId) {
    this.state.videoBookmarks = (this.state.videoBookmarks || []).filter((b) => b.id !== bookmarkId);
    this.save();
  }

  searchStudyIndex(rawQuery) {
    const q = String(rawQuery || '').trim().toLowerCase();
    const allVideos = this.getAllVideos();
    const videoById = new Map(allVideos.map((v) => [v.id, v]));
    const matchedVideoIds = new Set();

    if (!q) {
      return { notes: [], bookmarks: [], chapters: [], matchedVideoIds };
    }

    const notes = [];
    for (const note of this.state.learn.notes || []) {
      const vid = videoById.get(note.videoId);
      if (!vid) continue;
      if (
        String(note.text || '').toLowerCase().includes(q) ||
        vid.title.toLowerCase().includes(q)
      ) {
        matchedVideoIds.add(vid.id);
        notes.push({
          kind: 'note',
          id: note.id,
          videoId: vid.id,
          videoTitle: vid.title,
          timeSec: Math.max(0, Number(note.timeSec) || 0),
          title: note.text,
          snippet: vid.category
        });
      }
    }

    const bookmarks = [];
    for (const bm of this.state.videoBookmarks || []) {
      const vid = videoById.get(bm.videoId);
      if (!vid) continue;
      if (
        String(bm.label || '').toLowerCase().includes(q) ||
        String(bm.note || '').toLowerCase().includes(q) ||
        vid.title.toLowerCase().includes(q)
      ) {
        matchedVideoIds.add(vid.id);
        bookmarks.push({
          kind: 'bookmark',
          id: bm.id,
          videoId: vid.id,
          videoTitle: vid.title,
          timeSec: Math.max(0, Number(bm.timeSec) || 0),
          title: bm.label || 'Bookmarked Moment',
          snippet: bm.note || ''
        });
      }
    }

    const chapters = [];
    for (const vid of allVideos) {
      for (const ch of vid.chapters || []) {
        if (
          String(ch.title || '').toLowerCase().includes(q) ||
          vid.title.toLowerCase().includes(q)
        ) {
          matchedVideoIds.add(vid.id);
          chapters.push({
            kind: 'chapter',
            videoId: vid.id,
            videoTitle: vid.title,
            timeSec: Math.max(0, Number(ch.time) || 0),
            title: ch.title,
            snippet: vid.category
          });
        }
      }
    }

    return { notes, bookmarks, chapters, matchedVideoIds };
  }

  // Time Capsule
  createCapsuleCollection(name, description = '') {
    const trimmed = String(name || '').trim();
    if (!trimmed) return null;
    const col = {
      id: `col-${Date.now()}`,
      name: trimmed,
      description: String(description || '').trim()
    };
    this.state.capsule.collections.push(col);
    this.save();
    return col;
  }

  addCapsuleMemory({ videoId, collectionId, timestampSec, note, revisitDate, savedAt }) {
    const mem = {
      id: `mem-${Date.now()}`,
      videoId,
      collectionId: collectionId || this.state.capsule.collections[0]?.id || 'col-insights',
      timestampSec: Math.max(0, Math.floor(timestampSec || 0)),
      note: String(note || '').trim(),
      savedAt: savedAt || new Date().toISOString(),
      revisitDate: revisitDate || futureDaysIso(30)
    };
    this.state.capsule.memories.unshift(mem);
    this.save();
    return mem;
  }

  deleteCapsuleMemory(memoryId) {
    this.state.capsule.memories = this.state.capsule.memories.filter((m) => m.id !== memoryId);
    this.save();
  }

  // Creator Missions
  toggleMissionJoin(missionId) {
    const set = new Set(this.state.missions.joinedMissionIds);
    if (set.has(missionId)) set.delete(missionId);
    else set.add(missionId);
    this.state.missions.joinedMissionIds = Array.from(set);
    this.save();
    return set.has(missionId);
  }

  toggleMissionVote(submissionId) {
    const set = new Set(this.state.missions.votedSubmissionIds);
    if (set.has(submissionId)) set.delete(submissionId);
    else set.add(submissionId);
    this.state.missions.votedSubmissionIds = Array.from(set);
    this.save();
    return set.has(submissionId);
  }

  submitMissionEntry({ missionId, title, summary, videoId }) {
    const entry = {
      id: `sub-user-${Date.now()}`,
      missionId,
      videoId: videoId || this.getAllVideos()[0]?.id || 'vid-kinetic-typography',
      creatorId: 'self',
      creatorName: this.state.user.name,
      title: String(title || '').trim(),
      summary: String(summary || '').trim(),
      votes: 1
    };
    this.state.missions.userSubmissions.unshift(entry);
    if (!this.state.missions.joinedMissionIds.includes(missionId)) {
      this.state.missions.joinedMissionIds.push(missionId);
    }
    this.state.missions.votedSubmissionIds.push(entry.id);
    this.pushNotification({
      title: 'Mission Entry Published',
      body: `Your submission "${entry.title}" is live in Creator Missions.`,
      route: 'missions'
    });
    this.save();
    return entry;
  }

  // Discover Beyond Discussions
  addDiscussionReply(discussionId, text) {
    const trimmed = String(text || '').trim();
    if (!trimmed) return;
    const disc = this.state.discussions.find((d) => d.id === discussionId);
    if (!disc) return;
    disc.replies.push({
      id: `dr-${Date.now()}`,
      author: this.state.user.name,
      text: trimmed,
      time: 'Just now'
    });
    this.save();
  }

  normalizeQuiz(rawQuiz) {
    if (!rawQuiz || typeof rawQuiz !== 'object') return null;
    const question = String(rawQuiz.question || '').trim();
    const options = Array.isArray(rawQuiz.options)
      ? rawQuiz.options.map((o) => String(o || '').trim()).filter(Boolean).slice(0, 4)
      : [];
    if (!question || options.length < 2) return null;
    const rawIdx = Number(rawQuiz.correctIndex);
    const correctIndex = Number.isInteger(rawIdx) && rawIdx >= 0 && rawIdx < options.length ? rawIdx : 0;
    const explanation = String(rawQuiz.explanation || '').trim() || `Correct answer: ${options[correctIndex]}`;
    return {
      question,
      options,
      correctIndex,
      explanation
    };
  }

  // Studio Uploads & Channel Management
  async uploadVideo({ title, description, category, durationSec, visualTheme, videoFile, videoBlobUrl, chapters, quiz }) {
    const id = `vid-user-${Date.now()}`;
    let hasLocalFile = false;

    if (videoFile instanceof Blob) {
      await saveVideoFile(id, videoFile);
      const url = URL.createObjectURL(videoFile);
      this.sessionBlobUrls.set(id, url);
      hasLocalFile = true;
    } else if (videoBlobUrl) {
      this.sessionBlobUrls.set(id, videoBlobUrl);
      hasLocalFile = true;
    }

    const normalizedQuiz = this.normalizeQuiz(quiz);

    const video = {
      id,
      title: String(title || 'Untitled Creation').trim(),
      description: String(description || '').trim(),
      creatorId: 'self',
      category: category || 'Creative Tech',
      durationSec: Math.max(1, Number(durationSec) || 180),
      views: 1,
      likes: 1,
      dislikes: 0,
      uploadedDaysAgo: 0,
      isEmergingCreator: true,
      visualTheme: visualTheme || 'architecture',
      thumbnailUrl: null,
      hasLocalFile,
      tags: [category?.toLowerCase() || 'original', 'creator studio'],
      chapters: chapters && chapters.length ? chapters : [{ time: 0, title: 'Introduction' }],
      ...(normalizedQuiz ? { quiz: normalizedQuiz } : {})
    };
    this.state.customVideos.unshift(video);
    this.pushNotification({
      title: 'Video Published',
      body: `"${video.title}" is now available on ИСИTube.`,
      route: `watch/${video.id}`
    });
    this.save();
    return video;
  }

  updateVideo(videoId, patch) {
    const nextPatch = { ...patch };
    if ('quiz' in nextPatch) {
      nextPatch.quiz = this.normalizeQuiz(nextPatch.quiz);
    }
    this.state.videoEdits[videoId] = {
      ...(this.state.videoEdits[videoId] || {}),
      ...nextPatch
    };
    this.save();
  }

  async deleteVideo(videoId) {
    const existingUrl = this.sessionBlobUrls.get(videoId);
    if (existingUrl) {
      try { URL.revokeObjectURL(existingUrl); } catch {}
      this.sessionBlobUrls.delete(videoId);
    }

    this.state.customVideos = this.state.customVideos.filter((v) => v.id !== videoId);
    this.state.watchHistory = this.state.watchHistory.filter((h) => h.videoId !== videoId);
    if (!this.state.deletedVideoIds.includes(videoId)) {
      this.state.deletedVideoIds.push(videoId);
    }
    this.save();

    try {
      await deleteVideoFile(videoId);
    } catch {
      // Ignore IndexedDB errors on cleanup
    }
  }

  updateChannelProfile(patch) {
    this.state.user = { ...this.state.user, ...patch };
    this.save();
  }

  // Notifications & UI
  pushNotification({ title, body, route }) {
    this.state.notifications.unshift({
      id: `notif-${Date.now()}`,
      title,
      body,
      route: route || 'home',
      read: false,
      createdAt: new Date().toISOString()
    });
    this.state.notifications = this.state.notifications.slice(0, 20);
  }

  markAllNotificationsRead() {
    this.state.notifications.forEach((n) => { n.read = true; });
    this.save();
  }

  setActiveCategory(category) {
    this.state.ui.activeCategory = category;
    this.save();
  }

  setSearchQuery(query) {
    this.state.ui.searchQuery = query;
    this.save();
  }

  setDistractionFree(val) {
    this.state.ui.distractionFree = Boolean(val);
    this.save();
  }

  setLearningMode(val) {
    this.state.ui.learningMode = Boolean(val);
    this.save();
  }

  setPlayerVolume(vol) {
    const clamped = Math.max(0, Math.min(1, Number(vol)));
    this.state.ui.playerVolume = Number.isFinite(clamped) ? clamped : 0.75;
    this.save();
  }

  setPlayerMuted(val) {
    this.state.ui.playerMuted = Boolean(val);
    this.save();
  }
}

export const store = new Store();
