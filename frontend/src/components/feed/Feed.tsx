import { useMemo } from 'react';
import { GENRES, POSTS, type Genre, type Post } from '../../content/posts';
import { PostCard } from './PostCard';

export type SortKey = 'new' | 'score';
export type GenreFilter = Genre | 'all';
export type PeriodFilter = string; // 'all' or 'YYYY-MM'

interface FeedProps {
  posts?: Post[];
  query: string;
  genre: GenreFilter;
  period: PeriodFilter;
  sort: SortKey;
  onGenreChange: (g: GenreFilter) => void;
  onPeriodChange: (p: PeriodFilter) => void;
  onSortChange: (s: SortKey) => void;
  onReset: () => void;
}

/** Lowercase and strip Vietnamese diacritics so "song" matches "sóng". */
const norm = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/g, 'd');

const SORTS: { key: SortKey; label: string; icon: string }[] = [
  { key: 'new', label: 'Mới nhất', icon: 'fa-regular fa-clock' },
  { key: 'score', label: 'Điểm cao nhất', icon: 'fa-solid fa-star' },
];

function Filters({
  genre,
  sort,
  onGenreChange,
  onSortChange,
}: Omit<FeedProps, 'posts' | 'query' | 'period' | 'onPeriodChange' | 'onReset'>) {
  return (
    <section id="filters" className="pbox scroll-mt-28 p-4 sm:p-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-3">
          <span className="grid h-9 w-9 shrink-0 place-items-center border-[3px] border-line bg-amber text-white">
            <i className="fa-solid fa-filter text-xs" />
          </span>
          <div>
            <p className="font-px text-[9px] text-amber">SELECT GENRE</p>
            <p className="mt-1 font-vt text-xl leading-none text-txt2">Lọc theo thể loại boardgame</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-vt text-xl text-txt2">Sắp xếp:</span>
          <div className="flex border-[3px] border-line shadow-[3px_3px_0_var(--shadow)]" role="group" aria-label="Sắp xếp">
            {SORTS.map((s, i) => (
              <button
                key={s.key}
                type="button"
                aria-pressed={sort === s.key}
                onClick={() => onSortChange(s.key)}
                className={`seg ${i > 0 ? 'border-l-[3px] border-line' : ''} ${sort === s.key ? 'is-on' : ''}`}
              >
                <i className={`${s.icon} mr-1 text-xs`} />
                {s.label}
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="no-scrollbar -mx-1 mt-5 flex gap-3 overflow-x-auto px-1 pb-2 pt-1">
        {(['all', ...GENRES] as GenreFilter[]).map((g) => (
          <button
            key={g}
            type="button"
            aria-pressed={genre === g}
            onClick={() => onGenreChange(g)}
            className={`chip ${genre === g ? 'is-on' : ''}`}
          >
            {g === 'all' ? 'Tất cả' : g}
          </button>
        ))}
      </div>
    </section>
  );
}

function formatPeriodLabel(ym: string): string {
  const [y, m] = ym.split('-');
  return `Tháng ${m}/${y}`;
}

export function Feed(props: FeedProps) {
  const { posts: sourcePosts = POSTS, query, genre, period, sort, onGenreChange, onPeriodChange, onReset } = props;
  const q = query.trim();

  const periods = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of sourcePosts) {
      const ym = p.date.slice(0, 7);
      if (ym) counts.set(ym, (counts.get(ym) ?? 0) + 1);
    }
    return Array.from(counts.entries()).sort((a, b) => b[0].localeCompare(a[0]));
  }, [sourcePosts]);

  const genreCounts = useMemo(() => {
    const counts = new Map<Genre, number>();
    for (const g of GENRES) counts.set(g, 0);
    for (const p of sourcePosts) {
      for (const t of p.tags) {
        counts.set(t, (counts.get(t) ?? 0) + 1);
      }
    }
    return counts;
  }, [sourcePosts]);

  const posts = useMemo(() => {
    const nq = norm(q);
    return sourcePosts
      .filter((p) => genre === 'all' || p.tags.includes(genre))
      .filter((p) => period === 'all' || p.date.startsWith(period))
      .filter((p) => !nq || norm(`${p.game} ${p.title} ${p.tags.join(' ')}`).includes(nq))
      .sort((a, b) => (sort === 'score' ? b.score - a.score : b.date.localeCompare(a.date)));
  }, [sourcePosts, q, genre, period, sort]);

  const hasActiveFilter = genre !== 'all' || period !== 'all' || q !== '';

  return (
    <main id="home" className="checker">
      <div className="mx-auto w-full max-w-[1400px] px-4 pb-20 pt-10 sm:px-6 lg:px-8">
        <Filters {...props} />

        <section id="feed" className="scroll-mt-24 pt-12">
          <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-px text-[10px] text-amber">STAGE 01 ▸ REVIEW LOG</p>
              <h2 className="mt-2 font-vt text-5xl leading-none text-txt sm:text-6xl">Nhật ký review</h2>
              {q && <p className="mt-2 font-vt text-xl text-txt2">Kết quả tìm kiếm cho “{q}”</p>}
            </div>
            <p className="pbox px-3 py-1.5 font-vt text-2xl leading-none text-txt" aria-live="polite">
              {String(posts.length).padStart(2, '0')} bài review
            </p>
          </div>

          <div className="grid gap-7 lg:grid-cols-[230px_minmax(0,1fr)] lg:items-start">
            {/* Left Sidebar: Archive by Time & Genre */}
            <aside className="pbox p-4 lg:sticky lg:top-24" aria-label="Lọc theo thời gian và thể loại">
              <div className="flex items-center justify-between border-b-[3px] border-line pb-2.5">
                <span className="font-px text-[10px] font-bold text-amber">LƯU TRỮ &amp; LỌC</span>
                {hasActiveFilter && (
                  <button
                    type="button"
                    onClick={onReset}
                    className="font-vt text-lg text-berry hover:underline"
                  >
                    ✕ Xóa lọc
                  </button>
                )}
              </div>

              {/* Time Periods */}
              <div className="mt-4">
                <p className="font-px text-[9px] font-bold text-sky">THỜI GIAN</p>
                <ul className="mt-2.5 space-y-1">
                  <li>
                    <button
                      type="button"
                      onClick={() => onPeriodChange('all')}
                      className={`flex w-full items-center justify-between px-2 py-1.5 text-left font-sans text-sm transition-colors ${
                        period === 'all'
                          ? 'bg-ink font-bold text-gold'
                          : 'text-txt hover:bg-paper2'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <span className="inline-block h-1.5 w-1.5 bg-current" />
                        Tất cả thời gian
                      </span>
                      <span className="font-vt text-lg leading-none opacity-80">{sourcePosts.length}</span>
                    </button>
                  </li>
                  {periods.map(([ym, count]) => {
                    const active = period === ym;
                    return (
                      <li key={ym}>
                        <button
                          type="button"
                          onClick={() => onPeriodChange(active ? 'all' : ym)}
                          className={`flex w-full items-center justify-between px-2 py-1.5 text-left font-sans text-sm transition-colors ${
                            active ? 'bg-ink font-bold text-gold' : 'text-txt hover:bg-paper2'
                          }`}
                        >
                          <span className="flex items-center gap-2">
                            <span className="inline-block h-1.5 w-1.5 bg-current" />
                            {formatPeriodLabel(ym)}
                          </span>
                          <span className="font-vt text-lg leading-none opacity-80">{count}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>

              {/* Game Genres */}
              <div className="mt-6 border-t-[3px] border-dotted border-dot pt-4">
                <p className="font-px text-[9px] font-bold text-sky">THỂ LOẠI GAME</p>
                <ul className="mt-2.5 space-y-1">
                  <li>
                    <button
                      type="button"
                      onClick={() => onGenreChange('all')}
                      className={`flex w-full items-center justify-between px-2 py-1.5 text-left font-sans text-sm transition-colors ${
                        genre === 'all' ? 'bg-amber font-bold text-white' : 'text-txt hover:bg-paper2'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <span className="inline-block h-1.5 w-1.5 bg-current" />
                        Tất cả thể loại
                      </span>
                      <span className="font-vt text-lg leading-none opacity-80">{sourcePosts.length}</span>
                    </button>
                  </li>
                  {GENRES.map((g) => {
                    const active = genre === g;
                    const count = genreCounts.get(g) ?? 0;
                    return (
                      <li key={g}>
                        <button
                          type="button"
                          onClick={() => onGenreChange(active ? 'all' : g)}
                          className={`flex w-full items-center justify-between px-2 py-1.5 text-left font-sans text-sm transition-colors ${
                            active ? 'bg-amber font-bold text-white' : 'text-txt hover:bg-paper2'
                          }`}
                        >
                          <span className="flex items-center gap-2">
                            <span className="inline-block h-1.5 w-1.5 bg-current" />
                            {g}
                          </span>
                          <span className="font-vt text-lg leading-none opacity-80">{count}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </aside>

            {/* Right: Posts Grid */}
            <div className="min-w-0">
              {posts.length > 0 ? (
                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-3">
                  {posts.map((p) => (
                    <PostCard key={p.slug} post={p} />
                  ))}
                </div>
              ) : (
                <div className="pbox px-6 py-14 text-center">
                  <p className="font-px text-sm text-berry">NO SAVE DATA</p>
                  <h3 className="mt-4 font-vt text-4xl text-txt">Chưa có bài review nào khớp</h3>
                  <p className="mx-auto mt-2 max-w-md font-sans text-[15px] text-txt2">
                    Thử đổi khoảng thời gian, thể loại hoặc gõ tên tựa game khác xem sao nhé.
                  </p>
                  <button
                    type="button"
                    onClick={onReset}
                    className="pbtn mt-6 bg-amber px-5 py-3 font-vt text-2xl text-white"
                  >
                    ► Xem tất cả
                  </button>
                </div>
              )}
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
