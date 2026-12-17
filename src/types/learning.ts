export type DifficultyLevel = 'starter' | 'explorer' | 'champion';

export type LearningMode =
  | 'home'
  | 'units'
  | 'flashcards'
  | 'phonics'
  | 'speaking'
  | 'stories'
  | 'quiz'
  | 'progress';

export type QuizType = 'picture' | 'listening' | 'scramble' | 'sentence';

export interface VocabItem {
  id: string;
  word: string;
  meaningId: string;
  phoneticHint: string; // Kid-friendly Indonesian pronunciation hint
  ipa: string;
  emoji: string;
  colorTag?: string; // Optional hex swatch for color vocabulary
  partOfSpeech: 'noun' | 'verb' | 'adjective' | 'phrase' | 'number';
  exampleEn: string;
  exampleId: string;
  funFactId: string;
}

export interface SentenceChallenge {
  id: string;
  unitId: string;
  meaningId: string;
  englishWords: string[]; // Ordered target tokens
  hintId: string;
}

export interface Unit {
  id: string;
  titleId: string;
  titleEn: string;
  subtitleId: string;
  level: DifficultyLevel;
  gradeLabel: string;
  emoji: string;
  accentColor: string; // Tailwind theme token key
  gradientFrom: string;
  gradientTo: string;
  badgeColor: string;
  words: VocabItem[];
  sentences: SentenceChallenge[];
}

export interface PhonicsItem {
  id: string;
  symbol: string;
  type: 'letter' | 'digraph';
  soundHintId: string;
  speakText: string;
  exampleWord: string;
  exampleMeaningId: string;
  emoji: string;
  color: string;
}

export interface StoryLine {
  id: string;
  speaker: string;
  speakerEmoji: string;
  textEn: string;
  textId: string;
  sceneEmoji: string;
  keyWords?: { word: string; meaningId: string }[];
}

export interface StoryQuestion {
  id: string;
  questionId: string;
  options: string[];
  correctIndex: number;
  explanationId: string;
}

export interface Story {
  id: string;
  titleId: string;
  titleEn: string;
  subtitleId: string;
  level: DifficultyLevel;
  gradeLabel: string;
  coverEmoji: string;
  gradientFrom: string;
  gradientTo: string;
  lines: StoryLine[];
  questions: StoryQuestion[];
}

export interface DailyQuestDefinition {
  id: string;
  titleId: string;
  descriptionId: string;
  emoji: string;
  target: number;
  rewardStars: number;
  rewardCoins: number;
  rewardXp: number;
  metric: 'words' | 'speakOrPhonics' | 'quizOrStory';
}

export interface DailyProgress {
  date: string;
  wordsMasteredToday: number;
  phonicsOrSpeakingToday: number;
  quizzesToday: number;
  storiesToday: number;
  claimedQuestIds: string[];
}

export interface AvatarAccessory {
  id: string;
  nameId: string;
  descriptionId: string;
  emoji: string;
  costCoins: number;
  slot: 'hat' | 'glasses' | 'neck' | 'buddy';
}

export interface BadgeDefinition {
  id: string;
  titleId: string;
  descriptionId: string;
  emoji: string;
  colorClass: string;
}

export interface QuizSessionResult {
  unitId: string;
  quizType: QuizType;
  score: number;
  total: number;
  starsEarned: number;
  coinsEarned: number;
  dateIso: string;
}

export interface UserProgress {
  childName: string;
  stars: number;
  coins: number;
  xp: number;
  streakDays: number;
  lastActiveDate: string | null; // YYYY-MM-DD local
  activeDates: string[]; // YYYY-MM-DD history
  masteredWordIds: string[];
  practicedPhonicsIds: string[];
  practicedSpeakingIds: string[];
  completedStoryIds: string[];
  unitBestStars: Record<string, number>; // max 3 stars per unit quiz
  quizzesCompleted: number;
  totalQuestionsAnswered: number;
  totalCorrectAnswers: number;
  unlockedAccessoryIds: string[];
  equippedAccessories: {
    hat: string | null;
    glasses: string | null;
    neck: string | null;
    buddy: string | null;
  };
  unlockedBadgeIds: string[];
  recentSessions: QuizSessionResult[];
  dailyProgress: DailyProgress;
  speechRate: number; // 0.75 or 0.95
  sfxEnabled: boolean;
}

export interface AccountSession {
  username: string;
  displayName: string;
  avatarEmoji: string;
  sessionToken: string;
}

export interface KnownAccountPreview {
  username: string;
  displayName: string;
  avatarEmoji: string;
}

export interface LeaderboardEntry {
  username: string;
  displayName: string;
  avatarEmoji: string;
  stars: number;
  coins: number;
  xp: number;
  level: number;
  streakDays: number;
  masteredCount: number;
  storiesCount: number;
  quizzesCount: number;
  updatedAt: string;
}

export type BackendMode = 'google-sheets' | 'local';
export type SyncStatus = 'idle' | 'syncing' | 'synced' | 'error';
