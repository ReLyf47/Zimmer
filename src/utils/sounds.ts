/* Web Audio API synthesizer for Zoom Workplace sound cues & Phone DTMF */

let audioCtx: AudioContext | null = null;
let soundsMuted = false;

export function setSoundsMuted(muted: boolean) {
  soundsMuted = muted;
}

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (Ctx) audioCtx = new Ctx();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function tone(freq: number, duration: number, startOffset = 0, type: OscillatorType = 'sine', gainPeak = 0.08) {
  if (soundsMuted) return;
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playZoomSound(
  kind:
    | 'mute'
    | 'unmute'
    | 'chat'
    | 'handRaise'
    | 'join'
    | 'leave'
    | 'waitingRoom'
    | 'recordStart'
    | 'recordStop'
    | 'reaction'
) {
  switch (kind) {
    case 'mute':
      tone(520, 0.08, 0, 'sine', 0.06);
      tone(380, 0.1, 0.06, 'sine', 0.05);
      break;
    case 'unmute':
      tone(390, 0.08, 0, 'sine', 0.05);
      tone(580, 0.11, 0.06, 'sine', 0.06);
      break;
    case 'chat':
      tone(784, 0.09, 0, 'triangle', 0.06);
      tone(1046.5, 0.14, 0.07, 'triangle', 0.05);
      break;
    case 'handRaise':
      tone(587.33, 0.1, 0, 'sine', 0.06);
      tone(880, 0.16, 0.08, 'sine', 0.06);
      break;
    case 'join':
      tone(523.25, 0.12, 0, 'sine', 0.07);
      tone(659.25, 0.14, 0.09, 'sine', 0.07);
      tone(783.99, 0.22, 0.18, 'sine', 0.07);
      break;
    case 'leave':
      tone(659.25, 0.12, 0, 'sine', 0.06);
      tone(493.88, 0.18, 0.1, 'sine', 0.06);
      break;
    case 'waitingRoom':
      tone(740, 0.16, 0, 'sine', 0.07);
      tone(987.77, 0.24, 0.14, 'sine', 0.06);
      break;
    case 'recordStart':
      tone(660, 0.1, 0, 'sine', 0.07);
      tone(880, 0.16, 0.11, 'sine', 0.07);
      break;
    case 'recordStop':
      tone(880, 0.1, 0, 'sine', 0.06);
      tone(587, 0.16, 0.1, 'sine', 0.06);
      break;
    case 'reaction':
      tone(880, 0.07, 0, 'sine', 0.04);
      break;
  }
}

const DTMF_MAP: Record<string, [number, number]> = {
  '1': [697, 1209],
  '2': [697, 1336],
  '3': [697, 1477],
  '4': [770, 1209],
  '5': [770, 1336],
  '6': [770, 1477],
  '7': [852, 1209],
  '8': [852, 1336],
  '9': [852, 1477],
  '*': [941, 1209],
  '0': [941, 1336],
  '#': [941, 1477],
};

export function playDtmf(digit: string) {
  const pair = DTMF_MAP[digit];
  if (!pair) return;
  tone(pair[0], 0.12, 0, 'sine', 0.05);
  tone(pair[1], 0.12, 0, 'sine', 0.05);
}
