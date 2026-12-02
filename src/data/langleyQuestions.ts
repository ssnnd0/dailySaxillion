import questionData from './questions.json';

export type RarityTierId =
  | 'plankton'
  | 'too_clever'
  | 'schooler'
  | 'rare'
  | 'deep_cut'
  | 'saxillio';

export type PromptCategory =
  | 'Teachers'
  | 'Clubs'
  | 'Courses'
  | 'Athletics'
  | 'Traditions'
  | 'Community'
  | 'School Life';

export interface AnswerEntry {
  canonical: string;
  aliases: string[];
  tier: RarityTierId;
  fact: string;
}

export interface PromptItem {
  id: string;
  category: PromptCategory;
  prompt: string;
  sourceNote: string;
  answers: AnswerEntry[];
}

export const PROMPT_CATEGORIES: PromptCategory[] = [
  'Teachers',
  'Clubs',
  'Courses',
  'Athletics',
  'Traditions',
  'Community',
  'School Life',
];

const TIER_IDS: RarityTierId[] = [
  'plankton',
  'too_clever',
  'schooler',
  'rare',
  'deep_cut',
  'saxillio',
];

/** Returns a list of problems found in a question bank. Empty means it is valid. */
export function validateQuestionBank(bank: PromptItem[]): string[] {
  const problems: string[] = [];
  const ids = new Set<string>();
  for (const q of bank) {
    if (!q.id) problems.push('A prompt is missing an id.');
    if (ids.has(q.id)) problems.push(`Duplicate prompt id: ${q.id}`);
    ids.add(q.id);
    if (!PROMPT_CATEGORIES.includes(q.category)) {
      problems.push(`${q.id}: unknown category "${q.category}"`);
    }
    if (!q.prompt?.trim()) problems.push(`${q.id}: empty prompt text`);
    if (!q.answers?.length) {
      problems.push(`${q.id}: no answers`);
      continue;
    }
    const seen = new Map<string, string>();
    for (const a of q.answers) {
      if (!TIER_IDS.includes(a.tier)) {
        problems.push(`${q.id}: "${a.canonical}" has unknown tier "${a.tier}"`);
      }
      if (!a.fact?.trim()) problems.push(`${q.id}: "${a.canonical}" has no fact`);
      for (const raw of [a.canonical, ...a.aliases]) {
        const key = raw
          .toLowerCase()
          .replace(/['’`.]/g, '')
          .replace(/&/g, ' and ')
          .replace(/[^a-z0-9\s]/g, ' ')
          .replace(/\b(mr|mrs|ms|dr|coach|the)\b/g, ' ')
          .replace(/\s+/g, ' ')
          .trim();
        const owner = seen.get(key);
        if (owner && owner !== a.canonical) {
          problems.push(`${q.id}: "${raw}" is used by both "${owner}" and "${a.canonical}"`);
        }
        seen.set(key, a.canonical);
      }
    }
    if (!q.answers.some((a) => a.tier === 'saxillio')) {
      problems.push(`${q.id}: no top-tier (saxillio) answer`);
    }
  }
  return problems;
}

/**
 * The question bank lives in questions.json so it can be edited without
 * touching code. Add a prompt there and it shows up in the game.
 */
export const LANGLEY_QUESTION_BANK: PromptItem[] = questionData as PromptItem[];
