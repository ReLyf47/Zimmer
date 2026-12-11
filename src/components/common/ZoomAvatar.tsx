import React from 'react';
import { getInitials } from '../../utils/avatarColors';

interface ZoomAvatarProps {
  name: string;
  avatarUrl?: string;
  color: string;
  size?: number;
  status?: 'available' | 'away' | 'dnd' | 'in-meeting' | 'offline';
  showStatus?: boolean;
  hidePhoto?: boolean;
  className?: string;
}

const STATUS_COLORS: Record<string, string> = {
  available: '#23D959',
  away: '#F59E0B',
  dnd: '#E8173D',
  'in-meeting': '#E8173D',
  offline: '#8E9194',
};

export const ZoomAvatar: React.FC<ZoomAvatarProps> = ({
  name,
  avatarUrl,
  color,
  size = 36,
  status,
  showStatus = false,
  hidePhoto = false,
  className = '',
}) => {
  const initials = getInitials(name);
  const fontSize = Math.max(10, Math.round(size * 0.38));
  const dotSize = Math.max(8, Math.round(size * 0.28));

  return (
    <div
      className={`zm-avatar ${className}`}
      style={{
        width: size,
        height: size,
        backgroundColor: color || '#2974A8',
        fontSize,
      }}
      aria-hidden="true"
    >
      {avatarUrl && !hidePhoto ? (
        <img src={avatarUrl} alt={name} className="zm-avatar-img" draggable={false} />
      ) : (
        <span>{initials}</span>
      )}
      {showStatus && status && (
        <span
          style={{
            position: 'absolute',
            right: -2,
            bottom: -2,
            width: dotSize,
            height: dotSize,
            borderRadius: '50%',
            backgroundColor: STATUS_COLORS[status] || '#8E9194',
            border: '2px solid var(--zm-bg-default)',
          }}
        />
      )}
    </div>
  );
};
