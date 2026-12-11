import React, { useRef, useState } from 'react';
import { Film, Play, Square, Video } from 'lucide-react';
import { useZoom } from '../../store/ZoomContext';

export const ClipsView: React.FC = () => {
  const { clips, setClips, showToast } = useZoom();
  const [recording, setRecording] = useState(false);
  const [playingUrl, setPlayingUrl] = useState<string | null>(null);
  const recRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  const startClipRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
      const rec = new MediaRecorder(stream);
      chunksRef.current = [];
      rec.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      rec.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: 'video/webm' });
        const url = URL.createObjectURL(blob);
        setClips((prev) => [
          {
            id: `clip-${Date.now()}`,
            title: `Screen Clip ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
            durationSec: 12,
            createdAt: Date.now(),
            views: 1,
            videoUrl: url,
            thumbnailColor: '#0E72ED',
          },
          ...prev,
        ]);
        setRecording(false);
        showToast('Clip saved to library');
      };
      recRef.current = rec;
      rec.start();
      setRecording(true);
    } catch {
      showToast('Screen capture cancelled');
    }
  };

  return (
    <div className="zm-scroll" style={{ flex: 1, padding: 24, background: 'var(--zm-bg-default)' }}>
      <div style={{ maxWidth: 960, margin: '0 auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 20 }}>Zoom Clips</h2>
            <p style={{ margin: '4px 0 0', fontSize: 13, color: 'var(--zm-text-neutral)' }}>
              Record and share async video updates with your team
            </p>
          </div>
          {recording ? (
            <button
              type="button"
              className="zm-btn-danger"
              onClick={() => recRef.current?.stop()}
            >
              <Square size={14} />
              <span>Stop Recording Clip</span>
            </button>
          ) : (
            <button type="button" className="zm-btn-primary" onClick={startClipRecording}>
              <Video size={15} />
              <span>Record Clip</span>
            </button>
          )}
        </div>

        {playingUrl && (
          <div style={{ marginBottom: 20, borderRadius: 12, overflow: 'hidden', background: '#000' }}>
            <video src={playingUrl} controls autoPlay style={{ width: '100%', maxHeight: 360 }} />
          </div>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 16 }}>
          {clips.map((c) => (
            <div
              key={c.id}
              style={{
                borderRadius: 12,
                overflow: 'hidden',
                border: '1px solid var(--zm-border-subtle-neutral)',
                background: 'var(--zm-surface-card)',
              }}
            >
              <div
                style={{
                  height: 140,
                  background: `linear-gradient(135deg, ${c.thumbnailColor}, #061340)`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  position: 'relative',
                  color: '#fff',
                }}
              >
                <Film size={32} style={{ opacity: 0.55 }} />
                <button
                  type="button"
                  onClick={() => {
                    if (c.videoUrl) setPlayingUrl(c.videoUrl);
                    else showToast(`Playing preview: ${c.title}`);
                  }}
                  style={{
                    position: 'absolute',
                    width: 44,
                    height: 44,
                    borderRadius: '50%',
                    border: 'none',
                    background: 'rgba(14,114,237,0.9)',
                    color: '#fff',
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Play size={18} />
                </button>
                <span
                  style={{
                    position: 'absolute',
                    right: 8,
                    bottom: 8,
                    padding: '2px 6px',
                    borderRadius: 4,
                    background: 'rgba(0,0,0,0.65)',
                    fontSize: 11,
                  }}
                >
                  0:{String(c.durationSec).padStart(2, '0')}
                </span>
              </div>
              <div style={{ padding: 12 }}>
                <div style={{ fontWeight: 600, fontSize: 13.5 }}>{c.title}</div>
                <div style={{ fontSize: 11.5, color: 'var(--zm-text-neutral)', marginTop: 4 }}>
                  {c.views} views
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
