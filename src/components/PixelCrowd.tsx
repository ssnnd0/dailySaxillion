import { useEffect, useRef } from 'react';

const COLORS = ['#1f7a3d', '#f5c518', '#d9d9d2', '#0f4d27', '#c99a12', '#14301f', '#8f2a2a'];
const SKIN = ['#e8c39e', '#c68a5a', '#8a5a3a', '#f2d4b3', '#6b4328'];

/** A chunky pixel-art crowd for the bottom of the title screen. Some fans wave. */
export function PixelCrowd({ height = 88, animated = true }: { height?: number; animated?: boolean }) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const CELL = 8;
    let rafId = 0;
    let fans: Array<{ x: number; row: number; shirt: string; skin: string; hair: string; wave: boolean; phase: number }> = [];

    const build = () => {
      const w = canvas.clientWidth;
      canvas.width = w;
      canvas.height = height;
      let seed = 1965;
      const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
      fans = [];
      const rows = Math.ceil(height / CELL / 1.6);
      for (let row = 0; row < rows; row++) {
        for (let x = -(row % 2) * (CELL / 2); x < w; x += CELL * 1.25) {
          fans.push({
            x,
            row,
            shirt: COLORS[Math.floor(rnd() * COLORS.length)],
            skin: SKIN[Math.floor(rnd() * SKIN.length)],
            hair: ['#1a120b', '#3a2616', '#d9b34a', '#6b6b6b', '#0d0d0d'][Math.floor(rnd() * 5)],
            wave: rnd() < 0.34,
            phase: rnd() * Math.PI * 2,
          });
        }
      }
    };

    const draw = (t: number) => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#07140e';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      for (const f of fans) {
        const bob = animated && !reduced ? Math.round(Math.sin(t / 380 + f.phase) * 1.2) : 0;
        const baseY = 10 + f.row * CELL * 1.6 + bob;
        // body
        ctx.fillStyle = f.shirt;
        ctx.fillRect(f.x, baseY + CELL * 0.9, CELL, CELL * 1.4);
        // head
        ctx.fillStyle = f.skin;
        ctx.fillRect(f.x + 1, baseY, CELL - 2, CELL - 1);
        ctx.fillStyle = f.hair;
        ctx.fillRect(f.x + 1, baseY, CELL - 2, 3);
        // arms: some fans wave, and a slow stadium wave rolls across the whole crowd
        const crest = animated && !reduced && Math.sin(f.x * 0.018 - t / 520) > 0.85;
        const up = animated && !reduced ? Math.sin(t / 150 + f.phase) > 0 : true;
        if (crest || (f.wave && up)) {
          ctx.fillStyle = f.skin;
          ctx.fillRect(f.x - 2, baseY - 7, 3, 11);
          if (crest) ctx.fillRect(f.x + CELL - 1, baseY - 7, 3, 11);
          else if (f.wave) ctx.fillRect(f.x + CELL - 1, baseY - 3, 3, 7);
        } else if (f.wave) {
          ctx.fillStyle = f.skin;
          ctx.fillRect(f.x + CELL - 1, baseY - 7, 3, 11);
        }
      }
      if (animated && !reduced) rafId = requestAnimationFrame(draw);
    };

    build();
    rafId = requestAnimationFrame(draw);
    const onResize = () => {
      build();
      draw(performance.now());
    };
    window.addEventListener('resize', onResize);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
    };
  }, [height, animated]);

  return (
    <div className="relative w-full" style={{ height }} aria-hidden="true">
      <div className="absolute inset-x-0 top-0 h-[3px] bg-[#f5c518] z-10" />
      <canvas ref={ref} className="w-full h-full pixelated block opacity-90" style={{ imageRendering: 'pixelated' }} />
    </div>
  );
}
