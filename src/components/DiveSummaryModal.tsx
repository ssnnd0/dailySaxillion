import { useMemo, useState } from 'react';
import { Check, Copy, RotateCcw } from 'lucide-react';
import {
  getCharacterById,
  type CharacterId,
} from '../game/characters';
import {
  buildShareGrid,
  computeRankTitle,
  getDailyNumber,
  MAX_SCORE,
  TIER_CONFIG,
  type DiveMode,
  type EffectiveDailyStreak,
  type RoundResult,
  type SaxillionSettings,
  metersToYards,
} from '../game/engine';
import { LANGLEY_QUESTION_BANK, type RarityTierId } from '../data/langleyQuestions';
import { TIER_ORDER } from '../game/engine';
import { soundFX } from '../utils/sound';
import { PixelCharacterPortrait } from './PixelCharacterPortrait';

interface DiveSummaryModalProps {
  results: RoundResult[];
  mode: DiveMode;
  dateKey: string;
  totalPoints: number;
  totalDepth: number;
  bestDepth: number;
  dailyStreak: EffectiveDailyStreak;
  characterId: CharacterId;
  settings: SaxillionSettings;
  onPlayUnlimited: () => void;
  onOpenArchive: () => void;
  onReturnTitle: () => void;
}


/** Browse every possible answer for a prompt, filter by tier, and search. */
function AnswerBrowser({ promptId, youAnswer }: { promptId: string; youAnswer?: string }) {
  const [tier, setTier] = useState<RarityTierId | 'all'>('all');
  const [query, setQuery] = useState('');
  const prompt = useMemo(() => LANGLEY_QUESTION_BANK.find((p) => p.id === promptId), [promptId]);
  if (!prompt) return null;
  const counts = new Map<RarityTierId, number>();
  for (const a of prompt.answers) counts.set(a.tier, (counts.get(a.tier) ?? 0) + 1);
  const rows = [...prompt.answers]
    .filter((a) => (tier === 'all' ? true : a.tier === tier))
    .filter((a) => a.canonical.toLowerCase().includes(query.trim().toLowerCase()))
    .sort((x, y) => TIER_CONFIG[y.tier].points - TIER_CONFIG[x.tier].points);
  return (
    <div className="mt-2 pt-2 border-t border-[#1d4b34]">
      <div className="flex flex-wrap gap-1.5 mb-2">
        <button
          type="button"
          onClick={() => setTier('all')}
          className={`px-2 py-0.5 font-mono-num text-[10px] font-bold uppercase border cursor-pointer ${
            tier === 'all' ? 'bg-white text-[#07140e] border-white' : 'text-[#cbe1d6] border-[#266043]'
          }`}
        >
          All {prompt.answers.length}
        </button>
        {TIER_ORDER.filter((t2) => counts.has(t2)).map((t2) => (
          <button
            key={t2}
            type="button"
            onClick={() => setTier(t2)}
            className="px-2 py-0.5 font-mono-num text-[10px] font-bold uppercase border cursor-pointer"
            style={
              tier === t2
                ? { background: TIER_CONFIG[t2].accentHex, color: '#07140e', borderColor: TIER_CONFIG[t2].accentHex }
                : { color: TIER_CONFIG[t2].accentHex, borderColor: TIER_CONFIG[t2].accentHex }
            }
          >
            {TIER_CONFIG[t2].label} {counts.get(t2)}
          </button>
        ))}
      </div>
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search all answers…"
        className="w-full mb-2 px-3 py-1.5 text-xs bg-[#04110b] text-white placeholder-[#62a081] border border-[#7a6210] focus:outline-none focus:border-[#f5c518]"
      />
      <ul className="max-h-48 overflow-y-auto divide-y divide-[#123424]">
        {rows.map((a) => {
          const meta = TIER_CONFIG[a.tier];
          const isYou = youAnswer && a.canonical === youAnswer;
          return (
            <li key={a.canonical} className={`flex items-center justify-between gap-2 py-1.5 px-1 ${isYou ? 'bg-[#f5c518]/10' : ''}`}>
              <span className="text-xs text-white truncate">
                {a.canonical}
                {isYou && <span className="ml-1.5 text-[10px] font-mono-num font-bold text-[#f5c518]">YOU</span>}
              </span>
              <span className="flex items-center gap-2 shrink-0">
                <span className="font-mono-num text-[10px] uppercase" style={{ color: meta.accentHex }}>{meta.label}</span>
                <span className="font-mono-num text-xs font-bold text-white w-10 text-right">+{meta.points}</span>
              </span>
            </li>
          );
        })}
        {rows.length === 0 && <li className="py-2 text-xs text-[#7ec09f]">No answers match.</li>}
      </ul>
    </div>
  );
}

