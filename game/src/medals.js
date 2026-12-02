// LAST LIGHT HARBOUR - medals.js
// The harbour service board: 24 medals in three tiers, each with one
// concrete earn condition that the simulation checks against the live
// run record after every break, close shave, wave weathered, boss sunk
// and pickup. A medal, once earned, stays earned for the rest of the
// night; the game-over screen and the HARBOUR CATALOGUE print the same
// board the code keeps. The tests are the v3 tests, untouched - only
// the names on the ribbons changed.
//
// The snapshot a medal reads (built by Game.medalSnapshot):
//   score, kills, grazes, bestCombo, wavesCleared, accuracy (0-100),
//   shots, killsByWeapon {PULSE, SPREAD, LANCE}, killsByType {type: n},
//   hitlessWaves, bossKills {DREADNOUGHT, VOIDMOTHER}, shieldAbsorbs,
//   maxWave (highest wave number reached), wins, tiers {bronze, silver,
//   gold} (medals of each tier already earned, for FULL HOUSE).

export const MEDAL_TIERS = {
  bronze: { name: 'BRONZE', color: '#c97b4a' },
  silver: { name: 'SILVER', color: '#aeb9c4' },
  gold:   { name: 'GOLD',   color: '#f5c542' },
};

export const MEDALS = [
  // --- bronze: the first night teaches all eight
  { id: 'FIRST_BLOOD',   name: 'FIRST FLARE',    tier: 'bronze', desc: 'break any storm wreck',                  test: (s) => s.kills >= 1 },
  { id: 'COMBO_X4',      name: 'CHAIN X4',       tier: 'bronze', desc: 'chain the combo to x4',                  test: (s) => s.bestCombo >= 4 },
  { id: 'GRAZER',        name: 'BRUSH PAST',     tier: 'bronze', desc: 'shave 10 storm shots',                   test: (s) => s.grazes >= 10 },
  { id: 'WAVE_RIDER',    name: 'WAVE RIDER',     tier: 'bronze', desc: 'weather 3 waves',                        test: (s) => s.wavesCleared >= 3 },
  { id: 'BIG_GAME',      name: 'SPOUT BREAKER',  tier: 'bronze', desc: 'bring down a WATERSPOUT',                test: (s) => (s.killsByType.JUGGERNAUT || 0) >= 1 },
  { id: 'SPLITTER',      name: 'BREAK-UP',       tier: 'bronze', desc: 'split 3 DRIFTING MINES',                 test: (s) => (s.killsByType.CARRIER || 0) >= 3 },
  { id: 'BOSS_SLAYER',   name: 'BARGE BREAKER',  tier: 'bronze', desc: 'break THE RUNAWAY BARGE',                test: (s) => (s.bossKills.DREADNOUGHT || 0) >= 1 },
  { id: 'SCATTER_FAN',   name: 'SEARCHLIGHT FAN', tier: 'bronze', desc: '25 breaks with the SEARCHLIGHT',        test: (s) => (s.killsByWeapon.SPREAD || 0) >= 25 },
  // --- silver: a practised keeper's night
  { id: 'COMBO_X8',      name: 'CHAIN X8',       tier: 'silver', desc: 'max the combo at x8',                    test: (s) => s.bestCombo >= 8 },
  { id: 'UNTOUCHABLE',   name: 'UNTOUCHED',      tier: 'silver', desc: 'weather a wave losing no skiff',         test: (s) => s.hitlessWaves >= 1 },
  { id: 'SHARPSHOOTER',  name: 'DEADEYE',        tier: 'silver', desc: '70% accuracy over 150+ shots',           test: (s) => s.shots >= 150 && s.accuracy >= 70 },
  { id: 'GRAZE_MASTER',  name: 'SHAVE MASTER',   tier: 'silver', desc: 'shave 25 storm shots',                   test: (s) => s.grazes >= 25 },
  { id: 'LANCE_KNIGHT',  name: 'CANNONEER',      tier: 'silver', desc: '25 breaks with the HARBOUR CANNON',      test: (s) => (s.killsByWeapon.LANCE || 0) >= 25 },
  { id: 'PULSE_VETERAN', name: 'FLARE VETERAN',  tier: 'silver', desc: '50 breaks with the FLARE GUN',            test: (s) => (s.killsByWeapon.PULSE || 0) >= 50 },
  { id: 'AEGIS',         name: 'CHAIN GUARD',    tier: 'silver', desc: 'let a TOW CHAIN eat 2 hits',             test: (s) => s.shieldAbsorbs >= 2 },
  { id: 'FIFTY_THOUSAND', name: 'FIFTY THOUSAND', tier: 'silver', desc: 'score 50,000 in one night',             test: (s) => s.score >= 50000 },
  // --- gold: the board's hard ceiling
  { id: 'FLAWLESS_THREE', name: 'FLAWLESS THREE', tier: 'gold', desc: 'weather 3 waves losing no skiff',        test: (s) => s.hitlessWaves >= 3 },
  { id: 'CENTURION',     name: 'CENTURION',      tier: 'gold',   desc: 'break 100 wrecks in one night',          test: (s) => s.kills >= 100 },
  { id: 'GHOST',         name: 'GHOST',          tier: 'gold',   desc: 'shave 50 storm shots',                   test: (s) => s.grazes >= 50 },
  { id: 'DOUBLE_BOSS',   name: "ADMIRAL'S BANE", tier: 'gold',   desc: 'break THE DROWNED ADMIRAL',              test: (s) => (s.bossKills.VOIDMOTHER || 0) >= 1 },
  { id: 'SIX_FIGURES',   name: 'SIX FIGURES',    tier: 'gold',   desc: 'score 100,000 in one night',              test: (s) => s.score >= 100000 },
  { id: 'IRON_HULL',     name: 'IRON KEEL',      tier: 'gold',   desc: 'reach wave 10, THE DROWNED ADMIRAL',     test: (s) => s.maxWave >= 10 },
  { id: 'GRID_SAVIOUR',  name: 'HARBOUR SAVIOUR', tier: 'gold',  desc: 'weather all 10 waves, every lamp still lit', test: (s) => s.wins >= 1 },
  { id: 'FULL_HOUSE',    name: 'FULL HOUSE',     tier: 'gold',   desc: 'earn a bronze, a silver and a gold medal in one night', test: (s) => s.tiers.bronze >= 1 && s.tiers.silver >= 1 && s.tiers.gold >= 1 },
];

export const MEDAL_COUNT = MEDALS.length;

// Letter grade for a finished night, from the score alone.
export function gradeFor(score) {
  if (score >= 55000) return 'S';
  if (score >= 40000) return 'A';
  if (score >= 25000) return 'B';
  if (score >= 12000) return 'C';
  return 'D';
}

export const GRADE_COLORS = { S: '#f5c542', A: '#2ee66b', B: '#37e6ff', C: '#aeb9c4', D: '#c97b4a' };

// Counts of an earned-id set, overall and per tier.
export function medalSummary(earned) {
  const out = { total: 0, bronze: 0, silver: 0, gold: 0 };
  for (const m of MEDALS) if (earned.has(m.id)) { out.total++; out[m.tier]++; }
  return out;
}
