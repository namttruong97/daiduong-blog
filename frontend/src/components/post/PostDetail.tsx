import { useState } from 'react';
import { ALL_POSTS, formatDate, getPostDetail, type Post } from '../../content/posts';
import { PostCard } from '../feed/PostCard';
import { GenreTags, PhotoBadge, PixelRating, ScoreBadge } from '../PostMeta';
import { RichText } from '../RichText';
import { PhotoLightbox } from './PhotoLightbox';

interface PostDetailProps {
  post: Post;
  allPosts?: Post[];
  onBack: () => void;
  /** "See all reviews" link (defaults to onBack). */
  onSeeAll?: () => void;
  /** Text of the top back button. */
  backLabel?: string;
  /** Shown as a banner when previewing an unsaved draft from the admin screen. */
  previewNote?: string;
}

export function PostDetail({
  post,
  allPosts = ALL_POSTS,
  onBack,
  onSeeAll = onBack,
  backLabel = '◄ Quay lại nhật ký',
  previewNote,
}: PostDetailProps) {
  const detail = getPostDetail(post);
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const related = allPosts.filter((p) => p.slug !== post.slug).slice(0, 3);

  const openPhotoUrl = (url: string) => {
    const idx = detail.gallery.findIndex((g) => g.src === url);
    setLightboxIndex(idx >= 0 ? idx : 0);
  };

  return (
    <main className="checker min-h-[calc(100vh-80px)] pb-20 pt-8 sm:pt-10">
      <div className="mx-auto w-full max-w-5xl px-4 sm:px-6 lg:px-8">
        {/* Top bar */}
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBack}
            className="pbtn inline-flex items-center gap-2 bg-paper px-4 py-2.5 font-vt text-2xl text-txt"
          >
            {backLabel}
          </button>
          <span className="pbox bg-ink px-3 py-2 font-px text-[10px] font-bold text-gold">
            STAGE 02 · REVIEW · {post.game.toUpperCase()}
          </span>
        </div>

        {previewNote && (
          <p className="mb-6 border-[3px] border-line bg-gold px-4 py-2.5 font-vt text-xl leading-tight text-ink shadow-[3px_3px_0_var(--shadow)]">
            ✎ {previewNote}
          </p>
        )}

        {/* Article Header & Cover */}
        <article className="pbox overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b-[3px] border-line bg-ink px-4 py-3 sm:px-6">
            <span className="font-px text-[10px] font-bold text-gold">★ BOARDGAME REVIEW</span>
            <span className="font-vt text-xl leading-none text-[#8FB4CE]">
              {formatDate(post.date)} · {post.readMinutes ?? 6} phút đọc
            </span>
          </div>

          <div className="p-5 sm:p-8">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="font-vt text-2xl uppercase leading-none text-amber">▸ {post.game}</p>
              <GenreTags tags={post.tags} />
            </div>

            <h1 className="mt-3 font-sans text-2xl font-extrabold leading-snug text-txt sm:text-4xl">
              {post.title}
            </h1>

            <div className="relative mt-6 overflow-hidden border-[3px] border-line bg-ink shadow-[4px_4px_0_var(--shadow)]">
              {post.image ? (
                <button
                  type="button"
                  onClick={() => openPhotoUrl(post.image)}
                  className="block w-full"
                  aria-label="Phóng to ảnh bìa"
                >
                  <img
                    src={post.image}
                    alt={post.imageAlt}
                    className="mx-auto max-h-[540px] w-full object-contain"
                  />
                </button>
              ) : (
                <div className="grid aspect-[16/9] w-full place-items-center font-vt text-3xl text-[#8FB4CE]">
                  ▣ Chưa có ảnh bìa
                </div>
              )}
              <PhotoBadge count={post.photos} />
              <ScoreBadge score={post.score} />
            </div>

            {/* RPG Stat Sheet */}
            <div className="mt-6 grid grid-cols-2 gap-3 border-[3px] border-line bg-paper2 p-4 sm:grid-cols-4">
              <div>
                <p className="font-vt text-lg leading-none text-txt2">Đánh giá</p>
                <p className="mt-1 font-px text-lg font-bold text-amber">{post.score.toFixed(1)}/10</p>
                <div className="mt-2">
                  <PixelRating score={post.score} />
                </div>
              </div>
              <div>
                <p className="font-vt text-lg leading-none text-txt2">Số người chơi</p>
                <p className="mt-1.5 font-sans text-base font-bold text-txt">
                  <i className="fa-solid fa-user-group mr-1.5 text-sm text-moss" />
                  {post.players}
                </p>
              </div>
              <div>
                <p className="font-vt text-lg leading-none text-txt2">Thời lượng</p>
                <p className="mt-1.5 font-sans text-base font-bold text-txt">
                  <i className="fa-solid fa-hourglass-half mr-1.5 text-sm text-sky" />
                  {post.duration}
                </p>
              </div>
              <div>
                <p className="font-vt text-lg leading-none text-txt2">Độ nặng · Đã chơi</p>
                <p className="mt-1.5 font-sans text-sm font-bold text-txt">{detail.complexity}</p>
                <p className="mt-0.5 font-vt text-lg leading-none text-sky">{detail.playsCount}</p>
              </div>
            </div>

            {/* Review Body (interleaved heading, paragraph, and inline image blocks) */}
            <div className="mt-8 space-y-6">
              {detail.blocks.map((block) => {
                if (block.type === 'heading') {
                  return (
                    <h2
                      key={block.id}
                      className="border-l-[4px] border-amber pt-2 pl-3 font-sans text-xl font-bold text-txt sm:text-2xl"
                    >
                      {block.text}
                    </h2>
                  );
                }
                if (block.type === 'image' && block.url) {
                  return (
                    <figure key={block.id} className="my-6">
                      <button
                        type="button"
                        onClick={() => openPhotoUrl(block.url!)}
                        className="group block w-full overflow-hidden border-[3px] border-line bg-ink shadow-[4px_4px_0_var(--shadow)]"
                      >
                        <img
                          src={block.url}
                          alt={block.caption || post.game}
                          loading="lazy"
                          className="mx-auto max-h-[540px] w-full object-contain transition-transform duration-300 group-hover:scale-[1.01]"
                        />
                      </button>
                      {block.caption && (
                        <figcaption className="mt-2 border-l-[3px] border-sky pl-3 font-sans text-sm italic text-txt2">
                          {block.caption}
                        </figcaption>
                      )}
                    </figure>
                  );
                }
                return (
                  <p key={block.id} className="font-sans text-[16px] leading-[1.8] text-txt">
                    <RichText text={block.text ?? ''} />
                  </p>
                );
              })}
            </div>

            {/* Attached Photo Gallery */}
            <section className="mt-10 border-t-[3px] border-dotted border-dot pt-8">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-px text-[10px] font-bold text-sky">ATTACHED GALLERY</p>
                  <h2 className="mt-1 font-sans text-xl font-bold text-txt sm:text-2xl">
                    Bộ ảnh thực tế trên bàn ({detail.gallery.length} ảnh)
                  </h2>
                </div>
                <span className="font-vt text-xl text-txt2">Bấm vào ảnh để phóng to ▸</span>
              </div>

              <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {detail.gallery.map((photo, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setLightboxIndex(idx)}
                    className="card group overflow-hidden text-left"
                  >
                    <div className="relative aspect-[4/3] overflow-hidden border-b-[3px] border-line bg-ink">
                      <img
                        src={photo.src}
                        alt={photo.caption}
                        loading="lazy"
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                      <span className="photo-badge absolute bottom-2 right-2 text-sm">
                        <i className="fa-solid fa-expand mr-1 text-[10px]" /> #{idx + 1}
                      </span>
                    </div>
                    <p className="p-3 font-sans text-sm font-medium text-txt">{photo.caption}</p>
                  </button>
                ))}
              </div>
            </section>

            {/* Pros / Cons & Final Verdict */}
            <section className="mt-10 border-t-[3px] border-dotted border-dot pt-8">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="border-[3px] border-line bg-paper2 p-4">
                  <p className="font-px text-[11px] font-bold text-moss">▲ ĐIỂM CỘNG</p>
                  <ul className="mt-3 space-y-2 font-sans text-[15px] leading-relaxed text-txt">
                    {detail.pros.map((item) => (
                      <li key={item} className="flex items-start gap-2">
                        <span className="mt-0.5 font-vt text-xl leading-none text-moss">+</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="border-[3px] border-line bg-paper2 p-4">
                  <p className="font-px text-[11px] font-bold text-berry">▼ CẦN CÂN NHẮC</p>
                  <ul className="mt-3 space-y-2 font-sans text-[15px] leading-relaxed text-txt">
                    {detail.cons.map((item) => (
                      <li key={item} className="flex items-start gap-2">
                        <span className="mt-0.5 font-vt text-xl leading-none text-berry">-</span>
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="mt-5 border-[3px] border-line bg-ink p-5 text-cream shadow-[4px_4px_0_var(--shadow)]">
                <p className="font-px text-[10px] font-bold text-gold">★ KẾT LUẬN CỦA ĐẠI DƯƠNG</p>
                <p className="mt-2 font-sans text-base leading-relaxed text-[#E6F4F8]">{detail.verdict}</p>
              </div>
            </section>
          </div>
        </article>

        {/* Related Reviews */}
        <section className="mt-14">
          <div className="mb-6 flex items-center justify-between gap-4">
            <h2 className="font-px text-base font-bold text-txt sm:text-lg">ĐỌC TIẾP REVIEW KHÁC</h2>
            <button
              type="button"
              onClick={onSeeAll}
              className="font-vt text-2xl text-amber hover:underline"
            >
              Xem tất cả ►
            </button>
          </div>
          <div className="grid gap-6 md:grid-cols-3">
            {related.map((item) => (
              <PostCard key={item.slug} post={item} />
            ))}
          </div>
        </section>
      </div>

      {lightboxIndex !== null && (
        <PhotoLightbox
          photos={detail.gallery}
          index={lightboxIndex}
          onClose={() => setLightboxIndex(null)}
          onChange={setLightboxIndex}
        />
      )}
    </main>
  );
}
