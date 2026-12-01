import { BiomeType, BlockId, BrewingState, ChestState, DimensionId, EndCrystalEntity, FurnaceState, MobType } from './types';
import { fbm1D, fbm2D, hash1D, hash2D, stretchNoise } from './noise';
import { applyNetherStructures, applyOverworldStructures, getStructureEntityHintsInChunk, StructureContext, StructureEntityHint } from './structures';

export const CHUNK_SIZE = 16;
export const WORLD_HEIGHT = 192; // 12 vertical 16x16 chunks (cy = 0..11)
export const CHUNK_ROWS = WORLD_HEIGHT / CHUNK_SIZE;
export const SEA_LEVEL = 84;
export const NETHER_LAVA_LEVEL = 148;
export const END_ISLAND_Y = 96;

export const STRONGHOLD_X_CENTERS = [-220, 220, -680, 680, -1140, 1140];
export const END_PILLAR_XS = [-46, -28, -14, 14, 28, 46];

export type TreeKind = 'oak' | 'birch' | 'spruce' | 'jungle' | 'acacia' | 'dark_oak' | 'cherry';

export interface RelativeBlock {
  dx: number;
  dy: number;
  id: BlockId;
}

export function getTreeKindForSapling(sapling: BlockId): TreeKind | null {
  switch (sapling) {
    case BlockId.OakSapling:
      return 'oak';
    case BlockId.BirchSapling:
      return 'birch';
    case BlockId.SpruceSapling:
      return 'spruce';
    case BlockId.JungleSapling:
      return 'jungle';
    case BlockId.AcaciaSapling:
      return 'acacia';
    case BlockId.DarkOakSapling:
      return 'dark_oak';
    case BlockId.CherrySapling:
      return 'cherry';
    default:
      return null;
  }
}

export function getSaplingForLeaves(leaves: BlockId): BlockId | null {
  switch (leaves) {
    case BlockId.Leaves:
      return BlockId.OakSapling;
    case BlockId.BirchLeaves:
      return BlockId.BirchSapling;
    case BlockId.SpruceLeaves:
      return BlockId.SpruceSapling;
    case BlockId.JungleLeaves:
      return BlockId.JungleSapling;
    case BlockId.AcaciaLeaves:
      return BlockId.AcaciaSapling;
    case BlockId.DarkOakLeaves:
      return BlockId.DarkOakSapling;
    case BlockId.CherryLeaves:
      return BlockId.CherrySapling;
    default:
      return null;
  }
}

// Deterministic pattern for all 6 Minecraft tree types (dy <= 0 relative to base block above ground)
export function buildTreePattern(kind: TreeKind, seedVal: number): RelativeBlock[] {
  const blocks: RelativeBlock[] = [];
  const r = Math.abs(seedVal);

  if (kind === 'oak') {
    const h = 4 + (Math.floor(r * 10) % 3);
    for (let y = 0; y < h; y++) blocks.push({ dx: 0, dy: -y, id: BlockId.OakWood });
    const top = -(h - 1);
    for (let dy = -2; dy <= 0; dy++) {
      const rad = dy === -2 ? 1 : 2;
      for (let dx = -rad; dx <= rad; dx++) {
        if (dx === 0 && dy >= 0) continue;
        if (Math.abs(dx) === 2 && dy === 0 && (Math.floor((r + dx) * 17) % 3 === 0)) continue;
        blocks.push({ dx, dy: top + dy, id: BlockId.Leaves });
      }
    }
    blocks.push({ dx: 0, dy: top - 2, id: BlockId.Leaves });
  } else if (kind === 'birch') {
    const h = 5 + (Math.floor(r * 13) % 3);
    for (let y = 0; y < h; y++) blocks.push({ dx: 0, dy: -y, id: BlockId.BirchWood });
    const top = -(h - 1);
    for (let dy = -2; dy <= 0; dy++) {
      const rad = dy === -2 ? 1 : 2;
      for (let dx = -rad; dx <= rad; dx++) {
        if (dx === 0 && dy >= 0) continue;
        if (Math.abs(dx) === 2 && dy === -1 && (Math.floor(r * 19) % 2 === 0)) continue;
        blocks.push({ dx, dy: top + dy, id: BlockId.BirchLeaves });
      }
    }
  } else if (kind === 'spruce') {
    const h = 6 + (Math.floor(r * 11) % 4);
    for (let y = 0; y < h; y++) blocks.push({ dx: 0, dy: -y, id: BlockId.SpruceWood });
    const top = -h;
    blocks.push({ dx: 0, dy: top, id: BlockId.SpruceLeaves });
    blocks.push({ dx: 0, dy: top + 1, id: BlockId.SpruceLeaves });
    blocks.push({ dx: -1, dy: top + 1, id: BlockId.SpruceLeaves });
    blocks.push({ dx: 1, dy: top + 1, id: BlockId.SpruceLeaves });
    for (let dy = 2; dy <= h - 2; dy++) {
      const rad = dy % 2 === 0 ? 2 : 1;
      for (let dx = -rad; dx <= rad; dx++) {
        if (dx === 0) continue;
        blocks.push({ dx, dy: top + dy, id: BlockId.SpruceLeaves });
      }
    }
  } else if (kind === 'jungle') {
    const h = 7 + (Math.floor(r * 17) % 4);
    for (let y = 0; y < h; y++) blocks.push({ dx: 0, dy: -y, id: BlockId.JungleWood });
    const top = -(h - 1);
    for (let dy = -2; dy <= 0; dy++) {
      const rad = dy === -2 ? 2 : 3;
      for (let dx = -rad; dx <= rad; dx++) {
        if (dx === 0 && dy >= 0) continue;
        if (Math.abs(dx) === 3 && dy === 0 && (Math.abs(dx + Math.floor(r * 7)) % 2 === 0)) continue;
        blocks.push({ dx, dy: top + dy, id: BlockId.JungleLeaves });
      }
    }
    // Hanging vines
    for (const vx of [-2, 2]) {
      const vineLen = 2 + (Math.floor((r + Math.abs(vx)) * 9) % 3);
      for (let vy = 1; vy <= vineLen; vy++) {
        blocks.push({ dx: vx, dy: top + vy, id: BlockId.Vines });
      }
    }
  } else if (kind === 'acacia') {
    const h = 5 + (Math.floor(r * 13) % 2);
    const lean = r > 0.5 ? 1 : -1;
    for (let y = 0; y < h - 2; y++) blocks.push({ dx: 0, dy: -y, id: BlockId.AcaciaWood });
    blocks.push({ dx: lean, dy: -(h - 2), id: BlockId.AcaciaWood });
    blocks.push({ dx: lean * 2, dy: -(h - 1), id: BlockId.AcaciaWood });
    const cx = lean * 2;
    const cy = -(h - 1);
    for (let dx = -3; dx <= 3; dx++) {
      blocks.push({ dx: cx + dx, dy: cy - 1, id: BlockId.AcaciaLeaves });
    }
    for (let dx = -2; dx <= 2; dx++) {
      blocks.push({ dx: cx + dx, dy: cy - 2, id: BlockId.AcaciaLeaves });
    }
  } else if (kind === 'dark_oak') {
    const h = 5 + (Math.floor(r * 11) % 3);
    for (let y = 0; y < h; y++) {
      blocks.push({ dx: 0, dy: -y, id: BlockId.DarkOakWood });
      blocks.push({ dx: 1, dy: -y, id: BlockId.DarkOakWood });
    }
    const top = -(h - 1);
    for (let dy = -2; dy <= 0; dy++) {
      const minX = dy === -2 ? -1 : -2;
      const maxX = dy === -2 ? 2 : 3;
      for (let dx = minX; dx <= maxX; dx++) {
        if ((dx === 0 || dx === 1) && dy >= 0) continue;
        blocks.push({ dx, dy: top + dy, id: BlockId.DarkOakLeaves });
      }
    }
  } else if (kind === 'cherry') {
    const h = 5 + (Math.floor(r * 13) % 2);
    const lean = r > 0.5 ? 1 : -1;
    for (let y = 0; y < h - 1; y++) blocks.push({ dx: 0, dy: -y, id: BlockId.CherryWood });
    blocks.push({ dx: lean, dy: -(h - 1), id: BlockId.CherryWood });
    const cx = lean;
    const cy = -(h - 1);
    for (let dx = -3; dx <= 3; dx++) {
      blocks.push({ dx: cx + dx, dy: cy - 1, id: BlockId.CherryLeaves });
      if (Math.abs(dx) <= 2) blocks.push({ dx: cx + dx, dy: cy - 2, id: BlockId.CherryLeaves });
    }
    blocks.push({ dx: cx - 2, dy: cy, id: BlockId.CherryLeaves });
    blocks.push({ dx: cx + 2, dy: cy, id: BlockId.CherryLeaves });
  }

  return blocks;
}

