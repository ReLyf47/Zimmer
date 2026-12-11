import React from 'react';
import { WindowTabBar } from './components/chrome/WindowTabBar';
import { WorkplaceHub } from './components/hub/WorkplaceHub';
import { MeetingView } from './components/meeting/MeetingView';
import { RemoteAudioPlayer } from './components/meeting/RemoteAudioPlayer';
import { BreakoutRoomsModal } from './components/meeting/modals/BreakoutRoomsModal';
import { JoinMeetingModal } from './components/meeting/modals/JoinMeetingModal';
import { LiveJoinLobbyModal } from './components/meeting/modals/LiveJoinLobbyModal';
import { NewMeetingSetupModal } from './components/meeting/modals/NewMeetingSetupModal';
import { PollsModal } from './components/meeting/modals/PollsModal';
import { ScheduleMeetingModal } from './components/meeting/modals/ScheduleMeetingModal';
import { SettingsModal } from './components/meeting/modals/SettingsModal';
import { ShareScreenModal } from './components/meeting/modals/ShareScreenModal';
import { CustomPeopleStudio } from './components/studio/CustomPeopleStudio';
import { useZoom, ZoomProvider } from './store/ZoomContext';

const ZoomWorkspaceShell: React.FC = () => {
  const { activeWindowTab, inMeeting, toastMessage } = useZoom();

  const showMeeting = inMeeting && activeWindowTab === 'meeting';

  return (
    <div
      style={{
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        background: 'var(--zm-bg-default)',
      }}
    >
      <WindowTabBar />

      <main style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
        {showMeeting ? <MeetingView /> : <WorkplaceHub />}
      </main>

      {/* Modals & Custom People Studio */}
      <LiveJoinLobbyModal />
      <NewMeetingSetupModal />
      <JoinMeetingModal />
      <ScheduleMeetingModal />
      <ShareScreenModal />
      <BreakoutRoomsModal />
      <PollsModal />
      <SettingsModal />
      <CustomPeopleStudio />
      <RemoteAudioPlayer />

      {/* Live Status Toast */}
      {toastMessage && (
        <div
          role="status"
          style={{
            position: 'fixed',
            bottom: showMeeting ? 76 : 20,
            left: '50%',
            transform: 'translateX(-50%)',
            padding: '8px 16px',
            borderRadius: 10,
            background: 'rgba(19, 22, 25, 0.92)',
            color: '#FFFFFF',
            fontSize: 13,
            fontWeight: 500,
            boxShadow: '0 8px 24px rgba(0,0,0,0.35)',
            zIndex: 1200,
            pointerEvents: 'none',
          }}
        >
          {toastMessage}
        </div>
      )}
    </div>
  );
};

export function App() {
  return (
    <ZoomProvider>
      <ZoomWorkspaceShell />
    </ZoomProvider>
  );
}

export default App;
