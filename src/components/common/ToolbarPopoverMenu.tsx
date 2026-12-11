import React, { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';

interface ToolbarPopoverMenuProps {
  open: boolean;
  onClose: () => void;
  triggerRef: React.RefObject<HTMLButtonElement | null>;
  labelledBy?: string;
  width?: number;
  initialFocus?: 'first' | 'last' | null;
  children: React.ReactNode;
}

export const ToolbarPopoverMenu: React.FC<ToolbarPopoverMenuProps> = ({
  open,
  onClose,
  triggerRef,
  labelledBy,
  width = 276,
  initialFocus = null,
  children,
}) => {
  const rawId = useId();
  const anchorId = `--zm-anchor-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const popoverRef = useRef<HTMLDivElement>(null);
  const suppressNextClickRef = useRef(false);

  const supportsPopover =
    typeof HTMLElement !== 'undefined' && Object.hasOwn(HTMLElement.prototype, 'popover');
  const supportsAnchorPos =
    typeof CSS !== 'undefined' &&
    typeof CSS.supports === 'function' &&
    CSS.supports('position-area: block-start');

  const [fallbackPos, setFallbackPos] = useState<{ left: number; bottom: number }>({
    left: 12,
    bottom: 70,
  });

  // Bind CSS anchor-name on trigger so CSS Anchor Positioning aligns cleanly across versions
  useLayoutEffect(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    trigger.style.setProperty('anchor-name', anchorId);
    return () => {
      trigger.style.removeProperty('anchor-name');
    };
  }, [triggerRef, anchorId]);

  // Compute viewport-clamped fallback coordinates when CSS Anchor Positioning isn't supported
  useLayoutEffect(() => {
    if (!open || supportsAnchorPos) return;
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const clampedLeft = Math.max(8, Math.min(rect.left, window.innerWidth - width - 8));
    const bottomOffset = Math.max(66, window.innerHeight - rect.top + 10);
    setFallbackPos({ left: clampedLeft, bottom: bottomOffset });
  }, [open, supportsAnchorPos, triggerRef, width]);

  // Prevent light-dismiss + click race when clicking an already-open trigger button
  useEffect(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const onPointerDownCapture = () => {
      if (open) {
        suppressNextClickRef.current = true;
        window.setTimeout(() => {
          suppressNextClickRef.current = false;
        }, 350);
      }
    };
    const onClickCapture = (e: MouseEvent) => {
      if (suppressNextClickRef.current) {
        suppressNextClickRef.current = false;
        e.stopPropagation();
        e.preventDefault();
        onClose();
      }
    };
    trigger.addEventListener('pointerdown', onPointerDownCapture, true);
    trigger.addEventListener('click', onClickCapture, true);
    return () => {
      trigger.removeEventListener('pointerdown', onPointerDownCapture, true);
      trigger.removeEventListener('click', onClickCapture, true);
    };
  }, [open, onClose, triggerRef]);

  // Manage native popover="auto" open/close lifecycle & light-dismiss sync
  useEffect(() => {
    const el = popoverRef.current;
    if (!el || !supportsPopover) return;

    const handleToggle = (e: Event) => {
      const toggleEvt = e as ToggleEvent;
      if (toggleEvt.newState === 'closed' && open) {
        onClose();
      }
    };
    el.addEventListener('toggle', handleToggle);

    if (open) {
      if (!el.matches(':popover-open')) {
        try {
          (el as HTMLElement & { showPopover: (opts?: { source?: HTMLElement }) => void }).showPopover({
            source: triggerRef.current ?? undefined,
          });
        } catch {
          try {
            el.showPopover();
          } catch {
            // ignore
          }
        }
      }
    } else if (el.matches(':popover-open')) {
      try {
        el.hidePopover();
      } catch {
        // ignore
      }
    }

    return () => {
      el.removeEventListener('toggle', handleToggle);
    };
  }, [open, onClose, supportsPopover, triggerRef]);

  // Focus first/last item when opened via keyboard (ArrowDown / ArrowUp)
  useEffect(() => {
    if (!open || !initialFocus) return;
    const id = window.requestAnimationFrame(() => {
      const container = popoverRef.current;
      if (!container) return;
      const items = Array.from(
        container.querySelectorAll<HTMLButtonElement>(
          'button[role="menuitem"]:not(:disabled), button[role="menuitemradio"]:not(:disabled), button[role="menuitemcheckbox"]:not(:disabled)'
        )
      );
      if (items.length === 0) return;
      const target = initialFocus === 'last' ? items[items.length - 1] : items[0];
      target?.focus({ preventScroll: true });
    });
    return () => window.cancelAnimationFrame(id);
  }, [open, initialFocus]);

  // Outside click dismiss fallback when native popover API is unavailable
  useEffect(() => {
    if (!open || supportsPopover) return;
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (
        popoverRef.current?.contains(target) ||
        triggerRef.current?.contains(target)
      ) {
        return;
      }
      onClose();
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [open, supportsPopover, onClose, triggerRef]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const container = popoverRef.current;
    if (!container) return;

    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      onClose();
      triggerRef.current?.focus();
      return;
    }

    if (e.key === 'Tab') {
      onClose();
      return;
    }

    if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return;
    const items = Array.from(
      container.querySelectorAll<HTMLButtonElement>(
        'button[role="menuitem"]:not(:disabled), button[role="menuitemradio"]:not(:disabled), button[role="menuitemcheckbox"]:not(:disabled)'
      )
    );
    if (items.length === 0) return;

    e.preventDefault();
    const currentIdx = items.indexOf(document.activeElement as HTMLButtonElement);
    let nextIdx = 0;
    if (e.key === 'Home') nextIdx = 0;
    else if (e.key === 'End') nextIdx = items.length - 1;
    else if (e.key === 'ArrowDown') nextIdx = currentIdx < 0 ? 0 : (currentIdx + 1) % items.length;
    else if (e.key === 'ArrowUp')
      nextIdx = currentIdx <= 0 ? items.length - 1 : (currentIdx - 1 + items.length) % items.length;
    items[nextIdx]?.focus({ preventScroll: true });
  };

  if (!open && !supportsPopover) return null;

  const positionStyles: React.CSSProperties = supportsAnchorPos
    ? {
        width,
        ...({ positionAnchor: anchorId } as React.CSSProperties),
      }
    : {
        width,
        left: `${fallbackPos.left}px`,
        bottom: `${fallbackPos.bottom}px`,
        top: 'auto',
      };

  return (
    <div
      ref={popoverRef}
      {...(supportsPopover ? ({ popover: 'auto' } as Record<string, string>) : {})}
      role="menu"
      aria-labelledby={labelledBy}
      className="zm-dark-popover zm-toolbar-popover"
      onKeyDown={handleKeyDown}
      style={positionStyles}
    >
      {open ? children : null}
    </div>
  );
};
