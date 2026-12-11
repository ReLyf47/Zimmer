import React, { useState } from 'react';
import { Copy, Play, Plus, Trash2, Video } from 'lucide-react';
import { useZoom } from '../../store/ZoomContext';

export const MeetingsView: React.FC = () => {
  const {
    scheduledMeetings,
    deleteScheduledMeeting,
    startNewMeeting,
    setActiveModal,
    buildJoinLink,
    showToast,
  } = useZoom();

  const [tab, setTab] = useState<'upcoming' | 'previous' | 'recorded' | 'pmi'>('upcoming');

  const pmi = scheduledMeetings.find((m) => m.isPmi);
  const filtered =
    tab === 'pmi'
      ? pmi
        ? [pmi]
        : []
      : scheduledMeetings.filter((m) => m.status === tab && !m.isPmi);

  const [selectedId, setSelectedId] = useState<string>(filtered[0]?.id || scheduledMeetings[0]?.id || '');
  const selected = filtered.find((m) => m.id === selectedId) || filtered[0];

  const copyInvite = (topic: string, num: string, pass: string) => {
    const link = buildJoinLink(num);
    const text = `Join Meeting: ${topic}\nJoin Link: ${link}\nMeeting ID: ${num}\nPasscode: ${pass}`;
    navigator.clipboard?.writeText(text).catch(() => {});
    showToast('Copied invitation & join link to clipboard');
  };

  return (
    <div style={{ flex: 1, display: 'flex', minHeight: 0, background: 'var(--zm-bg-default)' }}>
      {/* Left List */}
      <aside
        style={{
          width: 340,
          borderRight: '1px solid var(--zm-border-subtle-neutral)',
          display: 'flex',
          flexDirection: 'column',
          background: 'var(--zm-bg-neutral)',
        }}
      >
        <div style={{ padding: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', gap: 4 }}>
            {(
              [
                ['upcoming', 'Upcoming'],
                ['previous', 'Previous'],
                ['recorded', 'Recorded'],
                ['pmi', 'PMI'],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setTab(k)}
                style={{
                  border: 'none',
                  borderRadius: 7,
                  padding: '6px 9px',
                  background: tab === k ? 'var(--zm-fill-subtler-primary)' : 'transparent',
                  color: tab === k ? 'var(--zm-text-primary)' : 'var(--zm-text-strong)',
                  fontSize: 12,
                  fontWeight: 600,
                }}
              >
                {label}
              </button>
            ))}
          </div>
          <button
            type="button"
            className="zm-btn-primary"
            style={{ height: 28, padding: '0 9px', fontSize: 12 }}
            onClick={() => setActiveModal('schedule')}
          >
            <Plus size={14} />
          </button>
        </div>

        <div className="zm-scroll" style={{ flex: 1, padding: '0 10px 12px' }}>
          {filtered.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setSelectedId(m.id)}
              style={{
                width: '100%',
                border: '1px solid var(--zm-border-subtle-neutral)',
                borderRadius: 10,
                padding: '11px 12px',
                marginBottom: 8,
                background:
                  selected?.id === m.id ? 'var(--zm-fill-subtler-primary)' : 'var(--zm-surface-card)',
                color: 'var(--zm-text-stronger)',
                textAlign: 'left',
              }}
            >
              <div style={{ fontWeight: 600, fontSize: 13.5 }}>{m.topic}</div>
              <div style={{ fontSize: 11.5, color: 'var(--zm-text-neutral)', marginTop: 3 }}>
                {m.startTime}
              </div>
              <div style={{ fontSize: 11.5, color: 'var(--zm-text-neutral)', marginTop: 2 }}>
                Meeting ID: {m.meetingNumber}
                {m.recordedDuration ? ` · ${m.recordedDuration} (${m.recordedSize})` : ''}
              </div>
            </button>
          ))}
        </div>
      </aside>

      {/* Detail Pane */}
      <div style={{ flex: 1, padding: 28 }}>
        {selected ? (
          <div style={{ maxWidth: 580 }}>
            <h2 style={{ margin: '0 0 6px', fontSize: 22 }}>{selected.topic}</h2>
            <p style={{ margin: '0 0 18px', fontSize: 13.5, color: 'var(--zm-text-neutral)' }}>
              {selected.startTime} · Duration: {selected.durationMinutes} min
            </p>

            <div style={{ display: 'flex', gap: 10, marginBottom: 24 }}>
              {selected.status === 'recorded' ? (
                <button
                  type="button"
                  className="zm-btn-primary"
                  onClick={() => showToast(`Playing recording: ${selected.topic}`)}
                >
                  <Play size={14} />
                  <span>Play Recording ({selected.recordedDuration})</span>
                </button>
              ) : (
                <button
                  type="button"
                  className="zm-btn-primary"
                  onClick={() =>
                    startNewMeeting({
                      topic: selected.topic,
                      meetingId: selected.meetingNumber,
                      withVideo: true,
                    })
                  }
                >
                  <Video size={14} />
                  <span>Start Meeting</span>
                </button>
              )}
              <button
                type="button"
                className="zm-btn-secondary"
                onClick={() =>
                  copyInvite(selected.topic, selected.meetingNumber, selected.passcode)
                }
              >
                <Copy size={14} />
                <span>Copy Invitation</span>
              </button>
              {!selected.isPmi && (
                <button
                  type="button"
                  className="zm-btn-secondary"
                  onClick={() => deleteScheduledMeeting(selected.id)}
                >
                  <Trash2 size={14} />
                  <span>Delete</span>
                </button>
              )}
            </div>

            <div
              style={{
                padding: 16,
                borderRadius: 12,
                border: '1px solid var(--zm-border-subtle-neutral)',
                background: 'var(--zm-fill-subtler-neutral)',
                display: 'grid',
                gridTemplateColumns: '140px 1fr',
                rowGap: 10,
                fontSize: 13,
              }}
            >
              <span style={{ color: 'var(--zm-text-neutral)' }}>Meeting ID</span>
              <strong>{selected.meetingNumber}</strong>
              <span style={{ color: 'var(--zm-text-neutral)' }}>Passcode</span>
              <strong>{selected.passcode}</strong>
              <span style={{ color: 'var(--zm-text-neutral)' }}>Host</span>
              <span>{selected.hostName}</span>
              <span style={{ color: 'var(--zm-text-neutral)' }}>Waiting Room</span>
              <span>{selected.waitingRoom ? 'Enabled' : 'Disabled'}</span>
            </div>
          </div>
        ) : (
          <div style={{ color: 'var(--zm-text-neutral)', fontSize: 13.5 }}>
            No meetings in this view.
          </div>
        )}
      </div>
    </div>
  );
};
