export type AppearanceTheme = 'classic' | 'bloom' | 'agave' | 'rose';
export type ColorMode = 'light' | 'dark' | 'system';
export type ViewLayout = 'gallery' | 'speaker' | 'multi-speaker' | 'immersive';
export type ImmersiveScene = 'auditorium' | 'boardroom' | 'fireside';

export type HubTab =
  | 'home'
  | 'chat'
  | 'mail'
  | 'calendar'
  | 'meetings'
  | 'phone'
  | 'contacts'
  | 'docs'
  | 'whiteboards'
  | 'clips'
  | 'notes'
  | 'tasks'
  | 'apps';

export type SidePanelType =
  | null
  | 'participants'
  | 'chat'
  | 'ai-companion'
  | 'transcript'
  | 'notes'
  | 'docs'
  | 'apps';

export type ParticipantRole = 'host' | 'co-host' | 'participant' | 'guest';
export type VideoSourceType =
  | 'none'
  | 'uploaded-video'
  | 'uploaded-image'
  | 'live-webcam'
  | 'remote-stream'
  | 'procedural';

export type VirtualBgType =
  | 'none'
  | 'blur'
  | 'office'
  | 'bridge'
  | 'aurora'
  | 'beach';

export type ProceduralScene = 'office' | 'loft' | 'bookshelf' | 'studio' | 'cafe';

export interface ParticipantReaction {
  emoji: string;
  timestamp: number;
}

export interface Participant {
  id: string;
  name: string;
  pronouns?: string;
  email?: string;
  title?: string;
  department?: string;
  status?: 'available' | 'away' | 'dnd' | 'in-meeting' | 'offline';
  role: ParticipantRole;
  isMe?: boolean;
  isRemote?: boolean;
  peerId?: string;
  connectionState?: 'connecting' | 'connected' | 'reconnecting' | 'failed';
  cameraOn: boolean;
  videoSource: VideoSourceType;
  videoMediaId?: string;
  videoUrl?: string;
  avatarMediaId?: string;
  avatarUrl?: string;
  avatarColor: string;
  imageMotion?: boolean;
  mirrorVideo?: boolean;
  virtualBg?: VirtualBgType;
  proceduralSeed?: number;
  proceduralScene?: ProceduralScene;
  muted: boolean;
  speaking: boolean;
  audioLevel: number;
  handRaised: boolean;
  handRaisedAt?: number;
  reaction?: ParticipantReaction;
  pinned?: boolean;
  spotlighted?: boolean;
  inWaitingRoom?: boolean;
  breakoutRoomId?: string | null;
  audioConnected: boolean;
  connectionQuality?: 'good' | 'fair' | 'poor';
}

export interface FloatingReactionItem {
  id: string;
  emoji: string;
  senderName: string;
  xPercent: number;
  createdAt: number;
}

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderAvatarColor: string;
  senderAvatarUrl?: string;
  recipientId: 'everyone' | string;
  recipientName: string;
  text: string;
  timestamp: number;
  replyToId?: string;
  replyToPreview?: string;
  reactions: Record<string, string[]>; // emoji -> userIds
  attachmentName?: string;
  attachmentSize?: string;
}

export interface TeamChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderAvatarColor: string;
  senderAvatarUrl?: string;
  text: string;
  timestamp: number;
  reactions: Record<string, number>;
  isCode?: boolean;
}

export interface TeamChatChannel {
  id: string;
  name: string;
  type: 'channel' | 'dm' | 'meeting-chat';
  starred?: boolean;
  unreadCount: number;
  members: string[];
  description?: string;
  messages: TeamChatMessage[];
}

export interface MailItem {
  id: string;
  folder: 'inbox' | 'sent' | 'starred' | 'drafts' | 'trash';
  fromName: string;
  fromEmail: string;
  toEmail: string;
  subject: string;
  preview: string;
  body: string;
  timestamp: number;
  unread: boolean;
  starred: boolean;
  avatarColor: string;
}

export interface CalendarEvent {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  startHour: number; // e.g., 9.5 for 9:30 AM
  durationHours: number;
  meetingId: string;
  passcode: string;
  hostName: string;
  attendees: string[];
  color: string;
  recurring?: boolean;
}

export interface ScheduledMeeting {
  id: string;
  meetingNumber: string;
  topic: string;
  startTime: string;
  durationMinutes: number;
  passcode: string;
  hostName: string;
  waitingRoom: boolean;
  isPmi?: boolean;
  status: 'upcoming' | 'previous' | 'recorded';
  recordedDuration?: string;
  recordedDate?: string;
  recordedSize?: string;
}

