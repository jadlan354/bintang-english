import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Ear,
  Flame,
  Gamepad2,
  HelpCircle,
  Image as ImageIcon,
  MessageSquareText,
  Play,
  RotateCcw,
  Sparkles,
  SpellCheck,
  Star,
  Trophy,
  XCircle,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { UNITS } from '../data/curriculum';
import {
  QuizSessionResult,
  QuizType,
  SentenceChallenge,
  VocabItem,
} from '../types/learning';
import { SpeakButton } from './SpeakButton';
import { OwlMascot } from './OwlMascot';
import { speakEnglish } from '../utils/audio';
import {
  playCelebrationSfx,
  playCorrectSfx,
  playTapSfx,
  playWrongSfx,
} from '../utils/sfx';

interface QuizArenaProps {
  initialUnitId?: string | null;
  speechRate: number;
  sfxEnabled: boolean;
  unitBestStars: Record<string, number>;
  onCompleteQuiz: (result: QuizSessionResult) => void;
  onMasterWord: (wordId: string) => boolean;
}

interface ChoiceQuestion {
  kind: 'choice';
  target: VocabItem;
  options: VocabItem[];
}

interface ScrambleQuestion {
  kind: 'scramble';
  target: VocabItem;
  letters: { id: number; char: string }[];
}

interface SentenceQuestion {
  kind: 'sentence';
  challenge: SentenceChallenge;
  tokens: { id: number; text: string }[];
}

type GeneratedQuestion = ChoiceQuestion | ScrambleQuestion | SentenceQuestion;

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

const QUIZ_MODES: {
  type: QuizType;
  title: string;
  desc: string;
  icon: React.ReactNode;
  color: string;
}[] = [
  {
    type: 'picture',
    title: 'Tebak Gambar',
    desc: 'Lihat kata Inggrisnya lalu pilih gambar & arti yang tepat!',
    icon: <ImageIcon className="w-6 h-6" />,
    color: 'bg-emerald-50 border-emerald-200 text-emerald-800 hover:border-emerald-400',
  },
  {
    type: 'listening',
    title: 'Tebak Suara',
    desc: 'Dengar suara pengucapannya dan tebak kata mana yang benar!',
    icon: <Ear className="w-6 h-6" />,
    color: 'bg-sky-50 border-sky-200 text-sky-800 hover:border-sky-400',
  },
  {
    type: 'scramble',
    title: 'Susun Kata',
    desc: 'Susun huruf acak menjadi kata bahasa Inggris yang benar!',
    icon: <SpellCheck className="w-6 h-6" />,
    color: 'bg-amber-50 border-amber-200 text-amber-800 hover:border-amber-400',
  },
  {
    type: 'sentence',
    title: 'Susun Kalimat',
    desc: 'Rangkai potongan kata menjadi kalimat bahasa Inggris utuh!',
    icon: <MessageSquareText className="w-6 h-6" />,
    color: 'bg-violet-50 border-violet-200 text-violet-800 hover:border-violet-400',
  },
];

