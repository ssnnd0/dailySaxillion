import { useEffect, useRef } from 'react';
import { drawPixelCharacter, type CharacterId } from '../game/characters';
import { FIELD_WORLD, getFieldScrollX } from '../game/engine';
import fieldImageUrl from '../assets/images/langley_field_world.png';

interface Mote {
  x: number;
  y: number;
  vy: number;
  vx: number;
  size: number;
  alpha: number;
  color: string;
}

interface Dust {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  max: number;
}

interface Popup {
  text: string;
  life: number;
}

interface PixelSceneCanvasProps {
  depthMeters: number;
  lastGainMeters?: number;
  divingPulse: number;
  paused: boolean;
  isTitle?: boolean;
  characterId: CharacterId;
  lowPowerMode?: boolean;
}


// ---- Animated grandstand crowd -------------------------------------------------
// The PNG holds empty seats; these fans are drawn on top, in image pixels, and slide with the field.
const CROWD = { spacing: 7, cols: 160, rows: 11, top: 100, rowStep: 6.4 } as const;
const SHIRTS = ['#1f7a3d', '#f5c518', '#e8e8e0', '#0f4d27', '#c99a12', '#1a3a28', '#a33333', '#cfd2c8', '#2a5fa8'];
const SKINS = ['#e8c39e', '#c68a5a', '#8a5a3a', '#f2d4b3', '#6b4328'];
const HAIRS = ['#1a120b', '#3a2616', '#d9b34a', '#6b6b6b', '#0d0d0d', '#8a4a1a'];

function mix(hex: string, f: number): string {
  const n = parseInt(hex.slice(1), 16);
  const ch = (v: number) => Math.max(0, Math.min(255, Math.round(v * f)));
  return `rgb(${ch((n >> 16) & 255)},${ch((n >> 8) & 255)},${ch(n & 255)})`;
}
// back rows are dimmer so the stands feel deep
const ROW_DIM = Array.from({ length: CROWD.rows }, (_, r) => 0.62 + (r / (CROWD.rows - 1)) * 0.38);
const SHIRT_BY_ROW = ROW_DIM.map((f) => SHIRTS.map((c) => mix(c, f)));
const SKIN_BY_ROW = ROW_DIM.map((f) => SKINS.map((c) => mix(c, f)));
const HAIR_BY_ROW = ROW_DIM.map((f) => HAIRS.map((c) => mix(c, f)));

function hash(a: number, b: number, c = 0): number {
  const v = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453;
  return v - Math.floor(v);
}

interface Fan {
  x: number;
  y: number;
  row: number;
  shirt: number;
  skin: number;
  hair: number;
  kind: number; // 0 idle, 1 waves one arm, 2 cheers with both arms, 3 waves a pennant
  armSide: number;
  phase: number;
  pennant: string;
}

const FANS: Fan[] = [];
for (let row = 0; row < CROWD.rows; row++) {
  for (let col = 0; col < CROWD.cols; col++) {
    const x = col * CROWD.spacing + ((row % 2) * 3);
    const y = CROWD.top + row * CROWD.rowStep;
    if (hash(col, row) < 0.07) continue; // a few empty seats
    if (x > 182 && x < 448 && y < 136) continue; // behind the scoreboard
    if (x > 6 && x < 50 && y < 160) continue; // goalpost uprights
    const k = hash(col, row, 3);
    FANS.push({
      x,
      y,
      row,
      shirt: Math.floor(hash(col, row, 1) * SHIRTS.length),
      skin: Math.floor(hash(col, row, 2) * SKINS.length),
      hair: Math.floor(hash(col, row, 4) * HAIRS.length),
      kind: k < 0.52 ? 0 : k < 0.74 ? 1 : k < 0.92 ? 2 : 3,
      armSide: hash(col, row, 5) < 0.5 ? 0 : 1,
      phase: hash(col, row, 6) * Math.PI * 2,
      pennant: hash(col, row, 7) < 0.5 ? '#1d9a4f' : '#f5c518',
    });
  }
}

