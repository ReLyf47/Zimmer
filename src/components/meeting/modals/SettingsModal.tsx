import React, { useEffect, useRef, useState } from 'react';
import { RefreshCw, Search, Volume2, X } from 'lucide-react';
import { useZoom } from '../../../store/ZoomContext';
import { AppearanceTheme, ColorMode, VirtualBgType, ZoomSettings } from '../../../types/zoom';
import { acquireMicStream, applyAudioSink } from '../../../utils/mediaDevices';
import { ZoomAvatar } from '../../common/ZoomAvatar';
import { ZoomDialog } from '../../common/ZoomDialog';
import { ZoomIcon } from '../../common/ZoomIcon';
import { VideoTile } from '../VideoTile';

const SETTING_TABS = [
  { id: 'general', label: 'General', icon: 'general' },
  { id: 'video', label: 'Video & effects', icon: 'video_&_effects' },
  { id: 'audio', label: 'Audio', icon: 'audio' },
  { id: 'share', label: 'Share screen', icon: 'share_screen' },
  { id: 'meetings', label: 'Meetings & webinars', icon: 'meetings_&_webinars' },
  { id: 'chat', label: 'Team Chat', icon: 'team_chat' },
  { id: 'notifications', label: 'Notifications & sounds', icon: 'notifications_&_sounds' },
  { id: 'phone', label: 'Phone', icon: 'phone' },
  { id: 'recording', label: 'Recording', icon: 'recording' },
  { id: 'accessibility', label: 'Accessibility', icon: 'accessibility' },
  { id: 'shortcuts', label: 'Keyboard shortcuts', icon: 'keyboard_shortcuts' },
  { id: 'statistics', label: 'Statistics', icon: 'statistics' },
  { id: 'account', label: 'My account', icon: 'my_account' },
] as const;

