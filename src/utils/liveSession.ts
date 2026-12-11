import { ChatMessage, LiveRoomSummary } from '../types/zoom';

export interface LiveRemotePeer {
  peerId: string;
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

export interface LiveSessionCallbacks {
  onJoined: (data: {
    selfPeerId: string;
    room: LiveRoomSummary;
    inWaitingRoom: boolean;
    peers: LiveRemotePeer[];
    syntheticParticipants: Record<string, unknown>[];
  }) => void;
  onAdmitted: (data: {
    room: LiveRoomSummary;
    peers: LiveRemotePeer[];
    syntheticParticipants: Record<string, unknown>[];
  }) => void;
  onMovedToWaitingRoom: () => void;
  onPeerJoined: (peer: LiveRemotePeer) => void;
  onPeerUpdated: (peerId: string, patch: Partial<LiveRemotePeer>) => void;
  onPeerLeft: (peerId: string) => void;
  onRemoteStream: (peerId: string, stream: MediaStream) => void;
  onRemoteScreenStream: (peerId: string, stream: MediaStream | null) => void;
  onConnectionState: (peerId: string, state: 'connecting' | 'connected' | 'reconnecting' | 'failed') => void;
  onChat: (fromPeerId: string, message: ChatMessage) => void;
  onReaction: (fromPeerId: string, emoji: string, senderName: string) => void;
  onRoomUpdated: (patch: { locked?: boolean; waitingRoom?: boolean }) => void;
  onSyntheticSync: (participants: Record<string, unknown>[]) => void;
  onForceMute: () => void;
  onKicked: (reason: string) => void;
  onRoomEnded: () => void;
  onRoomError: (message: string) => void;
  onSocketStatus: (status: 'connecting' | 'connected' | 'disconnected' | 'error') => void;
}

interface PeerConnState {
  peerId: string;
  pc: RTCPeerConnection;
  polite: boolean;
  makingOffer: boolean;
  ignoreOffer: boolean;
  restartedIce: boolean;
  camStream: MediaStream;
  screenStream: MediaStream | null;
  screenStreamId: string | null;
  screenSharing: boolean;
  audioSender: RTCRtpSender | null;
  videoSender: RTCRtpSender | null;
  screenSender: RTCRtpSender | null;
}

function getIceServers(): RTCIceServer[] {
  const defaults: RTCIceServer[] = [
    {
      urls: [
        'stun:stun.l.google.com:19302',
        'stun:stun1.l.google.com:19302',
        'stun:stun2.l.google.com:19302',
        'stun:stun.cloudflare.com:3478',
      ],
    },
  ];
  try {
    const raw = import.meta.env.VITE_ICE_SERVERS as string | undefined;
    if (raw) {
      const parsed = JSON.parse(raw) as RTCIceServer[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        return [...defaults, ...parsed];
      }
    }
  } catch {
    // ignore invalid VITE_ICE_SERVERS
  }
  return defaults;
}

export class LiveSession {
  private ws: WebSocket | null = null;
  private selfPeerId = '';
  private peers = new Map<string, PeerConnState>();
  private callbacks: LiveSessionCallbacks;
  private localAvStream = new MediaStream();
  private localAudioTrack: MediaStreamTrack | null = null;
  private localVideoTrack: MediaStreamTrack | null = null;
  private localScreenStream: MediaStream | null = null;
  private heartbeatTimer: number | null = null;
  private reconnectTimer: number | null = null;
  private intentionallyClosed = false;
  private joinPayload: Record<string, unknown> | null = null;
  private iceServers = getIceServers();

  constructor(callbacks: LiveSessionCallbacks) {
    this.callbacks = callbacks;
  }

  connect(params: {
    roomId: string;
    meetingId: string;
    topic: string;
    waitingRoom: boolean;
    peer: {
      name: string;
      avatarColor: string;
      role: string;
      isHost: boolean;
      muted: boolean;
      cameraOn: boolean;
      handRaised: boolean;
    };
  }) {
    this.intentionallyClosed = false;
    this.joinPayload = {
      type: 'join',
      roomId: params.roomId,
      meetingId: params.meetingId,
      topic: params.topic,
      waitingRoom: params.waitingRoom,
      peer: params.peer,
    };
    this.openSocket();
  }

  private openSocket() {
    if (this.intentionallyClosed) return;
    if (this.ws && (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)) {
      return;
    }
    this.callbacks.onSocketStatus('connecting');
    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${proto}//${window.location.host}/ws/live`);
    this.ws = ws;

    ws.addEventListener('open', () => {
      this.callbacks.onSocketStatus('connected');
      if (this.joinPayload) {
        this.send(this.joinPayload);
      }
      if (this.heartbeatTimer) window.clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = window.setInterval(() => {
        this.send({ type: 'ping' });
      }, 25000);
    });

    ws.addEventListener('message', (event) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(String(event.data)) as Record<string, unknown>;
      } catch {
        return;
      }
      this.handleMessage(msg);
    });

