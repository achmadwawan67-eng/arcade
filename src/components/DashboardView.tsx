import React, { useEffect, useMemo, useState } from 'react';
import {
  Download,
  Edit3,
  Play,
  RotateCcw,
  Save,
  Search,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import { AVATAR_OPTIONS, GAMES, GAME_MAP } from '../data/games';
import type { GameId, ScoreRecord, UserProfile } from '../types/arcade';
import { PlayerAvatar } from './PlayerAvatar';

interface DashboardViewProps {
  user: UserProfile | null;
  scores: ScoreRecord[];
  loadingScores: boolean;
  onOpenAuth: (mode: 'login' | 'register') => void;
  onProfileUpdated: (user: UserProfile) => void;
  onScoresChanged: () => void;
  onPlayGame: (gameId: GameId) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  user,
  scores,
  loadingScores,
  onOpenAuth,
  onProfileUpdated,
  onScoresChanged,
  onPlayGame,
}) => {
  // Profile edit form state
  const [name, setName] = useState(user?.name || '');
  const [username, setUsername] = useState(user?.username || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl || AVATAR_OPTIONS[0].id);
  const [favoriteGame, setFavoriteGame] = useState<GameId>(user?.favoriteGame || 'star-vanguard');
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMessage, setProfileMessage] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null
  );

  // High score table controls
  const [scope, setScope] = useState<'mine' | 'global'>(user ? 'mine' : 'global');
  const [gameFilter, setGameFilter] = useState<'all' | GameId>('all');
  const [sortBy, setSortBy] = useState<'score' | 'recent'>('score');
  const [search, setSearch] = useState('');

  // Row edit/delete state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editNoteText, setEditNoteText] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmResetAll, setConfirmResetAll] = useState(false);
  const [actionBusy, setActionBusy] = useState(false);

  useEffect(() => {
    if (user) {
      setName(user.name);
      setUsername(user.username);
      setBio(user.bio);
      setAvatarUrl(user.avatarUrl);
      setFavoriteGame(user.favoriteGame);
      setScope('mine');
    } else {
      setScope('global');
    }
  }, [user]);

  const myScores = useMemo(
    () => (user ? scores.filter((s) => s.userId === user.id) : []),
    [scores, user]
  );

  const stats = useMemo(() => {
    const source = user ? myScores : scores;
    const totalScore = source.reduce((sum, s) => sum + s.score, 0);
    const bestScore = source.length > 0 ? Math.max(...source.map((s) => s.score)) : 0;
    const runsCount = source.length;
    const favGameTitle = user
      ? GAME_MAP[user.favoriteGame]?.title || 'Star Vanguard'
      : 'Star Vanguard';
    return { totalScore, bestScore, runsCount, favGameTitle };
  }, [myScores, scores, user]);

  const filteredScores = useMemo(() => {
    const q = search.trim().toLowerCase();
    let list = scope === 'mine' && user ? myScores : scores;
    if (gameFilter !== 'all') {
      list = list.filter((s) => s.gameId === gameFilter);
    }
    if (q) {
      list = list.filter(
        (s) =>
          s.playerName.toLowerCase().includes(q) ||
          s.playerUsername.toLowerCase().includes(q) ||
          s.note.toLowerCase().includes(q)
      );
    }
    const copy = [...list];
    if (sortBy === 'recent') {
      copy.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    } else {
      copy.sort((a, b) => b.score - a.score);
    }
    return copy;
  }, [gameFilter, myScores, scores, scope, search, sortBy, user]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSavingProfile(true);
    setProfileMessage(null);
    try {
      const resp = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, username, bio, avatarUrl, favoriteGame }),
      });
      const data = await resp.json();
      if (!resp.ok) {
        setProfileMessage({ type: 'err', text: data?.error || 'Could not update profile.' });
        return;
      }
      onProfileUpdated(data.user);
      onScoresChanged();
      setProfileMessage({ type: 'ok', text: 'Profile updated successfully.' });
    } catch {
      setProfileMessage({ type: 'err', text: 'Network error updating profile.' });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSaveNote = async (scoreId: string) => {
    setActionBusy(true);
    try {
      const resp = await fetch(`/api/scores/${scoreId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ note: editNoteText }),
      });
      if (resp.ok) {
        setEditingId(null);
        onScoresChanged();
      }
    } finally {
      setActionBusy(false);
    }
  };

  const handleDeleteScore = async (scoreId: string) => {
    setActionBusy(true);
    try {
      const resp = await fetch(`/api/scores/${scoreId}`, { method: 'DELETE' });
      if (resp.ok) {
        setConfirmDeleteId(null);
        onScoresChanged();
      }
    } finally {
      setActionBusy(false);
    }
  };

  const handleResetScores = async () => {
    setActionBusy(true);
    try {
      const target = gameFilter === 'all' ? 'all' : gameFilter;
      const resp = await fetch(`/api/scores/reset/${target}`, { method: 'DELETE' });
      if (resp.ok) {
        setConfirmResetAll(false);
        onScoresChanged();
      }
    } finally {
      setActionBusy(false);
    }
  };

  const handleExportCsv = () => {
    const header = ['Rank', 'Player', 'Username', 'Game', 'Score', 'StageOrTile', 'DurationSec', 'Note', 'Date'];
    const rows = filteredScores.map((s, idx) => [
      String(idx + 1),
      `"${s.playerName.replace(/"/g, '""')}"`,
      `"@${s.playerUsername.replace(/"/g, '""')}"`,
      `"${GAME_MAP[s.gameId]?.title || s.gameId}"`,
      String(s.score),
      String(s.levelOrWave),
      String(s.durationSec),
      `"${(s.note || '').replace(/"/g, '""')}"`,
      new Date(s.createdAt).toISOString(),
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `kinetic-arcade-scores-${scope}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-800/80 pb-5">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">
            Player & Score Dashboard
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Manage your player profile, inspect personal records, edit run notes, or export high
            scores.
          </p>
        </div>

        {!user && (
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs sm:text-sm font-semibold whitespace-nowrap cursor-pointer"
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => onOpenAuth('register')}
              className="px-4 py-2 rounded-lg border border-slate-700 hover:border-slate-500 text-slate-200 hover:text-white text-xs sm:text-sm font-medium whitespace-nowrap cursor-pointer"
            >
              Create Account
            </button>
          </div>
        )}
      </div>

      {/* 4-Column KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4" aria-label="Account Metrics">
        <div className="bg-[#131A26] border border-slate-800/90 rounded-xl p-5">
          <span className="text-xs text-slate-400">
            {user ? 'My Total Score' : 'Global Total Score'}
          </span>
          <div className="mt-2 font-mono tabular-nums text-2xl font-bold text-white">
            {stats.totalScore.toLocaleString()}
          </div>
        </div>
        <div className="bg-[#131A26] border border-slate-800/90 rounded-xl p-5">
          <span className="text-xs text-slate-400">
            {user ? 'My Personal Best' : 'Top Global Score'}
          </span>
          <div className="mt-2 font-mono tabular-nums text-2xl font-bold text-amber-400">
            {stats.bestScore.toLocaleString()}
          </div>
        </div>
        <div className="bg-[#131A26] border border-slate-800/90 rounded-xl p-5">
          <span className="text-xs text-slate-400">
            {user ? 'Runs Logged' : 'Total Runs'}
          </span>
          <div className="mt-2 font-mono tabular-nums text-2xl font-bold text-white">
            {stats.runsCount}
          </div>
        </div>
        <div className="bg-[#131A26] border border-slate-800/90 rounded-xl p-5">
          <span className="text-xs text-slate-400">Favorite Title</span>
          <div className="mt-2 font-display text-xl font-bold text-blue-400 truncate">
            {stats.favGameTitle}
          </div>
        </div>
      </section>

      {/* Main Responsive 2-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: User Profile Management */}
        <section className="lg:col-span-4 bg-[#131A26] border border-slate-800/90 rounded-xl p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-slate-800 pb-4">
            <h2 className="font-display text-lg font-semibold text-white">User Profile</h2>
            {user && (
              <span className="text-xs text-slate-400">
                {user.provider === 'google' ? 'Google Account' : 'Email Account'}
              </span>
            )}
          </div>

          {!user ? (
            <div className="py-6 text-center space-y-4">
              <div className="w-14 h-14 mx-auto rounded-xl bg-slate-800/80 border border-slate-700 flex items-center justify-center text-slate-300">
                <UserCheck className="w-6 h-6" />
              </div>
              <div className="space-y-1.5">
                <h3 className="font-display text-base font-semibold text-white">
                  Sign in to manage your profile
                </h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  Use Google Sign-In or create a new local account to customize your avatar, edit
                  run notes, and track personal high scores.
                </p>
              </div>
              <div className="flex flex-col gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => onOpenAuth('login')}
                  className="w-full py-2.5 px-4 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold cursor-pointer"
                >
                  Sign In / Google Sign-In
                </button>
                <button
                  type="button"
                  onClick={() => onOpenAuth('register')}
                  className="w-full py-2.5 px-4 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium cursor-pointer"
                >
                  Create New Account
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSaveProfile} className="space-y-4">
              <div className="flex items-center gap-4">
                <PlayerAvatar avatarUrl={avatarUrl} name={name || user.name} size="xl" />
                <div className="min-w-0">
                  <div className="font-semibold text-white truncate">{user.name}</div>
                  <div className="text-xs text-slate-400 truncate">
                    @{user.username} · {user.email}
                  </div>
                </div>
              </div>

              <div>
                <span className="block text-xs font-medium text-slate-300 mb-1.5">Avatar</span>
                <div className="flex flex-wrap items-center gap-2">
                  {AVATAR_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setAvatarUrl(opt.id)}
                      title={opt.label}
                      className={`p-1 rounded-lg border transition-colors cursor-pointer ${
                        avatarUrl === opt.id
                          ? 'border-blue-500 bg-blue-500/15'
                          : 'border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <PlayerAvatar avatarUrl={opt.id} name={opt.label} size="md" />
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3.5">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Display Name
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={48}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#0B0F17] border border-slate-800 text-sm text-white focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    Username
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={24}
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg bg-[#0B0F17] border border-slate-800 text-sm text-white focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">
                  Favorite Game
                </label>
                <select
                  value={favoriteGame}
                  onChange={(e) => setFavoriteGame(e.target.value as GameId)}
                  className="w-full px-3 py-2 rounded-lg bg-[#0B0F17] border border-slate-800 text-sm text-white focus:outline-none focus:border-blue-500"
                >
                  {GAMES.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.title}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1">Player Bio</label>
                <textarea
                  rows={2}
                  maxLength={180}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Write a short bio..."
                  className="w-full px-3 py-2 rounded-lg bg-[#0B0F17] border border-slate-800 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-500 resize-none"
                />
              </div>

              {profileMessage && (
                <div
                  className={`px-3 py-2 rounded-lg text-xs border ${
                    profileMessage.type === 'ok'
                      ? 'bg-emerald-950/50 border-emerald-800/70 text-emerald-300'
                      : 'bg-red-950/60 border-red-800/70 text-red-200'
                  }`}
                >
                  {profileMessage.text}
                </div>
              )}

              <button
                type="submit"
                disabled={savingProfile}
                className="w-full py-2.5 px-4 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
              >
                <Save className="w-4 h-4" />
                {savingProfile ? 'Saving Profile...' : 'Save Profile'}
              </button>
            </form>
          )}
        </section>

        {/* Right: High Scores Management */}
        <section className="lg:col-span-8 bg-[#131A26] border border-slate-800/90 rounded-xl overflow-hidden">
          <div className="p-5 sm:p-6 border-b border-slate-800 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <h2 className="font-display text-lg font-semibold text-white">High Score Manager</h2>
                <span className="text-xs text-slate-500 tabular-nums">
                  ({filteredScores.length})
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleExportCsv}
                  disabled={filteredScores.length === 0}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-xs font-medium text-slate-200 flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Export CSV
                </button>

                {user && myScores.length > 0 && (
                  <>
                    {confirmResetAll ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={handleResetScores}
                          disabled={actionBusy}
                          className="px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-xs font-semibold text-white whitespace-nowrap cursor-pointer"
                        >
                          Confirm Reset
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmResetAll(false)}
                          className="px-2.5 py-1.5 rounded-lg bg-slate-800 text-xs text-slate-300 cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmResetAll(true)}
                        className="px-3 py-1.5 rounded-lg border border-slate-700 hover:border-red-700 text-xs font-medium text-slate-300 hover:text-red-300 flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Reset {gameFilter === 'all' ? 'My Scores' : GAME_MAP[gameFilter].title}
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>

            {/* Filter & Search Toolbar */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2">
                {user && (
                  <div className="flex items-center p-1 bg-[#0B0F17] rounded-lg border border-slate-800">
                    <button
                      type="button"
                      onClick={() => setScope('mine')}
                      className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                        scope === 'mine' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      My Scores
                    </button>
                    <button
                      type="button"
                      onClick={() => setScope('global')}
                      className={`px-3 py-1.5 rounded-md text-xs font-semibold cursor-pointer ${
                        scope === 'global' ? 'bg-slate-800 text-white' : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      All Players
                    </button>
                  </div>
                )}

                <select
                  value={gameFilter}
                  onChange={(e) => setGameFilter(e.target.value as 'all' | GameId)}
                  aria-label="Filter by game"
                  className="px-3 py-2 rounded-lg bg-[#0B0F17] border border-slate-800 text-xs text-slate-200 focus:outline-none focus:border-blue-500"
                >
                  <option value="all">All Games</option>
                  {GAMES.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.title}
                    </option>
                  ))}
                </select>

                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as 'score' | 'recent')}
                  aria-label="Sort scores"
                  className="px-3 py-2 rounded-lg bg-[#0B0F17] border border-slate-800 text-xs text-slate-200 focus:outline-none focus:border-blue-500"
                >
                  <option value="score">Highest Score</option>
                  <option value="recent">Most Recent</option>
                </select>
              </div>

              <div className="relative sm:w-56">
                <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Filter player or note..."
                  className="w-full pl-8 pr-3 py-2 rounded-lg bg-[#0B0F17] border border-slate-800 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-800 text-xs text-slate-400">
                  <th className="py-3 px-4 font-medium">Game</th>
                  <th className="py-3 px-4 font-medium">Player</th>
                  <th className="py-3 px-4 font-medium text-right">Score</th>
                  <th className="py-3 px-4 font-medium">Run Note</th>
                  <th className="py-3 px-4 font-medium text-right">Date</th>
                  <th className="py-3 px-4 font-medium text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/70 text-sm">
                {loadingScores ? (
                  Array.from({ length: 4 }).map((_, idx) => (
                    <tr key={idx} className="animate-pulse">
                      <td className="py-3 px-4">
                        <div className="h-4 w-24 bg-slate-800 rounded" />
                      </td>
                      <td className="py-3 px-4">
                        <div className="h-4 w-28 bg-slate-800 rounded" />
                      </td>
                      <td className="py-3 px-4">
                        <div className="h-4 w-14 bg-slate-800 rounded ml-auto" />
                      </td>
                      <td className="py-3 px-4">
                        <div className="h-4 w-36 bg-slate-800 rounded" />
                      </td>
                      <td className="py-3 px-4">
                        <div className="h-4 w-20 bg-slate-800 rounded ml-auto" />
                      </td>
                      <td className="py-3 px-4">
                        <div className="h-4 w-12 bg-slate-800 rounded ml-auto" />
                      </td>
                    </tr>
                  ))
                ) : filteredScores.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-12 px-4 text-center space-y-3">
                      <p className="text-sm text-slate-400">
                        {scope === 'mine'
                          ? 'You have not recorded any runs matching this filter yet.'
                          : 'No runs recorded for this filter yet.'}
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          onPlayGame(gameFilter === 'all' ? 'star-vanguard' : gameFilter)
                        }
                        className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <Play className="w-3.5 h-3.5" />
                        Play Now
                      </button>
                    </td>
                  </tr>
                ) : (
                  filteredScores.map((item) => {
                    const isOwner = Boolean(user && item.userId === user.id);
                    const isEditing = editingId === item.id;
                    const isConfirmingDel = confirmDeleteId === item.id;
                    return (
                      <tr key={item.id} className="hover:bg-slate-800/30 transition-colors">
                        <td className="py-3 px-4 text-slate-200 font-medium whitespace-nowrap">
                          {GAME_MAP[item.gameId]?.title || item.gameId}
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2">
                            <PlayerAvatar
                              avatarUrl={item.playerAvatar}
                              name={item.playerName}
                              size="sm"
                            />
                            <span className="text-xs text-slate-300 truncate max-w-[120px]">
                              {item.playerName}
                            </span>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-white">
                          {item.score.toLocaleString()}
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-400 max-w-[230px]">
                          {isEditing ? (
                            <div className="flex items-center gap-1.5">
                              <input
                                type="text"
                                maxLength={140}
                                value={editNoteText}
                                onChange={(e) => setEditNoteText(e.target.value)}
                                className="w-full px-2 py-1 rounded bg-[#0B0F17] border border-blue-500 text-xs text-white focus:outline-none"
                              />
                              <button
                                type="button"
                                onClick={() => handleSaveNote(item.id)}
                                disabled={actionBusy}
                                className="px-2 py-1 rounded bg-blue-600 text-white text-[11px] font-semibold cursor-pointer"
                              >
                                Save
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingId(null)}
                                className="p-1 text-slate-400 hover:text-white cursor-pointer"
                                aria-label="Cancel note edit"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ) : (
                            <span className="block truncate">{item.note || '—'}</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right font-mono tabular-nums text-xs text-slate-500 whitespace-nowrap">
                          {new Date(item.createdAt).toLocaleDateString()}
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          {isOwner ? (
                            isConfirmingDel ? (
                              <div className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleDeleteScore(item.id)}
                                  disabled={actionBusy}
                                  className="px-2 py-1 rounded bg-red-600 hover:bg-red-500 text-white text-[11px] font-semibold cursor-pointer"
                                >
                                  Delete
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="px-2 py-1 rounded bg-slate-800 text-slate-300 text-[11px] cursor-pointer"
                                >
                                  Cancel
                                </button>
                              </div>
                            ) : (
                              <div className="inline-flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingId(item.id);
                                    setEditNoteText(item.note || '');
                                    setConfirmDeleteId(null);
                                  }}
                                  title="Edit run note"
                                  aria-label="Edit run note"
                                  className="p-1.5 rounded text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setConfirmDeleteId(item.id);
                                    setEditingId(null);
                                  }}
                                  title="Delete score"
                                  aria-label="Delete score"
                                  className="p-1.5 rounded text-slate-400 hover:text-red-400 hover:bg-slate-800 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            )
                          ) : (
                            <span className="text-xs text-slate-600">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
};
