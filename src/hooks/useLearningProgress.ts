import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AVATAR_ACCESSORIES,
  BADGE_DEFINITIONS,
  createEmptyDailyProgress,
  DAILY_QUESTS,
  getTodayDateStr,
} from '../data/gamification';
import {
  createFreshProgress,
  normalizeProgressObject,
  syncAccountProgress,
} from '../services/accountService';
import {
  AccountSession,
  AvatarAccessory,
  BadgeDefinition,
  DailyProgress,
  LeaderboardEntry,
  QuizSessionResult,
  SyncStatus,
  UserProgress,
} from '../types/learning';

function getYesterdayDateStr(): string {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function normalizeDailyProgress(daily?: Partial<DailyProgress>): DailyProgress {
  const today = getTodayDateStr();
  if (!daily || daily.date !== today) {
    return createEmptyDailyProgress(today);
  }
  return {
    ...createEmptyDailyProgress(today),
    ...daily,
    claimedQuestIds: Array.isArray(daily.claimedQuestIds)
      ? daily.claimedQuestIds
      : [],
  };
}

function computeUnlockedBadges(
  next: UserProgress,
  perfectQuizJustHappened = false
): string[] {
  const owned = new Set(next.unlockedBadgeIds);

  if (next.masteredWordIds.length >= 5) owned.add('first-word');
  if (next.masteredWordIds.length >= 20) owned.add('word-explorer');
  if (next.masteredWordIds.length >= 40) owned.add('vocab-champion');
  if (next.practicedPhonicsIds.length >= 10) owned.add('phonics-fan');
  if (next.practicedSpeakingIds.length >= 5) owned.add('speaking-star');
  if (next.completedStoryIds.length >= 2) owned.add('story-lover');
  if (next.quizzesCompleted >= 3) owned.add('quiz-starter');
  if (perfectQuizJustHappened) owned.add('perfect-score');
  if (next.stars >= 50) owned.add('star-collector');
  if (next.streakDays >= 3) owned.add('streak-3');

  return Array.from(owned);
}

function applyDailyActivity(prev: UserProgress): Partial<UserProgress> {
  const today = getTodayDateStr();
  if (prev.lastActiveDate === today) {
    return {};
  }
  const yesterday = getYesterdayDateStr();
  const nextStreak =
    prev.lastActiveDate === yesterday ? Math.max(1, prev.streakDays + 1) : 1;
  const activeDates = Array.from(new Set([...prev.activeDates, today])).slice(-60);
  return {
    lastActiveDate: today,
    streakDays: nextStreak,
    activeDates,
  };
}

export function useLearningProgress(
  session: AccountSession,
  initialProgress: UserProgress,
  onLeaderboardUpdate?: (entries: LeaderboardEntry[]) => void,
  onDisplayNameUpdate?: (newName: string) => void
) {
  const [progress, setProgress] = useState<UserProgress>(() =>
    normalizeProgressObject(initialProgress, session.displayName)
  );
  const [newlyUnlockedBadges, setNewlyUnlockedBadges] = useState<BadgeDefinition[]>([]);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('synced');

  const prevUnlockedRef = useRef<string[]>(progress.unlockedBadgeIds);
  const isFirstMountRef = useRef(true);
  const progressRef = useRef(progress);
  progressRef.current = progress;

  useEffect(() => {
    const prevSet = new Set(prevUnlockedRef.current);
    const freshIds = progress.unlockedBadgeIds.filter((id) => !prevSet.has(id));
    prevUnlockedRef.current = progress.unlockedBadgeIds;

    if (freshIds.length > 0) {
      const defs = BADGE_DEFINITIONS.filter((b) => freshIds.includes(b.id));
      setNewlyUnlockedBadges((curr) => {
        const existing = new Set(curr.map((b) => b.id));
        const unique = defs.filter((d) => !existing.has(d.id));
        return unique.length > 0 ? [...curr, ...unique] : curr;
      });
    }
  }, [progress.unlockedBadgeIds]);

  const flushSync = useCallback(
    async (targetProgress = progressRef.current) => {
      setSyncStatus('syncing');
      const res = await syncAccountProgress(session, targetProgress);
      if (res.ok) {
        setSyncStatus('synced');
        if (res.leaderboard.length > 0) {
          onLeaderboardUpdate?.(res.leaderboard);
        }
      } else {
        setSyncStatus('error');
      }
      return res;
    },
    [session, onLeaderboardUpdate]
  );

  // Auto-sync debounced whenever progress mutates after initial mount
  useEffect(() => {
    if (isFirstMountRef.current) {
      isFirstMountRef.current = false;
      return;
    }
    setSyncStatus('syncing');
    const timer = window.setTimeout(() => {
      flushSync(progress);
    }, 650);
    return () => window.clearTimeout(timer);
  }, [progress, flushSync]);

  const updateWithBadgeCheck = useCallback(
    (
      updater: (prev: UserProgress) => UserProgress,
      perfectQuizJustHappened = false
    ) => {
      setProgress((prev) => {
        const normalizedPrev: UserProgress = {
          ...prev,
          dailyProgress: normalizeDailyProgress(prev.dailyProgress),
        };
        const updated = updater(normalizedPrev);
        const badgeIds = computeUnlockedBadges(updated, perfectQuizJustHappened);
        return {
          ...updated,
          unlockedBadgeIds: badgeIds,
        };
      });
    },
    []
  );

  const setChildName = useCallback(
    (name: string) => {
      const trimmed = name.trim().slice(0, 24) || session.displayName;
      setProgress((prev) => ({ ...prev, childName: trimmed }));
      onDisplayNameUpdate?.(trimmed);
    },
    [session.displayName, onDisplayNameUpdate]
  );

  const toggleSpeechRate = useCallback(() => {
    setProgress((prev) => ({
      ...prev,
      speechRate: prev.speechRate < 0.8 ? 0.9 : 0.68,
    }));
  }, []);

  const toggleSfx = useCallback(() => {
    setProgress((prev) => ({ ...prev, sfxEnabled: !prev.sfxEnabled }));
  }, []);

  const markWordMastered = useCallback(
    (wordId: string): boolean => {
      const wasNew = !progress.masteredWordIds.includes(wordId);
      updateWithBadgeCheck((prev) => {
        const already = prev.masteredWordIds.includes(wordId);
        const streakPatch = applyDailyActivity(prev);
        if (already) {
          return { ...prev, ...streakPatch };
        }
        return {
          ...prev,
          ...streakPatch,
          masteredWordIds: [...prev.masteredWordIds, wordId],
          stars: prev.stars + 5,
          coins: prev.coins + 5,
          xp: prev.xp + 15,
          dailyProgress: {
            ...prev.dailyProgress,
            wordsMasteredToday: prev.dailyProgress.wordsMasteredToday + 1,
          },
        };
      });
      return wasNew;
    },
    [progress.masteredWordIds, updateWithBadgeCheck]
  );

  const unmarkWordMastered = useCallback((wordId: string) => {
    setProgress((prev) => ({
      ...prev,
      masteredWordIds: prev.masteredWordIds.filter((id) => id !== wordId),
    }));
  }, []);

  const markPhonicsPracticed = useCallback(
    (phonicsId: string) => {
      updateWithBadgeCheck((prev) => {
        const streakPatch = applyDailyActivity(prev);
        const already = prev.practicedPhonicsIds.includes(phonicsId);
        const dailyUpdate = {
          ...prev.dailyProgress,
          phonicsOrSpeakingToday: prev.dailyProgress.phonicsOrSpeakingToday + 1,
        };
        if (already) {
          return { ...prev, ...streakPatch, dailyProgress: dailyUpdate };
        }
        return {
          ...prev,
          ...streakPatch,
          practicedPhonicsIds: [...prev.practicedPhonicsIds, phonicsId],
          stars: prev.stars + 2,
          coins: prev.coins + 2,
          xp: prev.xp + 5,
          dailyProgress: dailyUpdate,
        };
      });
    },
    [updateWithBadgeCheck]
  );

  const markSpeakingPracticed = useCallback(
    (itemId: string): boolean => {
      const wasNew = !progress.practicedSpeakingIds.includes(itemId);
      updateWithBadgeCheck((prev) => {
        const streakPatch = applyDailyActivity(prev);
        const already = prev.practicedSpeakingIds.includes(itemId);
        const dailyUpdate = {
          ...prev.dailyProgress,
          phonicsOrSpeakingToday: prev.dailyProgress.phonicsOrSpeakingToday + 1,
        };
        if (already) {
          return {
            ...prev,
            ...streakPatch,
            xp: prev.xp + 3,
            dailyProgress: dailyUpdate,
          };
        }
        return {
          ...prev,
          ...streakPatch,
          practicedSpeakingIds: [...prev.practicedSpeakingIds, itemId],
          stars: prev.stars + 4,
          coins: prev.coins + 4,
          xp: prev.xp + 12,
          dailyProgress: dailyUpdate,
        };
      });
      return wasNew;
    },
    [progress.practicedSpeakingIds, updateWithBadgeCheck]
  );

  const markStoryCompleted = useCallback(
    (storyId: string, correctAnswers: number) => {
      updateWithBadgeCheck((prev) => {
        const streakPatch = applyDailyActivity(prev);
        const already = prev.completedStoryIds.includes(storyId);
        const bonusStars = 8 + correctAnswers * 2;
        const bonusCoins = 10 + correctAnswers * 3;
        return {
          ...prev,
          ...streakPatch,
          completedStoryIds: already
            ? prev.completedStoryIds
            : [...prev.completedStoryIds, storyId],
          stars: prev.stars + bonusStars,
          coins: prev.coins + bonusCoins,
          xp: prev.xp + 25 + correctAnswers * 5,
          dailyProgress: {
            ...prev.dailyProgress,
            storiesToday: prev.dailyProgress.storiesToday + 1,
          },
        };
      });
    },
    [updateWithBadgeCheck]
  );

  const recordQuizResult = useCallback(
    (result: QuizSessionResult) => {
      const isPerfect = result.total > 0 && result.score === result.total;
      updateWithBadgeCheck((prev) => {
        const streakPatch = applyDailyActivity(prev);
        const prevBest = prev.unitBestStars[result.unitId] ?? 0;
        const nextBest = Math.max(prevBest, result.starsEarned);
        const xpGain = result.score * 10 + result.starsEarned * 8;
        return {
          ...prev,
          ...streakPatch,
          stars: prev.stars + result.starsEarned * 3,
          coins: prev.coins + result.coinsEarned,
          xp: prev.xp + xpGain,
          quizzesCompleted: prev.quizzesCompleted + 1,
          totalQuestionsAnswered: prev.totalQuestionsAnswered + result.total,
          totalCorrectAnswers: prev.totalCorrectAnswers + result.score,
          unitBestStars: {
            ...prev.unitBestStars,
            [result.unitId]: nextBest,
          },
          recentSessions: [result, ...prev.recentSessions].slice(0, 12),
          dailyProgress: {
            ...prev.dailyProgress,
            quizzesToday: prev.dailyProgress.quizzesToday + 1,
          },
        };
      }, isPerfect);
    },
    [updateWithBadgeCheck]
  );

  const claimDailyQuest = useCallback(
    (questId: string): boolean => {
      const quest = DAILY_QUESTS.find((q) => q.id === questId);
      if (!quest) return false;
      const daily = normalizeDailyProgress(progress.dailyProgress);
      if (daily.claimedQuestIds.includes(questId)) return false;

      const currentMetric =
        quest.metric === 'words'
          ? daily.wordsMasteredToday
          : quest.metric === 'speakOrPhonics'
          ? daily.phonicsOrSpeakingToday
          : daily.quizzesToday + daily.storiesToday;

      if (currentMetric < quest.target) return false;

      updateWithBadgeCheck((prev) => {
        if (prev.dailyProgress.claimedQuestIds.includes(questId)) return prev;
        return {
          ...prev,
          stars: prev.stars + quest.rewardStars,
          coins: prev.coins + quest.rewardCoins,
          xp: prev.xp + quest.rewardXp,
          dailyProgress: {
            ...prev.dailyProgress,
            claimedQuestIds: [...prev.dailyProgress.claimedQuestIds, questId],
          },
        };
      });
      return true;
    },
    [progress.dailyProgress, updateWithBadgeCheck]
  );

  const unlockOrToggleAccessory = useCallback(
    (accessory: AvatarAccessory): { ok: boolean; reason?: string } => {
      const isUnlocked = progress.unlockedAccessoryIds.includes(accessory.id);
      if (!isUnlocked && progress.coins < accessory.costCoins) {
        return {
          ok: false,
          reason: `Koin belum cukup (butuh ${accessory.costCoins} koin). Yuk main kuis atau selesaikan misi harian!`,
        };
      }

      setProgress((prev) => {
        const owned = prev.unlockedAccessoryIds.includes(accessory.id);
        const currentlyEquipped =
          prev.equippedAccessories[accessory.slot] === accessory.id;

        if (!owned) {
          if (prev.coins < accessory.costCoins) return prev;
          return {
            ...prev,
            coins: prev.coins - accessory.costCoins,
            unlockedAccessoryIds: [...prev.unlockedAccessoryIds, accessory.id],
            equippedAccessories: {
              ...prev.equippedAccessories,
              [accessory.slot]: accessory.id,
            },
          };
        }

        return {
          ...prev,
          equippedAccessories: {
            ...prev.equippedAccessories,
            [accessory.slot]: currentlyEquipped ? null : accessory.id,
          },
        };
      });

      return { ok: true };
    },
    [progress.coins, progress.unlockedAccessoryIds]
  );

  const dismissNewBadge = useCallback((badgeId: string) => {
    setNewlyUnlockedBadges((prev) => prev.filter((b) => b.id !== badgeId));
  }, []);

  const resetProgress = useCallback(() => {
    prevUnlockedRef.current = [];
    const fresh = createFreshProgress(session.displayName);
    setProgress(fresh);
    setNewlyUnlockedBadges([]);
  }, [session.displayName]);

  const importProgressJson = useCallback(
    (rawJson: string): { ok: boolean; error?: string } => {
      try {
        const parsed = JSON.parse(rawJson) as Partial<UserProgress>;
        if (!parsed || typeof parsed !== 'object' || !('stars' in parsed)) {
          return {
            ok: false,
            error: 'Format file cadangan tidak valid.',
          };
        }
        const clean = normalizeProgressObject(parsed, session.displayName);
        prevUnlockedRef.current = clean.unlockedBadgeIds;
        setProgress(clean);
        setNewlyUnlockedBadges([]);
        return { ok: true };
      } catch {
        return {
          ok: false,
          error:
            'Gagal membaca file JSON. Pastikan memilih file cadangan Bintang English.',
        };
      }
    },
    [session.displayName]
  );

  const getAccessoryEmoji = useCallback(
    (slot: keyof UserProgress['equippedAccessories']) => {
      const id = progress.equippedAccessories[slot];
      if (!id) return null;
      return AVATAR_ACCESSORIES.find((a) => a.id === id)?.emoji ?? null;
    },
    [progress.equippedAccessories]
  );

  return {
    progress: {
      ...progress,
      dailyProgress: normalizeDailyProgress(progress.dailyProgress),
    },
    syncStatus,
    newlyUnlockedBadges,
    flushSync,
    setChildName,
    toggleSpeechRate,
    toggleSfx,
    markWordMastered,
    unmarkWordMastered,
    markPhonicsPracticed,
    markSpeakingPracticed,
    markStoryCompleted,
    recordQuizResult,
    claimDailyQuest,
    unlockOrToggleAccessory,
    dismissNewBadge,
    resetProgress,
    importProgressJson,
    getAccessoryEmoji,
  };
}
