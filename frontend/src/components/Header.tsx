import { useState } from 'react';
import { useTheme } from '../hooks/useTheme';
import { LogoMark } from './LogoMark';

interface HeaderProps {
  query: string;
  onQueryChange: (q: string) => void;
  activeNav?: 'home' | 'about' | 'admin' | 'post';
}

const NAV: { key: 'home' | 'about' | 'admin'; href: string; label: string }[] = [
  { key: 'home', href: '#', label: 'Trang chủ' },
  { key: 'about', href: '#gioi-thieu', label: 'Giới thiệu' },
  { key: 'admin', href: '#admin', label: 'Quản trị' },
];

function SearchInput({ query, onQueryChange, className }: HeaderProps & { className: string }) {
  return (
    <input
      type="search"
      value={query}
      onChange={(e) => onQueryChange(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === 'Enter') document.getElementById('feed')?.scrollIntoView({ behavior: 'smooth' });
      }}
      placeholder="Tìm bài review, tựa game…"
      aria-label="Tìm bài review"
      className={`border-[3px] border-line bg-paper pl-9 pr-3 font-vt text-xl leading-none text-txt shadow-[inset_3px_3px_0_var(--dot)] outline-none focus:border-amber ${className}`}
    />
  );
}

export function Header({ query, onQueryChange, activeNav = 'home' }: HeaderProps) {
  const { night, toggle } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header id="header" className="sticky top-0 z-40 border-b-[3px] border-line bg-page2">
      <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <a href="#" className="flex min-w-0 items-center gap-3.5" aria-label="Đại Dương Boardgame — Trang chủ">
          <span className="block h-12 w-12 shrink-0 border-[3px] border-line shadow-[3px_3px_0_var(--shadow)] sm:h-13 sm:w-13">
            <LogoMark />
          </span>
          <span className="flex min-w-0 flex-col justify-center leading-none">
            <span className="block truncate font-px text-[16px] font-bold leading-none text-txt sm:text-[19px]">
              Đại Dương <span className="text-amber">Boardgame</span>
            </span>
            <span className="mt-1.5 block font-vt text-xl leading-none text-txt2">Nhật ký boardgame</span>
          </span>
        </a>

        <nav className="hidden items-center gap-7 font-vt text-[23px] leading-none md:flex">
          {NAV.map((n) => {
            const isActive = activeNav === n.key;
            return (
              <a key={n.key} href={n.href} className={isActive ? 'text-amber' : 'text-txt2 hover:text-txt'}>
                {isActive ? `► ${n.label}` : n.label}
              </a>
            );
          })}
        </nav>

        <div className="flex shrink-0 items-center gap-3">
          <label className="relative hidden lg:block">
            <i className="fa-solid fa-magnifying-glass pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs text-txt2" />
            <SearchInput query={query} onQueryChange={onQueryChange} className="w-64 py-2 xl:w-72" />
          </label>
          <button
            type="button"
            onClick={toggle}
            className={`pbtn flex items-center gap-2 px-3 py-2.5 ${night ? 'bg-sky text-white' : 'bg-gold text-ink'}`}
            aria-label="Chuyển Day / Night"
          >
            <i className={`fa-solid ${night ? 'fa-moon' : 'fa-sun'} text-sm`} />
            <span className="hidden font-px text-[10px] leading-none [text-shadow:1px_0_0_currentColor] sm:inline">{night ? 'NIGHT' : 'DAY'}</span>
          </button>
          <button
            type="button"
            onClick={() => setMenuOpen((o) => !o)}
            className="pbtn grid h-10 w-10 place-items-center bg-paper text-txt lg:hidden"
            aria-label="Mở menu"
            aria-expanded={menuOpen}
          >
            <i className="fa-solid fa-bars text-sm" />
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="border-t-[3px] border-line bg-paper2 lg:hidden">
          <div className="mx-auto w-full max-w-7xl space-y-4 px-4 py-4 sm:px-6">
            <label className="relative block">
              <i className="fa-solid fa-magnifying-glass pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs text-txt2" />
              <SearchInput query={query} onQueryChange={onQueryChange} className="w-full py-2.5" />
            </label>
            <nav className="flex flex-wrap gap-x-6 gap-y-2 font-vt text-2xl md:hidden">
              {NAV.map((n) => {
                const isActive = activeNav === n.key;
                return (
                  <a
                    key={n.key}
                    href={n.href}
                    onClick={() => setMenuOpen(false)}
                    className={isActive ? 'text-amber' : 'text-txt2'}
                  >
                    {isActive ? `► ${n.label}` : n.label}
                  </a>
                );
              })}
            </nav>
          </div>
        </div>
      )}
    </header>
  );
}
