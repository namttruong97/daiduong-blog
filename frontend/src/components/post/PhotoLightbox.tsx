import { useEffect } from 'react';
import type { ReviewPhoto } from '../../content/posts';

interface PhotoLightboxProps {
  photos: ReviewPhoto[];
  index: number;
  onClose: () => void;
  onChange: (nextIndex: number) => void;
}

export function PhotoLightbox({ photos, index, onClose, onChange }: PhotoLightboxProps) {
  const total = photos.length;
  const current = photos[index];

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      else if (e.key === 'ArrowLeft') onChange((index - 1 + total) % total);
      else if (e.key === 'ArrowRight') onChange((index + 1) % total);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [index, total, onClose, onChange]);

  if (!current) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label="Xem ảnh bài review"
      onClick={onClose}
    >
      <div
        className="pbox relative w-full max-w-4xl bg-paper p-3 sm:p-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between gap-3 border-b-[3px] border-line pb-2.5">
          <span className="font-px text-[11px] font-bold text-txt">
            PHOTO {index + 1} / {total}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="pbtn bg-berry px-3 py-1.5 font-px text-[11px] font-bold text-white"
            aria-label="Đóng ảnh"
          >
            ✕ ĐÓNG
          </button>
        </div>

        <div className="relative aspect-[16/10] w-full overflow-hidden border-[3px] border-line bg-ink">
          <img src={current.src} alt={current.caption} className="h-full w-full object-contain" />
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <p className="font-sans text-sm font-medium text-txt sm:text-base">{current.caption}</p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onChange((index - 1 + total) % total)}
              className="pbtn bg-paper px-3 py-2 font-vt text-xl text-txt"
              aria-label="Ảnh trước"
            >
              ◄ Trước
            </button>
            <button
              type="button"
              onClick={() => onChange((index + 1) % total)}
              className="pbtn bg-amber px-3 py-2 font-vt text-xl text-white"
              aria-label="Ảnh tiếp"
            >
              Tiếp ►
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
