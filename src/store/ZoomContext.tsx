import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  AppearanceTheme,
  BreakoutRoom,
  CalendarEvent,
  CaptionLine,
  ChatMessage,
  ClipItem,
  ColorMode,
  DocItem,
  FloatingReactionItem,
  HubTab,
  ImmersiveScene,
  LiveServerConfig,
  MailItem,
  MediaDeviceOption,
  MeetingInfo,
  MeetingShareState,
  NoteItem,
  Participant,
  PhoneCallRecord,
  Poll,
  ProceduralScene,
  ScheduledMeeting,
  SecuritySettings,
  SidePanelType,
  TaskItem,
  TeamChatChannel,
  ViewLayout,
  VirtualBgType,
  ZoomSettings,
} from '../types/zoom';
import { pickAvatarColor } from '../utils/avatarColors';
import {
  DEFAULT_SETTINGS,
  INITIAL_CALENDAR_EVENTS,
  INITIAL_CHANNELS,
  INITIAL_CLIPS,
  INITIAL_DOCS,
  INITIAL_MAIL,
  INITIAL_NOTES,
  INITIAL_PARTICIPANTS,
  INITIAL_PHONE_CALLS,
  INITIAL_POLLS,
  INITIAL_SCHEDULED_MEETINGS,
  INITIAL_TASKS,
  SAMPLE_NAMES_POOL,
} from '../utils/defaultData';
import { LiveRemotePeer, LiveSession } from '../utils/liveSession';
import {
  acquireCameraStream,
  acquireMicStream,
  enumerateMediaDevices,
  formatMeetingId,
  normalizeRoomId,
  playSpeakerTestChime,
  requestMediaPermission,
  supportsSpeakerSelection,
} from '../utils/mediaDevices';
import { deleteMediaBlob, loadMediaUrl } from '../utils/mediaStorage';
import { playZoomSound, setSoundsMuted } from '../utils/sounds';

const STORAGE_KEY_ROSTER = 'zoomer_custom_roster_v1';
const STORAGE_KEY_SETTINGS = 'zoomer_settings_v1';

const SCENES: ProceduralScene[] = ['office', 'loft', 'bookshelf', 'studio', 'cafe'];

const SIM_CAPTION_LINES = [
  'Let us double check the quarterly milestone timeline before we lock scope.',
  'The new Zoom Workplace layout looks super clean in both Bloom and Dark mode.',
  'I have uploaded the updated design tokens and participant grid specs.',
  'Can everyone see the shared board clearly? Let me highlight section two.',
  'Sounds good! Let us create breakout rooms right after this quick poll.',
  'Great work everyone — I will capture the action items in Notes.',
];

export type ActiveModalType =
  | null
  | 'new-meeting-setup'
  | 'join'
  | 'schedule'
  | 'share'
  | 'settings'
  | 'breakout'
  | 'polls';

export interface BulkAddOptions {
  count: number;
  onCamPercent: number;
  mutedPercent: number;
  customNames?: string[];
  role?: Participant['role'];
  inWaitingRoom?: boolean;
}

interface ZoomContextValue {
  // Window & Navigation
  activeWindowTab: 'hub' | 'meeting';
  setActiveWindowTab: (t: 'hub' | 'meeting') => void;
  activeHubTab: HubTab;
  setActiveHubTab: (t: HubTab) => void;
  inMeeting: boolean;
  startNewMeeting: (opts?: {
    topic?: string;
    withVideo?: boolean;
    openShare?: boolean;
    meetingId?: string;
    preserveSelfState?: boolean;
  }) => void;
  joinMeetingById: (meetingId: string, displayName?: string, audioOn?: boolean, videoOn?: boolean) => void;
  leaveMeeting: (endForAll?: boolean) => void;
  cleanCaptureMode: boolean;
  setCleanCaptureMode: React.Dispatch<React.SetStateAction<boolean>>;
  toastMessage: string | null;
  showToast: (msg: string) => void;

  // Modals & Studio
  activeModal: ActiveModalType;
  setActiveModal: (m: ActiveModalType) => void;
  settingsInitialTab: string;
  openSettingsTab: (tab: string) => void;
  studioOpen: boolean;
  setStudioOpen: React.Dispatch<React.SetStateAction<boolean>>;
  editingParticipantId: string | null;
  setEditingParticipantId: (id: string | null) => void;
  openStudioForParticipant: (id: string | null) => void;

  // Settings & Theme
  settings: ZoomSettings;
  updateSettings: (patch: Partial<ZoomSettings>) => void;
  resolvedDark: boolean;

  // Meeting Info & Live State
  meetingInfo: MeetingInfo;
  setMeetingInfo: React.Dispatch<React.SetStateAction<MeetingInfo>>;
  meetingElapsedSec: number;
  recordingState: 'idle' | 'recording' | 'paused';
  recordingElapsedSec: number;
  toggleRecording: (action?: 'start' | 'pause' | 'resume' | 'stop') => void;
  viewLayout: ViewLayout;
  setViewLayout: (v: ViewLayout) => void;
  immersiveScene: ImmersiveScene;
  setImmersiveScene: (s: ImmersiveScene) => void;
  galleryPage: number;
  setGalleryPage: React.Dispatch<React.SetStateAction<number>>;
  sidePanel: SidePanelType;
  setSidePanel: (p: SidePanelType) => void;
  captionsEnabled: boolean;
  setCaptionsEnabled: React.Dispatch<React.SetStateAction<boolean>>;
  captions: CaptionLine[];
  addCaptionLine: (speakerId: string, text: string) => void;
  security: SecuritySettings;
  updateSecurity: (patch: Partial<SecuritySettings>) => void;
  shareState: MeetingShareState;
  startLocalScreenShare: () => Promise<void>;
  startWhiteboardShare: () => void;
  startCustomMediaShare: (mode: 'image' | 'video' | 'slides', title: string, urlOrSlides: string | string[], sharer?: Participant) => void;
  setShareSlideIndex: (idx: number) => void;
  toggleSharePause: () => void;
  toggleAnnotate: () => void;
  stopShare: () => void;
  localScreenStream: MediaStream | null;

  // Real Camera, Mic, Speaker & Live Multiplayer
  localCamStream: MediaStream | null;
  localAudioStream: MediaStream | null;
  realMicLevel: number;
  mediaError: string | null;
  cameras: MediaDeviceOption[];
  microphones: MediaDeviceOption[];
  speakers: MediaDeviceOption[];
  hasCameraLabels: boolean;
  hasMicLabels: boolean;
  canSelectSpeaker: boolean;
  isTestingMic: boolean;
  setIsTestingMic: React.Dispatch<React.SetStateAction<boolean>>;
  refreshMediaDevices: (requestKind?: 'audio' | 'video' | 'both') => Promise<void>;
  selectCamera: (deviceId: string) => Promise<void>;
  selectMic: (deviceId: string) => Promise<void>;
  selectSpeaker: (deviceId: string) => void;
  testSpeaker: () => Promise<void>;
  toggleMyVideo: () => Promise<void>;
  toggleMyMute: () => void;

  // Live Multiplayer & Join Links
  liveConfig: LiveServerConfig | null;
  sessionRole: 'host' | 'guest';
  liveConnectionStatus: 'idle' | 'connecting' | 'connected' | 'waiting-room' | 'error';
  pendingJoinRoomId: string | null;
  setPendingJoinRoomId: (id: string | null) => void;
  buildJoinLink: (meetingId: string) => string;
  joinLiveMeeting: (opts: {
    roomId: string;
    topic?: string;
    displayName?: string;
    audioOn: boolean;
    videoOn: boolean;
  }) => Promise<void>;
  remoteStreams: Record<string, MediaStream>;
  remoteScreenStream: MediaStream | null;
  remoteSpeakingMap: Record<string, boolean>;
  setRemoteSpeaking: (peerId: string, speaking: boolean) => void;

  // Participants & Custom People
  participants: Participant[];
  me: Participant;
  addParticipant: (p: Omit<Participant, 'id' | 'audioLevel'> & { id?: string }) => Participant;
  replaceParticipants: (next: Participant[]) => void;
  bulkAddParticipants: (opts: BulkAddOptions) => void;
  updateParticipant: (id: string, patch: Partial<Participant>) => void;
  removeParticipant: (id: string) => void;
  clearCustomPeople: () => void;
  loadRosterPreset: (preset: '1on1' | 'standup' | 'classroom' | 'townhall') => void;
  importRosterJson: (raw: string) => number;
  exportRosterJson: () => string;
  toggleParticipantCamera: (id: string) => void;
  toggleParticipantMute: (id: string) => void;
  toggleParticipantSpeaking: (id: string) => void;
  toggleParticipantHand: (id: string) => void;
  lowerAllHands: () => void;
  muteAllParticipants: () => void;
  setAllCameras: (on: boolean) => void;
  admitParticipant: (id: string) => void;
  admitAllWaiting: () => void;
  sendToWaitingRoom: (id: string) => void;
  triggerReaction: (participantId: string, emoji: string) => void;
  floatingReactions: FloatingReactionItem[];

  // Meeting Chat
  meetingChat: ChatMessage[];
  unreadMeetingChat: number;
  clearUnreadMeetingChat: () => void;
  sendMeetingChat: (opts: {
    senderId: string;
    recipientId: 'everyone' | string;
    text: string;
    replyToId?: string;
    attachmentName?: string;
    attachmentSize?: string;
  }) => void;
  reactToChatMessage: (msgId: string, emoji: string, userId: string) => void;

  // Breakout Rooms
  breakoutRooms: BreakoutRoom[];
  breakoutOpen: boolean;
  currentBreakoutRoomId: string | null;
  setCurrentBreakoutRoomId: (id: string | null) => void;
  breakoutBroadcast: string | null;
  createBreakoutRooms: (count: number, autoAssign: boolean) => void;
  assignParticipantToBreakout: (participantId: string, roomId: string | null) => void;
  openAllBreakoutRooms: () => void;
  closeAllBreakoutRooms: () => void;
  broadcastBreakoutMessage: (msg: string) => void;

  // Polls
  polls: Poll[];
  addPoll: (poll: Omit<Poll, 'id'>) => void;
  launchPoll: (pollId: string) => void;
  votePoll: (pollId: string, optionId: string, isMine?: boolean) => void;
  simulatePollVotes: (pollId: string) => void;
  endPoll: (pollId: string) => void;
  sharePollResults: (pollId: string, shared: boolean) => void;

  // Workplace Hub Data
  channels: TeamChatChannel[];
  activeChannelId: string;
  setActiveChannelId: (id: string) => void;
  sendTeamChatMessage: (channelId: string, text: string, isCode?: boolean) => void;
  mails: MailItem[];
  setMails: React.Dispatch<React.SetStateAction<MailItem[]>>;
  calendarEvents: CalendarEvent[];
  addCalendarEvent: (ev: Omit<CalendarEvent, 'id'>) => void;
  deleteCalendarEvent: (id: string) => void;
  scheduledMeetings: ScheduledMeeting[];
  addScheduledMeeting: (m: Omit<ScheduledMeeting, 'id'>) => void;
  deleteScheduledMeeting: (id: string) => void;
  docs: DocItem[];
  setDocs: React.Dispatch<React.SetStateAction<DocItem[]>>;
  notes: NoteItem[];
  setNotes: React.Dispatch<React.SetStateAction<NoteItem[]>>;
  tasks: TaskItem[];
  setTasks: React.Dispatch<React.SetStateAction<TaskItem[]>>;
  clips: ClipItem[];
  setClips: React.Dispatch<React.SetStateAction<ClipItem[]>>;
  phoneCalls: PhoneCallRecord[];
  addPhoneCall: (rec: Omit<PhoneCallRecord, 'id'>) => void;
  notificationsCount: number;
  clearNotifications: () => void;
  myStatus: 'available' | 'away' | 'dnd' | 'in-meeting';
  setMyStatus: (s: 'available' | 'away' | 'dnd' | 'in-meeting') => void;
  customStatusText: string;
  setCustomStatusText: (s: string) => void;
}

