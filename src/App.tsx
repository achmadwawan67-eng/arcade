import { useCallback, useEffect, useState } from 'react';
import { TopNav, type AppSection } from './components/TopNav';
import { ArcadeHubView } from './components/ArcadeHubView';
import { LeaderboardView } from './components/LeaderboardView';
import { DashboardView } from './components/DashboardView';
import { AuthModal } from './components/AuthModal';
import { GameShellModal } from './components/GameShellModal';
import type { GameId, GameResultPayload, ScoreRecord, UserProfile } from './types/arcade';
import { arcadeAudio } from './utils/sound';

export default function App() {
  const [activeSection, setActiveSection] = useState<AppSection>('hub');
  const [user, setUser] = useState<UserProfile | null>(null);
  const [scores, setScores] = useState<ScoreRecord[]>([]);
  const [loadingScores, setLoadingScores] = useState(true);

  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [activeGame, setActiveGame] = useState<GameId | null>(null);

  const [muted, setMuted] = useState<boolean>(() => arcadeAudio.isMuted());
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'saved' | 'guest'>('idle');
  const [pendingGuestResult, setPendingGuestResult] = useState<GameResultPayload | null>(null);

  const fetchScores = useCallback(async () => {
    setLoadingScores(true);
    try {
      const resp = await fetch('/api/scores');
      if (resp.ok) {
        const data = await resp.json();
        setScores(Array.isArray(data?.scores) ? data.scores : []);
      }
    } catch {
      // Ignore transient fetch errors
    } finally {
      setLoadingScores(false);
    }
  }, []);

  const fetchCurrentUser = useCallback(async () => {
    try {
      const resp = await fetch('/api/auth/me');
      if (resp.ok) {
        const data = await resp.json();
        setUser(data?.user ?? null);
      }
    } catch {
      setUser(null);
    }
  }, []);

  useEffect(() => {
    fetchCurrentUser();
    fetchScores();
  }, [fetchCurrentUser, fetchScores]);

  const submitScoreToServer = useCallback(
    async (payload: GameResultPayload) => {
      setSaveStatus('saving');
      try {
        const resp = await fetch('/api/scores', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        });
        if (resp.ok) {
          setSaveStatus('saved');
          setPendingGuestResult(null);
          await fetchScores();
        } else {
          setSaveStatus('idle');
        }
      } catch {
        setSaveStatus('idle');
      }
    },
    [fetchScores]
  );

  const handleGameComplete = useCallback(
    (result: GameResultPayload) => {
      if (user) {
        submitScoreToServer(result);
      } else {
        setPendingGuestResult(result);
        setSaveStatus('guest');
      }
    },
    [submitScoreToServer, user]
  );

  const handleAuthenticated = useCallback(
    (authedUser: UserProfile) => {
      setUser(authedUser);
      if (pendingGuestResult) {
        submitScoreToServer(pendingGuestResult);
      }
      fetchScores();
    },
    [fetchScores, pendingGuestResult, submitScoreToServer]
  );

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setUser(null);
    setSaveStatus('idle');
  };

  const handleToggleMute = () => {
    const nextMuted = arcadeAudio.toggleMute();
    setMuted(nextMuted);
  };

  const openAuth = (mode: 'login' | 'register' = 'login') => {
    setAuthMode(mode);
    setAuthModalOpen(true);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#0B0F17] text-slate-100">
      <TopNav
        activeSection={activeSection}
        onNavigate={setActiveSection}
        user={user}
        onOpenAuth={openAuth}
        onLogout={handleLogout}
        muted={muted}
        onToggleMute={handleToggleMute}
      />

      <main className="flex-1">
        {activeSection === 'hub' && (
          <ArcadeHubView
            user={user}
            scores={scores}
            onPlayGame={(id) => {
              setSaveStatus('idle');
              setActiveGame(id);
            }}
            onOpenDashboard={() => setActiveSection('dashboard')}
            onOpenAuth={openAuth}
          />
        )}

        {activeSection === 'leaderboard' && (
          <LeaderboardView
            scores={scores}
            loading={loadingScores}
            onPlayGame={(id) => {
              setSaveStatus('idle');
              setActiveGame(id);
            }}
          />
        )}

        {activeSection === 'dashboard' && (
          <DashboardView
            user={user}
            scores={scores}
            loadingScores={loadingScores}
            onOpenAuth={openAuth}
            onProfileUpdated={setUser}
            onScoresChanged={fetchScores}
            onPlayGame={(id) => {
              setSaveStatus('idle');
              setActiveGame(id);
            }}
          />
        )}
      </main>

      <footer className="border-t border-slate-800/80 py-6 px-4 sm:px-6 lg:px-8">
        <div className="max-w-[1440px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <span>Kinetic Arcade · Multi-Game Platform</span>
          <span>© 2026 Achmad Setiawan. All rights reserved.</span>
        </div>
      </footer>

      <GameShellModal
        gameId={activeGame}
        user={user}
        muted={muted}
        saveStatus={saveStatus}
        onToggleMute={handleToggleMute}
        onExit={() => {
          setActiveGame(null);
          setSaveStatus('idle');
        }}
        onGameComplete={handleGameComplete}
        onPromptSignIn={() => openAuth('login')}
      />

      <AuthModal
        isOpen={authModalOpen}
        initialMode={authMode}
        onClose={() => setAuthModalOpen(false)}
        onAuthenticated={handleAuthenticated}
      />
    </div>
  );
}
