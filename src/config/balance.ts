import type { GoalDef, SideExtraId, UpgradeId } from '../types';

export const SAVE_KEY = 'spinlock_save_v1';
export const SAVE_VERSION = 2;
export const GAME_VERSION = 'v1.0.0';

export const WORLD_CONFIG = {
  doorRadius: 3.95,
  hubRadius: 0.82,
  bladeLength: 3.82,
  bladeThickness: 0.30,
  wallInnerRadius: 4.00,
  wallOuterRadius: 4.38,
  stationZ: 8.2,
  exitZ: -8.8,
  busStopX: 7.15,
  busStopZ: 7.25,
  maxPeople: 300,
  flingAngularSpeed: 2.8, // rad/s threshold for flinging people
  flingMultiplier: 2,
  boostDurationSec: 300, // 5 min
  boostMultiplier: 2,
  busStopCostCash: 50,
  levelCompleteCashReward: 50,
  offlineCapSec: 8 * 3600 // 8 hours
} as const;

export interface UpgradeSpec {
  id: UpgradeId;
  name: string;
  icon: string;
  maxLevel: number;
  baseCost: number;
  costMultiplier: number;
  currency: 'rings';
  unlockLevel: number;
  formatStat: (level: number) => string;
}

export const GEAR_RATIOS = [5.0, 3.0, 2.5, 2.43, 1.94];
export const FLYWHEEL_COAST_SEC = [2.2, 3.0, 6.0, 12.2, 25.2];
export const MOTOR_RPM = [0, 1.09, 1.29, 1.61, 3.23];
export const BLADE_COUNTS = [4, 5, 6, 8];

export function getGearRatio(level: number): number {
  return GEAR_RATIOS[Math.min(GEAR_RATIOS.length - 1, Math.max(0, level))];
}

export function getFlywheelCoastSec(level: number): number {
  return FLYWHEEL_COAST_SEC[Math.min(FLYWHEEL_COAST_SEC.length - 1, Math.max(0, level))];
}

export function getMotorRpm(level: number): number {
  return MOTOR_RPM[Math.min(MOTOR_RPM.length - 1, Math.max(0, level))];
}

export function getBladeCount(level: number): number {
  return BLADE_COUNTS[Math.min(BLADE_COUNTS.length - 1, Math.max(0, level))];
}

export function getStationStats(level: number): {
  ringsPerPerson: number;
  groupSize: number;
  arrivalIntervalSec: number;
  stars: number;
} {
  const lv = Math.max(1, level);
  const stars = Math.floor(lv / 5);
  const ringsPerPerson = Math.round((2 + (lv - 1) * 1.45) * Math.pow(1.18, stars));
  const groupSize = Math.min(14, 1 + Math.floor((lv - 1) / 3) + stars);
  const arrivalIntervalSec = Math.max(0.55, 2.4 - (lv - 1) * 0.075);
  return { ringsPerPerson, groupSize, arrivalIntervalSec, stars };
}

export function getUpgradeCost(id: UpgradeId, currentLevel: number): number {
  const spec = UPGRADE_SPECS[id];
  if (currentLevel >= spec.maxLevel) return Infinity;
  // Exact curve: base * 1.2^level (with friendly tuned early steps)
  if (id === 'station') {
    const early = [4, 7, 16, 20, 42, 68, 110, 180, 240, 306];
    if (currentLevel - 1 < early.length && currentLevel >= 1) {
      return early[currentLevel - 1];
    }
    return Math.round(spec.baseCost * Math.pow(1.2, currentLevel));
  }
  if (id === 'gear') {
    const table = [28, 74, 235, 580];
    return table[currentLevel] ?? Math.round(spec.baseCost * Math.pow(1.2, currentLevel));
  }
  if (id === 'flywheel') {
    const table = [37, 145, 470, 980];
    return table[currentLevel] ?? Math.round(spec.baseCost * Math.pow(1.2, currentLevel));
  }
  if (id === 'motor') {
    const table = [186, 296, 373, 820];
    return table[currentLevel] ?? Math.round(spec.baseCost * Math.pow(1.2, currentLevel));
  }
  if (id === 'blades') {
    const table = [650, 1950, 5200];
    return table[currentLevel] ?? Math.round(spec.baseCost * Math.pow(1.2, currentLevel));
  }
  return Math.round(spec.baseCost * Math.pow(spec.costMultiplier, currentLevel));
}

