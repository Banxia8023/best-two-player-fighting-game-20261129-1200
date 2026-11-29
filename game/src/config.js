// Ember Clash — tuning and constants. One place for every number the
// designers argue about: speeds, damages, ranges, timings.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const FLOOR_Y = 620;
export const GRAVITY = 0.55;
export const ROUND_TIME = 60;
export const ROUNDS_TO_WIN = 2;

// How long a hit freezes both fighters (frames at 60fps), by strength.
export const HITSTOP = { light: 3, heavy: 6, special: 8, blocked: 2 };
// Chip damage on a blocked hit, as a share of the move's damage.
export const CHIP = 0.12;
// Meter gained per point of damage dealt / taken.
export const METER_GAIN = 0.9;
export const METER_MAX = 100;

export const FIGHTERS = {
  kestrel: {
    name: 'Kestrel',
    title: 'the Swift Falcon',
    color: '#e8442e', dark: '#8f1f12', trim: '#ffc53d',
    skin: '#f2c79b', pants: '#3a2b3f',
    height: 180, width: 62, walkSpeed: 3.4, jumpSpeed: 12.5,
    health: 100,
    moves: {
      light: { damage: 6, range: 64, startup: 4, active: 3, recovery: 8, knockback: 2.5, hitstun: 11, blockstun: 7, meter: 6 },
      heavy: { damage: 12, range: 92, startup: 9, active: 4, recovery: 16, knockback: 6, hitstun: 17, blockstun: 11, meter: 11 },
      special: { damage: 18, range: 999, startup: 12, active: 6, recovery: 20, knockback: 8, hitstun: 22, blockstun: 14, meter: 0 },
    },
  },
  boulder: {
    name: 'Boulder',
    title: 'the Stone Bear',
    color: '#3f6fb5', dark: '#22395e', trim: '#9fb7d8',
    skin: '#d9a06b', pants: '#2c3440',
    height: 200, width: 86, walkSpeed: 2.4, jumpSpeed: 11,
    health: 100,
    moves: {
      light: { damage: 7, range: 60, startup: 6, active: 3, recovery: 11, knockback: 3, hitstun: 12, blockstun: 8, meter: 6 },
      heavy: { damage: 16, range: 88, startup: 13, active: 5, recovery: 22, knockback: 8, hitstun: 20, blockstun: 13, meter: 13 },
      special: { damage: 22, range: 999, startup: 16, active: 6, recovery: 26, knockback: 11, hitstun: 26, blockstun: 16, meter: 0 },
    },
  },
};
