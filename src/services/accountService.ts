import {
  createEmptyDailyProgress,
  DEFAULT_PROGRESS,
  getLevelInfo,
} from '../data/gamification';
import {
  AccountSession,
  BackendMode,
  KnownAccountPreview,
  LeaderboardEntry,
  UserProgress,
} from '../types/learning';

const SHEET_URL_STORAGE_KEY = 'bintang-english-sheet-url-v1';
const SESSION_STORAGE_KEY = 'bintang-english-active-session-v1';
const KNOWN_ACCOUNTS_KEY = 'bintang-english-known-accounts-v1';
const LOCAL_ACCOUNTS_DB_KEY = 'bintang-english-local-accounts-v1';
const ACCOUNT_PROGRESS_CACHE_PREFIX = 'bintang-english-acct-progress-v1:';

interface LocalStoredAccount {
  username: string;
  displayName: string;
  avatarEmoji: string;
  salt: string;
  pinHash: string;
  sessionToken: string;
  progress: UserProgress;
  updatedAt: string;
}

export interface AuthResponse {
  ok: boolean;
  error?: string;
  user?: AccountSession;
  progress?: UserProgress;
  leaderboard?: LeaderboardEntry[];
}

export interface LeaderboardResponse {
  ok: boolean;
  error?: string;
  leaderboard: LeaderboardEntry[];
}

export function createFreshProgress(displayName: string): UserProgress {
  return {
    ...DEFAULT_PROGRESS,
    childName: displayName.trim().slice(0, 24) || 'Bintang',
    dailyProgress: createEmptyDailyProgress(),
  };
}

export function normalizeProgressObject(
  raw: Partial<UserProgress> | null | undefined,
  fallbackName = 'Bintang'
): UserProgress {
  const base = createFreshProgress(fallbackName);
  if (!raw || typeof raw !== 'object') return base;
  return {
    ...base,
    ...raw,
    childName:
      typeof raw.childName === 'string' && raw.childName.trim()
        ? raw.childName.trim().slice(0, 24)
        : base.childName,
    masteredWordIds: Array.isArray(raw.masteredWordIds)
      ? raw.masteredWordIds
      : [],
    practicedPhonicsIds: Array.isArray(raw.practicedPhonicsIds)
      ? raw.practicedPhonicsIds
      : [],
    practicedSpeakingIds: Array.isArray(raw.practicedSpeakingIds)
      ? raw.practicedSpeakingIds
      : [],
    completedStoryIds: Array.isArray(raw.completedStoryIds)
      ? raw.completedStoryIds
      : [],
    activeDates: Array.isArray(raw.activeDates) ? raw.activeDates : [],
    unlockedAccessoryIds: Array.isArray(raw.unlockedAccessoryIds)
      ? raw.unlockedAccessoryIds
      : [],
    unlockedBadgeIds: Array.isArray(raw.unlockedBadgeIds)
      ? raw.unlockedBadgeIds
      : [],
    recentSessions: Array.isArray(raw.recentSessions)
      ? raw.recentSessions
      : [],
    unitBestStars: raw.unitBestStars ?? {},
    equippedAccessories: {
      ...base.equippedAccessories,
      ...(raw.equippedAccessories ?? {}),
    },
    dailyProgress: raw.dailyProgress
      ? {
          ...createEmptyDailyProgress(),
          ...raw.dailyProgress,
          claimedQuestIds: Array.isArray(raw.dailyProgress.claimedQuestIds)
            ? raw.dailyProgress.claimedQuestIds
            : [],
        }
      : createEmptyDailyProgress(),
  };
}

export function getEnvSheetUrl(): string {
  const envUrl = import.meta.env.VITE_APPS_SCRIPT_URL;
  return typeof envUrl === 'string' ? envUrl.trim() : '';
}

export function getConfiguredSheetUrl(): string {
  if (typeof window !== 'undefined') {
    const saved = window.localStorage.getItem(SHEET_URL_STORAGE_KEY);
    if (saved && saved.trim()) return saved.trim();
  }
  return getEnvSheetUrl();
}

