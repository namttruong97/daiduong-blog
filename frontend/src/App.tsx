import { useCallback, useEffect, useRef, useState } from 'react';
import { AboutPage } from './components/about/AboutPage';
import { AdminPage } from './components/admin/AdminPage';
import { Feed, type GenreFilter, type PeriodFilter, type SortKey } from './components/feed/Feed';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { Hero } from './components/hero/Hero';
import { PostDetail } from './components/post/PostDetail';
import { ALL_POSTS, FEATURED_POST, POSTS, type Post } from './content/posts';
import { DEFAULT_SITE_CONTENT, type SiteContent } from './content/siteContent';
import { adminDepth, backToAdmin, carryAdminPreview, draftPreviewFor, isFromAdmin, savedAdminScroll } from './navigation';

type RouteState =
  | { kind: 'home' }
  | { kind: 'about'; from?: 'admin' }
  | { kind: 'admin' }
  | { kind: 'post'; slug: string; from?: 'admin' };

function resolveRoute(allPosts: Post[]): RouteState {
  // the hash wins over the path so that /admin#gioi-thieu shows the About page
  if (window.location.hash === '#gioi-thieu' || (window.location.pathname === '/gioi-thieu' && !window.location.hash)) {
    return isFromAdmin() ? { kind: 'about', from: 'admin' } : { kind: 'about' };
  }
  if (window.location.pathname === '/admin' || window.location.hash === '#admin') {
    return { kind: 'admin' };
  }
  const pathPostMatch = window.location.pathname.match(/^\/post\/([^/]+)$/);
  const pathSlug = pathPostMatch ? decodeURIComponent(pathPostMatch[1]) : '';
  if (pathSlug && allPosts.some((p) => p.slug === pathSlug)) {
    return { kind: 'post', slug: pathSlug };
  }
  const slug = decodeURIComponent(window.location.hash.replace(/^#/, ''));
  if (slug && (allPosts.some((p) => p.slug === slug) || (isFromAdmin() && draftPreviewFor(slug)))) {
    return isFromAdmin() ? { kind: 'post', slug, from: 'admin' } : { kind: 'post', slug };
  }
  return { kind: 'home' };
}

export default function App() {
  const [query, setQuery] = useState('');
  const [genre, setGenre] = useState<GenreFilter>('all');
  const [period, setPeriod] = useState<PeriodFilter>('all');
  const [sort, setSort] = useState<SortKey>('new');
  const [allPosts, setAllPosts] = useState<Post[]>(ALL_POSTS);
  const [siteContent, setSiteContent] = useState<SiteContent>(DEFAULT_SITE_CONTENT);
  const [route, setRoute] = useState<RouteState>(() => resolveRoute(ALL_POSTS));
  const prevRoute = useRef<RouteState>(route);
  const prevDepthRef = useRef(0);

  const refreshPosts = useCallback(async () => {
    try {
      const res = await fetch('/api/posts');
      if (!res.ok) return;
      const data = (await res.json()) as Post[];
      if (Array.isArray(data) && data.length > 0) {
        setAllPosts(data);
      }
    } catch {
      // keep fallback posts if API unavailable
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch('/api/posts')
      .then((res) => (res.ok ? (res.json() as Promise<Post[]>) : null))
      .then((data) => {
        if (active && Array.isArray(data) && data.length > 0) {
          setAllPosts(data);
        }
      })
      .catch(() => {});

    fetch('/api/site-content')
      .then((res) => (res.ok ? (res.json() as Promise<SiteContent>) : null))
      .then((data) => {
        if (active && data && typeof data.hero_intro === 'string') {
          setSiteContent(data);
        }
      })
      .catch(() => {});

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const sync = () => {
      const prev = prevRoute.current;
      const prevFromAdmin = (prev.kind === 'about' || prev.kind === 'post') && prev.from === 'admin';
      // a plain link followed inside an admin preview (e.g. a related post) stays in preview mode
      if (prevFromAdmin && !isFromAdmin() && window.location.hash && window.location.hash !== '#admin') {
        carryAdminPreview(prevDepthRef.current);
      }
      const next = resolveRoute(allPosts);
      prevDepthRef.current = isFromAdmin() ? adminDepth() : 0;
      prevRoute.current = next;
      setRoute(next);
      if (next.kind === 'admin' && prevFromAdmin) {
        // back from a preview: return to the exact spot in the editor
        const y = savedAdminScroll();
        requestAnimationFrame(() => window.scrollTo({ top: y, behavior: 'instant' }));
      } else if (next.kind !== 'home') {
        window.scrollTo({ top: 0, behavior: 'instant' });
      }
    };
    sync();
    window.addEventListener('hashchange', sync);
    window.addEventListener('popstate', sync);
    return () => {
      window.removeEventListener('hashchange', sync);
      window.removeEventListener('popstate', sync);
    };
  }, [allPosts]);

  const goHome = () => {
    if (
      window.location.pathname === '/admin' ||
      window.location.pathname === '/gioi-thieu' ||
      window.location.pathname.startsWith('/post/')
    ) {
      history.pushState(null, '', '/');
    } else if (window.location.hash) {
      history.pushState(null, '', window.location.pathname + window.location.search);
    }
    prevRoute.current = { kind: 'home' };
    setRoute({ kind: 'home' });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const featuredPost = allPosts[0] ?? FEATURED_POST;
  const feedPosts = allPosts;
  const activePost =
    route.kind === 'post'
      ? (route.from === 'admin' ? draftPreviewFor(route.slug) : undefined) ?? allPosts.find((p) => p.slug === route.slug)
      : undefined;
  const fromAdmin = (route.kind === 'about' || route.kind === 'post') && route.from === 'admin';

  return (
    <>
      <Header
        query={query}
        activeNav={route.kind}
        onQueryChange={(next) => {
          setQuery(next);
          if (route.kind !== 'home') {
            goHome();
          }
        }}
      />
      {/* The admin screen stays mounted (hidden) while previewing the About page,
          so its open tab and any unsaved edits survive the round trip. */}
      {(route.kind === 'admin' || fromAdmin) && (
        <div hidden={route.kind !== 'admin'}>
          <AdminPage
            siteContent={siteContent}
            onSiteContentChanged={setSiteContent}
            onBack={goHome}
            onPostsChanged={() => void refreshPosts()}
          />
        </div>
      )}
      {route.kind === 'admin' ? null : route.kind === 'about' ? (
        route.from === 'admin' ? (
          <AboutPage
            content={siteContent}
            postsCount={allPosts.length}
            onBack={backToAdmin}
            backLabel="◄ Quay lại trang quản trị"
          />
        ) : (
          <AboutPage content={siteContent} postsCount={allPosts.length} onBack={goHome} />
        )
      ) : activePost ? (
        fromAdmin ? (
          <PostDetail
            key={activePost.slug}
            post={activePost}
            allPosts={allPosts}
            onBack={backToAdmin}
            onSeeAll={goHome}
            backLabel="◄ Quay lại trang quản trị"
            previewNote={
              draftPreviewFor(activePost.slug) ? 'Bản xem trước — có thể gồm những thay đổi chưa lưu' : undefined
            }
          />
        ) : (
          <PostDetail key={activePost.slug} post={activePost} allPosts={allPosts} onBack={goHome} />
        )
      ) : (
        <>
          <Hero featuredPost={featuredPost} heroIntro={siteContent.hero_intro} />
          <div className="wave h-2" />
          <div className="wave2 h-3 border-b-[3px] border-line" />
          <Feed
            posts={feedPosts.length > 0 ? feedPosts : POSTS}
            query={query}
            genre={genre}
            period={period}
            sort={sort}
            onGenreChange={setGenre}
            onPeriodChange={setPeriod}
            onSortChange={setSort}
            onReset={() => {
              setGenre('all');
              setPeriod('all');
              setQuery('');
            }}
          />
        </>
      )}
      <Footer siteContent={siteContent} />
    </>
  );
}
