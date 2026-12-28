export function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

export function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

export function normalizeAngle(a: number): number {
  const twoPi = Math.PI * 2;
  let r = a % twoPi;
  if (r < 0) r += twoPi;
  return r;
}

export function shortestAngleDelta(from: number, to: number): number {
  let diff = ((to - from + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

export function formatNumber(n: number): string {
  const abs = Math.abs(n);
  if (abs < 1000) {
    return Math.floor(n).toString();
  }
  if (abs < 1_000_000) {
    const v = n / 1000;
    return v >= 100 ? `${Math.round(v)}K` : `${v.toFixed(v >= 10 ? 1 : 2).replace(/\.0+$/, '').replace(/(\.\d)0$/, '$1')}K`;
  }
  if (abs < 1_000_000_000) {
    const v = n / 1_000_000;
    return v >= 100 ? `${Math.round(v)}M` : `${v.toFixed(v >= 10 ? 1 : 2).replace(/\.0+$/, '').replace(/(\.\d)0$/, '$1')}M`;
  }
  const v = n / 1_000_000_000;
  return `${v.toFixed(2).replace(/\.0+$/, '')}B`;
}

export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const rem = s % 60;
  if (h > 0) {
    return `${h}h ${m}m`;
  }
  if (m > 0) {
    return `${m}m ${rem.toString().padStart(2, '0')}s`;
  }
  return `${rem}s`;
}

export function formatWorldPct(people: number): string {
  const pct = (people / 8_000_000_000) * 100;
  if (pct <= 0) return '0.000000%';
  if (pct < 0.0001) return `${pct.toFixed(7)}%`;
  if (pct < 0.01) return `${pct.toFixed(5)}%`;
  return `${pct.toFixed(3)}%`;
}
