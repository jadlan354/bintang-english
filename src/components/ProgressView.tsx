import React, { useMemo, useRef, useState } from 'react';
import {
  Award,
  BarChart3,
  Check,
  Cloud,
  Coins,
  Download,
  Edit3,
  Flame,
  HardDrive,
  Lock,
  RefreshCw,
  RotateCcw,
  Settings,
  ShoppingBag,
  Star,
  Trophy,
  Upload,
} from 'lucide-react';
import { UNITS } from '../data/curriculum';
import { STORIES } from '../data/stories';
import {
  AVATAR_ACCESSORIES,
  BADGE_DEFINITIONS,
  getLevelInfo,
} from '../data/gamification';
import {
  AccountSession,
  AvatarAccessory,
  BackendMode,
  LeaderboardEntry,
  UserProgress,
} from '../types/learning';
import { OwlMascot } from './OwlMascot';
import { playCorrectSfx, playTapSfx, playWrongSfx } from '../utils/sfx';

interface ProgressViewProps {
  session: AccountSession;
  progress: UserProgress;
  leaderboard: LeaderboardEntry[];
  backendMode: BackendMode;
  refreshingBoard: boolean;
  onRefreshLeaderboard: () => void;
  onOpenSheetConfig: () => void;
  onSetChildName: (name: string) => void;
  onUnlockOrToggleAccessory: (
    accessory: AvatarAccessory
  ) => { ok: boolean; reason?: string };
  onResetProgress: () => void;
  onImportBackup: (rawJson: string) => { ok: boolean; error?: string };
}

function getLast7Days(): { dateStr: string; label: string }[] {
  const days: { dateStr: string; label: string }[] = [];
  const dayNames = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
  for (let offset = 6; offset >= 0; offset--) {
    const d = new Date();
    d.setDate(d.getDate() - offset);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    days.push({
      dateStr: `${y}-${m}-${day}`,
      label: dayNames[d.getDay()],
    });
  }
  return days;
}

