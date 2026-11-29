// Ember Clash — combat: hit resolution, projectiles, rounds and the timer.
// The match owns both fighters, the round state, hitstop, shake, particles
// and floating damage numbers. The game loop calls step() once a frame.
import { ROUND_TIME, ROUNDS_TO_WIN, HITSTOP, CHIP, METER_GAIN, METER_MAX, FLOOR_Y } from './config.js';
import { clamp, rand } from './random.js';

export class Match {
  constructor(a, b, rng, sounds) {
    this.a = a; // left fighter
    this.b = b; // right fighter
    this.rng = rng;
    this.sounds = sounds;
    this.phase = 'intro'; // intro | fight | roundEnd | matchEnd
    this.phaseT = 0;
    this.timer = ROUND_TIME;
    this.timerAcc = 0;
    this.round = 1;
    this.hitstop = 0;
    this.shake = 0;
    this.particles = [];
    this.texts = [];
    this.projectiles = [];
    this.announce = 'ROUND 1';
    this.winner = null;
    this.banner = null;
  }

  resetRound() {
    this.a.reset(430);
    this.b.reset(850);
    this.a.health = this.a.def.health;
    this.b.health = this.b.def.health;
    this.timer = ROUND_TIME;
    this.timerAcc = 0;
    this.phase = 'intro';
    this.phaseT = 0;
    this.announce = `ROUND ${this.round}`;
    this.projectiles = [];
    this.particles = [];
    this.texts = [];
    this.hitstop = 0;
    this.shake = 0;
  }

  startMatch() {
    this.a.roundsWon = 0;
    this.b.roundsWon = 0;
    this.round = 1;
    this.winner = null;
    this.resetRound();
  }

  get over() { return this.phase === 'matchEnd'; }

  // One frame. `inputs` is [p1input, p2input] in the fighter.update shape.
  step(inputs) {
    this.phaseT++;
    this.updateFx();
    if (this.hitstop > 0) { this.hitstop--; return; }

    if (this.phase === 'intro') {
      if (this.phaseT === 1) this.sounds.bell();
      if (this.phaseT > 70) { this.phase = 'fight'; this.phaseT = 0; this.announce = 'FIGHT!'; }
      return;
    }
    if (this.phase === 'roundEnd' || this.phase === 'matchEnd') {
      if (this.phaseT > 150) {
        if (this.phase === 'matchEnd') return;
        if (this.a.roundsWon >= ROUNDS_TO_WIN || this.b.roundsWon >= ROUNDS_TO_WIN) {
          this.phase = 'matchEnd';
          this.phaseT = 0;
          this.winner = this.a.roundsWon > this.b.roundsWon ? this.a : this.b;
          this.winner.state = 'win';
        } else {
          this.round++;
          this.resetRound();
        }
      }
      this.a.update({ left: false, right: false, jump: false, block: false, light: false, heavy: false, special: false }, this.b);
      this.b.update({ left: false, right: false, jump: false, block: false, light: false, heavy: false, special: false }, this.a);
      return;
    }

    // Fight phase: timer, fighters, hits.
    this.timerAcc++;
    if (this.timerAcc >= 60) { this.timerAcc = 0; this.timer--; }
    if (this.timer <= 0) { this.endRoundByTime(); return; }

    this.a.update(inputs[0], this.b);
    this.b.update(inputs[1], this.a);
    this.keepApart();
    this.maybeSpawnSpecial(this.a);
    this.maybeSpawnSpecial(this.b);
    this.resolveHits(this.a, this.b);
    this.resolveHits(this.b, this.a);
    this.updateProjectiles();
    if (this.a.health <= 0 || this.b.health <= 0) this.endRoundByKo();
  }

  keepApart() {
    const minGap = (this.a.width + this.b.width) / 2 - 8;
    const gap = this.b.x - this.a.x;
    if (Math.abs(gap) < minGap) {
      const push = (minGap - Math.abs(gap)) / 2;
      const dir = gap >= 0 ? 1 : -1;
      this.a.x = clamp(this.a.x - push * dir, 70, 1210);
      this.b.x = clamp(this.b.x + push * dir, 70, 1210);
    }
  }

  // A special throws its projectile the moment the attack goes active.
  maybeSpawnSpecial(f) {
    if (f.attack && f.attack.kind === 'special' && f.attack.phase === 'active' && !f.attack.projectileSpawned) {
      f.attack.projectileSpawned = true;
      this.spawnSpecial(f);
    }
  }

