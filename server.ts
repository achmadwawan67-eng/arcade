import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';

type GameId = 'star-vanguard' | 'serpent-circuit' | 'merge-2048' | 'memory-cipher';

interface StoredUser {
  id: string;
  name: string;
  username: string;
  email: string;
  provider: 'local' | 'google';
  passwordHash?: string;
  salt?: string;
  avatarUrl: string;
  bio: string;
  favoriteGame: GameId;
  createdAt: string;
  updatedAt: string;
}

interface ScoreRecord {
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

interface ArcadeDatabase {
  users: StoredUser[];
  scores: ScoreRecord[];
}

const VALID_GAMES: GameId[] = ['star-vanguard', 'serpent-circuit', 'merge-2048', 'memory-cipher'];
const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'arcade-db.json');
const SECRET_FILE = path.join(DATA_DIR, '.session-secret');
const DEFAULT_AVATAR = '/src/assets/images/avatar_arcade_player_1796197165839.jpg';

function ensureDataDir(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function getSessionSecret(): string {
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16) {
    return process.env.SESSION_SECRET;
  }
  ensureDataDir();
  if (fs.existsSync(SECRET_FILE)) {
    const existing = fs.readFileSync(SECRET_FILE, 'utf8').trim();
    if (existing.length >= 32) return existing;
  }
  const generated = crypto.randomBytes(32).toString('hex');
  fs.writeFileSync(SECRET_FILE, generated, { mode: 0o600 });
  return generated;
}

const SESSION_SECRET = getSessionSecret();

function hashPassword(password: string, salt?: string): { hash: string; salt: string } {
  const resolvedSalt = salt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, resolvedSalt, 64).toString('hex');
  return { hash: derived, salt: resolvedSalt };
}

function verifyPassword(password: string, storedHash: string, salt: string): boolean {
  const candidate = crypto.scryptSync(password, salt, 64);
  const target = Buffer.from(storedHash, 'hex');
  if (candidate.length !== target.length) return false;
  return crypto.timingSafeEqual(candidate, target);
}

