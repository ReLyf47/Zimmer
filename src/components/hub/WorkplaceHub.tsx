import React from 'react';
import { useZoom } from '../../store/ZoomContext';
import { CalendarView } from './CalendarView';
import { ClipsView } from './ClipsView';
import { ContactsView } from './ContactsView';
import { DocsView } from './DocsView';
import { HomeView } from './HomeView';
import { HubNavBar } from './HubNavBar';
import { MailView } from './MailView';
import { MeetingsView } from './MeetingsView';
import { AppsView, NotesView, TasksView } from './NotesTasksAppsView';
import { PhoneView } from './PhoneView';
import { TeamChatView } from './TeamChatView';
import { WhiteboardsView } from './WhiteboardsView';

export const WorkplaceHub: React.FC = () => {
  const { activeHubTab } = useZoom();

  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
      <HubNavBar />
      {activeHubTab === 'home' && <HomeView />}
      {activeHubTab === 'chat' && <TeamChatView />}
      {activeHubTab === 'mail' && <MailView />}
      {activeHubTab === 'calendar' && <CalendarView />}
      {activeHubTab === 'meetings' && <MeetingsView />}
      {activeHubTab === 'phone' && <PhoneView />}
      {activeHubTab === 'contacts' && <ContactsView />}
      {activeHubTab === 'docs' && <DocsView />}
      {activeHubTab === 'whiteboards' && <WhiteboardsView />}
      {activeHubTab === 'clips' && <ClipsView />}
      {activeHubTab === 'notes' && <NotesView />}
      {activeHubTab === 'tasks' && <TasksView />}
      {activeHubTab === 'apps' && <AppsView />}
    </div>
  );
};
