<div align="center">

  <img src="public/assets/ui/app_icon.svg" width="144" height="144" alt="Spinlock Logo" />

  <h1>Spinlock</h1>

  <p align="center">
    <strong>A tactile 3D isometric revolving-door idle game for mobile &amp; web.</strong>
    <br />
    <em>Built with rigid-body rotational physics, instanced crowds, matte dioramas, and crisp Web Audio feedback.</em>
  </p>

  <p align="center">
    <a href="#features"><b>Features</b></a> •
    <a href="#showcase"><b>Showcase</b></a> •
    <a href="#getting-started"><b>Getting Started</b></a> •
    <a href="#architecture"><b>Architecture</b></a> •
    <a href="#roadmap"><b>Roadmap</b></a>
  </p>

  <div align="center">
    <img src="https://img.shields.io/badge/TypeScript-5.7-3178C6?style=for-the-badge&logo=typescript&logoColor=white&labelColor=1e1e2e" alt="TypeScript" />
    <img src="https://img.shields.io/badge/Three.js-0.172-FFA41B?style=for-the-badge&logo=three.js&logoColor=white&labelColor=1e1e2e" alt="Three.js" />
    <img src="https://img.shields.io/badge/Vite-6.1-646CFF?style=for-the-badge&logo=vite&logoColor=white&labelColor=1e1e2e" alt="Vite" />
    <img src="https://img.shields.io/badge/pnpm-Package_Manager-F69220?style=for-the-badge&logo=pnpm&logoColor=white&labelColor=1e1e2e" alt="pnpm" />
    <img src="https://img.shields.io/github/stars/theneotic/spinlock?style=for-the-badge&color=FFA41B&labelColor=1e1e2e&logo=github" alt="Stars" />
  </div>

</div>

<hr />

> [!NOTE]
> **Status:** Active web prototype (`Three.js` + `TypeScript` + `Vite`). Built as a portrait-first touch experience with a planned future port to **Godot 4** / native Android with sculpted `.glb` assets.

**Spinlock** puts you in control of a massive matte-finished revolving door at the center of a bustling diorama plaza. Spin the dial by hand, upgrade your motor and blades, manage dense commuter crowds, unlock new transit entrances, and progress across **240 world city slots** with distinct architectural themes.

---

## 📸 Showcase

<div align="center" id="showcase">

> [!IMPORTANT]
> Drop your gameplay screenshots into `docs/screenshots/` as `screenshot_1.png`, `screenshot_2.png`, `screenshot_3.png`, etc., and uncomment the grid below to display them in the README.

<!--
<img src="docs/screenshots/screenshot_1.png" alt="Gameplay Overview" width="30%" />
<img src="docs/screenshots/screenshot_2.png" alt="Upgrades & Bottom Dock" width="30%" />
<img src="docs/screenshots/screenshot_3.png" alt="World Map & Cities" width="30%" />
<img src="docs/screenshots/screenshot_4.png" alt="Balloon Offer" width="30%" />
<img src="docs/screenshots/screenshot_5.png" alt="High-Speed Spin" width="30%" />
<img src="docs/screenshots/screenshot_6.png" alt="Level Complete" width="30%" />
-->

</div>

---

## ✨ Features

<div align="center" id="features">

