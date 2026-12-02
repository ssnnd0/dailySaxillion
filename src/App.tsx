import { useCallback, useEffect, useRef, useState } from 'react';
import {
  LANGLEY_QUESTION_BANK,
  type PromptCategory,
  type PromptItem,
} from './data/langleyQuestions';
import {
  CHARACTER_STORAGE_KEY,
  getCharacterById,
  type CharacterId,
} from './game/characters';
import {
  DAILY_HISTORY_STORAGE_KEY,
  DAILY_STREAK_STORAGE_KEY,
  evaluateAnswer,
  getCrossedStratum,
  getDailyNumber,
  getEffectiveDailyStreak,
  getLocalDateKey,
  getTopGemAnswer,
  parseDailyHistory,
  parseDailyStreak,
  parseSettings,
  QUESTIONS_PER_DIVE,
  recordDailyDiveCompletion,
  SECONDS_PER_PROMPT,
  selectDivePrompts,
  SETTINGS_STORAGE_KEY,
  upsertDailyHistory,
  type DailyHistoryMap,
  type DailyStreakState,
  type DiveMode,
  type GameState,
  type MatchResult,
  type RoundResult,
  type SaxillionSettings,
} from './game/engine';
import { ArchiveAndPacksModal } from './components/ArchiveAndPacksModal';
import { DiveSummaryModal } from './components/DiveSummaryModal';
import { CursorTrail } from './components/CursorTrail';
import { GamePlayHud } from './components/GamePlayHud';
import { HowToPlayModal } from './components/HowToPlayModal';
import { PauseModal } from './components/PauseModal';
import { PixelSceneCanvas } from './components/PixelSceneCanvas';
import { SettingsModal } from './components/SettingsModal';
import { SiteMenuModal } from './components/SiteMenuModal';
import { TitleScreen } from './components/TitleScreen';
import { WardrobeModal } from './components/WardrobeModal';
import { soundFX } from './utils/sound';

const BEST_DEPTH_KEY = 'saxillion_best_depth_m';
const LEGACY_BEST_DEPTH_KEY = 'saxillio_best_depth_m';

