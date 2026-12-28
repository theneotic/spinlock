import './styles/main.css';
import { Vector3 } from 'three';
import { AudioManager } from './audio/AudioManager';
import {
  GOALS,
  SIDE_EXTRA_SPECS,
  UPGRADE_SPECS,
  WORLD_CONFIG,
  getBladeCount,
  getFlywheelCoastSec,
  getGearRatio,
  getLevelTarget,
  getMotorRpm,
  getSideExtraCost,
  getStationStats,
  getUpgradeCost
} from './config/balance';
import { CITIES } from './config/cities';
import { CrankController } from './game/CrankController';
import { CrowdSystem } from './game/CrowdSystem';
import { SceneWorld } from './game/SceneWorld';
import { loadSave, persistSave, resetSave } from './state/SaveManager';
import type { SaveData, SettingsState, SideExtraId, UpgradeId } from './types';
import { loadAllAssets } from './utils/assets';

function getCurrentLandmark(save: SaveData) {
  const city = CITIES[save.cityIndex % CITIES.length];
  const place = city.places[save.placeIndex % city.places.length];
  return place.landmark;
}

function getBoostMult(save: SaveData): number {
  return save.boostRemainingSec > 0 ? WORLD_CONFIG.boostMultiplier : 1;
}

function getSwipeBoostMult(save: SaveData): number {
  return 1 + save.sideExtras.swipe_boost * 0.12;
}

function getTripSpeedMult(save: SaveData): number {
  return 1 + save.sideExtras.trip_speed * 0.35;
}

function getLuckyFlingMult(save: SaveData): number {
  return 1 + save.sideExtras.lucky_fling * 0.5;
}

function getVipMult(save: SaveData): number {
  return 1 + save.sideExtras.vip_crowd * 0.25;
}

function computeOfflineEarnings(save: SaveData): { awaySec: number; rings: number } | null {
  if (save.upgrades.motor <= 0) return null;
  const rawAwaySec = Math.floor((Date.now() - save.lastSavedAt) / 1000);
  if (rawAwaySec < 15) return null;

  const awaySec = Math.min(WORLD_CONFIG.offlineCapSec, rawAwaySec);
  const motorRpm = getMotorRpm(save.upgrades.motor);
  const blades = getBladeCount(save.upgrades.blades);
  const station = getStationStats(save.upgrades.station);
  const busFactor = save.busStopUnlocked ? 1.55 : 1.0;

  const throughput = (motorRpm / 60) * blades * 1.35 * busFactor;
  const spawnRate = (station.groupSize / station.arrivalIntervalSec) * busFactor;
  const peoplePerSec = Math.min(throughput, spawnRate);
  const rings = Math.max(1, Math.floor(peoplePerSec * awaySec * station.ringsPerPerson * getVipMult(save)));
  return { awaySec, rings };
}

function syncGoalProgress(save: SaveData): void {
  const goal = GOALS[save.goalIndex];
  if (!goal) {
    save.goalProgress = 0;
    save.goalClaimable = false;
    return;
  }

  let progress = save.goalProgress;
  switch (goal.type) {
    case 'pass_people':
      progress = Math.min(goal.target, save.totalPeoplePassed);
      break;
    case 'buy_upgrade':
      if (goal.upgradeId) {
        progress = Math.min(goal.target, save.upgrades[goal.upgradeId]);
      }
      break;
    case 'earn_rings':
      progress = Math.min(goal.target, Math.floor(save.totalRingsEarned));
      break;
    case 'upgrade_level':
      if (goal.upgradeId) {
        progress = Math.min(goal.target, save.upgrades[goal.upgradeId]);
      }
      break;
    case 'fling_people':
      progress = Math.min(goal.target, save.totalFlung);
      break;
    case 'unlock_bus':
      progress = save.busStopUnlocked ? 1 : 0;
      break;
  }

  save.goalProgress = progress;
  if (progress >= goal.target) {
    save.goalClaimable = true;
  }
}

