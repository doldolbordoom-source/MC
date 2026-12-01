import { BiomeType, BlockId, ChestState, DimensionId, MobType, VillagerProfession } from './types';
import { hash1D, hash2D } from './noise';

export const CHUNK_SIZE = 16;

export interface StructureEntityHint {
  dim: DimensionId;
  type: MobType;
  x: number;
  y: number;
  profession?: VillagerProfession;
}

export interface StructureContext {
  seed: number;
  chests: Record<string, ChestState>;
  crops: Record<string, number>;
  spawners: Record<string, MobType>;
  getBiomeAt: (wx: number, dim: DimensionId) => BiomeType;
  getSurfaceHeight: (wx: number, dim: DimensionId) => number;
}

function posMod(n: number, m: number): number {
  return ((n % m) + m) % m;
}

function setCell(chunk: Uint8Array, lx: number, ly: number, id: BlockId) {
  if (lx < 0 || lx >= CHUNK_SIZE || ly < 0 || ly >= CHUNK_SIZE) return;
  chunk[ly * CHUNK_SIZE + lx] = id;
}

function ensureChest(
  ctx: StructureContext,
  dim: DimensionId,
  wx: number,
  wy: number,
  items: { id: string; count: number; potion?: 'healing' | 'strength' | 'speed' | 'fire_resistance' }[]
) {
  const cKey = `${dim}:${wx},${wy}`;
  if (ctx.chests[cKey]) return;
  const slots: ChestState['slots'] = new Array(27).fill(null);
  items.forEach((it, idx) => {
    if (idx < 27) {
      slots[idx] = it.potion ? { id: it.id, count: it.count, potion: it.potion } : { id: it.id, count: it.count };
    }
  });
  ctx.chests[cKey] = { slots };
}

