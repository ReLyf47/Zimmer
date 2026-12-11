import React, { useState } from 'react';
import { X } from 'lucide-react';
import { useZoom } from '../../../store/ZoomContext';
import { ZoomDialog } from '../../common/ZoomDialog';

export const JoinMeetingModal: React.FC = () => {
  const { activeModal, setActiveModal, me, joinMeetingById } = useZoom();
  const [meetingId, setMeetingId] = useState('842 9104 3318');
  const [displayName, setDisplayName] = useState(me?.name || 'You (Host)');
  const [audioOn, setAudioOn] = useState(true);
  const [videoOn, setVideoOn] = useState(false);

  return (
    <ZoomDialog
      open={activeModal === 'join'}
      onClose={() => setActiveModal(null)}
      titleId="join-meeting-title"
      width={400}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!meetingId.trim()) return;
          setActiveModal(null);
          joinMeetingById(meetingId.trim(), displayName, audioOn, videoOn);
        }}
        style={{ padding: 22, display: 'flex', flexDirection: 'column', gap: 14 }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 id="join-meeting-title" style={{ margin: 0, fontSize: 18 }}>
            Join meeting
          </h2>
          <button
            type="button"
            onClick={() => setActiveModal(null)}
            style={{ border: 'none', background: 'transparent', color: 'var(--zm-text-neutral)' }}
          >
            <X size={18} />
          </button>
        </div>

        <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12.5 }}>
          <span>Meeting ID or personal link name</span>
          <input
            className="zm-input"
            value={meetingId}
            onChange={(e) => setMeetingId(e.target.value)}
            placeholder="Enter meeting ID or personal link name"
            autoFocus
            required
          />
        </label>

        <label style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: 12.5 }}>
          <span>Your name</span>
          <input
            className="zm-input"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
          />
        </label>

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
