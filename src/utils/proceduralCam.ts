import { ProceduralScene, VirtualBgType } from '../types/zoom';

export interface ProceduralCamTarget {
  canvas: HTMLCanvasElement;
  seed: number;
  scene: ProceduralScene;
  speaking: boolean;
  virtualBg: VirtualBgType;
  mirror: boolean;
}

const SKIN_TONES = [
  { base: '#F5D0B5', shadow: '#D8A484' },
  { base: '#E8B896', shadow: '#C38B65' },
  { base: '#D49A6E', shadow: '#AA6F45' },
  { base: '#A96B42', shadow: '#7D4928' },
  { base: '#7B492C', shadow: '#55301B' },
  { base: '#F8DEC9', shadow: '#D8AE90' },
];

const HAIR_COLORS = [
  '#1F1C1A',
  '#3A281E',
  '#5C3D28',
  '#8C5E35',
  '#C79A5B',
  '#4A4E57',
  '#7A3528',
];

const SHIRT_COLORS = [
  '#234B7A',
  '#2B6E5C',
  '#6E3755',
  '#374151',
  '#1D4ED8',
  '#8B3A2B',
  '#4B5563',
  '#0F766E',
  '#4338CA',
];

function seededRand(seed: number) {
  let x = (seed ^ 0x9e3779b9) >>> 0;
  return () => {
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    return ((x >>> 0) % 10000) / 10000;
  };
}

function drawRoomBackground(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  scene: ProceduralScene,
  virtualBg: VirtualBgType,
  t: number
) {
  if (virtualBg === 'aurora') {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#071B2E');
    g.addColorStop(0.5, '#0F4C5C');
    g.addColorStop(1, '#1A1B41');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.save();
    ctx.globalAlpha = 0.35;
    const wave = Math.sin(t * 0.7) * h * 0.06;
    const ag = ctx.createLinearGradient(0, h * 0.1 + wave, w, h * 0.65);
    ag.addColorStop(0, '#10B981');
    ag.addColorStop(0.5, '#38BDF8');
    ag.addColorStop(1, '#A855F7');
    ctx.fillStyle = ag;
    ctx.beginPath();
    ctx.ellipse(w * 0.5, h * 0.32 + wave, w * 0.6, h * 0.22, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  if (virtualBg === 'bridge') {
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#4E86C6');
    sky.addColorStop(0.65, '#BBD6EC');
    sky.addColorStop(1, '#264653');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#1D3557';
    ctx.fillRect(0, h * 0.68, w, h * 0.32);
    // Golden Gate silhouette
    ctx.strokeStyle = '#C0362C';
    ctx.lineWidth = Math.max(2, w * 0.014);
    ctx.beginPath();
    ctx.moveTo(w * 0.28, h * 0.68);
    ctx.lineTo(w * 0.28, h * 0.26);
    ctx.moveTo(w * 0.74, h * 0.68);
    ctx.lineTo(w * 0.74, h * 0.34);
    ctx.stroke();
    ctx.lineWidth = Math.max(1, w * 0.006);
    ctx.beginPath();
    ctx.moveTo(0, h * 0.52);
    ctx.quadraticCurveTo(w * 0.28, h * 0.26, w * 0.51, h * 0.55);
    ctx.quadraticCurveTo(w * 0.74, h * 0.34, w, h * 0.56);
    ctx.stroke();
    return;
  }

  if (virtualBg === 'beach') {
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#38BDF8');
    sky.addColorStop(0.55, '#BAE6FD');
    sky.addColorStop(0.7, '#0284C7');
    sky.addColorStop(1, '#FDE68A');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    return;
  }

  // Natural indoor room backdrops
  const palettes: Record<ProceduralScene, [string, string, string, string]> = {
    office: ['#2E3744', '#1E242D', '#4B5A6E', '#8AB4F8'],
    loft: ['#3B332C', '#241E1A', '#5E4B3C', '#FBBF24'],
    bookshelf: ['#342B24', '#1F1915', '#5C402C', '#FDE68A'],
    studio: ['#242731', '#15171E', '#3A3F52', '#60A5FA'],
    cafe: ['#3E2F26', '#261C16', '#694E3D', '#F59E0B'],
  };
  const [wallTop, wallBot, accent, lamp] = palettes[scene];
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, wallTop);
  bg.addColorStop(1, wallBot);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Soft window / bookshelf architectural shapes
  ctx.save();
  if (scene === 'bookshelf') {
    ctx.fillStyle = accent;
    ctx.globalAlpha = 0.45;
    ctx.fillRect(w * 0.06, h * 0.1, w * 0.24, h * 0.8);
    ctx.fillRect(w * 0.72, h * 0.14, w * 0.22, h * 0.76);
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    for (let row = 0; row < 4; row++) {
      ctx.fillRect(w * 0.06, h * (0.24 + row * 0.18), w * 0.24, h * 0.02);
      ctx.fillRect(w * 0.72, h * (0.28 + row * 0.18), w * 0.22, h * 0.02);
    }
  } else {
    // Window daylight pane on left + warm lamp glow on right
    ctx.globalAlpha = 0.22;
    ctx.fillStyle = '#E2E8F0';
    ctx.fillRect(w * 0.06, h * 0.08, w * 0.22, h * 0.56);
    ctx.globalAlpha = 0.35;
    const glow = ctx.createRadialGradient(w * 0.84, h * 0.35, 2, w * 0.84, h * 0.35, w * 0.25);
    glow.addColorStop(0, lamp);
    glow.addColorStop(1, 'transparent');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);
  }
  ctx.restore();

  if (virtualBg === 'blur' || virtualBg === 'office') {
    ctx.fillStyle = 'rgba(20, 24, 30, 0.18)';
    ctx.fillRect(0, 0, w, h);
  }
}

