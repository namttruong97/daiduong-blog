import { useEffect } from 'react';

interface PixelModalProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  /** null hides the cancel button (for info / success notices) */
  cancelLabel?: string | null;
  danger?: boolean;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function PixelModal({
  open,
  title,
  message,
  confirmLabel = 'Xác nhận',
  cancelLabel = 'Hủy',
  danger = false,
  busy = false,
  onConfirm,
  onCancel,
}: PixelModalProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) onCancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, busy, onCancel]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={() => {
        if (!busy) onCancel();
      }}
    >
      <div
        className="pbox w-full max-w-md overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b-[3px] border-line bg-ink px-4 py-3">
          <span className="font-px text-[11px] font-bold text-gold">{title}</span>
          <button
            type="button"
            disabled={busy}
            onClick={onCancel}
            className="font-px text-[11px] font-bold text-[#8FB4CE] hover:text-white disabled:opacity-50"
            aria-label="Đóng"
          >
            ✕
          </button>
        </div>

        <div className="p-5 sm:p-6">
          <p className="font-sans text-base leading-relaxed text-txt">{message}</p>

          <div className="mt-6 flex flex-wrap justify-end gap-3">
            {cancelLabel !== null && (
              <button
                type="button"
                disabled={busy}
                onClick={onCancel}
                className="pbtn bg-paper px-4 py-2 font-vt text-2xl text-txt disabled:opacity-50"
              >
                {cancelLabel}
              </button>
            )}
            <button
              type="button"
              disabled={busy}
              onClick={onConfirm}
              autoFocus={cancelLabel === null}
              className={`pbtn px-5 py-2 font-vt text-2xl text-white disabled:opacity-50 ${
                danger ? 'bg-berry' : 'bg-amber'
              }`}
            >
              {busy ? 'Đang xử lý...' : confirmLabel}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
