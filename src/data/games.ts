import type { GameDefinition, GameId } from '../types/arcade';

export const GAMES: GameDefinition[] = [
  {
    id: 'star-vanguard',
    title: 'Star Vanguard',
    genre: 'Space Shooter',
    tagline: 'Hold the line against endless alien waves.',
    controlsHint: 'Arrows / WASD to move, Space to fire, or drag to steer',
    coverImage: '/src/assets/images/game_vanguard_cover_1796197167882.jpg',
    accentHex: '#3B82F6',
    scoreUnit: 'pts',
  },
  {
    id: 'serpent-circuit',
    title: 'Serpent Circuit',
    genre: 'Arcade Classic',
    tagline: 'Grow your serpent through a neon circuit grid.',
    controlsHint: 'Arrows / WASD to turn, Space to pause',
    coverImage: '/src/assets/images/game_serpent_cover_1796197164859.jpg',
    accentHex: '#10B981',
    scoreUnit: 'pts',
  },
  {
    id: 'merge-2048',
    title: 'Merge 2048',
    genre: 'Puzzle',
    tagline: 'Slide and merge tiles to reach 2048 and beyond.',
    controlsHint: 'Arrows / WASD or swipe to slide, Z to undo, R to restart',
    coverImage: '/src/assets/images/game_puzzle_cover_1796197166219.jpg',
    accentHex: '#F59E0B',
    scoreUnit: 'pts',
  },
  {
    id: 'memory-cipher',
    title: 'Memory Cipher',
    genre: 'Memory',
    tagline: 'Decode the grid by matching every cipher pair.',
    controlsHint: 'Click or tap cards to reveal and match pairs',
    coverImage: '/src/assets/images/game_memory_cover_1796197166139.jpg',
    accentHex: '#EF4444',
    scoreUnit: 'pts',
  },
];

export const GAME_MAP: Record<GameId, GameDefinition> = Object.fromEntries(
  GAMES.map((game) => [game.id, game]),
) as Record<GameId, GameDefinition>;

export const AVATAR_OPTIONS: { id: string; label: string }[] = [
  { id: 'avatar:cobalt', label: 'Cobalt' },
  { id: 'avatar:emerald', label: 'Emerald' },
  { id: 'avatar:amber', label: 'Amber' },
  { id: 'avatar:crimson', label: 'Crimson' },
  { id: '/src/assets/images/avatar_arcade_player_1796197165839.jpg', label: 'Arcade Player' },
];
