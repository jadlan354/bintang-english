import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  BookOpenText,
  CheckCircle2,
  Gamepad2,
  Gift,
  GraduationCap,
  Mic,
  Sparkles,
  SpellCheck,
  Star,
  Target,
  Trophy,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { UNITS } from '../data/curriculum';
import { DAILY_QUESTS, getLevelInfo } from '../data/gamification';
import {
  AccountSession,
  DifficultyLevel,
  LeaderboardEntry,
  LearningMode,
  UserProgress,
} from '../types/learning';
import { OwlMascot } from './OwlMascot';
import { SpeakButton } from './SpeakButton';
import { playCelebrationSfx, playTapSfx } from '../utils/sfx';

interface HomeViewProps {
  session: AccountSession;
  progress: UserProgress;
  leaderboard: LeaderboardEntry[];
  onNavigate: (mode: LearningMode) => void;
  onSelectUnit: (unitId: string) => void;
  onStartUnitQuiz: (unitId: string) => void;
  onClaimQuest: (questId: string) => boolean;
}

const LEVEL_TABS: { key: 'all' | DifficultyLevel; label: string }[] = [
  { key: 'all', label: 'Semua Topik' },
  { key: 'starter', label: '🌱 Pemula (Kelas 1–2)' },
  { key: 'explorer', label: '🧭 Penjelajah (Kelas 3–4)' },
  { key: 'champion', label: '🏆 Juara (Kelas 5–6)' },
];

