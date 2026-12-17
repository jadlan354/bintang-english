export interface SpeechOptions {
  rate?: number;
  pitch?: number;
  onStart?: () => void;
  onEnd?: () => void;
}

let cachedEnglishVoice: SpeechSynthesisVoice | null = null;

function pickBestEnglishVoice(): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return null;
  }

  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;

  const englishVoices = voices.filter((v) =>
    v.lang.toLowerCase().startsWith('en')
  );
  if (!englishVoices.length) return null;

  const preferredPatterns = [
    /aria|ava|jenny|samantha|natural|google us english/i,
    /zira|david|daniel|google uk english/i,
    /en-us/i,
    /en-gb/i,
  ];

  for (const pattern of preferredPatterns) {
    const found = englishVoices.find(
      (v) => pattern.test(v.name) || pattern.test(v.lang)
    );
    if (found) {
      cachedEnglishVoice = found;
      return found;
    }
  }

  cachedEnglishVoice = englishVoices[0];
  return englishVoices[0];
}

export function initSpeechVoices(): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  pickBestEnglishVoice();
  window.speechSynthesis.onvoiceschanged = () => {
    cachedEnglishVoice = null;
    pickBestEnglishVoice();
  };
}

export function isSpeechSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function stopSpeaking(): void {
  if (isSpeechSupported()) {
    window.speechSynthesis.cancel();
  }
}

export function speakEnglish(text: string, options: SpeechOptions = {}): void {
  const { rate = 0.9, pitch = 1.05, onStart, onEnd } = options;

  if (!isSpeechSupported()) {
    onEnd?.();
    return;
  }

  const synth = window.speechSynthesis;
  synth.cancel();

  const utterance = new SpeechSynthesisUtterance(text);
  const voice = cachedEnglishVoice ?? pickBestEnglishVoice();
  if (voice) {
    utterance.voice = voice;
    utterance.lang = voice.lang;
  } else {
    utterance.lang = 'en-US';
  }

  utterance.rate = rate;
  utterance.pitch = pitch;

  let finished = false;
  const finish = () => {
    if (finished) return;
    finished = true;
    window.clearTimeout(safetyTimer);
    onEnd?.();
  };

  // Fallback timer in case a browser forgets to emit onend
  const estimatedMs = Math.max(1800, Math.min(8000, text.length * 140 / rate));
  const safetyTimer = window.setTimeout(finish, estimatedMs);

  utterance.onstart = () => {
    onStart?.();
  };
  utterance.onend = finish;
  utterance.onerror = finish;

  onStart?.();
  synth.speak(utterance);
}
