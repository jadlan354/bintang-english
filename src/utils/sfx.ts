let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  freq: number,
  duration: number,
  type: OscillatorType = 'sine',
  delay = 0,
  gainPeak = 0.14
): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.001, now);
  gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playTapSfx(enabled: boolean): void {
  if (!enabled) return;
  playTone(540, 0.06, 'triangle', 0, 0.08);
}

export function playFlipSfx(enabled: boolean): void {
  if (!enabled) return;
  playTone(440, 0.07, 'sine', 0, 0.07);
  playTone(620, 0.08, 'sine', 0.04, 0.07);
}

export function playCorrectSfx(enabled: boolean): void {
  if (!enabled) return;
  playTone(523.25, 0.12, 'triangle', 0, 0.14); // C5
  playTone(659.25, 0.14, 'triangle', 0.08, 0.15); // E5
  playTone(783.99, 0.22, 'triangle', 0.16, 0.16); // G5
}

export function playWrongSfx(enabled: boolean): void {
  if (!enabled) return;
  playTone(280, 0.16, 'sine', 0, 0.12);
  playTone(220, 0.22, 'sine', 0.12, 0.12);
}

export function playCelebrationSfx(enabled: boolean): void {
  if (!enabled) return;
  const notes = [523.25, 659.25, 783.99, 1046.5];
  notes.forEach((n, idx) => {
    playTone(n, 0.18, 'triangle', idx * 0.09, 0.14);
  });
}
