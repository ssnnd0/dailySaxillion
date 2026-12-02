import { X } from 'lucide-react';
import { TIER_CONFIG, TIER_ORDER } from '../game/engine';

interface HowToPlayModalProps {
  onClose: () => void;
}

export function HowToPlayModal({ onClose }: HowToPlayModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="guide-modal-title"
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#04100a]/86 p-4"
    >
      <div className="w-full max-w-xl bg-[#0a2216] border-2 border-[#266043] p-5 sm:p-6 shadow-[0_0_0_1px_rgba(92,212,152,0.18),8px_8px_0_#030c08] max-h-[88vh] overflow-y-auto">
        <div className="flex items-center justify-between gap-4 border-b border-[#1d4b34] pb-3 mb-4">
          <h2 id="guide-modal-title" className="font-pixel text-base sm:text-lg text-[#fde047]">
            RARITY TIERS &amp; YARDS
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Rarity Tiers guide"
            className="w-9 h-9 flex items-center justify-center bg-[#06170f] border-2 border-[#5cd498] text-white hover:bg-[#123a26] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs sm:text-sm text-[#e2f7ec] mb-4 leading-relaxed">
          Every prompt accepts valid Langley High School answers verified against FCPS faculty directories, course catalogs, Saxon Scope archives, and VHSL championship records. Each point takes you 10 meters deeper toward the Saxon Vault at 7,000m.
        </p>

        <div className="space-y-2 mb-5">
          {TIER_ORDER.map((id) => {
            const tier = TIER_CONFIG[id];
            return (
              <div
                key={id}
                className="flex items-center justify-between gap-3 p-2.5 bg-[#06170f] border border-[#1d4b34]"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2 py-0.5 font-mono-num text-[11px] font-bold uppercase border ${tier.badgeBgClass} ${tier.badgeTextClass}`}
                    >
                      {tier.label}
                    </span>
                  </div>
                  <p className="text-xs text-[#9cdcbc] mt-1">{tier.description}</p>
                </div>
                <div className="text-right shrink-0 font-mono-num">
                  <div className="text-sm font-bold text-[#fde047]">
                    {tier.points} yds
                  </div>
                  <div className="text-[11px] text-[#96e3bd]">
                    {tier.points} pts
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onClose}
          className="w-full py-3 px-4 bg-[#0b2619] hover:bg-[#123e28] text-white font-mono-num font-bold text-xs sm:text-sm tracking-[0.2em] uppercase border-2 border-[#5cd498] cursor-pointer"
        >
          GOT IT
        </button>
      </div>
    </div>
  );
}
