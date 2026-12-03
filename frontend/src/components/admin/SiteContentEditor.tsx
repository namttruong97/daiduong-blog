import { useState, type FormEvent, type MouseEvent } from 'react';
import { previewFromAdmin } from '../../navigation';
import type { ContentBlock } from '../../content/posts';
import type { SiteContent } from '../../content/siteContent';
import { PixelModal } from '../PixelModal';
import { BlockEditor } from './BlockEditor';

const SOCIAL_FIELDS = [
  { key: 'social_facebook', label: 'Facebook', icon: 'fa-brands fa-facebook-f', placeholder: 'https://facebook.com/...' },
  { key: 'social_instagram', label: 'Instagram', icon: 'fa-brands fa-instagram', placeholder: 'https://instagram.com/...' },
  { key: 'social_youtube', label: 'YouTube', icon: 'fa-brands fa-youtube', placeholder: 'https://youtube.com/@...' },
  { key: 'social_rss', label: 'RSS', icon: 'fa-solid fa-rss', placeholder: 'https://.../feed.xml' },
] as const;

interface SiteContentEditorProps {
  token: string;
  initialContent: SiteContent;
  onSaved: (next: SiteContent) => void;
  onUploadFile: (file: File) => Promise<string>;
}

export function SiteContentEditor({
  token,
  initialContent,
  onSaved,
  onUploadFile,
}: SiteContentEditorProps) {
  const [form, setForm] = useState<SiteContent>(initialContent);
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [savedOpen, setSavedOpen] = useState(false);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setStatusMsg(null);
    try {
      const res = await fetch('/api/admin/site-content', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(form),
      });
      const data = (await res.json()) as SiteContent & { detail?: string };
      if (!res.ok) {
        setStatusMsg({ ok: false, text: data.detail || 'Lưu nội dung thất bại.' });
        return;
      }
      setForm(data);
      onSaved(data);
      setSavedOpen(true);
    } catch {
      setStatusMsg({ ok: false, text: 'Lỗi kết nối khi lưu nội dung.' });
    } finally {
      setSaving(false);
    }
  };

  const openAboutPreview = (e: MouseEvent<HTMLAnchorElement>) => {
    // plain click: preview in place and come back to this editor; modified clicks open a new tab as usual
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    previewFromAdmin('gioi-thieu');
  };

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_250px] xl:items-start">
      <form id="site-content-form" onSubmit={handleSave} className="pbox p-5 sm:p-7">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b-[3px] border-line pb-4">
          <div>
            <h1 className="font-sans text-2xl font-bold text-txt">Nội dung trang &amp; Giới thiệu</h1>
            <p className="mt-1 font-sans text-sm text-txt2">
              Chỉnh sửa lời chào đầu trang, mô tả ở footer và toàn bộ nội dung trang Giới thiệu.
            </p>
          </div>
          <a
            href="#gioi-thieu"
            onClick={openAboutPreview}
            className="pbtn bg-sky px-3.5 py-2 font-vt text-xl text-white"
          >
            Xem trang Giới thiệu ►
          </a>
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

        <div className="space-y-6">
          <section className="border-[3px] border-line bg-paper2 p-4">
            <p className="font-px text-[10px] font-bold text-amber">TRANG CHỦ &amp; FOOTER</p>
            <div className="mt-4 space-y-4">
              <label className="block">
                <span className="font-vt text-xl text-txt">Lời giới thiệu đầu trang (Hero Intro)</span>
                <textarea
                  rows={2}
                  value={form.hero_intro}
                  onChange={(e) => setForm((f) => ({ ...f, hero_intro: e.target.value }))}
                  className="mt-1 w-full border-[3px] border-line bg-paper px-3 py-2 font-sans text-base text-txt outline-none focus:border-amber"
                />
              </label>

              <label className="block">
                <span className="font-vt text-xl text-txt">Lời nhắn ở Footer &amp; Box tóm tắt (MESSAGE FROM P1)</span>
                <textarea
                  rows={3}
                  value={form.footer_bio}
                  onChange={(e) => setForm((f) => ({ ...f, footer_bio: e.target.value }))}
                  className="mt-1 w-full border-[3px] border-line bg-paper px-3 py-2 font-sans text-base text-txt outline-none focus:border-amber"
                />
              </label>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block">
                  <span className="font-vt text-xl text-txt">Chữ ký cuối lời nhắn</span>
                  <input
                    type="text"
                    value={form.footer_signoff}
                    onChange={(e) => setForm((f) => ({ ...f, footer_signoff: e.target.value }))}
                    className="mt-1 w-full border-[3px] border-line bg-paper px-3 py-2 font-sans text-base text-txt outline-none focus:border-amber"
                  />
                </label>
                <label className="block">
                  <span className="font-vt text-xl text-txt">Email liên hệ</span>
                  <input
                    type="email"
                    value={form.contact_email}
                    onChange={(e) => setForm((f) => ({ ...f, contact_email: e.target.value }))}
                    className="mt-1 w-full border-[3px] border-line bg-paper px-3 py-2 font-sans text-base text-txt outline-none focus:border-amber"
                  />
                </label>
              </div>
            </div>
          </section>

          <section className="border-[3px] border-line bg-paper2 p-4">
            <p className="font-px text-[10px] font-bold text-moss">MẠNG XÃ HỘI (FOOTER · CONTACT)</p>
            <p className="mt-2 font-sans text-sm text-txt2">
              Để trống ô nào thì icon đó sẽ bị ẩn ở footer. Icon Email dùng địa chỉ "Email liên hệ" ở trên.
            </p>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {SOCIAL_FIELDS.map((s) => (
                <label key={s.key} className="block">
                  <span className="font-vt text-xl text-txt">
                    <i className={`${s.icon} mr-2 text-sm`} />
                    {s.label}
                  </span>
                  <input
                    type="url"
                    value={form[s.key] ?? ''}
                    placeholder={s.placeholder}
                    onChange={(e) => setForm((f) => ({ ...f, [s.key]: e.target.value }))}
                    className="mt-1 w-full border-[3px] border-line bg-paper px-3 py-2 font-sans text-base text-txt outline-none focus:border-amber"
                  />
                </label>
              ))}
            </div>
          </section>

          <section className="border-[3px] border-line bg-paper2 p-4">
            <p className="font-px text-[10px] font-bold text-sky">TRANG GIỚI THIỆU BẢN THÂN (#gioi-thieu)</p>
            <div className="mt-4 space-y-4">
              <label className="block">
                <span className="font-vt text-xl text-txt">Tiêu đề trang Giới thiệu</span>
                <input
                  type="text"
                  value={form.about_title}
                  onChange={(e) => setForm((f) => ({ ...f, about_title: e.target.value }))}
                  className="mt-1 w-full border-[3px] border-line bg-paper px-3 py-2 font-sans text-base font-bold text-txt outline-none focus:border-amber"
                />
              </label>

              <label className="block">
                <span className="font-vt text-xl text-txt">Mô tả phụ</span>
                <input
                  type="text"
                  value={form.about_subtitle}
                  onChange={(e) => setForm((f) => ({ ...f, about_subtitle: e.target.value }))}
                  className="mt-1 w-full border-[3px] border-line bg-paper px-3 py-2 font-sans text-base text-txt outline-none focus:border-amber"
                />
              </label>

              <label className="block">
                <span className="font-vt text-xl text-txt">Tựa game yêu thích</span>
                <input
                  type="text"
                  value={form.about_favorites}
                  onChange={(e) => setForm((f) => ({ ...f, about_favorites: e.target.value }))}
                  className="mt-1 w-full border-[3px] border-line bg-paper px-3 py-2 font-sans text-base text-txt outline-none focus:border-amber"
                />
              </label>

              <div className="pt-2">
                <p className="font-vt text-xl text-txt">Nội dung chi tiết trang Giới thiệu (có thể chèn ảnh)</p>
                <div className="mt-2">
                  <BlockEditor
                    blocks={form.about_blocks}
                    onChange={(about_blocks: ContentBlock[]) => setForm((f) => ({ ...f, about_blocks }))}
                    onUploadFile={onUploadFile}
                  />
                </div>
              </div>
            </div>
          </section>
        </div>

        <div className="mt-6 flex justify-end border-t-[3px] border-line pt-5">
          <button
            type="submit"
            disabled={saving}
            className="pbtn bg-amber px-7 py-3 font-vt text-2xl text-white disabled:opacity-60"
          >
            {saving ? 'Đang lưu...' : '✓ Lưu nội dung trang'}
          </button>
        </div>
      </form>

      {/* Right sidebar: quick actions, same as the post editor */}
      <aside className="pbox p-4 xl:sticky xl:top-24">
        <p className="font-px text-[10px] font-bold text-amber">THAO TÁC NHANH</p>
        <div className="mt-3 border-t-[2px] border-dotted border-dot pt-3">
          <button
            type="submit"
            form="site-content-form"
            disabled={saving}
            className="pbtn w-full bg-amber px-4 py-2.5 font-vt text-2xl text-white disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? 'Đang lưu...' : '✓ Lưu nội dung'}
          </button>
        </div>
      </aside>

      <PixelModal
        open={savedOpen}
        title="✓ LƯU THÀNH CÔNG"
        message="Đã cập nhật nội dung trang chủ, footer, mạng xã hội và trang Giới thiệu."
        confirmLabel="OK"
        cancelLabel={null}
        onConfirm={() => setSavedOpen(false)}
        onCancel={() => setSavedOpen(false)}
      />
    </div>
  );
}