const ZoomContext = createContext<ZoomContextValue | null>(null);

function loadSavedSettings(): ZoomSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_SETTINGS);
    if (raw) return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    // ignore
  }
  return DEFAULT_SETTINGS;
}

function loadSavedRoster(): Participant[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_ROSTER);
    if (raw) {
      const parsed = JSON.parse(raw) as Participant[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        const filtered = parsed.filter((p) => !p.isRemote);
        if (filtered.length > 0) {
          return filtered.map((p) => ({
            ...p,
            audioLevel: 0,
            videoUrl: p.videoSource === 'live-webcam' ? undefined : p.videoUrl,
          }));
        }
      }
    }
  } catch {
    // ignore
  }
  return INITIAL_PARTICIPANTS;
}

function detectInitialJoinRoomId(): string | null {
  if (typeof window === 'undefined') return null;
  const pathMatch = window.location.pathname.match(/\/j\/([a-zA-Z0-9_-]+)/);
  if (pathMatch?.[1]) return normalizeRoomId(pathMatch[1]);
  const params = new URLSearchParams(window.location.search);
  const q = params.get('join');
  return q ? normalizeRoomId(q) : null;
}

function remotePeerToParticipant(peer: LiveRemotePeer): Participant {
  return {
    id: peer.peerId,
    peerId: peer.peerId,
    isRemote: true,
    name: peer.name,
    role: peer.isHost ? 'host' : ((peer.role as Participant['role']) || 'participant'),
    cameraOn: peer.cameraOn,
    videoSource: 'remote-stream',
    avatarColor: peer.avatarColor || pickAvatarColor(peer.name + peer.peerId),
    muted: peer.muted,
    speaking: peer.speaking,
    audioLevel: peer.speaking ? 0.7 : 0,
    handRaised: peer.handRaised,
    handRaisedAt: peer.handRaised ? Date.now() : undefined,
    inWaitingRoom: peer.inWaitingRoom,
    audioConnected: true,
    connectionQuality: 'good',
    connectionState: 'connecting',
  };
}

function serializeSyntheticRoster(list: Participant[]): Record<string, unknown>[] {
  return list
    .filter((p) => !p.isMe && !p.isRemote)
    .slice(0, 200)
    .map((p) => ({
      id: p.id,
      name: p.name,
      pronouns: p.pronouns,
      role: p.role,
      cameraOn: p.cameraOn,
      videoSource: p.videoSource === 'none' ? 'none' : 'procedural',
      avatarColor: p.avatarColor,
      virtualBg: p.virtualBg || 'none',
      proceduralSeed: p.proceduralSeed ?? 123,
      proceduralScene: p.proceduralScene || 'office',
      muted: p.muted,
      speaking: p.speaking,
      handRaised: p.handRaised,
      inWaitingRoom: Boolean(p.inWaitingRoom),
      pinned: Boolean(p.pinned),
      spotlighted: Boolean(p.spotlighted),
    }));
}

function hydrateSyntheticRoster(raw: Record<string, unknown>[]): Participant[] {
  return raw.map((item, idx) => ({
    id: String(item.id || `sync-${idx}`),
    name: String(item.name || `Participant ${idx + 1}`),
    pronouns: typeof item.pronouns === 'string' ? item.pronouns : undefined,
    role: (item.role as Participant['role']) || 'participant',
    cameraOn: Boolean(item.cameraOn),
    videoSource: item.videoSource === 'none' ? 'none' : 'procedural',
    avatarColor: typeof item.avatarColor === 'string' ? item.avatarColor : pickAvatarColor(String(item.name || idx)),
    virtualBg: (item.virtualBg as VirtualBgType) || 'none',
    proceduralSeed: typeof item.proceduralSeed === 'number' ? item.proceduralSeed : 300 + idx * 37,
    proceduralScene: (item.proceduralScene as ProceduralScene) || SCENES[idx % SCENES.length],
    muted: Boolean(item.muted),
    speaking: Boolean(item.speaking),
    audioLevel: item.speaking ? 0.72 : 0,
    handRaised: Boolean(item.handRaised),
    handRaisedAt: item.handRaised ? Date.now() : undefined,
    inWaitingRoom: Boolean(item.inWaitingRoom),
    pinned: Boolean(item.pinned),
    spotlighted: Boolean(item.spotlighted),
    audioConnected: true,
    connectionQuality: 'good',
  }));
}

