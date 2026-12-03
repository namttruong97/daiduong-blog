import logoPixel from '../assets/logo-pixel-closeup.jpg';
import { DEFAULT_SITE_CONTENT, type SiteContent } from '../content/siteContent';

const FOOTER_GENRES = ['Strategy', 'Eurogame', 'Party', 'Co-op', 'Solo', '2-Player'];

function socialLinks(c: SiteContent, email: string) {
  return [
    { label: 'Facebook', icon: 'fa-brands fa-facebook-f', cls: 'bg-sky text-white', href: c.social_facebook },
    { label: 'Instagram', icon: 'fa-brands fa-instagram', cls: 'bg-berry text-white', href: c.social_instagram },
    { label: 'YouTube', icon: 'fa-brands fa-youtube', cls: 'bg-amber text-white', href: c.social_youtube },
    { label: 'Email', icon: 'fa-solid fa-envelope', cls: 'bg-gold text-ink', href: email ? `mailto:${email}` : '' },
    { label: 'RSS', icon: 'fa-solid fa-rss', cls: 'bg-moss text-white', href: c.social_rss },
  ]
    .map((s) => ({ ...s, href: s.href?.trim() ?? '' }))
    .filter((s) => s.href);
}

export function Footer({ siteContent = DEFAULT_SITE_CONTENT }: { siteContent?: SiteContent }) {
  const email = siteContent.contact_email?.trim() ?? '';
  const socials = socialLinks(siteContent, email);
  return (
    <footer id="footer">
      <div className="wave h-2" />
      <div className="wave2 h-3 border-b-[3px] border-[#05121e]" />
      <div className="bg-[var(--foot)] text-cream">
        <div className="mx-auto grid w-full max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr] lg:px-8">
          <div id="about" className="scroll-mt-28">
            <p className="font-px text-[9px] text-gold">MESSAGE FROM P1</p>
            <div className="mt-4 flex items-start gap-4">
              <span className="block h-16 w-16 shrink-0 border-[3px] border-cream bg-sky shadow-[4px_4px_0_#000]">
                <img
                  src={logoPixel}
                  alt="Đại Dương"
                  className="pixel h-full w-full object-cover object-top"
                />
              </span>
              <div>
                <p className="font-sans text-[15px] leading-relaxed text-[#E4DFF5]">{siteContent.footer_bio}</p>
                <p className="mt-2 font-vt text-xl text-[#B8B2D0]">{siteContent.footer_signoff}</p>
              </div>
            </div>
          </div>

          <div>
            <p className="font-px text-[9px] text-gold">GENRES</p>
            <ul className="mt-4 grid grid-cols-2 gap-x-6 gap-y-2 font-vt text-[21px] leading-none text-[#B8B2D0]">
              {FOOTER_GENRES.map((g) => (
                <li key={g}>
                  <a href="#filters" className="hover:text-white">
                    ► {g}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="font-px text-[9px] text-gold">CONTACT</p>
            <p className="mt-4 font-sans text-sm text-[#B8B2D0]">Rủ chơi, góp ý hay gợi ý game để review:</p>
            {socials.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-3">
                {socials.map((s) => (
                  <a
                    key={s.label}
                    href={s.href}
                    aria-label={s.label}
                    title={s.label}
                    {...(s.href.startsWith('mailto:') ? {} : { target: '_blank', rel: 'noopener noreferrer' })}
                    className={`pbtn grid h-11 w-11 place-items-center border-[#0D0B16] shadow-[4px_4px_0_#000] ${s.cls}`}
                  >
                    <i className={s.icon} />
                  </a>
                ))}
              </div>
            )}
            {email && (
              <p className="mt-4 font-vt text-xl text-[#B8B2D0]">
                <i className="fa-solid fa-at mr-1 text-xs text-gold" />
                <a href={`mailto:${email}`} className="hover:text-white">
                  {email}
                </a>
              </p>
            )}
          </div>
        </div>
        <div className="border-t-[3px] border-dotted border-[#1e4363]">
          <div className="mx-auto flex w-full max-w-7xl flex-col items-center justify-between gap-3 px-4 py-5 sm:flex-row sm:px-6 lg:px-8">
            <p className="text-center font-vt text-xl text-[#8FB4CE] sm:text-left">
              © 2026 <span className="text-2xl font-bold text-gold">Đại Dương Boardgame</span> · Viết bằng{' '}
              <span className="text-berry">♥</span> và rất nhiều xúc xắc.
            </p>
            <p className="blink font-px text-[8px] text-gold">PRESS START TO CONTINUE</p>
          </div>
        </div>
      </div>
    </footer>
  );
}
