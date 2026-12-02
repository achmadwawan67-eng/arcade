import React from 'react';
import { ArrowLeft, Volume2, VolumeX, Check } from 'lucide-react';
import { GAME_MAP } from '../data/games';
import type { GameId, GameResultPayload, UserProfile } from '../types/arcade';
import { StarVanguardGame } from '../games/StarVanguardGame';
import { SerpentCircuitGame } from '../games/SerpentCircuitGame';
import { Merge2048Game } from '../games/Merge2048Game';
import { MemoryCipherGame } from '../games/MemoryCipherGame';

interface GameShellModalProps {
  gameId: GameId | null;
  user: UserProfile | null;
  muted: boolean;
  saveStatus: 'idle' | 'saving' | 'saved' | 'guest';
  onToggleMute: () => void;
  onExit: () => void;
  onGameComplete: (result: GameResultPayload) => void;
  onPromptSignIn: () => void;
}

export const GameShellModal: React.FC<GameShellModalProps> = ({
  gameId,
  user,
  muted,
  saveStatus,
  onToggleMute,
  onExit,
  onGameComplete,
  onPromptSignIn,
}) => {
  if (!gameId) return null;
  const game = GAME_MAP[gameId];

  return (
    <div
      className="fixed inset-0 z-50 bg-[#05080E] flex flex-col"
      role="dialog"
      aria-modal="true"
      aria-label={game.title}
    >
      {/* Compact Game Shell Top Bar */}
      <div className="h-14 px-4 sm:px-6 border-b border-slate-800/80 bg-[#0B0F17] flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onExit}
            className="px-3 py-1.5 rounded-lg bg-slate-900 border border-slate-800 hover:border-slate-700 text-xs font-medium text-slate-200 hover:text-white flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Exit to Hub
          </button>
          <div className="min-w-0">
            <h2 className="font-display text-sm sm:text-base font-semibold text-white truncate">
              {game.title}
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {saveStatus === 'saved' && (
            <span className="text-xs text-emerald-400 flex items-center gap-1 font-medium whitespace-nowrap">
              <Check className="w-3.5 h-3.5" />
              Score saved
            </span>
          )}
          {saveStatus === 'saving' && (
            <span className="text-xs text-slate-400 whitespace-nowrap">Saving score...</span>
          )}
          {saveStatus === 'guest' && !user && (
            <button
              type="button"
              onClick={onPromptSignIn}
              className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white whitespace-nowrap cursor-pointer"
            >
              Sign In to Save Score
            </button>
          )}

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          <span className="hidden md:inline text-xs text-slate-500 whitespace-nowrap">
            © 2026 Achmad Setiawan
          </span>
        </div>
      </div>

      {/* Isolated Active Game Viewport */}
      <div className="flex-1 min-h-0 overflow-auto">
        {gameId === 'star-vanguard' && (
          <StarVanguardGame onGameComplete={onGameComplete} onExit={onExit} />
        )}
        {gameId === 'serpent-circuit' && (
          <SerpentCircuitGame onGameComplete={onGameComplete} onExit={onExit} />
        )}
        {gameId === 'merge-2048' && (
          <Merge2048Game onGameComplete={onGameComplete} onExit={onExit} />
        )}
        {gameId === 'memory-cipher' && (
          <MemoryCipherGame onGameComplete={onGameComplete} onExit={onExit} />
        )}
      </div>
    </div>
  );
};
