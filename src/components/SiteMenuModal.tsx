import {
  ArrowDown,
  Award,
  HelpCircle,
  Infinity as InfinityIcon,
  Layers,
  RotateCcw,
  Settings,
  Users,
  X,
} from 'lucide-react';
import type { DiveMode } from '../game/engine';

interface SiteMenuModalProps {
  activeMode: DiveMode;
  dailyCompleted: boolean;
  onSelectDaily: () => void;
  onSelectUnlimited: () => void;
  onOpenArchive: () => void;
  onOpenPacks: () => void;
  onOpenWardrobe: () => void;
  onOpenSettings: () => void;
  onOpenGuide: () => void;
  onClose: () => void;
}

export function SiteMenuModal({
  activeMode,
  dailyCompleted,
  onSelectDaily,
  onSelectUnlimited,
  onOpenArchive,
  onOpenPacks,
  onOpenWardrobe,
  onOpenSettings,
  onOpenGuide,
  onClose,
}: SiteMenuModalProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="site-menu-title"
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#04100a]/86 p-4"
    >
      <div className="w-full max-w-md bg-[#0a2216] border-2 border-[#266043] p-5 sm:p-6 shadow-[0_0_0_1px_rgba(92,212,152,0.2),8px_8px_0_#030c08]">
        <div className="flex items-start justify-between gap-4 pb-3 mb-4 border-b border-[#1d4b34]">
          <div>
            <div className="text-[11px] font-mono-num uppercase tracking-[0.22em] text-[#96e3bd]">
              SAXILLION
            </div>
            <h2
              id="site-menu-title"
              className="font-pixel text-2xl text-white tracking-wider mt-0.5 drop-shadow-[2px_2px_0_#ec4899] drop-shadow-[-2px_-1px_0_#5cd498]"
            >
              MENU
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className="w-9 h-9 flex items-center justify-center bg-[#06170f] border border-[#266043] hover:border-[#5cd498] text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="text-[11px] font-mono-num uppercase tracking-[0.18em] text-[#96e3bd] mb-3">
          PLAY
        </div>

        <div className="grid grid-cols-2 gap-2.5 mb-4">
          <button
            type="button"
            onClick={onSelectDaily}
            className={`py-4 px-3 flex flex-col items-center justify-center gap-2 border transition-colors cursor-pointer ${
              activeMode === 'daily'
                ? 'bg-[#102f20] border-[#ec4899] text-[#fda4af]'
                : 'bg-[#081a11] border-[#1d4b34] text-[#cbe1d6] hover:border-[#5cd498] hover:text-white'
            }`}
          >
            <ArrowDown className="w-4 h-4" />
            <span className="font-mono-num text-xs font-bold tracking-wider uppercase">
              {dailyCompleted ? 'DAILY RESULTS' : 'DAILY RUN'}
            </span>
          </button>

          <button
            type="button"
            onClick={onSelectUnlimited}
            className={`py-4 px-3 flex flex-col items-center justify-center gap-2 border transition-colors cursor-pointer ${
              activeMode === 'unlimited'
                ? 'bg-[#102f20] border-[#5cd498] text-[#96e3bd]'
                : 'bg-[#081a11] border-[#1d4b34] text-[#cbe1d6] hover:border-[#5cd498] hover:text-white'
            }`}
          >
            <InfinityIcon className="w-4 h-4" />
            <span className="font-mono-num text-xs font-bold tracking-wider uppercase">
              UNLIMITED
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenArchive}
            className="py-4 px-3 flex flex-col items-center justify-center gap-2 border bg-[#081a11] border-[#1d4b34] text-[#cbe1d6] hover:border-[#5cd498] hover:text-white transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span className="font-mono-num text-xs font-bold tracking-wider uppercase">
              ARCHIVE
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenPacks}
            className="py-4 px-3 flex flex-col items-center justify-center gap-2 border bg-[#081a11] border-[#1d4b34] text-[#cbe1d6] hover:border-[#5cd498] hover:text-white transition-colors cursor-pointer"
          >
            <Layers className="w-4 h-4" />
            <span className="font-mono-num text-xs font-bold tracking-wider uppercase">
              THEMED PACKS
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenWardrobe}
            className="py-4 px-3 flex flex-col items-center justify-center gap-2 border bg-[#081a11] border-[#1d4b34] text-[#fde047] hover:border-[#fde047] transition-colors cursor-pointer"
          >
            <Users className="w-4 h-4" />
            <span className="font-mono-num text-xs font-bold tracking-wider uppercase">
              PRINCIPALS &amp; OTTO
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="py-4 px-3 flex flex-col items-center justify-center gap-2 border bg-[#081a11] border-[#1d4b34] text-[#cbe1d6] hover:border-[#5cd498] hover:text-white transition-colors cursor-pointer"
          >
            <Settings className="w-4 h-4" />
            <span className="font-mono-num text-xs font-bold tracking-wider uppercase">
              SETTINGS
            </span>
          </button>
        </div>

        <button
          type="button"
          onClick={onOpenGuide}
          className="w-full py-3.5 px-4 flex items-center justify-center gap-2 border bg-[#081a11] border-[#1d4b34] text-[#cbe1d6] hover:border-[#5cd498] hover:text-white transition-colors cursor-pointer mb-4"
        >
          <HelpCircle className="w-4 h-4" />
          <span className="font-mono-num text-xs font-bold tracking-wider uppercase">
            RARITY TIERS &amp; SCORING
          </span>
        </button>

        <div className="pt-3 border-t border-[#18402c] flex items-center justify-between text-[11px] font-mono-num text-[#6aac8b]">
          <span className="flex items-center gap-1.5">
            <Award className="w-3.5 h-3.5 text-[#fde047]" />
            Langley High School · Est. 1965
          </span>
          <span>one in a saxillion.</span>
        </div>
      </div>
    </div>
  );
}
