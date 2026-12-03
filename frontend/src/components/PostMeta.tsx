import { GENRE_STYLE, type Genre } from '../content/posts';

export function ScoreBadge({ score }: { score: number }) {
  return (
    <span className="score absolute right-3 top-3">
      {score.toFixed(1)}
      <small>/10</small>
    </span>
  );
}

export function PhotoBadge({ count }: { count: number }) {
  return (
    <span className="photo-badge absolute bottom-3 left-3">
      <i className="fa-solid fa-camera mr-1 text-xs" /> {count} ảnh
    </span>
  );
}

export function GenreTags({ tags }: { tags: Genre[] }) {
  return (
    <div className="flex flex-wrap gap-2">
      {tags.map((t) => (
        <span key={t} className={`tag ${GENRE_STYLE[t]}`}>
          {t}
        </span>
      ))}
    </div>
  );
}

/** 10-pixel rating bar, e.g. 9.0 -> 9 filled pixels. */
export function PixelRating({ score }: { score: number }) {
  const filled = Math.round(score);
  return (
    <div className="flex items-center gap-[3px]" role="img" aria-label={`Điểm ${score} trên 10`}>
      {Array.from({ length: 10 }, (_, i) => (
        <span key={i} className={`h-3 w-3 outline-2 outline-line ${i < filled ? 'bg-gold' : 'bg-paper2'}`} />
      ))}
    </div>
  );
}
