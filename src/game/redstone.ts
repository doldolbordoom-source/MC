import { BlockId, DimensionId, ItemStack } from './types';
import { getBlockDef } from './blocks';
import { World } from './worldGen';

export interface RedstoneBlockChange {
  dim: DimensionId;
  wx: number;
  wy: number;
  id: BlockId;
}

export interface RedstoneEvalResult {
  changes: RedstoneBlockChange[];
  tntTriggers: { dim: DimensionId; wx: number; wy: number }[];
  dispenseTriggers: { dim: DimensionId; wx: number; wy: number; item: ItemStack; isDispenser: boolean }[];
}

const UNPUSHABLE = new Set<BlockId>([
  BlockId.Bedrock,
  BlockId.Obsidian,
  BlockId.Spawner,
  BlockId.EndPortalFrame,
  BlockId.EndPortalFrameActive,
  BlockId.EndPortal,
  BlockId.EndGateway,
  BlockId.PistonHead,
  BlockId.Chest,
  BlockId.Furnace,
  BlockId.BlastFurnace,
  BlockId.Smoker,
  BlockId.BrewingStand,
  BlockId.EnchantingTable,
]);

export class RedstoneManager {
  public timedSwitches = new Map<string, number>(); // key -> remaining seconds
  private poweredSet = new Set<string>(); // keys currently powered (for rising-edge triggers)
  private hopperTimer = 0;

  public triggerTimedBlock(dim: DimensionId, wx: number, wy: number, durationSec: number) {
    this.timedSwitches.set(`${dim}:${wx},${wy}`, durationSec);
  }

  public tick(world: World, dt: number): RedstoneEvalResult {
    const result: RedstoneEvalResult = {
      changes: [],
      tntTriggers: [],
      dispenseTriggers: [],
    };

    // 1. Timed switches (StoneButtonOn, Observer pulse)
    for (const [key, rem] of this.timedSwitches.entries()) {
      const next = rem - dt;
      if (next <= 0) {
        this.timedSwitches.delete(key);
        const colon = key.indexOf(':');
        const dim = key.slice(0, colon) as DimensionId;
        const [wxStr, wyStr] = key.slice(colon + 1).split(',');
        const wx = Number(wxStr);
        const wy = Number(wyStr);
        const cur = world.getBlock(wx, wy, dim);
        if (cur === BlockId.StoneButtonOn) {
          world.setBlock(wx, wy, BlockId.StoneButtonOff, dim);
          result.changes.push({ dim, wx, wy, id: BlockId.StoneButtonOff });
          const r = this.evaluateAround(world, dim, wx, wy);
          result.changes.push(...r.changes);
          result.tntTriggers.push(...r.tntTriggers);
          result.dispenseTriggers.push(...r.dispenseTriggers);
        } else if (cur === BlockId.Observer) {
          const r = this.evaluateAround(world, dim, wx, wy);
          result.changes.push(...r.changes);
          result.tntTriggers.push(...r.tntTriggers);
          result.dispenseTriggers.push(...r.dispenseTriggers);
        }
      } else {
        this.timedSwitches.set(key, next);
      }
    }

    // 2. Hopper periodic item transfer (every 0.65s)
    this.hopperTimer += dt;
    if (this.hopperTimer >= 0.65) {
      this.hopperTimer = 0;
      for (const [posKey, chest] of Object.entries(world.chests)) {
        const colon = posKey.indexOf(':');
        const dim = posKey.slice(0, colon) as DimensionId;
        const [wxStr, wyStr] = posKey.slice(colon + 1).split(',');
        const wx = Number(wxStr);
        const wy = Number(wyStr);
        if (world.getBlock(wx, wy, dim) !== BlockId.Hopper) continue;

        // Pull from chest above (wy - 1)
        const aboveChest = world.chests[`${dim}:${wx},${wy - 1}`];
        if (aboveChest) {
          const srcIdx = aboveChest.slots.findIndex((s) => s !== null && s.count > 0);
          if (srcIdx >= 0) {
            const item = aboveChest.slots[srcIdx]!;
            if (this.insertIntoContainer(chest.slots, { ...item, count: 1 })) {
              item.count -= 1;
              if (item.count <= 0) aboveChest.slots[srcIdx] = null;
            }
          }
        }

        // Push into chest/furnace below (wy + 1)
        const srcIdx = chest.slots.findIndex((s) => s !== null && s.count > 0);
        if (srcIdx >= 0) {
          const item = chest.slots[srcIdx]!;
          const belowKey = `${dim}:${wx},${wy + 1}`;
          const belowChest = world.chests[belowKey];
          const belowFurnace = world.furnaces[belowKey];
          if (belowChest && this.insertIntoContainer(belowChest.slots, { ...item, count: 1 })) {
            item.count -= 1;
            if (item.count <= 0) chest.slots[srcIdx] = null;
          } else if (belowFurnace) {
            if (!belowFurnace.input) {
              belowFurnace.input = { ...item, count: 1 };
              item.count -= 1;
              if (item.count <= 0) chest.slots[srcIdx] = null;
            } else if (belowFurnace.input.id === item.id && belowFurnace.input.count < 64) {
              belowFurnace.input.count += 1;
              item.count -= 1;
              if (item.count <= 0) chest.slots[srcIdx] = null;
            }
          }
        }
      }
    }

    return result;
  }

