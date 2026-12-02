import React, { useState } from 'react';
import { Play, Trophy, Gamepad2 } from 'lucide-react';
import { GAMES } from '../data/games';
import type { GameDefinition, GameId, ScoreRecord, UserProfile } from '../types/arcade';

interface ArcadeHubViewProps {
  user: UserProfile | null;
  scores: ScoreRecord[];
  onPlayGame: (gameId: GameId) => void;
  onOpenDashboard: () => void;
  onOpenAuth: (mode: 'login' | 'register') => void;
}

const GameCoverImage: React.FC<{ game: GameDefinition; className?: string }> = ({
  game,
  className = '',
}) => {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`w-full h-full flex flex-col items-center justify-center bg-slate-900 text-slate-400 ${className}`}
      >
        <Gamepad2 className="w-10 h-10 mb-2" style={{ color: game.accentHex }} />
        <span className="text-xs font-medium text-slate-300">{game.title}</span>
      </div>
    );
  }

  return (
    <img
      src={game.coverImage}
      alt={`${game.title} artwork`}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`w-full h-full object-cover ${className}`}
    />
  );
};

export const ArcadeHubView: React.FC<ArcadeHubViewProps> = ({
  user,
  scores,
  onPlayGame,
  onOpenDashboard,
  onOpenAuth,
}) => {
  const featured = GAMES[0];

  const getTopScore = (gameId: GameId): number | null => {
    const filtered = scores.filter((s) => s.gameId === gameId);
    if (filtered.length === 0) return null;
    return Math.max(...filtered.map((s) => s.score));
  };

  const getUserBest = (gameId: GameId): number | null => {
    if (!user) return null;
    const filtered = scores.filter((s) => s.gameId === gameId && s.userId === user.id);
    if (filtered.length === 0) return null;
    return Math.max(...filtered.map((s) => s.score));
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-14">
      {/* Dominant Hero Focal Anchor: 2-Column Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-6 flex flex-col justify-between bg-[#131A26] border border-slate-800/90 rounded-2xl p-7 sm:p-10">
          <div>
            <p className="text-xs font-medium text-blue-400 tracking-wide">
              Multi-Game Arcade Collection
            </p>
            <h1 className="mt-3 font-display text-3xl sm:text-5xl font-bold text-white leading-[1.1] tracking-tight text-balance">
              Four handcrafted games. One live scoreboard.
            </h1>
            <p className="mt-4 text-base text-slate-300 leading-relaxed max-w-xl">
              Jump straight into space combat, tactical snake, 2048 number synthesis, or memory
              cipher matches. Sign in with Google or create an account to manage your high scores
              and player profile.
            </p>
          </div>

          <div className="mt-8 space-y-5">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onPlayGame(featured.id)}
                className="px-6 py-3 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold flex items-center gap-2 transition-colors cursor-pointer"
              >
                <Play className="w-4 h-4" />
                Play {featured.title}
              </button>
              {user ? (
                <button
                  type="button"
                  onClick={onOpenDashboard}
                  className="px-5 py-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 text-sm font-medium transition-colors cursor-pointer"
                >
                  Open Dashboard
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onOpenAuth('register')}
                  className="px-5 py-3 rounded-lg border border-slate-700 hover:border-slate-500 text-slate-200 hover:text-white text-sm font-medium transition-colors cursor-pointer"
                >
                  Create Account
                </button>
              )}
            </div>

            <div className="pt-4 border-t border-slate-800 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-400 tabular-nums">
              <span>4 Playable Genres</span>
              <span aria-hidden="true">·</span>
              <span>{scores.length} Recorded Runs</span>
              <span aria-hidden="true">·</span>
              <span>Instant Web Audio FX</span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-6 relative rounded-2xl overflow-hidden border border-slate-800/90 min-h-[300px] lg:min-h-full bg-[#0E1420]">
          <GameCoverImage game={featured} className="lg:h-full" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#0B0F17]/90 via-[#0B0F17]/20 to-transparent" />
          <div className="absolute inset-x-0 bottom-0 p-6 sm:p-8 flex items-end justify-between gap-4">
            <div>
              <p className="text-xs text-slate-300">
                Featured Title · {featured.genre}
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold text-white">{featured.title}</h2>
            </div>
            <button
              type="button"
              onClick={() => onPlayGame(featured.id)}
              className="px-4 py-2 rounded-lg bg-white/15 hover:bg-white/25 text-white text-xs font-semibold backdrop-blur-sm border border-white/15 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Launch
            </button>
          </div>
        </div>
      </section>

      {/* Complete Game Catalog Grid */}
      <section aria-labelledby="catalog-heading" className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4 border-b border-slate-800/80 pb-4">
          <div>
            <h2 id="catalog-heading" className="font-display text-2xl font-bold text-white">
              Playable Game Library
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Select any title below to launch full-screen gameplay and log your score.
            </p>
          </div>
          <span className="text-xs text-slate-400 tabular-nums">{GAMES.length} Titles Available</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {GAMES.map((game) => {
            const top = getTopScore(game.id);
            const personalBest = getUserBest(game.id);

            return (
              <article
                key={game.id}
                className="group bg-[#131A26] border border-slate-800/90 rounded-xl overflow-hidden flex flex-col justify-between hover:border-slate-700 transition-colors"
              >
                <div>
                  <div className="aspect-[4/3] w-full overflow-hidden bg-slate-900 border-b border-slate-800/80">
                    <GameCoverImage
                      game={game}
                      className="group-hover:scale-[1.03] transition-transform duration-200"
                    />
                  </div>

                  <div className="p-5 space-y-2.5">
                    <div className="flex items-center gap-2 text-xs text-slate-400">
                      <span>{game.genre}</span>
                      {top !== null && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums text-slate-300">
                            Top {top.toLocaleString()}
                          </span>
                        </>
                      )}
                    </div>

                    <h3 className="font-display text-xl font-semibold text-white">{game.title}</h3>
                    <p className="text-sm text-slate-400 leading-relaxed">{game.tagline}</p>
                  </div>
                </div>

                <div className="px-5 pb-5 pt-2 space-y-3">
                  <div className="text-xs font-mono text-slate-500 truncate">
                    {game.controlsHint}
                  </div>

                  <div className="flex items-center justify-between gap-3 pt-3 border-t border-slate-800/80">
                    {personalBest !== null ? (
                      <span className="text-xs font-mono tabular-nums text-emerald-400 flex items-center gap-1">
                        <Trophy className="w-3.5 h-3.5" />
                        Best {personalBest.toLocaleString()}
                      </span>
                    ) : (
                      <span className="text-xs text-slate-500">Ready to play</span>
                    )}

                    <button
                      type="button"
                      onClick={() => onPlayGame(game.id)}
                      className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5" />
                      Play
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
};
