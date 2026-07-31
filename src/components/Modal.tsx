import { useEffect, useRef } from 'react';

/* ==================================================================
   MODAL SHELL
   Accessible dialog: focus is moved in, trapped while open, Escape
   closes when a close handler is supplied, and background scroll is
   locked. On mobile it fills most of the screen, per the brief.
   ================================================================== */

interface Props {
  open: boolean;
  onClose?: () => void;
  labelledBy: string;
  children: React.ReactNode;
  /** Sheet background colour class. */
  tone?: string;
}

const FOCUSABLE =
  'a[href], button:not([disabled]), textarea, input, select, [tabindex]:not([tabindex="-1"])';

export default function Modal({ open, onClose, labelledBy, children, tone = 'bg-brand-paper' }: Props) {
  const panelRef = useRef<HTMLDivElement | null>(null);
  const restoreFocus = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!open) return;
    restoreFocus.current = document.activeElement as HTMLElement | null;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    // Focus the first control, or the panel itself.
    const panel = panelRef.current;
    const first = panel?.querySelector<HTMLElement>(FOCUSABLE);
    (first ?? panel)?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && onClose) {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== 'Tab' || !panel) return;

      const items = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
        (el) => el.offsetParent !== null,
      );
      if (items.length === 0) return;

      const firstItem = items[0];
      const lastItem = items[items.length - 1];
      if (event.shiftKey && document.activeElement === firstItem) {
        event.preventDefault();
        lastItem.focus();
      } else if (!event.shiftKey && document.activeElement === lastItem) {
        event.preventDefault();
        firstItem.focus();
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
      restoreFocus.current?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center p-0 sm:items-center sm:p-6">
      {/* Halftone scrim rather than a plain black wash. */}
      <div
        className="absolute inset-0 bg-brand-ink/80 text-brand-paper halftone-lg opacity-95"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelledBy}
        tabIndex={-1}
        className={`relative z-10 max-h-[92vh] w-full max-w-lg overflow-y-auto border-[4px] border-brand-ink
                    ${tone} shadow-hard-lg animate-popIn no-scrollbar`}
      >
        {children}
      </div>
    </div>
  );
}