export function applyOverworldStructures(
  chunk: Uint8Array,
  cx: number,
  cy: number,
  ctx: StructureContext
): void {
  const wxStart = cx * CHUNK_SIZE;
  const wyStart = cy * CHUNK_SIZE;
  const midWx = wxStart + 8;
  const centerBiome = ctx.getBiomeAt(midWx, DimensionId.Overworld);
  const centerSurf = ctx.getSurfaceHeight(midWx, DimensionId.Overworld);

  // 1. VILLAGES (4-chunk settlement every 22 chunks on non-ocean/non-mountain ground)
  const modV = posMod(cx, 22);
  if (
    modV >= 5 &&
    modV <= 8 &&
    Math.abs(cx) >= 3 &&
    centerBiome !== BiomeType.Ocean &&
    centerBiome !== BiomeType.Mountains &&
    centerBiome !== BiomeType.MushroomFields &&
    centerSurf <= 84
  ) {
    const isDesert = centerBiome === BiomeType.Desert;
    const isSnow = centerBiome === BiomeType.Snow || centerBiome === BiomeType.Taiga;
    const wall = isDesert ? BlockId.Sandstone : isSnow ? BlockId.SpruceWood : BlockId.Planks;
    const frame = isDesert ? BlockId.Terracotta : isSnow ? BlockId.Cobblestone : BlockId.OakWood;
    const roof = isDesert ? BlockId.Sandstone : BlockId.OakStairs;
    const groundY = ctx.getSurfaceHeight(midWx, DimensionId.Overworld);

    if (wyStart <= groundY + 4 && wyStart + CHUNK_SIZE >= groundY - 12) {
      // Flatten foundation & clear above
      for (let lx = 1; lx < 15; lx++) {
        const wx = wxStart + lx;
        for (let ly = 0; ly < CHUNK_SIZE; ly++) {
          const wy = wyStart + ly;
          if (wy >= groundY && wy <= groundY + 3) {
            setCell(chunk, lx, ly, isDesert ? BlockId.Sandstone : BlockId.Cobblestone);
          } else if (wy < groundY && wy >= groundY - 10) {
            setCell(chunk, lx, ly, BlockId.Air);
          }
        }

        if (modV === 5) {
          // Villager House
          for (let wy = groundY - 5; wy <= groundY - 1; wy++) {
            if (wy < wyStart || wy >= wyStart + CHUNK_SIZE) continue;
            const ly = wy - wyStart;
            if (lx === 3 || lx === 12) {
              if (wy === groundY - 1 || wy === groundY - 2) {
                setCell(chunk, lx, ly, BlockId.OakDoorClosed);
              } else {
                setCell(chunk, lx, ly, frame);
              }
            } else if (lx > 3 && lx < 12) {
              if (wy === groundY - 5) setCell(chunk, lx, ly, roof);
              else if (wy === groundY - 3 && (lx === 6 || lx === 9)) setCell(chunk, lx, ly, BlockId.Glass);
              else if (wy === groundY - 4) setCell(chunk, lx, ly, wall);
            }
          }
          if (lx === 8 && groundY - 1 >= wyStart && groundY - 1 < wyStart + CHUNK_SIZE) {
            setCell(chunk, lx, groundY - 1 - wyStart, BlockId.Chest);
            ensureChest(ctx, DimensionId.Overworld, wx, groundY - 1, [
              { id: 'bread', count: 5 },
              { id: 'emerald', count: 3 },
              { id: 'wheat_seeds', count: 6 },
              { id: 'apple', count: 4 },
            ]);
          }
          if (lx === 5 && groundY - 4 >= wyStart && groundY - 4 < wyStart + CHUNK_SIZE) {
            setCell(chunk, lx, groundY - 4 - wyStart, BlockId.Lantern);
          }
        } else if (modV === 6) {
          // Irrigated Village Farm
          const wy = groundY;
          if (wy >= wyStart && wy < wyStart + CHUNK_SIZE) {
            const ly = wy - wyStart;
            if (lx === 2 || lx === 13) setCell(chunk, lx, ly, BlockId.OakWood);
            else if (lx === 7 || lx === 8) setCell(chunk, lx, ly, BlockId.Water);
            else if (lx > 2 && lx < 13) setCell(chunk, lx, ly, BlockId.Farmland);
          }
          const cropY = groundY - 1;
          if (cropY >= wyStart && cropY < wyStart + CHUNK_SIZE && lx > 2 && lx < 13 && lx !== 7 && lx !== 8) {
            const cId = lx < 7 ? BlockId.WheatCrop : lx < 11 ? BlockId.CarrotCrop : BlockId.PotatoCrop;
            setCell(chunk, lx, cropY - wyStart, cId);
            ctx.crops[`${DimensionId.Overworld}:${wx},${cropY}`] = 3;
          }
        } else if (modV === 7) {
          // Blacksmith Forge
          for (let wy = groundY - 5; wy <= groundY - 1; wy++) {
            if (wy < wyStart || wy >= wyStart + CHUNK_SIZE) continue;
            const ly = wy - wyStart;
            if (lx === 3 || lx === 12) {
              setCell(chunk, lx, ly, wy >= groundY - 2 && lx === 3 ? BlockId.OakDoorClosed : BlockId.Cobblestone);
            } else if (lx > 3 && lx < 12 && wy === groundY - 5) {
              setCell(chunk, lx, ly, BlockId.CobblestoneSlab);
            }
          }
          if (groundY - 1 >= wyStart && groundY - 1 < wyStart + CHUNK_SIZE) {
            const ly = groundY - 1 - wyStart;
            if (lx === 5) setCell(chunk, lx, ly, BlockId.BlastFurnace);
            if (lx === 7) setCell(chunk, lx, ly, BlockId.Anvil);
            if (lx === 10) {
              setCell(chunk, lx, ly, BlockId.Chest);
              ensureChest(ctx, DimensionId.Overworld, wx, groundY - 1, [
                { id: 'iron_ingot', count: 6 },
                { id: 'iron_pickaxe', count: 1 },
                { id: 'bread', count: 4 },
                { id: 'obsidian', count: 3 },
                { id: 'emerald', count: 4 },
              ]);
            }
          }
        } else if (modV === 8) {
          // Village Church / Watchtower
          for (let wy = groundY - 8; wy <= groundY - 1; wy++) {
            if (wy < wyStart || wy >= wyStart + CHUNK_SIZE) continue;
            const ly = wy - wyStart;
            if (lx === 5 || lx === 10) {
              setCell(chunk, lx, ly, wy >= groundY - 2 && lx === 5 ? BlockId.OakDoorClosed : BlockId.StoneBricks);
            } else if (lx > 5 && lx < 10) {
              if (wy === groundY - 8) setCell(chunk, lx, ly, BlockId.StoneBrickSlab);
              else if (wy === groundY - 7 && (lx === 7 || lx === 8)) setCell(chunk, lx, ly, BlockId.GoldBlock);
              else if (wy === groundY - 4 && (lx === 7 || lx === 8)) setCell(chunk, lx, ly, BlockId.Lantern);
            }
          }
        }
      }
    }
  }

  // 2. DESERT TEMPLE (mod29 === 11)
  if (centerBiome === BiomeType.Desert && posMod(cx, 29) === 11) {
    const baseY = centerSurf;
    if (wyStart <= baseY + 8 && wyStart + CHUNK_SIZE >= baseY - 10) {
      for (let lx = 2; lx <= 13; lx++) {
        const wx = wxStart + lx;
        const distCenter = Math.abs(lx - 7.5);
        const roofY = baseY - Math.round(9 - distCenter);
        for (let ly = 0; ly < CHUNK_SIZE; ly++) {
          const wy = wyStart + ly;
          if (wy >= roofY && wy <= baseY + 6) {
            const isChamber = lx >= 5 && lx <= 10 && wy >= baseY - 4 && wy <= baseY - 1;
            const isVault = lx >= 6 && lx <= 9 && wy >= baseY + 2 && wy <= baseY + 5;
            if (isChamber || isVault) {
              setCell(chunk, lx, ly, BlockId.Air);
            } else if (wy === roofY || wy === baseY) {
              setCell(chunk, lx, ly, (lx + wy) % 3 === 0 ? BlockId.Terracotta : BlockId.Sandstone);
            } else {
              setCell(chunk, lx, ly, BlockId.Sandstone);
            }
          }
          if (wy === baseY + 1 && (lx === 7 || lx === 8)) {
            setCell(chunk, lx, ly, BlockId.PressurePlateOff);
          }
          if (wy === baseY + 2 && (lx === 7 || lx === 8)) {
            setCell(chunk, lx, ly, BlockId.TNT);
          }
          if (wy === baseY + 5 && (lx === 6 || lx === 9)) {
            setCell(chunk, lx, ly, BlockId.Chest);
            ensureChest(ctx, DimensionId.Overworld, wx, wy, [
              { id: 'diamond', count: 2 },
              { id: 'emerald', count: 5 },
              { id: 'gold_ingot', count: 6 },
              { id: 'golden_apple', count: 1 },
              { id: 'saddle', count: 1 },
              { id: 'bone', count: 7 },
            ]);
          }
        }
      }
    }
  }

  // 3. JUNGLE TEMPLE (mod29 === 14)
  if (centerBiome === BiomeType.Jungle && posMod(cx, 29) === 14) {
    const baseY = centerSurf;
    if (wyStart <= baseY + 2 && wyStart + CHUNK_SIZE >= baseY - 8) {
      for (let lx = 3; lx <= 12; lx++) {
        const wx = wxStart + lx;
        for (let ly = 0; ly < CHUNK_SIZE; ly++) {
          const wy = wyStart + ly;
          if (wy >= baseY - 7 && wy <= baseY) {
            const wall = lx === 3 || lx === 12 || wy === baseY || wy === baseY - 7;
            setCell(chunk, lx, ly, wall ? (hash2D(wx, wy, ctx.seed + 31) > 0.45 ? BlockId.MossyCobblestone : BlockId.Cobblestone) : BlockId.Air);
            if (wy === baseY - 1 && lx === 5) setCell(chunk, lx, ly, BlockId.LeverOff);
            if (wy === baseY - 1 && lx === 6) setCell(chunk, lx, ly, BlockId.RedstoneWireOff);
            if (wy === baseY - 1 && lx === 7) {
              setCell(chunk, lx, ly, BlockId.Dispenser);
              ensureChest(ctx, DimensionId.Overworld, wx, wy, [{ id: 'arrow', count: 12 }]);
            }
            if (wy === baseY - 1 && lx === 10) {
              setCell(chunk, lx, ly, BlockId.Chest);
              ensureChest(ctx, DimensionId.Overworld, wx, wy, [
                { id: 'emerald', count: 6 },
                { id: 'diamond', count: 2 },
                { id: 'gold_ingot', count: 4 },
                { id: 'bamboo', count: 8 },
              ]);
            }
          }
        }
      }
    }
  }

  // 4. OCEAN MONUMENT (Ocean, mod31 === 17)
  if (centerBiome === BiomeType.Ocean && posMod(cx, 31) === 17 && cy >= 5 && cy <= 7) {
    const baseY = Math.min(108, centerSurf);
    for (let lx = 1; lx <= 14; lx++) {
      const wx = wxStart + lx;
      for (let ly = 0; ly < CHUNK_SIZE; ly++) {
        const wy = wyStart + ly;
        if (wy >= baseY - 10 && wy <= baseY) {
          const isOuter = lx === 1 || lx === 14 || wy === baseY - 10 || wy === baseY;
          const isCore = lx >= 6 && lx <= 9 && wy >= baseY - 6 && wy <= baseY - 3;
          if (isOuter) {
            setCell(chunk, lx, ly, (lx + wy) % 4 === 0 ? BlockId.SeaLantern : BlockId.Prismarine);
          } else if (isCore) {
            setCell(chunk, lx, ly, BlockId.GoldBlock);
          } else {
            setCell(chunk, lx, ly, BlockId.Water);
          }
        }
      }
    }
  }

  // 5. SHIPWRECK (Ocean, mod23 === 9)
  if (centerBiome === BiomeType.Ocean && posMod(cx, 23) === 9 && cy >= 5 && cy <= 7) {
    const floorY = centerSurf;
    for (let lx = 2; lx <= 13; lx++) {
      const wx = wxStart + lx;
      for (let ly = 0; ly < CHUNK_SIZE; ly++) {
        const wy = wyStart + ly;
        if (wy === floorY || wy === floorY - 4) {
          setCell(chunk, lx, ly, BlockId.Planks);
        } else if (wy > floorY - 4 && wy < floorY) {
          if (lx === 2 || lx === 13) setCell(chunk, lx, ly, BlockId.OakWood);
          else if (lx === 7 && wy === floorY - 5) setCell(chunk, lx, ly, BlockId.OakFence);
          else setCell(chunk, lx, ly, BlockId.Water);
        }
        if (lx === 9 && wy === floorY - 1) {
          setCell(chunk, lx, ly, BlockId.Chest);
          ensureChest(ctx, DimensionId.Overworld, wx, wy, [
            { id: 'nautilus_shell', count: 2 },
            { id: 'prismarine_shard', count: 5 },
            { id: 'emerald', count: 4 },
            { id: 'iron_ingot', count: 8 },
            { id: 'raw_cod', count: 6 },
          ]);
        }
      }
    }
  }

  // 6. BURIED TREASURE (Near Ocean/Shore at mod19 === 13)
  if (posMod(cx, 19) === 13 && centerSurf >= 82 && centerSurf <= 88) {
    const ty = centerSurf + 3;
    if (ty >= wyStart && ty < wyStart + CHUNK_SIZE) {
      const wx = wxStart + 8;
      setCell(chunk, 8, ty - wyStart, BlockId.Chest);
      ensureChest(ctx, DimensionId.Overworld, wx, ty, [
        { id: 'diamond', count: 3 },
        { id: 'emerald', count: 6 },
        { id: 'gold_ingot', count: 8 },
        { id: 'nautilus_shell', count: 1 },
        { id: 'cooked_salmon', count: 4 },
      ]);
    }
  }

  // 7. WOODLAND MANSION (Dark Forest, mod37 === 19..20)
  const modM = posMod(cx, 37);
  if (centerBiome === BiomeType.DarkForest && (modM === 19 || modM === 20)) {
    const baseY = ctx.getSurfaceHeight(midWx, DimensionId.Overworld);
    if (wyStart <= baseY + 1 && wyStart + CHUNK_SIZE >= baseY - 12) {
      for (let lx = 0; lx < CHUNK_SIZE; lx++) {
        const wx = wxStart + lx;
        for (let ly = 0; ly < CHUNK_SIZE; ly++) {
          const wy = wyStart + ly;
          if (wy >= baseY - 11 && wy <= baseY) {
            const isFloor = wy === baseY || wy === baseY - 5 || wy === baseY - 10;
            const isOuterWall = (modM === 19 && lx === 1) || (modM === 20 && lx === 14);
            if (isFloor) {
              setCell(chunk, lx, ly, wy === baseY ? BlockId.Cobblestone : BlockId.DarkOakWood);
            } else if (isOuterWall) {
              setCell(chunk, lx, ly, wy === baseY - 2 ? BlockId.OakDoorClosed : BlockId.DarkOakWood);
            } else if (wy === baseY - 1 && lx >= 4 && lx <= 11) {
              setCell(chunk, lx, ly, BlockId.RedWool);
            } else {
              setCell(chunk, lx, ly, BlockId.Air);
            }
            if (wy === baseY - 3 && (lx === 5 || lx === 11)) {
              setCell(chunk, lx, ly, BlockId.Lantern);
            }
            if (modM === 20 && wy === baseY - 6 && lx === 8) {
              setCell(chunk, lx, ly, BlockId.Chest);
              ensureChest(ctx, DimensionId.Overworld, wx, wy, [
                { id: 'emerald', count: 7 },
                { id: 'diamond', count: 2 },
                { id: 'golden_apple', count: 2 },
                { id: 'enchanted_book', count: 1 },
              ]);
            }
          }
        }
      }
    }
  }

  // 8. PILLAGER OUTPOST (Plains / Savanna / Taiga, mod27 === 20)
  if (
    (centerBiome === BiomeType.Plains || centerBiome === BiomeType.Savanna || centerBiome === BiomeType.Taiga) &&
    posMod(cx, 27) === 20 &&
    Math.abs(cx) >= 5
  ) {
    const baseY = centerSurf;
    if (wyStart <= baseY + 1 && wyStart + CHUNK_SIZE >= baseY - 14) {
      for (let lx = 5; lx <= 10; lx++) {
        const wx = wxStart + lx;
        for (let ly = 0; ly < CHUNK_SIZE; ly++) {
          const wy = wyStart + ly;
          if (wy >= baseY - 12 && wy <= baseY) {
            if (wy === baseY || wy === baseY - 6 || wy === baseY - 11) {
              setCell(chunk, lx, ly, BlockId.Planks);
            } else if (lx === 5 || lx === 10) {
              setCell(chunk, lx, ly, wy >= baseY - 2 ? BlockId.OakDoorClosed : BlockId.DarkOakWood);
            } else {
              setCell(chunk, lx, ly, BlockId.Air);
            }
            if (wy === baseY - 12 && lx === 8) {
              setCell(chunk, lx, ly, BlockId.Chest);
              ensureChest(ctx, DimensionId.Overworld, wx, wy, [
                { id: 'crossbow', count: 1 },
                { id: 'arrow', count: 16 },
                { id: 'emerald', count: 4 },
                { id: 'iron_ingot', count: 5 },
              ]);
            }
          }
        }
      }
    }
  }

  // 9. ANCIENT CITY (Deep Deepslate Y = 160..172 at mod33 === 15)
  if (posMod(cx, 33) === 15 && cy === 10) {
    for (let lx = 1; lx <= 14; lx++) {
      const wx = wxStart + lx;
      for (let ly = 0; ly < CHUNK_SIZE; ly++) {
        const wy = wyStart + ly;
        if (wy >= 162 && wy <= 171) {
          const border = wy === 162 || wy === 171 || lx === 1 || lx === 14;
          if (border) {
            setCell(chunk, lx, ly, (lx + wy) % 3 === 0 ? BlockId.Obsidian : BlockId.Deepslate);
          } else if (wy === 170 && lx >= 4 && lx <= 11) {
            setCell(chunk, lx, ly, BlockId.BlueWool);
          } else {
            setCell(chunk, lx, ly, BlockId.Air);
          }
          if (wy === 165 && (lx === 4 || lx === 11)) {
            setCell(chunk, lx, ly, BlockId.Lantern);
          }
          if (wy === 170 && lx === 8) {
            setCell(chunk, lx, ly, BlockId.Chest);
            ensureChest(ctx, DimensionId.Overworld, wx, wy, [
              { id: 'diamond', count: 4 },
              { id: 'netherite_scrap', count: 1 },
              { id: 'golden_apple', count: 2 },
              { id: 'enchanted_book', count: 1 },
              { id: 'lapis_lazuli', count: 8 },
            ]);
          }
        }
      }
    }
  }
}

