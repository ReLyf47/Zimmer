import React, { useState } from 'react';
import { X } from 'lucide-react';
import { useZoom } from '../../../store/ZoomContext';
import { ZoomDialog } from '../../common/ZoomDialog';

export const ScheduleMeetingModal: React.FC = () => {
  const { activeModal, setActiveModal, addScheduledMeeting, addCalendarEvent, me, showToast } =
    useZoom();
  const [topic, setTopic] = useState('Team Sync Meeting');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [hour, setHour] = useState(14);
  const [duration, setDuration] = useState(60);
  const [passcode, setPasscode] = useState('582910');
  const [waitingRoom, setWaitingRoom] = useState(true);

  return (
    <ZoomDialog
      open={activeModal === 'schedule'}
      onClose={() => setActiveModal(null)}
      titleId="schedule-meeting-title"
      width={460}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const num = `${Math.floor(800 + Math.random() * 199)} ${Math.floor(1000 + Math.random() * 8999)} ${Math.floor(1000 + Math.random() * 8999)}`;
          const hLabel = hour > 12 ? `${hour - 12}:00 PM` : hour === 12 ? '12:00 PM' : `${hour}:00 AM`;
          addScheduledMeeting({
            meetingNumber: num,
            topic: topic.trim() || 'Zoom Meeting',
            startTime: `${date} at ${hLabel}`,
            durationMinutes: duration,
            passcode,
            hostName: me.name,
            waitingRoom,
            status: 'upcoming',
          });
          addCalendarEvent({
            title: topic.trim() || 'Zoom Meeting',
            date,
            startHour: hour,
            durationHours: Math.max(0.5, duration / 60),
            meetingId: num,
            passcode,
            hostName: me.name,
            attendees: [me.name],
            color: '#0E72ED',
          });
          setActiveModal(null);
          showToast('Meeting scheduled');
        }}
        style={{ padding: 22, display: 'flex', flexDirection: 'column', gap: 14 }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 id="schedule-meeting-title" style={{ margin: 0, fontSize: 18 }}>
            Schedule Meeting
          </h2>
          <button
            type="button"
            onClick={() => setActiveModal(null)}
            style={{ border: 'none', background: 'transparent', color: 'var(--zm-text-neutral)' }}
          >
            <X size={18} />
          </button>
        </div>

        <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12.5 }}>
          <span>Topic</span>
          <input className="zm-input" value={topic} onChange={(e) => setTopic(e.target.value)} required autoFocus />
        </label>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12.5 }}>
            <span>Date</span>
            <input type="date" className="zm-input" value={date} onChange={(e) => setDate(e.target.value)} />
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12.5 }}>
            <span>Time</span>
            <select className="zm-input" value={hour} onChange={(e) => setHour(Number(e.target.value))}>
              {Array.from({ length: 14 }, (_, i) => i + 7).map((h) => (
                <option key={h} value={h}>
                  {h > 12 ? `${h - 12}:00 PM` : h === 12 ? '12:00 PM' : `${h}:00 AM`}
                </option>
              ))}
            </select>
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12.5 }}>
            <span>Duration</span>
            <select className="zm-input" value={duration} onChange={(e) => setDuration(Number(e.target.value))}>
              <option value={30}>30 min</option>
              <option value={45}>45 min</option>
              <option value={60}>60 min</option>
              <option value={90}>90 min</option>
            </select>
          </label>
        </div>

        <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12.5 }}>
          <span>Passcode</span>
          <input className="zm-input" value={passcode} onChange={(e) => setPasscode(e.target.value)} />
        </label>

        <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
          <input
            type="checkbox"
            checked={waitingRoom}
            onChange={(e) => setWaitingRoom(e.target.checked)}
          />
          <span>Enable Waiting Room</span>
        </label>

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8, marginTop: 6 }}>
          <button type="button" className="zm-btn-secondary" onClick={() => setActiveModal(null)}>
            Cancel
          </button>
          <button type="submit" className="zm-btn-primary">
            Save
          </button>
        </div>
      </form>
    </ZoomDialog>
  );
};
