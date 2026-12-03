import { useCallback, useEffect, useState } from 'react';
import { AboutPage } from './components/about/AboutPage';
import { AdminPage } from './components/admin/AdminPage';
import { Feed, type GenreFilter, type PeriodFilter, type SortKey } from './components/feed/Feed';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import { Hero } from './components/hero/Hero';
import { PostDetail } from './components/post/PostDetail';
import { ALL_POSTS, FEATURED_POST, POSTS, type Post } from './content/posts';
import { DEFAULT_SITE_CONTENT, type SiteContent } from './content/siteContent';

type RouteState =
  | { kind: 'home' }
  | { kind: 'about' }
  | { kind: 'admin' }
  | { kind: 'post'; slug: string };

function resolveRoute(allPosts: Post[]): RouteState {
  if (window.location.pathname === '/admin' || window.location.hash === '#admin') {
    return { kind: 'admin' };
  }
  if (window.location.pathname === '/gioi-thieu' || window.location.hash === '#gioi-thieu') {
    return { kind: 'about' };
  }
  const slug = window.location.hash.replace(/^#/, '');
  if (slug && allPosts.some((p) => p.slug === slug)) {
    return { kind: 'post', slug };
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
      const next = resolveRoute(allPosts);
      setRoute(next);
      if (next.kind !== 'home') {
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
    if (window.location.pathname === '/admin' || window.location.pathname === '/gioi-thieu') {
      history.pushState(null, '', '/');
    } else if (window.location.hash) {
      history.pushState(null, '', window.location.pathname + window.location.search);
    }
    setRoute({ kind: 'home' });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const featuredPost = allPosts.find((p) => p.featured) ?? allPosts[0] ?? FEATURED_POST;
  const feedPosts = allPosts.filter((p) => p.slug !== featuredPost.slug);
  const activePost = route.kind === 'post' ? allPosts.find((p) => p.slug === route.slug) : undefined;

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
      {route.kind === 'admin' ? (
        <AdminPage
          siteContent={siteContent}
          onSiteContentChanged={setSiteContent}
          onBack={goHome}
          onPostsChanged={() => void refreshPosts()}
        />
      ) : route.kind === 'about' ? (
        <AboutPage content={siteContent} postsCount={allPosts.length} onBack={goHome} />
      ) : activePost ? (
        <PostDetail key={activePost.slug} post={activePost} allPosts={allPosts} onBack={goHome} />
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
