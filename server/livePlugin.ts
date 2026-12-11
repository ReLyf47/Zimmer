import crypto from 'node:crypto';
import fs from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Server as HttpServer } from 'node:http';
import os from 'node:os';
import { execFileSync } from 'node:child_process';
import { bin as defaultCloudflaredBin, install as installCloudflared, Tunnel, use as useCloudflaredBin } from 'cloudflared';
import type { Connect, Plugin } from 'vite';
import { WebSocket, WebSocketServer } from 'ws';

const DEFAULT_ROOM_ID = '84291043318';

interface ServerPeer {
  peerId: string;
  ws: WebSocket;
  name: string;
  avatarColor: string;
  role: string;
  isHost: boolean;
  muted: boolean;
  cameraOn: boolean;
  handRaised: boolean;
  speaking: boolean;
  inWaitingRoom: boolean;
  screenSharing: boolean;
  screenStreamId: string | null;
  shareTitle: string;
}

interface LiveRoom {
  roomId: string;
  meetingId: string;
  topic: string;
  hostPeerId: string;
  locked: boolean;
  waitingRoom: boolean;
  peers: Map<string, ServerPeer>;
  syntheticParticipants: Record<string, unknown>[];
  createdAt: number;
}

interface TunnelRuntimeState {
  publicUrl: string | null;
  lanUrl: string | null;
  localUrl: string;
  tunnelStatus: 'starting' | 'ready' | 'disabled' | 'error';
  tunnelError: string | null;
}

function normalizeRoomId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '');
  return cleaned || DEFAULT_ROOM_ID;
}

function formatMeetingId(roomId: string): string {
  if (/^\d{9,11}$/.test(roomId)) {
    if (roomId.length === 11) {
      return `${roomId.slice(0, 3)} ${roomId.slice(3, 7)} ${roomId.slice(7)}`;
    }
    if (roomId.length === 10) {
      return `${roomId.slice(0, 3)} ${roomId.slice(3, 6)} ${roomId.slice(6)}`;
    }
    return `${roomId.slice(0, 3)} ${roomId.slice(3, 6)} ${roomId.slice(6)}`;
  }
  return roomId;
}

function getLanIpAddress(): string | null {
  const interfaces = os.networkInterfaces();
  for (const entries of Object.values(interfaces)) {
    if (!entries) continue;
    for (const info of entries) {
      if (info.family === 'IPv4' && !info.internal) {
        return info.address;
      }
    }
  }
  return null;
}

function resolveSystemCloudflared(): string | null {
  try {
    const cmd = process.platform === 'win32' ? 'where' : 'which';
    const out = execFileSync(cmd, ['cloudflared'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
    const first = out.split(/\r?\n/)[0]?.trim();
    if (first && fs.existsSync(first)) return first;
  } catch {
    // not found on PATH
  }
  return null;
}

function sendJson(ws: WebSocket, payload: unknown) {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(payload));
  }
}

function serializePeer(p: ServerPeer) {
  return {
    peerId: p.peerId,
    name: p.name,
    avatarColor: p.avatarColor,
    role: p.role,
    isHost: p.isHost,
    muted: p.muted,
    cameraOn: p.cameraOn,
    handRaised: p.handRaised,
    speaking: p.speaking,
    inWaitingRoom: p.inWaitingRoom,
    screenSharing: p.screenSharing,
    screenStreamId: p.screenStreamId,
    shareTitle: p.shareTitle,
  };
}

function serializeRoomSummary(room: LiveRoom) {
  const hostPeer = room.peers.get(room.hostPeerId);
  return {
    exists: true,
    roomId: room.roomId,
    meetingId: room.meetingId,
    topic: room.topic,
    hostName: hostPeer?.name || 'Host',
    peerCount: Array.from(room.peers.values()).filter((p) => !p.inWaitingRoom).length,
    locked: room.locked,
    waitingRoom: room.waitingRoom,
  };
}

