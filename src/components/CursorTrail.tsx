import { useEffect, useRef } from 'react';

interface TrailDot {
  x: number;
  y: number;
  born: number;
  size: number;
  color: string;
}

const COLORS = ['#fde047', '#eab308', '#a7f3d0', '#34d399', '#5cd498'];
const LIFE_MS = 650;
const GRID = 4; // snap to a chunky pixel grid so the trail matches the art

/** A fading green-and-gold pixel trail that follows the mouse. Skipped on touch screens and reduced motion. */
export function CursorTrail({ enabled }: { enabled: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!enabled) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const coarse = window.matchMedia('(pointer: coarse)').matches;
    if (reduced || coarse) return;

    const dots: TrailDot[] = [];
    let last = { x: -999, y: -999 };
    let colorIdx = 0;
    let rafId = 0;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      const dx = e.clientX - last.x;
      const dy = e.clientY - last.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 3) return;
      // Fill the gap between fast mouse samples so the trail stays continuous
      const steps = Math.min(6, Math.ceil(dist / 8));
      const now = performance.now();
      for (let i = 1; i <= steps; i++) {
        const px = last.x + (dx * i) / steps;
        const py = last.y + (dy * i) / steps;
        dots.push({
          x: Math.round(px / GRID) * GRID,
          y: Math.round(py / GRID) * GRID,
          born: now - (steps - i) * 6,
          size: i === steps ? GRID * 2 : GRID,
          color: COLORS[colorIdx++ % COLORS.length],
        });
      }
      last = { x: e.clientX, y: e.clientY };
      if (dots.length > 140) dots.splice(0, dots.length - 140);
    };
    window.addEventListener('pointermove', onMove, { passive: true });

    const draw = (now: number) => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (let i = dots.length - 1; i >= 0; i--) {
        const d = dots[i];
        const age = (now - d.born) / LIFE_MS;
        if (age >= 1) {
          dots.splice(i, 1);
          continue;
        }
        const life = 1 - age;
        const size = Math.max(GRID / 2, Math.round((d.size * (0.4 + 0.6 * life)) / 2) * 2);
        ctx.globalAlpha = life * 0.85;
        ctx.fillStyle = d.color;
        ctx.fillRect(d.x - size / 2, d.y - size / 2, size, size);
      }
      ctx.globalAlpha = 1;
      rafId = requestAnimationFrame(draw);
    };
    rafId = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      window.removeEventListener('pointermove', onMove);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    };
  }, [enabled]);

  if (!enabled) return null;
  return (
    <canvas
      ref={canvasRef}
      data-testid="cursor-trail"
      aria-hidden="true"
      className="fixed inset-0 z-[60] pointer-events-none"
    />
  );
}
