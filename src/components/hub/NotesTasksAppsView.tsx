import React, { useState } from 'react';
import { BarChart3, CheckCircle2, Circle, Layers, PenTool, Plus, Timer, Trash2, Users } from 'lucide-react';
import { useZoom } from '../../store/ZoomContext';

export const NotesView: React.FC = () => {
  const { notes, setNotes } = useZoom();
  const [selectedId, setSelectedId] = useState(notes[0]?.id || '');
  const selected = notes.find((n) => n.id === selectedId) || notes[0];

  return (
    <div style={{ flex: 1, display: 'flex', minHeight: 0, background: 'var(--zm-bg-default)' }}>
      <aside
        style={{
          width: 250,
          borderRight: '1px solid var(--zm-border-subtle-neutral)',
          background: 'var(--zm-bg-neutral)',
          padding: 12,
          display: 'flex',
          flexDirection: 'column',
          gap: 8,
        }}
      >
        <button
          type="button"
          className="zm-btn-primary"
          onClick={() => {
            const item = {
              id: `note-${Date.now()}`,
              title: 'New Meeting Note',
              updatedAt: Date.now(),
              content: '• ',
            };
            setNotes((prev) => [item, ...prev]);
            setSelectedId(item.id);
          }}
        >
          <Plus size={14} />
          <span>New Note</span>
        </button>
        {notes.map((n) => (
          <button
            key={n.id}
            type="button"
            onClick={() => setSelectedId(n.id)}
            style={{
              border: 'none',
              borderRadius: 8,
              padding: '9px 10px',
              background: selected?.id === n.id ? 'var(--zm-fill-subtler-primary)' : 'transparent',
              color: 'var(--zm-text-stronger)',
              textAlign: 'left',
              fontSize: 13,
              fontWeight: 600,
            }}
          >
            {n.title}
          </button>
        ))}
      </aside>
      {selected && (
        <div style={{ flex: 1, padding: 24, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <input
            value={selected.title}
            onChange={(e) =>
              setNotes((prev) =>
                prev.map((n) => (n.id === selected.id ? { ...n, title: e.target.value } : n))
              )
            }
            style={{
              border: 'none',
              background: 'transparent',
              color: 'var(--zm-text-stronger)',
              fontSize: 20,
              fontWeight: 700,
              outline: 'none',
            }}
          />
          <textarea
            value={selected.content}
            onChange={(e) =>
              setNotes((prev) =>
                prev.map((n) => (n.id === selected.id ? { ...n, content: e.target.value } : n))
              )
            }
            style={{
              flex: 1,
              border: '1px solid var(--zm-border-subtle-neutral)',
              borderRadius: 10,
              padding: 16,
              background: 'var(--zm-surface-card)',
              color: 'var(--zm-text-stronger)',
              fontSize: 14,
              lineHeight: 1.6,
              resize: 'none',
            }}
          />
        </div>
      )}
    </div>
  );
};

export const TasksView: React.FC = () => {
  const { tasks, setTasks, me } = useZoom();
  const [newTitle, setNewTitle] = useState('');

  return (
    <div className="zm-scroll" style={{ flex: 1, padding: 26, background: 'var(--zm-bg-default)' }}>
      <div style={{ maxWidth: 760, margin: '0 auto' }}>
        <h2 style={{ margin: '0 0 16px', fontSize: 20 }}>Tasks</h2>
        <div style={{ display: 'flex', gap: 8, marginBottom: 18 }}>
          <input
            className="zm-input"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="Add a new task..."
            onKeyDown={(e) => {
              if (e.key === 'Enter' && newTitle.trim()) {
                setTasks((prev) => [
                  {
                    id: `task-${Date.now()}`,
                    title: newTitle.trim(),
                    completed: false,
                    dueDate: 'Today',
                    priority: 'medium',
                    assignee: me.name,
                  },
                  ...prev,
                ]);
                setNewTitle('');
              }
            }}
          />
          <button
            type="button"
            className="zm-btn-primary"
            onClick={() => {
              if (!newTitle.trim()) return;
              setTasks((prev) => [
                {
                  id: `task-${Date.now()}`,
                  title: newTitle.trim(),
                  completed: false,
                  dueDate: 'Today',
                  priority: 'medium',
                  assignee: me.name,
                },
                ...prev,
              ]);
              setNewTitle('');
            }}
          >
            <Plus size={14} />
            <span>Add Task</span>
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {tasks.map((t) => (
            <div
              key={t.id}
              style={{
                padding: '12px 14px',
                borderRadius: 10,
                border: '1px solid var(--zm-border-subtle-neutral)',
                background: 'var(--zm-surface-card)',
                display: 'flex',
                alignItems: 'center',
                gap: 12,
              }}
            >
              <button
                type="button"
                onClick={() =>
                  setTasks((prev) =>
                    prev.map((x) => (x.id === t.id ? { ...x, completed: !x.completed } : x))
                  )
                }
                style={{ border: 'none', background: 'transparent', color: t.completed ? '#268543' : 'var(--zm-text-neutral)' }}
              >
                {t.completed ? <CheckCircle2 size={18} /> : <Circle size={18} />}
              </button>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 13.5, fontWeight: 500, textDecoration: t.completed ? 'line-through' : 'none', opacity: t.completed ? 0.6 : 1 }}>
                  {t.title}
                </div>
                <div style={{ fontSize: 11.5, color: 'var(--zm-text-neutral)' }}>
                  Due: {t.dueDate} · Assignee: {t.assignee}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setTasks((prev) => prev.filter((x) => x.id !== t.id))}
                style={{ border: 'none', background: 'transparent', color: 'var(--zm-text-neutral)' }}
              >
                <Trash2 size={15} />
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const AppsView: React.FC = () => {
  const { openStudioForParticipant, setActiveHubTab, inMeeting, setActiveModal, setActiveWindowTab, startNewMeeting } = useZoom();
  const apps = [
    {
      name: 'Custom People Studio',
      desc: 'Insert unlimited On-Cam (video, photo, webcam, procedural) & Off-Cam participants.',
      icon: <Users size={22} color="#0E72ED" />,
      action: () => openStudioForParticipant(null),
      cta: 'Open Studio',
    },
    {
      name: 'Zoom Whiteboard',
      desc: 'Visual collaboration canvas with sticky notes, shapes, and live meeting share.',
      icon: <PenTool size={22} color="#9053C2" />,
      action: () => setActiveHubTab('whiteboards'),
      cta: 'Open',
    },
    {
      name: 'Polls & Quizzes',
      desc: 'Create live polls, simulate attendee votes, and share animated charts.',
      icon: <BarChart3 size={22} color="#268543" />,
      action: () => {
        if (!inMeeting) startNewMeeting({ topic: 'Polls Session' });
        setActiveWindowTab('meeting');
        setActiveModal('polls');
      },
      cta: 'Launch',
    },
    {
      name: 'Breakout Rooms',
      desc: 'Split participants across rooms, broadcast messages, and hop between rooms.',
      icon: <Layers size={22} color="#FF5F0F" />,
      action: () => {
        if (!inMeeting) startNewMeeting({ topic: 'Breakout Session' });
        setActiveWindowTab('meeting');
        setActiveModal('breakout');
      },
      cta: 'Manage',
    },
    {
      name: 'Meeting Timer',
      desc: 'In-meeting countdown timer available inside the Apps side panel.',
      icon: <Timer size={22} color="#007C7C" />,
      action: () => {
        if (!inMeeting) startNewMeeting({ topic: 'Timed Session' });
        setActiveWindowTab('meeting');
      },
      cta: 'Open',
    },
  ];

  return (
    <div className="zm-scroll" style={{ flex: 1, padding: 26, background: 'var(--zm-bg-default)' }}>
      <div style={{ maxWidth: 920, margin: '0 auto' }}>
        <h2 style={{ margin: '0 0 18px', fontSize: 20 }}>Zoom Apps</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 14 }}>
          {apps.map((app) => (
            <div
              key={app.name}
              style={{
                padding: 16,
                borderRadius: 12,
                border: '1px solid var(--zm-border-subtle-neutral)',
                background: 'var(--zm-surface-card)',
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ width: 40, height: 40, borderRadius: 10, background: 'var(--zm-fill-subtler-neutral)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>
                  {app.icon}
                </div>
                <strong style={{ fontSize: 14.5 }}>{app.name}</strong>
              </div>
              <p style={{ margin: 0, fontSize: 12.5, color: 'var(--zm-text-neutral)', flex: 1 }}>
                {app.desc}
              </p>
              <button type="button" className="zm-btn-primary" style={{ height: 30 }} onClick={app.action}>
                {app.cta}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
