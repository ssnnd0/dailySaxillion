import { useEffect, useRef } from 'react';
import { drawPixelCharacter, type CharacterId } from '../game/characters';

interface PixelCharacterPortraitProps {
  characterId: CharacterId;
  size?: number;
  diving?: boolean;
  className?: string;
}

const W = 32;
const H = 48;

/** A little still portrait of a character, used in menus and speech bubbles. */
export function PixelCharacterPortrait({
  characterId,
  size = 56,
  className = '',
}: PixelCharacterPortraitProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    canvas.width = W;
    canvas.height = H;
    ctx.clearRect(0, 0, W, H);
    drawPixelCharacter(ctx, characterId, 16, 27, 0.25, 0, false, 1, { shadow: false });
  }, [characterId]);

  return (
    <canvas
      ref={canvasRef}
      width={W}
      height={H}
      style={{ width: size, height: Math.round((size * H) / W) }}
      className={`pixelated shrink-0 ${className}`}
      aria-hidden="true"
    />
  );
}
