export type UpgradeId = 'gear' | 'flywheel' | 'motor' | 'station' | 'blades';

export type SideExtraId = 'swipe_boost' | 'trip_speed' | 'lucky_fling' | 'vip_crowd';

export type PersonColor = 'coral' | 'mint' | 'sun' | 'violet' | 'sky' | 'cream';

export type PersonState =
  | 'queue'
  | 'trapped'
  | 'carried'
  | 'exiting'
  | 'flung'
  | 'landing'
  | 'gone';

export type GoalType =
  | 'pass_people'
  | 'buy_upgrade'
  | 'earn_rings'
  | 'upgrade_level'
  | 'unlock_bus'
  | 'fling_people';

export interface GoalDef {
  id: string;
  type: GoalType;
  label: string;
  target: number;
  upgradeId?: UpgradeId;
  rewardType: 'gems' | 'cash';
  rewardAmount: number;
}

export interface SettingsState {
  musicVolume: number; // 0..1
  sfxVolume: number; // 0..1
  quality: 'low' | 'medium' | 'high';
  fps: 30 | 60;
  vibration: boolean;
  notifications: boolean;
  language: string;
}

export interface CityLandmark {
  name: string;
  landmark: 'arch' | 'tower' | 'dome' | 'bridge';
}

export interface CityDef {
  id: string;
  name: string;
  country: string;
  x: number; // 0..100 percent on map
  y: number; // 0..100 percent on map
  places: CityLandmark[];
}

export interface SaveData {
  version: number;
  rings: number;
  totalRingsEarned: number;
  levelRingsEarned: number;
  cash: number;
  gems: number;
  totalPeoplePassed: number;
  levelPeoplePassed: number;
  totalFlung: number;
  level: number;
  cityIndex: number;
  placeIndex: number;
  upgrades: Record<UpgradeId, number>;
  sideExtras: Record<SideExtraId, number>;
  busStopUnlocked: boolean;
  goalIndex: number;
  goalProgress: number;
  goalClaimable: boolean;
  boostRemainingSec: number;
  lastSavedAt: number;
  tutorialDone: boolean;
  reverseHintShown: boolean;
  settings: SettingsState;
}

export interface AnimConfig {
  people: {
    walk: { frames: string[]; fps: number };
    fling: { frames: string[]; fps: number; spin: boolean };
    land: { frames: string[]; ms: number };
    tint: PersonColor[];
  };
  ui: {
    press: { scale: number; ms: number };
    counter_pop: { scale: number; ms: number };
    popup_rise_px: number;
    popup_ms: number;
    reward_burst: { count: number; ms: number };
  };
  door: {
    dial_radius_px: number;
    dial_fade_ms: number;
    vibrate_each_quarter_turn_ms: number;
  };
}

export interface PeopleAtlasFrame {
  frame: { x: number; y: number; w: number; h: number };
  sourceSize: { w: number; h: number };
  spriteSourceSize: { x: number; y: number; w: number; h: number };
}

export interface PeopleAtlasJson {
  frames: Record<string, PeopleAtlasFrame>;
  meta: { image: string; size: { w: number; h: number } };
}