export interface PollOption {
  id: string;
  text: string;
  votes: number;
  isCorrect?: boolean;
}

export interface Poll {
  id: string;
  title: string;
  question: string;
  isQuiz?: boolean;
  anonymous?: boolean;
  status: 'draft' | 'active' | 'ended';
  options: PollOption[];
  myVoteOptionId?: string;
  resultsShared: boolean;
}

export interface BreakoutRoom {
  id: string;
  name: string;
}

export interface CaptionLine {
  id: string;
  speakerId: string;
  speakerName: string;
  speakerColor: string;
  text: string;
  timestamp: number;
}

export interface DocItem {
  id: string;
  title: string;
  content: string;
  updatedAt: number;
  author: string;
  sharedInMeeting?: boolean;
}

export interface NoteItem {
  id: string;
  title: string;
  content: string;
  updatedAt: number;
}

export interface TaskItem {
  id: string;
  title: string;
  completed: boolean;
  dueDate: string;
  priority: 'high' | 'medium' | 'low';
  assignee: string;
  source?: string;
}

export interface ClipItem {
  id: string;
  title: string;
  durationSec: number;
  createdAt: number;
  views: number;
  videoUrl?: string;
  thumbnailColor: string;
}

export interface SecuritySettings {
  lockMeeting: boolean;
  enableWaitingRoom: boolean;
  hideProfilePictures: boolean;
  allowShareScreen: boolean;
  allowChat: boolean;
  allowRename: boolean;
  allowUnmuteSelf: boolean;
  allowStartVideo: boolean;
  allowAnnotate: boolean;
  focusMode: boolean;
}

export interface MeetingShareState {
  active: boolean;
  paused: boolean;
  sharerId: string;
  sharerName: string;
  mode: 'screen' | 'whiteboard' | 'image' | 'video' | 'slides';
  mediaUrl?: string;
  slides?: string[];
  slideIndex?: number;
  title: string;
  annotating: boolean;
}

export interface ZoomSettings {
  appearanceTheme: AppearanceTheme;
  colorMode: ColorMode;
  alwaysShowMeetingControl: boolean;
  hdVideo: boolean;
  mirrorMyVideo: boolean;
  touchUpAppearance: boolean;
  touchUpAmount: number;
  adjustLowLight: boolean;
  showParticipantsNameOnVideo: boolean;
  hideNonVideoParticipants: boolean;
  hideSelfView: boolean;
  maxGalleryPerPage: 25 | 49;
  muteMicOnJoin: boolean;
  suppressBackgroundNoise: 'auto' | 'low' | 'medium' | 'high';
  originalSoundForMusicians: boolean;
  muteSystemSounds: boolean;
  skinTone: 'default' | 'light' | 'medium-light' | 'medium' | 'medium-dark' | 'dark';
  enterFullScreenAuto: boolean;
  dualMonitors: boolean;
  showMeetingTimer: boolean;
  confirmOnLeave: boolean;
  captionsFontSize: 'small' | 'medium' | 'large';
  autoSpeakerSim: boolean;
  autoCaptionsSim: boolean;
  selectedCameraId: string;
  selectedMicId: string;
  selectedSpeakerId: string;
}

export interface MediaDeviceOption {
  deviceId: string;
  label: string;
  kind: 'videoinput' | 'audioinput' | 'audiooutput';
  groupId?: string;
}

export interface LiveRoomSummary {
  exists?: boolean;
  roomId: string;
  meetingId: string;
  topic: string;
  hostName: string;
  peerCount: number;
  locked: boolean;
  waitingRoom: boolean;
}

export interface LiveServerConfig {
  publicUrl: string | null;
  lanUrl: string | null;
  localUrl: string;
  tunnelStatus: 'starting' | 'ready' | 'disabled' | 'error';
  tunnelError: string | null;
  defaultRoomId: string;
  activeRooms: LiveRoomSummary[];
}

export interface PhoneCallRecord {
  id: string;
  name: string;
  number: string;
  direction: 'inbound' | 'outbound' | 'missed';
  duration: string;
  timestamp: string;
}

export interface MeetingInfo {
  topic: string;
  meetingId: string;
  passcode: string;
  hostName: string;
  inviteLink: string;
  encryption: 'Enhanced (GCM)' | 'End-to-End (E2EE)';
  startedAt: number;
}