export const QuizArena: React.FC<QuizArenaProps> = ({
  initialUnitId,
  speechRate,
  sfxEnabled,
  unitBestStars,
  onCompleteQuiz,
  onMasterWord,
}) => {
  const [selectedUnitId, setSelectedUnitId] = useState<string>(
    initialUnitId ?? 'all'
  );
  const [quizType, setQuizType] = useState<QuizType>('picture');
  const [phase, setPhase] = useState<'setup' | 'playing' | 'summary'>('setup');

  const [questions, setQuestions] = useState<GeneratedQuestion[]>([]);
  const [qIndex, setQIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [bestCombo, setBestCombo] = useState(0);

  // Per-question interaction state
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [pickedTileIds, setPickedTileIds] = useState<number[]>([]);
  const [showHint, setShowHint] = useState(false);
  const [answerState, setAnswerState] = useState<'pending' | 'correct' | 'wrong'>(
    'pending'
  );

  useEffect(() => {
    if (initialUnitId) {
      setSelectedUnitId(initialUnitId);
    }
  }, [initialUnitId]);

  const allWords = useMemo(() => UNITS.flatMap((u) => u.words), []);

  const buildQuestions = (
    unitId: string,
    type: QuizType
  ): GeneratedQuestion[] => {
    const unitPool =
      unitId === 'all'
        ? allWords
        : UNITS.find((u) => u.id === unitId)?.words ?? allWords;

    if (type === 'sentence') {
      const sentencePool =
        unitId === 'all'
          ? UNITS.flatMap((u) => u.sentences)
          : UNITS.find((u) => u.id === unitId)?.sentences ?? [];
      const chosen = shuffle(sentencePool).slice(0, 5);
      return chosen.map((challenge) => ({
        kind: 'sentence',
        challenge,
        tokens: shuffle(
          challenge.englishWords.map((text, id) => ({ id, text }))
        ),
      }));
    }

    if (type === 'scramble') {
      const singleWordPool = unitPool.filter((w) =>
        /^[A-Za-z]{3,9}$/.test(w.word)
      );
      const source = singleWordPool.length >= 4 ? singleWordPool : allWords.filter((w) => /^[A-Za-z]{3,9}$/.test(w.word));
      const chosen = shuffle(source).slice(0, 5);
      return chosen.map((target) => ({
        kind: 'scramble',
        target,
        letters: shuffle(
          target.word
            .toUpperCase()
            .split('')
            .map((char, id) => ({ id, char }))
        ),
      }));
    }

    // picture or listening
    const chosen = shuffle(unitPool).slice(0, 6);
    return chosen.map((target) => {
      const distractors = shuffle(
        allWords.filter((w) => w.id !== target.id)
      ).slice(0, 3);
      return {
        kind: 'choice',
        target,
        options: shuffle([target, ...distractors]),
      };
    });
  };

  const resetQuestionState = () => {
    setSelectedOptionId(null);
    setPickedTileIds([]);
    setShowHint(false);
    setAnswerState('pending');
  };

  const startQuiz = (typeOverride?: QuizType) => {
    const chosenType = typeOverride ?? quizType;
    setQuizType(chosenType);
    const built = buildQuestions(selectedUnitId, chosenType);
    setQuestions(built);
    setQIndex(0);
    setScore(0);
    setCombo(0);
    setBestCombo(0);
    resetQuestionState();
    setPhase('playing');
    playTapSfx(sfxEnabled);
  };

  const currentQuestion = questions[qIndex];

  // Auto-pronounce when entering a listening or picture question
  useEffect(() => {
    if (phase !== 'playing' || !currentQuestion) return;
    if (currentQuestion.kind === 'choice') {
      const timer = window.setTimeout(() => {
        speakEnglish(currentQuestion.target.word, { rate: speechRate });
      }, 220);
      return () => window.clearTimeout(timer);
    }
  }, [phase, qIndex, currentQuestion, speechRate]);

  const registerCorrect = (wordIdToMaster?: string, speakAfter?: string) => {
    setAnswerState('correct');
    setScore((s) => s + 1);
    setCombo((c) => {
      const next = c + 1;
      setBestCombo((b) => Math.max(b, next));
      return next;
    });
    playCorrectSfx(sfxEnabled);
    if (wordIdToMaster) {
      onMasterWord(wordIdToMaster);
    }
    if (speakAfter) {
      speakEnglish(speakAfter, { rate: speechRate });
    }
  };

  const registerWrong = (speakCorrectAnswer?: string) => {
    setAnswerState('wrong');
    setCombo(0);
    playWrongSfx(sfxEnabled);
    if (speakCorrectAnswer) {
      window.setTimeout(() => {
        speakEnglish(speakCorrectAnswer, { rate: speechRate });
      }, 260);
    }
  };

  const handleChooseOption = (option: VocabItem) => {
    if (answerState !== 'pending' || currentQuestion?.kind !== 'choice') return;
    setSelectedOptionId(option.id);
    if (option.id === currentQuestion.target.id) {
      registerCorrect(currentQuestion.target.id);
    } else {
      registerWrong(currentQuestion.target.word);
    }
  };

  const handleToggleTile = (tileId: number) => {
    if (answerState !== 'pending') return;
    playTapSfx(sfxEnabled);
    if (pickedTileIds.includes(tileId)) {
      setPickedTileIds((prev) => prev.filter((id) => id !== tileId));
    } else {
      setPickedTileIds((prev) => [...prev, tileId]);
    }
  };

  const handleCheckBuiltAnswer = () => {
    if (answerState !== 'pending' || !currentQuestion) return;

    if (currentQuestion.kind === 'scramble') {
      const attempt = pickedTileIds
        .map((id) => currentQuestion.letters.find((l) => l.id === id)?.char ?? '')
        .join('');
      const targetUpper = currentQuestion.target.word.toUpperCase();
      if (attempt === targetUpper) {
        registerCorrect(currentQuestion.target.id, currentQuestion.target.word);
      } else {
        registerWrong(currentQuestion.target.word);
      }
    } else if (currentQuestion.kind === 'sentence') {
      const attempt = pickedTileIds
        .map((id) => currentQuestion.tokens.find((t) => t.id === id)?.text ?? '')
        .join(' ');
      const targetStr = currentQuestion.challenge.englishWords.join(' ');
      if (attempt === targetStr) {
        registerCorrect(undefined, targetStr);
      } else {
        registerWrong(targetStr);
      }
    }
  };

  const handleNext = () => {
    playTapSfx(sfxEnabled);
    if (qIndex + 1 >= questions.length) {
      const total = questions.length;
      const ratio = total > 0 ? score / total : 0;
      const starsEarned = ratio >= 0.85 ? 3 : ratio >= 0.55 ? 2 : 1;
      const coinsEarned = score * 3 + starsEarned * 2;

      onCompleteQuiz({
        unitId: selectedUnitId,
        quizType,
        score,
        total,
        starsEarned,
        coinsEarned,
        dateIso: new Date().toISOString(),
      });

      setPhase('summary');
      playCelebrationSfx(sfxEnabled);
      confetti({
        particleCount: starsEarned === 3 ? 95 : 50,
        spread: 75,
        origin: { y: 0.6 },
      });
    } else {
      setQIndex((i) => i + 1);
      resetQuestionState();
    }
  };

  if (phase === 'setup') {
    return (
      <div className="space-y-6 animate-pop-in">
        <div className="bg-white rounded-3xl p-5 sm:p-6 border-2 border-slate-100 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 flex items-center gap-2">
                <span>🎮</span> Arena Kuis &amp; Mini-Game
              </h2>
              <p className="text-slate-500 mt-0.5">
                Pilih topik dan jenis permainan seru untuk mengumpulkan Bintang &amp; Koin!
              </p>
            </div>
          </div>

          {/* Topic Selector */}
          <div className="mt-5">
            <label className="block text-sm font-bold text-slate-700 mb-2">
              1. Pilih Topik Belajar:
            </label>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  playTapSfx(sfxEnabled);
                  setSelectedUnitId('all');
                }}
                className={`btn-chunky px-4 py-2 rounded-2xl text-sm font-bold border-2 cursor-pointer ${
                  selectedUnitId === 'all'
                    ? 'bg-indigo-600 text-white border-indigo-800'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                🌈 Semua Topik Campuran
              </button>
              {UNITS.map((u) => {
                const best = unitBestStars[u.id] ?? 0;
                const active = selectedUnitId === u.id;
                return (
                  <button
                    key={u.id}
                    type="button"
                    onClick={() => {
                      playTapSfx(sfxEnabled);
                      setSelectedUnitId(u.id);
                    }}
                    className={`btn-chunky inline-flex items-center gap-1.5 px-3.5 py-2 rounded-2xl text-sm font-bold border-2 cursor-pointer ${
                      active
                        ? 'bg-indigo-600 text-white border-indigo-800'
                        : 'bg-white text-slate-700 border-slate-200 hover:border-indigo-300'
                    }`}
                  >
                    <span>{u.emoji}</span>
                    <span>{u.titleId}</span>
                    {best > 0 && (
                      <span className="text-xs text-amber-400">
                        {'⭐'.repeat(best)}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Mode Grid */}
        <div>
          <p className="text-sm font-bold text-slate-700 mb-3 px-1">
            2. Pilih Jenis Mini-Game:
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {QUIZ_MODES.map((m) => (
              <button
                key={m.type}
                type="button"
                onClick={() => startQuiz(m.type)}
                className={`btn-chunky text-left rounded-3xl p-5 border-2 border-b-4 shadow-sm transition cursor-pointer flex items-start gap-4 ${m.color}`}
              >
                <div className="w-12 h-12 rounded-2xl bg-white/80 flex items-center justify-center shrink-0 shadow-sm">
                  {m.icon}
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-xl font-bold">{m.title}</h3>
                    <span className="inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-full bg-white/80">
                      <Play className="w-3 h-3 fill-current" /> Main
                    </span>
                  </div>
                  <p className="text-sm opacity-90 mt-1 leading-snug">{m.desc}</p>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (phase === 'summary') {
    const total = questions.length;
    const pct = total > 0 ? Math.round((score / total) * 100) : 0;
    const starsEarned = pct >= 85 ? 3 : pct >= 55 ? 2 : 1;
    const coinsEarned = score * 3 + starsEarned * 2;

    return (
      <div className="max-w-lg mx-auto bg-white rounded-[2rem] p-7 sm:p-9 border-4 border-amber-200 shadow-xl text-center space-y-6 animate-pop-in">
        <div className="flex justify-center">
          <OwlMascot mood="excited" size="lg" />
        </div>

        <div>
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-amber-100 text-amber-800 text-sm font-bold">
            <Trophy className="w-4 h-4" /> Kuis Selesai!
          </span>
          <h2 className="text-3xl font-bold text-slate-900 mt-2">
            {starsEarned === 3
              ? 'Luar Biasa Hebat!'
              : starsEarned === 2
              ? 'Kerja Bagus Sekali!'
              : 'Terus Semangat Belajar!'}
          </h2>
        </div>

        {/* Earned Stars */}
        <div className="flex items-center justify-center gap-3 py-1">
          {[1, 2, 3].map((n) => (
            <Star
              key={n}
              className={`w-12 h-12 transition-transform ${
                n <= starsEarned
                  ? 'text-amber-400 fill-amber-400 drop-shadow scale-110'
                  : 'text-slate-200 fill-slate-100'
              }`}
            />
          ))}
        </div>

        <div className="grid grid-cols-3 gap-3 bg-slate-50 rounded-3xl p-4 border border-slate-100">
          <div>
            <p className="text-xs font-bold text-slate-400">Benar</p>
            <p className="text-2xl font-display font-bold text-emerald-600">
              {score}/{total}
            </p>
          </div>
          <div>
            <p className="text-xs font-bold text-slate-400">Bintang</p>
            <p className="text-2xl font-display font-bold text-amber-500">
              +{starsEarned * 3} ⭐
            </p>
          </div>
          <div>
            <p className="text-xs font-bold text-slate-400">Koin</p>
            <p className="text-2xl font-display font-bold text-indigo-600">
              +{coinsEarned} 🪙
            </p>
          </div>
        </div>

        {bestCombo >= 2 && (
          <p className="text-sm font-bold text-orange-600">
            🔥 Rekor Combo berturut-turut: {bestCombo}x!
          </p>
        )}

        <div className="flex flex-col sm:flex-row gap-3">
          <button
            type="button"
            onClick={() => startQuiz(quizType)}
            className="btn-chunky flex-1 inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold border-b-4 border-indigo-800 cursor-pointer"
          >
            <RotateCcw className="w-5 h-5" />
            Main Lagi
          </button>
          <button
            type="button"
            onClick={() => {
              playTapSfx(sfxEnabled);
              setPhase('setup');
            }}
            className="btn-chunky flex-1 inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-2xl bg-amber-400 hover:bg-amber-300 text-amber-950 font-bold border-b-4 border-amber-600 cursor-pointer"
          >
            <Gamepad2 className="w-5 h-5" />
            Pilih Kuis Lain
          </button>
        </div>
      </div>
    );
  }

  // PLAYING PHASE
  const progressPct = Math.round(((qIndex + 1) / questions.length) * 100);

  return (
    <div className="max-w-2xl mx-auto space-y-5 animate-pop-in">
      {/* Top Progress Strip */}
      <div className="bg-white rounded-3xl p-4 border-2 border-slate-100 shadow-sm flex items-center gap-3">
        <button
          type="button"
          onClick={() => {
            playTapSfx(sfxEnabled);
            setPhase('setup');
          }}
          className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-bold cursor-pointer"
        >
          Keluar
        </button>

        <div className="flex-1 h-3.5 bg-slate-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-indigo-500 to-emerald-400 rounded-full transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="flex items-center gap-2 text-sm font-bold">
          {combo >= 2 && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-orange-100 text-orange-700 text-xs animate-bounce">
              <Flame className="w-3.5 h-3.5 fill-orange-500" />
              {combo}x
            </span>
          )}
          <span className="text-slate-600">
            {qIndex + 1}/{questions.length}
          </span>
        </div>
      </div>

      {/* Question Card */}
      {currentQuestion && (
        <div className="bg-white rounded-[2rem] p-6 sm:p-8 border-4 border-indigo-100 shadow-lg space-y-6">
          {/* PICTURE OR LISTENING */}
          {currentQuestion.kind === 'choice' && (
            <>
              <div className="text-center space-y-3">
                <span className="inline-block px-3 py-1 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700">
                  {quizType === 'listening'
                    ? '🎧 Dengarkan baik-baik lalu pilih kata yang tepat!'
                    : '🖼️ Pilih gambar & arti yang sesuai dengan kata ini!'}
                </span>

                {quizType === 'picture' ? (
                  <div className="py-2 space-y-2">
                    <h3 className="text-4xl sm:text-5xl font-bold text-slate-900">
                      {currentQuestion.target.word}
                    </h3>
                    <p className="text-sm font-semibold text-slate-400">
                      Cara baca: &ldquo;{currentQuestion.target.phoneticHint}&rdquo;
                    </p>
                  </div>
                ) : (
                  <div className="py-3">
                    <p className="text-base font-bold text-slate-700">
                      Kata apa yang baru saja diucapkan?
                    </p>
                  </div>
                )}

                <div className="flex items-center justify-center gap-2.5">
                  <SpeakButton
                    text={currentQuestion.target.word}
                    rate={speechRate}
                    label="Putar Suara"
                    variant="primary"
                  />
                  <SpeakButton
                    text={currentQuestion.target.word}
                    slowMode
                    label="Pelan"
                    variant="soft"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3.5">
                {currentQuestion.options.map((opt) => {
                  const isTarget = opt.id === currentQuestion.target.id;
                  const isPicked = selectedOptionId === opt.id;

                  let style =
                    'bg-slate-50 hover:bg-indigo-50 border-slate-200 text-slate-800 hover:border-indigo-300';
                  if (answerState !== 'pending') {
                    if (isTarget) {
                      style =
                        'bg-emerald-50 border-emerald-400 text-emerald-900 ring-4 ring-emerald-100';
                    } else if (isPicked && !isTarget) {
                      style =
                        'bg-rose-50 border-rose-400 text-rose-900 animate-wiggle';
                    } else {
                      style = 'bg-slate-50 border-slate-100 text-slate-400 opacity-65';
                    }
                  }

                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={answerState !== 'pending'}
                      onClick={() => handleChooseOption(opt)}
                      className={`btn-chunky rounded-3xl p-4 sm:p-5 border-2 border-b-4 flex flex-col items-center text-center gap-2 cursor-pointer transition ${style}`}
                    >
                      <span className="text-5xl sm:text-6xl leading-none">
                        {opt.emoji}
                      </span>
                      <span className="font-bold text-base sm:text-lg">
                        {quizType === 'listening' ? opt.word : opt.meaningId}
                      </span>
                      {answerState !== 'pending' && (
                        <span className="text-xs font-semibold opacity-80">
                          {quizType === 'listening' ? opt.meaningId : opt.word}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {/* SCRAMBLE WORD */}
          {currentQuestion.kind === 'scramble' && (
            <>
              <div className="text-center space-y-2">
                <span className="inline-block px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800">
                  🔤 Susun huruf menjadi kata bahasa Inggris!
                </span>
                <div className="text-6xl py-2">{currentQuestion.target.emoji}</div>
                <h3 className="text-2xl sm:text-3xl font-bold text-slate-900">
                  {currentQuestion.target.meaningId}
                </h3>
                <div className="flex justify-center pt-1">
                  <SpeakButton
                    text={currentQuestion.target.word}
                    slowMode
                    label="Dengar Petunjuk Suara"
                    size="sm"
                    variant="soft"
                  />
                </div>
              </div>

              {/* Answer slots */}
              <div className="min-h-[68px] bg-slate-50 rounded-2xl p-3 border-2 border-dashed border-slate-200 flex flex-wrap items-center justify-center gap-2">
                {pickedTileIds.length === 0 ? (
                  <span className="text-sm font-semibold text-slate-400">
                    Ketuk huruf di bawah secara berurutan...
                  </span>
                ) : (
                  pickedTileIds.map((tileId, idx) => {
                    const tile = currentQuestion.letters.find(
                      (l) => l.id === tileId
                    );
                    return (
                      <button
                        key={`${tileId}-${idx}`}
                        type="button"
                        disabled={answerState !== 'pending'}
                        onClick={() => handleToggleTile(tileId)}
                        className="btn-chunky w-11 h-12 rounded-xl bg-indigo-600 text-white font-display text-2xl font-bold border-b-4 border-indigo-800 cursor-pointer"
                      >
                        {tile?.char}
                      </button>
                    );
                  })
                )}
              </div>

              {/* Letter bank */}
              <div className="flex flex-wrap justify-center gap-2">
                {currentQuestion.letters.map((tile) => {
                  const used = pickedTileIds.includes(tile.id);
                  return (
                    <button
                      key={tile.id}
                      type="button"
                      disabled={used || answerState !== 'pending'}
                      onClick={() => handleToggleTile(tile.id)}
                      className={`btn-chunky w-12 h-13 rounded-2xl font-display text-2xl font-bold border-2 border-b-4 ${
                        used
                          ? 'bg-slate-100 text-transparent border-slate-200 cursor-default'
                          : 'bg-amber-100 hover:bg-amber-200 text-amber-950 border-amber-300 cursor-pointer'
                      }`}
                    >
                      {tile.char}
                    </button>
                  );
                })}
              </div>

              {answerState === 'pending' && (
                <button
                  type="button"
                  disabled={
                    pickedTileIds.length !== currentQuestion.letters.length
                  }
                  onClick={handleCheckBuiltAnswer}
                  className="btn-chunky w-full py-3.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-200 disabled:text-slate-400 disabled:border-slate-300 text-white font-bold text-lg border-b-4 border-emerald-700 cursor-pointer"
                >
                  Periksa Jawaban ✓
                </button>
              )}
            </>
          )}

          {/* SENTENCE BUILDER */}
          {currentQuestion.kind === 'sentence' && (
            <>
              <div className="text-center space-y-2">
                <span className="inline-block px-3 py-1 rounded-full text-xs font-bold bg-violet-100 text-violet-800">
                  💬 Rangkai kalimat bahasa Inggris!
                </span>
                <p className="text-sm text-slate-500 pt-1">Arti kalimat:</p>
                <h3 className="text-2xl sm:text-3xl font-bold text-slate-900">
                  &ldquo;{currentQuestion.challenge.meaningId}&rdquo;
                </h3>
                <button
                  type="button"
                  onClick={() => setShowHint((h) => !h)}
                  className="inline-flex items-center gap-1 text-xs font-bold text-indigo-600 hover:underline cursor-pointer"
                >
                  <HelpCircle className="w-3.5 h-3.5" />
                  {showHint ? 'Sembunyikan Petunjuk' : 'Butuh Petunjuk?'}
                </button>
                {showHint && (
                  <p className="text-xs font-semibold text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
                    💡 {currentQuestion.challenge.hintId}
                  </p>
                )}
              </div>

              {/* Sentence Tray */}
              <div className="min-h-[76px] bg-slate-50 rounded-2xl p-3.5 border-2 border-dashed border-slate-200 flex flex-wrap items-center justify-center gap-2">
                {pickedTileIds.length === 0 ? (
                  <span className="text-sm font-semibold text-slate-400">
                    Ketuk kata-kata di bawah untuk menyusun kalimat...
                  </span>
                ) : (
                  pickedTileIds.map((id, idx) => {
                    const tok = currentQuestion.tokens.find((t) => t.id === id);
                    return (
                      <button
                        key={`${id}-${idx}`}
                        type="button"
                        disabled={answerState !== 'pending'}
                        onClick={() => handleToggleTile(id)}
                        className="btn-chunky px-3.5 py-2 rounded-xl bg-indigo-600 text-white font-bold text-base border-b-4 border-indigo-800 cursor-pointer"
                      >
                        {tok?.text}
                      </button>
                    );
                  })
                )}
              </div>

              {/* Word Bank */}
              <div className="flex flex-wrap justify-center gap-2.5">
                {currentQuestion.tokens.map((tok) => {
                  const used = pickedTileIds.includes(tok.id);
                  return (
                    <button
                      key={tok.id}
                      type="button"
                      disabled={used || answerState !== 'pending'}
                      onClick={() => handleToggleTile(tok.id)}
                      className={`btn-chunky px-4 py-2.5 rounded-2xl font-bold text-base border-2 border-b-4 ${
                        used
                          ? 'bg-slate-100 text-transparent border-slate-200 cursor-default'
                          : 'bg-white hover:bg-violet-50 text-slate-800 border-violet-200 cursor-pointer shadow-sm'
                      }`}
                    >
                      {tok.text}
                    </button>
                  );
                })}
              </div>

              {answerState === 'pending' && (
                <button
                  type="button"
                  disabled={
                    pickedTileIds.length !== currentQuestion.tokens.length
                  }
                  onClick={handleCheckBuiltAnswer}
                  className="btn-chunky w-full py-3.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-200 disabled:text-slate-400 disabled:border-slate-300 text-white font-bold text-lg border-b-4 border-emerald-700 cursor-pointer"
                >
                  Periksa Kalimat ✓
                </button>
              )}
            </>
          )}

          {/* Feedback Footer */}
          {answerState !== 'pending' && (
            <div
              className={`rounded-2xl p-4 border-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-pop-in ${
                answerState === 'correct'
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                  : 'bg-rose-50 border-rose-300 text-rose-900'
              }`}
            >
              <div className="flex items-start gap-2.5">
                {answerState === 'correct' ? (
                  <CheckCircle2 className="w-6 h-6 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="w-6 h-6 text-rose-600 shrink-0 mt-0.5" />
                )}
                <div>
                  <p className="font-bold text-base flex items-center gap-1.5">
                    {answerState === 'correct' ? (
                      <>
                        Benar sekali! <Sparkles className="w-4 h-4 text-amber-500" />
                      </>
                    ) : (
                      'Belum tepat, yuk ingat jawabannya!'
                    )}
                  </p>
                  <p className="text-sm mt-0.5">
                    {currentQuestion.kind === 'sentence' ? (
                      <>
                        Jawaban benar:{' '}
                        <strong>
                          &ldquo;
                          {currentQuestion.challenge.englishWords.join(' ')}
                          &rdquo;
                        </strong>
                      </>
                    ) : (
                      <>
                        <strong>{currentQuestion.target.word}</strong> ={' '}
                        {currentQuestion.target.meaningId} (
                        <em>&ldquo;{currentQuestion.target.phoneticHint}&rdquo;</em>)
                      </>
                    )}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleNext}
                className={`btn-chunky px-5 py-2.5 rounded-2xl font-bold text-white border-b-4 cursor-pointer shrink-0 ${
                  answerState === 'correct'
                    ? 'bg-emerald-500 hover:bg-emerald-400 border-emerald-700'
                    : 'bg-rose-500 hover:bg-rose-400 border-rose-700'
                }`}
              >
                {qIndex + 1 >= questions.length
                  ? 'Lihat Hasil 🏆'
                  : 'Lanjut →'}
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
