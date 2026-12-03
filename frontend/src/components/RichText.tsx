import type { ReactNode } from 'react';

export interface PixelIconDef {
  id: string;
  label: string;
  render: () => ReactNode;
}

export const PIXEL_ICONS: PixelIconDef[] = [
  {
    id: 'heart',
    label: 'Tim',
    render: () => <i className="fa-solid fa-heart text-[15px] leading-none text-[#e11d48]" aria-hidden="true" />,
  },
  {
    id: 'star',
    label: 'Sao',
    render: () => <i className="fa-solid fa-star text-[15px] leading-none text-[#f5b841]" aria-hidden="true" />,
  },
  {
    id: 'trophy',
    label: 'Cúp',
    render: () => <i className="fa-solid fa-trophy text-[15px] leading-none text-[#f5b841]" aria-hidden="true" />,
  },
  {
    id: 'fire',
    label: 'Lửa',
    render: () => <i className="fa-solid fa-fire text-[15px] leading-none text-[#f06543]" aria-hidden="true" />,
  },
  {
    id: 'like',
    label: 'Thích',
    render: () => <i className="fa-solid fa-thumbs-up text-[15px] leading-none text-[#0284c7]" aria-hidden="true" />,
  },
  {
    id: 'cross',
    label: 'Dấu X đỏ',
    render: () => <i className="fa-solid fa-xmark text-[16px] leading-none text-[#e11d48]" aria-hidden="true" />,
  },
  {
    id: 'smile',
    label: 'Mặt cười',
    render: () => <i className="fa-solid fa-face-smile text-[15px] leading-none text-[#f5b841]" aria-hidden="true" />,
  },
  {
    id: 'cry',
    label: 'Mặt khóc',
    render: () => <i className="fa-solid fa-face-sad-cry text-[15px] leading-none text-[#0284c7]" aria-hidden="true" />,
  },
];

const ICON_MAP = new Map(PIXEL_ICONS.map((ic) => [ic.id, ic]));

const TOKEN_RE =
  /(\[color=(#[0-9a-fA-F]{3,8})\]([\s\S]*?)\[\/color\]|\[icon:([a-z0-9-]+)\]|\*\*([\s\S]+?)\*\*|__([\s\S]+?)__|\*([^*\n]+?)\*)/g;

function parseInline(text: string, keyPrefix: string): ReactNode[] {
  const nodes: ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  const re = new RegExp(TOKEN_RE.source, 'g');
  let part = 0;

  while ((match = re.exec(text)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(text.slice(lastIndex, match.index));
    }
    const key = `${keyPrefix}-${part++}`;
    if (match[2] && match[3] !== undefined) {
      nodes.push(
        <span key={key} style={{ color: match[2] }}>
          {parseInline(match[3], key)}
        </span>,
      );
    } else if (match[4]) {
      const icon = ICON_MAP.get(match[4]);
      nodes.push(icon ? <span key={key} title={icon.label}>{icon.render()}</span> : match[0]);
    } else if (match[5] !== undefined) {
      nodes.push(
        <strong key={key} className="font-bold">
          {parseInline(match[5], key)}
        </strong>,
      );
    } else if (match[6] !== undefined) {
      nodes.push(
        <u key={key} className="underline decoration-2 underline-offset-2">
          {parseInline(match[6], key)}
        </u>,
      );
    } else if (match[7] !== undefined) {
      nodes.push(
        <em key={key} className="italic">
          {parseInline(match[7], key)}
        </em>,
      );
    }
    lastIndex = re.lastIndex;
  }

  if (lastIndex < text.length) {
    nodes.push(text.slice(lastIndex));
  }
  return nodes;
}

export function RichText({ text }: { text: string }) {
  const lines = text.split('\n');
  return (
    <>
      {lines.map((line, i) => (
        <span key={i}>
          {parseInline(line, `l${i}`)}
          {i < lines.length - 1 && <br />}
        </span>
      ))}
    </>
  );
}
