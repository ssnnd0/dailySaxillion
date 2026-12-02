import { useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Infinity as InfinityIcon,
  Layers,
  Menu,
  RotateCcw,
  Settings,
  Shirt,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  getCharacterById,
  type CharacterId,
} from '../game/characters';
import {
  getDailyNumber,
  TIER_CONFIG,
  TIER_ORDER,
  type DailyHistoryEntry,
  type EffectiveDailyStreak,
  metersToYards,
} from '../game/engine';
import { soundFX } from '../utils/sound';
import { PixelCharacterPortrait } from './PixelCharacterPortrait';
import { SaxillioEmblem } from './SaxillioEmblem';
import { OttoBubble } from './OttoBubble';
import { PixelCrowd } from './PixelCrowd';

interface TitleScreenProps {
  dateKey: string;
  muted: boolean;
  dailyStreak: EffectiveDailyStreak;
  bestDepth: number;
  selectedCharacterId: CharacterId;
  todayEntry?: DailyHistoryEntry;
  onToggleMute: () => void;
  onOpenMenu: () => void;
  onOpenSettings: () => void;
  onOpenWardrobe: () => void;
  onOpenArchive: () => void;
  onOpenPacks: () => void;
  onOpenGuide: () => void;
  onStartDaily: () => void;
  onViewTodayResults: () => void;
  onStartUnlimited: () => void;
}