export class World {
  public seed: number;
  private chunks = new Map<string, Uint8Array>();
  public modifiedChunks: Record<string, Record<string, number>> = {};
  public furnaces: Record<string, FurnaceState> = {};
  public chests: Record<string, ChestState> = {};
  public brewingStands: Record<string, BrewingState> = {};
  public saplings: Record<string, number> = {};
  public crops: Record<string, number> = {};
  public spawners: Record<string, MobType> = {};

  constructor(
    seed: number,
    modifiedChunks: Record<string, Record<string, number>> = {},
    furnaces: Record<string, FurnaceState> = {},
    chests: Record<string, ChestState> = {},
    saplings: Record<string, number> = {},
    brewingStands: Record<string, BrewingState> = {},
    crops: Record<string, number> = {},
    spawners: Record<string, MobType> = {}
  ) {
    this.seed = seed;
    this.modifiedChunks = modifiedChunks;
    this.furnaces = furnaces;
    this.chests = chests;
    this.saplings = saplings;
    this.brewingStands = brewingStands;
    this.crops = crops;
    this.spawners = spawners;
  }

  private getStructureContext(): StructureContext {
    return {
      seed: this.seed,
      chests: this.chests,
      crops: this.crops,
      spawners: this.spawners,
      getBiomeAt: (wx, dim) => this.getBiomeAt(wx, dim),
      getSurfaceHeight: (wx, dim) => this.getSurfaceHeight(wx, dim),
    };
  }

  public getStructureEntitiesInChunk(cx: number, dim: DimensionId): StructureEntityHint[] {
    return getStructureEntityHintsInChunk(cx, dim, this.getStructureContext());
  }

  public static chunkKey(dim: DimensionId, cx: number, cy: number): string {
    return `${dim}:${cx},${cy}`;
  }

  public getLoadedChunkCount(): number {
    return this.chunks.size;
  }

  public updateActiveChunks(dim: DimensionId, centerX: number, centerY: number, radX = 6, radY = 4) {
    const ccx = Math.floor(centerX / CHUNK_SIZE);
    const ccy = Math.max(0, Math.min(CHUNK_ROWS - 1, Math.floor(centerY / CHUNK_SIZE)));

    for (let cx = ccx - radX; cx <= ccx + radX; cx++) {
      for (let cy = Math.max(0, ccy - radY); cy <= Math.min(CHUNK_ROWS - 1, ccy + radY); cy++) {
        this.getChunk(dim, cx, cy);
      }
    }

    const unloadX = radX + 4;
    const unloadY = radY + 3;
    for (const key of this.chunks.keys()) {
      const colon = key.indexOf(':');
      const kDim = key.slice(0, colon);
      if (kDim !== dim) {
        this.chunks.delete(key);
        continue;
      }
      const [cxStr, cyStr] = key.slice(colon + 1).split(',');
      const cx = Number(cxStr);
      const cy = Number(cyStr);
      if (Math.abs(cx - ccx) > unloadX || Math.abs(cy - ccy) > unloadY) {
        this.chunks.delete(key);
      }
    }
  }

  public getBiomeAt(wx: number, dim: DimensionId = DimensionId.Overworld): BiomeType {
    if (dim === DimensionId.End) {
      return Math.abs(wx) <= 70 ? BiomeType.TheEnd : BiomeType.EndHighlands;
    }
    if (dim === DimensionId.Nether) {
      const n = stretchNoise(fbm1D(wx * 0.009 + 71, this.seed + 503, 3), 2.1);
      if (n < 0.22) return BiomeType.SoulSandValley;
      if (n < 0.42) return BiomeType.CrimsonForest;
      if (n < 0.62) return BiomeType.NetherWastes;
      if (n < 0.80) return BiomeType.WarpedForest;
      return BiomeType.BasaltDeltas;
    }

    if (Math.abs(wx) < 22) {
      return wx >= 0 ? BiomeType.Forest : BiomeType.Plains;
    }

    const temp = stretchNoise(fbm1D(wx * 0.0045 + 100, this.seed + 11, 3), 2.3);
    const moisture = stretchNoise(fbm1D(wx * 0.0045 + 500, this.seed + 29, 3), 2.3);
    const continental = stretchNoise(fbm1D(wx * 0.0036 - 300, this.seed + 47, 3), 2.4);
    const weirdness = stretchNoise(fbm1D(wx * 0.0052 - 777, this.seed + 97, 2), 2.2);

    if (continental < 0.25) {
      return weirdness > 0.80 ? BiomeType.MushroomFields : BiomeType.Ocean;
    }
    if (continental > 0.76) return BiomeType.Mountains;
    if (temp < 0.24) return BiomeType.Snow;
    if (temp < 0.37) return BiomeType.Taiga;
    if (temp > 0.74 && moisture < 0.36) return BiomeType.Desert;
    if (temp > 0.63 && moisture < 0.50) return BiomeType.Savanna;
    if (temp > 0.58 && moisture >= 0.60) return BiomeType.Jungle;
    if (temp >= 0.40 && temp <= 0.58 && weirdness > 0.72) return BiomeType.CherryGrove;
    if (moisture > 0.72 && temp >= 0.40) return BiomeType.Swamp;
    if (moisture > 0.64) return BiomeType.DarkForest;
    if (moisture > 0.51) return BiomeType.BirchForest;
    if (moisture > 0.38) return BiomeType.Forest;
    return BiomeType.Plains;
  }

  public getSurfaceHeight(wx: number, dim: DimensionId = DimensionId.Overworld): number {
    if (dim === DimensionId.End) {
      if (Math.abs(wx) <= 64) {
        const edge = Math.max(0, Math.abs(wx) - 48) / 16;
        return Math.round(END_ISLAND_Y + edge * edge * 5);
      }
      const islandNoise = stretchNoise(fbm1D(wx * 0.04, this.seed + 911, 2), 2.0);
      if (Math.abs(wx) >= 112 && islandNoise > 0.44) {
        return Math.round(END_ISLAND_Y - 6 + (islandNoise - 0.5) * 16);
      }
      return WORLD_HEIGHT;
    }

    if (dim === DimensionId.Nether) {
      const n = stretchNoise(fbm1D(wx * 0.024, this.seed + 607, 3), 1.9);
      return Math.round(126 + (n - 0.5) * 42);
    }

    const biome = this.getBiomeAt(wx, DimensionId.Overworld);
    const baseNoise = stretchNoise(fbm1D(wx * 0.015, this.seed + 7, 4), 2.2);
    const detailNoise = stretchNoise(fbm1D(wx * 0.055, this.seed + 83, 2), 1.9);

    let targetH = SEA_LEVEL - 5;
    if (biome === BiomeType.Ocean) {
      targetH = SEA_LEVEL + 14 + Math.round((baseNoise - 0.3) * 20);
    } else if (biome === BiomeType.MushroomFields) {
      targetH = SEA_LEVEL - 4 + Math.round((baseNoise - 0.5) * 8);
    } else if (biome === BiomeType.Swamp) {
      targetH = SEA_LEVEL - 1 + Math.round((baseNoise - 0.45) * 6);
    } else if (biome === BiomeType.Mountains) {
      targetH = SEA_LEVEL - 22 - Math.round(baseNoise * 32 + detailNoise * 10);
    } else if (biome === BiomeType.CherryGrove) {
      targetH = SEA_LEVEL - 10 + Math.round((baseNoise - 0.5) * 16);
    } else if (biome === BiomeType.Desert) {
      targetH = SEA_LEVEL - 5 + Math.round((baseNoise - 0.5) * 14);
    } else if (biome === BiomeType.Savanna) {
      targetH = SEA_LEVEL - 7 + Math.round((baseNoise - 0.5) * 16);
    } else if (biome === BiomeType.Snow || biome === BiomeType.Taiga) {
      targetH = SEA_LEVEL - 9 + Math.round((baseNoise - 0.5) * 18);
    } else if (biome === BiomeType.Jungle) {
      targetH = SEA_LEVEL - 8 + Math.round((baseNoise - 0.5) * 16);
    } else if (biome === BiomeType.DarkForest || biome === BiomeType.BirchForest) {
      targetH = SEA_LEVEL - 8 + Math.round((baseNoise - 0.5) * 14);
    } else if (biome === BiomeType.Forest) {
      targetH = SEA_LEVEL - 8 + Math.round((baseNoise - 0.5) * 15 + (detailNoise - 0.5) * 4);
    } else {
      targetH = SEA_LEVEL - 6 + Math.round((baseNoise - 0.5) * 10);
    }

    // Rivers carving natural valleys
    if (biome !== BiomeType.Ocean && Math.abs(wx) > 20) {
      const riverVal = Math.abs(stretchNoise(fbm1D(wx * 0.01 + 999, this.seed + 131, 3), 2.1) - 0.5);
      if (riverVal < 0.04) {
        const depth = Math.round(((0.04 - riverVal) / 0.04) * 8);
        targetH = Math.max(targetH, SEA_LEVEL + depth);
      }
    }

    return Math.max(16, Math.min(WORLD_HEIGHT - 36, targetH));
  }

