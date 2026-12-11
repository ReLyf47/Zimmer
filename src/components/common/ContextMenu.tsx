import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Check, ChevronRight } from 'lucide-react';

export interface ContextMenuItem {
  id: string;
  label: string;
  checked?: boolean;
  danger?: boolean;
  disabled?: boolean;
  separatorBefore?: boolean;
  icon?: React.ReactNode;
  shortcut?: string;
  onClick?: () => void;
  submenu?: ContextMenuItem[];
}

interface ContextMenuProps {
  x: number;
  y: number;
  items: ContextMenuItem[];
  onClose: () => void;
  dark?: boolean;
}

export const ContextMenu: React.FC<ContextMenuProps> = ({
  x,
  y,
  items,
  onClose,
  dark = true,
}) => {
  const menuRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState({ left: x, top: y });
  const [openSub, setOpenSub] = useState<string | null>(null);

  useLayoutEffect(() => {
    const el = menuRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const clampedX = Math.max(8, Math.min(x, window.innerWidth - rect.width - 8));
    const clampedY = Math.max(8, Math.min(y, window.innerHeight - rect.height - 8));
    setPos({ left: clampedX, top: clampedY });
  }, [x, y, items.length]);

  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown, true);
    return () => {
      window.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown, true);
    };
  }, [onClose]);

  const bg = dark ? '#232528' : 'var(--zm-surface-elevated)';
  const fg = dark ? '#F7F9FA' : 'var(--zm-text-stronger)';
  const border = dark ? '#3B3F44' : 'var(--zm-border-subtle-neutral)';
  const hoverBg = dark ? 'rgba(255,255,255,0.1)' : 'var(--zm-fill-subtle-neutral)';

  return (
    <div
      ref={menuRef}
      role="menu"
      style={{
        position: 'fixed',
        left: pos.left,
        top: pos.top,
        minWidth: 215,
        padding: '6px',
        borderRadius: 10,
        background: bg,
        color: fg,
        border: `1px solid ${border}`,
        boxShadow: '0 12px 36px rgba(0,0,0,0.45)',
        zIndex: 1000,
        fontSize: 13,
      }}
    >
      {items.map((item) => (
        <React.Fragment key={item.id}>
          {item.separatorBefore && (
            <hr
              aria-hidden="true"
              style={{
                border: 'none',
                borderTop: `1px solid ${border}`,
                margin: '4px 6px',
              }}
            />
          )}
          <div
            style={{ position: 'relative' }}
            onMouseEnter={() => setOpenSub(item.submenu ? item.id : null)}
          >
            <button
              type="button"
              role="menuitem"
              disabled={item.disabled}
              onClick={() => {
                if (item.submenu) return;
                item.onClick?.();
                onClose();
              }}
              style={{
                width: '100%',
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '7px 10px',
                border: 'none',
                borderRadius: 7,
                background: 'transparent',
                color: item.danger ? '#FF5E77' : fg,
                opacity: item.disabled ? 0.45 : 1,
                fontSize: 13,
                textAlign: 'left',
              }}
              onMouseEnter={(e) => {
                if (!item.disabled) e.currentTarget.style.background = hoverBg;
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.background = 'transparent';
              }}
            >
              <span style={{ width: 16, display: 'inline-flex', justifyContent: 'center', flexShrink: 0 }}>
                {item.checked ? <Check size={14} /> : item.icon || null}
              </span>
              <span style={{ flex: 1, whiteSpace: 'nowrap' }}>{item.label}</span>
              {item.shortcut && (
                <span style={{ fontSize: 11, opacity: 0.6 }}>{item.shortcut}</span>
              )}
              {item.submenu && <ChevronRight size={14} style={{ opacity: 0.7 }} />}
            </button>
            {item.submenu && openSub === item.id && (
              <div
                role="menu"
                style={{
                  position: 'absolute',
                  left: '100%',
                  top: -4,
                  marginLeft: 4,
                  minWidth: 185,
                  padding: 6,
                  borderRadius: 10,
                  background: bg,
                  color: fg,
                  border: `1px solid ${border}`,
                  boxShadow: '0 12px 36px rgba(0,0,0,0.45)',
                  zIndex: 1001,
                }}
              >
                {item.submenu.map((sub) => (
                  <button
                    key={sub.id}
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      sub.onClick?.();
                      onClose();
                    }}
                    style={{
                      width: '100%',
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      padding: '7px 10px',
                      border: 'none',
                      borderRadius: 7,
                      background: 'transparent',
                      color: sub.danger ? '#FF5E77' : fg,
                      fontSize: 13,
                      textAlign: 'left',
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.background = hoverBg;
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = 'transparent';
                    }}
                  >
                    {sub.icon && <span style={{ width: 16, display: 'inline-flex' }}>{sub.icon}</span>}
                    <span>{sub.label}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </React.Fragment>
      ))}
    </div>
  );
};