function sanitizeSyntheticList(raw: unknown): Record<string, unknown>[] {
  if (!Array.isArray(raw)) return [];
  return raw.slice(0, 200).map((item) => {
    const obj = typeof item === 'object' && item !== null ? (item as Record<string, unknown>) : {};
    return {
      id: String(obj.id || ''),
      name: String(obj.name || 'Participant'),
      pronouns: typeof obj.pronouns === 'string' ? obj.pronouns : undefined,
      role: typeof obj.role === 'string' ? obj.role : 'participant',
      cameraOn: Boolean(obj.cameraOn),
      videoSource: obj.videoSource === 'procedural' || obj.videoSource === 'none' ? obj.videoSource : 'procedural',
      avatarColor: typeof obj.avatarColor === 'string' ? obj.avatarColor : '#2974A8',
      virtualBg: typeof obj.virtualBg === 'string' ? obj.virtualBg : 'none',
      proceduralSeed: typeof obj.proceduralSeed === 'number' ? obj.proceduralSeed : 123,
      proceduralScene: typeof obj.proceduralScene === 'string' ? obj.proceduralScene : 'office',
      muted: Boolean(obj.muted),
      speaking: Boolean(obj.speaking),
      handRaised: Boolean(obj.handRaised),
      inWaitingRoom: Boolean(obj.inWaitingRoom),
      pinned: Boolean(obj.pinned),
      spotlighted: Boolean(obj.spotlighted),
    };
  });
}

function printLiveBanner(state: TunnelRuntimeState) {
  const joinBase = state.publicUrl || state.lanUrl || state.localUrl;
  const joinLink = `${joinBase}/j/${DEFAULT_ROOM_ID}`;
  const lines = [
    '  Zimmer Live Meeting Ready',
    `  Host App:       ${state.localUrl}`,
    `  Joinable Link:  ${joinLink}`,
  ];
  if (state.lanUrl && state.publicUrl) {
    lines.push(`  LAN Link:       ${state.lanUrl}/j/${DEFAULT_ROOM_ID}`);
  }
  if (state.tunnelStatus === 'error' && state.tunnelError) {
    lines.push(`  Tunnel Notice:  ${state.tunnelError}`);
  }
  const width = Math.max(...lines.map((l) => l.length), 64) + 2;
  const pad = (s: string) => s + ' '.repeat(Math.max(0, width - s.length));
  console.log('');
  console.log(`╭${'─'.repeat(width)}╮`);
  for (const line of lines) {
    console.log(`│${pad(line)}│`);
  }
  console.log(`╰${'─'.repeat(width)}╯`);
  console.log('');
}

