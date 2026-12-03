import type { ReactNode } from 'react';

export interface PixelIconDef {
  id: string;
  label: string;
  render: () => ReactNode;
}

export const PIXEL_ICONS: PixelIconDef[] = [
  {
    id: 'dice',
    label: 'Xúc xắc',
    render: () => (
      <svg viewBox="0 0 12 12" className="inline-block h-4 w-4 align-[-2px]" shapeRendering="crispEdges" aria-hidden="true">
        <rect x="1" y="1" width="10" height="10" fill="#f4fbfe" stroke="#0b2239" strokeWidth="1" />
        <rect x="3" y="3" width="2" height="2" fill="#0b2239" />
        <rect x="7" y="3" width="2" height="2" fill="#0b2239" />
        <rect x="5" y="5" width="2" height="2" fill="#f06543" />
        <rect x="3" y="7" width="2" height="2" fill="#0b2239" />
        <rect x="7" y="7" width="2" height="2" fill="#0b2239" />
      </svg>
    ),
  },
  {
    id: 'heart',
    label: 'Tim',
    render: () => (
      <svg viewBox="0 0 12 12" className="inline-block h-4 w-4 align-[-2px]" shapeRendering="crispEdges" aria-hidden="true">
        <rect x="2" y="2" width="3" height="2" fill="#e11d48" />
        <rect x="7" y="2" width="3" height="2" fill="#e11d48" />
        <rect x="1" y="3" width="10" height="3" fill="#e11d48" />
        <rect x="2" y="6" width="8" height="2" fill="#e11d48" />
        <rect x="4" y="8" width="4" height="2" fill="#e11d48" />
        <rect x="5" y="10" width="2" height="1" fill="#e11d48" />
      </svg>
    ),
  },
  {
    id: 'star',
    label: 'Sao',
    render: () => (
      <svg viewBox="0 0 12 12" className="inline-block h-4 w-4 align-[-2px]" shapeRendering="crispEdges" aria-hidden="true">
        <rect x="5" y="1" width="2" height="2" fill="#f5b841" />
        <rect x="1" y="4" width="10" height="2" fill="#f5b841" />
        <rect x="3" y="6" width="6" height="2" fill="#f5b841" />
        <rect x="2" y="8" width="3" height="2" fill="#f5b841" />
        <rect x="7" y="8" width="3" height="2" fill="#f5b841" />
      </svg>
    ),
  },
  {
    id: 'trophy',
    label: 'Cúp',
    render: () => (
      <svg viewBox="0 0 12 12" className="inline-block h-4 w-4 align-[-2px]" shapeRendering="crispEdges" aria-hidden="true">
        <rect x="2" y="1" width="8" height="5" fill="#f5b841" />
        <rect x="1" y="2" width="1" height="3" fill="#e07a2e" />
        <rect x="10" y="2" width="1" height="3" fill="#e07a2e" />
        <rect x="4" y="6" width="4" height="2" fill="#e07a2e" />
        <rect x="5" y="8" width="2" height="2" fill="#f5b841" />
        <rect x="3" y="10" width="6" height="1" fill="#0b2239" />
      </svg>
    ),
  },
  {
    id: 'wave',
    label: 'Sóng biển',
    render: () => (
      <svg viewBox="0 0 12 12" className="inline-block h-4 w-4 align-[-2px]" shapeRendering="crispEdges" aria-hidden="true">
        <rect x="1" y="5" width="3" height="2" fill="#0284c7" />
        <rect x="3" y="3" width="4" height="2" fill="#22d3ee" />
        <rect x="6" y="5" width="3" height="2" fill="#0284c7" />
        <rect x="8" y="3" width="3" height="2" fill="#22d3ee" />
        <rect x="1" y="7" width="10" height="3" fill="#0284c7" />
      </svg>
    ),
  },
  {
    id: 'gem',
    label: 'Ngọc',
    render: () => (
      <svg viewBox="0 0 12 12" className="inline-block h-4 w-4 align-[-2px]" shapeRendering="crispEdges" aria-hidden="true">
        <rect x="3" y="2" width="6" height="2" fill="#22d3ee" />
        <rect x="1" y="4" width="10" height="2" fill="#0d9488" />
        <rect x="3" y="6" width="6" height="2" fill="#14b8a6" />
        <rect x="5" y="8" width="2" height="2" fill="#0284c7" />
      </svg>
    ),
  },
  {
    id: 'fire',
    label: 'Lửa',
    render: () => (
      <svg viewBox="0 0 12 12" className="inline-block h-4 w-4 align-[-2px]" shapeRendering="crispEdges" aria-hidden="true">
        <rect x="5" y="1" width="2" height="2" fill="#f5b841" />
        <rect x="4" y="3" width="4" height="3" fill="#f06543" />
        <rect x="2" y="5" width="8" height="4" fill="#e11d48" />
        <rect x="4" y="7" width="4" height="3" fill="#f5b841" />
        <rect x="3" y="9" width="6" height="2" fill="#f06543" />
      </svg>
    ),
  },
  {
    id: 'shield',
    label: 'Khiên',
    render: () => (
      <svg viewBox="0 0 12 12" className="inline-block h-4 w-4 align-[-2px]" shapeRendering="crispEdges" aria-hidden="true">
        <rect x="2" y="1" width="8" height="6" fill="#0284c7" />
        <rect x="3" y="7" width="6" height="2" fill="#0284c7" />
        <rect x="5" y="9" width="2" height="2" fill="#0284c7" />
        <rect x="5" y="2" width="2" height="6" fill="#f5b841" />
        <rect x="3" y="4" width="6" height="2" fill="#f5b841" />
      </svg>
    ),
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
