import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Play, RotateCcw } from 'lucide-react';
import type { GameResultPayload } from '../types/arcade';
import { arcadeAudio } from '../utils/sound';

type GamePhase = 'TITLE_MENU' | 'PLAYING' | 'GAME_OVER';
type Difficulty = '4x4' | '6x4';

interface MemoryCipherGameProps {
  onGameComplete: (result: GameResultPayload) => void;
  onExit: () => void;
}

interface CardItem {
  uid: number;
  symbolId: number;
  flipped: boolean;
  matched: boolean;
}

const SYMBOLS = [
  { id: 0, label: 'Compass', color: '#60A5FA' },
  { id: 1, label: 'Prism', color: '#FBBF24' },
  { id: 2, label: 'Hex', color: '#34D399' },
  { id: 3, label: 'Ring', color: '#F87171' },
  { id: 4, label: 'Star', color: '#A78BFA' },
  { id: 5, label: 'Cross', color: '#38BDF8' },
  { id: 6, label: 'Crown', color: '#FB923C' },
  { id: 7, label: 'Shield', color: '#2DD4BF' },
  { id: 8, label: 'Hourglass', color: '#E879F9' },
  { id: 9, label: 'Bolt', color: '#FACC15' },
  { id: 10, label: 'Orbital', color: '#818CF8' },
  { id: 11, label: 'Chevron', color: '#4ADE80' },
];

