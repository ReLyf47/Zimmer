import React, { useEffect, useState } from 'react';
import { Users, X } from 'lucide-react';
import { useZoom } from '../../../store/ZoomContext';
import { extractRoomIdFromInput, normalizeRoomId } from '../../../utils/mediaDevices';
import { ZoomDialog } from '../../common/ZoomDialog';

export const JoinMeetingModal: React.FC = () => {
  const {
    activeModal,
    setActiveModal,
    me,
    liveConfig,
    cameras,
    microphones,
    settings,
    updateSettings,
    refreshMediaDevices,
    joinLiveMeeting,
  } = useZoom();

  const open = activeModal === 'join';
  const [meetingInput, setMeetingInput] = useState('842 9104 3318');
  const [displayName, setDisplayName] = useState(me?.name || 'Guest');
  const [audioOn, setAudioOn] = useState(true);
  const [videoOn, setVideoOn] = useState(false);

  useEffect(() => {
    if (!open) return;
    void refreshMediaDevices();
    if (liveConfig?.activeRooms?.[0]?.meetingId) {
      setMeetingInput(liveConfig.activeRooms[0].meetingId);
    }
  }, [open, liveConfig, refreshMediaDevices]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const extracted = extractRoomIdFromInput(meetingInput);
    if (!extracted) return;
    const roomId = normalizeRoomId(extracted);
    setActiveModal(null);
    void joinLiveMeeting({
      roomId,
      displayName: displayName.trim() || 'Guest',
      audioOn,
      videoOn,
    });
  };

  return (
    <ZoomDialog
      open={open}
      onClose={() => setActiveModal(null)}
      titleId="join-meeting-title"
      width={430}
    >
      <form
        onSubmit={handleSubmit}
        style={{ padding: 22, display: 'flex', flexDirection: 'column', gap: 14 }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 id="join-meeting-title" style={{ margin: 0, fontSize: 18 }}>
            Join meeting
          </h2>
          <button
            type="button"
            aria-label="Close join meeting dialog"
            onClick={() => setActiveModal(null)}
            style={{ border: 'none', background: 'transparent', color: 'var(--zm-text-neutral)' }}
          >
            <X size={18} />
          </button>
        </div>

        <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12.5 }}>
          <span>Meeting ID or join link</span>
          <input
            className="zm-input"
            value={meetingInput}
            onChange={(e) => setMeetingInput(e.target.value)}
            placeholder="Enter meeting ID or paste join URL"
            autoFocus
            required
          />
        </label>

        {liveConfig && liveConfig.activeRooms.length > 0 && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
            <span style={{ fontSize: 11.5, color: 'var(--zm-text-neutral)' }}>
              Active rooms on this server:
            </span>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {liveConfig.activeRooms.map((r) => (
                <button
                  key={r.roomId}
                  type="button"
                  className="zm-btn-secondary"
                  style={{ height: 26, padding: '0 9px', fontSize: 11.5 }}
                  onClick={() => setMeetingInput(r.meetingId)}
                >
                  <Users size={12} />
                  <span>
                    {r.topic} ({r.peerCount})
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}

        <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12.5 }}>
          <span>Your name</span>
          <input
            className="zm-input"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
          />
        </label>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12 }}>
            <span>Camera</span>
            <select
              className="zm-input"
              style={{ height: 30, fontSize: 12 }}
              value={settings.selectedCameraId === 'virtual-studio' ? '' : settings.selectedCameraId || cameras[0]?.deviceId || ''}
              onChange={(e) => updateSettings({ selectedCameraId: e.target.value })}
            >
              {cameras.length === 0 && <option value="">Default Camera</option>}
              {cameras.map((c, idx) => (
                <option key={c.deviceId || `cam-${idx}`} value={c.deviceId}>
                  {c.label}
                </option>
              ))}
            </select>
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12 }}>
            <span>Microphone</span>
            <select
              className="zm-input"
              style={{ height: 30, fontSize: 12 }}
              value={settings.selectedMicId || microphones[0]?.deviceId || ''}
              onChange={(e) => updateSettings({ selectedMicId: e.target.value })}
            >
              {microphones.length === 0 && <option value="">Default Microphone</option>}
              {microphones.map((m, idx) => (
                <option key={m.deviceId || `mic-${idx}`} value={m.deviceId}>
                  {m.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13 }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <input
              type="checkbox"
              checked={!audioOn}
              onChange={(e) => setAudioOn(!e.target.checked)}
            />
            <span>Don&apos;t connect to audio</span>
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <input
              type="checkbox"
              checked={!videoOn}
              onChange={(e) => setVideoOn(!e.target.checked)}
            />
            <span>Turn off my video</span>
          </label>
        </div>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 6 }}>
          <button type="button" className="zm-btn-secondary" onClick={() => setActiveModal(null)}>
            Cancel
          </button>
          <button type="submit" className="zm-btn-primary">
            Join
          </button>
        </div>
      </form>
    </ZoomDialog>
  );
};
