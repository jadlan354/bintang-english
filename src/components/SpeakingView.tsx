import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Mic,
  MicOff,
  Shuffle,
  Sparkles,
  Square,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { UNITS } from '../data/curriculum';
import { SpeakButton } from './SpeakButton';
import {
  evaluatePronunciation,
  isSpeechRecognitionSupported,
  PronunciationEvaluation,
  startEnglishRecognition,
} from '../utils/speechRecognition';
import { playCorrectSfx, playTapSfx, playWrongSfx } from '../utils/sfx';

interface SpeakingViewProps {
  practicedSpeakingIds: string[];
  speechRate: number;
  sfxEnabled: boolean;
  onPracticeSpeaking: (itemId: string) => boolean;
}

interface SpeakingPromptItem {
  id: string;
  unitId: string;
  unitTitle: string;
  emoji: string;
  english: string;
  indonesian: string;
  phoneticHint?: string;
}

export const SpeakingView: React.FC<SpeakingViewProps> = ({
  practicedSpeakingIds,
  speechRate,
  sfxEnabled,
  onPracticeSpeaking,
}) => {
  const [subMode, setSubMode] = useState<'words' | 'sentences'>('words');
  const [selectedUnitId, setSelectedUnitId] = useState<string>('all');
  const [index, setIndex] = useState(0);

  const [listening, setListening] = useState(false);
  const [interimText, setInterimText] = useState('');
  const [evaluation, setEvaluation] = useState<PronunciationEvaluation | null>(
    null
  );
  const [micError, setMicError] = useState<string | null>(null);
  const [justRewarded, setJustRewarded] = useState(false);

  const stopRef = useRef<(() => void) | null>(null);
  const micSupported = isSpeechRecognitionSupported();

  const items: SpeakingPromptItem[] = useMemo(() => {
    if (subMode === 'words') {
      const units =
        selectedUnitId === 'all'
          ? UNITS
          : UNITS.filter((u) => u.id === selectedUnitId);
      return units.flatMap((u) =>
        u.words.map((w) => ({
          id: `spk-w-${w.id}`,
          unitId: u.id,
          unitTitle: u.titleId,
          emoji: w.emoji,
          english: w.word,
          indonesian: w.meaningId,
          phoneticHint: w.phoneticHint,
        }))
      );
    }

    const units =
      selectedUnitId === 'all'
        ? UNITS
        : UNITS.filter((u) => u.id === selectedUnitId);
    return units.flatMap((u) =>
      u.sentences.map((s) => ({
        id: `spk-s-${s.id}`,
        unitId: u.id,
        unitTitle: u.titleId,
        emoji: u.emoji,
        english: s.englishWords.join(' '),
        indonesian: s.meaningId,
      }))
    );
  }, [subMode, selectedUnitId]);

  const current = items[index % Math.max(1, items.length)] ?? items[0];

  useEffect(() => {
    setIndex(0);
    setEvaluation(null);
    setInterimText('');
    setMicError(null);
  }, [subMode, selectedUnitId]);

  useEffect(() => {
    return () => {
      stopRef.current?.();
    };
  }, []);

  const stopRecording = () => {
    stopRef.current?.();
    stopRef.current = null;
    setListening(false);
  };

  const resetFeedback = () => {
    stopRecording();
    setEvaluation(null);
    setInterimText('');
    setMicError(null);
    setJustRewarded(false);
  };

  const handleStartMic = () => {
    if (listening) {
      stopRecording();
      return;
    }

    playTapSfx(sfxEnabled);
    setEvaluation(null);
    setInterimText('');
    setMicError(null);
    setListening(true);

    const handle = startEnglishRecognition({
      onInterim: (text) => setInterimText(text),
      onResult: (transcripts) => {
        setListening(false);
        setInterimText('');
        const evalResult = evaluatePronunciation(current.english, transcripts);
        setEvaluation(evalResult);

        if (evalResult.matched) {
          playCorrectSfx(sfxEnabled);
          const isNew = onPracticeSpeaking(current.id);
          if (isNew) setJustRewarded(true);
          if (evalResult.tier === 'great') {
            confetti({ particleCount: 45, spread: 60, origin: { y: 0.7 } });
          }
        } else {
          playWrongSfx(sfxEnabled);
        }
      },
      onError: (errCode) => {
        setListening(false);
        if (errCode === 'not-allowed' || errCode === 'service-not-allowed') {
          setMicError(
            'Izin mikrofon belum diaktifkan di browser. Kamu tetap bisa berlatih dengan tombol "Sudah Kuucapkan" di bawah!'
          );
        } else if (errCode === 'no-speech') {
          setMicError(
            'Suara belum terdengar. Dekatkan mikrofon lalu coba ucapkan lebih jelas ya!'
          );
        } else if (errCode === 'not-supported') {
          setMicError(
            'Browser ini belum mendukung pengenalan suara otomatis. Gunakan tombol "Sudah Kuucapkan" untuk latihan mandiri.'
          );
        } else {
          setMicError(
            'Mikrofon tidak merespons. Pastikan mikrofon tersambung atau gunakan latihan mandiri.'
          );
        }
      },
      onEnd: () => {
        setListening(false);
      },
    });

    stopRef.current = handle.stop;
  };

  const handleSelfCheck = () => {
    playCorrectSfx(sfxEnabled);
    const isNew = onPracticeSpeaking(current.id);
    if (isNew) setJustRewarded(true);
    setEvaluation({
      matched: true,
      score: 1,
      bestTranscript: current.english,
      tier: 'great',
    });
    confetti({ particleCount: 30, spread: 50, origin: { y: 0.7 } });
  };

  const isPracticed = practicedSpeakingIds.includes(current.id);

  return (
    <div className="space-y-6 animate-pop-in">
      {/* Header */}
      <div className="bg-white rounded-3xl p-5 sm:p-6 border-2 border-slate-100 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 flex items-center gap-2">
              <span>🎤</span> Lab Bicara (Speaking)
            </h2>
            <p className="text-sm sm:text-base text-slate-500 mt-0.5">
              Dengarkan contohnya, lalu ucapkan dengan lantang lewat mikrofon!
            </p>
          </div>

          <div className="inline-flex bg-slate-100 p-1.5 rounded-2xl">
            <button
              type="button"
              onClick={() => {
                playTapSfx(sfxEnabled);
                resetFeedback();
                setSubMode('words');
              }}
              className={`px-4 py-2 rounded-xl text-sm font-bold cursor-pointer transition ${
                subMode === 'words'
                  ? 'bg-white text-indigo-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Kata Populer
            </button>
            <button
              type="button"
              onClick={() => {
                playTapSfx(sfxEnabled);
                resetFeedback();
                setSubMode('sentences');
              }}
              className={`px-4 py-2 rounded-xl text-sm font-bold cursor-pointer transition ${
                subMode === 'sentences'
                  ? 'bg-white text-indigo-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Kalimat Pendek
            </button>
          </div>
        </div>

        {/* Topic Filter */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          <button
            type="button"
            onClick={() => {
              playTapSfx(sfxEnabled);
              resetFeedback();
              setSelectedUnitId('all');
            }}
            className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-bold border cursor-pointer ${
              selectedUnitId === 'all'
                ? 'bg-indigo-600 text-white border-indigo-700'
                : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-indigo-300'
            }`}
          >
            🌈 Semua Topik
          </button>
          {UNITS.map((u) => (
            <button
              key={u.id}
              type="button"
              onClick={() => {
                playTapSfx(sfxEnabled);
                resetFeedback();
                setSelectedUnitId(u.id);
              }}
              className={`shrink-0 inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full text-xs font-bold border cursor-pointer ${
                selectedUnitId === u.id
                  ? 'bg-indigo-600 text-white border-indigo-700'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-indigo-300'
              }`}
            >
              <span>{u.emoji}</span>
              <span>{u.titleId}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Main Speaking Practice Card */}
      <div className="max-w-xl mx-auto bg-white rounded-[2rem] p-6 sm:p-8 border-4 border-pink-100 shadow-lg space-y-6">
        <div className="flex items-center justify-between text-xs font-bold">
          <span className="px-3 py-1 rounded-full bg-pink-50 text-pink-700 border border-pink-200">
            {current.unitTitle}
          </span>
          <div className="flex items-center gap-2">
            {isPracticed && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-700">
                <CheckCircle2 className="w-3.5 h-3.5" /> Sudah Dilatih
              </span>
            )}
            <span className="text-slate-400">
              {(index % items.length) + 1} / {items.length}
            </span>
          </div>
        </div>

        {/* Prompt Display */}
        <div className="text-center space-y-2.5">
          <div className="w-24 h-24 mx-auto rounded-3xl bg-gradient-to-br from-pink-50 to-indigo-50 border-2 border-pink-100 flex items-center justify-center text-6xl">
            {current.emoji}
          </div>
          <h3 className="text-3xl sm:text-4xl font-bold text-slate-900 leading-tight">
            {current.english}
          </h3>
          <p className="text-base font-bold text-indigo-600">
            {current.indonesian}
          </p>
          {current.phoneticHint && (
            <span className="inline-block px-3 py-1 rounded-xl bg-amber-50 text-amber-800 text-xs font-bold border border-amber-200">
              Cara baca: &ldquo;{current.phoneticHint}&rdquo;
            </span>
          )}
        </div>

        {/* Listen Controls */}
        <div className="flex items-center justify-center gap-2.5">
          <SpeakButton
            text={current.english}
            rate={speechRate}
            label="Dengar Contoh"
            variant="soft"
          />
          <SpeakButton
            text={current.english}
            slowMode
            label="Pelan"
            variant="soft"
          />
        </div>

        {/* Mic Action Area */}
        <div className="bg-slate-50 rounded-3xl p-5 border-2 border-slate-100 text-center space-y-4">
          {micSupported ? (
            <button
              type="button"
              onClick={handleStartMic}
              className={`btn-chunky w-full py-4 px-6 rounded-2xl font-bold text-lg inline-flex items-center justify-center gap-3 border-b-4 cursor-pointer transition ${
                listening
                  ? 'bg-rose-500 hover:bg-rose-400 text-white border-rose-700 animate-pulse'
                  : 'bg-indigo-600 hover:bg-indigo-500 text-white border-indigo-800'
              }`}
            >
              {listening ? (
                <>
                  <Square className="w-5 h-5 fill-current" />
                  Mendengarkan... Ketuk untuk Stop
                </>
              ) : (
                <>
                  <Mic className="w-6 h-6" />
                  Tekan &amp; Ucapkan Sekarang
                </>
              )}
            </button>
          ) : (
            <div className="inline-flex items-center gap-2 text-xs font-bold text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
              <MicOff className="w-4 h-4 shrink-0" />
              Browser ini tidak mendukung mikrofon otomatis (disarankan Chrome/Edge).
            </div>
          )}

          {interimText && (
            <p className="text-sm font-bold text-indigo-600 animate-pulse">
              Terdengar: &ldquo;{interimText}&rdquo;
            </p>
          )}

          {micError && (
            <p className="text-xs font-bold text-amber-800 bg-amber-50 border border-amber-200 rounded-xl p-3">
              {micError}
            </p>
          )}

          {evaluation && (
            <div
              className={`rounded-2xl p-4 border-2 text-left animate-pop-in ${
                evaluation.tier === 'great'
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                  : evaluation.tier === 'good'
                  ? 'bg-sky-50 border-sky-300 text-sky-900'
                  : 'bg-rose-50 border-rose-300 text-rose-900'
              }`}
            >
              <p className="font-bold text-base flex items-center gap-1.5">
                {evaluation.tier === 'great' ? (
                  <>
                    <Sparkles className="w-5 h-5 text-amber-500" />
                    Luar Biasa! Pengucapanmu jelas sekali!
                  </>
                ) : evaluation.tier === 'good' ? (
                  'Bagus! Sudah mendekati tepat, terus berlatih ya!'
                ) : (
                  'Hampir pas! Dengarkan lagi lalu ucapkan dengan lantang.'
                )}
              </p>
              {evaluation.bestTranscript && (
                <p className="text-xs mt-1 font-semibold opacity-85">
                  Suara yang tertangkap: &ldquo;{evaluation.bestTranscript}&rdquo;
                </p>
              )}
              {justRewarded && (
                <p className="text-xs font-bold text-emerald-700 mt-1">
                  +4 Bintang ⭐ &amp; +4 Koin 🪙 ditambahkan!
                </p>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={handleSelfCheck}
            className="text-xs font-bold text-slate-500 hover:text-indigo-700 underline cursor-pointer"
          >
            Atau klik di sini jika sudah menirukan dengan suara lantang ✓
          </button>
        </div>

        {/* Navigation */}
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              playTapSfx(sfxEnabled);
              resetFeedback();
              setIndex((i) => (i === 0 ? items.length - 1 : i - 1));
            }}
            className="btn-chunky inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-white hover:bg-slate-50 text-slate-700 font-bold border-2 border-slate-200 border-b-4 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            Sebelumnya
          </button>

          <button
            type="button"
            onClick={() => {
              playTapSfx(sfxEnabled);
              resetFeedback();
              setIndex(Math.floor(Math.random() * items.length));
            }}
            className="btn-chunky inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-amber-100 hover:bg-amber-200 text-amber-900 font-bold border-2 border-amber-300 border-b-4 cursor-pointer"
          >
            <Shuffle className="w-4 h-4" />
            Acak
          </button>

          <button
            type="button"
            onClick={() => {
              playTapSfx(sfxEnabled);
              resetFeedback();
              setIndex((i) => (i + 1) % items.length);
            }}
            className="btn-chunky inline-flex items-center gap-1.5 px-4 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold border-b-4 border-indigo-800 cursor-pointer"
          >
            Berikutnya
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
