// EMBERFIST — config.js: every number the fight is tuned from, in one place.
// One job: constants + the two fighters' definitions. No logic, no drawing.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const FLOOR_Y = 620;
export const STAGE_LEFT = 70;
export const STAGE_RIGHT = 1210;
export const GRAVITY = 0.9;
export const WALK_SPEED = 4.0;
export const DASH_SPEED = 12;
export const JUMP_VEL = -17;
export const ROUND_TIME_FRAMES = 60 * 60; // 60 seconds at 60 fps
export const ROUNDS_TO_WIN = 2; // best of 3

// Attack table: startup / active / recovery in frames, reach in px, damage, heat gained.
export const ATTACKS = {
  jab:   { startup: 6,  active: 4, recovery: 8,  reach: 112, height: 130, damage: 4,  knock: 3,  heat: 8,  hitstop: 3, name: 'Jab' },
  swing: { startup: 12, active: 5, recovery: 16, reach: 155, height: 145, damage: 8,  knock: 6,  heat: 12, hitstop: 4, name: 'Swing' },
  slam:  { startup: 20, active: 6, recovery: 26, reach: 195, height: 160, damage: 14, knock: 11, heat: 18, hitstop: 6, name: 'Slam' },
  // Molten Slam: the heat special. Costs 100 heat, unblockable, long recovery.
  molten: { startup: 24, active: 8, recovery: 34, reach: 215, height: 185, damage: 22, knock: 16, heat: 0, hitstop: 9, name: 'Molten Slam' },
};

export const GUARD_MAX = 100;
export const GUARD_CHIP_DAMAGE = 1;
export const GUARD_DRAIN_PER_BLOCK = 25;
export const GUARD_BREAK_STUN = 42; // frames
export const HITSTUN_PER_DAMAGE = 1.6; // frames of stun per point of damage
export const HEAT_MAX = 100;
export const DASH_FRAMES = 12;
export const DASH_COOLDOWN = 45;

// The two smiths. Same move list, different bodies: Bram is broad and heavy,
// Selka is tall and quick. Asymmetry is the match-up: reach vs speed.
export const FIGHTERS = {
  bram: {
    id: 'bram',
    name: 'BRAM',
    title: 'the Anvil-Breaker',
    color: '#ff7a1a',      // ember orange
    dark: '#b34700',
    skin: '#e8b48c',
    apron: '#5a2d12',
    speedMul: 0.92,
    damageMul: 1.15,
    startupMul: 1.0,
    width: 108,
    height: 252,
    hammerLen: 130,
  },
  selka: {
    id: 'selka',
    name: 'SELKA',
    title: 'the Quick-Tong',
    color: '#2dd4c8',      // steel teal
    dark: '#0f766e',
    skin: '#f0c8a0',
    apron: '#123a3f',
    speedMul: 1.18,
    damageMul: 0.85,
    startupMul: 0.85,
    width: 84,
    height: 272,
    hammerLen: 120,
  },
};

// Stage dressing: furnace glow, anvil, bellows, drifting embers.
export const STAGE = {
  anvilX: 640,
  anvilY: FLOOR_Y,
  furnaceX: 1080,
  furnaceY: 470,
  bellowsX: 190,
  bellowsY: 560,
};
