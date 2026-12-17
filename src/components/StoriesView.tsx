import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  BookOpenCheck,
  CheckCircle2,
  Eye,
  EyeOff,
  Play,
  Sparkles,
  Square,
  Trophy,
  Volume2,
  XCircle,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { STORIES } from '../data/stories';
import { Story } from '../types/learning';
import { speakEnglish, stopSpeaking } from '../utils/audio';
import {
  playCelebrationSfx,
  playCorrectSfx,
  playTapSfx,
  playWrongSfx,
} from '../utils/sfx';

interface StoriesViewProps {
  completedStoryIds: string[];
  speechRate: number;
  sfxEnabled: boolean;
  onCompleteStory: (storyId: string, correctAnswers: number) => void;
}

export const StoriesView: React.FC<StoriesViewProps> = ({
  completedStoryIds,
  speechRate,
  sfxEnabled,
  onCompleteStory,
}) => {
  const [activeStory, setActiveStory] = useState<Story | null>(null);
  const [revealedCount, setRevealedCount] = useState(1);
  const [showTranslations, setShowTranslations] = useState(true);
  const [speakingLineId, setSpeakingLineId] = useState<string | null>(null);
  const [autoPlaying, setAutoPlaying] = useState(false);

  const [phase, setPhase] = useState<'reading' | 'quiz' | 'done'>('reading');
  const [qIdx, setQIdx] = useState(0);
  const [selectedAns, setSelectedAns] = useState<number | null>(null);
  const [quizCorrectCount, setQuizCorrectCount] = useState(0);

  const autoPlayCancelRef = useRef(false);

  useEffect(() => {
    return () => {
      autoPlayCancelRef.current = true;
      stopSpeaking();
    };
  }, []);

  const openStory = (story: Story) => {
    playTapSfx(sfxEnabled);
    autoPlayCancelRef.current = true;
    stopSpeaking();
    setActiveStory(story);
    setRevealedCount(1);
    setPhase('reading');
    setQIdx(0);
    setSelectedAns(null);
    setQuizCorrectCount(0);
    setAutoPlaying(false);
    setSpeakingLineId(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const speakSingleLine = (lineId: string, text: string) => {
    autoPlayCancelRef.current = true;
    setAutoPlaying(false);
    speakEnglish(text, {
      rate: speechRate,
      onStart: () => setSpeakingLineId(lineId),
      onEnd: () => setSpeakingLineId(null),
    });
  };

  const handleAutoPlayStory = () => {
    if (!activeStory) return;
    if (autoPlaying) {
      autoPlayCancelRef.current = true;
      stopSpeaking();
      setAutoPlaying(false);
      setSpeakingLineId(null);
      return;
    }

    autoPlayCancelRef.current = false;
    setAutoPlaying(true);
    setRevealedCount(activeStory.lines.length);

    const playAt = (idx: number) => {
      if (autoPlayCancelRef.current || idx >= activeStory.lines.length) {
        setAutoPlaying(false);
        setSpeakingLineId(null);
        return;
      }
      const line = activeStory.lines[idx];
      speakEnglish(line.textEn, {
        rate: speechRate,
        onStart: () => setSpeakingLineId(line.id),
        onEnd: () => {
          if (!autoPlayCancelRef.current) {
            window.setTimeout(() => playAt(idx + 1), 350);
          }
        },
      });
    };

    playAt(0);
  };

  const handleAnswerQuestion = (optionIdx: number) => {
    if (!activeStory || selectedAns !== null) return;
    const question = activeStory.questions[qIdx];
    setSelectedAns(optionIdx);
    if (optionIdx === question.correctIndex) {
      playCorrectSfx(sfxEnabled);
      setQuizCorrectCount((c) => c + 1);
    } else {
      playWrongSfx(sfxEnabled);
    }
  };

  const handleNextQuestion = () => {
    if (!activeStory) return;
    playTapSfx(sfxEnabled);
    if (qIdx + 1 >= activeStory.questions.length) {
      onCompleteStory(activeStory.id, quizCorrectCount);
      setPhase('done');
      playCelebrationSfx(sfxEnabled);
      confetti({ particleCount: 70, spread: 70, origin: { y: 0.65 } });
    } else {
      setQIdx((i) => i + 1);
      setSelectedAns(null);
    }
  };

  if (!activeStory) {
    return (
      <div className="space-y-6 animate-pop-in">
        <div className="bg-white rounded-3xl p-5 sm:p-6 border-2 border-slate-100 shadow-sm">
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 flex items-center gap-2">
            <span>📖</span> Cerita Pendek Bergambar
          </h2>
          <p className="text-sm sm:text-base text-slate-500 mt-0.5">
            Baca &amp; dengarkan dialog seru bahasa Inggris, lalu jawab kuis cerita untuk mendapat bintang!
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {STORIES.map((story) => {
            const done = completedStoryIds.includes(story.id);
            return (
              <div
                key={story.id}
                className="bg-white rounded-[2rem] p-6 border-2 border-slate-100 hover:border-indigo-300 shadow-sm hover:shadow-md transition flex flex-col justify-between gap-5"
              >
                <div className="flex items-start gap-4">
                  <div
                    className={`w-20 h-20 rounded-3xl bg-gradient-to-br ${story.gradientFrom} ${story.gradientTo} flex items-center justify-center text-5xl shrink-0 shadow-sm`}
                  >
                    {story.coverEmoji}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2 mb-1">
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                        {story.gradeLabel}
                      </span>
                      {done && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-700">
                          <CheckCircle2 className="w-3 h-3" /> Tamat
                        </span>
                      )}
                    </div>
                    <h3 className="text-xl font-bold text-slate-900">
                      {story.titleId}
                    </h3>
                    <p className="text-xs font-bold text-indigo-600">
                      {story.titleEn}
                    </p>
                    <p className="text-sm text-slate-500 mt-1">
                      {story.subtitleId}
                    </p>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                  <span className="text-xs font-bold text-slate-400">
                    {story.lines.length} adegan • {story.questions.length} pertanyaan
                  </span>
                  <button
                    type="button"
                    onClick={() => openStory(story)}
                    className="btn-chunky inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-sm border-b-4 border-indigo-800 cursor-pointer"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    {done ? 'Baca Ulang' : 'Mulai Baca'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // STORY READER / QUIZ
  const visibleLines = activeStory.lines.slice(0, revealedCount);
  const latestScene =
    visibleLines[visibleLines.length - 1]?.sceneEmoji ?? activeStory.coverEmoji;
  const allRevealed = revealedCount >= activeStory.lines.length;

  return (
    <div className="max-w-3xl mx-auto space-y-5 animate-pop-in">
      {/* Top Reader Controls */}
      <div className="bg-white rounded-3xl p-4 sm:p-5 border-2 border-slate-100 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              autoPlayCancelRef.current = true;
              stopSpeaking();
              setAutoPlaying(false);
              setActiveStory(null);
            }}
            className="btn-chunky p-2.5 rounded-2xl bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer"
            aria-label="Kembali ke daftar cerita"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900">
              {activeStory.titleId}
            </h2>
            <p className="text-xs font-bold text-indigo-600">
              {activeStory.titleEn}
            </p>
          </div>
        </div>

        {phase === 'reading' && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                playTapSfx(sfxEnabled);
                setShowTranslations((s) => !s);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
            >
              {showTranslations ? (
                <>
                  <Eye className="w-4 h-4 text-indigo-600" /> Arti: Tampil
                </>
              ) : (
                <>
                  <EyeOff className="w-4 h-4 text-slate-500" /> Arti: Sembunyi
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleAutoPlayStory}
              className={`btn-chunky inline-flex items-center gap-1.5 px-4 py-2 rounded-2xl text-xs sm:text-sm font-bold border-b-4 cursor-pointer ${
                autoPlaying
                  ? 'bg-rose-500 text-white border-rose-700'
                  : 'bg-amber-400 hover:bg-amber-300 text-amber-950 border-amber-600'
              }`}
            >
              {autoPlaying ? (
                <>
                  <Square className="w-4 h-4 fill-current" /> Stop Audio
                </>
              ) : (
                <>
                  <Volume2 className="w-4 h-4" /> Bacakan Semua
                </>
              )}
            </button>
          </div>
        )}
      </div>

      {phase === 'reading' && (
        <>
          {/* Illustrated Scene Header */}
          <div
            className={`rounded-[2rem] p-6 bg-gradient-to-r ${activeStory.gradientFrom} ${activeStory.gradientTo} text-white text-center shadow-md`}
          >
            <div className="text-6xl sm:text-7xl tracking-widest drop-shadow-sm animate-float">
              {latestScene}
            </div>
            <p className="text-xs font-bold uppercase tracking-wider text-white/85 mt-3">
              Adegan {revealedCount} dari {activeStory.lines.length}
            </p>
          </div>

          {/* Story Bubbles */}
          <div className="space-y-3">
            {visibleLines.map((line) => {
              const isSpeaking = speakingLineId === line.id;
              return (
                <div
                  key={line.id}
                  onClick={() => speakSingleLine(line.id, line.textEn)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      speakSingleLine(line.id, line.textEn);
                    }
                  }}
                  className={`bg-white rounded-3xl p-4 sm:p-5 border-2 transition cursor-pointer flex items-start gap-3.5 animate-pop-in ${
                    isSpeaking
                      ? 'border-indigo-500 ring-4 ring-indigo-100 shadow-md'
                      : 'border-slate-100 hover:border-indigo-200 shadow-sm'
                  }`}
                >
                  <div className="w-12 h-12 rounded-2xl bg-indigo-50 flex items-center justify-center text-2xl shrink-0">
                    {line.speakerEmoji}
                  </div>
                  <div className="flex-1 min-w-0 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-indigo-600 uppercase tracking-wide">
                        {line.speaker}
                      </span>
                      <span className="text-xs font-bold text-slate-400 inline-flex items-center gap-1">
                        <Volume2 className="w-3.5 h-3.5" /> Ketuk untuk dengar
                      </span>
                    </div>
                    <p className="text-lg sm:text-xl font-bold text-slate-900 leading-snug">
                      {line.textEn}
                    </p>
                    {showTranslations && (
                      <p className="text-sm text-slate-500 font-medium">
                        {line.textId}
                      </p>
                    )}
                    {line.keyWords && line.keyWords.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {line.keyWords.map((kw) => (
                          <span
                            key={kw.word}
                            className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200"
                          >
                            {kw.word} = {kw.meaningId}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Step Forward CTA */}
          <div className="flex justify-center pt-2">
            {!allRevealed ? (
              <button
                type="button"
                onClick={() => {
                  playTapSfx(sfxEnabled);
                  const nextIdx = revealedCount;
                  setRevealedCount((c) => c + 1);
                  const nextLine = activeStory.lines[nextIdx];
                  if (nextLine) {
                    speakSingleLine(nextLine.id, nextLine.textEn);
                  }
                }}
                className="btn-chunky px-7 py-3.5 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-base border-b-4 border-indigo-800 cursor-pointer shadow"
              >
                Lanjut Kalimat Berikutnya →
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  playTapSfx(sfxEnabled);
                  autoPlayCancelRef.current = true;
                  stopSpeaking();
                  setAutoPlaying(false);
                  setPhase('quiz');
                }}
                className="btn-chunky inline-flex items-center gap-2 px-7 py-3.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-white font-bold text-base border-b-4 border-emerald-700 cursor-pointer shadow"
              >
                <BookOpenCheck className="w-5 h-5" />
                Jawab Kuis Cerita ({activeStory.questions.length} Soal) →
              </button>
            )}
          </div>
        </>
      )}

      {phase === 'quiz' && (
        <div className="bg-white rounded-[2rem] p-6 sm:p-8 border-4 border-indigo-100 shadow-lg space-y-5">
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="px-3 py-1 rounded-full bg-indigo-50 text-indigo-700">
              Pertanyaan Cerita {qIdx + 1} / {activeStory.questions.length}
            </span>
          </div>

          <h3 className="text-xl sm:text-2xl font-bold text-slate-900">
            {activeStory.questions[qIdx].questionId}
          </h3>

          <div className="space-y-3">
            {activeStory.questions[qIdx].options.map((opt, idx) => {
              const isCorrect = idx === activeStory.questions[qIdx].correctIndex;
              const isPicked = selectedAns === idx;
              let style =
                'bg-slate-50 hover:bg-indigo-50 border-slate-200 text-slate-800';
              if (selectedAns !== null) {
                if (isCorrect) {
                  style = 'bg-emerald-50 border-emerald-400 text-emerald-900';
                } else if (isPicked) {
                  style = 'bg-rose-50 border-rose-400 text-rose-900';
                } else {
                  style = 'bg-slate-50 border-slate-100 text-slate-400';
                }
              }

              return (
                <button
                  key={opt}
                  type="button"
                  disabled={selectedAns !== null}
                  onClick={() => handleAnswerQuestion(idx)}
                  className={`btn-chunky w-full text-left px-5 py-4 rounded-2xl border-2 border-b-4 font-bold text-base cursor-pointer transition ${style}`}
                >
                  {opt}
                </button>
              );
            })}
          </div>

          {selectedAns !== null && (
            <div
              className={`rounded-2xl p-4 border-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-pop-in ${
                selectedAns === activeStory.questions[qIdx].correctIndex
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                  : 'bg-rose-50 border-rose-300 text-rose-900'
              }`}
            >
              <div className="flex items-start gap-2">
                {selectedAns === activeStory.questions[qIdx].correctIndex ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                )}
                <p className="text-sm font-semibold">
                  {activeStory.questions[qIdx].explanationId}
                </p>
              </div>
              <button
                type="button"
                onClick={handleNextQuestion}
                className="btn-chunky px-5 py-2.5 rounded-2xl bg-indigo-600 text-white font-bold text-sm border-b-4 border-indigo-800 cursor-pointer shrink-0"
              >
                {qIdx + 1 >= activeStory.questions.length
                  ? 'Selesai 🏆'
                  : 'Soal Berikutnya →'}
              </button>
            </div>
          )}
        </div>
      )}

      {phase === 'done' && (
        <div className="bg-white rounded-[2rem] p-8 border-4 border-amber-200 shadow-xl text-center space-y-5 animate-pop-in">
          <div className="text-6xl animate-float">{activeStory.coverEmoji}</div>
          <div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold">
              <Trophy className="w-4 h-4" /> Cerita Selesai!
            </span>
            <h3 className="text-3xl font-bold text-slate-900 mt-2">
              Hebat! Kamu menamatkan cerita ini!
            </h3>
            <p className="text-slate-500 mt-1">
              Jawaban benar: {quizCorrectCount}/{activeStory.questions.length} soal
            </p>
          </div>

          <div className="inline-flex items-center gap-4 bg-amber-50 border border-amber-200 rounded-2xl px-6 py-3 font-display font-bold text-lg text-amber-900">
            <span className="flex items-center gap-1">
              <Sparkles className="w-5 h-5 text-amber-500" />+
              {8 + quizCorrectCount * 2} ⭐
            </span>
            <span>+{10 + quizCorrectCount * 3} 🪙</span>
          </div>

          <div className="flex justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => setActiveStory(null)}
              className="btn-chunky px-6 py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold border-b-4 border-indigo-800 cursor-pointer"
            >
              Pilih Cerita Lainnya 📖
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
