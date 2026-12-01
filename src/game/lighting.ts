import { BiomeType, BlockId, DimensionId, WeatherType } from './types';
import { getBlockDef } from './blocks';
import { World, WORLD_HEIGHT } from './worldGen';

export interface LightGrid {
  minX: number;
  minY: number;
  width: number;
  height: number;
  levels: Uint8Array;
}

export function getDaylightFactor(timeOfDay: number, dim: DimensionId = DimensionId.Overworld): number {
  if (dim === DimensionId.Nether) return 0.42;
  if (dim === DimensionId.End) return 0.56;
  const angle = timeOfDay * Math.PI * 2;
  const sunHeight = Math.sin(angle);
  const t = Math.max(0, Math.min(1, (sunHeight + 0.25) / 0.65));
  return 0.16 + t * 0.84;
}

export function isNightTime(timeOfDay: number): boolean {
  return timeOfDay > 0.53 && timeOfDay < 0.97;
}

export function computeLightGrid(
  world: World,
  dim: DimensionId,
  viewMinX: number,
  viewMaxX: number,
  viewMinY: number,
  viewMaxY: number,
  timeOfDay: number
): LightGrid {
  const pad = 10;
  const minX = viewMinX - pad;
  const maxX = viewMaxX + pad;
  const minY = Math.max(0, viewMinY - pad);
  const maxY = Math.min(WORLD_HEIGHT - 1, viewMaxY + pad);
  const width = maxX - minX + 1;
  const height = maxY - minY + 1;
  const levels = new Uint8Array(width * height);

  const skyMax = Math.round(getDaylightFactor(timeOfDay, dim) * 15);
  const queueX: number[] = [];
  const queueY: number[] = [];

  for (let gx = 0; gx < width; gx++) {
    const wx = minX + gx;
    let sky = skyMax;
    for (let wy = 0; wy <= maxY; wy++) {
      const b = world.getBlock(wx, wy, dim);
      const def = getBlockDef(b);
      if (wy >= minY) {
        let lv = sky;
        if (def.lightLevel > lv) lv = def.lightLevel;
        if (b === BlockId.Furnace || b === BlockId.BlastFurnace || b === BlockId.Smoker) {
          const f = world.furnaces[`${dim}:${wx},${wy}`];
          if (f && f.burnTime > 0) lv = Math.max(lv, 13);
        }
        levels[(wy - minY) * width + gx] = lv;
        if (lv >= 2) {
          queueX.push(gx);
          queueY.push(wy - minY);
        }
      }
      if (def.lightOpacity > 0) {
        sky = Math.max(0, sky - def.lightOpacity);
      }
    }
  }

  let head = 0;
  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ];
  while (head < queueX.length) {
    const cx = queueX[head];
    const cy = queueY[head];
    head++;
    const curLight = levels[cy * width + cx];
    if (curLight <= 1) continue;

    for (let d = 0; d < 4; d++) {
      const nx = cx + dirs[d][0];
      const ny = cy + dirs[d][1];
      if (nx < 0 || nx >= width || ny < 0 || ny >= height) continue;

      const nb = world.getBlock(minX + nx, minY + ny, dim);
      const ndef = getBlockDef(nb);
      const drop = ndef.solid && ndef.lightOpacity >= 15 ? 3 : Math.max(1, ndef.lightOpacity);
      const nextLight = curLight - drop;
      const nIdx = ny * width + nx;
      if (nextLight > levels[nIdx]) {
        levels[nIdx] = nextLight;
        if (nextLight > 1) {
          queueX.push(nx);
          queueY.push(ny);
        }
      }
    }
  }

  return { minX, minY, width, height, levels };
}

export function getLightAt(grid: LightGrid, wx: number, wy: number): number {
  const gx = wx - grid.minX;
  const gy = wy - grid.minY;
  if (gx < 0 || gx >= grid.width || gy < 0 || gy >= grid.height) return 15;
  return grid.levels[gy * grid.width + gx];
}

function lerpColor(c1: [number, number, number], c2: [number, number, number], t: number): string {
  const r = Math.round(c1[0] + (c2[0] - c1[0]) * t);
  const g = Math.round(c1[1] + (c2[1] - c1[1]) * t);
  const b = Math.round(c1[2] + (c2[2] - c1[2]) * t);
  return `rgb(${r},${g},${b})`;
}

