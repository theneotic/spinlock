import {
  GAME_VERSION,
  GOALS,
  SIDE_EXTRA_SPECS,
  UPGRADE_SPECS,
  WORLD_CONFIG,
  getLevelTarget,
  getMotorRpm,
  getSideExtraCost,
  getStationStats,
  getUpgradeCost
} from '../config/balance';
import { CITIES } from '../config/cities';
import type { SaveData, SettingsState, SideExtraId, UpgradeId } from '../types';
import { formatDuration, formatNumber, formatWorldPct } from '../utils/format';

export interface HudCallbacks {
  onUpgrade: (id: UpgradeId) => boolean;
  onBuySideExtra: (id: SideExtraId) => boolean;
  onCollectGoal: () => void;
  onActivateBoost: () => void;
  onUnlockBusStop: () => boolean;
  onNextLevel: () => void;
  onSelectCity: (cityIndex: number) => void;
  onSettingsChange: (patch: Partial<SettingsState>) => void;
  onResetSave: () => void;
  onClaimOffline: (rings: number) => void;
  onClaimBalloon?: (rings: number) => void;
  onPlayTap?: () => void;
}

type ActiveModal =
  | { kind: 'none' }
  | { kind: 'upgrade'; id: UpgradeId }
  | { kind: 'boost' }
  | { kind: 'bus_unlock' }
  | { kind: 'extras' }
  | { kind: 'level_complete'; level: number; cashReward: number }
  | { kind: 'map'; selectedCityIndex: number }
  | { kind: 'settings'; confirmReset: boolean }
  | { kind: 'info'; title: string; body: string }
  | { kind: 'offline'; awaySec: number; rings: number }
  | { kind: 'balloon'; rings: number };

interface PopupEntry {
  el: HTMLDivElement;
  textEl: HTMLSpanElement;
  tagEl: HTMLSpanElement;
  active: boolean;
  amount: number;
  flung: boolean;
  x: number;
  y: number;
  expiresAt: number;
  createdAt: number;
}

/* ==========================================================================
   Glossy 3D-Shaded Inline SVG Icons (Warm Sunlit Tactile Palette)
   ========================================================================== */

