import * as THREE from 'three';
import { WORLD_CONFIG } from '../config/balance';
import type { PersonState } from '../types';
import type { LoadedAssets } from '../utils/assets';
import { clamp, normalizeAngle, shortestAngleDelta } from '../utils/format';

export interface CrowdParams {
  bladeCount: number;
  ringsPerPerson: number;
  groupSize: number;
  arrivalIntervalSec: number;
  busStopUnlocked: boolean;
  tripSpeedMult: number;
  luckyFlingMult: number;
  vipMult: number;
  boostMult: number;
}

export interface CrowdCallbacks {
  worldToScreen: (vec3: THREE.Vector3) => { x: number; y: number };
  onPersonPassed: (
    count: number,
    ringsEarned: number,
    flung: boolean,
    screenX: number,
    screenY: number
  ) => void;
  onFling?: () => void;
  onLand?: () => void;
}

interface Person {
  active: boolean;
  state: PersonState;
  colorIndex: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  targetX: number;
  targetZ: number;
  pocketIndex: number;
  pocketRadius: number;
  pocketAngleJitter: number;
  radialVel: number;
  animTime: number;
  strideBlend: number;
  smoothBobY: number;
  smoothTiltX: number;
  smoothTiltZ: number;
  smoothArmLPitch: number;
  smoothArmRPitch: number;
  smoothLegLPitch: number;
  smoothLegRPitch: number;
  smoothArmSplay: number;
  smoothLegSplay: number;
  landTimer: number;
  rotX: number;
  rotY: number;
  rotZ: number;
  spinX: number;
  spinY: number;
  spinZ: number;
  bounceCount: number;
  paid: boolean;
  flung: boolean;
  isVip: boolean;
  scale: number;
  fromStairs: boolean;
}

interface FxParticle {
  active: boolean;
  mesh: THREE.Mesh;
  age: number;
  life: number;
  vx: number;
  vy: number;
  vz: number;
  startScale: number;
  endScale: number;
  spin: number;
  kind: 'dust' | 'spark' | 'ringPop' | 'speedline';
}

// Velvety matte deep charcoal palette for crisp silhouettes against cream floor
const CHARCOAL_PALETTE = [
  '#1D2025',
  '#21242A',
  '#252930',
  '#282C34',
  '#2C3039',
  '#2F343D',
  '#24272E',
  '#2A2E36'
] as const;

// Warm golden-amber tint for rare VIP bonus runners (~4% chance, 2x rings)
const VIP_PALETTE = ['#F5A623', '#F9B02E', '#FFB838'] as const;

const PIVOT_HEIGHT = 0.42;
const BODY_CENTER_OFFSET = 0.42;
const HEAD_CENTER_OFFSET = 0.72;
const ARM_JOINT_X = 0.168;
const ARM_JOINT_Y = 0.50;
const ARM_CENTER_OFFSET_Y = -0.105;
const LEG_JOINT_X = 0.072;
const LEG_JOINT_Y = 0.26;
const LEG_CENTER_OFFSET_Y = -0.12;
const GRAVITY = 15.2;
// Blades in SceneWorld.ts are extruded along +X and rotated around +Y by doorAngle.
// In atan2(x, z) coordinates (+Z = 0, +X = +PI/2), blade 0 sits at PI/2 + doorAngle.
const BLADE_PHASE = Math.PI * 0.5;
// Curved chamber gap is 70° (+-35°); use +-0.50 rad (~28.6°) for clean wall clearance.
const DOORWAY_HALF_ANGLE = 0.50;

export class CrowdSystem {
  private readonly scene: THREE.Scene;
  private readonly assets: LoadedAssets;
  private readonly callbacks: CrowdCallbacks;
  private params: CrowdParams;

  private readonly maxPeople = WORLD_CONFIG.maxPeople;
  private readonly people: Person[] = [];

  // 7 ultra-fast InstancedMesh layers (7 draw calls total: head, body, armL, armR, legL, legR, shadow)
  private readonly headMesh: THREE.InstancedMesh;
  private readonly bodyMesh: THREE.InstancedMesh;
  private readonly armLMesh: THREE.InstancedMesh;
  private readonly armRMesh: THREE.InstancedMesh;
  private readonly legLMesh: THREE.InstancedMesh;
  private readonly legRMesh: THREE.InstancedMesh;
  private readonly shadowMesh: THREE.InstancedMesh;
  private readonly shadowTexture: THREE.CanvasTexture;

  private readonly fxGroup: THREE.Group;
  private readonly fxPool: FxParticle[] = [];

  // Scratch objects to avoid per-frame GC allocations
  private readonly dummyObj = new THREE.Object3D();
  private readonly dummyQuat = new THREE.Quaternion();
  private readonly dummyEuler = new THREE.Euler(0, 0, 0, 'YXZ');
  private readonly limbEuler = new THREE.Euler(0, 0, 0, 'XYZ');
  private readonly limbLocalQuat = new THREE.Quaternion();
  private readonly limbWorldQuat = new THREE.Quaternion();
  private readonly offsetVec = new THREE.Vector3();
  private readonly limbOffsetVec = new THREE.Vector3();
  private readonly scaleVec = new THREE.Vector3();
  private readonly pivotPos = new THREE.Vector3();
  private readonly jointPos = new THREE.Vector3();
  private readonly partPos = new THREE.Vector3();
  private readonly partMat = new THREE.Matrix4();
  private readonly screenVec = new THREE.Vector3();
  private readonly pocketCounts: number[] = [];

  private spawnTimer = 0.2;
  private busSpawnTimer = 1.6;
  private secondarySpawnTimer = 2.0;
  private secondaryEntranceActive = false;
  private scoopMode = false;
  private activeCount = 0;
  private carriedCount = 0;
  private shadowsEnabled = true;

  private readonly disposables: Array<{ dispose: () => void }> = [];
  private readonly helperLights: THREE.Object3D[] = [];