const SymbolIcon: React.FC<{ symbolId: number }> = ({ symbolId }) => {
  const sym = SYMBOLS[symbolId] || SYMBOLS[0];
  return (
    <svg viewBox="0 0 36 36" className="w-8 h-8" fill="none" style={{ color: sym.color }}>
      {symbolId === 0 && (
        <>
          <circle cx="18" cy="18" r="12" stroke="currentColor" strokeWidth="2.2" />
          <path d="M18 9L21.5 18L18 27L14.5 18L18 9Z" fill="currentColor" />
        </>
      )}
      {symbolId === 1 && (
        <path d="M18 6L30 28H6L18 6Z" stroke="currentColor" strokeWidth="2.4" strokeLinejoin="round" />
      )}
      {symbolId === 2 && (
        <path d="M18 5L29 11.5V24.5L18 31L7 24.5V11.5L18 5Z" stroke="currentColor" strokeWidth="2.3" />
      )}
      {symbolId === 3 && (
        <>
          <circle cx="18" cy="18" r="11" stroke="currentColor" strokeWidth="2.4" />
          <circle cx="18" cy="18" r="4.5" stroke="currentColor" strokeWidth="2.4" />
        </>
      )}
      {symbolId === 4 && (
        <path
          d="M18 5L21.5 13.5L30.5 14.2L23.5 20L25.8 29L18 24.2L10.2 29L12.5 20L5.5 14.2L14.5 13.5L18 5Z"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinejoin="round"
        />
      )}
      {symbolId === 5 && (
        <path d="M18 7V29M7 18H29" stroke="currentColor" strokeWidth="3.2" strokeLinecap="round" />
      )}
      {symbolId === 6 && (
        <path
          d="M6 26L9 11L15.5 18L18 9L20.5 18L27 11L30 26H6Z"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
      )}
      {symbolId === 7 && (
        <path
          d="M8 7H28V17C28 24 18 30 18 30C18 30 8 24 8 17V7Z"
          stroke="currentColor"
          strokeWidth="2.3"
        />
      )}
      {symbolId === 8 && (
        <path
          d="M10 7H26L18 18L26 29H10L18 18L10 7Z"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
      )}
      {symbolId === 9 && (
        <path
          d="M20 5L9 20H18L16 31L27 16H18L20 5Z"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
      )}
      {symbolId === 10 && (
        <>
          <ellipse cx="18" cy="18" rx="12" ry="5.5" transform="rotate(35 18 18)" stroke="currentColor" strokeWidth="2" />
          <ellipse cx="18" cy="18" rx="12" ry="5.5" transform="rotate(-35 18 18)" stroke="currentColor" strokeWidth="2" />
          <circle cx="18" cy="18" r="2.8" fill="currentColor" />
        </>
      )}
      {symbolId === 11 && (
        <path
          d="M9 14L18 8L27 14M9 24L18 18L27 24"
          stroke="currentColor"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
    </svg>
  );
};

function buildDeck(diff: Difficulty): CardItem[] {
  const pairCount = diff === '4x4' ? 8 : 12;
  const pool: number[] = [];
  for (let i = 0; i < pairCount; i++) {
    pool.push(i, i);
  }
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.map((symbolId, idx) => ({
    uid: idx,
    symbolId,
    flipped: false,
    matched: false,
  }));
}

export const MemoryCipherGame: React.FC<MemoryCipherGameProps> = ({
  onGameComplete,
  onExit,
}) => {
  const [phase, setPhase] = useState<GamePhase>('TITLE_MENU');
  const [difficulty, setDifficulty] = useState<Difficulty>('4x4');
  const [cards, setCards] = useState<CardItem[]>(() => buildDeck('4x4'));
  const [selected, setSelected] = useState<number[]>([]);
  const [locked, setLocked] = useState(false);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const [matches, setMatches] = useState(0);
  const [elapsedSec, setElapsedSec] = useState(0);

  const timerRef = useRef<number | null>(null);
  const resultSentRef = useRef(false);

  const clearTimer = () => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  useEffect(() => {
    if (phase === 'PLAYING') {
      timerRef.current = window.setInterval(() => {
        setElapsedSec((prev) => prev + 1);
      }, 1000);
    } else {
      clearTimer();
    }
    return () => clearTimer();
  }, [phase]);

  const startGame = useCallback(
    (chosenDiff: Difficulty = difficulty) => {
      arcadeAudio.playClick();
      setDifficulty(chosenDiff);
      setCards(buildDeck(chosenDiff));
      setSelected([]);
      setLocked(false);
      setScore(0);
      setStreak(0);
      setAttempts(0);
      setMatches(0);
      setElapsedSec(0);
      resultSentRef.current = false;
      setPhase('PLAYING');
    },
    [difficulty]
  );

  const handleCardClick = (idx: number) => {
    if (phase !== 'PLAYING' || locked) return;
    const target = cards[idx];
    if (!target || target.flipped || target.matched) return;

    arcadeAudio.playFlip();
    const updated = cards.map((c, i) => (i === idx ? { ...c, flipped: true } : c));
    setCards(updated);

    const nextSelected = [...selected, idx];
    setSelected(nextSelected);

    if (nextSelected.length === 2) {
      setLocked(true);
      const [firstIdx, secondIdx] = nextSelected;
      const first = updated[firstIdx];
      const second = updated[secondIdx];
      const nextAttempts = attempts + 1;
      setAttempts(nextAttempts);

      if (first.symbolId === second.symbolId) {
        const nextStreak = streak + 1;
        const gained = 220 + nextStreak * 90;
        const nextScore = score + gained;
        const nextMatches = matches + 1;
        const totalPairs = difficulty === '4x4' ? 8 : 12;

        setTimeout(() => {
          arcadeAudio.playMatch();
          setCards((prev) =>
            prev.map((c, i) =>
              i === firstIdx || i === secondIdx ? { ...c, matched: true } : c
            )
          );
          setStreak(nextStreak);
          setScore(nextScore);
          setMatches(nextMatches);
          setSelected([]);
          setLocked(false);

          if (nextMatches === totalPairs) {
            const accuracy = Math.min(100, Math.round((totalPairs / nextAttempts) * 100));
            const timeBonus = Math.max(0, 600 - elapsedSec * 4);
            const finalScore = nextScore + timeBonus + accuracy * 8;
            setScore(finalScore);
            arcadeAudio.playVictory();
            setPhase('GAME_OVER');

            if (!resultSentRef.current) {
              resultSentRef.current = true;
              onGameComplete({
                gameId: 'memory-cipher',
                score: finalScore,
                durationSec: Math.max(1, elapsedSec),
                accuracy,
                levelOrWave: difficulty === '4x4' ? 4 : 6,
                note: `${difficulty} board cleared (${accuracy}% accuracy)`,
              });
            }
          }
        }, 240);
      } else {
        setTimeout(() => {
          arcadeAudio.playMismatch();
          setCards((prev) =>
            prev.map((c, i) =>
              i === firstIdx || i === secondIdx ? { ...c, flipped: false } : c
            )
          );
          setStreak(0);
          setSelected([]);
          setLocked(false);
        }, 620);
      }
    }
  };

  const totalPairs = difficulty === '4x4' ? 8 : 12;
  const accuracy = attempts > 0 ? Math.min(100, Math.round((matches / attempts) * 100)) : 100;

  return (
    <div className="w-full h-full flex flex-col items-center justify-center bg-[#060A11] p-4 select-none">
      <div className={`w-full ${difficulty === '6x4' ? 'max-w-[600px]' : 'max-w-[460px]'} space-y-4`}>
        {/* Compact HUD */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 font-mono tabular-nums text-xs">
            <div className="px-3 py-1.5 rounded-lg bg-[#111827] border border-slate-800">
              <span className="text-slate-400">SCORE </span>
              <strong className="text-white">{score.toLocaleString()}</strong>
            </div>
            <div className="px-3 py-1.5 rounded-lg bg-[#111827] border border-slate-800">
              <span className="text-slate-400">PAIRS </span>
              <strong className="text-indigo-400">
                {matches}/{totalPairs}
              </strong>
            </div>
            {streak > 1 && (
              <div className="px-3 py-1.5 rounded-lg bg-amber-950/70 border border-amber-700/60 text-amber-300">
                {streak}x STREAK
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 font-mono tabular-nums text-xs text-slate-300">
            <span>{elapsedSec}s</span>
            <button
              type="button"
              onClick={() => startGame(difficulty)}
              title="Restart board"
              className="p-2 rounded-lg bg-[#111827] border border-slate-800 hover:text-white cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Card Table */}
        <div className="relative p-4 rounded-xl bg-[#0D131F] border border-slate-800 shadow-2xl">
          <div
            className={`grid gap-2.5 sm:gap-3 ${
              difficulty === '6x4' ? 'grid-cols-4 sm:grid-cols-6' : 'grid-cols-4'
            }`}
          >
            {cards.map((card, idx) => {
              const revealed = card.flipped || card.matched;
              return (
                <button
                  key={card.uid}
                  type="button"
                  onClick={() => handleCardClick(idx)}
                  disabled={revealed || locked}
                  aria-label={revealed ? `Revealed card` : `Hidden card ${idx + 1}`}
                  className="perspective-1000 aspect-square min-h-[58px] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 rounded-lg"
                >
                  <div
                    className={`relative w-full h-full transition-transform duration-200 transform-style-3d ${
                      revealed ? 'rotate-y-180' : ''
                    }`}
                  >
                    {/* Card Back */}
                    <div className="absolute inset-0 backface-hidden rounded-lg bg-[#162032] border border-slate-700/80 hover:border-indigo-500/70 flex items-center justify-center">
                      <div className="w-4 h-4 rotate-45 border border-slate-600/80" />
                    </div>

                    {/* Card Front */}
                    <div
                      className={`absolute inset-0 backface-hidden rotate-y-180 rounded-lg border flex items-center justify-center ${
                        card.matched
                          ? 'bg-emerald-950/50 border-emerald-600/70'
                          : 'bg-[#0B101B] border-indigo-500/70'
                      }`}
                    >
                      <SymbolIcon symbolId={card.symbolId} />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {phase === 'TITLE_MENU' && (
            <div className="absolute inset-0 rounded-xl bg-[#070B12]/90 flex flex-col items-center justify-center p-6 text-center">
              <svg viewBox="0 0 64 64" className="w-12 h-12 text-indigo-400 mb-3" fill="none">
                <rect x="10" y="12" width="24" height="34" rx="4" stroke="currentColor" strokeWidth="2.4" />
                <rect x="28" y="18" width="24" height="34" rx="4" fill="#1E1B4B" stroke="currentColor" strokeWidth="2.4" />
                <circle cx="40" cy="35" r="5" fill="currentColor" />
              </svg>
              <h2 className="font-display text-3xl font-bold text-white">Memory Cipher</h2>
              <p className="mt-2 text-sm text-slate-300 max-w-xs">
                Match geometric emblem pairs in consecutive streaks for bonus score multipliers.
              </p>

              <div className="mt-5 flex items-center gap-2 p-1 rounded-lg bg-[#0B0F17] border border-slate-800">
                <button
                  type="button"
                  onClick={() => setDifficulty('4x4')}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                    difficulty === '4x4' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  4×4 Standard
                </button>
                <button
                  type="button"
                  onClick={() => setDifficulty('6x4')}
                  className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                    difficulty === '6x4' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                  }`}
                >
                  6×4 Master
                </button>
              </div>

              <button
                type="button"
                onClick={() => startGame(difficulty)}
                className="mt-5 px-6 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold flex items-center gap-2 cursor-pointer"
              >
                <Play className="w-4 h-4" />
                Start Game
              </button>
            </div>
          )}

          {phase === 'GAME_OVER' && (
            <div className="absolute inset-0 rounded-xl bg-[#070B12]/92 flex flex-col items-center justify-center p-6 text-center">
              <span className="text-xs font-mono text-emerald-400">CIPHER SOLVED</span>
              <h3 className="mt-1 font-display text-3xl font-bold text-white tabular-nums">
                {score.toLocaleString()} pts
              </h3>
              <p className="mt-2 text-xs font-mono text-slate-300 tabular-nums">
                {elapsedSec}s · {accuracy}% Accuracy · {attempts} Attempts
              </p>
              <div className="mt-6 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => startGame(difficulty)}
                  className="px-5 py-2.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold flex items-center gap-2 cursor-pointer"
                >
                  <RotateCcw className="w-4 h-4" />
                  Play Again
                </button>
                <button
                  type="button"
                  onClick={onExit}
                  className="px-4 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-medium cursor-pointer"
                >
                  Exit
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
