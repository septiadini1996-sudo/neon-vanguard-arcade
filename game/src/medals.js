// NEON VANGUARD - medals.js
// The medal board: 24 medals in three tiers, each with one concrete earn
// condition that the simulation checks against the live run record after
// every kill, graze, wave clear, boss kill and pickup. A medal, once
// earned, stays earned for the rest of the run; the game-over screen and
// the ARSENAL catalogue print the same board the code keeps.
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
  // --- bronze: the first run teaches all eight
  { id: 'FIRST_BLOOD',   name: 'FIRST BLOOD',   tier: 'bronze', desc: 'destroy any hostile',                 test: (s) => s.kills >= 1 },
  { id: 'COMBO_X4',      name: 'COMBO X4',      tier: 'bronze', desc: 'chain the combo to x4',               test: (s) => s.bestCombo >= 4 },
  { id: 'GRAZER',        name: 'GRAZER',        tier: 'bronze', desc: 'graze 10 enemy bullets',              test: (s) => s.grazes >= 10 },
  { id: 'WAVE_RIDER',    name: 'WAVE RIDER',    tier: 'bronze', desc: 'clear 3 waves',                       test: (s) => s.wavesCleared >= 3 },
  { id: 'BIG_GAME',      name: 'BIG GAME',      tier: 'bronze', desc: 'bring down a JUGGERNAUT',             test: (s) => (s.killsByType.JUGGERNAUT || 0) >= 1 },
  { id: 'SPLITTER',      name: 'SPLITTER',      tier: 'bronze', desc: 'split 3 CARRIERS',                    test: (s) => (s.killsByType.CARRIER || 0) >= 3 },
  { id: 'BOSS_SLAYER',   name: 'BOSS SLAYER',   tier: 'bronze', desc: 'destroy the DREADNOUGHT',             test: (s) => (s.bossKills.DREADNOUGHT || 0) >= 1 },
  { id: 'SCATTER_FAN',   name: 'SCATTER FAN',   tier: 'bronze', desc: '25 kills with the TRI-SCATTER',       test: (s) => (s.killsByWeapon.SPREAD || 0) >= 25 },
  // --- silver: a practised pilot's run
  { id: 'COMBO_X8',      name: 'COMBO X8',      tier: 'silver', desc: 'max the combo at x8',                 test: (s) => s.bestCombo >= 8 },
  { id: 'UNTOUCHABLE',   name: 'UNTOUCHABLE',   tier: 'silver', desc: 'clear a wave losing no life',         test: (s) => s.hitlessWaves >= 1 },
  { id: 'SHARPSHOOTER',  name: 'SHARPSHOOTER',  tier: 'silver', desc: '70% accuracy over 150+ shots',        test: (s) => s.shots >= 150 && s.accuracy >= 70 },
  { id: 'GRAZE_MASTER',  name: 'GRAZE MASTER',  tier: 'silver', desc: 'graze 25 enemy bullets',              test: (s) => s.grazes >= 25 },
  { id: 'LANCE_KNIGHT',  name: 'LANCE KNIGHT',  tier: 'silver', desc: '25 kills with the LANCE CANNON',      test: (s) => (s.killsByWeapon.LANCE || 0) >= 25 },
  { id: 'PULSE_VETERAN', name: 'PULSE VETERAN', tier: 'silver', desc: '50 kills with the PULSE BLASTER',     test: (s) => (s.killsByWeapon.PULSE || 0) >= 50 },
  { id: 'AEGIS',         name: 'AEGIS',         tier: 'silver', desc: 'let a SHIELD eat 2 hits',             test: (s) => s.shieldAbsorbs >= 2 },
  { id: 'FIFTY_THOUSAND', name: 'FIFTY THOUSAND', tier: 'silver', desc: 'score 50,000 in one run',           test: (s) => s.score >= 50000 },
  // --- gold: the board's hard ceiling
  { id: 'FLAWLESS_THREE', name: 'FLAWLESS THREE', tier: 'gold', desc: 'clear 3 waves losing no life',       test: (s) => s.hitlessWaves >= 3 },
  { id: 'CENTURION',     name: 'CENTURION',     tier: 'gold',   desc: 'destroy 100 hostiles in one run',     test: (s) => s.kills >= 100 },
  { id: 'GHOST',         name: 'GHOST',         tier: 'gold',   desc: 'graze 50 enemy bullets',              test: (s) => s.grazes >= 50 },
  { id: 'DOUBLE_BOSS',   name: 'DOUBLE BOSS',   tier: 'gold',   desc: 'destroy the VOID MOTHER',             test: (s) => (s.bossKills.VOIDMOTHER || 0) >= 1 },
  { id: 'SIX_FIGURES',   name: 'SIX FIGURES',   tier: 'gold',   desc: 'score 100,000 in one run',            test: (s) => s.score >= 100000 },
  { id: 'IRON_HULL',     name: 'IRON HULL',     tier: 'gold',   desc: 'reach wave 10, the VOID MOTHER',      test: (s) => s.maxWave >= 10 },
  { id: 'GRID_SAVIOUR',  name: 'GRID SAVIOUR',  tier: 'gold',   desc: 'clear all 10 waves and save the grid', test: (s) => s.wins >= 1 },
  { id: 'FULL_HOUSE',    name: 'FULL HOUSE',    tier: 'gold',   desc: 'earn a bronze, a silver and a gold medal in one run', test: (s) => s.tiers.bronze >= 1 && s.tiers.silver >= 1 && s.tiers.gold >= 1 },
];

export const MEDAL_COUNT = MEDALS.length;

// Letter grade for a finished run, from the score alone.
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
