import { useEffect, useRef, type CSSProperties } from 'react';
import { drawBookshelf, drawSideTable, drawWallShelf } from './roomProps';

interface PixelPropProps {
  /** Size in art pixels. */
  w: number;
  h: number;
  scale: number;
  draw: (g: CanvasRenderingContext2D) => void;
  className?: string;
  style?: CSSProperties;
}

function PixelProp({ w, h, scale, draw, className = '', style }: PixelPropProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const g = ref.current?.getContext('2d');
    if (!g) return;
    g.clearRect(0, 0, w, h);
    draw(g);
  }, [w, h, draw]);
  return (
    <canvas
      ref={ref}
      width={w}
      height={h}
      aria-hidden="true"
      className={`pixel room-prop ${className}`}
      style={{ width: w * scale, height: h * scale, ...style }}
    />
  );
}

const SHELF_W = 64;
const drawShelf = (g: CanvasRenderingContext2D) => drawWallShelf(g, SHELF_W);

/**
 * Furniture standing in the room below the sea window. The bookshelf and side
 * table live in the side gutters on wide screens; the wall shelf fills the gap
 * under the intro dialog on desktop.
 */
export function RoomSideProps() {
  // 1280px = max-w-7xl content width; props sit just outside it.
  return (
    <>
      <div className="wainscot pointer-events-none absolute inset-x-0 bottom-0 h-12" aria-hidden="true" />
      <PixelProp
        w={40}
        h={100}
        scale={4}
        draw={drawBookshelf}
        className="pointer-events-none absolute bottom-0 hidden min-[1600px]:block"
        style={{ left: 'calc(50% - 640px - 16px - 160px)' }}
      />
      <PixelProp
        w={40}
        h={80}
        scale={4}
        draw={drawSideTable}
        className="pointer-events-none absolute bottom-0 hidden min-[1600px]:block"
        style={{ right: 'calc(50% - 640px - 16px - 160px)' }}
      />
    </>
  );
}

export function WallShelf() {
  return (
    <div className="mt-10 hidden justify-center lg:flex" aria-hidden="true">
      <PixelProp w={SHELF_W} h={22} scale={5} draw={drawShelf} />
    </div>
  );
}
