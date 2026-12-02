import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Pause, Play, RotateCcw } from 'lucide-react';
import type { GameResultPayload } from '../types/arcade';
import { arcadeAudio } from '../utils/sound';

type GamePhase = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'GAME_OVER';

interface SerpentCircuitGameProps {
  onGameComplete: (result: GameResultPayload) => void;
  onExit: () => void;
}

interface Point {
  x: number;
  y: number;
}

const COLS = 24;
const ROWS = 18;
const CELL = 28;
const CANVAS_W = COLS * CELL;
const CANVAS_H = ROWS * CELL;

export const SerpentCircuitGame: React.FC<SerpentCircuitGameProps> = ({
  onGameComplete,
  onExit,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [phase, setPhase] = useState<GamePhase>('TITLE_MENU');
  const phaseRef = useRef<GamePhase>('TITLE_MENU');

  const [hud, setHud] = useState({
    score: 0,
    level: 1,
    length: 4,
    bonusLeft: 0,
  });

  const resultSentRef = useRef(false);

  const setGamePhase = useCallback((next: GamePhase) => {
    phaseRef.current = next;
    setPhase(next);
  }, []);

  const simRef = useRef({
    snake: [
      { x: 10, y: 9 },
      { x: 9, y: 9 },
      { x: 8, y: 9 },
      { x: 7, y: 9 },
    ] as Point[],
    dir: { x: 1, y: 0 } as Point,
    dirQueue: [] as Point[],
    food: { x: 16, y: 9 } as Point,
    bonusOrb: null as { x: number; y: number; ttl: number } | null,
    obstacles: [] as Point[],
    particles: [] as { x: number; y: number; vx: number; vy: number; life: number; color: string }[],
    score: 0,
    level: 1,
    eatenCount: 0,
    elapsedSec: 0,
    stepAccum: 0,
  });

  const randomFreeCell = useCallback((): Point => {
    const s = simRef.current;
    for (let tries = 0; tries < 200; tries++) {
      const x = Math.floor(Math.random() * COLS);
      const y = Math.floor(Math.random() * ROWS);
      const onSnake = s.snake.some((p) => p.x === x && p.y === y);
      const onObs = s.obstacles.some((p) => p.x === x && p.y === y);
      const onFood = s.food.x === x && s.food.y === y;
      const onBonus = s.bonusOrb && s.bonusOrb.x === x && s.bonusOrb.y === y;
      if (!onSnake && !onObs && !onFood && !onBonus) return { x, y };
    }
    return { x: 0, y: 0 };
  }, []);

  const resetGame = useCallback(() => {
    const s = simRef.current;
    s.snake = [
      { x: 10, y: 9 },
      { x: 9, y: 9 },
      { x: 8, y: 9 },
      { x: 7, y: 9 },
    ];
    s.dir = { x: 1, y: 0 };
    s.dirQueue = [];
    s.obstacles = [];
    s.bonusOrb = null;
    s.particles = [];
    s.score = 0;
    s.level = 1;
    s.eatenCount = 0;
    s.elapsedSec = 0;
    s.stepAccum = 0;
    s.food = { x: 16, y: 9 };
    resultSentRef.current = false;
    setHud({ score: 0, level: 1, length: 4, bonusLeft: 0 });
  }, []);

  const startGame = useCallback(() => {
    arcadeAudio.playClick();
    resetGame();
    setGamePhase('PLAYING');
  }, [resetGame, setGamePhase]);

  const togglePause = useCallback(() => {
    if (phaseRef.current === 'PLAYING') {
      arcadeAudio.playClick();
      setGamePhase('PAUSED');
    } else if (phaseRef.current === 'PAUSED') {
      arcadeAudio.playClick();
      setGamePhase('PLAYING');
    }
  }, [setGamePhase]);

  const queueDirection = useCallback((nx: number, ny: number) => {
    const s = simRef.current;
    const last = s.dirQueue.length > 0 ? s.dirQueue[s.dirQueue.length - 1] : s.dir;
    if (last.x + nx === 0 && last.y + ny === 0) return;
    if (last.x === nx && last.y === ny) return;
    if (s.dirQueue.length < 3) {
      s.dirQueue.push({ x: nx, y: ny });
    }
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const code = e.code;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
        if (phaseRef.current === 'PLAYING' || phaseRef.current === 'TITLE_MENU') {
          e.preventDefault();
        }
      }
      if (code === 'Escape' || (code === 'Space' && phaseRef.current === 'PLAYING')) {
        if (phaseRef.current === 'PLAYING' || phaseRef.current === 'PAUSED') {
          togglePause();
        }
        return;
      }
      if ((code === 'Enter' || code === 'Space') && phaseRef.current === 'TITLE_MENU') {
        startGame();
        return;
      }
      if (phaseRef.current !== 'PLAYING') return;

      if (code === 'ArrowUp' || code === 'KeyW') queueDirection(0, -1);
      else if (code === 'ArrowDown' || code === 'KeyS') queueDirection(0, 1);
      else if (code === 'ArrowLeft' || code === 'KeyA') queueDirection(-1, 0);
      else if (code === 'ArrowRight' || code === 'KeyD') queueDirection(1, 0);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [queueDirection, startGame, togglePause]);

  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const spawnBurst = (gx: number, gy: number, color: string) => {
      const cx = gx * CELL + CELL / 2;
      const cy = gy * CELL + CELL / 2;
      for (let i = 0; i < 12; i++) {
        const ang = (i / 12) * Math.PI * 2 + Math.random() * 0.4;
        const spd = 40 + Math.random() * 90;
        simRef.current.particles.push({
          x: cx,
          y: cy,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd,
          life: 0.35,
          color,
        });
      }
    };

    const endGame = () => {
      const s = simRef.current;
      arcadeAudio.playGameOver();
      setGamePhase('GAME_OVER');
      if (!resultSentRef.current) {
        resultSentRef.current = true;
        onGameComplete({
          gameId: 'serpent-circuit',
          score: s.score,
          durationSec: Math.max(1, Math.round(s.elapsedSec)),
          accuracy: null,
          levelOrWave: s.level,
          note: `Length ${s.snake.length} at Level ${s.level}`,
        });
      }
    };

    const stepTick = () => {
      const s = simRef.current;
      if (s.dirQueue.length > 0) {
        s.dir = s.dirQueue.shift()!;
      }

      const head = s.snake[0];
      const next: Point = { x: head.x + s.dir.x, y: head.y + s.dir.y };

      // Wall collision
      if (next.x < 0 || next.x >= COLS || next.y < 0 || next.y >= ROWS) {
        endGame();
        return;
      }

      // Obstacle collision
      if (s.obstacles.some((o) => o.x === next.x && o.y === next.y)) {
        endGame();
        return;
      }

      const willEatFood = next.x === s.food.x && next.y === s.food.y;
      const willEatBonus = s.bonusOrb && next.x === s.bonusOrb.x && next.y === s.bonusOrb.y;

      // Self collision (ignore tail tip if not growing)
      const bodyCheck = willEatFood || willEatBonus ? s.snake : s.snake.slice(0, -1);
      if (bodyCheck.some((seg) => seg.x === next.x && seg.y === next.y)) {
        endGame();
        return;
      }

      s.snake.unshift(next);

      if (willEatFood) {
        s.eatenCount += 1;
        s.score += 100 + s.level * 25;
        arcadeAudio.playEat();
        spawnBurst(next.x, next.y, '#10B981');
        s.food = randomFreeCell();

        // Spawn bonus orb every 5 foods
        if (s.eatenCount % 5 === 0 && !s.bonusOrb) {
          const bPos = randomFreeCell();
          s.bonusOrb = { x: bPos.x, y: bPos.y, ttl: 7.5 };
        }

        // Level up every 6 foods
        const nextLevel = 1 + Math.floor(s.eatenCount / 6);
        if (nextLevel > s.level) {
          s.level = nextLevel;
          arcadeAudio.playVictory();
          // Add 2 safe obstacle blocks away from snake head
          for (let k = 0; k < 2; k++) {
            const candidate = randomFreeCell();
            if (Math.hypot(candidate.x - next.x, candidate.y - next.y) > 4) {
              s.obstacles.push(candidate);
            }
          }
        }
      } else if (willEatBonus && s.bonusOrb) {
        s.score += 350 + s.level * 50;
        arcadeAudio.playBonus();
        spawnBurst(next.x, next.y, '#F59E0B');
        s.bonusOrb = null;
      } else {
        s.snake.pop();
      }

      setHud({
        score: s.score,
        level: s.level,
        length: s.snake.length,
        bonusLeft: s.bonusOrb ? Math.ceil(s.bonusOrb.ttl) : 0,
      });
    };

    const render = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const s = simRef.current;

      ctx.fillStyle = '#080E16';
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

      // Subtle tactical grid
      ctx.strokeStyle = 'rgba(30, 41, 59, 0.55)';
      ctx.lineWidth = 1;
      for (let x = 0; x <= COLS; x++) {
        ctx.beginPath();
        ctx.moveTo(x * CELL, 0);
        ctx.lineTo(x * CELL, CANVAS_H);
        ctx.stroke();
      }
      for (let y = 0; y <= ROWS; y++) {
        ctx.beginPath();
        ctx.moveTo(0, y * CELL);
        ctx.lineTo(CANVAS_W, y * CELL);
        ctx.stroke();
      }

      // Obstacles
      for (const obs of s.obstacles) {
        ctx.fillStyle = '#334155';
        ctx.strokeStyle = '#64748B';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(obs.x * CELL + 3, obs.y * CELL + 3, CELL - 6, CELL - 6, 4);
        ctx.fill();
        ctx.stroke();
      }

      // Standard Emerald Food
      const fx = s.food.x * CELL + CELL / 2;
      const fy = s.food.y * CELL + CELL / 2;
      ctx.fillStyle = '#10B981';
      ctx.beginPath();
      ctx.arc(fx, fy, CELL * 0.32, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#A7F3D0';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Timed Golden Bonus Orb
      if (s.bonusOrb) {
        const bx = s.bonusOrb.x * CELL + CELL / 2;
        const by = s.bonusOrb.y * CELL + CELL / 2;
        ctx.fillStyle = '#F59E0B';
        ctx.beginPath();
        ctx.arc(bx, by, CELL * 0.36, 0, Math.PI * 2);
        ctx.fill();
        // Decay ring
        const pct = Math.max(0, s.bonusOrb.ttl / 7.5);
        ctx.strokeStyle = '#FDE68A';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.arc(bx, by, CELL * 0.45, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pct);
        ctx.stroke();
      }

      // Snake segments
      for (let i = s.snake.length - 1; i >= 0; i--) {
        const seg = s.snake[i];
        const isHead = i === 0;
        const pad = isHead ? 2 : 3.5;
        ctx.fillStyle = isHead ? '#34D399' : i % 2 === 0 ? '#059669' : '#047857';
        ctx.beginPath();
        ctx.roundRect(
          seg.x * CELL + pad,
          seg.y * CELL + pad,
          CELL - pad * 2,
          CELL - pad * 2,
          isHead ? 7 : 5
        );
        ctx.fill();

        if (isHead) {
          ctx.fillStyle = '#064E3B';
          ctx.beginPath();
          ctx.arc(seg.x * CELL + CELL / 2 + s.dir.x * 4, seg.y * CELL + CELL / 2 + s.dir.y * 4, 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Particles
      for (const pt of s.particles) {
        ctx.globalAlpha = Math.max(0, pt.life / 0.35);
        ctx.fillStyle = pt.color;
        ctx.fillRect(pt.x - 2, pt.y - 2, 4, 4);
      }
      ctx.globalAlpha = 1;
    };

    const loop = (now: number) => {
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.min(rawDt, 0.05);
      const s = simRef.current;

      if (phaseRef.current === 'PLAYING') {
        s.elapsedSec += dt;
        const stepInterval = Math.max(0.068, 0.135 - (s.level - 1) * 0.009);
        s.stepAccum += dt;
        while (s.stepAccum >= stepInterval) {
          s.stepAccum -= stepInterval;
          stepTick();
          if (phaseRef.current !== 'PLAYING') break;
        }
        if (s.bonusOrb) {
          s.bonusOrb.ttl -= dt;
          if (s.bonusOrb.ttl <= 0) {
            s.bonusOrb = null;
            setHud((prev) => ({ ...prev, bonusLeft: 0 }));
          }
        }
      }

      for (let i = s.particles.length - 1; i >= 0; i--) {
        const pt = s.particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.life -= dt;
        if (pt.life <= 0) s.particles.splice(i, 1);
      }

      render();
      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [onGameComplete, randomFreeCell, setGamePhase]);

  return (
    <div className="w-full h-full flex flex-col items-center justify-center bg-[#05080E] p-3 select-none">
      <div className="relative w-full max-w-[740px] aspect-[24/18] border border-slate-800 rounded-xl overflow-hidden bg-[#080E16] shadow-2xl">
        <canvas ref={canvasRef} width={CANVAS_W} height={CANVAS_H} className="w-full h-full block" />

        {phase === 'PLAYING' && (
          <div className="pointer-events-none absolute inset-x-0 top-0 p-3 flex items-center justify-between text-xs font-mono tabular-nums">
            <div className="flex items-center gap-3 bg-[#080E16]/80 px-3 py-1.5 rounded-lg border border-slate-800">
              <span className="text-slate-300">
                SCORE <strong className="text-white ml-1">{hud.score.toLocaleString()}</strong>
              </span>
              <span className="text-slate-600">/</span>
              <span className="text-emerald-400">LVL {hud.level}</span>
              <span className="text-slate-600">/</span>
              <span className="text-slate-300">LEN {hud.length}</span>
            </div>
            {hud.bonusLeft > 0 && (
              <div className="bg-amber-950/80 border border-amber-700/70 px-3 py-1.5 rounded-lg text-amber-300">
                BONUS ORB {hud.bonusLeft}s
              </div>
            )}
          </div>
        )}

        {phase === 'PLAYING' && (
          <button
            type="button"
            onClick={togglePause}
            className="absolute bottom-3 right-3 px-2.5 py-1.5 rounded-lg bg-slate-900/85 border border-slate-700 text-slate-200 hover:text-white text-xs flex items-center gap-1.5 cursor-pointer"
          >
            <Pause className="w-3.5 h-3.5" />
            Pause
          </button>
        )}

        {phase === 'TITLE_MENU' && (
          <div className="absolute inset-0 bg-[#080E16]/85 flex flex-col items-center justify-center p-6 text-center">
            <svg viewBox="0 0 64 64" className="w-14 h-14 text-emerald-400 mb-3" fill="none">
              <path
                d="M14 44H38C44 44 48 40 48 34C48 28 44 24 38 24H24C18 24 14 20 14 14H46"
                stroke="currentColor"
                strokeWidth="5"
                strokeLinecap="round"
              />
              <circle cx="48" cy="14" r="4" fill="#F59E0B" />
            </svg>
            <h2 className="font-display text-3xl font-bold text-white">Serpent Circuit</h2>
            <p className="mt-2 max-w-md text-sm text-slate-300">
              Collect emerald nodes to grow and level up. Grab timed golden orbs for bonus points
              while dodging circuit blocks.
            </p>
            <button
              type="button"
              onClick={startGame}
              className="mt-6 px-6 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold flex items-center gap-2 cursor-pointer"
            >
              <Play className="w-4 h-4" />
              Start Game
            </button>
            <p className="mt-4 text-xs font-mono text-slate-400">
              WASD / Arrows Steer · Space Pause
            </p>
          </div>
        )}

        {phase === 'PAUSED' && (
          <div className="absolute inset-0 bg-[#080E16]/85 flex flex-col items-center justify-center p-6 text-center">
            <h3 className="font-display text-2xl font-bold text-white">Paused</h3>
            <div className="mt-5 flex items-center gap-3">
              <button
                type="button"
                onClick={togglePause}
                className="px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold cursor-pointer"
              >
                Resume
              </button>
              <button
                type="button"
                onClick={startGame}
                className="px-4 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-medium cursor-pointer"
              >
                Restart
              </button>
              <button
                type="button"
                onClick={onExit}
                className="px-4 py-2.5 rounded-lg border border-slate-700 text-slate-300 hover:text-white text-sm font-medium cursor-pointer"
              >
                Exit
              </button>
            </div>
          </div>
        )}

        {phase === 'GAME_OVER' && (
          <div className="absolute inset-0 bg-[#080E16]/90 flex flex-col items-center justify-center p-6 text-center">
            <span className="text-xs font-mono text-emerald-400">CIRCUIT ENDED</span>
            <h3 className="mt-1 font-display text-3xl font-bold text-white tabular-nums">
              {hud.score.toLocaleString()} pts
            </h3>
            <p className="mt-2 text-xs font-mono text-slate-300 tabular-nums">
              Level {hud.level} · Length {hud.length}
            </p>
            <div className="mt-6 flex items-center gap-3">
              <button
                type="button"
                onClick={startGame}
                className="px-5 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-semibold flex items-center gap-2 cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                Play Again
              </button>
              <button
                type="button"
                onClick={onExit}
                className="px-4 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-sm font-medium cursor-pointer"
              >
                Exit to Hub
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Touch / Mouse D-Pad for mobile & tablet players */}
      <div className="mt-3 grid grid-cols-3 gap-1.5 sm:hidden" aria-label="Touch Controls">
        <div />
        <button
          type="button"
          onClick={() => queueDirection(0, -1)}
          className="w-12 h-11 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center text-white"
          aria-label="Move up"
        >
          <ArrowUp className="w-5 h-5" />
        </button>
        <div />
        <button
          type="button"
          onClick={() => queueDirection(-1, 0)}
          className="w-12 h-11 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center text-white"
          aria-label="Move left"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <button
          type="button"
          onClick={() => queueDirection(0, 1)}
          className="w-12 h-11 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center text-white"
          aria-label="Move down"
        >
          <ArrowDown className="w-5 h-5" />
        </button>
        <button
          type="button"
          onClick={() => queueDirection(1, 0)}
          className="w-12 h-11 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center text-white"
          aria-label="Move right"
        >
          <ArrowRight className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
};
