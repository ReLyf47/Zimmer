import React, { useEffect, useState } from 'react';
import { Pause, Play, RotateCcw, X } from 'lucide-react';
import { useZoom } from '../../../store/ZoomContext';

export const MeetingNotesDocsPanel: React.FC<{ mode: 'notes' | 'docs' | 'apps' }> = ({ mode }) => {
  const { notes, setNotes, docs, setDocs, setSidePanel, openStudioForParticipant, setActiveModal } = useZoom();
  const [timerSec, setTimerSec] = useState(300);
  const [timerRunning, setTimerRunning] = useState(false);

  useEffect(() => {
    if (!timerRunning || timerSec <= 0) return;
    const id = window.setInterval(() => setTimerSec((s) => Math.max(0, s - 1)), 1000);
    return () => window.clearInterval(id);
  }, [timerRunning, timerSec]);

  const activeNote = notes[0];
  const activeDoc = docs[0];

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
        <strong style={{ fontSize: 14, textTransform: 'capitalize' }}>{mode}</strong>
        <button
          type="button"
          onClick={() => setSidePanel(null)}
          style={{ border: 'none', background: 'transparent', color: 'var(--zm-text-neutral)', padding: 4 }}
        >
          <X size={16} />
        </button>
      </div>

      <div className="zm-scroll" style={{ flex: 1, padding: 14, display: 'flex', flexDirection: 'column', gap: 12 }}>
        {mode === 'notes' && activeNote && (
          <>
            <input
              className="zm-input"
              value={activeNote.title}
              onChange={(e) =>
                setNotes((prev) =>
                  prev.map((n, i) => (i === 0 ? { ...n, title: e.target.value } : n))
                )
              }
            />
            <textarea
              value={activeNote.content}
              onChange={(e) =>
                setNotes((prev) =>
                  prev.map((n, i) => (i === 0 ? { ...n, content: e.target.value } : n))
                )
              }
              style={{
                flex: 1,
                minHeight: 280,
                padding: 12,
                borderRadius: 8,
                border: '1px solid var(--zm-border-subtle-neutral)',
                background: 'var(--zm-bg-neutral)',
                color: 'var(--zm-text-stronger)',
                fontSize: 13,
                lineHeight: 1.55,
                resize: 'none',
              }}
            />
          </>
        )}

        {mode === 'docs' && activeDoc && (
          <>
            <input
              className="zm-input"
              value={activeDoc.title}
              onChange={(e) =>
                setDocs((prev) =>
                  prev.map((d, i) => (i === 0 ? { ...d, title: e.target.value } : d))
                )
              }
            />
            <textarea
              value={activeDoc.content}
              onChange={(e) =>
                setDocs((prev) =>
                  prev.map((d, i) => (i === 0 ? { ...d, content: e.target.value } : d))
                )
              }
              style={{
                flex: 1,
                minHeight: 280,
                padding: 12,
                borderRadius: 8,
                border: '1px solid var(--zm-border-subtle-neutral)',
                background: 'var(--zm-bg-neutral)',
                color: 'var(--zm-text-stronger)',
                fontSize: 13,
                lineHeight: 1.55,
                resize: 'none',
              }}
            />
          </>
        )}

        {mode === 'apps' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ padding: 14, borderRadius: 10, border: '1px solid var(--zm-border-subtle-neutral)', background: 'var(--zm-fill-subtler-neutral)' }}>
              <div style={{ fontWeight: 600, fontSize: 13.5, marginBottom: 8 }}>Meeting Timer</div>
              <div style={{ fontSize: 30, fontWeight: 700, fontVariantNumeric: 'tabular-nums', marginBottom: 10 }}>
                {String(Math.floor(timerSec / 60)).padStart(2, '0')}:{String(timerSec % 60).padStart(2, '0')}
              </div>
              <div style={{ display: 'flex', gap: 6 }}>
                <button
                  type="button"
                  className="zm-btn-primary"
                  style={{ height: 30, flex: 1 }}
                  onClick={() => setTimerRunning((v) => !v)}
                >
                  {timerRunning ? <Pause size={13} /> : <Play size={13} />}
                  <span>{timerRunning ? 'Pause' : 'Start'}</span>
                </button>
                <button
                  type="button"
                  className="zm-btn-secondary"
                  style={{ height: 30, padding: '0 10px' }}
                  onClick={() => {
                    setTimerRunning(false);
                    setTimerSec(300);
                  }}
                >
                  <RotateCcw size={13} />
                </button>
              </div>
            </div>

            <button type="button" className="zm-btn-primary" onClick={() => openStudioForParticipant(null)}>
              Open Custom People Studio
            </button>
            <button type="button" className="zm-btn-secondary" onClick={() => setActiveModal('polls')}>
              Open Polls & Quizzes
            </button>
            <button type="button" className="zm-btn-secondary" onClick={() => setActiveModal('breakout')}>
              Open Breakout Rooms
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
