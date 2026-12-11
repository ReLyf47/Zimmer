import React, { useState } from 'react';
import { MessageSquare, Search, UserPlus, Video, VideoOff } from 'lucide-react';
import { useZoom } from '../../store/ZoomContext';
import { ZoomAvatar } from '../common/ZoomAvatar';

export const ContactsView: React.FC = () => {
  const {
    participants,
    openStudioForParticipant,
    startNewMeeting,
    setActiveHubTab,
    showToast,
  } = useZoom();
  const [query, setQuery] = useState('');

  const filtered = participants.filter((p) =>
    p.name.toLowerCase().includes(query.toLowerCase()) ||
    (p.email || '').toLowerCase().includes(query.toLowerCase()) ||
    (p.title || '').toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0, background: 'var(--zm-bg-default)' }}>
      <div
        style={{
          padding: '14px 22px',
          borderBottom: '1px solid var(--zm-border-subtle-neutral)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
        }}
      >
        <div>
          <h2 style={{ margin: 0, fontSize: 18 }}>Contacts & Custom People ({participants.length})</h2>
          <div style={{ fontSize: 12, color: 'var(--zm-text-neutral)' }}>
            Synced live with your meeting roster — add unlimited On-Cam or Off-Cam people
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          <div style={{ position: 'relative', width: 220 }}>
            <Search size={14} style={{ position: 'absolute', left: 10, top: 10, color: 'var(--zm-text-neutral)' }} />
            <input
              className="zm-input"
              style={{ paddingLeft: 30 }}
              placeholder="Search contacts..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <button
            type="button"
            className="zm-btn-primary"
            onClick={() => openStudioForParticipant(null)}
          >
            <UserPlus size={14} />
            <span>Add Custom People</span>
          </button>
        </div>
      </div>

      <div className="zm-scroll" style={{ flex: 1, padding: 20 }}>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(270px, 1fr))',
            gap: 12,
          }}
        >
          {filtered.map((p) => (
            <div
              key={p.id}
              style={{
                padding: 14,
                borderRadius: 12,
                border: '1px solid var(--zm-border-subtle-neutral)',
                background: 'var(--zm-surface-card)',
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <ZoomAvatar
                  name={p.name}
                  avatarUrl={p.avatarUrl}
                  color={p.avatarColor}
                  size={44}
                  status={p.status || 'available'}
                  showStatus
                />
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ fontWeight: 600, fontSize: 14, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {p.name}
                  </div>
                  <div style={{ fontSize: 12, color: 'var(--zm-text-neutral)' }}>
                    {p.title || p.role}
                  </div>
                  <div style={{ fontSize: 11, marginTop: 2, display: 'inline-flex', alignItems: 'center', gap: 4, color: p.cameraOn ? '#268543' : 'var(--zm-text-neutral)' }}>
                    {p.cameraOn ? <Video size={11} /> : <VideoOff size={11} />}
                    <span>{p.cameraOn ? `On-Cam (${p.videoSource})` : 'Off-Cam'}</span>
                  </div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                <button
                  type="button"
                  className="zm-btn-secondary"
                  style={{ flex: 1, height: 29, fontSize: 12 }}
                  onClick={() => {
                    setActiveHubTab('chat');
                    showToast(`Opened Team Chat for ${p.name}`);
                  }}
                >
                  <MessageSquare size={12} />
                  <span>Chat</span>
                </button>
                <button
                  type="button"
                  className="zm-btn-primary"
                  style={{ flex: 1, height: 29, fontSize: 12 }}
                  onClick={() => startNewMeeting({ topic: `Meeting with ${p.name}`, withVideo: true })}
                >
                  <Video size={12} />
                  <span>Meet</span>
                </button>
                <button
                  type="button"
                  className="zm-btn-secondary"
                  style={{ height: 29, padding: '0 9px', fontSize: 12 }}
                  onClick={() => openStudioForParticipant(p.id)}
                >
                  Edit
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