function attachLiveServer(httpServer: HttpServer, middlewares: Connect.Server) {
  const rooms = new Map<string, LiveRoom>();
  const state: TunnelRuntimeState = {
    publicUrl: null,
    lanUrl: null,
    localUrl: 'http://localhost:5173',
    tunnelStatus: process.env.ZIMMER_TUNNEL === '0' || process.env.CI === 'true' ? 'disabled' : 'starting',
    tunnelError: null,
  };

  const wss = new WebSocketServer({ noServer: true });

  httpServer.on('upgrade', (req, socket, head) => {
    try {
      const url = new URL(req.url || '/', 'http://localhost');
      if (url.pathname !== '/ws/live') {
        return; // Leave Vite HMR and other upgrade handlers untouched
      }
      wss.handleUpgrade(req, socket, head, (ws) => {
        wss.emit('connection', ws, req);
      });
    } catch {
      // ignore malformed upgrade URLs
    }
  });

  const broadcastAdmitted = (room: LiveRoom, excludePeerId: string | null, payload: unknown) => {
    for (const peer of room.peers.values()) {
      if (peer.peerId === excludePeerId || peer.inWaitingRoom) continue;
      sendJson(peer.ws, payload);
    }
  };

  const broadcastAll = (room: LiveRoom, excludePeerId: string | null, payload: unknown) => {
    for (const peer of room.peers.values()) {
      if (peer.peerId === excludePeerId) continue;
      sendJson(peer.ws, payload);
    }
  };

  const getAdmittedPeers = (room: LiveRoom, excludePeerId: string) =>
    Array.from(room.peers.values())
      .filter((p) => p.peerId !== excludePeerId && !p.inWaitingRoom)
      .map(serializePeer);

  const removePeerFromRoom = (roomId: string, peerId: string) => {
    const room = rooms.get(roomId);
    if (!room) return;
    const leaving = room.peers.get(peerId);
    if (!leaving) return;
    room.peers.delete(peerId);
    if (room.hostPeerId === peerId) {
      room.hostPeerId = '';
    }
    if (!leaving.inWaitingRoom) {
      broadcastAdmitted(room, null, { type: 'peer-left', peerId });
    } else if (room.hostPeerId) {
      const host = room.peers.get(room.hostPeerId);
      if (host) sendJson(host.ws, { type: 'peer-left', peerId });
    }
    if (room.peers.size === 0) {
      rooms.delete(roomId);
    }
  };

  wss.on('connection', (ws: WebSocket) => {
    let currentRoomId: string | null = null;
    let currentPeerId: string | null = null;

    ws.on('message', (rawData) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(String(rawData)) as Record<string, unknown>;
      } catch {
        return;
      }

      const type = String(msg.type || '');

      if (type === 'ping') {
        sendJson(ws, { type: 'pong', ts: Date.now() });
        return;
      }

      if (type === 'join') {
        if (currentRoomId && currentPeerId) {
          removePeerFromRoom(currentRoomId, currentPeerId);
        }
        const roomId = normalizeRoomId(String(msg.roomId || msg.meetingId || DEFAULT_ROOM_ID));
        const peerInput = (typeof msg.peer === 'object' && msg.peer !== null
          ? msg.peer
          : {}) as Record<string, unknown>;
        const requestedHost = Boolean(peerInput.isHost);
        const peerId = `peer-${crypto.randomUUID().slice(0, 8)}`;

        let room = rooms.get(roomId);
        if (!room) {
          room = {
            roomId,
            meetingId: String(msg.meetingId || formatMeetingId(roomId)),
            topic: String(msg.topic || 'Zoom Workplace Meeting'),
            hostPeerId: requestedHost ? peerId : '',
            locked: false,
            waitingRoom: Boolean(msg.waitingRoom),
            peers: new Map(),
            syntheticParticipants: [],
            createdAt: Date.now(),
          };
          rooms.set(roomId, room);
        }

        const existingHostAlive = Boolean(room.hostPeerId && room.peers.has(room.hostPeerId));
        const isEffectiveHost = requestedHost && !existingHostAlive;

        if (room.locked && !isEffectiveHost) {
          sendJson(ws, {
            type: 'room-error',
            code: 'LOCKED',
            message: 'This meeting has been locked by the host.',
          });
          return;
        }

        if (isEffectiveHost) {
          room.hostPeerId = peerId;
          if (typeof msg.topic === 'string' && msg.topic.trim()) {
            room.topic = msg.topic.trim();
          }
          if (typeof msg.meetingId === 'string' && msg.meetingId.trim()) {
            room.meetingId = msg.meetingId.trim();
          }
          if (typeof msg.waitingRoom === 'boolean') {
            room.waitingRoom = msg.waitingRoom;
          }
        }

        const inWaitingRoom = !isEffectiveHost && room.waitingRoom;
        const newPeer: ServerPeer = {
          peerId,
          ws,
          name: String(peerInput.name || (isEffectiveHost ? 'You (Host)' : 'Guest')).slice(0, 80),
          avatarColor: String(peerInput.avatarColor || '#0E72ED'),
          role: isEffectiveHost ? 'host' : String(peerInput.role || 'participant'),
          isHost: isEffectiveHost,
          muted: Boolean(peerInput.muted),
          cameraOn: Boolean(peerInput.cameraOn),
          handRaised: Boolean(peerInput.handRaised),
          speaking: false,
          inWaitingRoom,
          screenSharing: false,
          screenStreamId: null,
          shareTitle: '',
        };

        room.peers.set(peerId, newPeer);
        currentRoomId = roomId;
        currentPeerId = peerId;

        if (isEffectiveHost) {
          const shareBase = state.publicUrl || state.lanUrl || state.localUrl;
          console.log(`[Zimmer Live] Room "${room.topic}" live -> ${shareBase}/j/${room.roomId}`);
        }

        sendJson(ws, {
          type: 'joined',
          selfPeerId: peerId,
          room: serializeRoomSummary(room),
          inWaitingRoom,
          peers: inWaitingRoom ? [] : getAdmittedPeers(room, peerId),
          syntheticParticipants: inWaitingRoom ? [] : room.syntheticParticipants,
        });

        if (inWaitingRoom) {
          if (room.hostPeerId) {
            const hostPeer = room.peers.get(room.hostPeerId);
            if (hostPeer) {
              sendJson(hostPeer.ws, { type: 'peer-joined', peer: serializePeer(newPeer) });
            }
          }
        } else {
          broadcastAdmitted(room, peerId, { type: 'peer-joined', peer: serializePeer(newPeer) });
        }
        return;
      }

      if (!currentRoomId || !currentPeerId) return;
      const room = rooms.get(currentRoomId);
      if (!room) return;
      const sender = room.peers.get(currentPeerId);
      if (!sender) return;

      if (type === 'leave') {
        removePeerFromRoom(currentRoomId, currentPeerId);
        currentRoomId = null;
        currentPeerId = null;
        return;
      }

      if (type === 'signal') {
        if (sender.inWaitingRoom) return;
        const targetId = String(msg.targetPeerId || '');
        const target = room.peers.get(targetId);
        if (!target || target.inWaitingRoom) return;
        sendJson(target.ws, {
          type: 'signal',
          fromPeerId: sender.peerId,
          payload: msg.payload,
        });
        return;
      }

      if (type === 'peer-state') {
        const patchInput = (typeof msg.patch === 'object' && msg.patch !== null
          ? msg.patch
          : {}) as Record<string, unknown>;
        const applied: Record<string, unknown> = {};
        if (typeof patchInput.name === 'string') {
          sender.name = patchInput.name.slice(0, 80);
          applied.name = sender.name;
        }
        if (typeof patchInput.avatarColor === 'string') {
          sender.avatarColor = patchInput.avatarColor;
          applied.avatarColor = sender.avatarColor;
        }
        if (typeof patchInput.muted === 'boolean') {
          sender.muted = patchInput.muted;
          applied.muted = sender.muted;
        }
        if (typeof patchInput.cameraOn === 'boolean') {
          sender.cameraOn = patchInput.cameraOn;
          applied.cameraOn = sender.cameraOn;
        }
        if (typeof patchInput.handRaised === 'boolean') {
          sender.handRaised = patchInput.handRaised;
          applied.handRaised = sender.handRaised;
        }
        if (typeof patchInput.speaking === 'boolean') {
          sender.speaking = patchInput.speaking;
          applied.speaking = sender.speaking;
        }
        if (typeof patchInput.screenSharing === 'boolean') {
          sender.screenSharing = patchInput.screenSharing;
          applied.screenSharing = sender.screenSharing;
        }
        if (patchInput.screenStreamId === null || typeof patchInput.screenStreamId === 'string') {
          sender.screenStreamId = patchInput.screenStreamId;
          applied.screenStreamId = sender.screenStreamId;
        }
        if (typeof patchInput.shareTitle === 'string') {
          sender.shareTitle = patchInput.shareTitle;
          applied.shareTitle = sender.shareTitle;
        }
        if (!sender.inWaitingRoom && Object.keys(applied).length > 0) {
          broadcastAdmitted(room, sender.peerId, {
            type: 'peer-updated',
            peerId: sender.peerId,
            patch: applied,
          });
        }
        return;
      }

      if (type === 'chat') {
        if (sender.inWaitingRoom) return;
        const chatMsg = (typeof msg.message === 'object' && msg.message !== null
          ? msg.message
          : null) as Record<string, unknown> | null;
        if (!chatMsg) return;
        const recipientId = String(chatMsg.recipientId || 'everyone');
        if (recipientId === 'everyone') {
          broadcastAdmitted(room, sender.peerId, {
            type: 'chat',
            fromPeerId: sender.peerId,
            message: chatMsg,
          });
        } else {
          const target = room.peers.get(recipientId);
          if (target && !target.inWaitingRoom) {
            sendJson(target.ws, {
              type: 'chat',
              fromPeerId: sender.peerId,
              message: chatMsg,
            });
          }
        }
        return;
      }

      if (type === 'reaction') {
        if (sender.inWaitingRoom) return;
        broadcastAdmitted(room, sender.peerId, {
          type: 'reaction',
          fromPeerId: sender.peerId,
          emoji: String(msg.emoji || '👍'),
          senderName: String(msg.senderName || sender.name),
        });
        return;
      }

      if (type === 'host-action') {
        if (room.hostPeerId !== sender.peerId) return;
        const action = String(msg.action || '');
        const targetId = typeof msg.targetPeerId === 'string' ? msg.targetPeerId : '';

        if (action === 'admit' && targetId) {
          const target = room.peers.get(targetId);
          if (target && target.inWaitingRoom) {
            target.inWaitingRoom = false;
            sendJson(target.ws, {
              type: 'admitted',
              room: serializeRoomSummary(room),
              peers: getAdmittedPeers(room, target.peerId),
              syntheticParticipants: room.syntheticParticipants,
            });
            sendJson(sender.ws, {
              type: 'peer-updated',
              peerId: target.peerId,
              patch: { inWaitingRoom: false },
            });
            for (const other of room.peers.values()) {
              if (other.peerId === target.peerId || other.peerId === sender.peerId || other.inWaitingRoom) continue;
              sendJson(other.ws, { type: 'peer-joined', peer: serializePeer(target) });
            }
          }
          return;
        }

        if (action === 'admit-all') {
          for (const target of room.peers.values()) {
            if (!target.inWaitingRoom) continue;
            target.inWaitingRoom = false;
            sendJson(target.ws, {
              type: 'admitted',
              room: serializeRoomSummary(room),
              peers: getAdmittedPeers(room, target.peerId),
              syntheticParticipants: room.syntheticParticipants,
            });
            sendJson(sender.ws, {
              type: 'peer-updated',
              peerId: target.peerId,
              patch: { inWaitingRoom: false },
            });
            for (const other of room.peers.values()) {
              if (other.peerId === target.peerId || other.peerId === sender.peerId || other.inWaitingRoom) continue;
              sendJson(other.ws, { type: 'peer-joined', peer: serializePeer(target) });
            }
          }
          return;
        }

        if (action === 'waiting-room' && targetId) {
          const target = room.peers.get(targetId);
          if (target && target.peerId !== room.hostPeerId) {
            target.inWaitingRoom = true;
            target.speaking = false;
            sendJson(target.ws, { type: 'moved-to-waiting-room' });
            sendJson(sender.ws, {
              type: 'peer-updated',
              peerId: target.peerId,
              patch: { inWaitingRoom: true, speaking: false },
            });
            for (const other of room.peers.values()) {
              if (other.peerId === target.peerId || other.peerId === sender.peerId || other.inWaitingRoom) continue;
              sendJson(other.ws, { type: 'peer-left', peerId: target.peerId });
            }
          }
          return;
        }

        if (action === 'remove' && targetId) {
          const target = room.peers.get(targetId);
          if (target && target.peerId !== room.hostPeerId) {
            sendJson(target.ws, { type: 'kicked', reason: 'Removed by the host' });
            room.peers.delete(target.peerId);
            broadcastAll(room, null, { type: 'peer-left', peerId: target.peerId });
            try {
              target.ws.close(1000, 'Removed by host');
            } catch {
              // ignore
            }
          }
          return;
        }

        if (action === 'mute' && targetId) {
          const target = room.peers.get(targetId);
          if (target && target.peerId !== room.hostPeerId) {
            target.muted = true;
            target.speaking = false;
            sendJson(target.ws, { type: 'force-mute' });
            broadcastAdmitted(room, null, {
              type: 'peer-updated',
              peerId: target.peerId,
              patch: { muted: true, speaking: false },
            });
          }
          return;
        }

        if (action === 'mute-all') {
          for (const target of room.peers.values()) {
            if (target.peerId === room.hostPeerId) continue;
            target.muted = true;
            target.speaking = false;
            sendJson(target.ws, { type: 'force-mute' });
            broadcastAdmitted(room, null, {
              type: 'peer-updated',
              peerId: target.peerId,
              patch: { muted: true, speaking: false },
            });
          }
          return;
        }

        if (action === 'security') {
          const payload = (typeof msg.payload === 'object' && msg.payload !== null
            ? msg.payload
            : {}) as Record<string, unknown>;
          const patch: Record<string, unknown> = {};
          if (typeof payload.locked === 'boolean') {
            room.locked = payload.locked;
            patch.locked = room.locked;
          }
          if (typeof payload.waitingRoom === 'boolean') {
            room.waitingRoom = payload.waitingRoom;
            patch.waitingRoom = room.waitingRoom;
          }
          if (Object.keys(patch).length > 0) {
            broadcastAll(room, null, { type: 'room-updated', patch });
          }
          return;
        }

        if (action === 'sync-synthetic') {
          room.syntheticParticipants = sanitizeSyntheticList(msg.payload);
          for (const peer of room.peers.values()) {
            if (peer.peerId === room.hostPeerId || peer.inWaitingRoom) continue;
            sendJson(peer.ws, {
              type: 'synthetic-sync',
              participants: room.syntheticParticipants,
            });
          }
          return;
        }

        if (action === 'end-all') {
          for (const peer of room.peers.values()) {
            if (peer.peerId === room.hostPeerId) continue;
            sendJson(peer.ws, { type: 'room-ended' });
            try {
              peer.ws.close(1000, 'Meeting ended by host');
            } catch {
              // ignore
            }
          }
          room.peers.clear();
          rooms.delete(room.roomId);
        }
      }
    });

    ws.on('close', () => {
      if (currentRoomId && currentPeerId) {
        removePeerFromRoom(currentRoomId, currentPeerId);
      }
      currentRoomId = null;
      currentPeerId = null;
    });
  });

  // HTTP API middleware (/api/live/config, /api/live/rooms/:roomId)
  middlewares.use((req: IncomingMessage, res: ServerResponse, next: Connect.NextFunction) => {
    const rawUrl = req.url || '/';
    if (!rawUrl.startsWith('/api/live/')) {
      next();
      return;
    }
    const url = new URL(rawUrl, 'http://localhost');
    if (url.pathname === '/api/live/config') {
      res.statusCode = 200;
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Cache-Control', 'no-store');
      res.end(
        JSON.stringify({
          publicUrl: state.publicUrl,
          lanUrl: state.lanUrl,
          localUrl: state.localUrl,
          tunnelStatus: state.tunnelStatus,
          tunnelError: state.tunnelError,
          defaultRoomId: DEFAULT_ROOM_ID,
          activeRooms: Array.from(rooms.values()).map(serializeRoomSummary),
        })
      );
      return;
    }

    if (url.pathname.startsWith('/api/live/rooms/')) {
      const slug = decodeURIComponent(url.pathname.slice('/api/live/rooms/'.length));
      const roomId = normalizeRoomId(slug);
      const room = rooms.get(roomId);
      res.statusCode = 200;
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Cache-Control', 'no-store');
      res.end(
        JSON.stringify(
          room
            ? serializeRoomSummary(room)
            : {
                exists: false,
                roomId,
                meetingId: formatMeetingId(roomId),
                topic: 'Zoom Workplace Meeting',
                hostName: '',
                peerCount: 0,
                locked: false,
                waitingRoom: false,
              }
        )
      );
      return;
    }

    next();
  });

  // Auto-start public Cloudflare Quick Tunnel once HTTP server is listening
  let activeTunnel: Tunnel | null = null;
  let closed = false;

  const stopTunnel = () => {
    if (closed) return;
    closed = true;
    if (activeTunnel) {
      try {
        activeTunnel.stop();
        if (activeTunnel.process && !activeTunnel.process.killed) {
          setTimeout(() => {
            try {
              activeTunnel?.process.kill('SIGKILL');
            } catch {
              // ignore
            }
          }, 400).unref();
        }
      } catch {
        // ignore
      }
      activeTunnel = null;
    }
  };

  httpServer.once('close', stopTunnel);
  process.once('SIGINT', stopTunnel);
  process.once('SIGTERM', stopTunnel);
  process.once('exit', stopTunnel);

  httpServer.once('listening', () => {
    const addr = httpServer.address();
    const port = typeof addr === 'object' && addr ? addr.port : 5173;
    const lanIp = getLanIpAddress();
    state.localUrl = `http://localhost:${port}`;
    state.lanUrl = lanIp ? `http://${lanIp}:${port}` : null;

    if (state.tunnelStatus === 'disabled') {
      printLiveBanner(state);
      return;
    }

    void (async () => {
      try {
        const systemBin = resolveSystemCloudflared();
        if (systemBin) {
          useCloudflaredBin(systemBin);
        } else if (!fs.existsSync(defaultCloudflaredBin)) {
          console.log('[Zimmer Live] Downloading cloudflared binary for public join link...');
          await installCloudflared(defaultCloudflaredBin);
        }
        if (closed) return;

        const tunnel = Tunnel.quick(`http://127.0.0.1:${port}`, {
          '--no-autoupdate': true,
          '--metrics': '127.0.0.1:0',
        });
        activeTunnel = tunnel;

        let settled = false;
        let pendingUrl: string | null = null;
        let isConnected = false;

        const finishReady = () => {
          if (settled || !pendingUrl || !isConnected) return;
          settled = true;
          clearTimeout(timeoutId);
          state.publicUrl = pendingUrl;
          state.tunnelStatus = 'ready';
          state.tunnelError = null;
          printLiveBanner(state);
        };

        const timeoutId = setTimeout(() => {
          if (!settled) {
            settled = true;
            if (pendingUrl) {
              // Edge connection may already be warming up even if connected event lagged
              state.publicUrl = pendingUrl;
              state.tunnelStatus = 'ready';
              state.tunnelError = null;
            } else {
              state.tunnelStatus = 'error';
              state.tunnelError = 'Timed out waiting for trycloudflare.com URL';
            }
            printLiveBanner(state);
          }
        }, 25000);
        timeoutId.unref();

        tunnel.once('url', (url) => {
          pendingUrl = url;
          finishReady();
        });

        tunnel.once('connected', () => {
          isConnected = true;
          finishReady();
        });

        tunnel.on('error', (err) => {
          if (!settled) {
            settled = true;
            clearTimeout(timeoutId);
            state.tunnelStatus = 'error';
            state.tunnelError = err.message;
            printLiveBanner(state);
          }
        });

        tunnel.on('exit', (code) => {
          if (!closed) {
            if (!settled) {
              settled = true;
              clearTimeout(timeoutId);
              state.tunnelStatus = 'error';
              state.tunnelError = `cloudflared exited (${code ?? 'signal'})`;
              printLiveBanner(state);
            } else {
              state.tunnelStatus = 'error';
              state.tunnelError = `cloudflared exited (${code ?? 'signal'})`;
              state.publicUrl = null;
            }
          }
        });
      } catch (err) {
        state.tunnelStatus = 'error';
        state.tunnelError = err instanceof Error ? err.message : String(err);
        printLiveBanner(state);
      }
    })();
  });
}

export function zimmerLivePlugin(): Plugin {
  return {
    name: 'zimmer-live-plugin',
    configureServer(server) {
      if (!server.httpServer) return;
      attachLiveServer(server.httpServer as HttpServer, server.middlewares);
    },
    configurePreviewServer(server) {
      if (!server.httpServer) return;
      attachLiveServer(server.httpServer as HttpServer, server.middlewares);
    },
  };
}