function drawCrowd(
  ctx: CanvasRenderingContext2D,
  cw: number,
  scrollX: number,
  t: number,
  cheer: number,
  animate: boolean,
) {
  const tile = FIELD_WORLD.tileWidth;
  ctx.clearRect(0, 0, cw, FIELD_WORLD.height);
  for (const f of FANS) {
    let sx = (((f.x - scrollX) % tile) + tile) % tile;
    if (sx > tile - 10) sx -= tile;
    if (sx > cw + 4) continue;
    const x = Math.round(sx);

    // Which arms are up right now?
    let left = false;
    let right = false;
    let hop = 0;
    if (animate) {
      const wave = Math.sin(f.x * 0.011 - t * 1.7) > 0.86; // a slow stadium wave rolls across the stands
      const rally = cheer > 0.08 && Math.sin(t * 13 + f.phase) > -0.35;
      if (wave || rally) {
        left = right = true;
        hop = rally && Math.sin(t * 13 + f.phase) > 0.4 ? 1 : 0;
      } else if (f.kind === 1) {
        const up = Math.sin(t * 6.5 + f.phase) > 0;
        if (f.armSide === 0) left = up;
        else right = up;
      } else if (f.kind === 2) {
        left = right = Math.sin(t * 3.2 + f.phase) > 0.15;
        hop = left && Math.sin(t * 6.4 + f.phase) > 0.8 ? 1 : 0;
      } else if (f.kind === 3) {
        right = true;
      }
    }

    const y = Math.round(f.y) - hop;
    const shirt = SHIRT_BY_ROW[f.row][f.shirt];
    const skin = SKIN_BY_ROW[f.row][f.skin];
    const hair = HAIR_BY_ROW[f.row][f.hair];

    // arms behind the body
    if (left) {
      ctx.fillStyle = skin;
      ctx.fillRect(x - 1, y - 4, 1, 7);
      ctx.fillRect(x - 2, y - 5, 2, 2);
    } else {
      ctx.fillStyle = shirt;
      ctx.fillRect(x - 1, y + 3, 1, 3);
    }
    if (right) {
      ctx.fillStyle = skin;
      ctx.fillRect(x + 5, y - 4, 1, 7);
      ctx.fillRect(x + 5, y - 5, 2, 2);
    } else {
      ctx.fillStyle = shirt;
      ctx.fillRect(x + 5, y + 3, 1, 3);
    }
    // pennant on a stick
    if (animate && f.kind === 3) {
      const flap = Math.round(Math.sin(t * 8 + f.phase) * 1);
      ctx.fillStyle = '#e8e8e0';
      ctx.fillRect(x + 6, y - 9, 1, 8);
      ctx.fillStyle = f.pennant;
      ctx.fillRect(x + 7, y - 9 + flap, 4, 3);
      ctx.fillRect(x + 7, y - 8 + flap, 2, 1);
    }
    // body + head
    ctx.fillStyle = shirt;
    ctx.fillRect(x, y + 3, 5, 4);
    ctx.fillStyle = skin;
    ctx.fillRect(x + 1, y, 3, 3);
    ctx.fillStyle = hair;
    ctx.fillRect(x + 1, y, 3, 1);

    // phone flashes twinkling in the stands
    if (animate && hash(f.x, f.y, Math.floor(t * 5)) < 0.0035) {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x + 1, y - 2, 3, 2);
    }
  }
}

const MOTE_COUNT = 36;
const FEET_WORLD_Y = 241; // where the runner's feet sit on the 270px-tall field image

