import { useEffect, useRef, useState } from 'react';
import { Pause, Volume2, VolumeX } from 'lucide-react';
import type { PromptItem, RarityTierId } from '../data/langleyQuestions';
import {
  getCharacterById,
  type CharacterId,
} from '../game/characters';
import {
  formatYards,
  getFieldPosition,
  metersToYards,
  QUESTIONS_PER_DIVE,
  SECONDS_PER_PROMPT,
  TIER_CONFIG,
  TIER_ORDER,
  type MatchResult,
  type RoundResult,
  type SaxillionSettings,
} from '../game/engine';
import { PixelCharacterPortrait } from './PixelCharacterPortrait';

const TIER_SYMBOLS: Record<RarityTierId, string> = {
  plankton: '●',
  too_clever: '▲',
  schooler: '■',
  rare: '◆',
  deep_cut: '★',
  saxillio: '❖',
};

interface PendingCorrection {
  rawInput: string;
  match: MatchResult;
}

interface GamePlayHudProps {
  prompts: PromptItem[];
  currentIndex: number;
  timeLeft: number;
  totalPoints: number;
  totalDepth: number;
  results: RoundResult[];
  muted: boolean;
  characterId: CharacterId;
  settings: SaxillionSettings;
  revealState: {
    result: RoundResult;
    match?: MatchResult;
  } | null;
  pendingCorrection: PendingCorrection | null;
  invalidNotice: string | null;
  missCount: number;
  clearTrigger: number;
  onSubmitAnswer: (rawInput: string) => void;
  onConfirmCorrection: () => void;
  onDismissCorrection: () => void;
  onSkipPrompt: () => void;
  onNextPrompt: () => void;
  onTogglePause: () => void;
  onToggleMute: () => void;
}

const YARD_LABELS = ['G', '10', '20', '30', '40', '50', '40', '30', '20', '10', 'G'];

/** A little football field under the prompt pips: the marker shows where the runner is on the current drive. */
function FieldTracker({ yards }: { yards: number }) {
  const pos = yards % 100;
  return (
    <div
      data-testid="field-tracker"
      aria-label={`Field position: ${getFieldPosition(yards)}`}
      className="mt-1.5 relative h-5 border border-[#1d4b34] bg-[#0b3a1e]"
    >
      <div className="absolute inset-y-0 left-0 w-[10%] bg-[#0e5a2a]/80" />
      <div className="absolute inset-y-0 right-0 w-[10%] bg-[#0e5a2a]/80" />
      {YARD_LABELS.map((l, i) => (
        <div
          key={i}
          className="absolute top-0 bottom-0 w-px bg-white/30"
          style={{ left: `${i * 10}%` }}
        >
          {i > 0 && i < 10 && (
            <span className="absolute top-0.5 left-1 font-mono-num text-[8px] text-white/60">{l}</span>
          )}
        </div>
      ))}
      <div
        className="absolute top-0 bottom-0 w-0 transition-[left] duration-[1400ms] ease-out"
        style={{ left: `${pos}%` }}
      >
        <div className="absolute -top-1 -translate-x-1/2 w-2.5 h-6 bg-[#f5c518] border border-[#07140e]" />
      </div>
    </div>
  );
}

function TimerRing({
  timeLeft,
  urgent,
}: {
  timeLeft: number;
  urgent: boolean;
}) {
  const r = 22;
  const c = 2 * Math.PI * r;
  const frac = Math.max(0, Math.min(1, timeLeft / SECONDS_PER_PROMPT));
  return (
    <div
      data-testid="hud-timer"
      className="relative w-14 h-14 shrink-0 flex items-center justify-center"
    >
      <svg viewBox="0 0 52 52" className="absolute inset-0 -rotate-90">
        <circle cx="26" cy="26" r={r} fill="rgba(4,17,11,0.85)" stroke="#1d4b34" strokeWidth="4" />
        <circle
          cx="26"
          cy="26"
          r={r}
          fill="none"
          stroke={urgent ? '#f43f5e' : '#5cd498'}
          strokeWidth="4"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - frac)}
          style={{ transition: 'stroke-dashoffset 100ms linear' }}
        />
      </svg>
      <span
        className={`relative font-mono-num text-lg font-bold ${
          urgent ? 'text-[#fb7185]' : 'text-white'
        }`}
      >
        {Math.ceil(timeLeft)}
      </span>
    </div>
  );
}