  public getNearestStrongholdX(wx: number): number {
    let best = STRONGHOLD_X_CENTERS[0];
    let bestDist = Math.abs(wx - best);
    for (const sx of STRONGHOLD_X_CENTERS) {
      const d = Math.abs(wx - sx);
      if (d < bestDist) {
        best = sx;
        bestDist = d;
      }
    }
    return best;
  }

  public getChunk(dim: DimensionId, cx: number, cy: number): Uint8Array {
    if (cy < 0 || cy >= CHUNK_ROWS) {
      return new Uint8Array(CHUNK_SIZE * CHUNK_SIZE);
    }
    const key = World.chunkKey(dim, cx, cy);
    let chunk = this.chunks.get(key);
    if (chunk) return chunk;

    chunk = new Uint8Array(CHUNK_SIZE * CHUNK_SIZE);
    if (dim === DimensionId.Overworld) {
      this.generateOverworldChunk(chunk, cx, cy);
    } else if (dim === DimensionId.Nether) {
      this.generateNetherChunk(chunk, cx, cy);
    } else {
      this.generateEndChunk(chunk, cx, cy);
    }

    const mod = this.modifiedChunks[key];
    if (mod) {
      for (const [cellKey, blockId] of Object.entries(mod)) {
        const [lxStr, lyStr] = cellKey.split(',');
        const lx = Number(lxStr);
        const ly = Number(lyStr);
        if (lx >= 0 && lx < CHUNK_SIZE && ly >= 0 && ly < CHUNK_SIZE) {
          chunk[ly * CHUNK_SIZE + lx] = blockId;
        }
      }
    }

    this.chunks.set(key, chunk);
    return chunk;
  }

  private getOverworldOre(wx: number, wy: number, surfaceY: number, biome: BiomeType, isDeep: boolean): BlockId | null {
    // Cluster cells (2x2 or 3x2) create authentic Minecraft-style ore veins!
    const vx = Math.floor(wx / 2);
    const vy = Math.floor(wy / 2);
    const cluster = hash2D(vx, vy, this.seed + 313);
    const detail = hash2D(wx, wy, this.seed + 319);

    // Emerald Ore (Mountains deep & mid-high)
    if (biome === BiomeType.Mountains && wy >= 65 && wy <= 165 && cluster > 0.968 && detail > 0.35) {
      return BlockId.EmeraldOre;
    }
    // Diamond Ore (Deep Deepslate layer Y = 146..187)
    if (wy >= 146 && cluster > 0.962 && detail > 0.25) {
      return BlockId.DiamondOre;
    }
    // Redstone Ore (Deep layer Y = 136..186)
    if (wy >= 136 && cluster > 0.928 && cluster <= 0.962 && detail > 0.22) {
      return BlockId.RedstoneOre;
    }
    // Lapis Lazuli Ore (Mid-deep Y = 114..176)
    if (wy >= 114 && wy <= 176 && cluster > 0.902 && cluster <= 0.928 && detail > 0.25) {
      return BlockId.LapisOre;
    }
    // Gold Ore (Deep Y = 118..184)
    if (wy >= 118 && cluster > 0.870 && cluster <= 0.902 && detail > 0.25) {
      return BlockId.GoldOre;
    }
    // Iron Ore (Wide depth Y = surfaceY+6 .. 180)
    if (wy >= surfaceY + 6 && cluster > 0.790 && cluster <= 0.870 && detail > 0.22) {
      return BlockId.IronOre;
    }
    // Copper Ore (Upper & Mid caves Y = surfaceY+5 .. 138)
    if (wy >= surfaceY + 5 && wy <= 138 && cluster > 0.735 && cluster <= 0.790 && detail > 0.22) {
      return BlockId.CopperOre;
    }
    // Coal Ore (Surface & Upper Stone Y = surfaceY+3 .. 152)
    if (wy >= surfaceY + 3 && wy <= 152 && cluster > 0.655 && cluster <= 0.735 && detail > 0.20) {
      return BlockId.CoalOre;
    }
    if (isDeep && cluster < 0.04 && detail > 0.4) {
      return BlockId.Gravel;
    }
    return null;
  }

  private isOverworldCave(wx: number, wy: number, surfaceY: number): boolean {
    if (wy >= WORLD_HEIGHT - 4) return false;
    // Allow occasional surface cave entrances!
    const entranceCheck = stretchNoise(fbm1D(wx * 0.025 + 40, this.seed + 611, 2), 2.2);
    const minCaveY = entranceCheck > 0.74 ? surfaceY - 1 : surfaceY + 4;
    if (wy < minCaveY) return false;

    const chamber = stretchNoise(fbm2D(wx * 0.038, wy * 0.048, this.seed + 777, 3), 2.5);
    const tunnel = Math.abs(stretchNoise(fbm2D(wx * 0.044, wy * 0.044, this.seed + 888, 2), 2.2) - 0.5);
    return chamber > 0.65 || tunnel < 0.052;
  }

