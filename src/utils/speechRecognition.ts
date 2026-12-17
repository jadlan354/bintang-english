interface BrowserSpeechRecognitionAlternative {
  transcript: string;
  confidence: number;
}

interface BrowserSpeechRecognitionResult {
  isFinal: boolean;
  length: number;
  [index: number]: BrowserSpeechRecognitionAlternative;
}

interface BrowserSpeechRecognitionEvent {
  results: {
    length: number;
    [index: number]: BrowserSpeechRecognitionResult;
  };
}

interface BrowserSpeechRecognitionErrorEvent {
  error: string;
}

interface BrowserSpeechRecognition {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  onresult: ((event: BrowserSpeechRecognitionEvent) => void) | null;
  onerror: ((event: BrowserSpeechRecognitionErrorEvent) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionCtor = new () => BrowserSpeechRecognition;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return win.SpeechRecognition ?? win.webkitSpeechRecognition ?? null;
}

export function isSpeechRecognitionSupported(): boolean {
  return getSpeechRecognitionCtor() !== null;
}

export interface RecognitionCallbacks {
  onInterim?: (text: string) => void;
  onResult: (transcripts: string[]) => void;
  onError: (errorCode: string) => void;
  onEnd?: () => void;
}

export function startEnglishRecognition(callbacks: RecognitionCallbacks): {
  stop: () => void;
} {
  const Ctor = getSpeechRecognitionCtor();
  if (!Ctor) {
    callbacks.onError('not-supported');
    return { stop: () => {} };
  }

  const recognition = new Ctor();
  recognition.lang = 'en-US';
  recognition.interimResults = true;
  recognition.maxAlternatives = 4;
  recognition.continuous = false;

  let hasFinalResult = false;

  recognition.onresult = (event) => {
    const lastIdx = event.results.length - 1;
    if (lastIdx < 0) return;
    const result = event.results[lastIdx];

    const alternatives: string[] = [];
    for (let i = 0; i < result.length; i++) {
      const t = result[i]?.transcript?.trim();
      if (t) alternatives.push(t);
    }

    if (result.isFinal) {
      hasFinalResult = true;
      callbacks.onResult(alternatives);
    } else if (alternatives[0]) {
      callbacks.onInterim?.(alternatives[0]);
    }
  };

  recognition.onerror = (event) => {
    callbacks.onError(event.error || 'unknown');
  };

  recognition.onend = () => {
    if (!hasFinalResult) {
      callbacks.onEnd?.();
    }
  };

  try {
    recognition.start();
  } catch {
    callbacks.onError('start-failed');
  }

  return {
    stop: () => {
      try {
        recognition.stop();
      } catch {
        // Ignore
      }
    },
  };
}

const HOMOPHONE_EQUIVALENTS: Record<string, string[]> = {
  one: ['1', 'won'],
  two: ['2', 'to', 'too'],
  three: ['3', 'tree'],
  four: ['4', 'for'],
  five: ['5'],
  seven: ['7'],
  ten: ['10'],
  twelve: ['12'],
  twenty: ['20'],
  hundred: ['100', 'one hundred', 'a hundred'],
  red: ['read'],
  read: ['red'],
  write: ['right'],
  eye: ['i'],
  eyes: ['ice'],
  see: ['sea'],
  sun: ['son'],
  blue: ['blew'],
  "let's play": ['lets play', 'let us play'],
  'ice cream': ['icecream'],
};

function normalizeText(input: string): string {
  return input
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const dp: number[][] = Array.from({ length: m + 1 }, () =>
    new Array<number>(n + 1).fill(0)
  );
  for (let i = 0; i <= m; i++) dp[i][0] = i;
  for (let j = 0; j <= n; j++) dp[0][j] = j;
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i - 1][j] + 1,
        dp[i][j - 1] + 1,
        dp[i - 1][j - 1] + cost
      );
    }
  }
  return dp[m][n];
}

export interface PronunciationEvaluation {
  matched: boolean;
  score: number; // 0..1
  bestTranscript: string;
  tier: 'great' | 'good' | 'retry';
}

export function evaluatePronunciation(
  expected: string,
  transcripts: string[]
): PronunciationEvaluation {
  const cleanExpected = normalizeText(expected);
  const candidates = transcripts.filter((t) => t.trim().length > 0);
  if (candidates.length === 0) {
    return { matched: false, score: 0, bestTranscript: '', tier: 'retry' };
  }

  const expectedAlts = [
    cleanExpected,
    ...(HOMOPHONE_EQUIVALENTS[expected.toLowerCase()] ?? []),
  ].map(normalizeText);

  let bestScore = 0;
  let bestTranscript = candidates[0];

  for (const raw of candidates) {
    const cleanHeard = normalizeText(raw);
    for (const target of expectedAlts) {
      if (cleanHeard === target || cleanHeard.includes(target)) {
        return {
          matched: true,
          score: 1,
          bestTranscript: raw,
          tier: 'great',
        };
      }
      const dist = levenshtein(cleanHeard, target);
      const maxLen = Math.max(cleanHeard.length, target.length, 1);
      const charScore = 1 - dist / maxLen;

      const targetWords = target.split(' ');
      const heardWords = cleanHeard.split(' ');
      const overlapCount = targetWords.filter((w) =>
        heardWords.includes(w)
      ).length;
      const wordScore = overlapCount / Math.max(1, targetWords.length);

      const combined = Math.max(charScore, wordScore * 0.92);
      if (combined > bestScore) {
        bestScore = combined;
        bestTranscript = raw;
      }
    }
  }

  if (bestScore >= 0.78) {
    return {
      matched: true,
      score: bestScore,
      bestTranscript,
      tier: 'great',
    };
  }
  if (bestScore >= 0.5) {
    return {
      matched: true,
      score: bestScore,
      bestTranscript,
      tier: 'good',
    };
  }
  return {
    matched: false,
    score: bestScore,
    bestTranscript,
    tier: 'retry',
  };
}
