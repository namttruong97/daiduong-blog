import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { GENRES, type ContentBlock, type Genre, type Post } from '../../content/posts';
import type { SiteContent } from '../../content/siteContent';
import { sha256Hex } from '../../utils/hash';
import { PixelModal } from '../PixelModal';
import { BlockEditor } from './BlockEditor';
import { RichPixelEditor } from './RichPixelEditor';
import { SiteContentEditor } from './SiteContentEditor';
import { DRAFT_PREVIEW_SLUG, previewFromAdmin } from '../../navigation';

const TOKEN_KEY = 'daiduong_admin_token';

interface CaptchaState {
  captcha_id: string;
  nonce: string;
  question: string;
  svg: string;
}

interface AdminPageProps {
  siteContent: SiteContent;
  onSiteContentChanged: (next: SiteContent) => void;
  onBack: () => void;
  onPostsChanged: () => void;
}

function emptyDraft(): Post {
  return {
    slug: '',
    game: '',
    title: '',
    excerpt: '',
    image: '',
    imageAlt: '',
    photos: 1,
    score: 8.5,
    players: '2–4 người',
    duration: '45–60p',
    complexity: '2.5 / 5 · Trung bình',
    playsCount: '3 ván',
    readMinutes: 5,
    date: new Date().toISOString().slice(0, 10),
    tags: ['Eurogame'],
    blocks: [
      { id: 'init-1', type: 'heading', text: 'Cảm nhận đầu tiên' },
      { id: 'init-2', type: 'paragraph', text: '' },
    ],
    pros: [''],
    cons: [''],
    verdict: '',
    published: true,
  };
}

/** The post as it would look if saved now, with placeholders for fields not filled in yet. */
function draftForPreview(draft: Post, slug: string, prosText: string, consText: string): Post {
  const game = draft.game.trim() || 'Tựa game chưa đặt tên';
  return {
    ...draft,
    slug,
    game,
    title: draft.title.trim() || '(Chưa có tiêu đề)',
    imageAlt: draft.imageAlt || `${game} — Ảnh bìa`,
    pros: linesOf(prosText),
    cons: linesOf(consText),
  };
}

/** One trimmed, non-empty entry per line (pros / cons textareas). */
const linesOf = (text: string) =>
  text
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);

const ADMIN_TABS = [
  { key: 'posts', label: 'Bài viết review', icon: 'fa-solid fa-pen-nib' },
  { key: 'site', label: 'Nội dung trang & Giới thiệu', icon: 'fa-solid fa-house' },
  { key: 'trash', label: 'Thùng rác', icon: 'fa-solid fa-trash-can' },
] as const;

