import { formatDate, type Post } from '../../content/posts';
import { GenreTags, PhotoBadge, ScoreBadge } from '../PostMeta';
import { RichText } from '../RichText';

export function PostCard({ post }: { post: Post }) {
  const href = `#${post.slug}`;
  return (
    <article id={`post-${post.slug}`} className="card group flex flex-col">
      <a href={href} className="relative block aspect-[4/3] overflow-hidden border-b-[3px] border-line bg-ink">
        <img
          src={post.image}
          alt={post.imageAlt}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
        <PhotoBadge count={post.photos} />
        <ScoreBadge score={post.score} />
      </a>
      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <p className="font-vt text-xl uppercase leading-none text-amber">▸ {post.game}</p>
        <h3 className="mt-2 line-clamp-2 font-sans text-lg font-bold leading-snug text-txt">
          <a href={href} className="hover:text-amber">
            {post.title}
          </a>
        </h3>
        <p className="mt-2 line-clamp-3 font-sans text-[15px] leading-relaxed text-txt2">
          <RichText text={post.excerpt} />
        </p>
        <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1 font-vt text-lg leading-none text-txt2">
          <span>
            <i className="fa-solid fa-user-group mr-1 text-xs text-moss" />
            {post.players}
          </span>
          <span>
            <i className="fa-solid fa-hourglass-half mr-1 text-xs text-sky" />
            {post.duration}
          </span>
          <span>
            <i className="fa-regular fa-calendar mr-1 text-xs text-rust" />
            {formatDate(post.date)}
          </span>
        </div>
        <div className="mt-auto pt-4">
          <div className="flex items-center justify-between gap-3 border-t-[3px] border-dotted border-dot pt-3">
            <GenreTags tags={post.tags} />
            <a href={href} className="shrink-0 font-vt text-xl leading-none text-amber hover:underline">
              Đọc ►
            </a>
          </div>
        </div>
      </div>
    </article>
  );
}