  constructor(
    scene: THREE.Scene,
    assets: LoadedAssets,
    initialParams: CrowdParams,
    callbacks: CrowdCallbacks
  ) {
    this.scene = scene;
    this.assets = assets;
    this.params = { ...initialParams };
    this.callbacks = callbacks;

    this.ensureMinimalLitShading();

    // Initialize pooled people
    for (let i = 0; i < this.maxPeople; i++) {
      this.people.push({
        active: false,
        state: 'gone',
        colorIndex: i % CHARCOAL_PALETTE.length,
        x: 0,
        y: 0,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        targetX: 0,
        targetZ: 0,
        pocketIndex: 0,
        pocketRadius: WORLD_CONFIG.hubRadius + 1.2,
        pocketAngleJitter: 0,
        radialVel: 0,
        animTime: 0,
        strideBlend: 0,
        smoothBobY: 0,
        smoothTiltX: 0,
        smoothTiltZ: 0,
        smoothArmLPitch: 0,
        smoothArmRPitch: 0,
        smoothLegLPitch: 0,
        smoothLegRPitch: 0,
        smoothArmSplay: 0.14,
        smoothLegSplay: 0.03,
        landTimer: 0,
        rotX: 0,
        rotY: 0,
        rotZ: 0,
        spinX: 0,
        spinY: 0,
        spinZ: 0,
        bounceCount: 0,
        paid: false,
        flung: false,
        isVip: false,
        scale: 1,
        fromStairs: false
      });
    }

    // 1. Head InstancedMesh
    const headGeo = new THREE.SphereGeometry(0.155, 10, 8);
    const headMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.90,
      metalness: 0.0
    });
    this.headMesh = new THREE.InstancedMesh(headGeo, headMat, this.maxPeople);
    this.headMesh.frustumCulled = false;
    this.headMesh.castShadow = this.shadowsEnabled;
    this.headMesh.receiveShadow = false;
    this.headMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

    // 2. Body InstancedMesh
    const bodyGeo = new THREE.CapsuleGeometry(0.132, 0.19, 4, 8);
    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.92,
      metalness: 0.0
    });
    this.bodyMesh = new THREE.InstancedMesh(bodyGeo, bodyMat, this.maxPeople);
    this.bodyMesh.frustumCulled = false;
    this.bodyMesh.castShadow = this.shadowsEnabled;
    this.bodyMesh.receiveShadow = false;
    this.bodyMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

    // 3-4. Stubby left & right arms InstancedMeshes
    const armGeo = new THREE.CapsuleGeometry(0.046, 0.15, 3, 6);
    const armMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.93,
      metalness: 0.0
    });
    this.armLMesh = new THREE.InstancedMesh(armGeo, armMat, this.maxPeople);
    this.armLMesh.frustumCulled = false;
    this.armLMesh.castShadow = this.shadowsEnabled;
    this.armLMesh.receiveShadow = false;
    this.armLMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

    this.armRMesh = new THREE.InstancedMesh(armGeo, armMat, this.maxPeople);
    this.armRMesh.frustumCulled = false;
    this.armRMesh.castShadow = this.shadowsEnabled;
    this.armRMesh.receiveShadow = false;
    this.armRMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

    // 5-6. Stubby left & right legs InstancedMeshes
    const legGeo = new THREE.CapsuleGeometry(0.052, 0.14, 3, 6);
    const legMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.94,
      metalness: 0.0
    });
    this.legLMesh = new THREE.InstancedMesh(legGeo, legMat, this.maxPeople);
    this.legLMesh.frustumCulled = false;
    this.legLMesh.castShadow = this.shadowsEnabled;
    this.legLMesh.receiveShadow = false;
    this.legLMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

    this.legRMesh = new THREE.InstancedMesh(legGeo, legMat, this.maxPeople);
    this.legRMesh.frustumCulled = false;
    this.legRMesh.castShadow = this.shadowsEnabled;
    this.legRMesh.receiveShadow = false;
    this.legRMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

    // 7. Soft radial contact shadow InstancedMesh
    this.shadowTexture = this.createContactShadowTexture();
    const shadowGeo = new THREE.PlaneGeometry(0.68, 0.68);
    shadowGeo.rotateX(-Math.PI / 2);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: this.shadowTexture,
      transparent: true,
      depthWrite: false,
      opacity: 0.92
    });
    this.shadowMesh = new THREE.InstancedMesh(shadowGeo, shadowMat, this.maxPeople);
    this.shadowMesh.frustumCulled = false;
    this.shadowMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.shadowMesh.renderOrder = 2;

    // Seed hidden transforms & charcoal-slate instance colors
    const headColor = new THREE.Color();
    const bodyColor = new THREE.Color();
    const limbColor = new THREE.Color();
    this.partMat.makeScale(0, 0, 0);
    this.partMat.setPosition(0, -100, 0);

    for (let i = 0; i < this.maxPeople; i++) {
      const hex = CHARCOAL_PALETTE[i % CHARCOAL_PALETTE.length];
      headColor.set(hex);
      bodyColor.set(hex).multiplyScalar(0.95);
      limbColor.set(hex).multiplyScalar(0.90);

      this.headMesh.setColorAt(i, headColor);
      this.bodyMesh.setColorAt(i, bodyColor);
      this.armLMesh.setColorAt(i, limbColor);
      this.armRMesh.setColorAt(i, limbColor);
      this.legLMesh.setColorAt(i, limbColor);
      this.legRMesh.setColorAt(i, limbColor);

      this.headMesh.setMatrixAt(i, this.partMat);
      this.bodyMesh.setMatrixAt(i, this.partMat);
      this.armLMesh.setMatrixAt(i, this.partMat);
      this.armRMesh.setMatrixAt(i, this.partMat);
      this.legLMesh.setMatrixAt(i, this.partMat);
      this.legRMesh.setMatrixAt(i, this.partMat);
      this.shadowMesh.setMatrixAt(i, this.partMat);
    }

    if (this.headMesh.instanceColor) this.headMesh.instanceColor.needsUpdate = true;
    if (this.bodyMesh.instanceColor) this.bodyMesh.instanceColor.needsUpdate = true;
    if (this.armLMesh.instanceColor) this.armLMesh.instanceColor.needsUpdate = true;
    if (this.armRMesh.instanceColor) this.armRMesh.instanceColor.needsUpdate = true;
    if (this.legLMesh.instanceColor) this.legLMesh.instanceColor.needsUpdate = true;
    if (this.legRMesh.instanceColor) this.legRMesh.instanceColor.needsUpdate = true;
    this.headMesh.instanceMatrix.needsUpdate = true;
    this.bodyMesh.instanceMatrix.needsUpdate = true;
    this.armLMesh.instanceMatrix.needsUpdate = true;
    this.armRMesh.instanceMatrix.needsUpdate = true;
    this.legLMesh.instanceMatrix.needsUpdate = true;
    this.legRMesh.instanceMatrix.needsUpdate = true;
    this.shadowMesh.instanceMatrix.needsUpdate = true;

    this.scene.add(this.shadowMesh);
    this.scene.add(this.legLMesh);
    this.scene.add(this.legRMesh);
    this.scene.add(this.bodyMesh);
    this.scene.add(this.armLMesh);
    this.scene.add(this.armRMesh);
    this.scene.add(this.headMesh);
    this.disposables.push(
      headGeo,
      headMat,
      bodyGeo,
      bodyMat,
      armGeo,
      armMat,
      legGeo,
      legMat,
      shadowGeo,
      shadowMat,
      this.shadowTexture
    );

    // Lightweight FX pool for cream dust puffs & golden ring sparkles
    this.fxGroup = new THREE.Group();
    this.fxGroup.renderOrder = 20;
    this.scene.add(this.fxGroup);
    this.initFxPool();

    // Seed an inviting starter queue right in front of the door
    this.spawnGroup(Math.max(5, this.params.groupSize + 4), false, true);
  }

  /**
   * Ensures the 3D stylized characters always show clean matte shading
   * even if the host scene hasn't added a directional light yet.
   */
  private ensureMinimalLitShading(): void {
    const hasDirLight = this.scene.children.some(
      (child) => child instanceof THREE.DirectionalLight
    );
    if (!hasDirLight) {
      const key = new THREE.DirectionalLight(0xfff7ea, 1.35);
      key.position.set(8, 18, 10);
      this.scene.add(key);
      this.helperLights.push(key);

      const rim = new THREE.DirectionalLight(0xdce7ff, 0.45);
      rim.position.set(-9, 10, -8);
      this.scene.add(rim);
      this.helperLights.push(rim);
    }
  }

  private createContactShadowTexture(): THREE.CanvasTexture {
    const size = 64;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const half = size * 0.5;
      const grad = ctx.createRadialGradient(half, half, 2, half, half, half);
      grad.addColorStop(0, 'rgba(20, 19, 18, 0.40)');
      grad.addColorStop(0.5, 'rgba(20, 19, 18, 0.18)');
      grad.addColorStop(1, 'rgba(20, 19, 18, 0.0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, size, size);
    }
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }

  private initFxPool(): void {
    const dustGeo = new THREE.PlaneGeometry(0.85, 0.62);
    const sparkGeo = new THREE.PlaneGeometry(0.52, 0.52);
    const ringGeo = new THREE.PlaneGeometry(0.62, 0.62);
    const lineGeo = new THREE.PlaneGeometry(1.3, 0.2);
    this.disposables.push(dustGeo, sparkGeo, ringGeo, lineGeo);

    const specs: Array<{
      kind: FxParticle['kind'];
      geo: THREE.PlaneGeometry;
      map: THREE.Texture;
      count: number;
      tint: number;
    }> = [
      { kind: 'dust', geo: dustGeo, map: this.assets.textures.dust, count: 24, tint: 0xf4ede0 },
      { kind: 'spark', geo: sparkGeo, map: this.assets.textures.spark, count: 16, tint: 0xffd56a },
      { kind: 'ringPop', geo: ringGeo, map: this.assets.textures.ringPop, count: 14, tint: 0xffffff },
      { kind: 'speedline', geo: lineGeo, map: this.assets.textures.speedline, count: 12, tint: 0xfff3d4 }
    ];

    for (const spec of specs) {
      for (let i = 0; i < spec.count; i++) {
        const mat = new THREE.MeshBasicMaterial({
          map: spec.map,
          color: spec.tint,
          transparent: true,
          opacity: 0,
          depthWrite: false
        });
        const mesh = new THREE.Mesh(spec.geo, mat);
        mesh.rotation.x = -Math.PI * 0.35;
        mesh.visible = false;
        this.fxGroup.add(mesh);
        this.disposables.push(mat);

        this.fxPool.push({
          active: false,
          mesh,
          age: 0,
          life: 0.4,
          vx: 0,
          vy: 0,
          vz: 0,
          startScale: 0.6,
          endScale: 1.4,
          spin: 0,
          kind: spec.kind
        });
      }
    }
  }

  private spawnFx(
    kind: FxParticle['kind'],
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    life = 0.42,
    startScale = 0.65,
    endScale = 1.35,
    spin = 0
  ): void {
    const p = this.fxPool.find((item) => !item.active && item.kind === kind);
    if (!p) return;
    p.active = true;
    p.age = 0;
    p.life = life;
    p.vx = vx;
    p.vy = vy;
    p.vz = vz;
    p.startScale = startScale;
    p.endScale = endScale;
    p.spin = spin;
    p.mesh.position.set(x, y, z);
    p.mesh.scale.setScalar(startScale);
    p.mesh.visible = true;
    (p.mesh.material as THREE.MeshBasicMaterial).opacity = kind === 'dust' ? 0.72 : 0.95;
  }

  private spawnGroup(count: number, fromBus: boolean, closerToDoor = false): void {
    const headColor = new THREE.Color();
    const bodyColor = new THREE.Color();
    const limbColor = new THREE.Color();
    let colorsDirty = false;

    for (let i = 0; i < count; i++) {
      const idx = this.people.findIndex((p) => !p.active);
      if (idx === -1) break;
      const slot = this.people[idx];

      slot.active = true;
      slot.state = 'queue';
      slot.colorIndex = Math.floor(Math.random() * CHARCOAL_PALETTE.length);
      slot.paid = false;
      slot.flung = false;
      slot.isVip = Math.random() < 0.04;
      slot.animTime = Math.random() * 6;
      slot.strideBlend = 0;
      slot.smoothBobY = 0;
      slot.smoothTiltX = 0;
      slot.smoothTiltZ = 0;
      slot.smoothArmLPitch = 0;
      slot.smoothArmRPitch = 0;
      slot.smoothLegLPitch = 0;
      slot.smoothLegRPitch = 0;
      slot.smoothArmSplay = 0.14;
      slot.smoothLegSplay = 0.03;
      slot.landTimer = 0;
      slot.rotX = 0;
      slot.rotY = Math.PI;
      slot.rotZ = 0;
      slot.spinX = 0;
      slot.spinY = 0;
      slot.spinZ = 0;
      slot.bounceCount = 0;
      slot.radialVel = 0;
      slot.scale = 1.18 + Math.random() * 0.16;

      const targetHalfWidth = Math.min(1.85, WORLD_CONFIG.doorRadius * 0.47);
      const minTargetZ = WORLD_CONFIG.hubRadius + 0.83;
      const maxTargetZ = Math.max(minTargetZ + 0.25, WORLD_CONFIG.doorRadius - 0.6);

      if (fromBus) {
        slot.fromStairs = false;
        slot.x = WORLD_CONFIG.busStopX - 0.4 + (Math.random() - 0.5) * 1.4;
        slot.z = WORLD_CONFIG.busStopZ - 0.1 + (Math.random() - 0.5) * 1.0;
        slot.y = 0;
      } else if (closerToDoor) {
        slot.fromStairs = false;
        const maxSpawnZ = Math.max(minTargetZ + 0.4, WORLD_CONFIG.doorRadius - 0.4);
        slot.x = (Math.random() - 0.5) * (targetHalfWidth * 2);
        slot.z = minTargetZ + Math.random() * (maxSpawnZ - minTargetZ);
        slot.y = 0;
      } else {
        slot.fromStairs = true;
        slot.x = (Math.random() - 0.5) * 2.1;
        slot.z = WORLD_CONFIG.stationZ - 0.12 + Math.random() * 0.6;
        // Start deeper inside the recessed stairwell and climb smoothly up to y = 0
        slot.y = -0.58;
      }

      slot.vx = 0;
      slot.vy = 0;
      slot.vz = 0;
      // Funnel straight DEEP INSIDE the open front doorway pocket so people visibly fill the wheel
      slot.targetX = (Math.random() - 0.5) * (targetHalfWidth * 2);
      slot.targetZ = minTargetZ + Math.random() * (maxTargetZ - minTargetZ);

      const hex = slot.isVip
        ? VIP_PALETTE[slot.colorIndex % VIP_PALETTE.length]
        : CHARCOAL_PALETTE[slot.colorIndex];
      headColor.set(hex);
      bodyColor.set(hex).multiplyScalar(0.95);
      limbColor.set(hex).multiplyScalar(0.90);
      this.headMesh.setColorAt(idx, headColor);
      this.bodyMesh.setColorAt(idx, bodyColor);
      this.armLMesh.setColorAt(idx, limbColor);
      this.armRMesh.setColorAt(idx, limbColor);
      this.legLMesh.setColorAt(idx, limbColor);
      this.legRMesh.setColorAt(idx, limbColor);
      colorsDirty = true;
    }

    if (colorsDirty) {
      if (this.headMesh.instanceColor) this.headMesh.instanceColor.needsUpdate = true;
      if (this.bodyMesh.instanceColor) this.bodyMesh.instanceColor.needsUpdate = true;
      if (this.armLMesh.instanceColor) this.armLMesh.instanceColor.needsUpdate = true;
      if (this.armRMesh.instanceColor) this.armRMesh.instanceColor.needsUpdate = true;
      if (this.legLMesh.instanceColor) this.legLMesh.instanceColor.needsUpdate = true;
      if (this.legRMesh.instanceColor) this.legRMesh.instanceColor.needsUpdate = true;
    }
  }

  private computePayout(flung: boolean, isVip = false): number {
    const vipRunnerMult = isVip ? 2 : 1;
    const base =
      this.params.ringsPerPerson * this.params.vipMult * this.params.boostMult * vipRunnerMult;
    if (flung) {
      return Math.max(
        1,
        Math.round(base * WORLD_CONFIG.flingMultiplier * this.params.luckyFlingMult)
      );
    }
    return Math.max(1, Math.round(base));
  }

  private launchFling(p: Person, angularVelocity: number): void {
    p.state = 'flung';
    p.flung = true;
    p.bounceCount = 0;

    // Exact rigid-body tangential velocity: v = omega x r
    const omega = angularVelocity;
    const dir = omega >= 0 ? 1 : -1;
    const speedMag = clamp(Math.abs(omega) / WORLD_CONFIG.flingAngularSpeed, 0.9, 2.3);

    const r = Math.max(0.5, Math.hypot(p.x, p.z));
    const tx = omega * p.z;
    const tz = -omega * p.x;
    // Radial outward centrifugal kick proportional to omega^2 * r (clamped for playable arcs)
    const rx = p.x / r;
    const rz = p.z / r;
    const radialKick = clamp(omega * omega * r * 0.12, 0.6, 6.5);

    p.vx = tx + rx * radialKick + (Math.random() - 0.5) * 0.6;
    p.vz = tz + rz * radialKick - 0.35;
    p.vy = clamp((4.0 + Math.random() * 1.6) * Math.min(1.5, speedMag * 0.95), 3.8, 9.2);

    // Juicy 3D tumbling spin rates
    p.spinX = (Math.random() > 0.5 ? 1 : -1) * (8 + Math.random() * 7);
    p.spinY = dir * (4 + Math.random() * 6);
    p.spinZ = dir * (9 + Math.random() * 8);
    p.animTime = 0;

    if (!p.paid) {
      p.paid = true;
      const earned = this.computePayout(true, p.isVip);
      this.screenVec.set(p.x, p.y + 0.5, p.z);
      const sp = this.callbacks.worldToScreen(this.screenVec);
      this.callbacks.onPersonPassed(1, earned, true, sp.x, sp.y);
      this.spawnFx('spark', p.x, p.y + 0.4, p.z, p.vx * 0.16, 1.5, p.vz * 0.16, 0.46, 0.65, 1.35, 4);
      if (p.isVip) {
        this.spawnFx('spark', p.x + 0.2, p.y + 0.62, p.z, -p.vx * 0.1, 2.2, -p.vz * 0.1, 0.55, 0.8, 1.65, -5);
        this.spawnFx('spark', p.x - 0.2, p.y + 0.55, p.z, p.vx * 0.08, 1.9, p.vz * 0.08, 0.52, 0.72, 1.5, 6);
      }
      this.spawnFx('dust', p.x, 0.14, p.z, -p.vx * 0.12, 0.4, -p.vz * 0.12, 0.36, 0.55, 1.15, 0);
      this.spawnFx('speedline', p.x, p.y + 0.3, p.z, -p.vx * 0.14, 0.2, -p.vz * 0.14, 0.26, 0.75, 1.3, 0);
      this.callbacks.onFling?.();
    }
  }

  private payExitNormal(p: Person): void {
    if (p.paid) return;
    p.paid = true;
    const earned = this.computePayout(false, p.isVip);
    this.screenVec.set(p.x, p.y + 0.55, p.z);
    const sp = this.callbacks.worldToScreen(this.screenVec);
    this.callbacks.onPersonPassed(1, earned, false, sp.x, sp.y);
    this.spawnFx('ringPop', p.x, p.y + 0.65, p.z, 0, 1.55, 0, 0.42, 0.48, 1.12, 0);
    if (p.isVip) {
      this.spawnFx('spark', p.x, p.y + 0.55, p.z, 0.35, 1.9, -0.2, 0.5, 0.72, 1.48, 4.5);
      this.spawnFx('spark', p.x, p.y + 0.48, p.z, -0.35, 1.7, 0.2, 0.48, 0.62, 1.35, -4.5);
    }
  }

  private writeLimb(
    mesh: THREE.InstancedMesh,
    index: number,
    s: number,
    jointLocalX: number,
    jointLocalY: number,
    centerOffsetY: number,
    pitchX: number,
    splayZ: number
  ): void {
    this.jointPos
      .set(jointLocalX * s, (jointLocalY - PIVOT_HEIGHT) * s, 0)
      .applyQuaternion(this.dummyQuat)
      .add(this.pivotPos);

    this.limbEuler.set(pitchX, 0, splayZ, 'XYZ');
    this.limbLocalQuat.setFromEuler(this.limbEuler);
    this.limbWorldQuat.copy(this.dummyQuat).multiply(this.limbLocalQuat);

    this.limbOffsetVec.set(0, centerOffsetY * s, 0).applyQuaternion(this.limbWorldQuat);
    this.partPos.copy(this.jointPos).add(this.limbOffsetVec);
    this.partMat.compose(this.partPos, this.limbWorldQuat, this.scaleVec);
    mesh.setMatrixAt(index, this.partMat);
  }

  private writeInstance(
    i: number,
    p: Person,
    bobY: number,
    tiltX: number,
    tiltZ: number,
    armLPitch: number,
    armRPitch: number,
    legLPitch: number,
    legRPitch: number,
    armSplay: number,
    legSplay: number
  ): void {
    const s = p.scale;
    const totalY = p.y + bobY;

    // Orient around the person's center of mass so head & limbs stay anchored when tumbling
    this.dummyEuler.set(p.rotX + tiltX, p.rotY, p.rotZ + tiltZ, 'YXZ');
    this.dummyQuat.setFromEuler(this.dummyEuler);
    this.scaleVec.setScalar(s);

    this.pivotPos.set(p.x, totalY + PIVOT_HEIGHT * s, p.z);

    // Body offset relative to pivot
    this.offsetVec.set(0, (BODY_CENTER_OFFSET - PIVOT_HEIGHT) * s, 0).applyQuaternion(this.dummyQuat);
    this.partPos.copy(this.pivotPos).add(this.offsetVec);
    this.partMat.compose(this.partPos, this.dummyQuat, this.scaleVec);
    this.bodyMesh.setMatrixAt(i, this.partMat);

    // Head offset relative to pivot
    this.offsetVec.set(0, (HEAD_CENTER_OFFSET - PIVOT_HEIGHT) * s, 0).applyQuaternion(this.dummyQuat);
    this.partPos.copy(this.pivotPos).add(this.offsetVec);
    this.partMat.compose(this.partPos, this.dummyQuat, this.scaleVec);
    this.headMesh.setMatrixAt(i, this.partMat);

    // Left & right arms pivoting at shoulders
    this.writeLimb(
      this.armLMesh,
      i,
      s,
      -ARM_JOINT_X,
      ARM_JOINT_Y,
      ARM_CENTER_OFFSET_Y,
      armLPitch,
      -armSplay
    );
    this.writeLimb(
      this.armRMesh,
      i,
      s,
      ARM_JOINT_X,
      ARM_JOINT_Y,
      ARM_CENTER_OFFSET_Y,
      armRPitch,
      armSplay
    );

    // Left & right legs pivoting at hips
    this.writeLimb(
      this.legLMesh,
      i,
      s,
      -LEG_JOINT_X,
      LEG_JOINT_Y,
      LEG_CENTER_OFFSET_Y,
      legLPitch,
      -legSplay
    );
    this.writeLimb(
      this.legRMesh,
      i,
      s,
      LEG_JOINT_X,
      LEG_JOINT_Y,
      LEG_CENTER_OFFSET_Y,
      legRPitch,
      legSplay
    );

    // Contact shadow disc sitting at y = 0.02 beneath each person
    // Shrinks smoothly when airborne or still climbing up from the recessed stairwell
    let shadowScale = s;
    if (totalY > 0.01) {
      shadowScale *= clamp(1 - totalY * 0.24, 0.22, 1.0);
    } else if (totalY < -0.02) {
      shadowScale *= clamp(1 + totalY * 1.65, 0.08, 1.0);
    }

    this.dummyObj.position.set(p.x, 0.02, p.z);
    this.dummyObj.rotation.set(0, 0, 0);
    this.dummyObj.scale.set(shadowScale, 1, shadowScale);
    this.dummyObj.updateMatrix();
    this.shadowMesh.setMatrixAt(i, this.dummyObj.matrix);
  }

  public update(dt: number, doorAngle: number, angularVelocity: number): void {
    const safeDt = clamp(dt, 0.001, 0.05);
    const speedFactor = this.params.tripSpeedMult;
    const walkSpeed = 2.7 * speedFactor;
    const bladeCount = Math.max(4, this.params.bladeCount);
    const pocketStep = (Math.PI * 2) / bladeCount;
    const isFlingSpeed = Math.abs(angularVelocity) > WORLD_CONFIG.flingAngularSpeed;
    const hubClearRadius = WORLD_CONFIG.hubRadius + 0.28;
    const innerWallClear = WORLD_CONFIG.wallInnerRadius - 0.34;
    const outerWallClear = WORLD_CONFIG.wallOuterRadius + 0.38;
    const doorOpeningHalfAngle = DOORWAY_HALF_ANGLE;
    const maxPocketRadius = Math.min(WORLD_CONFIG.doorRadius - 0.26, innerWallClear);
    const minPocketRadius = Math.min(maxPocketRadius - 0.1, WORLD_CONFIG.hubRadius + 0.30);
    const targetHalfWidth = Math.min(1.85, WORLD_CONFIG.doorRadius * 0.47);
    const frontMinZ = WORLD_CONFIG.hubRadius * 0.85;
    const backExitZ = -WORLD_CONFIG.doorRadius * 0.42;
    const backExitHalfX = WORLD_CONFIG.doorRadius * 0.58;
    const despawnHalfX = WORLD_CONFIG.doorRadius * 2.6 + 1.0;
    const animDamp = 1 - Math.exp(-10 * safeDt);
    const flingAnimDamp = 1 - Math.exp(-20 * safeDt);

    // Periodic spawning from Station
    this.spawnTimer -= safeDt;
    if (this.spawnTimer <= 0 && this.activeCount < this.maxPeople - 4) {
      this.spawnGroup(this.params.groupSize, false);
      this.spawnTimer = this.params.arrivalIntervalSec;
    }

    // Periodic spawning from Bus Stop when unlocked
    if (this.params.busStopUnlocked) {
      this.busSpawnTimer -= safeDt;
      if (this.busSpawnTimer <= 0 && this.activeCount < this.maxPeople - 4) {
        this.spawnGroup(Math.max(2, Math.ceil(this.params.groupSize * 0.7)), true);
        this.busSpawnTimer = Math.max(1.2, this.params.arrivalIntervalSec * 1.15);
      }
    }

    // Periodic spawning from the second (left) recessed subway entrance on Level 2+
    if (this.secondaryEntranceActive) {
      this.secondarySpawnTimer -= safeDt;
      if (this.secondarySpawnTimer <= 0 && this.activeCount < this.maxPeople - 4) {
        this.spawnFromSecondary(Math.max(2, Math.ceil(this.params.groupSize * 0.6)));
        this.secondarySpawnTimer = Math.max(1.5, this.params.arrivalIntervalSec * 1.25);
      }
    }

    let countActive = 0;
    let countCarried = 0;

    // Precompute carried capacity count per pocket so pockets fill densely and evenly (zero-GC)
    const pocketCounts = this.pocketCounts;
    pocketCounts.length = bladeCount;
    for (let k = 0; k < bladeCount; k++) pocketCounts[k] = 0;
    for (let i = 0; i < this.maxPeople; i++) {
      const p = this.people[i];
      if (p.active && p.state === 'carried') {
        pocketCounts[p.pocketIndex % bladeCount]++;
        countCarried++;
      }
    }

    const absOmega = Math.abs(angularVelocity);
    const suctionActive = absOmega > 1.2;
    const suctionStrength = suctionActive
      ? clamp((absOmega - 1.2) / 4.2, 0.28, 1.55) * (this.scoopMode ? 1.5 : 1.0)
      : 0;
    const suctionReachZ = WORLD_CONFIG.doorRadius + (this.scoopMode ? 2.5 : 1.65);
    const suctionHalfX = targetHalfWidth + (this.scoopMode ? 1.45 : 0.9);
    const suctionTargetZ = frontMinZ + 0.55;

    for (let i = 0; i < this.maxPeople; i++) {
      const p = this.people[i];
      if (!p.active) {
        this.partMat.makeScale(0, 0, 0);
        this.partMat.setPosition(0, -100, 0);
        this.headMesh.setMatrixAt(i, this.partMat);
        this.bodyMesh.setMatrixAt(i, this.partMat);
        this.armLMesh.setMatrixAt(i, this.partMat);
        this.armRMesh.setMatrixAt(i, this.partMat);
        this.legLMesh.setMatrixAt(i, this.partMat);
        this.legRMesh.setMatrixAt(i, this.partMat);
        this.shadowMesh.setMatrixAt(i, this.partMat);
        continue;
      }

      countActive++;
      p.animTime += safeDt;

      let bobY = 0;
      let tiltX = 0;
      let tiltZ = 0;
      let armLPitch = 0;
      let armRPitch = 0;
      let legLPitch = 0;
      let legRPitch = 0;
      let armSplay = 0.14;
      let legSplay = 0.03;

      if (p.state === 'queue') {
        const dx = p.targetX - p.x;
        const dz = p.targetZ - p.z;
        const dist = Math.hypot(dx, dz);

        if (dist > 0.2) {
          p.vx = (dx / dist) * walkSpeed;
          p.vz = (dz / dist) * walkSpeed;
        } else {
          p.vx *= 0.78;
          p.vz *= 0.78;
        }

        // Entrance suction acceleration when the revolving wheel spins briskly (|omega| > 1.2)
        if (
          suctionActive &&
          p.z > frontMinZ * 0.85 &&
          p.z < suctionReachZ &&
          Math.abs(p.x) < suctionHalfX
        ) {
          const sx = -p.x;
          const sz = suctionTargetZ - p.z;
          const sDist = Math.hypot(sx, sz);
          if (sDist > 0.08) {
            const pull = (4.2 * suctionStrength * safeDt) / Math.max(0.75, sDist * 0.55);
            p.vx = clamp(p.vx + (sx / sDist) * pull, -walkSpeed * 2.1, walkSpeed * 2.1);
            p.vz = clamp(p.vz + (sz / sDist) * pull, -walkSpeed * 2.25, walkSpeed * 1.5);
          }
        }

        p.x += p.vx * safeDt;
        p.z += p.vz * safeDt;

        // Stair climb: smoothly ascend from y = -0.58 deep inside the recessed stairwell up to ground y = 0
        if (p.fromStairs) {
          const stairStartZ = WORLD_CONFIG.stationZ + 0.15;
          const stairEndZ = WORLD_CONFIG.stationZ - 1.35;
          const climbT = clamp((stairStartZ - p.z) / (stairStartZ - stairEndZ), 0, 1);
          const targetGroundY = -0.58 * (1 - climbT);
          p.y += (targetGroundY - p.y) * Math.min(1, safeDt * 12);
          if (climbT >= 0.99) {
            p.y = 0;
            p.fromStairs = false;
          }
        } else {
          p.y = 0;
        }

        // People walk straight INTO the open front entrance pocket and get scooped cleanly
        // into the exact blade-aligned revolving pocket (works for 4, 5, 6, and 8 blades!).
        const rFromHub = Math.hypot(p.x, p.z);
        const frontAngle = Math.atan2(p.x, p.z); // 0 directly in front (+Z)
        const inFrontOpening = p.z > 0.65 && Math.abs(frontAngle) < doorOpeningHalfAngle;

        if (inFrontOpening) {
          if (rFromHub < outerWallClear) {
            const pAngle = normalizeAngle(frontAngle);
            const rel = normalizeAngle(pAngle - (doorAngle + BLADE_PHASE));
            const pocketIdx = Math.floor(rel / pocketStep) % bladeCount;
            const inPocketFrac = (rel % pocketStep) / pocketStep;
            const maxPerPocket = this.scoopMode ? 26 : 20;

            // Keep clear of the solid center hub
            if (rFromHub < hubClearRadius) {
              const nx = p.x / Math.max(0.01, rFromHub);
              const nz = p.z / Math.max(0.01, rFromHub);
              p.x = nx * hubClearRadius;
              p.z = nz * hubClearRadius;
            }

            if (rFromHub < innerWallClear) {
              if (pocketCounts[pocketIdx] < maxPerPocket && Math.abs(angularVelocity) > 0.02) {
                // Smoothly scoop right from the person's current spot — zero teleport!
                pocketCounts[pocketIdx]++;
                countCarried++;
                p.state = 'carried';
                p.pocketIndex = pocketIdx;
                p.pocketRadius = clamp(rFromHub, minPocketRadius, maxPocketRadius);
                p.pocketAngleJitter = clamp(inPocketFrac, 0.18, 0.82) * pocketStep;
                p.radialVel = 0;
                p.y = 0;
                p.fromStairs = false;
              } else {
                // Even while wheel is stopped, let people stand inside the pocket —
                // just nudge them tangentially off the solid orange blade faces.
                const safeFrac = clamp(inPocketFrac, 0.18, 0.82);
                if (Math.abs(safeFrac - inPocketFrac) > 0.01) {
                  const nudgedAngle =
                    doorAngle + BLADE_PHASE + pocketIdx * pocketStep + safeFrac * pocketStep;
                  const rr = clamp(rFromHub, hubClearRadius, innerWallClear);
                  p.x = Math.sin(nudgedAngle) * rr;
                  p.z = Math.cos(nudgedAngle) * rr;
                }
              }
            }
          }
        } else if (rFromHub > innerWallClear && rFromHub < outerWallClear) {
          // Outside doorway angular gap and intersecting wall annulus:
          // cleanly project OUT to outerWallClear and steer tangentially toward +Z front mouth.
          const safeR = Math.max(0.01, rFromHub);
          const nx = p.x / safeR;
          const nz = p.z / safeR;
          p.x = nx * outerWallClear;
          p.z = nz * outerWallClear;

          const sign = p.x >= 0 ? 1 : -1;
          const tx = -nz * sign;
          const tz = nx * sign;
          const slideSpeed = Math.max(0.95, Math.hypot(p.vx, p.vz) * 0.72);
          p.x += tx * slideSpeed * safeDt;
          p.z += tz * slideSpeed * safeDt;
          // Project out again if tangent nudge rounded inside outerWallClear
          const newR = Math.hypot(p.x, p.z);
          if (newR < outerWallClear) {
            p.x = (p.x / Math.max(0.01, newR)) * outerWallClear;
            p.z = (p.z / Math.max(0.01, newR)) * outerWallClear;
          }
        } else if (rFromHub <= innerWallClear) {
          // Safety escape: never trap a queuing person inside the closed side/back wall zone
          const safeR = Math.max(0.01, rFromHub);
          const nx = p.x / safeR;
          const nz = p.z / safeR;
          p.x = nx * outerWallClear;
          p.z = nz * outerWallClear;
        }

        const speedSq = p.vx * p.vx + p.vz * p.vz;
        const speed = Math.sqrt(speedSq);
        const targetStrideWeight = speedSq > 0.16 ? 1 : 0;
        p.strideBlend += (targetStrideWeight - p.strideBlend) * animDamp;
        const w = p.strideBlend;

        const speedRatio = clamp(speed / 2.7, 0.55, 1.8);
        const strideFreq = 10.6 * speedRatio;
        const stridePhase = p.animTime * strideFreq;
        const swing = Math.sin(stridePhase);
        const legAmp = 0.68 * clamp(speedRatio, 0.7, 1.25);

        const idleBob = Math.abs(Math.sin(p.animTime * 2.6)) * 0.015;
        const idleTiltZ = Math.sin(p.animTime * 2.0) * 0.025;
        const idleArmSplay = 0.11 + Math.sin(p.animTime * 2.2) * 0.02;
        const idleArmL = Math.sin(p.animTime * 2.2) * 0.05;
        const idleArmR = -idleArmL;

        legLPitch = swing * legAmp * w;
        legRPitch = -swing * legAmp * w;
        armLPitch = idleArmL * (1 - w) + -swing * legAmp * 1.1 * w;
        armRPitch = idleArmR * (1 - w) + swing * legAmp * 1.1 * w;
        armSplay = idleArmSplay * (1 - w) + 0.16 * w;

        bobY = idleBob * (1 - w) + Math.abs(swing) * 0.088 * w;
        tiltZ = idleTiltZ * (1 - w) + swing * 0.075 * w;
        tiltX = clamp(0.10 + speedRatio * 0.08, 0.12, 0.22) * w;

        if (speedSq > 0.16) {
          const desiredYaw = Math.atan2(p.vx, p.vz);
          p.rotY += shortestAngleDelta(p.rotY, desiredYaw) * animDamp;

          // Occasional subtle cream dust puffs under briskly running crowds
          if (speedRatio > 1.28 && Math.random() < safeDt * 0.85) {
            this.spawnFx(
              'dust',
              p.x,
              0.08,
              p.z,
              -p.vx * 0.08,
              0.24,
              -p.vz * 0.08,
              0.32,
              0.32,
              0.78,
              0
            );
          }
        }

        p.rotX += shortestAngleDelta(p.rotX, 0) * animDamp;
        p.rotZ += shortestAngleDelta(p.rotZ, 0) * animDamp;
      } else if (p.state === 'carried') {
        // Real centrifugal drift: a_c = omega^2 * r, damped by foot friction
        const centrifugalAccel = angularVelocity * angularVelocity * p.pocketRadius;
        const frictionDamp = Math.exp(-5.5 * safeDt);
        p.radialVel = (p.radialVel + centrifugalAccel * 0.28 * safeDt) * frictionDamp;
        p.pocketRadius = clamp(
          p.pocketRadius + p.radialVel * safeDt,
          minPocketRadius,
          maxPocketRadius
        );
        if (p.pocketRadius >= maxPocketRadius && p.radialVel > 0) {
          p.radialVel = 0;
        }
        // Strictly clamp within [0.18, 0.82] * pocketStep for zero blade clipping (4, 5, 6, 8 blades)
        p.pocketAngleJitter = clamp(p.pocketAngleJitter, pocketStep * 0.18, pocketStep * 0.82);

        const theta =
          BLADE_PHASE + doorAngle + p.pocketIndex * pocketStep + p.pocketAngleJitter;
        p.x = Math.sin(theta) * p.pocketRadius;
        p.z = Math.cos(theta) * p.pocketRadius;
        p.y = 0;

        // Smooth blended shuffle stride inside revolving pocket
        const spinRatio = clamp(Math.abs(angularVelocity) * 0.45, 0.0, 1.4);
        const targetShuffleWeight = clamp(spinRatio, 0, 1);
        p.strideBlend += (targetShuffleWeight - p.strideBlend) * animDamp;
        const w = p.strideBlend;

        const shufflePhase = p.animTime * (6.2 + spinRatio * 4.5);
        const swing = Math.sin(shufflePhase);
        const legAmp = 0.28 * spinRatio;

        legLPitch = swing * legAmp * w;
        legRPitch = -swing * legAmp * w;
        armLPitch = -swing * legAmp * 0.9 * w;
        armRPitch = swing * legAmp * 0.9 * w;
        armSplay = 0.12 + 0.03 * w;

        bobY = Math.abs(swing) * clamp(spinRatio * 0.04, 0.012, 0.055) * w;
        tiltZ = swing * 0.05 * w;
        tiltX = 0.06 * spinRatio * w;

        // Face tangentially with rotation direction
        const dirSign = angularVelocity >= 0 ? 1 : -1;
        const tangentYaw = theta + dirSign * (Math.PI * 0.5);
        p.rotY += shortestAngleDelta(p.rotY, tangentYaw) * animDamp;
        p.rotX += shortestAngleDelta(p.rotX, 0) * animDamp;
        p.rotZ += shortestAngleDelta(p.rotZ, 0) * animDamp;

        // Subtle high-speed dust puffs beneath carried runners when wheel flies
        if (absOmega > 3.2 && Math.random() < safeDt * 0.45) {
          this.spawnFx('dust', p.x, 0.08, p.z, 0, 0.22, 0, 0.28, 0.34, 0.82, 0);
        }

        // Top exit arc (z near -doorRadius)
        if (p.z < backExitZ && Math.abs(p.x) < backExitHalfX) {
          if (isFlingSpeed && Math.random() < 0.88) {
            this.launchFling(p, angularVelocity);
          } else {
            p.state = 'exiting';
            p.vx = (Math.random() - 0.5) * 1.15;
            p.vz = -walkSpeed * 1.15;
            this.payExitNormal(p);
          }
        }
      } else if (p.state === 'exiting') {
        p.vx *= 0.96;
        p.vz = -walkSpeed * 1.12;
        p.x += p.vx * safeDt;
        p.z += p.vz * safeDt;
        p.y = 0;

        // Keep exiting people safely clear of the back curved wall ends
        const backR = Math.hypot(p.x, p.z);
        if (backR > innerWallClear && backR < outerWallClear) {
          const backAngle = Math.atan2(p.x, -p.z); // 0 directly behind (-Z)
          if (p.z < -0.65 && Math.abs(backAngle) < doorOpeningHalfAngle) {
            // Safely inside -Z exit gap: gently bias inward if very close to wall ends
            const safeMax = doorOpeningHalfAngle - 0.09;
            if (Math.abs(backAngle) > safeMax) {
              const clampedAngle = Math.sign(backAngle) * safeMax;
              p.x = Math.sin(clampedAngle) * backR;
              p.z = -Math.cos(clampedAngle) * backR;
            }
          } else if (p.z < -0.35) {
            // Exiting across back rim slightly wide: guide through -Z doorway opening
            const clampedAngle = Math.sign(backAngle || 1) * (doorOpeningHalfAngle - 0.12);
            p.x = Math.sin(clampedAngle) * backR;
            p.z = -Math.cos(clampedAngle) * backR;
          } else {
            // Outside back opening angular gap: push cleanly out of wall annulus
            const safeR = Math.max(0.01, backR);
            p.x = (p.x / safeR) * outerWallClear;
            p.z = (p.z / safeR) * outerWallClear;
          }
        }

        p.strideBlend += (1 - p.strideBlend) * animDamp;
        const w = p.strideBlend;

        const stridePhase = p.animTime * 11.8 * speedFactor;
        const swing = Math.sin(stridePhase);
        const legAmp = 0.78;

        legLPitch = swing * legAmp * w;
        legRPitch = -swing * legAmp * w;
        armLPitch = -swing * legAmp * 1.12 * w;
        armRPitch = swing * legAmp * 1.12 * w;
        armSplay = 0.12 + 0.05 * w;

        bobY = Math.abs(swing) * 0.095 * w;
        tiltZ = swing * 0.085 * w;
        tiltX = 0.18 * w;
        const desiredYaw = Math.atan2(p.vx, p.vz);
        p.rotY += shortestAngleDelta(p.rotY, desiredYaw) * animDamp;
        p.rotX += shortestAngleDelta(p.rotX, 0) * animDamp;
        p.rotZ += shortestAngleDelta(p.rotZ, 0) * animDamp;

        if (p.z < WORLD_CONFIG.exitZ - 2.4 || Math.abs(p.x) > despawnHalfX) {
          p.active = false;
          p.state = 'gone';
        }
      } else if (p.state === 'flung') {
        p.x += p.vx * safeDt;
        p.z += p.vz * safeDt;
        p.y += p.vy * safeDt;
        p.vy -= GRAVITY * safeDt;

        p.rotX += p.spinX * safeDt;
        p.rotY += p.spinY * safeDt;
        p.rotZ += p.spinZ * safeDt;

        // Frantic flailing limbs while flying through the air
        const flailA = Math.sin(p.animTime * 26.0);
        const flailB = Math.cos(p.animTime * 22.5);
        armLPitch = flailA * 1.35 - 0.85;
        armRPitch = -flailB * 1.35 - 0.85;
        legLPitch = flailB * 1.15;
        legRPitch = -flailA * 1.15;
        armSplay = 0.55 + Math.abs(flailA) * 0.38;
        legSplay = 0.22 + Math.abs(flailB) * 0.24;

        if (p.y <= 0) {
          p.y = 0;
          this.spawnFx('dust', p.x, 0.1, p.z, 0, 0.35, 0, 0.38, 0.65, 1.35, 0);
          if (p.bounceCount < 1 && Math.abs(p.vy) > 2.4) {
            // Ground bounce with restitution e = 0.42 and sliding friction 0.68
            p.bounceCount++;
            p.vy = -p.vy * 0.42;
            p.vx *= 0.68;
            p.vz *= 0.68;
            p.spinX *= 0.55;
            p.spinY *= 0.55;
            p.spinZ *= 0.55;
            this.callbacks.onLand?.();
          } else {
            p.state = 'landing';
            p.vy = 0;
            p.landTimer = Math.max(0.18, this.assets.anim.people.land.ms / 1000);
            this.callbacks.onLand?.();
          }
        }
      } else if (p.state === 'landing') {
        p.landTimer -= safeDt;
        p.strideBlend += (0 - p.strideBlend) * animDamp;
        // Smoothly stand back up after tumble
        p.rotX += shortestAngleDelta(p.rotX, 0) * animDamp;
        p.rotZ += shortestAngleDelta(p.rotZ, 0) * animDamp;
        p.vx *= 0.85;
        p.vz *= 0.85;
        p.x += p.vx * safeDt;
        p.z += p.vz * safeDt;
        if (p.landTimer <= 0) {
          p.rotX = 0;
          p.rotZ = 0;
          p.state = 'exiting';
          p.vx = (Math.random() - 0.5) * 0.85;
          p.vz = -walkSpeed * 1.08;
        }
      }

      // Gently damp pose channels for silky transitions across states
      const poseDamp = p.state === 'flung' ? flingAnimDamp : animDamp;
      p.smoothBobY += (bobY - p.smoothBobY) * poseDamp;
      p.smoothTiltX += (tiltX - p.smoothTiltX) * poseDamp;
      p.smoothTiltZ += (tiltZ - p.smoothTiltZ) * poseDamp;
      p.smoothArmLPitch += (armLPitch - p.smoothArmLPitch) * poseDamp;
      p.smoothArmRPitch += (armRPitch - p.smoothArmRPitch) * poseDamp;
      p.smoothLegLPitch += (legLPitch - p.smoothLegLPitch) * poseDamp;
      p.smoothLegRPitch += (legRPitch - p.smoothLegRPitch) * poseDamp;
      p.smoothArmSplay += (armSplay - p.smoothArmSplay) * poseDamp;
      p.smoothLegSplay += (legSplay - p.smoothLegSplay) * poseDamp;

      // Clean radial spacing inside the waiting queue clump
      if (p.state === 'queue') {
        const minDist = 0.50;
        const minDistSq = minDist * minDist;
        for (let j = i + 1; j < this.maxPeople; j++) {
          const q = this.people[j];
          if (!q.active || q.state !== 'queue') continue;
          const dx = q.x - p.x;
          const dz = q.z - p.z;
          const dSq = dx * dx + dz * dz;
          if (dSq > 0.0001 && dSq < minDistSq) {
            const d = Math.sqrt(dSq);
            const push = (minDist - d) * 0.38;
            const nx = dx / d;
            const nz = dz / d;
            const pInMouth =
              p.z > 0.65 && Math.abs(Math.atan2(p.x, p.z)) < doorOpeningHalfAngle;
            const qInMouth =
              q.z > 0.65 && Math.abs(Math.atan2(q.x, q.z)) < doorOpeningHalfAngle;

            p.x -= nx * push;
            // Never let crowd separation push people inside the front opening backward (+Z) out of the door!
            if (!(pInMouth && nz < 0)) {
              p.z -= nz * push;
            }
            q.x += nx * push;
            if (!(qInMouth && nz > 0)) {
              q.z += nz * push;
            }
          }
        }
      }

      this.writeInstance(
        i,
        p,
        p.smoothBobY,
        p.smoothTiltX,
        p.smoothTiltZ,
        p.smoothArmLPitch,
        p.smoothArmRPitch,
        p.smoothLegLPitch,
        p.smoothLegRPitch,
        p.smoothArmSplay,
        p.smoothLegSplay
      );
    }

    this.activeCount = countActive;
    this.carriedCount = countCarried;
    this.headMesh.instanceMatrix.needsUpdate = true;
    this.bodyMesh.instanceMatrix.needsUpdate = true;
    this.armLMesh.instanceMatrix.needsUpdate = true;
    this.armRMesh.instanceMatrix.needsUpdate = true;
    this.legLMesh.instanceMatrix.needsUpdate = true;
    this.legRMesh.instanceMatrix.needsUpdate = true;
    this.shadowMesh.instanceMatrix.needsUpdate = true;

    // Update FX particles
    for (let i = 0; i < this.fxPool.length; i++) {
      const fx = this.fxPool[i];
      if (!fx.active) continue;
      fx.age += safeDt;
      if (fx.age >= fx.life) {
        fx.active = false;
        fx.mesh.visible = false;
        continue;
      }
      const t = fx.age / fx.life;
      fx.mesh.position.x += fx.vx * safeDt;
      fx.mesh.position.y += fx.vy * safeDt;
      fx.mesh.position.z += fx.vz * safeDt;
      fx.mesh.rotation.z += fx.spin * safeDt;
      const scale = fx.startScale + (fx.endScale - fx.startScale) * t;
      fx.mesh.scale.setScalar(scale);
      const baseAlpha = fx.kind === 'dust' ? 0.72 : 0.95;
      (fx.mesh.material as THREE.MeshBasicMaterial).opacity = Math.max(0, baseAlpha * (1 - t));
    }
  }

  private spawnFromSecondary(count: number): void {
    const headColor = new THREE.Color();
    const bodyColor = new THREE.Color();
    const limbColor = new THREE.Color();
    let colorsDirty = false;

    for (let i = 0; i < count; i++) {
      const idx = this.people.findIndex((p) => !p.active);
      if (idx === -1) break;
      const slot = this.people[idx];

      slot.active = true;
      slot.state = 'queue';
      slot.colorIndex = Math.floor(Math.random() * CHARCOAL_PALETTE.length);
      slot.paid = false;
      slot.flung = false;
      slot.isVip = Math.random() < 0.04;
      slot.animTime = Math.random() * 6;
      slot.strideBlend = 0;
      slot.smoothBobY = 0;
      slot.smoothTiltX = 0;
      slot.smoothTiltZ = 0;
      slot.smoothArmLPitch = 0;
      slot.smoothArmRPitch = 0;
      slot.smoothLegLPitch = 0;
      slot.smoothLegRPitch = 0;
      slot.smoothArmSplay = 0.14;
      slot.smoothLegSplay = 0.03;
      slot.landTimer = 0;
      slot.rotX = 0;
      slot.rotY = Math.PI * 0.75;
      slot.rotZ = 0;
      slot.spinX = 0;
      slot.spinY = 0;
      slot.spinZ = 0;
      slot.bounceCount = 0;
      slot.radialVel = 0;
      slot.scale = 1.18 + Math.random() * 0.16;
      slot.fromStairs = false;
      slot.x = -WORLD_CONFIG.busStopX + 0.2 + (Math.random() - 0.5) * 1.1;
      slot.z = WORLD_CONFIG.busStopZ - 0.1 + (Math.random() - 0.5) * 0.7;
      slot.y = -0.25;
      slot.vx = 0;
      slot.vy = 0;
      slot.vz = 0;
      const targetHalfWidth = Math.min(1.85, WORLD_CONFIG.doorRadius * 0.47);
      const minTargetZ = WORLD_CONFIG.hubRadius + 0.83;
      const maxTargetZ = Math.max(minTargetZ + 0.25, WORLD_CONFIG.doorRadius - 0.6);
      slot.targetX = (Math.random() - 0.5) * (targetHalfWidth * 2);
      slot.targetZ = minTargetZ + Math.random() * (maxTargetZ - minTargetZ);

      const hex = slot.isVip
        ? VIP_PALETTE[slot.colorIndex % VIP_PALETTE.length]
        : CHARCOAL_PALETTE[slot.colorIndex];
      headColor.set(hex);
      bodyColor.set(hex).multiplyScalar(0.95);
      limbColor.set(hex).multiplyScalar(0.90);
      this.headMesh.setColorAt(idx, headColor);
      this.bodyMesh.setColorAt(idx, bodyColor);
      this.armLMesh.setColorAt(idx, limbColor);
      this.armRMesh.setColorAt(idx, limbColor);
      this.legLMesh.setColorAt(idx, limbColor);
      this.legRMesh.setColorAt(idx, limbColor);
      colorsDirty = true;
    }

    if (colorsDirty) {
      if (this.headMesh.instanceColor) this.headMesh.instanceColor.needsUpdate = true;
      if (this.bodyMesh.instanceColor) this.bodyMesh.instanceColor.needsUpdate = true;
      if (this.armLMesh.instanceColor) this.armLMesh.instanceColor.needsUpdate = true;
      if (this.armRMesh.instanceColor) this.armRMesh.instanceColor.needsUpdate = true;
      if (this.legLMesh.instanceColor) this.legLMesh.instanceColor.needsUpdate = true;
      if (this.legRMesh.instanceColor) this.legRMesh.instanceColor.needsUpdate = true;
    }
  }

  public setSecondaryEntranceActive(active: boolean): void {
    this.secondaryEntranceActive = active;
  }

  public setScoopMode(active: boolean): void {
    this.scoopMode = active;
  }

  public setParams(next: Partial<CrowdParams>): void {
    this.params = { ...this.params, ...next };
  }

  public setQuality(quality: 'low' | 'medium' | 'high'): void {
    this.shadowsEnabled = quality !== 'low';
    this.headMesh.castShadow = this.shadowsEnabled;
    this.bodyMesh.castShadow = this.shadowsEnabled;
    this.armLMesh.castShadow = this.shadowsEnabled;
    this.armRMesh.castShadow = this.shadowsEnabled;
    this.legLMesh.castShadow = this.shadowsEnabled;
    this.legRMesh.castShadow = this.shadowsEnabled;
  }

  public getActiveCount(): number {
    return this.activeCount;
  }

  public getCarriedCount(): number {
    return this.carriedCount;
  }

  public clear(): void {
    for (const p of this.people) {
      p.active = false;
      p.state = 'gone';
      p.radialVel = 0;
    }
    this.activeCount = 0;
    this.carriedCount = 0;
  }

  public dispose(): void {
    this.scene.remove(this.headMesh);
    this.scene.remove(this.bodyMesh);
    this.scene.remove(this.armLMesh);
    this.scene.remove(this.armRMesh);
    this.scene.remove(this.legLMesh);
    this.scene.remove(this.legRMesh);
    this.scene.remove(this.shadowMesh);
    this.scene.remove(this.fxGroup);
    for (const light of this.helperLights) {
      this.scene.remove(light);
    }
    this.helperLights.length = 0;
    for (const d of this.disposables) {
      d.dispose();
    }
    this.disposables.length = 0;
  }
}