const ICONS = {
  ring: `<svg viewBox="0 0 32 32" fill="none" aria-hidden="true">
    <defs>
      <linearGradient id="ringFace" x1="6" y1="4" x2="26" y2="27" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#FFE18A"/>
        <stop offset="45%" stop-color="#FFB336"/>
        <stop offset="100%" stop-color="#E6860E"/>
      </linearGradient>
      <linearGradient id="ringRim" x1="16" y1="18" x2="16" y2="30" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#C96F0A"/>
        <stop offset="100%" stop-color="#9A5000"/>
      </linearGradient>
    </defs>
    <circle cx="16" cy="17.8" r="12" fill="url(#ringRim)"/>
    <circle cx="16" cy="14.9" r="12" fill="url(#ringFace)"/>
    <circle cx="16" cy="14.9" r="11.2" stroke="#FFF4C8" stroke-width="1.3" opacity="0.72"/>
    <circle cx="16" cy="15.8" r="5.5" fill="#BE6806"/>
    <circle cx="16" cy="14.5" r="4.6" fill="#FBF7F2"/>
    <path d="M8.8 10.2A8.6 8.6 0 0 1 16.5 6.4" stroke="#FFFBE2" stroke-width="2.3" stroke-linecap="round" opacity="0.9"/>
    <circle cx="22.8" cy="10.2" r="1.3" fill="#FFF9DA" opacity="0.7"/>
  </svg>`,

  cash: `<svg viewBox="0 0 32 32" fill="none" aria-hidden="true">
    <defs>
      <linearGradient id="cashFace" x1="4" y1="7" x2="28" y2="23" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#74E07F"/>
        <stop offset="55%" stop-color="#47C45B"/>
        <stop offset="100%" stop-color="#2E9D41"/>
      </linearGradient>
    </defs>
    <g transform="rotate(-11 16 16)">
      <rect x="3" y="9.2" width="26" height="16" rx="3.8" fill="#1E7B30"/>
      <rect x="3" y="6.8" width="26" height="16" rx="3.8" fill="url(#cashFace)"/>
      <rect x="5.6" y="9.2" width="20.8" height="11.2" rx="2.1" stroke="#C5FAD0" stroke-width="1.35"/>
      <path d="M6.5 8.4H22" stroke="#E4FFEA" stroke-width="1.4" stroke-linecap="round" opacity="0.65"/>
      <circle cx="16" cy="14.8" r="4.4" fill="#238836"/>
      <circle cx="16" cy="14.8" r="3.8" stroke="#98F0A5" stroke-width="0.9" opacity="0.7"/>
      <text x="16" y="17.8" text-anchor="middle" fill="#FFFFFF" font-size="8.2" font-weight="900" font-family="system-ui, sans-serif">$</text>
    </g>
  </svg>`,

  gem: `<svg viewBox="0 0 32 32" fill="none" aria-hidden="true">
    <defs>
      <linearGradient id="gemTop" x1="6" y1="5" x2="26" y2="14" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#FFD9FE"/>
        <stop offset="55%" stop-color="#F27EF8"/>
        <stop offset="100%" stop-color="#D945E3"/>
      </linearGradient>
      <linearGradient id="gemBot" x1="16" y1="13" x2="16" y2="29" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#DC4BE6"/>
        <stop offset="100%" stop-color="#9B18A8"/>
      </linearGradient>
    </defs>
    <polygon points="9,6.5 23,6.5 29.2,13.4 16,28.8 2.8,13.4" fill="#7E128A"/>
    <polygon points="9,5.5 23,5.5 29,12.5 16,27.5 3,12.5" fill="url(#gemBot)"/>
    <polygon points="9,5.5 23,5.5 29,12.5 3,12.5" fill="url(#gemTop)"/>
    <polygon points="9,5.5 16,12.5 3,12.5" fill="#FFBEFD" opacity="0.88"/>
    <polygon points="9,5.5 23,5.5 16,12.5" fill="#FFE8FF" opacity="0.92"/>
    <polygon points="10.2,12.5 16,27.5 21.8,12.5" fill="#F27EF8" opacity="0.58"/>
    <path d="M10.5 7.4H19" stroke="#FFFFFF" stroke-width="1.5" stroke-linecap="round" opacity="0.85"/>
  </svg>`,

  gear: `<svg viewBox="0 0 44 44" fill="none" aria-hidden="true">
    <defs>
      <linearGradient id="shaftGrad" x1="19" y1="4" x2="25" y2="40" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#A87447"/>
        <stop offset="50%" stop-color="#7A4F2B"/>
        <stop offset="100%" stop-color="#56351A"/>
      </linearGradient>
      <linearGradient id="gearFace" x1="10" y1="8" x2="34" y2="34" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#FFD06E"/>
        <stop offset="48%" stop-color="#F59B23"/>
        <stop offset="100%" stop-color="#CF6F08"/>
      </linearGradient>
    </defs>
    <rect x="19" y="3.5" width="6" height="37" rx="3" fill="url(#shaftGrad)"/>
    <rect x="20.2" y="5" width="1.8" height="34" rx="0.9" fill="#D4A373" opacity="0.58"/>
    <g transform="translate(0 2.4)">
      <path d="M22 6l3.4 0 1 3.7 3.5 1.5 3.1-2 2.4 2.4-2 3.1 1.5 3.5 3.7 1v3.4l-3.7 1-1.5 3.5 2 3.1-2.4 2.4-3.1-2-3.5 1.5-1 3.7h-3.4l-1-3.7-3.5-1.5-3.1 2-2.4-2.4 2-3.1-1.5-3.5-3.7-1v-3.4l3.7-1 1.5-3.5-2-3.1 2.4-2.4 3.1 2 3.5-1.5 1-3.7z" fill="#A65200"/>
    </g>
    <path d="M22 6l3.4 0 1 3.7 3.5 1.5 3.1-2 2.4 2.4-2 3.1 1.5 3.5 3.7 1v3.4l-3.7 1-1.5 3.5 2 3.1-2.4 2.4-3.1-2-3.5 1.5-1 3.7h-3.4l-1-3.7-3.5-1.5-3.1 2-2.4-2.4 2-3.1-1.5-3.5-3.7-1v-3.4l3.7-1 1.5-3.5-2-3.1 2.4-2.4 3.1 2 3.5-1.5 1-3.7z" fill="url(#gearFace)" stroke="#B85F04" stroke-width="1.2" stroke-linejoin="round"/>
    <circle cx="22" cy="21" r="7.4" fill="#B85F04"/>
    <circle cx="22" cy="20.4" r="6.4" fill="#FBF7F2"/>
    <circle cx="22" cy="20.4" r="3.1" fill="#6E4423"/>
    <path d="M13.5 13.8A11 11 0 0 1 21 9.8" stroke="#FFF4C8" stroke-width="2" stroke-linecap="round" opacity="0.72"/>
  </svg>`,

  flywheel: `<svg viewBox="0 0 44 44" fill="none" aria-hidden="true">
    <defs>
      <linearGradient id="flyTop" x1="8" y1="18" x2="36" y2="30" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#FFC66B"/>
        <stop offset="50%" stop-color="#F57A2E"/>
        <stop offset="100%" stop-color="#C94518"/>
      </linearGradient>
      <linearGradient id="flySpindle" x1="20" y1="4" x2="24" y2="40" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#FFE6A3"/>
        <stop offset="50%" stop-color="#D49B3E"/>
        <stop offset="100%" stop-color="#8C5F1B"/>
      </linearGradient>
    </defs>
    <rect x="19.6" y="4" width="4.8" height="36" rx="2.4" fill="url(#flySpindle)"/>
    <ellipse cx="22" cy="28.6" rx="15" ry="6.2" fill="#9E2D12"/>
    <ellipse cx="22" cy="25.2" rx="15" ry="6.2" fill="url(#flyTop)"/>
    <ellipse cx="22" cy="24.5" rx="10.2" ry="3.7" fill="#FFAE63"/>
    <path d="M11.5 23.2A11.8 4.4 0 0 1 25 20.4" stroke="#FFF3CC" stroke-width="2" stroke-linecap="round" opacity="0.75"/>
    <path d="M12.5 16.2L22 9.2l9.5 7" stroke="#E07D16" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" opacity="0.58"/>
    <ellipse cx="22" cy="24.3" rx="3.4" ry="1.8" fill="#7D4F12"/>
    <rect x="20.2" y="5" width="1.6" height="17" rx="0.8" fill="#FFF2CA" opacity="0.8"/>
  </svg>`,

  motor: `<svg viewBox="0 0 44 44" fill="none" aria-hidden="true">
    <defs>
      <linearGradient id="motorBody" x1="8" y1="9" x2="36" y2="31" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#FFD470"/>
        <stop offset="45%" stop-color="#F5A123"/>
        <stop offset="100%" stop-color="#CC7208"/>
      </linearGradient>
    </defs>
    <rect x="4" y="17.5" width="5.5" height="9" rx="2" fill="#7A6D62"/>
    <rect x="34.5" y="19" width="5.5" height="6" rx="1.6" fill="#4E433B"/>
    <rect x="8.5" y="13" width="27" height="20" rx="6" fill="#9E5200"/>
    <rect x="8.5" y="10.2" width="27" height="20" rx="6" fill="url(#motorBody)" stroke="#B86204" stroke-width="1"/>
    <rect x="12" y="12.2" width="19" height="3" rx="1.5" fill="#FFF2C2" opacity="0.68"/>
    <path d="M15 30v3.2M29 30v3.2" stroke="#6E4423" stroke-width="2.8" stroke-linecap="round"/>
    <path d="M23.8 11.6L16.5 21.8h4.8l-1.5 6.4 7.3-10.2h-4.8l1.5-6.4z" fill="#FFF9DE" stroke="#B85F04" stroke-width="1" stroke-linejoin="round"/>
  </svg>`,

  blades: `<svg viewBox="0 0 44 44" fill="none" aria-hidden="true">
    <defs>
      <linearGradient id="bladeArrow" x1="26" y1="5" x2="40" y2="18" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#FFD270"/>
        <stop offset="100%" stop-color="#F5901E"/>
      </linearGradient>
    </defs>
    <circle cx="22" cy="23.8" r="16.2" fill="#C7BEB3"/>
    <circle cx="22" cy="22" r="16.2" fill="#FBF7F2" stroke="#26211D" stroke-width="3.2"/>
    <g transform="rotate(45 22 22)">
      <rect x="19.6" y="7.5" width="4.8" height="29" rx="2.4" fill="#26211D"/>
      <rect x="7.5" y="19.6" width="29" height="4.8" rx="2.4" fill="#26211D"/>
    </g>
    <circle cx="22" cy="22" r="4.8" fill="#F59B23" stroke="#26211D" stroke-width="1.8"/>
    <path d="M27.5 6.5A17.8 17.8 0 0 1 39.2 18" stroke="url(#bladeArrow)" stroke-width="3.4" stroke-linecap="round"/>
    <path d="M35.5 16.5l4.2 3.2 1.2-5.1" fill="#F5901E"/>
  </svg>`,

  station: `<svg viewBox="0 0 44 44" fill="none" aria-hidden="true">
    <defs>
      <linearGradient id="subFace" x1="10" y1="4" x2="34" y2="33" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#FFD170"/>
        <stop offset="55%" stop-color="#F59B23"/>
        <stop offset="100%" stop-color="#CE7208"/>
      </linearGradient>
    </defs>
    <rect x="10" y="6.5" width="24" height="26.5" rx="6.5" fill="#9E5200"/>
    <rect x="10" y="4" width="24" height="26.5" rx="6.5" fill="url(#subFace)" stroke="#B86204" stroke-width="1"/>
    <rect x="13.5" y="9" width="17" height="10" rx="2.8" fill="#D4F0FF" stroke="#FFFFFF" stroke-width="1.2"/>
    <path d="M15.5 11.2h6.5" stroke="#FFFFFF" stroke-width="1.6" stroke-linecap="round" opacity="0.85"/>
    <circle cx="16.5" cy="24.5" r="2.3" fill="#FFF7CC"/>
    <circle cx="27.5" cy="24.5" r="2.3" fill="#FFF7CC"/>
    <path d="M14.5 33l-3.4 6M29.5 33l3.4 6" stroke="#4F453D" stroke-width="2.8" stroke-linecap="round"/>
    <path d="M12.5 36.2h19" stroke="#8C7D70" stroke-width="2.2" stroke-linecap="round"/>
  </svg>`,

  shop: `<svg viewBox="0 0 38 38" fill="none" aria-hidden="true">
    <defs>
      <linearGradient id="awningGrad" x1="4" y1="6" x2="34" y2="16" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#FF9F4A"/>
        <stop offset="100%" stop-color="#DE5D18"/>
      </linearGradient>
    </defs>
    <rect x="6.5" y="16" width="25" height="16.5" rx="3.2" fill="#FFF6E5" stroke="#8A4D10" stroke-width="2"/>
    <rect x="14.5" y="21.5" width="9" height="11" rx="1.6" fill="#C97324"/>
    <path d="M4.2 14.8l2.8-8.2h24l2.8 8.2a3.7 3.7 0 0 1-7.4 0 3.7 3.7 0 0 1-7.4 0 3.7 3.7 0 0 1-7.4 0 3.7 3.7 0 0 1-7.4 0z" fill="url(#awningGrad)" stroke="#8A3D08" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M11.6 6.8l-1 8M19 6.8v8M26.4 6.8l1 8" stroke="#FFF4DC" stroke-width="2.1" opacity="0.72"/>
  </svg>`,

  arrow_up_dark: `<svg viewBox="0 0 28 28" fill="none" aria-hidden="true">
    <path d="M14 21.5V7m0 0L7.5 13.5M14 7l6.5 6.5" stroke="#2B241E" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`,

  home_up: `<svg viewBox="0 0 36 36" fill="none" aria-hidden="true">
    <path d="M6 17L18 7l12 10" stroke="#2B241E" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
    <path d="M9.5 16v12a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2V16" fill="#F59B23" stroke="#2B241E" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M18 25.5v-8m0 0l-4 4m4-4l4 4" stroke="#FFFFFF" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`,

  menu: `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <rect x="3" y="5" width="18" height="3" rx="1.5" fill="#2F2A26"/>
    <rect x="3" y="10.5" width="18" height="3" rx="1.5" fill="#2F2A26"/>
    <rect x="3" y="16" width="18" height="3" rx="1.5" fill="#2F2A26"/>
  </svg>`,

  hand: `<svg viewBox="0 0 38 38" fill="none" aria-hidden="true">
    <defs>
      <linearGradient id="handSkin" x1="10" y1="4" x2="28" y2="34" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#FFEAD0"/>
        <stop offset="100%" stop-color="#F6C898"/>
      </linearGradient>
    </defs>
    <path d="M15.8 4.4a2.9 2.9 0 0 1 2.9 2.9v9.4h1.3a2.6 2.6 0 0 1 2.6 2.6v.5h1a2.5 2.5 0 0 1 2.5 2.5v.6h.8a2.4 2.4 0 0 1 2.4 2.4v2.6c0 4.4-3.5 7.8-7.9 7.8h-4c-3.2 0-6-1.9-7.3-4.9l-2.4-5.9a2.4 2.4 0 0 1 1.5-3.1c1-.4 2.3.1 2.8 1.2l1.2 2.2V7.3a2.9 2.9 0 0 1 2.6-2.9z" fill="url(#handSkin)" stroke="#2B241E" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M15.6 7.8v5.5" stroke="#FFF7EB" stroke-width="1.4" stroke-linecap="round" opacity="0.8"/>
  </svg>`,

  clapper: `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <rect x="2.5" y="9" width="19" height="12" rx="2.6" fill="#2F2A26"/>
    <rect x="2.5" y="4" width="19" height="5.5" rx="1.6" fill="#3D3732"/>
    <path d="M6 4l3 5.5M12 4l3 5.5M18 4l2.5 4.8" stroke="#FFFFFF" stroke-width="2"/>
    <polygon points="10,12 16,15 10,18" fill="#FFFFFF"/>
  </svg>`,

  checkered_flag: `<svg viewBox="0 0 56 56" fill="none" aria-hidden="true">
    <line x1="14" y1="9" x2="14" y2="48" stroke="#2B241E" stroke-width="4.2" stroke-linecap="round"/>
    <path d="M15 12c7-3 14 3 21 0s9-2 11 0v20c-2-2-4-3-11 0s-14-3-21 0V12z" fill="#FFFFFF" stroke="#2B241E" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M15 12h7v6.5h-7zM29 13h7v6.5h-7zM22 18.5h7V25h-7zM36 12.5h9V19h-9zM15 25h7v6.5h-7zM29 25h7v6.5h-7zM36 19h9v6.5h-9z" fill="#2B241E"/>
    <circle cx="14" cy="9" r="3" fill="#F59B23"/>
  </svg>`,

  lock: `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <rect x="5" y="10" width="14" height="10.5" rx="3" fill="#7A6E62"/>
    <path d="M8 10V7.5a4 4 0 1 1 8 0V10" stroke="#5A5046" stroke-width="2.6" stroke-linecap="round"/>
    <circle cx="12" cy="15.2" r="1.7" fill="#FBF7F2"/>
  </svg>`,

  check: `<svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <path d="M3.2 8.4L6.6 11.8L12.8 4.8" stroke="#FFFFFF" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`,

  landmark_arch: `<svg viewBox="0 0 18 18" fill="none" aria-hidden="true">
    <path d="M3 15V6.5h12V15h-3.2v-4.2a2.8 2.8 0 0 0-5.6 0V15H3z" fill="currentColor"/>
    <rect x="2" y="4.2" width="14" height="2.2" rx="0.8" fill="currentColor"/>
  </svg>`,

  landmark_tower: `<svg viewBox="0 0 18 18" fill="none" aria-hidden="true">
    <path d="M9 1.6l1.3 4.2h1.6l.6 4.4h1.1l.8 5.2H3.6l.8-5.2h1.1l.6-4.4h1.6L9 1.6z" fill="currentColor"/>
    <rect x="2.2" y="14.6" width="13.6" height="1.8" rx="0.9" fill="currentColor"/>
  </svg>`,

  landmark_dome: `<svg viewBox="0 0 18 18" fill="none" aria-hidden="true">
    <circle cx="9" cy="3.6" r="1.2" fill="currentColor"/>
    <path d="M3.4 11.6a5.6 5.6 0 0 1 11.2 0H3.4z" fill="currentColor"/>
    <rect x="2" y="12.2" width="14" height="3.2" rx="1" fill="currentColor"/>
  </svg>`,

  landmark_bridge: `<svg viewBox="0 0 18 18" fill="none" aria-hidden="true">
    <rect x="1.8" y="10.2" width="14.4" height="2.2" rx="0.8" fill="currentColor"/>
    <path d="M4.2 10.6V5.4M13.8 10.6V5.4" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
    <path d="M2.2 8.2Q9 4.2 15.8 8.2" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" fill="none"/>
    <path d="M4.2 12.4v2.6M13.8 12.4v2.6" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>
  </svg>`,

  star: `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M12 2.4l2.9 6 6.6.9-4.8 4.6 1.2 6.6L12 17.3l-5.9 3.2 1.2-6.6-4.8-4.6 6.6-.9L12 2.4z" fill="#F59B23" stroke="#D97E0B" stroke-width="1" stroke-linejoin="round"/>
  </svg>`,

  star_empty: `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M12 2.4l2.9 6 6.6.9-4.8 4.6 1.2 6.6L12 17.3l-5.9 3.2 1.2-6.6-4.8-4.6 6.6-.9L12 2.4z" fill="#E5DCD0"/>
  </svg>`,

  arrow_up_white: `<svg viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <path d="M8 13V3.5m0 0L4 7.5m4-4l4 4" stroke="#FFFFFF" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
  </svg>`,

  close: `<svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
    <path d="M5 5l10 10M15 5L5 15" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>
  </svg>`,

  clock: `<svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
    <circle cx="10" cy="10" r="7.5" stroke="#7A6E62" stroke-width="2"/>
    <path d="M10 6v4.2l2.8 1.6" stroke="#7A6E62" stroke-width="2" stroke-linecap="round"/>
  </svg>`,

  people: `<svg viewBox="0 0 20 20" fill="none" aria-hidden="true">
    <circle cx="10" cy="6.5" r="3" fill="#7A6E62"/>
    <path d="M4.5 16.5c0-2.8 2.4-4.8 5.5-4.8s5.5 2 5.5 4.8" fill="#7A6E62"/>
  </svg>`,

  bolt: `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <path d="M13 2L4 14h6.5l-1.5 8 9-12h-6.5L13 2z" fill="#F59B23" stroke="#C96F0A" stroke-width="1" stroke-linejoin="round"/>
  </svg>`,

  map: `<svg viewBox="0 0 28 28" fill="none" aria-hidden="true">
    <defs>
      <linearGradient id="mapLeft" x1="3" y1="5" x2="11" y2="23" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#DDF1DF"/>
        <stop offset="100%" stop-color="#A8D1AE"/>
      </linearGradient>
      <linearGradient id="mapMid" x1="10" y1="4" x2="18" y2="24" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#B8DCB9"/>
        <stop offset="100%" stop-color="#87BA8F"/>
      </linearGradient>
      <linearGradient id="mapRight" x1="17" y1="4" x2="25" y2="23" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#DDF1DF"/>
        <stop offset="100%" stop-color="#A8D1AE"/>
      </linearGradient>
    </defs>
    <path d="M10.5 21.5L3.5 24.5V7.5L10.5 4.5V21.5Z" fill="url(#mapLeft)" stroke="#3D6B44" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M17.5 24.5L10.5 21.5V4.5L17.5 7.5V24.5Z" fill="url(#mapMid)" stroke="#3D6B44" stroke-width="1.8" stroke-linejoin="round"/>
    <path d="M24.5 21.5L17.5 24.5V7.5L24.5 4.5V21.5Z" fill="url(#mapRight)" stroke="#3D6B44" stroke-width="1.8" stroke-linejoin="round"/>
    <circle cx="14" cy="14" r="2.2" fill="#F59B23" stroke="#FFFFFF" stroke-width="1"/>
  </svg>`,

  settings: `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true">
    <circle cx="12" cy="12" r="3.2" stroke="#5A5046" stroke-width="2.4"/>
    <path d="M12 2.5v2.6M12 18.9v2.6M4.8 6l2.1 1.5M17.1 16.5l2.1 1.5M2.5 12h2.6M18.9 12h2.6M4.8 18l2.1-1.5M17.1 7.5l2.1-1.5" stroke="#5A5046" stroke-width="2.4" stroke-linecap="round"/>
  </svg>`,

  balloon: `<svg viewBox="0 0 36 42" fill="none" aria-hidden="true">
    <defs>
      <linearGradient id="balCenter" x1="18" y1="3" x2="18" y2="27" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#FFE478"/>
        <stop offset="100%" stop-color="#FF9B26"/>
      </linearGradient>
      <linearGradient id="balLeft" x1="6" y1="8" x2="15" y2="26" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#FF7AC6"/>
        <stop offset="100%" stop-color="#D9459F"/>
      </linearGradient>
      <linearGradient id="balRight" x1="21" y1="8" x2="30" y2="26" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stop-color="#7EE8FA"/>
        <stop offset="100%" stop-color="#3BA8E8"/>
      </linearGradient>
    </defs>
    <path d="M14.5 27.5L15.4 33M21.5 27.5L20.6 33" stroke="#6E4726" stroke-width="1.4" stroke-linecap="round"/>
    <rect x="14" y="33" width="8" height="6" rx="1.6" fill="#C98A4B" stroke="#784C21" stroke-width="1.2"/>
    <path d="M14 35.4H22" stroke="#8C5927" stroke-width="1"/>
    <path d="M18 3C10.5 3 5.5 8.6 5.5 15.2C5.5 21.4 11.4 25.8 14.3 27.6H21.7C24.6 25.8 30.5 21.4 30.5 15.2C30.5 8.6 25.5 3 18 3Z" fill="url(#balCenter)" stroke="#8F3F75" stroke-width="1.2"/>
    <path d="M18 3C11.2 3 5.5 8.6 5.5 15.2C5.5 21.4 11.4 25.8 14.3 27.6H15.6C13.4 23.6 12.1 19.3 12.1 14.8C12.1 9.6 14.6 5 18 3Z" fill="url(#balLeft)"/>
    <path d="M18 3C24.8 3 30.5 8.6 30.5 15.2C30.5 21.4 24.6 25.8 21.7 27.6H20.4C22.6 23.6 23.9 19.3 23.9 14.8C23.9 9.6 21.4 5 18 3Z" fill="url(#balRight)"/>
    <path d="M14.3 27.6H21.7" stroke="#7E3566" stroke-width="1.4" stroke-linecap="round"/>
    <path d="M10.4 9.2A7.8 7.8 0 0 1 15.2 5.4" stroke="#FFFFFF" stroke-width="1.7" stroke-linecap="round" opacity="0.72"/>
  </svg>`,

  logo_x: `<svg viewBox="0 0 64 64" fill="none" aria-hidden="true">
    <circle cx="32" cy="32" r="26" stroke="#E5DCD0" stroke-width="4.5"/>
    <g transform="rotate(45 32 32)">
      <rect x="27" y="8" width="10" height="48" rx="5" fill="#F59B23"/>
      <rect x="8" y="27" width="48" height="10" rx="5" fill="#F59B23"/>
    </g>
    <circle cx="32" cy="32" r="7.5" fill="#FBF7F2" stroke="#D97E0B" stroke-width="3.5"/>
  </svg>`
} as const;