export function GamePlayHud({
  prompts,
  currentIndex,
  timeLeft,
  totalPoints,
  totalDepth,
  results,
  muted,
  characterId,
  settings,
  revealState,
  pendingCorrection,
  invalidNotice,
  missCount,
  clearTrigger,
  onSubmitAnswer,
  onConfirmCorrection,
  onDismissCorrection,
  onSkipPrompt,
  onNextPrompt,
  onTogglePause,
  onToggleMute,
}: GamePlayHudProps) {
  const [inputValue, setInputValue] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);
  const currentPrompt = prompts[currentIndex];
  const activeCharacter = getCharacterById(characterId);

  useEffect(() => {
    setInputValue('');
  }, [currentIndex]);

  useEffect(() => {
    if (!revealState && !pendingCorrection) {
      const id = window.setTimeout(() => inputRef.current?.focus(), 25);
      return () => window.clearTimeout(id);
    }
  }, [currentIndex, revealState, pendingCorrection]);

  useEffect(() => {
    if (clearTrigger > 0) setInputValue('');
  }, [clearTrigger]);

  if (!currentPrompt) return null;

  const isUrgent = timeLeft <= 5 && !revealState;
  const totalYards = metersToYards(totalDepth);
  const lastResult = revealState?.result;
  const depthBefore = lastResult ? totalDepth - lastResult.depthMeters : totalDepth;
  const tierMeta = lastResult?.tierId ? TIER_CONFIG[lastResult.tierId] : null;

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pendingCorrection) {
      onConfirmCorrection();
      return;
    }
    onSubmitAnswer(inputValue);
  };

  const panel =
    'bg-[#05140d]/80 border border-[#1d4b34] backdrop-blur-[2px]';

  return (
    <div className="relative z-10 min-h-screen w-full">
      {/* Red edge flash on every missed guess */}
      {missCount > 0 && !revealState && (
        <div
          key={missCount}
          aria-hidden="true"
          className="fixed inset-0 z-20 pointer-events-none animate-miss-flash"
        />
      )}

      {/* Top HUD: depth, prompt pips, score */}
      <header className="fixed top-0 inset-x-0 z-30 px-3 sm:px-6 pt-3 flex items-start justify-between gap-3">
        <div className="flex items-start gap-2">
          <div className={`${panel} px-3.5 py-2 min-w-[7.5rem]`}>
            <div className="font-mono-num text-[10px] tracking-[0.22em] text-[#96e3bd] uppercase">
              Yards
            </div>
            <div
              data-testid="hud-depth"
              className="font-pixel text-xl sm:text-2xl text-[#f5c518] leading-tight"
            >
              {metersToYards(totalDepth).toLocaleString()}
            </div>
          </div>
          <div className={`hidden sm:flex ${panel} px-2.5 py-2 items-center gap-2 self-stretch`}>
            <PixelCharacterPortrait characterId={characterId} size={26} diving />
            <span className="font-mono-num text-[11px] uppercase tracking-wider text-[#9cdcbc] whitespace-nowrap">
              {activeCharacter.shortName}
            </span>
          </div>
        </div>

        <div className={`${panel} px-4 py-2 text-center`}>
          <div className="flex items-center justify-center gap-1.5">
            {Array.from({ length: QUESTIONS_PER_DIVE }, (_, i) => {
              const done = results[i];
              const isNow = i === currentIndex;
              const color = done
                ? done.tierId
                  ? TIER_CONFIG[done.tierId].accentHex
                  : '#f43f5e'
                : undefined;
              return (
                <span
                  key={i}
                  className={`h-2.5 w-4 sm:w-5 border ${
                    done
                      ? 'border-transparent'
                      : isNow
                        ? 'border-[#fde047] bg-[#fde047]/30'
                        : 'border-[#266043] bg-[#05140d]'
                  }`}
                  style={color ? { backgroundColor: color } : undefined}
                />
              );
            })}
          </div>
          <div
            data-testid="hud-round"
            className="mt-1 font-mono-num text-[10px] sm:text-xs font-bold tracking-[0.2em] text-[#fde047] uppercase"
          >
            Play {currentIndex + 1} of {QUESTIONS_PER_DIVE}
          </div>
          <FieldTracker yards={totalYards} />
        </div>

        <div className="flex items-start gap-2">
          <div className={`${panel} px-3.5 py-2 min-w-[6rem] text-right`}>
            <div className="font-mono-num text-[10px] tracking-[0.22em] text-[#96e3bd] uppercase">
              Score
            </div>
            <div
              data-testid="hud-score"
              className="font-pixel text-xl sm:text-2xl text-[#fde047] leading-tight"
            >
              {totalPoints}
            </div>
          </div>
          <div className="flex flex-col gap-1.5">
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onTogglePause();
              }}
              aria-label="Pause [P]"
              title="Pause (Esc)"
              className={`${panel} w-8 h-8 flex items-center justify-center text-white hover:border-[#5cd498] cursor-pointer`}
            >
              <Pause className="w-4 h-4" />
            </button>
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleMute();
              }}
              aria-label={muted ? 'Mute [M] (currently muted)' : 'Mute [M]'}
              title="Mute (M)"
              className={`${panel} w-8 h-8 flex items-center justify-center text-white hover:border-[#5cd498] cursor-pointer`}
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </header>

      {/* Centre stage: the prompt, or the reveal */}
      <main className="min-h-screen flex items-center justify-center px-4 pt-24 pb-36">
        {!revealState ? (
          <section
            aria-live="polite"
            className="w-full max-w-xl lg:ml-[26vw] text-left bg-[#06120c]/90 border-[3px] border-[#f5c518] backdrop-blur-[2px] px-5 py-5 sm:px-7 sm:py-6 shadow-[6px_6px_0_rgba(3,10,6,0.75)]"
          >
            <div className="font-mono-num text-[11px] font-bold tracking-[0.22em] text-[#f5c518] uppercase">
              Otto asks
            </div>
            <div className="mt-1.5 flex items-center gap-2 flex-wrap">
              <span className="px-2 py-0.5 text-[11px] font-semibold bg-[#f5c518]/15 text-[#f5c518] border border-[#f5c518]/40">
                {currentPrompt.category}
              </span>
              <span
                data-testid="prompt-depth"
                className="px-2 py-0.5 text-[11px] font-mono-num text-[#c7f0dc] bg-[#0c2b1c] border border-[#266043]"
              >
                {totalYards.toLocaleString()} yds · {getFieldPosition(totalYards)}
              </span>
            </div>
            <h2
              className={`mt-3 text-xl sm:text-3xl font-bold leading-snug [text-wrap:balance] ${
                settings.colorblindMode ? 'text-white' : 'text-[#f8fcfa]'
              }`}
            >
              {currentPrompt.prompt}
            </h2>
            <p className="font-mono-num text-[11px] tracking-wider text-[#f5c518] mt-3 uppercase">
              ▼ rarer answers run farther ▼
            </p>
          </section>
        ) : (
          <section
            aria-live="polite"
            className="w-full max-w-xl lg:ml-[26vw] text-center animate-reveal-in bg-[#06120c]/90 border-[3px] border-[#f5c518] px-5 py-6 shadow-[6px_6px_0_rgba(3,10,6,0.75)]"
          >
            {lastResult?.tierId && tierMeta && revealState.match?.tier ? (
              <>
                <div
                  className="mx-auto w-20 h-20 rounded-full flex items-center justify-center text-4xl"
                  style={{
                    color: tierMeta.accentHex,
                    background: `radial-gradient(circle, ${tierMeta.accentHex}55 0%, ${tierMeta.accentHex}18 55%, transparent 72%)`,
                  }}
                >
                  {TIER_SYMBOLS[lastResult.tierId]}
                </div>
                <div className="mt-1 font-mono-num text-[11px] font-bold tracking-[0.22em] text-[#f5c518] uppercase">Otto says</div>
                <h2
                  className="mt-1 font-pixel text-2xl sm:text-4xl tracking-wide"
                  style={{
                    color: tierMeta.accentHex,
                    textShadow: `0 0 18px ${tierMeta.accentHex}88`,
                  }}
                >
                  {revealState.match.tier.label.toUpperCase()}
                </h2>
                <p className="mt-3 font-mono-num text-base sm:text-lg text-white">
                  &ldquo;{lastResult.canonicalAnswer}&rdquo;
                </p>
                <p className="mt-2 font-mono-num text-sm sm:text-base font-bold">
                  <span className="text-[#fde047]">+{lastResult.points} PTS</span>
                  <span className="text-[#64a384]"> · </span>
                  <span className="text-[#5cd498]">
                    +{metersToYards(lastResult.depthMeters)} YDS
                  </span>
                </p>
                <p
                  data-testid="reveal-depth"
                  className="mt-1 font-mono-num text-xs text-[#9cdcbc]"
                >
                  {metersToYards(depthBefore).toLocaleString()} → {totalYards.toLocaleString()} yds · {getFieldPosition(totalYards)}
                </p>
                <div
                  className="mt-4 flex items-center justify-center gap-1.5"
                  aria-label="Rarity tier ladder"
                >
                  {TIER_ORDER.map((tid) => {
                    const meta = TIER_CONFIG[tid];
                    const landed = tid === lastResult.tierId;
                    return (
                      <div
                        key={tid}
                        className={`px-1.5 py-1 border font-mono-num text-[10px] ${
                          landed
                            ? 'text-[#07140e] font-bold'
                            : 'text-[#64a384] border-[#153927] bg-[#05140d]/70'
                        }`}
                        style={
                          landed
                            ? { background: meta.accentHex, borderColor: meta.accentHex }
                            : undefined
                        }
                      >
                        {meta.points}
                      </div>
                    );
                  })}
                </div>
                <p className="mt-4 mx-auto max-w-md text-sm text-[#e2f7ec] leading-relaxed">
                  {lastResult.fact}
                </p>
              </>
            ) : (
              <>
                <h2 className="font-pixel text-2xl sm:text-3xl text-[#fda4af]">
                  {lastResult?.timedOut ? 'TIME UP' : 'SKIPPED'}
                </h2>
                <p className="mt-2 font-mono-num text-xs text-[#9cdcbc]">
                  +0 yds · still at {totalYards.toLocaleString()} yds
                </p>
                <p className="mt-4 mx-auto max-w-md text-sm text-[#e2f7ec] leading-relaxed">
                  The rarest answer was{' '}
                  <strong className="text-[#fde047]">{lastResult?.topGem.canonical}</strong>.{' '}
                  {lastResult?.topGem.fact}
                </p>
              </>
            )}
          </section>
        )}
      </main>

      {/* Bottom dock: answer bar, countdown pill, or DESCEND */}
      <div className="fixed bottom-0 inset-x-0 z-30 px-3 pb-5 sm:pb-7 flex justify-center">
        {revealState ? (
          <button
            type="button"
            autoFocus
            data-descend="true"
            onClick={onNextPrompt}
            className="w-full max-w-xl px-9 py-4 bg-[#f5c518] hover:bg-[#ffd84a] text-[#07140e] font-mono-num font-bold text-base tracking-[0.24em] uppercase border-[3px] border-[#a37d0a] shadow-[0_4px_0_#6b4e05] active:translate-y-0.5 cursor-pointer"
          >
            {currentIndex + 1 >= QUESTIONS_PER_DIVE ? 'SEE RESULTS ▼' : 'NEXT PLAY ▼'}
          </button>
        ) : (
          <div className="w-full max-w-xl lg:ml-[26vw]">
            {invalidNotice && (
              <p
                role="alert"
                key={missCount}
                className="mb-2 text-center font-mono-num text-xs sm:text-sm text-[#fda4af] animate-shake"
              >
                {invalidNotice}
              </p>
            )}

            {pendingCorrection && pendingCorrection.match.entry && (
              <div className="mb-2 p-3 bg-[#0c2e1d]/95 border-2 border-[#fde047] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="text-xs sm:text-sm text-white">
                  <span className="font-mono-num text-[10px] uppercase tracking-wider text-[#fde047] block">
                    Answer correction
                  </span>
                  Accept{' '}
                  <strong className="text-[#fde047]">
                    {pendingCorrection.match.entry.canonical}
                  </strong>
                  ?
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    autoFocus
                    onClick={onConfirmCorrection}
                    className="px-3.5 py-1.5 bg-[#5cd498] hover:bg-[#96e3bd] text-[#061b11] font-mono-num text-xs font-bold uppercase cursor-pointer"
                  >
                    Confirm
                  </button>
                  <button
                    type="button"
                    onClick={onDismissCorrection}
                    className="px-3 py-1.5 bg-[#06170f] border border-[#266043] hover:border-white text-[#cbe1d6] font-mono-num text-xs uppercase cursor-pointer"
                  >
                    Edit
                  </button>
                </div>
              </div>
            )}

            <form onSubmit={handleFormSubmit}>
              <div className="flex items-center gap-2.5">
                <TimerRing timeLeft={timeLeft} urgent={isUrgent} />
                <label htmlFor="saxillion-answer-input" className="sr-only">
                  Type one answer
                </label>
                <input
                  id="saxillion-answer-input"
                  ref={inputRef}
                  type="text"
                  autoComplete="off"
                  autoCorrect="off"
                  spellCheck={false}
                  value={inputValue}
                  onChange={(e) => setInputValue(e.target.value)}
                  placeholder="type one answer…"
                  className={`flex-1 min-w-0 px-4 py-3 text-base bg-[#04110b]/92 text-white placeholder-[#62a081] border-2 focus:outline-none focus:border-[#f5c518] transition-colors ${
                    invalidNotice ? 'border-[#f43f5e]' : 'border-[#7a6210]'
                  }`}
                />
                <button
                  type="submit"
                  className="px-5 sm:px-6 py-3 bg-[#f5c518] hover:bg-[#ffd84a] text-[#07140e] font-mono-num font-bold text-sm tracking-[0.18em] uppercase border-2 border-[#a37d0a] cursor-pointer whitespace-nowrap shrink-0"
                >
                  Submit
                </button>
              </div>
              <div className="mt-2 flex items-center justify-between gap-3 pl-[4.1rem]">
                <span className="text-[11px] font-mono-num text-[#7ec09f] truncate">
                  {currentPrompt.sourceNote}
                </span>
                <button
                  type="button"
                  onClick={onSkipPrompt}
                  className="font-mono-num text-xs text-[#9cdcbc] hover:text-[#fde047] underline underline-offset-4 cursor-pointer whitespace-nowrap shrink-0"
                >
                  Skip (0 yds)
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
