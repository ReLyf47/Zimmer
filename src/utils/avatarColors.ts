export const ZOOM_AVATAR_COLORS = [
  '#2974A8', // Zoom Prism fill_supplementary3 (default)
  '#0E72ED',
  '#268543',
  '#9053C2',
  '#D95B26',
  '#C23B58',
  '#007C7C',
  '#5B6AD0',
  '#B36200',
];

export function pickAvatarColor(seed: string | number): string {
  const str = String(seed);
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 31 + str.charCodeAt(i)) >>> 0;
  }
  return ZOOM_AVATAR_COLORS[hash % ZOOM_AVATAR_COLORS.length];
}

export function getInitials(name: string): string {
  const cleaned = name.replace(/\s*\([^)]*\)/g, '').trim();
  const parts = (cleaned || name.trim()).split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