  private generateOverworldChunk(chunk: Uint8Array, cx: number, cy: number) {
    const wxStart = cx * CHUNK_SIZE;
    const wyStart = cy * CHUNK_SIZE;

    for (let lx = 0; lx < CHUNK_SIZE; lx++) {
      const wx = wxStart + lx;
      const biome = this.getBiomeAt(wx, DimensionId.Overworld);
      const surfaceY = this.getSurfaceHeight(wx, DimensionId.Overworld);
      const dirtDepth = biome === BiomeType.Mountains ? 2 : 4 + Math.floor(hash1D(wx, this.seed + 55) * 2);
      const deepslateStart = 133 + Math.floor(hash1D(wx, this.seed + 77) * 4);

      for (let ly = 0; ly < CHUNK_SIZE; ly++) {
        const wy = wyStart + ly;
        const idx = ly * CHUNK_SIZE + lx;

        if (wy >= WORLD_HEIGHT - 2 || (wy === WORLD_HEIGHT - 3 && hash2D(wx, wy, this.seed) > 0.45)) {
          chunk[idx] = BlockId.Bedrock;
          continue;
        }

        if (wy < surfaceY) {
          if (wy >= SEA_LEVEL) {
            chunk[idx] =
              wy === SEA_LEVEL && (biome === BiomeType.Snow || (biome === BiomeType.Mountains && surfaceY < SEA_LEVEL - 10))
                ? BlockId.Ice
                : BlockId.Water;
          } else {
            chunk[idx] = BlockId.Air;
          }
          continue;
        }

        const isDeep = wy >= deepslateStart;
        let block: BlockId = isDeep ? BlockId.Deepslate : BlockId.Stone;

        if (wy === surfaceY) {
          if (wy > SEA_LEVEL) {
            block = (biome === BiomeType.Ocean || biome === BiomeType.Swamp) && hash2D(wx, wy, this.seed + 9) > 0.52 ? BlockId.Clay : BlockId.Sand;
          } else if (biome === BiomeType.Desert) {
            block = hash1D(wx >> 3, this.seed + 23) > 0.78 ? BlockId.RedSand : BlockId.Sand;
          } else if (biome === BiomeType.MushroomFields) {
            block = BlockId.Mycelium;
          } else if (biome === BiomeType.Snow) {
            block = BlockId.SnowGrass;
          } else if (biome === BiomeType.Mountains && wy < SEA_LEVEL - 24) {
            const mr = hash1D(wx, this.seed + 4);
            block = mr > 0.72 ? BlockId.Ice : mr > 0.35 ? BlockId.SnowBlock : BlockId.Stone;
          } else {
            block = BlockId.Grass;
          }
        } else if (wy <= surfaceY + dirtDepth) {
          if (biome === BiomeType.Desert) {
            const isRed = hash1D(wx >> 3, this.seed + 23) > 0.78;
            block = wy <= surfaceY + 3 ? (isRed ? BlockId.RedSand : BlockId.Sand) : (isRed ? BlockId.RedSandstone : BlockId.Sandstone);
          } else if (biome === BiomeType.Ocean && wy > SEA_LEVEL) {
            block = BlockId.Sand;
          } else {
            block = BlockId.Dirt;
          }
        } else {
          const ore = this.getOverworldOre(wx, wy, surfaceY, biome, isDeep);
          if (ore !== null) {
            block = ore;
          } else {
            const gravelNoise = stretchNoise(fbm2D(wx * 0.11, wy * 0.11, this.seed + 411, 2), 2.0);
            if (gravelNoise > 0.80) block = BlockId.Gravel;
          }
        }

        // Massive Cave Systems, Underground Lakes & Deep Lava Pools
        if (this.isOverworldCave(wx, wy, surfaceY)) {
          if (wy >= 169) {
            block = BlockId.Lava;
          } else if (wy >= 118 && wy <= 125 && stretchNoise(fbm2D(wx * 0.03, wy * 0.06, this.seed + 515, 2), 2.0) > 0.62) {
            block = BlockId.Water;
          } else {
            block = BlockId.Air;
          }
        }

        chunk[idx] = block;
      }
    }

    // Underground Cave Vines & Mushrooms
    for (let lx = 0; lx < CHUNK_SIZE; lx++) {
      const wx = wxStart + lx;
      const surfaceY = this.getSurfaceHeight(wx, DimensionId.Overworld);
      for (let ly = 0; ly < CHUNK_SIZE; ly++) {
        const wy = wyStart + ly;
        if (wy <= surfaceY + 8 || wy >= 165) continue;
        const idx = ly * CHUNK_SIZE + lx;
        if (chunk[idx] !== BlockId.Air) continue;
        const aboveIsStone = !this.isOverworldCave(wx, wy - 1, surfaceY);
        const belowIsStone = !this.isOverworldCave(wx, wy + 1, surfaceY);
        const r = hash2D(wx, wy, this.seed + 633);
        if (aboveIsStone && r > 0.90) {
          chunk[idx] = BlockId.Vines;
        } else if (belowIsStone && r < 0.04) {
          chunk[idx] = r < 0.02 ? BlockId.BrownMushroom : BlockId.RedMushroom;
        }
      }
    }

    // Surface Trees (All 7 Minecraft Tree Types!) & Surface Flora
    for (let wx = wxStart - 3; wx < wxStart + CHUNK_SIZE + 3; wx++) {
      const biome = this.getBiomeAt(wx, DimensionId.Overworld);
      const surfaceY = this.getSurfaceHeight(wx, DimensionId.Overworld);
      if (surfaceY > SEA_LEVEL + 2) continue;
      if (biome === BiomeType.Mountains && surfaceY < SEA_LEVEL - 26) continue;
      if (this.isOverworldCave(wx, surfaceY, surfaceY)) continue;

      const r = hash1D(wx, this.seed + 909);
      let treeKind: TreeKind | null = null;

      if (surfaceY <= SEA_LEVEL - 1) {
        if (biome === BiomeType.Forest && r > 0.77) {
          treeKind = r > 0.89 ? 'birch' : 'oak';
        } else if (biome === BiomeType.BirchForest && r > 0.76) {
          treeKind = 'birch';
        } else if (biome === BiomeType.DarkForest && r > 0.76) {
          treeKind = r > 0.82 ? 'dark_oak' : 'oak';
        } else if (biome === BiomeType.CherryGrove && r > 0.79) {
          treeKind = 'cherry';
        } else if (biome === BiomeType.Swamp && r > 0.83) {
          treeKind = 'oak';
        } else if (biome === BiomeType.Plains && r > 0.91) {
          treeKind = r > 0.96 ? 'birch' : 'oak';
        } else if (biome === BiomeType.Savanna && r > 0.88) {
          treeKind = 'acacia';
        } else if (biome === BiomeType.Jungle && r > 0.74) {
          treeKind = 'jungle';
        } else if ((biome === BiomeType.Snow || biome === BiomeType.Taiga || biome === BiomeType.Mountains) && r > 0.81) {
          treeKind = 'spruce';
        }
      }

      if (treeKind) {
        const pattern = buildTreePattern(treeKind, hash1D(wx + 7, this.seed + 31));
        for (const pb of pattern) {
          const px = wx + pb.dx;
          const py = surfaceY - 1 + pb.dy;
          if (px < wxStart || px >= wxStart + CHUNK_SIZE || py < wyStart || py >= wyStart + CHUNK_SIZE) continue;
          const idx = (py - wyStart) * CHUNK_SIZE + (px - wxStart);
          const isWood =
            pb.id === BlockId.OakWood ||
            pb.id === BlockId.BirchWood ||
            pb.id === BlockId.SpruceWood ||
            pb.id === BlockId.JungleWood ||
            pb.id === BlockId.AcaciaWood ||
            pb.id === BlockId.DarkOakWood ||
            pb.id === BlockId.CherryWood;
          if (chunk[idx] === BlockId.Air || isWood) {
            chunk[idx] = pb.id;
          }
        }
      } else if (wx >= wxStart && wx < wxStart + CHUNK_SIZE) {
        const lx = wx - wxStart;
        // Lily pads on Swamp water
        if (biome === BiomeType.Swamp && surfaceY > SEA_LEVEL && r > 0.65) {
          const ly = SEA_LEVEL - 1 - wyStart;
          if (ly >= 0 && ly < CHUNK_SIZE && chunk[ly * CHUNK_SIZE + lx] === BlockId.Air) {
            chunk[ly * CHUNK_SIZE + lx] = BlockId.LilyPad;
          }
        }
        // Sugar Cane right along water banks
        const adjWaterLeft = this.getSurfaceHeight(wx - 1, DimensionId.Overworld) > SEA_LEVEL;
        const adjWaterRight = this.getSurfaceHeight(wx + 1, DimensionId.Overworld) > SEA_LEVEL;
        if ((adjWaterLeft || adjWaterRight) && surfaceY <= SEA_LEVEL && surfaceY >= SEA_LEVEL - 2 && r > 0.3) {
          const scH = 2 + Math.floor(hash1D(wx + 17, this.seed) * 2);
          for (let ty = 1; ty <= scH; ty++) {
            const wy = surfaceY - ty;
            if (wy >= wyStart && wy < wyStart + CHUNK_SIZE) {
              chunk[(wy - wyStart) * CHUNK_SIZE + lx] = BlockId.SugarCane;
            }
          }
        } else if (biome === BiomeType.Desert && surfaceY <= SEA_LEVEL) {
          if (r > 0.88) {
            const ch = 2 + Math.floor(hash1D(wx + 19, this.seed) * 2);
            for (let ty = 1; ty <= ch; ty++) {
              const wy = surfaceY - ty;
              if (wy >= wyStart && wy < wyStart + CHUNK_SIZE) {
                chunk[(wy - wyStart) * CHUNK_SIZE + lx] = BlockId.Cactus;
              }
            }
          } else if (r < 0.08) {
            const wy = surfaceY - 1;
            if (wy >= wyStart && wy < wyStart + CHUNK_SIZE) {
              chunk[(wy - wyStart) * CHUNK_SIZE + lx] = BlockId.DeadBush;
            }
          }
        } else if (biome === BiomeType.Jungle && surfaceY <= SEA_LEVEL && r > 0.78) {
          const bh = 3 + Math.floor(hash1D(wx + 23, this.seed) * 4);
          for (let ty = 1; ty <= bh; ty++) {
            const wy = surfaceY - ty;
            if (wy >= wyStart && wy < wyStart + CHUNK_SIZE) {
              chunk[(wy - wyStart) * CHUNK_SIZE + lx] = BlockId.Bamboo;
            }
          }
        } else if (biome === BiomeType.MushroomFields && surfaceY <= SEA_LEVEL) {
          const wy = surfaceY - 1;
          if (wy >= wyStart && wy < wyStart + CHUNK_SIZE && r < 0.25) {
            chunk[(wy - wyStart) * CHUNK_SIZE + lx] = r < 0.12 ? BlockId.RedMushroom : BlockId.BrownMushroom;
          }
        } else if (biome !== BiomeType.Desert && biome !== BiomeType.Snow && surfaceY <= SEA_LEVEL) {
          const wy = surfaceY - 1;
          if (wy >= wyStart && wy < wyStart + CHUNK_SIZE) {
            const idx = (wy - wyStart) * CHUNK_SIZE + lx;
            if (chunk[idx] === BlockId.Air) {
              if ((biome === BiomeType.DarkForest || biome === BiomeType.Swamp) && r < 0.08) {
                chunk[idx] = r < 0.04 ? BlockId.RedMushroom : BlockId.BrownMushroom;
              } else if ((biome === BiomeType.Taiga || biome === BiomeType.Jungle) && r < 0.16) {
                chunk[idx] = BlockId.Fern;
              } else if ((biome === BiomeType.Plains || biome === BiomeType.Savanna) && r > 0.87 && r < 0.895) {
                chunk[idx] = BlockId.Pumpkin;
              } else if (biome === BiomeType.Jungle && r > 0.71 && r < 0.735) {
                chunk[idx] = BlockId.MelonBlock;
              } else if (r < 0.17) chunk[idx] = BlockId.TallGrass;
              else if (r < 0.21) chunk[idx] = BlockId.FlowerRed;
              else if (r < 0.25) chunk[idx] = BlockId.FlowerYellow;
            }
          }
        }
      }
    }

    // Abandoned Mineshafts (at cx % 12 === 2, 3, 4; Y = 120..124)
    const modMs = ((cx % 12) + 12) % 12;
    if (modMs >= 2 && modMs <= 4 && cy === 7) {
      const floorY = 121;
      for (let lx = 0; lx < CHUNK_SIZE; lx++) {
        const wx = wxStart + lx;
        for (let ly = 0; ly < CHUNK_SIZE; ly++) {
          const wy = wyStart + ly;
          const idx = ly * CHUNK_SIZE + lx;
          if (wy >= floorY - 4 && wy <= floorY - 1) {
            chunk[idx] = BlockId.Air;
          }
          if (wy === floorY) {
            chunk[idx] = BlockId.Planks;
          }
          if (wy === floorY - 1) {
            chunk[idx] = BlockId.Rail;
          }
          if (wx % 6 === 0) {
            if (wy === floorY - 1 || wy === floorY - 2) chunk[idx] = BlockId.OakFence;
            if (wy === floorY - 3) chunk[idx] = BlockId.OakWood;
            if (wy === floorY - 2 && lx === 0 && modMs === 3) chunk[idx] = BlockId.Torch;
          }
          if (modMs === 3 && lx === 8 && wy === floorY - 1) {
            chunk[idx] = BlockId.Chest;
            const cKey = `${DimensionId.Overworld}:${wx},${wy}`;
            if (!this.chests[cKey]) {
              const slots: ChestState['slots'] = new Array(27).fill(null);
              slots[0] = { id: 'iron_ingot', count: 5 };
              slots[1] = { id: 'coal', count: 12 };
              slots[2] = { id: 'rail', count: 16 };
              slots[3] = { id: 'torch', count: 14 };
              slots[4] = { id: 'copper_ingot', count: 6 };
              slots[5] = { id: 'cooked_beef', count: 4 };
              this.chests[cKey] = { slots };
            }
          }
        }
      }
    }

    // Underground Dungeons (Monster/Treasure Rooms at cx % 15 === 9; Y = 140..145)
    const modDg = ((cx % 15) + 15) % 15;
    if (modDg === 9 && (cy === 8 || cy === 9)) {
      for (let lx = 3; lx <= 12; lx++) {
        const wx = wxStart + lx;
        for (let ly = 0; ly < CHUNK_SIZE; ly++) {
          const wy = wyStart + ly;
          if (wy < 138 || wy > 144) continue;
          const idx = ly * CHUNK_SIZE + lx;
          const isWall = lx === 3 || lx === 12 || wy === 138 || wy === 144;
          if (isWall) {
            chunk[idx] = hash2D(wx, wy, this.seed + 53) > 0.55 ? BlockId.MossyCobblestone : BlockId.Cobblestone;
          } else {
            chunk[idx] = BlockId.Air;
          }
          if (wy === 141 && (lx === 5 || lx === 10)) {
            chunk[idx] = BlockId.Torch;
          }
          if (wy === 143 && lx === 6) {
            chunk[idx] = BlockId.Spawner;
            this.spawners[`${DimensionId.Overworld}:${wx},${wy}`] =
              hash1D(cx, this.seed + 409) > 0.5 ? MobType.Skeleton : MobType.Zombie;
          }
          if (wy === 143 && lx === 8) {
            chunk[idx] = BlockId.Chest;
            const cKey = `${DimensionId.Overworld}:${wx},${wy}`;
            if (!this.chests[cKey]) {
              const slots: ChestState['slots'] = new Array(27).fill(null);
              slots[0] = { id: 'gold_ingot', count: 4 };
              slots[1] = { id: 'iron_ingot', count: 6 };
              slots[2] = { id: 'string', count: 6 };
              slots[3] = { id: 'gunpowder', count: 5 };
              slots[4] = { id: 'bone', count: 4 };
              slots[5] = { id: 'lapis_lazuli', count: 6 };
              slots[6] = { id: 'diamond', count: 1 };
              this.chests[cKey] = { slots };
            }
          }
        }
      }
    }

    // Apply Overworld Villages, Temples, Ocean Monuments, Shipwrecks, Mansions, Outposts & Ancient Cities
    applyOverworldStructures(chunk, cx, cy, this.getStructureContext());

    // Strongholds & End Portal Room (generated last so caves never carve into End Portal Room)
    for (const shX of STRONGHOLD_X_CENTERS) {
      const shY = 142;
      if (wxStart + CHUNK_SIZE < shX - 10 || wxStart > shX + 10) continue;
      if (wyStart + CHUNK_SIZE < shY - 8 || wyStart > shY + 6) continue;

      for (let lx = 0; lx < CHUNK_SIZE; lx++) {
        const wx = wxStart + lx;
        const dx = wx - shX;
        if (dx < -9 || dx > 9) continue;

        for (let ly = 0; ly < CHUNK_SIZE; ly++) {
          const wy = wyStart + ly;
          const dy = wy - shY;
          if (dy < -7 || dy > 5) continue;

          const idx = ly * CHUNK_SIZE + lx;
          const isOuter = Math.abs(dx) === 9 || dy === -7 || dy === 5;
          if (isOuter) {
            chunk[idx] = hash2D(wx, wy, this.seed + 19) > 0.72 ? BlockId.MossyCobblestone : BlockId.StoneBricks;
          } else {
            chunk[idx] = BlockId.Air;
          }

          if (dy >= 3 && dy <= 4 && Math.abs(dx) <= 2) {
            chunk[idx] = BlockId.Lava;
          }
          if (dy === 2 && (Math.abs(dx) === 3 || Math.abs(dx) === 4)) {
            chunk[idx] = BlockId.StoneBricks;
          }
          if (dy === 1 && Math.abs(dx) <= 2) {
            chunk[idx] = BlockId.EndPortalFrame;
          }
          if (Math.abs(dx) === 8 && dy >= -2 && dy <= 2) {
            chunk[idx] = BlockId.IronBars;
          }
          if ((dx === -6 || dx === 6) && dy === -2) {
            chunk[idx] = BlockId.Torch;
          }
          if (dx === -7 && dy === 4) {
            chunk[idx] = BlockId.Chest;
            const cKey = `${DimensionId.Overworld}:${wx},${wy}`;
            if (!this.chests[cKey]) {
              const slots: ChestState['slots'] = new Array(27).fill(null);
              slots[0] = { id: 'ender_pearl', count: 3 };
              slots[1] = { id: 'iron_ingot', count: 6 };
              slots[2] = { id: 'diamond', count: 2 };
              slots[3] = { id: 'cooked_beef', count: 5 };
              slots[4] = { id: 'torch', count: 12 };
              this.chests[cKey] = { slots };
            }
          }
        }
      }
    }
  }