export function drawSkyAndParallax(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  cameraX: number,
  cameraY: number,
  timeOfDay: number,
  dim: DimensionId = DimensionId.Overworld,
  weather: WeatherType = 'clear'
) {
  if (dim === DimensionId.Nether) {
    const grad = ctx.createLinearGradient(0, 0, 0, height);
    grad.addColorStop(0, '#1f0808');
    grad.addColorStop(0.55, '#3b0e0e');
    grad.addColorStop(1, '#611c0c');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Floating Nether ash/ember motes
    const t = Date.now() * 0.001;
    ctx.fillStyle = 'rgba(255, 145, 50, 0.35)';
    for (let i = 0; i < 36; i++) {
      const ex = (((i * 211 - cameraX * 0.12 + t * 18) % width) + width) % width;
      const ey = (((i * 157 - t * 26) % height) + height) % height;
      ctx.fillRect(Math.floor(ex), Math.floor(ey), 3, 3);
    }
    return;
  }

  if (dim === DimensionId.End) {
    const grad = ctx.createLinearGradient(0, 0, 0, height);
    grad.addColorStop(0, '#06040d');
    grad.addColorStop(0.6, '#100821');
    grad.addColorStop(1, '#1b0f33');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, width, height);

    // Void stars & purple nebulae blocks
    for (let i = 0; i < 80; i++) {
      const sx = (((i * 197 + 41 - cameraX * 0.03) % width) + width) % width;
      const sy = ((i * 313 + 19) % 577) / 577 * height;
      ctx.fillStyle = i % 3 === 0 ? 'rgba(192, 132, 252, 0.55)' : 'rgba(165, 243, 252, 0.45)';
      ctx.fillRect(Math.floor(sx), Math.floor(sy), i % 4 === 0 ? 3 : 2, i % 4 === 0 ? 3 : 2);
    }
    return;
  }

  // Overworld sky
  const angle = timeOfDay * Math.PI * 2;
  const sunYNorm = Math.sin(angle);
  const dayMix = Math.max(0, Math.min(1, (sunYNorm + 0.15) / 0.5));
  const twilightFactor = Math.max(0, 1 - Math.abs(sunYNorm) * 4.5);

  const nightTop: [number, number, number] = [10, 14, 30];
  const nightBot: [number, number, number] = [20, 28, 52];
  const dayTop: [number, number, number] = [78, 152, 240];
  const dayBot: [number, number, number] = [168, 214, 255];
  const duskBot: [number, number, number] = [238, 128, 72];

  const topCol = lerpColor(nightTop, dayTop, dayMix);
  let botCol = lerpColor(nightBot, dayBot, dayMix);
  if (twilightFactor > 0.05) {
    const r = Math.round((nightBot[0] * (1 - dayMix) + dayBot[0] * dayMix) * (1 - twilightFactor * 0.65) + duskBot[0] * twilightFactor * 0.65);
    const g = Math.round((nightBot[1] * (1 - dayMix) + dayBot[1] * dayMix) * (1 - twilightFactor * 0.65) + duskBot[1] * twilightFactor * 0.65);
    const b = Math.round((nightBot[2] * (1 - dayMix) + dayBot[2] * dayMix) * (1 - twilightFactor * 0.65) + duskBot[2] * twilightFactor * 0.65);
    botCol = `rgb(${r},${g},${b})`;
  }

  const grad = ctx.createLinearGradient(0, 0, 0, height);
  grad.addColorStop(0, topCol);
  grad.addColorStop(1, botCol);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  const starAlpha = Math.max(0, 1 - dayMix * 1.4);
  if (starAlpha > 0.02) {
    ctx.fillStyle = `rgba(255, 255, 240, ${starAlpha * 0.85})`;
    for (let i = 0; i < 65; i++) {
      const sx = ((i * 197 + 53) % 997) / 997 * width;
      const sy = ((i * 313 + 17) % 577) / 577 * height * 0.68;
      const sz = i % 5 === 0 ? 3 : 2;
      ctx.fillRect(Math.floor(sx), Math.floor(sy), sz, sz);
    }
  }

  const orbitCx = width * 0.5;
  const orbitCy = height * 0.82;
  const rx = width * 0.44;
  const ry = height * 0.68;

  const sunX = orbitCx - Math.cos(angle) * rx;
  const sunY = orbitCy - Math.sin(angle) * ry;
  if (sunY < height + 60) {
    ctx.fillStyle = 'rgba(255, 236, 130, 0.22)';
    ctx.fillRect(sunX - 28, sunY - 28, 56, 56);
    ctx.fillStyle = '#fff59d';
    ctx.fillRect(sunX - 18, sunY - 18, 36, 36);
  }

  const moonX = orbitCx + Math.cos(angle) * rx;
  const moonY = orbitCy + Math.sin(angle) * ry;
  if (moonY < height + 60) {
    ctx.fillStyle = 'rgba(210, 228, 255, 0.16)';
    ctx.fillRect(moonX - 24, moonY - 24, 48, 48);
    ctx.fillStyle = '#e8eef8';
    ctx.fillRect(moonX - 15, moonY - 15, 30, 30);
    ctx.fillStyle = '#c5d0e0';
    ctx.fillRect(moonX - 9, moonY - 7, 7, 7);
    ctx.fillRect(moonX + 3, moonY + 2, 6, 6);
  }

  ctx.fillStyle = dayMix > 0.35 ? `rgba(255,255,255,${0.38 + dayMix * 0.38})` : 'rgba(130,145,175,0.22)';
  for (let i = 0; i < 8; i++) {
    const base = i * 320 - cameraX * 0.08 + timeOfDay * 600;
    const cx = ((base % (width + 320)) + (width + 320)) % (width + 320) - 160;
    const cy = 42 + (i % 3) * 44;
    const cw = 84 + (i % 4) * 26;
    ctx.fillRect(Math.floor(cx), Math.floor(cy), cw, 16);
    ctx.fillRect(Math.floor(cx + 14), Math.floor(cy - 10), cw - 28, 10);
  }

  const mtDark = dayMix > 0.4 ? 'rgba(65, 96, 128, 0.45)' : 'rgba(22, 32, 54, 0.65)';
  ctx.fillStyle = mtDark;
  const step1 = 60;
  const offset1 = Math.floor(cameraX * 0.15);
  const horizonBase = height * 0.72 - (cameraY - 2400) * 0.04;
  for (let sx = -step1; sx < width + step1; sx += step1) {
    const worldIdx = Math.floor((sx + offset1) / step1);
    const subX = (sx + offset1) - worldIdx * step1;
    const peakH = 55 + Math.abs(Math.sin(worldIdx * 1.73)) * 85;
    const drawX = sx - subX;
    ctx.beginPath();
    ctx.moveTo(drawX, height);
    ctx.lineTo(drawX, horizonBase - peakH * 0.4);
    ctx.lineTo(drawX + step1 * 0.5, horizonBase - peakH);
    ctx.lineTo(drawX + step1, horizonBase - peakH * 0.35);
    ctx.lineTo(drawX + step1, height);
    ctx.closePath();
    ctx.fill();
  }

  const hillCol = dayMix > 0.4 ? 'rgba(54, 108, 68, 0.42)' : 'rgba(18, 36, 36, 0.68)';
  ctx.fillStyle = hillCol;
  const step2 = 48;
  const offset2 = Math.floor(cameraX * 0.3);
  for (let sx = -step2; sx < width + step2; sx += step2) {
    const worldIdx = Math.floor((sx + offset2) / step2);
    const subX = (sx + offset2) - worldIdx * step2;
    const h = 28 + Math.abs(Math.cos(worldIdx * 1.31)) * 42;
    const drawX = sx - subX;
    ctx.fillRect(Math.floor(drawX), Math.floor(horizonBase + 25 - h), step2 + 1, height);
  }

  if (weather !== 'clear') {
    const stormAlpha = weather === 'thunder' ? 0.34 : 0.18;
    ctx.fillStyle = `rgba(30, 41, 59, ${stormAlpha})`;
    ctx.fillRect(0, 0, width, height);
  }
}

