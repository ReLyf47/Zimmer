import React, { useEffect, useRef, useState } from 'react';
import {
  Copy,
  Hand,
  Image as ImageIcon,
  Mic,
  MicOff,
  Plus,
  RefreshCw,
  Trash2,
  Upload,
  Users,
  Video,
  VideoOff,
  X,
} from 'lucide-react';
import { useZoom } from '../../../store/ZoomContext';
import { AppearanceTheme, Participant, ParticipantRole, ProceduralScene } from '../../../types/zoom';
import { pickAvatarColor } from '../../../utils/avatarColors';
import { SAMPLE_NAMES_POOL } from '../../../utils/defaultData';
import { saveMediaBlob } from '../../../utils/mediaStorage';
import { ZoomAvatar } from '../../common/ZoomAvatar';
import { ZoomDialog } from '../../common/ZoomDialog';

const SCENES: ProceduralScene[] = ['office', 'loft', 'bookshelf', 'studio', 'cafe'];

function makeCustomPerson(index: number, overrides?: Partial<Participant>): Participant {
  const baseName = SAMPLE_NAMES_POOL[index % SAMPLE_NAMES_POOL.length];
  const suffix =
    index >= SAMPLE_NAMES_POOL.length
      ? ` ${Math.floor(index / SAMPLE_NAMES_POOL.length) + 1}`
      : '';
  const name = `${baseName}${suffix}`;
  const id = `setup-${Date.now()}-${index}-${Math.floor(Math.random() * 10000)}`;
  return {
    id,
    name,
    role: 'participant',
    cameraOn: index % 3 !== 2,
    videoSource: 'procedural',
    avatarColor: pickAvatarColor(name + id),
    virtualBg: 'none',
    proceduralSeed: 1200 + index * 67 + Math.floor(Math.random() * 50),
    proceduralScene: SCENES[index % SCENES.length],
    muted: index !== 0,
    speaking: false,
    audioLevel: 0,
    handRaised: false,
    inWaitingRoom: false,
    audioConnected: true,
    connectionQuality: 'good',
    ...overrides,
  };
}