export function TitleScreen({
  dateKey,
  muted,
  dailyStreak,
  bestDepth,
  selectedCharacterId,
  todayEntry,
  onToggleMute,
  onOpenMenu,
  onOpenSettings,
  onOpenWardrobe,
  onOpenArchive,
  onOpenPacks,
  onOpenGuide,
  onStartDaily,
  onViewTodayResults,
  onStartUnlimited,
}: TitleScreenProps) {
  const [howToOpen, setHowToOpen] = useState(false);
  const [quipOpen, setQuipOpen] = useState(false);

  const dailyNumber = getDailyNumber(dateKey);
  const activeCharacter = getCharacterById(selectedCharacterId);
  const streakText = `${dailyStreak.streak} ${dailyStreak.streak === 1 ? 'DAY' : 'DAYS'}`;

  return (
    <div className="relative z-10 min-h-screen w-full flex flex-col justify-between p-3.5 sm:p-6">
      {/* Top Perimeter Controls: Hamburger Menu left, Stacked Icon Bar right */}
      <header className="relative z-10 w-full flex items-start justify-between gap-4">
        <button
          type="button"
          onClick={onOpenMenu}
          aria-label="Open menu"
          className="w-10 h-10 flex items-center justify-center bg-[#0a2417]/88 border border-[#266043] hover:border-[#5cd498] text-[#cbe1d6] hover:text-white transition-colors cursor-pointer shadow-[2px_2px_0_rgba(4,14,9,0.9)]"
        >
          <Menu className="w-4 h-4" />
        </button>

        <div className="flex flex-col gap-1.5">
          <button
            type="button"
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            aria-label={muted ? 'Unmute sound effects' : 'Mute sound effects'}
            title="Sound (M)"
            className="w-10 h-10 flex items-center justify-center bg-[#0a2417]/88 border border-[#266043] hover:border-[#5cd498] text-[#cbe1d6] hover:text-white transition-colors cursor-pointer shadow-[2px_2px_0_rgba(4,14,9,0.9)]"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Open settings"
            title="Settings"
            className="w-10 h-10 flex items-center justify-center bg-[#0a2417]/88 border border-[#266043] hover:border-[#5cd498] text-[#cbe1d6] hover:text-white transition-colors cursor-pointer shadow-[2px_2px_0_rgba(4,14,9,0.9)]"
          >
            <Settings className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onOpenWardrobe}
            aria-label="Open Otto and Past Principals wardrobe"
            title="Principals & Otto"
            className="w-10 h-10 flex items-center justify-center bg-[#0a2417]/88 border border-[#fde047]/60 hover:border-[#fde047] text-[#fde047] transition-colors cursor-pointer shadow-[2px_2px_0_rgba(4,14,9,0.9)]"
          >
            <Shirt className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Center Stage: Upper Horizon Title Lockup + Lower Action Stack */}
      <main className="relative z-10 w-full max-w-xl mx-auto my-auto flex flex-col items-center text-center pt-2 pb-4">
        {/* Sky Title Lockup */}
        <div className="flex items-center justify-center gap-3 mb-2">
          <SaxillioEmblem
            size={48}
            className="shrink-0 drop-shadow-[0_3px_0_rgba(4,16,10,0.85)]"
          />
          <h1 className="font-pixel text-4xl sm:text-[3.35rem] leading-none tracking-[0.06em] text-white drop-shadow-[3px_3px_0_#ec4899] drop-shadow-[-2px_-1px_0_#5cd498]">
            SAXILLION
          </h1>
        </div>

        <div className="font-mono-num text-xs sm:text-sm font-bold tracking-[0.28em] text-[#96e3bd] uppercase drop-shadow-[0_2px_3px_rgba(4,14,9,0.95)]">
          THE CLASS OF &rsquo;27 GAME
        </div>
        <OttoBubble
          className="mt-3 w-full max-w-lg"
          typewriter="Welcome to Saxillion! 7 prompts, 25 seconds each. The rarer your answer, the farther you run. Hail Saxons!"
        />

        {/* Class-year rarity ladder */}
        <div
          aria-label="Rarity ladder"
          className="mt-3 grid grid-cols-3 sm:grid-cols-6 gap-1.5 w-full max-w-lg"
        >
          {TIER_ORDER.map((tid) => {
            const meta = TIER_CONFIG[tid];
            return (
              <div
                key={tid}
                className="px-1.5 py-1.5 bg-[#06120c]/90 border-2 text-center"
                style={{ borderColor: meta.accentHex }}
              >
                <div className="font-mono-num text-[9px] font-bold uppercase leading-tight" style={{ color: meta.accentHex }}>
                  {meta.label}
                </div>
                <div className="font-mono-num text-[11px] text-white mt-0.5">{meta.points} yds</div>
              </div>
            );
          })}
        </div>

        {/* Clean Telemetry Line (Streak & Best Depth) */}
        <div
          data-testid="daily-streak"
          className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 font-mono-num text-xs text-[#c7f0dc] drop-shadow-[0_2px_3px_rgba(4,14,9,0.95)]"
        >
          <span>
            STREAK:{' '}
            <strong className="text-[#fde047]">{streakText}</strong>
            {dailyStreak.playedToday ? ' · CLEARED TODAY' : ''}
          </span>
          <span aria-hidden="true" className="text-[#5cd498]/60">·</span>
          <span>
            BEST:{' '}
            <strong className="text-[#96e3bd]">
              {bestDepth > 0 ? `${metersToYards(bestDepth).toLocaleString()} yds` : '0 yds'}
            </strong>
          </span>
          {dailyStreak.longestStreak > 0 && (
            <>
              <span aria-hidden="true" className="text-[#5cd498]/60">·</span>
              <span>
                RECORD: <strong className="text-white">{dailyStreak.longestStreak}D</strong>
              </span>
            </>
          )}
        </div>

        {/* Character Showcase & Past Principal Picker */}
        <div className="mt-6 w-full max-w-md flex items-center justify-between gap-3 px-3.5 py-2.5 bg-[#072014]/82 border border-[#266043]">
          <button
            type="button"
            onClick={() => {
              soundFX.playClick();
              setQuipOpen((prev) => !prev);
            }}
            className="flex items-center gap-3 text-left min-w-0 flex-1 cursor-pointer group"
          >
            <div className="w-11 h-11 bg-[#05160e] border border-[#266043] group-hover:border-[#5cd498] flex items-center justify-center shrink-0">
              <PixelCharacterPortrait characterId={activeCharacter.id} size={30} />
            </div>
            <div className="min-w-0">
              <div className="text-[10px] font-mono-num uppercase tracking-widest text-[#96e3bd]">
                ACTIVE SAXON · {activeCharacter.era}
              </div>
              <div className="font-pixel text-xs sm:text-sm text-[#fde047] truncate">
                {activeCharacter.name}
              </div>
              {quipOpen && (
                <div className="text-[11px] font-mono-num text-[#e6f8ef] mt-0.5">
                  &ldquo;{activeCharacter.quip}&rdquo;
                </div>
              )}
            </div>
          </button>

          <button
            type="button"
            onClick={onOpenWardrobe}
            className="px-3 py-2 text-[11px] font-mono-num font-bold uppercase tracking-wider bg-[#0d3320] hover:bg-[#154b30] text-[#96e3bd] border border-[#5cd498]/70 shrink-0 cursor-pointer whitespace-nowrap"
          >
            SWAP SAXON
          </button>
        </div>

        {/* Inline Expanding HOW TO PLAY (matching Krillion home accordion) */}
        <div className="w-full max-w-md mt-4 text-left">
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => {
                soundFX.playToggle(!howToOpen);
                setHowToOpen((prev) => !prev);
              }}
              aria-expanded={howToOpen}
              className="flex items-center gap-1.5 font-mono-num text-xs font-bold tracking-[0.18em] text-[#9cdcbc] hover:text-white uppercase cursor-pointer"
            >
              {howToOpen ? (
                <ChevronDown className="w-3.5 h-3.5 text-[#5cd498]" />
              ) : (
                <ChevronRight className="w-3.5 h-3.5 text-[#5cd498]" />
              )}
              <span>HOW TO PLAY</span>
            </button>

            <button
              type="button"
              onClick={onOpenGuide}
              className="font-mono-num text-[11px] text-[#96e3bd] hover:text-[#fde047] underline underline-offset-4 tracking-wider uppercase cursor-pointer"
            >
              Rarity Tiers
            </button>
          </div>

          {howToOpen && (
            <div className="mt-2.5 p-3.5 bg-[#072014]/90 border border-[#266043] font-mono-num text-[11px] sm:text-xs leading-relaxed text-[#e2f7ec] space-y-1.5">
              <p>25 SECONDS TO NAME ONE LANGLEY THING.</p>
              <p>RARE ANSWERS SCORE BIG. OBVIOUS ONES BARELY MOVE YOU.</p>
              <p>THE PICK THAT FEELS CLEVER? HALF THE HALLWAY GUESSED IT TOO.</p>
              <p>EVERY POINT IS ONE YARD. 700 YARDS IS A PERFECT RUN.</p>
              <p className="text-[#fde047]">ONE DAILY RUN PER DAY. USE ARCHIVE OR UNLIMITED FOR MORE.</p>
            </div>
          )}
        </div>

        {/* Primary Krillion Glowing CTA */}
        <div className="w-full max-w-md mt-4 space-y-2.5">
          {todayEntry ? (
            <div className="space-y-2">
              <button
                type="button"
                data-start="true"
                onClick={onViewTodayResults}
                className="w-full py-4 px-6 bg-[#0b2619] hover:bg-[#103824] text-white font-mono-num font-bold text-sm sm:text-base tracking-[0.22em] border-2 border-[#5cd498] shadow-[0_0_20px_rgba(92,212,152,0.28),0_4px_0_#04100a] transition-all cursor-pointer uppercase"
              >
                ▼ VIEW RUN #{dailyNumber} RESULTS ({metersToYards(todayEntry.totalDepth).toLocaleString()} YDS) ▼
              </button>
              <button
                type="button"
                onClick={onStartUnlimited}
                className="w-full py-2.5 px-4 bg-[#0a2417]/90 hover:border-[#fde047] text-[#fde047] font-mono-num text-xs font-bold tracking-[0.18em] border border-[#266043] cursor-pointer uppercase"
              >
                PLAY UNLIMITED RUN INSTEAD ∞
              </button>
            </div>
          ) : (
            <button
              type="button"
              data-start="true"
              onClick={onStartDaily}
              className="w-full py-4 px-6 bg-[#0b2619] hover:bg-[#123e28] active:translate-y-0.5 text-white font-mono-num font-bold text-sm sm:text-base tracking-[0.24em] border-2 border-[#5cd498] shadow-[0_0_22px_rgba(92,212,152,0.34),0_4px_0_#04100a] transition-all cursor-pointer uppercase focus-visible:outline-2 focus-visible:outline-[#fde047]"
            >
              ▶ KICK OFF ◀
            </button>
          )}
        </div>
      </main>

      {/* Krillion-Matched Footer Bar */}
      <footer className="relative z-10 max-w-xl w-full mx-auto flex flex-wrap items-center justify-between gap-3 pt-2 pb-24 sm:pb-24">
        <div className="font-mono-num text-xs tracking-[0.16em] text-[#7ec09f] uppercase">
          Day #{dailyNumber} · Perfect score is 700 yds
        </div>

        <nav aria-label="Additional modes" className="flex items-center gap-2">
          <button
            type="button"
            onClick={onOpenArchive}
            className="px-3 py-2 bg-[#0a2417]/90 border border-[#266043] hover:border-[#5cd498] text-[#cbe1d6] hover:text-white font-mono-num text-[11px] font-bold tracking-wider uppercase flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <span>ARCHIVE</span>
            <RotateCcw className="w-3 h-3" />
          </button>

          <button
            type="button"
            onClick={onOpenPacks}
            className="px-3 py-2 bg-[#0a2417]/90 border border-[#266043] hover:border-[#fde047] text-[#cbe1d6] hover:text-[#fde047] font-mono-num text-[11px] font-bold tracking-wider uppercase flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <Layers className="w-3 h-3" />
            <span>THEMED PACKS</span>
          </button>

          <button
            type="button"
            onClick={onStartUnlimited}
            className="px-3 py-2 bg-[#0a2417]/90 border border-[#266043] hover:border-[#5cd498] text-[#cbe1d6] hover:text-white font-mono-num text-[11px] font-bold tracking-wider uppercase flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
          >
            <span>UNLIMITED</span>
            <InfinityIcon className="w-3.5 h-3.5" />
          </button>
        </nav>
      </footer>
      <div className="fixed inset-x-0 bottom-0 z-0">
        <PixelCrowd height={64} />
      </div>
    </div>
  );
}
