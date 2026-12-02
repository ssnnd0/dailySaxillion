import type {
  AnswerEntry,
  PromptCategory,
  PromptItem,
  RarityTierId,
} from '../data/langleyQuestions';

export type GameState = 'title' | 'playing' | 'paused' | 'gameover';
export type DiveMode = 'daily' | 'archive' | 'packs' | 'unlimited' | 'practice';

export const SETTINGS_STORAGE_KEY = 'saxillion_settings';
export const DAILY_HISTORY_STORAGE_KEY = 'saxillion_daily_history';

export interface SaxillionSettings {
  lowPowerMode: boolean;
  colorblindMode: boolean;
  answerCorrections: boolean;
  clearRejected: boolean;
  shareLink: boolean;
  cursorTrail: boolean;
}

export const DEFAULT_SETTINGS: SaxillionSettings = {
  lowPowerMode: false,
  colorblindMode: false,
  answerCorrections: true,
  clearRejected: false,
  shareLink: false,
  cursorTrail: true,
};

export function parseSettings(raw: string | null): SaxillionSettings {
  if (!raw) return { ...DEFAULT_SETTINGS };
  try {
    const parsed = JSON.parse(raw) as Partial<SaxillionSettings>;
    return {
      lowPowerMode: Boolean(parsed.lowPowerMode ?? DEFAULT_SETTINGS.lowPowerMode),
      colorblindMode: Boolean(parsed.colorblindMode ?? DEFAULT_SETTINGS.colorblindMode),
      answerCorrections: Boolean(parsed.answerCorrections ?? DEFAULT_SETTINGS.answerCorrections),
      clearRejected: Boolean(parsed.clearRejected ?? DEFAULT_SETTINGS.clearRejected),
      shareLink: Boolean(parsed.shareLink ?? DEFAULT_SETTINGS.shareLink),
      cursorTrail: Boolean(parsed.cursorTrail ?? DEFAULT_SETTINGS.cursorTrail),
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export interface TierMeta {
  id: RarityTierId;
  label: string;
  points: number;
  depthMeters: number;
  emoji: string;
  description: string;
  accentHex: string;
  badgeBgClass: string;
  badgeTextClass: string;
}

export const TIER_CONFIG: Record<RarityTierId, TierMeta> = {
  plankton: {
    id: 'plankton',
    label: 'Freshman',
    points: 10,
    depthMeters: 100,
    emoji: '⬛',
    description: 'The first answer every Saxon blurts out. Barely moves you.',
    accentHex: '#c3ccc7',
    badgeBgClass: 'bg-[#2a332f] border-[#c3ccc7]/50',
    badgeTextClass: 'text-[#eef3f0]',
  },
  too_clever: {
    id: 'too_clever',
    label: 'Sophomore',
    points: 15,
    depthMeters: 150,
    emoji: '🟦',
    description: 'Feels obscure, but half the hallway guesses it.',
    accentHex: '#60a5fa',
    badgeBgClass: 'bg-[#10315c] border-[#60a5fa]/50',
    badgeTextClass: 'text-[#dbeafe]',
  },
  schooler: {
    id: 'schooler',
    label: 'Junior',
    points: 30,
    depthMeters: 300,
    emoji: '🟪',
    description: 'Solid everyday Saxon knowledge.',
    accentHex: '#a78bfa',
    badgeBgClass: 'bg-[#33205f] border-[#a78bfa]/50',
    badgeTextClass: 'text-[#ede9fe]',
  },
  rare: {
    id: 'rare',
    label: 'Senior',
    points: 60,
    depthMeters: 600,
    emoji: '🟥',
    description: 'Uncommon recall that takes you well past the courtyard.',
    accentHex: '#f472b6',
    badgeBgClass: 'bg-[#5c1238] border-[#f472b6]/50',
    badgeTextClass: 'text-[#fce7f3]',
  },
  deep_cut: {
    id: 'deep_cut',
    label: 'Saxon',
    points: 85,
    depthMeters: 850,
    emoji: '🟩',
    description: 'True Langley lore known by dedicated Saxons.',
    accentHex: '#34d399',
    badgeBgClass: 'bg-[#064e3b] border-[#34d399]/50',
    badgeTextClass: 'text-[#d1fae5]',
  },
  saxillio: {
    id: 'saxillio',
    label: 'One in a Saxillion',
    points: 100,
    depthMeters: 1000,
    emoji: '💎',
    description: 'Maximum 100 yards in one answer. The rarest valid pull on the field.',
    accentHex: '#f5c518',
    badgeBgClass: 'bg-[#6b4e05] border-[#f5c518]/80',
    badgeTextClass: 'text-[#fff1a8]',
  },
};

export const TIER_ORDER: RarityTierId[] = [
  'plankton',
  'too_clever',
  'schooler',
  'rare',
  'deep_cut',
  'saxillio',
];

export interface DepthStratum {
  minMeters: number;
  name: string;
  scene: 'hall' | 'library' | 'stadium';
}

export const DEPTH_STRATA: DepthStratum[] = [
  { minMeters: 0, name: 'Kickoff', scene: 'hall' },
  { minMeters: 1000, name: 'First Quarter', scene: 'hall' },
  { minMeters: 2000, name: 'Second Quarter', scene: 'library' },
  { minMeters: 3000, name: 'Halftime', scene: 'library' },
  { minMeters: 4000, name: 'Third Quarter', scene: 'stadium' },
  { minMeters: 5000, name: 'Fourth Quarter', scene: 'stadium' },
  { minMeters: 6000, name: 'Two-Minute Drill', scene: 'stadium' },
  { minMeters: 7000, name: 'Overtime', scene: 'stadium' },
];

export const QUESTIONS_PER_DIVE = 7;
export const SECONDS_PER_PROMPT = 25;
export const MAX_SCORE = 700;
export const MAX_DEPTH_METERS = 7000;

export function getLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getPreviousDateKey(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const utc = Date.UTC(y || 2026, (m || 1) - 1, d || 1) - 86_400_000;
  const prev = new Date(utc);
  const year = prev.getUTCFullYear();
  const month = String(prev.getUTCMonth() + 1).padStart(2, '0');
  const day = String(prev.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getDailyNumber(dateKey: string): number {
  const [y, m, d] = dateKey.split('-').map(Number);
  const target = Date.UTC(y || 2026, (m || 1) - 1, d || 1);
  const epoch = Date.UTC(2026, 0, 1);
  return Math.max(1, Math.floor((target - epoch) / 86_400_000) + 1);
}

export function getDateKeyDaysAgo(todayKey: string, daysAgo: number): string {
  let cursor = todayKey;
  for (let i = 0; i < daysAgo; i++) {
    cursor = getPreviousDateKey(cursor);
  }
  return cursor;
}

export interface DailyHistoryEntry {
  dateKey: string;
  dailyNumber: number;
  totalDepth: number;
  totalPoints: number;
  results: RoundResult[];
}

export type DailyHistoryMap = Record<string, DailyHistoryEntry>;

export function parseDailyHistory(raw: string | null): DailyHistoryMap {
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw) as Record<string, Partial<DailyHistoryEntry>>;
    if (!parsed || typeof parsed !== 'object') return {};
    const out: DailyHistoryMap = {};
    for (const [key, val] of Object.entries(parsed)) {
      if (
        /^\d{4}-\d{2}-\d{2}$/.test(key) &&
        val &&
        typeof val.totalPoints === 'number' &&
        typeof val.totalDepth === 'number' &&
        Array.isArray(val.results)
      ) {
        out[key] = {
          dateKey: key,
          dailyNumber:
            typeof val.dailyNumber === 'number'
              ? val.dailyNumber
              : getDailyNumber(key),
          totalDepth: val.totalDepth,
          totalPoints: val.totalPoints,
          results: val.results as RoundResult[],
        };
      }
    }
    return out;
  } catch {
    return {};
  }
}

export function upsertDailyHistory(
  history: DailyHistoryMap,
  entry: DailyHistoryEntry,
): DailyHistoryMap {
  return {
    ...history,
    [entry.dateKey]: entry,
  };
}

export const DAILY_STREAK_STORAGE_KEY = 'saxillion_daily_streak';

export interface DailyStreakState {
  currentStreak: number;
  longestStreak: number;
  lastCompletedDate: string | null;
}

export interface EffectiveDailyStreak {
  streak: number;
  longestStreak: number;
  playedToday: boolean;
}

export const DEFAULT_DAILY_STREAK: DailyStreakState = {
  currentStreak: 0,
  longestStreak: 0,
  lastCompletedDate: null,
};

export function parseDailyStreak(raw: string | null): DailyStreakState {
  if (!raw) return { ...DEFAULT_DAILY_STREAK };
  try {
    const parsed = JSON.parse(raw) as Partial<DailyStreakState>;
    const currentStreak =
      typeof parsed.currentStreak === 'number' && Number.isFinite(parsed.currentStreak) && parsed.currentStreak >= 0
        ? Math.floor(parsed.currentStreak)
        : 0;
    const longestStreak =
      typeof parsed.longestStreak === 'number' && Number.isFinite(parsed.longestStreak) && parsed.longestStreak >= 0
        ? Math.floor(parsed.longestStreak)
        : 0;
    const lastCompletedDate =
      typeof parsed.lastCompletedDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(parsed.lastCompletedDate)
        ? parsed.lastCompletedDate
        : null;
    return {
      currentStreak,
      longestStreak: Math.max(longestStreak, currentStreak),
      lastCompletedDate,
    };
  } catch {
    return { ...DEFAULT_DAILY_STREAK };
  }
}

export function getEffectiveDailyStreak(
  state: DailyStreakState,
  todayKey: string,
): EffectiveDailyStreak {
  const longest = Math.max(0, state.longestStreak || 0);
  if (!state.lastCompletedDate || state.currentStreak <= 0) {
    return { streak: 0, longestStreak: longest, playedToday: false };
  }
  if (state.lastCompletedDate === todayKey) {
    return {
      streak: state.currentStreak,
      longestStreak: Math.max(longest, state.currentStreak),
      playedToday: true,
    };
  }
  if (state.lastCompletedDate === getPreviousDateKey(todayKey)) {
    return {
      streak: state.currentStreak,
      longestStreak: Math.max(longest, state.currentStreak),
      playedToday: false,
    };
  }
  return { streak: 0, longestStreak: longest, playedToday: false };
}

export function recordDailyDiveCompletion(
  state: DailyStreakState,
  todayKey: string,
): DailyStreakState {
  if (state.lastCompletedDate === todayKey) {
    const kept = Math.max(1, state.currentStreak);
    return {
      currentStreak: kept,
      longestStreak: Math.max(state.longestStreak, kept),
      lastCompletedDate: todayKey,
    };
  }
  const isConsecutive = state.lastCompletedDate === getPreviousDateKey(todayKey);
  const nextStreak = isConsecutive ? Math.max(1, state.currentStreak) + 1 : 1;
  return {
    currentStreak: nextStreak,
    longestStreak: Math.max(state.longestStreak, nextStreak),
    lastCompletedDate: todayKey,
  };
}

export function normalizeAnswer(input: string): string {
  return input
    .toLowerCase()
    .replace(/['’`.]/g, '')
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\b(mr|mrs|ms|dr|coach|the)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;

  const prev = new Array<number>(n + 1);
  const curr = new Array<number>(n + 1);
  for (let j = 0; j <= n; j++) prev[j] = j;

  for (let i = 1; i <= m; i++) {
    curr[0] = i;
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      curr[j] = Math.min(
        prev[j] + 1,
        curr[j - 1] + 1,
        prev[j - 1] + cost,
      );
    }
    for (let j = 0; j <= n; j++) prev[j] = curr[j];
  }
  return prev[n];
}

export interface MatchResult {
  matched: boolean;
  matchType?: 'exact' | 'typo';
  entry?: AnswerEntry;
  tier?: TierMeta;
  points: number;
  depthMeters: number;
  reason?: 'empty' | 'not_found';
}

export function evaluateAnswer(prompt: PromptItem, rawInput: string): MatchResult {
  const normInput = normalizeAnswer(rawInput);
  if (!normInput) {
    return { matched: false, points: 0, depthMeters: 0, reason: 'empty' };
  }

  // Pass 1: exact normalized match against canonical or aliases
  for (const entry of prompt.answers) {
    const candidates = [entry.canonical, ...entry.aliases].map(normalizeAnswer);
    if (candidates.includes(normInput)) {
      const tier = TIER_CONFIG[entry.tier];
      return {
        matched: true,
        matchType: 'exact',
        entry,
        tier,
        points: tier.points,
        depthMeters: tier.depthMeters,
      };
    }
  }

  // Pass 2: forgiving minor-typo match (distance 1 for tokens >= 5 chars, distance 2 for >= 10 chars)
  let bestEntry: AnswerEntry | undefined;
  let bestDist = Infinity;

  for (const entry of prompt.answers) {
    const candidates = [entry.canonical, ...entry.aliases]
      .map(normalizeAnswer)
      .filter((c) => c.length >= 5);

    for (const candidate of candidates) {
      const maxAllowed = candidate.length >= 10 ? 2 : 1;
      if (Math.abs(candidate.length - normInput.length) > maxAllowed) continue;
      const dist = levenshtein(normInput, candidate);
      if (dist <= maxAllowed && dist < bestDist) {
        bestDist = dist;
        bestEntry = entry;
      }
    }
  }

  if (bestEntry) {
    const tier = TIER_CONFIG[bestEntry.tier];
    return {
      matched: true,
      matchType: 'typo',
      entry: bestEntry,
      tier,
      points: tier.points,
      depthMeters: tier.depthMeters,
    };
  }

  return { matched: false, points: 0, depthMeters: 0, reason: 'not_found' };
}

function hashSeed(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function selectDivePrompts(
  bank: PromptItem[],
  options: {
    mode: DiveMode;
    category?: PromptCategory | 'All';
    dateKey?: string;
    seed?: number;
  },
): PromptItem[] {
  const filtered =
    options.category && options.category !== 'All'
      ? bank.filter((q) => q.category === options.category)
      : [...bank];

  const pool = filtered.length > 0 ? filtered : [...bank];
  const isDateSeeded = options.mode === 'daily' || options.mode === 'archive';
  const seedValue = isDateSeeded
    ? hashSeed(`saxillion-${options.dateKey ?? getLocalDateKey()}`)
    : (options.seed ?? Date.now());
  const rng = mulberry32(seedValue);

  const shuffled = [...pool];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }

  if (shuffled.length >= QUESTIONS_PER_DIVE) {
    return shuffled.slice(0, QUESTIONS_PER_DIVE);
  }

  // If filtering by a specific narrow category with < 7 prompts, top up with remaining prompts
  const result = [...shuffled];
  const usedIds = new Set(result.map((q) => q.id));
  const extras = bank.filter((q) => !usedIds.has(q.id));
  for (let i = extras.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [extras[i], extras[j]] = [extras[j], extras[i]];
  }
  while (result.length < QUESTIONS_PER_DIVE && extras.length > 0) {
    const next = extras.shift();
    if (next) result.push(next);
  }
  return result.slice(0, QUESTIONS_PER_DIVE);
}

export function getStratumForDepth(depthMeters: number): DepthStratum {
  let active = DEPTH_STRATA[0];
  for (const s of DEPTH_STRATA) {
    if (depthMeters >= s.minMeters) active = s;
  }
  return active;
}

export function getCrossedStratum(
  prevDepthMeters: number,
  nextDepthMeters: number,
): DepthStratum | null {
  if (nextDepthMeters <= prevDepthMeters) return null;
  const prev = getStratumForDepth(prevDepthMeters);
  const next = getStratumForDepth(nextDepthMeters);
  return next.minMeters > prev.minMeters ? next : null;
}

export interface ConveyorSlotTransform {
  translateYPct: number;
  opacity: number;
}

export function computeConveyorSlot(
  scrollPos: number,
  slotIndex: number,
  totalSlots = 3,
): ConveyorSlotTransform {
  const slotSpan = 100;
  const cycleLen = totalSlots * slotSpan;
  const activeSpan = 150;
  const normPos = ((scrollPos % cycleLen) + cycleLen) % cycleLen;
  const rel = ((normPos - slotIndex * slotSpan) % cycleLen + cycleLen) % cycleLen;

  if (rel > activeSpan) {
    return { translateYPct: 95, opacity: 0 };
  }

  const progress = rel / activeSpan; // 0 (bottom) -> 1 (top)
  const translateYPct = 90 - progress * 180; // +90% -> -90%
  const opacity = Math.min(0.84, Math.sin(progress * Math.PI) * 0.92);
  return { translateYPct, opacity };
}

export function getTopGemAnswer(prompt: PromptItem): AnswerEntry {
  return (
    prompt.answers.find((a) => a.tier === 'saxillio') ??
    prompt.answers[prompt.answers.length - 1]
  );
}

export interface RankSummary {
  title: string;
  stratumName: string;
  blurb: string;
}

export function computeRankTitle(totalPoints: number): RankSummary {
  const depth = totalPoints * 10;
  const stratumName = getStratumForDepth(depth).name;

  if (totalPoints >= MAX_SCORE) {
    return {
      title: 'One in a Saxillion',
      stratumName,
      blurb: 'Perfect 700-yard run! You scored on every single play.',
    };
  }
  if (totalPoints >= 580) {
    return {
      title: 'One in a Saxillion',
      stratumName,
      blurb: 'Unmatched Langley lore. You were a play away from a perfect game.',
    };
  }
  if (totalPoints >= 440) {
    return {
      title: 'Deep Cut Saxon',
      stratumName,
      blurb: 'You know the hidden coaches, AP Capstone paths, and 611 lore.',
    };
  }
  if (totalPoints >= 280) {
    return {
      title: 'Honor Roll Saxon',
      stratumName,
      blurb: 'Strong command of Langley’s faculty, clubs, and athletics.',
    };
  }
  if (totalPoints >= 140) {
    return {
      title: 'Hallway Regular',
      stratumName,
      blurb: 'You know the headlines, now dig past the obvious picks.',
    };
  }
  return {
    title: 'Freshman Orientation',
    stratumName,
    blurb: 'Every run starts at kickoff. Try another!',
  };
}

export interface RoundResult {
  promptId: string;
  category: PromptCategory;
  prompt: string;
  userAnswer: string;
  canonicalAnswer?: string;
  tierId?: RarityTierId;
  points: number;
  depthMeters: number;
  fact?: string;
  topGem: AnswerEntry;
  timedOut: boolean;
}

export function buildShareGrid(
  results: RoundResult[],
  meta: {
    mode: DiveMode;
    dateKey: string;
    totalDepth: number;
    totalPoints: number;
    shareUrl?: string;
  },
): string {
  const label =
    meta.mode === 'daily' || meta.mode === 'archive'
      ? `Saxillion #${getDailyNumber(meta.dateKey)} (${meta.dateKey})`
      : 'Saxillion Practice Run';

  const emojis = results
    .map((r) => (r.tierId ? TIER_CONFIG[r.tierId].emoji : '⬜'))
    .join('');

  const body = `${label}\nYards: ${metersToYards(meta.totalDepth).toLocaleString()} / 700 (${meta.totalPoints}/700 pts)\n${emojis}`;
  return meta.shareUrl ? `${body}\n${meta.shareUrl}` : body;
}

/** The football-field background (langley_field_world.png) loops forever: 1,120 image px wide, 8 image px per yard. */
export const FIELD_WORLD = {
  tileWidth: 1120,
  height: 270,
  pxPerYard: 8,
} as const;

/** How far to slide the looping field background (in image pixels) after a given number of yards. */
export function getFieldScrollX(yards: number): number {
  const total = Math.max(0, yards) * FIELD_WORLD.pxPerYard;
  return total % FIELD_WORLD.tileWidth;
}

/** Depth is stored in metres internally (10 per point). The game shows it as yards: 700 is a perfect run. */
export function metersToYards(meters: number): number {
  return Math.round(meters / 10);
}

export function formatYards(meters: number): string {
  return `${metersToYards(meters).toLocaleString()} yds`;
}

/** Where the runner stands on the field for a total yardage, like "Own 35" or "Opp 20". */
export function getFieldPosition(totalYards: number): string {
  const drive = Math.floor(Math.max(0, totalYards) / 100) + 1;
  const pos = Math.max(0, totalYards) % 100;
  const label = pos === 50 ? 'The 50' : pos < 50 ? pos === 0 ? 'Goal Line' : `Own ${pos}` : `Opp ${100 - pos}`;
  return `Drive ${drive} · ${label}`;
}
