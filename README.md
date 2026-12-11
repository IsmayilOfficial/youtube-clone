# ИСИTube

**Discover More. Learn More. Create More.**

ИСИTube is an original video-sharing, structured learning, and collaborative discovery platform. Designed around a deep charcoal aesthetic with violet and electric-blue accents, ИСИTube moves beyond passive algorithmic feeds by combining interactive video learning paths, serendipitous topic discovery, real-time co-watching rooms, creative community challenges, and a personal Time Capsule archive.

---

## Walkthrough Video & Live Preview

![ИСИTube Platform Walkthrough](docs/media/isitube-walkthrough.gif)

- **Watch Full MP4 Walkthrough**: [`docs/media/isitube-walkthrough.mp4`](docs/media/isitube-walkthrough.mp4)

<video src="docs/media/isitube-walkthrough.mp4" controls width="100%" preload="metadata">
  Your browser does not support embedded video. <a href="docs/media/isitube-walkthrough.mp4">Download or play the ИСИTube walkthrough MP4</a>.
</video>

---

## Screenshots

### 1. Homepage & Discovery Feed
Features the welcome showcase, active **Continue Learning** progress card, **Discover Beyond** spotlight with instant shuffle, category filter bar, recommended videos, trending Creator Missions, and emerging creators.

![ИСИTube Homepage](src/assets/images/screenshot_isitube_home_1797012088160.jpg)

### 2. Video Watch Page & Timestamp Bookmarks
Full-featured viewing workspace with an interactive player, visual **timestamp bookmark pins** directly on the scrubber bar, custom timestamped notes, chapters, Learning Mode, Distraction-Free Focus View, comments with replies, and 1-click sharing into playlists, Time Capsule, or Watch Together rooms.

![ИСИTube Watch Page and Timestamp Bookmarks](src/assets/images/screenshot_isitube_watch_1797012086912.jpg)

### 3. ИСИTube Learn
Structured educational journeys (including *Learn Web Development* from HTML fundamentals to Frontend Projects), visual progress tracking, daily learning streaks, interactive checkpoint mini-quizzes, pinned study videos, and timestamped study notes.

![ИСИTube Learn Dashboard](src/assets/images/screenshot_isitube_learn_1797012088064.jpg)

### 4. ИСИTube Together
Collaborative watch rooms powered by a real-time WebSocket server (`/ws`), synchronizing play/pause/seek state, active video selection, online participant presence, and live room chat across connected browser tabs.

![ИСИTube Together Watch Room](src/assets/images/screenshot_isitube_together_1797012088563.jpg)

---

## Core & Unique Features

### Signature Experiences
- **ИСИTube Learn (`#/learn`)**
  - Multi-step curated learning paths (*Learn Web Development*, *Creative Sound & Web Audio*, *Systems & Cosmic Intuition*).
  - Lesson completion tracking, visual progress bars, and active study day streaks.
  - Inline post-video **mini-quizzes** with instant explanations.
  - Aggregated **Timestamp Bookmarks** and **Study Notes** with 1-click playback jump to the saved second.
- **Discover Beyond (`#/beyond`)**
  - **"Surprise Me"** recommendation engine that surfaces topics outside your recent watch history.
  - Curated cross-disciplinary topic cards and **Voices From Smaller Creators** (channels under 15K subscribers).
  - Interactive **Trending Discussions** where users can read and contribute perspectives.
- **ИСИTube Together (`#/together`)**
  - Create a watch room or join by room code (e.g., `LAB-404`, `SYNTH-9`).
  - Copyable room invite links (`/#/together?room=CODE`) and a 1-click **"Open 2nd Tab to Test Sync"** helper.
  - Synchronized playback state, video switching, participant presence list, and real-time room chat over WebSockets.
- **Creator Missions (`#/missions`)**
  - Weekly creative prompts (e.g., *"Explain Something Complex in 60 Seconds"*, *"Create Something From Nothing"*).
  - Join challenges, publish new mission entries, vote on community submissions, and browse past winners.
- **Time Capsule (`#/capsule`)**
  - Save memorable video moments into custom collections with personal reflection notes, captured timestamps, and target revisit dates.
  - Dedicated **"Saved 6+ Months Ago"** and **"Ready to Revisit"** smart filters.

### Video Platform & Watch Page (`#/watch/:id`)
- **Dual-Mode Media Player (`js/player.js`)**:
  - Plays real user-uploaded `.mp4` / `.webm` video files via HTML5 `<video>`.
  - Renders deterministic, 60fps chapter-reactive HTML5 `<canvas>` scenes (architectural layers, audio oscilloscopes, orbital mechanics, and code visuals) with optional Web Audio ambient sound for built-in curated videos so playback and timeline scrubbing always work reliably.
  - Supports playback speed (`0.75x`–`2.0x`), `±10s` skip, fullscreen, **Learning Mode**, and **Distraction-Free Focus View**.
