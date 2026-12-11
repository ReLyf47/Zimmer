import React, { useEffect, useRef, useState } from 'react';
import {
  Calendar,
  CheckSquare,
  FileText,
  Film,
  Grid,
  Home,
  Mail,
  MessageSquare,
  MoreHorizontal,
  PenTool,
  Phone,
  StickyNote,
  Users,
  Video,
} from 'lucide-react';
import { useZoom } from '../../store/ZoomContext';
import { HubTab } from '../../types/zoom';
import { ZoomIcon } from '../common/ZoomIcon';

interface NavDef {
  id: HubTab;
  label: string;
  lightIcon?: string;
  darkIcon?: string;
  fallbackIcon: React.ReactNode;
}

const HUB_TABS: NavDef[] = [
  {
    id: 'home',
    label: 'Home',
    lightIcon: '/zoom-assets/pt/nav_home_unselected.svg',
    darkIcon: '/zoom-assets/pt/nav_home_white.svg',
    fallbackIcon: <Home size={16} />,
  },
  {
    id: 'chat',
    label: 'Team Chat',
    lightIcon: '/zoom-assets/pt/icon_team_chat_normal.svg',
    darkIcon: '/zoom-assets/pt/icon_team_chat_normal.svg',
    fallbackIcon: <MessageSquare size={16} />,
  },
  {
    id: 'mail',
    label: 'Mail',
    lightIcon: '/zoom-assets/pt/nav_mail_unselect.svg',
    darkIcon: '/zoom-assets/pt/nav_mail_white.svg',
    fallbackIcon: <Mail size={16} />,
  },
  {
    id: 'calendar',
    label: 'Calendar',
    lightIcon: '/zoom-assets/pt/nav_calendar_normal.svg',
    darkIcon: '/zoom-assets/pt/nav_calendar_white.svg',
    fallbackIcon: <Calendar size={16} />,
  },
  {
    id: 'meetings',
    label: 'Meetings',
    lightIcon: '/zoom-assets/pt/nav_meetings_unselected.svg',
    darkIcon: '/zoom-assets/pt/nav_meetings_white.svg',
    fallbackIcon: <Video size={16} />,
  },
  {
    id: 'phone',
    label: 'Phone',
    fallbackIcon: <Phone size={16} />,
  },
  {
    id: 'contacts',
    label: 'Contacts',
    lightIcon: '/zoom-assets/pt/nav_contacts_unselected.svg',
    darkIcon: '/zoom-assets/pt/nav_contacts_white.svg',
    fallbackIcon: <Users size={16} />,
  },
  {
    id: 'docs',
    label: 'Docs',
    lightIcon: '/zoom-assets/pt/nav_docs_normal.svg',
    darkIcon: '/zoom-assets/pt/nav_docs_white.svg',
    fallbackIcon: <FileText size={16} />,
  },
  {
    id: 'whiteboards',
    label: 'Whiteboards',
    lightIcon: '/zoom-assets/pt/nav_whiteboards_normal.svg',
    darkIcon: '/zoom-assets/pt/nav_whiteboards_normal_light.svg',
    fallbackIcon: <PenTool size={16} />,
  },
  {
    id: 'clips',
    label: 'Clips',
    lightIcon: '/zoom-assets/pt/nav_clips_normal.svg',
    darkIcon: '/zoom-assets/pt/nav_clips_normal_light.svg',
    fallbackIcon: <Film size={16} />,
  },
  {
    id: 'notes',
    label: 'Notes',
    lightIcon: '/zoom-assets/pt/nav_notes_normal.svg',
    darkIcon: '/zoom-assets/pt/nav_notes_normal_light.svg',
    fallbackIcon: <StickyNote size={16} />,
  },
  {
    id: 'tasks',
    label: 'Tasks',
    lightIcon: '/zoom-assets/pt/nav_tasks_normal.svg',
    darkIcon: '/zoom-assets/pt/nav_tasks_normal_light.svg',
    fallbackIcon: <CheckSquare size={16} />,
  },
  {
    id: 'apps',
    label: 'Apps',
    lightIcon: '/zoom-assets/pt/nav_apps_normal.svg',
    darkIcon: '/zoom-assets/pt/nav_apps_normal_light.svg',
    fallbackIcon: <Grid size={16} />,
  },
];