    ws.addEventListener('close', () => {
      if (this.heartbeatTimer) {
        window.clearInterval(this.heartbeatTimer);
        this.heartbeatTimer = null;
      }
      this.ws = null;
      if (!this.intentionallyClosed) {
        this.callbacks.onSocketStatus('disconnected');
        this.reconnectTimer = window.setTimeout(() => {
          this.openSocket();
        }, 2000);
      }
    });

    ws.addEventListener('error', () => {
      this.callbacks.onSocketStatus('error');
    });
  }

  private send(payload: unknown) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(payload));
    }
  }

  private handleMessage(msg: Record<string, unknown>) {
    const type = String(msg.type || '');

    if (type === 'pong') return;

    if (type === 'joined') {
      this.selfPeerId = String(msg.selfPeerId || '');
      const peers = (Array.isArray(msg.peers) ? msg.peers : []) as LiveRemotePeer[];
      const inWaitingRoom = Boolean(msg.inWaitingRoom);
      this.callbacks.onJoined({
        selfPeerId: this.selfPeerId,
        room: msg.room as LiveRoomSummary,
        inWaitingRoom,
        peers,
        syntheticParticipants: (Array.isArray(msg.syntheticParticipants) ? msg.syntheticParticipants : []) as Record<string, unknown>[],
      });
      if (!inWaitingRoom) {
        for (const p of peers) {
          this.ensurePeerConnection(p.peerId, p);
        }
      }
      return;
    }

    if (type === 'admitted') {
      const peers = (Array.isArray(msg.peers) ? msg.peers : []) as LiveRemotePeer[];
      this.callbacks.onAdmitted({
        room: msg.room as LiveRoomSummary,
        peers,
        syntheticParticipants: (Array.isArray(msg.syntheticParticipants) ? msg.syntheticParticipants : []) as Record<string, unknown>[],
      });
      for (const p of peers) {
        this.ensurePeerConnection(p.peerId, p);
      }
      return;
    }

    if (type === 'moved-to-waiting-room') {
      this.closeAllPeerConnections();
      this.callbacks.onMovedToWaitingRoom();
      return;
    }

    if (type === 'peer-joined') {
      const peer = msg.peer as LiveRemotePeer;
      if (!peer?.peerId) return;
      this.callbacks.onPeerJoined(peer);
      if (!peer.inWaitingRoom) {
        this.ensurePeerConnection(peer.peerId, peer);
      }
      return;
    }

    if (type === 'peer-updated') {
      const peerId = String(msg.peerId || '');
      const patch = (msg.patch || {}) as Partial<LiveRemotePeer>;
      if (!peerId) return;
      const state = this.peers.get(peerId);
      if (state) {
        if (patch.screenStreamId !== undefined) {
          state.screenStreamId = patch.screenStreamId;
        }
        if (patch.screenSharing !== undefined) {
          state.screenSharing = patch.screenSharing;
          if (!patch.screenSharing) {
            state.screenStream = null;
            this.callbacks.onRemoteScreenStream(peerId, null);
          }
        }
      }
      if (patch.inWaitingRoom === true && state) {
        this.closePeerConnection(peerId);
      }
      this.callbacks.onPeerUpdated(peerId, patch);
      return;
    }

    if (type === 'peer-left') {
      const peerId = String(msg.peerId || '');
      if (!peerId) return;
      this.closePeerConnection(peerId);
      this.callbacks.onPeerLeft(peerId);
      return;
    }

    if (type === 'signal') {
      const fromPeerId = String(msg.fromPeerId || '');
      const payload = (msg.payload || {}) as {
        description?: RTCSessionDescriptionInit;
        candidate?: RTCIceCandidateInit;
      };
      if (fromPeerId) {
        void this.handleSignal(fromPeerId, payload);
      }
      return;
    }

    if (type === 'chat') {
      const fromPeerId = String(msg.fromPeerId || '');
      if (msg.message) {
        this.callbacks.onChat(fromPeerId, msg.message as ChatMessage);
      }
      return;
    }

    if (type === 'reaction') {
      this.callbacks.onReaction(
        String(msg.fromPeerId || ''),
        String(msg.emoji || '👍'),
        String(msg.senderName || 'Guest')
      );
      return;
    }

    if (type === 'room-updated') {
      this.callbacks.onRoomUpdated((msg.patch || {}) as { locked?: boolean; waitingRoom?: boolean });
      return;
    }

    if (type === 'synthetic-sync') {
      this.callbacks.onSyntheticSync((Array.isArray(msg.participants) ? msg.participants : []) as Record<string, unknown>[]);
      return;
    }

    if (type === 'force-mute') {
      this.callbacks.onForceMute();
      return;
    }

    if (type === 'kicked') {
      this.callbacks.onKicked(String(msg.reason || 'Removed from the meeting by host'));
      return;
    }

    if (type === 'room-ended') {
      this.callbacks.onRoomEnded();
      return;
    }

    if (type === 'room-error') {
      this.callbacks.onRoomError(String(msg.message || 'Unable to join room'));
    }
  }

  private ensurePeerConnection(peerId: string, peerMeta?: Partial<LiveRemotePeer>): PeerConnState {
    const existing = this.peers.get(peerId);
    if (existing) {
      if (peerMeta?.screenStreamId !== undefined) existing.screenStreamId = peerMeta.screenStreamId;
      if (peerMeta?.screenSharing !== undefined) existing.screenSharing = peerMeta.screenSharing;
      return existing;
    }

    const pc = new RTCPeerConnection({ iceServers: this.iceServers });
    const polite = this.selfPeerId ? this.selfPeerId < peerId : false;

    const state: PeerConnState = {
      peerId,
      pc,
      polite,
      makingOffer: false,
      ignoreOffer: false,
      restartedIce: false,
      camStream: new MediaStream(),
      screenStream: null,
      screenStreamId: peerMeta?.screenStreamId ?? null,
      screenSharing: Boolean(peerMeta?.screenSharing),
      audioSender: null,
      videoSender: null,
      screenSender: null,
    };

    if (this.localAudioTrack) {
      state.audioSender = pc.addTrack(this.localAudioTrack, this.localAvStream);
    }
    if (this.localVideoTrack) {
      state.videoSender = pc.addTrack(this.localVideoTrack, this.localAvStream);
    }
    if (this.localScreenStream) {
      const screenTrack = this.localScreenStream.getVideoTracks()[0];
      if (screenTrack) {
        state.screenSender = pc.addTrack(screenTrack, this.localScreenStream);
      }
    }

    pc.onnegotiationneeded = async () => {
      try {
        state.makingOffer = true;
        await pc.setLocalDescription();
        if (pc.localDescription) {
          this.send({
            type: 'signal',
            targetPeerId: peerId,
            payload: { description: pc.localDescription },
          });
        }
      } catch {
        // ignore aborted negotiation during teardown
      } finally {
        state.makingOffer = false;
      }
    };

    pc.onicecandidate = ({ candidate }) => {
      if (candidate) {
        this.send({
          type: 'signal',
          targetPeerId: peerId,
          payload: { candidate },
        });
      }
    };

    pc.onconnectionstatechange = () => {
      const cs = pc.connectionState;
      if (cs === 'connected') {
        state.restartedIce = false;
        this.callbacks.onConnectionState(peerId, 'connected');
      } else if (cs === 'connecting') {
        this.callbacks.onConnectionState(peerId, 'connecting');
      } else if (cs === 'disconnected') {
        this.callbacks.onConnectionState(peerId, 'reconnecting');
      } else if (cs === 'failed') {
        if (!state.restartedIce) {
          state.restartedIce = true;
          this.callbacks.onConnectionState(peerId, 'reconnecting');
          try {
            pc.restartIce();
          } catch {
            this.callbacks.onConnectionState(peerId, 'failed');
          }
        } else {
          this.callbacks.onConnectionState(peerId, 'failed');
        }
      }
    };

    pc.ontrack = (event) => {
      const track = event.track;
      const incomingStream = event.streams[0];
      const isExplicitScreen =
        Boolean(state.screenStreamId && incomingStream?.id === state.screenStreamId) ||
        (state.screenSharing &&
          track.kind === 'video' &&
          state.camStream.getVideoTracks().some((t) => t.id !== track.id && t.readyState === 'live'));

      if (isExplicitScreen) {
        const sStream = incomingStream ? new MediaStream(incomingStream.getTracks()) : new MediaStream([track]);
        state.screenStream = sStream;
        this.callbacks.onRemoteScreenStream(peerId, sStream);
        track.onended = () => {
          state.screenStream = null;
          this.callbacks.onRemoteScreenStream(peerId, null);
        };
        return;
      }

      // Remove stale ended tracks of the same kind before attaching the incoming track
      for (const existingTrack of state.camStream.getTracks()) {
        if (existingTrack.kind === track.kind && existingTrack.id !== track.id) {
          state.camStream.removeTrack(existingTrack);
        }
      }
      if (!state.camStream.getTracks().some((t) => t.id === track.id)) {
        state.camStream.addTrack(track);
      }

      const emitStreamSnapshot = () => {
        this.callbacks.onRemoteStream(peerId, new MediaStream(state.camStream.getTracks()));
      };
      emitStreamSnapshot();
      track.onunmute = emitStreamSnapshot;
      track.onmute = emitStreamSnapshot;
      track.onended = () => {
        state.camStream.removeTrack(track);
        emitStreamSnapshot();
      };
    };

    this.peers.set(peerId, state);
    return state;
  }

  private async handleSignal(
    fromPeerId: string,
    payload: { description?: RTCSessionDescriptionInit; candidate?: RTCIceCandidateInit }
  ) {
    const state = this.ensurePeerConnection(fromPeerId);
    const { pc } = state;

    try {
      if (payload.description) {
        const offerCollision =
          payload.description.type === 'offer' &&
          (state.makingOffer || pc.signalingState !== 'stable');
        state.ignoreOffer = !state.polite && offerCollision;
        if (state.ignoreOffer) return;

        await pc.setRemoteDescription(payload.description);
        if (payload.description.type === 'offer') {
          await pc.setLocalDescription();
          if (pc.localDescription) {
            this.send({
              type: 'signal',
              targetPeerId: fromPeerId,
              payload: { description: pc.localDescription },
            });
          }
        }
      } else if (payload.candidate) {
        try {
          await pc.addIceCandidate(payload.candidate);
        } catch (err) {
          if (!state.ignoreOffer) throw err;
        }
      }
    } catch {
      // ignore transient negotiation errors during reconnects
    }
  }

  private closePeerConnection(peerId: string) {
    const state = this.peers.get(peerId);
    if (!state) return;
    this.peers.delete(peerId);
    try {
      state.pc.onnegotiationneeded = null;
      state.pc.onicecandidate = null;
      state.pc.ontrack = null;
      state.pc.onconnectionstatechange = null;
      state.pc.close();
    } catch {
      // ignore
    }
  }

  private closeAllPeerConnections() {
    for (const peerId of Array.from(this.peers.keys())) {
      this.closePeerConnection(peerId);
    }
  }

  async setLocalAudioTrack(track: MediaStreamTrack | null) {
    this.localAudioTrack = track;
    for (const old of this.localAvStream.getAudioTracks()) {
      this.localAvStream.removeTrack(old);
    }
    if (track) this.localAvStream.addTrack(track);

    for (const state of this.peers.values()) {
      if (state.audioSender) {
        await state.audioSender.replaceTrack(track).catch(() => {});
      } else if (track) {
        state.audioSender = state.pc.addTrack(track, this.localAvStream);
      }
    }
  }

  async setLocalVideoTrack(track: MediaStreamTrack | null) {
    this.localVideoTrack = track;
    for (const old of this.localAvStream.getVideoTracks()) {
      this.localAvStream.removeTrack(old);
    }
    if (track) this.localAvStream.addTrack(track);

    for (const state of this.peers.values()) {
      if (state.videoSender) {
        await state.videoSender.replaceTrack(track).catch(() => {});
      } else if (track) {
        state.videoSender = state.pc.addTrack(track, this.localAvStream);
      }
    }
  }

  async setLocalScreenStream(stream: MediaStream | null, shareTitle = 'Screen') {
    this.localScreenStream = stream;
    const screenTrack = stream?.getVideoTracks()[0] ?? null;
    for (const state of this.peers.values()) {
      if (state.screenSender) {
        await state.screenSender.replaceTrack(screenTrack).catch(() => {});
      } else if (stream && screenTrack) {
        state.screenSender = state.pc.addTrack(screenTrack, stream);
      }
    }
    this.sendPeerState({
      screenSharing: Boolean(stream && screenTrack),
      screenStreamId: stream?.id ?? null,
      shareTitle,
    });
  }

  sendPeerState(patch: Partial<LiveRemotePeer>) {
    this.send({ type: 'peer-state', patch });
  }

  sendChat(message: ChatMessage) {
    this.send({ type: 'chat', message });
  }

  sendReaction(emoji: string, senderName: string) {
    this.send({ type: 'reaction', emoji, senderName });
  }

  sendHostAction(
    action:
      | 'admit'
      | 'admit-all'
      | 'waiting-room'
      | 'remove'
      | 'mute'
      | 'mute-all'
      | 'security'
      | 'sync-synthetic'
      | 'end-all',
    opts?: { targetPeerId?: string; payload?: unknown }
  ) {
    this.send({
      type: 'host-action',
      action,
      targetPeerId: opts?.targetPeerId,
      payload: opts?.payload,
    });
  }

  disconnect(endForAll = false) {
    this.intentionallyClosed = true;
    if (this.reconnectTimer) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.heartbeatTimer) {
      window.clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
    if (endForAll) {
      this.sendHostAction('end-all');
    } else {
      this.send({ type: 'leave' });
    }
    this.closeAllPeerConnections();
    if (this.ws) {
      try {
        this.ws.close();
      } catch {
        // ignore
      }
      this.ws = null;
    }
  }
}
