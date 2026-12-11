import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Download,
  Edit3,
  Hand,
  Image as ImageIcon,
  Mic,
  MicOff,
  Radio,
  Search,
  Sparkles,
  Trash2,
  Upload,
  UserPlus,
  Users,
  Video,
  VideoOff,
  X,
} from 'lucide-react';
import { useZoom } from '../../store/ZoomContext';
import {
  ParticipantRole,
  ProceduralScene,
  VideoSourceType,
  VirtualBgType,
} from '../../types/zoom';
import { pickAvatarColor, ZOOM_AVATAR_COLORS } from '../../utils/avatarColors';
import { saveMediaBlob } from '../../utils/mediaStorage';
import { ZoomAvatar } from '../common/ZoomAvatar';
import { ZoomDialog } from '../common/ZoomDialog';

export const CustomPeopleStudio: React.FC = () => {
  const {
    studioOpen,
    setStudioOpen,
    editingParticipantId,
    setEditingParticipantId,
    participants,
    addParticipant,
    bulkAddParticipants,
    updateParticipant,
    removeParticipant,
    clearCustomPeople,
    loadRosterPreset,
    exportRosterJson,
    importRosterJson,
    toggleParticipantCamera,
    toggleParticipantMute,
    toggleParticipantSpeaking,
    toggleParticipantHand,
    triggerReaction,
    muteAllParticipants,
    setAllCameras,
    settings,
    updateSettings,
    inMeeting,
    startNewMeeting,
    setActiveWindowTab,
    cleanCaptureMode,
    setCleanCaptureMode,
    showToast,
  } = useZoom();

  const [studioTab, setStudioTab] = useState<'single' | 'bulk' | 'roster'>('single');

  // Single add/edit form state
  const [name, setName] = useState('');
  const [pronouns, setPronouns] = useState('');
  const [title, setTitle] = useState('');
  const [role, setRole] = useState<ParticipantRole>('participant');
  const [avatarColor, setAvatarColor] = useState('#2974A8');
  const [avatarMediaId, setAvatarMediaId] = useState<string | undefined>(undefined);
  const [avatarUrl, setAvatarUrl] = useState<string | undefined>(undefined);
  const [cameraOn, setCameraOn] = useState(true);
  const [videoSource, setVideoSource] = useState<VideoSourceType>('procedural');
  const [videoMediaId, setVideoMediaId] = useState<string | undefined>(undefined);
  const [videoUrl, setVideoUrl] = useState<string | undefined>(undefined);
  const [proceduralScene, setProceduralScene] = useState<ProceduralScene>('office');
  const [virtualBg, setVirtualBg] = useState<VirtualBgType>('none');
  const [imageMotion, setImageMotion] = useState(true);
  const [mirrorVideo, setMirrorVideo] = useState(false);
  const [muted, setMuted] = useState(true);
  const [speaking, setSpeaking] = useState(false);
  const [handRaised, setHandRaised] = useState(false);
  const [inWaitingRoom, setInWaitingRoom] = useState(false);

  // Bulk generator state
  const [bulkCount, setBulkCount] = useState(10);
  const [bulkOnCamPct, setBulkOnCamPct] = useState(60);
  const [bulkMutedPct, setBulkMutedPct] = useState(90);
  const [bulkNamesText, setBulkNamesText] = useState('');
  const [bulkWaitingRoom, setBulkWaitingRoom] = useState(false);

  // Roster filter
  const [rosterSearch, setRosterSearch] = useState('');
  const [dragActive, setDragActive] = useState(false);

  const videoFileRef = useRef<HTMLInputElement>(null);
  const photoFileRef = useRef<HTMLInputElement>(null);
  const avatarFileRef = useRef<HTMLInputElement>(null);
  const dropFileRef = useRef<HTMLInputElement>(null);
  const importJsonRef = useRef<HTMLInputElement>(null);

  const editingTarget = editingParticipantId
    ? participants.find((p) => p.id === editingParticipantId)
    : undefined;

  useEffect(() => {
    if (editingTarget) {
      setStudioTab('single');
      setName(editingTarget.name);
      setPronouns(editingTarget.pronouns || '');
      setTitle(editingTarget.title || '');
      setRole(editingTarget.role);
      setAvatarColor(editingTarget.avatarColor);
      setAvatarMediaId(editingTarget.avatarMediaId);
      setAvatarUrl(editingTarget.avatarUrl);
      setCameraOn(editingTarget.cameraOn);
      setVideoSource(
        editingTarget.videoSource === 'none' ? 'procedural' : editingTarget.videoSource
      );
      setVideoMediaId(editingTarget.videoMediaId);
      setVideoUrl(editingTarget.videoUrl);
      setProceduralScene(editingTarget.proceduralScene || 'office');
      setVirtualBg(editingTarget.virtualBg || 'none');
      setImageMotion(editingTarget.imageMotion !== false);
      setMirrorVideo(Boolean(editingTarget.mirrorVideo));
      setMuted(editingTarget.muted);
      setSpeaking(editingTarget.speaking);
      setHandRaised(editingTarget.handRaised);
      setInWaitingRoom(Boolean(editingTarget.inWaitingRoom));
    } else if (studioOpen && !editingParticipantId) {
      setName('');
      setPronouns('');
      setTitle('');
      setRole('participant');
      setAvatarColor(pickAvatarColor(Date.now()));
      setAvatarMediaId(undefined);
      setAvatarUrl(undefined);
      setCameraOn(true);
      setVideoSource('procedural');
      setVideoMediaId(undefined);
      setVideoUrl(undefined);
      setProceduralScene('office');
      setVirtualBg('none');
      setImageMotion(true);
      setMirrorVideo(false);
      setMuted(true);
      setSpeaking(false);
      setHandRaised(false);
      setInWaitingRoom(false);
    }
  }, [editingTarget, studioOpen, editingParticipantId]);

  const handleUploadMedia = async (file: File, kind: 'video' | 'image' | 'avatar') => {
    const id = `media-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
    const url = await saveMediaBlob(id, file);
    if (kind === 'avatar') {
      setAvatarMediaId(id);
      setAvatarUrl(url);
    } else if (kind === 'video') {
      setVideoMediaId(id);
      setVideoUrl(url);
      setVideoSource('uploaded-video');
      setCameraOn(true);
    } else {
      setVideoMediaId(id);
      setVideoUrl(url);
      setVideoSource('uploaded-image');
      setCameraOn(true);
    }
  };

  const handleMultiDropFiles = async (files: FileList | File[]) => {
    const list = Array.from(files).filter(
      (f) => f.type.startsWith('image/') || f.type.startsWith('video/')
    );
    if (list.length === 0) return;

    for (const file of list) {
      const cleanName = file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').trim() || 'Guest';
      const id = `media-${Date.now()}-${Math.floor(Math.random() * 100000)}`;
      const url = await saveMediaBlob(id, file);
      const isVid = file.type.startsWith('video/');
      addParticipant({
        name: cleanName,
        role: 'participant',
        cameraOn: true,
        videoSource: isVid ? 'uploaded-video' : 'uploaded-image',
        videoMediaId: id,
        videoUrl: url,
        avatarColor: pickAvatarColor(cleanName + id),
        imageMotion: true,
        muted: true,
        speaking: false,
        handRaised: false,
        audioConnected: true,
      });
    }
    showToast(`Inserted ${list.length} On-Cam custom ${list.length === 1 ? 'person' : 'people'}`);
  };

  const handleSaveSingle = (e: React.FormEvent) => {
    e.preventDefault();
    const displayName = name.trim() || `Guest ${participants.length}`;
    if (editingTarget) {
      updateParticipant(editingTarget.id, {
        name: displayName,
        pronouns: pronouns.trim() || undefined,
        title: title.trim() || undefined,
        role: editingTarget.isMe ? 'host' : role,
        avatarColor,
        avatarMediaId,
        avatarUrl,
        cameraOn,
        videoSource: cameraOn ? videoSource : videoSource === 'none' ? 'procedural' : videoSource,
        videoMediaId,
        videoUrl,
        proceduralScene,
        virtualBg,
        imageMotion,
        mirrorVideo,
        muted: speaking ? false : muted,
        speaking,
        handRaised,
        inWaitingRoom: editingTarget.isMe ? false : inWaitingRoom,
      });
      setEditingParticipantId(null);
      showToast(`Updated ${displayName}`);
    } else {
      addParticipant({
        name: displayName,
        pronouns: pronouns.trim() || undefined,
        title: title.trim() || undefined,
        role,
        avatarColor,
        avatarMediaId,
        avatarUrl,
        cameraOn,
        videoSource: cameraOn ? videoSource : 'procedural',
        videoMediaId,
        videoUrl,
        proceduralScene,
        virtualBg,
        imageMotion,
        mirrorVideo,
        muted: speaking ? false : muted,
        speaking,
        handRaised,
        inWaitingRoom,
        audioConnected: true,
      });
      showToast(`Added ${displayName} (${cameraOn ? 'On-Cam' : 'Off-Cam'})`);
      setName('');
      setTitle('');
      setVideoMediaId(undefined);
      setVideoUrl(undefined);
      setAvatarMediaId(undefined);
      setAvatarUrl(undefined);
    }
  };

  const filteredRoster = participants.filter(
    (p) => !p.isRemote && p.name.toLowerCase().includes(rosterSearch.toLowerCase())
  );

  return (
    <ZoomDialog
      open={studioOpen}
      onClose={() => {
        setStudioOpen(false);
        setEditingParticipantId(null);
      }}
      titleId="custom-people-studio-title"
      width={760}
      height={660}
    >
      <div style={{ display: 'flex', flexDirection: 'column', width: '100%', height: '100%' }}>
        {/* Header */}
        <div
          style={{
            padding: '12px 18px',
            borderBottom: '1px solid var(--zm-border-subtle-neutral)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                width: 32,
                height: 32,
                borderRadius: 9,
                background: 'rgba(14,114,237,0.14)',
                color: '#0E72ED',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Users size={18} />
            </div>
            <div>
              <h2 id="custom-people-studio-title" style={{ margin: 0, fontSize: 16 }}>
                Custom People Studio ({participants.length} in room)
              </h2>
              <div style={{ fontSize: 11.5, color: 'var(--zm-text-neutral)' }}>
                Insert unlimited On-Cam (video, photo, webcam, animated) &amp; Off-Cam people · Ctrl+Shift+P
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {!inMeeting && (
              <button
                type="button"
                className="zm-btn-primary"
                style={{ height: 30, fontSize: 12 }}
                onClick={() => {
                  setStudioOpen(false);
                  startNewMeeting({ topic: 'Custom Meeting' });
                }}
              >
                Start Meeting Now
              </button>
            )}
            {inMeeting && (
              <button
                type="button"
                className="zm-btn-secondary"
                style={{ height: 30, fontSize: 12 }}
                onClick={() => {
                  setStudioOpen(false);
                  setActiveWindowTab('meeting');
                }}
              >
                Back to Stage
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setStudioOpen(false);
                setEditingParticipantId(null);
              }}
              aria-label="Close Custom People Studio"
              style={{ border: 'none', background: 'transparent', color: 'var(--zm-text-neutral)', padding: 4 }}
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Mode Tabs */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '8px 18px',
            borderBottom: '1px solid var(--zm-border-subtle-neutral)',
            background: 'var(--zm-bg-neutral)',
            gap: 8,
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', gap: 6 }}>
            {(
              [
                ['single', editingTarget ? `Edit: ${editingTarget.name}` : 'Add Single Person'],
                ['bulk', 'Bulk Generator & Dropzone'],
                ['roster', `Live Roster (${participants.length})`],
              ] as const
            ).map(([k, label]) => (
              <button
                key={k}
                type="button"
                onClick={() => setStudioTab(k)}
                className={studioTab === k ? 'zm-btn-primary' : 'zm-btn-secondary'}
                style={{ height: 30, fontSize: 12.5 }}
              >
                {label}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', gap: 6 }}>
            <button
              type="button"
              className="zm-btn-secondary"
              style={{ height: 28, padding: '0 9px', fontSize: 11.5 }}
              onClick={() => loadRosterPreset('standup')}
            >
              Standup (6)
            </button>
            <button
              type="button"
              className="zm-btn-secondary"
              style={{ height: 28, padding: '0 9px', fontSize: 11.5 }}
              onClick={() => loadRosterPreset('classroom')}
            >
              Class (30)
            </button>
            <button
              type="button"
              className="zm-btn-secondary"
              style={{ height: 28, padding: '0 9px', fontSize: 11.5 }}
              onClick={() => loadRosterPreset('townhall')}
            >
              Town Hall (55)
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="zm-scroll" style={{ flex: 1, padding: 18 }}>
          {studioTab === 'single' && (
            <form onSubmit={handleSaveSingle} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {/* Profile & Avatar Row */}
              <div style={{ display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
                  <ZoomAvatar
                    name={name || 'Guest'}
                    avatarUrl={avatarUrl}
                    color={avatarColor}
                    size={64}
                  />
                  <div style={{ display: 'flex', gap: 4 }}>
                    <button
                      type="button"
                      className="zm-btn-secondary"
                      style={{ height: 24, padding: '0 8px', fontSize: 11 }}
                      onClick={() => avatarFileRef.current?.click()}
                    >
                      Photo
                    </button>
                    {avatarUrl && (
                      <button
                        type="button"
                        className="zm-btn-secondary"
                        style={{ height: 24, padding: '0 6px', fontSize: 11 }}
                        onClick={() => {
                          setAvatarMediaId(undefined);
                          setAvatarUrl(undefined);
                        }}
                      >
                        Clear
                      </button>
                    )}
                  </div>
                  <input
                    ref={avatarFileRef}
                    type="file"
                    accept="image/*"
                    hidden
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleUploadMedia(f, 'avatar');
                      e.target.value = '';
                    }}
                  />
                </div>

                <div style={{ flex: 1, minWidth: 260, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12 }}>
                    <span>Display Name</span>
                    <input
                      className="zm-input"
                      placeholder="e.g. Jordan Taylor"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                    />
                  </label>
                  <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12 }}>
                    <span>Role</span>
                    <select
                      className="zm-input"
                      value={role}
                      disabled={editingTarget?.isMe}
                      onChange={(e) => setRole(e.target.value as ParticipantRole)}
                    >
                      <option value="participant">Participant</option>
                      <option value="co-host">Co-Host</option>
                      <option value="guest">Guest</option>
                      <option value="host">Host</option>
                    </select>
                  </label>
                  <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12 }}>
                    <span>Title (optional)</span>
                    <input
                      className="zm-input"
                      placeholder="e.g. Product Lead"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                    />
                  </label>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12 }}>
                    <span>Avatar Color</span>
                    <div style={{ display: 'flex', gap: 5, alignItems: 'center', height: 34 }}>
                      {ZOOM_AVATAR_COLORS.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => setAvatarColor(c)}
                          style={{
                            width: 20,
                            height: 20,
                            borderRadius: '50%',
                            border: avatarColor === c ? '2px solid var(--zm-text-stronger)' : 'none',
                            background: c,
                          }}
                        />
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Camera Mode: On-Cam vs Off-Cam */}
              <div
                style={{
                  padding: 14,
                  borderRadius: 12,
                  border: '1px solid var(--zm-border-subtle-neutral)',
                  background: 'var(--zm-fill-subtler-neutral)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 12,
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                  <strong style={{ fontSize: 13.5 }}>Camera State</strong>
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      type="button"
                      className={cameraOn ? 'zm-btn-primary' : 'zm-btn-secondary'}
                      style={{ height: 30 }}
                      onClick={() => setCameraOn(true)}
                    >
                      <Video size={14} />
                      <span>On-Cam</span>
                    </button>
                    <button
                      type="button"
                      className={!cameraOn ? 'zm-btn-primary' : 'zm-btn-secondary'}
                      style={{ height: 30 }}
                      onClick={() => setCameraOn(false)}
                    >
                      <VideoOff size={14} />
                      <span>Off-Cam (Avatar)</span>
                    </button>
                  </div>
                </div>

                {cameraOn && (
                  <>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
                      <button
                        type="button"
                        onClick={() => videoFileRef.current?.click()}
                        style={{
                          padding: 10,
                          borderRadius: 9,
                          border: videoSource === 'uploaded-video' ? '2px solid #0E72ED' : '1px solid var(--zm-border-subtle-neutral)',
                          background: 'var(--zm-surface-card)',
                          color: 'var(--zm-text-stronger)',
                          fontSize: 12,
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          gap: 5,
                        }}
                      >
                        <Upload size={16} color="#0E72ED" />
                        <span>Upload Video</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => photoFileRef.current?.click()}
                        style={{
                          padding: 10,
                          borderRadius: 9,
                          border: videoSource === 'uploaded-image' ? '2px solid #0E72ED' : '1px solid var(--zm-border-subtle-neutral)',
                          background: 'var(--zm-surface-card)',
                          color: 'var(--zm-text-stronger)',
                          fontSize: 12,
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          gap: 5,
                        }}
                      >
                        <ImageIcon size={16} color="#268543" />
                        <span>Upload Photo/GIF</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setVideoSource('procedural')}
                        style={{
                          padding: 10,
                          borderRadius: 9,
                          border: videoSource === 'procedural' ? '2px solid #0E72ED' : '1px solid var(--zm-border-subtle-neutral)',
                          background: 'var(--zm-surface-card)',
                          color: 'var(--zm-text-stronger)',
                          fontSize: 12,
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          gap: 5,
                        }}
                      >
                        <Sparkles size={16} color="#9053C2" />
                        <span>Animated Cam</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setVideoSource('live-webcam')}
                        style={{
                          padding: 10,
                          borderRadius: 9,
                          border: videoSource === 'live-webcam' ? '2px solid #0E72ED' : '1px solid var(--zm-border-subtle-neutral)',
                          background: 'var(--zm-surface-card)',
                          color: 'var(--zm-text-stronger)',
                          fontSize: 12,
                          display: 'flex',
                          flexDirection: 'column',
                          alignItems: 'center',
                          gap: 5,
                        }}
                      >
                        <Camera size={16} color="#FF5F0F" />
                        <span>Live Webcam</span>
                      </button>
                    </div>

                    <input
                      ref={videoFileRef}
                      type="file"
                      accept="video/*"
                      hidden
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleUploadMedia(f, 'video');
                        e.target.value = '';
                      }}
                    />
                    <input
                      ref={photoFileRef}
                      type="file"
                      accept="image/*"
                      hidden
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleUploadMedia(f, 'image');
                        e.target.value = '';
                      }}
                    />

                    {videoSource === 'procedural' && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12 }}>
                        <span>Room Scene:</span>
                        {(['office', 'loft', 'bookshelf', 'studio', 'cafe'] as ProceduralScene[]).map((sc) => (
                          <button
                            key={sc}
                            type="button"
                            onClick={() => setProceduralScene(sc)}
                            className={proceduralScene === sc ? 'zm-btn-primary' : 'zm-btn-secondary'}
                            style={{ height: 26, padding: '0 9px', fontSize: 11.5, textTransform: 'capitalize' }}
                          >
                            {sc}
                          </button>
                        ))}
                      </div>
                    )}

                    {(videoSource === 'uploaded-video' || videoSource === 'uploaded-image') && videoUrl && (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <div style={{ width: 128, height: 72, borderRadius: 8, overflow: 'hidden', background: '#000' }}>
                          {videoSource === 'uploaded-video' ? (
                            <video src={videoUrl} autoPlay loop muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                          ) : (
                            <img src={videoUrl} alt="Preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                          )}
                        </div>
                        <div style={{ fontSize: 12, color: 'var(--zm-text-neutral)' }}>
                          Media saved locally in IndexedDB — will persist across reloads.
                        </div>
                      </div>
                    )}

                    <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', fontSize: 12.5 }}>
                      <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <input type="checkbox" checked={mirrorVideo} onChange={(e) => setMirrorVideo(e.target.checked)} />
                        <span>Mirror video</span>
                      </label>
                      {videoSource === 'uploaded-image' && (
                        <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <input type="checkbox" checked={imageMotion} onChange={(e) => setImageMotion(e.target.checked)} />
                          <span>Subtle live webcam motion</span>
                        </label>
                      )}
                      <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span>Virtual Bg:</span>
                        <select
                          className="zm-input"
                          style={{ width: 110, height: 26, fontSize: 12 }}
                          value={virtualBg}
                          onChange={(e) => setVirtualBg(e.target.value as VirtualBgType)}
                        >
                          <option value="none">None</option>
                          <option value="blur">Blur</option>
                          <option value="office">Office</option>
                          <option value="bridge">Bridge</option>
                          <option value="aurora">Aurora</option>
                          <option value="beach">Beach</option>
                        </select>
                      </label>
                    </div>
                  </>
                )}
              </div>

              {/* Audio & Initial State */}
              <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', fontSize: 12.5 }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <input type="checkbox" checked={muted} onChange={(e) => setMuted(e.target.checked)} />
                  <span>Muted</span>
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <input
                    type="checkbox"
                    checked={speaking}
                    onChange={(e) => {
                      setSpeaking(e.target.checked);
                      if (e.target.checked) setMuted(false);
                    }}
                  />
                  <span>Speaking now (green active frame)</span>
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <input type="checkbox" checked={handRaised} onChange={(e) => setHandRaised(e.target.checked)} />
                  <span>Hand raised</span>
                </label>
                {!editingTarget?.isMe && (
                  <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <input type="checkbox" checked={inWaitingRoom} onChange={(e) => setInWaitingRoom(e.target.checked)} />
                    <span>Put in Waiting Room</span>
                  </label>
                )}
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
                {editingTarget && (
                  <button
                    type="button"
                    className="zm-btn-secondary"
                    onClick={() => setEditingParticipantId(null)}
                  >
                    Cancel Edit
                  </button>
                )}
                <button type="submit" className="zm-btn-primary">
                  <UserPlus size={14} />
                  <span>{editingTarget ? 'Save Changes' : 'Insert Custom Person'}</span>
                </button>
              </div>
            </form>
          )}

          {studioTab === 'bulk' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {/* Multi-file Dropzone */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragActive(false);
                  handleMultiDropFiles(e.dataTransfer.files);
                }}
                onClick={() => dropFileRef.current?.click()}
                style={{
                  padding: 22,
                  borderRadius: 12,
                  border: `2px dashed ${dragActive ? '#0E72ED' : 'var(--zm-border-neutral)'}`,
                  background: dragActive ? 'var(--zm-fill-subtler-primary)' : 'var(--zm-fill-subtler-neutral)',
                  textAlign: 'center',
                  cursor: 'pointer',
                }}
              >
                <Upload size={24} color="#0E72ED" style={{ marginBottom: 6 }} />
                <div style={{ fontWeight: 600, fontSize: 13.5 }}>
                  Drag &amp; drop multiple photos or videos here (or click to browse)
                </div>
                <div style={{ fontSize: 12, color: 'var(--zm-text-neutral)', marginTop: 3 }}>
                  Each image or video file instantly creates a custom On-Cam participant named from the file
                </div>
                <input
                  ref={dropFileRef}
                  type="file"
                  multiple
                  accept="image/*,video/*"
                  hidden
                  onChange={(e) => {
                    if (e.target.files) handleMultiDropFiles(e.target.files);
                    e.target.value = '';
                  }}
                />
              </div>

              {/* Bulk Generator */}
              <div
                style={{
                  padding: 16,
                  borderRadius: 12,
                  border: '1px solid var(--zm-border-subtle-neutral)',
                  background: 'var(--zm-surface-card)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 12,
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong style={{ fontSize: 14 }}>Bulk Custom People Generator</strong>
                  <div style={{ display: 'flex', gap: 6 }}>
                    {[5, 10, 25, 50].map((n) => (
                      <button
                        key={n}
                        type="button"
                        className="zm-btn-secondary"
                        style={{ height: 26, padding: '0 8px', fontSize: 11.5 }}
                        onClick={() => setBulkCount(n)}
                      >
                        {n}
                      </button>
                    ))}
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12, fontSize: 12.5 }}>
                  <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <span>Count (1–250): <strong>{bulkCount}</strong></span>
                    <input
                      type="number"
                      min={1}
                      max={250}
                      className="zm-input"
                      value={bulkCount}
                      onChange={(e) => setBulkCount(Number(e.target.value))}
                    />
                  </label>
                  <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <span>On-Cam Ratio: <strong>{bulkOnCamPct}%</strong></span>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={bulkOnCamPct}
                      onChange={(e) => setBulkOnCamPct(Number(e.target.value))}
                    />
                    <span style={{ fontSize: 11, color: 'var(--zm-text-neutral)' }}>
                      0% = All Off-Cam · 100% = All On-Cam
                    </span>
                  </label>
                  <label style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                    <span>Muted Ratio: <strong>{bulkMutedPct}%</strong></span>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={bulkMutedPct}
                      onChange={(e) => setBulkMutedPct(Number(e.target.value))}
                    />
                  </label>
                </div>

                <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 12.5 }}>
                  <span>Custom Names (optional, one per line)</span>
                  <textarea
                    rows={3}
                    value={bulkNamesText}
                    onChange={(e) => setBulkNamesText(e.target.value)}
                    placeholder="Alice Johnson&#10;Bob Smith&#10;Carlos Mendez..."
                    style={{
                      width: '100%',
                      padding: 8,
                      borderRadius: 8,
                      border: '1px solid var(--zm-input-border)',
                      background: 'var(--zm-bg-default)',
                      color: 'var(--zm-text-stronger)',
                      fontSize: 12.5,
                    }}
                  />
                </label>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12.5 }}>
                    <input
                      type="checkbox"
                      checked={bulkWaitingRoom}
                      onChange={(e) => setBulkWaitingRoom(e.target.checked)}
                    />
                    <span>Place generated people in Waiting Room</span>
                  </label>

                  <button
                    type="button"
                    className="zm-btn-primary"
                    onClick={() => {
                      bulkAddParticipants({
                        count: bulkCount,
                        onCamPercent: bulkOnCamPct,
                        mutedPercent: bulkMutedPct,
                        customNames: bulkNamesText.split('\n'),
                        inWaitingRoom: bulkWaitingRoom,
                      });
                    }}
                  >
                    <UserPlus size={14} />
                    <span>Insert {bulkCount} People</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {studioTab === 'roster' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {/* Global Live Controls */}
              <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                <div style={{ position: 'relative', flex: 1, minWidth: 180 }}>
                  <Search size={13} style={{ position: 'absolute', left: 9, top: 9, color: 'var(--zm-text-neutral)' }} />
                  <input
                    className="zm-input"
                    style={{ height: 30, paddingLeft: 28, fontSize: 12.5 }}
                    placeholder="Filter people..."
                    value={rosterSearch}
                    onChange={(e) => setRosterSearch(e.target.value)}
                  />
                </div>
                <button type="button" className="zm-btn-secondary" style={{ height: 30, fontSize: 12 }} onClick={() => setAllCameras(true)}>
                  All On-Cam
                </button>
                <button type="button" className="zm-btn-secondary" style={{ height: 30, fontSize: 12 }} onClick={() => setAllCameras(false)}>
                  All Off-Cam
                </button>
                <button type="button" className="zm-btn-secondary" style={{ height: 30, fontSize: 12 }} onClick={muteAllParticipants}>
                  Mute All
                </button>
                <button
                  type="button"
                  className={settings.autoSpeakerSim ? 'zm-btn-primary' : 'zm-btn-secondary'}
                  style={{ height: 30, fontSize: 12 }}
                  onClick={() => updateSettings({ autoSpeakerSim: !settings.autoSpeakerSim })}
                >
                  <Radio size={13} />
                  <span>{settings.autoSpeakerSim ? 'Auto-Speaker: ON' : 'Auto-Speaker'}</span>
                </button>
              </div>

              {/* Roster List */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {filteredRoster.map((p) => (
                  <div
                    key={p.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 10,
                      padding: '7px 10px',
                      borderRadius: 9,
                      border: '1px solid var(--zm-border-subtle-neutral)',
                      background: 'var(--zm-surface-card)',
                    }}
                  >
                    <ZoomAvatar name={p.name} avatarUrl={p.avatarUrl} color={p.avatarColor} size={32} />
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontSize: 13, fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {p.name} {p.inWaitingRoom ? '(Waiting Room)' : ''}
                      </div>
                      <div style={{ fontSize: 11, color: 'var(--zm-text-neutral)' }}>
                        {p.cameraOn ? `On-Cam (${p.videoSource})` : 'Off-Cam'} · {p.muted ? 'Muted' : 'Unmuted'}
                        {p.speaking ? ' · Speaking' : ''}
                      </div>
                    </div>

                    <button
                      type="button"
                      title="Toggle On-Cam / Off-Cam"
                      onClick={() => toggleParticipantCamera(p.id)}
                      className="zm-btn-secondary"
                      style={{ height: 28, padding: '0 8px', color: p.cameraOn ? '#268543' : '#E8173D' }}
                    >
                      {p.cameraOn ? <Video size={14} /> : <VideoOff size={14} />}
                    </button>
                    <button
                      type="button"
                      title="Toggle Mute"
                      onClick={() => toggleParticipantMute(p.id)}
                      className="zm-btn-secondary"
                      style={{ height: 28, padding: '0 8px', color: p.muted ? '#E8173D' : '#268543' }}
                    >
                      {p.muted ? <MicOff size={14} /> : <Mic size={14} />}
                    </button>
                    <button
                      type="button"
                      title="Toggle Speaking"
                      onClick={() => toggleParticipantSpeaking(p.id)}
                      className={p.speaking ? 'zm-btn-primary' : 'zm-btn-secondary'}
                      style={{ height: 28, padding: '0 8px', fontSize: 11.5 }}
                    >
                      Speak
                    </button>
                    <button
                      type="button"
                      title="Raise / Lower Hand"
                      onClick={() => toggleParticipantHand(p.id)}
                      className={p.handRaised ? 'zm-btn-primary' : 'zm-btn-secondary'}
                      style={{ height: 28, padding: '0 7px' }}
                    >
                      <Hand size={13} />
                    </button>
                    <button
                      type="button"
                      title="Trigger 👏 reaction"
                      onClick={() => triggerReaction(p.id, '👏')}
                      className="zm-btn-secondary"
                      style={{ height: 28, padding: '0 7px' }}
                    >
                      👏
                    </button>
                    <button
                      type="button"
                      title="Edit"
                      onClick={() => setEditingParticipantId(p.id)}
                      className="zm-btn-secondary"
                      style={{ height: 28, padding: '0 7px' }}
                    >
                      <Edit3 size={13} />
                    </button>
                    {!p.isMe && (
                      <button
                        type="button"
                        title="Remove"
                        onClick={() => removeParticipant(p.id)}
                        className="zm-btn-secondary"
                        style={{ height: 28, padding: '0 7px', color: '#E8173D' }}
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                ))}
              </div>

              {/* Export / Import / Clean Capture / Clear */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, paddingTop: 6 }}>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    type="button"
                    className="zm-btn-secondary"
                    style={{ height: 30, fontSize: 12 }}
                    onClick={() => {
                      const json = exportRosterJson();
                      const blob = new Blob([json], { type: 'application/json' });
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement('a');
                      a.href = url;
                      a.download = 'zoom-custom-people.json';
                      a.click();
                      URL.revokeObjectURL(url);
                    }}
                  >
                    <Download size={13} />
                    <span>Export JSON</span>
                  </button>
                  <button
                    type="button"
                    className="zm-btn-secondary"
                    style={{ height: 30, fontSize: 12 }}
                    onClick={() => importJsonRef.current?.click()}
                  >
                    <Upload size={13} />
                    <span>Import JSON</span>
                  </button>
                  <input
                    ref={importJsonRef}
                    type="file"
                    accept="application/json"
                    hidden
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      const txt = await f.text();
                      importRosterJson(txt);
                      e.target.value = '';
                    }}
                  />
                  <button
                    type="button"
                    className="zm-btn-secondary"
                    style={{ height: 30, fontSize: 12 }}
                    onClick={() => setCleanCaptureMode(!cleanCaptureMode)}
                  >
                    {cleanCaptureMode ? 'Show People Pill' : 'Clean Capture Mode'}
                  </button>
                </div>

                <button
                  type="button"
                  className="zm-btn-danger"
                  style={{ height: 30, fontSize: 12 }}
                  onClick={clearCustomPeople}
                >
                  Clear All Custom People
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </ZoomDialog>
  );
};
