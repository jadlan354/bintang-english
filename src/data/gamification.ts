import {
  AvatarAccessory,
  BadgeDefinition,
  DailyProgress,
  DailyQuestDefinition,
  UserProgress,
} from '../types/learning';

export const AVATAR_ACCESSORIES: AvatarAccessory[] = [
  {
    id: 'hat-cap',
    nameId: 'Topi Penjelajah',
    descriptionId: 'Topi biru keren untuk petualang kata!',
    emoji: '🧢',
    costCoins: 20,
    slot: 'hat',
  },
  {
    id: 'hat-crown',
    nameId: 'Mahkota Juara',
    descriptionId: 'Mahkota emas berkilau sang juara bahasa!',
    emoji: '👑',
    costCoins: 60,
    slot: 'hat',
  },
  {
    id: 'hat-grad',
    nameId: 'Topi Sarjana Cilik',
    descriptionId: 'Penanda anak pintar yang rajin belajar.',
    emoji: '🎓',
    costCoins: 45,
    slot: 'hat',
  },
  {
    id: 'glasses-star',
    nameId: 'Kacamata Keren',
    descriptionId: 'Bikin Bibi tampil gaya saat membaca!',
    emoji: '🕶️',
    costCoins: 30,
    slot: 'glasses',
  },
  {
    id: 'glasses-smart',
    nameId: 'Kacamata Pintar',
    descriptionId: 'Fokus belajar kosakata baru setiap hari.',
    emoji: '👓',
    costCoins: 25,
    slot: 'glasses',
  },
  {
    id: 'neck-bowtie',
    nameId: 'Dasi Kupu-kupu',
    descriptionId: 'Tampil rapi untuk sesi kuis besar!',
    emoji: '🎀',
    costCoins: 25,
    slot: 'neck',
  },
  {
    id: 'neck-medal',
    nameId: 'Medali Bintang',
    descriptionId: 'Medali kehormatan untuk anak hebat.',
    emoji: '🏅',
    costCoins: 50,
    slot: 'neck',
  },
  {
    id: 'buddy-star',
    nameId: 'Teman Bintang',
    descriptionId: 'Bintang kecil yang selalu menyemangatimu.',
    emoji: '🌟',
    costCoins: 35,
    slot: 'buddy',
  },
  {
    id: 'buddy-rocket',
    nameId: 'Roket Impian',
    descriptionId: 'Meluncur tinggi ke level bahasa Inggris!',
    emoji: '🚀',
    costCoins: 55,
    slot: 'buddy',
  },
];

export const BADGE_DEFINITIONS: BadgeDefinition[] = [
  {
    id: 'first-word',
    titleId: 'Langkah Pertama',
    descriptionId: 'Kuasai 5 kosakata bahasa Inggris pertamamu',
    emoji: '🌱',
    colorClass: 'bg-emerald-50 border-emerald-200 text-emerald-800',
  },
  {
    id: 'word-explorer',
    titleId: 'Penjelajah Kata',
    descriptionId: 'Kuasai 20 kosakata dari berbagai topik',
    emoji: '🧭',
    colorClass: 'bg-sky-50 border-sky-200 text-sky-800',
  },
  {
    id: 'vocab-champion',
    titleId: 'Juara Kosakata',
    descriptionId: 'Kuasai 40 kosakata bahasa Inggris!',
    emoji: '📚',
    colorClass: 'bg-indigo-50 border-indigo-200 text-indigo-800',
  },
  {
    id: 'phonics-fan',
    titleId: 'Ahli Bunyi Huruf',
    descriptionId: 'Latih 10 bunyi huruf atau gabungan huruf di Lab Phonics',
    emoji: '🔊',
    colorClass: 'bg-amber-50 border-amber-200 text-amber-800',
  },
  {
    id: 'speaking-star',
    titleId: 'Bintang Bicara',
    descriptionId: 'Berlatih mengucapkan 5 kata atau kalimat dengan suara keras',
    emoji: '🎤',
    colorClass: 'bg-pink-50 border-pink-200 text-pink-800',
  },
  {
    id: 'story-lover',
    titleId: 'Pembaca Cilik',
    descriptionId: 'Selesaikan 2 cerita pendek bergambar hingga tuntas',
    emoji: '📖',
    colorClass: 'bg-teal-50 border-teal-200 text-teal-800',
  },
  {
    id: 'quiz-starter',
    titleId: 'Pemberani Kuis',
    descriptionId: 'Selesaikan 3 kali mini-game kuis',
    emoji: '🎯',
    colorClass: 'bg-rose-50 border-rose-200 text-rose-800',
  },
  {
    id: 'perfect-score',
    titleId: 'Bintang Sempurna',
    descriptionId: 'Raih nilai 100% dalam sebuah sesi kuis!',
    emoji: '💯',
    colorClass: 'bg-yellow-50 border-yellow-300 text-yellow-800',
  },
  {
    id: 'star-collector',
    titleId: 'Kolektor 50 Bintang',
    descriptionId: 'Kumpulkan total 50 Bintang belajar',
    emoji: '⭐',
    colorClass: 'bg-purple-50 border-purple-200 text-purple-800',
  },
  {
    id: 'streak-3',
    titleId: 'Rajin 3 Hari',
    descriptionId: 'Belajar 3 hari berturut-turut tanpa putus',
    emoji: '🔥',
    colorClass: 'bg-orange-50 border-orange-200 text-orange-800',
  },
];