<table>
  <tr>
    <td width="50%" valign="top">
      <div align="left">
        <h3>Physics &amp; Controls</h3>
        <ul>
          <li>Symplectic Euler rigid-body rotational physics with inertia &amp; damping</li>
          <li>Parallel-axis crowd mass coupling as pockets fill with commuters</li>
          <li>Responsive drag spring-damper dial with speed-reactive amber trail</li>
          <li>Proportional motor governor torque &amp; centrifugal pocket drift</li>
          <li>Rigid-body tangential flings with bounce restitution &amp; sliding friction</li>
          <li>Free orthographic map panning &amp; smooth spring-damped pinch/wheel zoom</li>
        </ul>
      </div>
    </td>
    <td width="50%" valign="top">
      <div align="left">
        <h3>3D World &amp; Visuals</h3>
        <ul>
          <li>Clean, minimalistic matte PBR finish across walls, blades, floors &amp; props</li>
          <li>13° isometric diorama camera with soft warm shadows</li>
          <li>6 per-place color themes (alabaster, sandstone, sage, rose, slate, terracotta)</li>
          <li>Upgradable Straight &rarr; Curved <strong>Scoop</strong> turbine blades</li>
          <li>Animated 3D city bus loop at the unlocked Bus Stop platform</li>
          <li>Recessed subway entrance, secondary entrance &amp; stepped landmarks</li>
        </ul>
      </div>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <div align="left">
        <h3>Crowd Simulation</h3>
        <ul>
          <li>7-part instanced 3D humanoids (head, body, limbs &amp; contact shadow)</li>
          <li>Smooth walk/run strides, idle bobs, turn easing &amp; stair transitions</li>
          <li>Strict wall-annulus exclusion to prevent clipping or sticking</li>
          <li>Pocket angle clamping &amp; anti-pushback queue separation</li>
          <li>Golden <strong>VIP runners</strong> (~4% spawn) worth 2× rings</li>
          <li>Dust puffs &amp; spark burst FX on flings and scores</li>
        </ul>
      </div>
    </td>
    <td width="50%" valign="top">
      <div align="left">
        <h3>Progression &amp; Economy</h3>
        <ul>
          <li>Dynamic bottom dock (3 core upgrades on Lv. 1, <strong>Door Blades</strong> on Lv. 2+)</li>
          <li>Subway station upgrades up to <strong>Level 50</strong> with 5 star tiers</li>
          <li><strong>240 city slots</strong> across 4 world maps (420 iconic places)</li>
          <li>Floating Balloon Offer bonus modal with countdown timer</li>
          <li>Versioned local save manager with currency sanitization</li>
          <li>Built-in Node economy simulator (<code>pnpm run sim</code>)</li>
        </ul>
      </div>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <div align="left">
        <h3>UI &amp; Polish</h3>
        <ul>
          <li>Compact portrait-first HUD with non-truncating currency counters</li>
          <li>World-anchored speech bubbles for Subway, Bus Stop &amp; Motor</li>
          <li>Floating Shop, Upgrades sheet, Folded City Map &amp; Settings modal</li>
          <li>Double-ring precision SVG crank dial scaling cleanly with zoom</li>
          <li>Level Complete medal summary &amp; smooth transitions</li>
        </ul>
      </div>
    </td>
    <td width="50%" valign="top">
      <div align="left">
        <h3>Audio Engine</h3>
        <ul>
          <li>Web Audio API mixer with dynamics compressor &amp; gentle master gain</li>
          <li>Speed-reactive whoosh &amp; motor loops plus background music loop</li>
          <li>9 interactive SFX (tick, soft tick, tap, land, fling, coins, upgrade, level up)</li>
          <li>Built-in synthesized Web Audio fallbacks if samples fail to load</li>
          <li>Automatic mobile audio unlock &amp; retry handling</li>
        </ul>
      </div>
    </td>
  </tr>
</table>

</div>

---

## 🛠️ Tech Stack

| Layer | Technology |
| --- | --- |
| **Language** | TypeScript 5.7 |
| **3D Engine** | Three.js 0.172 |
| **Build Tool** | Vite 6.1 |
| **Package Manager** | pnpm |
| **Audio** | Web Audio API (samples + synth fallback) |
| **UI &amp; Dial** | DOM/CSS + SVG precision overlay |

---

## 🚀 Getting Started

```bash
# 1. Clone the repository
git clone https://github.com/theneotic/spinlock.git
cd spinlock

# 2. Install dependencies
pnpm install

# 3. Start the dev server (accessible on LAN via --host)
pnpm run dev
```

### Available Scripts

| Command | Description |
| --- | --- |
| `pnpm run dev` | Start Vite dev server with hot reload |
| `pnpm run build` | Type-check (`tsc --noEmit`) and build production bundle to `dist/` |
| `pnpm run preview` | Preview the built `dist/` bundle locally |
| `pnpm run sim` | Run the headless progression &amp; economy balance simulation |

---

## 📁 Architecture

```text
spinlock/
├── public/assets/
│   ├── audio/              # SFX & loop MP3s
│   ├── door/               # Revolving door & dial SVGs
│   ├── fx/                 # Dust, glow, spark & speedline SVGs
│   ├── ui/                 # App icon, HUD pills, buttons & dock icons
│   └── world/              # Landmarks, tiles & station SVGs
├── scripts/
│   └── simulate.mjs        # Headless pacing & economy simulator
└── src/
    ├── audio/
    │   └── AudioManager.ts # Web Audio mixer, loops & synth fallbacks
    ├── config/
    │   ├── balance.ts      # World dimensions, physics & upgrade curves
    │   └── cities.ts       # 240 city slots & 420 iconic places
    ├── game/
    │   ├── CrankController.ts # Rigid-body physics & SVG crank dial
    │   ├── CrowdSystem.ts     # Instanced 3D humanoids, queues & flings
    │   └── SceneWorld.ts      # Isometric diorama, themes, bus & camera
    ├── state/
    │   └── SaveManager.ts  # Versioned localStorage persistence
    ├── styles/
    │   └── main.css        # Matte HUD, modals, dock & responsive layout
    ├── ui/
    │   └── HudController.ts # HUD bindings, modals, map & balloon offers
    ├── utils/              # Asset path & number formatting helpers
    ├── types.ts            # Shared TypeScript interfaces
    └── main.ts             # Game loop, input wiring & state sync
```

---

## 🗺️ Roadmap

- [x] Rigid-body revolving door physics & crowd coupling
- [x] Instanced 3D humanoid crowd with VIP runners & tangential flings
- [x] 6 diorama themes, Scoop blades, animated city bus & 240 city slots
- [x] Free map panning, smooth zoom & matte Web Audio overhaul
- [ ] Add live gameplay screenshots to `docs/screenshots/`
- [ ] Sculpted `.glb` 3D assets (characters, landmarks, vehicles)
- [ ] Native Android / **Godot 4** port

---

## 📄 License

Private &copy; [theneotic](https://github.com/theneotic).