export function drawWeatherOverlay(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  weather: WeatherType,
  timeSec: number,
  lightningFlash: number,
  biome: BiomeType
) {
  if (weather === 'clear' && lightningFlash <= 0) return;

  const isSnow =
    weather === 'snow' ||
    ((weather === 'rain' || weather === 'thunder') &&
      (biome === BiomeType.Snow || biome === BiomeType.Taiga));

  if (isSnow) {
    ctx.fillStyle = 'rgba(241, 245, 249, 0.8)';
    for (let i = 0; i < 85; i++) {
      const fx = (((i * 193 + timeSec * (24 + (i % 4) * 9) + Math.sin(timeSec * 1.6 + i) * 18) % width) + width) % width;
      const fy = (((i * 271 + timeSec * (78 + (i % 5) * 14)) % height) + height) % height;
      const sz = i % 3 === 0 ? 4 : 3;
      ctx.fillRect(Math.floor(fx), Math.floor(fy), sz, sz);
    }
  } else if (weather === 'rain' || weather === 'thunder') {
    ctx.strokeStyle = weather === 'thunder' ? 'rgba(147, 197, 253, 0.55)' : 'rgba(125, 211, 252, 0.42)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    const count = weather === 'thunder' ? 120 : 80;
    for (let i = 0; i < count; i++) {
      const rx = (((i * 157 - timeSec * 140) % width) + width) % width;
      const ry = (((i * 229 + timeSec * (540 + (i % 4) * 60)) % height) + height) % height;
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 4, ry + 14);
    }
    ctx.stroke();
  }

  if (lightningFlash > 0.01) {
    ctx.fillStyle = `rgba(248, 250, 252, ${Math.min(0.7, lightningFlash * 0.7)})`;
    ctx.fillRect(0, 0, width, height);
  }
}
