import React from 'react';
import { LogOut, Volume2, VolumeX } from 'lucide-react';
import type { UserProfile } from '../types/arcade';
import { PlayerAvatar } from './PlayerAvatar';

export type AppSection = 'hub' | 'leaderboard' | 'dashboard';

interface TopNavProps {
  activeSection: AppSection;
  onNavigate: (section: AppSection) => void;
  user: UserProfile | null;
  onOpenAuth: (initialMode?: 'login' | 'register') => void;
  onLogout: () => void;
  muted: boolean;
  onToggleMute: () => void;
}

export const TopNav: React.FC<TopNavProps> = ({
  activeSection,
  onNavigate,
  user,
  onOpenAuth,
  onLogout,
  muted,
  onToggleMute,
}) => {
  const navItems: { id: AppSection; label: string }[] = [
    { id: 'hub', label: 'Arcade Games' },
    { id: 'leaderboard', label: 'Leaderboard' },
    { id: 'dashboard', label: 'Dashboard' },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#0B0F17]/95 backdrop-blur-sm">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Single-line brand wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('hub')}
          className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded-md py-1"
        >
          <svg
            viewBox="0 0 28 28"
            className="w-6 h-6 text-blue-500 shrink-0"
            fill="none"
            aria-hidden="true"
          >
            <rect
              x="2"
              y="2"
              width="24"
              height="24"
              rx="6"
              stroke="currentColor"
              strokeWidth="2.2"
            />
            <path
              d="M9 14H13M11 12V16M17.5 12.5H17.51M19.5 15.5H19.51"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          </svg>
          <span className="font-display text-lg font-bold tracking-tight text-white">
            Kinetic Arcade
          </span>
        </button>

        {/* Zone 2: Clean single-line text navigation links */}
        <nav className="hidden md:flex items-center gap-7" aria-label="Primary Navigation">
          {navItems.map((item) => {
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`text-sm font-medium whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 ${
                  active
                    ? 'text-white border-blue-500'
                    : 'text-slate-400 border-transparent hover:text-slate-100'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Auth action + Top-right Copyright (Achmad Setiawan) */}
        <div className="flex items-center gap-3 sm:gap-4 shrink-0">
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute game audio' : 'Mute game audio'}
            title={muted ? 'Unmute sound effects' : 'Mute sound effects'}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/80 transition-colors cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          {user ? (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onNavigate('dashboard')}
                className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-800 hover:border-slate-700 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <PlayerAvatar avatarUrl={user.avatarUrl} name={user.name} size="sm" />
                <span className="text-xs sm:text-sm font-medium text-slate-100 max-w-[110px] truncate">
                  {user.name}
                </span>
              </button>
              <button
                type="button"
                onClick={onLogout}
                title="Sign out"
                aria-label="Sign out"
                className="p-2 rounded-lg text-slate-400 hover:text-red-400 hover:bg-slate-800/80 transition-colors cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Sign In
            </button>
          )}

          <div className="hidden sm:block h-4 w-px bg-slate-800" aria-hidden="true" />

          <span className="text-[11px] sm:text-xs text-slate-400 whitespace-nowrap shrink-0 font-medium">
            © 2026 Achmad Setiawan
          </span>
        </div>
      </div>

      {/* Mobile navigation strip (compact single row) */}
      <div className="md:hidden border-t border-slate-800/80 px-4 py-2 flex items-center justify-around gap-2">
        {navItems.map((item) => {
          const active = activeSection === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onNavigate(item.id)}
              className={`text-xs font-medium px-3 py-1.5 rounded-md whitespace-nowrap shrink-0 transition-colors ${
                active
                  ? 'bg-slate-800 text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>
    </header>
  );
};
