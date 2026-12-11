import React from 'react';

interface ZoomIconProps {
  src: string;
  size?: number;
  width?: number;
  height?: number;
  className?: string;
  style?: React.CSSProperties;
  alt?: string;
}

export const ZoomIcon: React.FC<ZoomIconProps> = ({
  src,
  size = 20,
  width,
  height,
  className,
  style,
  alt = '',
}) => {
  const fullSrc = src.startsWith('/') ? src : `/zoom-assets/${src}`;
  return (
    <img
      src={fullSrc}
      alt={alt}
      aria-hidden={alt === '' ? true : undefined}
      width={width ?? size}
      height={height ?? size}
      className={className}
      draggable={false}
      style={{
        display: 'block',
        objectFit: 'contain',
        flexShrink: 0,
        pointerEvents: 'none',
        ...style,
      }}
    />
  );
};
