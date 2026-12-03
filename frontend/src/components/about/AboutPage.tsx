import { useState } from 'react';
import logoPixel from '../../assets/logo-pixel-closeup.jpg';
import type { ContentBlock, ReviewPhoto } from '../../content/posts';
import type { SiteContent } from '../../content/siteContent';
import { PhotoLightbox } from '../post/PhotoLightbox';
import { RichText } from '../RichText';

interface AboutPageProps {
  content: SiteContent;
  postsCount: number;
  onBack: () => void;
  /** Text of the top back button (defaults to going back to the home page). */
  backLabel?: string;
}

export function AboutPage({ content, postsCount, onBack, backLabel = '◄ Quay lại trang chủ' }: AboutPageProps) {
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const inlinePhotos: ReviewPhoto[] = content.about_blocks
    .filter((b): b is ContentBlock & { url: string } => b.type === 'image' && Boolean(b.url))
    .map((b) => ({ src: b.url, caption: b.caption || 'Đại Dương Boardgame' }));

  const openPhotoUrl = (url: string) => {
    const idx = inlinePhotos.findIndex((p) => p.src === url);
    if (idx >= 0) setLightboxIndex(idx);
  };

  return (
    <main className="checker min-h-[calc(100vh-80px)] pb-20 pt-8 sm:pt-10">
      <div className="mx-auto w-full max-w-4xl px-4 sm:px-6 lg:px-8">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onBack}
            className="pbtn inline-flex items-center gap-2 bg-paper px-4 py-2.5 font-vt text-2xl text-txt"
          >
            {backLabel}
          </button>
          <span className="pbox bg-ink px-3 py-2 font-px text-[10px] font-bold text-gold">
            PLAYER PROFILE · P1
          </span>
        </div>

        <article className="pbox overflow-hidden">
          <div className="flex items-center justify-between border-b-[3px] border-line bg-ink px-5 py-3">
            <span className="font-px text-[10px] font-bold text-gold">★ CHARACTER SHEET</span>
            <span className="font-vt text-xl leading-none text-[#8FB4CE]">Đại Dương Boardgame</span>
          </div>

          <div className="p-5 sm:p-8">
            {/* Character Header */}
            <div className="flex flex-col gap-6 border-b-[3px] border-dotted border-dot pb-8 sm:flex-row sm:items-center">
              <div className="h-28 w-28 shrink-0 border-[3px] border-line bg-sky shadow-[4px_4px_0_var(--shadow)] sm:h-32 sm:w-32">
                <img
                  src={logoPixel}
                  alt="Đại Dương"
                  className="pixel h-full w-full object-cover object-top"
                />
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-vt text-2xl uppercase leading-none text-amber">▸ Tác giả & Người viết nhật ký</p>
                <h1 className="mt-2 font-sans text-2xl font-extrabold leading-snug text-txt sm:text-3xl">
                  {content.about_title}
                </h1>
                <p className="mt-2 font-sans text-base text-txt2">{content.about_subtitle}</p>
              </div>
            </div>

            {/* Quick RPG Stats */}
            <div className="mt-6 grid gap-3 border-[3px] border-line bg-paper2 p-4 sm:grid-cols-3">
              <div>
                <p className="font-vt text-lg leading-none text-txt2">Bài review đã đăng</p>
                <p className="mt-1 font-px text-lg font-bold text-amber">{postsCount} bài</p>
              </div>
              <div>
                <p className="font-vt text-lg leading-none text-txt2">Liên hệ</p>
                <p className="mt-1 truncate font-sans text-sm font-bold text-sky">{content.contact_email}</p>
              </div>
              <div>
                <p className="font-vt text-lg leading-none text-txt2">Tựa game yêu thích</p>
                <p className="mt-1 font-sans text-sm font-semibold text-txt">{content.about_favorites}</p>
              </div>
            </div>

            {/* Bio Summary */}
            <div className="mt-6 border-l-[4px] border-gold bg-paper2 p-4 font-sans text-base leading-relaxed text-txt">
              {content.footer_bio}
            </div>

            {/* Interleaved Content Blocks */}
            <div className="mt-8 space-y-6">
              {content.about_blocks.map((block) => {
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
                          alt={block.caption || 'Đại Dương Boardgame'}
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

            <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t-[3px] border-dotted border-dot pt-6">
              <p className="font-vt text-2xl text-txt2">{content.footer_signoff}</p>
              <button type="button" onClick={onBack} className="pbtn bg-amber px-5 py-2.5 font-vt text-2xl text-white">
                Đọc bài review ►
              </button>
            </div>
          </div>
        </article>
      </div>

      {lightboxIndex !== null && (
        <PhotoLightbox
          photos={inlinePhotos}
          index={lightboxIndex}
          onClose={() => setLightboxIndex(null)}
          onChange={setLightboxIndex}
        />
      )}
    </main>
  );
}
