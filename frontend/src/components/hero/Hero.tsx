import { FEATURED_POST, formatDate, type Post } from '../../content/posts';
import { DEFAULT_SITE_CONTENT } from '../../content/siteContent';
import { GenreTags, PhotoBadge, PixelRating, ScoreBadge } from '../PostMeta';
import { RichText } from '../RichText';
import { RoomSideProps, WallShelf } from './RoomDecor';
import { SeaWindow } from './SeaWindow';

function averageMinutes(duration: string) {
  const match = duration.trim().match(/^(\d+(?:[.,]\d+)?)\s*(?:[-–—]\s*(\d+(?:[.,]\d+)?))?\s*(p|phút|min|h|giờ)?$/iu);
  if (!match) return null;
  const low = Number(match[1].replace(',', '.'));
  const high = Number((match[2] ?? match[1]).replace(',', '.'));
  const hours = /^(h|giờ)$/iu.test(match[3] ?? '');
  return ((low + high) / 2) * (hours ? 60 : 1);
}

function Intro({ heroIntro, posts }: { heroIntro: string; posts: Post[] | null }) {
  let plays = 0;
  let minutes = 0;
  let minimumPlays = false;
  let minimumHours = false;
  for (const post of posts ?? []) {
    const count = post.playsCount?.trim().match(/^(\d+)\s*(\+)?\s*(?:ván)?$/iu);
    if (!count) {
      minimumPlays = minimumHours = true;
      continue;
    }
    plays += Number(count[1]);
    minimumPlays ||= Boolean(count[2]);
    const duration = averageMinutes(post.duration);
    minutes += (duration ?? 0) * Number(count[1]);
    minimumHours ||= Boolean(count[2]) || duration === null;
  }
  const hours = (minutes / 60).toLocaleString('vi-VN', { maximumFractionDigits: 1 });
  const stats = [
    { value: posts?.length ?? '—', label: 'bài review', color: 'text-amber' },
    { value: posts ? hours + (minimumHours ? '+' : '') : '—', label: 'giờ chơi', color: 'text-sky' },
    { value: posts ? String(plays) + (minimumPlays ? '+' : '') : '—', label: 'ván đã chơi', color: 'text-moss' },
  ];
  return (
    <div className="min-w-0">
      <span className="pbox inline-flex items-center gap-2 bg-ink px-3 py-2 font-px text-[8px] text-gold">
        <span className="bob inline-block">▼</span> SAVE POINT · LOG 042
      </span>
      <div className="pbox mt-5 p-5 sm:p-7">
        <h1 className="title-pop font-px text-[34px] font-bold leading-[1.12] tracking-tight text-txt sm:text-[44px] xl:text-[50px]">
          Đại Dương
          <br />
          Boardgame
        </h1>
        <p className="mt-5 max-w-xl font-sans text-base font-medium leading-relaxed text-txt sm:text-lg">
          {heroIntro} <span className="blink text-amber">▌</span>
        </p>
        <div className="mt-6 flex flex-wrap gap-4">
          <a href="#feed" className="pbtn inline-flex items-center gap-2 bg-amber px-5 py-3 font-vt text-2xl text-white">
            ► Xem bài review
          </a>
          <a href="#gioi-thieu" className="pbtn inline-flex items-center gap-2 bg-paper px-5 py-3 font-vt text-2xl text-txt">
            <i className="fa-solid fa-dice-d20 text-sm text-sky" /> Về tác giả
          </a>
        </div>
        <div className="mt-6 grid grid-cols-3 gap-3 border-t-[3px] border-dotted border-dot pt-5">
          {stats.map((s) => (
            <div key={s.label}>
              <p className={`font-px text-[14px] sm:text-[16px] ${s.color}`}>{s.value}</p>
              <p className="mt-1.5 font-vt text-lg leading-none text-txt2">{s.label}</p>
            </div>
          ))}
        </div>
      </div>
      <WallShelf />
    </div>
  );
}

function FeaturedPost({ post }: { post: Post }) {
  const href = `#${post.slug}`;
  return (
    <article className="card group flex min-w-0 flex-col">
      <div className="flex items-center justify-between border-b-[3px] border-line bg-ink px-4 py-2.5">
        <span className="font-px text-[8px] text-gold">★ FEATURED REVIEW</span>
        <span className="font-vt text-lg leading-none text-[#B8B2D0]">Mới nhất · {formatDate(post.date)}</span>
      </div>
      <a href={href} className="relative block aspect-[16/10] overflow-hidden border-b-[3px] border-line bg-ink">
        <img
          src={post.image}
          alt={post.imageAlt}
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
        />
        <PhotoBadge count={post.photos} />
        <ScoreBadge score={post.score} />
      </a>
      <div className="p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="font-vt text-[22px] uppercase leading-none text-amber">▸ {post.game}</p>
          <PixelRating score={post.score} />
        </div>
        <h2 className="mt-3 font-sans text-xl font-bold leading-snug text-txt sm:text-2xl">
          <a href={href} className="hover:text-amber">
            {post.title}
          </a>
        </h2>
        <p className="mt-2 line-clamp-3 font-sans text-[15px] leading-relaxed text-txt2">
          <RichText text={post.excerpt} />
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 font-vt text-lg leading-none text-txt2">
          <span>
            <i className="fa-solid fa-user-group mr-1 text-xs text-moss" />
            {post.players}
          </span>
          <span>
            <i className="fa-solid fa-hourglass-half mr-1 text-xs text-sky" />
            {post.duration}
          </span>
          {post.readMinutes && (
            <span>
              <i className="fa-solid fa-book-open mr-1 text-xs text-rust" />
              {post.readMinutes} phút đọc
            </span>
          )}
        </div>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-4">
          <GenreTags tags={post.tags} />
          <a href={href} className="pbtn inline-flex items-center gap-2 bg-amber px-5 py-3 font-vt text-2xl text-white">
            Đọc review ►
          </a>
        </div>
      </div>
    </article>
  );
}

export function Hero({
  posts,
  featuredPost = FEATURED_POST,
  heroIntro = DEFAULT_SITE_CONTENT.hero_intro,
}: {
  posts: Post[] | null;
  featuredPost?: Post;
  heroIntro?: string;
}) {
  return (
    <section id="hero" className="room-wall relative border-b-[3px] border-line">
      <SeaWindow />
      <RoomSideProps />
      <div className="relative mx-auto -mt-16 grid w-full max-w-7xl gap-10 px-4 pb-20 sm:-mt-20 sm:px-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.92fr)] lg:items-start lg:gap-12 lg:px-8 lg:pb-24">
        <Intro posts={posts} heroIntro={heroIntro} />
        <FeaturedPost post={featuredPost} />
      </div>
    </section>
  );
}
