import test from 'node:test';
import assert from 'node:assert/strict';
import { LANGLEY_QUESTION_BANK } from '../data/langleyQuestions';
import {
  buildShareGrid,
  computeConveyorSlot,
  computeRankTitle,
  DEFAULT_DAILY_STREAK,
  DEFAULT_SETTINGS,
  evaluateAnswer,
  getCrossedStratum,
  getDateKeyDaysAgo,
  getEffectiveDailyStreak,
  getPreviousDateKey,
  getStratumForDepth,
  MAX_DEPTH_METERS,
  MAX_SCORE,
  normalizeAnswer,
  parseDailyHistory,
  parseDailyStreak,
  parseSettings,
  QUESTIONS_PER_DIVE,
  recordDailyDiveCompletion,
  selectDivePrompts,
  TIER_CONFIG,
  upsertDailyHistory,
} from './engine';
import { CHARACTERS, getCharacterById } from './characters';

test('normalizeAnswer strips punctuation, titles, and extra spaces', () => {
  assert.equal(normalizeAnswer('  Dr. Scott McCormick! '), 'scott mccormick');
  assert.equal(normalizeAnswer("Mr. Earley's"), 'earleys');
  assert.equal(normalizeAnswer('M.E.T.A.'), 'meta');
});

test('evaluateAnswer scores all six rarity tiers accurately with 10m per point', () => {
  const sportsPrompt = LANGLEY_QUESTION_BANK.find((p) => p.id === 'langley-sports');
  assert.ok(sportsPrompt);

  const plankton = evaluateAnswer(sportsPrompt, 'Football');
  assert.equal(plankton.matched, true);
  assert.equal(plankton.matchType, 'exact');
  assert.equal(plankton.tier?.id, 'plankton');
  assert.equal(plankton.points, 10);
  assert.equal(plankton.depthMeters, 100);

  const tooClever = evaluateAnswer(sportsPrompt, 'lax');
  assert.equal(tooClever.matched, true);
  assert.equal(tooClever.tier?.id, 'too_clever');
  assert.equal(tooClever.points, 15);
  assert.equal(tooClever.depthMeters, 150);

  const schooler = evaluateAnswer(sportsPrompt, 'Cross Country');
  assert.equal(schooler.matched, true);
  assert.equal(schooler.tier?.id, 'schooler');
  assert.equal(schooler.points, 30);
  assert.equal(schooler.depthMeters, 300);

  const rare = evaluateAnswer(sportsPrompt, 'Field Hockey');
  assert.equal(rare.matched, true);
  assert.equal(rare.tier?.id, 'rare');
  assert.equal(rare.points, 60);
  assert.equal(rare.depthMeters, 600);

  const deepCut = evaluateAnswer(sportsPrompt, 'Crew');
  assert.equal(deepCut.matched, true);
  assert.equal(deepCut.tier?.id, 'deep_cut');
  assert.equal(deepCut.points, 85);
  assert.equal(deepCut.depthMeters, 850);

  const saxillio = evaluateAnswer(sportsPrompt, 'Flag Football');
  assert.equal(saxillio.matched, true);
  assert.equal(saxillio.tier?.id, 'saxillio');
  assert.equal(saxillio.points, 100);
  assert.equal(saxillio.depthMeters, 1000);
});

test('evaluateAnswer handles minor typos with matchType=typo and rejects blank or invalid answers', () => {
  const clubsPrompt = LANGLEY_QUESTION_BANK.find((p) => p.id === 'langley-clubs');
  assert.ok(clubsPrompt);

  const typoMatch = evaluateAnswer(clubsPrompt, 'CyberPatrot');
  assert.equal(typoMatch.matched, true);
  assert.equal(typoMatch.matchType, 'typo');
  assert.equal(typoMatch.entry?.canonical, 'CyberPatriot');

  const empty = evaluateAnswer(clubsPrompt, '   ');
  assert.equal(empty.matched, false);
  assert.equal(empty.reason, 'empty');

  const invalid = evaluateAnswer(clubsPrompt, 'Underwater Basket Weaving');
  assert.equal(invalid.matched, false);
  assert.equal(invalid.reason, 'not_found');

  const principalsPrompt = LANGLEY_QUESTION_BANK.find((p) => p.id === 'langley-principals');
  assert.ok(principalsPrompt);
  const hertzler = evaluateAnswer(principalsPrompt, 'Hertzler');
  assert.equal(hertzler.matched, true);
  assert.equal(hertzler.tier?.id, 'saxillio');
});

