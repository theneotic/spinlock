import { clamp, shortestAngleDelta } from '../utils/format';

export interface CrankParams {
  gearRatio: number;
  flywheelCoastSec: number;
  motorRpm: number;
  swipeBoostMult: number;
  vibrationEnabled: boolean;
  dialRadiusPx: number;
  dialFadeMs: number;
  vibrateQuarterMs: number;
  bladeCount?: number;
}

export interface CrankCallbacks {
  getHubScreenPos: () => { x: number; y: number };
  onQuarterTurn?: (direction: 1 | -1, speedRadPerSec: number) => void;
  onPinchZoom?: (delta: number) => void;
  onPanDrag?: (dxPx: number, dyPx: number) => void;
  onReverseCheck?: (singleDirectionSec: number) => void;
  onFirstInteract?: () => void;
}

const SVG_NS = 'http://www.w3.org/2000/svg';

function createSvgEl<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attrs: Record<string, string | number>
): SVGElementTagNameMap[K] {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [key, value] of Object.entries(attrs)) {
    el.setAttribute(key, String(value));
  }
  return el;
}

export class CrankController {
  private readonly canvas: HTMLCanvasElement;
  private readonly dialLayer: HTMLElement | null;
  private readonly callbacks: CrankCallbacks;
  private params: CrankParams;

  private angle = 0;
  private angularVelocity = 0; // rad/s
  private torqueInput = 0; // N·m
  private lastDirection: 1 | -1 = 1;
  private lastQuarterIndex = 0;

  // Rigid-body load state (people inside pockets)
  private crowdCount = 0;
  private crowdAvgRadius = 1.2;

  // Pointer & pinch tracking
  private activePointers = new Map<number, { x: number; y: number }>();
  private dragPointerId: number | null = null;
  private panPointerId: number | null = null;
  private lastPanX = 0;
  private lastPanY = 0;
  private prevPointerAngle = 0;
  private lastPinchDist = 0;
  private dragVelocitySample = 0;
  private dragTargetAngle = 0;
  private dragTargetOmega = 0;
  private lastDragTimeMs = 0;

  // Keyboard testing support
  private keys = { left: false, right: false };

  // Reverse hint tracking
  private singleDirTimer = 0;
  private trackedDir: 1 | -1 = 1;
  private firstInteractFired = false;

  // Dial DOM / inline SVG overlay elements
  private dialWrap: HTMLDivElement | null = null;
  private dialSvg: SVGSVGElement | null = null;
  private dialRing: SVGCircleElement | null = null;
  private dialInnerRing: SVGCircleElement | null = null;
  private dialTicksGroup: SVGGElement | null = null;
  private dialTrailArc: SVGPathElement | null = null;
  private dialKnobGroup: SVGGElement | null = null;
  private dialKnobHalo: SVGCircleElement | null = null;
  private dialKnobCircle: SVGCircleElement | null = null;
  private ratioPill: HTMLDivElement | null = null;
  private dialAlpha = 0;
  private dialVisibleTarget = 0;
  private displayDialRadius = 0;
  private lastRenderedDialRadius = -1;
  private dialScale = 0.93;
  private knobAngle = -Math.PI * 0.5;
  private trailArcRad = 0; // signed trailing angle behind knob
  private dialFlingBlend = 0; // 0 = charcoal, 1 = warm golden-amber

  constructor(
    canvas: HTMLCanvasElement,
    dialLayer: HTMLElement | null,
    initialParams: CrankParams,
    callbacks: CrankCallbacks
  ) {
    this.canvas = canvas;
    this.dialLayer = dialLayer;
    this.params = { ...initialParams };
    this.displayDialRadius = this.params.dialRadiusPx;
    this.lastRenderedDialRadius = this.params.dialRadiusPx;
    this.callbacks = callbacks;

    this.createDialOverlay();
    this.bindEvents();
  }

  private getDialPadding(): number {
    return 24;
  }

