import React, { useEffect, useState } from 'react';
import {
  Award,
  BookOpen,
  BookOpenText,
  Cloud,
  Coins,
  Download,
  Flame,
  Gamepad2,
  Home,
  Loader2,
  LogOut,
  Mic,
  Rabbit,
  SpellCheck,
  Star,
  Turtle,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { UNITS } from './data/curriculum';
import { useLearningProgress } from './hooks/useLearningProgress';
import {
  fetchLeaderboard,
  getBackendMode,
  logoutSession,
  restoreSavedSession,
} from './services/accountService';
import {
  AccountSession,
  BackendMode,
  LeaderboardEntry,
  LearningMode,
  UserProgress,
} from './types/learning';
import { initSpeechVoices, isSpeechSupported } from './utils/audio';
import { playTapSfx } from './utils/sfx';
import { AuthView } from './components/AuthView';
import { SheetConfigModal } from './components/SheetConfigModal';
import { OwlMascot } from './components/OwlMascot';
import { HomeView } from './components/HomeView';
import { FlashcardView } from './components/FlashcardView';
import { PhonicsView } from './components/PhonicsView';
import { SpeakingView } from './components/SpeakingView';
import { StoriesView } from './components/StoriesView';
import { QuizArena } from './components/QuizArena';
import { ProgressView } from './components/ProgressView';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface AuthenticatedWorkspaceProps {
  session: AccountSession;
  initialProgress: UserProgress;
  leaderboard: LeaderboardEntry[];
  backendMode: BackendMode;
  onLeaderboardUpdate: (entries: LeaderboardEntry[]) => void;
  onRefreshLeaderboard: () => void;
  refreshingBoard: boolean;
  onOpenSheetConfig: () => void;
  onDisplayNameUpdate: (newName: string) => void;
  onLogout: () => void;
}

const AuthenticatedWorkspace: React.FC<AuthenticatedWorkspaceProps> = ({
  session,
  initialProgress,
  leaderboard,
  backendMode,
  onLeaderboardUpdate,
  onRefreshLeaderboard,
  refreshingBoard,
  onOpenSheetConfig,
  onDisplayNameUpdate,
  onLogout,
}) => {
  const {
    progress,
    syncStatus,
    newlyUnlockedBadges,
    flushSync,
    setChildName,
    toggleSpeechRate,
    toggleSfx,
    markWordMastered,
    markPhonicsPracticed,
    markSpeakingPracticed,
    markStoryCompleted,
    recordQuizResult,
    claimDailyQuest,
    unlockOrToggleAccessory,
    dismissNewBadge,
    resetProgress,
    importProgressJson,
  } = useLearningProgress(
    session,
    initialProgress,
    onLeaderboardUpdate,
    onDisplayNameUpdate
  );

  const [mode, setMode] = useState<LearningMode>('home');
  const [activeUnitId, setActiveUnitId] = useState<string>(UNITS[0].id);
  const [quizUnitId, setQuizUnitId] = useState<string | null>(null);
  const [installPrompt, setInstallPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    const handleInstallPrompt = (e: Event) => {
      e.preventDefault();
      setInstallPrompt(e as BeforeInstallPromptEvent);
    };
    window.addEventListener('beforeinstallprompt', handleInstallPrompt);
    return () => {
      window.removeEventListener('beforeinstallprompt', handleInstallPrompt);
    };
  }, []);

  const handleInstallPwa = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    await installPrompt.userChoice;
    setInstallPrompt(null);
  };

  const handleSignOut = async () => {
    setLoggingOut(true);
    await flushSync();
    setLoggingOut(false);
    onLogout();
  };

  const activeUnit = UNITS.find((u) => u.id === activeUnitId) ?? UNITS[0];

  const openUnitFlashcards = (unitId: string) => {
    setActiveUnitId(unitId);
    setMode('flashcards');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const openUnitQuiz = (unitId: string) => {
    setQuizUnitId(unitId);
    setMode('quiz');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navigateTo = (nextMode: LearningMode) => {
    playTapSfx(progress.sfxEnabled);
    if (nextMode === 'units') {
      setMode('flashcards');
    } else {
      if (nextMode === 'quiz') {
        setQuizUnitId(null);
      }
      if (nextMode === 'progress') {
        onRefreshLeaderboard();
      }
      setMode(nextMode);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navItems: {
    key: LearningMode;
    label: string;
    icon: React.ReactNode;
    activeMatch: LearningMode[];
  }[] = [
    {
      key: 'home',
      label: 'Beranda',
      icon: <Home className="w-4 h-4 xl:w-5 xl:h-5" />,
      activeMatch: ['home'],
    },
    {
      key: 'flashcards',
      label: 'Kartu',
      icon: <BookOpen className="w-4 h-4 xl:w-5 xl:h-5" />,
      activeMatch: ['flashcards', 'units'],
    },
    {
      key: 'phonics',
      label: 'Phonics',
      icon: <SpellCheck className="w-4 h-4 xl:w-5 xl:h-5" />,
      activeMatch: ['phonics'],
    },
    {
      key: 'speaking',
      label: 'Bicara',
      icon: <Mic className="w-4 h-4 xl:w-5 xl:h-5" />,
      activeMatch: ['speaking'],
    },
    {
      key: 'stories',
      label: 'Cerita',
      icon: <BookOpenText className="w-4 h-4 xl:w-5 xl:h-5" />,
      activeMatch: ['stories'],
    },
    {
      key: 'quiz',
      label: 'Kuis',
      icon: <Gamepad2 className="w-4 h-4 xl:w-5 xl:h-5" />,
      activeMatch: ['quiz'],
    },
    {
      key: 'progress',
      label: 'Progres',
      icon: <Award className="w-4 h-4 xl:w-5 xl:h-5" />,
      activeMatch: ['progress'],
    },
  ];

  const speechAvailable = isSpeechSupported();

  return (
    <div className="min-h-screen flex flex-col pb-24 lg:pb-10 overflow-x-clip">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b-2 border-slate-100">
        <div className="max-w-6xl mx-auto px-2.5 sm:px-4 py-2.5 flex items-center justify-between gap-1.5 sm:gap-2">
          {/* Brand */}
          <button
            type="button"
            onClick={() => navigateTo('home')}
            className="flex items-center gap-1.5 sm:gap-2 cursor-pointer text-left shrink-0"
          >
            <img
              src="./icon.svg"
              alt="Logo Bintang English"
              className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl shadow-sm shrink-0"
            />
            <div>
              <span className="font-display font-bold text-sm sm:text-base xl:text-lg text-slate-900 leading-none block whitespace-nowrap">
                Bintang English
              </span>
              <span className="text-[10px] font-bold text-slate-500 hidden xl:flex items-center gap-1 whitespace-nowrap">
                <Cloud
                  className={`w-3 h-3 ${
                    backendMode === 'google-sheets'
                      ? syncStatus === 'error'
                        ? 'text-rose-500'
                        : 'text-emerald-600'
                      : 'text-slate-400'
                  }`}
                />
                {syncStatus === 'syncing'
                  ? 'Menyimpan...'
                  : backendMode === 'google-sheets'
                  ? 'Google Sheets Tersinkron'
                  : 'Mode Lokal'}
              </span>
            </div>
          </button>

          {/* Desktop Navigation Pills */}
          <nav className="hidden lg:flex items-center gap-0.5 bg-slate-100 p-1 rounded-2xl shrink-0">
            {navItems.map((item) => {
              const active = item.activeMatch.includes(mode);
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => navigateTo(item.key)}
                  className={`inline-flex items-center gap-1 px-2.5 py-2 rounded-xl text-xs xl:text-sm font-bold cursor-pointer transition whitespace-nowrap ${
                    active
                      ? 'bg-white text-indigo-700 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Stats, Audio & Account Switch */}
          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            <div
              className="inline-flex items-center gap-1 px-2 py-1.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 font-display font-bold text-xs sm:text-sm"
              title="Total Bintang"
            >
              <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-500" />
              <span>{progress.stars}</span>
            </div>

            <div
              className="hidden sm:inline-flex items-center gap-1 px-2 py-1.5 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-800 font-display font-bold text-xs sm:text-sm"
              title="Koin untuk lemari Bibi"
            >
              <Coins className="w-3.5 h-3.5 text-amber-500" />
              <span>{progress.coins}</span>
            </div>

            <div
              className="inline-flex items-center gap-1 px-2 py-1.5 rounded-xl bg-orange-50 border border-orange-200 text-orange-700 font-display font-bold text-xs sm:text-sm"
              title="Streak Harian"
            >
              <Flame className="w-3.5 h-3.5 fill-orange-500 text-orange-500" />
              <span>{progress.streakDays}</span>
            </div>

            <button
              type="button"
              onClick={() => {
                playTapSfx(progress.sfxEnabled);
                toggleSpeechRate();
              }}
              title="Ubah kecepatan suara bahasa Inggris"
              className="hidden sm:inline-flex items-center gap-1 px-2 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
            >
              {progress.speechRate < 0.8 ? (
                <Turtle className="w-4 h-4 text-emerald-600" />
              ) : (
                <Rabbit className="w-4 h-4 text-indigo-600" />
              )}
            </button>

            <button
              type="button"
              onClick={toggleSfx}
              title={
                progress.sfxEnabled ? 'Matikan efek suara' : 'Nyalakan efek suara'
              }
              className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
              aria-label="Toggle efek suara"
            >
              {progress.sfxEnabled ? (
                <Volume2 className="w-4 h-4 text-indigo-600" />
              ) : (
                <VolumeX className="w-4 h-4 text-slate-400" />
              )}
            </button>

            {installPrompt && (
              <button
                type="button"
                onClick={handleInstallPwa}
                className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Instal
              </button>
            )}

            <button
              type="button"
              onClick={handleSignOut}
              disabled={loggingOut}
              title={`Keluar / Ganti Akun (@${session.username})`}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-xs font-bold cursor-pointer"
            >
              <span>{session.avatarEmoji}</span>
              <span className="hidden md:inline max-w-[68px] truncate">
                {progress.childName}
              </span>
              {loggingOut ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <LogOut className="w-3.5 h-3.5" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-6xl w-full mx-auto px-4 pt-6">
        {!speechAvailable && (
          <div className="mb-4 rounded-2xl bg-amber-50 border border-amber-200 px-4 py-3 text-xs sm:text-sm text-amber-800 font-semibold">
            ℹ️ Browser ini belum mendukung fitur suara otomatis (Text-to-Speech), namun semua kartu, panduan cara baca, phonics, cerita, dan mini-game tetap berjalan normal!
          </div>
        )}

        {mode === 'flashcards' && (
          <div className="mb-5 flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            {UNITS.map((u) => {
              const active = u.id === activeUnit.id;
              return (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => openUnitFlashcards(u.id)}
                  className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl text-xs sm:text-sm font-bold border cursor-pointer transition ${
                    active
                      ? 'bg-indigo-600 text-white border-indigo-700 shadow-sm'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-indigo-300'
                  }`}
                >
                  <span>{u.emoji}</span>
                  <span>{u.titleId}</span>
                </button>
              );
            })}
          </div>
        )}

        {mode === 'home' && (
          <HomeView
            session={session}
            progress={progress}
            leaderboard={leaderboard}
            onNavigate={navigateTo}
            onSelectUnit={openUnitFlashcards}
            onStartUnitQuiz={openUnitQuiz}
            onClaimQuest={claimDailyQuest}
          />
        )}

        {mode === 'flashcards' && (
          <FlashcardView
            unit={activeUnit}
            masteredWordIds={progress.masteredWordIds}
            speechRate={progress.speechRate}
            sfxEnabled={progress.sfxEnabled}
            onMarkMastered={markWordMastered}
            onBack={() => navigateTo('home')}
            onStartQuiz={openUnitQuiz}
          />
        )}

        {mode === 'phonics' && (
          <PhonicsView
            practicedPhonicsIds={progress.practicedPhonicsIds}
            speechRate={progress.speechRate}
            sfxEnabled={progress.sfxEnabled}
            onPracticePhonics={markPhonicsPracticed}
            onMasterWord={markWordMastered}
          />
        )}

        {mode === 'speaking' && (
          <SpeakingView
            practicedSpeakingIds={progress.practicedSpeakingIds}
            speechRate={progress.speechRate}
            sfxEnabled={progress.sfxEnabled}
            onPracticeSpeaking={markSpeakingPracticed}
          />
        )}

        {mode === 'stories' && (
          <StoriesView
            completedStoryIds={progress.completedStoryIds}
            speechRate={progress.speechRate}
            sfxEnabled={progress.sfxEnabled}
            onCompleteStory={markStoryCompleted}
          />
        )}

        {mode === 'quiz' && (
          <QuizArena
            initialUnitId={quizUnitId}
            speechRate={progress.speechRate}
            sfxEnabled={progress.sfxEnabled}
            unitBestStars={progress.unitBestStars}
            onCompleteQuiz={recordQuizResult}
            onMasterWord={markWordMastered}
          />
        )}

        {mode === 'progress' && (
          <ProgressView
            session={session}
            progress={progress}
            leaderboard={leaderboard}
            backendMode={backendMode}
            refreshingBoard={refreshingBoard}
            onRefreshLeaderboard={onRefreshLeaderboard}
            onOpenSheetConfig={onOpenSheetConfig}
            onSetChildName={setChildName}
            onUnlockOrToggleAccessory={unlockOrToggleAccessory}
            onResetProgress={resetProgress}
            onImportBackup={importProgressJson}
          />
        )}
      </main>

      {/* Newly Unlocked Badge Toast */}
      {newlyUnlockedBadges.length > 0 && (
        <div className="fixed bottom-20 lg:bottom-6 right-4 z-40 flex flex-col gap-2 max-w-xs w-full">
          {newlyUnlockedBadges.map((badge) => (
            <div
              key={badge.id}
              className="bg-white rounded-3xl p-4 border-4 border-amber-300 shadow-xl flex items-start gap-3 animate-pop-in"
            >
              <div className="w-12 h-12 rounded-2xl bg-amber-100 flex items-center justify-center text-3xl shrink-0">
                {badge.emoji}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-wider text-amber-600">
                  🎉 Lencana Baru Terbuka!
                </p>
                <p className="font-bold text-slate-900">{badge.titleId}</p>
                <p className="text-xs text-slate-500">{badge.descriptionId}</p>
              </div>
              <button
                type="button"
                onClick={() => dismissNewBadge(badge.id)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 cursor-pointer"
                aria-label="Tutup notifikasi"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Mobile & Tablet Bottom Tab Navigation */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white/95 backdrop-blur-md border-t-2 border-slate-100 px-1 py-1.5 flex items-center justify-around">
        {navItems.map((item) => {
          const active = item.activeMatch.includes(mode);
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => navigateTo(item.key)}
              className={`flex flex-col items-center justify-center gap-0.5 px-1.5 sm:px-3 py-1.5 rounded-2xl text-[10px] sm:text-xs font-bold cursor-pointer transition min-w-0 ${
                active
                  ? 'text-indigo-700 bg-indigo-50'
                  : 'text-slate-500 hover:text-slate-800'
              }`}
            >
              {item.icon}
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};

export function App() {
  const [booting, setBooting] = useState(true);
  const [session, setSession] = useState<AccountSession | null>(null);
  const [initialProgress, setInitialProgress] = useState<UserProgress | null>(
    null
  );
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [backendMode, setBackendMode] = useState<BackendMode>(() =>
    getBackendMode()
  );
  const [refreshingBoard, setRefreshingBoard] = useState(false);
  const [sheetModalOpen, setSheetModalOpen] = useState(false);

  useEffect(() => {
    initSpeechVoices();

    let cancelled = false;
    (async () => {
      const res = await restoreSavedSession();
      if (cancelled) return;
      if (res.ok && res.user && res.progress) {
        setSession(res.user);
        setInitialProgress(res.progress);
        setLeaderboard(res.leaderboard ?? []);
      }
      setBooting(false);
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const handleRefreshLeaderboard = async () => {
    setRefreshingBoard(true);
    const res = await fetchLeaderboard();
    setRefreshingBoard(false);
    if (res.ok) {
      setLeaderboard(res.leaderboard);
    }
  };

  const handleAuthenticated = (
    user: AccountSession,
    progress: UserProgress,
    board: LeaderboardEntry[]
  ) => {
    setBackendMode(getBackendMode());
    setSession(user);
    setInitialProgress(progress);
    setLeaderboard(board);
  };

  const handleLogout = () => {
    logoutSession();
    setSession(null);
    setInitialProgress(null);
  };

  const handleConnectionChanged = async () => {
    const nextMode = getBackendMode();
    setBackendMode(nextMode);
    if (session) {
      // Switching database requires logging in on the newly selected backend
      logoutSession();
      setSession(null);
      setInitialProgress(null);
      setLeaderboard([]);
    }
  };

  if (booting) {
    return (
      <div className="min-h-screen bg-[#FFFBF2] flex flex-col items-center justify-center gap-4 p-6">
        <OwlMascot mood="excited" size="lg" />
        <p className="font-display font-bold text-xl text-indigo-700">
          Menyiapkan Bintang English...
        </p>
      </div>
    );
  }

  return (
    <>
      {!session || !initialProgress ? (
        <AuthView onAuthenticated={handleAuthenticated} />
      ) : (
        <AuthenticatedWorkspace
          key={`${backendMode}:${session.username}`}
          session={session}
          initialProgress={initialProgress}
          leaderboard={leaderboard}
          backendMode={backendMode}
          onLeaderboardUpdate={setLeaderboard}
          onRefreshLeaderboard={handleRefreshLeaderboard}
          refreshingBoard={refreshingBoard}
          onOpenSheetConfig={() => setSheetModalOpen(true)}
          onDisplayNameUpdate={(newName) =>
            setSession((prev) =>
              prev ? { ...prev, displayName: newName } : prev
            )
          }
          onLogout={handleLogout}
        />
      )}

      <SheetConfigModal
        isOpen={sheetModalOpen}
        onClose={() => setSheetModalOpen(false)}
        onConnectionChanged={handleConnectionChanged}
      />
    </>
  );
}

export default App;