export const NewMeetingSetupModal: React.FC = () => {
  const {
    activeModal,
    setActiveModal,
    participants,
    me,
    replaceParticipants,
    startNewMeeting,
    meetingInfo,
    settings,
    updateSettings,
    security,
    updateSecurity,
    toggleMyVideo,
    localCamStream,
    cameras,
    microphones,
    refreshMediaDevices,
    buildJoinLink,
    showToast,
  } = useZoom();

  const open = activeModal === 'new-meeting-setup';

  const [topic, setTopic] = useState('Zoom Workplace Meeting');
  const [setupMeetingId, setSetupMeetingId] = useState('842 9104 3318');
  const [draftMe, setDraftMe] = useState<Participant>(me);
  const [draftOthers, setDraftOthers] = useState<Participant[]>([]);

  const hostFileRef = useRef<HTMLInputElement>(null);
  const rowFileRef = useRef<HTMLInputElement>(null);
  const multiFileRef = useRef<HTMLInputElement>(null);
  const targetRowIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setTopic(meetingInfo.topic || 'Zoom Workplace Meeting');
    setSetupMeetingId(meetingInfo.meetingId || '842 9104 3318');
    setDraftMe({ ...me });
    setDraftOthers(participants.filter((p) => !p.isMe).map((p) => ({ ...p })));
    void refreshMediaDevices();
  }, [open, me, participants, meetingInfo.topic, meetingInfo.meetingId, refreshMediaDevices]);

  const resizeCount = (nextCountRaw: number) => {
    const targetCount = Math.max(0, Math.min(200, Math.floor(nextCountRaw || 0)));
    setDraftOthers((prev) => {
      if (targetCount === prev.length) return prev;
      if (targetCount < prev.length) return prev.slice(0, targetCount);
      const additions: Participant[] = [];
      for (let i = prev.length; i < targetCount; i++) {
        additions.push(makeCustomPerson(i));
      }
      return [...prev, ...additions];
    });
  };

  const patchRow = (id: string, patch: Partial<Participant>) => {
    setDraftOthers((prev) =>
      prev.map((p) => {
        if (p.id !== id) return p;
        const next = { ...p, ...patch };
        if (patch.speaking) next.muted = false;
        if (patch.muted) next.speaking = false;
        next.audioLevel = next.speaking ? 0.72 : 0;
        return next;
      })
    );
  };

  const handleRowFilePicked = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    const rowId = targetRowIdRef.current;
    e.target.value = '';
    if (!file || !rowId) return;

    const mediaId = `media-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
    const url = await saveMediaBlob(mediaId, file);
    const isVid = file.type.startsWith('video/');
    const target = draftOthers.find((p) => p.id === rowId);
    if (!target) return;

    if (target.cameraOn) {
      patchRow(rowId, {
        cameraOn: true,
        videoSource: isVid ? 'uploaded-video' : 'uploaded-image',
        videoMediaId: mediaId,
        videoUrl: url,
        imageMotion: true,
      });
    } else {
      patchRow(rowId, {
        avatarMediaId: mediaId,
        avatarUrl: url,
      });
    }
  };

  const handleHostFilePicked = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const mediaId = `media-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
    const url = await saveMediaBlob(mediaId, file);
    const isVid = file.type.startsWith('video/');
    setDraftMe((prev) => ({
      ...prev,
      cameraOn: true,
      videoSource: isVid ? 'uploaded-video' : 'uploaded-image',
      videoMediaId: mediaId,
      videoUrl: url,
      imageMotion: true,
    }));
  };

  const handleMultiFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []).filter(
      (f) => f.type.startsWith('image/') || f.type.startsWith('video/')
    );
    e.target.value = '';
    if (files.length === 0) return;

    const created: Participant[] = [];
    for (let i = 0; i < files.length; i++) {
      const f = files[i];
      const mediaId = `media-${Date.now()}-${i}-${Math.floor(Math.random() * 10000)}`;
      const url = await saveMediaBlob(mediaId, f);
      const isVid = f.type.startsWith('video/');
      const cleanName = f.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').trim() || `Person ${draftOthers.length + i + 1}`;
      created.push(
        makeCustomPerson(draftOthers.length + i, {
          name: cleanName,
          cameraOn: true,
          videoSource: isVid ? 'uploaded-video' : 'uploaded-image',
          videoMediaId: mediaId,
          videoUrl: url,
          imageMotion: true,
          muted: true,
        })
      );
    }
    setDraftOthers((prev) => [...prev, ...created]);
  };

  const totalPeople = 1 + draftOthers.length;
  const allDrafts = [draftMe, ...draftOthers];
  const onCamCount = allDrafts.filter((p) => p.cameraOn).length;
  const offCamCount = totalPeople - onCamCount;
  const mutedCount = allDrafts.filter((p) => p.muted).length;

  const handleStart = (e: React.FormEvent) => {
    e.preventDefault();
    const finalMe: Participant = {
      ...draftMe,
      name: draftMe.name.trim() || 'You (Host)',
      audioLevel: draftMe.speaking ? 0.72 : 0,
    };
    const finalOthers = draftOthers.map((p, idx) => ({
      ...p,
      name: p.name.trim() || `Participant ${idx + 1}`,
    }));
    const useLiveCam = finalMe.cameraOn && finalMe.videoSource === 'live-webcam';

    replaceParticipants([finalMe, ...finalOthers]);
    setActiveModal(null);
    startNewMeeting({
      topic: topic.trim() || 'Zoom Workplace Meeting',
      meetingId: setupMeetingId.trim() || meetingInfo.meetingId || '842 9104 3318',
      withVideo: false,
      preserveSelfState: true,
    });
    if (useLiveCam && !localCamStream) {
      setTimeout(() => {
        void toggleMyVideo();
      }, 60);
    }
  };

  const themeSwatches: { id: AppearanceTheme; label: string; color: string }[] = [
    { id: 'classic', label: 'Classic', color: '#2E3238' },
    { id: 'bloom', label: 'Bloom', color: '#143584' },
    { id: 'agave', label: 'Agave', color: '#11565A' },
    { id: 'rose', label: 'Rose', color: '#84192F' },
  ];

  return (
    <ZoomDialog
      open={open}
      onClose={() => setActiveModal(null)}
      titleId="new-meeting-setup-title"
      width={860}
      height={680}
    >
      <form
        onSubmit={handleStart}
        style={{ display: 'flex', flexDirection: 'column', width: '100%', height: '100%' }}
      >
        {/* Header */}
        <div
          style={{
            padding: '12px 18px',
            borderBottom: '1px solid var(--zm-border-subtle-neutral)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            flexShrink: 0,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
            <div
              style={{
                width: 32,
                height: 32,
                borderRadius: 9,
                background: 'rgba(242, 109, 33, 0.14)',
                color: '#F26D21',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <Users size={18} />
            </div>
            <div>
              <h2 id="new-meeting-setup-title" style={{ margin: 0, fontSize: 16 }}>
                New Meeting Setup
              </h2>
              <div style={{ fontSize: 11.5, color: 'var(--zm-text-neutral)' }}>
                Total: <strong>{totalPeople}</strong> {totalPeople === 1 ? 'person' : 'people'} ·{' '}
                <span style={{ color: '#268543', fontWeight: 600 }}>{onCamCount} On-Cam</span> ·{' '}
                <span>{offCamCount} Off-Cam</span> ·{' '}
                <span style={{ color: '#E8173D' }}>{mutedCount} Muted</span>
              </div>
            </div>
          </div>
          <button
            type="button"
            aria-label="Close New Meeting Setup"
            onClick={() => setActiveModal(null)}
            style={{ border: 'none', background: 'transparent', color: 'var(--zm-text-neutral)', padding: 4 }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Section A: Meeting Topic, Theme & Host Quick Row */}
        <div
          style={{
            padding: '12px 18px',
            borderBottom: '1px solid var(--zm-border-subtle-neutral)',
            background: 'var(--zm-bg-neutral)',
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
            flexShrink: 0,
          }}
        >
          <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            <label style={{ flex: 1, minWidth: 220, display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5 }}>
              <span style={{ fontWeight: 600, whiteSpace: 'nowrap' }}>Topic:</span>
              <input
                className="zm-input"
                style={{ height: 30 }}
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="Zoom Workplace Meeting"
              />
            </label>

            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12 }}>
              <span style={{ fontWeight: 600 }}>Theme:</span>
              {themeSwatches.map((t) => {
                const active = settings.appearanceTheme === t.id;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => updateSettings({ appearanceTheme: t.id })}
                    style={{
                      height: 28,
                      padding: '0 9px',
                      borderRadius: 7,
                      border: active ? '2px solid #0E72ED' : '1px solid var(--zm-border-subtle-neutral)',
                      background: 'var(--zm-surface-card)',
                      color: 'var(--zm-text-stronger)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 5,
                      fontSize: 11.5,
                      fontWeight: active ? 600 : 500,
                    }}
                  >
                    <span style={{ width: 10, height: 10, borderRadius: '50%', background: t.color }} />
                    <span>{t.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Live Join Link & Meeting ID Bar */}
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap', fontSize: 12 }}>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <span style={{ fontWeight: 600 }}>Meeting ID:</span>
              <input
                className="zm-input"
                style={{ width: 145, height: 28, fontSize: 12 }}
                value={setupMeetingId}
                onChange={(e) => setSetupMeetingId(e.target.value)}
                aria-label="Meeting ID"
              />
            </label>
            <button
              type="button"
              className="zm-btn-secondary"
              style={{ height: 28, padding: '0 8px', fontSize: 11.5 }}
              onClick={() =>
                setSetupMeetingId(
                  `${Math.floor(800 + Math.random() * 199)} ${Math.floor(1000 + Math.random() * 8999)} ${Math.floor(1000 + Math.random() * 8999)}`
                )
              }
              title="Generate random Meeting ID"
            >
              <RefreshCw size={12} />
              <span>New ID</span>
            </button>
            <div
              style={{
                flex: 1,
                minWidth: 200,
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                padding: '0 8px',
                height: 28,
                borderRadius: 7,
                border: '1px solid var(--zm-border-subtle-neutral)',
                background: 'var(--zm-surface-card)',
              }}
            >
              <span
                style={{
                  flex: 1,
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                  color: 'var(--zm-text-neutral)',
                  fontSize: 11.5,
                }}
                title={buildJoinLink(setupMeetingId)}
              >
                {buildJoinLink(setupMeetingId)}
              </span>
              <button
                type="button"
                className="zm-btn-primary"
                style={{ height: 22, padding: '0 8px', fontSize: 11 }}
                onClick={() => {
                  navigator.clipboard?.writeText(buildJoinLink(setupMeetingId)).catch(() => {});
                  showToast('Joinable link copied');
                }}
              >
                <Copy size={11} />
                <span>Copy Link</span>
              </button>
            </div>
          </div>

          {/* Host Row */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              padding: '7px 10px',
              borderRadius: 9,
              border: '1px solid var(--zm-border-subtle-neutral)',
              background: 'var(--zm-surface-card)',
              flexWrap: 'wrap',
            }}
          >
            <ZoomAvatar
              name={draftMe.name || 'You'}
              avatarUrl={draftMe.avatarUrl}
              color={draftMe.avatarColor}
              size={28}
            />
            <span style={{ fontSize: 11.5, fontWeight: 700, color: '#0E72ED', whiteSpace: 'nowrap' }}>
              HOST (YOU)
            </span>
            <input
              className="zm-input"
              style={{ width: 145, height: 28, fontSize: 12.5 }}
              value={draftMe.name}
              onChange={(e) => setDraftMe((m) => ({ ...m, name: e.target.value }))}
              aria-label="Your display name"
            />
            <select
              className="zm-input"
              style={{ width: 155, height: 28, fontSize: 11.5 }}
              aria-label="Host camera device"
              value={
                settings.selectedCameraId === 'virtual-studio' ||
                (draftMe.cameraOn && draftMe.videoSource !== 'live-webcam')
                  ? 'virtual-studio'
                  : settings.selectedCameraId || cameras[0]?.deviceId || ''
              }
              onChange={(e) => {
                const val = e.target.value;
                updateSettings({ selectedCameraId: val });
                setDraftMe((m) => ({
                  ...m,
                  cameraOn: true,
                  videoSource: val === 'virtual-studio' ? 'procedural' : 'live-webcam',
                }));
              }}
            >
              {cameras.length === 0 && <option value="">Default Camera</option>}
              {cameras.map((c, idx) => (
                <option key={c.deviceId || `cam-${idx}`} value={c.deviceId}>
                  Cam: {c.label}
                </option>
              ))}
              <option value="virtual-studio">Cam: Virtual Studio</option>
            </select>
            <select
              className="zm-input"
              style={{ width: 150, height: 28, fontSize: 11.5 }}
              aria-label="Host microphone device"
              value={settings.selectedMicId || microphones[0]?.deviceId || ''}
              onChange={(e) => updateSettings({ selectedMicId: e.target.value })}
            >
              {microphones.length === 0 && <option value="">Default Mic</option>}
              {microphones.map((m, idx) => (
                <option key={m.deviceId || `mic-${idx}`} value={m.deviceId}>
                  Mic: {m.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              className={draftMe.cameraOn ? 'zm-btn-primary' : 'zm-btn-secondary'}
              style={{ height: 28, padding: '0 10px', fontSize: 11.5, background: draftMe.cameraOn ? '#268543' : undefined }}
              onClick={() =>
                setDraftMe((m) => ({
                  ...m,
                  cameraOn: !m.cameraOn,
                  videoSource:
                    !m.cameraOn && m.videoSource === 'none'
                      ? settings.selectedCameraId === 'virtual-studio'
                        ? 'procedural'
                        : 'live-webcam'
                      : m.videoSource,
                }))
              }
            >
              {draftMe.cameraOn ? <Video size={13} /> : <VideoOff size={13} />}
              <span>{draftMe.cameraOn ? 'On-Cam' : 'Off-Cam'}</span>
            </button>
            <button
              type="button"
              className="zm-btn-secondary"
              style={{ height: 28, padding: '0 9px', fontSize: 11.5 }}
              onClick={() => hostFileRef.current?.click()}
            >
              <ImageIcon size={13} />
              <span>Custom Cam Media</span>
            </button>
            <input
              ref={hostFileRef}
              type="file"
              accept="image/*,video/*"
              hidden
              onChange={handleHostFilePicked}
            />
            <button
              type="button"
              className="zm-btn-secondary"
              style={{
                height: 28,
                padding: '0 9px',
                fontSize: 11.5,
                color: draftMe.muted ? '#E8173D' : '#268543',
              }}
              onClick={() =>
                setDraftMe((m) => ({
                  ...m,
                  muted: !m.muted,
                  speaking: !m.muted ? false : m.speaking,
                }))
              }
            >
              {draftMe.muted ? <MicOff size={13} /> : <Mic size={13} />}
              <span>{draftMe.muted ? 'Muted' : 'Mic On'}</span>
            </button>
          </div>
        </div>

        {/* Section B: Participant Count & Bulk Controls */}
        <div
          style={{
            padding: '10px 18px',
            borderBottom: '1px solid var(--zm-border-subtle-neutral)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
            flexWrap: 'wrap',
            flexShrink: 0,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
            <label style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 12.5, fontWeight: 600 }}>
              <span>Other people:</span>
              <input
                type="number"
                min={0}
                max={200}
                className="zm-input"
                style={{ width: 68, height: 28, fontSize: 12.5 }}
                value={draftOthers.length}
                onChange={(e) => resizeCount(Number(e.target.value))}
              />
            </label>
            {[0, 3, 5, 10, 25, 49].map((n) => (
              <button
                key={n}
                type="button"
                className={draftOthers.length === n ? 'zm-btn-primary' : 'zm-btn-secondary'}
                style={{ height: 26, padding: '0 8px', fontSize: 11.5 }}
                onClick={() => resizeCount(n)}
              >
                {n === 0 ? '0 (Solo)' : n}
              </button>
            ))}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="zm-btn-secondary"
              style={{ height: 26, padding: '0 8px', fontSize: 11.5 }}
              onClick={() =>
                setDraftOthers((prev) =>
                  prev.map((p) => ({
                    ...p,
                    cameraOn: true,
                    videoSource: p.videoSource === 'none' ? 'procedural' : p.videoSource,
                  }))
                )
              }
            >
              All On-Cam
            </button>
            <button
              type="button"
              className="zm-btn-secondary"
              style={{ height: 26, padding: '0 8px', fontSize: 11.5 }}
              onClick={() => setDraftOthers((prev) => prev.map((p) => ({ ...p, cameraOn: false })))}
            >
              All Off-Cam
            </button>
            <button
              type="button"
              className="zm-btn-secondary"
              style={{ height: 26, padding: '0 8px', fontSize: 11.5 }}
              onClick={() =>
                setDraftOthers((prev) =>
                  prev.map((p, idx) => ({
                    ...p,
                    cameraOn: idx % 2 === 0,
                    videoSource: p.videoSource === 'none' ? 'procedural' : p.videoSource,
                  }))
                )
              }
            >
              50/50 Mix
            </button>
            <button
              type="button"
              className="zm-btn-secondary"
              style={{ height: 26, padding: '0 8px', fontSize: 11.5 }}
              onClick={() =>
                setDraftOthers((prev) =>
                  prev.map((p) => ({ ...p, muted: true, speaking: false, audioLevel: 0 }))
                )
              }
            >
              Mute All
            </button>
            <button
              type="button"
              className="zm-btn-secondary"
              style={{ height: 26, padding: '0 8px', fontSize: 11.5 }}
              onClick={() => setDraftOthers((prev) => prev.map((p) => ({ ...p, muted: false })))}
            >
              Unmute All
            </button>
            <button
              type="button"
              className="zm-btn-secondary"
              style={{ height: 26, padding: '0 8px', fontSize: 11.5 }}
              onClick={() => multiFileRef.current?.click()}
            >
              <Upload size={12} />
              <span>Upload Photos/Videos</span>
            </button>
            <input
              ref={multiFileRef}
              type="file"
              multiple
              accept="image/*,video/*"
              hidden
              onChange={handleMultiFileUpload}
            />
            <button
              type="button"
              className="zm-btn-primary"
              style={{ height: 26, padding: '0 9px', fontSize: 11.5 }}
              onClick={() =>
                setDraftOthers((prev) => [...prev, makeCustomPerson(prev.length)])
              }
            >
              <Plus size={12} />
              <span>Add Person</span>
            </button>
          </div>
        </div>

        {/* Section C: Per-Person Roster Editor */}
        <div className="zm-scroll" style={{ flex: 1, padding: '10px 18px', display: 'flex', flexDirection: 'column', gap: 6 }}>
          <input
            ref={rowFileRef}
            type="file"
            accept="image/*,video/*"
            hidden
            onChange={handleRowFilePicked}
          />

          {draftOthers.length === 0 ? (
            <div
              style={{
                padding: 28,
                textAlign: 'center',
                borderRadius: 12,
                border: '1px dashed var(--zm-border-neutral)',
                color: 'var(--zm-text-neutral)',
                fontSize: 13,
              }}
            >
              No other participants yet — pick a count above, click <strong>+ Add Person</strong>, or{' '}
              <strong>Upload Photos/Videos</strong>.
            </div>
          ) : (
            draftOthers.map((p, idx) => {
              const hasCustomCam =
                p.cameraOn &&
                (p.videoSource === 'uploaded-image' || p.videoSource === 'uploaded-video') &&
                Boolean(p.videoUrl);
              const hasCustomAvatar = !p.cameraOn && Boolean(p.avatarUrl);

              return (
                <div
                  key={p.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 7,
                    padding: '6px 8px',
                    borderRadius: 9,
                    border: p.speaking
                      ? '1.5px solid #23D959'
                      : '1px solid var(--zm-border-subtle-neutral)',
                    background: 'var(--zm-surface-card)',
                  }}
                >
                  <span style={{ width: 20, fontSize: 11, color: 'var(--zm-text-neutral)', textAlign: 'right', flexShrink: 0 }}>
                    {idx + 1}.
                  </span>

                  {/* Thumbnail Preview */}
                  <div
                    style={{
                      width: 38,
                      height: 26,
                      borderRadius: 6,
                      overflow: 'hidden',
                      background: '#1B1D20',
                      display: 'inline-flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      flexShrink: 0,
                    }}
                  >
                    {hasCustomCam ? (
                      p.videoSource === 'uploaded-video' ? (
                        <video src={p.videoUrl} muted style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      ) : (
                        <img src={p.videoUrl} alt={p.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                      )
                    ) : p.cameraOn ? (
                      <Video size={14} color="#23D959" />
                    ) : (
                      <ZoomAvatar
                        name={p.name}
                        avatarUrl={p.avatarUrl}
                        color={p.avatarColor}
                        size={22}
                      />
                    )}
                  </div>

                  {/* Name */}
                  <input
                    className="zm-input"
                    style={{ flex: 1, minWidth: 115, height: 28, fontSize: 12.5 }}
                    value={p.name}
                    aria-label={`Person ${idx + 1} name`}
                    onChange={(e) => patchRow(p.id, { name: e.target.value })}
                  />

                  {/* Role */}
                  <select
                    className="zm-input"
                    style={{ width: 98, height: 28, fontSize: 11.5 }}
                    value={p.role}
                    aria-label={`${p.name} role`}
                    onChange={(e) => patchRow(p.id, { role: e.target.value as ParticipantRole })}
                  >
                    <option value="participant">Participant</option>
                    <option value="co-host">Co-Host</option>
                    <option value="guest">Guest</option>
                  </select>

                  {/* On-Cam / Off-Cam Toggle */}
                  <button
                    type="button"
                    className={p.cameraOn ? 'zm-btn-primary' : 'zm-btn-secondary'}
                    style={{
                      height: 28,
                      padding: '0 8px',
                      fontSize: 11.5,
                      background: p.cameraOn ? '#268543' : undefined,
                      minWidth: 78,
                    }}
                    onClick={() =>
                      patchRow(p.id, {
                        cameraOn: !p.cameraOn,
                        videoSource: !p.cameraOn && p.videoSource === 'none' ? 'procedural' : p.videoSource,
                      })
                    }
                  >
                    {p.cameraOn ? <Video size={12} /> : <VideoOff size={12} />}
                    <span>{p.cameraOn ? 'On-Cam' : 'Off-Cam'}</span>
                  </button>

                  {/* Custom Image/Video or Avatar Pic */}
                  <div style={{ display: 'inline-flex', alignItems: 'center', gap: 2 }}>
                    <button
                      type="button"
                      className="zm-btn-secondary"
                      style={{ height: 28, padding: '0 8px', fontSize: 11.5 }}
                      onClick={() => {
                        targetRowIdRef.current = p.id;
                        rowFileRef.current?.click();
                      }}
                    >
                      <ImageIcon size={12} />
                      <span>
                        {p.cameraOn
                          ? hasCustomCam
                            ? 'Change Media'
                            : 'Image/Video'
                          : hasCustomAvatar
                            ? 'Change Pic'
                            : 'Avatar Pic'}
                      </span>
                    </button>
                    {(hasCustomCam || hasCustomAvatar) && (
                      <button
                        type="button"
                        title="Clear custom media"
                        className="zm-btn-secondary"
                        style={{ height: 28, padding: '0 5px' }}
                        onClick={() =>
                          p.cameraOn
                            ? patchRow(p.id, {
                                videoSource: 'procedural',
                                videoMediaId: undefined,
                                videoUrl: undefined,
                              })
                            : patchRow(p.id, {
                                avatarMediaId: undefined,
                                avatarUrl: undefined,
                              })
                        }
                      >
                        <X size={12} />
                      </button>
                    )}
                  </div>

                  {/* Mute Toggle */}
                  <button
                    type="button"
                    title={p.muted ? 'Unmute' : 'Mute'}
                    aria-label={`${p.muted ? 'Unmute' : 'Mute'} ${p.name}`}
                    className="zm-btn-secondary"
                    style={{
                      height: 28,
                      padding: '0 7px',
                      color: p.muted ? '#E8173D' : '#268543',
                    }}
                    onClick={() => patchRow(p.id, { muted: !p.muted })}
                  >
                    {p.muted ? <MicOff size={13} /> : <Mic size={13} />}
                  </button>

                  {/* Speaking Toggle */}
                  <button
                    type="button"
                    title="Active Speaker"
                    className={p.speaking ? 'zm-btn-primary' : 'zm-btn-secondary'}
                    style={{ height: 28, padding: '0 8px', fontSize: 11.5 }}
                    onClick={() => patchRow(p.id, { speaking: !p.speaking })}
                  >
                    Speak
                  </button>

                  {/* Hand Raised */}
                  <button
                    type="button"
                    title="Raise / Lower Hand"
                    className={p.handRaised ? 'zm-btn-primary' : 'zm-btn-secondary'}
                    style={{ height: 28, padding: '0 6px' }}
                    onClick={() =>
                      patchRow(p.id, {
                        handRaised: !p.handRaised,
                        handRaisedAt: !p.handRaised ? Date.now() : undefined,
                      })
                    }
                  >
                    <Hand size={12} />
                  </button>

                  {/* Waiting Room */}
                  <button
                    type="button"
                    title="Start in Waiting Room"
                    className={p.inWaitingRoom ? 'zm-btn-primary' : 'zm-btn-secondary'}
                    style={{ height: 28, padding: '0 6px', fontSize: 11 }}
                    onClick={() => patchRow(p.id, { inWaitingRoom: !p.inWaitingRoom })}
                  >
                    WR
                  </button>

                  {/* Remove */}
                  <button
                    type="button"
                    title={`Remove ${p.name}`}
                    aria-label={`Remove ${p.name}`}
                    className="zm-btn-secondary"
                    style={{ height: 28, padding: '0 6px', color: '#E8173D' }}
                    onClick={() =>
                      setDraftOthers((prev) => prev.filter((item) => item.id !== p.id))
                    }
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              );
            })
          )}
        </div>

        {/* Footer */}
        <div
          style={{
            padding: '12px 18px',
            borderTop: '1px solid var(--zm-border-subtle-neutral)',
            background: 'var(--zm-bg-neutral)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 12,
            flexWrap: 'wrap',
            flexShrink: 0,
          }}
        >
          <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', fontSize: 12.5 }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={settings.autoSpeakerSim}
                onChange={(e) => updateSettings({ autoSpeakerSim: e.target.checked })}
              />
              <span>Auto-simulate speakers</span>
            </label>
            <label style={{ display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={security.enableWaitingRoom}
                onChange={(e) => updateSecurity({ enableWaitingRoom: e.target.checked })}
              />
              <span>Enable Waiting Room</span>
            </label>
          </div>

          <div style={{ display: 'flex', gap: 8 }}>
            <button
              type="button"
              className="zm-btn-secondary"
              onClick={() => setActiveModal(null)}
            >
              Cancel
            </button>
            <button type="submit" className="zm-btn-primary">
              Start Meeting ({totalPeople} {totalPeople === 1 ? 'person' : 'people'})
            </button>
          </div>
        </div>
      </form>
    </ZoomDialog>
  );
};