  private createDialOverlay(): void {
    if (!this.dialLayer) return;
    this.dialLayer.innerHTML = '';

    const pad = this.getDialPadding();
    const r = this.params.dialRadiusPx;
    const size = r * 2;
    const svgSize = size + pad * 2;
    const cx = svgSize / 2;
    const cy = svgSize / 2;

    const wrap = document.createElement('div');
    wrap.style.position = 'fixed';
    wrap.style.left = '0';
    wrap.style.top = '0';
    wrap.style.width = `${size}px`;
    wrap.style.height = `${size}px`;
    wrap.style.pointerEvents = 'none';
    wrap.style.transform = 'translate(-50%, -50%) scale(0.93)';
    wrap.style.opacity = '0';
    wrap.style.transition = `opacity ${this.params.dialFadeMs}ms ease`;
    wrap.style.willChange = 'opacity, transform';

    const svg = createSvgEl('svg', {
      width: svgSize,
      height: svgSize,
      viewBox: `0 0 ${svgSize} ${svgSize}`,
      fill: 'none',
      'aria-hidden': 'true'
    });
    svg.style.position = 'absolute';
    svg.style.left = `${-pad}px`;
    svg.style.top = `${-pad}px`;
    svg.style.overflow = 'visible';

    // Crisp soft matte charcoal outer ring
    const ring = createSvgEl('circle', {
      cx,
      cy,
      r,
      stroke: '#22201E',
      'stroke-width': '1.6',
      'stroke-opacity': '0.72',
      fill: 'none'
    });
    svg.appendChild(ring);

    // Subtle inner dotted compass ring for precision dial feel
    const innerR = Math.max(12, r - 11);
    const innerRing = createSvgEl('circle', {
      cx,
      cy,
      r: innerR,
      stroke: '#22201E',
      'stroke-width': '1.0',
      'stroke-opacity': '0.24',
      'stroke-dasharray': '1.5 4.5',
      'stroke-linecap': 'round',
      fill: 'none'
    });
    svg.appendChild(innerRing);

    // 12 subtle radial tick marks evenly spaced around the ring
    const ticksGroup = createSvgEl('g', {
      stroke: '#22201E',
      'stroke-linecap': 'round'
    });
    for (let i = 0; i < 12; i++) {
      const a = (i * Math.PI) / 6;
      const isQuarter = i % 3 === 0;
      const rOuter = r;
      const rInner = r - (isQuarter ? 7.5 : 4.5);
      const tick = createSvgEl('line', {
        x1: (cx + Math.cos(a) * rInner).toFixed(2),
        y1: (cy + Math.sin(a) * rInner).toFixed(2),
        x2: (cx + Math.cos(a) * rOuter).toFixed(2),
        y2: (cy + Math.sin(a) * rOuter).toFixed(2),
        'stroke-width': isQuarter ? '1.35' : '0.9',
        'stroke-opacity': isQuarter ? '0.58' : '0.28'
      });
      ticksGroup.appendChild(tick);
    }
    svg.appendChild(ticksGroup);

    // Dynamic speed-reactive motion arc trailing smoothly behind the handle knob
    const trailArc = createSvgEl('path', {
      d: '',
      stroke: '#22201E',
      'stroke-width': '1.9',
      'stroke-opacity': '0.65',
      'stroke-dasharray': '4 4.2',
      'stroke-linecap': 'round',
      fill: 'none'
    });
    svg.appendChild(trailArc);

    // Small clean circular handle knob (+ crosshair inside crisp white/charcoal circle) with active glow halo
    const knobGroup = createSvgEl('g', {
      transform: `translate(${cx}, ${cy - r})`
    });
    const knobHalo = createSvgEl('circle', {
      cx: 0,
      cy: 0,
      r: 15,
      fill: '#22201E',
      'fill-opacity': '0.1'
    });
    const knobCircle = createSvgEl('circle', {
      cx: 0,
      cy: 0,
      r: 9.5,
      fill: '#FFFFFF',
      stroke: '#22201E',
      'stroke-width': '1.6',
      'stroke-opacity': '0.88'
    });
    const crossH = createSvgEl('line', {
      x1: -3.8,
      y1: 0,
      x2: 3.8,
      y2: 0,
      stroke: '#22201E',
      'stroke-width': '1.35',
      'stroke-opacity': '0.86',
      'stroke-linecap': 'round'
    });
    const crossV = createSvgEl('line', {
      x1: 0,
      y1: -3.8,
      x2: 0,
      y2: 3.8,
      stroke: '#22201E',
      'stroke-width': '1.35',
      'stroke-opacity': '0.86',
      'stroke-linecap': 'round'
    });
    knobGroup.appendChild(knobHalo);
    knobGroup.appendChild(knobCircle);
    knobGroup.appendChild(crossH);
    knobGroup.appendChild(crossV);
    svg.appendChild(knobGroup);

    wrap.appendChild(svg);

    // Sleek dark-charcoal rounded ratio pill floating cleanly above the top of the dial
    const pill = document.createElement('div');
    pill.style.position = 'absolute';
    pill.style.left = '50%';
    pill.style.top = '-25px';
    pill.style.transform = 'translateX(-50%)';
    pill.style.padding = '2.5px 9px';
    pill.style.borderRadius = '999px';
    pill.style.background = 'rgba(34, 32, 30, 0.92)';
    pill.style.border = '1px solid rgba(255, 255, 255, 0.14)';
    pill.style.color = '#FFFFFF';
    pill.style.fontFamily = 'ui-sans-serif, system-ui, -apple-system, sans-serif';
    pill.style.fontSize = '11px';
    pill.style.fontWeight = '700';
    pill.style.lineHeight = '1.25';
    pill.style.letterSpacing = '0.03em';
    pill.style.fontVariantNumeric = 'tabular-nums';
    pill.style.whiteSpace = 'nowrap';
    pill.style.boxShadow = '0 2px 6px rgba(0, 0, 0, 0.18)';
    pill.textContent = this.formatRatioText();
    wrap.appendChild(pill);

    this.dialLayer.appendChild(wrap);

    this.dialWrap = wrap;
    this.dialSvg = svg;
    this.dialRing = ring;
    this.dialInnerRing = innerRing;
    this.dialTicksGroup = ticksGroup;
    this.dialTrailArc = trailArc;
    this.dialKnobGroup = knobGroup;
    this.dialKnobHalo = knobHalo;
    this.dialKnobCircle = knobCircle;
    this.ratioPill = pill;
  }