export function PixelSceneCanvas({
  depthMeters,
  divingPulse,
  paused,
  isTitle = false,
  characterId,
  lowPowerMode = false,
}: PixelSceneCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fieldRef = useRef<HTMLDivElement | null>(null);
  const crowdRef = useRef<HTMLCanvasElement | null>(null);

  const targetYardsRef = useRef(depthMeters / 10);
  const displayYardsRef = useRef(depthMeters / 10);
  const prevTargetRef = useRef(depthMeters / 10);
  const speedRef = useRef(0);
  const pulseRef = useRef(0);
  const pausedRef = useRef(paused);
  const isTitleRef = useRef(isTitle);
  const charIdRef = useRef<CharacterId>(characterId);
  const lowPowerRef = useRef(lowPowerMode);
  const popupsRef = useRef<Popup[]>([]);

  useEffect(() => {
    const next = depthMeters / 10;
    const gain = Math.round(next - prevTargetRef.current);
    if (gain > 0) popupsRef.current.push({ text: `+${gain} YARDS`, life: 1.9 });
    prevTargetRef.current = next;
    targetYardsRef.current = next;
    if (next === 0) displayYardsRef.current = 0;
  }, [depthMeters]);

  useEffect(() => {
    charIdRef.current = characterId;
  }, [characterId]);
  useEffect(() => {
    lowPowerRef.current = lowPowerMode;
  }, [lowPowerMode]);
  useEffect(() => {
    if (divingPulse > 0) pulseRef.current = 1;
  }, [divingPulse]);
  useEffect(() => {
    pausedRef.current = paused;
  }, [paused]);
  useEffect(() => {
    isTitleRef.current = isTitle;
  }, [isTitle]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const palette = ['#fde047', '#eab308', '#34d399', '#fff7c2', '#fb923c'];
    const motes: Mote[] = Array.from({ length: MOTE_COUNT }, (_, i) => ({
      x: ((i * 97) % 100) / 100,
      y: ((i * 53) % 100) / 100,
      vy: 0.02 + (i % 5) * 0.012,
      vx: ((i % 3) - 1) * 0.006,
      size: i % 6 === 0 ? 2 : 1,
      alpha: 0.35 + (i % 4) * 0.12,
      color: palette[i % palette.length],
    }));
    const dust: Dust[] = [];

    let width = 320;
    let height = 180;
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      width = Math.max(240, Math.floor(rect.width / 4));
      height = Math.max(135, Math.floor(rect.height / 4));
      canvas.width = width;
      canvas.height = height;
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let rafId = 0;
    let last = performance.now();
    let elapsed = 0;

    const draw = (dt: number) => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      const inGame = !isTitleRef.current;
      const lowPower = lowPowerRef.current || reduced;
      const worldScale = Math.max(vh / FIELD_WORLD.height, 2);

      // Camera: ease toward the target yardage; the field slides under the runner.
      const diff = targetYardsRef.current - displayYardsRef.current;
      const step = diff * Math.min(1, dt * 1.7);
      displayYardsRef.current += step;
      speedRef.current = dt > 0 ? step / dt : 0; // yards per second
      // Title screen: start past the scoreboard so it never sits behind the logo, then drift slowly
      const idlePan = !inGame ? 56 + (lowPower ? 0 : elapsed * 1.4) : 0;
      const camYards = displayYardsRef.current + idlePan;
      const scrollImgPx = getFieldScrollX(camYards);

      if (fieldRef.current) {
        const el = fieldRef.current;
        const tilePx = FIELD_WORLD.tileWidth * worldScale;
        el.style.height = `${FIELD_WORLD.height * worldScale}px`;
        el.style.backgroundSize = `${tilePx}px ${FIELD_WORLD.height * worldScale}px`;
        el.style.backgroundPosition = `${(-scrollImgPx * worldScale).toFixed(1)}px 0px`;
      }

      // The grandstand crowd waves, cheers and flashes, in field pixels, sliding with the field
      const crowd = crowdRef.current;
      if (crowd) {
        const cw = Math.ceil(vw / worldScale) + 14;
        if (crowd.width !== cw) crowd.width = cw;
        if (crowd.height !== FIELD_WORLD.height) crowd.height = FIELD_WORLD.height;
        crowd.style.width = `${cw * worldScale}px`;
        crowd.style.height = `${FIELD_WORLD.height * worldScale}px`;
        const cctx = crowd.getContext('2d');
        if (cctx) drawCrowd(cctx, cw, scrollImgPx, elapsed, pulseRef.current, !lowPower);
      }

      ctx.clearRect(0, 0, width, height);

      // Gold dust drifting in the floodlights
      for (const m of motes) {
        m.y -= m.vy * dt;
        m.x += m.vx * dt;
        if (m.y < -0.05) {
          m.y = 1.05;
          m.x = (m.x * 137 + 0.31) % 1;
        }
        if (m.x < 0) m.x = 1;
        if (m.x > 1) m.x = 0;
        ctx.globalAlpha = m.alpha * 0.8;
        ctx.fillStyle = m.color;
        ctx.fillRect(Math.floor(m.x * width), Math.floor(m.y * height), m.size, m.size);
      }
      ctx.globalAlpha = 1;

      // Runner placement: feet on the turf
      const compact = vw < 700;
      const feetY = (vh - (FIELD_WORLD.height - FEET_WORLD_Y) * worldScale) / 4;
      const playerX = width * (compact ? 0.2 : 0.2);
      const spriteScale = compact ? 0.78 : height > 230 ? 1.05 : 0.95;
      const cy = feetY - 18 * spriteScale;
      const moving = speedRef.current > 1.2 || pulseRef.current > 0.1;
      const active = charIdRef.current;

      if (moving && !lowPower && Math.random() < 0.55) {
        dust.push({
          x: playerX - 6 + Math.random() * 10,
          y: feetY + 1,
          vx: -(10 + Math.random() * 14),
          vy: -(2 + Math.random() * 5),
          life: 0,
          max: 0.45 + Math.random() * 0.25,
        });
      }
      for (let i = dust.length - 1; i >= 0; i--) {
        const p = dust[i];
        p.life += dt;
        if (p.life >= p.max) {
          dust.splice(i, 1);
          continue;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        ctx.globalAlpha = (1 - p.life / p.max) * 0.7;
        ctx.fillStyle = '#d9c7a0';
        const sz = 1 + Math.floor((p.life / p.max) * 2);
        ctx.fillRect(Math.round(p.x), Math.round(p.y), sz, sz);
      }
      ctx.globalAlpha = 1;

      // Pixel Otto trots along behind whenever someone else is running
      if (active !== 'otto' && !compact) {
        drawPixelCharacter(ctx, 'otto', playerX - 26 * spriteScale, cy - 2, elapsed + 0.7, pulseRef.current, false, spriteScale * 0.82, {
          moving,
          alpha: 0.95,
        });
      }
      drawPixelCharacter(ctx, active, playerX, cy, elapsed, pulseRef.current, false, spriteScale, {
        moving,
        ball: inGame,
      });

      // "+45 YARDS" popup like the friend's version
      const popups = popupsRef.current;
      for (let i = popups.length - 1; i >= 0; i--) {
        const p = popups[i];
        p.life -= dt;
        if (p.life <= 0) {
          popups.splice(i, 1);
          continue;
        }
        const age = 1.9 - p.life;
        const y = cy - 34 * spriteScale - age * 8;
        ctx.globalAlpha = Math.min(1, p.life * 1.6);
        ctx.font = 'bold 9px monospace';
        ctx.textAlign = 'center';
        const w = ctx.measureText(p.text).width + 6;
        ctx.fillStyle = '#06120c';
        ctx.fillRect(Math.round(playerX + 26 - w / 2), Math.round(y - 8), Math.round(w), 11);
        ctx.fillStyle = '#f5c518';
        ctx.fillRect(Math.round(playerX + 26 - w / 2), Math.round(y - 8), Math.round(w), 1);
        ctx.fillRect(Math.round(playerX + 26 - w / 2), Math.round(y + 2), Math.round(w), 1);
        ctx.fillText(p.text, Math.round(playerX + 26), Math.round(y));
      }
      ctx.globalAlpha = 1;
    };

    const frame = (now: number) => {
      const raw = (now - last) / 1000;
      if (raw < 0.03) {
        rafId = requestAnimationFrame(frame);
        return;
      }
      last = now;
      const dt = Math.min(raw, 0.05);
      if (!pausedRef.current) {
        elapsed += dt;
        if (pulseRef.current > 0) pulseRef.current = Math.max(0, pulseRef.current - dt * 0.8);
        draw(dt);
      }
      if (!reduced) rafId = requestAnimationFrame(frame);
    };

    if (reduced) {
      displayYardsRef.current = targetYardsRef.current;
      draw(0.016);
    } else {
      rafId = requestAnimationFrame(frame);
    }

    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
    };
  }, []);

  return (
    <div
      className="fixed inset-0 z-0 overflow-hidden bg-[#06101a] pointer-events-none select-none"
      aria-hidden="true"
    >
      {/* One wide football-field PNG that loops and slides as you gain yards */}
      <div
        ref={fieldRef}
        data-testid="world-image"
        className="absolute left-0 right-0 bottom-0 will-change-[background-position] pixelated"
        style={{
          backgroundImage: `url(${fieldImageUrl})`,
          backgroundRepeat: 'repeat-x',
          imageRendering: 'pixelated',
        }}
      />

      {/* Animated crowd on top of the empty seats */}
      <canvas
        ref={crowdRef}
        data-testid="crowd-canvas"
        className="absolute left-0 bottom-0 pixelated"
        style={{ imageRendering: 'pixelated' }}
      />

      {/* Readability scrim: darker behind the question column */}
      <div
        className="absolute inset-0"
        style={{
          background: isTitle
            ? 'radial-gradient(ellipse 46% 44% at 50% 50%, rgba(5,12,8,0.78) 0%, rgba(5,12,8,0.45) 60%, rgba(5,12,8,0) 100%), linear-gradient(180deg, rgba(5,12,8,0.4) 0%, rgba(5,12,8,0) 30%, rgba(5,12,8,0) 70%, rgba(5,12,8,0.5) 100%)'
            : 'radial-gradient(ellipse 52% 46% at 56% 40%, rgba(5,12,8,0.62) 0%, rgba(5,12,8,0.25) 70%, rgba(5,12,8,0) 100%), linear-gradient(180deg, rgba(5,12,8,0.5) 0%, rgba(5,12,8,0) 22%, rgba(5,12,8,0) 72%, rgba(5,12,8,0.6) 100%)',
        }}
      />

      {/* Gold dust, the runner, Pixel Otto and the yard popups */}
      <canvas
        ref={canvasRef}
        data-testid="pixel-scene-canvas"
        className="absolute inset-0 h-full w-full pixelated"
      />

      {!lowPowerMode && (
        <div
          className="absolute inset-0 pointer-events-none opacity-[0.12]"
          style={{
            backgroundImage:
              'repeating-linear-gradient(0deg, rgba(0,0,0,0.5) 0px, rgba(0,0,0,0.5) 1px, transparent 1px, transparent 3px)',
          }}
        />
      )}
    </div>
  );
}
