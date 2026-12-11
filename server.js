import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocketServer } from 'ws';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const server = http.createServer(app);
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json());

// Serve static assets from project root cleanly
app.use(express.static(__dirname, {
  extensions: ['html']
}));

// In-memory Watch Rooms state for ИСИTube Together
// Note: Ephemeral in-memory storage; clears when server restarts.
const rooms = new Map();

function seedInitialRooms() {
  const now = Date.now();
  rooms.set('LAB-404', {
    code: 'LAB-404',
    title: 'Web Architecture & Design Systems Study',
    videoId: 'vid-web-arch',
    hostName: 'Elena Vance',
    isPlaying: false,
    currentTime: 42,
    updatedAt: now,
    participants: new Map(),
    messages: [
      {
        id: 'seed-msg-1',
        author: 'Elena Vance',
        text: 'Welcome to the study room! Feel free to scrub to Chapter 2 when ready.',
        timestamp: now - 180000,
        isSystem: false
      }
    ]
  });
  rooms.set('SYNTH-9', {
    code: 'SYNTH-9',
    title: 'Modular Synthesis Late-Night Listening',
    videoId: 'vid-modular-synth',
    hostName: 'Marcus Koval',
    isPlaying: false,
    currentTime: 18,
    updatedAt: now,
    participants: new Map(),
    messages: [
      {
        id: 'seed-msg-2',
        author: 'Marcus Koval',
        text: 'Watch the harmonic filter sweep around 01:15 — let us sync up and discuss.',
        timestamp: now - 120000,
        isSystem: false
      }
    ]
  });
}

seedInitialRooms();

function serializeRoom(room) {
  let effectiveTime = room.currentTime;
  if (room.isPlaying) {
    effectiveTime += (Date.now() - room.updatedAt) / 1000;
  }
  return {
    code: room.code,
    title: room.title,
    videoId: room.videoId,
    hostName: room.hostName,
    isPlaying: room.isPlaying,
    currentTime: Number(effectiveTime.toFixed(2)),
    updatedAt: room.updatedAt,
    participants: Array.from(room.participants.values()),
    messages: room.messages.slice(-50)
  };
}

function broadcastToRoom(roomCode, payload, excludeWs = null) {
  const data = JSON.stringify(payload);
  wss.clients.forEach((client) => {
    if (client.readyState === 1 && client.roomCode === roomCode && client !== excludeWs) {
      client.send(data);
    }
  });
}

app.get('/api/health', (req, res) => {
  res.json({ ok: true, activeRooms: rooms.size });
});

app.get('/api/rooms', (req, res) => {
  const list = Array.from(rooms.values()).map((r) => ({
    code: r.code,
    title: r.title,
    videoId: r.videoId,
    hostName: r.hostName,
    participantCount: r.participants.size,
    isPlaying: r.isPlaying
  }));
  res.json({ rooms: list });
});

app.post('/api/rooms', (req, res) => {
  const { title, videoId, hostName } = req.body || {};
  const code = Math.random().toString(36).substring(2, 5).toUpperCase() + '-' + Math.floor(100 + Math.random() * 899);
  const room = {
    code,
    title: String(title || 'ИСИTube Watch Session').slice(0, 80),
    videoId: String(videoId || 'vid-web-arch'),
    hostName: String(hostName || 'Creator').slice(0, 40),
    isPlaying: false,
    currentTime: 0,
    updatedAt: Date.now(),
    participants: new Map(),
    messages: [
      {
        id: `sys-${Date.now()}`,
        author: 'System',
        text: `Room ${code} created. Share the link to watch together in sync.`,
        timestamp: Date.now(),
        isSystem: true
      }
    ]
  };
  rooms.set(code, room);
  res.status(201).json({ room: serializeRoom(room) });
});

// WebSocket Server for ИСИTube Together
const wss = new WebSocketServer({ server, path: '/ws' });

