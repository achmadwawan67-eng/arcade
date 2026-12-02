export type GameId = 'star-vanguard' | 'serpent-circuit' | 'merge-2048' | 'memory-cipher';

export type AuthProvider = 'local' | 'google';

export interface UserProfile {
  id: string;
  name: string;
  username: string;
  email: string;
  provider: AuthProvider;
  avatarUrl: string;
  bio: string;
  favoriteGame: GameId;
  createdAt: string;
  updatedAt: string;
}

export interface ScoreRecord {
  id: string;
  userId: string;
  playerName: string;
  playerUsername: string;
  playerAvatar: string;
  gameId: GameId;
  score: number;
  durationSec: number;
  accuracy: number | null;
  levelOrWave: number;
  note: string;
  createdAt: string;
}

export interface GameDefinition {
  id: GameId;
  title: string;
  genre: string;
  tagline: string;
  controlsHint: string;
  coverImage: string;
  accentHex: string;
  scoreUnit: string;
}

export interface GameResultPayload {
  gameId: GameId;
  score: number;
  durationSec: number;
  accuracy: number | null;
  levelOrWave: number;
  note?: string;
}
