import React, { useMemo, useState } from 'react';
import { Bell, Search, Sparkles, UserPlus, X } from 'lucide-react';
import { useZoom } from '../../store/ZoomContext';
import { ZoomAvatar } from '../common/ZoomAvatar';
import { ZoomIcon } from '../common/ZoomIcon';

export const WindowTabBar: React.FC = () => {
  const {
    activeWindowTab,
    setActiveWindowTab,
    inMeeting,
    meetingInfo,
    leaveMeeting,
    resolvedDark,
    me,
    myStatus,
    setMyStatus,
    customStatusText,
    setCustomStatusText,
    openSettingsTab,
    notificationsCount,
    clearNotifications,
    setActiveHubTab,
    setActiveChannelId,
    channels,
    participants,
    scheduledMeetings,
    docs,
    startNewMeeting,
    openStudioForParticipant,
    cleanCaptureMode,
    setCleanCaptureMode,
    showToast,
  } = useZoom();

  const [searchQuery, setSearchQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const isMeetingActiveTab = inMeeting && activeWindowTab === 'meeting';

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const items: { id: string; label: string; sub: string; action: () => void }[] = [];
    participants
      .filter((p) => p.name.toLowerCase().includes(q))
      .slice(0, 4)
      .forEach((p) => {
        items.push({
          id: `sp-${p.id}`,
          label: p.name,
          sub: p.cameraOn ? 'Participant · On Cam' : 'Participant · Off Cam',
          action: () => {
            if (inMeeting) setActiveWindowTab('meeting');
            else {
              setActiveHubTab('contacts');
              setActiveWindowTab('hub');
            }
          },
        });
      });
    channels
      .filter((c) => c.name.toLowerCase().includes(q))
      .slice(0, 3)
      .forEach((c) => {
        items.push({
          id: `sc-${c.id}`,
          label: c.type === 'channel' ? `#${c.name}` : c.name,
          sub: 'Team Chat',
          action: () => {
            setActiveChannelId(c.id);
            setActiveHubTab('chat');
            setActiveWindowTab('hub');
          },
        });
      });
    scheduledMeetings
      .filter((m) => m.topic.toLowerCase().includes(q) || m.meetingNumber.includes(q))
      .slice(0, 3)
      .forEach((m) => {
        items.push({
          id: `sm-${m.id}`,
          label: m.topic,
          sub: `Meeting ${m.meetingNumber} · Start`,
          action: () => startNewMeeting({ topic: m.topic, meetingId: m.meetingNumber }),
        });
      });
    docs
      .filter((d) => d.title.toLowerCase().includes(q))
      .slice(0, 2)
      .forEach((d) => {
        items.push({
          id: `sd-${d.id}`,
          label: d.title,
          sub: 'Zoom Doc',
          action: () => {
            setActiveHubTab('docs');
            setActiveWindowTab('hub');
          },
        });
      });
    return items;
  }, [
    searchQuery,
    participants,
    channels,
    scheduledMeetings,
    docs,
    inMeeting,
    setActiveWindowTab,
    setActiveHubTab,
    setActiveChannelId,
    startNewMeeting,
  ]);

  return (
    <header className={`zm-window-tabbar ${isMeetingActiveTab ? 'in-meeting-tab' : ''}`}>
      {/* Left: Zoom Workplace Logo + Window Tabs (/qml/MeetingTabbar.qml) */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, height: '100%', minWidth: 0, flexShrink: 1 }}>
        <button
          type="button"
          onClick={() => setActiveWindowTab('hub')}
          aria-label="Zoom Workplace"
          style={{
            border: 'none',
            background: 'transparent',
            padding: '2px 4px',
            display: 'inline-flex',
            alignItems: 'center',
          }}
        >
          <ZoomIcon
            src={
              resolvedDark
                ? '/zoom-assets/workplace/zoom_space_logo_light.svg'
                : '/zoom-assets/workplace/zoom_space_logo_dark.svg'
            }
            width={78}
            height={22}
          />
        </button>

        {/* Hub Tab */}
        <button
          type="button"
          className={`zm-tab-pill ${activeWindowTab === 'hub' ? 'active-hub' : ''}`}
          onClick={() => setActiveWindowTab('hub')}
        >
          <ZoomIcon
            src={
              resolvedDark
                ? '/zoom-assets/pt/nav_home_white.svg'
                : '/zoom-assets/pt/nav_home_unselected.svg'
            }
            size={14}
          />
          <span>Workplace</span>
        </button>

        {/* Active Meeting Curved Tab */}
        {inMeeting && (
          <div
            className={`zm-tab-pill ${isMeetingActiveTab ? 'active-meeting' : ''}`}
            style={{ paddingRight: 8 }}
          >
            <button
              type="button"
              onClick={() => setActiveWindowTab('meeting')}
              style={{
                border: 'none',
                background: 'transparent',
                color: 'inherit',
                font: 'inherit',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 7,
                padding: 0,
              }}
            >
              <ZoomIcon src="/zoom-assets/tab/meeting_tab_conference.svg" size={14} />
              <span
                style={{
                  maxWidth: 165,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {meetingInfo.topic}
              </span>
              <span
                style={{
                  fontSize: 11,
                  opacity: 0.78,
                  padding: '1px 6px',
                  borderRadius: 999,
                  background: isMeetingActiveTab ? 'rgba(255,255,255,0.16)' : 'var(--zm-fill-subtle-neutral)',
                }}
              >
                {participants.filter((p) => !p.inWaitingRoom).length}
              </span>
            </button>
            <button
              type="button"
              aria-label="Leave meeting"
              title="Leave meeting"
              onClick={(e) => {
                e.stopPropagation();
                leaveMeeting(false);
              }}
              style={{
                width: 18,
                height: 18,
                border: 'none',
                borderRadius: 999,
                background: 'transparent',
                color: 'inherit',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                opacity: 0.8,
              }}
            >
              <X size={12} />
            </button>
          </div>
        )}
      </div>

      {/* Center: Global Search */}
      <div style={{ position: 'relative', flex: '0 1 215px', minWidth: 120, margin: '0 8px' }}>
        <div
          style={{
            height: 26,
            borderRadius: 7,
            background: resolvedDark ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.85)',
            border: '1px solid var(--zm-border-subtle-neutral)',
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            padding: '0 8px',
          }}
        >
          <Search size={13} style={{ color: 'var(--zm-text-neutral)', flexShrink: 0 }} />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onFocus={() => setSearchFocused(true)}
            onBlur={() => setTimeout(() => setSearchFocused(false), 160)}
            placeholder="Search people, meetings, chats..."
            aria-label="Search Zoom Workplace"
            style={{
              border: 'none',
              background: 'transparent',
              color: 'var(--zm-text-stronger)',
              fontSize: 12,
              width: '100%',
              outline: 'none',
            }}
          />
          <kbd
            style={{
              fontSize: 10,
              color: 'var(--zm-text-neutral)',
              padding: '1px 4px',
              borderRadius: 4,
              border: '1px solid var(--zm-border-subtle-neutral)',
            }}
          >
            Ctrl+K
          </kbd>
        </div>

        {searchFocused && searchResults.length > 0 && (
          <div
            className="zm-popover-card"
            style={{
              position: 'absolute',
              top: 32,
              left: 0,
              right: 0,
              padding: 6,
              zIndex: 80,
            }}
          >
            {searchResults.map((res) => (
              <button
                key={res.id}
                type="button"
                onMouseDown={() => {
                  res.action();
                  setSearchQuery('');
                }}
                style={{
                  width: '100%',
                  border: 'none',
                  background: 'transparent',
                  color: 'var(--zm-text-stronger)',
                  padding: '7px 8px',
                  borderRadius: 7,
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  fontSize: 12.5,
                  textAlign: 'left',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.background = 'var(--zm-fill-subtle-neutral)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.background = 'transparent';
                }}
              >
                <span style={{ fontWeight: 500 }}>{res.label}</span>
                <span style={{ fontSize: 11, color: 'var(--zm-text-neutral)' }}>{res.sub}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Right: AI Companion, Studio shortcut, Notifications, Settings, Profile, Window Controls */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 4, position: 'relative' }}>
        {!cleanCaptureMode && (
          <button
            type="button"
            onClick={() => openStudioForParticipant(null)}
            title="Custom People Studio (Ctrl+Shift+P)"
            style={{
              height: 26,
              padding: '0 9px',
              borderRadius: 6,
              border: '1px solid rgba(14, 114, 237, 0.35)',
              background: 'rgba(14, 114, 237, 0.12)',
              color: 'var(--zm-text-primary)',
              fontSize: 11.5,
              fontWeight: 600,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              whiteSpace: 'nowrap',
              flexShrink: 0,
            }}
          >
            <UserPlus size={13} />
            <span>People ({participants.length})</span>
          </button>
        )}

        <button
          type="button"
          title="AI Companion"
          aria-label="AI Companion"
          onClick={() => {
            if (inMeeting) {
              setActiveWindowTab('meeting');
              showToast('Open AI Companion from the bottom bar');
            } else {
              setActiveHubTab('tasks');
              setActiveWindowTab('hub');
            }
          }}
          style={{
            width: 28,
            height: 28,
            border: 'none',
            borderRadius: 6,
            background: 'transparent',
            color: '#0E72ED',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Sparkles size={15} />
        </button>

        {/* Notifications */}
        <div style={{ position: 'relative' }}>
          <button
            type="button"
            title="Notifications"
            aria-label="Notifications"
            onClick={() => {
              setNotifOpen((v) => !v);
              setProfileOpen(false);
            }}
            style={{
              width: 28,
              height: 28,
              border: 'none',
              borderRadius: 6,
              background: 'transparent',
              color: 'var(--zm-text-strong)',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              position: 'relative',
            }}
          >
            <Bell size={15} />
            {notificationsCount > 0 && (
              <span
                style={{
                  position: 'absolute',
                  top: 3,
                  right: 3,
                  width: 7,
                  height: 7,
                  borderRadius: '50%',
                  background: '#E8173D',
                }}
              />
            )}
          </button>
          {notifOpen && (
            <div
              className="zm-popover-card"
              style={{
                position: 'absolute',
                right: 0,
                top: 34,
                width: 290,
                padding: 12,
                zIndex: 90,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <strong style={{ fontSize: 13 }}>Activity Center</strong>
                <button
                  type="button"
                  onClick={clearNotifications}
                  style={{
                    border: 'none',
                    background: 'transparent',
                    color: 'var(--zm-text-primary)',
                    fontSize: 11.5,
                  }}
                >
                  Mark all read
                </button>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 12 }}>
                <div style={{ padding: 8, borderRadius: 8, background: 'var(--zm-fill-subtler-neutral)' }}>
                  <strong>Maya Lin</strong> mentioned you in <strong>#product-design</strong>
                </div>
                <div style={{ padding: 8, borderRadius: 8, background: 'var(--zm-fill-subtler-neutral)' }}>
                  <strong>Product Design Sync</strong> starts at 10:00 AM
                </div>
                <div style={{ padding: 8, borderRadius: 8, background: 'var(--zm-fill-subtler-neutral)' }}>
                  <strong>AI Companion</strong> summary ready for Weekly Design Critique
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Settings */}
        <button
          type="button"
          title="Settings"
          aria-label="Settings"
          onClick={() => openSettingsTab('general')}
          style={{
            width: 28,
            height: 28,
            border: 'none',
            borderRadius: 6,
            background: 'transparent',
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <ZoomIcon src="/zoom-assets/pt/icon_setting_home_normal.svg" size={16} />
        </button>

        {/* Profile Avatar Popover */}
        <div style={{ position: 'relative' }}>
          <button
            type="button"
            aria-label="User profile and status"
            onClick={() => {
              setProfileOpen((v) => !v);
              setNotifOpen(false);
            }}
            style={{
              border: 'none',
              background: 'transparent',
              padding: 2,
              display: 'inline-flex',
              alignItems: 'center',
            }}
          >
            <ZoomAvatar
              name={me?.name || 'Host'}
              avatarUrl={me?.avatarUrl}
              color={me?.avatarColor || '#0E72ED'}
              size={24}
              status={myStatus}
              showStatus
            />
          </button>

          {profileOpen && (
            <div
              className="zm-popover-card"
              style={{
                position: 'absolute',
                right: 0,
                top: 34,
                width: 265,
                padding: 12,
                zIndex: 90,
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, paddingBottom: 10, borderBottom: '1px solid var(--zm-border-subtle-neutral)' }}>
                <ZoomAvatar
                  name={me?.name || 'Host'}
                  avatarUrl={me?.avatarUrl}
                  color={me?.avatarColor || '#0E72ED'}
                  size={40}
                  status={myStatus}
                  showStatus
                />
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontWeight: 600, fontSize: 13.5 }}>{me?.name}</div>
                  <div style={{ fontSize: 11.5, color: 'var(--zm-text-neutral)', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {me?.email || 'host@zoomworkplace.local'}
                  </div>
                </div>
              </div>

              <div style={{ padding: '8px 0', borderBottom: '1px solid var(--zm-border-subtle-neutral)' }}>
                <input
                  type="text"
                  className="zm-input"
                  value={customStatusText}
                  onChange={(e) => setCustomStatusText(e.target.value)}
                  placeholder="Set a status message..."
                  style={{ height: 28, fontSize: 12, marginBottom: 6 }}
                />
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 4 }}>
                  {(
                    [
                      ['available', 'Available', '#23D959'],
                      ['away', 'Away', '#F59E0B'],
                      ['dnd', 'Do Not Disturb', '#E8173D'],
                      ['in-meeting', 'In a Meeting', '#E8173D'],
                    ] as const
                  ).map(([key, label, dot]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setMyStatus(key)}
                      style={{
                        border: 'none',
                        borderRadius: 6,
                        padding: '5px 7px',
                        fontSize: 11.5,
                        display: 'flex',
                        alignItems: 'center',
                        gap: 6,
                        background:
                          myStatus === key
                            ? 'var(--zm-fill-subtler-primary)'
                            : 'transparent',
                        color: 'var(--zm-text-stronger)',
                      }}
                    >
                      <span style={{ width: 8, height: 8, borderRadius: '50%', background: dot }} />
                      <span>{label}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 2, paddingTop: 6 }}>
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    openStudioForParticipant(me?.id || 'me');
                  }}
                  style={{
                    border: 'none',
                    background: 'transparent',
                    color: 'var(--zm-text-stronger)',
                    padding: '6px 8px',
                    borderRadius: 6,
                    fontSize: 12.5,
                    textAlign: 'left',
                  }}
                >
                  Edit My Profile & Camera...
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    openSettingsTab('general');
                  }}
                  style={{
                    border: 'none',
                    background: 'transparent',
                    color: 'var(--zm-text-stronger)',
                    padding: '6px 8px',
                    borderRadius: 6,
                    fontSize: 12.5,
                    textAlign: 'left',
                  }}
                >
                  Settings
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen(false);
                    setCleanCaptureMode((v) => !v);
                  }}
                  style={{
                    border: 'none',
                    background: 'transparent',
                    color: 'var(--zm-text-stronger)',
                    padding: '6px 8px',
                    borderRadius: 6,
                    fontSize: 12.5,
                    textAlign: 'left',
                  }}
                >
                  {cleanCaptureMode ? 'Exit Clean Capture Mode' : 'Clean Capture Mode (Ctrl+Shift+H)'}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Native Desktop Caption Controls (/images/workplace/caption/) */}
        <div style={{ display: 'flex', alignItems: 'center', marginLeft: 4, gap: 1 }}>
          <button
            type="button"
            title="Minimize"
            aria-label="Minimize window"
            onClick={() => setActiveWindowTab('hub')}
            style={{
              width: 28,
              height: 26,
              border: 'none',
              borderRadius: 4,
              background: 'transparent',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <ZoomIcon
              src={
                resolvedDark
                  ? '/zoom-assets/workplace/btn_minimize_normal_light.svg'
                  : '/zoom-assets/workplace/btn_minimize_normal.svg'
              }
              size={14}
            />
          </button>
          <button
            type="button"
            title="Maximize"
            aria-label="Maximize window"
            onClick={() => {
              if (!document.fullscreenElement) {
                document.documentElement.requestFullscreen().catch(() => {});
              } else {
                document.exitFullscreen().catch(() => {});
              }
            }}
            style={{
              width: 28,
              height: 26,
              border: 'none',
              borderRadius: 4,
              background: 'transparent',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <ZoomIcon
              src={
                resolvedDark
                  ? '/zoom-assets/workplace/btn_max_normal_light.svg'
                  : '/zoom-assets/workplace/btn_max_normal.svg'
              }
              size={14}
            />
          </button>
          <button
            type="button"
            title="Close"
            aria-label="Close window"
            onClick={() => {
              if (inMeeting) leaveMeeting(false);
            }}
            style={{
              width: 28,
              height: 26,
              border: 'none',
              borderRadius: 4,
              background: 'transparent',
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <ZoomIcon
              src={
                resolvedDark
                  ? '/zoom-assets/workplace/btn_close_normal_light.svg'
                  : '/zoom-assets/workplace/btn_close_normal.svg'
              }
              size={14}
            />
          </button>
        </div>
      </div>
    </header>
  );
};
