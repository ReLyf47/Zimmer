import React, { useState } from 'react';
import { FileText, Plus, Share2, Trash2 } from 'lucide-react';
import { useZoom } from '../../store/ZoomContext';

export const DocsView: React.FC = () => {
  const { docs, setDocs, me, inMeeting, setActiveWindowTab, setSidePanel, showToast } = useZoom();
  const [selectedId, setSelectedId] = useState(docs[0]?.id || '');
  const selected = docs.find((d) => d.id === selectedId) || docs[0];

  const createDoc = () => {
    const newDoc = {
      id: `doc-${Date.now()}`,
      title: 'Untitled Zoom Doc',
      author: me.name,
      updatedAt: Date.now(),
      content: '# Untitled Zoom Doc\n\nStart collaborating here...',
    };
    setDocs((prev) => [newDoc, ...prev]);
    setSelectedId(newDoc.id);
  };

  return (
    <div style={{ flex: 1, display: 'flex', minHeight: 0, background: 'var(--zm-bg-default)' }}>
      <aside
        style={{
          width: 260,
          borderRight: '1px solid var(--zm-border-subtle-neutral)',
          background: 'var(--zm-bg-neutral)',
          padding: 12,
          display: 'flex',
          flexDirection: 'column',
          gap: 8,
        }}
      >
        <button type="button" className="zm-btn-primary" onClick={createDoc}>
          <Plus size={14} />
          <span>New Doc</span>
        </button>
        <div className="zm-scroll" style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4 }}>
          {docs.map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() => setSelectedId(d.id)}
              style={{
                border: 'none',
                borderRadius: 8,
                padding: '9px 10px',
                background: selected?.id === d.id ? 'var(--zm-fill-subtler-primary)' : 'transparent',
                color: 'var(--zm-text-stronger)',
                textAlign: 'left',
                display: 'flex',
                alignItems: 'center',
                gap: 8,
              }}
            >
              <FileText size={15} color="#0E72ED" />
              <div style={{ minWidth: 0, flex: 1 }}>
                <div style={{ fontSize: 13, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {d.title}
                </div>
                <div style={{ fontSize: 11, color: 'var(--zm-text-neutral)' }}>{d.author}</div>
              </div>
            </button>
          ))}
        </div>
      </aside>

      {selected ? (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', padding: '18px 28px', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <input
              value={selected.title}
              onChange={(e) =>
                setDocs((prev) =>
                  prev.map((d) =>
                    d.id === selected.id ? { ...d, title: e.target.value, updatedAt: Date.now() } : d
                  )
                )
              }
              style={{
                flex: 1,
                border: 'none',
                background: 'transparent',
                color: 'var(--zm-text-stronger)',
                fontSize: 22,
                fontWeight: 700,
                outline: 'none',
              }}
            />
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                type="button"
                className="zm-btn-secondary"
                onClick={() => {
                  if (inMeeting) {
                    setSidePanel('docs');
                    setActiveWindowTab('meeting');
                  } else {
                    showToast('Start or join a meeting to share this Doc live');
                  }
                }}
              >
                <Share2 size={14} />
                <span>Share in Meeting</span>
              </button>
              <button
                type="button"
                className="zm-btn-secondary"
                onClick={() => {
                  setDocs((prev) => prev.filter((d) => d.id !== selected.id));
                }}
              >
                <Trash2 size={14} />
              </button>
            </div>
          </div>

          <textarea
            className="zm-scroll"
            value={selected.content}
            onChange={(e) =>
              setDocs((prev) =>
                prev.map((d) =>
                  d.id === selected.id ? { ...d, content: e.target.value, updatedAt: Date.now() } : d
                )
              )
            }
            style={{
              flex: 1,
              width: '100%',
              border: '1px solid var(--zm-border-subtle-neutral)',
              borderRadius: 12,
              padding: 18,
              background: 'var(--zm-surface-card)',
              color: 'var(--zm-text-stronger)',
              fontSize: 14,
              lineHeight: 1.65,
              resize: 'none',
            }}
          />
        </div>
      ) : (
        <div style={{ flex: 1, padding: 28, color: 'var(--zm-text-neutral)' }}>Create a Zoom Doc to begin.</div>
      )}
    </div>
  );
};