export const SettingsModal: React.FC = () => {
  const {
    activeModal,
    setActiveModal,
    settingsInitialTab,
    settings,
    updateSettings,
    me,
    updateParticipant,
    toggleMyVideo,
    realMicLevel,
    mediaError,
    localAudioStream,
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
    participants,
    openStudioForParticipant,
  } = useZoom();

  const [tab, setTab] = useState(settingsInitialTab || 'general');
  const [search, setSearch] = useState('');
  const [speakerTestPulse, setSpeakerTestPulse] = useState(false);
  const [echoRecording, setEchoRecording] = useState(false);
  const recorderRef = useRef<MediaRecorder | null>(null);
  const localAudioStreamRef = useRef<MediaStream | null>(localAudioStream);
  localAudioStreamRef.current = localAudioStream;

  useEffect(() => {
    if (activeModal === 'settings') {
      setTab(settingsInitialTab || 'general');
    } else {
      setIsTestingMic(false);
      setEchoRecording(false);
    }
  }, [activeModal, settingsInitialTab, setIsTestingMic]);

  useEffect(() => {
    if (activeModal === 'settings' && (tab === 'video' || tab === 'audio')) {
      void refreshMediaDevices();
    }
    if (tab !== 'audio') {
      setIsTestingMic(false);
    }
  }, [activeModal, tab, refreshMediaDevices, setIsTestingMic]);

  const handleTestSpeaker = async () => {
    setSpeakerTestPulse(true);
    await testSpeaker();
    window.setTimeout(() => setSpeakerTestPulse(false), 1000);
  };

  const handleMicLoopbackTest = async () => {
    if (echoRecording) {
      recorderRef.current?.stop();
      setEchoRecording(false);
      return;
    }
    setIsTestingMic(true);
    if (typeof MediaRecorder === 'undefined') return;
    let tempStream: MediaStream | null = null;
    try {
      let stream = localAudioStreamRef.current;
      if (!stream || stream.getAudioTracks().length === 0) {
        tempStream = await acquireMicStream(settings.selectedMicId, {
          originalSound: settings.originalSoundForMusicians,
          suppressNoise: settings.suppressBackgroundNoise,
        });
        stream = tempStream;
      }
      if (!stream || stream.getAudioTracks().length === 0) return;

      const chunks: Blob[] = [];
      const mr = new MediaRecorder(new MediaStream(stream.getAudioTracks()));
      recorderRef.current = mr;
      setEchoRecording(true);
      mr.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunks.push(ev.data);
      };
      mr.onstop = () => {
        setEchoRecording(false);
        tempStream?.getTracks().forEach((t) => t.stop());
        if (chunks.length === 0) return;
        const blob = new Blob(chunks, { type: mr.mimeType || 'audio/webm' });
        const url = URL.createObjectURL(blob);
        const audio = new Audio(url);
        void applyAudioSink(audio, settings.selectedSpeakerId);
        audio.addEventListener('ended', () => URL.revokeObjectURL(url), { once: true });
        audio.play().catch(() => URL.revokeObjectURL(url));
      };
      mr.start();
      window.setTimeout(() => {
        if (mr.state === 'recording') mr.stop();
      }, 2800);
    } catch {
      tempStream?.getTracks().forEach((t) => t.stop());
      setEchoRecording(false);
    }
  };

  const visibleTabs = SETTING_TABS.filter((t) =>
    t.label.toLowerCase().includes(search.trim().toLowerCase())
  );

  return (
    <ZoomDialog
      open={activeModal === 'settings'}
      onClose={() => setActiveModal(null)}
      titleId="settings-modal-title"
      width={800}
      height={650}
    >
      <div style={{ display: 'flex', flexDirection: 'column', width: '100%', height: '100%' }}>
        {/* Title Bar */}
        <div
          style={{
            height: 46,
            padding: '0 16px',
            borderBottom: '1px solid var(--zm-border-subtle-neutral)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexShrink: 0,
          }}
        >
          <h2 id="settings-modal-title" style={{ margin: 0, fontSize: 15.5, fontWeight: 600 }}>
            Settings
          </h2>
          <button
            type="button"
            aria-label="Close settings"
            onClick={() => setActiveModal(null)}
            style={{ border: 'none', background: 'transparent', color: 'var(--zm-text-neutral)', padding: 4 }}
          >
            <X size={18} />
          </button>
        </div>

        <div style={{ flex: 1, display: 'flex', minHeight: 0 }}>
          {/* Left Navigation List */}
          <aside
            style={{
              width: 224,
              borderRight: '1px solid var(--zm-border-subtle-neutral)',
              background: 'var(--zm-bg-neutral)',
              display: 'flex',
              flexDirection: 'column',
              padding: 12,
              gap: 10,
            }}
          >
            <div style={{ position: 'relative' }}>
              <Search size={13} style={{ position: 'absolute', left: 9, top: 9, color: 'var(--zm-text-neutral)' }} />
              <input
                className="zm-input"
                style={{ height: 30, paddingLeft: 28, fontSize: 12.5 }}
                placeholder="Search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <div className="zm-scroll" style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 2 }}>
              {visibleTabs.map((t) => {
                const active = tab === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setTab(t.id)}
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
                      fontWeight: active ? 600 : 500,
                      textAlign: 'left',
                    }}
                  >
                    <ZoomIcon
                      src={`/zoom-assets/settings/tab/${t.icon}${active ? '_select' : ''}.svg`}
                      size={17}
                    />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>
          </aside>

          {/* Right Settings Content */}
          <div className="zm-scroll" style={{ flex: 1, padding: '20px 26px', fontSize: 13 }}>
            {tab === 'general' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
                <div>
                  <h3 style={{ margin: '0 0 10px', fontSize: 15 }}>Theme</h3>
                  <div style={{ display: 'flex', gap: 10, marginBottom: 14 }}>
                    {(
                      [
                        ['light', 'Light', 'icon_theme.svg'],
                        ['dark', 'Dark', 'icon_theme_dark.svg'],
                        ['system', 'Use system setting', 'icon_theme_system.svg'],
                      ] as [ColorMode, string, string][]
                    ).map(([mode, label, icon]) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() => updateSettings({ colorMode: mode })}
                        style={{
                          padding: '9px 14px',
                          borderRadius: 10,
                          border:
                            settings.colorMode === mode
                              ? '2px solid #0E72ED'
                              : '1px solid var(--zm-border-subtle-neutral)',
                          background: 'var(--zm-surface-card)',
                          color: 'var(--zm-text-stronger)',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 8,
                          fontSize: 12.5,
                          fontWeight: 500,
                        }}
                      >
                        <ZoomIcon src={`/zoom-assets/settings/icon/${icon}`} size={16} />
                        <span>{label}</span>
                      </button>
                    ))}
                  </div>

                  <div style={{ fontSize: 12.5, color: 'var(--zm-text-neutral)', marginBottom: 8 }}>
                    Meeting & Sidebar Theme Color (AppearanceThemeItem.qml)
                  </div>
                  <div style={{ display: 'flex', gap: 16 }}>
                    {(
                      [
                        ['classic', 'Classic', 'theme_classic.svg'],
                        ['bloom', 'Bloom', 'theme_bloom.svg'],
                        ['agave', 'Agave', 'theme_agave.svg'],
                        ['rose', 'Rose', 'theme_rose.svg'],
                      ] as [AppearanceTheme, string, string][]
                    ).map(([id, label, svg]) => {
                      const active = settings.appearanceTheme === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => updateSettings({ appearanceTheme: id })}
                          style={{
                            border: 'none',
                            background: 'transparent',
                            color: 'var(--zm-text-stronger)',
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            gap: 6,
                          }}
                        >
                          <div
                            style={{
                              width: 52,
                              height: 52,
                              borderRadius: '50%',
                              padding: 3,
                              border: active ? '2px solid #0E72ED' : '1px solid var(--zm-border-subtle-neutral)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                            }}
                          >
                            <ZoomIcon src={`/zoom-assets/settings/general/${svg}`} size={40} />
                          </div>
                          <span style={{ fontSize: 12, fontWeight: active ? 600 : 400 }}>{label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <hr style={{ border: 'none', borderTop: '1px solid var(--zm-border-subtle-neutral)' }} />

                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                  <h3 style={{ margin: 0, fontSize: 15 }}>General Preferences</h3>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <input
                      type="checkbox"
                      checked={settings.confirmOnLeave}
                      onChange={(e) => updateSettings({ confirmOnLeave: e.target.checked })}
                    />
                    <span>Ask me to confirm when I leave a meeting</span>
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <input
                      type="checkbox"
                      checked={settings.showMeetingTimer}
                      onChange={(e) => updateSettings({ showMeetingTimer: e.target.checked })}
                    />
                    <span>Show my meeting duration</span>
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <input
                      type="checkbox"
                      checked={settings.enterFullScreenAuto}
                      onChange={(e) => updateSettings({ enterFullScreenAuto: e.target.checked })}
                    />
                    <span>Enter full screen automatically when starting or joining a meeting</span>
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <input
                      type="checkbox"
                      checked={settings.autoSpeakerSim}
                      onChange={(e) => updateSettings({ autoSpeakerSim: e.target.checked })}
                    />
                    <span>Auto-simulate active speaker activity among unmuted custom people</span>
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <input
                      type="checkbox"
                      checked={settings.autoCaptionsSim}
                      onChange={(e) => updateSettings({ autoCaptionsSim: e.target.checked })}
                    />
                    <span>Auto-generate simulated transcript lines when captions are enabled</span>
                  </label>
                </div>
              </div>
            )}

            {tab === 'video' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div style={{ width: '100%', height: 220 }}>
                  <VideoTile participant={me} />
                </div>

                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <label htmlFor="settings-camera-select" style={{ fontWeight: 600 }}>
                      Camera
                    </label>
                    <div style={{ display: 'flex', gap: 6 }}>
                      {!hasCameraLabels && (
                        <button
                          type="button"
                          className="zm-btn-secondary"
                          style={{ height: 26, padding: '0 9px', fontSize: 11.5 }}
                          onClick={() => void refreshMediaDevices('video')}
                        >
                          Allow Camera Access
                        </button>
                      )}
                      <button
                        type="button"
                        className="zm-btn-secondary"
                        style={{ height: 26, padding: '0 8px', fontSize: 11.5 }}
                        onClick={() => void refreshMediaDevices()}
                        title="Refresh camera list"
                      >
                        <RefreshCw size={12} />
                        <span>Refresh</span>
                      </button>
                    </div>
                  </div>
                  <select
                    id="settings-camera-select"
                    className="zm-input"
                    value={
                      settings.selectedCameraId ||
                      (me.cameraOn && me.videoSource !== 'live-webcam'
                        ? 'virtual-studio'
                        : cameras[0]?.deviceId || '')
                    }
                    onChange={(e) => void selectCamera(e.target.value)}
                  >
                    {cameras.length === 0 && (
                      <option value="">Default System Camera</option>
                    )}
                    {cameras.map((c, idx) => (
                      <option key={c.deviceId || `cam-${idx}`} value={c.deviceId}>
                        {c.label}
                      </option>
                    ))}
                    <option value="virtual-studio">Virtual Studio Camera (Animated / Custom Media)</option>
                  </select>
                  {mediaError && (
                    <div style={{ marginTop: 6, fontSize: 11.5, color: '#F59E0B' }}>
                      {mediaError}
                    </div>
                  )}
                </div>

                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button type="button" className="zm-btn-primary" onClick={() => void toggleMyVideo()}>
                    {me.cameraOn ? 'Turn Off Camera' : 'Test / Start Camera'}
                  </button>
                  <button type="button" className="zm-btn-secondary" onClick={() => openStudioForParticipant(me.id)}>
                    Upload Custom Camera Video / Photo...
                  </button>
                </div>

                <div>
                  <div style={{ fontWeight: 600, marginBottom: 8 }}>Virtual Background</div>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {(['none', 'blur', 'office', 'bridge', 'aurora', 'beach'] as VirtualBgType[]).map((bg) => (
                      <button
                        key={bg}
                        type="button"
                        onClick={() => updateParticipant(me.id, { virtualBg: bg })}
                        className={me.virtualBg === bg ? 'zm-btn-primary' : 'zm-btn-secondary'}
                        style={{ height: 30, textTransform: 'capitalize' }}
                      >
                        {bg}
                      </button>
                    ))}
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <input
                      type="checkbox"
                      checked={settings.hdVideo}
                      onChange={(e) => updateSettings({ hdVideo: e.target.checked })}
                    />
                    <span>HD</span>
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <input
                      type="checkbox"
                      checked={settings.mirrorMyVideo}
                      onChange={(e) => updateSettings({ mirrorMyVideo: e.target.checked })}
                    />
                    <span>Mirror my video</span>
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <input
                      type="checkbox"
                      checked={settings.touchUpAppearance}
                      onChange={(e) => updateSettings({ touchUpAppearance: e.target.checked })}
                    />
                    <span>Touch up my appearance</span>
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <input
                      type="checkbox"
                      checked={settings.showParticipantsNameOnVideo}
                      onChange={(e) => updateSettings({ showParticipantsNameOnVideo: e.target.checked })}
                    />
                    <span>Always display participant names on their video</span>
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <input
                      type="checkbox"
                      checked={settings.hideNonVideoParticipants}
                      onChange={(e) => updateSettings({ hideNonVideoParticipants: e.target.checked })}
                    />
                    <span>Hide non-video participants</span>
                  </label>
                </div>
              </div>
            )}

            {tab === 'audio' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                {/* Speaker Chooser & Test */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <label htmlFor="settings-speaker-select" style={{ fontWeight: 600, fontSize: 14 }}>
                      Speaker
                    </label>
                    <button
                      type="button"
                      className="zm-btn-secondary"
                      style={{ height: 28, padding: '0 10px', fontSize: 12 }}
                      onClick={() => void handleTestSpeaker()}
                    >
                      <Volume2 size={13} />
                      <span>Test Speaker</span>
                    </button>
                  </div>
                  <select
                    id="settings-speaker-select"
                    className="zm-input"
                    disabled={!canSelectSpeaker || speakers.length === 0}
                    value={settings.selectedSpeakerId || speakers[0]?.deviceId || ''}
                    onChange={(e) => selectSpeaker(e.target.value)}
                  >
                    {(!canSelectSpeaker || speakers.length === 0) && (
                      <option value="">Same as System (managed by browser)</option>
                    )}
                    {speakers.map((s, idx) => (
                      <option key={s.deviceId || `spk-${idx}`} value={s.deviceId}>
                        {s.label}
                      </option>
                    ))}
                  </select>
                  <div
                    style={{
                      height: 8,
                      borderRadius: 999,
                      background: 'var(--zm-fill-subtle-neutral)',
                      overflow: 'hidden',
                    }}
                  >
                    <div
                      style={{
                        height: '100%',
                        width: speakerTestPulse ? '76%' : '0%',
                        background: '#0E72ED',
                        transition: 'width 160ms ease',
                      }}
                    />
                  </div>
                </div>

                <hr style={{ border: 'none', borderTop: '1px solid var(--zm-border-subtle-neutral)' }} />

                {/* Microphone Chooser & Test */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <label htmlFor="settings-mic-select" style={{ fontWeight: 600, fontSize: 14 }}>
                      Microphone
                    </label>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                      {!hasMicLabels && (
                        <button
                          type="button"
                          className="zm-btn-secondary"
                          style={{ height: 28, padding: '0 9px', fontSize: 12 }}
                          onClick={() => void refreshMediaDevices('audio')}
                        >
                          Allow Mic Access
                        </button>
                      )}
                      <button
                        type="button"
                        className="zm-btn-secondary"
                        style={{ height: 28, padding: '0 8px', fontSize: 12 }}
                        onClick={() => void refreshMediaDevices()}
                        title="Refresh audio devices"
                      >
                        <RefreshCw size={12} />
                      </button>
                      <button
                        type="button"
                        className={isTestingMic ? 'zm-btn-primary' : 'zm-btn-secondary'}
                        style={{ height: 28, padding: '0 10px', fontSize: 12 }}
                        onClick={() => setIsTestingMic((v) => !v)}
                      >
                        {isTestingMic ? 'Stop Monitor' : 'Monitor Mic'}
                      </button>
                      <button
                        type="button"
                        className={echoRecording ? 'zm-btn-danger' : 'zm-btn-secondary'}
                        style={{ height: 28, padding: '0 10px', fontSize: 12 }}
                        onClick={() => void handleMicLoopbackTest()}
                      >
                        {echoRecording ? 'Recording (3s)...' : 'Test Mic (Record 3s)'}
                      </button>
                    </div>
                  </div>
                  <select
                    id="settings-mic-select"
                    className="zm-input"
                    value={settings.selectedMicId || microphones[0]?.deviceId || ''}
                    onChange={(e) => void selectMic(e.target.value)}
                  >
                    {microphones.length === 0 && (
                      <option value="">Default System Microphone</option>
                    )}
                    {microphones.map((m, idx) => (
                      <option key={m.deviceId || `mic-${idx}`} value={m.deviceId}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                  <div style={{ fontSize: 11.5, color: 'var(--zm-text-neutral)' }}>Input Level</div>
                  <div
                    style={{
                      height: 10,
                      borderRadius: 999,
                      background: 'var(--zm-fill-subtle-neutral)',
                      overflow: 'hidden',
                    }}
                  >
                    <div
                      style={{
                        height: '100%',
                        width: `${Math.min(100, Math.round(realMicLevel * 240))}%`,
                        background: '#23D959',
                        transition: 'width 80ms linear',
                      }}
                    />
                  </div>
                </div>

                <label style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                  <span>Suppress background noise</span>
                  <select
                    className="zm-input"
                    style={{ width: 150, height: 30 }}
                    value={settings.suppressBackgroundNoise}
                    onChange={(e) =>
                      updateSettings({
                        suppressBackgroundNoise: e.target.value as ZoomSettings['suppressBackgroundNoise'],
                      })
                    }
                  >
                    <option value="auto">Auto</option>
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                  </select>
                </label>

                <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <input
                    type="checkbox"
                    checked={settings.muteMicOnJoin}
                    onChange={(e) => updateSettings({ muteMicOnJoin: e.target.checked })}
                  />
                  <span>Mute my mic when joining a meeting</span>
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <input
                    type="checkbox"
                    checked={settings.originalSoundForMusicians}
                    onChange={(e) => updateSettings({ originalSoundForMusicians: e.target.checked })}
                  />
                  <span>Original sound for musicians</span>
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <input
                    type="checkbox"
                    checked={settings.muteSystemSounds}
                    onChange={(e) => updateSettings({ muteSystemSounds: e.target.checked })}
                  />
                  <span>Mute Zoom notification sounds</span>
                </label>
              </div>
            )}

            {tab === 'meetings' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <h3 style={{ margin: 0, fontSize: 15 }}>Meetings & Webinars</h3>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <input
                    type="checkbox"
                    checked={settings.alwaysShowMeetingControl}
                    onChange={(e) => updateSettings({ alwaysShowMeetingControl: e.target.checked })}
                  />
                  <span>Always show meeting controls</span>
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <input
                    type="checkbox"
                    checked={settings.hideSelfView}
                    onChange={(e) => updateSettings({ hideSelfView: e.target.checked })}
                  />
                  <span>Hide self view</span>
                </label>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span>Maximum participants displayed per screen in Gallery View:</span>
                  {([25, 49] as const).map((n) => (
                    <button
                      key={n}
                      type="button"
                      className={settings.maxGalleryPerPage === n ? 'zm-btn-primary' : 'zm-btn-secondary'}
                      style={{ height: 28 }}
                      onClick={() => updateSettings({ maxGalleryPerPage: n })}
                    >
                      {n} participants
                    </button>
                  ))}
                </div>
              </div>
            )}

            {tab === 'accessibility' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <h3 style={{ margin: 0, fontSize: 15 }}>Closed Captioning</h3>
                <div style={{ display: 'flex', gap: 8 }}>
                  {(['small', 'medium', 'large'] as const).map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      className={settings.captionsFontSize === sz ? 'zm-btn-primary' : 'zm-btn-secondary'}
                      style={{ textTransform: 'capitalize' }}
                      onClick={() => updateSettings({ captionsFontSize: sz })}
                    >
                      {sz}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {tab === 'shortcuts' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <h3 style={{ margin: '0 0 6px', fontSize: 15 }}>Keyboard Shortcuts</h3>
                {[
                  ['Alt + A', 'Mute / unmute audio'],
                  ['Alt + V', 'Start / stop video'],
                  ['Alt + Y', 'Raise / lower hand'],
                  ['Alt + U', 'Show / hide Participants panel'],
                  ['Alt + H', 'Show / hide Meeting Chat panel'],
                  ['Alt + S', 'Open Share Screen picker'],
                  ['Alt + R', 'Start / stop recording'],
                  ['Alt + F', 'Enter / exit full screen'],
                  ['Ctrl + Shift + P', 'Open Custom People Studio'],
                  ['Ctrl + Shift + H', 'Toggle Clean Capture Mode'],
                ].map(([k, desc]) => (
                  <div
                    key={k}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      padding: '8px 10px',
                      borderRadius: 8,
                      background: 'var(--zm-fill-subtler-neutral)',
                    }}
                  >
                    <span>{desc}</span>
                    <kbd style={{ fontFamily: 'var(--zm-font-mono)', fontWeight: 600 }}>{k}</kbd>
                  </div>
                ))}
              </div>
            )}

            {tab === 'statistics' && (
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                {[
                  ['Zoom Workplace Version', '6.5.11 (4015)'],
                  ['Participants Loaded', `${participants.length} (${participants.filter((p) => p.cameraOn).length} On-Cam)`],
                  ['Video Resolution', settings.hdVideo ? '1280×720 HD' : '640×360'],
                  ['Frame Rate', '30 fps'],
                  ['Encryption', 'AES-256-GCM'],
                  ['Packet Loss', '0.0%'],
                ].map(([k, v]) => (
                  <div
                    key={k}
                    style={{
                      padding: 12,
                      borderRadius: 10,
                      border: '1px solid var(--zm-border-subtle-neutral)',
                      background: 'var(--zm-fill-subtler-neutral)',
                    }}
                  >
                    <div style={{ fontSize: 11.5, color: 'var(--zm-text-neutral)' }}>{k}</div>
                    <div style={{ fontSize: 15, fontWeight: 700, marginTop: 4 }}>{v}</div>
                  </div>
                ))}
              </div>
            )}

            {tab === 'account' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                  <ZoomAvatar name={me.name} avatarUrl={me.avatarUrl} color={me.avatarColor} size={56} />
                  <div>
                    <div style={{ fontSize: 17, fontWeight: 700 }}>{me.name}</div>
                    <div style={{ color: 'var(--zm-text-neutral)' }}>{me.email}</div>
                  </div>
                </div>
                <button type="button" className="zm-btn-primary" style={{ alignSelf: 'flex-start' }} onClick={() => openStudioForParticipant(me.id)}>
                  Edit My Name, Avatar & Camera
                </button>
              </div>
            )}

            {!['general', 'video', 'audio', 'meetings', 'accessibility', 'shortcuts', 'statistics', 'account'].includes(tab) && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <h3 style={{ margin: 0, fontSize: 15, textTransform: 'capitalize' }}>{tab} Settings</h3>
                <p style={{ color: 'var(--zm-text-neutral)', margin: 0 }}>
                  All {tab} preferences are active and synchronized with your Zoom Workplace session.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </ZoomDialog>
  );
};
