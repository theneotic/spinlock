import { SAVE_KEY, SAVE_VERSION } from '../config/balance';
import type { SaveData } from '../types';

export function createDefaultSave(): SaveData {
  return {
    version: SAVE_VERSION,
    rings: 0,
    totalRingsEarned: 0,
    levelRingsEarned: 0,
    cash: 0,
    gems: 0,
    totalPeoplePassed: 0,
    levelPeoplePassed: 0,
    totalFlung: 0,
    level: 1,
    cityIndex: 0,
    placeIndex: 0,
    upgrades: {
      gear: 0,
      flywheel: 0,
      motor: 0,
      station: 1,
      blades: 0
    },
    sideExtras: {
      swipe_boost: 0,
      trip_speed: 0,
      lucky_fling: 0,
      vip_crowd: 0
    },
    busStopUnlocked: false,
    goalIndex: 0,
    goalProgress: 0,
    goalClaimable: false,
    boostRemainingSec: 0,
    lastSavedAt: Date.now(),
    tutorialDone: false,
    reverseHintShown: false,
    settings: {
      musicVolume: 0.4,
      sfxVolume: 0.75,
      quality: 'high',
      fps: 60,
      vibration: true,
      notifications: false,
      language: 'English'
    }
  };
}

function sanitizeCurrency(value: unknown): number {
  const n = typeof value === 'number' ? value : Number(value);
  return Math.max(0, Number.isFinite(n) ? n : 0);
}

export function loadSave(): SaveData {
  const fallback = createDefaultSave();
  try {
    const raw = window.localStorage.getItem(SAVE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    if (!parsed || typeof parsed !== 'object' || parsed.version !== SAVE_VERSION) {
      window.localStorage.removeItem(SAVE_KEY);
      return fallback;
    }
    return {
      ...fallback,
      ...parsed,
      version: SAVE_VERSION,
      rings: sanitizeCurrency(parsed.rings),
      totalRingsEarned: sanitizeCurrency(parsed.totalRingsEarned),
      levelRingsEarned: sanitizeCurrency(parsed.levelRingsEarned),
      cash: sanitizeCurrency(parsed.cash),
      gems: sanitizeCurrency(parsed.gems),
      upgrades: { ...fallback.upgrades, ...(parsed.upgrades ?? {}) },
      sideExtras: { ...fallback.sideExtras, ...(parsed.sideExtras ?? {}) },
      settings: { ...fallback.settings, ...(parsed.settings ?? {}) }
    };
  } catch {
    return fallback;
  }
}

export function persistSave(data: SaveData): void {
  try {
    data.lastSavedAt = Date.now();
    window.localStorage.setItem(SAVE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota or private mode failures
  }
}

export function resetSave(): SaveData {
  try {
    window.localStorage.removeItem(SAVE_KEY);
  } catch {
    // Ignore
  }
  return createDefaultSave();
}
