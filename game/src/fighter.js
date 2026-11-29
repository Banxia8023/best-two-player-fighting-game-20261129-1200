// Ember Clash — one fighter: its state, its moves, and how it moves.
// States: idle, walk, jump, block, attack, hitstun, blockstun, down, win.
// An attack is a timed sequence: startup (wind up) -> active (the hitbox
// is out) -> recovery (vulnerable). Damage, range and timings come from
// the fighter's move table in config.js.
import { FIGHTERS, GRAVITY, FLOOR_Y } from './config.js';

export class Fighter {
  constructor(side, key) {
    const def = FIGHTERS[key];
    this.side = side; // 0 = left player, 1 = right player
    this.key = key;
    this.def = def;
    this.name = def.name;
    this.title = def.title;
    this.color = def.color;
    this.dark = def.dark;
    this.trim = def.trim;
    this.skin = def.skin;
    this.pants = def.pants;
    this.height = def.height;
    this.width = def.width;
    this.health = def.health;
    this.meter = 0;
    this.reset(0);
    this.roundsWon = 0;
    this.facing = side === 0 ? 1 : -1;
  }

  reset(x) {
    this.x = x;
    this.y = FLOOR_Y;
    this.vx = 0;
    this.vy = 0;
    this.state = 'idle';
    this.stateT = 0;
    this.attack = null; // { kind, phase, t }
    this.attackHasHit = false;
    this.flash = 0;
    this.onGround = true;
    this.blocking = false;
    this.ko = false;
  }

  get centerX() { return this.x; }
  get topY() { return this.y - this.height; }
  get hurtLeft() { return this.x - this.width / 2; }
  get hurtRight() { return this.x + this.width / 2; }

  // The active hitbox of the current attack, in world coordinates, or null.
  // A special has no melee hitbox: it throws a projectile instead (see
  // combat.js, which spawns it when the attack goes active).
  attackBox() {
    if (!this.attack || this.attack.phase !== 'active') return null;
    if (this.attack.kind === 'special') return null;
    const move = this.def.moves[this.attack.kind];
    const reach = move.range;
    const dir = this.facing;
    const x0 = dir === 1 ? this.x + this.width / 2 - 6 : this.x - this.width / 2 + 6 - reach;
    const h = this.attack.kind === 'heavy' ? 46 : 34;
    const y0 = this.attack.kind === 'special' ? this.y - this.height + 18 : this.y - this.height + 26;
    return { x: x0, y: y0, w: reach, h };
  }

  startAttack(kind) {
    const move = this.def.moves[kind];
    if (!move) return false;
    if (kind === 'special' && this.meter < 100) return false;
    if (kind === 'special') this.meter = 0;
    this.attack = { kind, phase: 'startup', t: 0, projectileSpawned: false };
    this.state = 'attack';
    this.stateT = 0;
    this.attackHasHit = false;
    return true;
  }

  takeHit(move, fromLeft) {
    this.flash = 6;
    const dir = fromLeft ? 1 : -1;
    this.vx = move.knockback * dir;
    if (!this.onGround) this.vx *= 1.3;
  }

  // One frame of behaviour. `input` is { left, right, jump, block, light,
  // heavy, special } for this fighter; `foe` is the other fighter.
  update(input, foe) {
    this.stateT++;
    if (this.flash > 0) this.flash--;
    if (this.state === 'down' || this.state === 'win') {
      this.applyPhysics();
      return;
    }

    const toward = foe.x > this.x ? 1 : -1;
    this.facing = toward;

    // Blocking: hold block, or hold away, while grounded and idle.
    const wantBlock = (input.block || (toward === 1 ? input.left : input.right)) && this.onGround;
    this.blocking = wantBlock && (this.state === 'idle' || this.state === 'walk' || this.state === 'block');

    if (this.state === 'attack') {
      const move = this.def.moves[this.attack.kind];
      const a = this.attack;
      a.t++;
      if (a.phase === 'startup' && a.t >= move.startup) { a.phase = 'active'; a.t = 0; }
      else if (a.phase === 'active' && a.t >= move.active) { a.phase = 'recovery'; a.t = 0; }
      else if (a.phase === 'recovery' && a.t >= move.recovery) {
        this.attack = null;
        this.state = 'idle';
        this.stateT = 0;
      }
      this.applyPhysics();
      return;
    }
    if (this.state === 'hitstun' || this.state === 'blockstun') {
      if (this.stateT >= this.stunT) {
        this.state = 'idle';
        this.stateT = 0;
      }
      this.applyPhysics();
      return;
    }

    // Movement (grounded only: in the air the fighter keeps its jump pose).
    let moveX = 0;
    if (input.left) moveX -= 1;
    if (input.right) moveX += 1;
    if (this.blocking) moveX = 0;
    this.vx = moveX * this.def.walkSpeed;
    if (this.onGround) this.state = this.blocking ? 'block' : moveX !== 0 ? 'walk' : 'idle';

    if (input.jump && this.onGround && !this.blocking) {
      this.vy = -this.def.jumpSpeed;
      this.onGround = false;
      this.state = 'jump';
      this.stateT = 0;
    }
    if (input.light && this.onGround) this.startAttack('light');
    else if (input.heavy && this.onGround) this.startAttack('heavy');
    else if (input.special && this.onGround) this.startAttack('special');

    this.applyPhysics();
  }

  applyPhysics() {
    this.x += this.vx;
    if (!this.onGround) {
      this.vy += GRAVITY;
      this.y += this.vy;
      if (this.y >= FLOOR_Y) {
        this.y = FLOOR_Y;
        this.vy = 0;
        this.onGround = true;
        if (this.state === 'jump') { this.state = 'idle'; this.stateT = 0; }
      }
    }
    // Stay in the arena, and never walk through the foe.
    this.x = Math.max(70, Math.min(1210, this.x));
    this.vx *= 0.86;
    if (Math.abs(this.vx) < 0.05) this.vx = 0;
  }

  // Put the fighter in hitstun / blockstun for `frames` frames.
  stun(kind, frames) {
    this.state = kind;
    this.stateT = 0;
    this.stunT = frames;
    this.attack = null;
  }
}
