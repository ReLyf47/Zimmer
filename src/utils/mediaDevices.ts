import { MediaDeviceOption, ZoomSettings } from '../types/zoom';

export interface EnumeratedDevicesResult {
  cameras: MediaDeviceOption[];
  microphones: MediaDeviceOption[];
  speakers: MediaDeviceOption[];
  hasCameraLabels: boolean;
  hasMicLabels: boolean;
  supportsSinkId: boolean;
}

export function supportsSpeakerSelection(): boolean {
  return typeof HTMLMediaElement !== 'undefined' && 'setSinkId' in HTMLMediaElement.prototype;
}

export async function enumerateMediaDevices(): Promise<EnumeratedDevicesResult> {
  const supportsSinkId = supportsSpeakerSelection();
  if (typeof navigator === 'undefined' || !navigator.mediaDevices?.enumerateDevices) {
    return {
      cameras: [],
      microphones: [],
      speakers: [],
      hasCameraLabels: false,
      hasMicLabels: false,
      supportsSinkId,
    };
  }

  try {
    const raw = await navigator.mediaDevices.enumerateDevices();
    const cameras: MediaDeviceOption[] = [];
    const microphones: MediaDeviceOption[] = [];
    const speakers: MediaDeviceOption[] = [];
    const seenIds = new Set<string>();

    let camIdx = 1;
    let micIdx = 1;
    let spkIdx = 1;

    for (const d of raw) {
      const key = `${d.kind}:${d.deviceId}`;
      if (d.deviceId && seenIds.has(key)) continue;
      if (d.deviceId) seenIds.add(key);

      if (d.kind === 'videoinput') {
        cameras.push({
          deviceId: d.deviceId,
          label: d.label || `Camera ${camIdx++}`,
          kind: 'videoinput',
          groupId: d.groupId,
        });
      } else if (d.kind === 'audioinput') {
        microphones.push({
          deviceId: d.deviceId,
          label: d.label || `Microphone ${micIdx++}`,
          kind: 'audioinput',
          groupId: d.groupId,
        });
      } else if (d.kind === 'audiooutput') {
        speakers.push({
          deviceId: d.deviceId,
          label: d.label || `Speaker ${spkIdx++}`,
          kind: 'audiooutput',
          groupId: d.groupId,
        });
      }
    }

    const hasCameraLabels = raw.some((d) => d.kind === 'videoinput' && Boolean(d.label));
    const hasMicLabels = raw.some((d) => d.kind === 'audioinput' && Boolean(d.label));

    return {
      cameras,
      microphones,
      speakers,
      hasCameraLabels,
      hasMicLabels,
      supportsSinkId,
    };
  } catch {
    return {
      cameras: [],
      microphones: [],
      speakers: [],
      hasCameraLabels: false,
      hasMicLabels: false,
      supportsSinkId,
    };
  }
}

export async function requestMediaPermission(kind: 'audio' | 'video' | 'both'): Promise<boolean> {
  if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
    return false;
  }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: kind === 'audio' || kind === 'both',
      video: kind === 'video' || kind === 'both',
    });
    stream.getTracks().forEach((t) => t.stop());
    return true;
  } catch {
    return false;
  }
}

export async function acquireCameraStream(deviceId: string, hdVideo: boolean): Promise<MediaStream> {
  if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
    throw new Error('MediaDevices API unavailable (requires HTTPS or localhost).');
  }
  const baseVideo: MediaTrackConstraints = {
    width: { ideal: hdVideo ? 1280 : 640 },
    height: { ideal: hdVideo ? 720 : 360 },
  };

  if (deviceId && deviceId !== 'virtual-studio') {
    try {
      return await navigator.mediaDevices.getUserMedia({
        video: { ...baseVideo, deviceId: { exact: deviceId } },
      });
    } catch {
      try {
        return await navigator.mediaDevices.getUserMedia({
          video: { ...baseVideo, deviceId: { ideal: deviceId } },
        });
      } catch {
        // fall through to default camera
      }
    }
  }

  return navigator.mediaDevices.getUserMedia({ video: baseVideo });
}