  private insertIntoContainer(slots: (ItemStack | null)[], single: ItemStack): boolean {
    for (let i = 0; i < slots.length; i++) {
      const s = slots[i];
      if (s && s.id === single.id && s.count < 64 && !s.durability && !s.enchants && !s.potion) {
        s.count += single.count;
        return true;
      }
    }
    for (let i = 0; i < slots.length; i++) {
      if (!slots[i]) {
        slots[i] = single;
        return true;
      }
    }
    return false;
  }

  public notifyBlockChanged(world: World, dim: DimensionId, wx: number, wy: number): RedstoneEvalResult {
    // Check adjacent Observers
    const dirs = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];
    for (const [dx, dy] of dirs) {
      if (world.getBlock(wx + dx, wy + dy, dim) === BlockId.Observer) {
        this.timedSwitches.set(`${dim}:${wx + dx},${wy + dy}`, 0.35);
      }
    }
    return this.evaluateAround(world, dim, wx, wy);
  }

  public evaluateAround(world: World, dim: DimensionId, centerX: number, centerY: number): RedstoneEvalResult {
    const rad = 18;
    const minX = centerX - rad;
    const maxX = centerX + rad;
    const minY = Math.max(1, centerY - rad);
    const maxY = Math.min(190, centerY + rad);

    const powerMap = new Map<string, number>();
    const queue: { x: number; y: number; p: number }[] = [];
    const k = (x: number, y: number) => `${x},${y}`;

    const isContainerNonEmpty = (x: number, y: number): boolean => {
      const pk = `${dim}:${x},${y}`;
      const ch = world.chests[pk];
      if (ch && ch.slots.some((s) => s !== null && s.count > 0)) return true;
      const fn = world.furnaces[pk];
      if (fn && (fn.input || fn.fuel || fn.output)) return true;
      return false;
    };

    const setPower = (x: number, y: number, p: number) => {
      const key = k(x, y);
      if ((powerMap.get(key) ?? 0) < p) {
        powerMap.set(key, p);
        if (p > 1) queue.push({ x, y, p });
      }
    };

    // Pass 1: Gather direct emitters
    for (let x = minX; x <= maxX; x++) {
      for (let y = minY; y <= maxY; y++) {
        const b = world.getBlock(x, y, dim);
        if (
          b === BlockId.LeverOn ||
          b === BlockId.StoneButtonOn ||
          b === BlockId.PressurePlateOn ||
          b === BlockId.RedstoneTorchOn
        ) {
          setPower(x, y, 15);
        } else if (b === BlockId.Observer && this.timedSwitches.has(`${dim}:${x},${y}`)) {
          setPower(x, y, 15);
        } else if (b === BlockId.ComparatorOff || b === BlockId.ComparatorOn) {
          const hasContainer =
            isContainerNonEmpty(x - 1, y) ||
            isContainerNonEmpty(x + 1, y) ||
            isContainerNonEmpty(x, y - 1) ||
            isContainerNonEmpty(x, y + 1);
          if (hasContainer) setPower(x, y, 15);
        }
      }
    }

    // Pass 2: BFS signal spread through Redstone wire & Repeaters
    const dirs = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ];
    let head = 0;
    while (head < queue.length) {
      const cur = queue[head++];
      for (const [dx, dy] of dirs) {
        const nx = cur.x + dx;
        const ny = cur.y + dy;
        if (nx < minX || nx > maxX || ny < minY || ny > maxY) continue;
        const nb = world.getBlock(nx, ny, dim);
        if (nb === BlockId.RedstoneWireOff || nb === BlockId.RedstoneWireOn) {
          setPower(nx, ny, cur.p - 1);
        } else if (nb === BlockId.RepeaterOff || nb === BlockId.RepeaterOn) {
          setPower(nx, ny, 15);
        } else if (cur.p >= 2) {
          // Strong power passes into adjacent receiver blocks
          const pk = k(nx, ny);
          if ((powerMap.get(pk) ?? 0) < cur.p - 1) {
            powerMap.set(pk, cur.p - 1);
          }
        }
      }
    }

    const res: RedstoneEvalResult = { changes: [], tntTriggers: [], dispenseTriggers: [] };
    const setBlockAndTrack = (wx: number, wy: number, id: BlockId) => {
      if (world.getBlock(wx, wy, dim) !== id) {
        world.setBlock(wx, wy, id, dim);
        res.changes.push({ dim, wx, wy, id });
      }
    };

    // Pass 3: Apply state transitions & rising-edge device activations
    for (let x = minX; x <= maxX; x++) {
      for (let y = minY; y <= maxY; y++) {
        const b = world.getBlock(x, y, dim);
        const p = powerMap.get(k(x, y)) ?? 0;
        const neighborPowered =
          (powerMap.get(k(x - 1, y)) ?? 0) > 0 ||
          (powerMap.get(k(x + 1, y)) ?? 0) > 0 ||
          (powerMap.get(k(x, y - 1)) ?? 0) > 0 ||
          (powerMap.get(k(x, y + 1)) ?? 0) > 0;
        const isPowered = p > 0 || neighborPowered;
        const edgeKey = `${dim}:${x},${y}`;
        const wasPowered = this.poweredSet.has(edgeKey);

        if (b === BlockId.RedstoneWireOff && p > 0) setBlockAndTrack(x, y, BlockId.RedstoneWireOn);
        else if (b === BlockId.RedstoneWireOn && p === 0) setBlockAndTrack(x, y, BlockId.RedstoneWireOff);
        else if (b === BlockId.RepeaterOff && p > 0) setBlockAndTrack(x, y, BlockId.RepeaterOn);
        else if (b === BlockId.RepeaterOn && p === 0) setBlockAndTrack(x, y, BlockId.RepeaterOff);
        else if (b === BlockId.ComparatorOff && p > 0) setBlockAndTrack(x, y, BlockId.ComparatorOn);
        else if (b === BlockId.ComparatorOn && p === 0) setBlockAndTrack(x, y, BlockId.ComparatorOff);
        else if (b === BlockId.RedstoneLampOff && isPowered) setBlockAndTrack(x, y, BlockId.RedstoneLampOn);
        else if (b === BlockId.RedstoneLampOn && !isPowered) setBlockAndTrack(x, y, BlockId.RedstoneLampOff);
        else if (b === BlockId.OakDoorClosed && isPowered && !wasPowered) setBlockAndTrack(x, y, BlockId.OakDoorOpen);
        else if (b === BlockId.OakDoorOpen && !isPowered && wasPowered) setBlockAndTrack(x, y, BlockId.OakDoorClosed);
        else if (b === BlockId.OakTrapdoorClosed && isPowered && !wasPowered) setBlockAndTrack(x, y, BlockId.OakTrapdoorOpen);
        else if (b === BlockId.OakTrapdoorOpen && !isPowered && wasPowered) setBlockAndTrack(x, y, BlockId.OakTrapdoorClosed);
        else if (b === BlockId.TNT && isPowered) {
          setBlockAndTrack(x, y, BlockId.Air);
          res.tntTriggers.push({ dim, wx: x, wy: y });
        } else if ((b === BlockId.Piston || b === BlockId.StickyPiston) && isPowered && !wasPowered) {
          const front = world.getBlock(x + 1, y, dim);
          if (front === BlockId.Air || !getBlockDef(front).solid) {
            setBlockAndTrack(x + 1, y, BlockId.PistonHead);
          } else if (!UNPUSHABLE.has(front)) {
            const beyond = world.getBlock(x + 2, y, dim);
            if (beyond === BlockId.Air || !getBlockDef(beyond).solid) {
              setBlockAndTrack(x + 2, y, front);
              setBlockAndTrack(x + 1, y, BlockId.PistonHead);
            }
          }
        } else if ((b === BlockId.Piston || b === BlockId.StickyPiston) && !isPowered && wasPowered) {
          if (world.getBlock(x + 1, y, dim) === BlockId.PistonHead) {
            if (b === BlockId.StickyPiston) {
              const beyond = world.getBlock(x + 2, y, dim);
              if (beyond !== BlockId.Air && !UNPUSHABLE.has(beyond) && getBlockDef(beyond).solid) {
                setBlockAndTrack(x + 1, y, beyond);
                setBlockAndTrack(x + 2, y, BlockId.Air);
              } else {
                setBlockAndTrack(x + 1, y, BlockId.Air);
              }
            } else {
              setBlockAndTrack(x + 1, y, BlockId.Air);
            }
          }
        } else if ((b === BlockId.Dispenser || b === BlockId.Dropper) && isPowered && !wasPowered) {
          const chest = world.chests[edgeKey];
          if (chest) {
            const idx = chest.slots.findIndex((s) => s !== null && s.count > 0);
            if (idx >= 0) {
              const stack = chest.slots[idx]!;
              const single: ItemStack = { ...stack, count: 1 };
              stack.count -= 1;
              if (stack.count <= 0) chest.slots[idx] = null;
              res.dispenseTriggers.push({
                dim,
                wx: x,
                wy: y,
                item: single,
                isDispenser: b === BlockId.Dispenser,
              });
            }
          }
        }

        if (isPowered) this.poweredSet.add(edgeKey);
        else this.poweredSet.delete(edgeKey);
      }
    }

    return res;
  }
}
