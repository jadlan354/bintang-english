import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  HelpCircle,
  RotateCcw,
  Sparkles,
  SpellCheck,
  Volume2,
} from 'lucide-react';
import confetti from 'canvas-confetti';
import { PHONICS_ITEMS } from '../data/phonics';
import { UNITS } from '../data/curriculum';
import { PhonicsItem, VocabItem } from '../types/learning';
import { SpeakButton } from './SpeakButton';
import { speakEnglish } from '../utils/audio';
import { playCorrectSfx, playTapSfx, playWrongSfx } from '../utils/sfx';

interface PhonicsViewProps {
  practicedPhonicsIds: string[];
  speechRate: number;
  sfxEnabled: boolean;
  onPracticePhonics: (phonicsId: string) => void;
  onMasterWord: (wordId: string) => boolean;
}

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export const PhonicsView: React.FC<PhonicsViewProps> = ({
  practicedPhonicsIds,
  speechRate,
  sfxEnabled,
  onPracticePhonics,
  onMasterWord,
}) => {
  const [tab, setTab] = useState<'board' | 'spell'>('board');
  const [selectedPhonics, setSelectedPhonics] = useState<PhonicsItem>(
    PHONICS_ITEMS[0]
  );

  // Spelling practice pool: single words without spaces/apostrophes
  const spellingPool: VocabItem[] = useMemo(() => {
    return UNITS.flatMap((u) => u.words).filter((w) =>
      /^[A-Za-z]{3,8}$/.test(w.word)
    );
  }, []);

  const [spellIdx, setSpellIdx] = useState(0);
  const currentSpellWord = spellingPool[spellIdx % spellingPool.length];
  const targetLetters = currentSpellWord.word.toUpperCase().split('');

  const [tilePool, setTilePool] = useState<{ id: number; char: string }[]>(() =>
    shuffleArray(
      targetLetters.map((char, id) => ({ id, char }))
    )
  );
  const [placedTileIds, setPlacedTileIds] = useState<number[]>([]);
  const [spellStatus, setSpellStatus] = useState<'idle' | 'correct' | 'wrong'>(
    'idle'
  );

  const resetSpellingForIndex = (nextIndex: number) => {
    const word = spellingPool[nextIndex % spellingPool.length];
    const chars = word.word.toUpperCase().split('');
    setSpellIdx(nextIndex % spellingPool.length);
    setTilePool(shuffleArray(chars.map((char, id) => ({ id, char }))));
    setPlacedTileIds([]);
    setSpellStatus('idle');
  };

  const handleSelectPhonics = (item: PhonicsItem) => {
    setSelectedPhonics(item);
    onPracticePhonics(item.id);
    speakEnglish(item.speakText, { rate: Math.min(0.85, speechRate) });
  };

  const handlePickTile = (tileId: number) => {
    if (spellStatus === 'correct') return;
    if (placedTileIds.includes(tileId)) return;

    playTapSfx(sfxEnabled);
    const nextPlaced = [...placedTileIds, tileId];
    setPlacedTileIds(nextPlaced);
    setSpellStatus('idle');

    if (nextPlaced.length === targetLetters.length) {
      const attempt = nextPlaced
        .map((id) => tilePool.find((t) => t.id === id)?.char ?? '')
        .join('');
      if (attempt === currentSpellWord.word.toUpperCase()) {
        setSpellStatus('correct');
        playCorrectSfx(sfxEnabled);
        onMasterWord(currentSpellWord.id);
        confetti({ particleCount: 45, spread: 60, origin: { y: 0.7 } });
        speakEnglish(currentSpellWord.word, { rate: speechRate });
      } else {
        setSpellStatus('wrong');
        playWrongSfx(sfxEnabled);
      }
    }
  };

  const handleRemovePlaced = (posIdx: number) => {
    if (spellStatus === 'correct') return;
    playTapSfx(sfxEnabled);
    setPlacedTileIds((prev) => prev.filter((_, idx) => idx !== posIdx));
    setSpellStatus('idle');
  };

  const handleHint = () => {
    if (spellStatus === 'correct') return;
    const nextPos = placedTileIds.length;
    if (nextPos >= targetLetters.length) return;
    const neededChar = targetLetters[nextPos];
    const match = tilePool.find(
      (t) => t.char === neededChar && !placedTileIds.includes(t.id)
    );
    if (match) {
      handlePickTile(match.id);
    }
  };

  const letters = PHONICS_ITEMS.filter((p) => p.type === 'letter');
  const digraphs = PHONICS_ITEMS.filter((p) => p.type === 'digraph');

  return (
    <div className="space-y-6 animate-pop-in">
      {/* Header */}
      <div className="bg-white rounded-3xl p-5 border-2 border-slate-100 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 flex items-center gap-2">
            <span>🔤</span> Lab Phonics &amp; Mengeja
          </h2>
          <p className="text-sm sm:text-base text-slate-500 mt-0.5">
            Pelajari bunyi huruf bahasa Inggris A–Z dan latihan mengeja kata!
          </p>
        </div>

        <div className="inline-flex bg-slate-100 p-1.5 rounded-2xl">
          <button
            type="button"
            onClick={() => {
              playTapSfx(sfxEnabled);
              setTab('board');
            }}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold cursor-pointer transition ${
              tab === 'board'
                ? 'bg-white text-indigo-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-800'
            }`}
          >
            <Volume2 className="w-4 h-4" />
            Papan Bunyi
          </button>
          <button
            type="button"
            onClick={() => {
              playTapSfx(sfxEnabled);
              setTab('spell');
            }}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold cursor-pointer transition ${
              tab === 'spell'
                ? 'bg-white text-indigo-700 shadow-sm'
                : 'text-slate-600 hover:text-slate-800'
            }`}
          >
            <SpellCheck className="w-4 h-4" />
            Eja Kata
          </button>
        </div>
      </div>

      {tab === 'board' ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          {/* Focus Card */}
          <div className="lg:sticky lg:top-24 bg-white rounded-[2rem] p-6 border-4 border-indigo-100 shadow-md space-y-5">
            <div className="flex items-center justify-between">
              <span className="px-3 py-1 rounded-full text-xs font-bold bg-indigo-50 text-indigo-700">
                {selectedPhonics.type === 'letter'
                  ? 'Huruf Tunggal'
                  : 'Gabungan Huruf (Digraph)'}
              </span>
              <span className="text-xs font-bold text-emerald-600">
                {practicedPhonicsIds.length}/{PHONICS_ITEMS.length} Dilatih
              </span>
            </div>

            <div className="flex items-center gap-4">
              <div
                className={`w-24 h-24 rounded-3xl border-2 flex items-center justify-center text-5xl font-display font-bold shadow-sm ${selectedPhonics.color}`}
              >
                {selectedPhonics.symbol}
              </div>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  Cara Bunyi
                </p>
                <p className="text-base font-bold text-slate-800 leading-snug mt-0.5">
                  {selectedPhonics.soundHintId}
                </p>
              </div>
            </div>

            <div className="bg-slate-50 rounded-2xl p-4 flex items-center justify-between gap-3 border border-slate-100">
              <div className="flex items-center gap-3">
                <span className="text-4xl">{selectedPhonics.emoji}</span>
                <div>
                  <p className="text-xl font-bold text-slate-900">
                    {selectedPhonics.exampleWord}
                  </p>
                  <p className="text-sm font-semibold text-slate-500">
                    {selectedPhonics.exampleMeaningId}
                  </p>
                </div>
              </div>
              <SpeakButton
                text={selectedPhonics.exampleWord}
                rate={speechRate}
                variant="soft"
                size="sm"
              />
            </div>

            <div className="flex gap-2.5">
              <SpeakButton
                text={selectedPhonics.speakText}
                rate={speechRate}
                label="Bunyikan"
                variant="primary"
                className="flex-1"
              />
              <SpeakButton
                text={selectedPhonics.speakText}
                slowMode
                label="Pelan"
                variant="amber"
              />
            </div>
          </div>

          {/* Letter Grid */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white rounded-3xl p-5 border-2 border-slate-100 shadow-sm space-y-4">
              <h3 className="text-lg font-bold text-slate-800">
                Huruf A – Z (Ketuk untuk mendengar!)
              </h3>
              <div className="grid grid-cols-4 sm:grid-cols-6 md:grid-cols-7 gap-2.5">
                {letters.map((item) => {
                  const active = selectedPhonics.id === item.id;
                  const done = practicedPhonicsIds.includes(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelectPhonics(item)}
                      className={`btn-chunky relative rounded-2xl p-3 border-2 border-b-4 flex flex-col items-center justify-center gap-1 cursor-pointer ${
                        item.color
                      } ${active ? 'ring-4 ring-indigo-300 scale-105' : ''}`}
                    >
                      <span className="text-2xl font-display font-bold leading-none">
                        {item.symbol}
                      </span>
                      <span className="text-base leading-none">{item.emoji}</span>
                      {done && (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 absolute top-1.5 right-1.5" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="bg-white rounded-3xl p-5 border-2 border-slate-100 shadow-sm space-y-4">
              <div>
                <h3 className="text-lg font-bold text-slate-800">
                  Bunyi Khusus Gabungan Huruf
                </h3>
                <p className="text-sm text-slate-500">
                  Di bahasa Inggris, dua huruf yang digabung sering menghasilkan bunyi baru!
                </p>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {digraphs.map((item) => {
                  const active = selectedPhonics.id === item.id;
                  const done = practicedPhonicsIds.includes(item.id);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => handleSelectPhonics(item)}
                      className={`btn-chunky relative rounded-2xl p-4 border-2 border-b-4 flex items-center gap-3 text-left cursor-pointer ${
                        item.color
                      } ${active ? 'ring-4 ring-indigo-300' : ''}`}
                    >
                      <span className="text-2xl font-display font-bold">
                        {item.symbol}
                      </span>
                      <div className="min-w-0">
                        <p className="font-bold text-sm truncate">
                          {item.exampleWord}
                        </p>
                        <p className="text-xs opacity-80 truncate">
                          {item.exampleMeaningId}
                        </p>
                      </div>
                      {done && (
                        <CheckCircle2 className="w-4 h-4 text-emerald-700 absolute top-2 right-2" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* SPELLING BUILDER */
        <div className="max-w-xl mx-auto bg-white rounded-[2rem] p-6 sm:p-8 border-4 border-indigo-100 shadow-lg space-y-6">
          <div className="flex items-center justify-between">
            <span className="px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800">
              Latihan Mengeja • Kata {spellIdx + 1}/{spellingPool.length}
            </span>
            <button
              type="button"
              onClick={() => {
                playTapSfx(sfxEnabled);
                resetSpellingForIndex(
                  Math.floor(Math.random() * spellingPool.length)
                );
              }}
              className="text-xs font-bold text-indigo-600 hover:underline cursor-pointer"
            >
              Ganti Kata Acak 🎲
            </button>
          </div>

          <div className="flex flex-col items-center text-center gap-2">
            <div className="w-24 h-24 rounded-3xl bg-sky-50 border-2 border-sky-100 flex items-center justify-center text-6xl">
              {currentSpellWord.emoji}
            </div>
            <h3 className="text-2xl font-bold text-slate-900">
              {currentSpellWord.meaningId}
            </h3>
            <p className="text-sm text-slate-500">
              Susun huruf di bawah untuk mengeja kata dalam bahasa Inggris!
            </p>
            <div className="flex gap-2 mt-1">
              <SpeakButton
                text={currentSpellWord.word}
                rate={speechRate}
                label="Dengar Suara"
                size="sm"
                variant="primary"
              />
              <SpeakButton
                text={currentSpellWord.word}
                slowMode
                label="Pelan"
                size="sm"
                variant="soft"
              />
            </div>
          </div>

          {/* Letter Slots */}
          <div
            className={`flex flex-wrap justify-center gap-2 py-3 ${
              spellStatus === 'wrong' ? 'animate-wiggle' : ''
            }`}
          >
            {targetLetters.map((_, idx) => {
              const tileId = placedTileIds[idx];
              const tile =
                tileId !== undefined
                  ? tilePool.find((t) => t.id === tileId)
                  : undefined;

              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => tile && handleRemovePlaced(idx)}
                  disabled={!tile || spellStatus === 'correct'}
                  className={`w-12 h-14 sm:w-14 sm:h-16 rounded-2xl border-2 font-display text-2xl sm:text-3xl font-bold flex items-center justify-center transition ${
                    spellStatus === 'correct'
                      ? 'bg-emerald-500 text-white border-emerald-700'
                      : spellStatus === 'wrong'
                      ? 'bg-rose-100 text-rose-700 border-rose-400 cursor-pointer'
                      : tile
                      ? 'bg-indigo-600 text-white border-indigo-800 border-b-4 cursor-pointer hover:bg-indigo-500'
                      : 'bg-slate-50 border-dashed border-slate-300 text-slate-300'
                  }`}
                >
                  {tile ? tile.char : ''}
                </button>
              );
            })}
          </div>

          {spellStatus === 'wrong' && (
            <p className="text-center text-sm font-bold text-rose-600">
              Hampir tepat! Ketuk huruf di kotak atas untuk menggantinya, atau tekan Bantuan.
            </p>
          )}

          {spellStatus === 'correct' && (
            <div className="bg-emerald-50 border-2 border-emerald-200 rounded-2xl p-4 text-center space-y-2">
              <p className="text-emerald-800 font-bold text-lg flex items-center justify-center gap-2">
                <Sparkles className="w-5 h-5 text-emerald-600" />
                Hebat! Ejaannya &ldquo;{currentSpellWord.word}&rdquo; benar!
              </p>
              <button
                type="button"
                onClick={() => {
                  playTapSfx(sfxEnabled);
                  resetSpellingForIndex(spellIdx + 1);
                }}
                className="btn-chunky px-5 py-2.5 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-white font-bold border-b-4 border-emerald-700 cursor-pointer"
              >
                Kata Berikutnya →
              </button>
            </div>
          )}

          {/* Available Scrambled Tiles */}
          <div className="flex flex-wrap justify-center gap-2.5 pt-2">
            {tilePool.map((tile) => {
              const used = placedTileIds.includes(tile.id);
              return (
                <button
                  key={tile.id}
                  type="button"
                  disabled={used || spellStatus === 'correct'}
                  onClick={() => handlePickTile(tile.id)}
                  className={`btn-chunky w-12 h-14 sm:w-14 sm:h-16 rounded-2xl font-display text-2xl font-bold border-2 border-b-4 transition ${
                    used
                      ? 'bg-slate-100 text-transparent border-slate-200 cursor-default shadow-none'
                      : 'bg-amber-100 hover:bg-amber-200 text-amber-950 border-amber-300 cursor-pointer shadow-sm'
                  }`}
                >
                  {tile.char}
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={() => {
                playTapSfx(sfxEnabled);
                setPlacedTileIds([]);
                setSpellStatus('idle');
              }}
              className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-500 hover:text-slate-700 cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Ulangi
            </button>

            <button
              type="button"
              onClick={handleHint}
              disabled={spellStatus === 'correct'}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-sm font-bold cursor-pointer disabled:opacity-50"
            >
              <HelpCircle className="w-4 h-4" />
              Bantuan 1 Huruf
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