export function AdminPage({ siteContent, onSiteContentChanged, onBack, onPostsChanged }: AdminPageProps) {
  const [token, setToken] = useState<string>(() => localStorage.getItem(TOKEN_KEY) || '');
  const [authChecked, setAuthChecked] = useState(false);
  const [tab, setTab] = useState<'posts' | 'site' | 'trash'>('posts');

  // Login form
  const [passcode, setPasscode] = useState('');
  const [captcha, setCaptcha] = useState<CaptchaState | null>(null);
  const [captchaAnswer, setCaptchaAnswer] = useState('');
  const [loginError, setLoginError] = useState<string | null>(null);
  const [loggingIn, setLoggingIn] = useState(false);

  // Dashboard state
  const [posts, setPosts] = useState<Post[]>([]);
  const [trashPosts, setTrashPosts] = useState<Post[]>([]);
  const [draft, setDraft] = useState<Post>(() => emptyDraft());
  const [prosText, setProsText] = useState('');
  const [consText, setConsText] = useState('');
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [coverUploading, setCoverUploading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Post | null>(null);
  const [permanentDeleteTarget, setPermanentDeleteTarget] = useState<Post | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [adminSearch, setAdminSearch] = useState('');

  // BoardGameGeek URL auto-fill
  const [bggUrl, setBggUrl] = useState('');
  const [bggLoading, setBggLoading] = useState(false);
  const [showBggToken, setShowBggToken] = useState(false);
  const [bggTokenInput, setBggTokenInput] = useState('');
  const [bggTokenSaving, setBggTokenSaving] = useState(false);

  const loadCaptcha = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/captcha');
      if (res.ok) {
        const data = (await res.json()) as CaptchaState;
        setCaptcha(data);
        setCaptchaAnswer('');
      }
    } catch {
      // ignore
    }
  }, []);

  const loadAdminPosts = useCallback(async (authToken: string) => {
    const [postsRes, trashRes] = await Promise.all([
      fetch('/api/admin/posts', { headers: { Authorization: `Bearer ${authToken}` } }),
      fetch('/api/admin/trash', { headers: { Authorization: `Bearer ${authToken}` } }),
    ]);
    if (postsRes.status === 401 || trashRes.status === 401) {
      localStorage.removeItem(TOKEN_KEY);
      setToken('');
      return;
    }
    if (postsRes.ok) {
      setPosts((await postsRes.json()) as Post[]);
    }
    if (trashRes.ok) {
      setTrashPosts((await trashRes.json()) as Post[]);
    }
  }, []);

  useEffect(() => {
    const verify = async () => {
      if (!token) {
        setAuthChecked(true);
        void loadCaptcha();
        return;
      }
      try {
        const res = await fetch('/api/admin/me', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          await loadAdminPosts(token);
        } else {
          localStorage.removeItem(TOKEN_KEY);
          setToken('');
          void loadCaptcha();
        }
      } catch {
        // ignore
      } finally {
        setAuthChecked(true);
      }
    };
    void verify();
  }, [token, loadCaptcha, loadAdminPosts]);

  const selectPost = (post: Post) => {
    setDraft({
      ...post,
      blocks: post.blocks && post.blocks.length > 0 ? post.blocks : [],
    });
    setProsText((post.pros ?? []).join('\n'));
    setConsText((post.cons ?? []).join('\n'));
    setStatusMsg(null);
  };

  const startNew = () => {
    const next = emptyDraft();
    setDraft(next);
    setProsText('');
    setConsText('');
    setStatusMsg(null);
  };

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    if (!captcha) return;
    setLoginError(null);
    setLoggingIn(true);
    try {
      const passcode_hash = await sha256Hex(`${captcha.nonce}:${passcode.trim()}`);
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          passcode_hash,
          captcha_id: captcha.captcha_id,
          captcha_answer: captchaAnswer,
        }),
      });
      const data = (await res.json()) as { token?: string; detail?: string };
      if (!res.ok || !data.token) {
        setLoginError(data.detail || 'Đăng nhập thất bại.');
        void loadCaptcha();
        return;
      }
      localStorage.setItem(TOKEN_KEY, data.token);
      setToken(data.token);
      setPasscode('');
      await loadAdminPosts(data.token);
    } catch {
      setLoginError('Không thể kết nối máy chủ.');
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    if (token) {
      await fetch('/api/admin/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => {});
    }
    localStorage.removeItem(TOKEN_KEY);
    setToken('');
    void loadCaptcha();
  };

  const uploadImageFile = async (file: File): Promise<string> => {
    const form = new FormData();
    form.append('file', file);
    const res = await fetch('/api/admin/upload', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: form,
    });
    const data = (await res.json()) as { url?: string; detail?: string };
    if (!res.ok || !data.url) {
      throw new Error(data.detail || 'Tải ảnh thất bại.');
    }
    return data.url;
  };

  const handleBggLookup = async () => {
    if (!bggUrl.trim()) return;
    setBggLoading(true);
    setStatusMsg(null);
    try {
      const res = await fetch(`/api/admin/bgg/lookup?url=${encodeURIComponent(bggUrl.trim())}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = (await res.json()) as {
        name?: string;
        players?: string;
        duration?: string;
        complexity?: string;
        score?: number;
        image_url?: string;
        description?: string;
        tags?: Genre[];
        detail?: string;
      };
      if (!res.ok) {
        if (res.status === 400 || res.status === 401) {
          setShowBggToken(true);
        }
        setStatusMsg({ ok: false, text: data.detail || 'Không lấy được thông tin từ BoardGameGeek.' });
        return;
      }
      setDraft((d) => ({
        ...d,
        game: data.name || d.game,
        players: data.players || d.players,
        duration: data.duration || d.duration,
        complexity: data.complexity || d.complexity,
        score: typeof data.score === 'number' ? data.score : d.score,
        image: data.image_url || d.image,
        excerpt: d.excerpt || data.description || '',
        tags: data.tags && data.tags.length > 0 ? data.tags : d.tags,
      }));
      setStatusMsg({ ok: true, text: `Đã lấy thông tin "${data.name}" từ BoardGameGeek!` });
    } catch {
      setStatusMsg({ ok: false, text: 'Lỗi kết nối khi truy vấn BoardGameGeek.' });
    } finally {
      setBggLoading(false);
    }
  };

  const handleSaveBggToken = async () => {
    if (!bggTokenInput.trim()) return;
    setBggTokenSaving(true);
    setStatusMsg(null);
    try {
      const res = await fetch('/api/admin/bgg/token', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ token: bggTokenInput.trim() }),
      });
      if (res.ok) {
        setBggTokenInput('');
        setShowBggToken(false);
        setStatusMsg({ ok: true, text: 'Đã lưu BoardGameGeek API Token! Giờ bạn có thể bấm "Lấy info".' });
      }
    } finally {
      setBggTokenSaving(false);
    }
  };

  const handleCoverUpload = async (file: File | undefined) => {
    if (!file) return;
    setCoverUploading(true);
    setStatusMsg(null);
    try {
      const url = await uploadImageFile(file);
      setDraft((d) => ({ ...d, image: url }));
    } catch (err) {
      setStatusMsg({ ok: false, text: err instanceof Error ? err.message : 'Lỗi tải ảnh bìa.' });
    } finally {
      setCoverUploading(false);
    }
  };

  const toggleTag = (tag: Genre) => {
    setDraft((d) => ({
      ...d,
      tags: d.tags.includes(tag) ? d.tags.filter((t) => t !== tag) : [...d.tags, tag],
    }));
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setStatusMsg(null);
    try {
      const payload = { ...draft, pros: linesOf(prosText), cons: linesOf(consText) };
      const isEdit = Boolean(draft.id);
      const url = isEdit ? `/api/admin/posts/${draft.id}` : '/api/admin/posts';
      const res = await fetch(url, {
        method: isEdit ? 'PUT' : 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as Post & { detail?: string };
      if (!res.ok) {
        setStatusMsg({ ok: false, text: data.detail || 'Lưu bài viết thất bại.' });
        return;
      }
      selectPost(data);
      await loadAdminPosts(token);
      onPostsChanged();
      setSavedNotice(
        `Bài "${data.title}" đã được lưu${data.published ? ' và đang hiển thị công khai' : ' ở dạng bản nháp'}.`,
      );
    } catch {
      setStatusMsg({ ok: false, text: 'Lỗi kết nối khi lưu bài viết.' });
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget?.id) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/posts/${deleteTarget.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        if (draft.id === deleteTarget.id) startNew();
        await loadAdminPosts(token);
        onPostsChanged();
        setStatusMsg({ ok: true, text: `Đã chuyển "${deleteTarget.title}" vào Thùng rác (lưu 60 ngày).` });
      }
    } finally {
      setDeleting(false);
      setDeleteTarget(null);
    }
  };

  const handleRestore = async (post: Post) => {
    if (!post.id) return;
    const res = await fetch(`/api/admin/trash/${post.id}/restore`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      await loadAdminPosts(token);
      onPostsChanged();
      setStatusMsg({ ok: true, text: `Đã khôi phục bài "${post.title}"!` });
    }
  };

  const confirmPermanentDelete = async () => {
    if (!permanentDeleteTarget?.id) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/trash/${permanentDeleteTarget.id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        await loadAdminPosts(token);
      }
    } finally {
      setDeleting(false);
      setPermanentDeleteTarget(null);
    }
  };

  if (!authChecked) {
    return (
      <main className="checker flex min-h-[70vh] items-center justify-center p-6">
        <div className="pbox px-6 py-4 font-vt text-2xl text-txt">Đang kiểm tra phiên đăng nhập...</div>
      </main>
    );
  }

  if (!token) {
    return (
      <main className="checker flex min-h-[calc(100vh-80px)] items-center justify-center p-4 sm:p-6">
        <div className="pbox w-full max-w-md overflow-hidden">
          <div className="flex items-center justify-between border-b-[3px] border-line bg-ink px-5 py-3">
            <span className="font-px text-[11px] font-bold text-gold">ADMIN GATE · ĐẠI DƯƠNG</span>
            <button type="button" onClick={onBack} className="font-vt text-xl text-[#8FB4CE] hover:text-white">
              ◄ Trang chủ
            </button>
          </div>
          <form onSubmit={handleLogin} className="space-y-5 p-6">
            <div>
              <h1 className="font-sans text-2xl font-bold text-txt">Đăng nhập viết bài</h1>
              <p className="mt-1 font-sans text-sm text-txt2">
                Nhập passcode quản trị và mã captcha để chống spam.
              </p>
            </div>

            {loginError && (
              <div className="border-[3px] border-line bg-berry px-3 py-2 font-sans text-sm font-semibold text-white">
                {loginError}
              </div>
            )}

            <label className="block">
              <span className="font-vt text-xl text-txt">Passcode quản trị</span>
              <input
                type="password"
                required
                value={passcode}
                onChange={(e) => setPasscode(e.target.value)}
                placeholder="••••••"
                className="mt-1 w-full border-[3px] border-line bg-paper2 px-3 py-2.5 font-sans text-base text-txt outline-none focus:border-amber"
              />
            </label>

            <div>
              <div className="flex items-center justify-between">
                <span className="font-vt text-xl text-txt">Captcha xác thực</span>
                <button
                  type="button"
                  onClick={loadCaptcha}
                  className="font-vt text-lg text-sky hover:underline"
                >
                  ↻ Đổi mã
                </button>
              </div>
              <div className="mt-1.5 flex items-center gap-3">
                {captcha ? (
                  <img
                    src={`data:image/svg+xml;utf8,${encodeURIComponent(captcha.svg)}`}
                    alt={captcha.question}
                    className="h-12 w-44 shrink-0 border-[3px] border-line bg-ink"
                  />
                ) : (
                  <div className="h-12 w-44 border-[3px] border-line bg-paper2" />
                )}
                <input
                  type="text"
                  required
                  inputMode="numeric"
                  value={captchaAnswer}
                  onChange={(e) => setCaptchaAnswer(e.target.value)}
                  placeholder="Kết quả"
                  className="w-full border-[3px] border-line bg-paper2 px-3 py-2.5 font-sans text-base font-bold text-txt outline-none focus:border-amber"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loggingIn}
              className="pbtn w-full bg-amber py-3 font-vt text-2xl text-white disabled:opacity-60"
            >
              {loggingIn ? 'Đang xác thực...' : '► Mở khóa phòng viết'}
            </button>
          </form>
        </div>
      </main>
    );
  }

  const hasParagraph = (draft.blocks ?? []).some(
    (b) => b.type === 'paragraph' && (b.text ?? '').trim().length > 0,
  );
  const hasEmptyImage = (draft.blocks ?? []).some(
    (b) => b.type === 'image' && !(b.url ?? '').trim(),
  );
  const isPostComplete = Boolean(
    draft.game.trim() &&
      Number.isFinite(draft.score) &&
      draft.players.trim() &&
      draft.duration.trim() &&
      (draft.complexity ?? '').trim() &&
      (draft.playsCount ?? '').trim() &&
      Number.isFinite(draft.readMinutes ?? 0) &&
      (draft.readMinutes ?? 0) >= 1 &&
      draft.tags.length > 0 &&
      draft.image.trim() &&
      draft.title.trim() &&
      draft.date.trim() &&
      draft.excerpt.trim() &&
      hasParagraph &&
      !hasEmptyImage &&
      linesOf(prosText).length > 0 &&
      linesOf(consText).length > 0 &&
      (draft.verdict ?? '').trim(),
  );

  return (
    <main className="checker min-h-[calc(100vh-80px)] pb-20 pt-8">
      <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-8">
        {/* Row 1: navigation on the left, actions that are always available on the right */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <button type="button" onClick={onBack} className="pbtn bg-paper px-4 py-2 font-vt text-2xl text-txt">
              ◄ Xem blog
            </button>
            <span className="pbox bg-ink px-3 py-2 font-px text-[10px] font-bold text-gold">
              ADMIN STUDIO · ĐẠI DƯƠNG BOARDGAME
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => {
                setTab('posts');
                startNew();
              }}
              className="pbtn bg-moss px-4 py-2 font-vt text-2xl text-white"
            >
              + Viết bài mới
            </button>
            <button type="button" onClick={handleLogout} className="pbtn bg-paper px-4 py-2 font-vt text-2xl text-txt">
              Đăng xuất
            </button>
          </div>
        </div>

        {/* Row 2: section tabs — the same set of controls on every tab, so nothing shifts when switching */}
        <div className="no-scrollbar mb-6 overflow-x-auto pb-1">
          <div
            role="tablist"
            aria-label="Khu vực quản trị"
            className="inline-flex border-[3px] border-line shadow-[3px_3px_0_var(--shadow)]"
          >
            {ADMIN_TABS.map((t, i) => (
              <button
                key={t.key}
                type="button"
                role="tab"
                aria-selected={tab === t.key}
                onClick={() => setTab(t.key)}
                className={`seg whitespace-nowrap px-4 py-2.5 ${i > 0 ? 'border-l-[3px] border-line' : ''} ${tab === t.key ? 'is-on' : ''}`}
              >
                <i className={`${t.icon} mr-2 text-sm`} />
                {t.label}
                {t.key === 'trash' && (
                  <span
                    className={`ml-2 inline-block min-w-[1.6em] border-2 border-current px-1 text-center text-lg leading-none ${
                      trashPosts.length > 0 ? 'text-berry' : 'opacity-60'
                    } ${tab === t.key ? '!text-inherit' : ''}`}
                  >
                    {trashPosts.length}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>

        {tab === 'site' ? (
          <SiteContentEditor
            token={token}
            initialContent={siteContent}
            onSaved={onSiteContentChanged}
            onUploadFile={uploadImageFile}
          />
        ) : tab === 'trash' ? (
          <section className="pbox p-5 sm:p-7">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b-[3px] border-line pb-4">
              <div>
                <h1 className="font-sans text-2xl font-bold text-txt">Thùng rác (Lưu trữ 60 ngày)</h1>
                <p className="mt-1 font-sans text-sm text-txt2">
                  Các bài viết đã xóa sẽ nằm ở đây trong 60 ngày trước khi tự động bị xóa vĩnh viễn.
                </p>
              </div>
              <span className="pbox bg-paper2 px-3 py-1.5 font-vt text-xl text-txt">
                {trashPosts.length} bài trong thùng rác
              </span>
            </div>

            {trashPosts.length === 0 ? (
              <div className="border-[3px] border-dotted border-dot px-6 py-12 text-center">
                <p className="font-px text-xs text-sky">EMPTY TRASH</p>
                <p className="mt-2 font-vt text-2xl text-txt2">Thùng rác đang trống.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {trashPosts.map((p) => (
                  <div
                    key={p.id ?? p.slug}
                    className="flex flex-col justify-between gap-4 border-[3px] border-line bg-paper2 p-4 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-vt text-xl text-amber">▸ {p.game}</span>
                        <span className="border-[2px] border-line bg-gold px-2 py-0.5 font-px text-[9px] font-bold text-ink">
                          Còn {p.daysRemaining ?? 60} ngày
                        </span>
                      </div>
                      <h2 className="mt-1 font-sans text-base font-bold text-txt">{p.title}</h2>
                      {p.deletedAt && (
                        <p className="mt-1 font-vt text-lg text-txt2">Đã xóa ngày: {p.deletedAt.slice(0, 10)}</p>
                      )}
                    </div>
                    <div className="flex shrink-0 flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => handleRestore(p)}
                        className="pbtn bg-moss px-4 py-2 font-vt text-xl text-white"
                      >
                        ↺ Khôi phục
                      </button>
                      <button
                        type="button"
                        onClick={() => setPermanentDeleteTarget(p)}
                        className="pbtn bg-berry px-4 py-2 font-vt text-xl text-white"
                      >
                        ✕ Xóa vĩnh viễn
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        ) : (
        <div className="grid gap-6 lg:grid-cols-[280px_minmax(0,1fr)] xl:grid-cols-[290px_minmax(0,1fr)_250px] lg:items-start">
          {/* Post list sidebar */}
          <aside className="pbox p-4">
            {(() => {
              const q = adminSearch.trim().toLowerCase();
              const filteredPosts = q
                ? posts.filter((p) => `${p.game} ${p.title} ${p.slug}`.toLowerCase().includes(q))
                : posts;
              return (
                <>
                  <p className="font-px text-[10px] font-bold text-sky">
                    DANH SÁCH BÀI ({filteredPosts.length}
                    {q ? `/${posts.length}` : ''})
                  </p>
                  <label className="relative mt-3 block">
                    <i className="fa-solid fa-magnifying-glass pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-xs text-txt2" />
                    <input
                      type="search"
                      value={adminSearch}
                      onChange={(e) => setAdminSearch(e.target.value)}
                      placeholder="Tìm chính xác tên game, tiêu đề..."
                      className="w-full border-[3px] border-line bg-paper2 py-1.5 pl-8 pr-3 font-sans text-sm text-txt outline-none focus:border-amber"
                    />
                  </label>
                  <div className="mt-2.5 flex items-center gap-4 font-sans text-xs font-semibold text-txt2">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="inline-block h-3 w-3 border-2 border-line bg-moss/25" />
                      Đã xuất bản
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="inline-block h-3 w-3 border-2 border-line bg-gold/30" />
                      Bản nháp
                    </span>
                  </div>
                  <div className="mt-3 max-h-[65vh] space-y-2.5 overflow-y-auto pr-1">
                    {filteredPosts.length === 0 ? (
                      <p className="py-6 text-center font-vt text-xl text-txt2">Không tìm thấy bài phù hợp.</p>
                    ) : (
                      filteredPosts.map((p) => {
                        const active = draft.id === p.id;
                        const statusBg = p.published
                          ? active
                            ? 'bg-moss/25'
                            : 'bg-moss/12 hover:bg-moss/20'
                          : active
                            ? 'bg-gold/35'
                            : 'bg-gold/20 hover:bg-gold/30';
                        return (
                          <div
                            key={p.id ?? p.slug}
                            className={`border-[3px] border-line p-3 transition-colors ${statusBg} ${
                              active ? 'shadow-[3px_3px_0_var(--shadow)]' : ''
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <button type="button" onClick={() => selectPost(p)} className="min-w-0 flex-1 text-left">
                                <p className="font-vt text-lg leading-none text-amber">
                                  {p.game}
                                  {!p.published ? ' (Nháp)' : ''}
                                </p>
                                <p className="mt-1 line-clamp-2 font-sans text-sm font-bold text-txt">{p.title}</p>
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(p)}
                                className="px-1.5 py-0.5 font-vt text-lg text-berry hover:underline"
                                title="Xóa bài"
                              >
                                ✕
                              </button>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </>
              );
            })()}
          </aside>

          {/* Post & Block Editor */}
          <form id="admin-post-form" onSubmit={handleSave} className="pbox p-5 sm:p-7">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b-[3px] border-line pb-4">
              <h1 className="font-sans text-2xl font-bold text-txt">
                {draft.id ? `Chỉnh sửa: ${draft.game}` : 'Viết bài review mới'}
              </h1>
              {(() => {
                // A post that was never saved has no slug yet (the server makes one on first save),
                // so it is previewed under a reserved address instead.
                const saved = Boolean(draft.id && draft.slug);
                const slug = saved ? draft.slug : DRAFT_PREVIEW_SLUG;
                return (
                  <a
                    href={`#${slug}`}
                    onClick={(e) => {
                      // plain click: preview the draft (unsaved edits included) and come back to the editor;
                      // a saved post can also be opened in a new tab with a modified click
                      if (saved && (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0)) return;
                      e.preventDefault();
                      previewFromAdmin(slug, draftForPreview(draft, slug, prosText, consText));
                    }}
                    className="pbtn bg-sky px-3.5 py-2 font-vt text-xl text-white"
                  >
                    {saved ? 'Xem bài viết ►' : 'Xem trước bản nháp ►'}
                  </a>
                );
              })()}
            </div>

            {statusMsg && (
              <div
                className={`mb-5 border-[3px] border-line px-4 py-3 font-sans text-sm font-semibold text-white ${
                  statusMsg.ok ? 'bg-moss' : 'bg-berry'
                }`}
              >
                {statusMsg.text}
              </div>
            )}

            {/* PHẦN 1: Thông tin Boardgame (BGG + Metadata + Ảnh bìa) */}
            <section className="space-y-4 border-[3px] border-line bg-paper2 p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b-[2px] border-dotted border-dot pb-3">
                <span className="font-px text-[10px] font-bold text-sky">
                  <i className="fa-solid fa-dice mr-1.5" />
                  1. THÔNG TIN BOARDGAME (TỰ ĐỘNG TỪ BGG)
                </span>
                <button
                  type="button"
                  onClick={() => setShowBggToken((v) => !v)}
                  className="font-vt text-lg text-txt2 hover:text-amber"
                >
                  ⚙ {showBggToken ? 'Ẩn BGG Token' : 'Cài đặt BGG Token'}
                </button>
              </div>

              <div className="flex flex-wrap gap-2">
                <input
                  type="url"
                  value={bggUrl}
                  onChange={(e) => setBggUrl(e.target.value)}
                  placeholder="Dán URL BoardGameGeek (VD: https://boardgamegeek.com/boardgame/224517/brass-birmingham)"
                  className="min-w-[240px] flex-1 border-[3px] border-line bg-paper px-3 py-2 font-sans text-sm text-txt outline-none focus:border-amber"
                />
                <button
                  type="button"
                  disabled={bggLoading || !bggUrl.trim()}
                  onClick={handleBggLookup}
                  className="pbtn bg-sky px-4 py-2 font-vt text-xl text-white disabled:opacity-50"
                >
                  {bggLoading ? 'Đang lấy...' : 'Lấy info'}
                </button>
              </div>

              {showBggToken && (
                <div className="flex flex-wrap items-center gap-2 border-t-[2px] border-dotted border-dot pt-3">
                  <input
                    type="password"
                    value={bggTokenInput}
                    onChange={(e) => setBggTokenInput(e.target.value)}
                    placeholder="Nhập BGG API Bearer Token..."
                    className="min-w-[220px] flex-1 border-[3px] border-line bg-paper px-3 py-1.5 font-sans text-sm text-txt outline-none focus:border-amber"
                  />
                  <button
                    type="button"
                    disabled={bggTokenSaving || !bggTokenInput.trim()}
                    onClick={handleSaveBggToken}
                    className="pbtn bg-amber px-3.5 py-1.5 font-vt text-xl text-white disabled:opacity-50"
                  >
                    {bggTokenSaving ? 'Đang lưu...' : 'Lưu Token'}
                  </button>
                </div>
              )}

              <label className="block">
                <span className="font-vt text-xl text-txt">Tên boardgame *</span>
                <input
                  type="text"
                  required
                  value={draft.game}
                  onChange={(e) => setDraft((d) => ({ ...d, game: e.target.value }))}
                  placeholder="VD: Brass: Birmingham"
                  className="mt-1 w-full border-[3px] border-line bg-paper px-3 py-2 font-sans text-base font-semibold text-txt outline-none focus:border-amber"
                />
              </label>

              {/* Metadata */}
              <div className="grid gap-3 sm:grid-cols-3">
                <label className="block">
                  <span className="font-vt text-xl text-txt">Điểm (0 - 10)</span>
                  <input
                    type="number"
                    step="0.1"
                    min="0"
                    max="10"
                    value={draft.score}
                    onChange={(e) => setDraft((d) => ({ ...d, score: Number(e.target.value) }))}
                    className="mt-1 w-full border-[3px] border-line bg-paper px-3 py-2 font-sans text-base text-txt outline-none focus:border-amber"
                  />
                </label>
                <label className="block">
                  <span className="font-vt text-xl text-txt">Số người chơi</span>
                  <input
                    type="text"
                    value={draft.players}
                    onChange={(e) => setDraft((d) => ({ ...d, players: e.target.value }))}
                    className="mt-1 w-full border-[3px] border-line bg-paper px-3 py-2 font-sans text-base text-txt outline-none focus:border-amber"
                  />
                </label>
                <label className="block">
                  <span className="font-vt text-xl text-txt">Thời lượng</span>
                  <input
                    type="text"
                    value={draft.duration}
                    onChange={(e) => setDraft((d) => ({ ...d, duration: e.target.value }))}
                    className="mt-1 w-full border-[3px] border-line bg-paper px-3 py-2 font-sans text-base text-txt outline-none focus:border-amber"
                  />
                </label>
                <label className="block">
                  <span className="font-vt text-xl text-txt">Độ nặng</span>
                  <input
                    type="text"
                    value={draft.complexity ?? ''}
                    onChange={(e) => setDraft((d) => ({ ...d, complexity: e.target.value }))}
                    className="mt-1 w-full border-[3px] border-line bg-paper px-3 py-2 font-sans text-base text-txt outline-none focus:border-amber"
                  />
                </label>
                <label className="block">
                  <span className="font-vt text-xl text-txt">Số ván đã chơi</span>
                  <input
                    type="text"
                    value={draft.playsCount ?? ''}
                    onChange={(e) => setDraft((d) => ({ ...d, playsCount: e.target.value }))}
                    className="mt-1 w-full border-[3px] border-line bg-paper px-3 py-2 font-sans text-base text-txt outline-none focus:border-amber"
                  />
                </label>
                <label className="block">
                  <span className="font-vt text-xl text-txt">Phút đọc</span>
                  <input
                    type="number"
                    min="1"
                    max="60"
                    value={draft.readMinutes ?? 5}
                    onChange={(e) => setDraft((d) => ({ ...d, readMinutes: Number(e.target.value) }))}
                    className="mt-1 w-full border-[3px] border-line bg-paper px-3 py-2 font-sans text-base text-txt outline-none focus:border-amber"
                  />
                </label>
              </div>

              {/* Tags */}
              <div>
                <span className="font-vt text-xl text-txt">Thể loại</span>
                <div className="mt-2 flex flex-wrap gap-2">
                  {GENRES.map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => toggleTag(g)}
                      className={`chip ${draft.tags.includes(g) ? 'is-on' : ''}`}
                    >
                      {g}
                    </button>
                  ))}
                </div>
              </div>

              {/* Cover Image */}
              <div className="border-t-[2px] border-dotted border-dot pt-3">
                <span className="font-vt text-xl text-txt">Ảnh bìa bài review</span>
                <div className="mt-2 flex flex-wrap items-center gap-3">
                  <label className="pbtn inline-flex cursor-pointer items-center gap-2 bg-sky px-3.5 py-2 font-vt text-xl text-white">
                    <i className="fa-solid fa-camera text-xs" />
                    {coverUploading ? 'Đang tải...' : 'Tải ảnh bìa'}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleCoverUpload(e.target.files?.[0])}
                    />
                  </label>
                  <input
                    type="text"
                    value={draft.image}
                    onChange={(e) => setDraft((d) => ({ ...d, image: e.target.value }))}
                    placeholder="Hoặc dán URL ảnh bìa..."
                    className="min-w-[220px] flex-1 border-[3px] border-line bg-paper px-3 py-2 font-sans text-sm text-txt outline-none focus:border-amber"
                  />
                </div>
                {draft.image && (
                  <img
                    src={draft.image}
                    alt="Cover preview"
                    className="mt-3 max-h-60 w-full border-[3px] border-line bg-ink object-contain"
                  />
                )}
              </div>
            </section>

            {/* PHẦN 2: Nội dung bài viết */}
            <section className="mt-6 space-y-4 border-[3px] border-line bg-paper2 p-4 sm:p-5">
              <p className="border-b-[2px] border-dotted border-dot pb-3 font-px text-[10px] font-bold text-amber">
                2. NỘI DUNG BÀI REVIEW
              </p>

              <div className="grid gap-4 sm:grid-cols-[minmax(0,1fr)_200px]">
                <label className="block">
                  <span className="font-vt text-xl text-txt">Tiêu đề bài review *</span>
                  <input
                    type="text"
                    required
                    value={draft.title}
                    onChange={(e) => setDraft((d) => ({ ...d, title: e.target.value }))}
                    placeholder="VD: Brass Birmingham: 3 tiếng cân não giữa cuộc cách mạng công nghiệp"
                    className="mt-1 w-full border-[3px] border-line bg-paper px-3 py-2 font-sans text-base font-bold text-txt outline-none focus:border-amber"
                  />
                </label>

                <label className="block">
                  <span className="font-vt text-xl text-txt">Ngày đăng</span>
                  <input
                    type="date"
                    value={draft.date}
                    onChange={(e) => setDraft((d) => ({ ...d, date: e.target.value }))}
                    className="mt-1 w-full border-[3px] border-line bg-paper px-3 py-2 font-sans text-base text-txt outline-none focus:border-amber"
                  />
                </label>
              </div>

              <div className="block">
                <span className="mb-1 block font-vt text-xl text-txt">Tóm tắt ngắn (hiển thị trên card trang chủ)</span>
                <RichPixelEditor
                  value={draft.excerpt}
                  onChange={(excerpt) => setDraft((d) => ({ ...d, excerpt }))}
                  placeholder="Viết tóm tắt ngắn..."
                  rows={5}
                  minHeightClass="min-h-[160px]"
                />
              </div>

              <div className="flex flex-wrap gap-6">
                <label className="flex cursor-pointer items-center gap-2 font-sans text-sm font-semibold text-txt">
                  <input
                    type="checkbox"
                    checked={draft.published ?? true}
                    onChange={(e) => setDraft((d) => ({ ...d, published: e.target.checked }))}
                    className="h-4 w-4 accent-amber"
                  />
                  Xuất bản công khai
                </label>
              </div>

              <div className="border-t-[2px] border-dotted border-dot pt-4">
                <p className="font-vt text-xl text-txt">Nội dung bài viết (mỗi mục gồm tiêu đề, nhiều đoạn văn &amp; hình ảnh)</p>
                <div className="mt-2">
                  <BlockEditor
                    blocks={draft.blocks ?? []}
                    onChange={(blocks: ContentBlock[]) => setDraft((d) => ({ ...d, blocks }))}
                    onUploadFile={uploadImageFile}
                  />
                </div>
              </div>
            </section>

            {/* PHẦN 3: Kết luận */}
            <section className="mt-6 space-y-4 border-[3px] border-line bg-paper2 p-4 sm:p-5">
              <p className="border-b-[2px] border-dotted border-dot pb-3 font-px text-[10px] font-bold text-moss">
                3. KẾT LUẬN
              </p>

              <div className="grid gap-4 md:grid-cols-2">
                <label className="block">
                  <span className="font-vt text-xl text-moss">▲ Điểm cộng (mỗi dòng 1 ý)</span>
                  <textarea
                    rows={3}
                    value={prosText}
                    onChange={(e) => setProsText(e.target.value)}
                    className="mt-1 w-full border-[3px] border-line bg-paper px-3 py-2 font-sans text-sm text-txt outline-none focus:border-amber"
                  />
                </label>
                <label className="block">
                  <span className="font-vt text-xl text-berry">▼ Cần cân nhắc (mỗi dòng 1 ý)</span>
                  <textarea
                    rows={3}
                    value={consText}
                    onChange={(e) => setConsText(e.target.value)}
                    className="mt-1 w-full border-[3px] border-line bg-paper px-3 py-2 font-sans text-sm text-txt outline-none focus:border-amber"
                  />
                </label>
              </div>

              <label className="block">
                <span className="font-vt text-xl text-txt">★ Kết luận của Đại Dương</span>
                <textarea
                  rows={5}
                  value={draft.verdict ?? ''}
                  onChange={(e) => setDraft((d) => ({ ...d, verdict: e.target.value }))}
                  className="mt-1 min-h-[132px] w-full border-[3px] border-line bg-paper px-3 py-2 font-sans text-sm text-txt outline-none focus:border-amber"
                />
              </label>
            </section>

            <div className="mt-6 flex flex-wrap justify-end gap-3 border-t-[3px] border-line pt-5">
              <button
                type="submit"
                disabled={saving || !isPostComplete}
                className="pbtn bg-amber px-7 py-3 font-vt text-2xl text-white disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving ? 'Đang lưu...' : '✓ Lưu bài review'}
              </button>
            </div>
          </form>

          {/* Right sidebar: quick actions */}
          <aside className="pbox p-4 xl:sticky xl:top-24">
            <p className="font-px text-[10px] font-bold text-amber">THAO TÁC NHANH</p>
            <div className="mt-3 space-y-4 border-t-[2px] border-dotted border-dot pt-3">
              <label className="flex cursor-pointer items-center gap-2 font-sans text-sm font-semibold text-txt">
                <input
                  type="checkbox"
                  checked={draft.published ?? true}
                  onChange={(e) => setDraft((d) => ({ ...d, published: e.target.checked }))}
                  className="h-4 w-4 accent-amber"
                />
                Xuất bản công khai
              </label>
              <div className="space-y-1.5">
                <button
                  type="submit"
                  form="admin-post-form"
                  disabled={saving || !isPostComplete}
                  className="pbtn w-full bg-amber px-4 py-2.5 font-vt text-2xl text-white disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving ? 'Đang lưu...' : '✓ Lưu bài viết'}
                </button>
                {!isPostComplete && (
                  <p className="font-sans text-xs text-berry">
                    Điền đầy đủ các trường để bật nút lưu.
                  </p>
                )}
              </div>
              {(() => {
                const saved = Boolean(draft.id && draft.slug);
                const slug = saved ? draft.slug : DRAFT_PREVIEW_SLUG;
                return (
                  <a
                    href={`#${slug}`}
                    onClick={(e) => {
                      if (saved && (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0)) return;
                      e.preventDefault();
                      previewFromAdmin(slug, draftForPreview(draft, slug, prosText, consText));
                    }}
                    className="pbtn block w-full bg-sky px-4 py-2 text-center font-vt text-xl text-white"
                  >
                    {saved ? 'Xem bài viết ►' : 'Xem trước ►'}
                  </a>
                );
              })()}
            </div>
          </aside>
        </div>
        )}
      </div>

      <PixelModal
        open={Boolean(deleteTarget)}
        title="⚠ CHUYỂN VÀO THÙNG RÁC"
        message={
          deleteTarget
            ? `Bài viết "${deleteTarget.title}" sẽ được chuyển vào Thùng rác và lưu giữ trong 60 ngày trước khi tự động xóa vĩnh viễn.`
            : ''
        }
        confirmLabel="Chuyển vào thùng rác"
        cancelLabel="Giữ lại"
        danger
        busy={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      <PixelModal
        open={Boolean(permanentDeleteTarget)}
        title="⚠ XÓA VĨNH VIỄN"
        message={
          permanentDeleteTarget
            ? `Bạn có chắc muốn xóa vĩnh viễn "${permanentDeleteTarget.title}"? Dữ liệu sẽ mất hoàn toàn và không thể khôi phục.`
            : ''
        }
        confirmLabel="Xóa vĩnh viễn"
        cancelLabel="Hủy"
        danger
        busy={deleting}
        onConfirm={confirmPermanentDelete}
        onCancel={() => setPermanentDeleteTarget(null)}
      />

      <PixelModal
        open={Boolean(savedNotice)}
        title="✓ LƯU THÀNH CÔNG"
        message={savedNotice ?? ''}
        confirmLabel="OK"
        cancelLabel={null}
        onConfirm={() => setSavedNotice(null)}
        onCancel={() => setSavedNotice(null)}
      />
    </main>
  );
}
