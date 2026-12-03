import { useRef, useState } from 'react';
import { PIXEL_ICONS, RichText } from '../RichText';

const TEXT_COLORS = [
  { hex: '#f06543', label: 'San hô' },
  { hex: '#0284c7', label: 'Biển xanh' },
  { hex: '#0d9488', label: 'Ngọc biển' },
  { hex: '#f5b841', label: 'Vàng nắng' },
  { hex: '#e11d48', label: 'Đỏ berry' },
];

interface RichPixelEditorProps {
  value: string;
  onChange: (next: string) => void;
  placeholder?: string;
  rows?: number;
  minHeightClass?: string;
}

export function RichPixelEditor({
  value,
  onChange,
  placeholder,
  rows = 4,
  minHeightClass = 'min-h-[120px]',
}: RichPixelEditorProps) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const [preview, setPreview] = useState(false);

  const wrapSelection = (before: string, after: string, fallbackText: string) => {
    const el = ref.current;
    if (!el) {
      onChange(`${value}${before}${fallbackText}${after}`);
      return;
    }
    const start = el.selectionStart ?? value.length;
    const end = el.selectionEnd ?? value.length;
    const selected = value.slice(start, end) || fallbackText;
    const next = value.slice(0, start) + before + selected + after + value.slice(end);
    onChange(next);
    requestAnimationFrame(() => {
      el.focus();
      const cursorStart = start + before.length;
      el.setSelectionRange(cursorStart, cursorStart + selected.length);
    });
  };

  const insertToken = (token: string) => {
    const el = ref.current;
    if (!el) {
      onChange(`${value}${token}`);
      return;
    }
    const start = el.selectionStart ?? value.length;
    const end = el.selectionEnd ?? value.length;
    const next = value.slice(0, start) + token + value.slice(end);
    onChange(next);
    requestAnimationFrame(() => {
      el.focus();
      const pos = start + token.length;
      el.setSelectionRange(pos, pos);
    });
  };

  return (
    <div className="border-[3px] border-line bg-paper">
      {/* Toolbar */}
      <div className="flex flex-wrap items-center gap-1.5 border-b-[2px] border-line bg-paper2 px-2.5 py-2">
        <button
          type="button"
          onClick={() => wrapSelection('**', '**', 'chữ đậm')}
          className="border-[2px] border-line bg-paper px-2 py-0.5 font-sans text-xs font-extrabold text-txt hover:bg-amber hover:text-white"
          title="In đậm"
        >
          B
        </button>
        <button
          type="button"
          onClick={() => wrapSelection('*', '*', 'chữ nghiêng')}
          className="border-[2px] border-line bg-paper px-2.5 py-0.5 font-sans text-xs italic text-txt hover:bg-amber hover:text-white"
          title="Chữ nghiêng"
        >
          I
        </button>
        <button
          type="button"
          onClick={() => wrapSelection('__', '__', 'gạch chân')}
          className="border-[2px] border-line bg-paper px-2 py-0.5 font-sans text-xs underline text-txt hover:bg-amber hover:text-white"
          title="Gạch chân"
        >
          U
        </button>

        <span className="mx-1 h-4 w-[2px] bg-line/30" />

        {/* Color swatches */}
        <div className="flex items-center gap-1" title="Đổi màu chữ đang chọn">
          {TEXT_COLORS.map((c) => (
            <button
              key={c.hex}
              type="button"
              onClick={() => wrapSelection(`[color=${c.hex}]`, '[/color]', 'chữ màu')}
              aria-label={`Màu ${c.label}`}
              title={`Đổi màu: ${c.label}`}
              className="h-5 w-5 border-[2px] border-line transition-transform hover:scale-110"
              style={{ backgroundColor: c.hex }}
            />
          ))}
        </div>

        <span className="mx-1 h-4 w-[2px] bg-line/30" />

        {/* Pixel icons */}
        <div className="flex flex-wrap items-center gap-1">
          {PIXEL_ICONS.map((ic) => (
            <button
              key={ic.id}
              type="button"
              onClick={() => insertToken(`[icon:${ic.id}]`)}
              title={`Chèn icon pixel: ${ic.label}`}
              aria-label={`Chèn icon ${ic.label}`}
              className="grid h-6 w-6 place-items-center border-[2px] border-line bg-paper hover:bg-gold"
            >
              {ic.render()}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setPreview((v) => !v)}
          className={`ml-auto border-[2px] border-line px-2.5 py-0.5 font-vt text-lg leading-none ${
            preview ? 'bg-sky text-white' : 'bg-paper text-txt hover:bg-paper2'
          }`}
        >
          {preview ? '✎ Sửa' : '👁 Xem trước'}
        </button>
      </div>

      {preview ? (
        <div className={`${minHeightClass} p-3 font-sans text-[15px] leading-relaxed text-txt`}>
          {value.trim() ? <RichText text={value} /> : <span className="text-txt2">(Trống)</span>}
        </div>
      ) : (
        <textarea
          ref={ref}
          rows={rows}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className={`${minHeightClass} w-full bg-paper px-3 py-2 font-sans text-[15px] leading-relaxed text-txt outline-none`}
        />
      )}
    </div>
  );
}
