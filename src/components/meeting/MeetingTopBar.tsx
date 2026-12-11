import React, { useState } from 'react';
import { Check, Copy, Link2, Maximize2, Minimize2, Pause, Play, Sparkles, Square } from 'lucide-react';
import { useZoom } from '../../store/ZoomContext';
import { ImmersiveScene, ViewLayout } from '../../types/zoom';
import { ZoomIcon } from '../common/ZoomIcon';

export const MeetingTopBar: React.FC = () => {
  const {
    meetingInfo,
    meetingElapsedSec,
    recordingState,
    recordingElapsedSec,
    toggleRecording,
    viewLayout,
    setViewLayout,
    immersiveScene,
    setImmersiveScene,
    settings,
    updateSettings,
    security,
    sidePanel,
    setSidePanel,
    breakoutOpen,
    currentBreakoutRoomId,
    setCurrentBreakoutRoomId,
    breakoutRooms,
    cleanCaptureMode,
    liveConfig,
    liveConnectionStatus,
    participants,
    sessionRole,
    admitParticipant,
    admitAllWaiting,
    showToast,
  } = useZoom();

  const remoteAdmittedCount = participants.filter((p) => p.isRemote && !p.inWaitingRoom).length;
  const waitingPeers = participants.filter((p) => p.isRemote && p.inWaitingRoom);
  const tunnelDotColor =
    liveConfig?.tunnelStatus === 'ready'
      ? '#23D959'
      : liveConfig?.tunnelStatus === 'starting'
        ? '#F59E0B'
        : '#98A0A9';

  const [infoOpen, setInfoOpen] = useState(false);
  const [viewOpen, setViewOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [isFs, setIsFs] = useState(false);

  const fmt = (sec: number) => {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    return h > 0
      ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
      : `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const pillBtnStyle: React.CSSProperties = {
    height: 26,
    padding: '0 9px',
    borderRadius: 6,
    border: 'none',
    background: 'rgba(0, 0, 0, 0.58)',
    color: '#F5F5F5',
    fontSize: 12,
    fontWeight: 500,
    display: 'inline-flex',
    alignItems: 'center',
    gap: 6,
    backdropFilter: 'blur(6px)',
  };

  const layoutIconMap: Record<ViewLayout, string> = {
    gallery: '/zoom-assets/topbar/videolayout_gallery.svg',
    speaker: '/zoom-assets/topbar/videolayout_speaker.svg',
    'multi-speaker': '/zoom-assets/topbar/videolayout_sidebyside_gallery.svg',
    immersive: '/zoom-assets/topbar/videolayout_immersive.svg',
  };

  const activeRoom = breakoutRooms.find((r) => r.id === currentBreakoutRoomId);

  return (
    <div
      style={{
        position: 'absolute',
        top: 8,
        left: 10,
        right: 10,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        pointerEvents: 'none',
        zIndex: 22,
      }}
    >
      {/* Left Pills: Encryption Shield / Meeting Info, Recording, Focus Mode, AI, Timer */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, pointerEvents: 'auto', position: 'relative' }}>
        <button
          type="button"
          style={pillBtnStyle}
          title="Meeting information"
          aria-label="Meeting information"
          onClick={() => {
            setInfoOpen((v) => !v);
            setViewOpen(false);
          }}
        >
          <ZoomIcon
            src={
              meetingInfo.encryption === 'End-to-End (E2EE)'
                ? '/zoom-assets/info/EE2E_default.svg'
                : '/zoom-assets/info/GCM_default.svg'
            }
            size={15}
          />
          {settings.showMeetingTimer && (
            <span style={{ fontVariantNumeric: 'tabular-nums', fontSize: 11.5, opacity: 0.92 }}>
              {fmt(meetingElapsedSec)}
            </span>
          )}
        </button>

        {!cleanCaptureMode && (
          <button
            type="button"
            style={pillBtnStyle}
            title={`Copy joinable link: ${meetingInfo.inviteLink}`}
            onClick={() => {
              navigator.clipboard?.writeText(meetingInfo.inviteLink).catch(() => {});
              setCopied(true);
              showToast('Copied joinable link');
              setTimeout(() => setCopied(false), 1800);
            }}
          >
            <span
              aria-hidden="true"
              style={{
                width: 7,
                height: 7,
                borderRadius: '50%',
                background: tunnelDotColor,
                flexShrink: 0,
              }}
            />
            <Link2 size={13} />
            <span>
              {copied
                ? 'Copied Link'
                : remoteAdmittedCount > 0
                  ? `Share Link · ${remoteAdmittedCount} live`
                  : 'Copy Join Link'}
            </span>
          </button>
        )}

        {sessionRole === 'host' && !cleanCaptureMode && waitingPeers.length > 0 && (
          <div style={{ ...pillBtnStyle, background: 'rgba(179, 98, 0, 0.9)' }}>
            <span>
              {waitingPeers.length === 1
                ? `${waitingPeers[0].name} is waiting`
                : `${waitingPeers.length} waiting`}
            </span>
            <button
              type="button"
              onClick={() =>
                waitingPeers.length === 1
                  ? admitParticipant(waitingPeers[0].id)
                  : admitAllWaiting()
              }
              style={{
                border: 'none',
                borderRadius: 4,
                padding: '2px 7px',
                background: '#FFFFFF',
                color: '#111316',
                fontSize: 11,
                fontWeight: 700,
              }}
            >
              {waitingPeers.length === 1 ? 'Admit' : 'Admit All'}
            </button>
          </div>
        )}

        {recordingState !== 'idle' && (
          <div style={{ ...pillBtnStyle, background: 'rgba(0,0,0,0.72)' }}>
            <span
              style={{
                width: 8,
                height: 8,
                borderRadius: '50%',
                background: recordingState === 'recording' ? '#E8173D' : '#F59E0B',
              }}
            />
            <span>{recordingState === 'recording' ? 'Recording' : 'Paused'}</span>
            <span style={{ fontVariantNumeric: 'tabular-nums', opacity: 0.85 }}>
              {fmt(recordingElapsedSec)}
            </span>
            <button
              type="button"
              onClick={() =>
                toggleRecording(recordingState === 'recording' ? 'pause' : 'resume')
              }
              aria-label={recordingState === 'recording' ? 'Pause recording' : 'Resume recording'}
              style={{ border: 'none', background: 'transparent', color: '#fff', padding: 2, display: 'inline-flex' }}
            >
              {recordingState === 'recording' ? <Pause size={12} /> : <Play size={12} />}
            </button>
            <button
              type="button"
              onClick={() => toggleRecording('stop')}
              aria-label="Stop recording"
              style={{ border: 'none', background: 'transparent', color: '#FF5E77', padding: 2, display: 'inline-flex' }}
            >
              <Square size={12} />
            </button>
          </div>
        )}

        {security.focusMode && (
          <div style={pillBtnStyle} title="Focus mode is active">
            <ZoomIcon src="/zoom-assets/topbar/attention_mode_icon.svg" size={14} />
            <span>Focus Mode</span>
          </div>
        )}

        {sidePanel === 'ai-companion' && (
          <button
            type="button"
            style={{ ...pillBtnStyle, background: 'rgba(14, 114, 237, 0.72)' }}
            onClick={() => setSidePanel(null)}
          >
            <Sparkles size={13} />
            <span>AI Companion</span>
          </button>
        )}

        {breakoutOpen && currentBreakoutRoomId && activeRoom && (
          <div style={{ ...pillBtnStyle, background: 'rgba(14, 114, 237, 0.78)' }}>
            <span>Breakout: {activeRoom.name}</span>
            <button
              type="button"
              onClick={() => setCurrentBreakoutRoomId(null)}
              style={{
                border: 'none',
                borderRadius: 4,
                padding: '2px 6px',
                background: 'rgba(255,255,255,0.2)',
                color: '#fff',
                fontSize: 11,
                fontWeight: 600,
              }}
            >
              Leave Room
            </button>
          </div>
        )}

        {/* Meeting Info Popover (/qml/MeetingInfoNormal.qml) */}
        {infoOpen && (
          <div
            className="zm-dark-popover"
            style={{
              position: 'absolute',
              top: 34,
              left: 0,
              width: 340,
              padding: 16,
              zIndex: 60,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
              <strong style={{ fontSize: 15 }}>{meetingInfo.topic}</strong>
              <span
                style={{
                  fontSize: 11,
                  padding: '2px 7px',
                  borderRadius: 999,
                  background: 'rgba(35, 217, 89, 0.16)',
                  color: '#23D959',
                  fontWeight: 600,
                }}
              >
                {meetingInfo.encryption}
              </span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '105px 1fr', rowGap: 7, fontSize: 12.5, color: '#DFE3E8' }}>
              <span style={{ color: '#98A0A9' }}>Meeting ID</span>
              <strong>{meetingInfo.meetingId}</strong>
              <span style={{ color: '#98A0A9' }}>Host</span>
              <span>{meetingInfo.hostName}</span>
              <span style={{ color: '#98A0A9' }}>Passcode</span>
              <span>{meetingInfo.passcode}</span>
              <span style={{ color: '#98A0A9' }}>Invite Link</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, minWidth: 0 }}>
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: 11.5 }}>
                  {meetingInfo.inviteLink}
                </span>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 14, paddingTop: 10, borderTop: '1px solid #3B3F44' }}>
              <span style={{ fontSize: 11.5, color: '#98A0A9' }}>
                {liveConnectionStatus === 'connected'
                  ? 'Live Peer-to-Peer (WebRTC)'
                  : 'Connected to Zimmer Live'}
              </span>
              <button
                type="button"
                className="zm-btn-primary"
                style={{ height: 28, padding: '0 10px', fontSize: 12 }}
                onClick={() => {
                  navigator.clipboard?.writeText(meetingInfo.inviteLink).catch(() => {});
                  setCopied(true);
                  showToast('Copied invite link');
                  setTimeout(() => setCopied(false), 1800);
                }}
              >
                {copied ? <Check size={13} /> : <Copy size={13} />}
                <span>{copied ? 'Copied' : 'Copy Link'}</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Right: View Switcher & Fullscreen */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, pointerEvents: 'auto', position: 'relative' }}>
        <button
          type="button"
          style={pillBtnStyle}
          onClick={() => {
            setViewOpen((v) => !v);
            setInfoOpen(false);
          }}
        >
          <ZoomIcon src={layoutIconMap[viewLayout]} size={15} />
          <span>View</span>
        </button>

        <button
          type="button"
          style={pillBtnStyle}
          title="Toggle Fullscreen (Alt+F)"
          aria-label="Toggle fullscreen"
          onClick={() => {
            if (!document.fullscreenElement) {
              document.documentElement.requestFullscreen().then(() => setIsFs(true)).catch(() => {});
            } else {
              document.exitFullscreen().then(() => setIsFs(false)).catch(() => {});
            }
          }}
        >
          {isFs ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
        </button>

        {viewOpen && (
          <div
            className="zm-dark-popover"
            style={{
              position: 'absolute',
              top: 34,
              right: 0,
              width: 245,
              padding: 8,
              zIndex: 60,
              fontSize: 13,
            }}
          >
            {(
              [
                ['speaker', 'Speaker', '/zoom-assets/topbar/videolayout_speaker.svg'],
                ['gallery', 'Gallery', '/zoom-assets/topbar/videolayout_gallery.svg'],
                ['multi-speaker', 'Multi-speaker', '/zoom-assets/topbar/videolayout_sidebyside_gallery.svg'],
                ['immersive', 'Immersive', '/zoom-assets/topbar/videolayout_immersive.svg'],
              ] as const
            ).map(([id, label, icon]) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setViewLayout(id);
                  if (id !== 'immersive') setViewOpen(false);
                }}
                style={{
                  width: '100%',
                  border: 'none',
                  borderRadius: 7,
                  padding: '7px 10px',
                  background: viewLayout === id ? 'rgba(255,255,255,0.12)' : 'transparent',
                  color: '#F7F9FA',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 9,
                  textAlign: 'left',
                  fontSize: 13,
                }}
              >
                <span style={{ width: 14, display: 'inline-flex' }}>
                  {viewLayout === id ? <Check size={14} color="#4793F1" /> : null}
                </span>
                <ZoomIcon src={icon} size={15} />
                <span>{label}</span>
              </button>
            ))}

            {viewLayout === 'immersive' && (
              <div style={{ padding: '6px 10px', display: 'flex', gap: 4 }}>
                {(['auditorium', 'boardroom', 'fireside'] as ImmersiveScene[]).map((sc) => (
                  <button
                    key={sc}
                    type="button"
                    onClick={() => setImmersiveScene(sc)}
                    style={{
                      flex: 1,
                      border: '1px solid #3B3F44',
                      borderRadius: 6,
                      padding: '4px 6px',
                      background: immersiveScene === sc ? '#0E72ED' : 'transparent',
                      color: '#fff',
                      fontSize: 11,
                      textTransform: 'capitalize',
                    }}
                  >
                    {sc}
                  </button>
                ))}
              </div>
            )}

            <hr style={{ border: 'none', borderTop: '1px solid #3B3F44', margin: '6px 4px' }} />

            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '6px 10px',
                cursor: 'pointer',
                fontSize: 12.5,
              }}
            >
              <input
                type="checkbox"
                checked={settings.hideSelfView}
                onChange={(e) => updateSettings({ hideSelfView: e.target.checked })}
              />
              <span>Hide self view</span>
            </label>
            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '6px 10px',
                cursor: 'pointer',
                fontSize: 12.5,
              }}
            >
              <input
                type="checkbox"
                checked={settings.hideNonVideoParticipants}
                onChange={(e) =>
                  updateSettings({ hideNonVideoParticipants: e.target.checked })
                }
              />
              <span>Hide non-video participants</span>
            </label>

            <hr style={{ border: 'none', borderTop: '1px solid #3B3F44', margin: '6px 4px' }} />

            <div style={{ padding: '4px 10px 6px', fontSize: 11.5, color: '#98A0A9' }}>
              Max participants per gallery screen
            </div>
            <div style={{ display: 'flex', gap: 6, padding: '0 10px 4px' }}>
              {([25, 49] as const).map((cnt) => (
                <button
                  key={cnt}
                  type="button"
                  onClick={() => updateSettings({ maxGalleryPerPage: cnt })}
                  style={{
                    flex: 1,
                    border: '1px solid #3B3F44',
                    borderRadius: 6,
                    padding: '5px 0',
                    background:
                      settings.maxGalleryPerPage === cnt ? '#0E72ED' : 'transparent',
                    color: '#fff',
                    fontSize: 12,
                    fontWeight: 600,
                  }}
                >
                  {cnt}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