  private generateNetherChunk(chunk: Uint8Array, cx: number, cy: number) {
    const wxStart = cx * CHUNK_SIZE;
    const wyStart = cy * CHUNK_SIZE;

    for (let lx = 0; lx < CHUNK_SIZE; lx++) {
      const wx = wxStart + lx;
      const biome = this.getBiomeAt(wx, DimensionId.Nether);
      const floorY = this.getSurfaceHeight(wx, DimensionId.Nether);
      const ceilY = Math.round(28 + (stretchNoise(fbm1D(wx * 0.03, this.seed + 707, 3), 2.0) - 0.5) * 24);

      for (let ly = 0; ly < CHUNK_SIZE; ly++) {
        const wy = wyStart + ly;
        const idx = ly * CHUNK_SIZE + lx;

        if (wy <= 2 || wy >= WORLD_HEIGHT - 3) {
          chunk[idx] = BlockId.Bedrock;
          continue;
        }

        const cavern = stretchNoise(fbm2D(wx * 0.045, wy * 0.055, this.seed + 999, 3), 2.2);
        const isSolidTerrain = wy <= ceilY || wy >= floorY || (wy > 40 && wy < 140 && cavern > 0.72);

        if (!isSolidTerrain) {
          chunk[idx] = wy >= NETHER_LAVA_LEVEL ? BlockId.Lava : BlockId.Air;
          continue;
        }

        let block = BlockId.Netherrack;
        if (wy === floorY && wy < NETHER_LAVA_LEVEL) {
          if (biome === BiomeType.CrimsonForest) block = BlockId.CrimsonNylium;
          else if (biome === BiomeType.WarpedForest) block = BlockId.WarpedNylium;
          else if (biome === BiomeType.SoulSandValley) block = BlockId.SoulSand;
          else if (biome === BiomeType.BasaltDeltas) block = hash1D(wx, this.seed + 13) > 0.45 ? BlockId.Basalt : BlockId.Blackstone;
        } else if (wy >= floorY && wy <= floorY + 3) {
          if (biome === BiomeType.SoulSandValley) block = BlockId.SoulSand;
          else if (biome === BiomeType.BasaltDeltas) block = BlockId.Blackstone;
        } else if (wy >= NETHER_LAVA_LEVEL - 2 && wy <= NETHER_LAVA_LEVEL + 2 && hash2D(wx, wy, this.seed + 88) > 0.78) {
          block = BlockId.MagmaBlock;
        } else {
          const vCluster = hash2D(Math.floor(wx / 2), Math.floor(wy / 2), this.seed + 444);
          const r = hash2D(wx, wy, this.seed + 449);
          if (wy >= 154 && vCluster > 0.975 && r > 0.35) block = BlockId.AncientDebris;
          else if (vCluster > 0.90 && vCluster <= 0.955 && r > 0.25) block = BlockId.NetherQuartzOre;
          else if (vCluster > 0.855 && vCluster <= 0.90 && r > 0.25) block = BlockId.NetherGoldOre;
          else if (wy <= ceilY + 2 && r > 0.88) block = BlockId.Glowstone;
        }

        chunk[idx] = block;
      }
    }

    // Crimson & Warped fungi, Nether Mushrooms & Basalt pillars
    for (let wx = wxStart - 2; wx < wxStart + CHUNK_SIZE + 2; wx++) {
      const biome = this.getBiomeAt(wx, DimensionId.Nether);
      const floorY = this.getSurfaceHeight(wx, DimensionId.Nether);
      if (floorY >= NETHER_LAVA_LEVEL - 1) continue;

      const r = hash1D(wx, this.seed + 818);
      if ((biome === BiomeType.CrimsonForest || biome === BiomeType.WarpedForest) && r > 0.80) {
        const stem = biome === BiomeType.CrimsonForest ? BlockId.CrimsonStem : BlockId.WarpedStem;
        const wart = biome === BiomeType.CrimsonForest ? BlockId.CrimsonWart : BlockId.WarpedWart;
        const h = 4 + Math.floor(hash1D(wx + 2, this.seed) * 3);
        if (wx >= wxStart && wx < wxStart + CHUNK_SIZE) {
          for (let ty = 1; ty <= h; ty++) {
            const wy = floorY - ty;
            if (wy >= wyStart && wy < wyStart + CHUNK_SIZE) {
              chunk[(wy - wyStart) * CHUNK_SIZE + (wx - wxStart)] = stem;
            }
          }
        }
        const topY = floorY - h;
        for (let dx = -2; dx <= 2; dx++) {
          for (let dy = -2; dy <= 0; dy++) {
            if (Math.abs(dx) === 2 && dy === -2) continue;
            const px = wx + dx;
            const py = topY + dy;
            if (px < wxStart || px >= wxStart + CHUNK_SIZE || py < wyStart || py >= wyStart + CHUNK_SIZE) continue;
            if (dx === 0 && dy === 0) continue;
            const idx = (py - wyStart) * CHUNK_SIZE + (px - wxStart);
            if (chunk[idx] === BlockId.Air) chunk[idx] = wart;
          }
        }
      } else if (biome === BiomeType.BasaltDeltas && r > 0.84 && wx >= wxStart && wx < wxStart + CHUNK_SIZE) {
        const bh = 3 + Math.floor(hash1D(wx + 9, this.seed) * 5);
        for (let ty = 1; ty <= bh; ty++) {
          const wy = floorY - ty;
          if (wy >= wyStart && wy < wyStart + CHUNK_SIZE) {
            chunk[(wy - wyStart) * CHUNK_SIZE + (wx - wxStart)] = BlockId.Basalt;
          }
        }
      } else if (r < 0.06 && wx >= wxStart && wx < wxStart + CHUNK_SIZE) {
        const wy = floorY - 1;
        if (wy >= wyStart && wy < wyStart + CHUNK_SIZE) {
          const idx = (wy - wyStart) * CHUNK_SIZE + (wx - wxStart);
          if (chunk[idx] === BlockId.Air) {
            chunk[idx] = r < 0.03 ? BlockId.RedMushroom : BlockId.BrownMushroom;
          }
        }
      }
    }

    // Nether Fortresses (near cx % 11 === 4, 5)
    const modCx = ((cx % 11) + 11) % 11;
    if (modCx === 4 || modCx === 5) {
      const baseWy = 114;
      for (let lx = 0; lx < CHUNK_SIZE; lx++) {
        const wx = wxStart + lx;
        for (let ly = 0; ly < CHUNK_SIZE; ly++) {
          const wy = wyStart + ly;
          const idx = ly * CHUNK_SIZE + lx;

          if (wy === baseWy || wy === baseWy - 1) {
            chunk[idx] = BlockId.NetherBricks;
          } else if (wy === baseWy - 2 && wx % 3 === 0) {
            chunk[idx] = BlockId.NetherBrickFence;
          } else if (wy > baseWy && wy < 165 && (wx % 8 === 0 || wx % 8 === 1)) {
            chunk[idx] = BlockId.NetherBricks;
          } else if (modCx === 4 && lx >= 4 && lx <= 12 && wy >= baseWy - 7 && wy < baseWy - 1) {
            if (lx === 4 || lx === 12 || wy === baseWy - 7) {
              chunk[idx] = BlockId.NetherBricks;
            } else {
              chunk[idx] = BlockId.Air;
            }
          }
          if (modCx === 4 && lx === 8 && wy === baseWy - 2) {
            chunk[idx] = BlockId.Chest;
            const cKey = `${DimensionId.Nether}:${wx},${wy}`;
            if (!this.chests[cKey]) {
              const slots: ChestState['slots'] = new Array(27).fill(null);
              slots[0] = { id: 'blaze_rod', count: 3 };
              slots[1] = { id: 'gold_ingot', count: 5 };
              slots[2] = { id: 'netherite_scrap', count: 1 };
              slots[3] = { id: 'diamond', count: 2 };
              slots[4] = { id: 'obsidian', count: 6 };
              this.chests[cKey] = { slots };
            }
          }
        }
      }
    }

    // Nether Bastion Remnants
    applyNetherStructures(chunk, cx, cy, this.getStructureContext());
  }