  // Does `atk`'s active attack hit `def`?
  resolveHits(atk, def) {
    if (atk.attackHasHit || !atk.attack || atk.attack.phase !== 'active') return;
    const box = atk.attackBox();
    if (!box) return;
    const overlap = box.x < def.hurtRight && box.x + box.w > def.hurtLeft
      && box.y < def.y && box.y + box.h > def.topY;
    if (!overlap) return;
    atk.attackHasHit = true;
    const move = atk.def.moves[atk.attack.kind];
    const blocked = def.blocking && def.onGround && def.facing === -atk.facing;
    const fromLeft = atk.x < def.x;
    if (blocked) {
      const dmg = Math.max(1, Math.round(move.damage * CHIP));
      def.health = Math.max(0, def.health - dmg);
      def.stun('blockstun', move.blockstun);
      def.takeHit({ knockback: move.knockback * 0.4 }, fromLeft);
      this.hitstop = HITSTOP.blocked;
      this.sounds.block();
      this.spawnSparks((box.x + box.w / 2 + def.x) / 2, box.y + box.h / 2, 6, '#9fd8ff', 2);
      this.addText(def.x, def.topY - 14, 'BLOCK', '#9fd8ff');
    } else {
      def.health = Math.max(0, def.health - move.damage);
      def.stun('hitstun', move.hitstun);
      def.takeHit(move, fromLeft);
      this.hitstop = HITSTOP[atk.attack.kind] ?? HITSTOP.light;
      this.shake = atk.attack.kind === 'light' ? 3 : 7;
      if (atk.attack.kind === 'light') this.sounds.punch(); else this.sounds.heavy();
      atk.meter = clamp(atk.meter + move.meter * METER_GAIN, 0, METER_MAX);
      def.meter = clamp(def.meter + move.damage * METER_GAIN * 0.5, 0, METER_MAX);
      this.spawnSparks(box.x + (atk.facing === 1 ? box.w : 0), box.y + box.h / 2, atk.attack.kind === 'heavy' ? 14 : 9, '#ffd23d', atk.attack.kind === 'heavy' ? 4 : 3);
      this.addText(def.x, def.topY - 14, `${move.damage}`, '#ffffff');
    }
  }

  // A special is a projectile for Kestrel, a shockwave charge for Boulder.
  spawnSpecial(atk) {
    this.sounds.special();
    if (atk.key === 'kestrel') {
      this.projectiles.push({
        x: atk.x + atk.facing * 50, y: atk.y - atk.height + 60,
        vx: atk.facing * 9, damage: 18, owner: atk, life: 90, kind: 'bolt',
      });
    } else {
      this.projectiles.push({
        x: atk.x + atk.facing * 60, y: FLOOR_Y - 26,
        vx: atk.facing * 7, damage: 22, owner: atk, life: 70, kind: 'quake',
      });
    }
  }

  updateProjectiles() {
    for (const p of this.projectiles) {
      p.x += p.vx;
      p.life--;
      const foe = p.owner === this.a ? this.b : this.a;
      const hit = Math.abs(p.x - foe.x) < foe.width / 2 + 16 && p.y > foe.topY - 10 && p.y < foe.y + 10;
      if (hit) {
        const blocked = foe.blocking && foe.onGround;
        const dmg = blocked ? Math.max(1, Math.round(p.damage * CHIP)) : p.damage;
        foe.health = Math.max(0, foe.health - dmg);
        foe.stun(blocked ? 'blockstun' : 'hitstun', blocked ? 10 : 20);
        foe.takeHit({ knockback: blocked ? 2 : 8 }, p.vx > 0);
        this.hitstop = 6;
        this.shake = 6;
        this.spawnSparks(p.x, p.y, 12, p.kind === 'bolt' ? '#ff9a3d' : '#c9a86a', 4);
        if (blocked) this.sounds.block(); else this.sounds.heavy();
        p.life = 0;
      }
      if (this.rng() < 0.5) this.particles.push({ x: p.x, y: p.y + (this.rng() - 0.5) * 20, vx: -p.vx * 0.2, vy: (this.rng() - 0.5) * 1, life: 14, max: 14, size: 3 + this.rng() * 3, color: p.kind === 'bolt' ? '#ff9a3d' : '#c9a86a', kind: 'dot' });
    }
    this.projectiles = this.projectiles.filter((p) => p.life > 0 && p.x > 20 && p.x < 1260);
    if (this.a.health <= 0 || this.b.health <= 0) this.endRoundByKo();
  }

  endRoundByKo() {
    if (this.phase !== 'fight') return;
    const loser = this.a.health <= 0 ? this.a : this.b;
    const winner = loser === this.a ? this.b : this.a;
    winner.roundsWon++;
    loser.state = 'down';
    loser.stateT = 0;
    loser.attack = null;
    this.phase = 'roundEnd';
    this.phaseT = 0;
    this.announce = 'K.O.!';
    this.shake = 12;
    this.hitstop = 10;
    this.sounds.ko();
    this.spawnSparks(loser.x, loser.y - 70, 26, '#ff5a3d', 5);
  }

  endRoundByTime() {
    if (this.phase !== 'fight') return;
    const winner = this.a.health === this.b.health ? null
      : this.a.health > this.b.health ? this.a : this.b;
    if (winner) winner.roundsWon++;
    this.phase = 'roundEnd';
    this.phaseT = 0;
    this.announce = winner ? 'TIME!' : 'DRAW';
    if (!winner) { this.a.state = 'idle'; this.b.state = 'idle'; }
    else {
      const loser = winner === this.a ? this.b : this.a;
      loser.state = 'down';
      loser.stateT = 0;
    }
    this.sounds.bell();
  }

  spawnSparks(x, y, n, color, speed) {
    for (let i = 0; i < n; i++) {
      const ang = this.rng() * Math.PI * 2;
      const sp = speed * (0.4 + this.rng() * 0.8);
      this.particles.push({
        x, y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - 1,
        life: 12 + this.rng() * 10, max: 22, size: 2 + this.rng() * 3,
        color, kind: 'spark',
      });
    }
  }

  addText(x, y, str, color) {
    this.texts.push({ x, y, str, color, life: 40 });
  }

  updateFx() {
    for (const p of this.particles) {
      p.x += p.vx; p.y += p.vy; p.vy += 0.25; p.vx *= 0.96; p.life--;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    for (const t of this.texts) { t.y -= 0.8; t.life--; }
    this.texts = this.texts.filter((t) => t.life > 0);
    if (this.shake > 0) this.shake *= 0.86;
    if (this.shake < 0.3) this.shake = 0;
  }
}