export default function App() {
  const [todayKey] = useState(() => getLocalDateKey());
  const [activeDateKey, setActiveDateKey] = useState(() => getLocalDateKey());
  const [gameState, setGameState] = useState<GameState>('title');
  const [mode, setMode] = useState<DiveMode>('daily');
  const [muted, setMuted] = useState(false);

  // Overlay modals
  const [menuOpen, setMenuOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [wardrobeOpen, setWardrobeOpen] = useState(false);
  const [guideOpen, setGuideOpen] = useState(false);
  const [archiveTab, setArchiveTab] = useState<'archive' | 'packs' | null>(null);

  // Persisted settings, character, best depth, streak & daily history
  const [settings, setSettings] = useState<SaxillionSettings>(() => {
    try {
      return parseSettings(localStorage.getItem(SETTINGS_STORAGE_KEY));
    } catch {
      return parseSettings(null);
    }
  });

  const [characterId, setCharacterId] = useState<CharacterId>(() => {
    try {
      return getCharacterById(localStorage.getItem(CHARACTER_STORAGE_KEY)).id;
    } catch {
      return 'otto';
    }
  });

  const [bestDepth, setBestDepth] = useState<number>(() => {
    try {
      const saved =
        localStorage.getItem(BEST_DEPTH_KEY) ??
        localStorage.getItem(LEGACY_BEST_DEPTH_KEY);
      return saved ? Number(saved) || 0 : 0;
    } catch {
      return 0;
    }
  });

  const [dailyStreakState, setDailyStreakState] = useState<DailyStreakState>(() => {
    try {
      return parseDailyStreak(localStorage.getItem(DAILY_STREAK_STORAGE_KEY));
    } catch {
      return parseDailyStreak(null);
    }
  });

  const [dailyHistory, setDailyHistory] = useState<DailyHistoryMap>(() => {
    try {
      return parseDailyHistory(localStorage.getItem(DAILY_HISTORY_STORAGE_KEY));
    } catch {
      return {};
    }
  });

  const effectiveStreak = getEffectiveDailyStreak(dailyStreakState, todayKey);
  const todayEntry = dailyHistory[todayKey];

  // Active gameplay run state
  const [prompts, setPrompts] = useState<PromptItem[]>(() =>
    selectDivePrompts(LANGLEY_QUESTION_BANK, { mode: 'daily', dateKey: todayKey }),
  );
  const [currentIndex, setCurrentIndex] = useState(0);
  const [timeLeft, setTimeLeft] = useState(SECONDS_PER_PROMPT);
  const [missCount, setMissCount] = useState(0);
  const [results, setResults] = useState<RoundResult[]>([]);
  const [totalPoints, setTotalPoints] = useState(0);
  const [totalDepth, setTotalDepth] = useState(0);
  const [divingPulse, setDivingPulse] = useState(0);
  const [invalidNotice, setInvalidNotice] = useState<string | null>(null);
  const [clearTrigger, setClearTrigger] = useState(0);
  const [pendingCorrection, setPendingCorrection] = useState<{
    rawInput: string;
    match: MatchResult;
  } | null>(null);
  const [revealState, setRevealState] = useState<{
    result: RoundResult;
    match?: MatchResult;
  } | null>(null);

  const lastUrgentBeepRef = useRef<number>(99);

  useEffect(() => {
    document.body.dataset.state = gameState;
  }, [gameState]);

  const closeAllOverlays = useCallback(() => {
    setMenuOpen(false);
    setSettingsOpen(false);
    setWardrobeOpen(false);
    setGuideOpen(false);
    setArchiveTab(null);
  }, []);

  const hasAnyModalOpen =
    menuOpen || settingsOpen || wardrobeOpen || guideOpen || archiveTab !== null;

  const startDive = useCallback(
    (options?: {
      mode?: DiveMode;
      category?: PromptCategory | 'All';
      archiveDateKey?: string;
    }) => {
      const nextMode = options?.mode ?? 'daily';
      const targetDateKey = options?.archiveDateKey ?? todayKey;

      // Daily Run is one run per day — if already finished today, open saved summary instead
      if (nextMode === 'daily' && dailyHistory[todayKey]) {
        const saved = dailyHistory[todayKey];
        setMode('daily');
        setActiveDateKey(todayKey);
        setResults(saved.results);
        setTotalPoints(saved.totalPoints);
        setTotalDepth(saved.totalDepth);
        closeAllOverlays();
        setGameState('gameover');
        soundFX.playModalOpen();
        return;
      }

      const chosen = selectDivePrompts(LANGLEY_QUESTION_BANK, {
        mode: nextMode,
        category: options?.category ?? 'All',
        dateKey: targetDateKey,
        seed: Date.now() + Math.floor(Math.random() * 10000),
      });

      if (document.activeElement instanceof HTMLElement) {
        document.activeElement.blur();
      }

      setMode(nextMode);
      setActiveDateKey(targetDateKey);
      setPrompts(chosen);
      setCurrentIndex(0);
      setTimeLeft(SECONDS_PER_PROMPT);
      setMissCount(0);
      setResults([]);
      setTotalPoints(0);
      setTotalDepth(0);
      setRevealState(null);
      setPendingCorrection(null);
      setInvalidNotice(null);
      closeAllOverlays();
      lastUrgentBeepRef.current = 99;
      setGameState('playing');
      soundFX.playStart();
    },
    [closeAllOverlays, dailyHistory, todayKey],
  );

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      startDive({ mode: 'unlimited' });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggleMute = useCallback(() => {
    setMuted((prev) => {
      const next = !prev;
      soundFX.setMuted(next);
      if (!next) {
        soundFX.playToggle(true);
      }
      return next;
    });
  }, []);

  const handleToggleSetting = useCallback((key: keyof SaxillionSettings) => {
    setSettings((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      soundFX.playToggle(next[key]);
      try {
        localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore storage errors
      }
      return next;
    });
  }, []);

  const handleSelectCharacter = useCallback((id: CharacterId) => {
    setCharacterId(id);
    soundFX.playToggle(true);
    try {
      localStorage.setItem(CHARACTER_STORAGE_KEY, id);
    } catch {
      // ignore storage errors
    }
    setWardrobeOpen(false);
  }, []);

  const recordOutcome = useCallback(
    (outcome: RoundResult, match?: MatchResult) => {
      const prevDepth = totalDepth;
      const nextDepth = prevDepth + outcome.depthMeters;
      const crossed = getCrossedStratum(prevDepth, nextDepth);
      const brokeBest = bestDepth > 0 && prevDepth <= bestDepth && nextDepth > bestDepth;

      setResults((prev) => [...prev, outcome]);
      setTotalPoints((prev) => prev + outcome.points);
      setTotalDepth(nextDepth);
      if (nextDepth > bestDepth) {
        setBestDepth(nextDepth);
        try {
          localStorage.setItem(BEST_DEPTH_KEY, String(nextDepth));
        } catch {
          // ignore storage errors
        }
      }
      if (outcome.depthMeters > 0) {
        setDivingPulse((p) => p + 1);
      }
      if (crossed) {
        soundFX.playMilestone(crossed.minMeters);
      }
      if (brokeBest) {
        soundFX.playBestDepth();
      }
      setInvalidNotice(null);
      setPendingCorrection(null);
      setRevealState({ result: outcome, match });
    },
    [bestDepth, totalDepth],
  );

  const commitMatchedAnswer = useCallback(
    (prompt: PromptItem, rawInput: string, match: MatchResult) => {
      if (!match.entry || !match.tier) return;
      soundFX.playTierReveal(match.tier.id);
      recordOutcome(
        {
          promptId: prompt.id,
          category: prompt.category,
          prompt: prompt.prompt,
          userAnswer: rawInput.trim(),
          canonicalAnswer: match.entry.canonical,
          tierId: match.tier.id,
          points: match.points,
          depthMeters: match.depthMeters,
          fact: match.entry.fact,
          topGem: getTopGemAnswer(prompt),
          timedOut: false,
        },
        match,
      );
    },
    [recordOutcome],
  );

  const handleTimeoutOrSkip = useCallback(
    (timedOut: boolean) => {
      const prompt = prompts[currentIndex];
      if (!prompt || revealState) return;
      if (timedOut) {
        soundFX.playTimeout();
      } else {
        soundFX.playSkip();
      }
      recordOutcome({
        promptId: prompt.id,
        category: prompt.category,
        prompt: prompt.prompt,
        userAnswer: '',
        points: 0,
        depthMeters: 0,
        topGem: getTopGemAnswer(prompt),
        timedOut,
      });
    },
    [currentIndex, prompts, recordOutcome, revealState],
  );

  const handleSubmitAnswer = useCallback(
    (rawInput: string) => {
      const prompt = prompts[currentIndex];
      if (!prompt || revealState) return;

      const match = evaluateAnswer(prompt, rawInput);
      if (!match.matched || !match.entry || !match.tier) {
        soundFX.playInvalid();
        setMissCount((c) => c + 1);
        setInvalidNotice(
          match.reason === 'empty'
            ? 'Type an answer first.'
            : `"${rawInput.trim()}" not in vault — try another pull!`,
        );
        if (settings.clearRejected && match.reason === 'not_found') {
          setClearTrigger((c) => c + 1);
        }
        return;
      }

      if (settings.answerCorrections && match.matchType === 'typo') {
        soundFX.playClick();
        setInvalidNotice(null);
        setPendingCorrection({ rawInput: rawInput.trim(), match });
        return;
      }

      commitMatchedAnswer(prompt, rawInput, match);
    },
    [
      commitMatchedAnswer,
      currentIndex,
      prompts,
      revealState,
      settings.answerCorrections,
      settings.clearRejected,
    ],
  );

  const handleConfirmCorrection = useCallback(() => {
    const prompt = prompts[currentIndex];
    if (!prompt || !pendingCorrection) return;
    commitMatchedAnswer(prompt, pendingCorrection.rawInput, pendingCorrection.match);
  }, [commitMatchedAnswer, currentIndex, pendingCorrection, prompts]);

  const handleNextPrompt = useCallback(() => {
    if (currentIndex + 1 >= QUESTIONS_PER_DIVE || currentIndex + 1 >= prompts.length) {
      soundFX.playComplete();

      if (mode === 'daily') {
        setDailyStreakState((prev) => {
          const next = recordDailyDiveCompletion(prev, todayKey);
          try {
            localStorage.setItem(DAILY_STREAK_STORAGE_KEY, JSON.stringify(next));
          } catch {
            // ignore storage errors
          }
          return next;
        });
      }

      if (mode === 'daily' || mode === 'archive') {
        setDailyHistory((prev) => {
          const next = upsertDailyHistory(prev, {
            dateKey: activeDateKey,
            dailyNumber: getDailyNumber(activeDateKey),
            totalDepth,
            totalPoints,
            results,
          });
          try {
            localStorage.setItem(DAILY_HISTORY_STORAGE_KEY, JSON.stringify(next));
          } catch {
            // ignore storage errors
          }
          return next;
        });
      }

      setRevealState(null);
      setGameState('gameover');
      return;
    }

    soundFX.playNextPrompt();
    setCurrentIndex((prev) => prev + 1);
    setTimeLeft(SECONDS_PER_PROMPT);
    setMissCount(0);
    setRevealState(null);
    setPendingCorrection(null);
    setInvalidNotice(null);
    lastUrgentBeepRef.current = 99;
  }, [activeDateKey, currentIndex, mode, prompts.length, results, todayKey, totalDepth, totalPoints]);

  // 25-second countdown loop while playing (frozen during reveal & pause). It starts the moment the prompt appears.
  useEffect(() => {
    if (gameState !== 'playing' || revealState) return;

    const interval = window.setInterval(() => {
      setTimeLeft((prev) => {
        const next = Math.max(0, prev - 0.1);
        const ceilSec = Math.ceil(next);
        if (ceilSec <= 5 && ceilSec >= 1 && ceilSec < lastUrgentBeepRef.current) {
          lastUrgentBeepRef.current = ceilSec;
          soundFX.playTickUrgent();
        }
        return next;
      });
    }, 100);

    return () => window.clearInterval(interval);
  }, [gameState, revealState]);

  useEffect(() => {
    if (gameState === 'playing' && !revealState && timeLeft <= 0) {
      handleTimeoutOrSkip(true);
    }
  }, [gameState, handleTimeoutOrSkip, revealState, timeLeft]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isTyping =
        target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA';

      if (hasAnyModalOpen) {
        if (e.key === 'Escape') {
          e.preventDefault();
          soundFX.playModalClose();
          closeAllOverlays();
        }
        return;
      }

      if (gameState === 'title') {
        if (e.key === 'Enter' && target?.tagName !== 'BUTTON') {
          e.preventDefault();
          startDive({ mode: 'daily' });
        } else if (e.key.toLowerCase() === 'm') {
          toggleMute();
        }
        return;
      }

      if (gameState === 'playing') {
        if (e.key === 'Escape') {
          e.preventDefault();
          soundFX.playPause();
          setGameState('paused');
        } else if (!isTyping && e.key.toLowerCase() === 'p') {
          e.preventDefault();
          soundFX.playPause();
          setGameState('paused');
        } else if (!isTyping && e.key.toLowerCase() === 'm') {
          e.preventDefault();
          toggleMute();
        }
        return;
      }

      if (gameState === 'paused') {
        if (e.key === 'Escape' || e.key.toLowerCase() === 'p') {
          e.preventDefault();
          soundFX.playResume();
          setGameState('playing');
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [closeAllOverlays, gameState, hasAnyModalOpen, startDive, toggleMute]);

  return (
    <div className="relative min-h-screen w-full overflow-x-hidden">
      <CursorTrail enabled={settings.cursorTrail && !settings.lowPowerMode} />
      <PixelSceneCanvas
        depthMeters={totalDepth}
        lastGainMeters={results[results.length - 1]?.depthMeters ?? 0}
        divingPulse={divingPulse}
        paused={gameState === 'paused'}
        isTitle={gameState === 'title'}
        characterId={characterId}
        lowPowerMode={settings.lowPowerMode}
      />

      {gameState === 'title' && (
        <TitleScreen
          dateKey={todayKey}
          muted={muted}
          dailyStreak={effectiveStreak}
          bestDepth={bestDepth}
          selectedCharacterId={characterId}
          todayEntry={todayEntry}
          onToggleMute={toggleMute}
          onOpenMenu={() => {
            soundFX.playModalOpen();
            setMenuOpen(true);
          }}
          onOpenSettings={() => {
            soundFX.playModalOpen();
            setSettingsOpen(true);
          }}
          onOpenWardrobe={() => {
            soundFX.playModalOpen();
            setWardrobeOpen(true);
          }}
          onOpenArchive={() => {
            soundFX.playModalOpen();
            setArchiveTab('archive');
          }}
          onOpenPacks={() => {
            soundFX.playModalOpen();
            setArchiveTab('packs');
          }}
          onOpenGuide={() => {
            soundFX.playModalOpen();
            setGuideOpen(true);
          }}
          onStartDaily={() => startDive({ mode: 'daily' })}
          onViewTodayResults={() => startDive({ mode: 'daily' })}
          onStartUnlimited={() => startDive({ mode: 'unlimited' })}
        />
      )}

      {(gameState === 'playing' || gameState === 'paused') && (
        <GamePlayHud
          prompts={prompts}
          currentIndex={currentIndex}
          timeLeft={timeLeft}
          totalPoints={totalPoints}
          totalDepth={totalDepth}
          results={results}
          muted={muted}
          characterId={characterId}
          settings={settings}
          revealState={revealState}
          pendingCorrection={pendingCorrection}
          invalidNotice={invalidNotice}
          missCount={missCount}
          clearTrigger={clearTrigger}
          onSubmitAnswer={handleSubmitAnswer}
          onConfirmCorrection={handleConfirmCorrection}
          onDismissCorrection={() => {
            soundFX.playClick();
            setPendingCorrection(null);
          }}
          onSkipPrompt={() => handleTimeoutOrSkip(false)}
          onNextPrompt={handleNextPrompt}
          onTogglePause={() =>
            setGameState((prev) => {
              if (prev === 'paused') {
                soundFX.playResume();
                return 'playing';
              }
              soundFX.playPause();
              return 'paused';
            })
          }
          onToggleMute={toggleMute}
        />
      )}

      {gameState === 'paused' && (
        <PauseModal
          onResume={() => {
            soundFX.playResume();
            setGameState('playing');
          }}
          onRestart={() =>
            startDive({
              mode: mode === 'daily' && todayEntry ? 'unlimited' : mode,
              archiveDateKey: mode === 'archive' ? activeDateKey : undefined,
            })
          }
          onQuitToTitle={() => {
            soundFX.playClick();
            setRevealState(null);
            setGameState('title');
          }}
        />
      )}

      {gameState === 'gameover' && (
        <DiveSummaryModal
          results={results}
          mode={mode}
          dateKey={activeDateKey}
          totalPoints={totalPoints}
          totalDepth={totalDepth}
          bestDepth={bestDepth}
          dailyStreak={effectiveStreak}
          characterId={characterId}
          settings={settings}
          onPlayUnlimited={() => startDive({ mode: 'unlimited' })}
          onOpenArchive={() => {
            soundFX.playModalOpen();
            setArchiveTab('archive');
          }}
          onReturnTitle={() => {
            soundFX.playClick();
            setGameState('title');
          }}
        />
      )}

      {menuOpen && (
        <SiteMenuModal
          activeMode={mode}
          dailyCompleted={Boolean(todayEntry)}
          onSelectDaily={() => startDive({ mode: 'daily' })}
          onSelectUnlimited={() => startDive({ mode: 'unlimited' })}
          onOpenArchive={() => {
            setMenuOpen(false);
            setArchiveTab('archive');
          }}
          onOpenPacks={() => {
            setMenuOpen(false);
            setArchiveTab('packs');
          }}
          onOpenWardrobe={() => {
            setMenuOpen(false);
            setWardrobeOpen(true);
          }}
          onOpenSettings={() => {
            setMenuOpen(false);
            setSettingsOpen(true);
          }}
          onOpenGuide={() => {
            setMenuOpen(false);
            setGuideOpen(true);
          }}
          onClose={() => {
            soundFX.playModalClose();
            setMenuOpen(false);
          }}
        />
      )}

      {settingsOpen && (
        <SettingsModal
          settings={settings}
          onToggleSetting={handleToggleSetting}
          onClose={() => {
            soundFX.playModalClose();
            setSettingsOpen(false);
          }}
        />
      )}

      {wardrobeOpen && (
        <WardrobeModal
          selectedId={characterId}
          onSelect={handleSelectCharacter}
          onClose={() => {
            soundFX.playModalClose();
            setWardrobeOpen(false);
          }}
        />
      )}

      {archiveTab && (
        <ArchiveAndPacksModal
          tab={archiveTab}
          todayKey={todayKey}
          history={dailyHistory}
          onSwitchTab={(t) => {
            soundFX.playClick();
            setArchiveTab(t);
          }}
          onStartArchive={(dKey) =>
            startDive({ mode: 'archive', archiveDateKey: dKey })
          }
          onStartPack={(cat) => startDive({ mode: 'packs', category: cat })}
          onClose={() => {
            soundFX.playModalClose();
            setArchiveTab(null);
          }}
        />
      )}

      {guideOpen && (
        <HowToPlayModal
          onClose={() => {
            soundFX.playModalClose();
            setGuideOpen(false);
          }}
        />
      )}
    </div>
  );
}