export function setConfiguredSheetUrl(url: string): void {
  if (typeof window === 'undefined') return;
  const trimmed = url.trim();
  if (!trimmed) {
    window.localStorage.removeItem(SHEET_URL_STORAGE_KEY);
  } else {
    window.localStorage.setItem(SHEET_URL_STORAGE_KEY, trimmed);
  }
}

export function getBackendMode(): BackendMode {
  return getConfiguredSheetUrl() ? 'google-sheets' : 'local';
}

export function isValidAppsScriptUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return (
      parsed.protocol === 'https:' &&
      (parsed.hostname === 'script.google.com' ||
        parsed.hostname === 'script.googleusercontent.com')
    );
  } catch {
    return false;
  }
}

function getStoredSession(): AccountSession | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AccountSession;
    if (!parsed?.username || !parsed?.sessionToken) return null;
    return parsed;
  } catch {
    return null;
  }
}

function saveStoredSession(session: AccountSession | null): void {
  if (typeof window === 'undefined') return;
  if (!session) {
    window.localStorage.removeItem(SESSION_STORAGE_KEY);
    return;
  }
  window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
  upsertKnownAccount({
    username: session.username,
    displayName: session.displayName,
    avatarEmoji: session.avatarEmoji,
  });
}

export function getKnownLocalProfiles(): KnownAccountPreview[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(KNOWN_ACCOUNTS_KEY);
    const list = raw ? (JSON.parse(raw) as KnownAccountPreview[]) : [];
    // Also merge any local accounts so newly registered ones appear cleanly
    const localRaw = window.localStorage.getItem(LOCAL_ACCOUNTS_DB_KEY);
    const localMap = localRaw
      ? (JSON.parse(localRaw) as Record<string, LocalStoredAccount>)
      : {};
    const merged = new Map<string, KnownAccountPreview>();
    for (const item of list) {
      if (item?.username) merged.set(item.username, item);
    }
    if (getBackendMode() === 'local') {
      for (const acct of Object.values(localMap)) {
        merged.set(acct.username, {
          username: acct.username,
          displayName: acct.displayName,
          avatarEmoji: acct.avatarEmoji,
        });
      }
    }
    return Array.from(merged.values());
  } catch {
    return [];
  }
}

function upsertKnownAccount(preview: KnownAccountPreview): void {
  if (typeof window === 'undefined') return;
  try {
    const raw = window.localStorage.getItem(KNOWN_ACCOUNTS_KEY);
    const list = raw ? (JSON.parse(raw) as KnownAccountPreview[]) : [];
    const filtered = list.filter((x) => x.username !== preview.username);
    window.localStorage.setItem(
      KNOWN_ACCOUNTS_KEY,
      JSON.stringify([preview, ...filtered].slice(0, 10))
    );
  } catch {
    // Ignore
  }
}

function saveCachedAccountProgress(username: string, progress: UserProgress): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      `${ACCOUNT_PROGRESS_CACHE_PREFIX}${username}`,
      JSON.stringify(progress)
    );
  } catch {
    // Ignore
  }
}

function loadCachedAccountProgress(username: string): UserProgress | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(
      `${ACCOUNT_PROGRESS_CACHE_PREFIX}${username}`
    );
    if (!raw) return null;
    return normalizeProgressObject(JSON.parse(raw) as Partial<UserProgress>);
  } catch {
    return null;
  }
}

function loadLocalAccountsDb(): Record<string, LocalStoredAccount> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.localStorage.getItem(LOCAL_ACCOUNTS_DB_KEY);
    return raw ? (JSON.parse(raw) as Record<string, LocalStoredAccount>) : {};
  } catch {
    return {};
  }
}

function saveLocalAccountsDb(db: Record<string, LocalStoredAccount>): void {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(LOCAL_ACCOUNTS_DB_KEY, JSON.stringify(db));
}