export const HubNavBar: React.FC = () => {
  const { activeHubTab, setActiveHubTab, resolvedDark, channels, mails } = useZoom();
  const containerRef = useRef<HTMLDivElement>(null);
  const [visibleCount, setVisibleCount] = useState(HUB_TABS.length);
  const [moreOpen, setMoreOpen] = useState(false);

  const chatUnread = channels.reduce((acc, c) => acc + c.unreadCount, 0);
  const mailUnread = mails.filter((m) => m.unread && m.folder === 'inbox').length;

  useEffect(() => {
    setMoreOpen(false);
  }, [activeHubTab]);

  useEffect(() => {
    if (!moreOpen) return;
    const onDown = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setMoreOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMoreOpen(false);
    };
    window.addEventListener('pointerdown', onDown);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('keydown', onKey);
    };
  }, [moreOpen]);

  useEffect(() => {
    const update = () => {
      const w = containerRef.current?.clientWidth || window.innerWidth;
      const slot = 82;
      const maxFit = Math.max(4, Math.floor((w - 110) / slot));
      setVisibleCount(maxFit >= HUB_TABS.length ? HUB_TABS.length : maxFit);
    };
    update();
    const ro = new ResizeObserver(update);
    if (containerRef.current) ro.observe(containerRef.current);
    return () => ro.disconnect();
  }, []);

  const primaryTabs = HUB_TABS.slice(0, visibleCount);
  const overflowTabs = HUB_TABS.slice(visibleCount);

  const getBadge = (id: HubTab) => {
    if (id === 'chat' && chatUnread > 0) return chatUnread;
    if (id === 'mail' && mailUnread > 0) return mailUnread;
    return 0;
  };

  return (
    <nav
      ref={containerRef}
      aria-label="Workplace navigation"
      style={{
        height: 54,
        minHeight: 54,
        background: 'var(--zm-bg-default)',
        borderBottom: '1px solid var(--zm-border-subtle-neutral)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 4,
        padding: '0 16px',
        position: 'relative',
        zIndex: 20,
      }}
    >
      {primaryTabs.map((tab) => {
        const active = activeHubTab === tab.id;
        const badge = getBadge(tab.id);
        const iconPath = resolvedDark ? tab.darkIcon : tab.lightIcon;
        return (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveHubTab(tab.id)}
            aria-current={active ? 'page' : undefined}
            style={{
              position: 'relative',
              minWidth: 68,
              height: 44,
              padding: '4px 10px',
              border: 'none',
              borderRadius: 8,
              background: active ? 'var(--zm-fill-subtler-primary)' : 'transparent',
              color: active ? 'var(--zm-text-primary)' : 'var(--zm-text-strong)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 3,
              fontSize: 11.5,
              fontWeight: active ? 600 : 500,
              transition: 'background-color 120ms ease',
            }}
          >
            {iconPath ? (
              <ZoomIcon
                src={iconPath}
                size={17}
                style={
                  active
                    ? { filter: 'brightness(0) saturate(100%) invert(32%) sepia(92%) saturate(2100%) hue-rotate(202deg) brightness(96%) contrast(95%)' }
                    : undefined
                }
              />
            ) : (
              tab.fallbackIcon
            )}
            <span>{tab.label}</span>
            {badge > 0 && (
              <span
                style={{
                  position: 'absolute',
                  top: 3,
                  right: 10,
                  minWidth: 16,
                  height: 15,
                  padding: '0 4px',
                  borderRadius: 999,
                  background: '#E8173D',
                  color: '#fff',
                  fontSize: 10,
                  fontWeight: 700,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {badge}
              </span>
            )}
          </button>
        );
      })}

      {overflowTabs.length > 0 && (
        <div style={{ position: 'relative' }}>
          <button
            type="button"
            onClick={() => setMoreOpen((v) => !v)}
            aria-expanded={moreOpen}
            style={{
              minWidth: 58,
              height: 44,
              padding: '4px 10px',
              border: 'none',
              borderRadius: 8,
              background: overflowTabs.some((t) => t.id === activeHubTab)
                ? 'var(--zm-fill-subtler-primary)'
                : 'transparent',
              color: overflowTabs.some((t) => t.id === activeHubTab)
                ? 'var(--zm-text-primary)'
                : 'var(--zm-text-strong)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 3,
              fontSize: 11.5,
              fontWeight: 500,
            }}
          >
            <MoreHorizontal size={17} />
            <span>More</span>
          </button>
          {moreOpen && (
            <div
              className="zm-popover-card"
              style={{
                position: 'absolute',
                top: 48,
                right: 0,
                width: 190,
                padding: 6,
                zIndex: 60,
                borderRadius: 12,
                borderColor: resolvedDark ? 'var(--zm-border-subtle-neutral)' : '#babaca',
              }}
            >
              {overflowTabs.map((tab) => {
                const active = activeHubTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => {
                      setActiveHubTab(tab.id);
                      setMoreOpen(false);
                    }}
                    style={{
                      width: '100%',
                      border: 'none',
                      borderRadius: 8,
                      padding: '8px 10px',
                      background: active ? 'var(--zm-fill-subtler-primary)' : 'transparent',
                      color: active ? 'var(--zm-text-primary)' : 'var(--zm-text-stronger)',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      fontSize: 13,
                      textAlign: 'left',
                    }}
                  >
                    {tab.fallbackIcon}
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </nav>
  );
};
