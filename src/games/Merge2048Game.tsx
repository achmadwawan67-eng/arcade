import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Play, RotateCcw, Undo2 } from 'lucide-react';
import type { GameResultPayload } from '../types/arcade';
import { arcadeAudio } from '../utils/sound';

type GamePhase = 'TITLE_MENU' | 'PLAYING' | 'GAME_OVER';
type Direction = 'up' | 'down' | 'left' | 'right';

interface Merge2048GameProps {
  onGameComplete: (result: GameResultPayload) => void;
  onExit: () => void;
}

type Grid = number[][];

function createEmptyGrid(): Grid {
  return [
    [0, 0, 0, 0],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
  ];
}

function cloneGrid(g: Grid): Grid {
  return g.map((row) => [...row]);
}

function spawnTile(g: Grid): Grid {
  const empty: { r: number; c: number }[] = [];
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      if (g[r][c] === 0) empty.push({ r, c });
    }
  }
  if (empty.length === 0) return g;
  const pick = empty[Math.floor(Math.random() * empty.length)];
  const next = cloneGrid(g);
  next[pick.r][pick.c] = Math.random() < 0.9 ? 2 : 4;
  return next;
}

function slideRowLeft(row: number[]): { row: number[]; gained: number; mergedMax: number } {
  const compact = row.filter((v) => v !== 0);
  const out: number[] = [];
  let gained = 0;
  let mergedMax = 0;

  for (let i = 0; i < compact.length; i++) {
    if (i + 1 < compact.length && compact[i] === compact[i + 1]) {
      const merged = compact[i] * 2;
      out.push(merged);
      gained += merged;
      if (merged > mergedMax) mergedMax = merged;
      i++;
    } else {
      out.push(compact[i]);
    }
  }

  while (out.length < 4) out.push(0);
  return { row: out, gained, mergedMax };
}

function rotateCW(g: Grid): Grid {
  const out = createEmptyGrid();
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      out[c][3 - r] = g[r][c];
    }
  }
  return out;
}

function canMove(g: Grid): boolean {
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 4; c++) {
      if (g[r][c] === 0) return true;
      if (r < 3 && g[r][c] === g[r + 1][c]) return true;
      if (c < 3 && g[r][c] === g[r][c + 1]) return true;
    }
  }
  return false;
}

function getMaxTile(g: Grid): number {
  let max = 0;
  for (const row of g) {
    for (const val of row) {
      if (val > max) max = val;
    }
  }
  return max;
}

const TILE_STYLES: Record<number, string> = {
  0: 'bg-[#0F172A] text-transparent border-slate-800/80',
  2: 'bg-slate-800 text-slate-100 border-slate-700',
  4: 'bg-slate-700 text-white border-slate-600',
  8: 'bg-amber-900/90 text-amber-100 border-amber-700',
  16: 'bg-amber-700 text-white border-amber-500',
  32: 'bg-orange-700 text-white border-orange-500',
  64: 'bg-orange-600 text-white border-orange-400',
  128: 'bg-blue-700 text-white border-blue-500',
  256: 'bg-blue-600 text-white border-blue-400',
  512: 'bg-indigo-600 text-white border-indigo-400',
  1024: 'bg-emerald-600 text-white border-emerald-400',
  2048: 'bg-amber-500 text-slate-950 border-amber-300',
};