test('selectDivePrompts returns 7 deterministic prompts for daily and archive modes', () => {
  const a = selectDivePrompts(LANGLEY_QUESTION_BANK, {
    mode: 'daily',
    dateKey: '2026-11-24',
  });
  const b = selectDivePrompts(LANGLEY_QUESTION_BANK, {
    mode: 'archive',
    dateKey: '2026-11-24',
  });
  assert.equal(a.length, QUESTIONS_PER_DIVE);
  assert.deepEqual(
    a.map((p) => p.id),
    b.map((p) => p.id),
  );

  // Every prompt in the bank must have valid answers and tier configs
  for (const q of LANGLEY_QUESTION_BANK) {
    assert.ok(q.answers.length >= 6);
    for (const ans of q.answers) {
      assert.ok(TIER_CONFIG[ans.tier]);
    }
  }
});

test('computeRankTitle, strata, and buildShareGrid format properly for Saxillion', () => {
  assert.equal(MAX_SCORE, 700);
  assert.equal(MAX_DEPTH_METERS, 7000);
  assert.equal(getStratumForDepth(0).name, 'Kickoff');
  assert.equal(getStratumForDepth(4200).name, 'Third Quarter');
  assert.equal(getStratumForDepth(7000).name, 'Overtime');
  assert.equal(getCrossedStratum(200, 950), null);
  assert.equal(getCrossedStratum(950, 1050)?.name, 'First Quarter');
  assert.equal(getCrossedStratum(1800, 2900)?.name, 'Second Quarter');
  assert.equal(getCrossedStratum(6500, 7000)?.name, 'Overtime');

  for (let p = 0; p < 600; p += 15) {
    const slots = [0, 1, 2].map((i) => computeConveyorSlot(p, i, 3));
    const maxOpacity = Math.max(...slots.map((s) => s.opacity));
    assert.ok(maxOpacity > 0.4, `Expected visible biome at scrollPos=${p}, got ${maxOpacity}`);
  }
  const mid = computeConveyorSlot(75, 0, 3);
  assert.equal(Math.round(mid.translateYPct), 0);
  assert.ok(mid.opacity > 0.8);

  assert.equal(computeRankTitle(600).title, 'One in a Saxillion');
  assert.equal(computeRankTitle(300).title, 'Honor Roll Saxon');

  const gridWithUrl = buildShareGrid(
    [
      {
        promptId: '1',
        category: 'Athletics',
        prompt: 'p1',
        userAnswer: 'Flag Football',
        canonicalAnswer: 'Flag Football',
        tierId: 'saxillio',
        points: 100,
        depthMeters: 1000,
        topGem: LANGLEY_QUESTION_BANK[0].answers[0],
        timedOut: false,
      },
      {
        promptId: '2',
        category: 'Teachers',
        prompt: 'p2',
        userAnswer: '',
        points: 0,
        depthMeters: 0,
        topGem: LANGLEY_QUESTION_BANK[0].answers[0],
        timedOut: true,
      },
    ],
    {
      mode: 'daily',
      dateKey: '2026-11-24',
      totalDepth: 1000,
      totalPoints: 100,
      shareUrl: 'https://saxillion.app',
    },
  );
  assert.match(gridWithUrl, /Saxillion #/);
  assert.match(gridWithUrl, /Yards: 100 \/ 700/);
  assert.match(gridWithUrl, /💎⬜/);
  assert.match(gridWithUrl, /https:\/\/saxillion\.app/);
});

test('daily streak tracks consecutive days, avoids double counting same day, and resets after missed day', () => {
  assert.equal(getPreviousDateKey('2026-03-01'), '2026-02-28');
  assert.equal(getPreviousDateKey('2024-03-01'), '2024-02-29');
  assert.equal(getPreviousDateKey('2026-01-01'), '2025-12-31');
  assert.equal(getDateKeyDaysAgo('2026-11-24', 3), '2026-11-21');

  let state = { ...DEFAULT_DAILY_STREAK };
  assert.deepEqual(getEffectiveDailyStreak(state, '2026-11-24'), {
    streak: 0,
    longestStreak: 0,
    playedToday: false,
  });

  state = recordDailyDiveCompletion(state, '2026-11-24');
  assert.deepEqual(state, {
    currentStreak: 1,
    longestStreak: 1,
    lastCompletedDate: '2026-11-24',
  });
  assert.deepEqual(getEffectiveDailyStreak(state, '2026-11-24'), {
    streak: 1,
    longestStreak: 1,
    playedToday: true,
  });

  state = recordDailyDiveCompletion(state, '2026-11-24');
  assert.equal(state.currentStreak, 1);

  assert.deepEqual(getEffectiveDailyStreak(state, '2026-11-25'), {
    streak: 1,
    longestStreak: 1,
    playedToday: false,
  });

  state = recordDailyDiveCompletion(state, '2026-11-25');
  assert.deepEqual(state, {
    currentStreak: 2,
    longestStreak: 2,
    lastCompletedDate: '2026-11-25',
  });

  assert.deepEqual(getEffectiveDailyStreak(state, '2026-11-27'), {
    streak: 0,
    longestStreak: 2,
    playedToday: false,
  });

  state = recordDailyDiveCompletion(state, '2026-11-27');
  assert.deepEqual(state, {
    currentStreak: 1,
    longestStreak: 2,
    lastCompletedDate: '2026-11-27',
  });

  assert.deepEqual(parseDailyStreak('not-json'), DEFAULT_DAILY_STREAK);
  assert.deepEqual(
    parseDailyStreak('{"currentStreak":4,"longestStreak":2,"lastCompletedDate":"2026-11-24"}'),
    {
      currentStreak: 4,
      longestStreak: 4,
      lastCompletedDate: '2026-11-24',
    },
  );
});

test('settings, daily history persistence, and character roster resolve safely', () => {
  assert.deepEqual(parseSettings(null), DEFAULT_SETTINGS);
  assert.deepEqual(parseSettings('corrupt'), DEFAULT_SETTINGS);
  const parsed = parseSettings('{"lowPowerMode":true,"colorblindMode":true,"answerCorrections":false}');
  assert.equal(parsed.lowPowerMode, true);
  assert.equal(parsed.colorblindMode, true);
  assert.equal(parsed.answerCorrections, false);

  const hist = upsertDailyHistory(parseDailyHistory('bad'), {
    dateKey: '2026-11-24',
    dailyNumber: 328,
    totalDepth: 3450,
    totalPoints: 345,
    results: [],
  });
  const roundTrip = parseDailyHistory(JSON.stringify(hist));
  assert.equal(roundTrip['2026-11-24']?.totalDepth, 3450);

  assert.ok(CHARACTERS.length >= 8);
  assert.equal(getCharacterById('hertzler').name, 'Elam K. Hertzler');
  assert.equal(getCharacterById('unknown').id, 'otto');
});

test('question bank JSON is valid: unique ids, known tiers, no clashing aliases, a top answer for each prompt', async () => {
  const { LANGLEY_QUESTION_BANK, validateQuestionBank } = await import('../data/langleyQuestions');
  assert.deepEqual(validateQuestionBank(LANGLEY_QUESTION_BANK), []);
  assert.ok(LANGLEY_QUESTION_BANK.length >= 20);
});

test('field scroll loops and yard helpers format the run', async () => {
  const { getFieldScrollX, FIELD_WORLD, metersToYards, formatYards, getFieldPosition } = await import('./engine');
  assert.equal(getFieldScrollX(0), 0);
  assert.equal(getFieldScrollX(10), 10 * FIELD_WORLD.pxPerYard);
  assert.equal(getFieldScrollX(FIELD_WORLD.tileWidth / FIELD_WORLD.pxPerYard), 0);
  assert.ok(getFieldScrollX(9999) < FIELD_WORLD.tileWidth);
  assert.equal(metersToYards(450), 45);
  assert.equal(formatYards(7000), '700 yds');
  assert.equal(getFieldPosition(35), 'Drive 1 · Own 35');
  assert.equal(getFieldPosition(50), 'Drive 1 · The 50');
  assert.equal(getFieldPosition(130), 'Drive 2 · Own 30');
  assert.equal(getFieldPosition(80), 'Drive 1 · Opp 20');
});