wss.on('connection', (ws) => {
  ws.participantId = `u-${Math.random().toString(36).slice(2, 9)}`;
  ws.roomCode = null;
  ws.userName = 'Guest';

  ws.on('message', (raw) => {
    let msg;
    try {
      msg = JSON.parse(raw.toString());
    } catch {
      return;
    }

    const { type, payload } = msg || {};
    if (!type) return;

    if (type === 'room:join') {
      const code = String(payload?.code || '').trim().toUpperCase();
      if (!code) return;

      // Leave previous room if attached
      if (ws.roomCode && rooms.has(ws.roomCode)) {
        const prev = rooms.get(ws.roomCode);
        prev.participants.delete(ws.participantId);
        broadcastToRoom(ws.roomCode, {
          type: 'room:presence',
          payload: { participants: Array.from(prev.participants.values()) }
        });
      }

      if (!rooms.has(code)) {
        rooms.set(code, {
          code,
          title: String(payload?.title || `Watch Room ${code}`).slice(0, 80),
          videoId: String(payload?.videoId || 'vid-web-arch'),
          hostName: String(payload?.userName || 'Host').slice(0, 40),
          isPlaying: false,
          currentTime: 0,
          updatedAt: Date.now(),
          participants: new Map(),
          messages: []
        });
      }

      const room = rooms.get(code);
      ws.roomCode = code;
      ws.userName = String(payload?.userName || 'Explorer').slice(0, 40);

      room.participants.set(ws.participantId, {
        id: ws.participantId,
        name: ws.userName,
        joinedAt: Date.now()
      });

      const joinMsg = {
        id: `join-${Date.now()}-${ws.participantId}`,
        author: 'System',
        text: `${ws.userName} joined the watch room.`,
        timestamp: Date.now(),
        isSystem: true
      };
      if (!room.messages.some((m) => m.id === joinMsg.id)) {
        room.messages.push(joinMsg);
        if (room.messages.length > 60) room.messages.shift();
      }

      ws.send(JSON.stringify({
        type: 'room:state',
        payload: {
          ...serializeRoom(room),
          selfId: ws.participantId
        }
      }));

      broadcastToRoom(code, {
        type: 'room:presence',
        payload: {
          participants: Array.from(room.participants.values()),
          systemMessage: joinMsg
        }
      }, ws);
    }

    if (type === 'player:sync' && ws.roomCode && rooms.has(ws.roomCode)) {
      const room = rooms.get(ws.roomCode);
      room.isPlaying = Boolean(payload?.isPlaying);
      room.currentTime = Math.max(0, Number(payload?.currentTime) || 0);
      room.updatedAt = Date.now();

      broadcastToRoom(ws.roomCode, {
        type: 'player:sync',
        payload: {
          isPlaying: room.isPlaying,
          currentTime: room.currentTime,
          updatedAt: room.updatedAt,
          actorName: ws.userName
        }
      }, ws);
    }

    if (type === 'video:change' && ws.roomCode && rooms.has(ws.roomCode)) {
      const room = rooms.get(ws.roomCode);
      const nextVideoId = String(payload?.videoId || '').trim();
      if (!nextVideoId) return;
      room.videoId = nextVideoId;
      room.currentTime = 0;
      room.isPlaying = true;
      room.updatedAt = Date.now();

      const sysMsg = {
        id: `vid-${Date.now()}-${ws.participantId}`,
        author: 'System',
        text: `${ws.userName} switched the room video.`,
        timestamp: Date.now(),
        isSystem: true
      };
      room.messages.push(sysMsg);

      broadcastToRoom(ws.roomCode, {
        type: 'video:change',
        payload: {
          videoId: room.videoId,
          isPlaying: room.isPlaying,
          currentTime: 0,
          updatedAt: room.updatedAt,
          systemMessage: sysMsg
        }
      });
    }

    if (type === 'chat:message' && ws.roomCode && rooms.has(ws.roomCode)) {
      const room = rooms.get(ws.roomCode);
      const text = String(payload?.text || '').trim().slice(0, 400);
      const msgId = String(payload?.id || `chat-${Date.now()}-${ws.participantId}`);
      if (!text) return;

      // Idempotency guard
      if (room.messages.some((m) => m.id === msgId)) return;

      const chatMsg = {
        id: msgId,
        author: ws.userName,
        text,
        timestamp: Date.now(),
        isSystem: false
      };
      room.messages.push(chatMsg);
      if (room.messages.length > 60) room.messages.shift();

      broadcastToRoom(ws.roomCode, {
        type: 'chat:message',
        payload: chatMsg
      });
    }
  });

  ws.on('close', () => {
    if (ws.roomCode && rooms.has(ws.roomCode)) {
      const room = rooms.get(ws.roomCode);
      room.participants.delete(ws.participantId);
      const leaveMsg = {
        id: `leave-${Date.now()}-${ws.participantId}`,
        author: 'System',
        text: `${ws.userName} left the room.`,
        timestamp: Date.now(),
        isSystem: true
      };
      room.messages.push(leaveMsg);
      broadcastToRoom(ws.roomCode, {
        type: 'room:presence',
        payload: {
          participants: Array.from(room.participants.values()),
          systemMessage: leaveMsg
        }
      });
    }
  });
});

// SPA fallback
app.use((req, res) => {
  res.sendFile(path.join(__dirname, 'index.html'));
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`ИСИTube server running at http://0.0.0.0:${PORT}`);
});
