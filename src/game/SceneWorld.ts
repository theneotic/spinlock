import * as THREE from 'three';
import { WORLD_CONFIG } from '../config/balance';
import type { CityLandmark, SettingsState } from '../types';
import type { LoadedAssets } from '../utils/assets';
import { clamp, lerp } from '../utils/format';

interface PlaceTheme {
  name: string;
  bg: string;
  floor: string;
  wall: string;
  shadow: string;
  paver: string;
  planter: string;
  foliageA: string;
  foliageB: string;
  accent: string;
  landmarkPos: [number, number, number];
  secondaryStationPos: [number, number, number];
  benchPos: [number, number, number];
  treeCluster: Array<{ x: number; z: number; scale: number; type: 'cypress' | 'olive' }>;
  bollardSpread: number;
  paverShiftX: number;
}

const PLACE_THEMES: PlaceTheme[] = [
  {
    name: 'alabaster-cream',
    bg: '#F3ECE1',
    floor: '#F3ECE1',
    wall: '#FCF9F4',
    shadow: '#A9967F',
    paver: '#E5DACB',
    planter: '#F4EDE2',
    foliageA: '#7F9A7E',
    foliageB: '#668167',
    accent: '#D8A24A',
    landmarkPos: [-6.9, -2.2, 0.34],
    secondaryStationPos: [-6.85, 7.15, 0],
    benchPos: [-5.5, 2.85, 0.14],
    treeCluster: [
      { x: -3.95, z: -2.6, scale: 1.0, type: 'cypress' },
      { x: 4.9, z: -2.35, scale: 0.92, type: 'olive' },
      { x: 3.15, z: 4.65, scale: 0.86, type: 'cypress' },
      { x: -3.3, z: 4.5, scale: 0.95, type: 'olive' }
    ],
    bollardSpread: 2.35,
    paverShiftX: 0
  },
  {
    name: 'warm-sandstone',
    bg: '#F1E6D6',
    floor: '#F1E6D6',
    wall: '#FAF2E6',
    shadow: '#9F856A',
    paver: '#E0CFBA',
    planter: '#EFE3D3',
    foliageA: '#8B9B74',
    foliageB: '#6F805A',
    accent: '#C98A42',
    landmarkPos: [7.0, -2.75, -0.38],
    secondaryStationPos: [-7.2, 6.75, 0.08],
    benchPos: [5.4, -1.65, -0.45],
    treeCluster: [
      { x: -5.2, z: -2.55, scale: 1.05, type: 'olive' },
      { x: -3.8, z: -3.1, scale: 0.88, type: 'cypress' },
      { x: 3.35, z: 4.45, scale: 0.94, type: 'olive' },
      { x: -3.05, z: 4.9, scale: 0.85, type: 'cypress' }
    ],
    bollardSpread: 2.55,
    paverShiftX: 0.12
  },
  {
    name: 'sage-plaza',
    bg: '#EBEFE7',
    floor: '#EBEFE7',
    wall: '#F7FAF3',
    shadow: '#839180',
    paver: '#D9E0D3',
    planter: '#EFF2EB',
    foliageA: '#6E9176',
    foliageB: '#56775F',
    accent: '#C49A4C',
    landmarkPos: [-7.25, -2.85, 0.42],
    secondaryStationPos: [-6.55, 7.55, -0.05],
    benchPos: [5.25, -2.35, -0.2],
    treeCluster: [
      { x: -4.15, z: -2.9, scale: 1.08, type: 'cypress' },
      { x: -3.15, z: 4.75, scale: 0.96, type: 'olive' },
      { x: 4.55, z: -2.4, scale: 1.0, type: 'cypress' },
      { x: 3.4, z: 4.55, scale: 0.84, type: 'olive' }
    ],
    bollardSpread: 2.25,
    paverShiftX: -0.08
  },
  {
    name: 'rose-marble',
    bg: '#F3E9E6',
    floor: '#F3E9E6',
    wall: '#FBF5F3',
    shadow: '#A38B86',
    paver: '#E5D5D0',
    planter: '#F5ECEA',
    foliageA: '#7F9484',
    foliageB: '#667A6C',
    accent: '#C87C68',
    landmarkPos: [6.65, -3.15, -0.28],
    secondaryStationPos: [-7.35, 7.25, 0.04],
    benchPos: [-5.3, 2.35, 0.22],
    treeCluster: [
      { x: -4.35, z: -2.45, scale: 0.95, type: 'olive' },
      { x: 4.15, z: -2.75, scale: 1.02, type: 'cypress' },
      { x: -3.5, z: 4.45, scale: 0.88, type: 'cypress' },
      { x: 3.05, z: 4.85, scale: 0.92, type: 'olive' }
    ],
    bollardSpread: 2.45,
    paverShiftX: 0.05
  },
  {
    name: 'slate-limestone',
    bg: '#EAECEB',
    floor: '#EAECEB',
    wall: '#F6F7F6',
    shadow: '#7E868A',
    paver: '#D6D9DA',
    planter: '#EEF0F0',
    foliageA: '#758E7F',
    foliageB: '#5A7364',
    accent: '#D29B44',
    landmarkPos: [-6.75, -3.35, 0.26],
    secondaryStationPos: [-7.05, 6.95, -0.06],
    benchPos: [5.65, -2.1, -0.14],
    treeCluster: [
      { x: -3.85, z: -2.85, scale: 0.98, type: 'cypress' },
      { x: 5.0, z: -2.8, scale: 1.05, type: 'olive' },
      { x: 3.2, z: 4.75, scale: 0.9, type: 'cypress' },
      { x: -3.25, z: 4.6, scale: 0.9, type: 'olive' }
    ],
    bollardSpread: 2.3,
    paverShiftX: -0.06
  },
  {
    name: 'terracotta-court',
    bg: '#F2E7DC',
    floor: '#F2E7DC',
    wall: '#FBF4EC',
    shadow: '#A3836E',
    paver: '#E2CEBE',
    planter: '#F0E0D3',
    foliageA: '#7C936E',
    foliageB: '#627955',
    accent: '#C46C4E',
    landmarkPos: [6.85, -2.45, -0.44],
    secondaryStationPos: [-6.7, 7.4, 0.06],
    benchPos: [-5.15, 2.7, 0.1],
    treeCluster: [
      { x: -4.6, z: -2.75, scale: 1.02, type: 'olive' },
      { x: 4.45, z: -2.55, scale: 0.95, type: 'cypress' },
      { x: -3.1, z: 4.55, scale: 0.92, type: 'olive' },
      { x: 3.45, z: 4.55, scale: 0.92, type: 'cypress' }
    ],
    bollardSpread: 2.48,
    paverShiftX: 0.08
  }
];

export interface SceneWorldOptions {
  canvas: HTMLCanvasElement;
  assets: LoadedAssets;
  quality: SettingsState['quality'];
}

export class SceneWorld {
  public readonly scene: THREE.Scene;
  public readonly camera: THREE.OrthographicCamera;
  public readonly renderer: THREE.WebGLRenderer;

  private readonly assets: LoadedAssets;
  private readonly canvas: HTMLCanvasElement;

  private readonly keyLight: THREE.DirectionalLight;
  private readonly floorShadowPlane: THREE.Mesh;
  private readonly floorMat: THREE.MeshStandardMaterial;
  private readonly shadowMat: THREE.ShadowMaterial;
  private readonly wallMat: THREE.MeshStandardMaterial;
  private readonly paverMat: THREE.MeshStandardMaterial;
  private readonly planterMat: THREE.MeshStandardMaterial;
  private readonly foliageMatA: THREE.MeshStandardMaterial;
  private readonly foliageMatB: THREE.MeshStandardMaterial;
  private readonly accentMat: THREE.MeshStandardMaterial;

  private readonly doorGroup: THREE.Group;
  private readonly bladeGroup: THREE.Group;
  private readonly hubMesh: THREE.Mesh;
  private readonly hubCapMesh: THREE.Mesh;
  private readonly upgradeAttachmentsGroup: THREE.Group;
  private readonly flywheelGroup: THREE.Group;
  private readonly gearRingGroup: THREE.Group;
  private readonly motorCoreMesh: THREE.Mesh;
  private readonly boostGlowMesh: THREE.Mesh;
  private readonly spinRingMesh: THREE.Mesh;
  private readonly spinRingMat: THREE.MeshBasicMaterial;
  private targetSpinSpeed = 0;
  private currentSpinSpeed = 0;
  private spinRingOpacity = 0;
  private spinRingPhase = 0;

  private readonly propsGroup: THREE.Group;
  private readonly treeNodes: Array<{ group: THREE.Group; type: 'cypress' | 'olive' }> = [];
  private readonly bollardPairs: Array<{ left: THREE.Group; right: THREE.Group; z: number }> = [];
  private readonly stoneBenchGroup: THREE.Group;
  private readonly paverGuideGroup: THREE.Group;
  private currentPlaceSeed = 0;

  private readonly busStopGroup: THREE.Group;
  private readonly busStopVisualGroup: THREE.Group;
  private readonly busStopMaterials: Array<{
    material: THREE.MeshStandardMaterial;
    baseColor: THREE.Color;
    baseOpacity: number;
  }> = [];
  private readonly busStopLockRing: THREE.Mesh;
  private readonly cityBusGroup: THREE.Group;
  private readonly cityBusWheels: THREE.Mesh[] = [];
  private busStopUnlocked = false;
  private busCycleTime = 0;

  private readonly landmarkGroup: THREE.Group;
  private readonly landmarkModels: Record<CityLandmark['landmark'], THREE.Group>;
  private readonly secondaryStationGroup: THREE.Group;

  private readonly bladeMeshes: THREE.Mesh[] = [];
  private readonly bladeDisposables: Array<{ dispose: () => void }> = [];
  private bladeCount = 0;
  private bladesCurved = false;

  private readonly tiltRad = (50 * Math.PI) / 180;
  private readonly yawRad = (13 * Math.PI) / 180;
  private readonly camDistance = 28;
  private readonly baseTargetZ = 0.65;
  private readonly maxPanX = 18;
  private readonly maxPanZ = 16;
  private currentPanX = 0;
  private currentPanZ = 0;
  private targetPanX = 0;
  private targetPanZ = 0;
  private aspect = 9 / 16;
  private currentFrustumHalfH = 8.8;
  private targetFrustumHalfH = 8.8;
  private currentZoomOffset = 0;
  private targetZoomOffset = 0;

  private boostActive = false;
  private glowOpacity = 0;
  private glowTime = 0;
  private motorLv = 0;

  private readonly groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  private readonly raycaster = new THREE.Raycaster();
  private readonly ndcVec = new THREE.Vector2();
  private readonly hitVec = new THREE.Vector3();
  private readonly projVec = new THREE.Vector3();

  private readonly disposables: Array<{ dispose: () => void }> = [];

