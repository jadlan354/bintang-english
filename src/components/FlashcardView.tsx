import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Gamepad2,
  LayoutGrid,
  Layers,
  RotateCw,
  Sparkles,
  Volume2,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { Unit, VocabItem } from '../types/learning';
import { SpeakButton } from './SpeakButton';
import { speakEnglish } from '../utils/audio';
import { playCorrectSfx, playFlipSfx, playTapSfx } from '../utils/sfx';

interface FlashcardViewProps {
  unit: Unit;
  masteredWordIds: string[];
  speechRate: number;
  sfxEnabled: boolean;
  onMarkMastered: (wordId: string) => boolean;
  onBack: () => void;
  onStartQuiz: (unitId: string) => void;
}

const POS_LABELS: Record<VocabItem['partOfSpeech'], string> = {
  noun: 'Kata Benda',
  verb: 'Kata Kerja',
  adjective: 'Kata Sifat',
  phrase: 'Ungkapan',
  number: 'Angka',
};

export const FlashcardView: React.FC<FlashcardViewProps> = ({
  unit,
  masteredWordIds,
  speechRate,
  sfxEnabled,
  onMarkMastered,
  onBack,
  onStartQuiz,
}) => {
  const [index, setIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [viewMode, setViewMode] = useState<'card' | 'grid'>('card');
  const [rewardFlash, setRewardFlash] = useState(false);

  const words = unit.words;
  const current = words[index];
  const isMastered = masteredWordIds.includes(current.id);
  const masteredCount = words.filter((w) => masteredWordIds.includes(w.id)).length;

  useEffect(() => {
    setIndex(0);
    setIsFlipped(false);
  }, [unit.id]);

  const handleFlip = () => {
    playFlipSfx(sfxEnabled);
    setIsFlipped((prev) => !prev);
  };

  const goPrev = () => {
    playTapSfx(sfxEnabled);
    setIsFlipped(false);
    setIndex((prev) => (prev === 0 ? words.length - 1 : prev - 1));
  };

  const goNext = () => {
    playTapSfx(sfxEnabled);
    setIsFlipped(false);
    setIndex((prev) => (prev === words.length - 1 ? 0 : prev + 1));
  };

  const handleMaster = () => {
    const wasNew = onMarkMastered(current.id);
    if (wasNew) {
      playCorrectSfx(sfxEnabled);
      setRewardFlash(true);
      window.setTimeout(() => setRewardFlash(false), 1400);
      if (masteredCount + 1 === words.length) {
        confetti({
          particleCount: 65,
          spread: 70,
          origin: { y: 0.65 },
        });
      }
    } else {
      playTapSfx(sfxEnabled);
    }
    if (index < words.length - 1) {
      window.setTimeout(() => {
        setIsFlipped(false);
        setIndex((prev) => Math.min(words.length - 1, prev + 1));
      }, 380);
    }
  };

  return (
    <div className="space-y-6 animate-pop-in">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-3xl p-4 sm:p-5 border-2 border-slate-100 shadow-sm">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              playTapSfx(sfxEnabled);
              onBack();
            }}
            className="btn-chunky p-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
            aria-label="Kembali ke daftar topik"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-2xl">{unit.emoji}</span>
              <h2 className="text-xl sm:text-2xl font-bold text-slate-800">
                {unit.titleId}
              </h2>
            </div>
            <p className="text-sm text-slate-500 font-medium">
              {unit.titleEn} • {masteredCount}/{words.length} kata dikuasai
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex bg-slate-100 p-1 rounded-2xl">
            <button
              type="button"
              onClick={() => {
                playTapSfx(sfxEnabled);
                setViewMode('card');
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-sm font-bold cursor-pointer transition ${
                viewMode === 'card'
                  ? 'bg-white text-indigo-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-800'
              }`}
            >
              <Layers className="w-4 h-4" />
              Kartu
            </button>
            <button
              type="button"
              onClick={() => {
                playTapSfx(sfxEnabled);
                setViewMode('grid');
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-sm font-bold cursor-pointer transition ${
                viewMode === 'grid'
                  ? 'bg-white text-indigo-700 shadow-sm'
                  : 'text-slate-600 hover:text-slate-800'
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
              Semua Kata
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              playTapSfx(sfxEnabled);
              onStartQuiz(unit.id);
            }}
            className="btn-chunky inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-amber-400 hover:bg-amber-300 text-amber-950 font-bold text-sm border-b-4 border-amber-600 cursor-pointer"
          >
            <Gamepad2 className="w-4 h-4" />
            <span className="hidden sm:inline">Main Kuis Topik</span>
            <span className="sm:hidden">Kuis</span>
          </button>
        </div>
      </div>

      {/* Progress dots */}
      <div className="flex items-center gap-1.5 px-1">
        {words.map((w, i) => {
          const mastered = masteredWordIds.includes(w.id);
          const active = i === index && viewMode === 'card';
          return (
            <button
              key={w.id}
              type="button"
              onClick={() => {
                playTapSfx(sfxEnabled);
                setViewMode('card');
                setIsFlipped(false);
                setIndex(i);
              }}
              title={w.word}
              className={`h-2.5 flex-1 rounded-full transition-all cursor-pointer ${
                active
                  ? 'bg-indigo-600 scale-y-125'
                  : mastered
                  ? 'bg-emerald-400'
                  : 'bg-slate-200 hover:bg-slate-300'
              }`}
            />
          );
        })}
      </div>

      {viewMode === 'card' ? (
        <div className="max-w-2xl mx-auto space-y-4">
          {/* 3D Flip Card */}
          <div
            onClick={handleFlip}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handleFlip();
              }
            }}
            aria-label={`Kartu kata ${current.word}. Klik untuk membalik kartu.`}
            className="perspective-1000 cursor-pointer select-none"
          >
            <div
              className={`relative w-full min-h-[365px] sm:min-h-[385px] preserve-3d transition-transform duration-500 ${
                isFlipped ? 'rotate-y-180' : ''
              }`}
            >
              {/* FRONT */}
              <div className="absolute inset-0 backface-hidden bg-white rounded-[2rem] border-4 border-indigo-100 shadow-lg p-5 sm:p-6 flex flex-col items-center justify-between overflow-hidden">
                <div className="w-full flex items-center justify-between">
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                    {POS_LABELS[current.partOfSpeech]}
                  </span>
                  <div className="flex items-center gap-2">
                    {isMastered && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-700">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Hafal
                      </span>
                    )}
                    <span className="text-xs font-bold text-slate-400">
                      {index + 1} / {words.length}
                    </span>
                  </div>
                </div>

                <div className="flex flex-col items-center text-center my-1.5">
                  {current.colorTag ? (
                    <div
                      className="w-22 h-22 sm:w-24 sm:h-24 rounded-3xl shadow-inner border-4 border-white ring-4 ring-slate-100 mb-3 flex items-center justify-center text-5xl"
                      style={{ backgroundColor: current.colorTag }}
                    >
                      <span className="drop-shadow">{current.emoji}</span>
                    </div>
                  ) : (
                    <div className="w-24 h-24 sm:w-28 sm:h-28 rounded-3xl bg-gradient-to-br from-indigo-50 to-sky-50 border-2 border-indigo-100 flex items-center justify-center text-6xl sm:text-7xl mb-3 shadow-sm">
                      {current.emoji}
                    </div>
                  )}

                  <h3 className="text-4xl sm:text-5xl font-bold text-slate-900 tracking-tight">
                    {current.word}
                  </h3>
                  <div className="mt-1.5 inline-flex flex-wrap items-center justify-center gap-2 text-sm">
                    <span className="px-3 py-1 rounded-xl bg-amber-50 text-amber-800 font-bold border border-amber-200">
                      Cara baca: &ldquo;{current.phoneticHint}&rdquo;
                    </span>
                    <span className="text-slate-400 font-semibold">{current.ipa}</span>
                  </div>
                </div>

                <div className="w-full flex flex-col items-center gap-2">
                  <div className="flex flex-wrap items-center justify-center gap-2.5">
                    <SpeakButton
                      text={current.word}
                      rate={speechRate}
                      label="Dengarkan"
                      variant="primary"
                    />
                    <SpeakButton
                      text={current.word}
                      slowMode
                      label="Pelan"
                      variant="soft"
                    />
                  </div>
                  <p className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-400">
                    <RotateCw className="w-3.5 h-3.5" />
                    Ketuk kartu untuk lihat arti &amp; contoh kalimat
                  </p>
                </div>
              </div>

              {/* BACK */}
              <div className="absolute inset-0 backface-hidden rotate-y-180 bg-gradient-to-br from-indigo-600 to-violet-700 text-white rounded-[2rem] border-4 border-indigo-400 shadow-lg p-5 sm:p-6 flex flex-col justify-between overflow-hidden">
                <div className="flex items-center justify-between">
                  <span className="px-3 py-1 rounded-full text-xs font-bold bg-white/20 backdrop-blur">
                    Arti Bahasa Indonesia
                  </span>
                  <span className="text-3xl">{current.emoji}</span>
                </div>

                <div className="text-center space-y-2 my-2">
                  <p className="text-indigo-200 text-lg font-bold">{current.word}</p>
                  <h3 className="text-4xl sm:text-5xl font-bold text-white">
                    {current.meaningId}
                  </h3>
                </div>

                <div className="bg-white/15 backdrop-blur rounded-2xl p-4 space-y-2 border border-white/20">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs uppercase tracking-wider text-indigo-200 font-bold">
                        Contoh Kalimat
                      </p>
                      <p className="text-lg font-bold leading-snug mt-0.5">
                        &ldquo;{current.exampleEn}&rdquo;
                      </p>
                      <p className="text-sm text-indigo-100 mt-1">
                        {current.exampleId}
                      </p>
                    </div>
                    <SpeakButton
                      text={current.exampleEn}
                      rate={speechRate}
                      variant="amber"
                      size="sm"
                    />
                  </div>
                </div>

                <div className="bg-amber-300/20 border border-amber-200/30 rounded-2xl px-4 py-2.5 text-xs sm:text-sm text-amber-50 flex items-start gap-2">
                  <Sparkles className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
                  <span>
                    <strong>Tahukah kamu?</strong> {current.funFactId}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Controls */}
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={goPrev}
              className="btn-chunky inline-flex items-center gap-1.5 px-4 py-3 rounded-2xl bg-white hover:bg-slate-50 text-slate-700 font-bold border-2 border-slate-200 border-b-4 cursor-pointer"
            >
              <ArrowLeft className="w-5 h-5" />
              <span className="hidden sm:inline">Sebelumnya</span>
            </button>

            <button
              type="button"
              onClick={handleMaster}
              className={`btn-chunky flex-1 inline-flex items-center justify-center gap-2 px-4 sm:px-5 py-3 rounded-2xl font-bold text-sm sm:text-base whitespace-nowrap border-b-4 cursor-pointer ${
                isMastered
                  ? 'bg-emerald-100 hover:bg-emerald-200 text-emerald-800 border-emerald-300'
                  : 'bg-emerald-500 hover:bg-emerald-400 text-white border-emerald-700 shadow-sm'
              }`}
            >
              <CheckCircle2 className="w-5 h-5" />
              {rewardFlash
                ? '+5 Bintang ⭐ Diterima!'
                : isMastered
                ? 'Sudah Hafal! Lanjut →'
                : 'Aku Sudah Hafal! (+5 ⭐)'}
            </button>

            <button
              type="button"
              onClick={goNext}
              className="btn-chunky inline-flex items-center gap-1.5 px-4 py-3 rounded-2xl bg-white hover:bg-slate-50 text-slate-700 font-bold border-2 border-slate-200 border-b-4 cursor-pointer"
            >
              <span className="hidden sm:inline">Berikutnya</span>
              <ArrowRight className="w-5 h-5" />
            </button>
          </div>
        </div>
      ) : (
        /* WORD WALL GRID VIEW */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {words.map((item, idx) => {
            const mastered = masteredWordIds.includes(item.id);
            return (
              <div
                key={item.id}
                onClick={() => {
                  speakEnglish(item.word, { rate: speechRate });
                }}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    speakEnglish(item.word, { rate: speechRate });
                  }
                }}
                className="bg-white rounded-3xl p-5 border-2 border-slate-100 hover:border-indigo-300 shadow-sm hover:shadow-md transition cursor-pointer flex flex-col justify-between gap-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <div className="w-14 h-14 rounded-2xl bg-indigo-50 flex items-center justify-center text-3xl shrink-0">
                      {item.emoji}
                    </div>
                    <div>
                      <h4 className="text-xl font-bold text-slate-900">
                        {item.word}
                      </h4>
                      <p className="text-sm font-bold text-indigo-600">
                        {item.meaningId}
                      </p>
                      <p className="text-xs text-slate-400">
                        &ldquo;{item.phoneticHint}&rdquo;
                      </p>
                    </div>
                  </div>
                  <span className="p-2 rounded-xl bg-indigo-50 text-indigo-600">
                    <Volume2 className="w-4 h-4" />
                  </span>
                </div>

                <p className="text-xs text-slate-600 bg-slate-50 rounded-xl px-3 py-2">
                  {item.exampleEn}
                </p>

                <div className="flex items-center justify-between pt-1">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      playTapSfx(sfxEnabled);
                      setIndex(idx);
                      setIsFlipped(false);
                      setViewMode('card');
                    }}
                    className="text-xs font-bold text-indigo-600 hover:underline cursor-pointer"
                  >
                    Buka Kartu →
                  </button>

                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      const isNew = onMarkMastered(item.id);
                      if (isNew) playCorrectSfx(sfxEnabled);
                    }}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-xl text-xs font-bold cursor-pointer ${
                      mastered
                        ? 'bg-emerald-100 text-emerald-700'
                        : 'bg-slate-100 hover:bg-emerald-50 text-slate-600 hover:text-emerald-700'
                    }`}
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    {mastered ? 'Hafal' : 'Tandai Hafal'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