function createInitialDb(): ArcadeDatabase {
  const now = new Date();
  const daysAgo = (days: number) => new Date(now.getTime() - days * 86400000).toISOString();

  const seedUsers: StoredUser[] = [
    {
      id: 'usr_achmad',
      name: 'Achmad Setiawan',
      username: 'achmad_s',
      email: 'achmad@kinetic-arcade.local',
      provider: 'google',
      avatarUrl: DEFAULT_AVATAR,
      bio: 'Arcade creator and high-score challenger.',
      favoriteGame: 'star-vanguard',
      createdAt: daysAgo(21),
      updatedAt: daysAgo(1),
    },
    {
      id: 'usr_rina',
      name: 'Rina Kusuma',
      username: 'rina_k',
      email: 'rina@kinetic-arcade.local',
      provider: 'local',
      avatarUrl: 'avatar:cobalt',
      bio: 'Puzzle tactician aiming for the 4096 tile.',
      favoriteGame: 'merge-2048',
      createdAt: daysAgo(18),
      updatedAt: daysAgo(2),
    },
    {
      id: 'usr_budi',
      name: 'Budi Santoso',
      username: 'budi_s',
      email: 'budi@kinetic-arcade.local',
      provider: 'local',
      avatarUrl: 'avatar:emerald',
      bio: 'Precision snake speedrunner.',
      favoriteGame: 'serpent-circuit',
      createdAt: daysAgo(14),
      updatedAt: daysAgo(3),
    },
    {
      id: 'usr_nadia',
      name: 'Nadia Putri',
      username: 'nadia_p',
      email: 'nadia@kinetic-arcade.local',
      provider: 'google',
      avatarUrl: 'avatar:amber',
      bio: 'Memory cipher streak specialist.',
      favoriteGame: 'memory-cipher',
      createdAt: daysAgo(9),
      updatedAt: daysAgo(1),
    },
  ];

  const seedScores: ScoreRecord[] = [
    {
      id: 'scr_seed_1',
      userId: 'usr_achmad',
      playerName: 'Achmad Setiawan',
      playerUsername: 'achmad_s',
      playerAvatar: DEFAULT_AVATAR,
      gameId: 'star-vanguard',
      score: 14850,
      durationSec: 215,
      accuracy: 84,
      levelOrWave: 8,
      note: 'Wave 8 clear with rapid plasma pickup',
      createdAt: daysAgo(1),
    },
    {
      id: 'scr_seed_2',
      userId: 'usr_rina',
      playerName: 'Rina Kusuma',
      playerUsername: 'rina_k',
      playerAvatar: 'avatar:cobalt',
      gameId: 'merge-2048',
      score: 12640,
      durationSec: 340,
      accuracy: null,
      levelOrWave: 1024,
      note: 'Corner anchor strategy',
      createdAt: daysAgo(2),
    },
    {
      id: 'scr_seed_3',
      userId: 'usr_budi',
      playerName: 'Budi Santoso',
      playerUsername: 'budi_s',
      playerAvatar: 'avatar:emerald',
      gameId: 'serpent-circuit',
      score: 4320,
      durationSec: 185,
      accuracy: null,
      levelOrWave: 6,
      note: 'Collected 4 golden orbs in level 5',
      createdAt: daysAgo(3),
    },
    {
      id: 'scr_seed_4',
      userId: 'usr_nadia',
      playerName: 'Nadia Putri',
      playerUsername: 'nadia_p',
      playerAvatar: 'avatar:amber',
      gameId: 'memory-cipher',
      score: 3650,
      durationSec: 58,
      accuracy: 92,
      levelOrWave: 6,
      note: 'Zero misses on last 6 pairs',
      createdAt: daysAgo(1),
    },
    {
      id: 'scr_seed_5',
      userId: 'usr_achmad',
      playerName: 'Achmad Setiawan',
      playerUsername: 'achmad_s',
      playerAvatar: DEFAULT_AVATAR,
      gameId: 'merge-2048',
      score: 8420,
      durationSec: 260,
      accuracy: null,
      levelOrWave: 512,
      note: 'Warm-up puzzle run',
      createdAt: daysAgo(4),
    },
    {
      id: 'scr_seed_6',
      userId: 'usr_budi',
      playerName: 'Budi Santoso',
      playerUsername: 'budi_s',
      playerAvatar: 'avatar:emerald',
      gameId: 'star-vanguard',
      score: 9120,
      durationSec: 162,
      accuracy: 78,
      levelOrWave: 5,
      note: 'Heavy cruiser wave survived',
      createdAt: daysAgo(5),
    },
  ];

  return { users: seedUsers, scores: seedScores };
}

function readDb(): ArcadeDatabase {
  ensureDataDir();
  if (!fs.existsSync(DB_FILE)) {
    const initial = createInitialDb();
    writeDb(initial);
    return initial;
  }
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    const parsed = JSON.parse(raw) as ArcadeDatabase;
    return {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      scores: Array.isArray(parsed.scores) ? parsed.scores : [],
    };
  } catch {
    const initial = createInitialDb();
    writeDb(initial);
    return initial;
  }
}