async function hashPinWithSalt(salt: string, pin: string): Promise<string> {
  const input = `${salt}:${pin}`;
  if (typeof window !== 'undefined' && window.crypto?.subtle) {
    try {
      const encoded = new TextEncoder().encode(input);
      const buf = await window.crypto.subtle.digest('SHA-256', encoded);
      return Array.from(new Uint8Array(buf))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    } catch {
      // Fallback below
    }
  }
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `fnv-${(hash >>> 0).toString(16)}`;
}

function generateId(): string {
  if (typeof window !== 'undefined' && window.crypto?.randomUUID) {
    return window.crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function buildLocalLeaderboard(
  db: Record<string, LocalStoredAccount>
): LeaderboardEntry[] {
  return Object.values(db)
    .map((acct) => {
      const p = normalizeProgressObject(acct.progress, acct.displayName);
      return {
        username: acct.username,
        displayName: p.childName || acct.displayName,
        avatarEmoji: acct.avatarEmoji || '🦉',
        stars: p.stars,
        coins: p.coins,
        xp: p.xp,
        level: getLevelInfo(p.xp).current.level,
        streakDays: p.streakDays,
        masteredCount: p.masteredWordIds.length,
        storiesCount: p.completedStoryIds.length,
        quizzesCount: p.quizzesCompleted,
        updatedAt: acct.updatedAt,
      };
    })
    .sort((a, b) => (b.xp !== a.xp ? b.xp - a.xp : b.stars - a.stars));
}

async function postToAppsScript<T>(
  url: string,
  payload: Record<string, unknown>
): Promise<T> {
  // Use text/plain to prevent CORS preflight OPTIONS requests in Google Apps Script Web Apps
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(payload),
    redirect: 'follow',
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  return (await res.json()) as T;
}

async function getFromAppsScript<T>(
  url: string,
  params: Record<string, string>
): Promise<T> {
  const target = new URL(url);
  for (const [k, v] of Object.entries(params)) {
    target.searchParams.set(k, v);
  }
  const res = await fetch(target.toString(), {
    method: 'GET',
    redirect: 'follow',
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  return (await res.json()) as T;
}

export async function pingSheetConnection(url: string): Promise<{
  ok: boolean;
  totalAccounts?: number;
  error?: string;
}> {
  if (!isValidAppsScriptUrl(url)) {
    return {
      ok: false,
      error:
        'URL tidak valid. Pastikan memakai URL Web App Google Apps Script (https://script.google.com/macros/s/.../exec).',
    };
  }
  try {
    const data = await getFromAppsScript<{
      ok: boolean;
      totalAccounts?: number;
      error?: string;
    }>(url.trim(), { action: 'ping' });
    if (!data.ok) {
      return {
        ok: false,
        error: data.error ?? 'Apps Script merespons dengan error.',
      };
    }
    return { ok: true, totalAccounts: data.totalAccounts ?? 0 };
  } catch {
    return {
      ok: false,
      error:
        'Gagal terhubung ke Google Sheets. Pastikan Deploy sebagai Web App dengan akses "Anyone".',
    };
  }
}

export async function registerAccount(params: {
  username: string;
  displayName: string;
  avatarEmoji: string;
  pin: string;
}): Promise<AuthResponse> {
  const username = params.username.toLowerCase().trim();
  const displayName = params.displayName.trim().slice(0, 24);
  const avatarEmoji = params.avatarEmoji || '🦉';
  const pin = params.pin.trim();

  if (!/^[a-z0-9_]{3,20}$/.test(username)) {
    return {
      ok: false,
      error:
        'Username harus 3–20 karakter huruf kecil, angka, atau garis bawah (_), tanpa spasi.',
    };
  }
  if (!displayName) {
    return { ok: false, error: 'Nama panggilan anak wajib diisi.' };
  }
  if (!/^\d{4,6}$/.test(pin)) {
    return { ok: false, error: 'PIN harus berupa 4 sampai 6 angka.' };
  }

  const initialProgress = createFreshProgress(displayName);
  const sheetUrl = getConfiguredSheetUrl();

  if (sheetUrl) {
    try {
      const resp = await postToAppsScript<AuthResponse>(sheetUrl, {
        action: 'register',
        username,
        displayName,
        avatarEmoji,
        pin,
        initialProgress,
      });
      if (!resp.ok || !resp.user) {
        return { ok: false, error: resp.error ?? 'Gagal mendaftar akun.' };
      }
      const cleanProgress = normalizeProgressObject(
        resp.progress,
        resp.user.displayName
      );
      saveStoredSession(resp.user);
      saveCachedAccountProgress(resp.user.username, cleanProgress);
      return {
        ok: true,
        user: resp.user,
        progress: cleanProgress,
        leaderboard: resp.leaderboard ?? [],
      };
    } catch {
      return {
        ok: false,
        error:
          'Tidak bisa menghubungi Google Sheets. Periksa koneksi internet atau pengaturan URL Web App.',
      };
    }
  }

  // Local multi-account database fallback
  const db = loadLocalAccountsDb();
  if (db[username]) {
    return {
      ok: false,
      error: 'Username sudah dipakai. Silakan pilih username lain ya!',
    };
  }

  const salt = generateId();
  const pinHash = await hashPinWithSalt(salt, pin);
  const sessionToken = generateId();
  const nowIso = new Date().toISOString();

  db[username] = {
    username,
    displayName,
    avatarEmoji,
    salt,
    pinHash,
    sessionToken,
    progress: initialProgress,
    updatedAt: nowIso,
  };
  saveLocalAccountsDb(db);

  const user: AccountSession = {
    username,
    displayName,
    avatarEmoji,
    sessionToken,
  };
  saveStoredSession(user);

  return {
    ok: true,
    user,
    progress: initialProgress,
    leaderboard: buildLocalLeaderboard(db),
  };
}

export async function loginAccount(params: {
  username: string;
  pin: string;
}): Promise<AuthResponse> {
  const username = params.username.toLowerCase().trim();
  const pin = params.pin.trim();

  if (!username || !pin) {
    return { ok: false, error: 'Masukkan username dan PIN terlebih dahulu.' };
  }

  const sheetUrl = getConfiguredSheetUrl();
  if (sheetUrl) {
    try {
      const resp = await postToAppsScript<AuthResponse>(sheetUrl, {
        action: 'login',
        username,
        pin,
      });
      if (!resp.ok || !resp.user) {
        return { ok: false, error: resp.error ?? 'Login gagal.' };
      }
      const cleanProgress = normalizeProgressObject(
        resp.progress,
        resp.user.displayName
      );
      saveStoredSession(resp.user);
      saveCachedAccountProgress(resp.user.username, cleanProgress);
      return {
        ok: true,
        user: resp.user,
        progress: cleanProgress,
        leaderboard: resp.leaderboard ?? [],
      };
    } catch {
      return {
        ok: false,
        error:
          'Gagal terhubung ke Google Sheets. Periksa koneksi internet atau URL Web App.',
      };
    }
  }

  const db = loadLocalAccountsDb();
  const acct = db[username];
  if (!acct) {
    return {
      ok: false,
      error: 'Username tidak ditemukan. Cek ejaan atau buat akun baru!',
    };
  }

  const candidateHash = await hashPinWithSalt(acct.salt, pin);
  if (candidateHash !== acct.pinHash) {
    return {
      ok: false,
      error: 'PIN salah! Coba ingat lagi PIN 4–6 angka milikmu.',
    };
  }

  const nextToken = generateId();
  acct.sessionToken = nextToken;
  saveLocalAccountsDb(db);

  const user: AccountSession = {
    username: acct.username,
    displayName: acct.displayName,
    avatarEmoji: acct.avatarEmoji,
    sessionToken: nextToken,
  };
  saveStoredSession(user);

  return {
    ok: true,
    user,
    progress: normalizeProgressObject(acct.progress, acct.displayName),
    leaderboard: buildLocalLeaderboard(db),
  };
}

export async function restoreSavedSession(): Promise<AuthResponse> {
  const stored = getStoredSession();
  if (!stored) {
    return { ok: false };
  }

  const sheetUrl = getConfiguredSheetUrl();
  if (sheetUrl) {
    try {
      const resp = await postToAppsScript<AuthResponse>(sheetUrl, {
        action: 'restore',
        username: stored.username,
        sessionToken: stored.sessionToken,
      });
      if (resp.ok && resp.user) {
        const clean = normalizeProgressObject(
          resp.progress,
          resp.user.displayName
        );
        saveStoredSession(resp.user);
        saveCachedAccountProgress(resp.user.username, clean);
        return {
          ok: true,
          user: resp.user,
          progress: clean,
          leaderboard: resp.leaderboard ?? [],
        };
      }
      // Token invalid/expired
      saveStoredSession(null);
      return { ok: false, error: resp.error };
    } catch {
      // Offline fallback using local cached progress for this user
      const cached = loadCachedAccountProgress(stored.username);
      if (cached) {
        return {
          ok: true,
          user: stored,
          progress: cached,
          leaderboard: [],
        };
      }
      return { ok: false };
    }
  }

  const db = loadLocalAccountsDb();
  const acct = db[stored.username];
  if (!acct || acct.sessionToken !== stored.sessionToken) {
    saveStoredSession(null);
    return { ok: false };
  }
  return {
    ok: true,
    user: stored,
    progress: normalizeProgressObject(acct.progress, acct.displayName),
    leaderboard: buildLocalLeaderboard(db),
  };
}

export async function syncAccountProgress(
  session: AccountSession,
  progress: UserProgress
): Promise<LeaderboardResponse> {
  saveCachedAccountProgress(session.username, progress);

  const sheetUrl = getConfiguredSheetUrl();
  if (sheetUrl) {
    try {
      const resp = await postToAppsScript<{
        ok: boolean;
        leaderboard?: LeaderboardEntry[];
        error?: string;
      }>(sheetUrl, {
        action: 'sync',
        username: session.username,
        sessionToken: session.sessionToken,
        avatarEmoji: session.avatarEmoji,
        progress,
      });
      if (!resp.ok) {
        return { ok: false, error: resp.error, leaderboard: [] };
      }
      return { ok: true, leaderboard: resp.leaderboard ?? [] };
    } catch {
      return {
        ok: false,
        error: 'Gagal menyinkronkan ke Google Sheets.',
        leaderboard: [],
      };
    }
  }

  const db = loadLocalAccountsDb();
  const acct = db[session.username];
  if (acct) {
    acct.displayName = progress.childName || acct.displayName;
    acct.avatarEmoji = session.avatarEmoji || acct.avatarEmoji;
    acct.progress = progress;
    acct.updatedAt = new Date().toISOString();
    saveLocalAccountsDb(db);
    saveStoredSession({
      ...session,
      displayName: acct.displayName,
    });
  }
  return { ok: true, leaderboard: buildLocalLeaderboard(db) };
}

export async function fetchLeaderboard(): Promise<LeaderboardResponse> {
  const sheetUrl = getConfiguredSheetUrl();
  if (sheetUrl) {
    try {
      const resp = await getFromAppsScript<LeaderboardResponse>(sheetUrl, {
        action: 'leaderboard',
      });
      return {
        ok: Boolean(resp.ok),
        error: resp.error,
        leaderboard: resp.leaderboard ?? [],
      };
    } catch {
      return {
        ok: false,
        error: 'Tidak dapat memuat peringkat dari Google Sheets.',
        leaderboard: [],
      };
    }
  }

  const db = loadLocalAccountsDb();
  return { ok: true, leaderboard: buildLocalLeaderboard(db) };
}

export function logoutSession(): void {
  saveStoredSession(null);
}

export function clearLocalAccountsData(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(LOCAL_ACCOUNTS_DB_KEY);
    window.localStorage.removeItem(KNOWN_ACCOUNTS_KEY);
    window.localStorage.removeItem(SESSION_STORAGE_KEY);
    const keysToRemove: string[] = [];
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i);
      if (k && k.startsWith(ACCOUNT_PROGRESS_CACHE_PREFIX)) {
        keysToRemove.push(k);
      }
    }
    keysToRemove.forEach((k) => window.localStorage.removeItem(k));
  } catch {
    // Ignore
  }
}