- **Video Timestamp Bookmarking**:
  - Save specific timestamps (`MM:SS` or seconds) with custom labels and notes via the player bar **Bookmark** button, the **`B`** keyboard shortcut, or the Watch Page sidebar.
  - Bookmarks appear as clickable pins directly along the player scrubber timeline and support jumping, editing, link copying (`?t=sec`), and deletion without interrupting playback.
- **Full Library & Social Controls**:
  - Live autocomplete search across videos, learning paths, and creators.
  - Category filtering, likes/dislikes, channel pages (`#/channel/:id`), subscriptions, watch history with resume bars, Watch Later queue, custom playlists, comments with nested replies, and unread notifications.
- **Creator Studio (`#/studio`)**:
  - Publish videos (with optional local `.mp4`/`.webm` file upload and custom chapters), edit or delete library entries, moderate comments, customize channel identity, and view sample engagement charts.

---

## Keyboard Shortcuts (Watch Page)

| Key | Action |
| --- | --- |
| `Space` / `K` | Play / Pause video |
| `J` | Rewind 10 seconds |
| `L` | Forward 10 seconds |
| `B` | Open Timestamp Bookmark dialog at current time |
| `Esc` | Close active modal dialog |

---

## Architecture & Project Structure

```text
.
├── server.js                  # Express static server + WebSocket (/ws) watch-room sync + REST room API
├── index.html                 # Application shell, top bar, collapsible sidebar, modal & toast portals
├── styles.css                 # Dark-charcoal design tokens, responsive grids, player & timeline pin styles
├── package.json               # Scripts (dev, start, build, lint) & dependencies (express, ws)
├── docs/
│   └── media/
│       ├── isitube-walkthrough.mp4   # H.264 showcase video walkthrough
│       └── isitube-walkthrough.gif   # Animated preview used in README
├── src/assets/images/         # Generated studio visuals & platform screenshots
└── js/
    ├── app.js                 # Hash SPA router, global search autocomplete, notifications & delegation
    ├── data.js                # Curated videos, creators, learning paths, missions & discovery topics
    ├── store.js               # localStorage-backed reactive state store (bookmarks, notes, capsule, etc.)
    ├── components.js          # Video cards, bespoke SVG artwork/avatar fallbacks, modals & toast helpers
    ├── player.js              # Unified HTML5 Video / Canvas Stage player + timeline bookmark pins
    └── views/
        ├── home.js            # Redesigned homepage feed & discovery highlights
        ├── watch.js           # Video watch page, timestamp bookmarks, notes, quiz & comments
        ├── learn.js           # ИСИTube Learn paths, quizzes & study archive
        ├── beyond.js          # Discover Beyond ("Surprise Me", topics, emerging creators, discussions)
        ├── together.js        # ИСИTube Together real-time WebSocket watch rooms
        ├── missions.js        # Creator Missions challenges, submissions & community voting
        ├── capsule.js         # Time Capsule collections, 6-month filter & revisit memories
        ├── studio.js          # Creator Studio upload, management, moderation & customization
        └── library.js         # Channel, Profile, Subscriptions, History, Watch Later & Playlists views
```

---

## Getting Started

### Prerequisites
- **Node.js 22+** and **npm**

### Installation & Development
```bash
npm install
npm run dev
```

The server starts on **`http://0.0.0.0:3000`** (accessible at `http://localhost:3000`).

### Verification Commands
```bash
npm run build   # Syntax-checks server.js and all frontend ES modules
npm run lint    # Validates all JS module syntax
npm start       # Starts the Express + WebSocket server on port 3000
```

---

## Backend Endpoints & Data Persistence

- **`GET /api/health`** — Returns server status and active Watch Room count.
- **`GET /api/rooms`** — Lists active ИСИTube Together rooms.
- **`POST /api/rooms`** — Creates a new Watch Room with a generated room code.
- **`WS /ws`** — WebSocket endpoint handling `room:join`, `room:state`, `room:presence`, `player:sync`, `video:change`, and `chat:message`.

### Demo vs. Production Scope
- **Client Persistence**: User preferences, learning progress, timestamp bookmarks, notes, comments, Time Capsule memories, playlists, watch history, and uploaded video metadata persist locally in browser `localStorage` (`isitube_platform_state_v1`). Uploaded local video files play in-session via `URL.createObjectURL`.
- **Watch Rooms**: `ИСИTube Together` uses real server-side WebSocket synchronization across tabs/clients, backed by in-memory room state (rooms clear when the server restarts).
- **Analytics**: Creator Studio metrics display clearly labeled sample telemetry combined with your local uploads and comments.