  private rebuildDialGeometry(radiusPx = this.displayDialRadius): void {
    if (!this.dialWrap || !this.dialSvg || !this.dialRing || !this.dialTicksGroup) return;
    const pad = this.getDialPadding();
    const r = radiusPx;
    const size = r * 2;
    const svgSize = size + pad * 2;
    const cx = svgSize / 2;
    const cy = svgSize / 2;

    this.dialWrap.style.width = `${size.toFixed(2)}px`;
    this.dialWrap.style.height = `${size.toFixed(2)}px`;

    this.dialSvg.setAttribute('width', svgSize.toFixed(2));
    this.dialSvg.setAttribute('height', svgSize.toFixed(2));
    this.dialSvg.setAttribute('viewBox', `0 0 ${svgSize.toFixed(2)} ${svgSize.toFixed(2)}`);
    this.dialSvg.style.left = `${-pad}px`;
    this.dialSvg.style.top = `${-pad}px`;

    this.dialRing.setAttribute('cx', cx.toFixed(2));
    this.dialRing.setAttribute('cy', cy.toFixed(2));
    this.dialRing.setAttribute('r', r.toFixed(2));

    if (this.dialInnerRing) {
      const innerR = Math.max(12, r - 11);
      this.dialInnerRing.setAttribute('cx', cx.toFixed(2));
      this.dialInnerRing.setAttribute('cy', cy.toFixed(2));
      this.dialInnerRing.setAttribute('r', innerR.toFixed(2));
    }

    const lines = this.dialTicksGroup.querySelectorAll('line');
    lines.forEach((line, i) => {
      const a = (i * Math.PI) / 6;
      const isQuarter = i % 3 === 0;
      const rOuter = r;
      const rInner = r - (isQuarter ? 7.5 : 4.5);
      line.setAttribute('x1', (cx + Math.cos(a) * rInner).toFixed(2));
      line.setAttribute('y1', (cy + Math.sin(a) * rInner).toFixed(2));
      line.setAttribute('x2', (cx + Math.cos(a) * rOuter).toFixed(2));
      line.setAttribute('y2', (cy + Math.sin(a) * rOuter).toFixed(2));
    });
  }

  private formatRatioText(): string {
    const r = this.params.gearRatio;
    const label = Number.isInteger(r)
      ? `${r}`
      : r.toFixed(2).replace(/0$/, '').replace(/\.$/, '');
    return `${label}:1`;
  }

  private bindEvents(): void {
    this.canvas.addEventListener('pointerdown', this.onPointerDown, { passive: false });
    this.canvas.addEventListener('wheel', this.onWheel, { passive: false });
    window.addEventListener('pointermove', this.onPointerMove, { passive: false });
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('pointercancel', this.onPointerUp);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
  }

