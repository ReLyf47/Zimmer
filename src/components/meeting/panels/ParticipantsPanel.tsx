import React, { useState } from 'react';
import {
  Hand,
  Mic,
  MicOff,
  MoreHorizontal,
  Search,
  UserPlus,
  Video,
  VideoOff,
  X,
} from 'lucide-react';
import { useZoom } from '../../../store/ZoomContext';
import { ZoomAvatar } from '../../common/ZoomAvatar';

export const ParticipantsPanel: React.FC = () => {
  const {
    participants,
    setSidePanel,
    openStudioForParticipant,
    toggleParticipantMute,
    toggleParticipantCamera,
    toggleParticipantHand,
    admitParticipant,
    admitAllWaiting,
    removeParticipant,
    muteAllParticipants,
    lowerAllHands,
    meetingInfo,
    showToast,
  } = useZoom();

  const [query, setQuery] = useState('');

  const filtered = participants.filter((p) =>
    p.name.toLowerCase().includes(query.toLowerCase())
  );
  const waiting = filtered.filter((p) => p.inWaitingRoom);
  const inMeeting = filtered.filter((p) => !p.inWaitingRoom);

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
      <div
        style={{
          height: 46,
          padding: '0 14px',
          borderBottom: '1px solid var(--zm-border-subtle-neutral)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <strong style={{ fontSize: 14 }}>
          Participants ({participants.filter((p) => !p.inWaitingRoom).length})
        </strong>
        <button
          type="button"
          onClick={() => setSidePanel(null)}
          aria-label="Close participants panel"
          style={{ border: 'none', background: 'transparent', color: 'var(--zm-text-neutral)', padding: 4 }}
        >
          <X size={16} />
        </button>
      </div>

      {/* Search + Add Custom People */}
      <div style={{ padding: '10px 12px', display: 'flex', gap: 6, borderBottom: '1px solid var(--zm-border-subtle-neutral)' }}>
        <div style={{ position: 'relative', flex: 1 }}>
          <Search size={13} style={{ position: 'absolute', left: 9, top: 9, color: 'var(--zm-text-neutral)' }} />
          <input
            className="zm-input"
            style={{ height: 30, paddingLeft: 28, fontSize: 12.5 }}
            placeholder="Find a participant"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        <button
          type="button"
          className="zm-btn-primary"
          style={{ height: 30, padding: '0 10px', fontSize: 12 }}
          onClick={() => openStudioForParticipant(null)}
          title="Insert custom people (On-Cam or Off-Cam)"
        >
          <UserPlus size={13} />
          <span>Add</span>
        </button>
      </div>

      <div className="zm-scroll" style={{ flex: 1, padding: '8px 10px' }}>
        {/* Waiting Room Section */}
        {waiting.length > 0 && (
          <div style={{ marginBottom: 12 }}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '4px 6px',
                fontSize: 11.5,
                fontWeight: 700,
                color: '#B36200',
              }}
            >
              <span>Waiting Room ({waiting.length})</span>
              <button
                type="button"
                onClick={admitAllWaiting}
                style={{
                  border: 'none',
                  background: 'transparent',
                  color: 'var(--zm-text-primary)',
                  fontSize: 11.5,
                  fontWeight: 600,
                }}
              >
                Admit all
              </button>
            </div>
            {waiting.map((p) => (
              <div
                key={p.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  padding: '6px 8px',
                  borderRadius: 8,
                  background: 'var(--zm-fill-subtler-neutral)',
                  marginBottom: 4,
                }}
              >
                <ZoomAvatar name={p.name} avatarUrl={p.avatarUrl} color={p.avatarColor} size={28} />
                <span style={{ flex: 1, fontSize: 12.5, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {p.name}
                </span>
                <button
                  type="button"
                  className="zm-btn-primary"
                  style={{ height: 24, padding: '0 8px', fontSize: 11.5 }}
                  onClick={() => admitParticipant(p.id)}
                >
                  Admit
                </button>
                <button
                  type="button"
                  className="zm-btn-secondary"
                  style={{ height: 24, padding: '0 7px', fontSize: 11.5 }}
                  onClick={() => removeParticipant(p.id)}
                >
                  Remove
                </button>
              </div>
            ))}
          </div>
        )}

        {/* In Meeting Section */}
        <div style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--zm-text-neutral)', padding: '2px 6px 6px' }}>
          In Meeting ({inMeeting.length})
        </div>
        {inMeeting.map((p) => (
          <div
            key={p.id}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 9,
              padding: '6px 6px',
              borderRadius: 8,
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = 'var(--zm-fill-subtler-neutral)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'transparent';
            }}
          >
            <ZoomAvatar name={p.name} avatarUrl={p.avatarUrl} color={p.avatarColor} size={30} />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 13, fontWeight: 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {p.name}
              </div>
              <div style={{ fontSize: 11, color: 'var(--zm-text-neutral)' }}>
                {p.isMe
                  ? p.role === 'host'
                    ? 'Host, Me'
                    : 'Me'
                  : p.isRemote
                    ? p.cameraOn
                      ? 'Live · On-Cam'
                      : 'Live · Off-Cam'
                    : p.role === 'co-host'
                      ? 'Co-host'
                      : p.cameraOn
                        ? 'On-Cam'
                        : 'Off-Cam'}
              </div>
            </div>

            {p.handRaised && (
              <button
                type="button"
                title="Lower Hand"
                onClick={() => toggleParticipantHand(p.id)}
                style={{ border: 'none', background: 'transparent', padding: 2, fontSize: 14 }}
              >
                <Hand size={14} color="#F59E0B" />
              </button>
            )}

            <button
              type="button"
              title={p.muted ? (p.isRemote ? 'Ask to Unmute' : 'Unmute') : 'Mute'}
              onClick={() => toggleParticipantMute(p.id)}
              style={{ border: 'none', background: 'transparent', padding: 3, color: p.muted ? '#E8173D' : '#268543' }}
            >
              {p.muted ? <MicOff size={15} /> : <Mic size={15} />}
            </button>

            {!p.isRemote && (
              <>
                <button
                  type="button"
                  title={p.cameraOn ? 'Stop Video' : 'Start Video'}
                  onClick={() => toggleParticipantCamera(p.id)}
                  style={{ border: 'none', background: 'transparent', padding: 3, color: p.cameraOn ? '#268543' : '#E8173D' }}
                >
                  {p.cameraOn ? <Video size={15} /> : <VideoOff size={15} />}
                </button>

                <button
                  type="button"
                  title="Edit custom person"
                  onClick={() => openStudioForParticipant(p.id)}
                  style={{ border: 'none', background: 'transparent', padding: 3, color: 'var(--zm-text-neutral)' }}
                >
                  <MoreHorizontal size={15} />
                </button>
              </>
            )}
          </div>
        ))}
      </div>

      {/* Footer Actions */}
      <div
        style={{
          padding: 10,
          borderTop: '1px solid var(--zm-border-subtle-neutral)',
          display: 'flex',
          gap: 6,
          flexWrap: 'wrap',
        }}
      >
        <button
          type="button"
          className="zm-btn-secondary"
          style={{ flex: 1, height: 30, fontSize: 12 }}
          onClick={() => {
            navigator.clipboard?.writeText(meetingInfo.inviteLink).catch(() => {});
            showToast('Invite link copied');
          }}
        >
          Invite
        </button>
        <button
          type="button"
          className="zm-btn-secondary"
          style={{ flex: 1, height: 30, fontSize: 12 }}
          onClick={muteAllParticipants}
        >
          Mute All
        </button>
        <button
          type="button"
          className="zm-btn-secondary"
          style={{ height: 30, padding: '0 9px', fontSize: 12 }}
          onClick={lowerAllHands}
        >
          Lower Hands
        </button>
      </div>
    </div>
  );
};