export function applyNetherStructures(
  chunk: Uint8Array,
  cx: number,
  cy: number,
  ctx: StructureContext
): void {
  const wxStart = cx * CHUNK_SIZE;
  const wyStart = cy * CHUNK_SIZE;

  // Nether Bastion Remnant (mod17 === 7..8, Y = 104..118)
  const modB = posMod(cx, 17);
  if ((modB === 7 || modB === 8) && (cy === 6 || cy === 7)) {
    const floorY = 116;
    for (let lx = 0; lx < CHUNK_SIZE; lx++) {
      const wx = wxStart + lx;
      for (let ly = 0; ly < CHUNK_SIZE; ly++) {
        const wy = wyStart + ly;
        if (wy >= 104 && wy <= floorY) {
          const isOuter = wy === floorY || wy === 104 || (modB === 7 && lx === 0) || (modB === 8 && lx === 15);
          if (isOuter) {
            setCell(chunk, lx, ly, BlockId.Blackstone);
          } else {
            setCell(chunk, lx, ly, BlockId.Air);
          }
          if (modB === 7 && wy === floorY - 1 && lx >= 5 && lx <= 8) {
            setCell(chunk, lx, ly, BlockId.GoldBlock);
          }
          if (modB === 8 && wy === floorY - 1 && lx >= 3 && lx <= 6) {
            setCell(chunk, lx, ly, BlockId.SoulSand);
          }
          if (modB === 8 && wy === floorY - 2 && lx >= 3 && lx <= 6) {
            setCell(chunk, lx, ly, BlockId.NetherWartCrop);
            ctx.crops[`${DimensionId.Nether}:${wx},${wy}`] = 3;
          }
          if (modB === 8 && wy === floorY - 1 && lx === 10) {
            setCell(chunk, lx, ly, BlockId.Chest);
            ensureChest(ctx, DimensionId.Nether, wx, wy, [
              { id: 'netherite_scrap', count: 2 },
              { id: 'gold_block', count: 2 },
              { id: 'obsidian', count: 8 },
              { id: 'nether_wart', count: 6 },
              { id: 'crossbow', count: 1 },
              { id: 'arrow', count: 14 },
            ]);
          }
        }
      }
    }
  }
}