  private onWheel = (e: WheelEvent): void => {
    if (!this.callbacks.onPinchZoom) return;
    e.preventDefault();
    let dy = e.deltaY;
    if (e.deltaMode === 1) {
      dy *= 16;
    } else if (e.deltaMode === 2) {
      dy *= window.innerHeight || 600;
    }
    const delta = clamp(dy * 0.0065, -1.1, 1.1);
    if (Math.abs(delta) > 0.001) {
      this.callbacks.onPinchZoom(delta);
    }
  };

  private getPointerAngle(x: number, y: number): number {
    const hub = this.callbacks.getHubScreenPos();
    return Math.atan2(y - hub.y, x - hub.x);
  }

  private getPinchDistance(): number {
    const pts = Array.from(this.activePointers.values());
    if (pts.length < 2) return 0;
    return Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
  }

  private getCrankGrabRadius(): number {
    // Tightly hug the actual wheel ring so touching outside it freely pans the map!
    return clamp(this.params.dialRadiusPx * 1.05, 78, 175);
  }

  private onPointerDown = (e: PointerEvent): void => {
    this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (!this.firstInteractFired) {
      this.firstInteractFired = true;
      this.callbacks.onFirstInteract?.();
    }

    if (this.activePointers.size === 1) {
      const hub = this.callbacks.getHubScreenPos();
      const distToHub = Math.hypot(e.clientX - hub.x, e.clientY - hub.y);
      const isOutsideDial = distToHub > this.getCrankGrabRadius();

      // When idle and touching clearly outside the dial radius, hand off to pan drag
      // so zooming/panning gestures aren't hijacked by the crank
      if (isOutsideDial && this.callbacks.onPanDrag) {
        this.dragPointerId = null;
        this.panPointerId = e.pointerId;
        this.lastPanX = e.clientX;
        this.lastPanY = e.clientY;
        this.dialVisibleTarget = 0;
        return;
      }

      this.panPointerId = null;
      this.dragPointerId = e.pointerId;
      this.prevPointerAngle = this.getPointerAngle(e.clientX, e.clientY);
      this.knobAngle = this.prevPointerAngle;
      this.dragVelocitySample = 0;
      this.dragTargetAngle = this.angle;
      this.dragTargetOmega = this.angularVelocity;
      this.lastDragTimeMs = performance.now();
      this.dialVisibleTarget = 1;
      try {
        this.canvas.setPointerCapture(e.pointerId);
      } catch {
        // Ignore capture errors on synthetic events
      }
    } else if (this.activePointers.size === 2) {
      // Switch to pinch-zoom gesture
      this.dragPointerId = null;
      this.panPointerId = null;
      this.lastPinchDist = this.getPinchDistance();
      this.dialVisibleTarget = 0;
    }
  };

  private onPointerMove = (e: PointerEvent): void => {
    if (!this.activePointers.has(e.pointerId)) return;
    this.activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    // Two-finger pinch zoom
    if (this.activePointers.size >= 2) {
      const dist = this.getPinchDistance();
      if (this.lastPinchDist > 0) {
        const delta = clamp((this.lastPinchDist - dist) * 0.015, -1.1, 1.1);
        this.callbacks.onPinchZoom?.(delta);
      }
      this.lastPinchDist = dist;
      return;
    }

    // Outside-dial pan drag
    if (this.panPointerId === e.pointerId) {
      const dx = e.clientX - this.lastPanX;
      const dy = e.clientY - this.lastPanY;
      this.lastPanX = e.clientX;
      this.lastPanY = e.clientY;
      if (dx !== 0 || dy !== 0) {
        this.callbacks.onPanDrag?.(dx, dy);
      }
      return;
    }

    // Single-finger crank
    if (this.dragPointerId !== e.pointerId) return;
    e.preventDefault();

    const curAngle = this.getPointerAngle(e.clientX, e.clientY);
    const rawDelta = shortestAngleDelta(this.prevPointerAngle, curAngle);
    this.prevPointerAngle = curAngle;
    this.knobAngle = curAngle;

    if (Math.abs(rawDelta) > 0.0005 && Math.abs(rawDelta) < Math.PI * 0.75) {
      // Map screen clockwise drag into Three.js Y-axis rotation
      const gear = Math.max(0.5, this.params.gearRatio);
      const boost = Math.max(0.5, this.params.swipeBoostMult);
      const doorDelta = (-rawDelta / gear) * boost;

      const now = performance.now();
      const dtPointer = clamp((now - this.lastDragTimeMs) / 1000, 0.008, 0.08);
      this.lastDragTimeMs = now;

      this.dragTargetAngle += doorDelta;
      const instantVel = doorDelta / dtPointer;
      this.dragVelocitySample = this.dragVelocitySample * 0.55 + instantVel * 0.45;
      this.dragTargetOmega = clamp(this.dragVelocitySample, -20, 20);

      // Update signed trailing arc behind knob based on finger drag direction & speed
      const trailTarget = clamp(rawDelta * 6.5, -1.65, 1.65);
      this.trailArcRad = this.trailArcRad * 0.72 + trailTarget * 0.28;

      const dir: 1 | -1 = doorDelta >= 0 ? 1 : -1;
      this.lastDirection = dir;
    }
  };

