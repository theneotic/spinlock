import * as THREE from 'three';
import type { AnimConfig, PeopleAtlasJson } from '../types';

export interface LoadedAssets {
  anim: AnimConfig;
  peopleAtlas: PeopleAtlasJson;
  peopleTexture: THREE.Texture;
  textures: {
    blade: THREE.CanvasTexture;
    hub: THREE.CanvasTexture;
    wall: THREE.CanvasTexture;
    shadowBlob: THREE.CanvasTexture;
    groundTile: THREE.CanvasTexture;
    pathTile: THREE.CanvasTexture;
    station: THREE.CanvasTexture;
    busStop: THREE.CanvasTexture;
    landmarkArch: THREE.CanvasTexture;
    landmarkTower: THREE.CanvasTexture;
    landmarkDome: THREE.CanvasTexture;
    landmarkBridge: THREE.CanvasTexture;
    dust: THREE.CanvasTexture;
    spark: THREE.CanvasTexture;
    glow: THREE.CanvasTexture;
    ringPop: THREE.CanvasTexture;
    speedline: THREE.CanvasTexture;
  };
}

const ASSET_BASE = './assets';

function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(new Error(`Failed to load image ${url}: ${String(err)}`));
    img.src = url;
  });
}

/**
 * Rasterises an SVG asset once at the target display resolution into a CanvasTexture.
 */
async function rasterizeSvgTexture(
  relPath: string,
  width: number,
  height: number,
  repeat = false
): Promise<THREE.CanvasTexture> {
  const img = await loadImage(`${ASSET_BASE}/${relPath}`);
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
  } else {
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
  }
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  return tex;
}

export async function loadAllAssets(onProgress?: (pct: number) => void): Promise<LoadedAssets> {
  let done = 0;
  const total = 20;
  const bump = () => {
    done++;
    onProgress?.(Math.min(1, done / total));
  };

  const animPromise = fetch(`${ASSET_BASE}/anim.json`)
    .then((r) => r.json() as Promise<AnimConfig>)
    .finally(bump);

  const atlasPromise = fetch(`${ASSET_BASE}/people.json`)
    .then((r) => r.json() as Promise<PeopleAtlasJson>)
    .finally(bump);

  const peopleImgPromise = loadImage(`${ASSET_BASE}/people.png`).finally(bump);

  const [
    anim,
    peopleAtlas,
    peopleImg,
    blade,
    hub,
    wall,
    shadowBlob,
    groundTile,
    pathTile,
    station,
    busStop,
    landmarkArch,
    landmarkTower,
    landmarkDome,
    landmarkBridge,
    dust,
    spark,
    glow,
    ringPop,
    speedline
  ] = await Promise.all([
    animPromise,
    atlasPromise,
    peopleImgPromise,
    rasterizeSvgTexture('door/blade.svg', 420, 64).finally(bump),
    rasterizeSvgTexture('door/hub.svg', 160, 160).finally(bump),
    rasterizeSvgTexture('door/wall.svg', 240, 112).finally(bump),
    rasterizeSvgTexture('door/shadow_blob.svg', 128, 64).finally(bump),
    rasterizeSvgTexture('world/ground_tile.svg', 256, 256, true).finally(bump),
    rasterizeSvgTexture('world/path_tile.svg', 256, 256, true).finally(bump),
    rasterizeSvgTexture('world/station_entrance.svg', 300, 200).finally(bump),
    rasterizeSvgTexture('world/bus_stop.svg', 300, 200).finally(bump),
    rasterizeSvgTexture('world/landmark_arch.svg', 256, 256).finally(bump),
    rasterizeSvgTexture('world/landmark_tower.svg', 256, 256).finally(bump),
    rasterizeSvgTexture('world/landmark_dome.svg', 256, 256).finally(bump),
    rasterizeSvgTexture('world/landmark_bridge.svg', 256, 256).finally(bump),
    rasterizeSvgTexture('fx/dust.svg', 96, 64).finally(bump),
    rasterizeSvgTexture('fx/spark.svg', 64, 64).finally(bump),
    rasterizeSvgTexture('fx/glow.svg', 128, 128).finally(bump),
    rasterizeSvgTexture('fx/ring_pop.svg', 64, 64).finally(bump),
    rasterizeSvgTexture('fx/speedline.svg', 128, 16).finally(bump)
  ]);

  const peopleTexture = new THREE.Texture(peopleImg);
  peopleTexture.colorSpace = THREE.SRGBColorSpace;
  peopleTexture.flipY = true;
  peopleTexture.minFilter = THREE.LinearFilter;
  peopleTexture.magFilter = THREE.LinearFilter;
  peopleTexture.needsUpdate = true;

  return {
    anim,
    peopleAtlas,
    peopleTexture,
    textures: {
      blade,
      hub,
      wall,
      shadowBlob,
      groundTile,
      pathTile,
      station,
      busStop,
      landmarkArch,
      landmarkTower,
      landmarkDome,
      landmarkBridge,
      dust,
      spark,
      glow,
      ringPop,
      speedline
    }
  };
}