function writeDb(db: ArcadeDatabase): void {
  ensureDataDir();
  const tmpFile = `${DB_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(db, null, 2), 'utf8');
  fs.renameSync(tmpFile, DB_FILE);
}

function sanitizeUser(user: StoredUser) {
  return {
    id: user.id,
    name: user.name,
    username: user.username,
    email: user.email,
    provider: user.provider,
    avatarUrl: user.avatarUrl,
    bio: user.bio,
    favoriteGame: user.favoriteGame,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

function signSessionToken(userId: string): string {
  const exp = Date.now() + 1000 * 60 * 60 * 24 * 7; // 7 days
  const payload = Buffer.from(JSON.stringify({ uid: userId, exp })).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifySessionToken(token: string | undefined): string | null {
  if (!token || !token.includes('.')) return null;
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return null;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return null;
  }
  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as {
      uid?: string;
      exp?: number;
    };
    if (!decoded.uid || !decoded.exp || decoded.exp < Date.now()) {
      return null;
    }
    return decoded.uid;
  } catch {
    return null;
  }
}

function parseCookies(header: string | undefined): Record<string, string> {
  const result: Record<string, string> = {};
  if (!header) return result;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) {
      result[key] = decodeURIComponent(val);
    }
  }
  return result;
}

function isHttpsRequest(req: Request): boolean {
  return req.secure || req.headers['x-forwarded-proto'] === 'https';
}

function setSessionCookie(req: Request, res: Response, userId: string): void {
  const token = signSessionToken(userId);
  const secure = isHttpsRequest(req);
  res.cookie('ka_session', token, {
    httpOnly: true,
    sameSite: secure ? 'none' : 'lax',
    secure,
    maxAge: 1000 * 60 * 60 * 24 * 7,
    path: '/',
  });
}

function clearSessionCookie(req: Request, res: Response): void {
  const secure = isHttpsRequest(req);
  res.clearCookie('ka_session', {
    httpOnly: true,
    sameSite: secure ? 'none' : 'lax',
    secure,
    path: '/',
  });
}

interface AuthedRequest extends Request {
  currentUser?: StoredUser;
}

function attachUser(req: AuthedRequest, _res: Response, next: NextFunction): void {
  const cookies = parseCookies(req.headers.cookie);
  const uid = verifySessionToken(cookies.ka_session);
  if (uid) {
    const db = readDb();
    const found = db.users.find((u) => u.id === uid);
    if (found) {
      req.currentUser = found;
    }
  }
  next();
}

function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): void {
  if (!req.currentUser) {
    res.status(401).json({ error: 'Authentication required. Please sign in first.' });
    return;
  }
  next();
}

function cleanString(input: unknown, maxLen: number): string {
  if (typeof input !== 'string') return '';
  return input.trim().slice(0, maxLen);
}

function normalizeUsername(raw: string): string {
  const cleaned = raw
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 24);
  return cleaned || `player_${crypto.randomBytes(2).toString('hex')}`;
}

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.set('trust proxy', 1);
  app.use(express.json({ limit: '256kb' }));
  app.use(attachUser);

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // Google OAuth availability status
  app.get('/api/auth/google/config', (_req, res) => {
    const oauthEnabled = Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
    res.json({ oauthEnabled });
  });

  // Real Google OAuth flow (when GOOGLE_CLIENT_ID & GOOGLE_CLIENT_SECRET are provided)
  app.get('/api/auth/google/start', (req, res) => {
    const clientId = process.env.GOOGLE_CLIENT_ID;
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
    if (!clientId || !clientSecret) {
      res.status(400).json({ error: 'Google OAuth client credentials are not configured on the server.' });
      return;
    }
    const baseUrl = process.env.APP_URL || `${isHttpsRequest(req) ? 'https' : 'http'}://${req.get('host')}`;
    const redirectUri = `${baseUrl.replace(/\/$/, '')}/api/auth/google/callback`;
    const state = crypto.randomBytes(16).toString('hex');
    const secure = isHttpsRequest(req);
    res.cookie('ka_oauth_state', state, {
      httpOnly: true,
      sameSite: secure ? 'none' : 'lax',
      secure,
      maxAge: 600000,
      path: '/',
    });

    const params = new URLSearchParams({
      client_id: clientId,
      redirect_uri: redirectUri,
      response_type: 'code',
      scope: 'openid email profile',
      state,
      prompt: 'select_account',
    });

    res.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`);
  });

  app.get('/api/auth/google/callback', async (req, res) => {
    const code = cleanString(req.query.code, 512);
    const state = cleanString(req.query.state, 128);
    const cookies = parseCookies(req.headers.cookie);

    if (!code || !state || state !== cookies.ka_oauth_state) {
      res.status(400).send('Invalid OAuth state or authorization code.');
      return;
    }

    const clientId = process.env.GOOGLE_CLIENT_ID || '';
    const clientSecret = process.env.GOOGLE_CLIENT_SECRET || '';
    const baseUrl = process.env.APP_URL || `${isHttpsRequest(req) ? 'https' : 'http'}://${req.get('host')}`;
    const redirectUri = `${baseUrl.replace(/\/$/, '')}/api/auth/google/callback`;

    try {
      const tokenResp = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          code,
          client_id: clientId,
          client_secret: clientSecret,
          redirect_uri: redirectUri,
          grant_type: 'authorization_code',
        }),
      });
      const tokenData = (await tokenResp.json()) as { access_token?: string };
      if (!tokenData.access_token) {
        res.status(400).send('Failed to obtain Google access token.');
        return;
      }

      const userResp = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
        headers: { Authorization: `Bearer ${tokenData.access_token}` },
      });
      const googleUser = (await userResp.json()) as {
        email?: string;
        name?: string;
        picture?: string;
      };

      if (!googleUser.email) {
        res.status(400).send('Google profile did not include an email address.');
        return;
      }

      const db = readDb();
      const emailLower = googleUser.email.toLowerCase();
      let user = db.users.find((u) => u.email.toLowerCase() === emailLower);
      const now = new Date().toISOString();

      if (!user) {
        const baseUsername = normalizeUsername(emailLower.split('@')[0]);
        let username = baseUsername;
        let suffix = 1;
        while (db.users.some((u) => u.username.toLowerCase() === username.toLowerCase())) {
          username = `${baseUsername}_${suffix++}`;
        }
        user = {
          id: `usr_${crypto.randomBytes(6).toString('hex')}`,
          name: cleanString(googleUser.name, 48) || username,
          username,
          email: emailLower,
          provider: 'google',
          avatarUrl: DEFAULT_AVATAR,
          bio: 'Signed in via Google Account.',
          favoriteGame: 'star-vanguard',
          createdAt: now,
          updatedAt: now,
        };
        db.users.push(user);
        writeDb(db);
      }

      setSessionCookie(req, res, user.id);
      res.send(`<!doctype html><html><body><script>
        if (window.opener) {
          window.opener.postMessage({ type: 'GOOGLE_AUTH_SUCCESS' }, window.location.origin);
          window.close();
        } else {
          window.location.href = '/';
        }
      </script><p>Signed in. You can close this window.</p></body></html>`);
    } catch {
      res.status(500).send('Google authentication failed.');
    }
  });

  // Google account connect (used when OAuth Client ID is not configured in env)
  app.post('/api/auth/google-connect', (req: AuthedRequest, res: Response) => {
    const email = cleanString(req.body?.email, 120).toLowerCase();
    const name = cleanString(req.body?.name, 48);

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: 'Please enter a valid Google email address.' });
      return;
    }

    const db = readDb();
    let user = db.users.find((u) => u.email.toLowerCase() === email);
    const now = new Date().toISOString();

    if (!user) {
      const baseUsername = normalizeUsername(email.split('@')[0]);
      let username = baseUsername;
      let counter = 1;
      while (db.users.some((u) => u.username.toLowerCase() === username.toLowerCase())) {
        username = `${baseUsername}_${counter++}`;
      }

      user = {
        id: `usr_${crypto.randomBytes(6).toString('hex')}`,
        name: name || email.split('@')[0],
        username,
        email,
        provider: 'google',
        avatarUrl: DEFAULT_AVATAR,
        bio: 'Google-linked arcade player.',
        favoriteGame: 'star-vanguard',
        createdAt: now,
        updatedAt: now,
      };
      db.users.push(user);
      writeDb(db);
    } else if (name && user.provider === 'google' && name !== user.name) {
      user.name = name;
      user.updatedAt = now;
      writeDb(db);
    }

    setSessionCookie(req, res, user.id);
    res.json({ user: sanitizeUser(user) });
  });

  // Register new local account
  app.post('/api/auth/register', (req: AuthedRequest, res: Response) => {
    const name = cleanString(req.body?.name, 48);
    const rawUsername = cleanString(req.body?.username, 24);
    const email = cleanString(req.body?.email, 120).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const avatarUrl = cleanString(req.body?.avatarUrl, 120) || DEFAULT_AVATAR;

    if (name.length < 2) {
      res.status(400).json({ error: 'Display name must be at least 2 characters.' });
      return;
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      res.status(400).json({ error: 'Please provide a valid email address.' });
      return;
    }
    if (password.length < 6 || password.length > 128) {
      res.status(400).json({ error: 'Password must be between 6 and 128 characters.' });
      return;
    }

    const db = readDb();
    if (db.users.some((u) => u.email.toLowerCase() === email)) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const username = normalizeUsername(rawUsername || name);
    if (db.users.some((u) => u.username.toLowerCase() === username.toLowerCase())) {
      res.status(409).json({ error: 'That username is already taken.' });
      return;
    }

    const { hash, salt } = hashPassword(password);
    const now = new Date().toISOString();
    const newUser: StoredUser = {
      id: `usr_${crypto.randomBytes(6).toString('hex')}`,
      name,
      username,
      email,
      provider: 'local',
      passwordHash: hash,
      salt,
      avatarUrl,
      bio: 'New challenger ready for the arcade leaderboard.',
      favoriteGame: 'star-vanguard',
      createdAt: now,
      updatedAt: now,
    };

    db.users.push(newUser);
    writeDb(db);
    setSessionCookie(req, res, newUser.id);
    res.status(201).json({ user: sanitizeUser(newUser) });
  });

  // Login with email/username + password
  app.post('/api/auth/login', (req: AuthedRequest, res: Response) => {
    const identifier = cleanString(req.body?.identifier, 120).toLowerCase();
    const password = typeof req.body?.password === 'string' ? req.body.password : '';

    if (!identifier || !password) {
      res.status(400).json({ error: 'Email/username and password are required.' });
      return;
    }

    const db = readDb();
    const user = db.users.find(
      (u) => u.email.toLowerCase() === identifier || u.username.toLowerCase() === identifier
    );

    if (!user) {
      res.status(401).json({ error: 'Invalid credentials.' });
      return;
    }

    if (user.provider === 'google' && !user.passwordHash) {
      res.status(400).json({ error: 'This account uses Google Sign-In. Please continue with Google.' });
      return;
    }

    if (!user.passwordHash || !user.salt || !verifyPassword(password, user.passwordHash, user.salt)) {
      res.status(401).json({ error: 'Invalid credentials.' });
      return;
    }

    setSessionCookie(req, res, user.id);
    res.json({ user: sanitizeUser(user) });
  });

  app.post('/api/auth/logout', (req, res) => {
    clearSessionCookie(req, res);
    res.json({ ok: true });
  });

  app.get('/api/auth/me', (req: AuthedRequest, res: Response) => {
    res.json({ user: req.currentUser ? sanitizeUser(req.currentUser) : null });
  });

  // Update authenticated user profile
  app.patch('/api/profile', requireAuth, (req: AuthedRequest, res: Response) => {
    const current = req.currentUser!;
    const name = cleanString(req.body?.name, 48);
    const rawUsername = cleanString(req.body?.username, 24);
    const bio = cleanString(req.body?.bio, 180);
    const avatarUrl = cleanString(req.body?.avatarUrl, 160);
    const favoriteGame = req.body?.favoriteGame as GameId;

    const db = readDb();
    const idx = db.users.findIndex((u) => u.id === current.id);
    if (idx === -1) {
      res.status(404).json({ error: 'User profile not found.' });
      return;
    }

    const user = db.users[idx];

    if (name && name.length >= 2) {
      user.name = name;
    }

    if (rawUsername) {
      const nextUsername = normalizeUsername(rawUsername);
      const conflict = db.users.some(
        (u) => u.id !== user.id && u.username.toLowerCase() === nextUsername.toLowerCase()
      );
      if (conflict) {
        res.status(409).json({ error: 'Username is already taken by another player.' });
        return;
      }
      user.username = nextUsername;
    }

    if (typeof req.body?.bio === 'string') {
      user.bio = bio;
    }

    if (avatarUrl) {
      user.avatarUrl = avatarUrl;
    }

    if (favoriteGame && VALID_GAMES.includes(favoriteGame)) {
      user.favoriteGame = favoriteGame;
    }

    user.updatedAt = new Date().toISOString();

    // Sync player display metadata across their score records
    for (const s of db.scores) {
      if (s.userId === user.id) {
        s.playerName = user.name;
        s.playerUsername = user.username;
        s.playerAvatar = user.avatarUrl;
      }
    }

    writeDb(db);
    res.json({ user: sanitizeUser(user) });
  });

  // High Scores: List / Filter
  app.get('/api/scores', (req: AuthedRequest, res: Response) => {
    const db = readDb();
    const gameId = cleanString(req.query.gameId, 32);
    const scope = cleanString(req.query.scope, 16) || 'global';
    const search = cleanString(req.query.search, 60).toLowerCase();
    const sort = cleanString(req.query.sort, 16) || 'score';

    let items = [...db.scores];

    if (scope === 'mine') {
      if (!req.currentUser) {
        res.json({ scores: [] });
        return;
      }
      items = items.filter((s) => s.userId === req.currentUser!.id);
    }

    if (gameId && gameId !== 'all' && VALID_GAMES.includes(gameId as GameId)) {
      items = items.filter((s) => s.gameId === gameId);
    }

    if (search) {
      items = items.filter(
        (s) =>
          s.playerName.toLowerCase().includes(search) ||
          s.playerUsername.toLowerCase().includes(search) ||
          s.note.toLowerCase().includes(search)
      );
    }

    if (sort === 'recent') {
      items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    } else {
      items.sort((a, b) => b.score - a.score);
    }

    res.json({ scores: items });
  });

  // Record a new score (requires authenticated user)
  app.post('/api/scores', requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.currentUser!;
    const gameId = req.body?.gameId as GameId;
    const score = Number(req.body?.score);
    const durationSec = Math.max(1, Math.min(86400, Math.round(Number(req.body?.durationSec) || 1)));
    const levelOrWave = Math.max(1, Math.min(100000, Math.round(Number(req.body?.levelOrWave) || 1)));
    const rawAccuracy = req.body?.accuracy;
    const accuracy =
      rawAccuracy === null || rawAccuracy === undefined
        ? null
        : Math.max(0, Math.min(100, Math.round(Number(rawAccuracy))));
    const note = cleanString(req.body?.note, 140);

    if (!VALID_GAMES.includes(gameId)) {
      res.status(400).json({ error: 'Invalid game identifier.' });
      return;
    }

    if (!Number.isFinite(score) || score < 0 || score > 10000000) {
      res.status(400).json({ error: 'Score must be a valid non-negative integer.' });
      return;
    }

    const db = readDb();
    const record: ScoreRecord = {
      id: `scr_${crypto.randomBytes(6).toString('hex')}`,
      userId: user.id,
      playerName: user.name,
      playerUsername: user.username,
      playerAvatar: user.avatarUrl,
      gameId,
      score: Math.round(score),
      durationSec,
      accuracy,
      levelOrWave,
      note,
      createdAt: new Date().toISOString(),
    };

    db.scores.unshift(record);
    writeDb(db);
    res.status(201).json({ score: record });
  });

  // Update run note for own score
  app.patch('/api/scores/:id', requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.currentUser!;
    const scoreId = cleanString(req.params.id, 64);
    const note = cleanString(req.body?.note, 140);

    const db = readDb();
    const record = db.scores.find((s) => s.id === scoreId);
    if (!record) {
      res.status(404).json({ error: 'Score record not found.' });
      return;
    }
    if (record.userId !== user.id) {
      res.status(403).json({ error: 'You can only edit your own score records.' });
      return;
    }

    record.note = note;
    writeDb(db);
    res.json({ score: record });
  });

  // Delete a specific own score record
  app.delete('/api/scores/:id', requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.currentUser!;
    const scoreId = cleanString(req.params.id, 64);

    const db = readDb();
    const record = db.scores.find((s) => s.id === scoreId);
    if (!record) {
      res.status(404).json({ error: 'Score record not found.' });
      return;
    }
    if (record.userId !== user.id) {
      res.status(403).json({ error: 'You can only delete your own score records.' });
      return;
    }

    db.scores = db.scores.filter((s) => s.id !== scoreId);
    writeDb(db);
    res.json({ ok: true });
  });

  // Reset all personal scores for a game (or 'all')
  app.delete('/api/scores/reset/:gameId', requireAuth, (req: AuthedRequest, res: Response) => {
    const user = req.currentUser!;
    const gameId = cleanString(req.params.gameId, 32);

    const db = readDb();
    if (gameId === 'all') {
      db.scores = db.scores.filter((s) => s.userId !== user.id);
    } else if (VALID_GAMES.includes(gameId as GameId)) {
      db.scores = db.scores.filter((s) => !(s.userId === user.id && s.gameId === gameId));
    } else {
      res.status(400).json({ error: 'Invalid game target.' });
      return;
    }

    writeDb(db);
    res.json({ ok: true });
  });

  // Vite integration in dev vs static dist in production
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Kinetic Arcade server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
