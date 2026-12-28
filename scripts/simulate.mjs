// 10-minute progression simulation for Spinlock economy tuning
// Run with: node scripts/simulate.mjs

const GEAR_RATIOS = [5.0, 3.0, 2.5, 2.43, 1.94];
const FLYWHEEL_COAST_SEC = [2.2, 3.0, 6.0, 12.2, 25.2];
const MOTOR_RPM = [0, 1.09, 1.29, 1.61, 3.23];
const BLADE_COUNTS = [4, 5, 6, 8];

function getStationStats(level) {
  const lv = Math.max(1, level);
  const stars = Math.floor(lv / 5);
  const ringsPerPerson = Math.round((2 + (lv - 1) * 1.45) * Math.pow(1.18, stars));
  const groupSize = Math.min(14, 1 + Math.floor((lv - 1) / 3) + stars);
  const arrivalIntervalSec = Math.max(0.55, 2.4 - (lv - 1) * 0.075);
  return { ringsPerPerson, groupSize, arrivalIntervalSec, stars };
}

function getUpgradeCost(id, lv) {
  if (id === 'station') {
    const early = [4, 7, 16, 20, 42, 68, 110, 180, 240, 306];
    if (lv >= 1 && lv - 1 < early.length) return early[lv - 1];
    if (lv >= 25) return Infinity;
    return Math.round(4 * Math.pow(1.2, lv));
  }
  if (id === 'gear') return [28, 74, 235, 580][lv] ?? Infinity;
  if (id === 'flywheel') return [37, 145, 470, 980][lv] ?? Infinity;
  if (id === 'motor') return [186, 296, 373, 820][lv] ?? Infinity;
  if (id === 'blades') return [650, 1950, 5200][lv] ?? Infinity;
  return Infinity;
}

function getLevelTarget(level) {
  return Math.round(2000 * Math.pow(2.6, Math.max(0, level - 1)));
}

let rings = 0;
let totalRings = 0;
let levelRings = 0;
let level = 1;
let peoplePassed = 0;
let upgrades = { gear: 0, flywheel: 0, motor: 0, station: 1, blades: 0 };
let firstUpgradeTime = null;
let levelUpTimes = [];

const dt = 0.5;
for (let t = 0; t <= 600; t += dt) {
  const st = getStationStats(upgrades.station);
  const ratio = GEAR_RATIOS[upgrades.gear];
  const coast = FLYWHEEL_COAST_SEC[upgrades.flywheel];
  const motorRpm = MOTOR_RPM[upgrades.motor];
  const blades = BLADE_COUNTS[upgrades.blades];

  // Assume active player cranking at ~1.5 turns/s on dial + motor assist
  const activeRpm = (90 / ratio) * (1 + Math.min(0.4, coast / 40)) + motorRpm;
  const throughputCap = (activeRpm / 60) * blades * 1.45;
  const spawnRate = st.groupSize / st.arrivalIntervalSec;
  const peoplePerSec = Math.min(throughputCap, spawnRate);

  // At high rpm, ~45% get flung for 2x bonus
  const flingShare = activeRpm > 28 ? 0.55 : activeRpm > 18 ? 0.25 : 0;
  const avgMult = 1 + flingShare;

  const passed = peoplePerSec * dt;
  const earned = passed * st.ringsPerPerson * avgMult;
  peoplePassed += passed;
  rings += earned;
  totalRings += earned;
  levelRings += earned;

  // Greedy upgrade purchasing
  const order = ['station', 'gear', 'flywheel', 'motor'];
  if (level >= 2) order.push('blades');
  for (const id of order) {
    const cost = getUpgradeCost(id, upgrades[id]);
    if (rings >= cost) {
      rings -= cost;
      upgrades[id]++;
      if (firstUpgradeTime === null) firstUpgradeTime = t;
      break;
    }
  }

  const target = getLevelTarget(level);
  if (levelRings >= target) {
    levelUpTimes.push({ level, timeSec: t, totalRings: Math.round(totalRings) });
    level++;
    levelRings = 0;
  }

  if (t > 0 && t % 60 === 0) {
    console.log(
      `t=${String(t).padStart(3)}s | Lv${level} | rings=${Math.round(rings)} | total=${Math.round(totalRings)} | people=${Math.round(peoplePassed)} | st=${upgrades.station} g=${upgrades.gear} fw=${upgrades.flywheel} m=${upgrades.motor} b=${upgrades.blades}`
    );
  }
}

console.log('\n--- Summary ---');
console.log(`First upgrade at: ${firstUpgradeTime}s (target: <= 30s)`);
console.log('Level completions:', levelUpTimes);