export const Merge2048Game: React.FC<Merge2048GameProps> = ({ onGameComplete, onExit }) => {
  const [phase, setPhase] = useState<GamePhase>('TITLE_MENU');
  const [grid, setGrid] = useState<Grid>(() => spawnTile(spawnTile(createEmptyGrid())));
  const [score, setScore] = useState(0);
  const [moves, setMoves] = useState(0);
  const [history, setHistory] = useState<{ grid: Grid; score: number; moves: number } | null>(null);
  const startTimeRef = useRef<number>(Date.now());
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const resultSentRef = useRef(false);

  const startGame = useCallback(() => {
    arcadeAudio.playClick();
    const initial = spawnTile(spawnTile(createEmptyGrid()));
    setGrid(initial);
    setScore(0);
    setMoves(0);
    setHistory(null);
    startTimeRef.current = Date.now();
    resultSentRef.current = false;
    setPhase('PLAYING');
  }, []);

  const finishRun = useCallback(
    (finalScore: number, maxTile: number) => {
      arcadeAudio.playGameOver();
      setPhase('GAME_OVER');
      if (!resultSentRef.current) {
        resultSentRef.current = true;
        const durationSec = Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000));
        onGameComplete({
          gameId: 'merge-2048',
          score: finalScore,
          durationSec,
          accuracy: null,
          levelOrWave: maxTile,
          note: `Max tile ${maxTile} in ${moves + 1} moves`,
        });
      }
    },
    [moves, onGameComplete]
  );

  const performMove = useCallback(
    (dir: Direction) => {
      if (phase !== 'PLAYING') return;

      const rotations = dir === 'left' ? 0 : dir === 'down' ? 1 : dir === 'right' ? 2 : 3;
      let working = cloneGrid(grid);
      for (let i = 0; i < rotations; i++) working = rotateCW(working);

      let changed = false;
      let totalGained = 0;
      let highestMerged = 0;
      const slid: Grid = [];

      for (let r = 0; r < 4; r++) {
        const res = slideRowLeft(working[r]);
        if (res.row.some((val, idx) => val !== working[r][idx])) {
          changed = true;
        }
        totalGained += res.gained;
        if (res.mergedMax > highestMerged) highestMerged = res.mergedMax;
        slid.push(res.row);
      }

      if (!changed) return;

      let restored = slid;
      for (let i = 0; i < (4 - rotations) % 4; i++) restored = rotateCW(restored);

      const nextGrid = spawnTile(restored);
      const nextScore = score + totalGained;

      setHistory({ grid: cloneGrid(grid), score, moves });
      setGrid(nextGrid);
      setScore(nextScore);
      setMoves((m) => m + 1);

      if (highestMerged > 0) {
        arcadeAudio.playMerge(highestMerged);
      } else {
        arcadeAudio.playClick();
      }

      if (!canMove(nextGrid)) {
        finishRun(nextScore, getMaxTile(nextGrid));
      }
    },
    [finishRun, grid, moves, phase, score]
  );

  const handleUndo = useCallback(() => {
    if (!history || phase !== 'PLAYING') return;
    arcadeAudio.playClick();
    setGrid(history.grid);
    setScore(history.score);
    setMoves(history.moves);
    setHistory(null);
  }, [history, phase]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (phase === 'TITLE_MENU' && (e.code === 'Enter' || e.code === 'Space')) {
        e.preventDefault();
        startGame();
        return;
      }
      if (phase !== 'PLAYING') return;

      if (e.code === 'ArrowLeft' || e.code === 'KeyA') {
        e.preventDefault();
        performMove('left');
      } else if (e.code === 'ArrowRight' || e.code === 'KeyD') {
        e.preventDefault();
        performMove('right');
      } else if (e.code === 'ArrowUp' || e.code === 'KeyW') {
        e.preventDefault();
        performMove('up');
      } else if (e.code === 'ArrowDown' || e.code === 'KeyS') {
        e.preventDefault();
        performMove('down');
      } else if (e.code === 'KeyZ') {
        e.preventDefault();
        handleUndo();
      } else if (e.code === 'KeyR') {
        e.preventDefault();
        startGame();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleUndo, performMove, phase, startGame]);

  const maxTile = getMaxTile(grid);

  return (
    <div className="w-full h-full flex flex-col items-center justify-center bg-[#060A11] p-4 select-none">
      <div className="w-full max-w-[460px] space-y-4">
        {/* Top compact HUD */}
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 font-mono tabular-nums text-xs sm:text-sm">
            <div className="px-3.5 py-2 rounded-lg bg-[#111827] border border-slate-800">
              <span className="text-slate-400 block text-[11px]">SCORE</span>
              <strong className="text-white text-base">{score.toLocaleString()}</strong>
            </div>
            <div className="px-3.5 py-2 rounded-lg bg-[#111827] border border-slate-800">
              <span className="text-slate-400 block text-[11px]">BEST TILE</span>
              <strong className="text-amber-400 text-base">{maxTile}</strong>
            </div>
            <div className="px-3.5 py-2 rounded-lg bg-[#111827] border border-slate-800">
              <span className="text-slate-400 block text-[11px]">MOVES</span>
              <strong className="text-slate-200 text-base">{moves}</strong>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleUndo}
              disabled={!history || phase !== 'PLAYING'}
              title="Undo last move (Z)"
              className="p-2.5 rounded-lg bg-[#111827] border border-slate-800 text-slate-300 hover:text-white disabled:opacity-40 cursor-pointer"
            >
              <Undo2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={startGame}
              title="Restart board (R)"
              className="p-2.5 rounded-lg bg-[#111827] border border-slate-800 text-slate-300 hover:text-white cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 4x4 Puzzle Board */}
        <div
          className="relative p-3.5 rounded-xl bg-[#0B111D] border border-slate-800 shadow-2xl touch-none"
          onTouchStart={(e) => {
            const t = e.touches[0];
            touchStartRef.current = { x: t.clientX, y: t.clientY };
          }}
          onTouchEnd={(e) => {
            if (!touchStartRef.current) return;
            const t = e.changedTouches[0];
            const dx = t.clientX - touchStartRef.current.x;
            const dy = t.clientY - touchStartRef.current.y;
            touchStartRef.current = null;
            if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
            if (Math.abs(dx) > Math.abs(dy)) {
              performMove(dx > 0 ? 'right' : 'left');
            } else {
              performMove(dy > 0 ? 'down' : 'up');
            }
          }}
        >
          <div className="grid grid-cols-4 gap-3">
            {grid.flatMap((row, r) =>
              row.map((val, c) => {
                const style = TILE_STYLES[val] || 'bg-amber-400 text-slate-950 border-amber-200';
                return (
                  <div
                    key={`${r}-${c}`}
                    className={`aspect-square min-h-[68px] rounded-lg border flex items-center justify-center font-display font-bold tabular-nums transition-transform duration-150 ${style} ${
                      val >= 1000 ? 'text-xl sm:text-2xl' : val >= 100 ? 'text-2xl sm:text-3xl' : 'text-3xl'
                    }`}
                  >
                    {val > 0 ? val : ''}
                  </div>
                );
              })
            )}
          </div>

          {phase === 'TITLE_MENU' && (
            <div className="absolute inset-0 rounded-xl bg-[#070B12]/90 flex flex-col items-center justify-center p-6 text-center">
              <svg viewBox="0 0 64 64" className="w-12 h-12 text-amber-400 mb-3" fill="none">
                <rect x="8" y="8" width="21" height="21" rx="4" stroke="currentColor" strokeWidth="2.5" />
                <rect x="35" y="8" width="21" height="21" rx="4" stroke="currentColor" strokeWidth="2.5" />
                <rect x="8" y="35" width="21" height="21" rx="4" stroke="currentColor" strokeWidth="2.5" />
                <rect x="35" y="35" width="21" height="21" rx="4" fill="currentColor" />
              </svg>
              <h2 className="font-display text-3xl font-bold text-white">2048 Merge</h2>
              <p className="mt-2 text-sm text-slate-300 max-w-xs">
                Slide matching numbered tiles together to forge higher powers of two.
              </p>
              <button
                type="button"
                onClick={startGame}
                className="mt-6 px-6 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm font-bold flex items-center gap-2 cursor-pointer"
              >
                <Play className="w-4 h-4" />
                Start Game
              </button>
              <p className="mt-4 text-xs font-mono text-slate-400">
                Arrows / WASD / Swipe · Z Undo
              </p>
            </div>
          )}

          {phase === 'GAME_OVER' && (
            <div className="absolute inset-0 rounded-xl bg-[#070B12]/92 flex flex-col items-center justify-center p-6 text-center">
              <span className="text-xs font-mono text-amber-400">NO MOVES REMAINING</span>
              <h3 className="mt-1 font-display text-3xl font-bold text-white tabular-nums">
                {score.toLocaleString()} pts
              </h3>
              <p className="mt-2 text-xs font-mono text-slate-300 tabular-nums">
                Best Tile {maxTile} · {moves} Moves
              </p>
              <div className="mt-6 flex items-center gap-3">
                <button
                  type="button"
                  onClick={startGame}
                  className="px-5 py-2.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-sm font-bold flex items-center gap-2 cursor-pointer"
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

        {/* Clickable directional pad + finish run button */}
        <div className="flex items-center justify-between pt-1">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => performMove('left')}
              aria-label="Slide left"
              className="w-11 h-11 rounded-lg bg-[#111827] border border-slate-800 hover:border-slate-700 flex items-center justify-center text-slate-200 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => performMove('up')}
              aria-label="Slide up"
              className="w-11 h-11 rounded-lg bg-[#111827] border border-slate-800 hover:border-slate-700 flex items-center justify-center text-slate-200 cursor-pointer"
            >
              <ArrowUp className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => performMove('down')}
              aria-label="Slide down"
              className="w-11 h-11 rounded-lg bg-[#111827] border border-slate-800 hover:border-slate-700 flex items-center justify-center text-slate-200 cursor-pointer"
            >
              <ArrowDown className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => performMove('right')}
              aria-label="Slide right"
              className="w-11 h-11 rounded-lg bg-[#111827] border border-slate-800 hover:border-slate-700 flex items-center justify-center text-slate-200 cursor-pointer"
            >
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {phase === 'PLAYING' && moves > 0 && (
            <button
              type="button"
              onClick={() => finishRun(score, maxTile)}
              className="px-3.5 py-2.5 rounded-lg border border-slate-700 hover:border-slate-500 text-xs font-medium text-slate-300 hover:text-white cursor-pointer"
            >
              Submit Score
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