  private generateEndChunk(chunk: Uint8Array, cx: number, cy: number) {
    const wxStart = cx * CHUNK_SIZE;
    const wyStart = cy * CHUNK_SIZE;

    for (let lx = 0; lx < CHUNK_SIZE; lx++) {
      const wx = wxStart + lx;
      for (let ly = 0; ly < CHUNK_SIZE; ly++) {
        const wy = wyStart + ly;
        const idx = ly * CHUNK_SIZE + lx;

        if (Math.abs(wx) <= 64) {
          const surfY = this.getSurfaceHeight(wx, DimensionId.End);
          const thickness = Math.max(4, Math.round(18 - Math.abs(wx) * 0.22));
          if (wy >= surfY && wy <= surfY + thickness) {
            chunk[idx] = BlockId.EndStone;
          }
          if (wx >= -2 && wx <= 2 && wy === END_ISLAND_Y) {
            chunk[idx] = BlockId.Obsidian;
          }
        } else if (Math.abs(wx) >= 112) {
          const islandNoise = stretchNoise(fbm1D(wx * 0.04, this.seed + 911, 2), 2.0);
          if (islandNoise > 0.44) {
            const surfY = Math.round(END_ISLAND_Y - 6 + (islandNoise - 0.5) * 16);
            const thickness = 8 + Math.floor((islandNoise - 0.44) * 28);
            if (wy >= surfY && wy <= surfY + thickness) {
              chunk[idx] = BlockId.EndStone;
            }
            if (wy >= surfY - 5 && wy < surfY && hash1D(wx, this.seed + 303) > 0.85) {
              chunk[idx] = BlockId.ChorusPlant;
            }
          }
        }

        for (let p = 0; p < END_PILLAR_XS.length; p++) {
          const px = END_PILLAR_XS[p];
          if (Math.abs(wx - px) <= 1) {
            const pillarH = 14 + (p % 3) * 4;
            const topY = END_ISLAND_Y - pillarH;
            if (wy >= topY && wy < END_ISLAND_Y) {
              chunk[idx] = BlockId.Obsidian;
            }
            if (wx === px && wy === topY - 1) {
              chunk[idx] = BlockId.Bedrock;
            }
          }
        }

        if (wx === 56 && wy >= END_ISLAND_Y - 4 && wy <= END_ISLAND_Y - 1) {
          chunk[idx] = wy === END_ISLAND_Y - 4 || wy === END_ISLAND_Y - 1 ? BlockId.Bedrock : BlockId.EndGateway;
        }
        if (wx === 140 && wy >= END_ISLAND_Y - 10 && wy <= END_ISLAND_Y - 7) {
          chunk[idx] = wy === END_ISLAND_Y - 10 || wy === END_ISLAND_Y - 7 ? BlockId.Bedrock : BlockId.EndGateway;
        }
        if (wx >= 137 && wx <= 143 && wy === END_ISLAND_Y - 6) {
          chunk[idx] = BlockId.EndStone;
        }

        if (wx >= 166 && wx <= 180) {
          const base = END_ISLAND_Y - 8;
          if (wy === base) chunk[idx] = BlockId.EndStoneBricks;
          if (wy >= base - 16 && wy < base) {
            if (wx === 166 || wx === 180 || wy === base - 16 || wy === base - 8) {
              chunk[idx] = (wy + wx) % 2 === 0 ? BlockId.PurpurBlock : BlockId.EndStoneBricks;
            } else {
              chunk[idx] = BlockId.Air;
            }
            if (wx === 173 && wy === base - 1) {
              chunk[idx] = BlockId.Chest;
              const cKey = `${DimensionId.End}:${wx},${wy}`;
              if (!this.chests[cKey]) {
                const slots: ChestState['slots'] = new Array(27).fill(null);
                slots[0] = { id: 'netherite_ingot', count: 2 };
                slots[1] = { id: 'diamond', count: 5 };
                slots[2] = { id: 'ender_pearl', count: 6 };
                slots[3] = { id: 'cooked_beef', count: 8 };
                this.chests[cKey] = { slots };
              }
            }
          }
          if (wy >= base - 27 && wy <= base - 23 && wx >= 168 && wx <= 178) {
            if (wy === base - 23 || wx === 168 || wx === 178) {
              chunk[idx] = BlockId.PurpurBlock;
            }
            if (wx === 173 && wy === base - 26) {
              chunk[idx] = BlockId.Torch;
            }
          }
        }
      }
    }
  }

