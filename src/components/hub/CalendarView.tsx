import React, { useState } from 'react';
import { Calendar as CalIcon, Plus, Trash2, Video } from 'lucide-react';
import { useZoom } from '../../store/ZoomContext';

const HOURS = Array.from({ length: 12 }, (_, i) => i + 8); // 8 AM - 7 PM

export const CalendarView: React.FC = () => {
  const {
    calendarEvents,
    addCalendarEvent,
    deleteCalendarEvent,
    startNewMeeting,
    setActiveModal,
  } = useZoom();
  const [view, setView] = useState<'day' | 'week'>('day');
  const [quickTitle, setQuickTitle] = useState('');
  const [quickHour, setQuickHour] = useState(11);

  const today = new Date().toISOString().slice(0, 10);

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0, background: 'var(--zm-bg-default)' }}>
      <div
        style={{
          padding: '12px 20px',
          borderBottom: '1px solid var(--zm-border-subtle-neutral)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <CalIcon size={18} color="#0E72ED" />
          <h2 style={{ margin: 0, fontSize: 17 }}>
            {new Date().toLocaleDateString([], { month: 'long', day: 'numeric', year: 'numeric' })}
          </h2>
          <div style={{ display: 'flex', gap: 4, marginLeft: 10 }}>
            {(['day', 'week'] as const).map((v) => (
              <button
                key={v}
                type="button"
                onClick={() => setView(v)}
                className={view === v ? 'zm-btn-primary' : 'zm-btn-secondary'}
                style={{ height: 28, padding: '0 10px', fontSize: 12, textTransform: 'capitalize' }}
              >
                {v}
              </button>
            ))}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <input
            className="zm-input"
            style={{ width: 180, height: 30 }}
            placeholder="Quick event title..."
            value={quickTitle}
            onChange={(e) => setQuickTitle(e.target.value)}
          />
          <select
            className="zm-input"
            style={{ width: 95, height: 30 }}
            value={quickHour}
            onChange={(e) => setQuickHour(Number(e.target.value))}
          >
            {HOURS.map((h) => (
              <option key={h} value={h}>
                {h > 12 ? `${h - 12}:00 PM` : h === 12 ? '12:00 PM' : `${h}:00 AM`}
              </option>
            ))}
          </select>
          <button
            type="button"
            className="zm-btn-primary"
            style={{ height: 30 }}
            onClick={() => {
              if (!quickTitle.trim()) {
                setActiveModal('schedule');
                return;
              }
              addCalendarEvent({
                title: quickTitle.trim(),
                date: today,
                startHour: quickHour,
                durationHours: 1,
                meetingId: `${Math.floor(800 + Math.random() * 199)} ${Math.floor(1000 + Math.random() * 8999)} ${Math.floor(1000 + Math.random() * 8999)}`,
                passcode: String(Math.floor(100000 + Math.random() * 899999)),
                hostName: 'You (Host)',
                attendees: ['You (Host)'],
                color: '#0E72ED',
              });
              setQuickTitle('');
            }}
          >
            <Plus size={14} />
            <span>New Event</span>
          </button>
        </div>
      </div>

      <div className="zm-scroll" style={{ flex: 1, padding: '14px 20px' }}>
        {view === 'day' ? (
          <div style={{ maxWidth: 820, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 6 }}>
            {HOURS.map((h) => {
              const slotEvents = calendarEvents.filter(
                (ev) => Math.floor(ev.startHour) === h
              );
              const label = h > 12 ? `${h - 12}:00 PM` : h === 12 ? '12:00 PM' : `${h}:00 AM`;
              return (
                <div
                  key={h}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '76px 1fr',
                    gap: 12,
                    minHeight: 52,
                    borderTop: '1px solid var(--zm-border-subtle-neutral)',
                    paddingTop: 6,
                  }}
                >
                  <span style={{ fontSize: 11.5, color: 'var(--zm-text-neutral)' }}>{label}</span>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {slotEvents.map((ev) => (
                      <div
                        key={ev.id}
                        style={{
                          borderRadius: 10,
                          padding: '10px 14px',
                          background: 'var(--zm-fill-subtler-primary)',
                          borderLeft: `4px solid ${ev.color}`,
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: 10,
                        }}
                      >
                        <div>
                          <div style={{ fontWeight: 600, fontSize: 13.5 }}>{ev.title}</div>
                          <div style={{ fontSize: 11.5, color: 'var(--zm-text-neutral)' }}>
                            ID: {ev.meetingId} · Host: {ev.hostName}
                          </div>
                        </div>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button
                            type="button"
                            className="zm-btn-primary"
                            style={{ height: 28, padding: '0 10px', fontSize: 12 }}
                            onClick={() =>
                              startNewMeeting({
                                topic: ev.title,
                                meetingId: ev.meetingId,
                                withVideo: true,
                              })
                            }
                          >
                            <Video size={13} />
                            <span>Join</span>
                          </button>
                          <button
                            type="button"
                            className="zm-btn-secondary"
                            style={{ height: 28, padding: '0 8px' }}
                            onClick={() => deleteCalendarEvent(ev.id)}
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 12 }}>
            {['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].map((day, idx) => (
              <div
                key={day}
                style={{
                  border: '1px solid var(--zm-border-subtle-neutral)',
                  borderRadius: 12,
                  padding: 12,
                  minHeight: 360,
                  background: 'var(--zm-surface-card)',
                }}
              >
                <div style={{ fontWeight: 700, fontSize: 13.5, marginBottom: 10 }}>{day}</div>
                {(idx === 0 || idx === 2 ? calendarEvents : calendarEvents.slice(0, 1)).map((ev) => (
                  <div
                    key={`${day}-${ev.id}`}
                    style={{
                      padding: 10,
                      borderRadius: 8,
                      borderLeft: `3px solid ${ev.color}`,
                      background: 'var(--zm-fill-subtler-neutral)',
                      marginBottom: 8,
                      fontSize: 12,
                    }}
                  >
                    <div style={{ fontWeight: 600 }}>{ev.title}</div>
                    <div style={{ color: 'var(--zm-text-neutral)', marginTop: 2 }}>{ev.meetingId}</div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