export const ZoomProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [settings, setSettings] = useState<ZoomSettings>(loadSavedSettings);
  const [systemDark, setSystemDark] = useState<boolean>(() =>
    typeof window !== 'undefined' && window.matchMedia('(prefers-color-scheme: dark)').matches
  );

  const [activeWindowTab, setActiveWindowTab] = useState<'hub' | 'meeting'>('hub');
  const [activeHubTab, setActiveHubTab] = useState<HubTab>('home');
  const [inMeeting, setInMeeting] = useState<boolean>(false);
  const [cleanCaptureMode, setCleanCaptureMode] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [activeModal, setActiveModal] = useState<ActiveModalType>(null);
  const [settingsInitialTab, setSettingsInitialTab] = useState<string>('general');
  const [studioOpen, setStudioOpen] = useState<boolean>(false);
  const [editingParticipantId, setEditingParticipantId] = useState<string | null>(null);

  const [participants, setParticipants] = useState<Participant[]>(loadSavedRoster);
  const [floatingReactions, setFloatingReactions] = useState<FloatingReactionItem[]>([]);

  const [meetingInfo, setMeetingInfo] = useState<MeetingInfo>({
    topic: 'Zoom Workplace Meeting',
    meetingId: '842 9104 3318',
    passcode: '492018',
    hostName: 'You (Host)',
    inviteLink: 'https://zoom.us/j/84291043318?pwd=Zm9vYmFyMTIz',
    encryption: 'Enhanced (GCM)',
    startedAt: Date.now(),
  });
  const [meetingElapsedSec, setMeetingElapsedSec] = useState(0);
  const [recordingState, setRecordingState] = useState<'idle' | 'recording' | 'paused'>('idle');
  const [recordingElapsedSec, setRecordingElapsedSec] = useState(0);
  const [viewLayout, setViewLayout] = useState<ViewLayout>('gallery');
  const [immersiveScene, setImmersiveScene] = useState<ImmersiveScene>('auditorium');
  const [galleryPage, setGalleryPage] = useState(0);
  const [sidePanel, setSidePanel] = useState<SidePanelType>(null);

  const [captionsEnabled, setCaptionsEnabled] = useState(false);
  const [captions, setCaptions] = useState<CaptionLine[]>([]);

  const [security, setSecurity] = useState<SecuritySettings>({
    lockMeeting: false,
    enableWaitingRoom: false,
    hideProfilePictures: false,
    allowShareScreen: true,
    allowChat: true,
    allowRename: true,
    allowUnmuteSelf: true,
    allowStartVideo: true,
    allowAnnotate: true,
    focusMode: false,
  });

  const [shareState, setShareState] = useState<MeetingShareState>({
    active: false,
    paused: false,
    sharerId: '',
    sharerName: '',
    mode: 'screen',
    title: '',
    annotating: false,
  });
  const [localScreenStream, setLocalScreenStream] = useState<MediaStream | null>(null);
  const [localCamStream, setLocalCamStream] = useState<MediaStream | null>(null);
  const [localAudioStream, setLocalAudioStream] = useState<MediaStream | null>(null);
  const [realMicLevel, setRealMicLevel] = useState(0);
  const [mediaError, setMediaError] = useState<string | null>(null);
  const [cameras, setCameras] = useState<MediaDeviceOption[]>([]);
  const [microphones, setMicrophones] = useState<MediaDeviceOption[]>([]);
  const [speakers, setSpeakers] = useState<MediaDeviceOption[]>([]);
  const [hasCameraLabels, setHasCameraLabels] = useState(false);
  const [hasMicLabels, setHasMicLabels] = useState(false);
  const [canSelectSpeaker, setCanSelectSpeaker] = useState<boolean>(supportsSpeakerSelection);
  const [isTestingMic, setIsTestingMic] = useState(false);

  const [liveConfig, setLiveConfig] = useState<LiveServerConfig | null>(null);
  const [sessionRole, setSessionRole] = useState<'host' | 'guest'>(() =>
    detectInitialJoinRoomId() ? 'guest' : 'host'
  );
  const [liveConnectionStatus, setLiveConnectionStatus] = useState<
    'idle' | 'connecting' | 'connected' | 'waiting-room' | 'error'
  >('idle');
  const [pendingJoinRoomId, setPendingJoinRoomId] = useState<string | null>(detectInitialJoinRoomId);
  const [remoteStreams, setRemoteStreams] = useState<Record<string, MediaStream>>({});
  const [remoteScreenStream, setRemoteScreenStream] = useState<MediaStream | null>(null);
  const [remoteSpeakingMap, setRemoteSpeakingMap] = useState<Record<string, boolean>>({});

  const [meetingChat, setMeetingChat] = useState<ChatMessage[]>([
    {
      id: 'mc-1',
      senderId: 'p-1',
      senderName: 'Maya Lin',
      senderAvatarColor: '#9053C2',
      recipientId: 'everyone',
      recipientName: 'Everyone',
      text: 'Hey everyone! Ready whenever you are.',
      timestamp: Date.now() - 120000,
      reactions: { '👋': ['p-2'] },
    },
  ]);
  const [unreadMeetingChat, setUnreadMeetingChat] = useState(0);

  const [breakoutRooms, setBreakoutRooms] = useState<BreakoutRoom[]>([
    { id: 'bo-1', name: 'Room 1' },
    { id: 'bo-2', name: 'Room 2' },
  ]);
  const [breakoutOpen, setBreakoutOpen] = useState(false);
  const [currentBreakoutRoomId, setCurrentBreakoutRoomId] = useState<string | null>(null);
  const [breakoutBroadcast, setBreakoutBroadcast] = useState<string | null>(null);

  const [polls, setPolls] = useState<Poll[]>(INITIAL_POLLS);

  // Hub data
  const [channels, setChannels] = useState<TeamChatChannel[]>(INITIAL_CHANNELS);
  const [activeChannelId, setActiveChannelId] = useState<string>('ch-general');
  const [mails, setMails] = useState<MailItem[]>(INITIAL_MAIL);
  const [calendarEvents, setCalendarEvents] = useState<CalendarEvent[]>(INITIAL_CALENDAR_EVENTS);
  const [scheduledMeetings, setScheduledMeetings] = useState<ScheduledMeeting[]>(
    INITIAL_SCHEDULED_MEETINGS
  );
  const [docs, setDocs] = useState<DocItem[]>(INITIAL_DOCS);
  const [notes, setNotes] = useState<NoteItem[]>(INITIAL_NOTES);
  const [tasks, setTasks] = useState<TaskItem[]>(INITIAL_TASKS);
  const [clips, setClips] = useState<ClipItem[]>(INITIAL_CLIPS);
  const [phoneCalls, setPhoneCalls] = useState<PhoneCallRecord[]>(INITIAL_PHONE_CALLS);
  const [notificationsCount, setNotificationsCount] = useState(3);
  const [myStatus, setMyStatus] = useState<'available' | 'away' | 'dnd' | 'in-meeting'>('available');
  const [customStatusText, setCustomStatusText] = useState('');

  const toastTimerRef = useRef<number | null>(null);
  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMessage(null), 2800);
  }, []);

  // Rehydrate IndexedDB blobs for saved custom people on mount
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const updates: Record<string, { videoUrl?: string; avatarUrl?: string }> = {};
      for (const p of participants) {
        if (p.videoMediaId) {
          const url = await loadMediaUrl(p.videoMediaId);
          if (url) updates[p.id] = { ...updates[p.id], videoUrl: url };
        }
        if (p.avatarMediaId) {
          const url = await loadMediaUrl(p.avatarMediaId);
          if (url) updates[p.id] = { ...updates[p.id], avatarUrl: url };
        }
      }
      if (!cancelled && Object.keys(updates).length > 0) {
        setParticipants((prev) =>
          prev.map((p) => (updates[p.id] ? { ...p, ...updates[p.id] } : p))
        );
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Persist roster (host only, excluding remote live peers and transient blob URLs) & settings
  useEffect(() => {
    if (sessionRole !== 'host') return;
    try {
      const serializable = participants
        .filter((p) => !p.isRemote)
        .map((p) => ({
          ...p,
          videoUrl: p.videoMediaId ? undefined : p.videoUrl,
          avatarUrl: p.avatarMediaId ? undefined : p.avatarUrl,
        }));
      localStorage.setItem(STORAGE_KEY_ROSTER, JSON.stringify(serializable));
    } catch {
      // ignore quota
    }
  }, [participants, sessionRole]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_SETTINGS, JSON.stringify(settings));
    } catch {
      // ignore
    }
    setSoundsMuted(settings.muteSystemSounds);
  }, [settings]);

  // System color scheme listener
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => setSystemDark(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const resolvedDark =
    settings.colorMode === 'dark' || (settings.colorMode === 'system' && systemDark);

  useEffect(() => {
    const root = document.documentElement;
    root.dataset.colorMode = settings.colorMode;
    root.dataset.resolvedDark = resolvedDark ? 'true' : 'false';
    root.dataset.meetingTheme = settings.appearanceTheme;
  }, [settings.colorMode, settings.appearanceTheme, resolvedDark]);

  // Meeting elapsed timer
  useEffect(() => {
    if (!inMeeting) {
      setMeetingElapsedSec(0);
      return;
    }
    const id = window.setInterval(() => {
      setMeetingElapsedSec((s) => s + 1);
      if (recordingState === 'recording') {
        setRecordingElapsedSec((r) => r + 1);
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [inMeeting, recordingState]);

  // Auto-speaker & optional auto-captions simulation
  useEffect(() => {
    if (!inMeeting || !settings.autoSpeakerSim) return;
    const id = window.setInterval(() => {
      setParticipants((prev) => {
        const eligible = prev.filter((p) => !p.inWaitingRoom && !p.isMe && !p.muted);
        if (eligible.length === 0) return prev;
        const chosen = eligible[Math.floor(Math.random() * eligible.length)];
        if (settings.autoCaptionsSim && captionsEnabled) {
          const line = SIM_CAPTION_LINES[Math.floor(Math.random() * SIM_CAPTION_LINES.length)];
          setCaptions((c) => [
            ...c.slice(-40),
            {
              id: `cap-${Date.now()}-${Math.random()}`,
              speakerId: chosen.id,
              speakerName: chosen.name,
              speakerColor: chosen.avatarColor,
              text: line,
              timestamp: Date.now(),
            },
          ]);
        }
        return prev.map((p) =>
          p.isMe
            ? p
            : {
                ...p,
                speaking: p.id === chosen.id,
                audioLevel: p.id === chosen.id ? 0.55 + Math.random() * 0.4 : 0,
              }
        );
      });
    }, 3200);
    return () => window.clearInterval(id);
  }, [inMeeting, settings.autoSpeakerSim, settings.autoCaptionsSim, captionsEnabled]);

  const me = useMemo(
    () => participants.find((p) => p.isMe) || participants[0],
    [participants]
  );

  // Refs to prevent stale closures inside live callbacks & async media pipelines
  const meRef = useRef(me);
  meRef.current = me;
  const participantsRef = useRef(participants);
  participantsRef.current = participants;
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const securityRef = useRef(security);
  securityRef.current = security;
  const sidePanelRef = useRef(sidePanel);
  sidePanelRef.current = sidePanel;
  const shareStateRef = useRef(shareState);
  shareStateRef.current = shareState;
  const sessionRoleRef = useRef(sessionRole);
  sessionRoleRef.current = sessionRole;
  const inMeetingRef = useRef(inMeeting);
  inMeetingRef.current = inMeeting;
  const meetingChatRef = useRef(meetingChat);
  meetingChatRef.current = meetingChat;
  const meetingInfoRef = useRef(meetingInfo);
  meetingInfoRef.current = meetingInfo;

  const localCamStreamRef = useRef<MediaStream | null>(null);
  const localAudioStreamRef = useRef<MediaStream | null>(null);
  const remoteScreenStreamRef = useRef<MediaStream | null>(null);
  const liveSessionRef = useRef<LiveSession | null>(null);
  const myLivePeerIdRef = useRef<string>('');
  const leaveTeardownRef = useRef<(msg?: string) => void>(() => {});

  // Poll /api/live/config so the live joinable tunnel URL stays up-to-date
  useEffect(() => {
    let active = true;
    let timer: number | null = null;
    const fetchConfig = async () => {
      try {
        const res = await fetch('/api/live/config', { cache: 'no-store' });
        if (!res.ok) return;
        const data = (await res.json()) as LiveServerConfig;
        if (!active) return;
        setLiveConfig(data);
        if (data.tunnelStatus === 'starting') {
          timer = window.setTimeout(fetchConfig, 2000);
        }
      } catch {
        // ignore if static/offline
      }
    };
    void fetchConfig();
    return () => {
      active = false;
      if (timer) window.clearTimeout(timer);
    };
  }, [inMeeting]);

  const buildJoinLink = useCallback(
    (meetingId: string) => {
      const roomId = normalizeRoomId(meetingId);
      const isLocalhost =
        typeof window !== 'undefined' &&
        (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
      const origin =
        typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5173';
      const base = !isLocalhost
        ? origin
        : liveConfig?.publicUrl || liveConfig?.lanUrl || origin;
      return `${base.replace(/\/$/, '')}/j/${roomId}`;
    },
    [liveConfig]
  );

  // Keep meetingInfo.inviteLink aligned with live server/tunnel URL
  useEffect(() => {
    const nextLink = buildJoinLink(meetingInfo.meetingId);
    setMeetingInfo((prev) =>
      prev.inviteLink === nextLink ? prev : { ...prev, inviteLink: nextLink }
    );
  }, [meetingInfo.meetingId, buildJoinLink]);

  const refreshMediaDevices = useCallback(
    async (requestKind?: 'audio' | 'video' | 'both') => {
      if (requestKind) {
        await requestMediaPermission(requestKind);
      }
      const res = await enumerateMediaDevices();
      setCameras(res.cameras);
      setMicrophones(res.microphones);
      setSpeakers(res.speakers);
      setHasCameraLabels(res.hasCameraLabels);
      setHasMicLabels(res.hasMicLabels);
      setCanSelectSpeaker(res.supportsSinkId);
    },
    []
  );

  useEffect(() => {
    void refreshMediaDevices();
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.addEventListener) return;
    const onChange = () => {
      void refreshMediaDevices();
    };
    navigator.mediaDevices.addEventListener('devicechange', onChange);
    return () => navigator.mediaDevices.removeEventListener('devicechange', onChange);
  }, [refreshMediaDevices]);

  const setRemoteSpeaking = useCallback((peerId: string, speaking: boolean) => {
    setRemoteSpeakingMap((prev) => {
      if (Boolean(prev[peerId]) === speaking) return prev;
      return { ...prev, [peerId]: speaking };
    });
  }, []);

  const updateSettings = useCallback((patch: Partial<ZoomSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const updateSecurity = useCallback((patch: Partial<SecuritySettings>) => {
    setSecurity((prev) => {
      const next = { ...prev, ...patch };
      if (inMeetingRef.current && sessionRoleRef.current === 'host') {
        liveSessionRef.current?.sendHostAction('security', {
          payload: {
            locked: next.lockMeeting,
            waitingRoom: next.enableWaitingRoom,
          },
        });
      }
      return next;
    });
  }, []);

  const openSettingsTab = useCallback((tab: string) => {
    setSettingsInitialTab(tab);
    setActiveModal('settings');
  }, []);

  const openStudioForParticipant = useCallback((id: string | null) => {
    setEditingParticipantId(id);
    setStudioOpen(true);
  }, []);

  // Real microphone capture + input level analyzer (runs when unmuted in meeting or testing mic)
  const needActiveMic = (inMeeting && !me?.muted) || isTestingMic;
  useEffect(() => {
    if (!needActiveMic) {
      setRealMicLevel(0);
      if (localAudioStreamRef.current) {
        localAudioStreamRef.current.getAudioTracks().forEach((t) => {
          t.enabled = false;
        });
        if (!inMeeting) {
          localAudioStreamRef.current.getTracks().forEach((t) => t.stop());
          localAudioStreamRef.current = null;
          setLocalAudioStream(null);
        }
      }
      return;
    }

    let stopped = false;
    let raf = 0;
    let ctx: AudioContext | null = null;

    (async () => {
      try {
        let stream = localAudioStreamRef.current;
        const hasLiveTrack = Boolean(
          stream && stream.getAudioTracks().some((t) => t.readyState === 'live')
        );
        if (!hasLiveTrack) {
          stream = await acquireMicStream(settingsRef.current.selectedMicId, {
            originalSound: settingsRef.current.originalSoundForMusicians,
            suppressNoise: settingsRef.current.suppressBackgroundNoise,
          });
          if (stopped) {
            stream.getTracks().forEach((t) => t.stop());
            return;
          }
          localAudioStreamRef.current = stream;
          setLocalAudioStream(stream);
          void refreshMediaDevices();
        }
        if (!stream) return;
        stream.getAudioTracks().forEach((t) => {
          t.enabled = true;
        });
        const track = stream.getAudioTracks()[0] ?? null;
        await liveSessionRef.current?.setLocalAudioTrack(track);

        const Ctx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (!Ctx) return;
        ctx = new Ctx();
        const src = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        src.connect(analyser);
        const data = new Uint8Array(analyser.frequencyBinCount);
        const loop = () => {
          if (stopped) return;
          analyser.getByteFrequencyData(data);
          let sum = 0;
          for (let i = 0; i < data.length; i++) sum += data[i];
          setRealMicLevel(sum / data.length / 255);
          raf = requestAnimationFrame(loop);
        };
        raf = requestAnimationFrame(loop);
      } catch {
        // microphone unavailable or denied; stay quiet
      }
    })();

    return () => {
      stopped = true;
      if (raf) cancelAnimationFrame(raf);
      ctx?.close().catch(() => {});
    };
  }, [needActiveMic, inMeeting, refreshMediaDevices]);

  // Re-acquire mic stream when audio processing flags change while active
  useEffect(() => {
    if (!localAudioStreamRef.current || (!inMeeting && !isTestingMic)) return;
    let cancelled = false;
    (async () => {
      try {
        localAudioStreamRef.current?.getTracks().forEach((t) => t.stop());
        const nextStream = await acquireMicStream(settings.selectedMicId, {
          originalSound: settings.originalSoundForMusicians,
          suppressNoise: settings.suppressBackgroundNoise,
        });
        if (cancelled) {
          nextStream.getTracks().forEach((t) => t.stop());
          return;
        }
        const shouldMute = inMeetingRef.current && Boolean(meRef.current?.muted) && !isTestingMic;
        nextStream.getAudioTracks().forEach((t) => {
          t.enabled = !shouldMute;
        });
        localAudioStreamRef.current = nextStream;
        setLocalAudioStream(nextStream);
        await liveSessionRef.current?.setLocalAudioTrack(nextStream.getAudioTracks()[0] ?? null);
      } catch {
        // keep silent if denied
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [settings.originalSoundForMusicians, settings.suppressBackgroundNoise]);

  const selectMic = useCallback(
    async (deviceId: string) => {
      updateSettings({ selectedMicId: deviceId });
      const activeOrTesting =
        Boolean(localAudioStreamRef.current) ||
        (inMeetingRef.current && !meRef.current?.muted) ||
        isTestingMic;
      if (activeOrTesting) {
        try {
          localAudioStreamRef.current?.getTracks().forEach((t) => t.stop());
          const stream = await acquireMicStream(deviceId, {
            originalSound: settingsRef.current.originalSoundForMusicians,
            suppressNoise: settingsRef.current.suppressBackgroundNoise,
          });
          const mutedNow = inMeetingRef.current && Boolean(meRef.current?.muted) && !isTestingMic;
          stream.getAudioTracks().forEach((t) => {
            t.enabled = !mutedNow;
          });
          localAudioStreamRef.current = stream;
          setLocalAudioStream(stream);
          await liveSessionRef.current?.setLocalAudioTrack(stream.getAudioTracks()[0] ?? null);
          await refreshMediaDevices();
        } catch (err) {
          showToast(err instanceof Error ? err.message : 'Unable to switch microphone');
          return;
        }
      }
      const chosen = microphones.find((m) => m.deviceId === deviceId);
      showToast(`Microphone: ${chosen?.label || 'Default System Microphone'}`);
    },
    [updateSettings, isTestingMic, microphones, refreshMediaDevices, showToast]
  );

  const selectCamera = useCallback(
    async (deviceId: string) => {
      updateSettings({ selectedCameraId: deviceId });
      if (deviceId === 'virtual-studio') {
        localCamStreamRef.current?.getTracks().forEach((t) => t.stop());
        localCamStreamRef.current = null;
        setLocalCamStream(null);
        await liveSessionRef.current?.setLocalVideoTrack(null);
        liveSessionRef.current?.sendPeerState({ cameraOn: false });
        setParticipants((prev) =>
          prev.map((p) =>
            p.isMe
              ? {
                  ...p,
                  cameraOn: true,
                  videoSource: p.videoMediaId
                    ? p.videoSource === 'none' || p.videoSource === 'live-webcam'
                      ? 'uploaded-image'
                      : p.videoSource
                    : 'procedural',
                }
              : p
          )
        );
        showToast('Camera: Virtual Studio Camera');
        return;
      }

      try {
        localCamStreamRef.current?.getTracks().forEach((t) => t.stop());
        localCamStreamRef.current = null;
        const stream = await acquireCameraStream(deviceId, settingsRef.current.hdVideo);
        localCamStreamRef.current = stream;
        setLocalCamStream(stream);
        setMediaError(null);
        setParticipants((prev) =>
          prev.map((p) =>
            p.isMe ? { ...p, cameraOn: true, videoSource: 'live-webcam' } : p
          )
        );
        await liveSessionRef.current?.setLocalVideoTrack(stream.getVideoTracks()[0] ?? null);
        liveSessionRef.current?.sendPeerState({ cameraOn: true });
        await refreshMediaDevices();
        const chosen = cameras.find((c) => c.deviceId === deviceId);
        showToast(`Camera: ${chosen?.label || 'Default Camera'}`);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to open selected camera';
        setMediaError(msg);
        showToast(msg);
      }
    },
    [updateSettings, cameras, refreshMediaDevices, showToast]
  );

  const selectSpeaker = useCallback(
    (deviceId: string) => {
      updateSettings({ selectedSpeakerId: deviceId });
      const chosen = speakers.find((s) => s.deviceId === deviceId);
      showToast(`Speaker: ${chosen?.label || 'Default System Speaker'}`);
    },
    [updateSettings, speakers, showToast]
  );

  const testSpeaker = useCallback(async () => {
    await playSpeakerTestChime(settingsRef.current.selectedSpeakerId);
    showToast('Playing speaker test chime');
  }, [showToast]);

  const toggleMyVideo = useCallback(async () => {
    const currentMe = meRef.current;
    if (!currentMe) return;
    if (currentMe.cameraOn && currentMe.videoSource === 'live-webcam') {
      localCamStreamRef.current?.getTracks().forEach((t) => t.stop());
      localCamStreamRef.current = null;
      setLocalCamStream(null);
      await liveSessionRef.current?.setLocalVideoTrack(null);
      liveSessionRef.current?.sendPeerState({ cameraOn: false });
      setParticipants((prev) =>
        prev.map((p) => (p.isMe ? { ...p, cameraOn: false, videoSource: 'none' } : p))
      );
      return;
    }
    if (currentMe.cameraOn) {
      setParticipants((prev) => prev.map((p) => (p.isMe ? { ...p, cameraOn: false } : p)));
      return;
    }

    if (settingsRef.current.selectedCameraId === 'virtual-studio') {
      setParticipants((prev) =>
        prev.map((p) =>
          p.isMe
            ? {
                ...p,
                cameraOn: true,
                videoSource: p.videoMediaId
                  ? p.videoSource === 'none' || p.videoSource === 'live-webcam'
                    ? 'uploaded-image'
                    : p.videoSource
                  : 'procedural',
              }
            : p
        )
      );
      return;
    }

    // Try real webcam first, fall back gracefully to uploaded/procedural cam if unavailable
    try {
      const stream = await acquireCameraStream(
        settingsRef.current.selectedCameraId,
        settingsRef.current.hdVideo
      );
      localCamStreamRef.current = stream;
      setLocalCamStream(stream);
      setMediaError(null);
      setParticipants((prev) =>
        prev.map((p) =>
          p.isMe ? { ...p, cameraOn: true, videoSource: 'live-webcam' } : p
        )
      );
      await liveSessionRef.current?.setLocalVideoTrack(stream.getVideoTracks()[0] ?? null);
      liveSessionRef.current?.sendPeerState({ cameraOn: true });
      void refreshMediaDevices();
      return;
    } catch (err) {
      setMediaError(
        err instanceof Error ? err.message : 'Camera access unavailable — using studio virtual camera.'
      );
    }

    liveSessionRef.current?.sendPeerState({ cameraOn: false });
    setParticipants((prev) =>
      prev.map((p) =>
        p.isMe
          ? {
              ...p,
              cameraOn: true,
              videoSource: p.videoMediaId
                ? p.videoSource === 'none'
                  ? 'uploaded-image'
                  : p.videoSource
                : 'procedural',
            }
          : p
      )
    );
    showToast('Hardware camera unavailable — using Virtual Studio Camera');
  }, [refreshMediaDevices, showToast]);

  const toggleMyMute = useCallback(() => {
    const currentMe = meRef.current;
    if (!currentMe) return;
    const nextMuted = !currentMe.muted;
    playZoomSound(nextMuted ? 'mute' : 'unmute');
    if (localAudioStreamRef.current) {
      localAudioStreamRef.current.getAudioTracks().forEach((t) => {
        t.enabled = !nextMuted;
      });
    }
    liveSessionRef.current?.sendPeerState({ muted: nextMuted, speaking: false });
    setParticipants((prev) =>
      prev.map((p) =>
        p.isMe ? { ...p, muted: nextMuted, speaking: nextMuted ? false : p.speaking } : p
      )
    );
  }, []);

  const connectLiveRoom = useCallback(
    (opts: {
      roomId: string;
      meetingId: string;
      topic: string;
      isHost: boolean;
      waitingRoom: boolean;
      initialMuted?: boolean;
      initialCameraOn?: boolean;
    }) => {
      liveSessionRef.current?.disconnect(false);
      liveSessionRef.current = null;
      setRemoteStreams({});
      remoteScreenStreamRef.current = null;
      setRemoteScreenStream(null);
      setRemoteSpeakingMap({});
      setLiveConnectionStatus('connecting');

      const session = new LiveSession({
        onSocketStatus: (st) => {
          if (st === 'error') {
            setLiveConnectionStatus('error');
          }
        },
        onJoined: ({ selfPeerId, room, inWaitingRoom, peers, syntheticParticipants }) => {
          myLivePeerIdRef.current = selfPeerId;
          setMeetingInfo((prev) => ({
            ...prev,
            topic: room.topic || prev.topic,
            meetingId: room.meetingId || prev.meetingId,
            hostName: room.hostName || prev.hostName,
          }));
          setSecurity((prev) => ({
            ...prev,
            lockMeeting: room.locked,
            enableWaitingRoom: room.waitingRoom,
          }));

          const remoteList = peers.map(remotePeerToParticipant);
          if (inWaitingRoom) {
            setLiveConnectionStatus('waiting-room');
          } else {
            setLiveConnectionStatus('connected');
            setPendingJoinRoomId(null);
          }

          setParticipants((prev) => {
            const self = prev.find((p) => p.isMe) || INITIAL_PARTICIPANTS[0];
            if (opts.isHost) {
              const locals = prev.filter((p) => !p.isMe && !p.isRemote);
              return [self, ...locals, ...remoteList];
            }
            const synthetics = hydrateSyntheticRoster(syntheticParticipants);
            return [self, ...synthetics, ...remoteList];
          });

          const audioTrack = localAudioStreamRef.current?.getAudioTracks()[0] ?? null;
          const videoTrack = localCamStreamRef.current?.getVideoTracks()[0] ?? null;
          if (audioTrack) void session.setLocalAudioTrack(audioTrack);
          if (videoTrack) void session.setLocalVideoTrack(videoTrack);
          if (opts.isHost) {
            const synthetics = serializeSyntheticRoster(participantsRef.current);
            if (synthetics.length > 0) {
              session.sendHostAction('sync-synthetic', { payload: synthetics });
            }
          }
        },
        onAdmitted: ({ room, peers, syntheticParticipants }) => {
          setLiveConnectionStatus('connected');
          setPendingJoinRoomId(null);
          setInMeeting(true);
          setActiveWindowTab('meeting');
          setMyStatus('in-meeting');
          playZoomSound('join');
          setMeetingInfo((prev) => ({
            ...prev,
            topic: room.topic || prev.topic,
            hostName: room.hostName || prev.hostName,
          }));
          const remoteList = peers.map(remotePeerToParticipant);
          const synthetics = hydrateSyntheticRoster(syntheticParticipants);
          setParticipants((prev) => {
            const self = prev.find((p) => p.isMe) || INITIAL_PARTICIPANTS[0];
            return [self, ...synthetics, ...remoteList];
          });
          showToast('Host admitted you to the meeting');
        },
        onMovedToWaitingRoom: () => {
          setLiveConnectionStatus('waiting-room');
          setRemoteStreams({});
          remoteScreenStreamRef.current = null;
          setRemoteScreenStream(null);
          setRemoteSpeakingMap({});
          setParticipants((prev) => prev.filter((p) => p.isMe));
          setPendingJoinRoomId(normalizeRoomId(meetingInfoRef.current.meetingId));
          showToast('The host placed you in the Waiting Room');
        },
        onPeerJoined: (peer) => {
          const converted = remotePeerToParticipant(peer);
          setParticipants((prev) => {
            const exists = prev.some((p) => p.id === peer.peerId);
            return exists
              ? prev.map((p) => (p.id === peer.peerId ? { ...p, ...converted } : p))
              : [...prev, converted];
          });
          playZoomSound(peer.inWaitingRoom ? 'waitingRoom' : 'join');
          showToast(
            peer.inWaitingRoom
              ? `${peer.name} entered the Waiting Room`
              : `${peer.name} joined the meeting`
          );
        },
        onPeerUpdated: (peerId, patch) => {
          setParticipants((prev) =>
            prev.map((p) => {
              if (p.id !== peerId) return p;
              return {
                ...p,
                ...(patch.name !== undefined ? { name: patch.name } : {}),
                ...(patch.avatarColor !== undefined ? { avatarColor: patch.avatarColor } : {}),
                ...(patch.muted !== undefined ? { muted: patch.muted } : {}),
                ...(patch.cameraOn !== undefined ? { cameraOn: patch.cameraOn } : {}),
                ...(patch.handRaised !== undefined
                  ? {
                      handRaised: patch.handRaised,
                      handRaisedAt: patch.handRaised ? Date.now() : undefined,
                    }
                  : {}),
                ...(patch.speaking !== undefined ? { speaking: patch.speaking } : {}),
                ...(patch.inWaitingRoom !== undefined ? { inWaitingRoom: patch.inWaitingRoom } : {}),
              };
            })
          );
          if (patch.screenSharing === false && shareStateRef.current.sharerId === peerId) {
            remoteScreenStreamRef.current = null;
            setRemoteScreenStream(null);
            setShareState({
              active: false,
              paused: false,
              sharerId: '',
              sharerName: '',
              mode: 'screen',
              title: '',
              annotating: false,
            });
          }
        },
        onPeerLeft: (peerId) => {
          const leaving = participantsRef.current.find((p) => p.id === peerId);
          setParticipants((prev) => prev.filter((p) => p.id !== peerId));
          setRemoteStreams((prev) => {
            if (!prev[peerId]) return prev;
            const next = { ...prev };
            delete next[peerId];
            return next;
          });
          setRemoteSpeakingMap((prev) => {
            if (!(peerId in prev)) return prev;
            const next = { ...prev };
            delete next[peerId];
            return next;
          });
          if (shareStateRef.current.sharerId === peerId) {
            remoteScreenStreamRef.current = null;
            setRemoteScreenStream(null);
            setShareState({
              active: false,
              paused: false,
              sharerId: '',
              sharerName: '',
              mode: 'screen',
              title: '',
              annotating: false,
            });
          }
          playZoomSound('leave');
          if (leaving) {
            showToast(`${leaving.name} left the meeting`);
          }
        },
        onRemoteStream: (peerId, stream) => {
          setRemoteStreams((prev) => ({ ...prev, [peerId]: stream }));
        },
        onRemoteScreenStream: (peerId, stream) => {
          remoteScreenStreamRef.current = stream;
          setRemoteScreenStream(stream);
          if (stream) {
            const peer = participantsRef.current.find((p) => p.id === peerId);
            setShareState({
              active: true,
              paused: false,
              sharerId: peerId,
              sharerName: peer?.name || 'Participant',
              mode: 'screen',
              title: 'Shared Screen',
              annotating: false,
            });
          } else if (shareStateRef.current.sharerId === peerId) {
            setShareState({
              active: false,
              paused: false,
              sharerId: '',
              sharerName: '',
              mode: 'screen',
              title: '',
              annotating: false,
            });
          }
        },
        onConnectionState: (peerId, state) => {
          setParticipants((prev) =>
            prev.map((p) => (p.id === peerId ? { ...p, connectionState: state } : p))
          );
        },
        onChat: (fromPeerId, incoming) => {
          const isToMe = incoming.recipientId === myLivePeerIdRef.current;
          const normalized: ChatMessage = {
            ...incoming,
            senderId: fromPeerId || incoming.senderId,
            recipientId: isToMe ? meRef.current?.id || 'me' : incoming.recipientId,
            recipientName: isToMe ? meRef.current?.name || 'You' : incoming.recipientName,
          };
          setMeetingChat((prev) => {
            if (prev.some((m) => m.id === normalized.id)) return prev;
            return [...prev, normalized];
          });
          playZoomSound('chat');
          if (sidePanelRef.current !== 'chat') {
            setUnreadMeetingChat((c) => c + 1);
          }
        },
        onReaction: (fromPeerId, emoji, senderName) => {
          playZoomSound('reaction');
          const now = Date.now();
          setParticipants((prev) =>
            prev.map((p) =>
              p.id === fromPeerId ? { ...p, reaction: { emoji, timestamp: now } } : p
            )
          );
          const floatItem: FloatingReactionItem = {
            id: `fr-${now}-${Math.random()}`,
            emoji,
            senderName,
            xPercent: 12 + Math.random() * 76,
            createdAt: now,
          };
          setFloatingReactions((prev) => [...prev.slice(-18), floatItem]);
          window.setTimeout(() => {
            setFloatingReactions((prev) => prev.filter((f) => f.id !== floatItem.id));
          }, 3300);
          window.setTimeout(() => {
            setParticipants((prev) =>
              prev.map((p) =>
                p.id === fromPeerId && p.reaction?.timestamp === now
                  ? { ...p, reaction: undefined }
                  : p
              )
            );
          }, 9500);
        },
        onRoomUpdated: (patch) => {
          setSecurity((prev) => ({
            ...prev,
            ...(patch.locked !== undefined ? { lockMeeting: patch.locked } : {}),
            ...(patch.waitingRoom !== undefined ? { enableWaitingRoom: patch.waitingRoom } : {}),
          }));
        },
        onSyntheticSync: (rawList) => {
          if (sessionRoleRef.current !== 'guest') return;
          const hydrated = hydrateSyntheticRoster(rawList);
          setParticipants((prev) => {
            const self = prev.find((p) => p.isMe) || INITIAL_PARTICIPANTS[0];
            const remotes = prev.filter((p) => p.isRemote);
            return [self, ...hydrated, ...remotes];
          });
        },
        onForceMute: () => {
          if (localAudioStreamRef.current) {
            localAudioStreamRef.current.getAudioTracks().forEach((t) => {
              t.enabled = false;
            });
          }
          setParticipants((prev) =>
            prev.map((p) => (p.isMe ? { ...p, muted: true, speaking: false } : p))
          );
          showToast('The host muted your microphone');
        },
        onKicked: (reason) => {
          leaveTeardownRef.current(reason || 'You were removed from the meeting');
        },
        onRoomEnded: () => {
          leaveTeardownRef.current('The host ended the meeting for all participants');
        },
        onRoomError: (msg) => {
          setLiveConnectionStatus('error');
          showToast(msg);
        },
      });

      liveSessionRef.current = session;
      const currentMe = meRef.current;
      session.connect({
        roomId: normalizeRoomId(opts.roomId),
        meetingId: opts.meetingId,
        topic: opts.topic,
        waitingRoom: opts.waitingRoom,
        peer: {
          name: currentMe?.name || (opts.isHost ? 'You (Host)' : 'Guest'),
          avatarColor: currentMe?.avatarColor || '#0E72ED',
          role: opts.isHost ? 'host' : 'participant',
          isHost: opts.isHost,
          muted: opts.initialMuted ?? Boolean(currentMe?.muted),
          cameraOn: opts.initialCameraOn ?? (Boolean(currentMe?.cameraOn) && currentMe?.videoSource === 'live-webcam'),
          handRaised: Boolean(currentMe?.handRaised),
        },
      });
    },
    [showToast]
  );

  // Sync host's custom studio roster to live guests (debounced)
  useEffect(() => {
    if (!inMeeting || sessionRole !== 'host' || liveConnectionStatus !== 'connected') return;
    const timer = window.setTimeout(() => {
      liveSessionRef.current?.sendHostAction('sync-synthetic', {
        payload: serializeSyntheticRoster(participants),
      });
    }, 250);
    return () => window.clearTimeout(timer);
  }, [participants, inMeeting, sessionRole, liveConnectionStatus]);

  const startNewMeeting = useCallback(
    (opts?: {
      topic?: string;
      withVideo?: boolean;
      openShare?: boolean;
      meetingId?: string;
      preserveSelfState?: boolean;
    }) => {
      const mId = opts?.meetingId?.trim() || meetingInfoRef.current.meetingId || '842 9104 3318';
      const topic = opts?.topic || 'Zoom Workplace Meeting';
      const muteJoin = !opts?.preserveSelfState && settingsRef.current.muteMicOnJoin;

      setSessionRole('host');
      setPendingJoinRoomId(null);
      setMeetingInfo((prev) => ({
        ...prev,
        topic,
        meetingId: mId,
        hostName: meRef.current?.name || 'You (Host)',
        inviteLink: buildJoinLink(mId),
        startedAt: Date.now(),
      }));
      setInMeeting(true);
      setActiveWindowTab('meeting');
      setMyStatus('in-meeting');
      setMeetingElapsedSec(0);
      playZoomSound('join');
      if (muteJoin) {
        setParticipants((prev) => prev.map((p) => (p.isMe ? { ...p, muted: true } : p)));
      }

      connectLiveRoom({
        roomId: normalizeRoomId(mId),
        meetingId: mId,
        topic,
        isHost: true,
        waitingRoom: securityRef.current.enableWaitingRoom,
        initialMuted: muteJoin ? true : Boolean(meRef.current?.muted),
        initialCameraOn:
          Boolean(meRef.current?.cameraOn) && meRef.current?.videoSource === 'live-webcam',
      });

      if (opts?.withVideo && !opts?.preserveSelfState && meRef.current && !meRef.current.cameraOn) {
        setTimeout(() => {
          void toggleMyVideo();
        }, 80);
      }
      if (opts?.openShare) {
        setActiveModal('share');
      }
    },
    [buildJoinLink, connectLiveRoom, toggleMyVideo]
  );

  const joinLiveMeeting = useCallback(
    async (opts: {
      roomId: string;
      topic?: string;
      displayName?: string;
      audioOn: boolean;
      videoOn: boolean;
    }) => {
      const roomId = normalizeRoomId(opts.roomId);
      const formattedId = formatMeetingId(roomId);
      const cleanName = opts.displayName?.trim() || meRef.current?.name || 'Guest';

      setSessionRole('guest');
      setIsTestingMic(false);

      // Prepare hardware audio/video tracks before signaling if requested
      if (opts.audioOn && !localAudioStreamRef.current) {
        try {
          const aStream = await acquireMicStream(settingsRef.current.selectedMicId, {
            originalSound: settingsRef.current.originalSoundForMusicians,
            suppressNoise: settingsRef.current.suppressBackgroundNoise,
          });
          localAudioStreamRef.current = aStream;
          setLocalAudioStream(aStream);
        } catch {
          // mic unavailable; continue muted/quiet
        }
      } else if (!opts.audioOn && localAudioStreamRef.current) {
        localAudioStreamRef.current.getAudioTracks().forEach((t) => {
          t.enabled = false;
        });
      }

      let hasLiveCam = Boolean(
        localCamStreamRef.current &&
          localCamStreamRef.current.getVideoTracks().some((t) => t.readyState === 'live')
      );
      if (opts.videoOn && !hasLiveCam && settingsRef.current.selectedCameraId !== 'virtual-studio') {
        try {
          const vStream = await acquireCameraStream(
            settingsRef.current.selectedCameraId,
            settingsRef.current.hdVideo
          );
          localCamStreamRef.current = vStream;
          setLocalCamStream(vStream);
          hasLiveCam = true;
          setMediaError(null);
        } catch (err) {
          setMediaError(
            err instanceof Error ? err.message : 'Camera access unavailable'
          );
        }
      } else if (!opts.videoOn && localCamStreamRef.current) {
        localCamStreamRef.current.getTracks().forEach((t) => t.stop());
        localCamStreamRef.current = null;
        setLocalCamStream(null);
        hasLiveCam = false;
      }

      setParticipants((prev) => {
        const self = prev.find((p) => p.isMe) || INITIAL_PARTICIPANTS[0];
        return [
          {
            ...self,
            name: cleanName,
            role: 'participant',
            muted: !opts.audioOn,
            cameraOn: opts.videoOn && hasLiveCam,
            videoSource: opts.videoOn && hasLiveCam ? 'live-webcam' : 'none',
          },
        ];
      });

      setMeetingInfo((prev) => ({
        ...prev,
        topic: opts.topic || `Meeting ${formattedId}`,
        meetingId: formattedId,
        inviteLink: buildJoinLink(roomId),
        startedAt: Date.now(),
      }));

      setInMeeting(true);
      setActiveWindowTab('meeting');
      setMyStatus('in-meeting');
      setMeetingElapsedSec(0);
      playZoomSound('join');

      connectLiveRoom({
        roomId,
        meetingId: formattedId,
        topic: opts.topic || `Meeting ${formattedId}`,
        isHost: false,
        waitingRoom: false,
        initialMuted: !opts.audioOn,
        initialCameraOn: opts.videoOn && hasLiveCam,
      });
    },
    [buildJoinLink, connectLiveRoom]
  );

  const joinMeetingById = useCallback(
    (meetingId: string, displayName?: string, audioOn = true, videoOn = false) => {
      void joinLiveMeeting({
        roomId: normalizeRoomId(meetingId),
        displayName,
        audioOn,
        videoOn,
      });
    },
    [joinLiveMeeting]
  );

  const leaveMeeting = useCallback(
    (endForAll = false) => {
      playZoomSound('leave');
      const wasGuest = sessionRoleRef.current === 'guest';
      liveSessionRef.current?.disconnect(Boolean(endForAll && !wasGuest));
      liveSessionRef.current = null;
      myLivePeerIdRef.current = '';
      setLiveConnectionStatus('idle');
      setPendingJoinRoomId(null);
      setIsTestingMic(false);

      if (
        typeof window !== 'undefined' &&
        (window.location.pathname.startsWith('/j/') || window.location.search.includes('join='))
      ) {
        window.history.replaceState({}, '', '/');
      }

      localCamStreamRef.current?.getTracks().forEach((t) => t.stop());
      localCamStreamRef.current = null;
      setLocalCamStream(null);

      localAudioStreamRef.current?.getTracks().forEach((t) => t.stop());
      localAudioStreamRef.current = null;
      setLocalAudioStream(null);

      localScreenStream?.getTracks().forEach((t) => t.stop());
      setLocalScreenStream(null);
      remoteScreenStreamRef.current = null;
      setRemoteScreenStream(null);
      setRemoteStreams({});
      setRemoteSpeakingMap({});

      setShareState({
        active: false,
        paused: false,
        sharerId: '',
        sharerName: '',
        mode: 'screen',
        title: '',
        annotating: false,
      });
      setRecordingState('idle');
      setRecordingElapsedSec(0);
      setInMeeting(false);
      setActiveWindowTab('hub');
      setSidePanel(null);
      setMyStatus('available');
      setBreakoutOpen(false);
      setCurrentBreakoutRoomId(null);

      if (wasGuest) {
        setSessionRole('host');
        setParticipants(loadSavedRoster());
      } else {
        setParticipants((prev) =>
          prev
            .filter((p) => !p.isRemote)
            .map((p) => (p.isMe ? { ...p, cameraOn: false, speaking: false } : p))
        );
      }

      showToast(endForAll ? 'Meeting ended for all participants' : 'You left the meeting');
    },
    [localScreenStream, showToast]
  );

  leaveTeardownRef.current = (msg?: string) => {
    leaveMeeting(false);
    if (msg) showToast(msg);
  };

  // Recording
  const toggleRecording = useCallback(
    (action?: 'start' | 'pause' | 'resume' | 'stop') => {
      const next =
        action ||
        (recordingState === 'idle'
          ? 'start'
          : recordingState === 'recording'
            ? 'pause'
            : 'resume');
      if (next === 'start') {
        setRecordingState('recording');
        setRecordingElapsedSec(0);
        playZoomSound('recordStart');
        showToast('Recording in progress');
      } else if (next === 'pause') {
        setRecordingState('paused');
        showToast('Recording paused');
      } else if (next === 'resume') {
        setRecordingState('recording');
        showToast('Recording resumed');
      } else if (next === 'stop') {
        const mins = Math.floor(recordingElapsedSec / 60);
        const secs = recordingElapsedSec % 60;
        const dur = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
        setScheduledMeetings((prev) => [
          {
            id: `rec-${Date.now()}`,
            meetingNumber: meetingInfo.meetingId,
            topic: `${meetingInfo.topic} (Recording)`,
            startTime: 'Just now',
            durationMinutes: Math.max(1, Math.ceil(recordingElapsedSec / 60)),
            passcode: meetingInfo.passcode,
            hostName: meetingInfo.hostName,
            waitingRoom: false,
            status: 'recorded',
            recordedDuration: dur,
            recordedDate: 'Today',
            recordedSize: `${Math.max(4, Math.round(recordingElapsedSec * 1.8))} MB`,
          },
          ...prev,
        ]);
        setRecordingState('idle');
        setRecordingElapsedSec(0);
        playZoomSound('recordStop');
        showToast('Recording saved to Meetings > Recorded');
      }
    },
    [recordingState, recordingElapsedSec, meetingInfo, showToast]
  );

  // Screen Share
  const startLocalScreenShare = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getDisplayMedia({
        video: true,
        audio: false,
      });
      stream.getVideoTracks()[0]?.addEventListener('ended', () => {
        setLocalScreenStream(null);
        void liveSessionRef.current?.setLocalScreenStream(null);
        setShareState((s) => ({ ...s, active: false, annotating: false }));
      });
      setLocalScreenStream(stream);
      await liveSessionRef.current?.setLocalScreenStream(stream, 'Screen');
      setShareState({
        active: true,
        paused: false,
        sharerId: me?.id || 'me',
        sharerName: me?.name || 'You',
        mode: 'screen',
        title: 'Screen',
        annotating: false,
      });
      setActiveModal(null);
    } catch {
      showToast('Screen share permission cancelled');
    }
  }, [me, showToast]);

  const startWhiteboardShare = useCallback(() => {
    localScreenStream?.getTracks().forEach((t) => t.stop());
    setLocalScreenStream(null);
    void liveSessionRef.current?.setLocalScreenStream(null);
    setShareState({
      active: true,
      paused: false,
      sharerId: me?.id || 'me',
      sharerName: me?.name || 'You',
      mode: 'whiteboard',
      title: 'Zoom Whiteboard',
      annotating: false,
    });
    setActiveModal(null);
  }, [me, localScreenStream]);

  const startCustomMediaShare = useCallback(
    (
      mode: 'image' | 'video' | 'slides',
      title: string,
      urlOrSlides: string | string[],
      sharer?: Participant
    ) => {
      localScreenStream?.getTracks().forEach((t) => t.stop());
      setLocalScreenStream(null);
      void liveSessionRef.current?.setLocalScreenStream(null);
      const who = sharer || me;
      setShareState({
        active: true,
        paused: false,
        sharerId: who?.id || 'me',
        sharerName: who?.name || 'You',
        mode,
        mediaUrl: typeof urlOrSlides === 'string' ? urlOrSlides : undefined,
        slides: Array.isArray(urlOrSlides) ? urlOrSlides : undefined,
        slideIndex: 0,
        title,
        annotating: false,
      });
      setActiveModal(null);
    },
    [me, localScreenStream]
  );

  const setShareSlideIndex = useCallback((idx: number) => {
    setShareState((s) => ({ ...s, slideIndex: idx }));
  }, []);

  const toggleSharePause = useCallback(() => {
    setShareState((s) => ({ ...s, paused: !s.paused }));
  }, []);

  const toggleAnnotate = useCallback(() => {
    setShareState((s) => ({ ...s, annotating: !s.annotating }));
  }, []);

  const stopShare = useCallback(() => {
    localScreenStream?.getTracks().forEach((t) => t.stop());
    setLocalScreenStream(null);
    void liveSessionRef.current?.setLocalScreenStream(null);
    setShareState({
      active: false,
      paused: false,
      sharerId: '',
      sharerName: '',
      mode: 'screen',
      title: '',
      annotating: false,
    });
  }, [localScreenStream]);

  // Custom People CRUD
  const addParticipant = useCallback(
    (input: Omit<Participant, 'id' | 'audioLevel'> & { id?: string }): Participant => {
      const id = input.id || `p-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
      const created: Participant = {
        ...input,
        id,
        audioLevel: input.speaking ? 0.7 : 0,
        avatarColor: input.avatarColor || pickAvatarColor(input.name + id),
        proceduralSeed: input.proceduralSeed ?? Math.floor(Math.random() * 99999),
        proceduralScene:
          input.proceduralScene ?? SCENES[Math.floor(Math.random() * SCENES.length)],
      };
      setParticipants((prev) => [...prev, created]);
      if (created.inWaitingRoom) {
        playZoomSound('waitingRoom');
      }
      return created;
    },
    []
  );

  const replaceParticipants = useCallback((next: Participant[]) => {
    setParticipants((prev) => {
      const remotes = prev.filter((p) => p.isRemote && !next.some((n) => n.id === p.id));
      return [...next, ...remotes];
    });
    setGalleryPage(0);
  }, []);

  const bulkAddParticipants = useCallback((opts: BulkAddOptions) => {
    const count = Math.max(1, Math.min(250, opts.count));
    const names = (opts.customNames || []).map((n) => n.trim()).filter(Boolean);
    setParticipants((prev) => {
      const existingCount = prev.length;
      const next: Participant[] = [];
      for (let i = 0; i < count; i++) {
        const name =
          names[i] ||
          `${SAMPLE_NAMES_POOL[(existingCount + i) % SAMPLE_NAMES_POOL.length]}${
            existingCount + i >= SAMPLE_NAMES_POOL.length
              ? ` ${Math.floor((existingCount + i) / SAMPLE_NAMES_POOL.length) + 1}`
              : ''
          }`;
        const camOn = Math.random() * 100 < opts.onCamPercent;
        const muted = Math.random() * 100 < opts.mutedPercent;
        const seed = Math.floor(Math.random() * 1000000);
        const id = `p-${Date.now()}-${i}-${Math.floor(Math.random() * 1000)}`;
        next.push({
          id,
          name,
          role: opts.role || 'participant',
          cameraOn: camOn,
          videoSource: 'procedural',
          avatarColor: pickAvatarColor(name + id),
          virtualBg: 'none',
          proceduralSeed: seed,
          proceduralScene: SCENES[(existingCount + i) % SCENES.length],
          muted,
          speaking: false,
          audioLevel: 0,
          handRaised: false,
          inWaitingRoom: Boolean(opts.inWaitingRoom),
          audioConnected: true,
          connectionQuality: 'good',
        });
      }
      return [...prev, ...next];
    });
    showToast(`Added ${count} custom ${count === 1 ? 'person' : 'people'}`);
  }, [showToast]);

  const updateParticipant = useCallback((id: string, patch: Partial<Participant>) => {
    if (meRef.current && id === meRef.current.id) {
      const livePatch: Record<string, unknown> = {};
      if (patch.name !== undefined) livePatch.name = patch.name;
      if (patch.avatarColor !== undefined) livePatch.avatarColor = patch.avatarColor;
      if (Object.keys(livePatch).length > 0) {
        liveSessionRef.current?.sendPeerState(livePatch);
      }
    }
    setParticipants((prev) =>
      prev.map((p) => {
        if (p.id !== id) return p;
        const updated = { ...p, ...patch };
        if (patch.speaking !== undefined) {
          updated.audioLevel = patch.speaking ? 0.65 + Math.random() * 0.3 : 0;
        }
        return updated;
      })
    );
  }, []);

  const removeParticipant = useCallback((id: string) => {
    const target = participantsRef.current.find((p) => p.id === id);
    if (target?.isMe) return;
    if (target?.isRemote && sessionRoleRef.current === 'host') {
      liveSessionRef.current?.sendHostAction('remove', { targetPeerId: id });
    }
    setParticipants((prev) => {
      const found = prev.find((p) => p.id === id);
      if (found?.isMe) return prev;
      if (found?.videoMediaId) deleteMediaBlob(found.videoMediaId);
      if (found?.avatarMediaId) deleteMediaBlob(found.avatarMediaId);
      return prev.filter((p) => p.id !== id);
    });
  }, []);

  const clearCustomPeople = useCallback(() => {
    setParticipants((prev) => {
      prev.forEach((p) => {
        if (!p.isMe && !p.isRemote) {
          if (p.videoMediaId) deleteMediaBlob(p.videoMediaId);
          if (p.avatarMediaId) deleteMediaBlob(p.avatarMediaId);
        }
      });
      return prev.filter((p) => p.isMe || p.isRemote);
    });
    setGalleryPage(0);
    showToast('Removed all custom participants');
  }, [showToast]);

  const loadRosterPreset = useCallback(
    (preset: '1on1' | 'standup' | 'classroom' | 'townhall') => {
      setGalleryPage(0);
      setParticipants((prev) => {
        const self = prev.find((p) => p.isMe) || INITIAL_PARTICIPANTS[0];
        const remotes = prev.filter((p) => p.isRemote);
        if (preset === '1on1') {
          return [self, INITIAL_PARTICIPANTS[1], ...remotes];
        }
        if (preset === 'standup') {
          return [self, ...INITIAL_PARTICIPANTS.slice(1), ...remotes];
        }
        const total = preset === 'classroom' ? 29 : 54;
        const list: Participant[] = [self];
        for (let i = 0; i < total; i++) {
          const name =
            SAMPLE_NAMES_POOL[i % SAMPLE_NAMES_POOL.length] +
            (i >= SAMPLE_NAMES_POOL.length ? ` ${Math.floor(i / SAMPLE_NAMES_POOL.length) + 1}` : '');
          const camOn = i % 3 !== 2; // ~66% on-cam, ~33% off-cam
          list.push({
            id: `preset-${preset}-${i}`,
            name,
            role: i === 0 ? 'co-host' : 'participant',
            cameraOn: camOn,
            videoSource: 'procedural',
            avatarColor: pickAvatarColor(name + i),
            proceduralSeed: 1000 + i * 73,
            proceduralScene: SCENES[i % SCENES.length],
            muted: i !== 0,
            speaking: i === 0,
            audioLevel: i === 0 ? 0.72 : 0,
            handRaised: i === 4 || i === 11,
            handRaisedAt: Date.now() - i * 1000,
            audioConnected: true,
            connectionQuality: 'good',
          });
        }
        return [...list, ...remotes];
      });
      showToast(`Loaded ${preset} preset`);
    },
    [showToast]
  );

  const exportRosterJson = useCallback(() => {
    const clean = participants
      .filter((p) => !p.isRemote)
      .map(({ videoUrl, avatarUrl, audioLevel, ...rest }) => rest);
    return JSON.stringify(clean, null, 2);
  }, [participants]);

  const importRosterJson = useCallback(
    (raw: string): number => {
      try {
        const arr = JSON.parse(raw) as Participant[];
        if (!Array.isArray(arr)) return 0;
        const self = participants.find((p) => p.isMe) || INITIAL_PARTICIPANTS[0];
        const remotes = participants.filter((p) => p.isRemote);
        const imported = arr
          .filter((p) => !p.isMe && !p.isRemote && p.name)
          .map((p, idx) => ({
            ...p,
            id: p.id || `imp-${Date.now()}-${idx}`,
            audioLevel: 0,
            avatarColor: p.avatarColor || pickAvatarColor(p.name),
            videoSource: p.videoSource || 'procedural',
            proceduralSeed: p.proceduralSeed ?? 500 + idx * 31,
            proceduralScene: p.proceduralScene || SCENES[idx % SCENES.length],
          }));
        setParticipants([self, ...imported, ...remotes]);
        showToast(`Imported ${imported.length} participants`);
        return imported.length;
      } catch {
        return 0;
      }
    },
    [participants, showToast]
  );

  const toggleParticipantCamera = useCallback(
    (id: string) => {
      if (me && id === me.id) {
        toggleMyVideo();
        return;
      }
      setParticipants((prev) =>
        prev.map((p) => {
          if (p.id !== id || p.isRemote) return p;
          const nextOn = !p.cameraOn;
          return {
            ...p,
            cameraOn: nextOn,
            videoSource: nextOn && p.videoSource === 'none' ? 'procedural' : p.videoSource,
          };
        })
      );
    },
    [me, toggleMyVideo]
  );

  const toggleParticipantMute = useCallback(
    (id: string) => {
      if (me && id === me.id) {
        toggleMyMute();
        return;
      }
      const target = participantsRef.current.find((p) => p.id === id);
      if (target?.isRemote) {
        if (target.muted) {
          showToast(`Asked ${target.name} to unmute`);
          return;
        }
        if (sessionRoleRef.current === 'host') {
          liveSessionRef.current?.sendHostAction('mute', { targetPeerId: id });
        } else {
          return;
        }
      }
      setParticipants((prev) =>
        prev.map((p) =>
          p.id === id
            ? { ...p, muted: !p.muted, speaking: !p.muted ? false : p.speaking }
            : p
        )
      );
    },
    [me, toggleMyMute, showToast]
  );

  const toggleParticipantSpeaking = useCallback((id: string) => {
    setParticipants((prev) =>
      prev.map((p) => {
        if (p.id !== id) return p;
        const nextSpeaking = !p.speaking;
        return {
          ...p,
          speaking: nextSpeaking,
          muted: nextSpeaking ? false : p.muted,
          audioLevel: nextSpeaking ? 0.78 : 0,
        };
      })
    );
  }, []);

  const toggleParticipantHand = useCallback((id: string) => {
    setParticipants((prev) =>
      prev.map((p) => {
        if (p.id !== id) return p;
        const next = !p.handRaised;
        if (next) playZoomSound('handRaise');
        if (p.isMe) {
          liveSessionRef.current?.sendPeerState({ handRaised: next });
        }
        return {
          ...p,
          handRaised: next,
          handRaisedAt: next ? Date.now() : undefined,
        };
      })
    );
  }, []);

  const lowerAllHands = useCallback(() => {
    if (meRef.current?.handRaised) {
      liveSessionRef.current?.sendPeerState({ handRaised: false });
    }
    setParticipants((prev) =>
      prev.map((p) => ({ ...p, handRaised: false, handRaisedAt: undefined }))
    );
    showToast('Lowered all hands');
  }, [showToast]);

  const muteAllParticipants = useCallback(() => {
    if (sessionRoleRef.current === 'host') {
      liveSessionRef.current?.sendHostAction('mute-all');
    }
    setParticipants((prev) =>
      prev.map((p) => (p.isMe ? p : { ...p, muted: true, speaking: false, audioLevel: 0 }))
    );
    showToast('Muted all current and new participants');
  }, [showToast]);

  const setAllCameras = useCallback(
    (on: boolean) => {
      setParticipants((prev) =>
        prev.map((p) =>
          p.isMe || p.isRemote
            ? p
            : {
                ...p,
                cameraOn: on,
                videoSource: on && p.videoSource === 'none' ? 'procedural' : p.videoSource,
              }
        )
      );
      showToast(on ? 'Turned all custom cameras On' : 'Turned all custom cameras Off');
    },
    [showToast]
  );

  const admitParticipant = useCallback((id: string) => {
    playZoomSound('join');
    const target = participantsRef.current.find((p) => p.id === id);
    if (target?.isRemote && sessionRoleRef.current === 'host') {
      liveSessionRef.current?.sendHostAction('admit', { targetPeerId: id });
    }
    setParticipants((prev) =>
      prev.map((p) => (p.id === id ? { ...p, inWaitingRoom: false } : p))
    );
  }, []);

  const admitAllWaiting = useCallback(() => {
    playZoomSound('join');
    if (sessionRoleRef.current === 'host') {
      liveSessionRef.current?.sendHostAction('admit-all');
    }
    setParticipants((prev) => prev.map((p) => ({ ...p, inWaitingRoom: false })));
    showToast('Admitted all participants from Waiting Room');
  }, [showToast]);

  const sendToWaitingRoom = useCallback((id: string) => {
    const target = participantsRef.current.find((p) => p.id === id);
    if (target?.isRemote && sessionRoleRef.current === 'host') {
      liveSessionRef.current?.sendHostAction('waiting-room', { targetPeerId: id });
    }
    setParticipants((prev) =>
      prev.map((p) =>
        p.id === id && !p.isMe
          ? { ...p, inWaitingRoom: true, speaking: false, pinned: false, spotlighted: false }
          : p
      )
    );
  }, []);

  const triggerReaction = useCallback(
    (participantId: string, emoji: string) => {
      playZoomSound('reaction');
      const sender = participants.find((p) => p.id === participantId) || me;
      const now = Date.now();
      if (participantId === me?.id || sender?.isMe) {
        liveSessionRef.current?.sendReaction(emoji, sender?.name || 'Participant');
      }
      setParticipants((prev) =>
        prev.map((p) =>
          p.id === participantId ? { ...p, reaction: { emoji, timestamp: now } } : p
        )
      );
      const floatItem: FloatingReactionItem = {
        id: `fr-${now}-${Math.random()}`,
        emoji,
        senderName: sender?.name || 'Participant',
        xPercent: 12 + Math.random() * 76,
        createdAt: now,
      };
      setFloatingReactions((prev) => [...prev.slice(-18), floatItem]);

      window.setTimeout(() => {
        setFloatingReactions((prev) => prev.filter((f) => f.id !== floatItem.id));
      }, 3300);

      window.setTimeout(() => {
        setParticipants((prev) =>
          prev.map((p) =>
            p.id === participantId && p.reaction?.timestamp === now
              ? { ...p, reaction: undefined }
              : p
          )
        );
      }, 9500);
    },
    [participants, me]
  );

  // Meeting Chat
  const addCaptionLine = useCallback(
    (speakerId: string, text: string) => {
      const p = participants.find((x) => x.id === speakerId) || me;
      if (!p || !text.trim()) return;
      setCaptions((prev) => [
        ...prev.slice(-60),
        {
          id: `cap-${Date.now()}-${Math.random()}`,
          speakerId: p.id,
          speakerName: p.name,
          speakerColor: p.avatarColor,
          text: text.trim(),
          timestamp: Date.now(),
        },
      ]);
    },
    [participants, me]
  );

  const sendMeetingChat = useCallback(
    (opts: {
      senderId: string;
      recipientId: 'everyone' | string;
      text: string;
      replyToId?: string;
      attachmentName?: string;
      attachmentSize?: string;
    }) => {
      const sender = participants.find((p) => p.id === opts.senderId) || me;
      const recipient =
        opts.recipientId === 'everyone'
          ? 'Everyone'
          : participants.find((p) => p.id === opts.recipientId)?.name || 'Participant';
      const replyTarget = opts.replyToId
        ? meetingChat.find((m) => m.id === opts.replyToId)
        : undefined;

      const msg: ChatMessage = {
        id: `mc-${Date.now()}-${Math.random()}`,
        senderId: sender.id,
        senderName: sender.name,
        senderAvatarColor: sender.avatarColor,
        senderAvatarUrl: sender.avatarUrl,
        recipientId: opts.recipientId,
        recipientName: recipient,
        text: opts.text,
        timestamp: Date.now(),
        replyToId: replyTarget?.id,
        replyToPreview: replyTarget
          ? `${replyTarget.senderName}: ${replyTarget.text.slice(0, 60)}`
          : undefined,
        reactions: {},
        attachmentName: opts.attachmentName,
        attachmentSize: opts.attachmentSize,
      };
      setMeetingChat((prev) => [...prev, msg]);
      liveSessionRef.current?.sendChat(msg);
      playZoomSound('chat');
      if (sidePanel !== 'chat') {
        setUnreadMeetingChat((c) => c + 1);
      }
    },
    [participants, me, meetingChat, sidePanel]
  );

  const clearUnreadMeetingChat = useCallback(() => setUnreadMeetingChat(0), []);

  const reactToChatMessage = useCallback((msgId: string, emoji: string, userId: string) => {
    setMeetingChat((prev) =>
      prev.map((m) => {
        if (m.id !== msgId) return m;
        const current = m.reactions[emoji] || [];
        const has = current.includes(userId);
        const updated = has ? current.filter((u) => u !== userId) : [...current, userId];
        const nextReactions = { ...m.reactions };
        if (updated.length === 0) delete nextReactions[emoji];
        else nextReactions[emoji] = updated;
        return { ...m, reactions: nextReactions };
      })
    );
  }, []);

  // Breakout Rooms
  const createBreakoutRooms = useCallback(
    (count: number, autoAssign: boolean) => {
      const n = Math.max(1, Math.min(20, count));
      const rooms: BreakoutRoom[] = Array.from({ length: n }, (_, i) => ({
        id: `bo-${i + 1}`,
        name: `Room ${i + 1}`,
      }));
      setBreakoutRooms(rooms);
      if (autoAssign) {
        setParticipants((prev) => {
          let idx = 0;
          return prev.map((p) => {
            if (p.isMe || p.inWaitingRoom) return { ...p, breakoutRoomId: null };
            const room = rooms[idx % rooms.length];
            idx++;
            return { ...p, breakoutRoomId: room.id };
          });
        });
      } else {
        setParticipants((prev) => prev.map((p) => ({ ...p, breakoutRoomId: null })));
      }
    },
    []
  );

  const assignParticipantToBreakout = useCallback(
    (participantId: string, roomId: string | null) => {
      setParticipants((prev) =>
        prev.map((p) => (p.id === participantId ? { ...p, breakoutRoomId: roomId } : p))
      );
    },
    []
  );

  const openAllBreakoutRooms = useCallback(() => {
    setBreakoutOpen(true);
    showToast('All Breakout Rooms are now open');
  }, [showToast]);

  const closeAllBreakoutRooms = useCallback(() => {
    setBreakoutOpen(false);
    setCurrentBreakoutRoomId(null);
    showToast('Closed all Breakout Rooms — everyone returned to main session');
  }, [showToast]);

  const broadcastBreakoutMessage = useCallback((msg: string) => {
    setBreakoutBroadcast(msg);
    window.setTimeout(() => setBreakoutBroadcast(null), 5000);
  }, []);

  // Polls
  const addPoll = useCallback((poll: Omit<Poll, 'id'>) => {
    setPolls((prev) => [...prev, { ...poll, id: `poll-${Date.now()}` }]);
  }, []);

  const launchPoll = useCallback((pollId: string) => {
    setPolls((prev) =>
      prev.map((p) => (p.id === pollId ? { ...p, status: 'active' } : p))
    );
  }, []);

  const votePoll = useCallback((pollId: string, optionId: string, isMine = true) => {
    setPolls((prev) =>
      prev.map((p) => {
        if (p.id !== pollId) return p;
        const prevVote = isMine ? p.myVoteOptionId : undefined;
        return {
          ...p,
          myVoteOptionId: isMine ? optionId : p.myVoteOptionId,
          options: p.options.map((o) => {
            let v = o.votes;
            if (prevVote && o.id === prevVote) v = Math.max(0, v - 1);
            if (o.id === optionId) v += 1;
            return { ...o, votes: v };
          }),
        };
      })
    );
  }, []);

  const simulatePollVotes = useCallback(
    (pollId: string) => {
      const activeCount = Math.max(4, participants.filter((p) => !p.inWaitingRoom && !p.isMe).length);
      setPolls((prev) =>
        prev.map((p) => {
          if (p.id !== pollId) return p;
          const adds = p.options.map(() => 0);
          for (let i = 0; i < activeCount; i++) {
            adds[Math.floor(Math.random() * adds.length)]++;
          }
          return {
            ...p,
            options: p.options.map((o, idx) => ({ ...o, votes: o.votes + adds[idx] })),
          };
        })
      );
      showToast('Simulated participant votes');
    },
    [participants, showToast]
  );

  const endPoll = useCallback((pollId: string) => {
    setPolls((prev) => prev.map((p) => (p.id === pollId ? { ...p, status: 'ended' } : p)));
  }, []);

  const sharePollResults = useCallback((pollId: string, shared: boolean) => {
    setPolls((prev) =>
      prev.map((p) => (p.id === pollId ? { ...p, resultsShared: shared } : p))
    );
  }, []);

  // Hub helpers
  const sendTeamChatMessage = useCallback(
    (channelId: string, text: string, isCode = false) => {
      if (!text.trim()) return;
      setChannels((prev) =>
        prev.map((ch) =>
          ch.id === channelId
            ? {
                ...ch,
                unreadCount: 0,
                messages: [
                  ...ch.messages,
                  {
                    id: `tcm-${Date.now()}`,
                    senderId: me.id,
                    senderName: me.name,
                    senderAvatarColor: me.avatarColor,
                    senderAvatarUrl: me.avatarUrl,
                    text,
                    timestamp: Date.now(),
                    reactions: {},
                    isCode,
                  },
                ],
              }
            : ch
        )
      );
      playZoomSound('chat');
    },
    [me]
  );

  const addCalendarEvent = useCallback((ev: Omit<CalendarEvent, 'id'>) => {
    setCalendarEvents((prev) => [...prev, { ...ev, id: `ev-${Date.now()}` }]);
  }, []);

  const deleteCalendarEvent = useCallback((id: string) => {
    setCalendarEvents((prev) => prev.filter((e) => e.id !== id));
  }, []);

  const addScheduledMeeting = useCallback((m: Omit<ScheduledMeeting, 'id'>) => {
    setScheduledMeetings((prev) => [{ ...m, id: `m-${Date.now()}` }, ...prev]);
  }, []);

  const deleteScheduledMeeting = useCallback((id: string) => {
    setScheduledMeetings((prev) => prev.filter((m) => m.id !== id));
  }, []);

  const addPhoneCall = useCallback((rec: Omit<PhoneCallRecord, 'id'>) => {
    setPhoneCalls((prev) => [{ ...rec, id: `c-${Date.now()}` }, ...prev]);
  }, []);

  const clearNotifications = useCallback(() => setNotificationsCount(0), []);

  // Global keyboard shortcuts (Zoom Workplace authentic shortcuts + Studio toggle)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable);

      if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'p') {
        e.preventDefault();
        setStudioOpen((v) => !v);
        return;
      }
      if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'h') {
        e.preventDefault();
        setCleanCaptureMode((v) => !v);
        return;
      }
      if (!inMeeting || activeWindowTab !== 'meeting' || isTyping) return;

      if (e.altKey) {
        const k = e.key.toLowerCase();
        if (k === 'a') {
          e.preventDefault();
          toggleMyMute();
        } else if (k === 'v') {
          e.preventDefault();
          toggleMyVideo();
        } else if (k === 'y') {
          e.preventDefault();
          if (me) toggleParticipantHand(me.id);
        } else if (k === 'u') {
          e.preventDefault();
          setSidePanel((p) => (p === 'participants' ? null : 'participants'));
        } else if (k === 'h') {
          e.preventDefault();
          setSidePanel((p) => (p === 'chat' ? null : 'chat'));
          setUnreadMeetingChat(0);
        } else if (k === 's') {
          e.preventDefault();
          setActiveModal('share');
        } else if (k === 'r') {
          e.preventDefault();
          toggleRecording();
        } else if (k === 'f') {
          e.preventDefault();
          if (!document.fullscreenElement) {
            document.documentElement.requestFullscreen().catch(() => {});
          } else {
            document.exitFullscreen().catch(() => {});
          }
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    inMeeting,
    activeWindowTab,
    me,
    toggleMyMute,
    toggleMyVideo,
    toggleParticipantHand,
    toggleRecording,
  ]);

  const value: ZoomContextValue = {
    activeWindowTab,
    setActiveWindowTab,
    activeHubTab,
    setActiveHubTab,
    inMeeting,
    startNewMeeting,
    joinMeetingById,
    leaveMeeting,
    cleanCaptureMode,
    setCleanCaptureMode,
    toastMessage,
    showToast,
    activeModal,
    setActiveModal,
    settingsInitialTab,
    openSettingsTab,
    studioOpen,
    setStudioOpen,
    editingParticipantId,
    setEditingParticipantId,
    openStudioForParticipant,
    settings,
    updateSettings,
    resolvedDark,
    meetingInfo,
    setMeetingInfo,
    meetingElapsedSec,
    recordingState,
    recordingElapsedSec,
    toggleRecording,
    viewLayout,
    setViewLayout,
    immersiveScene,
    setImmersiveScene,
    galleryPage,
    setGalleryPage,
    sidePanel,
    setSidePanel,
    captionsEnabled,
    setCaptionsEnabled,
    captions,
    addCaptionLine,
    security,
    updateSecurity,
    shareState,
    startLocalScreenShare,
    startWhiteboardShare,
    startCustomMediaShare,
    setShareSlideIndex,
    toggleSharePause,
    toggleAnnotate,
    stopShare,
    localScreenStream,
    localCamStream,
    localAudioStream,
    realMicLevel,
    mediaError,
    cameras,
    microphones,
    speakers,
    hasCameraLabels,
    hasMicLabels,
    canSelectSpeaker,
    isTestingMic,
    setIsTestingMic,
    refreshMediaDevices,
    selectCamera,
    selectMic,
    selectSpeaker,
    testSpeaker,
    toggleMyVideo,
    toggleMyMute,
    liveConfig,
    sessionRole,
    liveConnectionStatus,
    pendingJoinRoomId,
    setPendingJoinRoomId,
    buildJoinLink,
    joinLiveMeeting,
    remoteStreams,
    remoteScreenStream,
    remoteSpeakingMap,
    setRemoteSpeaking,
    participants,
    me,
    addParticipant,
    replaceParticipants,
    bulkAddParticipants,
    updateParticipant,
    removeParticipant,
    clearCustomPeople,
    loadRosterPreset,
    importRosterJson,
    exportRosterJson,
    toggleParticipantCamera,
    toggleParticipantMute,
    toggleParticipantSpeaking,
    toggleParticipantHand,
    lowerAllHands,
    muteAllParticipants,
    setAllCameras,
    admitParticipant,
    admitAllWaiting,
    sendToWaitingRoom,
    triggerReaction,
    floatingReactions,
    meetingChat,
    unreadMeetingChat,
    clearUnreadMeetingChat,
    sendMeetingChat,
    reactToChatMessage,
    breakoutRooms,
    breakoutOpen,
    currentBreakoutRoomId,
    setCurrentBreakoutRoomId,
    breakoutBroadcast,
    createBreakoutRooms,
    assignParticipantToBreakout,
    openAllBreakoutRooms,
    closeAllBreakoutRooms,
    broadcastBreakoutMessage,
    polls,
    addPoll,
    launchPoll,
    votePoll,
    simulatePollVotes,
    endPoll,
    sharePollResults,
    channels,
    activeChannelId,
    setActiveChannelId,
    sendTeamChatMessage,
    mails,
    setMails,
    calendarEvents,
    addCalendarEvent,
    deleteCalendarEvent,
    scheduledMeetings,
    addScheduledMeeting,
    deleteScheduledMeeting,
    docs,
    setDocs,
    notes,
    setNotes,
    tasks,
    setTasks,
    clips,
    setClips,
    phoneCalls,
    addPhoneCall,
    notificationsCount,
    clearNotifications,
    myStatus,
    setMyStatus,
    customStatusText,
    setCustomStatusText,
  };

  return <ZoomContext.Provider value={value}>{children}</ZoomContext.Provider>;
};

export function useZoom(): ZoomContextValue {
  const ctx = useContext(ZoomContext);
  if (!ctx) throw new Error('useZoom must be used inside ZoomProvider');
  return ctx;
}
