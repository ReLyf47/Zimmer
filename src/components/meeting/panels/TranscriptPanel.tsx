import React, { useState } from 'react';
import { Download, Plus, X } from 'lucide-react';
import { useZoom } from '../../../store/ZoomContext';
import { ZoomAvatar } from '../../common/ZoomAvatar';

export const TranscriptPanel: React.FC = () => {
  const { captions, addCaptionLine, participants, me, setSidePanel } = useZoom();
  const [speakerId, setSpeakerId] = useState(me.id);
  const [line, setLine] = useState('');

  const exportTxt = () => {
    const content = captions
      .map((c) => `[${new Date(c.timestamp).toLocaleTimeString()}] ${c.speakerName}: ${c.text}`)
      .join('\n');
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'meeting_transcript.txt';
    a.click();
    URL.revokeObjectURL(url);
  };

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
        <strong style={{ fontSize: 14 }}>Full Transcript</strong>
        <div style={{ display: 'flex', gap: 4 }}>
          <button type="button" onClick={exportTxt} style={{ border: 'none', background: 'transparent', color: 'var(--zm-text-neutral)', padding: 4 }}>
            <Download size={15} />
          </button>
          <button type="button" onClick={() => setSidePanel(null)} style={{ border: 'none', background: 'transparent', color: 'var(--zm-text-neutral)', padding: 4 }}>
            <X size={16} />
          </button>
        </div>
      </div>

      <div className="zm-scroll" style={{ flex: 1, padding: 12, display: 'flex', flexDirection: 'column', gap: 10 }}>
        {captions.length === 0 && (
          <div style={{ fontSize: 12.5, color: 'var(--zm-text-neutral)' }}>
            No transcript lines yet. Add a spoken line below or enable Auto Captions in Settings.
          </div>
        )}
        {captions.map((c) => (
          <div key={c.id} style={{ display: 'flex', gap: 8 }}>
            <ZoomAvatar name={c.speakerName} color={c.speakerColor} size={24} />
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 11, color: 'var(--zm-text-neutral)' }}>
                <strong style={{ color: 'var(--zm-text-stronger)' }}>{c.speakerName}</strong>{' '}
                {new Date(c.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
              </div>
              <div style={{ fontSize: 12.5, marginTop: 2 }}>{c.text}</div>
            </div>
          </div>
        ))}
      </div>

      <div style={{ padding: 10, borderTop: '1px solid var(--zm-border-subtle-neutral)', display: 'flex', flexDirection: 'column', gap: 6 }}>
        <select
          className="zm-input"
          style={{ height: 28, fontSize: 12 }}
          value={speakerId}
          onChange={(e) => setSpeakerId(e.target.value)}
        >
          {participants.filter((p) => !p.inWaitingRoom).map((p) => (
            <option key={p.id} value={p.id}>
              Speak as: {p.name}
            </option>
          ))}
        </select>
        <div style={{ display: 'flex', gap: 6 }}>
          <input
            className="zm-input"
            placeholder="Inject transcript / caption line..."
            value={line}
            onChange={(e) => setLine(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && line.trim()) {
                addCaptionLine(speakerId, line);
                setLine('');
              }
            }}
          />
          <button
            type="button"
            className="zm-btn-primary"
            style={{ padding: '0 10px' }}
            onClick={() => {
              if (!line.trim()) return;
              addCaptionLine(speakerId, line);
              setLine('');
            }}
          >
            <Plus size={14} />
          </button>
        </div>
      </div>
    </div>
  );
};