export function DiveSummaryModal({
  results,
  mode,
  dateKey,
  totalPoints,
  totalDepth,
  bestDepth,
  dailyStreak,
  characterId,
  settings,
  onPlayUnlimited,
  onOpenArchive,
  onReturnTitle,
}: DiveSummaryModalProps) {
  const [copied, setCopied] = useState(false);
  const [openIdx, setOpenIdx] = useState<number | null>(null);
  const rank = computeRankTitle(totalPoints);
  const activeChar = getCharacterById(characterId);
  const dailyNumber = getDailyNumber(dateKey);
  const avgPoints = results.length ? totalPoints / results.length : 0;
  const playedLike = TIER_ORDER.map((id) => TIER_CONFIG[id]).reduce((best, cur) =>
    Math.abs(cur.points - avgPoints) < Math.abs(best.points - avgPoints) ? cur : best,
  );

  const modeLabel =
    mode === 'daily'
      ? `RUN #${dailyNumber} · ${dateKey}`
      : mode === 'archive'
        ? `ARCHIVE RUN #${dailyNumber} · ${dateKey}`
        : mode === 'packs'
          ? 'THEMED PACK RUN'
          : 'UNLIMITED RUN';

  const handleCopy = async () => {
    const shareText = buildShareGrid(results, {
      mode,
      dateKey,
      totalDepth,
      totalPoints,
      shareUrl: settings.shareLink && typeof window !== 'undefined'
        ? window.location.origin
        : undefined,
    });
    try {
      await navigator.clipboard.writeText(shareText);
      soundFX.playCopy();
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="relative z-10 min-h-screen w-full flex items-center justify-center p-4 sm:p-6">
      <main className="w-full max-w-2xl bg-[#072014]/94 border-2 border-[#266043] p-5 sm:p-6 shadow-[0_0_0_1px_rgba(92,212,152,0.18),8px_8px_0_#030c08]">
        {/* Header Rank, Diver Portrait & Totals */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#1d4b34] pb-4 mb-4">
          <div className="flex items-center gap-3.5">
            <div className="w-14 h-14 bg-[#05120c] border-2 border-[#5cd498] flex items-center justify-center shrink-0">
              <PixelCharacterPortrait characterId={characterId} size={36} diving />
            </div>
            <div>
              <div className="font-mono-num text-[11px] uppercase tracking-[0.18em] text-[#96e3bd]">
                {modeLabel} · {rank.stratumName}
              </div>
              <h1 className="font-pixel text-lg sm:text-xl text-[#fde047] mt-0.5">
                {rank.title}
                {totalDepth > 0 && totalDepth >= bestDepth && (
                  <span className="ml-2 align-middle px-1.5 py-0.5 text-[10px] font-mono-num font-bold tracking-wider bg-[#fde047] text-[#07140e]">
                    NEW BEST
                  </span>
                )}
              </h1>
              <p className="text-xs sm:text-sm text-[#e2f7ec] mt-0.5">
                {rank.blurb} <span className="text-[#96e3bd]">({activeChar.shortName})</span>
              </p>
            </div>
          </div>

          <div className="grid grid-cols-4 gap-3 shrink-0 bg-[#04110b] border border-[#1d4b34] px-3.5 py-2.5">
            <div>
              <div className="font-mono-num text-[10px] uppercase tracking-wider text-[#7ec09f]">
                Yards
              </div>
              <div className="font-mono-num text-sm sm:text-base font-bold text-[#5cd498]">
                {metersToYards(totalDepth).toLocaleString()} yds
              </div>
            </div>
            <div>
              <div className="font-mono-num text-[10px] uppercase tracking-wider text-[#7ec09f]">
                Score
              </div>
              <div className="font-mono-num text-sm sm:text-base font-bold text-[#fde047]">
                {totalPoints}/{MAX_SCORE}
              </div>
            </div>
            <div>
              <div className="font-mono-num text-[10px] uppercase tracking-wider text-[#7ec09f]">
                Best
              </div>
              <div className="font-mono-num text-sm sm:text-base font-bold text-[#a7f3d0]">
                {metersToYards(bestDepth).toLocaleString()} yds
              </div>
            </div>
            <div>
              <div className="font-mono-num text-[10px] uppercase tracking-wider text-[#7ec09f]">
                Streak
              </div>
              <div className="font-mono-num text-sm sm:text-base font-bold text-[#fb923c]">
                {dailyStreak.streak}d
              </div>
            </div>
          </div>
        </div>

        {/* You played like a ... */}
        <div className="mb-4 text-center bg-[#04110b] border-2 px-4 py-4" style={{ borderColor: playedLike.accentHex }}>
          <div className="font-mono-num text-[11px] tracking-[0.22em] uppercase text-[#9cdcbc]">You played like a</div>
          <div
            data-testid="played-like"
            className="mt-1 inline-block px-4 py-1.5 font-pixel text-xl sm:text-2xl uppercase border-2"
            style={{ color: playedLike.accentHex, borderColor: playedLike.accentHex }}
          >
            {playedLike.label}
          </div>
          <div className="mt-2 font-pixel text-4xl text-white">
            {totalPoints}
            <span className="text-xl text-[#7ec09f]"> / {MAX_SCORE}</span>
          </div>
        </div>
        <div className="font-mono-num text-[11px] tracking-[0.2em] uppercase text-[#9cdcbc] mb-1.5">Every answer · tap a prompt to see them all</div>

        {/* 7-Row Dive Breakdown with You + Rarest Possible */}
        <div className="space-y-1.5 max-h-[54vh] overflow-y-auto pr-1 mb-4">
          {results.map((item, idx) => {
            const tierMeta = item.tierId ? TIER_CONFIG[item.tierId] : null;
            return (
              <div
                key={`${item.promptId}-${idx}`}
                className="px-3 py-2 bg-[#05170e] border border-[#1d4b34]"
              >
              <button
                type="button"
                aria-expanded={openIdx === idx}
                onClick={() => setOpenIdx(openIdx === idx ? null : idx)}
                className="w-full flex items-center justify-between gap-3 text-left cursor-pointer"
              >
                <div className="min-w-0 flex-1">
                  <div className="text-xs sm:text-[13px] font-semibold text-white truncate">
                    {idx + 1}. {item.prompt}
                  </div>
                  <div className="text-[11px] sm:text-xs text-[#9cdcbc] flex flex-wrap items-center gap-x-2 mt-0.5">
                    <span>
                      You:{' '}
                      <strong className={settings.colorblindMode ? 'text-[#ffffff]' : 'text-[#e2f7ec]'}>
                        {item.canonicalAnswer || (item.timedOut ? 'Timed Out' : 'Skipped')}
                      </strong>
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>
                      Rarest:{' '}
                      <strong className="text-[#fde047]">
                        {item.topGem.canonical}
                      </strong>
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {tierMeta ? (
                    <span
                      className={`px-2 py-0.5 font-mono-num text-[10px] font-bold uppercase tracking-wide border whitespace-nowrap ${tierMeta.badgeBgClass} ${tierMeta.badgeTextClass}`}
                    >
                      {tierMeta.label}
                    </span>
                  ) : (
                    <span className="px-2 py-0.5 font-mono-num text-[10px] font-bold uppercase tracking-wide bg-[#4c0519] text-[#fecdd3] border border-[#f43f5e]/50 whitespace-nowrap">
                      Miss
                    </span>
                  )}
                  <span className="font-mono-num text-xs font-bold text-white w-12 text-right">
                    +{metersToYards(item.depthMeters)} yds
                  </span>
                </div>
              </button>
              {openIdx === idx && <AnswerBrowser promptId={item.promptId} youAnswer={item.canonicalAnswer ?? undefined} />}
              </div>
            );
          })}
        </div>

        {/* Single-Row Footer Actions */}
        <div className="pt-3 border-t border-[#1d4b34] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
          <div className="font-mono-num text-[10px] text-[#7ec09f] whitespace-nowrap">
            {mode === 'daily'
              ? 'ONE DAILY RUN PER DAY'
              : 'ARCHIVE & UNLIMITED ALWAYS OPEN'}
          </div>

          <div className="flex items-center justify-end gap-2 shrink-0 flex-wrap sm:flex-nowrap">
            <button
              type="button"
              onClick={handleCopy}
              className="px-3 py-2 text-[11px] font-mono-num font-bold tracking-wider uppercase bg-[#f5c518] hover:bg-[#ffd84a] text-[#07140e] border border-[#a37d0a] flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-[#07140e]" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'COPIED' : 'COPY RESULTS'}
            </button>

            <button
              type="button"
              onClick={onOpenArchive}
              className="px-3 py-2 text-[11px] font-mono-num font-bold tracking-wider uppercase bg-[#081a11] hover:border-[#5cd498] text-[#cbe1d6] border border-[#1d4b34] cursor-pointer whitespace-nowrap"
            >
              ARCHIVE
            </button>

            <button
              type="button"
              onClick={onReturnTitle}
              className="px-3 py-2 text-[11px] font-mono-num font-bold tracking-wider uppercase bg-[#081a11] hover:border-[#5cd498] text-[#cbe1d6] border border-[#1d4b34] cursor-pointer whitespace-nowrap"
            >
              HOME
            </button>

            <button
              type="button"
              data-start="true"
              onClick={onPlayUnlimited}
              className="px-3.5 py-2 text-[11px] font-mono-num font-bold tracking-wider uppercase bg-[#0b2619] hover:bg-[#123e28] text-white border-2 border-[#5cd498] shadow-[0_0_12px_rgba(92,212,152,0.28)] flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              UNLIMITED
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
