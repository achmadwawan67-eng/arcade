import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Pause, Play, RotateCcw, Shield, Zap } from 'lucide-react';
import type { GameResultPayload } from '../types/arcade';
import { arcadeAudio } from '../utils/sound';

type GamePhase = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'GAME_OVER';

interface StarVanguardGameProps {
  onGameComplete: (result: GameResultPayload) => void;
  onExit: () => void;
}

interface Bullet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  fromEnemy: boolean;
  active: boolean;
}

interface Enemy {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  hp: number;
  maxHp: number;
  kind: 'scout' | 'cruiser' | 'asteroid';
  shootTimer: number;
  telegraph: number;
  hitFlash: number;
  rot: number;
  rotSpeed: number;
}

interface Pickup {
  x: number;
  y: number;
  vy: number;
  kind: 'shield' | 'rapid';
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

interface Star {
  x: number;
  y: number;
  speed: number;
  size: number;
  alpha: number;
}

const CANVAS_W = 860;
const CANVAS_H = 560;

export const StarVanguardGame: React.FC<StarVanguardGameProps> = ({
  onGameComplete,
  onExit,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [phase, setPhase] = useState<GamePhase>('TITLE_MENU');
  const phaseRef = useRef<GamePhase>('TITLE_MENU');

  const [hud, setHud] = useState({
    score: 0,
    wave: 1,
    hp: 3,
    combo: 1,
    rapidSec: 0,
    accuracy: 100,
  });

  const resultSentRef = useRef(false);

  const setGamePhase = useCallback((next: GamePhase) => {
    phaseRef.current = next;
    setPhase(next);
  }, []);

  // Mutable simulation state isolated from React renders
  const simRef = useRef({
    player: {
      x: CANVAS_W / 2,
      y: CANVAS_H - 72,
      vx: 0,
      vy: 0,
      radius: 17,
      hp: 3,
      invuln: 0,
      fireCooldown: 0,
      rapidTimer: 0,
      hitFlash: 0,
    },
    heldKeys: new Set<string>(),
    justPressed: new Set<string>(),
    pointerFire: false,
    bullets: [] as Bullet[],
    enemies: [] as Enemy[],
    pickups: [] as Pickup[],
    particles: [] as Particle[],
    stars: [] as Star[],
    score: 0,
    wave: 1,
    waveKills: 0,
    waveTarget: 10,
    spawnTimer: 0.6,
    combo: 1,
    comboTimer: 0,
    shotsFired: 0,
    shotsHit: 0,
    elapsedSec: 0,
    hitstopTimer: 0,
    shakeTime: 0,
    shakeMag: 0,
    hudSyncTimer: 0,
  });

  const initStars = useCallback(() => {
    const stars: Star[] = [];
    for (let i = 0; i < 85; i++) {
      stars.push({
        x: Math.random() * CANVAS_W,
        y: Math.random() * CANVAS_H,
        speed: 20 + Math.random() * 75,
        size: Math.random() < 0.2 ? 2 : 1.2,
        alpha: 0.25 + Math.random() * 0.65,
      });
    }
    simRef.current.stars = stars;
  }, []);

  const resetSimulation = useCallback(() => {
    const s = simRef.current;
    s.player = {
      x: CANVAS_W / 2,
      y: CANVAS_H - 72,
      vx: 0,
      vy: 0,
      radius: 17,
      hp: 3,
      invuln: 1.2,
      fireCooldown: 0,
      rapidTimer: 0,
      hitFlash: 0,
    };
    s.bullets = [];
    s.enemies = [];
    s.pickups = [];
    s.particles = [];
    s.score = 0;
    s.wave = 1;
    s.waveKills = 0;
    s.waveTarget = 10;
    s.spawnTimer = 0.4;
    s.combo = 1;
    s.comboTimer = 0;
    s.shotsFired = 0;
    s.shotsHit = 0;
    s.elapsedSec = 0;
    s.hitstopTimer = 0;
    s.shakeTime = 0;
    s.shakeMag = 0;
    s.hudSyncTimer = 0;
    resultSentRef.current = false;
    setHud({ score: 0, wave: 1, hp: 3, combo: 1, rapidSec: 0, accuracy: 100 });
  }, []);

  const startGame = useCallback(() => {
    arcadeAudio.playClick();
    resetSimulation();
    setGamePhase('PLAYING');
  }, [resetSimulation, setGamePhase]);

  const togglePause = useCallback(() => {
    if (phaseRef.current === 'PLAYING') {
      arcadeAudio.playClick();
      setGamePhase('PAUSED');
    } else if (phaseRef.current === 'PAUSED') {
      arcadeAudio.playClick();
      setGamePhase('PLAYING');
    }
  }, [setGamePhase]);

  useEffect(() => {
    initStars();
  }, [initStars]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const code = e.code;
      if (
        ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code) &&
        phaseRef.current === 'PLAYING'
      ) {
        e.preventDefault();
      }
      if (code === 'Escape') {
        e.preventDefault();
        if (phaseRef.current === 'PLAYING' || phaseRef.current === 'PAUSED') {
          togglePause();
        }
        return;
      }
      if ((code === 'Enter' || code === 'Space') && phaseRef.current === 'TITLE_MENU') {
        e.preventDefault();
        startGame();
        return;
      }
      if (!simRef.current.heldKeys.has(code)) {
        simRef.current.justPressed.add(code);
      }
      simRef.current.heldKeys.add(code);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      simRef.current.heldKeys.delete(e.code);
    };

    const onBlur = () => {
      simRef.current.heldKeys.clear();
      simRef.current.pointerFire = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [startGame, togglePause]);

  // Main 60fps simulation & render loop
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();

    const spawnParticles = (x: number, y: number, color: string, count: number, speedScale = 1) => {
      const s = simRef.current;
      for (let i = 0; i < count; i++) {
        if (s.particles.length > 260) s.particles.shift();
        const angle = Math.random() * Math.PI * 2;
        const speed = (45 + Math.random() * 170) * speedScale;
        s.particles.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0.25 + Math.random() * 0.35,
          maxLife: 0.6,
          size: 1.5 + Math.random() * 2.8,
          color,
        });
      }
    };

    const spawnEnemy = () => {
      const s = simRef.current;
      const roll = Math.random();
      const waveFactor = 1 + (s.wave - 1) * 0.14;
      if (roll < 0.48) {
        // Asteroid
        const radius = 16 + Math.random() * 12;
        s.enemies.push({
          x: 40 + Math.random() * (CANVAS_W - 80),
          y: -radius - 10,
          vx: (Math.random() - 0.5) * 65,
          vy: (95 + Math.random() * 65) * waveFactor,
          radius,
          hp: radius > 23 ? 3 : 2,
          maxHp: radius > 23 ? 3 : 2,
          kind: 'asteroid',
          shootTimer: 99,
          telegraph: 0,
          hitFlash: 0,
          rot: Math.random() * Math.PI * 2,
          rotSpeed: (Math.random() - 0.5) * 2.4,
        });
      } else if (roll < 0.82) {
        // Scout Drone
        s.enemies.push({
          x: 50 + Math.random() * (CANVAS_W - 100),
          y: -24,
          vx: (Math.random() - 0.5) * 110,
          vy: (125 + Math.random() * 45) * waveFactor,
          radius: 16,
          hp: 2,
          maxHp: 2,
          kind: 'scout',
          shootTimer: 1.4 + Math.random() * 1.2,
          telegraph: 0,
          hitFlash: 0,
          rot: 0,
          rotSpeed: 0,
        });
      } else {
        // Heavy Cruiser with telegraphed burst
        const hp = 5 + Math.floor(s.wave / 2);
        s.enemies.push({
          x: 70 + Math.random() * (CANVAS_W - 140),
          y: -32,
          vx: (Math.random() < 0.5 ? -1 : 1) * 52,
          vy: 58 * Math.min(1.8, waveFactor),
          radius: 25,
          hp,
          maxHp: hp,
          kind: 'cruiser',
          shootTimer: 1.7,
          telegraph: 0,
          hitFlash: 0,
          rot: 0,
          rotSpeed: 0,
        });
      }
    };

    const stepSimulation = (dt: number) => {
      const s = simRef.current;

      // Ambient stars always move gently
      for (const star of s.stars) {
        star.y += star.speed * (phaseRef.current === 'PLAYING' ? 1 : 0.35) * dt;
        if (star.y > CANVAS_H) {
          star.y = -2;
          star.x = Math.random() * CANVAS_W;
        }
      }

      if (phaseRef.current !== 'PLAYING') return;

      if (s.hitstopTimer > 0) {
        s.hitstopTimer = Math.max(0, s.hitstopTimer - dt);
        return;
      }

      s.elapsedSec += dt;
      if (s.shakeTime > 0) {
        s.shakeTime = Math.max(0, s.shakeTime - dt);
      }

      // Combo decay
      if (s.combo > 1) {
        s.comboTimer -= dt;
        if (s.comboTimer <= 0) {
          s.combo = 1;
        }
      }

      // Player movement
      const p = s.player;
      let moveX = 0;
      let moveY = 0;
      if (s.heldKeys.has('ArrowLeft') || s.heldKeys.has('KeyA')) moveX -= 1;
      if (s.heldKeys.has('ArrowRight') || s.heldKeys.has('KeyD')) moveX += 1;
      if (s.heldKeys.has('ArrowUp') || s.heldKeys.has('KeyW')) moveY -= 1;
      if (s.heldKeys.has('ArrowDown') || s.heldKeys.has('KeyS')) moveY += 1;

      if (moveX !== 0 && moveY !== 0) {
        const inv = 1 / Math.SQRT2;
        moveX *= inv;
        moveY *= inv;
      }

      const speed = 350;
      p.vx = moveX * speed;
      p.vy = moveY * speed;
      p.x = Math.max(24, Math.min(CANVAS_W - 24, p.x + p.vx * dt));
      p.y = Math.max(48, Math.min(CANVAS_H - 26, p.y + p.vy * dt));

      if (p.invuln > 0) p.invuln = Math.max(0, p.invuln - dt);
      if (p.hitFlash > 0) p.hitFlash = Math.max(0, p.hitFlash - dt);
      if (p.rapidTimer > 0) p.rapidTimer = Math.max(0, p.rapidTimer - dt);
      if (p.fireCooldown > 0) p.fireCooldown = Math.max(0, p.fireCooldown - dt);

      const wantsFire =
        s.heldKeys.has('Space') ||
        s.justPressed.has('Space') ||
        s.pointerFire;
      s.justPressed.clear();

      if (wantsFire && p.fireCooldown <= 0) {
        const isRapid = p.rapidTimer > 0;
        p.fireCooldown = isRapid ? 0.095 : 0.16;
        arcadeAudio.playShoot();

        if (isRapid) {
          s.bullets.push(
            { x: p.x - 10, y: p.y - 16, vx: -25, vy: -580, fromEnemy: false, active: true },
            { x: p.x + 10, y: p.y - 16, vx: 25, vy: -580, fromEnemy: false, active: true }
          );
          s.shotsFired += 2;
        } else {
          s.bullets.push({
            x: p.x,
            y: p.y - 18,
            vx: 0,
            vy: -560,
            fromEnemy: false,
            active: true,
          });
          s.shotsFired += 1;
        }
      }

      // Enemy spawning
      s.spawnTimer -= dt;
      if (s.spawnTimer <= 0) {
        spawnEnemy();
        const minInterval = Math.max(0.32, 0.95 - s.wave * 0.075);
        s.spawnTimer = minInterval + Math.random() * 0.35;
      }

      // Update bullets
      for (const b of s.bullets) {
        if (!b.active) continue;
        b.x += b.vx * dt;
        b.y += b.vy * dt;
        if (b.y < -20 || b.y > CANVAS_H + 20 || b.x < -20 || b.x > CANVAS_W + 20) {
          b.active = false;
        }
      }

      // Update enemies
      for (let i = s.enemies.length - 1; i >= 0; i--) {
        const en = s.enemies[i];
        en.x += en.vx * dt;
        en.y += en.vy * dt;
        en.rot += en.rotSpeed * dt;
        if (en.hitFlash > 0) en.hitFlash = Math.max(0, en.hitFlash - dt);

        if (en.x < en.radius + 10 || en.x > CANVAS_W - en.radius - 10) {
          en.vx *= -1;
          en.x = Math.max(en.radius + 10, Math.min(CANVAS_W - en.radius - 10, en.x));
        }

        // Enemy firing with windup telegraph
        if (en.kind !== 'asteroid') {
          en.shootTimer -= dt;
          if (en.shootTimer <= 0.35 && en.shootTimer > 0) {
            en.telegraph = 1 - en.shootTimer / 0.35;
          } else {
            en.telegraph = 0;
          }
          if (en.shootTimer <= 0 && en.y > 20 && en.y < CANVAS_H - 140) {
            if (en.kind === 'scout') {
              const dx = p.x - en.x;
              const dy = p.y - en.y;
              const len = Math.hypot(dx, dy) || 1;
              s.bullets.push({
                x: en.x,
                y: en.y + en.radius,
                vx: (dx / len) * 240,
                vy: (dy / len) * 240,
                fromEnemy: true,
                active: true,
              });
              en.shootTimer = Math.max(1.2, 2.3 - s.wave * 0.08);
            } else if (en.kind === 'cruiser') {
              // 3-way spread
              for (const angleOffset of [-0.28, 0, 0.28]) {
                const baseAngle = Math.PI / 2 + angleOffset;
                s.bullets.push({
                  x: en.x,
                  y: en.y + en.radius,
                  vx: Math.cos(baseAngle) * 220,
                  vy: Math.sin(baseAngle) * 220,
                  fromEnemy: true,
                  active: true,
                });
              }
              en.shootTimer = Math.max(1.4, 2.5 - s.wave * 0.07);
            }
          }
        }

        if (en.y > CANVAS_H + 50) {
          s.enemies.splice(i, 1);
          continue;
        }

        // Bullet vs enemy collisions
        let destroyed = false;
        for (const b of s.bullets) {
          if (!b.active || b.fromEnemy) continue;
          const dist = Math.hypot(b.x - en.x, b.y - en.y);
          if (dist < en.radius + 5) {
            b.active = false;
            en.hp -= 1;
            en.hitFlash = 0.09;
            s.shotsHit += 1;
            spawnParticles(b.x, b.y, '#93C5FD', 4, 0.6);

            if (en.hp <= 0) {
              destroyed = true;
              const basePts = en.kind === 'cruiser' ? 320 : en.kind === 'scout' ? 160 : 110;
              s.score += basePts * s.combo;
              s.combo = Math.min(8, s.combo + 1);
              s.comboTimer = 3.2;
              s.waveKills += 1;

              if (en.kind === 'cruiser') {
                s.hitstopTimer = 0.045;
                s.shakeTime = 0.22;
                s.shakeMag = 6;
                arcadeAudio.playExplosion();
                spawnParticles(en.x, en.y, '#F59E0B', 22, 1.3);
              } else {
                s.shakeTime = 0.1;
                s.shakeMag = 2.5;
                arcadeAudio.playHit();
                spawnParticles(
                  en.x,
                  en.y,
                  en.kind === 'asteroid' ? '#FB923C' : '#60A5FA',
                  12,
                  0.95
                );
              }

              // Chance to drop pickup
              if (Math.random() < (en.kind === 'cruiser' ? 0.55 : 0.12)) {
                s.pickups.push({
                  x: en.x,
                  y: en.y,
                  vy: 95,
                  kind: Math.random() < 0.45 ? 'shield' : 'rapid',
                });
              }

              if (s.waveKills >= s.waveTarget) {
                s.wave += 1;
                s.waveKills = 0;
                s.waveTarget = Math.round(10 + s.wave * 3);
                arcadeAudio.playVictory();
              }

              s.enemies.splice(i, 1);
              break;
            }
          }
        }

        if (destroyed) continue;

        // Player vs enemy collision
        if (p.invuln <= 0 && Math.hypot(p.x - en.x, p.y - en.y) < p.radius + en.radius - 4) {
          p.hp -= 1;
          p.invuln = 1.6;
          p.hitFlash = 0.25;
          s.combo = 1;
          s.hitstopTimer = 0.055;
          s.shakeTime = 0.3;
          s.shakeMag = 9;
          arcadeAudio.playExplosion();
          spawnParticles(p.x, p.y, '#EF4444', 20, 1.2);
          s.enemies.splice(i, 1);

          if (p.hp <= 0) {
            triggerGameOver();
            return;
          }
        }
      }

      // Enemy bullets vs player
      for (const b of s.bullets) {
        if (!b.active || !b.fromEnemy) continue;
        if (p.invuln <= 0 && Math.hypot(b.x - p.x, b.y - p.y) < p.radius + 4) {
          b.active = false;
          p.hp -= 1;
          p.invuln = 1.5;
          p.hitFlash = 0.25;
          s.combo = 1;
          s.hitstopTimer = 0.05;
          s.shakeTime = 0.26;
          s.shakeMag = 8;
          arcadeAudio.playExplosion();
          spawnParticles(p.x, p.y, '#EF4444', 18, 1.1);
          if (p.hp <= 0) {
            triggerGameOver();
            return;
          }
        }
      }

      s.bullets = s.bullets.filter((b) => b.active);

      // Update pickups
      for (let i = s.pickups.length - 1; i >= 0; i--) {
        const pk = s.pickups[i];
        pk.y += pk.vy * dt;
        if (pk.y > CANVAS_H + 24) {
          s.pickups.splice(i, 1);
          continue;
        }
        if (Math.hypot(pk.x - p.x, pk.y - p.y) < p.radius + 15) {
          arcadeAudio.playPickup();
          if (pk.kind === 'shield') {
            p.hp = Math.min(4, p.hp + 1);
          } else {
            p.rapidTimer = 8;
          }
          s.score += 150;
          spawnParticles(pk.x, pk.y, pk.kind === 'shield' ? '#34D399' : '#FBBF24', 10, 0.8);
          s.pickups.splice(i, 1);
        }
      }

      // Update particles
      for (let i = s.particles.length - 1; i >= 0; i--) {
        const pt = s.particles[i];
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vx *= 0.96;
        pt.vy *= 0.96;
        pt.life -= dt;
        if (pt.life <= 0) {
          s.particles.splice(i, 1);
        }
      }

      // Throttled HUD sync
      s.hudSyncTimer += dt;
      if (s.hudSyncTimer >= 0.08) {
        s.hudSyncTimer = 0;
        const acc =
          s.shotsFired > 0 ? Math.min(100, Math.round((s.shotsHit / s.shotsFired) * 100)) : 100;
        setHud({
          score: s.score,
          wave: s.wave,
          hp: p.hp,
          combo: s.combo,
          rapidSec: Math.ceil(p.rapidTimer),
          accuracy: acc,
        });
      }
    };

    const triggerGameOver = () => {
      const s = simRef.current;
      const acc =
        s.shotsFired > 0 ? Math.min(100, Math.round((s.shotsHit / s.shotsFired) * 100)) : 100;
      setHud({
        score: s.score,
        wave: s.wave,
        hp: 0,
        combo: 1,
        rapidSec: 0,
        accuracy: acc,
      });
      arcadeAudio.playGameOver();
      setGamePhase('GAME_OVER');
      if (!resultSentRef.current) {
        resultSentRef.current = true;
        onGameComplete({
          gameId: 'star-vanguard',
          score: s.score,
          durationSec: Math.max(1, Math.round(s.elapsedSec)),
          accuracy: acc,
          levelOrWave: s.wave,
          note: `Reached Wave ${s.wave}`,
        });
      }
    };

    const render = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      const s = simRef.current;

      ctx.save();
      ctx.fillStyle = '#070B12';
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

      // Camera shake
      if (s.shakeTime > 0) {
        const mag = s.shakeMag * (s.shakeTime / 0.25);
        ctx.translate((Math.random() - 0.5) * mag * 2, (Math.random() - 0.5) * mag * 2);
      }

      // Starfield
      for (const star of s.stars) {
        ctx.fillStyle = `rgba(226, 232, 240, ${star.alpha})`;
        ctx.fillRect(star.x, star.y, star.size, star.size);
      }

      // Pickups
      for (const pk of s.pickups) {
        ctx.save();
        ctx.translate(pk.x, pk.y);
        ctx.fillStyle = pk.kind === 'shield' ? '#065F46' : '#78350F';
        ctx.strokeStyle = pk.kind === 'shield' ? '#34D399' : '#FBBF24';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 13, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = 'bold 12px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(pk.kind === 'shield' ? '+' : 'R', 0, 1);
        ctx.restore();
      }

      // Bullets
      for (const b of s.bullets) {
        ctx.fillStyle = b.fromEnemy ? '#F87171' : '#60A5FA';
        ctx.beginPath();
        if (b.fromEnemy) {
          ctx.arc(b.x, b.y, 4.2, 0, Math.PI * 2);
        } else {
          ctx.roundRect(b.x - 2, b.y - 8, 4, 15, 2);
        }
        ctx.fill();
      }

      // Enemies
      for (const en of s.enemies) {
        ctx.save();
        ctx.translate(en.x, en.y);
        if (en.kind === 'asteroid') {
          ctx.rotate(en.rot);
          ctx.fillStyle = en.hitFlash > 0 ? '#FFFFFF' : '#475569';
          ctx.strokeStyle = '#94A3B8';
          ctx.lineWidth = 2;
          ctx.beginPath();
          const pts = 7;
          for (let k = 0; k < pts; k++) {
            const ang = (k / pts) * Math.PI * 2;
            const r = en.radius * (k % 2 === 0 ? 1 : 0.78);
            const px = Math.cos(ang) * r;
            const py = Math.sin(ang) * r;
            if (k === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else if (en.kind === 'scout') {
          ctx.fillStyle = en.hitFlash > 0 ? '#FFFFFF' : '#1E3A8A';
          ctx.strokeStyle = en.telegraph > 0 ? '#FBBF24' : '#60A5FA';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(0, en.radius);
          ctx.lineTo(-en.radius, -en.radius * 0.8);
          ctx.lineTo(0, -en.radius * 0.35);
          ctx.lineTo(en.radius, -en.radius * 0.8);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else {
          // Heavy Cruiser
          ctx.fillStyle = en.hitFlash > 0 ? '#FFFFFF' : '#7C2D12';
          ctx.strokeStyle = en.telegraph > 0 ? '#FDE047' : '#FB923C';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(0, en.radius);
          ctx.lineTo(-en.radius, -4);
          ctx.lineTo(-en.radius * 0.65, -en.radius);
          ctx.lineTo(en.radius * 0.65, -en.radius);
          ctx.lineTo(en.radius, -4);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          if (en.telegraph > 0) {
            ctx.fillStyle = `rgba(251, 191, 36, ${0.35 + en.telegraph * 0.55})`;
            ctx.beginPath();
            ctx.arc(0, en.radius + 4, 4 + en.telegraph * 5, 0, Math.PI * 2);
            ctx.fill();
          }

          // Cruiser HP bar
          const bw = 38;
          ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
          ctx.fillRect(-bw / 2, -en.radius - 10, bw, 4);
          ctx.fillStyle = '#F59E0B';
          ctx.fillRect(-bw / 2, -en.radius - 10, bw * (en.hp / en.maxHp), 4);
        }
        ctx.restore();
      }

      // Player ship
      const p = s.player;
      if (phaseRef.current !== 'GAME_OVER') {
        const blinkSkip = p.invuln > 0 && Math.floor(p.invuln * 14) % 2 === 0;
        if (!blinkSkip) {
          ctx.save();
          ctx.translate(p.x, p.y);
          // Thruster flame
          ctx.fillStyle = p.rapidTimer > 0 ? '#FBBF24' : '#38BDF8';
          ctx.beginPath();
          ctx.moveTo(-6, 15);
          ctx.lineTo(6, 15);
          ctx.lineTo(0, 24 + Math.random() * 8);
          ctx.closePath();
          ctx.fill();

          // Hull
          ctx.fillStyle = p.hitFlash > 0 ? '#FCA5A5' : '#E2E8F0';
          ctx.strokeStyle = p.rapidTimer > 0 ? '#F59E0B' : '#3B82F6';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(0, -20);
          ctx.lineTo(17, 14);
          ctx.lineTo(6, 10);
          ctx.lineTo(0, 15);
          ctx.lineTo(-6, 10);
          ctx.lineTo(-17, 14);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();

          // Cockpit
          ctx.fillStyle = '#1D4ED8';
          ctx.beginPath();
          ctx.ellipse(0, -2, 4, 7, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      }

      // Particles
      for (const pt of s.particles) {
        const alpha = Math.max(0, pt.life / pt.maxLife);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = pt.color;
        ctx.fillRect(pt.x - pt.size / 2, pt.y - pt.size / 2, pt.size, pt.size);
      }
      ctx.globalAlpha = 1;
      ctx.restore();
    };

    const tick = (now: number) => {
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.min(rawDt, 0.05);
      stepSimulation(dt);
      render();
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [onGameComplete, setGamePhase]);

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (phaseRef.current !== 'PLAYING' || !simRef.current.pointerFire) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * CANVAS_W;
    const ny = ((e.clientY - rect.top) / rect.height) * CANVAS_H;
    simRef.current.player.x = Math.max(24, Math.min(CANVAS_W - 24, nx));
    simRef.current.player.y = Math.max(48, Math.min(CANVAS_H - 26, ny));
  };

  return (
    <div className="relative w-full h-full flex items-center justify-center bg-[#05080E] select-none overflow-hidden">
      <div className="relative w-full max-w-[920px] aspect-[860/560] border border-slate-800 rounded-xl overflow-hidden bg-[#070B12] shadow-2xl">
        <canvas
          ref={canvasRef}
          width={CANVAS_W}
          height={CANVAS_H}
          onPointerDown={(e) => {
            if (phaseRef.current === 'PLAYING') {
              simRef.current.pointerFire = true;
              handleCanvasPointerMove(e);
            }
          }}
          onPointerMove={handleCanvasPointerMove}
          onPointerUp={() => {
            simRef.current.pointerFire = false;
          }}
          onPointerLeave={() => {
            simRef.current.pointerFire = false;
          }}
          className="w-full h-full block touch-none cursor-crosshair"
        />

        {/* World-matched, low-occlusion perimeter HUD (pointer-events: none) */}
        {phase === 'PLAYING' && (
          <div className="pointer-events-none absolute inset-x-0 top-0 p-3.5 flex items-center justify-between text-xs font-mono tabular-nums">
            <div className="flex items-center gap-4 bg-[#070B12]/75 px-3 py-1.5 rounded-lg border border-slate-800/80">
              <span className="text-slate-300">
                SCORE <strong className="text-white ml-1">{hud.score.toLocaleString()}</strong>
              </span>
              <span className="text-slate-600">/</span>
              <span className="text-slate-300">
                WAVE <strong className="text-blue-400 ml-1">{hud.wave}</strong>
              </span>
              {hud.combo > 1 && (
                <>
                  <span className="text-slate-600">/</span>
                  <span className="text-amber-400 font-semibold">{hud.combo}x COMBO</span>
                </>
              )}
            </div>

            <div className="flex items-center gap-3 bg-[#070B12]/75 px-3 py-1.5 rounded-lg border border-slate-800/80">
              {hud.rapidSec > 0 && (
                <span className="flex items-center gap-1 text-amber-400">
                  <Zap className="w-3.5 h-3.5" />
                  {hud.rapidSec}s
                </span>
              )}
              <span className="flex items-center gap-1.5 text-emerald-400">
                <Shield className="w-3.5 h-3.5" />
                HULL {hud.hp}
              </span>
            </div>
          </div>
        )}

        {/* Interactive Pause trigger in corner during play */}
        {phase === 'PLAYING' && (
          <button
            type="button"
            onClick={togglePause}
            aria-label="Pause game"
            className="absolute bottom-3 right-3 px-2.5 py-1.5 rounded-lg bg-slate-900/85 border border-slate-700/80 text-slate-200 hover:text-white text-xs flex items-center gap-1.5 cursor-pointer"
          >
            <Pause className="w-3.5 h-3.5" />
            Pause
          </button>
        )}

        {/* TITLE_MENU */}
        {phase === 'TITLE_MENU' && (
          <div className="absolute inset-0 bg-[#070B12]/80 flex flex-col items-center justify-center p-6 text-center">
            <svg viewBox="0 0 64 64" className="w-14 h-14 text-blue-500 mb-3" fill="none">
              <path
                d="M32 8L54 48L39 42L32 50L25 42L10 48L32 8Z"
                stroke="currentColor"
                strokeWidth="2.5"
                strokeLinejoin="round"
              />
              <circle cx="32" cy="28" r="4" fill="currentColor" />
            </svg>
            <h2 className="font-display text-3xl sm:text-4xl font-bold text-white tracking-tight">
              Star Vanguard
            </h2>
            <p className="mt-2 max-w-md text-sm text-slate-300">
              Destroy incoming meteor clusters and telegraphed cruiser squadrons. Collect shield
              and rapid-fire cores to climb waves.
            </p>
            <div className="mt-6 flex items-center gap-3">
              <button
                type="button"
                onClick={startGame}
                className="px-6 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold flex items-center gap-2 cursor-pointer transition-colors"
              >
                <Play className="w-4 h-4" />
                Start Game
              </button>
            </div>
            <p className="mt-5 text-xs font-mono text-slate-400">
              WASD / Arrows Move · Space or Drag Fire · Esc Pause
            </p>
          </div>
        )}

        {/* PAUSED */}
        {phase === 'PAUSED' && (
          <div className="absolute inset-0 bg-[#070B12]/85 flex flex-col items-center justify-center p-6 text-center">
            <h3 className="font-display text-2xl font-bold text-white">Game Paused</h3>
            <p className="mt-1 text-sm text-slate-400 font-mono tabular-nums">
              Current Score: {hud.score.toLocaleString()} · Wave {hud.wave}
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={togglePause}
                className="px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold cursor-pointer"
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
                Exit to Hub
              </button>
            </div>
          </div>
        )}

        {/* GAME_OVER */}
        {phase === 'GAME_OVER' && (
          <div className="absolute inset-0 bg-[#070B12]/90 flex flex-col items-center justify-center p-6 text-center">
            <span className="text-xs font-mono text-amber-400">MISSION COMPLETE</span>
            <h3 className="mt-1 font-display text-3xl font-bold text-white tabular-nums">
              {hud.score.toLocaleString()} pts
            </h3>
            <div className="mt-3 flex items-center gap-4 text-xs font-mono text-slate-300 tabular-nums">
              <span>Wave {hud.wave}</span>
              <span aria-hidden="true">·</span>
              <span>Accuracy {hud.accuracy}%</span>
            </div>
            <div className="mt-6 flex items-center gap-3">
              <button
                type="button"
                onClick={startGame}
                className="px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold flex items-center gap-2 cursor-pointer"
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
    </div>
  );
};