export const DAILY_QUESTS: DailyQuestDefinition[] = [
  {
    id: 'dq-words',
    titleId: 'Hafalkan 3 Kata Baru',
    descriptionId: 'Tandai 3 kata sebagai hafal lewat kartu atau kuis',
    emoji: '🃏',
    target: 3,
    rewardStars: 10,
    rewardCoins: 15,
    rewardXp: 25,
    metric: 'words',
  },
  {
    id: 'dq-speak-phonics',
    titleId: 'Latih 3 Bunyi / Bicara',
    descriptionId: 'Ucapkan 3 kata di Lab Bicara atau latih bunyi Phonics',
    emoji: '🎤',
    target: 3,
    rewardStars: 10,
    rewardCoins: 15,
    rewardXp: 25,
    metric: 'speakOrPhonics',
  },
  {
    id: 'dq-quiz-story',
    titleId: 'Tuntaskan 1 Kuis atau Cerita',
    descriptionId: 'Selesaikan 1 mini-game kuis atau 1 cerita bergambar',
    emoji: '🏆',
    target: 1,
    rewardStars: 15,
    rewardCoins: 20,
    rewardXp: 35,
    metric: 'quizOrStory',
  },
];

export interface LeagueRival {
  id: string;
  name: string;
  emoji: string;
  xp: number;
  titleId: string;
}

export const WEEKLY_LEAGUE_RIVALS: LeagueRival[] = [
  { id: 'r-momo', name: 'Momo si Monyet', emoji: '🐵', xp: 60, titleId: 'Pemula Ceria' },
  { id: 'r-toby', name: 'Toby si Penyu', emoji: '🐢', xp: 140, titleId: 'Penjelajah Kata' },
  { id: 'r-luna', name: 'Luna si Kelinci', emoji: '🐰', xp: 290, titleId: 'Petualang Cerdas' },
  { id: 'r-kiki', name: 'Kiki si Rubah', emoji: '🦊', xp: 520, titleId: 'Juara Bahasa' },
];

export const AVATAR_CHOICES: string[] = [
  '🦁',
  '🦊',
  '🐼',
  '🐰',
  '🐱',
  '🐶',
  '🐸',
  '🦄',
  '🐯',
  '🐨',
  '🚀',
  '🌟',
];

export interface LevelInfo {
  level: number;
  titleId: string;
  minXp: number;
  nextXp: number;
  badgeEmoji: string;
}

export const LEVELS: LevelInfo[] = [
  { level: 1, titleId: 'Pemula Ceria', minXp: 0, nextXp: 100, badgeEmoji: '🐣' },
  { level: 2, titleId: 'Penjelajah Kata', minXp: 100, nextXp: 250, badgeEmoji: '🦊' },
  { level: 3, titleId: 'Petualang Cerdas', minXp: 250, nextXp: 500, badgeEmoji: '🦉' },
  { level: 4, titleId: 'Juara Bahasa', minXp: 500, nextXp: 900, badgeEmoji: '🦁' },
  { level: 5, titleId: 'Master Bintang', minXp: 900, nextXp: 1500, badgeEmoji: '🚀' },
];

export function getLevelInfo(xp: number): {
  current: LevelInfo;
  progressPercent: number;
  xpToNext: number;
} {
  let current = LEVELS[0];
  for (const lvl of LEVELS) {
    if (xp >= lvl.minXp) {
      current = lvl;
    }
  }
  const span = Math.max(1, current.nextXp - current.minXp);
  const progress = Math.min(100, Math.max(0, ((xp - current.minXp) / span) * 100));
  const xpToNext = Math.max(0, current.nextXp - xp);
  return { current, progressPercent: progress, xpToNext };
}

export function getTodayDateStr(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function createEmptyDailyProgress(date = getTodayDateStr()): DailyProgress {
  return {
    date,
    wordsMasteredToday: 0,
    phonicsOrSpeakingToday: 0,
    quizzesToday: 0,
    storiesToday: 0,
    claimedQuestIds: [],
  };
}

export const DEFAULT_PROGRESS: UserProgress = {
  childName: 'Bintang',
  stars: 0,
  coins: 20, // Welcome gift
  xp: 0,
  streakDays: 0,
  lastActiveDate: null,
  activeDates: [],
  masteredWordIds: [],
  practicedPhonicsIds: [],
  practicedSpeakingIds: [],
  completedStoryIds: [],
  unitBestStars: {},
  quizzesCompleted: 0,
  totalQuestionsAnswered: 0,
  totalCorrectAnswers: 0,
  unlockedAccessoryIds: [],
  equippedAccessories: {
    hat: null,
    glasses: null,
    neck: null,
    buddy: null,
  },
  unlockedBadgeIds: [],
  recentSessions: [],
  dailyProgress: createEmptyDailyProgress(),
  speechRate: 0.9,
  sfxEnabled: true,
};