  private onPointerUp = (e: PointerEvent): void => {
    this.activePointers.delete(e.pointerId);

    if (this.dragPointerId === e.pointerId) {
      // Carry through swipe momentum cleanly on release if released mid-fling
      const ageMs = performance.now() - this.lastDragTimeMs;
      if (ageMs < 90 && Math.abs(this.dragTargetOmega) > Math.abs(this.angularVelocity)) {
        this.angularVelocity = clamp(
          this.angularVelocity * 0.35 + this.dragTargetOmega * 0.65,
          -20,
          20
        );
      }
      this.dragPointerId = null;
      this.dialVisibleTarget = 0;
    }

    if (this.panPointerId === e.pointerId) {
      this.panPointerId = null;
    }

    if (this.activePointers.size < 2) {
      this.lastPinchDist = 0;
    }

    if (this.activePointers.size === 1) {
      const remaining = this.activePointers.entries().next().value;
      if (remaining) {
        const [id, pt] = remaining;
        const hub = this.callbacks.getHubScreenPos();
        const distToHub = Math.hypot(pt.x - hub.x, pt.y - hub.y);
        if (distToHub > this.getCrankGrabRadius() && this.callbacks.onPanDrag) {
          this.panPointerId = id;
          this.lastPanX = pt.x;
          this.lastPanY = pt.y;
          this.dragPointerId = null;
          this.dialVisibleTarget = 0;
        } else {
          this.dragPointerId = id;
          this.panPointerId = null;
          this.prevPointerAngle = this.getPointerAngle(pt.x, pt.y);
          this.knobAngle = this.prevPointerAngle;
          this.dragTargetAngle = this.angle;
          this.dragTargetOmega = this.angularVelocity;
          this.lastDragTimeMs = performance.now();
        }
      }
    }
  };