export async function acquireMicStream(
  deviceId: string,
  opts: { originalSound: boolean; suppressNoise: ZoomSettings['suppressBackgroundNoise'] }
): Promise<MediaStream> {
  if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
    throw new Error('Microphone API unavailable (requires HTTPS or localhost).');
  }

  const baseAudio: MediaTrackConstraints = {
    echoCancellation: !opts.originalSound,
    noiseSuppression: !opts.originalSound && opts.suppressNoise !== 'low',
    autoGainControl: !opts.originalSound,
  };

  if (deviceId) {
    try {
      return await navigator.mediaDevices.getUserMedia({
        audio: { ...baseAudio, deviceId: { exact: deviceId } },
      });
    } catch {
      try {
        return await navigator.mediaDevices.getUserMedia({
          audio: { ...baseAudio, deviceId: { ideal: deviceId } },
        });
      } catch {
        // fall through to default mic
      }
    }
  }

  return navigator.mediaDevices.getUserMedia({ audio: baseAudio });
}

export async function applyAudioSink(el: HTMLMediaElement | null, sinkId: string): Promise<void> {
  if (!el || !supportsSpeakerSelection()) return;
  const target = el as HTMLMediaElement & { setSinkId?: (id: string) => Promise<void> };
  if (!target.setSinkId) return;
  try {
    await target.setSinkId(sinkId || 'default');
  } catch {
    // ignore invalid/disconnected sink IDs
  }
}

function encodeWavBlob(samples: Float32Array, sampleRate: number): Blob {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);
  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  };
  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + samples.length * 2, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, samples.length * 2, true);
  let offset = 44;
  for (let i = 0; i < samples.length; i++) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    offset += 2;
  }
  return new Blob([buffer], { type: 'audio/wav' });
}

export async function playSpeakerTestChime(sinkId: string): Promise<void> {
  const sampleRate = 22050;
  const notes = [
    { freq: 523.25, start: 0.0, dur: 0.24 },
    { freq: 659.25, start: 0.16, dur: 0.28 },
    { freq: 783.99, start: 0.34, dur: 0.5 },
  ];
  const totalSec = 1.0;
  const samples = new Float32Array(Math.floor(sampleRate * totalSec));
  for (const n of notes) {
    const startIdx = Math.floor(n.start * sampleRate);
    const len = Math.floor(n.dur * sampleRate);
    for (let i = 0; i < len && startIdx + i < samples.length; i++) {
      const t = i / sampleRate;
      const env = Math.min(1, t / 0.02) * Math.exp(-t * 4.5);
      samples[startIdx + i] += Math.sin(2 * Math.PI * n.freq * t) * 0.22 * env;
    }
  }
  const blob = encodeWavBlob(samples, sampleRate);
  const url = URL.createObjectURL(blob);
  const audio = new Audio(url);
  await applyAudioSink(audio, sinkId);
  const cleanup = () => URL.revokeObjectURL(url);
  audio.addEventListener('ended', cleanup, { once: true });
  audio.addEventListener('error', cleanup, { once: true });
  try {
    await audio.play();
  } catch {
    cleanup();
  }
}

export function normalizeRoomId(input: string): string {
  const cleaned = input.replace(/[^a-zA-Z0-9_-]/g, '');
  return cleaned || '84291043318';
}

export function formatMeetingId(raw: string): string {
  const digits = raw.replace(/\s+/g, '');
  if (/^\d{9,11}$/.test(digits)) {
    if (digits.length === 11) {
      return `${digits.slice(0, 3)} ${digits.slice(3, 7)} ${digits.slice(7)}`;
    }
    return `${digits.slice(0, 3)} ${digits.slice(3, 6)} ${digits.slice(6)}`;
  }
  return raw;
}

export function extractRoomIdFromInput(input: string): string {
  const trimmed = input.trim();
  if (!trimmed) return '';
  try {
    if (/^https?:\/\//i.test(trimmed)) {
      const u = new URL(trimmed);
      const match = u.pathname.match(/\/j\/([a-zA-Z0-9_-]+)/);
      if (match?.[1]) return match[1];
      const q = u.searchParams.get('join');
      if (q) return q;
    }
  } catch {
    // not a full URL
  }
  const pathMatch = trimmed.match(/\/j\/([a-zA-Z0-9_-]+)/);
  if (pathMatch?.[1]) return pathMatch[1];
  return trimmed;
}
