import React, { useState } from 'react';
import { Code, Hash, Send, Smile, Star, Video } from 'lucide-react';
import { useZoom } from '../../store/ZoomContext';
import { ZoomAvatar } from '../common/ZoomAvatar';
import { ZoomIcon } from '../common/ZoomIcon';

export const TeamChatView: React.FC = () => {
  const {
    channels,
    activeChannelId,
    setActiveChannelId,
    sendTeamChatMessage,
    startNewMeeting,
    resolvedDark,
  } = useZoom();

  const [filter, setFilter] = useState<'all' | 'starred' | 'dms' | 'channels'>('all');
  const [draft, setDraft] = useState('');
  const [codeMode, setCodeMode] = useState(false);

  const filtered = channels.filter((c) => {
    if (filter === 'starred') return c.starred;
    if (filter === 'dms') return c.type === 'dm';
    if (filter === 'channels') return c.type === 'channel';
    return true;
  });

  const activeChannel =
    channels.find((c) => c.id === activeChannelId) || channels[0];

  const handleSend = () => {
    if (!draft.trim() || !activeChannel) return;
    sendTeamChatMessage(activeChannel.id, draft.trim(), codeMode);
    setDraft('');
    setCodeMode(false);
  };

  return (
    <div style={{ flex: 1, display: 'flex', minHeight: 0, background: 'var(--zm-bg-default)' }}>
      {/* Left Sidebar (/images/NewPTUI/chat/LeftSidebarTabIcon/) */}
      <aside
        style={{
          width: 260,
          borderRight: '1px solid var(--zm-border-subtle-neutral)',
          background: 'var(--zm-bg-neutral)',
          display: 'flex',
          flexDirection: 'column',
        }}
      >
        <div style={{ padding: '12px 12px 8px', display: 'flex', gap: 4 }}>
          {(
            [
              ['all', 'All', 'sidebar_all'],
              ['starred', 'Starred', 'sidebar_starred'],
              ['dms', 'DMs', 'sidebar_dms'],
              ['channels', 'Channels', 'sidebar_channels'],
            ] as const
          ).map(([id, label, iconBase]) => (
            <button
              key={id}
              type="button"
              onClick={() => setFilter(id)}
              style={{
                flex: 1,
                border: 'none',
                borderRadius: 7,
                padding: '6px 4px',
                background: filter === id ? 'var(--zm-fill-subtler-primary)' : 'transparent',
                color: filter === id ? 'var(--zm-text-primary)' : 'var(--zm-text-strong)',
                fontSize: 11,
                fontWeight: 600,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 3,
              }}
            >
              <ZoomIcon
                src={`/zoom-assets/chat/${iconBase}_${filter === id ? 'active' : 'normal'}${resolvedDark ? '_dark' : ''}.svg`}
                size={15}
              />
              <span>{label}</span>
            </button>
          ))}
        </div>

        <div className="zm-scroll" style={{ flex: 1, padding: '6px 8px' }}>
          {filtered.map((ch) => {
            const active = ch.id === activeChannel?.id;
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => setActiveChannelId(ch.id)}
                style={{
                  width: '100%',
                  border: 'none',
                  borderRadius: 8,
                  padding: '8px 10px',
                  marginBottom: 2,
                  background: active ? 'var(--zm-fill-subtler-primary)' : 'transparent',
                  color: 'var(--zm-text-stronger)',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 9,
                  textAlign: 'left',
                }}
              >
                {ch.type === 'channel' ? (
                  <div
                    style={{
                      width: 28,
                      height: 28,
                      borderRadius: 8,
                      background: 'var(--zm-fill-subtle-neutral)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    <Hash size={14} />
                  </div>
                ) : (
                  <ZoomAvatar name={ch.name} color="#9053C2" size={28} status="available" showStatus />
                )}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 13, fontWeight: active ? 600 : 500, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {ch.name}
                  </div>
                  <div style={{ fontSize: 11, color: 'var(--zm-text-neutral)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {ch.messages[ch.messages.length - 1]?.text || 'No messages yet'}
                  </div>
                </div>
                {ch.unreadCount > 0 && (
                  <span
                    style={{
                      minWidth: 18,
                      height: 18,
                      borderRadius: 999,
                      background: '#0E72ED',
                      color: '#fff',
                      fontSize: 11,
                      fontWeight: 700,
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {ch.unreadCount}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </aside>

      {/* Main Message Stream */}
      {activeChannel && (
        <section style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
          <div
            style={{
              height: 54,
              padding: '0 18px',
              borderBottom: '1px solid var(--zm-border-subtle-neutral)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              {activeChannel.type === 'channel' ? (
                <Hash size={18} />
              ) : (
                <ZoomAvatar name={activeChannel.name} color="#9053C2" size={30} />
              )}
              <div>
                <div style={{ fontWeight: 600, fontSize: 14.5, display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span>{activeChannel.name}</span>
                  {activeChannel.starred && <Star size={13} fill="#F59E0B" color="#F59E0B" />}
                </div>
                {activeChannel.description && (
                  <div style={{ fontSize: 11.5, color: 'var(--zm-text-neutral)' }}>
                    {activeChannel.description}
                  </div>
                )}
              </div>
            </div>

            <button
              type="button"
              className="zm-btn-primary"
              style={{ height: 32 }}
              onClick={() =>
                startNewMeeting({
                  topic:
                    activeChannel.type === 'channel'
                      ? `#${activeChannel.name} Huddle`
                      : `Call with ${activeChannel.name}`,
                  withVideo: true,
                })
              }
            >
              <Video size={14} />
              <span>Meet</span>
            </button>
          </div>

          <div className="zm-scroll" style={{ flex: 1, padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 14 }}>
            {activeChannel.messages.map((m) => (
              <div key={m.id} style={{ display: 'flex', gap: 11, alignItems: 'flex-start' }}>
                <ZoomAvatar name={m.senderName} color={m.senderAvatarColor} size={34} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
                    <span style={{ fontWeight: 600, fontSize: 13.5 }}>{m.senderName}</span>
                    <span style={{ fontSize: 11, color: 'var(--zm-text-neutral)' }}>
                      {new Date(m.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  {m.isCode ? (
                    <pre
                      style={{
                        margin: '6px 0 0',
                        padding: 10,
                        borderRadius: 8,
                        background: 'var(--zm-fill-subtle-neutral)',
                        fontFamily: 'var(--zm-font-mono)',
                        fontSize: 12.5,
                        overflowX: 'auto',
                      }}
                    >
                      {m.text}
                    </pre>
                  ) : (
                    <div style={{ fontSize: 13.5, lineHeight: 1.45, marginTop: 2, color: 'var(--zm-text-stronger)' }}>
                      {m.text}
                    </div>
                  )}
                  {Object.keys(m.reactions).length > 0 && (
                    <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
                      {Object.entries(m.reactions).map(([em, cnt]) => (
                        <span
                          key={em}
                          style={{
                            padding: '2px 7px',
                            borderRadius: 999,
                            background: 'var(--zm-fill-subtler-neutral)',
                            border: '1px solid var(--zm-border-subtle-neutral)',
                            fontSize: 11.5,
                          }}
                        >
                          {em} {cnt}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          <div style={{ padding: '10px 18px 16px' }}>
            <div
              style={{
                border: '1px solid var(--zm-input-border)',
                borderRadius: 10,
                background: 'var(--zm-bg-default)',
                padding: 8,
              }}
            >
              <textarea
                rows={2}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSend();
                  }
                }}
                placeholder={`Message ${activeChannel.type === 'channel' ? '#' : ''}${activeChannel.name}...`}
                style={{
                  width: '100%',
                  border: 'none',
                  outline: 'none',
                  resize: 'none',
                  background: 'transparent',
                  color: 'var(--zm-text-stronger)',
                  fontSize: 13.5,
                }}
              />
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 4 }}>
                <div style={{ display: 'flex', gap: 4 }}>
                  <button
                    type="button"
                    title="Code block"
                    onClick={() => setCodeMode((v) => !v)}
                    style={{
                      border: 'none',
                      borderRadius: 6,
                      padding: '4px 7px',
                      background: codeMode ? 'var(--zm-fill-subtler-primary)' : 'transparent',
                      color: codeMode ? 'var(--zm-text-primary)' : 'var(--zm-text-neutral)',
                    }}
                  >
                    <Code size={15} />
                  </button>
                  <button
                    type="button"
                    title="Insert emoji"
                    onClick={() => setDraft((d) => `${d} 👍`)}
                    style={{
                      border: 'none',
                      borderRadius: 6,
                      padding: '4px 7px',
                      background: 'transparent',
                      color: 'var(--zm-text-neutral)',
                    }}
                  >
                    <Smile size={15} />
                  </button>
                </div>
                <button
                  type="button"
                  className="zm-btn-primary"
                  style={{ height: 28, padding: '0 12px', fontSize: 12 }}
                  disabled={!draft.trim()}
                  onClick={handleSend}
                >
                  <Send size={13} />
                  <span>Send</span>
                </button>
              </div>
            </div>
          </div>
        </section>
      )}
    </div>
  );
};