const UPGRADE_ICONS: Record<UpgradeId, string> = {
  gear: ICONS.gear,
  flywheel: ICONS.flywheel,
  motor: ICONS.motor,
  station: ICONS.station,
  blades: ICONS.blades
};

const SIDE_EXTRA_ICONS: Record<SideExtraId, string> = {
  swipe_boost: ICONS.gear,
  trip_speed: ICONS.people,
  lucky_fling: ICONS.gem,
  vip_crowd: ICONS.cash
};

const LANDMARK_INFO: Record<
  'arch' | 'tower' | 'dome' | 'bridge',
  { label: string; icon: string; feature: string }
> = {
  arch: {
    label: 'Arch',
    icon: ICONS.landmark_arch,
    feature: 'Grand Archway plaza centerpiece'
  },
  tower: {
    label: 'Tower',
    icon: ICONS.landmark_tower,
    feature: 'Iconic skyline Tower monument'
  },
  dome: {
    label: 'Dome',
    icon: ICONS.landmark_dome,
    feature: 'Classic domed Pavilion landmark'
  },
  bridge: {
    label: 'Bridge',
    icon: ICONS.landmark_bridge,
    feature: 'Signature riverfront Bridge view'
  }
};

function getExtraBtnColor(currency: 'rings' | 'cash' | 'gems'): 'orange' | 'green' | 'purple' {
  if (currency === 'cash') return 'green';
  if (currency === 'gems') return 'purple';
  return 'orange';
}

// Dynamic bottom dock order: 3 buttons on Lv. 1 (Gear, Flywheel, Motor), 4 on Lv. 2+ (+ Door Blades)
const DOCK_ORDER: UpgradeId[] = ['gear', 'flywheel', 'motor', 'blades'];
const ALL_UPGRADE_IDS: UpgradeId[] = ['gear', 'flywheel', 'motor', 'station', 'blades'];
const SIDE_EXTRA_ORDER: SideExtraId[] = ['swipe_boost', 'trip_speed', 'lucky_fling', 'vip_crowd'];

const TOTAL_CITY_SLOTS = 240; // 4 maps × 60 cities
const CITIES_PER_MAP = 60;

const POPUP_POOL_SIZE = 18;
const POPUP_MERGE_DIST_PX = 56;
const POPUP_MERGE_WINDOW_MS = 260;
const POPUP_LIFE_MS = 820;

const DOCK_SHORT_LABELS: Record<UpgradeId, string> = {
  gear: 'Gear',
  flywheel: 'Flywheel',
  motor: 'Motor',
  station: 'Subway',
  blades: 'Door Blades'
};

/**
 * Generates a soft mint/sage-green rounded world map SVG with dashed curved flight routes.
 */
function buildMintWorldMapSvg(): string {
  const routes: string[] = [];
  for (let i = 0; i < CITIES.length - 1; i++) {
    const a = CITIES[i];
    const b = CITIES[i + 1];
    const ax = a.x;
    const ay = a.y * 0.56;
    const bx = b.x;
    const by = b.y * 0.56;
    const mx = (ax + bx) * 0.5;
    const my = Math.min(ay, by) - Math.min(9, Math.hypot(bx - ax, by - ay) * 0.22);
    routes.push(
      `<path d="M ${ax.toFixed(1)} ${ay.toFixed(1)} Q ${mx.toFixed(1)} ${my.toFixed(1)} ${bx.toFixed(1)} ${by.toFixed(1)}" />`
    );
  }

  return `
    <svg viewBox="0 0 100 56" preserveAspectRatio="none" aria-hidden="true">
      <g fill="#CDE3CE" stroke="#B7D2B9" stroke-width="0.4" stroke-linejoin="round">
        <!-- North America -->
        <path d="M8,10 Q14,6 24,8 Q30,10 29,16 Q25,20 26,25 Q22,28 19,25 Q14,22 10,18 Z"/>
        <!-- Greenland -->
        <ellipse cx="36" cy="8.5" rx="5.5" ry="3.2"/>
        <!-- South America -->
        <path d="M25,30 Q32,29 35,34 Q36,41 32,48 Q29,51 27,46 Q24,40 24,35 Z"/>
        <!-- Europe -->
        <path d="M43,12 Q49,9 55,12 Q57,16 53,19 Q48,21 43,19 Z"/>
        <!-- Africa -->
        <path d="M44,23 Q52,21 58,25 Q61,32 57,41 Q53,46 50,42 Q47,36 44,30 Z"/>
        <!-- Asia -->
        <path d="M56,11 Q70,7 84,12 Q91,17 86,25 Q79,30 72,29 Q64,29 58,23 Q55,17 56,11 Z"/>
        <!-- SE Asia & Japan -->
        <ellipse cx="86" cy="21" rx="2.4" ry="3.4"/>
        <ellipse cx="77" cy="32" rx="4.5" ry="2.2"/>
        <!-- Australia -->
        <path d="M80,38 Q88,36 93,40 Q94,46 88,48 Q82,48 79,43 Z"/>
      </g>
      <g fill="none" stroke="rgba(43,36,30,0.34)" stroke-width="0.6" stroke-dasharray="1.6 1.5" stroke-linecap="round">
        ${routes.join('')}
      </g>
    </svg>
  `;
}

const WORLD_MAP_SVG = buildMintWorldMapSvg();

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildConfettiHtml(): string {
  const colors = ['#F59B23', '#78E063', '#80C5FA', '#DF4CE8', '#FFD166', '#47C45B'];
  const pieces: string[] = [];
  for (let i = 0; i < 16; i++) {
    const cx = -150 + (i / 15) * 300;
    const cdx = (i % 2 === 0 ? 1 : -1) * (12 + (i % 4) * 9);
    const delay = (i % 5) * 0.22;
    const rot = (i % 2 === 0 ? 1 : -1) * (180 + (i % 3) * 110);
    const color = colors[i % colors.length];
    pieces.push(
      `<span class="confetti-piece" style="--cx:${cx.toFixed(0)}px;--cdx:${cdx}px;--crot:${rot}deg;background:${color};animation-delay:${delay.toFixed(2)}s"></span>`
    );
  }
  return pieces.join('');
}

export class HudController {
  private readonly callbacks: HudCallbacks;
  private readonly loadingEl: HTMLElement;
  private readonly fxLayer: HTMLElement;
  private readonly hudLayer: HTMLElement;
  private readonly modalLayer: HTMLElement;

  // Loading ref
  private loadingFillEl!: HTMLDivElement;

  // Top bar refs
  private ringsValEl!: HTMLSpanElement;
  private cashValEl!: HTMLSpanElement;
  private gemsValEl!: HTMLSpanElement;
  private levelFillEl!: HTMLDivElement;
  private lvBadgeNumEl!: HTMLSpanElement;
  private mapFabLvEl!: HTMLSpanElement;
  private menuPopoverEl!: HTMLDivElement;
  private menuOpen = false;

  // Floating balloon offer pill refs
  private balloonPillBtn!: HTMLButtonElement;
  private balloonRewardEl!: HTMLSpanElement;
  private balloonTimerEl!: HTMLSpanElement;
  private currentBalloonOffer: { rings: number; secondsLeft: number } | null = null;

  // Goal card refs
  private goalCardEl!: HTMLDivElement;
  private goalIconBoxEl!: HTMLDivElement;
  private goalLabelEl!: HTMLSpanElement;
  private goalBarFillEl!: HTMLDivElement;
  private goalProgressTxtEl!: HTMLSpanElement;
  private goalRewardChipEl!: HTMLSpanElement;
  private goalCollectWrapEl!: HTMLDivElement;
  private goalCollectRewardEl!: HTMLSpanElement;
  private goalFinishBtn!: HTMLButtonElement;
  private finishReady = false;
  private finishCashReward: number = WORLD_CONFIG.levelCompleteCashReward;

  // World-anchored badges & last screen coordinates for speech bubbles
  private stationBadgeBtn!: HTMLButtonElement;
  private busBadgeBtn!: HTMLButtonElement;
  private lastStationPos = { x: 0, y: 0, valid: false };
  private lastBusPos = { x: 0, y: 0, valid: false };

  // Place transition splash
  private placeSplashEl: HTMLDivElement | null = null;
  private placeSplashTimer: number | null = null;
  private placeSplashFadeTimer: number | null = null;

  // Crank hint refs
  private crankHintEl!: HTMLDivElement;
  private crankHintTextEl!: HTMLSpanElement;

  // Floating buttons & boost chip refs
  private boostChipBtn!: HTMLButtonElement;
  private boostLabelEl!: HTMLSpanElement;
  private boostTimerEl!: HTMLSpanElement;
  private upFabBtn!: HTMLButtonElement;
  private upBadgeEl!: HTMLDivElement;
  private shopFabBtn!: HTMLButtonElement;
  private shopBadgeEl!: HTMLDivElement;

  // Dock tray & slot refs (3 -> 4 dynamic)
  private dockTrayEl!: HTMLDivElement;
  private dockSlotEls: Partial<Record<UpgradeId, HTMLButtonElement>> = {};
  private dockUpBadgeEls: Partial<Record<UpgradeId, HTMLDivElement>> = {};
  private dockCostEls: Partial<Record<UpgradeId, HTMLDivElement>> = {};

  // Toast ref
  private toastEl: HTMLDivElement | null = null;
  private toastTimer: number | null = null;

  // Pop animation caches
  private lastRings = -1;
  private lastCash = -1;
  private lastGems = -1;

  // State & modals
  private latestSave: SaveData | null = null;
  private activeModal: ActiveModal = { kind: 'none' };
  private modalKey = '';

  // Pooled ring popups
  private popupPool: PopupEntry[] = [];

  // Global close handler for menu popover
  private readonly docClickHandler: (e: PointerEvent) => void;

  constructor(callbacks: HudCallbacks) {
    this.callbacks = callbacks;
    this.loadingEl = document.getElementById('loading-screen')!;
    this.fxLayer = document.getElementById('fx-layer')!;
    this.hudLayer = document.getElementById('hud-layer')!;
    this.modalLayer = document.getElementById('modal-layer')!;

    this.buildLoadingScreen();
    this.buildHud();
    this.initPopupPool();

    this.docClickHandler = (e: PointerEvent) => {
      if (!this.menuOpen) return;
      const target = e.target as HTMLElement | null;
      if (target && !this.menuPopoverEl.contains(target) && !target.closest('#btn-top-menu')) {
        this.menuOpen = false;
        this.menuPopoverEl.classList.add('hidden');
      }
    };
    document.addEventListener('pointerdown', this.docClickHandler);
  }

  public dispose(): void {
    document.removeEventListener('pointerdown', this.docClickHandler);
    if (this.toastTimer !== null) {
      window.clearTimeout(this.toastTimer);
      this.toastTimer = null;
    }
    if (this.placeSplashTimer !== null) {
      window.clearTimeout(this.placeSplashTimer);
      this.placeSplashTimer = null;
    }
    if (this.placeSplashFadeTimer !== null) {
      window.clearTimeout(this.placeSplashFadeTimer);
      this.placeSplashFadeTimer = null;
    }
    if (this.placeSplashEl) {
      this.placeSplashEl.remove();
      this.placeSplashEl = null;
    }
  }

  /* ========================================================================
     1. Loading Screen (Warm Cream #F3ECE1 + Spinning Orange 4-Blade X)
     ======================================================================== */

  private buildLoadingScreen(): void {
    this.loadingEl.innerHTML = `
      <div class="loading-wrap">
        <div class="loading-logo">
          <div class="loading-logo-spinner">${ICONS.logo_x}</div>
        </div>
        <h1 class="loading-title">SPINLOCK</h1>
        <div class="loading-bar-track">
          <div class="loading-bar-fill"></div>
        </div>
        <span class="loading-version">${GAME_VERSION}</span>
      </div>
    `;
    this.loadingFillEl = this.loadingEl.querySelector('.loading-bar-fill') as HTMLDivElement;
  }

  public setLoadingProgress(progress01: number): void {
    const pct = Math.max(0, Math.min(1, progress01)) * 100;
    this.loadingFillEl.style.width = `${pct.toFixed(1)}%`;
  }

  public hideLoadingScreen(): void {
    this.setLoadingProgress(1);
    window.setTimeout(() => {
      this.loadingEl.classList.add('fade-out');
      window.setTimeout(() => {
        if (this.loadingEl.classList.contains('fade-out')) {
          this.loadingEl.style.display = 'none';
        }
      }, 450);
    }, 180);
  }

  /* ========================================================================
     2. Main HUD Shell
     ======================================================================== */