export const ProgressView: React.FC<ProgressViewProps> = ({
  session,
  progress,
  leaderboard,
  backendMode,
  refreshingBoard,
  onRefreshLeaderboard,
  onOpenSheetConfig,
  onSetChildName,
  onUnlockOrToggleAccessory,
  onResetProgress,
  onImportBackup,
}) => {
  const [editingName, setEditingName] = useState(false);
  const [nameInput, setNameInput] = useState(progress.childName);
  const [shopNotice, setShopNotice] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [sortBy, setSortBy] = useState<'xp' | 'stars'>('xp');
  const [backupNotice, setBackupNotice] = useState<{
    ok: boolean;
    text: string;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const totalWords = UNITS.reduce((acc, u) => acc + u.words.length, 0);
  const accuracy =
    progress.totalQuestionsAnswered > 0
      ? Math.round(
          (progress.totalCorrectAnswers / progress.totalQuestionsAnswered) * 100
        )
      : 0;
  const levelInfo = getLevelInfo(progress.xp);
  const last7Days = getLast7Days();

  // Merge live local state for current user so rank always feels instant
  const rankedAccounts = useMemo(() => {
    const map = new Map<string, LeaderboardEntry>();
    for (const item of leaderboard) {
      map.set(item.username, item);
    }
    map.set(session.username, {
      username: session.username,
      displayName: progress.childName || session.displayName,
      avatarEmoji: session.avatarEmoji,
      stars: progress.stars,
      coins: progress.coins,
      xp: progress.xp,
      level: levelInfo.current.level,
      streakDays: progress.streakDays,
      masteredCount: progress.masteredWordIds.length,
      storiesCount: progress.completedStoryIds.length,
      quizzesCount: progress.quizzesCompleted,
      updatedAt: new Date().toISOString(),
    });

    const list = Array.from(map.values());
    return list.sort((a, b) => {
      if (sortBy === 'stars') {
        return b.stars !== a.stars ? b.stars - a.stars : b.xp - a.xp;
      }
      return b.xp !== a.xp ? b.xp - a.xp : b.stars - a.stars;
    });
  }, [leaderboard, session, progress, levelInfo.current.level, sortBy]);

  const myRank =
    rankedAccounts.findIndex((a) => a.username === session.username) + 1;

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    playTapSfx(progress.sfxEnabled);
    onSetChildName(nameInput);
    setEditingName(false);
  };

  const handleAccessoryClick = (acc: AvatarAccessory) => {
    const result = onUnlockOrToggleAccessory(acc);
    if (result.ok) {
      playCorrectSfx(progress.sfxEnabled);
      setShopNotice(null);
    } else {
      playWrongSfx(progress.sfxEnabled);
      setShopNotice(result.reason ?? 'Koin belum cukup.');
      window.setTimeout(() => setShopNotice(null), 3200);
    }
  };

  const handleExportBackup = () => {
    playTapSfx(progress.sfxEnabled);
    const json = JSON.stringify(progress, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `bintang-english-${session.username}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setBackupNotice({
      ok: true,
      text: 'File cadangan progres berhasil diunduh!',
    });
    window.setTimeout(() => setBackupNotice(null), 3500);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result ?? '');
      const res = onImportBackup(content);
      if (res.ok) {
        playCorrectSfx(progress.sfxEnabled);
        setBackupNotice({
          ok: true,
          text: 'Progres berhasil dipulihkan dari file cadangan!',
        });
      } else {
        playWrongSfx(progress.sfxEnabled);
        setBackupNotice({
          ok: false,
          text: res.error ?? 'Gagal memuat file cadangan.',
        });
      }
      window.setTimeout(() => setBackupNotice(null), 4000);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-6 animate-pop-in">
      {/* Top Mascot & Profile Card */}
      <div className="bg-gradient-to-br from-indigo-600 via-indigo-600 to-violet-700 text-white rounded-[2rem] p-6 sm:p-8 shadow-lg">
        <div className="flex flex-col md:flex-row items-center gap-6">
          <div className="relative bg-white/15 backdrop-blur rounded-3xl p-4 border border-white/20">
            <OwlMascot
              equipped={progress.equippedAccessories}
              mood="excited"
              size="lg"
            />
            <span className="absolute -bottom-2 -right-2 w-10 h-10 rounded-2xl bg-white shadow flex items-center justify-center text-2xl">
              {session.avatarEmoji}
            </span>
          </div>

          <div className="flex-1 text-center md:text-left space-y-3 w-full">
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
              {editingName ? (
                <form onSubmit={handleSaveName} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={nameInput}
                    onChange={(e) => setNameInput(e.target.value)}
                    maxLength={24}
                    autoFocus
                    className="px-3 py-1.5 rounded-xl text-slate-900 bg-white font-bold text-lg outline-none w-48"
                    placeholder="Nama anak..."
                  />
                  <button
                    type="submit"
                    className="px-3 py-1.5 rounded-xl bg-emerald-400 text-emerald-950 font-bold text-sm cursor-pointer"
                  >
                    Simpan
                  </button>
                </form>
              ) : (
                <>
                  <h2 className="text-3xl font-bold">
                    {progress.childName} &amp; Bibi
                  </h2>
                  <button
                    type="button"
                    onClick={() => {
                      setNameInput(progress.childName);
                      setEditingName(true);
                    }}
                    className="p-1.5 rounded-xl bg-white/15 hover:bg-white/25 cursor-pointer"
                    title="Ubah nama panggilan"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <span className="px-2.5 py-0.5 rounded-full bg-white/20 text-xs font-bold">
                    @{session.username}
                  </span>
                </>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
              <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white/15 text-sm font-bold">
                <span>{levelInfo.current.badgeEmoji}</span>
                <span>
                  Level {levelInfo.current.level} — {levelInfo.current.titleId}
                </span>
              </div>
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-amber-400 text-amber-950 text-xs font-bold">
                🏆 Peringkat #{myRank} dari {rankedAccounts.length} akun
              </span>
            </div>

            <div className="space-y-1.5 max-w-md mx-auto md:mx-0">
              <div className="flex justify-between text-xs font-bold text-indigo-100">
                <span>{progress.xp} XP</span>
                <span>{levelInfo.xpToNext} XP lagi ke level berikutnya</span>
              </div>
              <div className="h-3 bg-black/20 rounded-full overflow-hidden">
                <div
                  className="h-full bg-amber-300 rounded-full transition-all duration-500"
                  style={{ width: `${levelInfo.progressPercent}%` }}
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 md:grid-cols-1 gap-2.5 w-full md:w-44">
            <div className="bg-white/15 rounded-2xl px-3.5 py-2.5 flex items-center justify-between">
              <span className="text-xs font-bold text-indigo-100">Bintang</span>
              <span className="font-display font-bold text-lg flex items-center gap-1">
                {progress.stars} <Star className="w-4 h-4 fill-amber-300 text-amber-300" />
              </span>
            </div>
            <div className="bg-white/15 rounded-2xl px-3.5 py-2.5 flex items-center justify-between">
              <span className="text-xs font-bold text-indigo-100">Koin</span>
              <span className="font-display font-bold text-lg flex items-center gap-1">
                {progress.coins} <Coins className="w-4 h-4 text-amber-300" />
              </span>
            </div>
            <div className="bg-white/15 rounded-2xl px-3.5 py-2.5 flex items-center justify-between">
              <span className="text-xs font-bold text-indigo-100">Streak</span>
              <span className="font-display font-bold text-lg flex items-center gap-1">
                {progress.streakDays}h <Flame className="w-4 h-4 text-orange-300 fill-orange-300" />
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Real Cross-Account Leaderboard + Avatar Wardrobe */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Peringkat Antar Akun */}
        <div className="bg-white rounded-3xl p-5 sm:p-6 border-2 border-amber-200 shadow-sm space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                <Trophy className="w-5 h-5 text-amber-500" />
                Peringkat Antar Akun
              </h3>
              <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-1">
                {backendMode === 'google-sheets' ? (
                  <>
                    <Cloud className="w-3.5 h-3.5 text-emerald-600" />
                    Sinkron Google Sheets
                  </>
                ) : (
                  <>
                    <HardDrive className="w-3.5 h-3.5 text-amber-600" />
                    Mode Lokal Browser
                  </>
                )}
              </p>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={onRefreshLeaderboard}
                disabled={refreshingBoard}
                className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
                title="Muat ulang peringkat"
                aria-label="Muat ulang peringkat"
              >
                <RefreshCw
                  className={`w-4 h-4 ${refreshingBoard ? 'animate-spin' : ''}`}
                />
              </button>
              <button
                type="button"
                onClick={onOpenSheetConfig}
                className="p-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 cursor-pointer"
                title="Pengaturan Google Sheet"
                aria-label="Pengaturan Google Sheet"
              >
                <Settings className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="inline-flex bg-slate-100 p-1 rounded-xl w-full">
            <button
              type="button"
              onClick={() => setSortBy('xp')}
              className={`flex-1 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition ${
                sortBy === 'xp'
                  ? 'bg-white text-indigo-700 shadow-sm'
                  : 'text-slate-600'
              }`}
            >
              Urutkan XP
            </button>
            <button
              type="button"
              onClick={() => setSortBy('stars')}
              className={`flex-1 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition ${
                sortBy === 'stars'
                  ? 'bg-white text-amber-700 shadow-sm'
                  : 'text-slate-600'
              }`}
            >
              Urutkan Bintang ⭐
            </button>
          </div>

          <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
            {rankedAccounts.map((row, idx) => {
              const isMe = row.username === session.username;
              return (
                <div
                  key={row.username}
                  className={`rounded-2xl px-3.5 py-2.5 border flex items-center justify-between gap-2 ${
                    isMe
                      ? 'bg-indigo-50 border-indigo-300 ring-2 ring-indigo-100'
                      : 'bg-slate-50/80 border-slate-100'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`w-6 h-6 rounded-full text-xs font-bold flex items-center justify-center shrink-0 ${
                        idx === 0
                          ? 'bg-amber-400 text-amber-950'
                          : idx === 1
                          ? 'bg-slate-300 text-slate-800'
                          : idx === 2
                          ? 'bg-orange-300 text-orange-950'
                          : 'bg-slate-200 text-slate-600'
                      }`}
                    >
                      {idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : idx + 1}
                    </span>
                    <span className="text-xl">{row.avatarEmoji}</span>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900 truncate">
                        {row.displayName}{' '}
                        {isMe && (
                          <span className="text-indigo-600 text-xs">(Kamu)</span>
                        )}
                      </p>
                      <p className="text-[11px] text-slate-500 truncate">
                        @{row.username} • Lv.{row.level} • {row.masteredCount} kata
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-display font-bold text-sm text-indigo-700">
                      {row.xp} XP
                    </p>
                    <p className="text-[11px] font-bold text-amber-600">
                      ⭐ {row.stars}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Avatar Accessory Wardrobe */}
        <div className="lg:col-span-2 bg-white rounded-3xl p-5 sm:p-6 border-2 border-slate-100 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                <ShoppingBag className="w-5 h-5 text-indigo-600" />
                Lemari Gaya Bibi si Burung Hantu
              </h3>
              <p className="text-sm text-slate-500">
                Tukarkan Koin Belajarmu dengan aksesori lucu untuk Bibi!
              </p>
            </div>
            <span className="px-3.5 py-1.5 rounded-2xl bg-amber-100 text-amber-900 font-bold text-sm">
              🪙 Koinmu: {progress.coins}
            </span>
          </div>

          {shopNotice && (
            <div className="rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 px-4 py-2.5 text-sm font-bold">
              {shopNotice}
            </div>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {AVATAR_ACCESSORIES.map((acc) => {
              const owned = progress.unlockedAccessoryIds.includes(acc.id);
              const equipped = progress.equippedAccessories[acc.slot] === acc.id;

              return (
                <button
                  key={acc.id}
                  type="button"
                  onClick={() => handleAccessoryClick(acc)}
                  className={`btn-chunky rounded-2xl p-3.5 border-2 border-b-4 text-left flex flex-col justify-between gap-2 cursor-pointer transition ${
                    equipped
                      ? 'bg-indigo-50 border-indigo-400 text-indigo-950'
                      : owned
                      ? 'bg-emerald-50/50 border-emerald-200 hover:border-emerald-300 text-slate-800'
                      : 'bg-white border-slate-200 hover:border-amber-300 text-slate-800'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <span className="text-3xl">{acc.emoji}</span>
                    {equipped ? (
                      <span className="px-2 py-0.5 rounded-full bg-indigo-600 text-white text-[11px] font-bold">
                        Dipakai
                      </span>
                    ) : owned ? (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[11px] font-bold">
                        Milikmu
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[11px] font-bold">
                        🪙 {acc.costCoins}
                      </span>
                    )}
                  </div>

                  <div>
                    <p className="font-bold text-sm leading-tight">{acc.nameId}</p>
                    <p className="text-[11px] text-slate-500 mt-0.5 leading-snug">
                      {acc.descriptionId}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Achievement Badges */}
      <div className="bg-white rounded-3xl p-5 sm:p-6 border-2 border-slate-100 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Award className="w-5 h-5 text-amber-500" />
            Koleksi Lencana ({progress.unlockedBadgeIds.length}/
            {BADGE_DEFINITIONS.length})
          </h3>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {BADGE_DEFINITIONS.map((badge) => {
            const unlocked = progress.unlockedBadgeIds.includes(badge.id);
            return (
              <div
                key={badge.id}
                className={`rounded-2xl p-4 border-2 flex items-start gap-3 transition ${
                  unlocked
                    ? badge.colorClass
                    : 'bg-slate-50 border-slate-200 text-slate-400 opacity-75'
                }`}
              >
                <div className="w-10 h-10 rounded-2xl bg-white/80 flex items-center justify-center text-2xl shrink-0 shadow-sm">
                  {unlocked ? badge.emoji : <Lock className="w-4 h-4" />}
                </div>
                <div>
                  <p className="font-bold text-sm leading-tight">{badge.titleId}</p>
                  <p className="text-xs opacity-85 mt-1 leading-snug">
                    {badge.descriptionId}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Parent Progress Report + Backup */}
      <div className="bg-white rounded-3xl p-5 sm:p-6 border-2 border-slate-100 shadow-sm space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <BarChart3 className="w-5 h-5 text-emerald-600" />
              Laporan Progres Orang Tua &amp; Cadangan Akun
            </h3>
            <p className="text-sm text-slate-500">
              Pantau perkembangan {progress.childName} (@{session.username}) per topik.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportBackup}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Simpan Cadangan (.json)
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              Pulihkan Cadangan
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleFileChange}
              className="hidden"
            />

            {!confirmReset ? (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-rose-50 text-slate-600 hover:text-rose-700 text-xs font-bold cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset Akun Ini
              </button>
            ) : (
              <div className="flex items-center gap-2 bg-rose-50 border border-rose-200 px-3 py-1.5 rounded-2xl">
                <span className="text-xs font-bold text-rose-800">
                  Hapus progres akun ini?
                </span>
                <button
                  type="button"
                  onClick={() => {
                    onResetProgress();
                    setConfirmReset(false);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-xs font-bold cursor-pointer"
                >
                  Ya, Reset
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="px-2.5 py-1 rounded-lg bg-white text-slate-700 text-xs font-bold cursor-pointer"
                >
                  Batal
                </button>
              </div>
            )}
          </div>
        </div>

        {backupNotice && (
          <div
            className={`rounded-2xl px-4 py-2.5 text-sm font-bold border ${
              backupNotice.ok
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-rose-50 border-rose-200 text-rose-800'
            }`}
          >
            {backupNotice.text}
          </div>
        )}

        {/* Metrics & 7-Day Streak Strip */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-3.5">
              <p className="text-xs font-bold text-emerald-700">Kosakata Hafal</p>
              <p className="text-2xl font-display font-bold text-emerald-900 mt-1">
                {progress.masteredWordIds.length}/{totalWords}
              </p>
            </div>
            <div className="bg-sky-50 border border-sky-100 rounded-2xl p-3.5">
              <p className="text-xs font-bold text-sky-700">Akurasi Kuis</p>
              <p className="text-2xl font-display font-bold text-sky-900 mt-1">
                {accuracy}%
              </p>
            </div>
            <div className="bg-violet-50 border border-violet-100 rounded-2xl p-3.5">
              <p className="text-xs font-bold text-violet-700">Total Kuis</p>
              <p className="text-2xl font-display font-bold text-violet-900 mt-1">
                {progress.quizzesCompleted}x
              </p>
            </div>
            <div className="bg-pink-50 border border-pink-100 rounded-2xl p-3.5">
              <p className="text-xs font-bold text-pink-700">Latihan Bicara</p>
              <p className="text-2xl font-display font-bold text-pink-900 mt-1">
                {progress.practicedSpeakingIds.length} kata
              </p>
            </div>
            <div className="bg-teal-50 border border-teal-100 rounded-2xl p-3.5 col-span-1 sm:col-span-2">
              <p className="text-xs font-bold text-teal-700">Cerita Pendek Tamat</p>
              <p className="text-2xl font-display font-bold text-teal-900 mt-1">
                {progress.completedStoryIds.length}/{STORIES.length} cerita
              </p>
            </div>
          </div>

          <div className="bg-slate-50 border border-slate-100 rounded-2xl p-3.5 flex flex-col justify-between">
            <p className="text-xs font-bold text-slate-600 mb-2">
              Kalender Belajar 7 Hari Terakhir
            </p>
            <div className="grid grid-cols-7 gap-1.5">
              {last7Days.map((d) => {
                const active = progress.activeDates.includes(d.dateStr);
                return (
                  <div
                    key={d.dateStr}
                    className={`rounded-xl py-2.5 flex flex-col items-center justify-center text-xs font-bold ${
                      active
                        ? 'bg-emerald-500 text-white shadow-sm'
                        : 'bg-white text-slate-400 border border-slate-200'
                    }`}
                  >
                    <span>{d.label}</span>
                    <span className="mt-0.5 text-[11px]">
                      {active ? <Check className="w-3.5 h-3.5" /> : '–'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Unit Mastery Breakdown */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {UNITS.map((unit) => {
            const mastered = unit.words.filter((w) =>
              progress.masteredWordIds.includes(w.id)
            ).length;
            const pct = Math.round((mastered / unit.words.length) * 100);
            const bestStars = progress.unitBestStars[unit.id] ?? 0;

            return (
              <div
                key={unit.id}
                className="rounded-2xl border border-slate-200 p-3.5 space-y-2"
              >
                <div className="flex items-center justify-between text-sm">
                  <span className="font-bold text-slate-800 flex items-center gap-1.5">
                    <span>{unit.emoji}</span> {unit.titleId}
                  </span>
                  <span className="text-xs font-bold text-slate-500">
                    {mastered}/{unit.words.length} kata{' '}
                    {bestStars > 0 && (
                      <span className="ml-1 text-amber-500">
                        {'⭐'.repeat(bestStars)}
                      </span>
                    )}
                  </span>
                </div>
                <div className="h-2.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full bg-gradient-to-r ${unit.gradientFrom} ${unit.gradientTo} rounded-full transition-all`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
