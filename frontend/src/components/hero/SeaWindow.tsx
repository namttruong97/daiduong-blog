import { useEffect, useRef, useState } from 'react';
import { createSeaScene, type IslandAnchor, type SeaScene } from './seaScene';

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Names of the far islands, left to right (same order as the scene's flags). */
const ISLAND_NAMES = ['Trường Sa', 'Hoàng Sa'];

/** Animated pixel-art window looking out over the sea. */
export function SeaWindow() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sceneRef = useRef<SeaScene | null>(null);
  const [paused, setPaused] = useState(prefersReducedMotion);
  const [islands, setIslands] = useState<IslandAnchor[]>([]);

  useEffect(() => {
    if (!canvasRef.current) return;
    const scene = createSeaScene(canvasRef.current, { paused: prefersReducedMotion(), onLayout: setIslands });
    sceneRef.current = scene;
    return () => {
      scene.destroy();
      sceneRef.current = null;
    };
  }, []);

  useEffect(() => {
    sceneRef.current?.setPaused(paused);
  }, [paused]);

  return (
    <div className="relative h-[460px] overflow-hidden border-b-[3px] border-line bg-[#86C8EE] sm:h-[540px] lg:h-[640px]">
      <canvas ref={canvasRef} className="pixel pointer-events-none absolute left-0 top-0" aria-hidden="true" />

      {islands.map((a, i) =>
        ISLAND_NAMES[i] ? (
          <div
            key={ISLAND_NAMES[i]}
            className="pointer-events-none absolute z-[5] flex -translate-x-1/2 -translate-y-full flex-col items-center"
            style={{ left: a.x, top: a.y }}
            aria-hidden="true"
          >
            <span className="whitespace-nowrap border-2 border-line bg-paper px-1.5 pb-0.5 pt-1 font-vt text-[15px] uppercase leading-none tracking-wide text-txt shadow-[2px_2px_0_var(--shadow)] sm:text-lg">
              <span className="text-berry">★</span> {ISLAND_NAMES[i]}
            </span>
            <span className="h-0 w-0 border-x-[5px] border-t-[5px] border-x-transparent border-t-[var(--line)]" />
          </div>
        ) : null,
      )}

      <p className="sr-only">
        Cảnh pixel-art nhìn ra biển qua khung cửa sổ. Phía xa là quần đảo Trường Sa (bên trái, có chùa và hải đăng) và
        Hoàng Sa (bên phải), đều tung bay cờ đỏ sao vàng. Một ông chú ngồi câu trên hòn đảo có hàng dừa và căn nhà nhỏ,
        câu lên những hộp boardgame xếp chồng bên cạnh; thỉnh thoảng một con tàu container chạy ngang, sóng của nó làm đảo
        rung và chồng hộp đổ xuống biển khiến ông nổi giận. Đối diện là hòn đảo gỗ trôi nơi đàn rái cá trèo lên, nhảy xuống
        và bơi quanh; đàn cá bơi dưới mặt nước. Ban đêm ông chú vào nhà ngủ, rái cá nằm ngủ trên đống gỗ.
      </p>
      <button
        type="button"
        onClick={() => setPaused((p) => !p)}
        className="pbtn absolute right-4 top-4 z-10 flex items-center gap-2 bg-paper px-3 py-2 font-px text-[8px] text-txt sm:right-8 sm:top-6"
        aria-label="Tạm dừng / chạy hoạt ảnh"
      >
        <i className={`fa-solid ${paused ? 'fa-play' : 'fa-pause'}`} />
        <span>{paused ? 'PLAY' : 'PAUSE'}</span>
      </button>
    </div>
  );
}