async function bootstrap(): Promise<void> {
  const canvas = document.getElementById('game-canvas') as HTMLCanvasElement | null;
  const dialLayer = document.getElementById('dial-layer');
  if (!canvas) {
    throw new Error('Missing #game-canvas element');
  }

  let save: SaveData = loadSave();
  const audio = new AudioManager();
  audio.setVolumes(save.settings.musicVolume, save.settings.sfxVolume);

  // Dynamically import HudController after CSS is ready
  const { HudController } = await import('./ui/HudController');

  let world: SceneWorld | null = null;
  let crank: CrankController | null = null;
  let crowd: CrowdSystem | null = null;
  let levelCompletePending = false;
  let reverseHintActive = false;
  let dirtySave = false;
  let hudDirty = true;

  const markHudDirty = () => {
    hudDirty = true;
  };

  const applyParamsToSystems = () => {
    if (world) {
      world.setBladeCount(getBladeCount(save.upgrades.blades));
      world.setBladeShape(save.upgrades.blades > 0);
      world.setHubUpgrades(save.upgrades.gear, save.upgrades.flywheel, save.upgrades.motor);
      world.setLevelView(
        save.level,
        getCurrentLandmark(save),
        save.busStopUnlocked,
        save.cityIndex * 7 + save.placeIndex
      );
      world.setBoostActive(save.boostRemainingSec > 0);
      world.setQuality(save.settings.quality);
    }
    if (crank) {
      crank.setParams({
        gearRatio: getGearRatio(save.upgrades.gear),
        flywheelCoastSec: getFlywheelCoastSec(save.upgrades.flywheel),
        motorRpm: getMotorRpm(save.upgrades.motor),
        bladeCount: getBladeCount(save.upgrades.blades),
        swipeBoostMult: getSwipeBoostMult(save),
        vibrationEnabled: save.settings.vibration
      });
    }
    if (crowd) {
      const station = getStationStats(save.upgrades.station);
      crowd.setParams({
        bladeCount: getBladeCount(save.upgrades.blades),
        ringsPerPerson: station.ringsPerPerson,
        groupSize: station.groupSize,
        arrivalIntervalSec: station.arrivalIntervalSec,
        busStopUnlocked: save.busStopUnlocked,
        tripSpeedMult: getTripSpeedMult(save),
        luckyFlingMult: getLuckyFlingMult(save),
        vipMult: getVipMult(save),
        boostMult: getBoostMult(save)
      });
      crowd.setScoopMode(save.upgrades.blades > 0);
      crowd.setSecondaryEntranceActive(save.level >= 2);
      crowd.setQuality(save.settings.quality);
    }
    audio.setVolumes(save.settings.musicVolume, save.settings.sfxVolume);
  };

  const hud = new HudController({
    onPlayTap: () => {
      audio.unlock();
      audio.play('tap', 1, 0.7);
    },
    onUpgrade: (id: UpgradeId) => {
      audio.unlock();
      const spec = UPGRADE_SPECS[id];
      const current = save.upgrades[id];
      if (current >= spec.maxLevel) return false;
      const cost = getUpgradeCost(id, current);
      if (save.rings < cost) return false;

      save.rings -= cost;
      save.upgrades[id] = current + 1;
      audio.play('upgrade', 1, 0.9);
      if (save.settings.vibration && navigator.vibrate) {
        try {
          navigator.vibrate(18);
        } catch {
          // Ignore
        }
      }
      hud.spawnRewardBurst(window.innerWidth * 0.5, window.innerHeight * 0.74, 14);
      syncGoalProgress(save);
      applyParamsToSystems();
      dirtySave = true;
      markHudDirty();
      return true;
    },
    onBuySideExtra: (id: SideExtraId) => {
      audio.unlock();
      const spec = SIDE_EXTRA_SPECS[id];
      const current = save.sideExtras[id];
      if (current >= spec.maxLevel) return false;
      const cost = getSideExtraCost(id, current);
      if (spec.currency === 'rings' && save.rings < cost) return false;
      if (spec.currency === 'cash' && save.cash < cost) return false;
      if (spec.currency === 'gems' && save.gems < cost) return false;

      if (spec.currency === 'rings') save.rings -= cost;
      if (spec.currency === 'cash') save.cash -= cost;
      if (spec.currency === 'gems') save.gems -= cost;

      save.sideExtras[id] = current + 1;
      audio.play('upgrade', 1.1, 0.85);
      hud.spawnRewardBurst(window.innerWidth * 0.5, window.innerHeight * 0.5, 12);
      applyParamsToSystems();
      dirtySave = true;
      markHudDirty();
      return true;
    },
    onCollectGoal: () => {
      audio.unlock();
      const goal = GOALS[save.goalIndex];
      if (!goal || !save.goalClaimable) return;
      if (goal.rewardType === 'cash') {
        save.cash += goal.rewardAmount;
      } else {
        save.gems += goal.rewardAmount;
      }
      audio.play('coin_big', 1.05, 0.9);
      hud.spawnRewardBurst(window.innerWidth * 0.5, 110, 18);
      hud.showToast(`+${goal.rewardAmount} ${goal.rewardType}!`, 1600);

      save.goalClaimable = false;
      save.goalIndex = Math.min(GOALS.length, save.goalIndex + 1);
      save.goalProgress = 0;
      syncGoalProgress(save);
      dirtySave = true;
      markHudDirty();
    },
    onActivateBoost: () => {
      audio.unlock();
      save.boostRemainingSec = WORLD_CONFIG.boostDurationSec;
      audio.play('level_up', 1.15, 0.7);
      hud.spawnRewardBurst(window.innerWidth * 0.5, window.innerHeight * 0.72, 16);
      hud.showToast('x2 Ring Income active for 5 min!', 2000);
      applyParamsToSystems();
      dirtySave = true;
      markHudDirty();
    },
    onUnlockBusStop: () => {
      audio.unlock();
      if (save.busStopUnlocked) return false;
      if (save.cash < WORLD_CONFIG.busStopCostCash) return false;
      save.cash -= WORLD_CONFIG.busStopCostCash;
      save.busStopUnlocked = true;
      audio.play('level_up', 1.05, 0.9);
      hud.spawnRewardBurst(window.innerWidth * 0.72, window.innerHeight * 0.62, 18);
      hud.showToast('Bus Stop unlocked!', 1800);
      syncGoalProgress(save);
      applyParamsToSystems();
      dirtySave = true;
      markHudDirty();
      return true;
    },
    onNextLevel: () => {
      audio.unlock();
      save.level += 1;
      save.levelRingsEarned = 0;
      save.levelPeoplePassed = 0;
      save.cash += WORLD_CONFIG.levelCompleteCashReward;

      const city = CITIES[save.cityIndex % CITIES.length];
      if (save.placeIndex + 1 < city.places.length) {
        save.placeIndex += 1;
      } else {
        save.placeIndex = 0;
        save.cityIndex = (save.cityIndex + 1) % CITIES.length;
      }

      levelCompletePending = false;
      hud.setFinishReady(false, WORLD_CONFIG.levelCompleteCashReward);
      audio.play('upgrade', 1.0, 0.9);
      hud.spawnRewardBurst(window.innerWidth * 0.5, window.innerHeight * 0.45, 22);
      const nextCity = CITIES[save.cityIndex % CITIES.length];
      const nextPlace = nextCity.places[save.placeIndex % nextCity.places.length];
      hud.showPlaceTransition(nextPlace.name, `${nextCity.name} rush hour`);
      world?.resetPan();
      applyParamsToSystems();
      persistSave(save);
      markHudDirty();
    },
    onSelectCity: (cityIndex: number) => {
      audio.unlock();
      save.cityIndex = ((cityIndex % CITIES.length) + CITIES.length) % CITIES.length;
      save.placeIndex = 0;
      audio.play('tap', 1.05, 0.8);
      applyParamsToSystems();
      dirtySave = true;
      markHudDirty();
      hud.showToast(`Moved to ${CITIES[save.cityIndex].name}!`, 1600);
    },
    onSettingsChange: (patch: Partial<SettingsState>) => {
      audio.unlock();
      save.settings = { ...save.settings, ...patch };
      applyParamsToSystems();
      dirtySave = true;
      markHudDirty();
    },
    onResetSave: () => {
      audio.unlock();
      save = resetSave();
      levelCompletePending = false;
      reverseHintActive = false;
      hud.setFinishReady(false, WORLD_CONFIG.levelCompleteCashReward);
      balloonCooldownSec = 25;
      balloonRemainingSec = 0;
      balloonRingsReward = 0;
      hud.setBalloonOffer(null);
      world?.resetPan();
      crowd?.clear();
      crank?.reset();
      applyParamsToSystems();
      hud.closeModal();
      hud.setCrankHint('turn');
      hud.showToast('Progress reset', 1600);
      markHudDirty();
    },
    onClaimOffline: (rings: number) => {
      audio.unlock();
      save.rings += rings;
      save.totalRingsEarned += rings;
      save.levelRingsEarned += rings;
      audio.play('coin_big', 1.0, 0.95);
      hud.spawnRewardBurst(window.innerWidth * 0.5, window.innerHeight * 0.45, 18);
      syncGoalProgress(save);
      dirtySave = true;
      markHudDirty();
    },
    onClaimBalloon: (rings: number) => {
      audio.unlock();
      const amount = Math.max(1, Math.round(rings));
      save.rings += amount;
      save.totalRingsEarned += amount;
      save.levelRingsEarned += amount;
      balloonRemainingSec = 0;
      balloonRingsReward = 0;
      balloonCooldownSec = 45;
      hud.setBalloonOffer(null);
      audio.play('coin_big', 1.12, 0.95);
      hud.spawnRewardBurst(window.innerWidth * 0.25, window.innerHeight * 0.42, 22);
      hud.showToast(`+${amount.toLocaleString()} rings!`, 1800);
      syncGoalProgress(save);
      dirtySave = true;
      markHudDirty();
    }
  });

  hud.setLoadingProgress(0.05);
  const assets = await loadAllAssets((pct) => {
    hud.setLoadingProgress(0.05 + pct * 0.9);
  });

  world = new SceneWorld({
    canvas,
    assets,
    quality: save.settings.quality
  });

  crank = new CrankController(
    canvas,
    dialLayer,
    {
      gearRatio: getGearRatio(save.upgrades.gear),
      flywheelCoastSec: getFlywheelCoastSec(save.upgrades.flywheel),
      motorRpm: getMotorRpm(save.upgrades.motor),
      bladeCount: getBladeCount(save.upgrades.blades),
      swipeBoostMult: getSwipeBoostMult(save),
      vibrationEnabled: save.settings.vibration,
      dialRadiusPx: assets.anim.door.dial_radius_px,
      dialFadeMs: assets.anim.door.dial_fade_ms,
      vibrateQuarterMs: assets.anim.door.vibrate_each_quarter_turn_ms
    },
    {
      getHubScreenPos: () => world!.getDoorHubScreenPos(),
      onFirstInteract: () => {
        audio.unlock();
        if (!save.tutorialDone) {
          save.tutorialDone = true;
          dirtySave = true;
        }
        if (!reverseHintActive) {
          hud.setCrankHint('none');
        }
      },
      onQuarterTurn: (_dir, speedRadPerSec) => {
        const fast = Math.abs(speedRadPerSec) > WORLD_CONFIG.flingAngularSpeed;
        audio.play(fast ? 'tick' : 'tick_soft', 0.95 + Math.min(0.4, Math.abs(speedRadPerSec) * 0.05), fast ? 0.55 : 0.32);
      },
      onPinchZoom: (delta) => {
        if (!world) return;
        world.setZoomOffset(world.getZoomOffset() + delta);
      },
      onPanDrag: (dxPx, dyPx) => {
        if (!world) return;
        const viewH = Math.max(1, window.innerHeight);
        const worldPerPx = (world.camera.top - world.camera.bottom) / viewH;
        const yaw = (13 * Math.PI) / 180;
        const cosY = Math.cos(yaw);
        const sinY = Math.sin(yaw);
        const rightX = -dxPx * worldPerPx;
        const backZ = (-dyPx * worldPerPx) / Math.sin((50 * Math.PI) / 180);
        const cur = world.getPanOffset();
        world.setPanOffset(
          cur.x + rightX * cosY + backZ * sinY,
          cur.z - rightX * sinY + backZ * cosY
        );
      },
      onReverseCheck: (singleDirectionSec) => {
        if (!save.reverseHintShown && singleDirectionSec > 18) {
          save.reverseHintShown = true;
          reverseHintActive = true;
          hud.setCrankHint('reverse');
          dirtySave = true;
          window.setTimeout(() => {
            reverseHintActive = false;
            hud.setCrankHint('none');
          }, 5000);
        }
      }
    }
  );

  const initialStation = getStationStats(save.upgrades.station);
  crowd = new CrowdSystem(world.scene, assets, {
    bladeCount: getBladeCount(save.upgrades.blades),
    ringsPerPerson: initialStation.ringsPerPerson,
    groupSize: initialStation.groupSize,
    arrivalIntervalSec: initialStation.arrivalIntervalSec,
    busStopUnlocked: save.busStopUnlocked,
    tripSpeedMult: getTripSpeedMult(save),
    luckyFlingMult: getLuckyFlingMult(save),
    vipMult: getVipMult(save),
    boostMult: getBoostMult(save)
  }, {
    worldToScreen: (v) => world!.worldToScreen(v),
    onPersonPassed: (count, ringsEarned, flung, screenX, screenY) => {
      save.rings += ringsEarned;
      save.totalRingsEarned += ringsEarned;
      save.levelRingsEarned += ringsEarned;
      save.totalPeoplePassed += count;
      save.levelPeoplePassed += count;
      if (flung) {
        save.totalFlung += count;
      }

      hud.spawnRingPopup(screenX, screenY, ringsEarned, flung);
      audio.play(flung ? 'coin_big' : 'coin', flung ? 1.12 : 0.96 + Math.random() * 0.14, flung ? 0.65 : 0.42);
      syncGoalProgress(save);
      dirtySave = true;
      markHudDirty();

      const target = getLevelTarget(save.level);
      if (!levelCompletePending && save.levelRingsEarned >= target) {
        levelCompletePending = true;
        audio.play('level_up', 1, 0.95);
        hud.setFinishReady(true, WORLD_CONFIG.levelCompleteCashReward);
      }
    },
    onFling: () => {
      audio.play('fling', 0.92 + Math.random() * 0.25, 0.52);
    },
    onLand: () => {
      audio.play('land', 0.9 + Math.random() * 0.2, 0.3);
    }
  });

  syncGoalProgress(save);
  applyParamsToSystems();
  if (save.levelRingsEarned >= getLevelTarget(save.level)) {
    levelCompletePending = true;
    hud.setFinishReady(true, WORLD_CONFIG.levelCompleteCashReward);
  }
  hud.update(save);
  hud.setCrankHint(save.tutorialDone ? 'none' : 'turn');
  hud.setLoadingProgress(1);

  // Brief graceful reveal of the game world
  window.setTimeout(() => {
    hud.hideLoadingScreen();
    const offline = computeOfflineEarnings(save);
    if (offline) {
      hud.showOfflineEarningsModal(offline.awaySec, offline.rings);
    }
  }, 280);

  const handleResize = () => {
    if (!world) return;
    world.resize(window.innerWidth, window.innerHeight);
  };
  window.addEventListener('resize', handleResize);

  const flushSave = () => {
    if (dirtySave || save.totalPeoplePassed > 0) {
      persistSave(save);
      dirtySave = false;
    }
  };
  window.addEventListener('pagehide', flushSave);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) flushSave();
  });

  // Unlock audio on any first interaction (including tapping buttons)
  const unlockOnce = () => audio.unlock();
  window.addEventListener('pointerdown', unlockOnce, { passive: true, once: true });

  // Direct 3D tap detection on Station & Bus Stop
  let tapPointerId: number | null = null;
  let tapDownX = 0;
  let tapDownY = 0;

  const onCanvasPointerDown = (e: PointerEvent) => {
    if (tapPointerId !== null) return;
    tapPointerId = e.pointerId;
    tapDownX = e.clientX;
    tapDownY = e.clientY;
  };

  const onCanvasPointerUp = (e: PointerEvent) => {
    if (e.pointerId !== tapPointerId) return;
    tapPointerId = null;
    if (!world) return;
    if (Math.hypot(e.clientX - tapDownX, e.clientY - tapDownY) >= 10) return;

    const hit = world.screenToWorldOnGround(e.clientX, e.clientY);
    if (!hit) return;

    const distStation = Math.hypot(hit.x, hit.z - WORLD_CONFIG.stationZ);
    if (distStation <= 2.2) {
      audio.unlock();
      audio.play('tap', 1, 0.7);
      hud.openUpgradeModal('station');
      return;
    }

    if (save.level >= 2 && !save.busStopUnlocked) {
      const distBus = Math.hypot(hit.x - WORLD_CONFIG.busStopX, hit.z - WORLD_CONFIG.busStopZ);
      if (distBus <= 2.1) {
        audio.unlock();
        audio.play('tap', 1, 0.7);
        hud.openBusStopModal();
      }
    }
  };

  const onCanvasPointerCancel = (e: PointerEvent) => {
    if (e.pointerId === tapPointerId) tapPointerId = null;
  };

  canvas.addEventListener('pointerdown', onCanvasPointerDown);
  canvas.addEventListener('pointerup', onCanvasPointerUp);
  canvas.addEventListener('pointercancel', onCanvasPointerCancel);

  const stationBadgeAnchor = new Vector3(1.85, 0.9, WORLD_CONFIG.stationZ - 0.6);
  const busBadgeAnchor = new Vector3(WORLD_CONFIG.busStopX, 1.35, WORLD_CONFIG.busStopZ);

  // Main animation loop respecting 30/60 FPS preference
  let rafId = 0;
  let lastFrameMs = performance.now();
  let lastRenderMs = lastFrameMs;
  let autosaveTimer = 0;
  let hudTickTimer = 0;
  let lastDialRadiusPx = 0;
  let balloonCooldownSec = 18;
  let balloonRemainingSec = 0;
  let balloonRingsReward = 0;
  let lastBalloonShownSec = -1;

  const loop = (nowMs: number) => {
    rafId = window.requestAnimationFrame(loop);

    const minFrameMs = save.settings.fps === 30 ? 33.0 : 14.5;
    if (nowMs - lastRenderMs < minFrameMs) {
      return;
    }

    const dt = Math.min(0.05, Math.max(0.001, (nowMs - lastFrameMs) / 1000));
    lastFrameMs = nowMs;
    lastRenderMs = nowMs;

    // Boost timer countdown
    if (save.boostRemainingSec > 0) {
      const prevSec = Math.ceil(save.boostRemainingSec);
      save.boostRemainingSec = Math.max(0, save.boostRemainingSec - dt);
      const nextSec = Math.ceil(save.boostRemainingSec);
      if (nextSec !== prevSec) {
        markHudDirty();
        if (nextSec === 0) {
          applyParamsToSystems();
          hud.showToast('x2 boost ended', 1500);
        }
      }
    }

    // Periodic Hot Air Balloon bonus ring offer (matches reference recording)
    if (balloonRemainingSec > 0) {
      balloonRemainingSec = Math.max(0, balloonRemainingSec - dt);
      const secLeft = Math.ceil(balloonRemainingSec);
      if (secLeft !== lastBalloonShownSec) {
        lastBalloonShownSec = secLeft;
        hud.setBalloonOffer(secLeft > 0 ? { rings: balloonRingsReward, secondsLeft: secLeft } : null);
      }
      if (balloonRemainingSec <= 0) {
        balloonCooldownSec = 45;
        balloonRingsReward = 0;
        lastBalloonShownSec = -1;
      }
    } else if (save.totalPeoplePassed >= 3) {
      balloonCooldownSec -= dt;
      if (balloonCooldownSec <= 0) {
        balloonRingsReward = Math.max(150, Math.round(getLevelTarget(save.level) * 0.25));
        balloonRemainingSec = 30;
        lastBalloonShownSec = 30;
        hud.setBalloonOffer({ rings: balloonRingsReward, secondsLeft: 30 });
      }
    }

    if (crank && world && crowd) {
      crank.setCrowdLoad(crowd.getCarriedCount(), WORLD_CONFIG.doorRadius * 0.62);
      crank.update(dt);
      const angle = crank.getAngle();
      const speed = crank.getAngularVelocity();
      world.setDoorAngle(angle);
      world.setSpinSpeed(speed);
      crowd.update(dt, angle, speed);
      audio.updateLoops(speed, save.upgrades.motor > 0 && !crank.isDragging());
      world.render(dt);

      // Keep the thin charcoal crank dial locked tightly to the door rim at any zoom
      const targetDialR = Math.round(world.getDoorScreenRadiusPx());
      if (Math.abs(targetDialR - lastDialRadiusPx) > 1.5) {
        lastDialRadiusPx = targetDialR;
        crank.setParams({ dialRadiusPx: targetDialR });
      }

      const stPos = world.worldToScreen(stationBadgeAnchor);
      const busPos = world.worldToScreen(busBadgeAnchor);
      const stLv = save.upgrades.station;
      const stAffordable =
        stLv < UPGRADE_SPECS.station.maxLevel && save.rings >= getUpgradeCost('station', stLv);
      const busShow = save.level >= 2 && !save.busStopUnlocked;
      const busAffordable = save.cash >= WORLD_CONFIG.busStopCostCash;
      hud.setWorldBadges(
        { x: stPos.x, y: stPos.y, show: stAffordable, affordable: stAffordable },
        { x: busPos.x, y: busPos.y, show: busShow, affordable: busAffordable }
      );
    }

    hudTickTimer += dt;
    if (hudDirty && hudTickTimer >= 0.08) {
      hud.update(save);
      hudDirty = false;
      hudTickTimer = 0;
    }

    autosaveTimer += dt;
    if (autosaveTimer >= 5) {
      flushSave();
      autosaveTimer = 0;
    }
  };

  rafId = window.requestAnimationFrame(loop);

  // Clean up on Vite HMR
  if (import.meta.hot) {
    import.meta.hot.dispose(() => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('pagehide', flushSave);
      canvas.removeEventListener('pointerdown', onCanvasPointerDown);
      canvas.removeEventListener('pointerup', onCanvasPointerUp);
      canvas.removeEventListener('pointercancel', onCanvasPointerCancel);
      flushSave();
      crank?.dispose();
      crowd?.dispose();
      world?.dispose();
      hud.dispose();
    });
  }
}

bootstrap().catch((err) => {
  console.error('Spinlock failed to start:', err);
  const el = document.getElementById('loading-screen');
  if (el) {
    el.innerHTML = `<div style="padding:24px;color:#F1D999;font-family:system-ui;text-align:center;">
      <h2 style="margin-bottom:8px;">Spinlock</h2>
      <p style="color:#D9CFBB;font-size:14px;">Failed to load game assets: ${String(err)}</p>
    </div>`;
  }
});
