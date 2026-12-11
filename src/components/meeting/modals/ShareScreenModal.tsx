import React, { useRef, useState } from 'react';
import { Image, Monitor, PenTool, Video, X } from 'lucide-react';
import { useZoom } from '../../../store/ZoomContext';
import { ZoomDialog } from '../../common/ZoomDialog';

export const ShareScreenModal: React.FC = () => {
  const {
    activeModal,
    setActiveModal,
    participants,
    startLocalScreenShare,
    startWhiteboardShare,
    startCustomMediaShare,
  } = useZoom();

  const [sharerId, setSharerId] = useState('me');
  const fileRef = useRef<HTMLInputElement>(null);

  const sharer = participants.find((p) => p.id === sharerId) || participants[0];

  return (
    <ZoomDialog
      open={activeModal === 'share'}
      onClose={() => setActiveModal(null)}
      titleId="share-screen-title"
      width={600}
    >
      <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2 id="share-screen-title" style={{ margin: 0, fontSize: 18 }}>
            Select a window or content to share
          </h2>
          <button
            type="button"
            onClick={() => setActiveModal(null)}
            style={{ border: 'none', background: 'transparent', color: 'var(--zm-text-neutral)' }}
          >
            <X size={18} />
          </button>
        </div>

        <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 12.5 }}>
          <span style={{ color: 'var(--zm-text-neutral)' }}>Share as participant:</span>
          <select
            className="zm-input"
            style={{ width: 230, height: 30 }}
            value={sharerId}
            onChange={(e) => setSharerId(e.target.value)}
          >
            {participants.filter((p) => !p.inWaitingRoom).map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </label>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
          <button
            type="button"
            onClick={startLocalScreenShare}
            style={{
              padding: 18,
              borderRadius: 12,
              border: '2px solid #0E72ED',
              background: 'var(--zm-fill-subtler-primary)',
              color: 'var(--zm-text-stronger)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 10,
            }}
          >
            <Monitor size={30} color="#0E72ED" />
            <strong style={{ fontSize: 13 }}>Screen / Window</strong>
            <span style={{ fontSize: 11, color: 'var(--zm-text-neutral)' }}>Live browser capture</span>
          </button>

          <button
            type="button"
            onClick={startWhiteboardShare}
            style={{
              padding: 18,
              borderRadius: 12,
              border: '1px solid var(--zm-border-subtle-neutral)',
              background: 'var(--zm-fill-subtler-neutral)',
              color: 'var(--zm-text-stronger)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 10,
            }}
          >
            <PenTool size={30} color="#9053C2" />
            <strong style={{ fontSize: 13 }}>Whiteboard</strong>
            <span style={{ fontSize: 11, color: 'var(--zm-text-neutral)' }}>Collaborative canvas</span>
          </button>

          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            style={{
              padding: 18,
              borderRadius: 12,
              border: '1px solid var(--zm-border-subtle-neutral)',
              background: 'var(--zm-fill-subtler-neutral)',
              color: 'var(--zm-text-stronger)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 10,
            }}
          >
            <div style={{ display: 'flex', gap: 4 }}>
              <Image size={24} color="#268543" />
              <Video size={24} color="#FF5F0F" />
            </div>
            <strong style={{ fontSize: 13 }}>Custom File / Slides</strong>
            <span style={{ fontSize: 11, color: 'var(--zm-text-neutral)' }}>Upload image(s) or video</span>
          </button>
        </div>

        <input
          ref={fileRef}
          type="file"
          multiple
          accept="image/*,video/*"
          hidden
          onChange={(e) => {
            const files = Array.from(e.target.files || []);
            if (files.length === 0) return;
            if (files.length > 1 && files.every((f) => f.type.startsWith('image/'))) {
              const urls = files.map((f) => URL.createObjectURL(f));
              startCustomMediaShare('slides', `${files.length} Slides`, urls, sharer);
            } else {
              const f = files[0];
              const url = URL.createObjectURL(f);
              const mode = f.type.startsWith('video/') ? 'video' : 'image';
              startCustomMediaShare(mode, f.name, url, sharer);
            }
            e.target.value = '';
          }}
        />
      </div>
    </ZoomDialog>
  );
};