  public getBlock(wx: number, wy: number, dim: DimensionId = DimensionId.Overworld): BlockId {
    if (wy < 0) return BlockId.Air;
    if (wy >= WORLD_HEIGHT) return dim === DimensionId.End ? BlockId.Air : BlockId.Bedrock;
    const cx = Math.floor(wx / CHUNK_SIZE);
    const cy = Math.floor(wy / CHUNK_SIZE);
    const lx = ((wx % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
    const ly = wy - cy * CHUNK_SIZE;
    const chunk = this.getChunk(dim, cx, cy);
    return chunk[ly * CHUNK_SIZE + lx] as BlockId;
  }

  public setBlock(wx: number, wy: number, id: BlockId, dim: DimensionId = DimensionId.Overworld): void {
    if (wy < 0 || wy >= WORLD_HEIGHT) return;
    const cx = Math.floor(wx / CHUNK_SIZE);
    const cy = Math.floor(wy / CHUNK_SIZE);
    const lx = ((wx % CHUNK_SIZE) + CHUNK_SIZE) % CHUNK_SIZE;
    const ly = wy - cy * CHUNK_SIZE;
    const key = World.chunkKey(dim, cx, cy);
    const chunk = this.getChunk(dim, cx, cy);
    chunk[ly * CHUNK_SIZE + lx] = id;

    if (!this.modifiedChunks[key]) {
      this.modifiedChunks[key] = {};
    }
    this.modifiedChunks[key][`${lx},${ly}`] = id;

    const posKey = `${dim}:${wx},${wy}`;
    const isFurnaceBlock = id === BlockId.Furnace || id === BlockId.BlastFurnace || id === BlockId.Smoker;
    if (isFurnaceBlock && !this.furnaces[posKey]) {
      this.furnaces[posKey] = {
        input: null,
        fuel: null,
        output: null,
        burnTime: 0,
        maxBurnTime: 0,
        cookTime: 0,
        maxCookTime: id === BlockId.Furnace ? 3.5 : 1.75,
      };
    } else if (!isFurnaceBlock && this.furnaces[posKey]) {
      delete this.furnaces[posKey];
    }

    const isChestBlock =
      id === BlockId.Chest || id === BlockId.Dispenser || id === BlockId.Dropper || id === BlockId.Hopper;
    if (isChestBlock && !this.chests[posKey]) {
      const count = id === BlockId.Hopper ? 5 : id === BlockId.Dispenser || id === BlockId.Dropper ? 9 : 27;
      this.chests[posKey] = { slots: new Array(count).fill(null) };
    } else if (!isChestBlock && this.chests[posKey]) {
      delete this.chests[posKey];
    }

    if (id === BlockId.BrewingStand && !this.brewingStands[posKey]) {
      this.brewingStands[posKey] = {
        ingredient: null,
        fuel: null,
        bottles: [null, null, null],
        brewTime: 0,
        maxBrewTime: 10,
        fuelLevel: 0,
      };
    } else if (id !== BlockId.BrewingStand && this.brewingStands[posKey]) {
      delete this.brewingStands[posKey];
    }

    const isCropBlock =
      id === BlockId.WheatCrop ||
      id === BlockId.CarrotCrop ||
      id === BlockId.PotatoCrop ||
      id === BlockId.BeetrootCrop ||
      id === BlockId.NetherWartCrop;
    if (isCropBlock && this.crops[posKey] === undefined) {
      this.crops[posKey] = 0;
    } else if (!isCropBlock && this.crops[posKey] !== undefined) {
      delete this.crops[posKey];
    }

    if (id !== BlockId.Spawner && this.spawners[posKey]) {
      delete this.spawners[posKey];
    }

    if (getTreeKindForSapling(id)) {
      if (this.saplings[posKey] === undefined) {
        this.saplings[posKey] = 16; // Grow naturally after ~16s
      }
    } else if (this.saplings[posKey] !== undefined) {
      delete this.saplings[posKey];
    }
  }

  public growTreeAt(wx: number, wy: number, dim: DimensionId): { dim: DimensionId; wx: number; wy: number; id: BlockId }[] {
    const cur = this.getBlock(wx, wy, dim);
    const kind = getTreeKindForSapling(cur);
    if (!kind) return [];

    const changes: { dim: DimensionId; wx: number; wy: number; id: BlockId }[] = [];
    this.setBlock(wx, wy, BlockId.Air, dim);
    changes.push({ dim, wx, wy, id: BlockId.Air });

    const pattern = buildTreePattern(kind, hash2D(wx, wy, this.seed + 701));
    for (const pb of pattern) {
      const tx = wx + pb.dx;
      const ty = wy + pb.dy;
      if (ty < 1 || ty >= WORLD_HEIGHT - 4) continue;
      const existing = this.getBlock(tx, ty, dim);
      const isLog =
        pb.id === BlockId.OakWood ||
        pb.id === BlockId.BirchWood ||
        pb.id === BlockId.SpruceWood ||
        pb.id === BlockId.JungleWood ||
        pb.id === BlockId.AcaciaWood ||
        pb.id === BlockId.DarkOakWood ||
        pb.id === BlockId.CherryWood;
      if (existing === BlockId.Air || existing === BlockId.TallGrass || isLog) {
        this.setBlock(tx, ty, pb.id, dim);
        changes.push({ dim, wx: tx, wy: ty, id: pb.id });
      }
    }
    return changes;
  }

  public tickSaplings(dt: number): { dim: DimensionId; wx: number; wy: number; id: BlockId }[] {
    const allChanges: { dim: DimensionId; wx: number; wy: number; id: BlockId }[] = [];
    for (const [key, remaining] of Object.entries(this.saplings)) {
      const next = remaining - dt;
      if (next <= 0) {
        const colon = key.indexOf(':');
        const dim = key.slice(0, colon) as DimensionId;
        const [wxStr, wyStr] = key.slice(colon + 1).split(',');
        const wx = Number(wxStr);
        const wy = Number(wyStr);
        delete this.saplings[key];
        const grown = this.growTreeAt(wx, wy, dim);
        allChanges.push(...grown);
      } else {
        this.saplings[key] = next;
      }
    }
    return allChanges;
  }

  public tickCrops(dt: number): void {
    // Advance crop growth stages 0..3 over ~18s per stage
    for (const key of Object.keys(this.crops)) {
      const stage = this.crops[key];
      if (stage < 3 && Math.random() < dt / 18) {
        this.crops[key] = stage + 1;
      }
    }
  }

  public tryIgniteNetherPortal(wx: number, wy: number, dim: DimensionId): boolean {
    if (dim === DimensionId.End) return false;
    if (this.getBlock(wx, wy, dim) === BlockId.Obsidian && wy > 1 && this.getBlock(wx, wy - 1, dim) === BlockId.Air) {
      return this.tryIgniteNetherPortal(wx, wy - 1, dim);
    }
    if (this.getBlock(wx, wy, dim) !== BlockId.Air) return false;

    let left = wx;
    while (wx - left < 8 && this.getBlock(left - 1, wy, dim) === BlockId.Air) left--;
    let right = wx;
    while (right - wx < 8 && this.getBlock(right + 1, wy, dim) === BlockId.Air) right++;
    let top = wy;
    while (wy - top < 10 && this.getBlock(wx, top - 1, dim) === BlockId.Air) top--;
    let bot = wy;
    while (bot - wy < 10 && this.getBlock(wx, bot + 1, dim) === BlockId.Air) bot++;

    const innerW = right - left + 1;
    const innerH = bot - top + 1;
    if (innerW < 2 || innerH < 3 || innerW > 8 || innerH > 10) return false;

    for (let x = left - 1; x <= right + 1; x++) {
      for (let y = top - 1; y <= bot + 1; y++) {
        const isEdgeX = x === left - 1 || x === right + 1;
        const isEdgeY = y === top - 1 || y === bot + 1;
        if (isEdgeX && isEdgeY) continue;
        const b = this.getBlock(x, y, dim);
        if (isEdgeX || isEdgeY) {
          if (b !== BlockId.Obsidian) return false;
        } else {
          if (b !== BlockId.Air) return false;
        }
      }
    }

    for (let x = left; x <= right; x++) {
      for (let y = top; y <= bot; y++) {
        this.setBlock(x, y, BlockId.NetherPortal, dim);
      }
    }
    return true;
  }

  public ensureReturnNetherPortal(targetDim: DimensionId, tx: number, ty: number): { x: number; y: number } {
    for (let dx = -10; dx <= 10; dx++) {
      for (let dy = -12; dy <= 12; dy++) {
        if (this.getBlock(tx + dx, ty + dy, targetDim) === BlockId.NetherPortal) {
          return { x: tx + dx + 0.5, y: ty + dy - 0.5 };
        }
      }
    }
    const baseY = targetDim === DimensionId.Nether
      ? Math.max(40, Math.min(NETHER_LAVA_LEVEL - 4, this.getSurfaceHeight(tx, DimensionId.Nether)))
      : Math.max(24, Math.min(SEA_LEVEL - 2, this.getSurfaceHeight(tx, DimensionId.Overworld)));

    for (let dx = -2; dx <= 3; dx++) {
      for (let dy = -4; dy <= 0; dy++) {
        const x = tx + dx;
        const y = baseY + dy;
        const isObsidian = dx === -1 || dx === 2 || dy === 0 || dy === -4;
        const isPortal = (dx === 0 || dx === 1) && dy >= -3 && dy <= -1;
        if (isObsidian) this.setBlock(x, y, BlockId.Obsidian, targetDim);
        else if (isPortal) this.setBlock(x, y, BlockId.NetherPortal, targetDim);
        else this.setBlock(x, y, BlockId.Air, targetDim);
      }
      this.setBlock(tx + dx, baseY + 1, BlockId.Obsidian, targetDim);
    }
    return { x: tx + 0.5, y: baseY - 2.2 };
  }

  public tryActivateEndFrame(wx: number, wy: number): boolean {
    if (this.getBlock(wx, wy, DimensionId.Overworld) !== BlockId.EndPortalFrame) return false;
    this.setBlock(wx, wy, BlockId.EndPortalFrameActive, DimensionId.Overworld);

    let left = wx;
    while (
      this.getBlock(left - 1, wy, DimensionId.Overworld) === BlockId.EndPortalFrame ||
      this.getBlock(left - 1, wy, DimensionId.Overworld) === BlockId.EndPortalFrameActive
    ) {
      left--;
    }
    let right = wx;
    while (
      this.getBlock(right + 1, wy, DimensionId.Overworld) === BlockId.EndPortalFrame ||
      this.getBlock(right + 1, wy, DimensionId.Overworld) === BlockId.EndPortalFrameActive
    ) {
      right++;
    }

    let allActive = true;
    for (let x = left; x <= right; x++) {
      if (this.getBlock(x, wy, DimensionId.Overworld) !== BlockId.EndPortalFrameActive) {
        allActive = false;
        break;
      }
    }
    if (allActive && right - left >= 2) {
      for (let x = left; x <= right; x++) {
        this.setBlock(x, wy - 1, BlockId.EndPortal, DimensionId.Overworld);
      }
    }
    return true;
  }

  public spawnEndReturnPortal() {
    for (let dx = -2; dx <= 2; dx++) {
      this.setBlock(dx, END_ISLAND_Y, BlockId.Bedrock, DimensionId.End);
      if (Math.abs(dx) <= 1) {
        this.setBlock(dx, END_ISLAND_Y - 1, BlockId.EndPortal, DimensionId.End);
      }
    }
    this.setBlock(0, END_ISLAND_Y - 2, BlockId.Bedrock, DimensionId.End);
    this.setBlock(0, END_ISLAND_Y - 3, BlockId.DragonEgg, DimensionId.End);
  }

  public createInitialEndCrystals(): EndCrystalEntity[] {
    return END_PILLAR_XS.map((px, i) => {
      const pillarH = 14 + (i % 3) * 4;
      const topY = END_ISLAND_Y - pillarH;
      return {
        uid: 9000 + i,
        x: px + 0.5,
        y: topY - 2,
        hp: 10,
        alive: true,
      };
    });
  }
}