  private onKeyDown = (e: KeyboardEvent): void => {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
      this.keys.left = true;
      this.dialVisibleTarget = 1;
    } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
      this.keys.right = true;
      this.dialVisibleTarget = 1;
    }
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
      this.keys.left = false;
    } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
      this.keys.right = false;
    }
    if (!this.keys.left && !this.keys.right && !this.isDragging()) {
      this.dialVisibleTarget = 0;
    }
  };

  private checkQuarterTurn(direction: 1 | -1): void {
    const qIndex = Math.floor(this.angle / (Math.PI * 0.5));
    if (qIndex !== this.lastQuarterIndex) {
      this.lastQuarterIndex = qIndex;
      if (this.params.vibrationEnabled && typeof navigator !== 'undefined' && navigator.vibrate) {
        try {
          navigator.vibrate(this.params.vibrateQuarterMs);
        } catch {
          // Ignore unsupported vibrate errors
        }
      }
      this.callbacks.onQuarterTurn?.(direction, Math.abs(this.angularVelocity));
    }
  }

  private getBaseInertia(): number {
    const bladeCount = this.params.bladeCount ?? 4;
    const coastSec = Math.max(0.4, this.params.flywheelCoastSec);
    return 0.95 + bladeCount * 0.20 + coastSec * 0.18;
  }

  private getEffectiveInertia(): number {
    const r = this.crowdAvgRadius;
    const iCrowd = Math.min(this.crowdCount, 24) * 0.025 * r * r;
    return this.getBaseInertia() + iCrowd;
  }

  public setCrowdLoad(personCount: number, avgRadius = 1.2): void {
    this.crowdCount = Math.max(0, personCount);
    this.crowdAvgRadius = Math.max(0, avgRadius);
  }

  public update(dt: number): void {
    const safeDt = clamp(dt, 0.001, 0.05);
    const dragging = this.isDragging();
    const coastSec = Math.max(0.4, this.params.flywheelCoastSec);
    const baseInertia = this.getBaseInertia();
    const effInertia = this.getEffectiveInertia();

    // Bearing friction, viscous damping (+ gentler crowd drag), and quadratic aero drag
    const tauC = (0.45 * baseInertia) / (coastSec * 0.8 + 1.0);
    const bBase = (baseInertia * 2.4) / coastSec;
    const bCrowd = 0.012 * Math.min(this.crowdCount, 24);
    const b = bBase + bCrowd;
    const cD = 0.035;

    this.torqueInput = 0;

    if (dragging) {
      // Snappy damped spring-damper torque coupling for butter-smooth feel
      const angleError = this.dragTargetAngle - this.angle;
      const kp = 240 * effInertia;
      const kd = 28 * effInertia;
      const maxDragTorque = 420 * effInertia;
      const tauSpring = kp * angleError + kd * (this.dragTargetOmega - this.angularVelocity);
      this.torqueInput = clamp(tauSpring, -maxDragTorque, maxDragTorque);
      // Decay target velocity gently if finger pauses while holding
      this.dragTargetOmega *= Math.exp(-safeDt * 8);
    } else if (this.keys.left || this.keys.right) {
      // Keyboard torque drive for desktop testing
      const keyDir: 1 | -1 = this.keys.right ? -1 : 1;
      const targetSpeed =
        (3.8 / Math.max(0.75, this.params.gearRatio * 0.45)) * this.params.swipeBoostMult;
      const targetOmega = keyDir * clamp(targetSpeed, 1.8, 7.5);
      const kp = effInertia * 6.5;
      const maxKeyTorque = effInertia * 18;
      this.torqueInput = clamp(kp * (targetOmega - this.angularVelocity), -maxKeyTorque, maxKeyTorque);
      this.lastDirection = keyDir;
    } else if (this.params.motorRpm > 0) {
      // Proportional governor torque smoothly accelerates heavy flywheel up to speed
      const motorSpeedRad = (this.params.motorRpm * Math.PI * 2) / 60;
      const targetOmega = motorSpeedRad * this.lastDirection;
      const kp = effInertia * 2.2;
      const maxMotorTorque = Math.max(8, effInertia * 2.8);
      this.torqueInput = clamp(kp * (targetOmega - this.angularVelocity), -maxMotorTorque, maxMotorTorque);
    }

    // Resistive torques: Coulomb friction + viscous damping + quadratic aerodynamic drag
    const omega = this.angularVelocity;
    const isNearRest = Math.abs(omega) < 0.008;

    if (isNearRest && Math.abs(this.torqueInput) <= tauC) {
      this.angularVelocity = 0;
    } else {
      const sign = omega !== 0 ? Math.sign(omega) : Math.sign(this.torqueInput);
      const tauCoulomb = tauC * sign;
      const tauViscous = b * omega;
      const tauAero = cD * omega * Math.abs(omega);
      const netTorque = this.torqueInput - tauCoulomb - tauViscous - tauAero;

      // Symplectic Euler integration
      const alpha = netTorque / effInertia;
      this.angularVelocity = clamp(this.angularVelocity + alpha * safeDt, -20, 20);

      // Prevent Coulomb friction from flipping sign through zero when coasting
      if (this.torqueInput === 0 && omega !== 0 && Math.sign(this.angularVelocity) !== Math.sign(omega)) {
        this.angularVelocity = 0;
      }

      this.angle += this.angularVelocity * safeDt;
    }

    if (Math.abs(this.angularVelocity) > 0.0001) {
      const dir: 1 | -1 = this.angularVelocity >= 0 ? 1 : -1;
      this.lastDirection = dir;
      this.checkQuarterTurn(dir);
    }

    // Update dial visuals for keyboard & coasting
    if (!dragging && (this.keys.left || this.keys.right)) {
      this.knobAngle -= this.angularVelocity * safeDt * this.params.gearRatio;
      const trailTarget = clamp(-this.angularVelocity * 0.24, -1.6, 1.6);
      this.trailArcRad += (trailTarget - this.trailArcRad) * Math.min(1, safeDt * 10);
    } else if (!dragging) {
      const coastTrail = clamp(-this.angularVelocity * 0.18, -1.35, 1.35);
      this.trailArcRad += (coastTrail - this.trailArcRad) * Math.min(1, safeDt * 6);
    }

    // Track single-direction spin duration for optional reverse hint
    if (Math.abs(this.angularVelocity) > 0.65) {
      const dir: 1 | -1 = this.angularVelocity >= 0 ? 1 : -1;
      if (dir === this.trackedDir) {
        this.singleDirTimer += safeDt;
      } else {
        this.trackedDir = dir;
        this.singleDirTimer = 0;
      }
      this.callbacks.onReverseCheck?.(this.singleDirTimer);
    }

    // Smoothly glide displayed dial radius toward target radius when zooming
    const radiusLerp = 1 - Math.exp(-12 * safeDt);
    this.displayDialRadius += (this.params.dialRadiusPx - this.displayDialRadius) * radiusLerp;
    if (Math.abs(this.params.dialRadiusPx - this.displayDialRadius) < 0.05) {
      this.displayDialRadius = this.params.dialRadiusPx;
    }
    if (Math.abs(this.displayDialRadius - this.lastRenderedDialRadius) > 0.05) {
      this.rebuildDialGeometry(this.displayDialRadius);
      this.lastRenderedDialRadius = this.displayDialRadius;
    }

    this.updateDialOverlay(safeDt);
  }

  private updateDialOverlay(dt: number): void {
    if (!this.dialWrap || !this.dialKnobGroup || !this.dialTrailArc) return;

    const fadeRate = 1000 / Math.max(100, this.params.dialFadeMs);
    const step = dt * fadeRate;
    if (this.dialAlpha < this.dialVisibleTarget) {
      this.dialAlpha = Math.min(this.dialVisibleTarget, this.dialAlpha + step);
    } else if (this.dialAlpha > this.dialVisibleTarget) {
      this.dialAlpha = Math.max(this.dialVisibleTarget, this.dialAlpha - step);
    }

    const absOmega = Math.abs(this.angularVelocity);
    const baseScale = 0.93 + 0.07 * this.dialAlpha;
    const speedPulse = Math.min(0.055, absOmega * 0.008) * this.dialAlpha;
    const targetScale = baseScale + speedPulse;
    this.dialScale += (targetScale - this.dialScale) * (1 - Math.exp(-14 * dt));

    const hub = this.callbacks.getHubScreenPos();
    this.dialWrap.style.left = `${hub.x}px`;
    this.dialWrap.style.top = `${hub.y}px`;
    this.dialWrap.style.opacity = this.dialAlpha.toFixed(3);
    this.dialWrap.style.transform = `translate(-50%, -50%) scale(${this.dialScale.toFixed(4)})`;

    const pad = this.getDialPadding();
    const r = this.displayDialRadius;
    const cx = r + pad;
    const cy = r + pad;

    // Position sleek handle knob directly on the ring
    const kx = cx + Math.cos(this.knobAngle) * r;
    const ky = cy + Math.sin(this.knobAngle) * r;
    this.dialKnobGroup.setAttribute(
      'transform',
      `translate(${kx.toFixed(2)}, ${ky.toFixed(2)})`
    );

    // Draw dynamic speed-reactive motion arc trailing smoothly behind the handle knob
    const flingTarget = clamp((absOmega - 2.8) / 2.6, 0, 1);
    this.dialFlingBlend += (flingTarget - this.dialFlingBlend) * Math.min(1, dt * 8);

    // Interpolate stroke color from crisp charcoal (#22201E) to warm golden-amber (#F5A623)
    const cr = Math.round(34 + (245 - 34) * this.dialFlingBlend);
    const cg = Math.round(32 + (166 - 32) * this.dialFlingBlend);
    const cb = Math.round(30 + (35 - 30) * this.dialFlingBlend);
    const trailColor = `rgb(${cr}, ${cg}, ${cb})`;

    const speedBoostArc = clamp(absOmega * 0.14, 0, 1.15);
    const arcLen = Math.min(2.65, Math.abs(this.trailArcRad) + speedBoostArc * this.dialFlingBlend * 0.65);
    const signedArc = (this.trailArcRad >= 0 ? 1 : -1) * arcLen;

    if (arcLen > 0.06) {
      const startAngle = this.knobAngle - signedArc;
      const sx = cx + Math.cos(startAngle) * r;
      const sy = cy + Math.sin(startAngle) * r;
      const largeArc = arcLen > Math.PI ? 1 : 0;
      const sweep = signedArc >= 0 ? 1 : 0;
      const d = `M ${sx.toFixed(2)} ${sy.toFixed(2)} A ${r} ${r} 0 ${largeArc} ${sweep} ${kx.toFixed(2)} ${ky.toFixed(2)}`;
      this.dialTrailArc.setAttribute('d', d);
      this.dialTrailArc.setAttribute('stroke', trailColor);
      this.dialTrailArc.setAttribute('stroke-width', (1.9 + this.dialFlingBlend * 1.4).toFixed(2));
      this.dialTrailArc.setAttribute('stroke-dasharray', this.dialFlingBlend > 0.35 ? '6 3.5' : '3.5 4.5');
      this.dialTrailArc.setAttribute(
        'stroke-opacity',
        clamp(arcLen * 0.68 + this.dialFlingBlend * 0.2, 0.28, 0.92).toFixed(2)
      );
    } else {
      this.dialTrailArc.setAttribute('d', '');
    }

    // Subtle active glow halo and stroke tint on handle knob
    if (this.dialKnobHalo) {
      const isActive = this.isDragging() || this.keys.left || this.keys.right || absOmega > 0.8;
      const haloOpacity = isActive ? 0.14 + this.dialFlingBlend * 0.22 : 0.06;
      const haloRadius = 13.5 + this.dialFlingBlend * 3.5 + (this.isDragging() ? 1.5 : 0);
      this.dialKnobHalo.setAttribute('r', haloRadius.toFixed(2));
      this.dialKnobHalo.setAttribute('fill', this.dialFlingBlend > 0.15 ? '#F5A623' : '#22201E');
      this.dialKnobHalo.setAttribute('fill-opacity', haloOpacity.toFixed(2));
    }
    if (this.dialKnobCircle) {
      this.dialKnobCircle.setAttribute('stroke', this.dialFlingBlend > 0.25 ? trailColor : '#22201E');
    }
  }

  public getAngularVelocity(): number {
    return this.angularVelocity;
  }

  public getAngularMomentum(): number {
    return this.getEffectiveInertia() * this.angularVelocity;
  }

  public getRpm(): number {
    return (Math.abs(this.angularVelocity) * 60) / (Math.PI * 2);
  }

  public getAngle(): number {
    return this.angle;
  }

  public setAngle(rad: number): void {
    this.angle = rad;
    this.dragTargetAngle = rad;
    this.lastQuarterIndex = Math.floor(rad / (Math.PI * 0.5));
    if (rad === 0) {
      this.angularVelocity = 0;
      this.dragTargetOmega = 0;
      this.torqueInput = 0;
      this.dragVelocitySample = 0;
    }
  }

  public reset(): void {
    this.angle = 0;
    this.angularVelocity = 0;
    this.torqueInput = 0;
    this.lastDirection = 1;
    this.lastQuarterIndex = 0;
    this.crowdCount = 0;
    this.crowdAvgRadius = 1.2;
    this.dragVelocitySample = 0;
    this.dragTargetAngle = 0;
    this.dragTargetOmega = 0;
    this.singleDirTimer = 0;
    this.trackedDir = 1;
    this.knobAngle = -Math.PI * 0.5;
    this.trailArcRad = 0;
    this.dialFlingBlend = 0;
  }

  public setParams(next: Partial<CrankParams>): void {
    this.params = { ...this.params, ...next };
    if (this.ratioPill) {
      this.ratioPill.textContent = this.formatRatioText();
    }
    if (this.dialWrap && next.dialFadeMs !== undefined) {
      this.dialWrap.style.transition = `opacity ${this.params.dialFadeMs}ms ease`;
    }
    if (next.dialRadiusPx !== undefined) {
      // Geometry glides smoothly toward params.dialRadiusPx inside update(dt)
    }
  }

  public isDragging(): boolean {
    return this.dragPointerId !== null;
  }

  public dispose(): void {
    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
    this.canvas.removeEventListener('wheel', this.onWheel);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('pointercancel', this.onPointerUp);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    if (this.dialLayer) {
      this.dialLayer.innerHTML = '';
    }
  }
}
