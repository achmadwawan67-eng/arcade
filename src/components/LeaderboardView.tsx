import React, { useMemo, useState } from 'react';
import { Search, Play } from 'lucide-react';
import { GAMES, GAME_MAP } from '../data/games';
import type { GameId, ScoreRecord } from '../types/arcade';
import { PlayerAvatar } from './PlayerAvatar';

interface LeaderboardViewProps {
  scores: ScoreRecord[];
  loading: boolean;
  onPlayGame: (gameId: GameId) => void;
}

export const LeaderboardView: React.FC<LeaderboardViewProps> = ({
  scores,
  loading,
  onPlayGame,
}) => {
  const [selectedGame, setSelectedGame] = useState<'all' | GameId>('all');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scores
      .filter((s) => (selectedGame === 'all' ? true : s.gameId === selectedGame))
      .filter((s) =>
        q
          ? s.playerName.toLowerCase().includes(q) ||
            s.playerUsername.toLowerCase().includes(q) ||
            s.note.toLowerCase().includes(q)
          : true
      )
      .sort((a, b) => b.score - a.score);
  }, [scores, selectedGame, search]);

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-800/80 pb-5">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
            Global Leaderboard
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Verified player runs ranked by score across every game in Kinetic Arcade.
          </p>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search player or note..."
            className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#131A26] border border-slate-800 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
          />
        </div>
      </div>

      {/* Interactive Filter Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setSelectedGame('all')}
          className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            selectedGame === 'all'
              ? 'bg-blue-600 text-white'
              : 'bg-[#131A26] text-slate-400 hover:text-white border border-slate-800'
          }`}
        >
          All Games
        </button>
        {GAMES.map((g) => (
          <button
            key={g.id}
            type="button"
            onClick={() => setSelectedGame(g.id)}
            className={`px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              selectedGame === g.id
                ? 'bg-blue-600 text-white'
                : 'bg-[#131A26] text-slate-400 hover:text-white border border-slate-800'
            }`}
          >
            {g.title}
          </button>
        ))}
      </div>

      {/* Leaderboard Table */}
      <div className="bg-[#131A26] border border-slate-800/90 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-xs text-slate-400">
                <th className="py-3 px-4 font-medium w-16">Rank</th>
                <th className="py-3 px-4 font-medium">Player</th>
                <th className="py-3 px-4 font-medium">Game</th>
                <th className="py-3 px-4 font-medium text-right">Score</th>
                <th className="py-3 px-4 font-medium text-right hidden sm:table-cell">
                  Stage / Tile
                </th>
                <th className="py-3 px-4 font-medium hidden md:table-cell">Run Note</th>
                <th className="py-3 px-4 font-medium text-right">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70 text-sm">
              {loading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td className="py-3 px-4">
                      <div className="h-4 w-6 bg-slate-800 rounded" />
                    </td>
                    <td className="py-3 px-4">
                      <div className="h-4 w-32 bg-slate-800 rounded" />
                    </td>
                    <td className="py-3 px-4">
                      <div className="h-4 w-24 bg-slate-800 rounded" />
                    </td>
                    <td className="py-3 px-4">
                      <div className="h-4 w-16 bg-slate-800 rounded ml-auto" />
                    </td>
                    <td className="py-3 px-4 hidden sm:table-cell">
                      <div className="h-4 w-10 bg-slate-800 rounded ml-auto" />
                    </td>
                    <td className="py-3 px-4 hidden md:table-cell">
                      <div className="h-4 w-40 bg-slate-800 rounded" />
                    </td>
                    <td className="py-3 px-4">
                      <div className="h-4 w-20 bg-slate-800 rounded ml-auto" />
                    </td>
                  </tr>
                ))
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 px-4 text-center">
                    <p className="text-sm text-slate-400">
                      No matching scores found for this filter.
                    </p>
                    <button
                      type="button"
                      onClick={() =>
                        onPlayGame(selectedGame === 'all' ? 'star-vanguard' : selectedGame)
                      }
                      className="mt-4 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5" />
                      Set the First Record
                    </button>
                  </td>
                </tr>
              ) : (
                filtered.map((item, idx) => {
                  const gameDef = GAME_MAP[item.gameId];
                  return (
                    <tr key={item.id} className="hover:bg-slate-800/35 transition-colors">
                      <td className="py-3 px-4 font-mono tabular-nums text-slate-400">
                        #{idx + 1}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2.5">
                          <PlayerAvatar
                            avatarUrl={item.playerAvatar}
                            name={item.playerName}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <div className="font-medium text-white truncate">
                              {item.playerName}
                            </div>
                            <div className="text-xs text-slate-500 truncate">
                              @{item.playerUsername}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-slate-300 whitespace-nowrap">
                        {gameDef ? gameDef.title : item.gameId}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-white">
                        {item.score.toLocaleString()}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-400 hidden sm:table-cell">
                        {item.levelOrWave}
                      </td>
                      <td className="py-3 px-4 text-slate-400 text-xs max-w-[240px] truncate hidden md:table-cell">
                        {item.note || '—'}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-xs text-slate-500 whitespace-nowrap">
                        {new Date(item.createdAt).toLocaleDateString()}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
