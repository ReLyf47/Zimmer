import React, { useEffect, useRef, useState } from 'react';
import {
  Edit3,
  Hand,
  MessageSquare,
  Mic,
  MicOff,
  MoreHorizontal,
  Pin,
  Sparkles,
  Trash2,
  UserMinus,
  Video,
  VideoOff,
} from 'lucide-react';
import { useZoom } from '../../store/ZoomContext';
import { Participant } from '../../types/zoom';
import { registerProceduralCam } from '../../utils/proceduralCam';
import { ContextMenu, ContextMenuItem } from '../common/ContextMenu';
import { ZoomAvatar } from '../common/ZoomAvatar';

interface VideoTileProps {
  participant: Participant;
  width?: number;
  height?: number;
  compact?: boolean;
  onSendChatAs?: (p: Participant) => void;
}

export const VideoTile: React.FC<VideoTileProps> = ({
  participant,
  compact = false,
  onSendChatAs,
}) => {
  const {
    localCamStream,
    remoteStreams,
    remoteSpeakingMap,
    realMicLevel,
    sessionRole,
    settings,
    security,
    toggleParticipantCamera,
    toggleParticipantMute,
    toggleParticipantSpeaking,
    toggleParticipantHand,
    updateParticipant,
    removeParticipant,
    sendToWaitingRoom,
    triggerReaction,
    openStudioForParticipant,
  } = useZoom();

  const remoteStream = participant.isRemote ? remoteStreams[participant.id] : undefined;
  const hasLiveRemoteVideo = Boolean(
    participant.isRemote &&
      participant.cameraOn &&
      remoteStream?.getVideoTracks().some((t) => t.readyState === 'live' && t.enabled)
  );

  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [menuPos, setMenuPos] = useState<{ x: number; y: number } | null>(null);
  const tileRef = useRef<HTMLDivElement>(null);
  const [tileHeight, setTileHeight] = useState(200);

  // Measure tile height to scale avatar/hand/reaction per VideoItem.qml
  useEffect(() => {
    const el = tileRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        setTileHeight(entry.contentRect.height);
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Attach live-webcam or remote WebRTC MediaStream
  useEffect(() => {
    const vid = videoRef.current;
    if (!vid) return;
    if (participant.cameraOn && participant.videoSource === 'live-webcam' && localCamStream) {
      vid.srcObject = localCamStream;
    } else if (participant.cameraOn && participant.videoSource === 'remote-stream' && remoteStream) {
      const videoTracks = remoteStream.getVideoTracks();
      if (videoTracks.length > 0) {
        vid.srcObject = new MediaStream(videoTracks);
        vid.play().catch(() => {});
      } else if (vid.srcObject) {
        vid.srcObject = null;
      }
    } else if (vid.srcObject) {
      vid.srcObject = null;
    }
  }, [participant.cameraOn, participant.videoSource, localCamStream, remoteStream, hasLiveRemoteVideo]);

  // Register procedural cam canvas when On-Cam & procedural
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !participant.cameraOn || participant.videoSource !== 'procedural') return;
    return registerProceduralCam({
      canvas,
      seed: participant.proceduralSeed ?? 123,
      scene: participant.proceduralScene ?? 'office',
      speaking: participant.speaking,
      virtualBg: participant.virtualBg ?? 'none',
      mirror: Boolean(participant.mirrorVideo),
    });
  }, [
    participant.cameraOn,
    participant.videoSource,
    participant.proceduralSeed,
    participant.proceduralScene,
    participant.speaking,
    participant.virtualBg,
    participant.mirrorVideo,
  ]);

  const isTalking =
    !participant.muted &&
    (participant.isMe
      ? realMicLevel > 0.04 || participant.speaking
      : participant.isRemote
        ? Boolean(remoteSpeakingMap[participant.id])
        : participant.speaking);

  // VideoItem.qml exact responsive tiers
  const avatarSize = compact
    ? Math.max(32, Math.min(54, Math.round(tileHeight * 0.45)))
    : tileHeight <= 150
      ? 48
      : tileHeight <= 240
        ? 68
        : tileHeight <= 380
          ? 92
          : 112;

  const badgeIconSize = tileHeight < 180 ? 26 : tileHeight < 300 ? 34 : 44;

  const videoFilter = [
    participant.virtualBg === 'blur' ? 'contrast(1.03)' : '',
    settings.touchUpAppearance && participant.isMe ? 'brightness(1.04) saturate(1.05)' : '',
  ]
    .filter(Boolean)
    .join(' ');

  const openMenuAt = (x: number, y: number) => setMenuPos({ x, y });

  const buildMenuItems = (): ContextMenuItem[] => {
    if (participant.isRemote) {
      return [
        {
          id: 'mute',
          label: participant.muted ? 'Ask to Unmute' : 'Mute Audio',
          icon: participant.muted ? <Mic size={14} /> : <MicOff size={14} />,
          onClick: () => toggleParticipantMute(participant.id),
        },
        {
          id: 'pin',
          label: participant.pinned ? 'Remove Pin' : 'Pin',
          icon: <Pin size={14} />,
          checked: participant.pinned,
          separatorBefore: true,
          onClick: () => updateParticipant(participant.id, { pinned: !participant.pinned }),
        },
        {
          id: 'spotlight',
          label: participant.spotlighted ? 'Remove Spotlight' : 'Spotlight for Everyone',
          checked: participant.spotlighted,
          onClick: () =>
            updateParticipant(participant.id, { spotlighted: !participant.spotlighted }),
        },
        ...(sessionRole === 'host'
          ? [
              {
                id: 'wr',
                label: 'Put in Waiting Room',
                icon: <UserMinus size={14} />,
                separatorBefore: true,
                onClick: () => sendToWaitingRoom(participant.id),
              },
              {
                id: 'remove',
                label: 'Remove from Meeting',
                icon: <Trash2 size={14} />,
                danger: true,
                onClick: () => removeParticipant(participant.id),
              },
            ]
          : []),
      ];
    }

    return [
      {
        id: 'cam',
        label: participant.cameraOn ? 'Stop Video' : 'Start Video',
        icon: participant.cameraOn ? <VideoOff size={14} /> : <Video size={14} />,
        onClick: () => toggleParticipantCamera(participant.id),
      },
      {
        id: 'mute',
        label: participant.muted ? 'Unmute Audio' : 'Mute Audio',
        icon: participant.muted ? <Mic size={14} /> : <MicOff size={14} />,
        onClick: () => toggleParticipantMute(participant.id),
      },
      {
        id: 'speaking',
        label: participant.speaking ? 'Stop Speaking Simulation' : 'Simulate Speaking Now',
        icon: <Sparkles size={14} />,
        checked: participant.speaking,
        onClick: () => toggleParticipantSpeaking(participant.id),
      },
      {
        id: 'hand',
        label: participant.handRaised ? 'Lower Hand' : 'Raise Hand',
        icon: <Hand size={14} />,
        onClick: () => toggleParticipantHand(participant.id),
      },
      {
        id: 'react',
        label: 'Send Reaction',
        submenu: ['👏', '👍', '❤️', '😂', '😮', '🎉'].map((em) => ({
          id: `rx-${em}`,
          label: `React ${em}`,
          onClick: () => triggerReaction(participant.id, em),
        })),
      },
      {
        id: 'pin',
        label: participant.pinned ? 'Remove Pin' : 'Pin',
        icon: <Pin size={14} />,
        checked: participant.pinned,
        separatorBefore: true,
        onClick: () => updateParticipant(participant.id, { pinned: !participant.pinned }),
      },
      {
        id: 'spotlight',
        label: participant.spotlighted ? 'Remove Spotlight' : 'Spotlight for Everyone',
        checked: participant.spotlighted,
        onClick: () =>
          updateParticipant(participant.id, { spotlighted: !participant.spotlighted }),
      },
      ...(onSendChatAs
        ? [
            {
              id: 'chat-as',
              label: `Send Chat Message as ${participant.name}`,
              icon: <MessageSquare size={14} />,
              onClick: () => onSendChatAs(participant),
            },
          ]
        : []),
      {
        id: 'edit',
        label: 'Edit Custom Person / Media...',
        icon: <Edit3 size={14} />,
        separatorBefore: true,
        onClick: () => openStudioForParticipant(participant.id),
      },
      {
        id: 'rename',
        label: 'Rename',
        onClick: () => {
          const next = window.prompt('Rename participant:', participant.name);
          if (next && next.trim()) updateParticipant(participant.id, { name: next.trim() });
        },
      },
      ...(!participant.isMe
        ? [
            {
              id: 'cohost',
              label: participant.role === 'co-host' ? 'Withdraw Co-Host' : 'Make Co-Host',
              onClick: () =>
                updateParticipant(participant.id, {
                  role: participant.role === 'co-host' ? 'participant' : 'co-host',
                }),
            },
            {
              id: 'wr',
              label: 'Put in Waiting Room',
              icon: <UserMinus size={14} />,
              separatorBefore: true,
              onClick: () => sendToWaitingRoom(participant.id),
            },
            {
              id: 'remove',
              label: 'Remove from Meeting',
              icon: <Trash2 size={14} />,
              danger: true,
              onClick: () => removeParticipant(participant.id),
            },
          ]
        : []),
    ];
  };

  const hasVideoStream =
    participant.cameraOn &&
    ((participant.videoSource === 'live-webcam' && Boolean(localCamStream)) ||
      (participant.videoSource === 'remote-stream' && hasLiveRemoteVideo) ||
      (participant.videoSource === 'uploaded-video' && Boolean(participant.videoUrl)) ||
      (participant.videoSource === 'uploaded-image' && Boolean(participant.videoUrl)) ||
      participant.videoSource === 'procedural');

  const roleSuffix = participant.isMe
    ? participant.name.toLowerCase().includes('(host)')
      ? ''
      : ' (Host, me)'
    : participant.role === 'co-host'
      ? ' (Co-host)'
      : '';

  return (
    <div
      ref={tileRef}
      className={`zm-video-tile ${isTalking ? 'speaking' : ''}`}
      onContextMenu={(e) => {
        e.preventDefault();
        openMenuAt(e.clientX, e.clientY);
      }}
      style={{
        width: '100%',
        height: '100%',
      }}
    >
      {/* On-Cam Visual Layer */}
      {hasVideoStream ? (
        <div
          style={{
            width: '100%',
            height: '100%',
            position: 'relative',
            overflow: 'hidden',
            background: '#111316',
          }}
        >
          {(participant.videoSource === 'live-webcam' || participant.videoSource === 'remote-stream') && (
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                transform:
                  participant.videoSource === 'live-webcam' &&
                  (participant.mirrorVideo ?? (participant.isMe && settings.mirrorMyVideo))
                    ? 'scaleX(-1)'
                    : undefined,
                filter: videoFilter || undefined,
              }}
            />
          )}
          {participant.videoSource === 'uploaded-video' && participant.videoUrl && (
            <video
              src={participant.videoUrl}
              autoPlay
              loop
              playsInline
              muted
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                transform: participant.mirrorVideo ? 'scaleX(-1)' : undefined,
                filter: videoFilter || undefined,
              }}
            />
          )}
          {participant.videoSource === 'uploaded-image' && participant.videoUrl && (
            <img
              src={participant.videoUrl}
              alt={participant.name}
              className={participant.imageMotion !== false ? 'zm-photo-motion' : undefined}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                transform: participant.mirrorVideo ? 'scaleX(-1)' : undefined,
                filter: videoFilter || undefined,
              }}
            />
          )}
          {participant.videoSource === 'procedural' && (
            <canvas
              ref={canvasRef}
              width={480}
              height={270}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                display: 'block',
              }}
            />
          )}
        </div>
      ) : (
        /* Off-Cam Layer: Centered Zoom Squircle Avatar */
        <div
          style={{
            width: '100%',
            height: '100%',
            background: 'radial-gradient(circle at 50% 42%, #26292E 0%, #17191C 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <div
            style={{
              padding: isTalking ? 4 : 0,
              borderRadius: '36%',
              boxShadow: isTalking ? '0 0 0 2px rgba(35, 217, 89, 0.7)' : 'none',
              transition: 'box-shadow 150ms ease',
            }}
          >
            <ZoomAvatar
              name={participant.name}
              avatarUrl={participant.avatarUrl}
              color={participant.avatarColor}
              size={avatarSize}
              hidePhoto={security.hideProfilePictures}
            />
          </div>
        </div>
      )}

      {/* Top-Left Raise Hand & Reaction Badges (VideoItem.qml) */}
      {(participant.handRaised || participant.reaction) && (
        <div
          style={{
            position: 'absolute',
            top: 8,
            left: 8,
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            zIndex: 5,
            pointerEvents: 'none',
          }}
        >
          {participant.handRaised && (
            <div
              style={{
                height: badgeIconSize,
                padding: '0 8px',
                borderRadius: 8,
                background: 'rgba(0, 0, 0, 0.65)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 4,
                fontSize: Math.round(badgeIconSize * 0.58),
              }}
            >
              <span>✋</span>
            </div>
          )}
          {participant.reaction && (
            <div
              style={{
                fontSize: badgeIconSize,
                lineHeight: 1,
                filter: 'drop-shadow(0 2px 6px rgba(0,0,0,0.45))',
              }}
            >
              {participant.reaction.emoji}
            </div>
          )}
        </div>
      )}

      {/* Reconnecting indicator for remote WebRTC peers */}
      {participant.isRemote && participant.connectionState === 'reconnecting' && (
        <div
          style={{
            position: 'absolute',
            top: 8,
            left: 8,
            padding: '2px 7px',
            borderRadius: 6,
            background: 'rgba(245, 158, 11, 0.85)',
            color: '#111316',
            fontSize: 10.5,
            fontWeight: 700,
            zIndex: 6,
            pointerEvents: 'none',
          }}
        >
          Reconnecting...
        </div>
      )}

      {/* Top-Right Hover Controls (Mute + ... just like Zoom) */}
      <div className="zm-video-hover-actions">
        <button
          type="button"
          className="zm-video-blue-pill"
          onClick={(e) => {
            e.stopPropagation();
            toggleParticipantMute(participant.id);
          }}
        >
          {participant.muted ? (participant.isMe ? 'Unmute' : 'Ask to Unmute') : 'Mute'}
        </button>
        <button
          type="button"
          className="zm-video-blue-pill"
          aria-label={`More options for ${participant.name}`}
          style={{ width: 28, padding: 0 }}
          onClick={(e) => {
            e.stopPropagation();
            const r = e.currentTarget.getBoundingClientRect();
            openMenuAt(r.right - 200, r.bottom + 4);
          }}
        >
          <MoreHorizontal size={15} />
        </button>
      </div>

      {/* Bottom-Left Name Pill (VideoItem.qml) */}
      {settings.showParticipantsNameOnVideo && (
        <div className="zm-video-nametag">
          {participant.muted ? (
            <MicOff size={12} color="#FF4E5B" style={{ flexShrink: 0 }} />
          ) : isTalking ? (
            <span
              aria-hidden="true"
              style={{ display: 'inline-flex', alignItems: 'flex-end', gap: 1.5, height: 11 }}
            >
              <span className="zm-eq-1" style={{ width: 2, height: '100%', background: '#23D959', borderRadius: 1 }} />
              <span className="zm-eq-2" style={{ width: 2, height: '100%', background: '#23D959', borderRadius: 1 }} />
              <span className="zm-eq-3" style={{ width: 2, height: '100%', background: '#23D959', borderRadius: 1 }} />
            </span>
          ) : (
            <Mic size={12} color="#23D959" style={{ flexShrink: 0 }} />
          )}

          {participant.pinned && <Pin size={11} color="#4793F1" style={{ flexShrink: 0 }} />}

          <span
            style={{
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {participant.name}
            {roleSuffix}
          </span>
        </div>
      )}

      {menuPos && (
        <ContextMenu
          x={menuPos.x}
          y={menuPos.y}
          items={buildMenuItems()}
          onClose={() => setMenuPos(null)}
          dark
        />
      )}
    </div>
  );
};
