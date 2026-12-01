import { Difficulty, DimensionId, GameMode, PlayerSkinId, PlayerState, WorldSaveData, WorldSaveMeta } from './types';
import { SEA_LEVEL, World } from './worldGen';

const DB_NAME = 'craftlands_2d_db';
const DB_VERSION = 1;
const STORE_NAME = 'worlds';

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function listWorlds(): Promise<WorldSaveMeta[]> {
  try {
    const db = await openDB();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const rows = (req.result as WorldSaveData[]) || [];
        const metas: WorldSaveMeta[] = rows.map((w) => ({
          id: w.id,
          name: w.name,
          seed: w.seed,
          gameMode: w.gameMode,
          difficulty: w.difficulty ?? 'normal',
          createdAt: w.createdAt,
          updatedAt: w.updatedAt,
          dayCount: w.dayCount,
        }));
        metas.sort((a, b) => b.updatedAt - a.updatedAt);
        resolve(metas);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export async function saveWorld(data: WorldSaveData): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(data);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export async function loadWorld(id: string): Promise<WorldSaveData | null> {
  try {
    const db = await openDB();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(id);
      req.onsuccess = () => {
        const res = (req.result as WorldSaveData) || null;
        if (res) {
          if (!res.player.dim) res.player.dim = DimensionId.Overworld;
          if (res.player.xp === undefined) res.player.xp = 0;
          if (res.player.xpLevel === undefined) res.player.xpLevel = 0;
          if (res.player.offhand === undefined) res.player.offhand = null;
          if (!res.player.skinId) res.player.skinId = 'steve';
          if (!res.player.effects) res.player.effects = [];
          if (res.player.fireTimer === undefined) res.player.fireTimer = 0;
          if (!res.difficulty) res.difficulty = 'normal';
          if (!res.weather) res.weather = 'clear';
          if (!res.saplings) res.saplings = {};
          if (!res.brewingStands) res.brewingStands = {};
          if (!res.crops) res.crops = {};
          if (!res.spawners) res.spawners = {};
        }
        resolve(res);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

export async function deleteWorld(id: string): Promise<void> {
  try {
    const db = await openDB();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.delete(id);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    // Ignore
  }
}

export function hashSeedString(input: string): number {
  const trimmed = input.trim();
  if (!trimmed) {
    return Math.floor(Math.random() * 2147483647) + 1;
  }
  const num = Number(trimmed);
  if (!Number.isNaN(num) && Number.isFinite(num)) {
    return Math.abs(Math.floor(num)) || 1;
  }
  let h = 2166136261;
  for (let i = 0; i < trimmed.length; i++) {
    h ^= trimmed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h) || 1;
}

export function createNewWorldData(
  name: string,
  seedInput: string,
  gameMode: GameMode,
  difficulty: Difficulty = 'normal',
  skinId: PlayerSkinId = 'steve'
): WorldSaveData {
  const seed = hashSeedString(seedInput);
  const tempWorld = new World(seed);
  let spawnX = 4;
  for (let x = -8; x <= 12; x++) {
    const sy = tempWorld.getSurfaceHeight(x, DimensionId.Overworld);
    if (sy <= SEA_LEVEL - 1) {
      spawnX = x;
      break;
    }
  }
  const spawnY = tempWorld.getSurfaceHeight(spawnX, DimensionId.Overworld) - 2.2;

  const inventory = new Array(36).fill(null);
  if (gameMode === 'survival' || gameMode === 'adventure') {
    inventory[0] = { id: 'wood_pickaxe', count: 1, durability: 60 };
    inventory[1] = { id: 'torch', count: 6 };
    inventory[2] = { id: 'apple', count: 3 };
  } else if (gameMode === 'creative') {
    inventory[0] = { id: 'netherite_pickaxe', count: 1, durability: 2031 };
    inventory[1] = { id: 'netherite_sword', count: 1, durability: 2031 };
    inventory[2] = { id: 'obsidian', count: 64 };
    inventory[3] = { id: 'flint_and_steel', count: 1, durability: 64 };
    inventory[4] = { id: 'ender_eye', count: 16 };
    inventory[5] = { id: 'planks', count: 64 };
    inventory[6] = { id: 'glass', count: 64 };
    inventory[7] = { id: 'torch', count: 64 };
    inventory[8] = { id: 'crafting_table', count: 64 };
  }

  const player: PlayerState = {
    x: spawnX + 0.5,
    y: spawnY,
    vx: 0,
    vy: 0,
    width: 0.65,
    height: 1.75,
    dim: DimensionId.Overworld,
    facing: 1,
    onGround: false,
    inWater: false,
    inLava: false,
    flying: gameMode === 'creative' || gameMode === 'spectator',
    sprinting: false,
    sneaking: false,
    hp: 20,
    maxHp: 20,
    hunger: 20,
    maxHunger: 20,
    saturation: 5,
    oxygen: 10,
    maxOxygen: 10,
    xp: 0,
    xpLevel: 0,
    selectedSlot: 0,
    inventory,
    armor: [null, null, null, null],
    offhand: null,
    skinId,
    effects: [],
    fireTimer: 0,
    ridingMobUid: null,
    hurtTimer: 0,
    swingTimer: 0,
    walkCycle: 0,
    spawnX: spawnX + 0.5,
    spawnY,
    fallStartY: spawnY,
    score: 0,
  };

  const now = Date.now();
  return {
    id: `world_${now}_${Math.floor(Math.random() * 10000)}`,
    name: name.trim() || 'New World',
    seed,
    gameMode,
    difficulty,
    createdAt: now,
    updatedAt: now,
    dayCount: 1,
    timeOfDay: 0.18,
    weather: 'clear',
    player,
    modifiedChunks: {},
    furnaces: {},
    chests: {},
    brewingStands: {},
    saplings: {},
    crops: {},
    spawners: {},
    dragonDefeated: false,
  };
}

export function exportWorldBackup(data: WorldSaveData): string {
  return JSON.stringify(data, null, 2);
}

export async function importWorldBackup(jsonText: string): Promise<WorldSaveData | null> {
  try {
    const parsed = JSON.parse(jsonText) as Partial<WorldSaveData>;
    if (typeof parsed.seed !== 'number' || !parsed.player) return null;
    const now = Date.now();
    const restoredMode: GameMode =
      parsed.gameMode === 'creative' || parsed.gameMode === 'adventure' || parsed.gameMode === 'spectator'
        ? parsed.gameMode
        : 'survival';
    const restored: WorldSaveData = {
      id: `world_${now}_${Math.floor(Math.random() * 10000)}`,
      name: (parsed.name || 'Restored World') + ' (Backup)',
      seed: parsed.seed,
      gameMode: restoredMode,
      difficulty: parsed.difficulty ?? 'normal',
      createdAt: parsed.createdAt || now,
      updatedAt: now,
      dayCount: parsed.dayCount || 1,
      timeOfDay: parsed.timeOfDay ?? 0.18,
      weather: parsed.weather ?? 'clear',
      player: {
        ...parsed.player,
        dim: parsed.player.dim || DimensionId.Overworld,
        xp: parsed.player.xp ?? 0,
        xpLevel: parsed.player.xpLevel ?? 0,
        offhand: parsed.player.offhand ?? null,
        skinId: parsed.player.skinId ?? 'steve',
        effects: parsed.player.effects ?? [],
        fireTimer: parsed.player.fireTimer ?? 0,
      },
      modifiedChunks: parsed.modifiedChunks || {},
      furnaces: parsed.furnaces || {},
      chests: parsed.chests || {},
      brewingStands: parsed.brewingStands || {},
      saplings: parsed.saplings || {},
      crops: parsed.crops || {},
      spawners: parsed.spawners || {},
      dragonDefeated: Boolean(parsed.dragonDefeated),
    };
    await saveWorld(restored);
    return restored;
  } catch {
    return null;
  }
}