function drawPerson(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  seed: number,
  speaking: boolean,
  t: number
) {
  const rand = seededRand(seed);
  const skin = SKIN_TONES[Math.floor(rand() * SKIN_TONES.length)];
  const hair = HAIR_COLORS[Math.floor(rand() * HAIR_COLORS.length)];
  const shirt = SHIRT_COLORS[Math.floor(rand() * SHIRT_COLORS.length)];
  const hasGlasses = rand() > 0.68;
  const hairStyle = Math.floor(rand() * 4); // 0 short, 1 parted, 2 long, 3 curly/afro
  const phase = rand() * Math.PI * 2;

  // Natural breathing + gentle head sway
  const breathY = Math.sin(t * 1.4 + phase) * h * 0.008;
  const swayX = Math.sin(t * 0.85 + phase) * w * 0.009 + (speaking ? Math.sin(t * 5.2) * w * 0.007 : 0);
  const nodY = speaking ? Math.sin(t * 6.5 + phase) * h * 0.01 : 0;

  const cx = w * 0.5 + swayX;
  const headY = h * 0.42 + breathY + nodY;
  const headR = Math.min(w, h) * 0.165;

  // Shoulders / torso
  ctx.save();
  const shirtGrad = ctx.createLinearGradient(cx, h * 0.6, cx, h);
  shirtGrad.addColorStop(0, shirt);
  shirtGrad.addColorStop(1, '#111827');
  ctx.fillStyle = shirtGrad;
  ctx.beginPath();
  ctx.moveTo(cx - headR * 2.35, h + 4);
  ctx.quadraticCurveTo(cx - headR * 1.9, h * 0.64 + breathY, cx - headR * 0.52, h * 0.62 + breathY);
  ctx.lineTo(cx + headR * 0.52, h * 0.62 + breathY);
  ctx.quadraticCurveTo(cx + headR * 1.9, h * 0.64 + breathY, cx + headR * 2.35, h + 4);
  ctx.closePath();
  ctx.fill();

  // Collar detail
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  ctx.beginPath();
  ctx.ellipse(cx, h * 0.63 + breathY, headR * 0.48, headR * 0.22, 0, 0, Math.PI);
  ctx.fill();

  // Back hair for long style
  if (hairStyle === 2) {
    ctx.fillStyle = hair;
    ctx.beginPath();
    ctx.ellipse(cx, headY + headR * 0.35, headR * 1.18, headR * 1.55, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (hairStyle === 3) {
    ctx.fillStyle = hair;
    ctx.beginPath();
    ctx.arc(cx, headY - headR * 0.12, headR * 1.24, 0, Math.PI * 2);
    ctx.fill();
  }

  // Neck
  ctx.fillStyle = skin.shadow;
  ctx.fillRect(cx - headR * 0.34, headY + headR * 0.72, headR * 0.68, headR * 0.68);

  // Ears
  ctx.fillStyle = skin.shadow;
  ctx.beginPath();
  ctx.ellipse(cx - headR * 0.92, headY + headR * 0.08, headR * 0.16, headR * 0.26, 0, 0, Math.PI * 2);
  ctx.ellipse(cx + headR * 0.92, headY + headR * 0.08, headR * 0.16, headR * 0.26, 0, 0, Math.PI * 2);
  ctx.fill();

  // Face
  const faceGrad = ctx.createRadialGradient(
    cx - headR * 0.2,
    headY - headR * 0.2,
    headR * 0.1,
    cx,
    headY,
    headR * 1.1
  );
  faceGrad.addColorStop(0, skin.base);
  faceGrad.addColorStop(1, skin.shadow);
  ctx.fillStyle = faceGrad;
  ctx.beginPath();
  ctx.ellipse(cx, headY, headR * 0.92, headR * 1.08, 0, 0, Math.PI * 2);
  ctx.fill();

  // Top Hair
  ctx.fillStyle = hair;
  ctx.beginPath();
  if (hairStyle === 0) {
    ctx.ellipse(cx, headY - headR * 0.48, headR * 0.95, headR * 0.66, 0, Math.PI, Math.PI * 2);
  } else if (hairStyle === 1) {
    ctx.ellipse(cx - headR * 0.08, headY - headR * 0.5, headR * 0.98, headR * 0.68, -0.1, Math.PI * 0.92, Math.PI * 2.05);
  } else if (hairStyle === 2) {
    ctx.ellipse(cx, headY - headR * 0.42, headR * 1.02, headR * 0.72, 0, Math.PI * 0.9, Math.PI * 2.1);
  } else {
    ctx.ellipse(cx, headY - headR * 0.55, headR * 1.05, headR * 0.7, 0, Math.PI * 0.88, Math.PI * 2.12);
  }
  ctx.fill();

  // Periodic natural blink
  const blinkCycle = (t + phase * 1.7) % 4.3;
  const isBlinking = blinkCycle > 4.14;
  const eyeY = headY - headR * 0.05;
  const eyeDX = headR * 0.36;

  // Eyebrows
  ctx.strokeStyle = hair;
  ctx.lineWidth = Math.max(1.5, headR * 0.08);
  ctx.lineCap = 'round';
  const browLift = speaking ? Math.abs(Math.sin(t * 4)) * headR * 0.05 : 0;
  ctx.beginPath();
  ctx.moveTo(cx - eyeDX - headR * 0.14, eyeY - headR * 0.22 - browLift);
  ctx.lineTo(cx - eyeDX + headR * 0.12, eyeY - headR * 0.24 - browLift);
  ctx.moveTo(cx + eyeDX - headR * 0.12, eyeY - headR * 0.24 - browLift);
  ctx.lineTo(cx + eyeDX + headR * 0.14, eyeY - headR * 0.22 - browLift);
  ctx.stroke();

  // Eyes
  if (isBlinking) {
    ctx.strokeStyle = '#1E1B18';
    ctx.lineWidth = Math.max(1.2, headR * 0.06);
    ctx.beginPath();
    ctx.moveTo(cx - eyeDX - headR * 0.11, eyeY);
    ctx.lineTo(cx - eyeDX + headR * 0.11, eyeY);
    ctx.moveTo(cx + eyeDX - headR * 0.11, eyeY);
    ctx.lineTo(cx + eyeDX + headR * 0.11, eyeY);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.ellipse(cx - eyeDX, eyeY, headR * 0.12, headR * 0.085, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + eyeDX, eyeY, headR * 0.12, headR * 0.085, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#1F242B';
    ctx.beginPath();
    ctx.arc(cx - eyeDX, eyeY, headR * 0.065, 0, Math.PI * 2);
    ctx.arc(cx + eyeDX, eyeY, headR * 0.065, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.arc(cx - eyeDX - headR * 0.02, eyeY - headR * 0.02, headR * 0.022, 0, Math.PI * 2);
    ctx.arc(cx + eyeDX - headR * 0.02, eyeY - headR * 0.02, headR * 0.022, 0, Math.PI * 2);
    ctx.fill();
  }

  // Glasses
  if (hasGlasses) {
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = Math.max(1.2, headR * 0.055);
    ctx.strokeRect(cx - eyeDX - headR * 0.21, eyeY - headR * 0.14, headR * 0.42, headR * 0.27);
    ctx.strokeRect(cx + eyeDX - headR * 0.21, eyeY - headR * 0.14, headR * 0.42, headR * 0.27);
    ctx.beginPath();
    ctx.moveTo(cx - eyeDX + headR * 0.21, eyeY - headR * 0.02);
    ctx.lineTo(cx + eyeDX - headR * 0.21, eyeY - headR * 0.02);
    ctx.stroke();
  }

  // Nose subtle shadow
  ctx.strokeStyle = 'rgba(0,0,0,0.16)';
  ctx.lineWidth = Math.max(1, headR * 0.045);
  ctx.beginPath();
  ctx.moveTo(cx, eyeY + headR * 0.06);
  ctx.lineTo(cx - headR * 0.05, headY + headR * 0.3);
  ctx.lineTo(cx + headR * 0.04, headY + headR * 0.32);
  ctx.stroke();

  // Mouth (animated when speaking)
  const mouthY = headY + headR * 0.54;
  if (speaking) {
    const open = (0.35 + 0.65 * Math.abs(Math.sin(t * 11 + phase))) * headR * 0.14;
    ctx.fillStyle = '#7F1D1D';
    ctx.beginPath();
    ctx.ellipse(cx, mouthY, headR * 0.2, Math.max(2, open), 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.strokeStyle = '#7A3E36';
    ctx.lineWidth = Math.max(1.4, headR * 0.06);
    ctx.beginPath();
    ctx.arc(cx, mouthY - headR * 0.08, headR * 0.22, Math.PI * 0.22, Math.PI * 0.78);
    ctx.stroke();
  }

  ctx.restore();
}

// Shared animation ticker so 25-49 visible procedural cams run in a single 20fps RAF loop
const registry = new Set<ProceduralCamTarget>();
let rafId = 0;
let lastFrame = 0;

function tick(now: number) {
  if (registry.size === 0) {
    rafId = 0;
    return;
  }
  rafId = requestAnimationFrame(tick);
  if (now - lastFrame < 50) return; // ~20 fps
  lastFrame = now;
  const t = now * 0.001;

  for (const item of registry) {
    const { canvas, seed, scene, speaking, virtualBg, mirror } = item;
    const ctx = canvas.getContext('2d');
    if (!ctx) continue;
    const w = canvas.width;
    const h = canvas.height;
    ctx.save();
    if (mirror) {
      ctx.translate(w, 0);
      ctx.scale(-1, 1);
    }
    drawRoomBackground(ctx, w, h, scene, virtualBg, t);
    drawPerson(ctx, w, h, seed, speaking, t);
    ctx.restore();
  }
}

export function registerProceduralCam(target: ProceduralCamTarget) {
  registry.add(target);
  if (!rafId) {
    rafId = requestAnimationFrame(tick);
  }
  return () => {
    registry.delete(target);
  };
}