  private buildHud(): void {
    this.hudLayer.innerHTML = `
      <div class="hud-shell">
        <div class="hud-top">
          <div class="top-bar-row">
            <div class="currency-group">
              <div class="currency-pill">
                <span class="currency-icon">${ICONS.ring}</span>
                <span class="currency-val" id="val-rings">0</span>
                <button class="currency-plus-btn pressable" id="plus-rings" type="button" aria-label="Boost income">+</button>
              </div>
              <div class="currency-pill">
                <span class="currency-icon">${ICONS.cash}</span>
                <span class="currency-val" id="val-cash">0</span>
                <button class="currency-plus-btn pressable" id="plus-cash" type="button" aria-label="Side Extras">+</button>
              </div>
              <div class="currency-pill">
                <span class="currency-icon">${ICONS.gem}</span>
                <span class="currency-val" id="val-gems">0</span>
                <button class="currency-plus-btn pressable" id="plus-gems" type="button" aria-label="Gems info">+</button>
              </div>
            </div>
            <button class="top-menu-btn pressable" id="btn-top-menu" type="button" aria-label="Menu">
              ${ICONS.menu}
            </button>
          </div>

          <div class="level-progress-wrap">
            <div class="level-progress-track">
              <div class="level-progress-fill" id="level-progress-fill"></div>
            </div>
            <span class="lv-subtle-pill" id="lv-subtle-pill">Lv. <span id="lv-badge-num">1</span></span>
          </div>

          <div class="top-sub-row">
            <div class="goal-card" id="goal-card">
              <div class="goal-icon-box" id="goal-icon-box">${ICONS.star}</div>
              <div class="goal-body">
                <span class="goal-label" id="goal-label">Guide 3 people through</span>
                <div class="goal-meta-row">
                  <div class="goal-bar-track">
                    <div class="goal-bar-fill" id="goal-bar-fill"></div>
                  </div>
                  <span class="goal-progress-txt" id="goal-progress-txt">0/3</span>
                </div>
              </div>
              <span class="goal-reward-chip" id="goal-reward-chip"></span>
            </div>

            <div class="goal-collect-wrap hidden" id="goal-collect-wrap">
              <button class="goal-collect-btn pressable" id="btn-goal-collect" type="button">
                <span>Collect!</span>
                <span class="goal-collect-reward" id="goal-collect-reward"></span>
              </button>
              <span class="goal-hand-hint">${ICONS.hand}</span>
            </div>

            <button class="goal-finish-btn hidden pressable" id="btn-goal-finish" type="button">
              <span>Finish · +${WORLD_CONFIG.levelCompleteCashReward} cash</span>
            </button>

            <button class="map-fab-btn pressable" id="btn-map-fab" type="button" aria-label="Open City Map">
              ${ICONS.map}
              <span class="map-fab-lv-badge" id="map-fab-lv">Lv. 1</span>
            </button>
          </div>

          <button class="balloon-offer-pill hidden pressable" id="btn-balloon-offer" type="button" aria-label="Hot air balloon ring offer">
            <span class="balloon-offer-icon">${ICONS.balloon}</span>
            <span class="balloon-offer-body">
              <span class="balloon-offer-reward">
                <span class="balloon-offer-ring">${ICONS.ring}</span>
                <span id="balloon-offer-val">0</span>
              </span>
              <span class="balloon-offer-timer" id="balloon-offer-timer">0s</span>
            </span>
          </button>

          <div class="menu-popover hidden" id="menu-popover">
            <button class="menu-popover-item pressable" id="menu-map" type="button">
              <span class="menu-popover-icon">${ICONS.map}</span>
              <span>City Map</span>
            </button>
            <button class="menu-popover-item pressable" id="menu-extras" type="button">
              <span class="menu-popover-icon">${ICONS.shop}</span>
              <span>Upgrades</span>
            </button>
            <button class="menu-popover-item pressable" id="menu-settings" type="button">
              <span class="menu-popover-icon">${ICONS.settings}</span>
              <span>Settings</span>
            </button>
          </div>
        </div>

        <div class="crank-hint hidden" id="crank-hint">
          <span id="crank-hint-text">Turn the wheel</span>
        </div>

        <div class="hud-bottom">
          <div class="above-dock-row">
            <div class="fab-slot-left">
              <button class="fab-btn shop-fab hidden pressable" id="btn-shop-fab" type="button" aria-label="Shop & Extras">
                ${ICONS.shop}
                <div class="fab-badge-dot hidden" id="shop-badge-dot">${ICONS.arrow_up_white}</div>
              </button>
            </div>

            <div class="boost-stack">
              <button class="boost-chip inactive pressable" id="btn-boost-chip" type="button">
                <span class="boost-chip-clapper" aria-hidden="true">${ICONS.clapper}</span>
                <span class="boost-chip-coin">${ICONS.ring}</span>
                <span class="boost-chip-label" id="boost-chip-label">+5 min · x2 ring income</span>
              </button>
              <span class="boost-timer-pill hidden" id="boost-timer-pill">5m 00s</span>
            </div>

            <div class="fab-slot-right">
              <button class="fab-btn up-fab pressable" id="btn-up-fab" type="button" aria-label="Quick Upgrade">
                ${ICONS.arrow_up_dark}
                <div class="fab-badge-dot hidden" id="up-badge-dot">${ICONS.arrow_up_white}</div>
              </button>
            </div>
          </div>

          <div class="dock-tray cols-3" id="dock-tray"></div>
        </div>
      </div>

      <button class="world-badge world-badge-station hidden pressable" id="world-badge-station" type="button" aria-label="Upgrade Subway">
        ${ICONS.arrow_up_white}
      </button>
      <button class="world-badge world-badge-bus hidden pressable" id="world-badge-bus" type="button" aria-label="Unlock Bus Stop">
        ${ICONS.lock}
      </button>
    `;

    // Bind refs
    this.ringsValEl = this.hudLayer.querySelector('#val-rings') as HTMLSpanElement;
    this.cashValEl = this.hudLayer.querySelector('#val-cash') as HTMLSpanElement;
    this.gemsValEl = this.hudLayer.querySelector('#val-gems') as HTMLSpanElement;
    this.levelFillEl = this.hudLayer.querySelector('#level-progress-fill') as HTMLDivElement;
    this.lvBadgeNumEl = this.hudLayer.querySelector('#lv-badge-num') as HTMLSpanElement;
    this.mapFabLvEl = this.hudLayer.querySelector('#map-fab-lv') as HTMLSpanElement;
    this.menuPopoverEl = this.hudLayer.querySelector('#menu-popover') as HTMLDivElement;

    this.balloonPillBtn = this.hudLayer.querySelector('#btn-balloon-offer') as HTMLButtonElement;
    this.balloonRewardEl = this.hudLayer.querySelector('#balloon-offer-val') as HTMLSpanElement;
    this.balloonTimerEl = this.hudLayer.querySelector('#balloon-offer-timer') as HTMLSpanElement;

    this.goalCardEl = this.hudLayer.querySelector('#goal-card') as HTMLDivElement;
    this.goalIconBoxEl = this.hudLayer.querySelector('#goal-icon-box') as HTMLDivElement;
    this.goalLabelEl = this.hudLayer.querySelector('#goal-label') as HTMLSpanElement;
    this.goalBarFillEl = this.hudLayer.querySelector('#goal-bar-fill') as HTMLDivElement;
    this.goalProgressTxtEl = this.hudLayer.querySelector('#goal-progress-txt') as HTMLSpanElement;
    this.goalRewardChipEl = this.hudLayer.querySelector('#goal-reward-chip') as HTMLSpanElement;
    this.goalCollectWrapEl = this.hudLayer.querySelector('#goal-collect-wrap') as HTMLDivElement;
    this.goalCollectRewardEl = this.hudLayer.querySelector('#goal-collect-reward') as HTMLSpanElement;
    this.goalFinishBtn = this.hudLayer.querySelector('#btn-goal-finish') as HTMLButtonElement;
    this.stationBadgeBtn = this.hudLayer.querySelector('#world-badge-station') as HTMLButtonElement;
    this.busBadgeBtn = this.hudLayer.querySelector('#world-badge-bus') as HTMLButtonElement;

    this.crankHintEl = this.hudLayer.querySelector('#crank-hint') as HTMLDivElement;
    this.crankHintTextEl = this.hudLayer.querySelector('#crank-hint-text') as HTMLSpanElement;

    this.boostChipBtn = this.hudLayer.querySelector('#btn-boost-chip') as HTMLButtonElement;
    this.boostLabelEl = this.hudLayer.querySelector('#boost-chip-label') as HTMLSpanElement;
    this.boostTimerEl = this.hudLayer.querySelector('#boost-timer-pill') as HTMLSpanElement;
    this.upFabBtn = this.hudLayer.querySelector('#btn-up-fab') as HTMLButtonElement;
    this.upBadgeEl = this.hudLayer.querySelector('#up-badge-dot') as HTMLDivElement;
    this.shopFabBtn = this.hudLayer.querySelector('#btn-shop-fab') as HTMLButtonElement;
    this.shopBadgeEl = this.hudLayer.querySelector('#shop-badge-dot') as HTMLDivElement;

    // Build dynamic bottom dock (Gear, Flywheel, Motor; + Door Blades on Lv. 2+)
    this.dockTrayEl = this.hudLayer.querySelector('#dock-tray') as HTMLDivElement;
    for (const id of DOCK_ORDER) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `dock-slot pressable${id === 'blades' ? ' hidden' : ''}`;
      btn.innerHTML = `
        <div class="dock-up-badge hidden">${ICONS.arrow_up_white}</div>
        <div class="dock-slot-icon">${UPGRADE_ICONS[id]}</div>
        <span class="dock-slot-name">${DOCK_SHORT_LABELS[id]}</span>
        <div class="dock-cost-pill"></div>
      `;
      btn.addEventListener('click', () => {
        this.tap();
        this.openUpgradeModal(id);
      });
      this.dockTrayEl.appendChild(btn);

      this.dockSlotEls[id] = btn;
      this.dockUpBadgeEls[id] = btn.querySelector('.dock-up-badge') as HTMLDivElement;
      this.dockCostEls[id] = btn.querySelector('.dock-cost-pill') as HTMLDivElement;
    }

    // Wire top bar & buttons
    this.hudLayer.querySelector('#plus-rings')?.addEventListener('click', () => {
      this.tap();
      this.openModal({ kind: 'boost' });
    });
    this.hudLayer.querySelector('#plus-cash')?.addEventListener('click', () => {
      this.tap();
      this.openModal({ kind: 'extras' });
    });
    this.hudLayer.querySelector('#plus-gems')?.addEventListener('click', () => {
      this.tap();
      this.openModal({
        kind: 'info',
        title: 'Earn Free Gems',
        body: 'Complete goals at the top of the screen and hit Subway star milestones to collect free gems. No ads, no purchases!'
      });
    });

    this.hudLayer.querySelector('#btn-top-menu')?.addEventListener('click', () => {
      this.tap();
      this.menuOpen = !this.menuOpen;
      this.menuPopoverEl.classList.toggle('hidden', !this.menuOpen);
    });

    this.hudLayer.querySelector('#btn-map-fab')?.addEventListener('click', () => {
      this.tap();
      this.openCityMapModal();
    });

    this.balloonPillBtn.addEventListener('click', () => {
      this.tap();
      if (!this.currentBalloonOffer) return;
      this.openModal({ kind: 'balloon', rings: this.currentBalloonOffer.rings });
    });

    this.hudLayer.querySelector('#menu-map')?.addEventListener('click', () => {
      this.tap();
      this.menuOpen = false;
      this.menuPopoverEl.classList.add('hidden');
      this.openCityMapModal();
    });

    this.hudLayer.querySelector('#menu-extras')?.addEventListener('click', () => {
      this.tap();
      this.menuOpen = false;
      this.menuPopoverEl.classList.add('hidden');
      this.openModal({ kind: 'extras' });
    });

    this.hudLayer.querySelector('#menu-settings')?.addEventListener('click', () => {
      this.tap();
      this.menuOpen = false;
      this.menuPopoverEl.classList.add('hidden');
      this.openSettingsModal();
    });

    this.hudLayer.querySelector('#btn-goal-collect')?.addEventListener('click', () => {
      this.tap();
      const rect = this.goalCollectWrapEl.getBoundingClientRect();
      this.callbacks.onCollectGoal();
      this.spawnRewardBurst(rect.left + rect.width * 0.5, rect.top + rect.height * 0.5, 14);
    });

    this.goalFinishBtn.addEventListener('click', () => {
      this.tap();
      this.showLevelCompleteModal(this.latestSave?.level ?? 1, this.finishCashReward);
    });

    this.stationBadgeBtn.addEventListener('click', () => {
      this.tap();
      this.openUpgradeModal('station');
    });

    this.busBadgeBtn.addEventListener('click', () => {
      this.tap();
      this.openBusStopModal();
    });

    this.boostChipBtn.addEventListener('click', () => {
      this.tap();
      this.openModal({ kind: 'boost' });
    });

    this.upFabBtn.addEventListener('click', () => {
      this.tap();
      this.openBestUpgradeOrStation();
    });

