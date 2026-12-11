import React, { useEffect, useRef, useState } from 'react';
import {
  Clock,
  Lock,
  Mic,
  MicOff,
  RefreshCw,
  Users,
  Video,
  VideoOff,
  Volume2,
  X,
} from 'lucide-react';
import { useZoom } from '../../../store/ZoomContext';
import { LiveRoomSummary } from '../../../types/zoom';
import { formatMeetingId } from '../../../utils/mediaDevices';
import { ZoomAvatar } from '../../common/ZoomAvatar';
import { ZoomDialog } from '../../common/ZoomDialog';

export const LiveJoinLobbyModal: React.FC = () => {
  const {
    pendingJoinRoomId,
    setPendingJoinRoomId,
    inMeeting,
    liveConnectionStatus,
    joinLiveMeeting,
    leaveMeeting,
    me,
    settings,
    cameras,
    microphones,
    speakers,
    hasCameraLabels,
    hasMicLabels,
    canSelectSpeaker,
    localCamStream,
    realMicLevel,
    setIsTestingMic,
    refreshMediaDevices,
    selectCamera,
    selectMic,
    selectSpeaker,
    testSpeaker,
    toggleMyVideo,
    mediaError,
  } = useZoom();

  const isWaitingRoom = inMeeting && liveConnectionStatus === 'waiting-room';
  const open = Boolean(pendingJoinRoomId) && (!inMeeting || isWaitingRoom);

  const [displayName, setDisplayName] = useState(() =>
    me?.name && me.name !== 'You (Host)' ? me.name : ''
  );
  const [audioOn, setAudioOn] = useState(!settings.muteMicOnJoin);
  const [videoOn, setVideoOn] = useState(false);
  const [roomSummary, setRoomSummary] = useState<LiveRoomSummary | null>(null);
  const [joining, setJoining] = useState(false);
  const previewVideoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (!open || !pendingJoinRoomId) {
      setIsTestingMic(false);
      return;
    }
    let active = true;
    void refreshMediaDevices();
    const pollRoom = async () => {
      try {
        const res = await fetch(`/api/live/rooms/${encodeURIComponent(pendingJoinRoomId)}`, {
          cache: 'no-store',
        });
        if (!res.ok) return;
        const data = (await res.json()) as LiveRoomSummary;
        if (active) setRoomSummary(data);
      } catch {
        // ignore
      }
    };
    void pollRoom();
    const timer = window.setInterval(pollRoom, 3000);
    return () => {
      active = false;
      window.clearInterval(timer);
    };
  }, [open, pendingJoinRoomId, refreshMediaDevices, setIsTestingMic]);

  useEffect(() => {
    if (!open || isWaitingRoom) {
      setIsTestingMic(false);
      return;
    }
    setIsTestingMic(audioOn);
    return () => setIsTestingMic(false);
  }, [open, isWaitingRoom, audioOn, setIsTestingMic]);

  useEffect(() => {
    const vid = previewVideoRef.current;
    if (!vid) return;
    if (videoOn && localCamStream) {
      vid.srcObject = localCamStream;
    } else if (vid.srcObject) {
      vid.srcObject = null;
    }
  }, [videoOn, localCamStream, open]);

  const handleToggleLobbyVideo = async () => {
    if (videoOn) {
      setVideoOn(false);
      if (me?.cameraOn) {
        await toggleMyVideo();
      }
    } else {
      setVideoOn(true);
      await selectCamera(
        settings.selectedCameraId === 'virtual-studio' ? '' : settings.selectedCameraId
      );
    }
  };

  const handleCancelLobby = async () => {
    setIsTestingMic(false);
    if (me?.cameraOn) {
      await toggleMyVideo();
    }
    setPendingJoinRoomId(null);
    if (
      typeof window !== 'undefined' &&
      (window.location.pathname.startsWith('/j/') || window.location.search.includes('join='))
    ) {
      window.history.replaceState({}, '', '/');
    }
  };

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingJoinRoomId || joining) return;
    setJoining(true);
    try {
      await joinLiveMeeting({
        roomId: pendingJoinRoomId,
        topic: roomSummary?.exists ? roomSummary.topic : `Meeting ${formatMeetingId(pendingJoinRoomId)}`,
        displayName: displayName.trim() || 'Guest',
        audioOn,
        videoOn,
      });
    } finally {
      setJoining(false);
    }
  };

  if (!open || !pendingJoinRoomId) return null;

  return (
    <ZoomDialog
      open={open}
      onClose={() => {
        if (isWaitingRoom) leaveMeeting(false);
        else void handleCancelLobby();
      }}
      titleId="live-join-lobby-title"
      width={660}
      lightDismiss={false}
    >
      {isWaitingRoom ? (
        <div style={{ padding: 28, display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: 14 }}>
          <div
            style={{
              width: 54,
              height: 54,
              borderRadius: '50%',
              background: 'rgba(14, 114, 237, 0.14)',
              color: '#0E72ED',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Clock size={26} />
          </div>
          <h2 id="live-join-lobby-title" style={{ margin: 0, fontSize: 19 }}>
            Please wait, the meeting host will let you in soon.
          </h2>
          <div style={{ fontSize: 13.5, color: 'var(--zm-text-neutral)' }}>
            {roomSummary?.topic || `Meeting ${formatMeetingId(pendingJoinRoomId)}`} · ID:{' '}
            <strong>{formatMeetingId(pendingJoinRoomId)}</strong>
          </div>
          <button
            type="button"
            className="zm-btn-secondary"
            style={{ marginTop: 8 }}
            onClick={() => leaveMeeting(false)}
          >
            Leave Waiting Room
          </button>
        </div>
      ) : (
        <form
          onSubmit={handleJoin}
          style={{ padding: 22, display: 'flex', flexDirection: 'column', gap: 14 }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
            <div>
              <h2 id="live-join-lobby-title" style={{ margin: 0, fontSize: 18 }}>
                {roomSummary?.exists ? roomSummary.topic : 'Join Live Meeting'}
              </h2>
              <div style={{ fontSize: 12, color: 'var(--zm-text-neutral)', marginTop: 3, display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <span>Meeting ID: <strong>{formatMeetingId(pendingJoinRoomId)}</strong></span>
                {roomSummary?.exists ? (
                  <>
                    <span>·</span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: '#268543', fontWeight: 600 }}>
                      <Users size={12} />
                      {roomSummary.peerCount} {roomSummary.peerCount === 1 ? 'person' : 'people'} in meeting
                    </span>
                    {roomSummary.hostName && <span>· Host: {roomSummary.hostName}</span>}
                  </>
                ) : (
                  <span>· Waiting for host or joining room</span>
                )}
              </div>
            </div>
            <button
              type="button"
              aria-label="Cancel join"
              onClick={() => void handleCancelLobby()}
              style={{ border: 'none', background: 'transparent', color: 'var(--zm-text-neutral)', padding: 4 }}
            >
              <X size={18} />
            </button>
          </div>

          {roomSummary?.locked && (
            <div
              style={{
                padding: '8px 12px',
                borderRadius: 8,
                background: 'rgba(232, 23, 61, 0.12)',
                color: '#E8173D',
                fontSize: 12.5,
                display: 'flex',
                alignItems: 'center',
                gap: 8,
              }}
            >
              <Lock size={14} />
              <span>This meeting is currently locked by the host.</span>
            </div>
          )}

          {/* Live Camera Preview */}
          <div
            style={{
              position: 'relative',
              width: '100%',
              aspectRatio: '16 / 9',
              maxHeight: 250,
              borderRadius: 12,
              overflow: 'hidden',
              background: '#17191C',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {videoOn && localCamStream ? (
              <video
                ref={previewVideoRef}
                autoPlay
                playsInline
                muted
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'cover',
                  transform: settings.mirrorMyVideo ? 'scaleX(-1)' : undefined,
                }}
              />
            ) : (
              <ZoomAvatar
                name={displayName.trim() || 'Guest'}
                color={me?.avatarColor || '#0E72ED'}
                size={84}
              />
            )}

            <div
              style={{
                position: 'absolute',
                bottom: 12,
                left: '50%',
                transform: 'translateX(-50%)',
                display: 'flex',
                gap: 8,
              }}
            >
              <button
                type="button"
                onClick={() => setAudioOn((v) => !v)}
                style={{
                  height: 34,
                  padding: '0 12px',
                  borderRadius: 999,
                  border: '1px solid rgba(255,255,255,0.2)',
                  background: audioOn ? 'rgba(22, 25, 29, 0.84)' : '#E8173D',
                  color: '#fff',
                  fontSize: 12.5,
                  fontWeight: 500,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                {audioOn ? <Mic size={14} /> : <MicOff size={14} />}
                <span>{audioOn ? 'Mic On' : 'Muted'}</span>
              </button>
              <button
                type="button"
                onClick={() => void handleToggleLobbyVideo()}
                style={{
                  height: 34,
                  padding: '0 12px',
                  borderRadius: 999,
                  border: '1px solid rgba(255,255,255,0.2)',
                  background: videoOn && localCamStream ? 'rgba(22, 25, 29, 0.84)' : '#E8173D',
                  color: '#fff',
                  fontSize: 12.5,
                  fontWeight: 500,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                }}
              >
                {videoOn && localCamStream ? <Video size={14} /> : <VideoOff size={14} />}
                <span>{videoOn && localCamStream ? 'Stop Video' : 'Start Video'}</span>
              </button>
            </div>
          </div>

          {mediaError && (
            <div style={{ fontSize: 11.5, color: '#F59E0B' }}>{mediaError}</div>
          )}

          {/* Name & Device Pickers */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12.5 }}>
              <span style={{ fontWeight: 600 }}>Your Name</span>
              <input
                className="zm-input"
                placeholder="Enter your name"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                autoFocus
                required
              />
            </label>

            <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12.5 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontWeight: 600 }}>Camera</span>
                {!hasCameraLabels && (
                  <button
                    type="button"
                    onClick={() => void refreshMediaDevices('video')}
                    style={{ border: 'none', background: 'transparent', color: '#0E72ED', fontSize: 11, padding: 0 }}
                  >
                    Allow Camera
                  </button>
                )}
              </div>
              <select
                className="zm-input"
                value={settings.selectedCameraId === 'virtual-studio' ? '' : settings.selectedCameraId || cameras[0]?.deviceId || ''}
                onChange={(e) => {
                  setVideoOn(true);
                  void selectCamera(e.target.value);
                }}
              >
                {cameras.length === 0 && <option value="">Default System Camera</option>}
                {cameras.map((c, idx) => (
                  <option key={c.deviceId || `cam-${idx}`} value={c.deviceId}>
                    {c.label}
                  </option>
                ))}
              </select>
            </label>

            <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12.5 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontWeight: 600 }}>Microphone</span>
                {!hasMicLabels && (
                  <button
                    type="button"
                    onClick={() => void refreshMediaDevices('audio')}
                    style={{ border: 'none', background: 'transparent', color: '#0E72ED', fontSize: 11, padding: 0 }}
                  >
                    Allow Mic
                  </button>
                )}
              </div>
              <select
                className="zm-input"
                value={settings.selectedMicId || microphones[0]?.deviceId || ''}
                onChange={(e) => void selectMic(e.target.value)}
              >
                {microphones.length === 0 && <option value="">Default System Microphone</option>}
                {microphones.map((m, idx) => (
                  <option key={m.deviceId || `mic-${idx}`} value={m.deviceId}>
                    {m.label}
                  </option>
                ))}
              </select>
            </label>

            <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12.5 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontWeight: 600 }}>Speaker</span>
                <button
                  type="button"
                  onClick={() => void testSpeaker()}
                  style={{ border: 'none', background: 'transparent', color: '#0E72ED', fontSize: 11, padding: 0, display: 'inline-flex', alignItems: 'center', gap: 3 }}
                >
                  <Volume2 size={11} />
                  <span>Test</span>
                </button>
              </div>
              <select
                className="zm-input"
                disabled={!canSelectSpeaker || speakers.length === 0}
                value={settings.selectedSpeakerId || speakers[0]?.deviceId || ''}
                onChange={(e) => selectSpeaker(e.target.value)}
              >
                {(!canSelectSpeaker || speakers.length === 0) && (
                  <option value="">System Default</option>
                )}
                {speakers.map((s, idx) => (
                  <option key={s.deviceId || `spk-${idx}`} value={s.deviceId}>
                    {s.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {/* Live Mic Meter */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ fontSize: 11.5, color: 'var(--zm-text-neutral)', whiteSpace: 'nowrap' }}>
              Mic Level
            </span>
            <div
              style={{
                flex: 1,
                height: 7,
                borderRadius: 999,
                background: 'var(--zm-fill-subtle-neutral)',
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  height: '100%',
                  width: `${audioOn ? Math.min(100, Math.round(realMicLevel * 240)) : 0}%`,
                  background: '#23D959',
                  transition: 'width 80ms linear',
                }}
              />
            </div>
            <button
              type="button"
              className="zm-btn-secondary"
              style={{ height: 26, padding: '0 8px', fontSize: 11 }}
              onClick={() => void refreshMediaDevices()}
              title="Refresh devices"
            >
              <RefreshCw size={12} />
            </button>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 4 }}>
            <button
              type="button"
              className="zm-btn-secondary"
              onClick={() => void handleCancelLobby()}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="zm-btn-primary"
              disabled={joining || Boolean(roomSummary?.locked)}
            >
              {joining ? 'Joining...' : 'Join Meeting'}
            </button>
          </div>
        </form>
      )}
    </ZoomDialog>
  );
};