export const HomeView: React.FC<HomeViewProps> = ({
  session,
  progress,
  leaderboard,
  onNavigate,
  onSelectUnit,
  onStartUnitQuiz,
  onClaimQuest,
}) => {
  const [levelFilter, setLevelFilter] = useState<'all' | DifficultyLevel>('all');

  const allWords = useMemo(() => UNITS.flatMap((u) => u.words), []);
  const totalWords = allWords.length;
  const levelInfo = getLevelInfo(progress.xp);

  const myRank = useMemo(() => {
    const map = new Map<string, { xp: number; stars: number }>();
    for (const entry of leaderboard) {
      map.set(entry.username, { xp: entry.xp, stars: entry.stars });
    }
    map.set(session.username, { xp: progress.xp, stars: progress.stars });
    const sorted = Array.from(map.entries()).sort((a, b) =>
      b[1].xp !== a[1].xp ? b[1].xp - a[1].xp : b[1].stars - a[1].stars
    );
    return {
      rank: sorted.findIndex(([u]) => u === session.username) + 1,
      total: sorted.length,
    };
  }, [leaderboard, session.username, progress.xp, progress.stars]);

  const wordOfTheDay = useMemo(() => {
    const dayIndex = Math.floor(Date.now() / 86_400_000) % allWords.length;
    return allWords[dayIndex];
  }, [allWords]);

  const filteredUnits = useMemo(() => {
    if (levelFilter === 'all') return UNITS;
    return UNITS.filter((u) => u.level === levelFilter);
  }, [levelFilter]);

  const getQuestMetric = (metric: (typeof DAILY_QUESTS)[number]['metric']) => {
    if (metric === 'words') return progress.dailyProgress.wordsMasteredToday;
    if (metric === 'speakOrPhonics') {
      return progress.dailyProgress.phonicsOrSpeakingToday;
    }
    return (
      progress.dailyProgress.quizzesToday + progress.dailyProgress.storiesToday
    );
  };

  return (
    <div className="space-y-7 animate-pop-in">
      {/* Hero Banner */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2 bg-gradient-to-br from-indigo-600 via-indigo-600 to-sky-500 text-white rounded-[2rem] p-6 sm:p-8 shadow-lg flex flex-col sm:flex-row items-center gap-6 relative overflow-hidden">
          <div className="absolute -right-8 -top-8 w-40 h-40 rounded-full bg-white/10 pointer-events-none" />
          <div className="absolute -left-10 -bottom-10 w-36 h-36 rounded-full bg-white/10 pointer-events-none" />

          <div className="shrink-0 bg-white/15 backdrop-blur rounded-3xl p-3 border border-white/20">
            <OwlMascot
              equipped={progress.equippedAccessories}
              mood="excited"
              size="lg"
            />
          </div>

          <div className="text-center sm:text-left space-y-3 z-10">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/20 text-xs sm:text-sm font-bold">
                <span>{levelInfo.current.badgeEmoji}</span>
                <span>
                  Level {levelInfo.current.level}: {levelInfo.current.titleId}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  playTapSfx(progress.sfxEnabled);
                  onNavigate('progress');
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-400 hover:bg-amber-300 text-amber-950 text-xs font-bold cursor-pointer"
              >
                <Trophy className="w-3.5 h-3.5" />
                Peringkat #{myRank.rank} / {myRank.total} Akun
              </button>
            </div>

            <h1 className="text-3xl sm:text-4xl font-bold leading-tight">
              Halo, {progress.childName}! {session.avatarEmoji}
            </h1>
            <p className="text-indigo-100 text-sm sm:text-base max-w-lg">
              Ayo kumpulkan Bintang bersama Bibi si Burung Hantu! Kamu sudah menguasai{' '}
              <strong className="text-amber-300">
                {progress.masteredWordIds.length} dari {totalWords} kata
              </strong>
              .
            </p>

            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  playTapSfx(progress.sfxEnabled);
                  const nextUnit =
                    UNITS.find((u) =>
                      u.words.some((w) => !progress.masteredWordIds.includes(w.id))
                    ) ?? UNITS[0];
                  onSelectUnit(nextUnit.id);
                }}
                className="btn-chunky inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-amber-400 hover:bg-amber-300 text-amber-950 font-bold border-b-4 border-amber-600 cursor-pointer"
              >
                <BookOpen className="w-5 h-5" />
                Lanjut Belajar Kata
              </button>

              <button
                type="button"
                onClick={() => {
                  playTapSfx(progress.sfxEnabled);
                  onNavigate('quiz');
                }}
                className="btn-chunky inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-white/20 hover:bg-white/30 text-white font-bold border border-white/30 cursor-pointer"
              >
                <Gamepad2 className="w-5 h-5" />
                Main Mini-Game
              </button>
            </div>
          </div>
        </div>

        {/* Word of the Day Card */}
        <div className="bg-white rounded-[2rem] p-6 border-4 border-amber-100 shadow-md flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800">
              <Sparkles className="w-3.5 h-3.5" /> Kata Hari Ini
            </span>
            <span className="text-xs font-bold text-slate-400">
              {wordOfTheDay.ipa}
            </span>
          </div>

          <div className="flex items-center gap-4">
            <div className="w-20 h-20 rounded-3xl bg-amber-50 border-2 border-amber-100 flex items-center justify-center text-5xl shrink-0">
              {wordOfTheDay.emoji}
            </div>
            <div>
              <h2 className="text-3xl font-bold text-slate-900">
                {wordOfTheDay.word}
              </h2>
              <p className="text-base font-bold text-indigo-600">
                {wordOfTheDay.meaningId}
              </p>
              <p className="text-xs font-semibold text-slate-500 mt-0.5">
                Cara baca: &ldquo;{wordOfTheDay.phoneticHint}&rdquo;
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <SpeakButton
              text={wordOfTheDay.word}
              rate={progress.speechRate}
              label="Ucapkan"
              variant="primary"
              size="sm"
              className="flex-1"
            />
            <SpeakButton
              text={wordOfTheDay.exampleEn}
              slowMode
              label="Contoh"
              variant="soft"
              size="sm"
            />
          </div>
        </div>
      </section>

      {/* Daily Quests */}
      <section className="bg-white rounded-3xl p-5 sm:p-6 border-2 border-indigo-100 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <Target className="w-5 h-5 text-indigo-600" />
              Misi Harian Hari Ini
            </h2>
            <p className="text-xs sm:text-sm text-slate-500">
              Selesaikan misi harian untuk panen bonus Bintang, Koin &amp; naik peringkat!
            </p>
          </div>
          <span className="px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-bold">
            {progress.dailyProgress.claimedQuestIds.length}/{DAILY_QUESTS.length}{' '}
            Diklaim
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
          {DAILY_QUESTS.map((quest) => {
            const rawVal = getQuestMetric(quest.metric);
            const currentVal = Math.min(quest.target, rawVal);
            const pct = Math.round((currentVal / quest.target) * 100);
            const isReady = currentVal >= quest.target;
            const claimed = progress.dailyProgress.claimedQuestIds.includes(
              quest.id
            );

            return (
              <div
                key={quest.id}
                className={`rounded-2xl p-4 border-2 flex flex-col justify-between gap-3 transition ${
                  claimed
                    ? 'bg-emerald-50/70 border-emerald-200'
                    : isReady
                    ? 'bg-amber-50 border-amber-300 shadow-sm'
                    : 'bg-slate-50/70 border-slate-200'
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className="w-11 h-11 rounded-2xl bg-white border border-slate-200 flex items-center justify-center text-2xl shrink-0">
                    {quest.emoji}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-bold text-sm text-slate-900 leading-tight">
                      {quest.titleId}
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5 leading-snug">
                      {quest.descriptionId}
                    </p>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-slate-600">
                      Progres: {currentVal}/{quest.target}
                    </span>
                    <span className="text-amber-700">
                      +{quest.rewardStars} ⭐ +{quest.rewardCoins} 🪙
                    </span>
                  </div>
                  <div className="h-2.5 bg-white rounded-full overflow-hidden border border-slate-200">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        claimed || isReady ? 'bg-emerald-500' : 'bg-indigo-500'
                      }`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>

                {claimed ? (
                  <div className="inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-emerald-100 text-emerald-800 text-xs font-bold">
                    <CheckCircle2 className="w-4 h-4" /> Hadiah Sudah Diklaim
                  </div>
                ) : isReady ? (
                  <button
                    type="button"
                    onClick={() => {
                      const ok = onClaimQuest(quest.id);
                      if (ok) {
                        playCelebrationSfx(progress.sfxEnabled);
                        confetti({
                          particleCount: 45,
                          spread: 60,
                          origin: { y: 0.7 },
                        });
                      }
                    }}
                    className="btn-chunky w-full inline-flex items-center justify-center gap-1.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-300 text-amber-950 text-xs font-bold border-b-4 border-amber-600 cursor-pointer"
                  >
                    <Gift className="w-4 h-4" /> Klaim Hadiah Sekarang!
                  </button>
                ) : (
                  <div className="text-center text-[11px] font-bold text-slate-400 py-1">
                    Ayo selesaikan misi ini!
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Quick Feature Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
        <button
          type="button"
          onClick={() => {
            playTapSfx(progress.sfxEnabled);
            onNavigate('phonics');
          }}
          className="btn-chunky bg-white hover:bg-amber-50/70 rounded-3xl p-4 border-2 border-amber-200 border-b-4 text-left flex items-center gap-3 cursor-pointer"
        >
          <div className="w-12 h-12 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
            <SpellCheck className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Lab Phonics
            </h3>
            <p className="text-xs text-slate-500">
              Bunyi A–Z &amp; eja kata
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            playTapSfx(progress.sfxEnabled);
            onNavigate('speaking');
          }}
          className="btn-chunky bg-white hover:bg-pink-50/70 rounded-3xl p-4 border-2 border-pink-200 border-b-4 text-left flex items-center gap-3 cursor-pointer"
        >
          <div className="w-12 h-12 rounded-2xl bg-pink-100 text-pink-700 flex items-center justify-center shrink-0">
            <Mic className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Latihan Bicara
            </h3>
            <p className="text-xs text-slate-500">
              Cek pelafalan via mic
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            playTapSfx(progress.sfxEnabled);
            onNavigate('stories');
          }}
          className="btn-chunky bg-white hover:bg-sky-50/70 rounded-3xl p-4 border-2 border-sky-200 border-b-4 text-left flex items-center gap-3 cursor-pointer"
        >
          <div className="w-12 h-12 rounded-2xl bg-sky-100 text-sky-700 flex items-center justify-center shrink-0">
            <BookOpenText className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Cerita Pendek
            </h3>
            <p className="text-xs text-slate-500">
              Dialog bergambar &amp; kuis
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            playTapSfx(progress.sfxEnabled);
            onNavigate('quiz');
          }}
          className="btn-chunky bg-white hover:bg-emerald-50/70 rounded-3xl p-4 border-2 border-emerald-200 border-b-4 text-left flex items-center gap-3 cursor-pointer"
        >
          <div className="w-12 h-12 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
            <Gamepad2 className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900">4 Mini-Game</h3>
            <p className="text-xs text-slate-500">
              Gambar, suara &amp; kalimat
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            playTapSfx(progress.sfxEnabled);
            onNavigate('progress');
          }}
          className="btn-chunky bg-white hover:bg-violet-50/70 rounded-3xl p-4 border-2 border-violet-200 border-b-4 text-left flex items-center gap-3 cursor-pointer sm:col-span-2 lg:col-span-1"
        >
          <div className="w-12 h-12 rounded-2xl bg-violet-100 text-violet-700 flex items-center justify-center shrink-0">
            <GraduationCap className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Peringkat &amp; Progres
            </h3>
            <p className="text-xs text-slate-500">
              Peringkat akun &amp; laporan
            </p>
          </div>
        </button>
      </section>

      {/* Curriculum Topics */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">
              Peta Topik Belajar SD ({UNITS.length} Topik)
            </h2>
            <p className="text-sm text-slate-500">
              Pilih topik untuk membuka flashcard suara atau langsung ikut kuis!
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {LEVEL_TABS.map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => {
                  playTapSfx(progress.sfxEnabled);
                  setLevelFilter(t.key);
                }}
                className={`px-3.5 py-1.5 rounded-full text-xs sm:text-sm font-bold border cursor-pointer transition ${
                  levelFilter === t.key
                    ? 'bg-indigo-600 text-white border-indigo-700'
                    : 'bg-white text-slate-600 border-slate-200 hover:border-indigo-300'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {filteredUnits.map((unit) => {
            const mastered = unit.words.filter((w) =>
              progress.masteredWordIds.includes(w.id)
            ).length;
            const pct = Math.round((mastered / unit.words.length) * 100);
            const bestStars = progress.unitBestStars[unit.id] ?? 0;

            return (
              <div
                key={unit.id}
                className="bg-white rounded-3xl p-5 border-2 border-slate-100 hover:border-indigo-200 shadow-sm hover:shadow-md transition flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div
                      className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${unit.gradientFrom} ${unit.gradientTo} flex items-center justify-center text-3xl shadow-sm`}
                    >
                      {unit.emoji}
                    </div>
                    <span
                      className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${unit.badgeColor}`}
                    >
                      {unit.gradeLabel}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-xl font-bold text-slate-900">
                      {unit.titleId}
                    </h3>
                    <p className="text-xs font-bold text-indigo-600">
                      {unit.titleEn}
                    </p>
                    <p className="text-xs text-slate-500 mt-1 leading-snug">
                      {unit.subtitleId}
                    </p>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="text-slate-500 flex items-center gap-1">
                        {mastered === unit.words.length && (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                        )}
                        {mastered}/{unit.words.length} kata
                      </span>
                      <span className="inline-flex items-center gap-0.5 text-amber-400">
                        {[1, 2, 3].map((s) => (
                          <Star
                            key={s}
                            className={`w-3.5 h-3.5 ${
                              s <= bestStars
                                ? 'fill-amber-400 text-amber-400'
                                : 'text-slate-200 fill-slate-100'
                            }`}
                          />
                        ))}
                      </span>
                    </div>
                    <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className={`h-full bg-gradient-to-r ${unit.gradientFrom} ${unit.gradientTo} rounded-full transition-all duration-300`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        playTapSfx(progress.sfxEnabled);
                        onSelectUnit(unit.id);
                      }}
                      className="btn-chunky flex-1 py-2.5 px-3 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs sm:text-sm border-b-4 border-indigo-800 cursor-pointer"
                    >
                      Belajar
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        playTapSfx(progress.sfxEnabled);
                        onStartUnitQuiz(unit.id);
                      }}
                      className="btn-chunky py-2.5 px-3 rounded-2xl bg-amber-100 hover:bg-amber-200 text-amber-900 font-bold text-xs sm:text-sm border-b-4 border-amber-300 cursor-pointer"
                    >
                      Kuis
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
