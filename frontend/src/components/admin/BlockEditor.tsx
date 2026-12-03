import { useState } from 'react';
import type { ContentBlock } from '../../content/posts';

interface BlockEditorProps {
  blocks: ContentBlock[];
  onChange: (blocks: ContentBlock[]) => void;
  onUploadFile: (file: File) => Promise<string>;
}

function makeId(): string {
  return `blk-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function InsertBar({ onInsert }: { onInsert: (type: ContentBlock['type']) => void }) {
  return (
    <div className="my-2 flex flex-wrap items-center justify-center gap-2 border-y-[2px] border-dotted border-dot py-2">
      <span className="font-vt text-lg text-txt2">Chèn vào vị trí này:</span>
      <button
        type="button"
        onClick={() => onInsert('paragraph')}
        className="chip text-lg"
      >
        + Đoạn văn
      </button>
      <button
        type="button"
        onClick={() => onInsert('heading')}
        className="chip text-lg"
      >
        + Tiêu đề mục
      </button>
      <button
        type="button"
        onClick={() => onInsert('image')}
        className="chip bg-sky text-lg text-white"
      >
        + Chèn ảnh
      </button>
    </div>
  );
}

export function BlockEditor({ blocks, onChange, onUploadFile }: BlockEditorProps) {
  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const insertAt = (index: number, type: ContentBlock['type']) => {
    const newBlock: ContentBlock =
      type === 'image'
        ? { id: makeId(), type: 'image', url: '', caption: '' }
        : { id: makeId(), type, text: '' };
    const next = [...blocks];
    next.splice(index, 0, newBlock);
    onChange(next);
  };

  const updateBlock = (id: string, patch: Partial<ContentBlock>) => {
    onChange(blocks.map((b) => (b.id === id ? { ...b, ...patch } : b)));
  };

  const moveBlock = (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= blocks.length) return;
    const next = [...blocks];
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  };

  const removeBlock = (id: string) => {
    onChange(blocks.filter((b) => b.id !== id));
  };

  const handleFilePick = async (blockId: string, file: File | undefined) => {
    if (!file) return;
    setUploadError(null);
    setUploadingId(blockId);
    try {
      const url = await onUploadFile(file);
      updateBlock(blockId, { url });
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Tải ảnh thất bại.');
    } finally {
      setUploadingId(null);
    }
  };

  return (
    <div>
      {uploadError && (
        <div className="mb-3 border-[3px] border-line bg-berry px-3 py-2 font-sans text-sm font-semibold text-white">
          {uploadError}
        </div>
      )}

      <InsertBar onInsert={(type) => insertAt(0, type)} />

      {blocks.length === 0 && (
        <p className="py-6 text-center font-vt text-2xl text-txt2">
          Chưa có nội dung. Hãy bấm + Đoạn văn hoặc + Chèn ảnh ở trên.
        </p>
      )}

      {blocks.map((block, idx) => (
        <div key={block.id}>
          <div className="border-[3px] border-line bg-paper2 p-3 sm:p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <span
                className={`px-2 py-0.5 font-px text-[9px] font-bold text-white ${
                  block.type === 'heading' ? 'bg-amber' : block.type === 'image' ? 'bg-sky' : 'bg-moss'
                }`}
              >
                {block.type === 'heading' ? 'TIÊU ĐỀ MỤC' : block.type === 'image' ? 'HÌNH ẢNH' : 'ĐOẠN VĂN'} #{idx + 1}
              </span>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => moveBlock(idx, -1)}
                  className="pbtn bg-paper px-2.5 py-1 font-vt text-lg text-txt disabled:opacity-40"
                  title="Di chuyển lên"
                >
                  ▲
                </button>
                <button
                  type="button"
                  disabled={idx === blocks.length - 1}
                  onClick={() => moveBlock(idx, 1)}
                  className="pbtn bg-paper px-2.5 py-1 font-vt text-lg text-txt disabled:opacity-40"
                  title="Di chuyển xuống"
                >
                  ▼
                </button>
                <button
                  type="button"
                  onClick={() => removeBlock(block.id)}
                  className="pbtn bg-berry px-2.5 py-1 font-vt text-lg text-white"
                  title="Xóa block"
                >
                  ✕
                </button>
              </div>
            </div>

            {block.type === 'heading' && (
              <input
                type="text"
                value={block.text ?? ''}
                onChange={(e) => updateBlock(block.id, { text: e.target.value })}
                placeholder="Nhập tiêu đề mục (VD: Cảm nhận khi mở hộp)..."
                className="w-full border-[3px] border-line bg-paper px-3 py-2 font-sans text-base font-bold text-txt outline-none focus:border-amber"
              />
            )}

            {block.type === 'paragraph' && (
              <textarea
                rows={4}
                value={block.text ?? ''}
                onChange={(e) => updateBlock(block.id, { text: e.target.value })}
                placeholder="Viết đoạn văn review boardgame..."
                className="w-full border-[3px] border-line bg-paper px-3 py-2 font-sans text-[15px] leading-relaxed text-txt outline-none focus:border-amber"
              />
            )}

            {block.type === 'image' && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-3">
                  <label className="pbtn inline-flex cursor-pointer items-center gap-2 bg-sky px-3.5 py-2 font-vt text-xl text-white">
                    <i className="fa-solid fa-upload text-xs" />
                    {uploadingId === block.id ? 'Đang tải...' : 'Tải ảnh từ máy'}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => handleFilePick(block.id, e.target.files?.[0])}
                    />
                  </label>
                  <input
                    type="text"
                    value={block.url ?? ''}
                    onChange={(e) => updateBlock(block.id, { url: e.target.value })}
                    placeholder="Hoặc dán URL ảnh (/uploads/...)"
                    className="min-w-[220px] flex-1 border-[3px] border-line bg-paper px-3 py-2 font-sans text-sm text-txt outline-none focus:border-amber"
                  />
                </div>

                {block.url && (
                  <div className="overflow-hidden border-[3px] border-line bg-ink">
                    <img src={block.url} alt={block.caption || 'Preview'} className="max-h-64 w-full object-contain" />
                  </div>
                )}

                <input
                  type="text"
                  value={block.caption ?? ''}
                  onChange={(e) => updateBlock(block.id, { caption: e.target.value })}
                  placeholder="Chú thích ảnh (hiển thị dưới ảnh trong bài viết)..."
                  className="w-full border-[3px] border-line bg-paper px-3 py-2 font-sans text-sm italic text-txt outline-none focus:border-amber"
                />
              </div>
            )}
          </div>

          <InsertBar onInsert={(type) => insertAt(idx + 1, type)} />
        </div>
      ))}
    </div>
  );
}
