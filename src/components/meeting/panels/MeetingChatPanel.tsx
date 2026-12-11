import React, { useEffect, useRef, useState } from 'react';
import { Download, Paperclip, Reply, Send, Smile, X } from 'lucide-react';
import { useZoom } from '../../../store/ZoomContext';
import { ZoomAvatar } from '../../common/ZoomAvatar';

export const MeetingChatPanel: React.FC<{ initialSenderId?: string | null }> = ({
  initialSenderId,
}) => {
  const {
    participants,
    me,
    meetingChat,
    sendMeetingChat,
    reactToChatMessage,
    setSidePanel,
    showToast,
  } = useZoom();

  const [senderId, setSenderId] = useState<string>(initialSenderId || me.id);
  const [recipientId, setRecipientId] = useState<string>('everyone');
  const [text, setText] = useState('');
  const [replyToId, setReplyToId] = useState<string | undefined>(undefined);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (initialSenderId) setSenderId(initialSenderId);
  }, [initialSenderId]);

  const activeList = participants.filter((p) => !p.inWaitingRoom);

  const handleSend = () => {
    if (!text.trim()) return;
    sendMeetingChat({
      senderId,
      recipientId,
      text: text.trim(),
      replyToId,
    });
    setText('');
    setReplyToId(undefined);
  };

  const exportChat = () => {
    const body = meetingChat
      .map(
        (m) =>
          `${new Date(m.timestamp).toLocaleTimeString()} From ${m.senderName} to ${m.recipientName}: ${m.text}`
      )
      .join('\n');
    const blob = new Blob([body], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'meeting_saved_chat.txt';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Saved chat transcript');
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
        <strong style={{ fontSize: 14 }}>Meeting Chat</strong>
        <div style={{ display: 'flex', gap: 4 }}>
          <button
            type="button"
            title="Save Chat"
            onClick={exportChat}
            style={{ border: 'none', background: 'transparent', color: 'var(--zm-text-neutral)', padding: 4 }}
          >
            <Download size={15} />
          </button>
          <button
            type="button"
            aria-label="Close chat panel"
            onClick={() => setSidePanel(null)}
            style={{ border: 'none', background: 'transparent', color: 'var(--zm-text-neutral)', padding: 4 }}
          >
            <X size={16} />
          </button>
        </div>
      </div>

      {/* Messages */}
      <div className="zm-scroll" style={{ flex: 1, padding: 12, display: 'flex', flexDirection: 'column', gap: 12 }}>
        {meetingChat.map((m) => (
          <div key={m.id} style={{ display: 'flex', gap: 8, alignItems: 'flex-start' }}>
            <ZoomAvatar
              name={m.senderName}
              avatarUrl={m.senderAvatarUrl}
              color={m.senderAvatarColor}
              size={28}
            />
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 11.5, color: 'var(--zm-text-neutral)' }}>
                <strong style={{ color: 'var(--zm-text-stronger)' }}>{m.senderName}</strong>{' '}
                to{' '}
                <span style={{ color: m.recipientId === 'everyone' ? 'var(--zm-text-primary)' : '#E8173D' }}>
                  {m.recipientName}
                </span>{' '}
                · {new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </div>
              {m.replyToPreview && (
                <div
                  style={{
                    fontSize: 11,
                    padding: '3px 7px',
                    marginTop: 3,
                    borderLeft: '2px solid #0E72ED',
                    background: 'var(--zm-fill-subtler-neutral)',
                    color: 'var(--zm-text-neutral)',
                    borderRadius: 4,
                  }}
                >
                  {m.replyToPreview}
                </div>
              )}
              <div
                style={{
                  marginTop: 3,
                  padding: '7px 10px',
                  borderRadius: 8,
                  background: 'var(--zm-fill-subtler-neutral)',
                  fontSize: 13,
                  lineHeight: 1.4,
                }}
              >
                {m.text}
                {m.attachmentName && (
                  <div style={{ marginTop: 4, fontSize: 11.5, color: 'var(--zm-text-primary)', fontWeight: 600 }}>
                    📎 {m.attachmentName} ({m.attachmentSize})
                  </div>
                )}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 4 }}>
                {Object.entries(m.reactions).map(([em, users]) => (
                  <button
                    key={em}
                    type="button"
                    onClick={() => reactToChatMessage(m.id, em, me.id)}
                    style={{
                      border: '1px solid var(--zm-border-subtle-neutral)',
                      borderRadius: 999,
                      padding: '1px 6px',
                      background: 'var(--zm-bg-default)',
                      fontSize: 11,
                    }}
                  >
                    {em} {users.length}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => reactToChatMessage(m.id, '👍', me.id)}
                  style={{ border: 'none', background: 'transparent', color: 'var(--zm-text-neutral)', fontSize: 11, padding: '0 3px' }}
                >
                  <Smile size={12} />
                </button>
                <button
                  type="button"
                  onClick={() => setReplyToId(m.id)}
                  style={{ border: 'none', background: 'transparent', color: 'var(--zm-text-neutral)', fontSize: 11, padding: '0 3px' }}
                >
                  <Reply size={12} />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Composer with "Send as" + "To" */}
      <div style={{ padding: 10, borderTop: '1px solid var(--zm-border-subtle-neutral)', display: 'flex', flexDirection: 'column', gap: 6 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, fontSize: 11.5 }}>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <span style={{ color: 'var(--zm-text-neutral)' }}>Send as:</span>
            <select
              className="zm-input"
              style={{ height: 26, fontSize: 11.5 }}
              value={senderId}
              onChange={(e) => setSenderId(e.target.value)}
            >
              {activeList
                .filter((p) => !p.isRemote)
                .map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
          <label style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
            <span style={{ color: 'var(--zm-text-neutral)' }}>To:</span>
            <select
              className="zm-input"
              style={{ height: 26, fontSize: 11.5 }}
              value={recipientId}
              onChange={(e) => setRecipientId(e.target.value)}
            >
              <option value="everyone">Everyone</option>
              {activeList
                .filter((p) => p.id !== senderId)
                .map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} (DM)
                  </option>
                ))}
            </select>
          </label>
        </div>

        {replyToId && (
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: 'var(--zm-text-primary)', padding: '2px 4px' }}>
            <span>Replying to message...</span>
            <button type="button" onClick={() => setReplyToId(undefined)} style={{ border: 'none', background: 'transparent', color: 'inherit' }}>
              Cancel
            </button>
          </div>
        )}

        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
          <input
            ref={fileRef}
            type="file"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              sendMeetingChat({
                senderId,
                recipientId,
                text: `Shared a file`,
                attachmentName: f.name,
                attachmentSize: `${Math.max(1, Math.round(f.size / 1024))} KB`,
              });
              e.target.value = '';
            }}
          />
          <button
            type="button"
            className="zm-btn-secondary"
            style={{ height: 32, padding: '0 8px' }}
            onClick={() => fileRef.current?.click()}
            title="Share file"
          >
            <Paperclip size={14} />
          </button>
          <input
            className="zm-input"
            style={{ height: 32 }}
            placeholder="Type message here..."
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleSend();
            }}
          />
          <button
            type="button"
            className="zm-btn-primary"
            style={{ height: 32, padding: '0 10px' }}
            disabled={!text.trim()}
            onClick={handleSend}
          >
            <Send size={14} />
          </button>
        </div>
      </div>
    </div>
  );
};
