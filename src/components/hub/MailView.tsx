import React, { useState } from 'react';
import { Inbox, PenSquare, Send, Star, Trash2 } from 'lucide-react';
import { useZoom } from '../../store/ZoomContext';
import { ZoomAvatar } from '../common/ZoomAvatar';
import { ZoomDialog } from '../common/ZoomDialog';

export const MailView: React.FC = () => {
  const { mails, setMails, me, showToast } = useZoom();
  const [folder, setFolder] = useState<'inbox' | 'sent' | 'starred' | 'trash'>('inbox');
  const [selectedId, setSelectedId] = useState<string>(mails[0]?.id || '');
  const [composeOpen, setComposeOpen] = useState(false);
  const [to, setTo] = useState('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');

  const list = mails.filter((m) =>
    folder === 'starred' ? m.starred && m.folder !== 'trash' : m.folder === folder
  );
  const selected = mails.find((m) => m.id === selectedId) || list[0];

  const selectMail = (id: string) => {
    setSelectedId(id);
    setMails((prev) => prev.map((m) => (m.id === id ? { ...m, unread: false } : m)));
  };

  const handleSendMail = (e: React.FormEvent) => {
    e.preventDefault();
    if (!to.trim() || !subject.trim()) return;
    const item = {
      id: `mail-${Date.now()}`,
      folder: 'sent' as const,
      fromName: me.name,
      fromEmail: me.email || 'host@zoomworkplace.local',
      toEmail: to.trim(),
      subject: subject.trim(),
      preview: body.slice(0, 80),
      body,
      timestamp: Date.now(),
      unread: false,
      starred: false,
      avatarColor: me.avatarColor,
    };
    setMails((prev) => [item, ...prev]);
    setComposeOpen(false);
    setTo('');
    setSubject('');
    setBody('');
    showToast('Email sent');
  };

  return (
    <div style={{ flex: 1, display: 'flex', minHeight: 0, background: 'var(--zm-bg-default)' }}>
      {/* Folders */}
      <aside
        style={{
          width: 200,
          borderRight: '1px solid var(--zm-border-subtle-neutral)',
          background: 'var(--zm-bg-neutral)',
          padding: 12,
          display: 'flex',
          flexDirection: 'column',
          gap: 6,
        }}
      >
        <button
          type="button"
          className="zm-btn-primary"
          style={{ width: '100%', marginBottom: 8 }}
          onClick={() => setComposeOpen(true)}
        >
          <PenSquare size={14} />
          <span>Compose</span>
        </button>
        {(
          [
            ['inbox', 'Inbox', <Inbox size={15} key="i" />],
            ['starred', 'Starred', <Star size={15} key="s" />],
            ['sent', 'Sent', <Send size={15} key="se" />],
            ['trash', 'Trash', <Trash2 size={15} key="t" />],
          ] as const
        ).map(([id, label, icon]) => (
          <button
            key={id}
            type="button"
            onClick={() => setFolder(id)}
            style={{
              border: 'none',
              borderRadius: 8,
              padding: '8px 10px',
              background: folder === id ? 'var(--zm-fill-subtler-primary)' : 'transparent',
              color: folder === id ? 'var(--zm-text-primary)' : 'var(--zm-text-stronger)',
              display: 'flex',
              alignItems: 'center',
              gap: 9,
              fontSize: 13,
              fontWeight: folder === id ? 600 : 500,
              textAlign: 'left',
            }}
          >
            {icon}
            <span>{label}</span>
          </button>
        ))}
      </aside>

      {/* Message List */}
      <div
        className="zm-scroll"
        style={{
          width: 310,
          borderRight: '1px solid var(--zm-border-subtle-neutral)',
        }}
      >
        {list.length === 0 && (
          <div style={{ padding: 24, fontSize: 13, color: 'var(--zm-text-neutral)' }}>
            No messages in {folder}.
          </div>
        )}
        {list.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => selectMail(m.id)}
            style={{
              width: '100%',
              border: 'none',
              borderBottom: '1px solid var(--zm-border-subtle-neutral)',
              padding: '12px 14px',
              background:
                selected?.id === m.id ? 'var(--zm-fill-subtler-primary)' : 'transparent',
              color: 'var(--zm-text-stronger)',
              textAlign: 'left',
              display: 'flex',
              flexDirection: 'column',
              gap: 4,
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontWeight: m.unread ? 700 : 500, fontSize: 13 }}>
                {m.fromName}
              </span>
              {m.unread && (
                <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#0E72ED' }} />
              )}
            </div>
            <div style={{ fontWeight: m.unread ? 600 : 500, fontSize: 12.5 }}>{m.subject}</div>
            <div
              style={{
                fontSize: 11.5,
                color: 'var(--zm-text-neutral)',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
              }}
            >
              {m.preview}
            </div>
          </button>
        ))}
      </div>

      {/* Reader Pane */}
      <div className="zm-scroll" style={{ flex: 1, padding: 24 }}>
        {selected ? (
          <div style={{ maxWidth: 680 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
              <h2 style={{ margin: 0, fontSize: 20 }}>{selected.subject}</h2>
              <div style={{ display: 'flex', gap: 6 }}>
                <button
                  type="button"
                  className="zm-btn-secondary"
                  style={{ height: 30, padding: '0 10px' }}
                  onClick={() =>
                    setMails((prev) =>
                      prev.map((x) => (x.id === selected.id ? { ...x, starred: !x.starred } : x))
                    )
                  }
                >
                  <Star size={14} fill={selected.starred ? '#F59E0B' : 'none'} color={selected.starred ? '#F59E0B' : 'currentColor'} />
                </button>
                <button
                  type="button"
                  className="zm-btn-secondary"
                  style={{ height: 30, padding: '0 10px' }}
                  onClick={() =>
                    setMails((prev) =>
                      prev.map((x) => (x.id === selected.id ? { ...x, folder: 'trash' } : x))
                    )
                  }
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, margin: '16px 0 20px' }}>
              <ZoomAvatar name={selected.fromName} color={selected.avatarColor} size={36} />
              <div>
                <div style={{ fontWeight: 600, fontSize: 13.5 }}>{selected.fromName}</div>
                <div style={{ fontSize: 12, color: 'var(--zm-text-neutral)' }}>
                  {selected.fromEmail} → {selected.toEmail}
                </div>
              </div>
            </div>
            <div style={{ whiteSpace: 'pre-wrap', fontSize: 14, lineHeight: 1.6 }}>
              {selected.body}
            </div>
          </div>
        ) : (
          <div style={{ color: 'var(--zm-text-neutral)', fontSize: 13.5 }}>Select an email to read.</div>
        )}
      </div>

      <ZoomDialog open={composeOpen} onClose={() => setComposeOpen(false)} titleId="mail-compose-title" width={480}>
        <form onSubmit={handleSendMail} style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h2 id="mail-compose-title" style={{ margin: 0, fontSize: 17 }}>New Email</h2>
          <input className="zm-input" placeholder="To (email)" value={to} onChange={(e) => setTo(e.target.value)} required />
          <input className="zm-input" placeholder="Subject" value={subject} onChange={(e) => setSubject(e.target.value)} required />
          <textarea
            rows={6}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            placeholder="Write your message..."
            style={{
              width: '100%',
              padding: 10,
              borderRadius: 8,
              border: '1px solid var(--zm-input-border)',
              background: 'var(--zm-bg-default)',
              color: 'var(--zm-text-stronger)',
              fontSize: 13,
            }}
          />
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <button type="button" className="zm-btn-secondary" onClick={() => setComposeOpen(false)}>Cancel</button>
            <button type="submit" className="zm-btn-primary">Send Email</button>
          </div>
        </form>
      </ZoomDialog>
    </div>
  );
};