export function getStructureEntityHintsInChunk(
  cx: number,
  dim: DimensionId,
  ctx: StructureContext
): StructureEntityHint[] {
  const hints: StructureEntityHint[] = [];
  const wxStart = cx * CHUNK_SIZE;
  const midWx = wxStart + 8;

  if (dim === DimensionId.Overworld) {
    const biome = ctx.getBiomeAt(midWx, DimensionId.Overworld);
    const surf = ctx.getSurfaceHeight(midWx, DimensionId.Overworld);
    const modV = posMod(cx, 22);
    if (
      modV >= 5 &&
      modV <= 8 &&
      Math.abs(cx) >= 3 &&
      biome !== BiomeType.Ocean &&
      biome !== BiomeType.Mountains &&
      biome !== BiomeType.MushroomFields &&
      surf <= 84
    ) {
      const prof: VillagerProfession =
        modV === 5 ? 'farmer' : modV === 6 ? 'fletcher' : modV === 7 ? 'blacksmith' : hash1D(cx, ctx.seed + 77) > 0.5 ? 'librarian' : 'cleric';
      hints.push({ dim, type: MobType.Villager, x: midWx + 0.5, y: surf - 2, profession: prof });
    }
    if (biome === BiomeType.Ocean && posMod(cx, 31) === 17) {
      hints.push({ dim, type: MobType.Guardian, x: wxStart + 6, y: Math.min(108, surf) - 5 });
      hints.push({ dim, type: MobType.Guardian, x: wxStart + 10, y: Math.min(108, surf) - 5 });
    }
    if (biome === BiomeType.DarkForest && posMod(cx, 37) === 19) {
      hints.push({ dim, type: MobType.Pillager, x: wxStart + 8, y: surf - 2 });
      hints.push({ dim, type: MobType.Witch, x: wxStart + 11, y: surf - 2 });
    }
    if ((biome === BiomeType.Plains || biome === BiomeType.Savanna || biome === BiomeType.Taiga) && posMod(cx, 27) === 20 && Math.abs(cx) >= 5) {
      hints.push({ dim, type: MobType.Pillager, x: wxStart + 7.5, y: surf - 8 });
      hints.push({ dim, type: MobType.Pillager, x: wxStart + 4.5, y: surf - 2 });
    }
  } else if (dim === DimensionId.Nether) {
    const modB = posMod(cx, 17);
    if (modB === 7 || modB === 8) {
      hints.push({ dim, type: MobType.Piglin, x: wxStart + 8, y: 113 });
    }
  }

  return hints;
}