  constructor(options: SceneWorldOptions) {
    this.canvas = options.canvas;
    this.assets = options.assets;

    this.scene = new THREE.Scene();
    const bgHex = '#F3ECE1';
    this.scene.background = new THREE.Color(bgHex);
    this.scene.fog = new THREE.Fog(bgHex, 42, 74);

    const w = this.canvas.clientWidth || window.innerWidth || 390;
    const h = this.canvas.clientHeight || window.innerHeight || 844;
    this.aspect = Math.max(0.35, w / Math.max(1, h));

    this.camera = new THREE.OrthographicCamera(
      -this.currentFrustumHalfH * this.aspect,
      this.currentFrustumHalfH * this.aspect,
      this.currentFrustumHalfH,
      -this.currentFrustumHalfH,
      0.1,
      120
    );
    this.updateCameraTransform();

    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: options.quality !== 'low',
      powerPreference: 'high-performance',
      alpha: false
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.98;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    // Warm minimalist lighting rig
    const hemiLight = new THREE.HemisphereLight('#FFFFFF', '#E6DAC9', 1.08);
    hemiLight.position.set(0, 24, 0);
    this.scene.add(hemiLight);

    this.keyLight = new THREE.DirectionalLight('#FFF8EC', 1.18);
    this.keyLight.position.set(11, 20, 12);
    this.keyLight.castShadow = true;
    this.keyLight.shadow.bias = -0.0005;
    this.keyLight.shadow.normalBias = 0.025;
    this.keyLight.shadow.radius = 5.5;
    const shadowExtent = 15;
    this.keyLight.shadow.camera.left = -shadowExtent;
    this.keyLight.shadow.camera.right = shadowExtent;
    this.keyLight.shadow.camera.top = shadowExtent;
    this.keyLight.shadow.camera.bottom = -shadowExtent;
    this.keyLight.shadow.camera.near = 2;
    this.keyLight.shadow.camera.far = 52;
    this.scene.add(this.keyLight);

    // Subtle cool rim fill so beveled walls and amber blades show soft gradients
    const rimLight = new THREE.DirectionalLight('#DCE7F7', 0.28);
    rimLight.position.set(-14, 10, -11);
    rimLight.castShadow = false;
    this.scene.add(rimLight);

    // Themeable shared architectural materials (velvety matte clay/paper finish)
    const initialTheme = PLACE_THEMES[0];
    this.floorMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: initialTheme.floor,
        roughness: 0.97,
        metalness: 0.0
      })
    );
    this.shadowMat = this.trackDisposable(
      new THREE.ShadowMaterial({
        color: initialTheme.shadow,
        opacity: 0.28
      })
    );
    this.wallMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: initialTheme.wall,
        roughness: 0.95,
        metalness: 0.0
      })
    );
    this.paverMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: initialTheme.paver,
        roughness: 0.95,
        metalness: 0.0
      })
    );
    this.planterMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: initialTheme.planter,
        roughness: 0.94,
        metalness: 0.0
      })
    );
    this.foliageMatA = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: initialTheme.foliageA,
        roughness: 0.95,
        metalness: 0.0
      })
    );
    this.foliageMatB = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: initialTheme.foliageB,
        roughness: 0.96,
        metalness: 0.0
      })
    );
    this.accentMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: initialTheme.accent,
        roughness: 0.92,
        metalness: 0.02
      })
    );

    // Floor + soft warm shadow catcher
    this.floorShadowPlane = this.buildGroundAndFloor();

    this.setQuality(options.quality);
    this.renderer.setSize(w, h, false);

    // Boost glow halo underneath the door
    const glowSpan = (WORLD_CONFIG.doorRadius ?? 3.95) * 2.85;
    const glowGeo = new THREE.PlaneGeometry(glowSpan, glowSpan);
    const glowMat = new THREE.MeshBasicMaterial({
      map: this.assets.textures.glow,
      color: '#FFB73B',
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending
    });
    this.boostGlowMesh = new THREE.Mesh(glowGeo, glowMat);
    this.boostGlowMesh.rotation.x = -Math.PI / 2;
    this.boostGlowMesh.position.y = 0.03;
    this.boostGlowMesh.visible = false;
    this.scene.add(this.boostGlowMesh);
    this.disposables.push(glowGeo, glowMat);

    // Speed-reactive spinning motion ring inside doorRadius
    const spinRingSpan = (WORLD_CONFIG.doorRadius ?? 3.95) * 1.94;
    const spinRingGeo = this.trackDisposable(new THREE.PlaneGeometry(spinRingSpan, spinRingSpan));
    const spinRingTex = this.createSpinRingTexture();
    this.spinRingMat = this.trackDisposable(
      new THREE.MeshBasicMaterial({
        map: spinRingTex,
        color: '#FFBA49',
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending
      })
    );
    this.spinRingMesh = new THREE.Mesh(spinRingGeo, this.spinRingMat);
    this.spinRingMesh.rotation.x = -Math.PI / 2;
    this.spinRingMesh.position.y = 0.015;
    this.spinRingMesh.visible = false;
    this.scene.add(this.spinRingMesh);

    // 3D Extruded curved chamber walls + straight wing walls
    this.buildWalls();

    // Rotating 3D golden-amber revolving door
    this.doorGroup = new THREE.Group();
    this.doorGroup.position.set(0, 0, 0);
    this.scene.add(this.doorGroup);

    this.bladeGroup = new THREE.Group();
    this.doorGroup.add(this.bladeGroup);

    const hub = this.buildCenterHub();
    this.hubMesh = hub.body;
    this.hubCapMesh = hub.cap;
    this.upgradeAttachmentsGroup = hub.attachments;
    this.flywheelGroup = hub.flywheel;
    this.gearRingGroup = hub.gearRing;
    this.motorCoreMesh = hub.motorCore;
    this.doorGroup.add(this.hubMesh, this.hubCapMesh, this.upgradeAttachmentsGroup);

    // Default upgrade visuals hidden until upgraded
    this.setHubUpgrades(0, 0, 0);
    this.setBladeCount(4);

    // 3D Subway / Station entrance below door (+Z)
    this.buildStation();

    // Secondary small plaza subway/stair entrance (revealed Level 2+)
    this.secondaryStationGroup = this.buildSecondaryStation();

    // 3D Bus stop on the right (+X, +Z)
    const bus = this.buildBusStop();
    this.busStopGroup = bus.group;
    this.busStopVisualGroup = bus.visualGroup;
    this.busStopLockRing = bus.lockRing;
    this.cityBusGroup = this.buildCityBus();
    this.cityBusGroup.visible = false;
    this.busStopGroup.add(this.cityBusGroup);

    // 3D Architectural landmarks (Level 2+)
    const lm = this.buildLandmarks();
    this.landmarkGroup = lm.group;
    this.landmarkModels = lm.models;

    // Environmental storytelling props & guiding walkways
    const builtProps = this.buildProps();
    this.propsGroup = builtProps.group;
    this.stoneBenchGroup = builtProps.bench;
    this.paverGuideGroup = builtProps.pavers;
    this.applyPlaceTheme(0);
  }

  private trackDisposable<T extends { dispose: () => void }>(item: T): T {
    this.disposables.push(item);
    return item;
  }

  private buildGroundAndFloor(): THREE.Mesh {
    // Infinite-feeling matte warm alabaster floor
    const floorGeo = this.trackDisposable(new THREE.PlaneGeometry(140, 140));
    const floor = new THREE.Mesh(floorGeo, this.floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.005;
    floor.receiveShadow = false;
    this.scene.add(floor);

    // Dedicated warm-tinted soft shadow receiver plane (completely seamless alabaster floor)
    const shadowGeo = this.trackDisposable(new THREE.PlaneGeometry(60, 60));
    const shadowPlane = new THREE.Mesh(shadowGeo, this.shadowMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = 0;
    shadowPlane.receiveShadow = true;
    this.scene.add(shadowPlane);

    return shadowPlane;
  }

  private createSpinRingTexture(): THREE.CanvasTexture {
    const size = 512;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const cx = size * 0.5;
      const cy = size * 0.5;
      ctx.clearRect(0, 0, size, size);

      // Soft radial base band inside outer rim
      const grad = ctx.createRadialGradient(cx, cy, size * 0.14, cx, cy, size * 0.49);
      grad.addColorStop(0.0, 'rgba(255, 190, 75, 0.0)');
      grad.addColorStop(0.45, 'rgba(255, 184, 60, 0.14)');
      grad.addColorStop(0.76, 'rgba(255, 178, 52, 0.28)');
      grad.addColorStop(0.92, 'rgba(255, 200, 96, 0.18)');
      grad.addColorStop(1.0, 'rgba(255, 190, 75, 0.0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(cx, cy, size * 0.49, 0, Math.PI * 2);
      ctx.fill();

      // Dynamic tapered amber motion arcs
      const arcCount = 4;
      for (let i = 0; i < arcCount; i++) {
        const start = (i * Math.PI * 2) / arcCount;
        const arcLen = Math.PI * 0.34;
        for (let s = 0; s < 18; s++) {
          const t0 = s / 18;
          const t1 = (s + 1) / 18;
          const a0 = start + arcLen * t0;
          const a1 = start + arcLen * t1;
          const alpha = Math.pow(1 - t0, 1.45) * 0.55;
          ctx.strokeStyle = `rgba(255, 212, 118, ${alpha.toFixed(3)})`;
          ctx.lineWidth = 6 + (1 - t0) * 10;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.arc(cx, cy, size * 0.4, a0, a1);
          ctx.stroke();
        }
      }

      // Inner delicate concentric dashed track
      ctx.save();
      ctx.strokeStyle = 'rgba(255, 205, 108, 0.38)';
      ctx.lineWidth = 3.5;
      ctx.setLineDash([18, 22]);
      ctx.beginPath();
      ctx.arc(cx, cy, size * 0.27, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    this.trackDisposable(tex);
    return tex;
  }

  private buildWalls(): void {
    const innerR = WORLD_CONFIG.wallInnerRadius ?? 4.0;
    const outerR = WORLD_CONFIG.wallOuterRadius ?? 4.38;
    const chamberHeight = 0.86;
    const gapRad = (70 * Math.PI) / 180; // generous open front (+Z) and back (-Z)
    const halfGap = gapRad * 0.5;

    const wallMat = this.wallMat;

    const makeArcMesh = (startAngle: number, endAngle: number): THREE.Mesh => {
      const shape = new THREE.Shape();
      const segs = 40;
      shape.absarc(0, 0, outerR, startAngle, endAngle, false);
      shape.absarc(0, 0, innerR, endAngle, startAngle, true);
      shape.closePath();

      const bevel = 0.055;
      const geo = this.trackDisposable(
        new THREE.ExtrudeGeometry(shape, {
          depth: Math.max(0.1, chamberHeight - bevel * 2),
          bevelEnabled: true,
          bevelThickness: bevel,
          bevelSize: 0.04,
          bevelSegments: 3,
          curveSegments: segs
        })
      );
      // Map shape XY -> world XZ, extrude +Z -> world +Y
      geo.rotateX(-Math.PI / 2);

      const mesh = new THREE.Mesh(geo, wallMat);
      mesh.position.y = bevel;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      return mesh;
    };

    // Right curved arc (centered at angle 0, +X)
    const rightArc = makeArcMesh(-Math.PI / 2 + halfGap, Math.PI / 2 - halfGap);
    this.scene.add(rightArc);

    // Left curved arc (centered at angle PI, -X)
    const leftArc = makeArcMesh(Math.PI / 2 + halfGap, (Math.PI * 3) / 2 - halfGap);
    this.scene.add(leftArc);

    // Two crisp straight side wing walls extending outward (-X and +X)
    const wingLength = 16;
    const wingHeight = 0.86;
    const wingThickness = 0.38;
    const wingBevel = 0.045;

    const buildWing = (dir: -1 | 1): THREE.Mesh => {
      const shape = new THREE.Shape();
      const hw = wingLength * 0.5;
      const ht = wingThickness * 0.5 - wingBevel;
      shape.moveTo(-hw, -ht);
      shape.lineTo(hw, -ht);
      shape.lineTo(hw, ht);
      shape.lineTo(-hw, ht);
      shape.closePath();

      const geo = this.trackDisposable(
        new THREE.ExtrudeGeometry(shape, {
          depth: Math.max(0.1, wingHeight - wingBevel * 2),
          bevelEnabled: true,
          bevelThickness: wingBevel,
          bevelSize: wingBevel,
          bevelSegments: 2
        })
      );
      geo.rotateX(-Math.PI / 2);

      const mesh = new THREE.Mesh(geo, wallMat);
      // Overlap slightly inside the outer radius so there is zero seam
      const startX = dir * (outerR - 0.14);
      mesh.position.set(startX + dir * (wingLength * 0.5), wingBevel, 0);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      return mesh;
    };

    this.scene.add(buildWing(-1));
    this.scene.add(buildWing(1));
  }

  private buildCenterHub(): {
    body: THREE.Mesh;
    cap: THREE.Mesh;
    attachments: THREE.Group;
    flywheel: THREE.Group;
    gearRing: THREE.Group;
    motorCore: THREE.Mesh;
  } {
    const hubRadius = WORLD_CONFIG.hubRadius ?? 0.82;
    const hubHeight = 1.08;

    const hubMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: '#FFB238',
        roughness: 0.92,
        metalness: 0.01
      })
    );

    const bodyGeo = this.trackDisposable(
      new THREE.CylinderGeometry(hubRadius, hubRadius * 1.02, hubHeight - 0.08, 36)
    );
    const body = new THREE.Mesh(bodyGeo, hubMat);
    body.position.y = (hubHeight - 0.08) * 0.5;
    body.castShadow = true;
    body.receiveShadow = true;

    const capGeo = this.trackDisposable(
      new THREE.CylinderGeometry(hubRadius * 0.88, hubRadius, 0.085, 36)
    );
    const capMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: '#FFBF52',
        roughness: 0.91,
        metalness: 0.01
      })
    );
    const cap = new THREE.Mesh(capGeo, capMat);
    cap.position.y = hubHeight - 0.04;
    cap.castShadow = true;
    cap.receiveShadow = true;

    // Crisp recessed brass bearing ring on the hub top
    const bearingBrassMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: '#C88926',
        roughness: 0.9,
        metalness: 0.03
      })
    );
    const bearingGrooveMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: '#7A521B',
        roughness: 0.95,
        metalness: 0.02
      })
    );
    const outerBearingGeo = this.trackDisposable(
      new THREE.TorusGeometry(hubRadius * 0.69, hubRadius * 0.042, 10, 36)
    );
    const outerBearing = new THREE.Mesh(outerBearingGeo, bearingBrassMat);
    outerBearing.rotation.x = Math.PI / 2;
    outerBearing.position.y = 0.045;
    cap.add(outerBearing);

    const innerGrooveGeo = this.trackDisposable(
      new THREE.RingGeometry(hubRadius * 0.54, hubRadius * 0.64, 36)
    );
    const innerGroove = new THREE.Mesh(innerGrooveGeo, bearingGrooveMat);
    innerGroove.rotation.x = -Math.PI / 2;
    innerGroove.position.y = 0.046;
    cap.add(innerGroove);

    const centerPinGeo = this.trackDisposable(
      new THREE.CylinderGeometry(hubRadius * 0.16, hubRadius * 0.18, 0.032, 20)
    );
    const centerPin = new THREE.Mesh(centerPinGeo, bearingBrassMat);
    centerPin.position.y = 0.052;
    cap.add(centerPin);

    const attachments = new THREE.Group();

    // 1. Flywheel ring attachment (floats just above the hub)
    const flywheel = new THREE.Group();
    flywheel.position.y = hubHeight + 0.18;

    const brassMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: '#E59B28',
        roughness: 0.91,
        metalness: 0.03
      })
    );
    const bronzeMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: '#8C5E22',
        roughness: 0.93,
        metalness: 0.03
      })
    );

    const flywheelR = hubRadius * 1.48;
    const flywheelTube = Math.max(0.055, hubRadius * 0.085);
    const torusGeo = this.trackDisposable(new THREE.TorusGeometry(flywheelR, flywheelTube, 12, 48));
    const torus = new THREE.Mesh(torusGeo, brassMat);
    torus.rotation.x = Math.PI / 2;
    torus.castShadow = true;
    flywheel.add(torus);

    const spokeGeo = this.trackDisposable(
      new THREE.CylinderGeometry(hubRadius * 0.048, hubRadius * 0.048, flywheelR * 1.98, 10)
    );
    const nubGeo = this.trackDisposable(new THREE.SphereGeometry(hubRadius * 0.115, 12, 10));
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      if (i < 2) {
        const spoke = new THREE.Mesh(spokeGeo, brassMat);
        spoke.rotation.z = Math.PI / 2;
        spoke.rotation.y = a;
        spoke.castShadow = true;
        flywheel.add(spoke);
      }
      const nub = new THREE.Mesh(nubGeo, bronzeMat);
      nub.position.set(Math.cos(a) * flywheelR, 0, Math.sin(a) * flywheelR);
      nub.castShadow = true;
      flywheel.add(nub);
    }
    attachments.add(flywheel);

    // 2. Decorative 3D brass gear ring around the base of the hub
    const gearRing = new THREE.Group();
    gearRing.position.y = 0.04;
    const gearShape = new THREE.Shape();
    const teeth = 14;
    const rInner = hubRadius * 1.06;
    const rOuter = hubRadius * 1.32;
    for (let i = 0; i < teeth; i++) {
      const step = (Math.PI * 2) / teeth;
      const a0 = i * step;
      const a1 = a0 + step * 0.22;
      const a2 = a0 + step * 0.5;
      const a3 = a0 + step * 0.72;
      if (i === 0) {
        gearShape.moveTo(Math.cos(a0) * rInner, Math.sin(a0) * rInner);
      } else {
        gearShape.lineTo(Math.cos(a0) * rInner, Math.sin(a0) * rInner);
      }
      gearShape.lineTo(Math.cos(a1) * rOuter, Math.sin(a1) * rOuter);
      gearShape.lineTo(Math.cos(a2) * rOuter, Math.sin(a2) * rOuter);
      gearShape.lineTo(Math.cos(a3) * rInner, Math.sin(a3) * rInner);
    }
    gearShape.closePath();

    const holePath = new THREE.Path();
    holePath.absarc(0, 0, hubRadius * 0.8, 0, Math.PI * 2, true);
    gearShape.holes.push(holePath);

    const gearGeo = this.trackDisposable(
      new THREE.ExtrudeGeometry(gearShape, {
        depth: 0.14,
        bevelEnabled: true,
        bevelThickness: 0.02,
        bevelSize: 0.02,
        bevelSegments: 2
      })
    );
    gearGeo.rotateX(-Math.PI / 2);

    const gearMesh = new THREE.Mesh(gearGeo, bronzeMat);
    gearMesh.castShadow = true;
    gearMesh.receiveShadow = true;
    gearRing.add(gearMesh);
    attachments.add(gearRing);

    // 3. Subtle inner bright glow core ring showing motorized spin
    const motorGeo = this.trackDisposable(
      new THREE.TorusGeometry(hubRadius * 0.58, hubRadius * 0.072, 12, 32)
    );
    const motorMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: '#FFF3C4',
        emissive: new THREE.Color('#FFBE3D'),
        emissiveIntensity: 0.72,
        roughness: 0.9,
        metalness: 0.02
      })
    );
    const motorCore = new THREE.Mesh(motorGeo, motorMat);
    motorCore.rotation.x = Math.PI / 2;
    motorCore.position.y = hubHeight + 0.03;
    attachments.add(motorCore);

    return { body, cap, attachments, flywheel, gearRing, motorCore };
  }

  public setHubUpgrades(gearLv: number, flywheelLv: number, motorLv: number): void {
    this.gearRingGroup.visible = gearLv > 0;
    this.flywheelGroup.visible = flywheelLv > 0;
    this.motorCoreMesh.visible = motorLv > 0;
    this.motorLv = Math.max(0, motorLv);

    if (gearLv > 0) {
      const s = 1 + Math.min(4, gearLv - 1) * 0.045;
      this.gearRingGroup.scale.set(s, 1, s);
    }
    if (flywheelLv > 0) {
      const s = 0.96 + Math.min(4, flywheelLv - 1) * 0.055;
      this.flywheelGroup.scale.set(s, 1, s);
    }
  }

  private buildStation(): void {
    const group = this.createSubwayEntrance({
      openingW: 3.2,
      stairDepth: 2.15,
      curbThick: 0.28,
      curbHeight: 0.09,
      frontLipHeight: 0.16,
      includeCenterRail: true,
      plaqueSize: 0.56
    });
    group.position.set(0, 0, WORLD_CONFIG.stationZ);
    this.scene.add(group);
  }

  private buildSecondaryStation(): THREE.Group {
    const group = this.createSubwayEntrance({
      openingW: 2.25,
      stairDepth: 1.65,
      curbThick: 0.22,
      curbHeight: 0.08,
      frontLipHeight: 0.14,
      includeCenterRail: false,
      plaqueSize: 0.44
    });
    // Left-front plaza position balancing the bus stop on the right
    group.position.set(-6.85, 0, 7.15);
    group.visible = false;
    this.scene.add(group);
    return group;
  }

  private createSubwayEntrance(opts: {
    openingW: number;
    stairDepth: number;
    curbThick: number;
    curbHeight: number;
    frontLipHeight: number;
    includeCenterRail: boolean;
    plaqueSize: number;
  }): THREE.Group {
    const group = new THREE.Group();
    const {
      openingW,
      stairDepth,
      curbThick,
      curbHeight,
      frontLipHeight,
      includeCenterRail,
      plaqueSize
    } = opts;

    const frameMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: '#F7F1E7',
        roughness: 0.95,
        metalness: 0.0
      })
    );
    const railMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: '#2B2928',
        roughness: 0.92,
        metalness: 0.03
      })
    );
    const recessWallMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: '#3D3731',
        roughness: 0.96,
        metalness: 0.0
      })
    );
    const pitBaseMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: '#26221E',
        roughness: 0.98,
        metalness: 0.0
      })
    );

    // Dark recessed interior base cut cleanly into the floor
    const pitGeo = this.trackDisposable(new THREE.PlaneGeometry(openingW + 0.02, stairDepth + 0.02));
    const pitFloor = new THREE.Mesh(pitGeo, pitBaseMat);
    pitFloor.rotation.x = -Math.PI / 2;
    pitFloor.position.set(0, 0.004, 0);
    pitFloor.receiveShadow = true;
    group.add(pitFloor);

    // Inner recessed side liner walls so the cutout has crisp depth
    const linerH = 0.14;
    const sideLinerGeo = this.trackDisposable(new THREE.BoxGeometry(0.06, linerH, stairDepth + 0.02));
    for (const side of [-1, 1] as const) {
      const liner = new THREE.Mesh(sideLinerGeo, recessWallMat);
      liner.position.set(side * (openingW * 0.5 - 0.01), linerH * 0.5, 0);
      liner.receiveShadow = true;
      group.add(liner);
    }

    // Dark doorway backstop lining at the deep (+Z) end of the stairwell
    const backWallGeo = this.trackDisposable(new THREE.BoxGeometry(openingW + 0.04, 0.22, 0.14));
    const backWall = new THREE.Mesh(backWallGeo, recessWallMat);
    backWall.position.set(0, 0.11, stairDepth * 0.5 - 0.05);
    backWall.receiveShadow = true;
    group.add(backWall);

    // 6 crisp stepped gray-taupe treads sloping down into the recessed opening
    const treadColors = ['#DDD4C7', '#D2C8BA', '#C6BCB0', '#B6ACA0', '#9D9386', '#746B60'];
    const numSteps = treadColors.length;
    const stepD = (stairDepth - 0.12) / numSteps;
    for (let i = 0; i < numSteps; i++) {
      const mat = this.trackDisposable(
        new THREE.MeshStandardMaterial({
          color: treadColors[i],
          roughness: 0.95,
          metalness: 0.0
        })
      );
      const t = i / (numSteps - 1);
      const h = lerp(0.085, 0.01, t);
      const treadGeo = this.trackDisposable(new THREE.BoxGeometry(openingW - 0.08, h, stepD - 0.02));
      const tread = new THREE.Mesh(treadGeo, mat);
      const zPos = -stairDepth * 0.5 + stepD * (i + 0.5);
      tread.position.set(0, h * 0.5 + 0.004, zPos);
      tread.receiveShadow = true;
      tread.castShadow = i === 0;
      group.add(tread);
    }

    // Flush beveled cream U-curb border frame (left, right, and front lip)
    const addCurb = (w: number, h: number, d: number, x: number, z: number): void => {
      const shape = new THREE.Shape();
      const bev = 0.025;
      const hw = Math.max(0.04, w * 0.5 - bev);
      const hd = Math.max(0.04, d * 0.5 - bev);
      shape.moveTo(-hw, -hd);
      shape.lineTo(hw, -hd);
      shape.lineTo(hw, hd);
      shape.lineTo(-hw, hd);
      shape.closePath();

      const geo = this.trackDisposable(
        new THREE.ExtrudeGeometry(shape, {
          depth: Math.max(0.02, h - bev * 2),
          bevelEnabled: true,
          bevelThickness: bev,
          bevelSize: bev,
          bevelSegments: 2
        })
      );
      geo.rotateX(-Math.PI / 2);

      const mesh = new THREE.Mesh(geo, frameMat);
      mesh.position.set(x, bev, z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
    };

    const sideLen = stairDepth + curbThick * 0.5;
    // Left flush curb
    addCurb(curbThick, curbHeight, sideLen, -(openingW * 0.5 + curbThick * 0.5), curbThick * 0.16);
    // Right flush curb
    addCurb(curbThick, curbHeight, sideLen, openingW * 0.5 + curbThick * 0.5, curbThick * 0.16);
    // Front (+Z) lip curb
    addCurb(
      openingW + curbThick * 2,
      frontLipHeight,
      curbThick * 1.1,
      0,
      stairDepth * 0.5 + curbThick * 0.38
    );

    // Sleek dark charcoal handrails sloping gently down along left and right edges
    const frontRailH = 0.34;
    const backRailH = 0.42;
    const postFrontGeo = this.trackDisposable(new THREE.CylinderGeometry(0.028, 0.028, frontRailH, 10));
    const postBackGeo = this.trackDisposable(new THREE.CylinderGeometry(0.028, 0.028, backRailH, 10));
    const spanZ = stairDepth * 0.84;
    const deltaY = backRailH - frontRailH;
    const barLen = Math.hypot(spanZ, deltaY);
    const barSlope = Math.atan2(deltaY, spanZ);
    const topBarGeo = this.trackDisposable(new THREE.CylinderGeometry(0.032, 0.032, barLen, 10));

    for (const side of [-1, 1] as const) {
      const rx = side * (openingW * 0.5 + curbThick * 0.5);
      const frontPost = new THREE.Mesh(postFrontGeo, railMat);
      frontPost.position.set(rx, curbHeight + frontRailH * 0.5 - 0.015, stairDepth * 0.38);
      frontPost.castShadow = true;
      group.add(frontPost);

      const backPost = new THREE.Mesh(postBackGeo, railMat);
      backPost.position.set(rx, curbHeight + backRailH * 0.5 - 0.015, -stairDepth * 0.42);
      backPost.castShadow = true;
      group.add(backPost);

      const bar = new THREE.Mesh(topBarGeo, railMat);
      bar.rotation.x = Math.PI / 2 - barSlope;
      bar.position.set(
        rx,
        curbHeight + (frontRailH + backRailH) * 0.5 - 0.015,
        -0.02
      );
      bar.castShadow = true;
      group.add(bar);
    }

    // Center divider slim rail on main station
    if (includeCenterRail) {
      const centerBarGeo = this.trackDisposable(
        new THREE.CylinderGeometry(0.024, 0.024, stairDepth * 0.72, 8)
      );
      const centerPostGeo = this.trackDisposable(new THREE.CylinderGeometry(0.024, 0.024, 0.28, 8));
      const cPost = new THREE.Mesh(centerPostGeo, railMat);
      cPost.position.set(0, 0.2, -stairDepth * 0.28);
      cPost.castShadow = true;
      group.add(cPost);

      const cBar = new THREE.Mesh(centerBarGeo, railMat);
      cBar.rotation.x = Math.PI / 2;
      cBar.position.set(0, 0.31, 0.05);
      cBar.castShadow = true;
      group.add(cBar);
    }

    // Blue 'M' subway sign plaque centered on the inside front lip of the stairwell
    const plaqueTex = this.createMetroSignTexture();
    const plaqueGeo = this.trackDisposable(new THREE.BoxGeometry(plaqueSize, plaqueSize, 0.05));
    const plaqueFaceMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        map: plaqueTex,
        roughness: 0.91,
        metalness: 0.01
      })
    );
    const plaqueSideMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: '#2563B8',
        roughness: 0.92,
        metalness: 0.01
      })
    );
    const plaque = new THREE.Mesh(plaqueGeo, [
      plaqueSideMat,
      plaqueSideMat,
      plaqueSideMat,
      plaqueSideMat,
      plaqueFaceMat,
      plaqueSideMat
    ]);
    plaque.position.set(0, frontLipHeight + plaqueSize * 0.42, stairDepth * 0.5 + 0.05);
    plaque.rotation.x = -0.32;
    plaque.castShadow = true;
    group.add(plaque);

    return group;
  }

  private createMetroSignTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.fillStyle = '#2563B8';
      ctx.fillRect(0, 0, 128, 128);

      // Subtle white border frame
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 8;
      ctx.strokeRect(10, 10, 108, 108);

      // Crisp bold 'M'
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 78px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('M', 64, 68);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    this.trackDisposable(tex);
    return tex;
  }

  private buildBusStop(): {
    group: THREE.Group;
    visualGroup: THREE.Group;
    lockRing: THREE.Mesh;
  } {
    const group = new THREE.Group();
    group.position.set(WORLD_CONFIG.busStopX, 0, WORLD_CONFIG.busStopZ - 0.55);

    const visualGroup = new THREE.Group();
    group.add(visualGroup);

    const registerMat = (color: string, roughness: number, metalness = 0.05, opacity = 1) => {
      const mat = this.trackDisposable(
        new THREE.MeshStandardMaterial({
          color,
          roughness,
          metalness,
          transparent: true,
          opacity
        })
      );
      this.busStopMaterials.push({
        material: mat,
        baseColor: new THREE.Color(color),
        baseOpacity: opacity
      });
      return mat;
    };

    const concreteMat = registerMat('#EAE1D3', 0.95, 0.0, 1);
    const frameMat = registerMat('#2D2B2A', 0.92, 0.03, 1);
    const roofMat = registerMat('#FBF7F0', 0.94, 0.0, 1);
    const glassMat = registerMat('#BFD6E8', 0.9, 0.02, 0.52);
    const woodMat = registerMat('#C8955A', 0.93, 0.0, 1);
    const signMat = registerMat('#3578CC', 0.92, 0.01, 1);

    // Subtle platform pad
    const padGeo = this.trackDisposable(new THREE.BoxGeometry(2.85, 0.1, 1.45));
    const pad = new THREE.Mesh(padGeo, concreteMat);
    pad.position.set(0, 0.05, 0);
    pad.receiveShadow = true;
    pad.castShadow = true;
    visualGroup.add(pad);

    // Slim charcoal support posts
    const postGeo = this.trackDisposable(new THREE.CylinderGeometry(0.036, 0.036, 1.55, 10));
    const postPositions = [
      [-1.12, -0.45],
      [1.12, -0.45],
      [-1.12, 0.2],
      [1.12, 0.2]
    ];
    for (const [px, pz] of postPositions) {
      const post = new THREE.Mesh(postGeo, frameMat);
      post.position.set(px, 0.1 + 1.55 * 0.5, pz);
      post.castShadow = true;
      visualGroup.add(post);
    }

    // Curved glass back panel
    const backGeo = this.trackDisposable(new THREE.BoxGeometry(2.2, 1.28, 0.05));
    const backPanel = new THREE.Mesh(backGeo, glassMat);
    backPanel.position.set(0, 0.8, -0.45);
    visualGroup.add(backPanel);

    // Roof overhang with slight sleek curve illusion
    const roofGeo = this.trackDisposable(new THREE.BoxGeometry(2.65, 0.1, 1.28));
    const roof = new THREE.Mesh(roofGeo, roofMat);
    roof.position.set(0, 1.68, -0.05);
    roof.rotation.x = 0.05;
    roof.castShadow = true;
    roof.receiveShadow = true;
    visualGroup.add(roof);

    // Wooden bench inside shelter
    const seatGeo = this.trackDisposable(new THREE.BoxGeometry(1.45, 0.07, 0.36));
    const seat = new THREE.Mesh(seatGeo, woodMat);
    seat.position.set(0, 0.42, -0.2);
    seat.castShadow = true;
    visualGroup.add(seat);

    const legGeo = this.trackDisposable(new THREE.BoxGeometry(0.08, 0.32, 0.28));
    for (const lx of [-0.52, 0.52]) {
      const leg = new THREE.Mesh(legGeo, frameMat);
      leg.position.set(lx, 0.24, -0.2);
      leg.castShadow = true;
      visualGroup.add(leg);
    }

    // Route sign pole next to shelter
    const poleGeo = this.trackDisposable(new THREE.CylinderGeometry(0.032, 0.032, 1.85, 10));
    const pole = new THREE.Mesh(poleGeo, frameMat);
    pole.position.set(-1.32, 0.96, 0.48);
    pole.castShadow = true;
    visualGroup.add(pole);

    const signGeo = this.trackDisposable(new THREE.BoxGeometry(0.42, 0.42, 0.05));
    const sign = new THREE.Mesh(signGeo, signMat);
    sign.position.set(-1.32, 1.72, 0.48);
    sign.castShadow = true;
    visualGroup.add(sign);

    // Pulsing amber lock ring underneath when locked
    const ringGeo = this.trackDisposable(new THREE.RingGeometry(1.52, 1.68, 40));
    const ringMat = this.trackDisposable(
      new THREE.MeshBasicMaterial({
        color: '#FFA724',
        transparent: true,
        opacity: 0.58,
        side: THREE.DoubleSide,
        depthWrite: false
      })
    );
    const lockRing = new THREE.Mesh(ringGeo, ringMat);
    lockRing.rotation.x = -Math.PI / 2;
    lockRing.position.set(0, 0.025, 0);
    group.add(lockRing);

    this.scene.add(group);
    return { group, visualGroup, lockRing };
  }

  private buildCityBus(): THREE.Group {
    const bus = new THREE.Group();

    const bodyMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: '#FBF6EE',
        roughness: 0.93,
        metalness: 0.01
      })
    );
    const roofPodMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: '#EFE8DC',
        roughness: 0.94,
        metalness: 0.0
      })
    );
    const stripeMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: '#4E86C6',
        roughness: 0.92,
        metalness: 0.01
      })
    );
    const windowMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: '#7EA9CF',
        roughness: 0.9,
        metalness: 0.02
      })
    );
    const tireMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: '#2B2928',
        roughness: 0.96,
        metalness: 0.0
      })
    );
    const hubcapMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: '#DED7CB',
        roughness: 0.91,
        metalness: 0.03
      })
    );
    const headlightMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({
        color: '#FFF6D6',
        emissive: new THREE.Color('#FFD97A'),
        emissiveIntensity: 0.45,
        roughness: 0.9,
        metalness: 0.0
      })
    );

    // Rounded minimalist cream-white chassis (length 3.2 along X, width 1.16 along Z, height 1.06 along Y)
    const length = 3.2;
    const width = 1.16;
    const height = 1.02;
    const bevel = 0.08;
    const hw = length * 0.5 - bevel;
    const hh = height * 0.5 - bevel;
    const cr = 0.14;

    const sideShape = new THREE.Shape();
    sideShape.moveTo(-hw + cr, -hh);
    sideShape.lineTo(hw - cr, -hh);
    sideShape.quadraticCurveTo(hw, -hh, hw, -hh + cr);
    sideShape.lineTo(hw, hh - cr);
    sideShape.quadraticCurveTo(hw, hh, hw - cr, hh);
    sideShape.lineTo(-hw + cr, hh);
    sideShape.quadraticCurveTo(-hw, hh, -hw, hh - cr);
    sideShape.lineTo(-hw, -hh + cr);
    sideShape.quadraticCurveTo(-hw, -hh, -hw + cr, -hh);
    sideShape.closePath();

    const bodyGeo = this.trackDisposable(
      new THREE.ExtrudeGeometry(sideShape, {
        depth: width - bevel * 2,
        bevelEnabled: true,
        bevelThickness: bevel,
        bevelSize: bevel,
        bevelSegments: 3,
        curveSegments: 10
      })
    );
    bodyGeo.translate(0, 0, -(width - bevel * 2) * 0.5);

    const bodyMesh = new THREE.Mesh(bodyGeo, bodyMat);
    bodyMesh.position.y = 0.2 + height * 0.5;
    bodyMesh.castShadow = true;
    bodyMesh.receiveShadow = true;
    bus.add(bodyMesh);

    // Subtle cool-blue transit accent stripe along the lower sides
    const stripeGeo = this.trackDisposable(new THREE.BoxGeometry(length - 0.14, 0.08, width + 0.02));
    const stripe = new THREE.Mesh(stripeGeo, stripeMat);
    stripe.position.y = 0.44;
    bus.add(stripe);

    // Cool-blue panoramic passenger windows on both sides
    const winGeo = this.trackDisposable(new THREE.BoxGeometry(0.62, 0.34, 0.04));
    const winXs = [-0.88, -0.18, 0.52, 1.12];
    for (const wx of winXs) {
      for (const side of [-1, 1] as const) {
        const w = new THREE.Mesh(winGeo, windowMat);
        w.position.set(wx, 0.84, side * (width * 0.5 + 0.002));
        bus.add(w);
      }
    }

    // Wrap-around front windshield (-X is front when driving right-to-left)
    const frontWinGeo = this.trackDisposable(new THREE.BoxGeometry(0.05, 0.42, width - 0.22));
    const frontWin = new THREE.Mesh(frontWinGeo, windowMat);
    frontWin.position.set(-length * 0.5 - 0.002, 0.84, 0);
    bus.add(frontWin);

    // Subtle rear window
    const rearWinGeo = this.trackDisposable(new THREE.BoxGeometry(0.04, 0.3, width - 0.36));
    const rearWin = new THREE.Mesh(rearWinGeo, windowMat);
    rearWin.position.set(length * 0.5 + 0.002, 0.88, 0);
    bus.add(rearWin);

    // Sleek rooftop AC / battery pod
    const podGeo = this.trackDisposable(new THREE.BoxGeometry(1.18, 0.12, 0.68));
    const pod = new THREE.Mesh(podGeo, roofPodMat);
    pod.position.set(0.2, 1.27, 0);
    pod.castShadow = true;
    bus.add(pod);

    // Warm minimalist headlights on front face (-X)
    const lightGeo = this.trackDisposable(new THREE.BoxGeometry(0.04, 0.1, 0.16));
    for (const side of [-1, 1] as const) {
      const hl = new THREE.Mesh(lightGeo, headlightMat);
      hl.position.set(-length * 0.5 - 0.005, 0.42, side * 0.36);
      bus.add(hl);
    }

    // 4 wheels with light hubcaps
    const tireGeo = this.trackDisposable(new THREE.CylinderGeometry(0.21, 0.21, 0.14, 16));
    tireGeo.rotateX(Math.PI / 2);
    const capGeo = this.trackDisposable(new THREE.CylinderGeometry(0.1, 0.1, 0.155, 12));
    capGeo.rotateX(Math.PI / 2);

    const wheelCoords: Array<[number, number]> = [
      [-0.95, width * 0.46],
      [-0.95, -width * 0.46],
      [0.95, width * 0.46],
      [0.95, -width * 0.46]
    ];
    for (const [wx, wz] of wheelCoords) {
      const wheel = new THREE.Mesh(tireGeo, tireMat);
      wheel.position.set(wx, 0.21, wz);
      wheel.castShadow = true;
      const cap = new THREE.Mesh(capGeo, hubcapMat);
      wheel.add(cap);
      bus.add(wheel);
      this.cityBusWheels.push(wheel);
    }

    // Default parking lane position in front of the bus shelter
    bus.position.set(11.5, 0, 1.65);
    return bus;
  }

  private buildLandmarks(): {
    group: THREE.Group;
    models: Record<CityLandmark['landmark'], THREE.Group>;
  } {
    const group = new THREE.Group();
    // Upper-left framing matching the reference diorama
    group.position.set(-6.9, 0, -2.2);
    group.rotation.y = 0.34;
    group.visible = false;
    this.scene.add(group);

    const models: Record<CityLandmark['landmark'], THREE.Group> = {
      arch: this.buildArchLandmark(),
      tower: this.buildTowerLandmark(),
      dome: this.buildDomeLandmark(),
      bridge: this.buildBridgeLandmark()
    };

    for (const key of Object.keys(models) as Array<CityLandmark['landmark']>) {
      models[key].visible = false;
      group.add(models[key]);
    }

    return { group, models };
  }

  private buildArchLandmark(): THREE.Group {
    const g = new THREE.Group();
    const stoneMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({ color: '#D9BFA0', roughness: 0.95, metalness: 0.0 })
    );
    const trimMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({ color: '#E8D4B8', roughness: 0.94, metalness: 0.0 })
    );
    const darkVaultMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({ color: '#B59B7E', roughness: 0.96, metalness: 0.0 })
    );

    // Stepped wide base plinth (2 tiers)
    const lowerPlinthGeo = this.trackDisposable(new THREE.BoxGeometry(3.0, 0.14, 1.48));
    const lowerPlinth = new THREE.Mesh(lowerPlinthGeo, trimMat);
    lowerPlinth.position.y = 0.07;
    lowerPlinth.castShadow = true;
    lowerPlinth.receiveShadow = true;
    g.add(lowerPlinth);

    const plinthGeo = this.trackDisposable(new THREE.BoxGeometry(2.6, 0.18, 1.16));
    const plinth = new THREE.Mesh(plinthGeo, stoneMat);
    plinth.position.y = 0.23;
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    g.add(plinth);

    // Sculpted arch body via ExtrudeGeometry with real arched vault cutout
    const shape = new THREE.Shape();
    shape.moveTo(-1.12, 0);
    shape.lineTo(-0.46, 0);
    shape.lineTo(-0.46, 0.95);
    shape.absarc(0, 0.95, 0.46, Math.PI, 0, true);
    shape.lineTo(0.46, 0);
    shape.lineTo(1.12, 0);
    shape.lineTo(1.12, 2.05);
    shape.lineTo(-1.12, 2.05);
    shape.closePath();

    const archGeo = this.trackDisposable(
      new THREE.ExtrudeGeometry(shape, {
        depth: 0.72,
        bevelEnabled: true,
        bevelThickness: 0.05,
        bevelSize: 0.04,
        bevelSegments: 2,
        curveSegments: 24
      })
    );
    archGeo.translate(0, 0, -0.36);

    const archMesh = new THREE.Mesh(archGeo, stoneMat);
    archMesh.position.y = 0.32;
    archMesh.castShadow = true;
    archMesh.receiveShadow = true;
    g.add(archMesh);

    // Engaged pilasters flanking the arch piers on front & back
    const pilasterGeo = this.trackDisposable(new THREE.BoxGeometry(0.18, 1.98, 0.14));
    for (const px of [-0.94, -0.58, 0.58, 0.94]) {
      for (const side of [-1, 1] as const) {
        const pil = new THREE.Mesh(pilasterGeo, trimMat);
        pil.position.set(px, 1.32, side * 0.41);
        pil.castShadow = true;
        pil.receiveShadow = true;
        g.add(pil);
      }
    }

    // Subtle keystone block at arch apex
    const keystoneGeo = this.trackDisposable(new THREE.BoxGeometry(0.22, 0.24, 0.88));
    const keystone = new THREE.Mesh(keystoneGeo, trimMat);
    keystone.position.y = 1.78;
    keystone.castShadow = true;
    g.add(keystone);

    // Recessed inner vault ring detail
    const vaultGeo = this.trackDisposable(new THREE.CylinderGeometry(0.45, 0.45, 0.66, 20, 1, true, 0, Math.PI));
    const vault = new THREE.Mesh(vaultGeo, darkVaultMat);
    vault.rotation.z = Math.PI / 2;
    vault.rotation.y = Math.PI / 2;
    vault.position.y = 1.27;
    g.add(vault);

    // Stepped cornice & attic crown with corner parapet finials
    const corniceGeo = this.trackDisposable(new THREE.BoxGeometry(2.54, 0.16, 1.06));
    const cornice = new THREE.Mesh(corniceGeo, trimMat);
    cornice.position.y = 2.46;
    cornice.castShadow = true;
    g.add(cornice);

    const atticGeo = this.trackDisposable(new THREE.BoxGeometry(2.12, 0.34, 0.78));
    const attic = new THREE.Mesh(atticGeo, stoneMat);
    attic.position.y = 2.7;
    attic.castShadow = true;
    g.add(attic);

    const capGeo = this.trackDisposable(new THREE.BoxGeometry(2.3, 0.12, 0.92));
    const cap = new THREE.Mesh(capGeo, trimMat);
    cap.position.y = 2.92;
    cap.castShadow = true;
    g.add(cap);

    const finialGeo = this.trackDisposable(new THREE.BoxGeometry(0.16, 0.18, 0.16));
    for (const fx of [-0.96, 0.96]) {
      for (const fz of [-0.3, 0.3]) {
        const finial = new THREE.Mesh(finialGeo, trimMat);
        finial.position.set(fx, 3.06, fz);
        finial.castShadow = true;
        g.add(finial);
      }
    }

    return g;
  }


  private buildTowerLandmark(): THREE.Group {
    const g = new THREE.Group();
    const stoneMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({ color: '#E2D0B6', roughness: 0.95, metalness: 0.0 })
    );
    const roofMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({ color: '#5F7D7B', roughness: 0.93, metalness: 0.02 })
    );
    const clockMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({ color: '#FFFDF8', roughness: 0.92, metalness: 0.0 })
    );

    const goldMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({ color: '#E9AE43', roughness: 0.9, metalness: 0.03 })
    );

    // 2-tier stepped plinth
    const lowerBaseGeo = this.trackDisposable(new THREE.BoxGeometry(1.92, 0.14, 1.92));
    const lowerBase = new THREE.Mesh(lowerBaseGeo, stoneMat);
    lowerBase.position.y = 0.07;
    lowerBase.castShadow = true;
    lowerBase.receiveShadow = true;
    g.add(lowerBase);

    const baseGeo = this.trackDisposable(new THREE.BoxGeometry(1.52, 0.24, 1.52));
    const base = new THREE.Mesh(baseGeo, stoneMat);
    base.position.y = 0.26;
    base.castShadow = true;
    base.receiveShadow = true;
    g.add(base);

    const shaftGeo = this.trackDisposable(new THREE.BoxGeometry(1.12, 2.15, 1.12));
    const shaft = new THREE.Mesh(shaftGeo, stoneMat);
    shaft.position.y = 1.45;
    shaft.castShadow = true;
    shaft.receiveShadow = true;
    g.add(shaft);

    // Corner pilasters framing the shaft
    const cornerPilGeo = this.trackDisposable(new THREE.BoxGeometry(0.18, 2.12, 0.18));
    for (const cx of [-0.54, 0.54]) {
      for (const cz of [-0.54, 0.54]) {
        const pil = new THREE.Mesh(cornerPilGeo, stoneMat);
        pil.position.set(cx, 1.45, cz);
        pil.castShadow = true;
        g.add(pil);
      }
    }

    // Small decorative clock faces on front & right sides
    const faceGeo = this.trackDisposable(new THREE.CylinderGeometry(0.27, 0.27, 0.06, 20));
    const faceFront = new THREE.Mesh(faceGeo, clockMat);
    faceFront.rotation.x = Math.PI / 2;
    faceFront.position.set(0, 2.04, 0.57);
    g.add(faceFront);

    const faceSide = new THREE.Mesh(faceGeo, clockMat);
    faceSide.rotation.z = Math.PI / 2;
    faceSide.position.set(0.57, 2.04, 0);
    g.add(faceSide);

    const collarGeo = this.trackDisposable(new THREE.BoxGeometry(1.36, 0.18, 1.36));
    const collar = new THREE.Mesh(collarGeo, roofMat);
    collar.position.y = 2.62;
    collar.castShadow = true;
    g.add(collar);

    const belfryGeo = this.trackDisposable(new THREE.BoxGeometry(0.96, 0.34, 0.96));
    const belfry = new THREE.Mesh(belfryGeo, stoneMat);
    belfry.position.y = 2.86;
    belfry.castShadow = true;
    g.add(belfry);

    const spireGeo = this.trackDisposable(new THREE.ConeGeometry(0.68, 1.42, 4));
    const spire = new THREE.Mesh(spireGeo, roofMat);
    spire.rotation.y = Math.PI / 4;
    spire.position.y = 3.74;
    spire.castShadow = true;
    g.add(spire);

    const orbGeo = this.trackDisposable(new THREE.SphereGeometry(0.085, 12, 10));
    const orb = new THREE.Mesh(orbGeo, goldMat);
    orb.position.y = 4.48;
    orb.castShadow = true;
    g.add(orb);

    return g;
  }


  private buildDomeLandmark(): THREE.Group {
    const g = new THREE.Group();
    const marbleMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({ color: '#F2E7D8', roughness: 0.95, metalness: 0.0 })
    );
    const domeMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({ color: '#6E9A96', roughness: 0.93, metalness: 0.02 })
    );
    const goldMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({ color: '#E9AE43', roughness: 0.9, metalness: 0.03 })
    );

    // 2-tier stepped circular plinth
    const lowerBaseGeo = this.trackDisposable(new THREE.CylinderGeometry(1.52, 1.62, 0.14, 36));
    const lowerBase = new THREE.Mesh(lowerBaseGeo, marbleMat);
    lowerBase.position.y = 0.07;
    lowerBase.castShadow = true;
    lowerBase.receiveShadow = true;
    g.add(lowerBase);

    const baseGeo = this.trackDisposable(new THREE.CylinderGeometry(1.26, 1.36, 0.22, 32));
    const base = new THREE.Mesh(baseGeo, marbleMat);
    base.position.y = 0.25;
    base.castShadow = true;
    base.receiveShadow = true;
    g.add(base);

    // Ring of columns with subtle capitals
    const colGeo = this.trackDisposable(new THREE.CylinderGeometry(0.085, 0.095, 1.12, 12));
    const capColGeo = this.trackDisposable(new THREE.BoxGeometry(0.24, 0.07, 0.24));
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI * 2) / 8;
      const cx = Math.cos(a) * 0.94;
      const cz = Math.sin(a) * 0.94;
      const col = new THREE.Mesh(colGeo, marbleMat);
      col.position.set(cx, 0.92, cz);
      col.castShadow = true;
      g.add(col);

      const capCol = new THREE.Mesh(capColGeo, marbleMat);
      capCol.position.set(cx, 1.48, cz);
      capCol.rotation.y = -a;
      capCol.castShadow = true;
      g.add(capCol);
    }

    const coreGeo = this.trackDisposable(new THREE.CylinderGeometry(0.68, 0.68, 1.1, 24));
    const core = new THREE.Mesh(coreGeo, marbleMat);
    core.position.y = 0.9;
    core.castShadow = true;
    g.add(core);

    const drumGeo = this.trackDisposable(new THREE.CylinderGeometry(1.12, 1.08, 0.22, 32));
    const drum = new THREE.Mesh(drumGeo, marbleMat);
    drum.position.y = 1.6;
    drum.castShadow = true;
    g.add(drum);

    const domeGeo = this.trackDisposable(
      new THREE.SphereGeometry(0.96, 28, 18, 0, Math.PI * 2, 0, Math.PI * 0.52)
    );
    const dome = new THREE.Mesh(domeGeo, domeMat);
    dome.position.y = 1.68;
    dome.castShadow = true;
    g.add(dome);

    // Lantern cupola beneath the finial
    const cupolaGeo = this.trackDisposable(new THREE.CylinderGeometry(0.2, 0.24, 0.28, 16));
    const cupola = new THREE.Mesh(cupolaGeo, marbleMat);
    cupola.position.y = 2.62;
    cupola.castShadow = true;
    g.add(cupola);

    const finialGeo = this.trackDisposable(new THREE.CylinderGeometry(0.035, 0.085, 0.34, 10));
    const finial = new THREE.Mesh(finialGeo, goldMat);
    finial.position.y = 2.9;
    finial.castShadow = true;
    g.add(finial);

    return g;
  }


  private buildBridgeLandmark(): THREE.Group {
    const g = new THREE.Group();
    const stoneMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({ color: '#DEC8AB', roughness: 0.95, metalness: 0.0 })
    );
    const terracottaMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({ color: '#C97B5E', roughness: 0.94, metalness: 0.01 })
    );

    const trimMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({ color: '#EDE0CE', roughness: 0.94, metalness: 0.0 })
    );

    // Stepped stone abutment plinth base
    const baseGeo = this.trackDisposable(new THREE.BoxGeometry(4.12, 0.14, 1.04));
    const base = new THREE.Mesh(baseGeo, trimMat);
    base.position.y = 0.07;
    base.castShadow = true;
    base.receiveShadow = true;
    g.add(base);

    const shape = new THREE.Shape();
    shape.moveTo(-1.85, 0);
    shape.lineTo(-1.25, 0);
    shape.absarc(-0.72, 0.35, 0.5, Math.PI, 0, true);
    shape.lineTo(-0.22, 0);
    shape.lineTo(0.22, 0);
    shape.absarc(0.72, 0.35, 0.5, Math.PI, 0, true);
    shape.lineTo(1.22, 0);
    shape.lineTo(1.85, 0);
    shape.lineTo(1.85, 1.32);
    shape.lineTo(-1.85, 1.32);
    shape.closePath();

    const geo = this.trackDisposable(
      new THREE.ExtrudeGeometry(shape, {
        depth: 0.68,
        bevelEnabled: true,
        bevelThickness: 0.04,
        bevelSize: 0.03,
        bevelSegments: 2,
        curveSegments: 20
      })
    );
    geo.translate(0, 0, -0.34);

    const body = new THREE.Mesh(geo, stoneMat);
    body.position.y = 0.14;
    body.castShadow = true;
    body.receiveShadow = true;
    g.add(body);

    // Engaged vertical pier pilasters framing the arches
    const pilGeo = this.trackDisposable(new THREE.BoxGeometry(0.18, 1.24, 0.88));
    for (const px of [-1.54, 0, 1.54]) {
      const pil = new THREE.Mesh(pilGeo, trimMat);
      pil.position.set(px, 0.78, 0);
      pil.castShadow = true;
      pil.receiveShadow = true;
      g.add(pil);
    }

    const deckGeo = this.trackDisposable(new THREE.BoxGeometry(3.92, 0.16, 0.88));
    const deck = new THREE.Mesh(deckGeo, terracottaMat);
    deck.position.y = 1.54;
    deck.castShadow = true;
    g.add(deck);

    // Low side parapet walls & corner posts
    const railGeo = this.trackDisposable(new THREE.BoxGeometry(3.86, 0.12, 0.08));
    for (const side of [-1, 1] as const) {
      const rail = new THREE.Mesh(railGeo, trimMat);
      rail.position.set(0, 1.68, side * 0.38);
      rail.castShadow = true;
      g.add(rail);
    }
    const postGeo = this.trackDisposable(new THREE.BoxGeometry(0.14, 0.24, 0.14));
    for (const px of [-1.86, 0, 1.86]) {
      for (const side of [-1, 1] as const) {
        const post = new THREE.Mesh(postGeo, trimMat);
        post.position.set(px, 1.72, side * 0.38);
        post.castShadow = true;
        g.add(post);
      }
    }

    return g;
  }

  private buildProps(): {
    group: THREE.Group;
    bench: THREE.Group;
    pavers: THREE.Group;
  } {
    const group = new THREE.Group();
    this.scene.add(group);

    // 1. Minimalist 3D sculpted potted cypress & olive trees
    for (let i = 0; i < 4; i++) {
      const cypress = this.createPottedTree('cypress');
      const olive = this.createPottedTree('olive');
      cypress.visible = false;
      olive.visible = false;
      group.add(cypress, olive);
      this.treeNodes.push(
        { group: cypress, type: 'cypress' },
        { group: olive, type: 'olive' }
      );
    }

    // 2. Low cream bollards framing the entrance approach (+Z and -Z mouths)
    const bollardZs = [4.62, 5.55, -4.65];
    for (const z of bollardZs) {
      const left = this.createBollard();
      const right = this.createBollard();
      left.position.set(-2.35, 0, z);
      right.position.set(2.35, 0, z);
      group.add(left, right);
      this.bollardPairs.push({ left, right, z });
    }

    // 3. Subtle sleek stone bench
    const bench = this.createStoneBench();
    group.add(bench);

    // 4. Clean soft paver guide strips leading from subway stairs & bus stop toward the door
    const pavers = this.createPaverGuides();
    group.add(pavers);

    return { group, bench, pavers };
  }

  private createPottedTree(type: 'cypress' | 'olive'): THREE.Group {
    const g = new THREE.Group();
    const soilMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({ color: '#6C5D4F', roughness: 0.96, metalness: 0.0 })
    );
    const trunkMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({ color: '#8A6F56', roughness: 0.95, metalness: 0.0 })
    );

    // Tapered cream planter pot with subtle top rim
    const potGeo = this.trackDisposable(new THREE.CylinderGeometry(0.42, 0.3, 0.56, 18));
    const pot = new THREE.Mesh(potGeo, this.planterMat);
    pot.position.y = 0.28;
    pot.castShadow = true;
    pot.receiveShadow = true;
    g.add(pot);

    const rimGeo = this.trackDisposable(new THREE.TorusGeometry(0.415, 0.042, 10, 24));
    const rim = new THREE.Mesh(rimGeo, this.planterMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.54;
    rim.castShadow = true;
    g.add(rim);

    const soilGeo = this.trackDisposable(new THREE.CylinderGeometry(0.37, 0.37, 0.03, 16));
    const soil = new THREE.Mesh(soilGeo, soilMat);
    soil.position.y = 0.54;
    soil.receiveShadow = true;
    g.add(soil);

    if (type === 'cypress') {
      const trunkGeo = this.trackDisposable(new THREE.CylinderGeometry(0.05, 0.065, 0.42, 8));
      const trunk = new THREE.Mesh(trunkGeo, trunkMat);
      trunk.position.y = 0.72;
      trunk.castShadow = true;
      g.add(trunk);

      const lowerGeo = this.trackDisposable(new THREE.ConeGeometry(0.36, 0.92, 12));
      const lower = new THREE.Mesh(lowerGeo, this.foliageMatB);
      lower.position.y = 1.24;
      lower.castShadow = true;
      lower.receiveShadow = true;
      g.add(lower);

      const midGeo = this.trackDisposable(new THREE.ConeGeometry(0.28, 0.85, 12));
      const mid = new THREE.Mesh(midGeo, this.foliageMatA);
      mid.position.y = 1.68;
      mid.castShadow = true;
      mid.receiveShadow = true;
      g.add(mid);

      const topGeo = this.trackDisposable(new THREE.ConeGeometry(0.18, 0.62, 10));
      const top = new THREE.Mesh(topGeo, this.foliageMatA);
      top.position.y = 2.08;
      top.castShadow = true;
      g.add(top);
    } else {
      const trunkGeo = this.trackDisposable(new THREE.CylinderGeometry(0.045, 0.06, 0.62, 8));
      const trunk = new THREE.Mesh(trunkGeo, trunkMat);
      trunk.position.y = 0.84;
      trunk.rotation.z = 0.05;
      trunk.castShadow = true;
      g.add(trunk);

      const puffs: Array<[number, number, number, number, boolean]> = [
        [0, 1.28, 0, 0.36, true],
        [-0.22, 1.18, 0.14, 0.25, false],
        [0.24, 1.22, -0.1, 0.27, true],
        [0.05, 1.44, -0.16, 0.23, true],
        [-0.08, 1.38, 0.2, 0.2, false]
      ];
      for (const [px, py, pz, r, useA] of puffs) {
        const sGeo = this.trackDisposable(new THREE.SphereGeometry(r, 14, 12));
        const s = new THREE.Mesh(sGeo, useA ? this.foliageMatA : this.foliageMatB);
        s.scale.set(1.08, 0.88, 1.04);
        s.position.set(px, py, pz);
        s.castShadow = true;
        s.receiveShadow = true;
        g.add(s);
      }
    }

    return g;
  }

  private createBollard(): THREE.Group {
    const g = new THREE.Group();
    const postGeo = this.trackDisposable(new THREE.CylinderGeometry(0.11, 0.125, 0.56, 16));
    const post = new THREE.Mesh(postGeo, this.planterMat);
    post.position.y = 0.28;
    post.castShadow = true;
    post.receiveShadow = true;
    g.add(post);

    const ringGeo = this.trackDisposable(new THREE.CylinderGeometry(0.115, 0.115, 0.045, 16));
    const ring = new THREE.Mesh(ringGeo, this.accentMat);
    ring.position.y = 0.46;
    g.add(ring);

    const capGeo = this.trackDisposable(new THREE.SphereGeometry(0.11, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.5));
    const cap = new THREE.Mesh(capGeo, this.planterMat);
    cap.position.y = 0.56;
    cap.castShadow = true;
    g.add(cap);

    return g;
  }

  private createStoneBench(): THREE.Group {
    const g = new THREE.Group();
    const legMat = this.trackDisposable(
      new THREE.MeshStandardMaterial({ color: '#4B453F', roughness: 0.93, metalness: 0.02 })
    );

    const seatGeo = this.trackDisposable(new THREE.BoxGeometry(1.75, 0.12, 0.52));
    const seat = new THREE.Mesh(seatGeo, this.planterMat);
    seat.position.y = 0.42;
    seat.castShadow = true;
    seat.receiveShadow = true;
    g.add(seat);

    const trimGeo = this.trackDisposable(new THREE.BoxGeometry(1.62, 0.035, 0.06));
    const trim = new THREE.Mesh(trimGeo, this.accentMat);
    trim.position.set(0, 0.35, 0.21);
    g.add(trim);

    const legGeo = this.trackDisposable(new THREE.BoxGeometry(0.16, 0.36, 0.38));
    for (const lx of [-0.62, 0.62]) {
      const leg = new THREE.Mesh(legGeo, legMat);
      leg.position.set(lx, 0.18, 0);
      leg.castShadow = true;
      leg.receiveShadow = true;
      g.add(leg);
    }

    return g;
  }

  private createPaverGuides(): THREE.Group {
    const g = new THREE.Group();

    const addPaver = (w: number, d: number, x: number, z: number, rotY = 0): void => {
      const geo = this.trackDisposable(new THREE.BoxGeometry(w, 0.014, d));
      const mesh = new THREE.Mesh(geo, this.paverMat);
      mesh.position.set(x, 0.006, z);
      mesh.rotation.y = rotY;
      mesh.receiveShadow = true;
      g.add(mesh);
    };

    // Main subway stairs -> door open mouth (+Z)
    const doorMouthZ = WORLD_CONFIG.doorRadius ?? 3.95;
    const stationFrontZ = WORLD_CONFIG.stationZ - 1.28;
    const mainSteps = 4;
    for (let i = 0; i < mainSteps; i++) {
      const t = i / Math.max(1, mainSteps - 1);
      const z = lerp(stationFrontZ, doorMouthZ + 0.36, t);
      addPaver(2.05, 0.36, 0, z);
    }

    // North exit mouth soft paver strip (-Z)
    for (let i = 0; i < 3; i++) {
      addPaver(1.85, 0.34, 0, -(doorMouthZ + 0.42 + i * 0.62));
    }

    // Bus stop -> front plaza approach curving softly toward the door mouth
    const busX = WORLD_CONFIG.busStopX - 0.9;
    const busZ = WORLD_CONFIG.busStopZ - 0.55;
    const busSteps = 6;
    for (let i = 0; i < busSteps; i++) {
      const t = i / (busSteps - 1);
      const x = lerp(busX, 1.55, t);
      const z = lerp(busZ, 4.95, t * t * 0.85 + t * 0.15);
      const dx = 1.55 - busX;
      const dz = 4.95 - busZ;
      const angle = Math.atan2(dx, dz) * 0.35;
      addPaver(0.76, 0.38, x, z, angle);
    }

    return g;
  }

  private applyPlaceTheme(placeSeed: number): void {
    const idx = ((Math.floor(placeSeed) % PLACE_THEMES.length) + PLACE_THEMES.length) % PLACE_THEMES.length;
    const theme = PLACE_THEMES[idx];
    this.currentPlaceSeed = idx;

    this.scene.background = new THREE.Color(theme.bg);
    if (this.scene.fog instanceof THREE.Fog) {
      this.scene.fog.color.set(theme.bg);
    }
    this.floorMat.color.set(theme.floor);
    this.shadowMat.color.set(theme.shadow);
    this.wallMat.color.set(theme.wall);
    this.paverMat.color.set(theme.paver);
    this.planterMat.color.set(theme.planter);
    this.foliageMatA.color.set(theme.foliageA);
    this.foliageMatB.color.set(theme.foliageB);
    this.accentMat.color.set(theme.accent);

    // Subtle landmark & secondary entrance placement per placeSeed
    this.landmarkGroup.position.set(theme.landmarkPos[0], 0, theme.landmarkPos[1]);
    this.landmarkGroup.rotation.y = theme.landmarkPos[2];

    this.secondaryStationGroup.position.set(
      theme.secondaryStationPos[0],
      0,
      theme.secondaryStationPos[1]
    );
    this.secondaryStationGroup.rotation.y = theme.secondaryStationPos[2];

    // Sleek stone bench placement
    this.stoneBenchGroup.position.set(theme.benchPos[0], 0, theme.benchPos[1]);
    this.stoneBenchGroup.rotation.y = theme.benchPos[2];

    // Bollard spacing variation
    for (const pair of this.bollardPairs) {
      pair.left.position.set(-theme.bollardSpread, 0, pair.z);
      pair.right.position.set(theme.bollardSpread, 0, pair.z);
    }

    // Subtle paver strip lateral shift
    this.paverGuideGroup.position.x = theme.paverShiftX;

    // Position potted tree cluster (4 slots, picking cypress/olive variant per theme)
    for (const node of this.treeNodes) {
      node.group.visible = false;
    }
    let cypressIdx = 0;
    let oliveIdx = 0;
    for (const spec of theme.treeCluster) {
      const targetIdx = spec.type === 'cypress' ? cypressIdx++ : oliveIdx++;
      let count = 0;
      for (const node of this.treeNodes) {
        if (node.type === spec.type) {
          if (count === targetIdx) {
            node.group.position.set(spec.x, 0, spec.z);
            node.group.scale.setScalar(spec.scale);
            node.group.visible = true;
            break;
          }
          count++;
        }
      }
    }
  }

  public setBladeCount(count: number): void {
    const clamped = Math.max(4, Math.min(8, Math.round(count)));
    if (clamped === this.bladeCount && this.bladeMeshes.length === clamped) {
      return;
    }
    this.bladeCount = clamped;
    this.rebuildBlades();
  }

  public setBladeShape(curved: boolean): void {
    if (this.bladesCurved === curved && this.bladeMeshes.length === this.bladeCount) {
      return;
    }
    this.bladesCurved = curved;
    this.rebuildBlades();
  }

  private rebuildBlades(): void {
    const count = Math.max(4, this.bladeCount || 4);

    while (this.bladeGroup.children.length > 0) {
      this.bladeGroup.remove(this.bladeGroup.children[0]);
    }
    for (const d of this.bladeDisposables) {
      d.dispose();
    }
    this.bladeDisposables.length = 0;
    this.bladeMeshes.length = 0;

    const len = WORLD_CONFIG.bladeLength ?? 3.82;
    const thick = clamp(WORLD_CONFIG.bladeThickness ?? 0.29, 0.28, 0.3);
    const height = 0.8;
    const bevel = 0.048;
    const startX = (WORLD_CONFIG.hubRadius ?? 0.82) * 0.52;

    const shape = new THREE.Shape();
    if (this.bladesCurved) {
      // Swirling turbine/scoop blade sweeping gracefully outward inside wallInnerRadius
      const tipR = Math.max(1.2, len - 0.18);
      const sweepRad = 0.56;
      const tipX = tipR * Math.cos(sweepRad);
      const tipY = tipR * Math.sin(sweepRad);

      shape.moveTo(startX, -0.14);
      shape.bezierCurveTo(
        len * 0.36,
        -0.18,
        len * 0.72,
        0.34,
        tipX + 0.08,
        tipY - 0.08
      );
      shape.quadraticCurveTo(
        tipX + 0.14,
        tipY + 0.12,
        tipX - 0.11,
        tipY + 0.09
      );
      shape.bezierCurveTo(
        len * 0.62,
        0.72,
        len * 0.34,
        0.18,
        startX,
        0.14
      );
      shape.closePath();
    } else {
      // Sleek rounded-bevel straight capsule blade
      const r = thick * 0.5 - bevel * 0.45;
      const endX = len - r;
      shape.moveTo(startX, -r);
      shape.lineTo(endX, -r);
      shape.absarc(endX, 0, r, -Math.PI / 2, Math.PI / 2, false);
      shape.lineTo(startX, r);
      shape.closePath();
    }

    const bladeGeo = new THREE.ExtrudeGeometry(shape, {
      depth: Math.max(0.1, height - bevel * 2),
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel * 0.65,
      bevelSegments: 3,
      curveSegments: this.bladesCurved ? 24 : 16
    });
    bladeGeo.rotateX(-Math.PI / 2);

    const bladeMat = new THREE.MeshStandardMaterial({
      color: '#FFA41B',
      roughness: 0.91,
      metalness: 0.01
    });

    this.bladeDisposables.push(bladeGeo, bladeMat);

    const step = (Math.PI * 2) / count;
    for (let i = 0; i < count; i++) {
      const blade = new THREE.Mesh(bladeGeo, bladeMat);
      blade.rotation.y = i * step;
      blade.position.y = bevel;
      blade.castShadow = true;
      blade.receiveShadow = true;
      this.bladeGroup.add(blade);
      this.bladeMeshes.push(blade);
    }
  }

  public setDoorAngle(rad: number): void {
    this.doorGroup.rotation.y = rad;
  }

  public setBoostActive(active: boolean): void {
    this.boostActive = active;
  }

  public setSpinSpeed(omegaRadPerSec: number): void {
    this.targetSpinSpeed = Number.isFinite(omegaRadPerSec) ? omegaRadPerSec : 0;
  }

  public setLevelView(
    level: number,
    landmarkType: CityLandmark['landmark'],
    busStopUnlocked: boolean,
    placeSeed = 0
  ): void {
    const isPlazaView = level >= 2;
    const zoomStep = isPlazaView ? 2.25 + Math.min(2.4, (level - 2) * 0.55) : 0;
    this.targetFrustumHalfH = 8.8 + zoomStep;

    // Update place palette, prop layout, landmark & secondary entrance placement
    this.applyPlaceTheme(placeSeed);

    // Update bus stop locked/unlocked visual state
    const tintLocked = new THREE.Color('#B5B1A9');
    for (const entry of this.busStopMaterials) {
      if (busStopUnlocked) {
        entry.material.color.copy(entry.baseColor);
        entry.material.opacity = entry.baseOpacity;
      } else {
        entry.material.color.copy(entry.baseColor).lerp(tintLocked, 0.55);
        entry.material.opacity = entry.baseOpacity * 0.46;
      }
    }
    this.busStopLockRing.visible = !busStopUnlocked;
    this.busStopUnlocked = busStopUnlocked;
    this.cityBusGroup.visible = busStopUnlocked;
    if (!busStopUnlocked) {
      this.busCycleTime = 0;
    }

    // Reveal second small plaza subway/stair entrance & prominent landmark from Level 2+
    this.secondaryStationGroup.visible = isPlazaView;
    this.landmarkGroup.visible = isPlazaView;
    this.stoneBenchGroup.visible = isPlazaView;
    if (isPlazaView) {
      for (const key of Object.keys(this.landmarkModels) as Array<CityLandmark['landmark']>) {
        this.landmarkModels[key].visible = key === landmarkType;
      }
    }
    this.propsGroup.visible = true;
    void this.currentPlaceSeed;
  }

  public setPanOffset(x: number, z: number): void {
    const clampedX = clamp(x, -this.maxPanX, this.maxPanX);
    const clampedZ = clamp(z, -this.maxPanZ, this.maxPanZ);
    this.targetPanX = clampedX;
    this.targetPanZ = clampedZ;
    this.currentPanX = clampedX;
    this.currentPanZ = clampedZ;
    this.updateCameraTransform();
  }

  public getPanOffset(): { x: number; z: number } {
    return { x: this.currentPanX, z: this.currentPanZ };
  }

  public resetPan(): void {
    this.targetPanX = 0;
    this.targetPanZ = 0;
  }

  public setZoomOffset(offset: number): void {
    const minOffset = 1.35 - this.targetFrustumHalfH;
    const maxOffset = 22.5 - this.targetFrustumHalfH;
    this.targetZoomOffset = clamp(offset, Math.min(-7.5, minOffset), Math.max(12.0, maxOffset));
  }

  public getZoomOffset(): number {
    return this.targetZoomOffset;
  }

  public getDoorHubScreenPos(): { x: number; y: number } {
    this.projVec.set(0, 0.45, 0);
    return this.worldToScreen(this.projVec);
  }

  public getDoorScreenRadiusPx(): number {
    const center = this.getDoorHubScreenPos();
    const outerR = WORLD_CONFIG.wallOuterRadius ?? 4.38;
    this.projVec.set(outerR, 0.45, 0);
    const edgeR = this.worldToScreen(this.projVec);
    this.projVec.set(-outerR, 0.45, 0);
    const edgeL = this.worldToScreen(this.projVec);
    const avg = (Math.hypot(edgeR.x - center.x, edgeR.y - center.y) +
      Math.hypot(edgeL.x - center.x, edgeL.y - center.y)) * 0.5;
    const vw = this.canvas.clientWidth || window.innerWidth || 360;
    const vh = this.canvas.clientHeight || window.innerHeight || 630;
    const maxR = Math.min(vw, vh) * 0.44;
    return clamp(avg * 1.02, 72, Math.max(110, maxR));
  }

  public worldToScreen(vec3: THREE.Vector3): { x: number; y: number } {
    this.projVec.copy(vec3).project(this.camera);
    const rect = this.canvas.getBoundingClientRect();
    const w = rect.width || this.canvas.clientWidth || window.innerWidth;
    const h = rect.height || this.canvas.clientHeight || window.innerHeight;
    return {
      x: rect.left + (this.projVec.x * 0.5 + 0.5) * w,
      y: rect.top + (-this.projVec.y * 0.5 + 0.5) * h
    };
  }

  public screenToWorldOnGround(clientX: number, clientY: number): THREE.Vector3 | null {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    this.ndcVec.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.ndcVec.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.ndcVec, this.camera);
    const hit = this.raycaster.ray.intersectPlane(this.groundPlane, this.hitVec);
    return hit ? hit.clone() : null;
  }

  public setQuality(q: SettingsState['quality']): void {
    const dpr = window.devicePixelRatio || 1;
    let maxRatio = 2;
    let shadowSize = 2048;

    if (q === 'low') {
      maxRatio = 1;
      shadowSize = 1024;
    } else if (q === 'medium') {
      maxRatio = 1.5;
      shadowSize = 1024;
    }

    this.renderer.setPixelRatio(Math.min(dpr, maxRatio));

    if (
      this.keyLight.shadow.mapSize.x !== shadowSize ||
      this.keyLight.shadow.mapSize.y !== shadowSize
    ) {
      this.keyLight.shadow.mapSize.set(shadowSize, shadowSize);
      if (this.keyLight.shadow.map) {
        this.keyLight.shadow.map.dispose();
        this.keyLight.shadow.map = null;
      }
    }
    if (this.floorShadowPlane) {
      this.floorShadowPlane.visible = true;
    }
  }

  public resize(w: number, h: number): void {
    const safeW = Math.max(1, w);
    const safeH = Math.max(1, h);
    this.aspect = Math.max(0.35, safeW / safeH);
    this.renderer.setSize(safeW, safeH, false);
    this.updateCameraFrustum();
  }

  private updateCameraTransform(): void {
    const y = Math.sin(this.tiltRad) * this.camDistance;
    const horiz = Math.cos(this.tiltRad) * this.camDistance;
    // Slight ~13° yaw around Y so the straight wing walls slant gently down-right
    const dx = Math.sin(this.yawRad) * horiz;
    const dz = Math.cos(this.yawRad) * horiz;
    const tx = this.currentPanX;
    const tz = this.baseTargetZ + this.currentPanZ;

    this.camera.position.set(tx + dx, y, tz + dz);
    this.camera.lookAt(tx, 0, tz);
    this.camera.updateMatrixWorld();
  }

  private updateCameraFrustum(): void {
    const effectiveHalfH = clamp(this.currentFrustumHalfH + this.currentZoomOffset, 1.35, 22.5);
    const minHalfW = 0.95;
    const halfH = Math.max(effectiveHalfH, minHalfW / this.aspect);
    const halfW = halfH * this.aspect;

    this.camera.left = -halfW;
    this.camera.right = halfW;
    this.camera.top = halfH;
    this.camera.bottom = -halfH;
    this.camera.updateProjectionMatrix();
  }

  public render(dt = 0.016): void {
    const safeDt = clamp(dt, 0.001, 0.05);

    // Smooth spring-damped zoom interpolation
    const zoomAlpha = 1 - Math.exp(-9.5 * safeDt);
    const prevFrustum = this.currentFrustumHalfH;
    const prevZoom = this.currentZoomOffset;
    this.currentFrustumHalfH = lerp(
      this.currentFrustumHalfH,
      this.targetFrustumHalfH,
      zoomAlpha
    );
    this.currentZoomOffset = lerp(
      this.currentZoomOffset,
      this.targetZoomOffset,
      zoomAlpha
    );
    if (Math.abs(this.currentFrustumHalfH - this.targetFrustumHalfH) < 0.0005) {
      this.currentFrustumHalfH = this.targetFrustumHalfH;
    }
    if (Math.abs(this.currentZoomOffset - this.targetZoomOffset) < 0.0005) {
      this.currentZoomOffset = this.targetZoomOffset;
    }
    if (
      Math.abs(this.currentFrustumHalfH - prevFrustum) > 0.0004 ||
      Math.abs(this.currentZoomOffset - prevZoom) > 0.0004
    ) {
      this.updateCameraFrustum();
    }

    // Direct responsive camera pan easing (feels attached to finger, not rubbery)
    const panAlpha = 1 - Math.exp(-safeDt * 18);
    const prevPanX = this.currentPanX;
    const prevPanZ = this.currentPanZ;
    this.currentPanX = lerp(this.currentPanX, this.targetPanX, panAlpha);
    this.currentPanZ = lerp(this.currentPanZ, this.targetPanZ, panAlpha);
    if (Math.abs(this.currentPanX - this.targetPanX) < 0.001) {
      this.currentPanX = this.targetPanX;
    }
    if (Math.abs(this.currentPanZ - this.targetPanZ) < 0.001) {
      this.currentPanZ = this.targetPanZ;
    }
    if (
      Math.abs(this.currentPanX - prevPanX) > 0.0001 ||
      Math.abs(this.currentPanZ - prevPanZ) > 0.0001
    ) {
      this.updateCameraTransform();
    }

    // Boost halo pulse & spin
    this.glowTime += safeDt;
    const targetGlow = this.boostActive ? 0.52 + Math.sin(this.glowTime * 4.2) * 0.14 : 0;
    this.glowOpacity = lerp(this.glowOpacity, targetGlow, 1 - Math.exp(-safeDt * 6));
    const glowMat = this.boostGlowMesh.material as THREE.MeshBasicMaterial;
    glowMat.opacity = this.glowOpacity;
    this.boostGlowMesh.visible = this.glowOpacity > 0.01;
    if (this.boostGlowMesh.visible) {
      this.boostGlowMesh.rotation.z += safeDt * 0.7;
    }

    // Speed-reactive spinning motion ring under the blades
    const speedSmooth = 1 - Math.exp(-safeDt * 8.5);
    this.currentSpinSpeed = lerp(this.currentSpinSpeed, this.targetSpinSpeed, speedSmooth);
    const absSpeed = Math.abs(this.currentSpinSpeed);
    const speedNorm = clamp((absSpeed - 0.18) / 5.2, 0, 1);
    const boostBonus = this.boostActive ? 0.1 : 0;
    const pulse = 0.88 + Math.sin(this.glowTime * (4.5 + speedNorm * 6.5)) * 0.12;
    const targetRingOpacity = speedNorm > 0.01 ? (0.04 + speedNorm * 0.34 + boostBonus) * pulse : 0;
    this.spinRingOpacity = lerp(this.spinRingOpacity, targetRingOpacity, 1 - Math.exp(-safeDt * 7.5));
    this.spinRingMat.opacity = clamp(this.spinRingOpacity, 0, 0.46);
    this.spinRingMesh.visible = this.spinRingOpacity > 0.01;
    if (this.spinRingMesh.visible) {
      this.spinRingPhase += this.currentSpinSpeed * safeDt * 0.85;
      this.spinRingMesh.rotation.z = this.spinRingPhase;
      const ringScale = 0.96 + speedNorm * 0.06;
      this.spinRingMesh.scale.set(ringScale, ringScale, 1);
    }

    // Subtle pulse on motorized core ring when unlocked
    if (this.motorCoreMesh.visible) {
      const mMat = this.motorCoreMesh.material as THREE.MeshStandardMaterial;
      mMat.emissiveIntensity =
        0.55 + this.motorLv * 0.1 + Math.sin(this.glowTime * 5.2) * 0.14;
    }

    // Subtle pulse on locked bus stop ring
    if (this.busStopLockRing.visible) {
      const mat = this.busStopLockRing.material as THREE.MeshBasicMaterial;
      mat.opacity = 0.34 + Math.sin(this.glowTime * 2.8) * 0.22;
    }

    // Animated 3D City Bus loop when Bus Stop is unlocked (~10s cycle)
    if (this.busStopUnlocked) {
      this.cityBusGroup.visible = true;
      const cycle = 10.0;
      this.busCycleTime = (this.busCycleTime + safeDt) % cycle;
      const t = this.busCycleTime;

      const prevX = this.cityBusGroup.position.x;
      const prevZ = this.cityBusGroup.position.z;
      let bx = 0;
      let bz = 1.65;
      let by = 0;
      let rotY = 0;

      if (t < 3.0) {
        // Pull smoothly in from right (+X) to stop directly at the shelter
        const u = t / 3.0;
        const easeOut = 1 - Math.pow(1 - u, 3);
        bx = lerp(11.5, 0, easeOut);
        bz = 1.65;
      } else if (t < 6.0) {
        // Pause 3.0s at the curb to unload passengers
        bx = 0;
        bz = 1.65;
        by = Math.sin(t * 7.5) * 0.01;
      } else {
        // Smoothly accelerate out to the left, easing gently into the outer lane around the subway entrance
        const u = (t - 6.0) / 4.0;
        const easeIn = u * u;
        bx = lerp(0, -14.5, easeIn);
        const laneBlend = clamp(-bx / 3.2, 0, 1);
        const smooth = laneBlend * laneBlend * (3 - 2 * laneBlend);
        bz = 1.65 + 2.0 * smooth;
        // Gently align bus heading with steering curve
        if (laneBlend > 0.001 && laneBlend < 0.999) {
          const dSmooth = (6 * laneBlend * (1 - laneBlend)) / 3.2;
          const dzDx = 2.0 * dSmooth;
          rotY = Math.atan2(dzDx, 1) * 0.85;
        }
      }

      this.cityBusGroup.position.set(bx, by, bz);
      this.cityBusGroup.rotation.y = rotY;

      const distMoved = Math.hypot(bx - prevX, bz - prevZ);
      if (distMoved > 0.0001 && distMoved < 5) {
        const wheelSpin = distMoved / 0.21;
        for (const wheel of this.cityBusWheels) {
          wheel.rotation.z += wheelSpin;
        }
      }
    } else {
      this.cityBusGroup.visible = false;
    }

    // Ensure busStopVisualGroup stays referenced cleanly
    this.busStopVisualGroup.visible = true;

    this.renderer.render(this.scene, this.camera);
  }

  public dispose(): void {
    for (const d of this.bladeDisposables) {
      d.dispose();
    }
    this.bladeDisposables.length = 0;

    for (const d of this.disposables) {
      d.dispose();
    }
    this.disposables.length = 0;

    this.renderer.dispose();
  }
}
