import React, { useEffect, useState } from 'react';
import { ChevronDown, Copy, Plus, Users, Video } from 'lucide-react';
import { useZoom } from '../../store/ZoomContext';
import { ZoomIcon } from '../common/ZoomIcon';

export const HomeView: React.FC = () => {
  const {
    inMeeting,
    setActiveWindowTab,
    startNewMeeting,
    setActiveModal,
    scheduledMeetings,
    meetingInfo,
    participants,
    openStudioForParticipant,
    showToast,
  } = useZoom();

  const [now, setNow] = useState(() => new Date());
  const [newMenuOpen, setNewMenuOpen] = useState(false);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 10000);
    return () => window.clearInterval(id);
  }, []);

  const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const dateStr = now.toLocaleDateString([], {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });

  const upcoming = scheduledMeetings.filter((m) => m.status === 'upcoming' && !m.isPmi);
  const pmi = scheduledMeetings.find((m) => m.isPmi);

  return (
    <div
      className="zm-scroll"
      style={{
        flex: 1,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '32px 28px',
        background: 'var(--zm-bg-default)',
      }}
    >
      {/* PageHomeLayoutNormal.qml: 2x2 Action Grid + Upcoming Meetings Card */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 'clamp(36px, 6vw, 88px)',
          maxWidth: 960,
          width: '100%',
        }}
      >
        {/* Left: 2x2 88x88px Home Buttons (PageHomeButtonLayout.qml) */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(2, 112px)',
            rowGap: 36,
            columnGap: 36,
            justifyItems: 'center',
          }}
        >
          {/* Button 1: New Meeting OR Return to Meeting */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, position: 'relative' }}>
            {inMeeting ? (
              <button
                type="button"
                onClick={() => setActiveWindowTab('meeting')}
                style={{
                  border: 'none',
                  background: 'transparent',
                  padding: 0,
                  borderRadius: 24,
                  transition: 'transform 120ms ease',
                }}
              >
                <ZoomIcon src="/zoom-assets/pt/btn_returntomeeting_normal.svg" size={88} />
              </button>
            ) : (
              <div style={{ position: 'relative' }}>
                <button
                  type="button"
                  aria-label="New meeting"
                  onClick={() => setActiveModal('new-meeting-setup')}
                  style={{
                    border: 'none',
                    background: 'transparent',
                    padding: 0,
                    borderRadius: 24,
                  }}
                >
                  <ZoomIcon src="/zoom-assets/pt/btn_startvideomeeting_normal.svg" size={88} />
                </button>
                <button
                  type="button"
                  aria-label="New meeting options"
                  onClick={() => setNewMenuOpen((v) => !v)}
                  style={{
                    position: 'absolute',
                    right: -6,
                    bottom: 6,
                    width: 24,
                    height: 24,
                    borderRadius: 999,
                    border: '2px solid var(--zm-bg-default)',
                    background: '#F26D21',
                    color: '#fff',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <ChevronDown size={13} />
                </button>
                {newMenuOpen && (
                  <div
                    className="zm-popover-card"
                    style={{
                      position: 'absolute',
                      top: 96,
                      left: 0,
                      width: 240,
                      padding: 8,
                      zIndex: 50,
                    }}
                  >
                    <button
                      type="button"
                      onClick={() => {
                        setNewMenuOpen(false);
                        setActiveModal('new-meeting-setup');
                      }}
                      style={{
                        width: '100%',
                        border: 'none',
                        background: 'transparent',
                        color: 'var(--zm-text-primary)',
                        padding: '8px 10px',
                        borderRadius: 7,
                        fontSize: 13,
                        fontWeight: 600,
                        textAlign: 'left',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                      }}
                    >
                      <Users size={14} />
                      <span>Meeting Setup...</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setNewMenuOpen(false);
                        startNewMeeting({ withVideo: true });
                      }}
                      style={{
                        width: '100%',
                        border: 'none',
                        background: 'transparent',
                        color: 'var(--zm-text-stronger)',
                        padding: '8px 10px',
                        borderRadius: 7,
                        fontSize: 13,
                        textAlign: 'left',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                      }}
                    >
                      <Video size={14} />
                      <span>Quick Start (with video)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setNewMenuOpen(false);
                        startNewMeeting({ withVideo: false });
                      }}
                      style={{
                        width: '100%',
                        border: 'none',
                        background: 'transparent',
                        color: 'var(--zm-text-stronger)',
                        padding: '8px 10px',
                        borderRadius: 7,
                        fontSize: 13,
                        textAlign: 'left',
                      }}
                    >
                      Quick Start (without video)
                    </button>
                    {pmi && (
                      <button
                        type="button"
                        onClick={() => {
                          setNewMenuOpen(false);
                          startNewMeeting({
                            topic: pmi.topic,
                            meetingId: pmi.meetingNumber,
                            withVideo: true,
                          });
                        }}
                        style={{
                          width: '100%',
                          border: 'none',
                          background: 'transparent',
                          color: 'var(--zm-text-stronger)',
                          padding: '8px 10px',
                          borderRadius: 7,
                          fontSize: 12.5,
                          textAlign: 'left',
                        }}
                      >
                        Use Personal Meeting ID ({pmi.meetingNumber})
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setNewMenuOpen(false);
                        navigator.clipboard?.writeText(pmi?.meetingNumber || meetingInfo.meetingId).catch(() => {});
                        showToast('Copied Personal Meeting ID');
                      }}
                      style={{
                        width: '100%',
                        border: 'none',
                        background: 'transparent',
                        color: 'var(--zm-text-primary)',
                        padding: '8px 10px',
                        borderRadius: 7,
                        fontSize: 12.5,
                        textAlign: 'left',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                      }}
                    >
                      <Copy size={13} />
                      <span>Copy ID</span>
                    </button>
                  </div>
                )}
              </div>
            )}
            <span style={{ fontSize: 12.5, fontWeight: 500, color: 'var(--zm-text-stronger)' }}>
              {inMeeting ? 'Return to meeting' : 'New meeting'}
            </span>
          </div>

          {/* Button 2: Join */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
            <button
              type="button"
              onClick={() => setActiveModal('join')}
              style={{ border: 'none', background: 'transparent', padding: 0, borderRadius: 24 }}
            >
              <ZoomIcon src="/zoom-assets/pt/btn_joinmeeting_normal.svg" size={88} />
            </button>
            <span style={{ fontSize: 12.5, fontWeight: 500, color: 'var(--zm-text-stronger)' }}>
              Join
            </span>
          </div>

          {/* Button 3: Schedule */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
            <button
              type="button"
              onClick={() => setActiveModal('schedule')}
              style={{ border: 'none', background: 'transparent', padding: 0, borderRadius: 24 }}
            >
              <ZoomIcon src="/zoom-assets/pt/btn_schedule_normal.svg" size={88} />
            </button>
            <span style={{ fontSize: 12.5, fontWeight: 500, color: 'var(--zm-text-stronger)' }}>
              Schedule
            </span>
          </div>

          {/* Button 4: Share screen */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
            <button
              type="button"
              onClick={() => {
                if (inMeeting) {
                  setActiveWindowTab('meeting');
                  setActiveModal('share');
                } else {
                  startNewMeeting({ withVideo: false, openShare: true });
                }
              }}
              style={{ border: 'none', background: 'transparent', padding: 0, borderRadius: 24 }}
            >
              <ZoomIcon src="/zoom-assets/pt/btn_screenshare_normal.svg" size={88} />
            </button>
            <span style={{ fontSize: 12.5, fontWeight: 500, color: 'var(--zm-text-stronger)' }}>
              Share screen
            </span>
          </div>
        </div>

        {/* Right: Zoom Home Clock & Upcoming Meetings Card */}
        <div
          style={{
            width: 'min(100%, 396px)',
            borderRadius: 16,
            border: '1px solid var(--zm-border-subtle-neutral)',
            background: 'var(--zm-surface-card)',
            overflow: 'hidden',
            boxShadow: '0 4px 20px rgba(0,0,0,0.06)',
          }}
        >
          {/* Scenic Header */}
          <div
            style={{
              height: 128,
              background:
                'linear-gradient(135deg, #0D2B6B 0%, #1754A8 48%, #2088A8 100%)',
              color: '#FFFFFF',
              padding: '20px 22px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              position: 'relative',
            }}
          >
            <div style={{ fontSize: 36, fontWeight: 700, letterSpacing: -0.5, lineHeight: 1.05 }}>
              {timeStr}
            </div>
            <div style={{ fontSize: 13, opacity: 0.9, marginTop: 4 }}>{dateStr}</div>
            <button
              type="button"
              onClick={() => openStudioForParticipant(null)}
              style={{
                position: 'absolute',
                right: 14,
                bottom: 12,
                border: '1px solid rgba(255,255,255,0.28)',
                borderRadius: 999,
                padding: '4px 10px',
                background: 'rgba(0,0,0,0.28)',
                color: '#ffffff',
                fontSize: 11.5,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
              }}
            >
              <Users size={12} />
              <span>{participants.length} People Ready</span>
            </button>
          </div>

          {/* Upcoming Meetings List */}
          <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--zm-text-stronger)' }}>
                Today&apos;s Meetings
              </span>
              <button
                type="button"
                onClick={() => setActiveModal('schedule')}
                style={{
                  border: 'none',
                  background: 'transparent',
                  color: 'var(--zm-text-primary)',
                  fontSize: 12,
                  fontWeight: 600,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                }}
              >
                <Plus size={13} />
                <span>Schedule</span>
              </button>
            </div>

            {upcoming.slice(0, 3).map((m) => (
              <div
                key={m.id}
                style={{
                  padding: '10px 12px',
                  borderRadius: 10,
                  border: '1px solid var(--zm-border-subtle-neutral)',
                  background: 'var(--zm-fill-subtler-neutral)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 10,
                }}
              >
                <div style={{ minWidth: 0 }}>
                  <div
                    style={{
                      fontSize: 13.5,
                      fontWeight: 600,
                      color: 'var(--zm-text-stronger)',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                    }}
                  >
                    {m.topic}
                  </div>
                  <div style={{ fontSize: 11.5, color: 'var(--zm-text-neutral)', marginTop: 2 }}>
                    {m.startTime} · ID: {m.meetingNumber}
                  </div>
                </div>
                <button
                  type="button"
                  className="zm-btn-primary"
                  style={{ height: 28, padding: '0 11px', fontSize: 12, flexShrink: 0 }}
                  onClick={() =>
                    startNewMeeting({
                      topic: m.topic,
                      meetingId: m.meetingNumber,
                      withVideo: true,
                    })
                  }
                >
                  Start
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
