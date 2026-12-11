import React, { useEffect, useRef } from 'react';

interface ZoomDialogProps {
  open: boolean;
  onClose: () => void;
  titleId: string;
  width?: number | string;
  height?: number | string;
  lightDismiss?: boolean;
  children: React.ReactNode;
}

export const ZoomDialog: React.FC<ZoomDialogProps> = ({
  open,
  onClose,
  titleId,
  width = 520,
  height,
  lightDismiss = true,
  children,
}) => {
  const ref = useRef<HTMLDialogElement>(null);
  const pressedOutsideRef = useRef(false);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.returnValue = '';
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    const handleClose = () => {
      dialog.returnValue = '';
      onClose();
    };
    const handleCancel = (e: Event) => {
      e.preventDefault();
      onClose();
    };
    dialog.addEventListener('close', handleClose);
    dialog.addEventListener('cancel', handleCancel);
    return () => {
      dialog.removeEventListener('close', handleClose);
      dialog.removeEventListener('cancel', handleCancel);
    };
  }, [onClose]);

  const isOutside = (e: React.PointerEvent<HTMLDialogElement>, d: HTMLDialogElement) => {
    const r = d.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };

  return (
    <dialog
      ref={ref}
      className="zm-dialog"
      aria-labelledby={titleId}
      {...(lightDismiss ? ({ closedby: 'any' } as Record<string, string>) : {})}
      style={{
        width: typeof width === 'number' ? `${width}px` : width,
        height: height ? (typeof height === 'number' ? `${height}px` : height) : undefined,
      }}
      onPointerDown={(e) => {
        if (lightDismiss && ref.current) {
          pressedOutsideRef.current = isOutside(e, ref.current);
        }
      }}
      onPointerUp={(e) => {
        if (lightDismiss && pressedOutsideRef.current && ref.current && isOutside(e, ref.current)) {
          onClose();
        }
        pressedOutsideRef.current = false;
      }}
    >
      {open ? children : null}
    </dialog>
  );
};
