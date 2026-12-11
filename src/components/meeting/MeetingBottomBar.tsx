import React, { useRef, useState } from 'react';
import { ChevronUp, Sparkles, UserPlus } from 'lucide-react';
import { useZoom } from '../../store/ZoomContext';
import { VirtualBgType } from '../../types/zoom';
import { ToolbarPopoverMenu } from '../common/ToolbarPopoverMenu';
import { ZoomIcon } from '../common/ZoomIcon';

const QUICK_EMOJIS = ['👏', '👍', '❤️', '😂', '😮', '🎉'];

export const MeetingBottomBar: React.FC = () => {
  const {
    me,
    participants,
    toggleMyMute,
    toggleMyVideo,
    sidePanel,
    setSidePanel,
    unreadMeetingChat,
    clearUnreadMeetingChat,
    triggerReaction,
    toggleParticipantHand,
    setActiveModal,
    openSettingsTab,
    openStudioForParticipant,
    security,
    updateSecurity,
    recordingState,
    toggleRecording,
    captionsEnabled,
    setCaptionsEnabled,
    shareState,
    stopShare,
    leaveMeeting,
    meetingInfo,
    updateParticipant,
    cleanCaptureMode,
    setCleanCaptureMode,
    showToast,
    cameras,
    microphones,
    speakers,
    hasCameraLabels,
    hasMicLabels,
    canSelectSpeaker,
    settings,
    refreshMediaDevices,
    selectCamera,
    selectMic,
    selectSpeaker,
    testSpeaker,
    sessionRole,
  } = useZoom();

  const [openMenu, setOpenMenu] = useState<
    null | 'audio' | 'video' | 'participants' | 'react' | 'share' | 'security' | 'more' | 'end'
  >(null);
  const [menuInitialFocus, setMenuInitialFocus] = useState<'first' | 'last' | null>(null);
  const [reactAsId, setReactAsId] = useState<string>('me');
  const audioCaretRef = useRef<HTMLButtonElement>(null);
  const videoCaretRef = useRef<HTMLButtonElement>(null);

  const toggleMenu = (m: typeof openMenu, focusMode: 'first' | 'last' | null = null) => {
    setMenuInitialFocus(focusMode);
    setOpenMenu((prev) => (prev === m ? null : m));
  };

  const handleCaretKeyDown = (
    m: 'audio' | 'video',
    e: React.KeyboardEvent<HTMLButtonElement>
  ) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      void refreshMediaDevices();
      setMenuInitialFocus(e.key === 'ArrowUp' ? 'last' : 'first');
      setOpenMenu(m);
    }
  };

  const activeMicId =
    settings.selectedMicId ||
    microphones.find((m) => m.deviceId === 'default')?.deviceId ||
    microphones[0]?.deviceId ||
    '';
  const activeSpeakerId =
    settings.selectedSpeakerId ||
    speakers.find((s) => s.deviceId === 'default')?.deviceId ||
    speakers[0]?.deviceId ||
    '';
  const isVirtualCamSelected =
    settings.selectedCameraId === 'virtual-studio' ||
    (me.cameraOn && me.videoSource !== 'live-webcam');
  const activeCameraId = isVirtualCamSelected
    ? 'virtual-studio'
    : settings.selectedCameraId || cameras[0]?.deviceId || '';

  const activeParticipantsCount = participants.filter((p) => !p.inWaitingRoom).length;
  const waitingCount = participants.filter((p) => p.inWaitingRoom).length;

  const micIcon = me.muted
    ? '/zoom-assets/toolbar/new_toolbar_unmute_voip.svg'
    : '/zoom-assets/toolbar/new_toolbar_mute_voip.svg';

  const videoIcon = me.cameraOn
    ? '/zoom-assets/toolbar/new_toolbar_stop_video.svg'
    : '/zoom-assets/toolbar/new_toolbar_start_video.svg';

  return (
    <footer
      role="toolbar"
      aria-label="Meeting controls"
      className="zm-meeting-bottombar"
    >
      {/* Left Group: Audio & Video */}
      <div role="group" aria-label="Audio and Video" style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
        {/* Audio */}
        <div className="zm-bar-btn-group">
          <button
            type="button"
            className="zm-bar-btn"
            aria-pressed={!me.muted}
            onClick={() => {
              setOpenMenu(null);
              toggleMyMute();
            }}
          >
            <ZoomIcon src={micIcon} size={22} />
            <span>{me.muted ? 'Unmute' : 'Audio'}</span>
          </button>
          <button
            id="audio-caret-btn"
            ref={audioCaretRef}
            type="button"
            className="zm-bar-caret"
            aria-label="Audio options"
            aria-haspopup="menu"
            aria-expanded={openMenu === 'audio'}
            onKeyDown={(e) => handleCaretKeyDown('audio', e)}
            onClick={() => {
              if (openMenu !== 'audio') void refreshMediaDevices();
              toggleMenu('audio');
            }}
          >
            <ChevronUp size={12} />
          </button>
          <ToolbarPopoverMenu
            open={openMenu === 'audio'}
            onClose={() => setOpenMenu((prev) => (prev === 'audio' ? null : prev))}
            triggerRef={audioCaretRef}
            labelledBy="audio-caret-btn"
            initialFocus={menuInitialFocus}
            width={296}
          >
            <div role="group" aria-label="Select a Microphone">
              <div className="zm-toolbar-menu-label">Select a Microphone</div>
              {microphones.length > 0 ? (
                microphones.map((m, idx) => {
                  const checked = activeMicId ? m.deviceId === activeMicId : idx === 0;
                  return (
                    <button
                      key={m.deviceId || `mic-${idx}`}
                      type="button"
                      role="menuitemradio"
                      aria-checked={checked}
                      className="zm-toolbar-menu-item"
                      onClick={() => {
                        void selectMic(m.deviceId);
                        setOpenMenu(null);
                      }}
                    >
                      <span className="zm-menu-text">{m.label}</span>
                    </button>
                  );
                })
              ) : (
                <button
                  type="button"
                  role="menuitemradio"
                  aria-checked="true"
                  className="zm-toolbar-menu-item"
                  onClick={() => setOpenMenu(null)}
                >
                  <span className="zm-menu-text">Default System Microphone</span>
                </button>
              )}
              {!hasMicLabels && (
                <button
                  type="button"
                  role="menuitem"
                  className="zm-toolbar-menu-item zm-menu-accent"
                  onClick={() => void refreshMediaDevices('audio')}
                >
                  <span className="zm-menu-text">Allow microphone access...</span>
                </button>
              )}
            </div>

            <hr aria-hidden="true" />

            <div role="group" aria-label="Select a Speaker">
              <div className="zm-toolbar-menu-label">Select a Speaker</div>
              {canSelectSpeaker && speakers.length > 0 ? (
                speakers.map((s, idx) => {
                  const checked = activeSpeakerId ? s.deviceId === activeSpeakerId : idx === 0;
                  return (
                    <button
                      key={s.deviceId || `spk-${idx}`}
                      type="button"
                      role="menuitemradio"
                      aria-checked={checked}
                      className="zm-toolbar-menu-item"
                      onClick={() => {
                        selectSpeaker(s.deviceId);
                        setOpenMenu(null);
                      }}
                    >
                      <span className="zm-menu-text">{s.label}</span>
                    </button>
                  );
                })
              ) : (
                <button
                  type="button"
                  role="menuitemradio"
                  aria-checked="true"
                  className="zm-toolbar-menu-item"
                  onClick={() => setOpenMenu(null)}
                >
                  <span className="zm-menu-text">Same as System</span>
                </button>
              )}
            </div>

            <hr aria-hidden="true" />

            <button
              type="button"
              role="menuitem"
              className="zm-toolbar-menu-item"
              onClick={() => {
                void testSpeaker();
              }}
            >
              <span className="zm-menu-text">Test Speaker</span>
            </button>
            <button
              type="button"
              role="menuitem"
              className="zm-toolbar-menu-item"
              onClick={() => {
                void refreshMediaDevices();
                showToast('Refreshed audio devices');
              }}
            >
              <span className="zm-menu-text">Refresh Devices</span>
            </button>
            <button
              type="button"
              role="menuitem"
              className="zm-toolbar-menu-item"
              onClick={() => {
                setOpenMenu(null);
                openSettingsTab('audio');
              }}
            >
              <span className="zm-menu-text">Audio Settings...</span>
            </button>
          </ToolbarPopoverMenu>
        </div>

        {/* Video */}
        <div className="zm-bar-btn-group">
          <button
            type="button"
            className="zm-bar-btn"
            aria-pressed={me.cameraOn}
            onClick={() => {
              setOpenMenu(null);
              void toggleMyVideo();
            }}
          >
            <ZoomIcon src={videoIcon} size={22} />
            <span>{me.cameraOn ? 'Stop Video' : 'Video'}</span>
          </button>
          <button
            id="video-caret-btn"
            ref={videoCaretRef}
            type="button"
            className="zm-bar-caret"
            aria-label="Video options"
            aria-haspopup="menu"
            aria-expanded={openMenu === 'video'}
            onKeyDown={(e) => handleCaretKeyDown('video', e)}
            onClick={() => {
              if (openMenu !== 'video') void refreshMediaDevices();
              toggleMenu('video');
            }}
          >
            <ChevronUp size={12} />
          </button>
          <ToolbarPopoverMenu
            open={openMenu === 'video'}
            onClose={() => setOpenMenu((prev) => (prev === 'video' ? null : prev))}
            triggerRef={videoCaretRef}
            labelledBy="video-caret-btn"
            initialFocus={menuInitialFocus}
            width={296}
          >
            <div role="group" aria-label="Select a Camera">
              <div className="zm-toolbar-menu-label">Select a Camera</div>
              {cameras.map((c, idx) => {
                const checked = !isVirtualCamSelected && (activeCameraId ? c.deviceId === activeCameraId : idx === 0);
                return (
                  <button
                    key={c.deviceId || `cam-${idx}`}
                    type="button"
                    role="menuitemradio"
                    aria-checked={checked}
                    className="zm-toolbar-menu-item"
                    onClick={() => {
                      void selectCamera(c.deviceId);
                      setOpenMenu(null);
                    }}
                  >
                    <span className="zm-menu-text">{c.label}</span>
                  </button>
                );
              })}
              <button
                type="button"
                role="menuitemradio"
                aria-checked={isVirtualCamSelected}
                className="zm-toolbar-menu-item"
                onClick={() => {
                  void selectCamera('virtual-studio');
                  setOpenMenu(null);
                }}
              >
                <span className="zm-menu-text">Virtual Studio Camera (Animated / Custom)</span>
              </button>
              {!hasCameraLabels && (
                <button
                  type="button"
                  role="menuitem"
                  className="zm-toolbar-menu-item zm-menu-accent"
                  onClick={() => void refreshMediaDevices('video')}
                >
                  <span className="zm-menu-text">Allow camera access...</span>
                </button>
              )}
            </div>

            <hr aria-hidden="true" />

            <div role="group" aria-label="Virtual Background">
              <div className="zm-toolbar-menu-label">Virtual Background</div>
              {(['none', 'blur', 'office', 'bridge', 'aurora'] as VirtualBgType[]).map((bg) => (
                <button
                  key={bg}
                  type="button"
                  role="menuitemradio"
                  aria-checked={(me.virtualBg || 'none') === bg}
                  className="zm-toolbar-menu-item"
                  style={{ textTransform: 'capitalize' }}
                  onClick={() => {
                    updateParticipant(me.id, {
                      virtualBg: bg,
                      cameraOn: true,
                      videoSource: me.videoSource === 'none' ? 'procedural' : me.videoSource,
                    });
                    setOpenMenu(null);
                  }}
                >
                  <span className="zm-menu-text">{bg === 'none' ? 'None' : bg}</span>
                </button>
              ))}
            </div>

            <hr aria-hidden="true" />

            <button
              type="button"
              role="menuitem"
              className="zm-toolbar-menu-item zm-menu-accent"
              onClick={() => {
                setOpenMenu(null);
                openStudioForParticipant(me.id);
              }}
            >
              <span className="zm-menu-text">Upload Custom Camera Video / Photo...</span>
            </button>
            <button
              type="button"
              role="menuitem"
              className="zm-toolbar-menu-item"
              onClick={() => {
                void refreshMediaDevices();
                showToast('Refreshed camera list');
              }}
            >
              <span className="zm-menu-text">Refresh Cameras</span>
            </button>
            <button
              type="button"
              role="menuitem"
              className="zm-toolbar-menu-item"
              onClick={() => {
                setOpenMenu(null);
                openSettingsTab('video');
              }}
            >
              <span className="zm-menu-text">Video Settings...</span>
            </button>
          </ToolbarPopoverMenu>
        </div>
      </div>

      {/* Center Group: Zoom Workplace 6.5.11 Primary Collaboration Controls */}
      <div
        role="group"
        aria-label="Collaboration tools"
        style={{ display: 'flex', alignItems: 'center', gap: 2, overflowX: 'auto', maxWidth: '100%' }}
      >
        {/* Participants */}
        <div className="zm-bar-btn-group">
          <button
            type="button"
            className="zm-bar-btn"
            aria-pressed={sidePanel === 'participants'}
            onClick={() => {
              setOpenMenu(null);
              setSidePanel(sidePanel === 'participants' ? null : 'participants');
            }}
          >
            <ZoomIcon src="/zoom-assets/toolbar/new_toolbar_participant.svg" size={22} />
            <span>Participants</span>
            <span className="zm-bar-badge" style={{ right: 17, background: waitingCount > 0 ? '#F59E0B' : 'rgba(255,255,255,0.22)' }}>
              {activeParticipantsCount}
            </span>
          </button>
          <button
            type="button"
            className="zm-bar-caret"
            aria-label="Participants options"
            onClick={() => toggleMenu('participants')}
          >
            <ChevronUp size={12} />
          </button>
          {openMenu === 'participants' && (
            <div
              className="zm-dark-popover"
              style={{ position: 'absolute', bottom: 62, left: 0, width: 220, padding: 8, zIndex: 70 }}
            >
              <button
                type="button"
                onClick={() => {
                  setOpenMenu(null);
                  openStudioForParticipant(null);
                }}
                style={{ width: '100%', border: 'none', background: 'rgba(14,114,237,0.2)', color: '#60A5FA', padding: '8px', borderRadius: 6, textAlign: 'left', fontSize: 12.5, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}
              >
                <UserPlus size={14} />
                <span>Add Custom People...</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setOpenMenu(null);
                  navigator.clipboard?.writeText(meetingInfo.inviteLink).catch(() => {});
                  showToast('Invite link copied');
                }}
                style={{ width: '100%', border: 'none', background: 'transparent', color: '#DFE3E8', padding: '7px 8px', borderRadius: 6, textAlign: 'left', fontSize: 12.5 }}
              >
                Copy Invite Link
              </button>
            </div>
          )}
        </div>

        {/* Chat */}
        <button
          type="button"
          className="zm-bar-btn"
          aria-pressed={sidePanel === 'chat'}
          onClick={() => {
            setOpenMenu(null);
            clearUnreadMeetingChat();
            setSidePanel(sidePanel === 'chat' ? null : 'chat');
          }}
        >
          <ZoomIcon
            src={
              unreadMeetingChat > 0
                ? '/zoom-assets/toolbar/new_toolbar_chat_unread.svg'
                : '/zoom-assets/toolbar/new_toolbar_chat.svg'
            }
            size={22}
          />
          <span>Chat</span>
          {unreadMeetingChat > 0 && <span className="zm-bar-badge">{unreadMeetingChat}</span>}
        </button>

        {/* React */}
        <div className="zm-bar-btn-group">
          <button
            type="button"
            className="zm-bar-btn"
            aria-pressed={openMenu === 'react'}
            onClick={() => toggleMenu('react')}
          >
            <ZoomIcon src="/zoom-assets/toolbar/new_toolbar_reactions.svg" size={22} />
            <span>React</span>
          </button>
          {openMenu === 'react' && (
            <div
              className="zm-dark-popover"
              style={{
                position: 'absolute',
                bottom: 64,
                left: '50%',
                transform: 'translateX(-50%)',
                width: 270,
                padding: 10,
                zIndex: 70,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                {QUICK_EMOJIS.map((em) => (
                  <button
                    key={em}
                    type="button"
                    onClick={() => {
                      triggerReaction(reactAsId, em);
                      setOpenMenu(null);
                    }}
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: 8,
                      border: 'none',
                      background: 'rgba(255,255,255,0.08)',
                      fontSize: 20,
                    }}
                  >
                    {em}
                  </button>
                ))}
              </div>
              <button
                type="button"
                onClick={() => {
                  toggleParticipantHand(reactAsId);
                  setOpenMenu(null);
                }}
                style={{
                  width: '100%',
                  height: 34,
                  border: 'none',
                  borderRadius: 8,
                  background: 'rgba(255,255,255,0.1)',
                  color: '#fff',
                  fontSize: 13,
                  fontWeight: 500,
                  marginBottom: 8,
                }}
              >
                ✋ Raise / Lower Hand
              </button>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11.5, color: '#98A0A9' }}>
                <span>As:</span>
                <select
                  value={reactAsId}
                  onChange={(e) => setReactAsId(e.target.value)}
                  style={{
                    flex: 1,
                    height: 26,
                    borderRadius: 6,
                    border: '1px solid #3B3F44',
                    background: '#181A1D',
                    color: '#fff',
                    fontSize: 11.5,
                  }}
                >
                  {participants
                    .filter((p) => !p.inWaitingRoom && !p.isRemote)
                    .map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}
        </div>

        {/* Share */}
        <button
          type="button"
          className="zm-bar-btn"
          aria-pressed={shareState.active}
          onClick={() => {
            setOpenMenu(null);
            if (shareState.active) stopShare();
            else setActiveModal('share');
          }}
        >
          <ZoomIcon src="/zoom-assets/toolbar/new_toolbar_share.svg" size={22} />
          <span style={{ color: shareState.active ? '#FF5E77' : '#35D07F' }}>
            {shareState.active ? 'Stop Share' : 'Share'}
          </span>
        </button>

        {/* Host tools (Security) */}
        <div className="zm-bar-btn-group">
          <button
            type="button"
            className="zm-bar-btn"
            aria-pressed={openMenu === 'security'}
            onClick={() => toggleMenu('security')}
          >
            <ZoomIcon src="/zoom-assets/toolbar/new_toolbar_security.svg" size={22} />
            <span>Host tools</span>
          </button>
          {openMenu === 'security' && (
            <div
              className="zm-dark-popover"
              style={{ position: 'absolute', bottom: 64, left: 0, width: 245, padding: 8, zIndex: 70, fontSize: 12.5 }}
            >
              {(
                [
                  ['lockMeeting', 'Lock Meeting'],
                  ['enableWaitingRoom', 'Enable Waiting Room'],
                  ['hideProfilePictures', 'Hide Profile Pictures'],
                  ['focusMode', 'Focus Mode'],
                ] as const
              ).map(([k, label]) => (
                <label
                  key={k}
                  style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '6px 8px', cursor: 'pointer' }}
                >
                  <input
                    type="checkbox"
                    checked={security[k]}
                    onChange={(e) => updateSecurity({ [k]: e.target.checked })}
                  />
                  <span>{label}</span>
                </label>
              ))}
              <hr style={{ border: 'none', borderTop: '1px solid #3B3F44', margin: '4px 0' }} />
              <div style={{ padding: '4px 8px', fontSize: 11, color: '#98A0A9' }}>Allow participants to:</div>
              {(
                [
                  ['allowShareScreen', 'Share Screen'],
                  ['allowChat', 'Chat'],
                  ['allowRename', 'Rename Themselves'],
                  ['allowUnmuteSelf', 'Unmute Themselves'],
                  ['allowStartVideo', 'Start Video'],
                ] as const
              ).map(([k, label]) => (
                <label
                  key={k}
                  style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '5px 8px', cursor: 'pointer' }}
                >
                  <input
                    type="checkbox"
                    checked={security[k]}
                    onChange={(e) => updateSecurity({ [k]: e.target.checked })}
                  />
                  <span>{label}</span>
                </label>
              ))}
            </div>
          )}
        </div>

        {/* Record */}
        <button
          type="button"
          className="zm-bar-btn"
          aria-pressed={recordingState !== 'idle'}
          onClick={() =>
            toggleRecording(recordingState === 'idle' ? 'start' : 'stop')
          }
        >
          <ZoomIcon
            src={
              recordingState === 'idle'
                ? '/zoom-assets/toolbar/new_toolbar_record.svg'
                : '/zoom-assets/toolbar/new_toolbar_record_stop.svg'
            }
            size={22}
          />
          <span>{recordingState === 'idle' ? 'Record' : 'Stop Rec'}</span>
        </button>

        {/* Show Captions */}
        <button
          type="button"
          className="zm-bar-btn"
          aria-pressed={captionsEnabled}
          onClick={() => setCaptionsEnabled((v) => !v)}
        >
          <ZoomIcon src="/zoom-assets/toolbar/new_toolbar_cc.svg" size={22} />
          <span>Captions</span>
        </button>

        {/* AI Companion */}
        <button
          type="button"
          className="zm-bar-btn"
          aria-pressed={sidePanel === 'ai-companion'}
          onClick={() =>
            setSidePanel(sidePanel === 'ai-companion' ? null : 'ai-companion')
          }
        >
          <ZoomIcon src="/zoom-assets/toolbar/new_toolbar_aic.svg" size={22} />
          <span>AI Companion</span>
        </button>

        {/* Whiteboards */}
        <button
          type="button"
          className="zm-bar-btn"
          onClick={() => {
            if (shareState.active && shareState.mode === 'whiteboard') stopShare();
            else setActiveModal('share');
          }}
        >
          <ZoomIcon src="/zoom-assets/toolbar/new_toolbar_whiteboard.svg" size={22} />
          <span>Whiteboards</span>
        </button>

        {/* Notes */}
        <button
          type="button"
          className="zm-bar-btn"
          aria-pressed={sidePanel === 'notes'}
          onClick={() => setSidePanel(sidePanel === 'notes' ? null : 'notes')}
        >
          <ZoomIcon src="/zoom-assets/toolbar/new_toolbar_notes.svg" size={22} />
          <span>Notes</span>
        </button>

        {/* Breakout Rooms */}
        <button
          type="button"
          className="zm-bar-btn"
          onClick={() => setActiveModal('breakout')}
        >
          <ZoomIcon src="/zoom-assets/toolbar/new_toolbar_bo.svg" size={22} />
          <span>Breakout</span>
        </button>

        {/* Polls */}
        <button
          type="button"
          className="zm-bar-btn"
          onClick={() => setActiveModal('polls')}
        >
          <ZoomIcon src="/zoom-assets/toolbar/new_toolbar_polling.svg" size={22} />
          <span>Polls</span>
        </button>

        {/* More */}
        <div className="zm-bar-btn-group">
          <button
            type="button"
            className="zm-bar-btn"
            aria-pressed={openMenu === 'more'}
            onClick={() => toggleMenu('more')}
          >
            <ZoomIcon src="/zoom-assets/toolbar/new_toolbar_more.svg" size={22} />
            <span>More</span>
          </button>
          {openMenu === 'more' && (
            <div
              className="zm-dark-popover"
              style={{ position: 'absolute', bottom: 64, right: 0, width: 235, padding: 8, zIndex: 70 }}
            >
              <button
                type="button"
                onClick={() => {
                  setOpenMenu(null);
                  openStudioForParticipant(null);
                }}
                style={{ width: '100%', border: 'none', background: 'rgba(14,114,237,0.2)', color: '#60A5FA', padding: '8px', borderRadius: 6, textAlign: 'left', fontSize: 12.5, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 7 }}
              >
                <Sparkles size={14} />
                <span>Custom People Studio</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setOpenMenu(null);
                  setSidePanel(sidePanel === 'transcript' ? null : 'transcript');
                }}
                style={{ width: '100%', border: 'none', background: 'transparent', color: '#DFE3E8', padding: '7px 8px', borderRadius: 6, textAlign: 'left', fontSize: 12.5 }}
              >
                Full Transcript
              </button>
              <button
                type="button"
                onClick={() => {
                  setOpenMenu(null);
                  setSidePanel(sidePanel === 'docs' ? null : 'docs');
                }}
                style={{ width: '100%', border: 'none', background: 'transparent', color: '#DFE3E8', padding: '7px 8px', borderRadius: 6, textAlign: 'left', fontSize: 12.5 }}
              >
                Docs
              </button>
              <button
                type="button"
                onClick={() => {
                  setOpenMenu(null);
                  setSidePanel(sidePanel === 'apps' ? null : 'apps');
                }}
                style={{ width: '100%', border: 'none', background: 'transparent', color: '#DFE3E8', padding: '7px 8px', borderRadius: 6, textAlign: 'left', fontSize: 12.5 }}
              >
                Apps & Timer
              </button>
              <button
                type="button"
                onClick={() => {
                  setOpenMenu(null);
                  setCleanCaptureMode(!cleanCaptureMode);
                }}
                style={{ width: '100%', border: 'none', background: 'transparent', color: '#DFE3E8', padding: '7px 8px', borderRadius: 6, textAlign: 'left', fontSize: 12.5 }}
              >
                {cleanCaptureMode ? 'Exit Clean Capture Mode' : 'Clean Capture Mode (Ctrl+Shift+H)'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setOpenMenu(null);
                  openSettingsTab('general');
                }}
                style={{ width: '100%', border: 'none', background: 'transparent', color: '#DFE3E8', padding: '7px 8px', borderRadius: 6, textAlign: 'left', fontSize: 12.5 }}
              >
                Meeting Settings...
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Right Group: End / Leave Meeting */}
      <div style={{ position: 'relative' }}>
        <button
          type="button"
          className="zm-btn-danger"
          style={{ height: 34, padding: '0 16px', borderRadius: 8, fontSize: 13 }}
          onClick={() => {
            if (sessionRole === 'guest') {
              leaveMeeting(false);
            } else {
              toggleMenu('end');
            }
          }}
        >
          {sessionRole === 'guest' ? 'Leave' : 'End'}
        </button>

        {openMenu === 'end' && sessionRole === 'host' && (
          <div
            className="zm-dark-popover"
            style={{
              position: 'absolute',
              bottom: 46,
              right: 0,
              width: 220,
              padding: 10,
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
              zIndex: 75,
            }}
          >
            <button
              type="button"
              className="zm-btn-danger"
              style={{ width: '100%' }}
              onClick={() => {
                setOpenMenu(null);
                leaveMeeting(true);
              }}
            >
              End Meeting for All
            </button>
            <button
              type="button"
              onClick={() => {
                setOpenMenu(null);
                leaveMeeting(false);
              }}
              style={{
                width: '100%',
                height: 34,
                borderRadius: 8,
                border: '1px solid #3B3F44',
                background: 'rgba(255,255,255,0.08)',
                color: '#fff',
                fontSize: 13,
                fontWeight: 500,
              }}
            >
              Leave Meeting
            </button>
          </div>
        )}
      </div>
    </footer>
  );
};
