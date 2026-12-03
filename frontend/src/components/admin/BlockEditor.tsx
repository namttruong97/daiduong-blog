import { useState } from 'react';
import type { ContentBlock } from '../../content/posts';
import { RichPixelEditor } from './RichPixelEditor';

interface BlockEditorProps {
  blocks: ContentBlock[];
  onChange: (blocks: ContentBlock[]) => void;
  onUploadFile: (file: File) => Promise<string>;
}

interface EditorSection {
  id: string;
  headingText: string;
  items: ContentBlock[];
}

function makeId(): string {
  return `blk-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

/** Group flat ContentBlock[] into sections (1 heading + N paragraphs/images). */
function blocksToSections(blocks: ContentBlock[]): EditorSection[] {
  const sections: EditorSection[] = [];
  let current: EditorSection | null = null;

  for (const b of blocks) {
    if (b.type === 'heading') {
      current = { id: b.id, headingText: b.text ?? '', items: [] };
      sections.push(current);
    } else {
      if (!current) {
        current = { id: makeId(), headingText: '', items: [] };
        sections.push(current);
      }
      current.items.push(b);
    }
  }
  return sections;
}

/** Flatten sections back into ContentBlock[] for storage and rendering. */
function sectionsToBlocks(sections: EditorSection[]): ContentBlock[] {
  const out: ContentBlock[] = [];
  for (const s of sections) {
    out.push({ id: s.id, type: 'heading', text: s.headingText });
    out.push(...s.items);
  }
  return out;
}

export function BlockEditor({ blocks, onChange, onUploadFile }: BlockEditorProps) {
  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const sections = blocksToSections(blocks);

  const commit = (nextSections: EditorSection[]) => {
    onChange(sectionsToBlocks(nextSections));
  };

  const addSection = () => {
    commit([
      ...sections,
      {
        id: makeId(),
        headingText: '',
        items: [{ id: makeId(), type: 'paragraph', text: '' }],
      },
    ]);
  };

  const updateSectionHeading = (sectionId: string, headingText: string) => {
    commit(sections.map((s) => (s.id === sectionId ? { ...s, headingText } : s)));
  };

  const moveSection = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= sections.length) return;
    const next = [...sections];
    [next[index], next[target]] = [next[target], next[index]];
    commit(next);
  };

  const removeSection = (sectionId: string) => {
    commit(sections.filter((s) => s.id !== sectionId));
  };

  const addItem = (sectionId: string, type: 'paragraph' | 'image') => {
    const newItem: ContentBlock =
      type === 'image'
        ? { id: makeId(), type: 'image', url: '', caption: '' }
        : { id: makeId(), type: 'paragraph', text: '' };
    commit(sections.map((s) => (s.id === sectionId ? { ...s, items: [...s.items, newItem] } : s)));
  };

  const updateItem = (sectionId: string, itemId: string, patch: Partial<ContentBlock>) => {
    commit(
      sections.map((s) =>
        s.id === sectionId
          ? { ...s, items: s.items.map((it) => (it.id === itemId ? { ...it, ...patch } : it)) }
          : s,
      ),
    );
  };

  const moveItem = (sectionId: string, itemIndex: number, delta: -1 | 1) => {
    commit(
      sections.map((s) => {
        if (s.id !== sectionId) return s;
        const target = itemIndex + delta;
        if (target < 0 || target >= s.items.length) return s;
        const nextItems = [...s.items];
        [nextItems[itemIndex], nextItems[target]] = [nextItems[target], nextItems[itemIndex]];
        return { ...s, items: nextItems };
      }),
    );
  };

  const removeItem = (sectionId: string, itemId: string) => {
    commit(
      sections.map((s) =>
        s.id === sectionId ? { ...s, items: s.items.filter((it) => it.id !== itemId) } : s,
      ),
    );
  };

  const handleFilePick = async (sectionId: string, itemId: string, file: File | undefined) => {
    if (!file) return;
    setUploadError(null);
    setUploadingId(itemId);
    try {
      const url = await onUploadFile(file);
      updateItem(sectionId, itemId, { url });
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Tải ảnh thất bại.');
    } finally {
      setUploadingId(null);
    }
  };

  return (
    <div className="space-y-5">
      {uploadError && (
        <div className="border-[3px] border-line bg-berry px-3 py-2 font-sans text-sm font-semibold text-white">
          {uploadError}
        </div>
      )}

      {sections.length === 0 && (
        <div className="border-[3px] border-dashed border-dot bg-paper p-6 text-center">
          <p className="font-vt text-2xl text-txt2">Chưa có mục nội dung nào.</p>
          <p className="mt-1 font-sans text-xs text-txt2">Bấm nút bên dưới để tạo mục đầu tiên (gồm tiêu đề, đoạn văn và hình ảnh).</p>
        </div>
      )}

      {sections.map((section, sIdx) => (
        <div key={section.id} className="border-[3px] border-line bg-paper2 p-4 shadow-[4px_4px_0_var(--shadow)]">
          {/* Section header */}
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <span className="bg-amber px-2.5 py-0.5 font-px text-[9px] font-bold text-white">
              MỤC #{sIdx + 1}
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={sIdx === 0}
                onClick={() => moveSection(sIdx, -1)}
                className="pbtn bg-paper px-2.5 py-1 font-vt text-lg text-txt disabled:opacity-40"
                title="Đưa mục lên trên"
              >
                ▲
              </button>
              <button
                type="button"
                disabled={sIdx === sections.length - 1}
                onClick={() => moveSection(sIdx, 1)}
                className="pbtn bg-paper px-2.5 py-1 font-vt text-lg text-txt disabled:opacity-40"
                title="Đưa mục xuống dưới"
              >
                ▼
              </button>
              <button
                type="button"
                onClick={() => removeSection(section.id)}
                className="pbtn bg-berry px-2.5 py-1 font-vt text-lg text-white"
                title="Xóa cả mục này"
              >
                ✕
              </button>
            </div>
          </div>

          {/* Section heading */}
          <input
            type="text"
            value={section.headingText}
            onChange={(e) => updateSectionHeading(section.id, e.target.value)}
            placeholder="Tiêu đề mục (VD: Cảm nhận khi mở hộp — để trống nếu không cần tiêu đề)..."
            className="w-full border-[3px] border-line bg-paper px-3 py-2 font-sans text-base font-bold text-txt outline-none focus:border-amber"
          />

          {/* Paragraphs & images inside this section */}
          <div className="mt-4 space-y-4">
            {section.items.map((item, iIdx) => (
              <div key={item.id} className="border-l-[3px] border-line/40 pl-3">
                <div className="mb-1.5 flex items-center justify-between gap-2">
                  <span
                    className={`font-px text-[9px] font-bold ${
                      item.type === 'image' ? 'text-sky' : 'text-moss'
                    }`}
                  >
                    {item.type === 'image' ? 'HÌNH ẢNH' : 'ĐOẠN VĂN'}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      disabled={iIdx === 0}
                      onClick={() => moveItem(section.id, iIdx, -1)}
                      className="border-2 border-line bg-paper px-1.5 py-0.5 font-vt text-sm text-txt disabled:opacity-35"
                      title="Lên"
                    >
                      ▲
                    </button>
                    <button
                      type="button"
                      disabled={iIdx === section.items.length - 1}
                      onClick={() => moveItem(section.id, iIdx, 1)}
                      className="border-2 border-line bg-paper px-1.5 py-0.5 font-vt text-sm text-txt disabled:opacity-35"
                      title="Xuống"
                    >
                      ▼
                    </button>
                    <button
                      type="button"
                      onClick={() => removeItem(section.id, item.id)}
                      className="border-2 border-line bg-berry px-1.5 py-0.5 font-vt text-sm text-white"
                      title="Xóa"
                    >
                      ✕
                    </button>
                  </div>
                </div>

                {item.type === 'paragraph' && (
                  <RichPixelEditor
                    value={item.text ?? ''}
                    onChange={(text) => updateItem(section.id, item.id, { text })}
                    placeholder="Viết đoạn văn review boardgame..."
                    rows={4}
                  />
                )}

                {item.type === 'image' && (
                  <div className="space-y-2.5 border-[2px] border-line bg-paper p-3">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <label className="pbtn inline-flex cursor-pointer items-center gap-2 bg-sky px-3 py-1.5 font-vt text-lg text-white">
                        <i className="fa-solid fa-upload text-xs" />
                        {uploadingId === item.id ? 'Đang tải...' : 'Tải ảnh từ máy'}
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => handleFilePick(section.id, item.id, e.target.files?.[0])}
                        />
                      </label>
                      <input
                        type="text"
                        value={item.url ?? ''}
                        onChange={(e) => updateItem(section.id, item.id, { url: e.target.value })}
                        placeholder="Hoặc dán URL ảnh (/uploads/...)"
                        className="min-w-[200px] flex-1 border-[2px] border-line bg-paper2 px-2.5 py-1.5 font-sans text-sm text-txt outline-none focus:border-amber"
                      />
                    </div>

                    {item.url && (
                      <div className="overflow-hidden border-[2px] border-line bg-ink">
                        <img
                          src={item.url}
                          alt={item.caption || 'Preview'}
                          className="max-h-60 w-full object-contain"
                        />
                      </div>
                    )}

                    <input
                      type="text"
                      value={item.caption ?? ''}
                      onChange={(e) => updateItem(section.id, item.id, { caption: e.target.value })}
                      placeholder="Chú thích ảnh (hiển thị dưới ảnh trong bài viết)..."
                      className="w-full border-[2px] border-line bg-paper2 px-2.5 py-1.5 font-sans text-sm italic text-txt outline-none focus:border-amber"
                    />
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* Add paragraph / image inside this section */}
          <div className="mt-4 flex flex-wrap items-center gap-2 border-t-[2px] border-dotted border-dot pt-3">
            <button
              type="button"
              onClick={() => addItem(section.id, 'paragraph')}
              className="chip bg-paper text-lg hover:bg-moss hover:text-white"
            >
              + Thêm đoạn văn
            </button>
            <button
              type="button"
              onClick={() => addItem(section.id, 'image')}
              className="chip bg-sky text-lg text-white"
            >
              + Thêm hình ảnh
            </button>
          </div>
        </div>
      ))}

      {/* Add new section */}
      <button
        type="button"
        onClick={addSection}
        className="pbtn w-full border-dashed bg-paper py-3 font-vt text-2xl text-txt hover:bg-gold/25"
      >
        + Thêm mục mới (Tiêu đề + Đoạn văn + Ảnh)
      </button>
    </div>
  );
}