    this.shopFabBtn.addEventListener('click', () => {
      this.tap();
      this.openModal({ kind: 'extras' });
    });
  }

  private openBestUpgradeOrStation(): void {
    const save = this.latestSave;
    if (!save) {
      this.openUpgradeModal('station');
      return;
    }
    const candidates: Array<{ id: UpgradeId; cost: number }> = [];
    for (const id of ALL_UPGRADE_IDS) {
      const spec = UPGRADE_SPECS[id];
      const lv = save.upgrades[id];
      if (save.level < spec.unlockLevel || lv >= spec.maxLevel) continue;
      const cost = getUpgradeCost(id, lv);
      if (save.rings >= cost) {
        candidates.push({ id, cost });
      }
    }
    if (candidates.length > 0) {
      candidates.sort((a, b) => a.cost - b.cost);
      this.openUpgradeModal(candidates[0].id);
    } else {
      this.openUpgradeModal('station');
    }
  }

  /* ========================================================================
     Floating Ring Popups (Crisp White Pills + Golden Glow for 2x Flung)
     ======================================================================== */

  private initPopupPool(): void {
    for (let i = 0; i < POPUP_POOL_SIZE; i++) {
      const el = document.createElement('div');
      el.className = 'ring-popup hidden';

      const iconWrap = document.createElement('span');
      iconWrap.style.display = 'inline-flex';
      iconWrap.innerHTML = ICONS.ring;

      const textEl = document.createElement('span');
      const tagEl = document.createElement('span');
      tagEl.className = 'flung-tag hidden';
      tagEl.textContent = '2x';

      el.appendChild(iconWrap);
      el.appendChild(textEl);
      el.appendChild(tagEl);
      this.fxLayer.appendChild(el);

      this.popupPool.push({
        el,
        textEl,
        tagEl,
        active: false,
        amount: 0,
        flung: false,
        x: 0,
        y: 0,
        expiresAt: 0,
        createdAt: 0
      });
    }
  }

  public spawnRingPopup(screenX: number, screenY: number, amount: number, isFlung = false): void {
    if (amount <= 0) return;
    const now = performance.now();

    for (const p of this.popupPool) {
      if (p.active && now >= p.expiresAt) {
        p.active = false;
        p.el.classList.add('hidden');
      }
    }

    let mergeTarget: PopupEntry | null = null;
    for (const p of this.popupPool) {
      if (!p.active) continue;
      if (now - p.createdAt > POPUP_MERGE_WINDOW_MS) continue;
      if (Math.hypot(p.x - screenX, p.y - screenY) <= POPUP_MERGE_DIST_PX && p.flung === isFlung) {
        mergeTarget = p;
        break;
      }
    }

    const entry =
      mergeTarget ??
      this.popupPool.find((p) => !p.active) ??
      this.popupPool.reduce((oldest, cur) => (cur.createdAt < oldest.createdAt ? cur : oldest));

    if (mergeTarget) {
      entry.amount += amount;
    } else {
      entry.amount = amount;
      entry.flung = isFlung;
      entry.x = Math.max(46, Math.min(window.innerWidth - 46, screenX));
      entry.y = Math.max(100, Math.min(window.innerHeight - 140, screenY));
      entry.createdAt = now;
    }

    entry.active = true;
    entry.expiresAt = now + POPUP_LIFE_MS;
    entry.textEl.textContent = `+${formatNumber(entry.amount)}`;
    entry.el.classList.toggle('flung', entry.flung);
    entry.tagEl.classList.toggle('hidden', !entry.flung);
    entry.el.style.left = `${entry.x.toFixed(1)}px`;
    entry.el.style.top = `${entry.y.toFixed(1)}px`;

    entry.el.classList.remove('hidden');
    entry.el.style.animation = 'none';
    void entry.el.offsetWidth;
    entry.el.style.animation = '';
  }

  public spawnRewardBurst(screenX: number, screenY: number, count = 14): void {
    const cx = Number.isFinite(screenX) ? screenX : window.innerWidth * 0.5;
    const cy = Number.isFinite(screenY) ? screenY : window.innerHeight * 0.45;
    for (let i = 0; i < count; i++) {
      const node = document.createElement('div');
      node.className = 'burst-particle';
      node.innerHTML = i % 3 === 0 ? ICONS.star : ICONS.ring;

      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.35;
      const dist = 48 + Math.random() * 68;
      const dx = Math.cos(angle) * dist;
      const dy = Math.sin(angle) * dist;
      const rot = (Math.random() > 0.5 ? 1 : -1) * (120 + Math.random() * 180);

      node.style.left = `${cx}px`;
      node.style.top = `${cy}px`;
      node.style.setProperty('--dx', `${dx.toFixed(1)}px`);
      node.style.setProperty('--dy', `${dy.toFixed(1)}px`);
      node.style.setProperty('--rot', `${rot.toFixed(0)}deg`);
      this.fxLayer.appendChild(node);

      window.setTimeout(() => node.remove(), 620);
    }
  }

  public showToast(message: string, durationMs = 2000): void {
    if (this.toastTimer !== null) {
      window.clearTimeout(this.toastTimer);
      this.toastTimer = null;
    }
    if (!this.toastEl) {
      this.toastEl = document.createElement('div');
      this.toastEl.className = 'toast-chip';
      document.body.appendChild(this.toastEl);
    }
    this.toastEl.textContent = message;
    this.toastEl.classList.remove('hidden');
    this.toastTimer = window.setTimeout(() => {
      this.toastEl?.classList.add('hidden');
      this.toastTimer = null;
    }, durationMs);
  }

  public setBalloonOffer(offer: { rings: number; secondsLeft: number } | null): void {
    this.currentBalloonOffer = offer;
    if (!offer || offer.rings <= 0 || offer.secondsLeft <= 0) {
      this.balloonPillBtn.classList.add('hidden');
      if (this.activeModal.kind === 'balloon') {
        this.closeModal();
      }
      return;
    }

    const formatted = formatNumber(offer.rings);
    const secs = Math.max(0, Math.ceil(offer.secondsLeft));
    if (this.balloonRewardEl.textContent !== formatted) {
      this.balloonRewardEl.textContent = formatted;
    }
    const timerTxt = `${secs}s`;
    if (this.balloonTimerEl.textContent !== timerTxt) {
      this.balloonTimerEl.textContent = timerTxt;
    }
    this.balloonPillBtn.classList.remove('hidden');

    if (this.activeModal.kind === 'balloon') {
      const modalVal = this.modalLayer.querySelector('#balloon-modal-val');
      if (modalVal) modalVal.textContent = `${formatted} rings`;
      this.activeModal.rings = offer.rings;
    }
  }

  public setCrankHint(mode: 'none' | 'turn' | 'reverse'): void {
    if (mode === 'none') {
      this.crankHintEl.classList.add('hidden');
      return;
    }
    this.crankHintTextEl.textContent =
      mode === 'reverse' ? 'Turn the other way' : 'Turn the wheel';
    this.crankHintEl.classList.remove('hidden');
  }

  public setWorldBadges(
    station: { x: number; y: number; show: boolean; affordable: boolean },
    bus: { x: number; y: number; show: boolean; affordable: boolean }
  ): void {
    if (station.show) {
      this.lastStationPos = { x: station.x, y: station.y, valid: true };
    }
    if (bus.show) {
      this.lastBusPos = { x: bus.x, y: bus.y, valid: true };
    }

    const showStation = station.show && station.affordable;
    this.stationBadgeBtn.classList.toggle('hidden', !showStation);
    if (showStation) {
      this.stationBadgeBtn.style.left = `${station.x.toFixed(1)}px`;
      this.stationBadgeBtn.style.top = `${station.y.toFixed(1)}px`;
    }

    this.busBadgeBtn.classList.toggle('hidden', !bus.show);
    this.busBadgeBtn.classList.toggle('affordable', bus.show && bus.affordable);
    if (bus.show) {
      this.busBadgeBtn.style.left = `${bus.x.toFixed(1)}px`;
      this.busBadgeBtn.style.top = `${bus.y.toFixed(1)}px`;
    }
  }

  public setFinishReady(ready: boolean, cashReward: number = WORLD_CONFIG.levelCompleteCashReward): void {
    this.finishReady = ready;
    this.finishCashReward = cashReward;
    this.goalFinishBtn.textContent = `Finish · +${cashReward} cash`;
    if (this.latestSave) {
      this.updateGoalCard(this.latestSave);
    } else {
      this.goalFinishBtn.classList.toggle('hidden', !ready);
    }
  }

  public showPlaceTransition(placeName: string, subtitle: string): void {
    if (this.placeSplashTimer !== null) {
      window.clearTimeout(this.placeSplashTimer);
      this.placeSplashTimer = null;
    }
    if (this.placeSplashFadeTimer !== null) {
      window.clearTimeout(this.placeSplashFadeTimer);
      this.placeSplashFadeTimer = null;
    }
    if (!this.placeSplashEl) {
      this.placeSplashEl = document.createElement('div');
      this.placeSplashEl.className = 'place-splash';
      document.body.appendChild(this.placeSplashEl);
    }
    this.placeSplashEl.innerHTML = `
      <div class="place-splash-title">${escapeHtml(placeName)}</div>
      <div class="place-splash-sub">${escapeHtml(subtitle)}</div>
    `;
    this.placeSplashEl.classList.remove('hidden', 'show');
    void this.placeSplashEl.offsetWidth;
    this.placeSplashEl.classList.add('show');

    this.placeSplashTimer = window.setTimeout(() => {
      this.placeSplashEl?.classList.remove('show');
      this.placeSplashTimer = null;
      this.placeSplashFadeTimer = window.setTimeout(() => {
        this.placeSplashEl?.classList.add('hidden');
        this.placeSplashFadeTimer = null;
      }, 360);
    }, 1300);
  }

  /* ========================================================================
     Main Sync Loop
     ======================================================================== */

  public update(save: SaveData): void {
    this.latestSave = save;

    this.updateCounter(this.ringsValEl, save.rings, this.lastRings);
    this.updateCounter(this.cashValEl, save.cash, this.lastCash);
    this.updateCounter(this.gemsValEl, save.gems, this.lastGems);
    this.lastRings = save.rings;
    this.lastCash = save.cash;
    this.lastGems = save.gems;

    // Level progress bar & subtle Lv. N label + Map FAB badge
    const target = getLevelTarget(save.level);
    const pct = Math.min(100, (save.levelRingsEarned / Math.max(1, target)) * 100);
    this.levelFillEl.style.width = `${pct.toFixed(1)}%`;
    this.lvBadgeNumEl.textContent = String(save.level);
    const mapLvTxt = `Lv. ${save.level}`;
    if (this.mapFabLvEl.textContent !== mapLvTxt) {
      this.mapFabLvEl.textContent = mapLvTxt;
    }

    // Goal Card
    this.updateGoalCard(save);

    // Boost chip + dark countdown pill underneath when active
    if (save.boostRemainingSec > 0) {
      this.boostChipBtn.classList.remove('inactive');
      this.boostLabelEl.textContent = 'x2 ring income';
      this.boostTimerEl.textContent = formatDuration(save.boostRemainingSec);
      this.boostTimerEl.classList.remove('hidden');
    } else {
      this.boostChipBtn.classList.add('inactive');
      this.boostLabelEl.textContent = '+5 min · x2 ring income';
      this.boostTimerEl.classList.add('hidden');
    }

    // Floating bottom-left Shop / Extras button (shown when Level >= 2)
    this.shopFabBtn.classList.toggle('hidden', save.level < 2);
    const anyExtraAffordable = SIDE_EXTRA_ORDER.some((id) => {
      const spec = SIDE_EXTRA_SPECS[id];
      const lv = save.sideExtras[id];
      if (lv >= spec.maxLevel) return false;
      const cost = getSideExtraCost(id, lv);
      const bal = spec.currency === 'rings' ? save.rings : spec.currency === 'cash' ? save.cash : save.gems;
      return bal >= cost;
    });
    this.shopBadgeEl.classList.toggle('hidden', !anyExtraAffordable);

    // Floating bottom-right Up-Arrow button (red badge when any upgrade is affordable)
    const anyUpgradeAffordable = ALL_UPGRADE_IDS.some((id) => {
      const spec = UPGRADE_SPECS[id];
      const lv = save.upgrades[id];
      if (save.level < spec.unlockLevel || lv >= spec.maxLevel) return false;
      return save.rings >= getUpgradeCost(id, lv);
    });
    this.upBadgeEl.classList.toggle('hidden', !anyUpgradeAffordable);

    // Dynamic dock slots (3 -> 4)
    this.updateDock(save);

    // Live refresh open modal button disabled states
    if (this.activeModal.kind === 'upgrade') {
      this.syncUpgradeModalLive(save, this.activeModal.id);
    } else if (this.activeModal.kind === 'extras') {
      this.syncExtrasModalLive(save);
    } else if (this.activeModal.kind === 'bus_unlock') {
      const buyBtn = this.modalLayer.querySelector('#btn-bus-confirm') as HTMLButtonElement | null;
      if (buyBtn) buyBtn.disabled = save.cash < WORLD_CONFIG.busStopCostCash;
    }
  }

  private updateCounter(el: HTMLSpanElement, val: number, prev: number): void {
    const formatted = formatNumber(val);
    if (el.textContent !== formatted) el.textContent = formatted;
    if (prev >= 0 && Math.floor(val) !== Math.floor(prev)) {
      el.classList.remove('pop');
      void el.offsetWidth;
      el.classList.add('pop');
    }
  }

  private updateGoalCard(save: SaveData): void {
    if (this.finishReady) {
      this.goalCardEl.classList.add('hidden');
      this.goalCollectWrapEl.classList.add('hidden');
      this.goalFinishBtn.classList.remove('hidden');
      return;
    }
    this.goalFinishBtn.classList.add('hidden');

    const goal = GOALS[save.goalIndex];
    if (!goal) {
      this.goalCardEl.classList.remove('hidden');
      this.goalCollectWrapEl.classList.add('hidden');
      this.goalIconBoxEl.innerHTML = ICONS.star;
      this.goalLabelEl.textContent = 'All goals complete!';
      this.goalBarFillEl.style.width = '100%';
      this.goalProgressTxtEl.textContent = 'Done';
      this.goalRewardChipEl.innerHTML = '';
      return;
    }

    const rewardIcon = goal.rewardType === 'gems' ? ICONS.gem : ICONS.cash;
    const claimable = save.goalClaimable || save.goalProgress >= goal.target;

    if (claimable) {
      this.goalCardEl.classList.add('hidden');
      this.goalCollectWrapEl.classList.remove('hidden');
      this.goalCollectRewardEl.innerHTML = `${rewardIcon}+${goal.rewardAmount}`;
      return;
    }

    this.goalCardEl.classList.remove('hidden');
    this.goalCollectWrapEl.classList.add('hidden');
    this.goalIconBoxEl.innerHTML = goal.upgradeId ? UPGRADE_ICONS[goal.upgradeId] : rewardIcon;
    this.goalLabelEl.textContent = goal.label;
    this.goalRewardChipEl.innerHTML = `${rewardIcon}+${goal.rewardAmount}`;

    const clamped = Math.min(goal.target, Math.floor(save.goalProgress));
    const pct = Math.min(100, (clamped / Math.max(1, goal.target)) * 100);
    this.goalBarFillEl.style.width = `${pct.toFixed(1)}%`;
    this.goalProgressTxtEl.textContent = `${formatNumber(clamped)}/${formatNumber(goal.target)}`;
  }

  private updateDock(save: SaveData): void {
    const selectedId = this.activeModal.kind === 'upgrade' ? this.activeModal.id : null;
    const showBlades = save.level >= 2;

    this.dockTrayEl.classList.toggle('cols-4', showBlades);
    this.dockTrayEl.classList.toggle('cols-3', !showBlades);

    for (const id of DOCK_ORDER) {
      const spec = UPGRADE_SPECS[id];
      const slotBtn = this.dockSlotEls[id];
      if (!slotBtn) continue;

      if (id === 'blades') {
        slotBtn.classList.toggle('hidden', !showBlades);
        if (!showBlades) continue;
      }

      const lv = save.upgrades[id];
      const maxed = lv >= spec.maxLevel;
      const cost = maxed ? Infinity : getUpgradeCost(id, lv);
      const affordable = !maxed && save.rings >= cost;

      slotBtn.classList.toggle('selected', selectedId === id);
      this.dockUpBadgeEls[id]?.classList.toggle('hidden', !affordable);

      const costEl = this.dockCostEls[id];
      if (!costEl) continue;
      costEl.classList.toggle('affordable', affordable);
      costEl.classList.toggle('maxed', maxed);

      if (maxed) {
        costEl.textContent = 'Max';
      } else {
        costEl.innerHTML = `${ICONS.ring}<span>${formatNumber(cost)}</span>`;
      }
    }
  }

  /* ========================================================================
     Public Modal Triggers
     ======================================================================== */

  public showLevelCompleteModal(level: number, cashReward: number = WORLD_CONFIG.levelCompleteCashReward): void {
    this.openModal({ kind: 'level_complete', level, cashReward });
    this.spawnRewardBurst(window.innerWidth * 0.5, window.innerHeight * 0.4, 16);
  }

  public showOfflineEarningsModal(awaySec: number, rings: number): void {
    if (rings <= 0) return;
    this.openModal({ kind: 'offline', awaySec: Math.min(awaySec, WORLD_CONFIG.offlineCapSec), rings });
  }

  public openCityMapModal(): void {
    const startIdx = this.latestSave
      ? (this.latestSave.cityIndex % TOTAL_CITY_SLOTS + TOTAL_CITY_SLOTS) % TOTAL_CITY_SLOTS
      : 0;
    this.openModal({ kind: 'map', selectedCityIndex: startIdx });
  }

  public openSettingsModal(): void {
    this.openModal({ kind: 'settings', confirmReset: false });
  }

  public closeModal(): void {
    this.activeModal = { kind: 'none' };
    this.modalKey = '';
    this.modalLayer.innerHTML = '';
    this.modalLayer.classList.remove('active');
    if (this.latestSave) this.updateDock(this.latestSave);
  }

  public openUpgradeModal(id: UpgradeId): void {
    if (this.activeModal.kind === 'upgrade' && this.activeModal.id === id) {
      this.closeModal();
      return;
    }
    this.openModal({ kind: 'upgrade', id });
  }

  public openBusStopModal(): void {
    if (this.activeModal.kind === 'bus_unlock') {
      this.closeModal();
      return;
    }
    this.openModal({ kind: 'bus_unlock' });
  }

  private openModal(modal: ActiveModal): void {
    this.activeModal = modal;
    this.renderModal();
    if (this.latestSave) this.updateDock(this.latestSave);
  }

  /* ========================================================================
     Modal Rendering Dispatcher
     ======================================================================== */

  private renderModal(): void {
    const m = this.activeModal;
    if (m.kind === 'none') {
      this.closeModal();
      return;
    }

    const save = this.latestSave;
    if (!save) return;

    this.modalLayer.classList.add('active');
    const key = JSON.stringify(m);
    if (key === this.modalKey && m.kind !== 'map') return;
    this.modalKey = key;

    if (m.kind === 'upgrade') {
      this.renderSpeechBubbleUpgrade(save, m.id);
    } else if (m.kind === 'boost') {
      this.renderBoostModal(save);
    } else if (m.kind === 'bus_unlock') {
      this.renderBusSpeechBubble(save);
    } else if (m.kind === 'extras') {
      this.renderExtrasModal(save);
    } else if (m.kind === 'level_complete') {
      this.renderLevelCompleteModal(m.level, m.cashReward);
    } else if (m.kind === 'map') {
      this.renderCityMapModal(save, m.selectedCityIndex);
    } else if (m.kind === 'settings') {
      this.renderSettingsModal(save, m.confirmReset);
    } else if (m.kind === 'info') {
      this.renderInfoModal(m.title, m.body);
    } else if (m.kind === 'offline') {
      this.renderOfflineModal(m.awaySec, m.rings);
    } else if (m.kind === 'balloon') {
      this.renderBalloonOfferModal(m.rings);
    }
  }

  private wrapModal(innerHtml: string, cardClass = ''): void {
    this.modalLayer.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-card ${cardClass}">
          ${innerHtml}
        </div>
      </div>
    `;
    const backdrop = this.modalLayer.querySelector('.modal-backdrop') as HTMLDivElement;
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) {
        this.tap();
        this.closeModal();
      }
    });
    this.modalLayer.querySelector('.modal-close-btn')?.addEventListener('click', () => {
      this.tap();
      this.closeModal();
    });
  }

  /** Computes clamped screen position for a world-anchored speech bubble. */
  private computeWorldBubblePosition(targetX: number, targetY: number): {
    left: number;
    bottom: number;
    pointerPct: number;
  } {
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const cardW = Math.min(340, vw - 24);
    const halfW = cardW * 0.5;
    const centerLeft = Math.max(halfW + 12, Math.min(vw - halfW - 12, targetX));
    const pointerOffsetPx = targetX - (centerLeft - halfW);
    const pointerPct = Math.max(12, Math.min(88, (pointerOffsetPx / cardW) * 100));
    const bottom = Math.max(132, Math.min(vh - 280, vh - targetY + 18));
    return { left: centerLeft, bottom, pointerPct };
  }

  /* --- World-Anchored & Dock-Anchored Upgrade Speech Bubbles --- */
  private renderSpeechBubbleUpgrade(save: SaveData, id: UpgradeId): void {
    const spec = UPGRADE_SPECS[id];
    const lv = save.upgrades[id];
    const locked = save.level < spec.unlockLevel;
    const maxed = lv >= spec.maxLevel;
    const cost = maxed ? Infinity : getUpgradeCost(id, lv);
    const canBuy = !locked && !maxed && save.rings >= cost;
    const isWorldAnchored = id === 'station';
    const titleLabel = id === 'station' ? 'Subway' : spec.name;

    let bodyHtml = '';
    if (id === 'station') {
      const s = getStationStats(lv);
      const maxLv = spec.maxLevel;
      const totalStars = 5;
      const starStep = Math.max(5, Math.round(maxLv / totalStars));
      const earnedStars = Math.min(totalStars, Math.floor(lv / starStep));
      const starsHtml: string[] = [];
      for (let i = 0; i < totalStars; i++) {
        starsHtml.push(i < earnedStars ? ICONS.star : ICONS.star_empty);
      }
      const nextStarLv = Math.min(maxLv, (earnedStars + 1) * starStep);
      const tierStart = earnedStars * starStep;
      const tierSpan = Math.max(1, nextStarLv - tierStart);
      const pct = maxed
        ? 100
        : Math.max(0, Math.min(100, ((lv - tierStart) / tierSpan) * 100));

      bodyHtml = `
        <div class="station-stars-row">
          <div class="station-stars-wrap">
            <div class="station-stars">${starsHtml.join('')}</div>
            <span class="station-tier-pill">${earnedStars}/${totalStars}</span>
          </div>
          <span class="station-milestone-chip">${ICONS.gem}${maxed ? 'Max!' : `Lv ${nextStarLv}`}</span>
        </div>
        <div class="station-progress-track">
          <div class="station-progress-fill" style="width:${pct.toFixed(0)}%"></div>
        </div>
        <div class="station-stats-strip">
          <span class="stat-mini-pill">${ICONS.ring}${s.ringsPerPerson}</span>
          <span class="stat-mini-pill">${ICONS.people}${s.groupSize}</span>
          <span class="stat-mini-pill">${ICONS.clock}${s.arrivalIntervalSec.toFixed(2)}s</span>
        </div>
      `;
    } else if (id === 'motor') {
      const curRpm = getMotorRpm(lv);
      const nextRpm = maxed ? curRpm : getMotorRpm(lv + 1);
      bodyHtml = maxed
        ? `
        <div class="upg-diff-pill">
          <span class="upg-diff-label">Motor speed:</span>
          <span class="upg-diff-after">${curRpm.toFixed(2)} rpm</span>
        </div>
      `
        : `
        <div class="upg-diff-pill">
          <span class="upg-diff-label">Motor speed:</span>
          <span class="upg-diff-before">${curRpm.toFixed(2)} rpm</span>
          <span class="upg-diff-arrow">→</span>
          <span class="upg-diff-after">${nextRpm.toFixed(2)} rpm</span>
        </div>
      `;
    } else if (id === 'blades') {
      const before = spec.formatStat(lv);
      const after = maxed ? 'Max' : spec.formatStat(lv + 1);
      const scoopHtml =
        lv === 0
          ? `
        <div class="upg-diff-pill blades-scoop-pill">
          <span class="upg-diff-label">Shape:</span>
          <span class="upg-diff-before">Straight</span>
          <span class="upg-diff-arrow">→</span>
          <span class="upg-diff-after">Scoop</span>
        </div>
      `
          : `
        <div class="upg-diff-pill blades-scoop-pill">
          <span class="upg-diff-after">Scoop active</span>
        </div>
      `;
      bodyHtml = `
        <div class="upg-diff-pill">
          <span class="upg-diff-before">${escapeHtml(before)}</span>
          <span class="upg-diff-arrow">→</span>
          <span class="upg-diff-after">${escapeHtml(after)}</span>
        </div>
        ${scoopHtml}
      `;
    } else {
      const before = spec.formatStat(lv);
      const after = maxed ? 'Max' : spec.formatStat(lv + 1);
      bodyHtml = `
        <div class="upg-diff-pill">
          <span class="upg-diff-before">${escapeHtml(before)}</span>
          <span class="upg-diff-arrow">→</span>
          <span class="upg-diff-after">${escapeHtml(after)}</span>
        </div>
      `;
    }

    const btnText = locked
      ? `${ICONS.lock} Unlocks at Lv. ${spec.unlockLevel}`
      : maxed
        ? id === 'motor'
          ? 'Max level'
          : 'Max'
        : `Upgrade · ${formatNumber(cost)}`;

    // Positioning: Subway floats aimed at the 3D station badge; dock upgrades aim at their slot
    let pointerPct = 50;
    let worldStyle = '';
    let backdropCls = 'anchored-backdrop';
    if (isWorldAnchored && this.lastStationPos.valid) {
      const pos = this.computeWorldBubblePosition(this.lastStationPos.x, this.lastStationPos.y);
      pointerPct = pos.pointerPct;
      worldStyle = `position:fixed;left:${pos.left.toFixed(1)}px;bottom:${pos.bottom.toFixed(1)}px;transform:translateX(-50%);width:min(340px,calc(100vw - 24px));`;
      backdropCls = 'anchored-backdrop world-mode';
    } else if (!isWorldAnchored) {
      const showBlades = save.level >= 2;
      const count = showBlades ? 4 : 3;
      const idx = Math.max(0, DOCK_ORDER.indexOf(id));
      pointerPct = ((idx + 0.5) / count) * 100;
    }

    this.modalLayer.innerHTML = `
      <div class="${backdropCls}">
        <div class="anchored-card speech-bubble" style="${worldStyle}">
          <div class="upg-head">
            <div class="upg-head-icon">${UPGRADE_ICONS[id]}</div>
            <div class="upg-head-text">
              <div class="upg-level-big">Level ${lv} / ${spec.maxLevel}</div>
              <div class="upg-name-sub">${escapeHtml(titleLabel)}</div>
            </div>
            <button class="upg-close-x pressable" type="button" aria-label="Close">${ICONS.close}</button>
          </div>
          ${bodyHtml}
          <button
            class="btn-3d ${maxed || locked || !canBuy ? 'muted' : 'green'} pressable"
            id="btn-upg-buy"
            type="button"
            style="width:100%"
            ${locked || maxed || !canBuy ? 'disabled' : ''}
          >
            ${!locked && !maxed ? ICONS.ring : ''}<span>${btnText}</span>
          </button>
          <span class="anchored-pointer" style="left:${pointerPct.toFixed(1)}%"></span>
        </div>
      </div>
    `;

    const backdrop = this.modalLayer.querySelector('.anchored-backdrop') as HTMLDivElement;
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) {
        this.tap();
        this.closeModal();
      }
    });
    this.modalLayer.querySelector('.upg-close-x')?.addEventListener('click', () => {
      this.tap();
      this.closeModal();
    });
    this.modalLayer.querySelector('#btn-upg-buy')?.addEventListener('click', () => {
      this.tap();
      if (this.callbacks.onUpgrade(id) && this.latestSave) {
        const buyBtn = this.modalLayer.querySelector('#btn-upg-buy') as HTMLElement | null;
        if (buyBtn) {
          const r = buyBtn.getBoundingClientRect();
          this.spawnRewardBurst(r.left + r.width / 2, r.top + r.height / 2, 10);
        }
        this.modalKey = '';
        this.renderSpeechBubbleUpgrade(this.latestSave, id);
      }
    });
  }

  private syncUpgradeModalLive(save: SaveData, id: UpgradeId): void {
    const spec = UPGRADE_SPECS[id];
    const lv = save.upgrades[id];
    const locked = save.level < spec.unlockLevel;
    const maxed = lv >= spec.maxLevel;
    const cost = maxed ? Infinity : getUpgradeCost(id, lv);
    const canBuy = !locked && !maxed && save.rings >= cost;
    const buyBtn = this.modalLayer.querySelector('#btn-upg-buy') as HTMLButtonElement | null;
    if (!buyBtn) return;
    buyBtn.disabled = !canBuy;
    buyBtn.classList.toggle('green', canBuy);
    buyBtn.classList.toggle('muted', !canBuy);
  }

  /* --- World-Anchored Bus Stop Speech Bubble --- */
  private renderBusSpeechBubble(save: SaveData): void {
    const canAfford = save.cash >= WORLD_CONFIG.busStopCostCash;
    let pointerPct = 50;
    let worldStyle = '';
    let backdropCls = 'anchored-backdrop';

    if (this.lastBusPos.valid) {
      const pos = this.computeWorldBubblePosition(this.lastBusPos.x, this.lastBusPos.y);
      pointerPct = pos.pointerPct;
      worldStyle = `position:fixed;left:${pos.left.toFixed(1)}px;bottom:${pos.bottom.toFixed(1)}px;transform:translateX(-50%);width:min(320px,calc(100vw - 24px));`;
      backdropCls = 'anchored-backdrop world-mode';
    }

    this.modalLayer.innerHTML = `
      <div class="${backdropCls}">
        <div class="anchored-card speech-bubble" style="${worldStyle}">
          <div class="upg-head">
            <div class="upg-head-icon">${ICONS.shop}</div>
            <div class="upg-head-text">
              <div class="bus-locked-kicker">${ICONS.lock} Locked</div>
              <div class="upg-level-big">Bus Stop</div>
            </div>
            <button class="upg-close-x pressable" type="button" aria-label="Close">${ICONS.close}</button>
          </div>
          <p class="bus-bubble-desc">
            Open the plaza Bus Stop to drop off extra waves of commuters straight into your door!
          </p>
          <button
            class="btn-3d ${canAfford ? 'green' : 'muted'} pressable"
            id="btn-bus-confirm"
            type="button"
            style="width:100%"
            ${canAfford ? '' : 'disabled'}
          >
            ${ICONS.cash}<span>Open · ${WORLD_CONFIG.busStopCostCash}</span>
          </button>
          <span class="anchored-pointer" style="left:${pointerPct.toFixed(1)}%"></span>
        </div>
      </div>
    `;

    const backdrop = this.modalLayer.querySelector('.anchored-backdrop') as HTMLDivElement;
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) {
        this.tap();
        this.closeModal();
      }
    });
    this.modalLayer.querySelector('.upg-close-x')?.addEventListener('click', () => {
      this.tap();
      this.closeModal();
    });
    this.modalLayer.querySelector('#btn-bus-confirm')?.addEventListener('click', () => {
      this.tap();
      if (this.callbacks.onUnlockBusStop()) {
        this.spawnRewardBurst(window.innerWidth * 0.5, window.innerHeight * 0.5, 14);
        this.closeModal();
      }
    });
  }

  /* --- Boost Modal --- */
  private renderBoostModal(save: SaveData): void {
    const active = save.boostRemainingSec > 0;
    this.wrapModal(`
      <div class="modal-header">
        <h2 class="modal-title">x2 Ring Income</h2>
        <button class="modal-close-btn pressable" type="button" aria-label="Close">${ICONS.close}</button>
      </div>
      <div class="modal-info-box" style="align-items:center;text-align:center">
        <div style="width:52px;height:52px">${ICONS.ring}</div>
        <p style="margin:0;font-size:0.9rem;color:var(--text-muted);line-height:1.45">
          ${active
            ? `Active now with <strong>${formatDuration(save.boostRemainingSec)}</strong> left. Tap below to top back up to 5 minutes for free.`
            : 'Double all rings earned from every commuter for 5 full minutes. Always free — no ads!'}
        </p>
      </div>
      <div class="modal-actions">
        <button class="btn-3d muted pressable" id="btn-boost-cancel" type="button">Cancel</button>
        <button class="btn-3d orange pressable" id="btn-boost-go" type="button">${ICONS.bolt} Boost x2</button>
      </div>
    `);

    this.modalLayer.querySelector('#btn-boost-cancel')?.addEventListener('click', () => {
      this.tap();
      this.closeModal();
    });
    this.modalLayer.querySelector('#btn-boost-go')?.addEventListener('click', () => {
      this.tap();
      this.callbacks.onActivateBoost();
      this.spawnRewardBurst(window.innerWidth * 0.5, window.innerHeight * 0.5, 14);
      this.closeModal();
    });
  }

  /* --- Side Extras / Upgrades Sheet Modal --- */
  private renderExtrasModal(save: SaveData): void {
    const allMaxed = SIDE_EXTRA_ORDER.every(
      (id) => save.sideExtras[id] >= SIDE_EXTRA_SPECS[id].maxLevel
    );

    if (allMaxed) {
      this.wrapModal(
        `
        <div class="modal-header">
          <div class="upgrades-modal-title-wrap">
            <span class="upgrades-modal-badge">${ICONS.shop}</span>
            <h2 class="modal-title">Upgrades</h2>
          </div>
          <button class="modal-close-btn pressable" type="button" aria-label="Close">${ICONS.close}</button>
        </div>
        <div class="extras-empty-state">All upgrades maxed out!</div>
      `,
        'upgrades-sheet-card'
      );
      return;
    }

    const itemsHtml = SIDE_EXTRA_ORDER.map((id) => {
      const spec = SIDE_EXTRA_SPECS[id];
      const lv = save.sideExtras[id];
      const maxed = lv >= spec.maxLevel;
      const cost = getSideExtraCost(id, lv);
      const bal = spec.currency === 'rings' ? save.rings : spec.currency === 'cash' ? save.cash : save.gems;
      const canBuy = !maxed && bal >= cost;
      const curIcon = spec.currency === 'rings' ? ICONS.ring : spec.currency === 'cash' ? ICONS.cash : ICONS.gem;
      const colorCls = getExtraBtnColor(spec.currency);

      return `
        <div class="extra-row${maxed ? ' maxed' : ''}">
          <div class="extra-icon">${SIDE_EXTRA_ICONS[id]}</div>
          <div class="extra-text">
            <div class="extra-title-line">
              <span class="extra-name">${escapeHtml(spec.name)}</span>
              <span class="extra-lv">Lv. ${lv}/${spec.maxLevel}</span>
            </div>
            <span class="extra-desc">${escapeHtml(spec.description)}</span>
          </div>
          <button
            class="btn-3d extra-buy-btn ${canBuy ? colorCls : 'muted'} pressable"
            data-buy-extra="${id}"
            type="button"
            ${maxed || !canBuy ? 'disabled' : ''}
          >
            ${maxed ? 'Max' : `${curIcon}<span>${formatNumber(cost)}</span>`}
          </button>
        </div>
      `;
    }).join('');

    this.wrapModal(
      `
      <div class="modal-header">
        <div class="upgrades-modal-title-wrap">
          <span class="upgrades-modal-badge">${ICONS.shop}</span>
          <h2 class="modal-title">Upgrades</h2>
        </div>
        <button class="modal-close-btn pressable" type="button" aria-label="Close">${ICONS.close}</button>
      </div>
      <div class="extras-list">${itemsHtml}</div>
    `,
      'upgrades-sheet-card'
    );

    this.modalLayer.querySelectorAll('[data-buy-extra]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-buy-extra') as SideExtraId;
        this.tap();
        if (this.callbacks.onBuySideExtra(id) && this.latestSave) {
          const r = btn.getBoundingClientRect();
          this.spawnRewardBurst(r.left + r.width / 2, r.top + r.height / 2, 10);
          this.modalKey = '';
          this.renderExtrasModal(this.latestSave);
        }
      });
    });
  }

  private syncExtrasModalLive(save: SaveData): void {
    for (const id of SIDE_EXTRA_ORDER) {
      const spec = SIDE_EXTRA_SPECS[id];
      const lv = save.sideExtras[id];
      const maxed = lv >= spec.maxLevel;
      const cost = getSideExtraCost(id, lv);
      const bal = spec.currency === 'rings' ? save.rings : spec.currency === 'cash' ? save.cash : save.gems;
      const canBuy = !maxed && bal >= cost;
      const colorCls = getExtraBtnColor(spec.currency);
      const btn = this.modalLayer.querySelector(`[data-buy-extra="${id}"]`) as HTMLButtonElement | null;
      if (!btn) continue;
      btn.disabled = maxed || !canBuy;
      btn.classList.remove('green', 'orange', 'purple', 'muted');
      btn.classList.add(canBuy ? colorCls : 'muted');
    }
  }

  /* --- Level Complete Modal (Checkered Flag + Confetti + Sky Blue Next) --- */
  private renderLevelCompleteModal(level: number, cashReward: number): void {
    this.wrapModal(
      `
      <div class="confetti-layer">${buildConfettiHtml()}</div>
      <div class="flag-medal">${ICONS.checkered_flag}</div>
      <div class="lc-kicker">LEVEL ${level}</div>
      <h2 class="lc-title">Complete!</h2>
      <div class="reward-pill-big" style="position:relative;z-index:1">
        ${ICONS.cash}
        <span>+${cashReward} cash</span>
      </div>
      <div class="modal-actions" style="position:relative;z-index:1;margin-top:4px">
        <button class="btn-3d blue pressable" id="btn-lvl-next" type="button" style="font-size:1.05rem;padding:13px">
          Next
        </button>
      </div>
    `,
      'level-complete-card'
    );

    this.modalLayer.querySelector('#btn-lvl-next')?.addEventListener('click', () => {
      this.tap();
      this.spawnRewardBurst(window.innerWidth * 0.5, window.innerHeight * 0.5, 18);
      this.callbacks.onNextLevel();
      this.closeModal();
    });
  }

  /* --- City Map Modal (240 Slots: 4 maps × 60, Sage-Green World Map + Pulsing Pin) --- */
  private renderCityMapModal(save: SaveData, selectedSlotIdx: number): void {
    const slotIdx = ((selectedSlotIdx % TOTAL_CITY_SLOTS) + TOTAL_CITY_SLOTS) % TOTAL_CITY_SLOTS;
    const cityIdx = slotIdx % CITIES.length;
    const mapNum = Math.floor(slotIdx / CITIES_PER_MAP) + 1;
    const posInMap = (slotIdx % CITIES_PER_MAP) + 1;

    const city = CITIES[cityIdx];
    const currentCityIdx = ((save.cityIndex % CITIES.length) + CITIES.length) % CITIES.length;
    const isCurrent = cityIdx === currentCityIdx && slotIdx === save.cityIndex;

    const pinsHtml = CITIES.map((c, idx) => {
      const cls = idx === cityIdx ? 'selected' : idx === currentCityIdx ? 'current' : '';
      return `
        <button
          type="button"
          class="map-pin-btn ${cls}"
          data-city-idx="${idx}"
          style="left:${c.x}%;top:${c.y}%"
          aria-label="${escapeHtml(c.name)}"
        >
          <span class="map-pin-dot"></span>
        </button>
      `;
    }).join('');

    const placesHtml = city.places
      .map((p, idx) => {
        const completed = isCurrent && idx < save.placeIndex;
        const active = isCurrent && idx === save.placeIndex;
        const upcoming = !isCurrent || idx > save.placeIndex;
        const lm = LANDMARK_INFO[p.landmark];
        return `
          <li class="place-row ${active ? 'active' : completed ? 'completed' : upcoming ? 'upcoming' : ''}">
            <span class="place-num">${completed ? ICONS.check : idx + 1}</span>
            <span class="place-name">${escapeHtml(p.name)}</span>
            <span class="place-landmark-tag lm-${p.landmark}">
              <span class="place-landmark-ico">${lm.icon}</span>
              <span>${lm.label}</span>
            </span>
            ${active ? '<span class="place-tag here">Here now</span>' : completed ? '<span class="place-tag done">Done</span>' : '<span class="place-tag up">Upcoming</span>'}
          </li>
        `;
      })
      .join('');

    const focusIdx = isCurrent
      ? Math.max(0, Math.min(city.places.length - 1, save.placeIndex))
      : 0;
    const focusPlace = city.places[focusIdx];
    const focusLm = LANDMARK_INFO[focusPlace.landmark];
    const focusKicker = isCurrent
      ? `Active Landmark · ${city.name}`
      : `First Stop · ${city.name}`;

    this.wrapModal(
      `
      <div class="modal-header">
        <h2 class="modal-title">City Map</h2>
        <button class="modal-close-btn pressable" type="button" aria-label="Close">${ICONS.close}</button>
      </div>
      <div class="map-kicker">Through your door · World population of 8 billion</div>
      <div class="map-pop-bold">${formatNumber(save.totalPeoplePassed)} people · ${formatWorldPct(save.totalPeoplePassed)}</div>
      <div class="map-svg-box">
        ${WORLD_MAP_SVG}
        ${pinsHtml}
      </div>
      <div class="city-nav-bar">
        <button class="city-nav-arrow pressable" id="btn-city-prev" type="button" aria-label="Previous city">&lsaquo;</button>
        <div class="city-nav-center">
          <div class="city-meta-line">CITY ${slotIdx + 1} · MAP ${mapNum} · ${posInMap} OF ${CITIES_PER_MAP}</div>
          <div class="city-big-name">${escapeHtml(city.name)}</div>
        </div>
        <button class="city-nav-arrow pressable" id="btn-city-next" type="button" aria-label="Next city">&rsaquo;</button>
      </div>
      <ol class="places-list">${placesHtml}</ol>
      <div class="map-landmark-footer">
        <div class="map-landmark-footer-ico lm-${focusPlace.landmark}">${focusLm.icon}</div>
        <div class="map-landmark-footer-body">
          <div class="map-landmark-footer-kicker">${escapeHtml(focusKicker)}</div>
          <div class="map-landmark-footer-title">${escapeHtml(focusPlace.name)}</div>
          <div class="map-landmark-footer-desc">${escapeHtml(focusLm.feature)}</div>
        </div>
        <span class="place-landmark-tag lm-${focusPlace.landmark}">${focusLm.label}</span>
      </div>
      <div class="modal-actions">
        <button class="btn-3d muted pressable" id="btn-city-browse-next" type="button">NEXT CITY</button>
        <button class="btn-3d ${isCurrent ? 'orange' : 'green'} pressable" id="btn-city-visit" type="button">
          ${isCurrent ? 'Here Now' : 'Travel'}
        </button>
      </div>
    `,
      'map-card'
    );

    this.modalLayer.querySelectorAll('[data-city-idx]').forEach((pin) => {
      pin.addEventListener('click', () => {
        this.tap();
        const idx = Number(pin.getAttribute('data-city-idx'));
        this.activeModal = { kind: 'map', selectedCityIndex: idx };
        this.renderCityMapModal(save, idx);
      });
    });

    this.modalLayer.querySelector('#btn-city-prev')?.addEventListener('click', () => {
      this.tap();
      const idx = (slotIdx - 1 + TOTAL_CITY_SLOTS) % TOTAL_CITY_SLOTS;
      this.activeModal = { kind: 'map', selectedCityIndex: idx };
      this.renderCityMapModal(save, idx);
    });

    const goNext = () => {
      this.tap();
      const idx = (slotIdx + 1) % TOTAL_CITY_SLOTS;
      this.activeModal = { kind: 'map', selectedCityIndex: idx };
      this.renderCityMapModal(save, idx);
    };
    this.modalLayer.querySelector('#btn-city-next')?.addEventListener('click', goNext);
    this.modalLayer.querySelector('#btn-city-browse-next')?.addEventListener('click', goNext);

    this.modalLayer.querySelector('#btn-city-visit')?.addEventListener('click', () => {
      this.tap();
      if (!isCurrent) {
        this.callbacks.onSelectCity(cityIdx);
      }
      this.closeModal();
    });
  }

  /* --- Settings Modal (Video Layout: Orange Audio Sliders + Blue Quality/FPS Sliders + Toggles + Links) --- */
  private renderSettingsModal(save: SaveData, confirmReset: boolean): void {
    const s = save.settings;
    const qualityIdx = s.quality === 'low' ? 0 : s.quality === 'medium' ? 1 : 2;
    const fpsIdx = s.fps === 60 ? 1 : 0;

    this.wrapModal(`
      <div class="modal-header">
        <h2 class="modal-title">Settings</h2>
        <button class="modal-close-btn pressable" type="button" aria-label="Close">${ICONS.close}</button>
      </div>

      <div class="settings-section-label">Sound &amp; Music</div>
      <div class="settings-group">
        <div class="settings-row">
          <span>Music</span>
          <input class="settings-slider orange" id="set-music" type="range" min="0" max="100" value="${Math.round(s.musicVolume * 100)}" />
        </div>
        <div class="settings-row">
          <span>Sound</span>
          <input class="settings-slider orange" id="set-sfx" type="range" min="0" max="100" value="${Math.round(s.sfxVolume * 100)}" />
        </div>
      </div>

      <div class="settings-group">
        <div class="settings-row">
          <span>Low Quality</span>
          <input class="settings-slider blue stepped" id="set-quality" type="range" min="0" max="2" step="1" value="${qualityIdx}" />
        </div>
        <div class="settings-row">
          <span>60 FPS</span>
          <input class="settings-slider blue stepped" id="set-fps" type="range" min="0" max="1" step="1" value="${fpsIdx}" />
        </div>
      </div>

      <div class="settings-group">
        <div class="settings-row">
          <span>Vibration</span>
          <button class="toggle-pill ${s.vibration ? 'on' : ''}" id="set-vibration" type="button" aria-label="Toggle vibration">
            <span class="toggle-label">${s.vibration ? 'ON' : 'OFF'}</span>
            <span class="toggle-knob"></span>
          </button>
        </div>
        <div class="settings-row">
          <span>Notifications</span>
          <div style="display:flex;align-items:center;gap:8px">
            <button class="more-settings-btn" id="btn-more-settings" type="button">More Settings</button>
            <button class="toggle-pill ${s.notifications ? 'on' : ''}" id="set-notifications" type="button" aria-label="Toggle notifications">
              <span class="toggle-label">${s.notifications ? 'ON' : 'OFF'}</span>
              <span class="toggle-knob"></span>
            </button>
          </div>
        </div>
        <div class="settings-row">
          <span>Language</span>
          <select class="settings-select" id="set-lang">
            ${['English', 'Español', 'Français', 'Deutsch', '日本語', '한국어']
              .map((lang) => `<option value="${lang}" ${s.language === lang ? 'selected' : ''}>${lang}</option>`)
              .join('')}
          </select>
        </div>
      </div>

      <div class="settings-actions-row">
        <button class="btn-3d blue pressable" id="btn-follow-us" type="button" style="flex:1;padding:10px 12px;font-size:0.86rem">
          Follow us!
        </button>
        <button class="btn-3d muted pressable" id="btn-restore-purchases" type="button" style="flex:1;padding:10px 12px;font-size:0.86rem">
          Restore purchases
        </button>
      </div>

      ${
        confirmReset
          ? `
        <div class="inline-confirm-box">
          <span>Reset all progress? This cannot be undone.</span>
          <div class="modal-actions">
            <button class="btn-3d muted pressable" id="btn-reset-cancel" type="button">Cancel</button>
            <button class="btn-3d danger pressable" id="btn-reset-confirm" type="button">Yes, Reset</button>
          </div>
        </div>
      `
          : `
        <button class="btn-3d danger pressable" id="btn-reset-open" type="button" style="width:100%">
          Reset Save
        </button>
      `
      }

      <div class="settings-links">
        <button class="settings-link-btn" data-info="support" type="button">Support</button>
        <button class="settings-link-btn" data-info="privacy" type="button">Privacy Policy</button>
        <button class="settings-link-btn" data-info="terms" type="button">Terms of Service</button>
      </div>
      <div class="settings-version">Spinlock ${GAME_VERSION}</div>
    `);

    const applyPatch = (patch: Partial<SettingsState>, rerender = false) => {
      this.callbacks.onSettingsChange(patch);
      if (this.latestSave) {
        this.latestSave.settings = { ...this.latestSave.settings, ...patch };
        if (rerender) {
          this.modalKey = '';
          this.renderSettingsModal(this.latestSave, confirmReset);
        }
      }
    };

    this.modalLayer.querySelector('#set-music')?.addEventListener('input', (e) => {
      applyPatch({ musicVolume: Number((e.target as HTMLInputElement).value) / 100 });
    });
    this.modalLayer.querySelector('#set-sfx')?.addEventListener('input', (e) => {
      applyPatch({ sfxVolume: Number((e.target as HTMLInputElement).value) / 100 });
    });
    this.modalLayer.querySelector('#set-quality')?.addEventListener('input', (e) => {
      const idx = Number((e.target as HTMLInputElement).value);
      const quality: 'low' | 'medium' | 'high' = idx <= 0 ? 'low' : idx === 1 ? 'medium' : 'high';
      applyPatch({ quality });
    });
    this.modalLayer.querySelector('#set-fps')?.addEventListener('input', (e) => {
      const fps: 30 | 60 = Number((e.target as HTMLInputElement).value) >= 1 ? 60 : 30;
      applyPatch({ fps });
    });

    this.modalLayer.querySelector('#set-vibration')?.addEventListener('click', () => {
      this.tap();
      applyPatch({ vibration: !s.vibration }, true);
    });
    this.modalLayer.querySelector('#set-notifications')?.addEventListener('click', () => {
      this.tap();
      applyPatch({ notifications: !s.notifications }, true);
    });
    this.modalLayer.querySelector('#btn-more-settings')?.addEventListener('click', () => {
      this.tap();
      this.openModal({
        kind: 'info',
        title: 'Notification Settings',
        body: 'Spinlock runs offline and never sends spam alerts. Keep Notifications enabled for optional local reminders when your motor fills up.'
      });
    });

    this.modalLayer.querySelector('#btn-follow-us')?.addEventListener('click', () => {
      this.tap();
      this.openModal({
        kind: 'info',
        title: 'Follow Spinlock',
        body: 'Thanks for playing Spinlock! New cities, landmarks, and wheel themes are crafted right here in your browser.'
      });
    });

    this.modalLayer.querySelector('#btn-restore-purchases')?.addEventListener('click', () => {
      this.tap();
      this.showToast('Spinlock is 100% free — no purchases to restore.');
    });

    this.modalLayer.querySelector('#set-lang')?.addEventListener('change', (e) => {
      applyPatch({ language: (e.target as HTMLSelectElement).value });
    });

    this.modalLayer.querySelector('#btn-reset-open')?.addEventListener('click', () => {
      this.tap();
      this.activeModal = { kind: 'settings', confirmReset: true };
      this.renderSettingsModal(save, true);
    });
    this.modalLayer.querySelector('#btn-reset-cancel')?.addEventListener('click', () => {
      this.tap();
      this.activeModal = { kind: 'settings', confirmReset: false };
      this.renderSettingsModal(save, false);
    });
    this.modalLayer.querySelector('#btn-reset-confirm')?.addEventListener('click', () => {
      this.tap();
      this.callbacks.onResetSave();
      this.closeModal();
    });

    this.modalLayer.querySelectorAll('[data-info]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.tap();
        const kind = btn.getAttribute('data-info');
        if (kind === 'support') {
          this.openModal({
            kind: 'info',
            title: 'Support',
            body: 'Spinlock runs fully offline on your device. If performance drops, lower the Low Quality slider or switch 60 FPS off.'
          });
        } else if (kind === 'privacy') {
          this.openModal({
            kind: 'info',
            title: 'Privacy Policy',
            body: 'Your progress is stored strictly on your device in local browser storage. No analytics, tracking, or personal data is collected.'
          });
        } else {
          this.openModal({
            kind: 'info',
            title: 'Terms of Service',
            body: 'Spinlock is a free original idle game with no ads and no real-money purchases. Enjoy spinning!'
          });
        }
      });
    });
  }

  /* --- Info Modal --- */
  private renderInfoModal(title: string, body: string): void {
    this.wrapModal(`
      <div class="modal-header">
        <h2 class="modal-title">${escapeHtml(title)}</h2>
        <button class="modal-close-btn pressable" type="button" aria-label="Close">${ICONS.close}</button>
      </div>
      <div class="modal-info-box">
        <p style="margin:0;font-size:0.9rem;line-height:1.48;color:var(--text)">${escapeHtml(body)}</p>
      </div>
      <div class="modal-actions">
        <button class="btn-3d blue pressable" id="btn-info-ok" type="button">OK</button>
      </div>
    `);
    this.modalLayer.querySelector('#btn-info-ok')?.addEventListener('click', () => {
      this.tap();
      this.closeModal();
    });
  }

  /* --- Offline Earnings Modal --- */
  private renderOfflineModal(awaySec: number, rings: number): void {
    this.wrapModal(`
      <div class="modal-header">
        <h2 class="modal-title">Welcome Back!</h2>
        <button class="modal-close-btn pressable" type="button" aria-label="Close">${ICONS.close}</button>
      </div>
      <div class="modal-info-box" style="align-items:center;text-align:center">
        <div style="width:54px;height:54px">${ICONS.motor}</div>
        <p style="margin:0;font-size:0.9rem;color:var(--text-muted);line-height:1.45">
          Your motor kept turning while you were away for <strong>${formatDuration(awaySec)}</strong>.
        </p>
        <div class="reward-pill-big">${ICONS.ring}<span>+${formatNumber(rings)} rings</span></div>
      </div>
      <div class="modal-actions">
        <button class="btn-3d green pressable" id="btn-offline-claim" type="button">Claim</button>
      </div>
    `);
    this.modalLayer.querySelector('#btn-offline-claim')?.addEventListener('click', () => {
      this.tap();
      this.callbacks.onClaimOffline(rings);
      this.closeModal();
    });
  }

  /* --- Balloon Offer Modal --- */
  private renderBalloonOfferModal(rings: number): void {
    this.wrapModal(
      `
      <div class="modal-header">
        <h2 class="modal-title">Balloon offer</h2>
        <button class="modal-close-btn pressable" type="button" aria-label="Close">${ICONS.close}</button>
      </div>
      <div class="balloon-modal-hero">
        <div class="balloon-modal-ring-glow">${ICONS.ring}</div>
        <div class="balloon-modal-amount" id="balloon-modal-val">${formatNumber(rings)} rings</div>
        <p class="balloon-modal-copy">Claim free rings from balloon!</p>
      </div>
      <div class="modal-actions">
        <button class="btn-3d muted pressable" id="btn-balloon-cancel" type="button">Cancel</button>
        <button class="btn-3d orange pressable" id="btn-balloon-claim" type="button">Claim</button>
      </div>
    `,
      'balloon-offer-card'
    );

    this.modalLayer.querySelector('#btn-balloon-cancel')?.addEventListener('click', () => {
      this.tap();
      this.closeModal();
    });
    this.modalLayer.querySelector('#btn-balloon-claim')?.addEventListener('click', () => {
      this.tap();
      const claimRings = this.currentBalloonOffer?.rings ?? rings;
      this.callbacks.onClaimBalloon?.(claimRings);
      this.currentBalloonOffer = null;
      this.balloonPillBtn.classList.add('hidden');
      this.spawnRewardBurst(window.innerWidth * 0.5, window.innerHeight * 0.48, 16);
      this.closeModal();
    });
  }

  private tap(): void {
    this.callbacks.onPlayTap?.();
  }
}
