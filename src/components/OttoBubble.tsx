import { useEffect, useState, type ReactNode } from 'react';
import { PixelCharacterPortrait } from './PixelCharacterPortrait';

interface OttoBubbleProps {
  label?: string;
  /** If set, the text types out one character at a time. */
  typewriter?: string;
  children?: ReactNode;
  showPortrait?: boolean;
  className?: string;
}

/** Otto's gold-bordered speech box, the way he talks to you on the title screen and between prompts. */
export function OttoBubble({
  label = 'OTTO THE SAXON',
  typewriter,
  children,
  showPortrait = true,
  className = '',
}: OttoBubbleProps) {
  const [shown, setShown] = useState(typewriter ? 0 : typewriter);

  useEffect(() => {
    if (!typewriter) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      setShown(typewriter.length);
      return;
    }
    setShown(0);
    let i = 0;
    const id = window.setInterval(() => {
      i += 1;
      setShown(i);
      if (i >= typewriter.length) window.clearInterval(id);
    }, 22);
    return () => window.clearInterval(id);
  }, [typewriter]);

  return (
    <div className={`flex items-start gap-3 text-left ${className}`}>
      {showPortrait && (
        <div className="shrink-0 w-16 h-16 bg-[#07140e]/90 border-2 border-[#f5c518] flex items-center justify-center">
          <PixelCharacterPortrait characterId="otto" size={44} />
        </div>
      )}
      <div className="relative flex-1 min-w-0 bg-[#06120c]/92 border-[3px] border-[#f5c518] px-4 py-3 shadow-[4px_4px_0_rgba(3,10,6,0.75)]">
        {showPortrait && (
          <span
            aria-hidden="true"
            className="absolute -left-[11px] top-5 w-0 h-0 border-y-[7px] border-y-transparent border-r-[9px] border-r-[#f5c518]"
          />
        )}
        <div className="font-mono-num text-[10px] sm:text-[11px] font-bold tracking-[0.2em] text-[#f5c518] uppercase">
          {label}
        </div>
        <div className="mt-1 text-sm sm:text-base text-white leading-snug">
          {typewriter !== undefined ? (
            <>
              <span>{typewriter.slice(0, shown as number)}</span>
              <span className="opacity-0">{typewriter.slice(shown as number)}</span>
            </>
          ) : (
            children
          )}
        </div>
      </div>
    </div>
  );
}