export const UPGRADE_SPECS: Record<UpgradeId, UpgradeSpec> = {
  gear: {
    id: 'gear',
    name: 'Gear Ratio',
    icon: './assets/ui/icon_gear.svg',
    maxLevel: GEAR_RATIOS.length - 1,
    baseCost: 28,
    costMultiplier: 1.2,
    currency: 'rings',
    unlockLevel: 1,
    formatStat: (lv) => `${getGearRatio(lv).toFixed(2).replace(/\.00$/, '')}:1`
  },
  flywheel: {
    id: 'flywheel',
    name: 'Flywheel',
    icon: './assets/ui/icon_flywheel.svg',
    maxLevel: FLYWHEEL_COAST_SEC.length - 1,
    baseCost: 37,
    costMultiplier: 1.2,
    currency: 'rings',
    unlockLevel: 1,
    formatStat: (lv) => `${getFlywheelCoastSec(lv).toFixed(1).replace(/\.0$/, '')} s`
  },
  motor: {
    id: 'motor',
    name: 'Motor',
    icon: './assets/ui/icon_motor.svg',
    maxLevel: MOTOR_RPM.length - 1,
    baseCost: 186,
    costMultiplier: 1.2,
    currency: 'rings',
    unlockLevel: 1,
    formatStat: (lv) => `${getMotorRpm(lv).toFixed(2)} rpm`
  },
  station: {
    id: 'station',
    name: 'Station',
    icon: './assets/ui/icon_station.svg',
    maxLevel: 50,
    baseCost: 4,
    costMultiplier: 1.2,
    currency: 'rings',
    unlockLevel: 1,
    formatStat: (lv) => {
      const s = getStationStats(lv);
      return `${s.ringsPerPerson} rings · x${s.groupSize} · ${s.arrivalIntervalSec.toFixed(1)}s`;
    }
  },
  blades: {
    id: 'blades',
    name: 'Door Blades',
    icon: './assets/ui/icon_blades.svg',
    maxLevel: BLADE_COUNTS.length - 1,
    baseCost: 650,
    costMultiplier: 1.2,
    currency: 'rings',
    unlockLevel: 2,
    formatStat: (lv) => `${getBladeCount(lv)} blades`
  }
};

export interface SideExtraSpec {
  id: SideExtraId;
  name: string;
  description: string;
  baseCost: number;
  maxLevel: number;
  currency: 'rings' | 'cash' | 'gems';
}

export const SIDE_EXTRA_SPECS: Record<SideExtraId, SideExtraSpec> = {
  swipe_boost: {
    id: 'swipe_boost',
    name: 'Power Crank',
    description: '+12% spin force per swipe',
    baseCost: 160,
    maxLevel: 5,
    currency: 'rings'
  },
  trip_speed: {
    id: 'trip_speed',
    name: 'Brisk Commute',
    description: '+35% crowd walk speed',
    baseCost: 240,
    maxLevel: 4,
    currency: 'rings'
  },
  lucky_fling: {
    id: 'lucky_fling',
    name: 'Stunt Bonus',
    description: '+50% fling payout bonus',
    baseCost: 15,
    maxLevel: 4,
    currency: 'gems'
  },
  vip_crowd: {
    id: 'vip_crowd',
    name: 'VIP Express',
    description: '+25% ring payout on all riders',
    baseCost: 30,
    maxLevel: 5,
    currency: 'cash'
  }
};

export function getSideExtraCost(id: SideExtraId, level: number): number {
  const spec = SIDE_EXTRA_SPECS[id];
  return Math.round(spec.baseCost * Math.pow(1.45, level));
}

export function getLevelTarget(level: number): number {
  return Math.round(2800 * Math.pow(3.1, Math.max(0, level - 1)));
}

export const GOALS: GoalDef[] = [
  {
    id: 'g_pass_3',
    type: 'pass_people',
    label: 'Guide 3 people through',
    target: 3,
    rewardType: 'cash',
    rewardAmount: 15
  },
  {
    id: 'g_buy_gear',
    type: 'buy_upgrade',
    label: 'Upgrade the Gear Ratio',
    target: 1,
    upgradeId: 'gear',
    rewardType: 'gems',
    rewardAmount: 10
  },
  {
    id: 'g_earn_2100',
    type: 'earn_rings',
    label: 'Earn 2.1K rings',
    target: 2100,
    rewardType: 'cash',
    rewardAmount: 35
  },
  {
    id: 'g_station_25',
    type: 'upgrade_level',
    label: 'Station to level 25',
    target: 25,
    upgradeId: 'station',
    rewardType: 'gems',
    rewardAmount: 40
  },
  {
    id: 'g_fling_15',
    type: 'fling_people',
    label: 'Fling 15 people at high speed',
    target: 15,
    rewardType: 'gems',
    rewardAmount: 25
  },
  {
    id: 'g_unlock_bus',
    type: 'unlock_bus',
    label: 'Unlock the Bus Stop',
    target: 1,
    rewardType: 'gems',
    rewardAmount: 30
  }
];
