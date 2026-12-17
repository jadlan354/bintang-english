import React, { useEffect, useState } from 'react';
import {
  Cloud,
  Eye,
  EyeOff,
  HardDrive,
  Loader2,
  LogIn,
  Settings,
  Star,
  Trophy,
  UserPlus,
} from 'lucide-react';
import { AVATAR_CHOICES } from '../data/gamification';
import {
  clearLocalAccountsData,
  fetchLeaderboard,
  getBackendMode,
  getKnownLocalProfiles,
  loginAccount,
  registerAccount,
} from '../services/accountService';
import {
  AccountSession,
  KnownAccountPreview,
  LeaderboardEntry,
  UserProgress,
} from '../types/learning';
import { OwlMascot } from './OwlMascot';
import { SheetConfigModal } from './SheetConfigModal';

interface AuthViewProps {
  onAuthenticated: (
    user: AccountSession,
    progress: UserProgress,
    leaderboard: LeaderboardEntry[]
  ) => void;
}

export const AuthView: React.FC<AuthViewProps> = ({ onAuthenticated }) => {
  const [tab, setTab] = useState<'login' | 'register'>('login');
  const [backendMode, setBackendMode] = useState(getBackendMode());
  const [sheetModalOpen, setSheetModalOpen] = useState(false);

  const [knownProfiles, setKnownProfiles] = useState<KnownAccountPreview[]>(() =>
    getKnownLocalProfiles()
  );
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [loadingBoard, setLoadingBoard] = useState(false);

  // Login form state
  const [loginUsername, setLoginUsername] = useState('');
  const [loginPin, setLoginPin] = useState('');
  const [showLoginPin, setShowLoginPin] = useState(false);

  // Register form state
  const [regName, setRegName] = useState('');
  const [regUsername, setRegUsername] = useState('');
  const [regAvatar, setRegAvatar] = useState(AVATAR_CHOICES[0]);
  const [regPin, setRegPin] = useState('');
  const [regPinConfirm, setRegPinConfirm] = useState('');
  const [showRegPin, setShowRegPin] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmClearLocal, setConfirmClearLocal] = useState(false);

  const refreshData = async () => {
    setBackendMode(getBackendMode());
    setKnownProfiles(getKnownLocalProfiles());
    setLoadingBoard(true);
    const res = await fetchLeaderboard();
    setLoadingBoard(false);
    if (res.ok) {
      setLeaderboard(res.leaderboard);
    }
  };

  useEffect(() => {
    refreshData();
  }, []);

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSubmitting(true);
    const res = await loginAccount({
      username: loginUsername,
      pin: loginPin,
    });
    setSubmitting(false);

    if (!res.ok || !res.user || !res.progress) {
      setErrorMsg(res.error ?? 'Gagal masuk ke akun.');
      return;
    }

    onAuthenticated(res.user, res.progress, res.leaderboard ?? []);
  };

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (regPin !== regPinConfirm) {
      setErrorMsg('Konfirmasi PIN tidak sama. Pastikan kedua PIN sama persis ya!');
      return;
    }

    setSubmitting(true);
    const res = await registerAccount({
      username: regUsername,
      displayName: regName,
      avatarEmoji: regAvatar,
      pin: regPin,
    });
    setSubmitting(false);

    if (!res.ok || !res.user || !res.progress) {
      setErrorMsg(res.error ?? 'Gagal membuat akun baru.');
      return;
    }

    onAuthenticated(res.user, res.progress, res.leaderboard ?? []);
  };

  const handleRegNameChange = (val: string) => {
    setRegName(val);
    if (!regUsername) {
      // Friendly placeholder suggestion only; keep user in control
    }
  };

  return (
    <div className="min-h-screen bg-[#FFFBF2] py-6 px-4 flex flex-col items-center justify-center">
      <div className="max-w-5xl w-full space-y-6 animate-pop-in">
        {/* Top Hero Strip */}
        <div className="bg-gradient-to-r from-indigo-600 via-indigo-600 to-sky-500 text-white rounded-[2rem] p-5 sm:p-7 shadow-lg flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-4 text-center sm:text-left">
            <div className="bg-white/15 backdrop-blur rounded-3xl p-2 shrink-0">
              <OwlMascot mood="excited" size="md" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold leading-tight">
                Bintang English 🌟
              </h1>
              <p className="text-indigo-100 text-xs sm:text-sm mt-0.5">
                Masuk dengan akunmu sendiri untuk menyimpan Bintang &amp; bersaing di papan peringkat!
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setSheetModalOpen(true)}
            className="btn-chunky shrink-0 inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-white/15 hover:bg-white/25 border border-white/30 text-white text-xs sm:text-sm font-bold cursor-pointer"
          >
            {backendMode === 'google-sheets' ? (
              <>
                <Cloud className="w-4 h-4 text-emerald-300" />
                <span>Database: Google Sheets</span>
              </>
            ) : (
              <>
                <HardDrive className="w-4 h-4 text-amber-300" />
                <span>Mode Lokal (Atur Google Sheet)</span>
              </>
            )}
            <Settings className="w-4 h-4 opacity-80" />
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 items-start">
          {/* Login / Register Card */}
          <div className="lg:col-span-3 bg-white rounded-[2rem] p-6 sm:p-7 border-4 border-indigo-100 shadow-lg space-y-5">
            <div className="grid grid-cols-2 bg-slate-100 p-1.5 rounded-2xl gap-1">
              <button
                type="button"
                onClick={() => {
                  setTab('login');
                  setErrorMsg(null);
                }}
                className={`inline-flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-bold cursor-pointer transition ${
                  tab === 'login'
                    ? 'bg-white text-indigo-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <LogIn className="w-4 h-4" />
                Masuk Akun
              </button>
              <button
                type="button"
                onClick={() => {
                  setTab('register');
                  setErrorMsg(null);
                }}
                className={`inline-flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-bold cursor-pointer transition ${
                  tab === 'register'
                    ? 'bg-white text-indigo-700 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <UserPlus className="w-4 h-4" />
                Daftar Baru
              </button>
            </div>

            {errorMsg && (
              <div className="rounded-2xl bg-rose-50 border-2 border-rose-200 px-4 py-3 text-sm font-bold text-rose-700">
                {errorMsg}
              </div>
            )}

            {tab === 'login' ? (
              <form onSubmit={handleLoginSubmit} className="space-y-4">
                {knownProfiles.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-xs font-bold text-slate-500">
                      Pilih cepat akun yang pernah masuk di perangkat ini:
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {knownProfiles.map((kp) => {
                        const active = loginUsername === kp.username;
                        return (
                          <button
                            key={kp.username}
                            type="button"
                            onClick={() => {
                              setLoginUsername(kp.username);
                              setErrorMsg(null);
                            }}
                            className={`inline-flex items-center gap-2 px-3 py-2 rounded-2xl border-2 text-xs font-bold cursor-pointer transition ${
                              active
                                ? 'bg-indigo-50 border-indigo-400 text-indigo-900'
                                : 'bg-slate-50 border-slate-200 hover:border-indigo-300 text-slate-700'
                            }`}
                          >
                            <span className="text-lg">{kp.avatarEmoji}</span>
                            <span>{kp.displayName}</span>
                            <span className="text-slate-400">@{kp.username}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div>
                  <label
                    htmlFor="login-username"
                    className="block text-sm font-bold text-slate-700 mb-1.5"
                  >
                    Username
                  </label>
                  <input
                    id="login-username"
                    type="text"
                    required
                    value={loginUsername}
                    onChange={(e) =>
                      setLoginUsername(e.target.value.toLowerCase().replace(/\s/g, ''))
                    }
                    placeholder="Contoh: raka12"
                    className="w-full px-4 py-3 rounded-2xl border-2 border-slate-200 focus:border-indigo-500 outline-none font-semibold text-slate-900"
                  />
                </div>

                <div>
                  <label
                    htmlFor="login-pin"
                    className="block text-sm font-bold text-slate-700 mb-1.5"
                  >
                    PIN Rahasia (4–6 Angka)
                  </label>
                  <div className="relative">
                    <input
                      id="login-pin"
                      type={showLoginPin ? 'text' : 'password'}
                      inputMode="numeric"
                      pattern="\d{4,6}"
                      maxLength={6}
                      required
                      value={loginPin}
                      onChange={(e) =>
                        setLoginPin(e.target.value.replace(/\D/g, '').slice(0, 6))
                      }
                      placeholder="Masukkan PIN 4–6 angka"
                      className="w-full px-4 py-3 pr-12 rounded-2xl border-2 border-slate-200 focus:border-indigo-500 outline-none font-bold tracking-widest text-slate-900"
                    />
                    <button
                      type="button"
                      onClick={() => setShowLoginPin((s) => !s)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-slate-700 cursor-pointer"
                      aria-label="Lihat atau sembunyikan PIN"
                    >
                      {showLoginPin ? (
                        <EyeOff className="w-5 h-5" />
                      ) : (
                        <Eye className="w-5 h-5" />
                      )}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-chunky w-full py-3.5 rounded-2xl bg-indigo-600 hover:bg-indigo-500 disabled:bg-slate-300 text-white font-bold text-base border-b-4 border-indigo-800 cursor-pointer inline-flex items-center justify-center gap-2"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      Sedang Masuk...
                    </>
                  ) : (
                    <>
                      <LogIn className="w-5 h-5" />
                      Masuk &amp; Mulai Belajar
                    </>
                  )}
                </button>
              </form>
            ) : (
              <form onSubmit={handleRegisterSubmit} className="space-y-4">
                <div>
                  <p className="block text-sm font-bold text-slate-700 mb-2">
                    1. Pilih Avatar Pilihanmu:
                  </p>
                  <div className="grid grid-cols-6 gap-2">
                    {AVATAR_CHOICES.map((emoji) => (
                      <button
                        key={emoji}
                        type="button"
                        onClick={() => setRegAvatar(emoji)}
                        className={`h-11 rounded-2xl text-2xl border-2 cursor-pointer transition ${
                          regAvatar === emoji
                            ? 'bg-indigo-50 border-indigo-500 scale-105 shadow-sm'
                            : 'bg-slate-50 border-slate-200 hover:border-indigo-300'
                        }`}
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="reg-name"
                      className="block text-sm font-bold text-slate-700 mb-1"
                    >
                      2. Nama Panggilan
                    </label>
                    <input
                      id="reg-name"
                      type="text"
                      required
                      maxLength={24}
                      value={regName}
                      onChange={(e) => handleRegNameChange(e.target.value)}
                      placeholder="Contoh: Raka"
                      className="w-full px-4 py-2.5 rounded-2xl border-2 border-slate-200 focus:border-indigo-500 outline-none font-semibold text-slate-900"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="reg-username"
                      className="block text-sm font-bold text-slate-700 mb-1"
                    >
                      3. Username (tanpa spasi)
                    </label>
                    <input
                      id="reg-username"
                      type="text"
                      required
                      maxLength={20}
                      value={regUsername}
                      onChange={(e) =>
                        setRegUsername(
                          e.target.value
                            .toLowerCase()
                            .replace(/[^a-z0-9_]/g, '')
                        )
                      }
                      placeholder="Contoh: raka_sd3"
                      className="w-full px-4 py-2.5 rounded-2xl border-2 border-slate-200 focus:border-indigo-500 outline-none font-semibold text-slate-900"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="reg-pin"
                      className="block text-sm font-bold text-slate-700 mb-1"
                    >
                      4. Buat PIN (4–6 Angka)
                    </label>
                    <div className="relative">
                      <input
                        id="reg-pin"
                        type={showRegPin ? 'text' : 'password'}
                        inputMode="numeric"
                        maxLength={6}
                        required
                        value={regPin}
                        onChange={(e) =>
                          setRegPin(e.target.value.replace(/\D/g, '').slice(0, 6))
                        }
                        placeholder="Misal: 1234"
                        className="w-full px-4 py-2.5 pr-10 rounded-2xl border-2 border-slate-200 focus:border-indigo-500 outline-none font-bold tracking-widest text-slate-900"
                      />
                      <button
                        type="button"
                        onClick={() => setShowRegPin((s) => !s)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-700 cursor-pointer"
                        aria-label="Lihat PIN"
                      >
                        {showRegPin ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="reg-pin-confirm"
                      className="block text-sm font-bold text-slate-700 mb-1"
                    >
                      5. Ulangi PIN
                    </label>
                    <input
                      id="reg-pin-confirm"
                      type={showRegPin ? 'text' : 'password'}
                      inputMode="numeric"
                      maxLength={6}
                      required
                      value={regPinConfirm}
                      onChange={(e) =>
                        setRegPinConfirm(
                          e.target.value.replace(/\D/g, '').slice(0, 6)
                        )
                      }
                      placeholder="Ketik ulang PIN"
                      className="w-full px-4 py-2.5 rounded-2xl border-2 border-slate-200 focus:border-indigo-500 outline-none font-bold tracking-widest text-slate-900"
                    />
                  </div>
                </div>

                <p className="text-xs text-slate-500 font-semibold bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
                  ✨ Akun baru otomatis dimulai dari 0 Bintang &amp; mendapat hadiah sambutan 20 Koin Belajar!
                </p>

                <button
                  type="submit"
                  disabled={submitting}
                  className="btn-chunky w-full py-3.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-300 text-white font-bold text-base border-b-4 border-emerald-700 cursor-pointer inline-flex items-center justify-center gap-2"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      Mendaftarkan Akun...
                    </>
                  ) : (
                    <>
                      <UserPlus className="w-5 h-5" />
                      Buat Akun &amp; Mulai Belajar
                    </>
                  )}
                </button>
              </form>
            )}
          </div>

          {/* Live Leaderboard Preview */}
          <div className="lg:col-span-2 bg-white rounded-[2rem] p-6 border-2 border-amber-100 shadow-md space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                  <Trophy className="w-5 h-5 text-amber-500" />
                  Peringkat Akun
                </h2>
                <p className="text-xs text-slate-500">
                  {backendMode === 'google-sheets'
                    ? 'Data langsung dari Google Sheets'
                    : 'Peringkat akun di perangkat ini'}
                </p>
              </div>
              {loadingBoard && (
                <Loader2 className="w-4 h-4 animate-spin text-indigo-600" />
              )}
            </div>

            {leaderboard.length === 0 ? (
              <div className="rounded-2xl bg-slate-50 border border-slate-200 p-5 text-center space-y-2">
                <p className="text-3xl">🏆</p>
                <p className="text-sm font-bold text-slate-700">
                  Belum ada akun yang terdaftar!
                </p>
                <p className="text-xs text-slate-500">
                  Daftar akun pertamamu di sebelah kiri dan jadilah Peringkat #1 hari ini.
                </p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {leaderboard.slice(0, 6).map((entry, idx) => (
                  <div
                    key={entry.username}
                    className="rounded-2xl px-3.5 py-2.5 bg-slate-50 border border-slate-100 flex items-center justify-between gap-2"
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
                        {idx + 1}
                      </span>
                      <span className="text-xl">{entry.avatarEmoji}</span>
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-slate-900 truncate">
                          {entry.displayName}
                        </p>
                        <p className="text-[11px] text-slate-400 truncate">
                          @{entry.username} • Lv.{entry.level}
                        </p>
                      </div>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-display font-bold text-sm text-indigo-700">
                        {entry.xp} XP
                      </p>
                      <p className="text-[11px] font-bold text-amber-600 flex items-center justify-end gap-0.5">
                        <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                        {entry.stars}
                      </p>
                    </div>
                  </div>
                ))}

                {backendMode === 'local' && (
                  <div className="pt-2 border-t border-slate-100 flex justify-end">
                    {!confirmClearLocal ? (
                      <button
                        type="button"
                        onClick={() => setConfirmClearLocal(true)}
                        className="text-xs font-bold text-slate-400 hover:text-rose-600 cursor-pointer"
                      >
                        Reset Akun Lokal
                      </button>
                    ) : (
                      <div className="flex items-center gap-2 bg-rose-50 border border-rose-200 px-3 py-1.5 rounded-xl">
                        <span className="text-[11px] font-bold text-rose-800">
                          Hapus semua akun lokal?
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            clearLocalAccountsData();
                            setConfirmClearLocal(false);
                            setLoginUsername('');
                            setLoginPin('');
                            refreshData();
                          }}
                          className="px-2 py-0.5 rounded-lg bg-rose-600 text-white text-[11px] font-bold cursor-pointer"
                        >
                          Ya, Hapus
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmClearLocal(false)}
                          className="px-2 py-0.5 rounded-lg bg-white text-slate-700 text-[11px] font-bold cursor-pointer"
                        >
                          Batal
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      <SheetConfigModal
        isOpen={sheetModalOpen}
        onClose={() => setSheetModalOpen(false)}
        onConnectionChanged={refreshData}
      />
    </div>
  );
};
