import {
  ActiveModalType,
  BiomeType,
  BlockId,
  BrewingState,
  ChatMessage,
  Difficulty,
  DimensionId,
  DroppedItem,
  EnchantmentId,
  EndCrystalEntity,
  EnderDragonState,
  GameMode,
  HazardCloud,
  HUDState,
  ItemStack,
  MobEntity,
  MobType,
  Particle,
  PlayerSkinId,
  PlayerState,
  PotionType,
  ProjectileEntity,
  RemotePlayer,
  StatusEffectType,
  ToolCategory,
  VillagerProfession,
  WeatherType,
  WitherState,
  WorldSaveData,
} from './types';
import { getBlockDef } from './blocks';
import { getItemDef } from './items';
import { getSmeltResult, STONECUTTER_RECIPES } from './recipes';
import {
  combineAnvilItems,
  disenchantGrindstone,
  generateEnchantOffers,
  getBrewResult,
  getEfficiencyMultiplier,
  getFeatherFallingReduction,
  getFortuneExtraCount,
  getProtectionBonus,
  getSharpnessDamage,
  hasSilkTouch,
  PIGLIN_BARTER_DROPS,
  POTION_SPECS,
  shouldSkipDurabilityLoss,
  upgradeSmithingItem,
  VILLAGER_TRADES,
} from './enchanting';
import { RedstoneEvalResult, RedstoneManager } from './redstone';
import { getBlockTexture, getCrackTexture, getItemTexture } from './textures';
import {
  CHUNK_SIZE,
  END_ISLAND_Y,
  getSaplingForLeaves,
  getTreeKindForSapling,
  NETHER_LAVA_LEVEL,
  SEA_LEVEL,
  World,
  WORLD_HEIGHT,
} from './worldGen';
import {
  computeLightGrid,
  drawSkyAndParallax,
  drawWeatherOverlay,
  getLightAt,
  isNightTime,
  LightGrid,
} from './lighting';
import {
  allocUid,
  createEnderDragon,
  createMob,
  createWither,
  drawEndCrystal,
  drawEnderDragon,
  drawMob,
  drawWither,
  MOB_SPECS,
  MobTargetPlayer,
  updateEnderDragon,
  updateMobs,
  updateWither,
} from './mobs';
import { sound } from './audio';
import { saveWorld } from './storage';
import { JoinedRoomPayload, networkClient } from './network';

const TILE_SIZE = 32;
const DAY_LENGTH_SECONDS = 360;

export const PLAYER_SKIN_PALETTES: Record<
  PlayerSkinId,
  { name: string; skin: string; hair: string; shirt: string; pants: string; eyes: string }
> = {
  steve: { name: 'Steve', skin: '#dfae8c', hair: '#472c1a', shirt: '#2a9fb5', pants: '#3b4b9c', eyes: '#3b4f99' },
  alex: { name: 'Alex', skin: '#ecc2a6', hair: '#c95c24', shirt: '#52942c', pants: '#5c4632', eyes: '#357a38' },
  knight: { name: 'Knight', skin: '#d8ab8a', hair: '#374151', shirt: '#94a3b8', pants: '#475569', eyes: '#1e293b' },
  explorer: { name: 'Explorer', skin: '#d9a47e', hair: '#291c14', shirt: '#b45309', pants: '#453020', eyes: '#365314' },
  shadow: { name: 'Shadow', skin: '#52525b', hair: '#18181b', shirt: '#312e81', pants: '#1e1b4b', eyes: '#c084fc' },
  cherry: { name: 'Blossom', skin: '#f3cbb2', hair: '#db2777', shirt: '#f472b6', pants: '#4c1d95', eyes: '#9d174d' },
};

function xpRequiredForNext(level: number): number {
  return 15 + level * 8;
}

export class GameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private world: World;
  public saveData: WorldSaveData;
  public player: PlayerState;
  public gameMode: GameMode;
  public difficulty: Difficulty;
  public weather: WeatherType;
  public timeOfDay: number;
  public dayCount: number;

  // Multiplayer state
  public isMultiplayer: boolean;
  public roomId: string | null = null;
  private remotePlayers = new Map<string, RemotePlayer>();
  private chatMessages: ChatMessage[] = [];
  private chatFocused = false;
  private netMoveAccum = 0;

  // Entities & Bosses
  private mobs: MobEntity[] = [];
  private drops: DroppedItem[] = [];
  private projectiles: ProjectileEntity[] = [];
  private hazardClouds: HazardCloud[] = [];
  private particles: Particle[] = [];
  private crystals: EndCrystalEntity[] = [];
  private dragon: EnderDragonState;
  private dragonDefeated = false;
  private wither: WitherState | null = null;

  // Redstone & Fishing
  private redstone = new RedstoneManager();
  private fishingBobber: {
    x: number;
    y: number;
    vx: number;
    vy: number;
    inWater: boolean;
    biteTimer: number;
    biteReady: boolean;
    active: boolean;
  } | null = null;

  private camX = 0;
  private camY = 0;
  private shakeTime = 0;
  private shakeIntensity = 0;
  private hitstopTimer = 0;
  private weatherTimer = 95;
  private lightningFlash = 0;
  private thunderTimer = 14;
  private spawnerTimer = 0;
  private beaconTimer = 0;
  private plateTimer = 0;
  private spawnedStructChunks = new Set<string>();

  private keys = new Set<string>();
  private coyoteTimer = 0;
  private jumpBufferTimer = 0;
  private lastJumpTapTime = 0;

  private mouseScreenX = 0;
  private mouseScreenY = 0;
  private mouseLeftDown = false;
  private mouseRightJustPressed = false;
  private pointerInside = false;

  public mobileMode = false;
  private virtualMoveX = 0;
  private virtualMoveY = 0;
  private virtualJumpHeld = false;
  private virtualBreakHeld = false;
  private virtualPlaceJustPressed = false;

  private miningPos: { x: number; y: number } | null = null;
  private miningProgress = 0;
  private miningSoundTimer = 0;

  private portalProgress = 0;
  private portalCooldown = 0;

  private rafId = 0;
  private lastFrameTime = 0;
  private autoSaveTimer = 0;
  private mobSpawnTimer = 2;
  private liquidTimer = 0;
  private ambientTimer = 12;
  private hudSyncTimer = 0;
  private damageCooldown = 0;
  private lavaCooldown = 0;
  private hazardCooldown = 0;
  private cactusCooldown = 0;
  private starveTimer = 0;
  private regenTimer = 0;
  private drownTimer = 0;
  private fireTickTimer = 0;
  private adventureToastCooldown = 0;

  public activeModal: ActiveModalType = 'none';
  public activeBlockPos: { x: number; y: number } | null = null;
  public activeVillagerUid: number | null = null;
  private statusToast: string | null = null;
  private toastTimer = 0;

  private onHudUpdate: (hud: HUDState) => void;
  private onOpenChat?: () => void;
  private cachedLightGrid: LightGrid | null = null;

  constructor(
    canvas: HTMLCanvasElement,
    data: WorldSaveData,
    onHudUpdate: (hud: HUDState) => void,
    mpPayload?: JoinedRoomPayload,
    onOpenChat?: () => void
  ) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false })!;
    this.saveData = data;
    this.isMultiplayer = Boolean(mpPayload);
    this.onOpenChat = onOpenChat;
    this.onHudUpdate = onHudUpdate;

    if (mpPayload) {
      this.roomId = mpPayload.roomInfo.roomId;
      this.world = new World(
        mpPayload.roomInfo.seed,
        mpPayload.modifiedChunks,
        mpPayload.furnaces,
        mpPayload.chests,
        mpPayload.saplings ?? {},
        mpPayload.brewingStands ?? {},
        mpPayload.crops ?? {},
        mpPayload.spawners ?? {}
      );
      this.player = data.player;
      this.player.x = mpPayload.spawn.x;
      this.player.y = mpPayload.spawn.y;
      this.player.spawnX = mpPayload.spawn.x;
      this.player.spawnY = mpPayload.spawn.y;
      this.player.dim = DimensionId.Overworld;
      if (this.player.xpLevel === undefined) this.player.xpLevel = 0;
      if (this.player.offhand === undefined) this.player.offhand = null;
      if (!this.player.skinId) this.player.skinId = 'steve';
      if (!this.player.effects) this.player.effects = [];
      if (this.player.fireTimer === undefined) this.player.fireTimer = 0;
      this.gameMode = mpPayload.roomInfo.gameMode;
      this.difficulty = mpPayload.difficulty ?? mpPayload.roomInfo.difficulty ?? 'normal';
      this.weather = mpPayload.weather ?? 'clear';
      this.player.flying = this.gameMode === 'creative' || this.gameMode === 'spectator';
      this.timeOfDay = mpPayload.timeOfDay;
      this.dayCount = mpPayload.dayCount;
      this.dragon = mpPayload.dragon;
      this.crystals = mpPayload.crystals;
      this.dragonDefeated = mpPayload.dragonDefeated;
      this.wither = mpPayload.wither ?? null;
      this.mobs = mpPayload.mobs;
      this.drops = mpPayload.drops;
      this.chatMessages = mpPayload.chat;
      for (const rp of mpPayload.players) {
        if (rp.id !== networkClient.playerId) {
          this.remotePlayers.set(rp.id, rp);
        }
      }
      this.attachNetworkListeners();
    } else {
      this.world = new World(
        data.seed,
        data.modifiedChunks,
        data.furnaces,
        data.chests,
        data.saplings ?? {},
        data.brewingStands ?? {},
        data.crops ?? {},
        data.spawners ?? {}
      );
      this.player = data.player;
      if (!this.player.dim) this.player.dim = DimensionId.Overworld;
      if (this.player.xp === undefined) this.player.xp = 0;
      if (this.player.xpLevel === undefined) this.player.xpLevel = 0;
      if (this.player.offhand === undefined) this.player.offhand = null;
      if (!this.player.skinId) this.player.skinId = 'steve';
      if (!this.player.effects) this.player.effects = [];
      if (this.player.fireTimer === undefined) this.player.fireTimer = 0;
      this.gameMode = data.gameMode;
      this.difficulty = data.difficulty ?? 'normal';
      this.weather = data.weather ?? 'clear';
      this.timeOfDay = data.timeOfDay;
      this.dayCount = data.dayCount;
      this.dragonDefeated = Boolean(data.dragonDefeated);
      this.dragon = createEnderDragon();
      if (this.dragonDefeated) {
        this.dragon.alive = false;
        this.dragon.active = false;
        this.dragon.phase = 'dead';
        this.dragon.hp = 0;
      }
      this.crystals = this.world.createInitialEndCrystals();
      this.spawnInitialMobs();
    }

    this.mobileMode =
      typeof window !== 'undefined' &&
      ('ontouchstart' in window || navigator.maxTouchPoints > 0) &&
      window.innerWidth < 1024;

    this.world.updateActiveChunks(this.player.dim, this.player.x, this.player.y, 5, 4);
    this.syncStructureSpawns();
    this.camX = this.player.x * TILE_SIZE - this.canvas.width / 2;
    this.camY = this.player.y * TILE_SIZE - this.canvas.height / 2;

    this.attachEvents();
    this.emitHud();
  }

  private attachNetworkListeners() {
    const sock = networkClient.socket;
    if (!sock) return;

    sock.on('world:tick', (tick) => {
      this.timeOfDay = tick.timeOfDay;
      this.dayCount = tick.dayCount;
      if (tick.weather) this.weather = tick.weather;
      if (tick.difficulty) this.difficulty = tick.difficulty;
      this.dragon = tick.dragon;
      this.crystals = tick.crystals;
      this.dragonDefeated = tick.dragonDefeated;
      if (tick.wither !== undefined) this.wither = tick.wither;
      this.mobs = tick.mobs;
      this.drops = tick.drops;
      this.projectiles = tick.projectiles;

      const seen = new Set<string>();
      for (const rp of tick.players as RemotePlayer[]) {
        if (rp.id === networkClient.playerId) continue;
        seen.add(rp.id);
        const existing = this.remotePlayers.get(rp.id);
        if (existing) {
          existing.dim = rp.dim;
          existing.x = existing.x + (rp.x - existing.x) * 0.55;
          existing.y = existing.y + (rp.y - existing.y) * 0.55;
          existing.vx = rp.vx;
          existing.vy = rp.vy;
          existing.facing = rp.facing;
          existing.hp = rp.hp;
          existing.swingTimer = rp.swingTimer;
          existing.walkCycle = rp.walkCycle;
          existing.heldItemId = rp.heldItemId;
          existing.offhandId = rp.offhandId;
          existing.armorIds = rp.armorIds;
          existing.skinId = rp.skinId;
          existing.sneaking = rp.sneaking;
          existing.onFire = rp.onFire;
          existing.alive = rp.alive;
        } else {
          this.remotePlayers.set(rp.id, rp);
        }
      }
      for (const id of this.remotePlayers.keys()) {
        if (!seen.has(id)) this.remotePlayers.delete(id);
      }
    });

    sock.on('block:update', ({ dim, wx, wy, id }) => {
      this.world.setBlock(wx, wy, id, dim);
    });

    sock.on('blocks:batch', (updates: { dim: DimensionId; wx: number; wy: number; id: BlockId }[]) => {
      for (const u of updates) {
        this.world.setBlock(u.wx, u.wy, u.id, u.dim);
      }
    });

    sock.on('container:update', ({ kind, key, chest, furnace, brewingStand }) => {
      if (kind === 'chest' && chest) this.world.chests[key] = chest;
      if (kind === 'furnace' && furnace) this.world.furnaces[key] = furnace;
      if (kind === 'brewing_stand' && brewingStand) this.world.brewingStands[key] = brewingStand;
      this.emitHud();
    });

    sock.on('player:hurt', ({ amount, knockX }) => {
      this.damagePlayer(amount, knockX);
    });

    sock.on('explosion', ({ dim, x, y }) => {
      if (dim === this.player.dim) {
        sound.playExplosion();
        this.triggerShake(9, 0.3);
        this.spawnParticles(x, y, '#f97316', 20);
      }
    });

    sock.on('crystal:destroyed', ({ x, y }) => {
      if (this.player.dim === DimensionId.End) {
        sound.playExplosion();
        this.triggerShake(7, 0.25);
        this.spawnParticles(x, y, '#e879f9', 22);
      }
    });

    sock.on('dragon:defeated', () => {
      this.dragonDefeated = true;
      this.addXp(500);
      if (this.player.dim === DimensionId.End) {
        sound.playExplosion();
        this.showToast('Ender Dragon Defeated! +500 XP');
      }
    });

    sock.on('wither:defeated', () => {
      this.addXp(300);
      sound.playExplosion();
      this.showToast('The Wither Defeated! +300 XP');
    });

    sock.on('hazard:cloud', ({ dim, x, y }) => {
      this.hazardClouds.push({ uid: allocUid(), dim, x, y, radius: 2.6, life: 6.5 });
    });

    sock.on('chat:msg', (msg: ChatMessage) => {
      this.chatMessages = [...this.chatMessages.slice(-39), msg];
      this.emitHud();
    });
  }

  private spawnInitialMobs() {
    const px = Math.floor(this.player.x);
    const passiveTypes = [MobType.Cow, MobType.Pig, MobType.Sheep, MobType.Chicken, MobType.Horse, MobType.Villager];
    for (let i = 0; i < 6; i++) {
      const ox = px + (Math.random() < 0.5 ? -1 : 1) * (8 + Math.floor(Math.random() * 20));
      const sy = this.world.getSurfaceHeight(ox, DimensionId.Overworld);
      if (sy < SEA_LEVEL) {
        const t = passiveTypes[i % passiveTypes.length];
        this.mobs.push(createMob(t, ox + 0.5, sy - 2, DimensionId.Overworld));
      }
    }
  }

  private syncStructureSpawns() {
    if (this.isMultiplayer) return;
    const dim = this.player.dim;
    const ccx = Math.floor(this.player.x / CHUNK_SIZE);
    for (let cx = ccx - 4; cx <= ccx + 4; cx++) {
      const key = `${dim}:${cx}`;
      if (this.spawnedStructChunks.has(key)) continue;
      this.spawnedStructChunks.add(key);
      const hints = this.world.getStructureEntitiesInChunk(cx, dim);
      for (const h of hints) {
        if (this.difficulty === 'peaceful' && MOB_SPECS[h.type].hostile) continue;
        if (this.mobs.length < 30) {
          this.mobs.push(createMob(h.type, h.x, h.y, dim, h.profession));
        }
      }
    }
  }

  public start() {
    this.lastFrameTime = performance.now();
    const loop = (now: number) => {
      const rawDt = (now - this.lastFrameTime) / 1000;
      this.lastFrameTime = now;
      const dt = Math.min(rawDt, 0.05);

      this.update(dt);
      this.render();

      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  public destroy() {
    cancelAnimationFrame(this.rafId);
    this.detachEvents();
    if (this.isMultiplayer) {
      const sock = networkClient.socket;
      if (sock) {
        sock.off('world:tick');
        sock.off('block:update');
        sock.off('blocks:batch');
        sock.off('container:update');
        sock.off('player:hurt');
        sock.off('explosion');
        sock.off('crystal:destroyed');
        sock.off('dragon:defeated');
        sock.off('wither:defeated');
        sock.off('hazard:cloud');
        sock.off('chat:msg');
      }
    } else {
      this.persistNow();
    }
  }

  public setChatFocused(focused: boolean) {
    this.chatFocused = focused;
    if (focused) {
      this.keys.clear();
      this.mouseLeftDown = false;
    }
  }

  public sendChatMessage(text: string) {
    if (this.isMultiplayer) {
      networkClient.sendChat(text);
    } else {
      this.chatMessages = [
        ...this.chatMessages.slice(-39),
        { id: `l_${Date.now()}`, sender: 'You', text, timestamp: Date.now() },
      ];
      this.emitHud();
    }
  }

  public syncActiveContainer() {
    if (!this.isMultiplayer || !this.activeBlockPos) return;
    const key = `${this.player.dim}:${this.activeBlockPos.x},${this.activeBlockPos.y}`;
    if (
      (this.activeModal === 'chest' ||
        this.activeModal === 'dispenser' ||
        this.activeModal === 'dropper' ||
        this.activeModal === 'hopper') &&
      this.world.chests[key]
    ) {
      networkClient.syncChest(key, this.world.chests[key].slots);
    } else if (
      (this.activeModal === 'furnace' ||
        this.activeModal === 'blast_furnace' ||
        this.activeModal === 'smoker') &&
      this.world.furnaces[key]
    ) {
      networkClient.syncFurnace(key, this.world.furnaces[key]);
    } else if (this.activeModal === 'brewing_stand' && this.world.brewingStands[key]) {
      networkClient.syncBrewingStand(key, this.world.brewingStands[key]);
    }
  }

  public showToast(msg: string) {
    this.statusToast = msg;
    this.toastTimer = 2.8;
    this.emitHud();
  }

  public setModal(
    modal: ActiveModalType,
    blockPos: { x: number; y: number } | null = null,
    villagerUid: number | null = null
  ) {
    const prev = this.activeModal;
    this.activeModal = modal;
    this.activeBlockPos = blockPos;
    this.activeVillagerUid = villagerUid;
    this.keys.clear();
    this.mouseLeftDown = false;
    this.miningPos = null;
    this.miningProgress = 0;

    if (prev === 'none' && modal !== 'none' && modal !== 'pause' && modal !== 'dead') {
      sound.playInventoryToggle();
    } else if (prev !== 'none' && modal === 'none') {
      sound.playInventoryToggle();
      if (!this.isMultiplayer) this.persistNow();
    }
    this.emitHud();
  }

  public setGameMode(mode: GameMode) {
    if (this.isMultiplayer) {
      this.showToast('Game mode is controlled by the server');
      return;
    }
    this.gameMode = mode;
    this.player.flying = mode === 'creative' || mode === 'spectator';
    this.showToast(`Game Mode: ${mode.charAt(0).toUpperCase() + mode.slice(1)}`);
    this.persistNow();
    this.emitHud();
  }

  public toggleGameMode() {
    const order: GameMode[] = ['survival', 'creative', 'adventure', 'spectator'];
    const idx = order.indexOf(this.gameMode);
    this.setGameMode(order[(idx + 1) % order.length]);
  }

  public setDifficulty(diff: Difficulty) {
    this.difficulty = diff;
    if (this.isMultiplayer) {
      networkClient.setDifficulty(diff);
    } else {
      this.persistNow();
    }
    if (diff === 'peaceful') {
      this.mobs = this.mobs.filter((m) => !m.hostile);
    }
    this.showToast(`Difficulty: ${diff.charAt(0).toUpperCase() + diff.slice(1)}`);
    this.emitHud();
  }

  public setWeather(w: WeatherType) {
    this.weather = w;
    if (this.isMultiplayer) {
      networkClient.setWeather(w);
    } else {
      this.persistNow();
    }
    this.showToast(`Weather: ${w.charAt(0).toUpperCase() + w.slice(1)}`);
    this.emitHud();
  }

  public setSkin(skinId: PlayerSkinId) {
    this.player.skinId = skinId;
    if (!this.isMultiplayer) this.persistNow();
    this.emitHud();
  }

  public toggleMute() {
    sound.setMuted(!sound.muted);
    this.emitHud();
  }

  public toggleMobileMode() {
    this.mobileMode = !this.mobileMode;
    this.emitHud();
  }

  public setSelectedSlot(slot: number) {
    this.player.selectedSlot = Math.max(0, Math.min(8, slot));
    this.miningPos = null;
    this.miningProgress = 0;
    this.emitHud();
  }

  public swapOffhand() {
    const idx = this.player.selectedSlot;
    const main = this.player.inventory[idx];
    const off = this.player.offhand ?? null;
    this.player.inventory[idx] = off;
    this.player.offhand = main;
    sound.playPickup();
    this.emitHud();
  }

  public sortInventory() {
    const main = this.player.inventory.slice(9, 36).filter((s): s is ItemStack => s !== null && s.count > 0);
    const merged: ItemStack[] = [];
    for (const s of main) {
      const def = getItemDef(s.id);
      const maxStack = def?.maxStack ?? 64;
      if (maxStack > 1 && s.durability === undefined && !s.enchants && !s.potion) {
        let rem = s.count;
        for (const m of merged) {
          if (m.id === s.id && m.durability === undefined && !m.enchants && !m.potion && m.count < maxStack) {
            const add = Math.min(rem, maxStack - m.count);
            m.count += add;
            rem -= add;
            if (rem <= 0) break;
          }
        }
        if (rem > 0) merged.push({ id: s.id, count: rem });
      } else {
        merged.push({ ...s });
      }
    }
    merged.sort((a, b) => a.id.localeCompare(b.id));
    for (let i = 9; i < 36; i++) {
      this.player.inventory[i] = merged[i - 9] ?? null;
    }
    sound.playPickup();
    this.emitHud();
  }

  public addXp(points: number) {
    if (points <= 0) return;
    this.player.xp = (this.player.xp ?? 0) + points;
    let lv = this.player.xpLevel ?? 0;
    let leveled = false;
    while (this.player.xp >= xpRequiredForNext(lv)) {
      this.player.xp -= xpRequiredForNext(lv);
      lv++;
      leveled = true;
    }
    this.player.xpLevel = lv;
    if (leveled) sound.playPickup();
  }

  public addStatusEffect(type: StatusEffectType, duration: number, amplifier = 1) {
    if (!this.player.effects) this.player.effects = [];
    const existing = this.player.effects.find((e) => e.type === type);
    if (existing) {
      existing.duration = Math.max(existing.duration, duration);
      existing.amplifier = Math.max(existing.amplifier, amplifier);
    } else {
      this.player.effects.push({ type, duration, amplifier });
    }
  }

  public applyEnchantmentToItem(
    item: ItemStack,
    offerIdx: number,
    lapisSlotItem: ItemStack | null,
    rollSeed: number
  ): { enchanted: ItemStack; lapisUsed: number } | null {
    const offers = generateEnchantOffers(item.id, rollSeed);
    const offer = offers[offerIdx];
    if (!offer) return null;
    const isCreative = this.gameMode === 'creative';
    const curLv = this.player.xpLevel ?? 0;
    if (!isCreative && curLv < offer.costLevels) {
      this.showToast(`Needs Level ${offer.costLevels}`);
      return null;
    }
    const lapisAvail = lapisSlotItem?.id === 'lapis_lazuli' ? lapisSlotItem.count : 0;
    if (!isCreative && lapisAvail < offer.lapisCost) {
      this.showToast(`Needs ${offer.lapisCost} Lapis Lazuli`);
      return null;
    }
    if (!isCreative) {
      this.player.xpLevel = curLv - offer.costLevels;
    }
    const merged: Partial<Record<EnchantmentId, number>> = { ...(item.enchants ?? {}), ...offer.enchants };
    const result: ItemStack = {
      ...item,
      id: item.id === 'book' ? 'enchanted_book' : item.id,
      enchants: merged,
    };
    sound.playAnvilUse();
    this.emitHud();
    return { enchanted: result, lapisUsed: isCreative ? 0 : offer.lapisCost };
  }

  public applyAnvilCombine(left: ItemStack | null, right: ItemStack | null): ItemStack | null {
    const res = combineAnvilItems(left, right);
    if (!res) return null;
    const curLv = this.player.xpLevel ?? 0;
    if (this.gameMode !== 'creative' && curLv < res.xpCost) {
      this.showToast(`Needs Level ${res.xpCost}`);
      return null;
    }
    if (this.gameMode !== 'creative') {
      this.player.xpLevel = curLv - res.xpCost;
    }
    sound.playAnvilUse();
    this.emitHud();
    return res.result;
  }

  public applyGrindstone(item: ItemStack | null): ItemStack | null {
    const res = disenchantGrindstone(item);
    if (!res) return null;
    this.addXp(res.xpGrant);
    sound.playAnvilUse();
    this.emitHud();
    return res.result;
  }

  public applySmithingUpgrade(gear: ItemStack | null, ingot: ItemStack | null): ItemStack | null {
    const res = upgradeSmithingItem(gear, ingot);
    if (!res) return null;
    sound.playAnvilUse();
    this.emitHud();
    return res;
  }

  public craftStonecutter(recipeId: string): boolean {
    const rec = STONECUTTER_RECIPES.find((r) => r.id === recipeId);
    if (!rec) return false;
    let foundIdx = -1;
    for (let i = 0; i < 36; i++) {
      const s = this.player.inventory[i];
      if (s && s.id === rec.inputId && s.count >= 1) {
        foundIdx = i;
        break;
      }
    }
    if (foundIdx < 0) return false;
    const slot = this.player.inventory[foundIdx]!;
    slot.count--;
    if (slot.count <= 0) this.player.inventory[foundIdx] = null;
    this.addItemToInventory({ id: rec.outputId, count: rec.count });
    sound.playPickup();
    this.emitHud();
    return true;
  }

  public craftLoomDye(woolSlotItem: ItemStack | null, dyeItem: ItemStack | null): ItemStack | null {
    if (!woolSlotItem || !dyeItem) return null;
    const isWool =
      woolSlotItem.id === 'wool' ||
      woolSlotItem.id === 'red_wool' ||
      woolSlotItem.id === 'blue_wool' ||
      woolSlotItem.id === 'yellow_wool' ||
      woolSlotItem.id === 'green_wool';
    if (!isWool) return null;
    const map: Record<string, string> = {
      white_dye: 'wool',
      red_dye: 'red_wool',
      blue_dye: 'blue_wool',
      yellow_dye: 'yellow_wool',
      green_dye: 'green_wool',
    };
    const outId = map[dyeItem.id];
    if (!outId) return null;
    sound.playPickup();
    return { id: outId, count: 1 };
  }

  public executeVillagerTrade(tradeId: string): boolean {
    const villager = this.mobs.find((m) => m.uid === this.activeVillagerUid && m.type === MobType.Villager);
    const prof: VillagerProfession = villager?.profession ?? 'farmer';
    const trade = VILLAGER_TRADES[prof]?.find((t) => t.id === tradeId);
    if (!trade) return false;

    let total = 0;
    for (const s of this.player.inventory) {
      if (s && s.id === trade.cost.id) total += s.count;
    }
    if (total < trade.cost.count) {
      this.showToast(`Needs ${trade.cost.count}× ${getItemDef(trade.cost.id)?.name ?? trade.cost.id}`);
      return false;
    }

    let need = trade.cost.count;
    for (let i = 0; i < 36 && need > 0; i++) {
      const s = this.player.inventory[i];
      if (s && s.id === trade.cost.id) {
        const take = Math.min(need, s.count);
        s.count -= take;
        need -= take;
        if (s.count <= 0) this.player.inventory[i] = null;
      }
    }

    this.addItemToInventory({
      ...trade.reward,
      enchants: trade.reward.enchants ? { ...trade.reward.enchants } : undefined,
    });
    this.addXp(4);
    sound.playPickup();
    this.emitHud();
    return true;
  }

  public respawnPlayer() {
    this.player.hp = this.player.maxHp;
    this.player.hunger = this.player.maxHunger;
    this.player.saturation = 5;
    this.player.oxygen = this.player.maxOxygen;
    this.player.effects = [];
    this.player.fireTimer = 0;
    this.player.dim = DimensionId.Overworld;
    this.player.x = this.player.spawnX;
    this.player.y = this.player.spawnY;
    this.player.vx = 0;
    this.player.vy = 0;
    this.player.hurtTimer = 1.0;
    this.player.fallStartY = this.player.spawnY;
    this.activeModal = 'none';
    this.world.updateActiveChunks(this.player.dim, this.player.x, this.player.y, 5, 4);
    this.emitHud();
    if (!this.isMultiplayer) this.persistNow();
  }

  public setVirtualInput(moveX: number, moveY: number, jump: boolean, breaking: boolean) {
    this.virtualMoveX = moveX;
    this.virtualMoveY = moveY;
    if (jump && !this.virtualJumpHeld) {
      this.jumpBufferTimer = 0.14;
    }
    this.virtualJumpHeld = jump;
    this.virtualBreakHeld = breaking;
  }

  public triggerVirtualPlace() {
    this.virtualPlaceJustPressed = true;
  }

  public async persistNow() {
    if (this.isMultiplayer) return;
    this.saveData.timeOfDay = this.timeOfDay;
    this.saveData.dayCount = this.dayCount;
    this.saveData.gameMode = this.gameMode;
    this.saveData.difficulty = this.difficulty;
    this.saveData.weather = this.weather;
    this.saveData.player = this.player;
    this.saveData.modifiedChunks = this.world.modifiedChunks;
    this.saveData.furnaces = this.world.furnaces;
    this.saveData.chests = this.world.chests;
    this.saveData.brewingStands = this.world.brewingStands;
    this.saveData.saplings = this.world.saplings;
    this.saveData.crops = this.world.crops;
    this.saveData.spawners = this.world.spawners;
    this.saveData.dragonDefeated = this.dragonDefeated;
    this.saveData.updatedAt = Date.now();
    await saveWorld(this.saveData);
  }

  public getArmorPoints(): number {
    let total = 0;
    for (const piece of this.player.armor) {
      if (!piece) continue;
      const def = getItemDef(piece.id);
      if (def?.armorDefense) total += def.armorDefense;
    }
    return total;
  }

  public emitHud() {
    const activeKey = this.activeBlockPos
      ? `${this.player.dim}:${this.activeBlockPos.x},${this.activeBlockPos.y}`
      : '';
    const connectedPlayers = Array.from(this.remotePlayers.values()).map((p) => ({
      id: p.id,
      name: p.name,
      dim: p.dim,
      hp: p.hp,
    }));

    const isFurnaceModal =
      this.activeModal === 'furnace' ||
      this.activeModal === 'blast_furnace' ||
      this.activeModal === 'smoker';
    const isChestModal =
      this.activeModal === 'chest' ||
      this.activeModal === 'dispenser' ||
      this.activeModal === 'dropper' ||
      this.activeModal === 'hopper';
    const villagerMob =
      this.activeModal === 'villager' && this.activeVillagerUid !== null
        ? this.mobs.find((m) => m.uid === this.activeVillagerUid)
        : null;

    const lv = this.player.xpLevel ?? 0;
    const req = xpRequiredForNext(lv);

    this.onHudUpdate({
      hp: Math.ceil(this.player.hp),
      maxHp: this.player.maxHp,
      hunger: Math.ceil(this.player.hunger),
      maxHunger: this.player.maxHunger,
      armorPoints: this.getArmorPoints(),
      oxygen: Math.ceil(this.player.oxygen),
      maxOxygen: this.player.maxOxygen,
      xp: this.player.xp,
      xpLevel: lv,
      xpProgress: Math.max(0, Math.min(1, this.player.xp / req)),
      selectedSlot: this.player.selectedSlot,
      hotbar: this.player.inventory.slice(0, 9),
      inventory: [...this.player.inventory],
      armor: [...this.player.armor],
      offhand: this.player.offhand ?? null,
      skinId: this.player.skinId ?? 'steve',
      effects: [...(this.player.effects ?? [])],
      onFire: (this.player.fireTimer ?? 0) > 0,
      biome: this.world.getBiomeAt(Math.floor(this.player.x), this.player.dim),
      dim: this.player.dim,
      dayCount: this.dayCount,
      timeOfDay: this.timeOfDay,
      weather: this.weather,
      difficulty: this.difficulty,
      coords: { x: Math.floor(this.player.x), y: Math.floor(this.player.y) },
      gameMode: this.gameMode,
      flying: this.player.flying,
      sneaking: Boolean(this.player.sneaking),
      activeModal: this.activeModal,
      activeBlockPos: this.activeBlockPos,
      activeFurnace: isFurnaceModal && activeKey ? this.world.furnaces[activeKey] ?? null : null,
      activeChest: isChestModal && activeKey ? this.world.chests[activeKey] ?? null : null,
      activeBrewing: this.activeModal === 'brewing_stand' && activeKey ? this.world.brewingStands[activeKey] ?? null : null,
      activeVillager:
        this.activeModal === 'villager' && villagerMob
          ? { uid: villagerMob.uid, profession: villagerMob.profession ?? 'farmer' }
          : null,
      muted: sound.muted,
      mobileMode: this.mobileMode,
      statusToast: this.statusToast,
      portalProgress: this.portalProgress,
      dragonBar:
        this.player.dim === DimensionId.End && this.dragon.alive
          ? { hp: Math.ceil(this.dragon.hp), maxHp: this.dragon.maxHp, alive: this.dragon.alive }
          : null,
      witherBar:
        this.wither && this.wither.alive && this.wither.dim === this.player.dim
          ? { hp: Math.ceil(this.wither.hp), maxHp: this.wither.maxHp, alive: this.wither.alive }
          : null,
      isMultiplayer: this.isMultiplayer,
      roomId: this.roomId,
      connectedPlayers,
      chatMessages: this.chatMessages,
    });
  }

  private handleKeyDown = (e: KeyboardEvent) => {
    if (this.chatFocused) return;

    if (e.key === 'Escape') {
      if (this.activeModal === 'dead') return;
      if (this.activeModal === 'none') this.setModal('pause');
      else this.setModal('none');
      return;
    }

    if (e.key.toLowerCase() === 't' && this.activeModal === 'none' && this.onOpenChat) {
      e.preventDefault();
      this.onOpenChat();
      return;
    }

    if (e.key.toLowerCase() === 'e') {
      if (this.activeModal === 'dead' || this.activeModal === 'pause') return;
      if (this.activeModal === 'none') this.setModal('inventory');
      else this.setModal('none');
      return;
    }

    if (this.activeModal !== 'none') return;

    if (e.key >= '1' && e.key <= '9') {
      this.setSelectedSlot(Number(e.key) - 1);
      return;
    }

    const code = e.code;
    if (code === 'KeyF') {
      e.preventDefault();
      this.swapOffhand();
      return;
    }

    if (code === 'Space' || code === 'KeyW' || code === 'ArrowUp') {
      e.preventDefault();
      if (!this.keys.has(code)) {
        this.jumpBufferTimer = 0.14;
        if (this.gameMode === 'creative' || this.gameMode === 'spectator') {
          const now = performance.now();
          if (now - this.lastJumpTapTime < 280) {
            this.player.flying = this.gameMode === 'spectator' ? true : !this.player.flying;
            this.player.vy = 0;
            this.emitHud();
          }
          this.lastJumpTapTime = now;
        }
      }
    }

    if (code === 'KeyV' && (this.gameMode === 'creative' || this.gameMode === 'spectator')) {
      this.player.flying = this.gameMode === 'spectator' ? true : !this.player.flying;
      this.player.vy = 0;
      this.emitHud();
    }

    this.keys.add(code);
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  private handleBlur = () => {
    this.keys.clear();
    this.mouseLeftDown = false;
  };

  private handleMouseMove = (e: MouseEvent) => {
    const rect = this.canvas.getBoundingClientRect();
    this.mouseScreenX = e.clientX - rect.left;
    this.mouseScreenY = e.clientY - rect.top;
    this.pointerInside = true;
  };

  private handleMouseDown = (e: MouseEvent) => {
    if (this.activeModal !== 'none' || this.chatFocused) return;
    const rect = this.canvas.getBoundingClientRect();
    this.mouseScreenX = e.clientX - rect.left;
    this.mouseScreenY = e.clientY - rect.top;
    this.pointerInside = true;

    if (this.gameMode === 'spectator') return;

    if (e.button === 0) {
      this.mouseLeftDown = true;
      this.tryMeleeAttack();
    } else if (e.button === 2) {
      this.mouseRightJustPressed = true;
    }
  };

  private handleMouseUp = (e: MouseEvent) => {
    if (e.button === 0) {
      this.mouseLeftDown = false;
      this.miningPos = null;
      this.miningProgress = 0;
    }
  };

  private handleWheel = (e: WheelEvent) => {
    if (this.activeModal !== 'none') return;
    const dir = e.deltaY > 0 ? 1 : -1;
    const next = (this.player.selectedSlot + dir + 9) % 9;
    this.setSelectedSlot(next);
  };

  private handleContextMenu = (e: MouseEvent) => {
    e.preventDefault();
  };

  private attachEvents() {
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
    this.canvas.addEventListener('mousemove', this.handleMouseMove);
    this.canvas.addEventListener('mousedown', this.handleMouseDown);
    window.addEventListener('mouseup', this.handleMouseUp);
    this.canvas.addEventListener('wheel', this.handleWheel, { passive: true });
    this.canvas.addEventListener('contextmenu', this.handleContextMenu);
  }

  private detachEvents() {
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    this.canvas.removeEventListener('mousemove', this.handleMouseMove);
    this.canvas.removeEventListener('mousedown', this.handleMouseDown);
    window.removeEventListener('mouseup', this.handleMouseUp);
    this.canvas.removeEventListener('wheel', this.handleWheel);
    this.canvas.removeEventListener('contextmenu', this.handleContextMenu);
  }

  private update(dt: number) {
    if (this.toastTimer > 0) {
      this.toastTimer -= dt;
      if (this.toastTimer <= 0) {
        this.statusToast = null;
        this.emitHud();
      }
    }
    if (this.adventureToastCooldown > 0) this.adventureToastCooldown -= dt;

    if (this.activeModal === 'pause' || this.activeModal === 'dead') {
      return;
    }

    if (this.hitstopTimer > 0) {
      this.hitstopTimer -= dt;
      return;
    }

    this.world.updateActiveChunks(this.player.dim, this.player.x, this.player.y, 5, 4);
    this.syncStructureSpawns();

    if (this.lightningFlash > 0) {
      this.lightningFlash = Math.max(0, this.lightningFlash - dt * 3.2);
    }
    if (this.weather === 'thunder' && this.player.dim === DimensionId.Overworld) {
      this.thunderTimer -= dt;
      if (this.thunderTimer <= 0) {
        this.thunderTimer = 8 + Math.random() * 14;
        this.lightningFlash = 1.0;
        sound.playThunder();
        this.triggerShake(4, 0.16);
      }
    }

    if (!this.isMultiplayer) {
      this.timeOfDay += dt / DAY_LENGTH_SECONDS;
      if (this.timeOfDay >= 1) {
        this.timeOfDay -= 1;
        this.dayCount++;
      }

      this.weatherTimer -= dt;
      if (this.weatherTimer <= 0) {
        this.weatherTimer = 90 + Math.random() * 110;
        const r = Math.random();
        this.weather = r < 0.62 ? 'clear' : r < 0.88 ? 'rain' : 'thunder';
      }

      this.updateFurnaces(dt);
      this.updateBrewingStands(dt);
      this.applyRedstoneResult(this.redstone.tick(this.world, dt));
      this.world.tickCrops(this.weather !== 'clear' ? dt * 1.5 : dt);

      const grownBlocks = this.world.tickSaplings(dt);
      if (grownBlocks.length > 0 && grownBlocks[0].dim === this.player.dim) {
        this.spawnParticles(grownBlocks[0].wx + 0.5, grownBlocks[0].wy + 0.5, '#65a30d', 14);
      }

      this.autoSaveTimer += dt;
      if (this.autoSaveTimer >= 15) {
        this.autoSaveTimer = 0;
        this.persistNow();
      }
    }

    this.updateStatusEffects(dt);
    this.updateFishingBobber(dt);

    this.ambientTimer -= dt;
    if (this.ambientTimer <= 0) {
      this.ambientTimer = 14 + Math.random() * 14;
      sound.playAmbientChime(isNightTime(this.timeOfDay) || this.player.dim !== DimensionId.Overworld);
    }

    if (this.activeModal === 'none') {
      this.updatePlayer(dt);
      this.handleBlockInteraction(dt);
      this.checkPortals(dt);
    }

    if (this.isMultiplayer) {
      this.netMoveAccum += dt;
      if (this.netMoveAccum >= 0.05) {
        this.netMoveAccum = 0;
        const held = this.player.inventory[this.player.selectedSlot];
        networkClient.sendMove({
          x: this.player.x,
          y: this.player.y,
          vx: this.player.vx,
          vy: this.player.vy,
          facing: this.player.facing,
          swingTimer: this.player.swingTimer,
          walkCycle: this.player.walkCycle,
          heldItemId: held?.id ?? null,
          offhandId: this.player.offhand?.id ?? null,
          armorIds: this.player.armor.map((a) => a?.id ?? null),
          skinId: this.player.skinId ?? 'steve',
          sneaking: Boolean(this.player.sneaking),
          onFire: (this.player.fireTimer ?? 0) > 0,
          invisible: this.hasEffect('invisibility') || this.gameMode === 'spectator',
          hp: this.player.hp,
          alive: this.player.hp > 0,
        });
      }
      this.checkMultiplayerPickup();
    } else {
      this.liquidTimer += dt;
      if (this.liquidTimer >= 0.28) {
        this.liquidTimer = 0;
        this.updateLiquids();
      }

      this.plateTimer += dt;
      if (this.plateTimer >= 0.15) {
        this.plateTimer = 0;
        this.updatePressurePlates();
      }

      this.spawnerTimer += dt;
      if (this.spawnerTimer >= 5.5) {
        this.spawnerTimer = 0;
        this.tickSpawners();
      }

      this.mobSpawnTimer -= dt;
      if (this.mobSpawnTimer <= 0) {
        this.mobSpawnTimer = 3.5;
        this.trySpawnMobs();
      }

      const targets: MobTargetPlayer[] = [
        {
          id: 'local',
          x: this.player.x,
          y: this.player.y,
          width: this.player.width,
          height: this.player.height,
          dim: this.player.dim,
          hp: this.player.hp,
          isCreative: this.gameMode === 'creative' || this.gameMode === 'spectator',
          wearsGold: this.player.armor.some((a) => a?.id.startsWith('gold_')),
          invisible: this.hasEffect('invisibility') || this.gameMode === 'spectator',
        },
      ];

      updateMobs(
        this.mobs,
        this.world,
        targets,
        this.timeOfDay,
        dt,
        {
          onDamagePlayer: (_id, dmg, knockX) => this.damagePlayer(dmg, knockX),
          onCreeperExplode: (x, y, dim) => this.explodeAt(x, y, 3.2, dim),
          onCreeperHiss: () => sound.playCreeperHiss(),
          onSpawnProjectile: (p) => this.projectiles.push(p),
          onMobDied: (mob) => this.handleMobDeath(mob),
        },
        this.difficulty
      );

      if (this.wither && this.wither.alive && this.wither.dim === this.player.dim) {
        updateWither(
          this.wither,
          targets,
          dt,
          {
            onSpawnProjectile: (p) => this.projectiles.push(p),
            onWitherDefeated: (wx, wy, wDim) => {
              this.addXp(300);
              this.spawnDrop(wx, wy, { id: 'nether_star', count: 1 }, wDim);
              sound.playExplosion();
              this.triggerShake(10, 0.38);
              this.showToast('The Wither Defeated! Nether Star dropped!');
              this.persistNow();
            },
          },
          this.difficulty
        );
      }

      if (this.player.dim === DimensionId.End && this.dragon.alive) {
        updateEnderDragon(this.dragon, this.crystals, targets, dt, {
          onDamagePlayer: (_id, dmg, knockX) => this.damagePlayer(dmg, knockX),
          onSpawnProjectile: (p) => this.projectiles.push(p),
          onDragonDefeated: () => {
            this.dragonDefeated = true;
            this.addXp(500);
            this.world.spawnEndReturnPortal();
            sound.playExplosion();
            this.triggerShake(12, 0.45);
            this.showToast('Ender Dragon Defeated! +500 XP');
            this.persistNow();
          },
        });
      }

      this.updateProjectiles(dt);
      this.updateDrops(dt);
    }

    if (this.hazardCooldown > 0) this.hazardCooldown -= dt;
    for (let i = this.hazardClouds.length - 1; i >= 0; i--) {
      const hc = this.hazardClouds[i];
      hc.life -= dt;
      if (hc.life <= 0) {
        this.hazardClouds.splice(i, 1);
        continue;
      }
      if (
        hc.dim === this.player.dim &&
        this.hazardCooldown <= 0 &&
        Math.hypot(this.player.x - hc.x, this.player.y + 0.9 - hc.y) < hc.radius
      ) {
        this.hazardCooldown = 0.65;
        this.damagePlayer(2, 0);
      }
    }

    this.updateParticles(dt);

    const viewCols = Math.ceil(this.canvas.width / TILE_SIZE);
    const viewRows = Math.ceil(this.canvas.height / TILE_SIZE);
    const minWX = Math.floor(this.camX / TILE_SIZE) - 2;
    const minWY = Math.floor(this.camY / TILE_SIZE) - 2;
    this.cachedLightGrid = computeLightGrid(
      this.world,
      this.player.dim,
      minWX,
      minWX + viewCols + 4,
      minWY,
      minWY + viewRows + 4,
      this.timeOfDay
    );

    const targetCamX = this.player.x * TILE_SIZE - this.canvas.width / 2;
    const targetCamY = (this.player.y + this.player.height * 0.4) * TILE_SIZE - this.canvas.height / 2;
    const lerpRate = 1 - Math.exp(-10 * dt);
    this.camX += (targetCamX - this.camX) * lerpRate;
    this.camY += (targetCamY - this.camY) * lerpRate;
    this.camY = Math.max(-TILE_SIZE * 4, Math.min(WORLD_HEIGHT * TILE_SIZE - this.canvas.height + TILE_SIZE, this.camY));

    if (this.shakeTime > 0) this.shakeTime = Math.max(0, this.shakeTime - dt);

    this.hudSyncTimer += dt;
    if (this.hudSyncTimer >= 0.1) {
      this.hudSyncTimer = 0;
      this.emitHud();
    }
  }

  private hasEffect(type: StatusEffectType): boolean {
    return Boolean(this.player.effects?.some((e) => e.type === type && e.duration > 0));
  }

  private updateStatusEffects(dt: number) {
    const p = this.player;
    if (!p.effects) p.effects = [];
    for (let i = p.effects.length - 1; i >= 0; i--) {
      const ef = p.effects[i];
      ef.duration -= dt;
      if (ef.duration <= 0) {
        p.effects.splice(i, 1);
      }
    }

    // Beacon Aura Check (every 1.5s)
    this.beaconTimer += dt;
    if (this.beaconTimer >= 1.5) {
      this.beaconTimer = 0;
      const px = Math.floor(p.x);
      const py = Math.floor(p.y);
      let foundBeacon = false;
      for (let bx = px - 18; bx <= px + 18 && !foundBeacon; bx += 2) {
        for (let by = Math.max(1, py - 12); by <= Math.min(WORLD_HEIGHT - 2, py + 12); by += 2) {
          if (this.world.getBlock(bx, by, p.dim) === BlockId.Beacon) {
            foundBeacon = true;
            break;
          }
        }
      }
      if (foundBeacon) {
        this.addStatusEffect('speed', 4, 1);
        this.addStatusEffect('regeneration', 4, 1);
      }
    }

    if (this.hasEffect('water_breathing')) {
      p.oxygen = p.maxOxygen;
    }

    if (this.hasEffect('regeneration') && p.hp < p.maxHp) {
      p.hp = Math.min(p.maxHp, p.hp + dt * 1.4);
    }

    if (this.hasEffect('poison') && p.hp > 1 && this.gameMode !== 'creative' && this.gameMode !== 'spectator') {
      p.hp = Math.max(1, p.hp - dt * 0.9);
    }
    if (this.hasEffect('wither') && this.gameMode !== 'creative' && this.gameMode !== 'spectator') {
      this.fireTickTimer += dt;
      if (this.fireTickTimer >= 1.0) {
        this.fireTickTimer = 0;
        this.damagePlayer(1, 0);
      }
    }

    // Fire burning
    if ((p.fireTimer ?? 0) > 0) {
      if (p.inWater || (this.weather === 'rain' && p.dim === DimensionId.Overworld && p.y < this.world.getSurfaceHeight(Math.floor(p.x), p.dim)) || this.hasEffect('fire_resistance')) {
        p.fireTimer = 0;
      } else {
        p.fireTimer = Math.max(0, (p.fireTimer ?? 0) - dt);
        this.fireTickTimer += dt;
        if (this.fireTickTimer >= 1.0) {
          this.fireTickTimer = 0;
          this.damagePlayer(1, 0);
        }
      }
    }
  }

  private updateFishingBobber(dt: number) {
    const fb = this.fishingBobber;
    if (!fb || !fb.active) return;

    fb.vy += 16 * dt;
    fb.x += fb.vx * dt;
    fb.y += fb.vy * dt;
    fb.vx *= 0.96;

    const b = this.world.getBlock(Math.floor(fb.x), Math.floor(fb.y), this.player.dim);
    if (b === BlockId.Water) {
      fb.inWater = true;
      fb.vx *= 0.8;
      fb.vy = Math.sin(performance.now() * 0.005) * 0.6;
      fb.biteTimer -= dt;
      if (fb.biteTimer <= 0 && !fb.biteReady) {
        fb.biteReady = true;
        sound.playSplash();
        this.spawnParticles(fb.x, fb.y - 0.3, '#bae6fd', 8);
        this.showToast('Fish biting! Right-click to reel in!');
      }
    } else if (getBlockDef(b).solid) {
      fb.vx = 0;
      fb.vy = 0;
    }

    if (Math.hypot(fb.x - this.player.x, fb.y - this.player.y) > 16) {
      this.fishingBobber = null;
    }
  }

  private applyRedstoneResult(res: RedstoneEvalResult) {
    for (const ch of res.changes) {
      this.world.setBlock(ch.wx, ch.wy, ch.id, ch.dim);
    }
    for (const tnt of res.tntTriggers) {
      this.explodeAt(tnt.wx + 0.5, tnt.wy + 0.5, 3.6, tnt.dim);
    }
    for (const disp of res.dispenseTriggers) {
      if (disp.isDispenser && disp.item.id === 'arrow') {
        this.projectiles.push({
          uid: allocUid(),
          dim: disp.dim,
          kind: 'arrow',
          x: disp.wx + 1.2,
          y: disp.wy + 0.5,
          vx: 14,
          vy: -1.5,
          fromHostile: false,
          damage: 6,
          life: 3.5,
        });
        sound.playBowShoot();
      } else {
        this.spawnDrop(disp.wx + 1.1, disp.wy + 0.4, disp.item, disp.dim);
        sound.playLeverClick();
      }
    }
  }

  private updatePressurePlates() {
    const dim = this.player.dim;
    const pFootX = Math.floor(this.player.x);
    const pFootY = Math.floor(this.player.y + this.player.height - 0.1);
    const minX = pFootX - 8;
    const maxX = pFootX + 8;
    const minY = Math.max(1, pFootY - 6);
    const maxY = Math.min(WORLD_HEIGHT - 2, pFootY + 6);

    for (let wx = minX; wx <= maxX; wx++) {
      for (let wy = minY; wy <= maxY; wy++) {
        const b = this.world.getBlock(wx, wy, dim);
        if (b !== BlockId.PressurePlateOff && b !== BlockId.PressurePlateOn) continue;
        const playerOn = Math.floor(this.player.x) === wx && Math.floor(this.player.y + this.player.height - 0.15) === wy;
        const mobOn = this.mobs.some(
          (m) => m.dim === dim && Math.floor(m.x) === wx && Math.floor(m.y + m.height - 0.15) === wy
        );
        const pressed = playerOn || mobOn;
        if (pressed && b === BlockId.PressurePlateOff) {
          this.world.setBlock(wx, wy, BlockId.PressurePlateOn, dim);
          sound.playLeverClick();
          this.applyRedstoneResult(this.redstone.evaluateAround(this.world, dim, wx, wy));
        } else if (!pressed && b === BlockId.PressurePlateOn) {
          this.world.setBlock(wx, wy, BlockId.PressurePlateOff, dim);
          this.applyRedstoneResult(this.redstone.evaluateAround(this.world, dim, wx, wy));
        }
      }
    }
  }

  private tickSpawners() {
    const dim = this.player.dim;
    if (this.difficulty === 'peaceful') return;
    if (this.mobs.filter((m) => m.dim === dim).length >= 22) return;

    for (const [key, mobType] of Object.entries(this.world.spawners)) {
      const colon = key.indexOf(':');
      const sDim = key.slice(0, colon) as DimensionId;
      if (sDim !== dim) continue;
      const [wxStr, wyStr] = key.slice(colon + 1).split(',');
      const wx = Number(wxStr);
      const wy = Number(wyStr);
      if (Math.hypot(wx - this.player.x, wy - this.player.y) < 18) {
        if (this.world.getBlock(wx, wy, dim) !== BlockId.Spawner) continue;
        this.mobs.push(createMob(mobType, wx + (Math.random() < 0.5 ? -1.5 : 1.5), wy - 1.5, dim));
        this.spawnParticles(wx + 0.5, wy + 0.5, '#fb923c', 10);
      }
    }
  }

  private async checkPortals(dt: number) {
    if (this.portalCooldown > 0) {
      this.portalCooldown -= dt;
      this.portalProgress = 0;
      return;
    }

    const p = this.player;
    const blockMid = this.world.getBlock(Math.floor(p.x), Math.floor(p.y + p.height * 0.5), p.dim);

    if (blockMid === BlockId.EndGateway) {
      this.portalCooldown = 2.0;
      if (Math.abs(p.x - 56) < 6) {
        p.x = 140.5;
        p.y = END_ISLAND_Y - 8.2;
      } else {
        p.x = 56.5;
        p.y = END_ISLAND_Y - 2.2;
      }
      sound.playPickup();
      this.showToast('Warped via End Gateway');
      return;
    }

    if (blockMid === BlockId.EndPortal) {
      this.portalCooldown = 2.5;
      const targetDim = p.dim === DimensionId.End ? DimensionId.Overworld : DimensionId.End;
      await this.teleportToDimension(targetDim);
      return;
    }

    if (blockMid === BlockId.NetherPortal) {
      this.portalProgress += dt / 1.1;
      if (this.portalProgress >= 1) {
        this.portalProgress = 0;
        this.portalCooldown = 2.5;
        const targetDim = p.dim === DimensionId.Nether ? DimensionId.Overworld : DimensionId.Nether;
        await this.teleportToDimension(targetDim);
      }
    } else {
      this.portalProgress = Math.max(0, this.portalProgress - dt * 2);
    }
  }

  private async teleportToDimension(targetDim: DimensionId) {
    const p = this.player;
    sound.playPickup();

    if (this.isMultiplayer) {
      const res = await networkClient.changeDimension(targetDim);
      if (res) {
        p.dim = res.dim;
        p.x = res.x;
        p.y = res.y;
      }
    } else {
      if (targetDim === DimensionId.Nether || (targetDim === DimensionId.Overworld && p.dim === DimensionId.Nether)) {
        const scale = targetDim === DimensionId.Nether ? 0.25 : 4;
        const tx = Math.round(p.x * scale);
        const dest = this.world.ensureReturnNetherPortal(targetDim, tx, Math.round(p.y));
        p.dim = targetDim;
        p.x = dest.x;
        p.y = dest.y;
      } else if (targetDim === DimensionId.End) {
        p.dim = DimensionId.End;
        p.x = 0.5;
        p.y = END_ISLAND_Y - 2.2;
      } else {
        p.dim = DimensionId.Overworld;
        p.x = p.spawnX;
        p.y = p.spawnY;
      }
      this.persistNow();
    }

    p.vx = 0;
    p.vy = 0;
    p.fallStartY = p.y;
    p.ridingMobUid = null;
    this.world.updateActiveChunks(p.dim, p.x, p.y, 5, 4);
    const label =
      p.dim === DimensionId.Nether ? 'The Nether' : p.dim === DimensionId.End ? 'The End' : 'The Overworld';
    this.showToast(`Entered ${label}`);
    this.emitHud();
  }

  private updatePlayer(dt: number) {
    const p = this.player;
    if (p.hurtTimer > 0) p.hurtTimer = Math.max(0, p.hurtTimer - dt);
    if (p.swingTimer > 0) p.swingTimer = Math.max(0, p.swingTimer - dt);
    if (this.damageCooldown > 0) this.damageCooldown -= dt;
    if (this.lavaCooldown > 0) this.lavaCooldown -= dt;
    if (this.cactusCooldown > 0) this.cactusCooldown -= dt;
    if (this.jumpBufferTimer > 0) this.jumpBufferTimer -= dt;

    let moveX = 0;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) moveX -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) moveX += 1;
    if (Math.abs(this.virtualMoveX) > 0.15) moveX = this.virtualMoveX;

    if (moveX > 0.1) p.facing = 1;
    else if (moveX < -0.1) p.facing = -1;

    p.sneaking = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
    p.sprinting = (this.keys.has('ControlLeft') || this.keys.has('ControlRight')) && !p.sneaking;
    const jumpHeld =
      this.keys.has('Space') || this.keys.has('KeyW') || this.keys.has('ArrowUp') || this.virtualJumpHeld;

    // Spectator noclip flight
    if (this.gameMode === 'spectator') {
      p.flying = true;
      let flyY = 0;
      if (jumpHeld) flyY -= 1;
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown') || p.sneaking) flyY += 1;
      if (Math.abs(this.virtualMoveY) > 0.25) flyY = this.virtualMoveY;
      p.vx = moveX * (p.sprinting ? 16 : 11);
      p.vy = flyY * 11;
      p.x += p.vx * dt;
      p.y = Math.max(1, Math.min(WORLD_HEIGHT - 3, p.y + p.vy * dt));
      p.fallStartY = p.y;
      return;
    }

    const centerBlock = this.world.getBlock(Math.floor(p.x), Math.floor(p.y + p.height * 0.6), p.dim);
    const headBlock = this.world.getBlock(Math.floor(p.x), Math.floor(p.y + 0.25), p.dim);
    const feetCenter = this.world.getBlock(Math.floor(p.x), Math.floor(p.y + p.height - 0.1), p.dim);
    const onVine =
      getBlockDef(centerBlock).climbable ||
      getBlockDef(headBlock).climbable ||
      getBlockDef(feetCenter).climbable;
    const wasInWater = p.inWater;
    p.inWater = centerBlock === BlockId.Water || headBlock === BlockId.Water;
    p.inLava = centerBlock === BlockId.Lava || headBlock === BlockId.Lava;
    if (!wasInWater && p.inWater && p.vy > 3) sound.playSplash();

    const feetLeft = this.world.getBlock(Math.floor(p.x - p.width * 0.48), Math.floor(p.y + p.height - 0.1), p.dim);
    const feetRight = this.world.getBlock(Math.floor(p.x + p.width * 0.48), Math.floor(p.y + p.height - 0.1), p.dim);
    const feetUnder = this.world.getBlock(Math.floor(p.x), Math.floor(p.y + p.height + 0.05), p.dim);

    if (
      (feetLeft === BlockId.Cactus || feetRight === BlockId.Cactus || centerBlock === BlockId.Cactus || feetUnder === BlockId.MagmaBlock) &&
      this.cactusCooldown <= 0
    ) {
      this.cactusCooldown = 0.6;
      this.damagePlayer(1, -p.facing * 2.5);
    }

    if (p.inLava) {
      if (!this.hasEffect('fire_resistance')) p.fireTimer = 5;
      if (this.lavaCooldown <= 0) {
        this.lavaCooldown = 0.5;
        if (!this.hasEffect('fire_resistance')) this.damagePlayer(4, 0);
      }
    }

    if (p.dim === DimensionId.End && p.y > WORLD_HEIGHT - 4) {
      this.damagePlayer(20, 0);
    }

    if (this.gameMode === 'survival' || this.gameMode === 'adventure') {
      if (headBlock === BlockId.Water && !this.hasEffect('water_breathing')) {
        p.oxygen = Math.max(0, p.oxygen - dt * 1.1);
        if (p.oxygen <= 0) {
          this.drownTimer += dt;
          if (this.drownTimer >= 1.0) {
            this.drownTimer = 0;
            this.damagePlayer(2, 0);
          }
        }
      } else {
        p.oxygen = Math.min(p.maxOxygen, p.oxygen + dt * 3.5);
        this.drownTimer = 0;
      }
    }

    const soulSlow = feetUnder === BlockId.SoulSand ? 0.58 : 1.0;
    const speedPotionMul = this.hasEffect('speed') ? 1.35 : 1.0;
    const ridingMul = p.ridingMobUid ? 1.55 : 1.0;
    const baseSpeed =
      (p.flying ? 11.5 : p.sneaking ? 2.6 : p.sprinting ? 7.6 : 5.4) * soulSlow * speedPotionMul * ridingMul;
    const speed = p.inWater ? baseSpeed * 0.62 : p.inLava ? baseSpeed * 0.45 : baseSpeed;

    p.vx = moveX * speed;

    if (p.flying) {
      let flyY = 0;
      if (jumpHeld) flyY -= 1;
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown') || p.sneaking) flyY += 1;
      if (Math.abs(this.virtualMoveY) > 0.25) flyY = this.virtualMoveY;
      p.vy = flyY * 9.5;
      p.fallStartY = p.y;
    } else if (onVine) {
      p.fallStartY = p.y;
      if (jumpHeld) p.vy = -5.2;
      else if (this.keys.has('KeyS') || this.keys.has('ArrowDown') || this.virtualMoveY > 0.35) p.vy = 4.6;
      else p.vy = 0;
    } else {
      if (p.onGround) this.coyoteTimer = 0.11;
      else this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);

      if (p.inWater) {
        p.vy += 10 * dt;
        if (jumpHeld) p.vy = -5.2;
        if (p.vy > 3.5) p.vy = 3.5;
        p.fallStartY = p.y;
      } else if (p.inLava) {
        p.vy += 12 * dt;
        if (jumpHeld) p.vy = -4.2;
        if (p.vy > 2.5) p.vy = 2.5;
        p.fallStartY = p.y;
      } else {
        p.vy += 28 * dt;
        if (p.vy > 22) p.vy = 22;
        if (this.jumpBufferTimer > 0 && this.coyoteTimer > 0) {
          p.vy = p.ridingMobUid ? -11.0 : -9.6;
          p.onGround = false;
          this.coyoteTimer = 0;
          this.jumpBufferTimer = 0;
          sound.playJump();
        }
      }
    }

    const hw = p.width / 2;
    let nextX = p.x + p.vx * dt;

    // Sneak edge protection
    if (p.sneaking && p.onGround && !p.flying && Math.abs(p.vx) > 0.01) {
      const checkFootY = Math.floor(p.y + p.height + 0.15);
      const edgeLeft = getBlockDef(this.world.getBlock(Math.floor(nextX - hw * 0.8), checkFootY, p.dim)).solid;
      const edgeRight = getBlockDef(this.world.getBlock(Math.floor(nextX + hw * 0.8), checkFootY, p.dim)).solid;
      if (!edgeLeft && !edgeRight) {
        nextX = p.x;
        p.vx = 0;
      }
    }

    const topY = Math.floor(p.y + 0.06);
    const botY = Math.floor(p.y + p.height - 0.06);
    const checkX = p.vx >= 0 ? Math.floor(nextX + hw) : Math.floor(nextX - hw);
    let hitX = false;
    let hitOnlyBot = true;
    for (let by = topY; by <= botY; by++) {
      if (getBlockDef(this.world.getBlock(checkX, by, p.dim)).solid) {
        hitX = true;
        if (by !== botY) hitOnlyBot = false;
      }
    }
    if (!hitX) {
      p.x = nextX;
    } else {
      const botDef = getBlockDef(this.world.getBlock(checkX, botY, p.dim));
      const canStepHalf =
        p.onGround &&
        hitOnlyBot &&
        botDef.isHalfBlock &&
        !getBlockDef(this.world.getBlock(checkX, botY - 1, p.dim)).solid &&
        !getBlockDef(this.world.getBlock(checkX, botY - 2, p.dim)).solid &&
        !getBlockDef(this.world.getBlock(Math.floor(p.x), Math.floor(botY - p.height + 0.06), p.dim)).solid;
      if (canStepHalf) {
        p.x = nextX;
        p.y = botY - p.height;
        p.vy = 0;
        p.onGround = true;
        p.fallStartY = p.y;
      } else {
        if (p.vx > 0) p.x = checkX - hw - 0.001;
        else if (p.vx < 0) p.x = checkX + 1 + hw + 0.001;
        p.vx = 0;
      }
    }

    const prevOnGround = p.onGround;
    const nextY = p.y + p.vy * dt;
    const leftX = Math.floor(p.x - hw + 0.04);
    const rightX = Math.floor(p.x + hw - 0.04);
    p.onGround = false;

    if (p.vy >= 0) {
      const footY = Math.floor(nextY + p.height);
      let hit = false;
      for (let bx = leftX; bx <= rightX; bx++) {
        if (getBlockDef(this.world.getBlock(bx, footY, p.dim)).solid) {
          hit = true;
          break;
        }
      }
      if (hit) {
        p.y = footY - p.height;
        p.vy = 0;
        p.onGround = true;

        if (!prevOnGround && !p.flying && !p.inWater) {
          const fallDist = p.y - p.fallStartY;
          if (fallDist > 3.8 && (this.gameMode === 'survival' || this.gameMode === 'adventure')) {
            const rawFall = Math.floor(fallDist - 3.5);
            const ffRed = getFeatherFallingReduction(p.armor);
            const dmg = Math.max(0, Math.round(rawFall * (1 - ffRed)));
            if (dmg > 0) this.damagePlayer(dmg, 0);
          }
          const groundBlock = this.world.getBlock(Math.floor(p.x), footY, p.dim);
          sound.playStep(getBlockDef(groundBlock).soundMaterial);
        }
        p.fallStartY = p.y;
      } else {
        p.y = nextY;
        if (p.vy < 0 || prevOnGround) p.fallStartY = p.y;
        p.fallStartY = Math.min(p.fallStartY, p.y);
      }
    } else {
      const headY = Math.floor(nextY);
      let hit = false;
      for (let bx = leftX; bx <= rightX; bx++) {
        if (getBlockDef(this.world.getBlock(bx, headY, p.dim)).solid) {
          hit = true;
          break;
        }
      }
      if (hit) {
        p.y = headY + 1;
        p.vy = 0;
      } else {
        p.y = nextY;
      }
      p.fallStartY = Math.min(p.fallStartY, p.y);
    }

    if (Math.abs(p.vx) > 0.25 && p.onGround) {
      p.walkCycle += dt * (p.sprinting ? 14 : p.sneaking ? 6 : 9.5);
      const footBlock = this.world.getBlock(Math.floor(p.x), Math.floor(p.y + p.height + 0.1), p.dim);
      sound.playStep(getBlockDef(footBlock).soundMaterial);
    } else {
      p.walkCycle *= 0.85;
    }

    if (this.gameMode === 'survival' || this.gameMode === 'adventure') {
      if (this.difficulty === 'peaceful') {
        p.hunger = p.maxHunger;
        if (p.hp < p.maxHp) p.hp = Math.min(p.maxHp, p.hp + dt * 1.2);
      } else {
        const drain = (Math.abs(p.vx) > 0.3 ? (p.sprinting ? 0.14 : 0.04) : 0.012) * dt;
        if (p.saturation > 0) p.saturation = Math.max(0, p.saturation - drain);
        else p.hunger = Math.max(0, p.hunger - drain);

        if (p.hunger >= 17 && p.hp < p.maxHp) {
          this.regenTimer += dt;
          if (this.regenTimer >= 2.8) {
            this.regenTimer = 0;
            p.hp = Math.min(p.maxHp, p.hp + 1);
            p.hunger = Math.max(0, p.hunger - 0.5);
          }
        } else if (p.hunger <= 0 && p.hp > 1) {
          this.starveTimer += dt;
          if (this.starveTimer >= 3.0) {
            this.starveTimer = 0;
            this.damagePlayer(1, 0);
          }
        }
      }
    }
  }

  private getTargetTile(): { wx: number; wy: number; inReach: boolean } {
    if (this.mobileMode && !this.pointerInside) {
      const wx = Math.floor(this.player.x + this.player.facing * 1.4);
      const wy = Math.floor(this.player.y + this.player.height * 0.5);
      return { wx, wy, inReach: true };
    }
    const worldPxX = this.mouseScreenX + this.camX;
    const worldPxY = this.mouseScreenY + this.camY;
    const wx = Math.floor(worldPxX / TILE_SIZE);
    const wy = Math.floor(worldPxY / TILE_SIZE);
    const cx = this.player.x;
    const cy = this.player.y + this.player.height * 0.4;
    const dist = Math.hypot(wx + 0.5 - cx, wy + 0.5 - cy);
    return { wx, wy, inReach: dist <= 5.8 };
  }

  private tryMeleeAttack(): boolean {
    const p = this.player;
    p.swingTimer = 0.24;

    const held = p.inventory[p.selectedSlot];
    const heldDef = held ? getItemDef(held.id) : undefined;
    const isCrit = !p.onGround && p.vy > 0.5 && !p.inWater && !p.flying;
    const strengthBonus = this.hasEffect('strength') ? 3 : 0;
    const sharpBonus = getSharpnessDamage(held ?? null);
    const baseDamage = ((heldDef?.attackDamage ?? 1.5) + sharpBonus + strengthBonus) * (isCrit ? 1.5 : 1);

    const worldX =
      this.mobileMode && !this.pointerInside ? p.x + p.facing * 1.5 : (this.mouseScreenX + this.camX) / TILE_SIZE;
    const worldY =
      this.mobileMode && !this.pointerInside ? p.y + p.height * 0.5 : (this.mouseScreenY + this.camY) / TILE_SIZE;

    // 1. Check End Crystals & Ender Dragon in The End
    if (p.dim === DimensionId.End) {
      for (const c of this.crystals) {
        if (!c.alive) continue;
        if (Math.hypot(c.x - p.x, c.y - (p.y + 0.8)) <= 5.8 && Math.hypot(c.x - worldX, c.y - worldY) <= 1.6) {
          sound.playExplosion();
          this.triggerShake(7, 0.25);
          this.spawnParticles(c.x, c.y, '#e879f9', 20);
          if (this.isMultiplayer) {
            networkClient.hitCrystal(c.uid);
          } else {
            c.alive = false;
            c.hp = 0;
            if (this.dragon.healingCrystalUid === c.uid) {
              this.dragon.hp = Math.max(1, this.dragon.hp - 12);
              this.dragon.hurtTimer = 0.35;
              this.dragon.healingCrystalUid = null;
            }
          }
          return true;
        }
      }

      if (this.dragon.alive && this.dragon.phase !== 'dying') {
        const dPlayer = Math.hypot(this.dragon.x - p.x, this.dragon.y - (p.y + 0.8));
        const dCursor = Math.hypot(this.dragon.x - worldX, this.dragon.y - worldY);
        if (dPlayer <= 7.2 && dCursor <= 4.2) {
          sound.playAttack();
          this.hitstopTimer = 0.04;
          this.triggerShake(5, 0.14);
          this.spawnParticles(this.dragon.x, this.dragon.y, isCrit ? '#facc15' : '#e879f9', 12);
          if (this.isMultiplayer) {
            networkClient.hitDragon(baseDamage);
          } else {
            this.dragon.hp = Math.max(0, this.dragon.hp - baseDamage);
            this.dragon.hurtTimer = 0.25;
          }
          return true;
        }
      }
    }

    // 2. Check Wither Boss
    if (this.wither && this.wither.alive && this.wither.dim === p.dim && this.wither.chargeTimer <= 0) {
      const dPlayer = Math.hypot(this.wither.x - p.x, this.wither.y - (p.y + 0.8));
      const dCursor = Math.hypot(this.wither.x - worldX, this.wither.y - worldY);
      if (dPlayer <= 6.2 && dCursor <= 2.4) {
        sound.playAttack();
        this.hitstopTimer = 0.04;
        this.triggerShake(5, 0.14);
        this.spawnParticles(this.wither.x, this.wither.y, isCrit ? '#facc15' : '#64748b', 12);
        if (this.isMultiplayer) {
          networkClient.hitWither(baseDamage);
        } else {
          this.wither.hp = Math.max(0, this.wither.hp - baseDamage);
          this.wither.hurtTimer = 0.25;
        }
        return true;
      }
    }

    // 3. Check Mobs in current dimension
    let bestMob: MobEntity | null = null;
    let bestDist = 4.6;
    for (const m of this.mobs) {
      if (m.dim !== p.dim) continue;
      const mcx = m.x;
      const mcy = m.y + m.height * 0.5;
      const dToPlayer = Math.hypot(mcx - p.x, mcy - (p.y + p.height * 0.45));
      const dToCursor = Math.hypot(mcx - worldX, mcy - worldY);
      if (dToPlayer <= 4.5 && dToCursor <= 1.7 && dToPlayer < bestDist) {
        bestMob = m;
        bestDist = dToPlayer;
      }
    }

    if (bestMob) {
      sound.playAttack();
      const knockDir = bestMob.x >= p.x ? 1 : -1;
      this.hitstopTimer = 0.035;
      this.triggerShake(3, 0.1);
      this.spawnParticles(bestMob.x, bestMob.y + bestMob.height * 0.5, isCrit ? '#facc15' : '#ef4444', isCrit ? 14 : 8);

      if (this.isMultiplayer) {
        networkClient.hitMob(bestMob.uid, baseDamage, knockDir);
      } else {
        bestMob.hp -= baseDamage;
        bestMob.hurtTimer = 0.28;
        bestMob.aggro = true;
        bestMob.vx = knockDir * 6.5;
        bestMob.vy = -4.2;
        if (bestMob.hp <= 0) {
          const idx = this.mobs.indexOf(bestMob);
          if (idx >= 0) {
            this.handleMobDeath(bestMob);
            this.mobs.splice(idx, 1);
          }
        }
      }

      if (held && held.durability !== undefined && (this.gameMode === 'survival' || this.gameMode === 'adventure')) {
        if (!shouldSkipDurabilityLoss(held)) {
          held.durability--;
          if (held.durability <= 0) p.inventory[p.selectedSlot] = null;
        }
      }
      this.emitHud();
      return true;
    }
    return false;
  }

  private async handleBlockInteraction(dt: number) {
    if (this.gameMode === 'spectator') {
      this.mouseRightJustPressed = false;
      this.virtualPlaceJustPressed = false;
      return;
    }

    const p = this.player;
    const target = this.getTargetTile();
    const isBreaking = this.mouseLeftDown || this.virtualBreakHeld;
    const isPlacing = this.mouseRightJustPressed || this.virtualPlaceJustPressed;
    this.mouseRightJustPressed = false;
    this.virtualPlaceJustPressed = false;

    const held = p.inventory[p.selectedSlot];
    const heldDef = held ? getItemDef(held.id) : undefined;

    if (isBreaking && target.inReach) {
      const b = this.world.getBlock(target.wx, target.wy, p.dim);
      const bdef = getBlockDef(b);

      if (b !== BlockId.Air && bdef.breakable) {
        if (this.gameMode === 'adventure' && bdef.preferredTool !== ToolCategory.None && heldDef?.toolCategory !== bdef.preferredTool) {
          if (this.adventureToastCooldown <= 0) {
            this.adventureToastCooldown = 1.6;
            this.showToast('Adventure mode requires the matching tool!');
          }
          this.miningPos = null;
          this.miningProgress = 0;
        } else {
          p.swingTimer = 0.16;
          if (!this.miningPos || this.miningPos.x !== target.wx || this.miningPos.y !== target.wy) {
            this.miningPos = { x: target.wx, y: target.wy };
            this.miningProgress = 0;
            this.miningSoundTimer = 0;
          }

          if (this.gameMode === 'creative') {
            this.breakBlockAt(target.wx, target.wy, b, false, held ?? null);
            this.miningPos = null;
            this.miningProgress = 0;
          } else {
            let speed = 1.0;
            const canHarvest =
              !bdef.requiresCorrectTool ||
              (heldDef?.toolCategory === bdef.preferredTool && (heldDef.toolTier ?? 0) >= bdef.minTier);

            if (heldDef?.toolCategory && heldDef.toolCategory === bdef.preferredTool) {
              speed = (heldDef.miningSpeed ?? 1.5) * getEfficiencyMultiplier(held ?? null);
            } else if (held?.id === 'shears' && (b === BlockId.Leaves || b === BlockId.WhiteWool || b === BlockId.RedWool)) {
              speed = 5.0;
            } else if (bdef.requiresCorrectTool) {
              speed = 0.35;
            }

            const needed = Math.max(0.06, bdef.hardness / speed);
            this.miningProgress += dt / needed;
            this.miningSoundTimer += dt;
            if (this.miningSoundTimer >= 0.22) {
              this.miningSoundTimer = 0;
              sound.playHit(bdef.soundMaterial);
              this.spawnParticles(target.wx + 0.5, target.wy + 0.5, this.getBlockParticleColor(b), 3);
            }

            if (this.miningProgress >= 1) {
              this.breakBlockAt(target.wx, target.wy, b, canHarvest, held ?? null);
              if (held && held.durability !== undefined && !shouldSkipDurabilityLoss(held)) {
                held.durability--;
                if (held.durability <= 0) p.inventory[p.selectedSlot] = null;
                this.emitHud();
              }
              this.miningPos = null;
              this.miningProgress = 0;
            }
          }
        }
      } else {
        this.miningPos = null;
        this.miningProgress = 0;
      }
    } else {
      this.miningPos = null;
      this.miningProgress = 0;
    }

    if (isPlacing) {
      const worldX =
        this.mobileMode && !this.pointerInside ? p.x + p.facing * 1.5 : (this.mouseScreenX + this.camX) / TILE_SIZE;
      const worldY =
        this.mobileMode && !this.pointerInside ? p.y + p.height * 0.5 : (this.mouseScreenY + this.camY) / TILE_SIZE;

      // A. Mob right-click interactions (Villager trade, Wolf tame, Sheep shear, Piglin barter, Horse mount, Breed)
      for (const m of this.mobs) {
        if (m.dim !== p.dim) continue;
        const mcx = m.x;
        const mcy = m.y + m.height * 0.5;
        if (Math.hypot(mcx - p.x, mcy - (p.y + 0.8)) <= 4.5 && Math.hypot(mcx - worldX, mcy - worldY) <= 1.35) {
          if (m.type === MobType.Villager) {
            this.setModal('villager', null, m.uid);
            return;
          }
          if (m.type === MobType.Piglin && held?.id === 'gold_ingot') {
            if (this.gameMode !== 'creative') {
              held.count--;
              if (held.count <= 0) p.inventory[p.selectedSlot] = null;
            }
            const reward = PIGLIN_BARTER_DROPS[Math.floor(Math.random() * PIGLIN_BARTER_DROPS.length)];
            this.spawnDrop(m.x, m.y + 0.5, { ...reward }, m.dim);
            sound.playPickup();
            this.spawnParticles(m.x, m.y + 0.6, '#facc15', 10);
            this.emitHud();
            return;
          }
          if (m.type === MobType.Wolf && !m.tamed && held?.id === 'bone') {
            m.tamed = true;
            m.hostile = false;
            m.ownerId = 'local';
            if (this.gameMode !== 'creative') {
              held.count--;
              if (held.count <= 0) p.inventory[p.selectedSlot] = null;
            }
            sound.playPickup();
            this.spawnParticles(m.x, m.y + 0.4, '#f43f5e', 12);
            this.showToast('Wolf Tamed!');
            this.emitHud();
            return;
          }
          if (m.type === MobType.Sheep && held?.id === 'shears') {
            const woolCount = 1 + Math.floor(Math.random() * 3);
            this.spawnDrop(m.x, m.y + 0.5, { id: 'wool', count: woolCount }, m.dim);
            if (held.durability !== undefined && this.gameMode !== 'creative') {
              held.durability--;
              if (held.durability <= 0) p.inventory[p.selectedSlot] = null;
            }
            sound.playPickup();
            this.emitHud();
            return;
          }
          if (
            (m.type === MobType.Cow || m.type === MobType.Pig || m.type === MobType.Sheep) &&
            (held?.id === 'wheat' || held?.id === 'carrot')
          ) {
            if (this.gameMode !== 'creative') {
              held.count--;
              if (held.count <= 0) p.inventory[p.selectedSlot] = null;
            }
            if (this.mobs.length < 28) {
              this.mobs.push(createMob(m.type, m.x + 0.8, m.y, m.dim));
            }
            this.spawnParticles(m.x, m.y + 0.5, '#f43f5e', 10);
            sound.playPickup();
            this.emitHud();
            return;
          }
          if (m.type === MobType.Horse || m.type === MobType.Donkey) {
            if (p.ridingMobUid === m.uid) {
              p.ridingMobUid = null;
              m.ridingPlayerId = undefined;
              this.showToast('Dismounted');
            } else {
              p.ridingMobUid = m.uid;
              m.ridingPlayerId = 'local';
              this.showToast(`Mounted ${m.type === MobType.Horse ? 'Horse' : 'Donkey'}`);
            }
            return;
          }
        }
      }

      // B. In-world interactable blocks (Doors, Trapdoors, Levers, Buttons, Stations, Log Stripping, Tilling)
      if (target.inReach) {
        const b = this.world.getBlock(target.wx, target.wy, p.dim);

        if (b === BlockId.OakDoorClosed || b === BlockId.OakDoorOpen) {
          const nextDoor = b === BlockId.OakDoorClosed ? BlockId.OakDoorOpen : BlockId.OakDoorClosed;
          this.world.setBlock(target.wx, target.wy, nextDoor, p.dim);
          if (this.isMultiplayer) networkClient.sendPlaceBlock(p.dim, target.wx, target.wy, nextDoor);
          if (this.world.getBlock(target.wx, target.wy - 1, p.dim) === b) {
            this.world.setBlock(target.wx, target.wy - 1, nextDoor, p.dim);
            if (this.isMultiplayer) networkClient.sendPlaceBlock(p.dim, target.wx, target.wy - 1, nextDoor);
          } else if (this.world.getBlock(target.wx, target.wy + 1, p.dim) === b) {
            this.world.setBlock(target.wx, target.wy + 1, nextDoor, p.dim);
            if (this.isMultiplayer) networkClient.sendPlaceBlock(p.dim, target.wx, target.wy + 1, nextDoor);
          }
          sound.playPlace('wood');
          p.swingTimer = 0.16;
          return;
        }

        if (b === BlockId.OakTrapdoorClosed || b === BlockId.OakTrapdoorOpen) {
          const nextTrap = b === BlockId.OakTrapdoorClosed ? BlockId.OakTrapdoorOpen : BlockId.OakTrapdoorClosed;
          if (this.isMultiplayer) networkClient.sendRedstoneInteract(p.dim, target.wx, target.wy);
          else {
            this.world.setBlock(target.wx, target.wy, nextTrap, p.dim);
            this.applyRedstoneResult(this.redstone.evaluateAround(this.world, p.dim, target.wx, target.wy));
          }
          sound.playPlace('wood');
          p.swingTimer = 0.16;
          return;
        }

        if (b === BlockId.LeverOff || b === BlockId.LeverOn || b === BlockId.StoneButtonOff) {
          if (this.isMultiplayer) {
            networkClient.sendRedstoneInteract(p.dim, target.wx, target.wy);
          } else {
            const nextId =
              b === BlockId.LeverOff
                ? BlockId.LeverOn
                : b === BlockId.LeverOn
                  ? BlockId.LeverOff
                  : BlockId.StoneButtonOn;
            if (b === BlockId.StoneButtonOff) {
              this.redstone.triggerTimedBlock(p.dim, target.wx, target.wy, 1.0);
            }
            this.world.setBlock(target.wx, target.wy, nextId, p.dim);
            this.applyRedstoneResult(this.redstone.evaluateAround(this.world, p.dim, target.wx, target.wy));
          }
          sound.playLeverClick();
          p.swingTimer = 0.16;
          return;
        }

        const bdef = getBlockDef(b);
        if (bdef.interactable) {
          this.setModal(bdef.interactable, { x: target.wx, y: target.wy });
          return;
        }

        // Hoe -> Till Grass/Dirt into Farmland
        if (heldDef?.toolCategory === ToolCategory.Hoe && (b === BlockId.Grass || b === BlockId.Dirt || b === BlockId.SnowGrass)) {
          const above = this.world.getBlock(target.wx, target.wy - 1, p.dim);
          if (above === BlockId.Air || above === BlockId.TallGrass) {
            this.world.setBlock(target.wx, target.wy, BlockId.Farmland, p.dim);
            if (this.isMultiplayer) networkClient.sendPlaceBlock(p.dim, target.wx, target.wy, BlockId.Farmland);
            sound.playPlace('dirt');
            p.swingTimer = 0.16;
            if (held && held.durability !== undefined && this.gameMode !== 'creative' && !shouldSkipDurabilityLoss(held)) {
              held.durability--;
              if (held.durability <= 0) p.inventory[p.selectedSlot] = null;
              this.emitHud();
            }
            return;
          }
        }

        // Axe -> Strip logs
        if (heldDef?.toolCategory === ToolCategory.Axe) {
          const stripMap: Partial<Record<BlockId, BlockId>> = {
            [BlockId.OakWood]: BlockId.StrippedOakWood,
            [BlockId.BirchWood]: BlockId.StrippedBirchWood,
            [BlockId.SpruceWood]: BlockId.StrippedSpruceWood,
            [BlockId.CherryWood]: BlockId.StrippedCherryWood,
          };
          const stripped = stripMap[b];
          if (stripped) {
            this.world.setBlock(target.wx, target.wy, stripped, p.dim);
            if (this.isMultiplayer) networkClient.sendPlaceBlock(p.dim, target.wx, target.wy, stripped);
            sound.playPlace('wood');
            p.swingTimer = 0.16;
            return;
          }
        }
      }

      if (!held || !heldDef) return;

      // C. Fishing Rod -> Cast or Reel in
      if (held.id === 'fishing_rod') {
        if (this.fishingBobber && this.fishingBobber.active) {
          if (this.fishingBobber.biteReady) {
            const lootRoll = Math.random();
            let catchItem: ItemStack = { id: 'raw_cod', count: 1 };
            if (lootRoll < 0.36) catchItem = { id: 'raw_cod', count: 1 };
            else if (lootRoll < 0.62) catchItem = { id: 'raw_salmon', count: 1 };
            else if (lootRoll < 0.74) catchItem = { id: 'tropical_fish', count: 1 };
            else if (lootRoll < 0.84) catchItem = { id: 'pufferfish', count: 1 };
            else if (lootRoll < 0.90) catchItem = { id: 'nautilus_shell', count: 1 };
            else if (lootRoll < 0.95) catchItem = { id: 'emerald', count: 1 };
            else if (lootRoll < 0.98) catchItem = { id: 'saddle', count: 1 };
            else {
              const eKeys: EnchantmentId[] = ['sharpness', 'efficiency', 'protection', 'fortune', 'unbreaking'];
              const ek = eKeys[Math.floor(Math.random() * eKeys.length)];
              catchItem = { id: 'enchanted_book', count: 1, enchants: { [ek]: 2 } };
            }
            this.addItemToInventory(catchItem);
            this.addXp(5);
            sound.playPickup();
            this.showToast(`Caught ${getItemDef(catchItem.id)?.name ?? catchItem.id}!`);
          } else {
            sound.playFishingCast();
          }
          this.fishingBobber = null;
          if (held.durability !== undefined && this.gameMode !== 'creative') {
            held.durability--;
            if (held.durability <= 0) p.inventory[p.selectedSlot] = null;
            this.emitHud();
          }
        } else {
          const ang = Math.atan2(worldY - (p.y + 0.7), worldX - p.x);
          this.fishingBobber = {
            x: p.x + Math.cos(ang) * 0.8,
            y: p.y + 0.6,
            vx: Math.cos(ang) * 11,
            vy: Math.sin(ang) * 11 - 3,
            inWater: false,
            biteTimer: 1.5 + Math.random() * 2.2,
            biteReady: false,
            active: true,
          };
          sound.playFishingCast();
        }
        p.swingTimer = 0.2;
        return;
      }

      // D. Bow & Crossbow -> Fire Arrow
      if (heldDef.toolCategory === ToolCategory.Bow || heldDef.toolCategory === ToolCategory.Crossbow) {
        const hasInf = (held.enchants?.infinity ?? 0) > 0 || this.gameMode === 'creative';
        let arrowIdx = -1;
        if (!hasInf) {
          arrowIdx = p.inventory.findIndex((s) => s !== null && s.id === 'arrow' && s.count > 0);
          if (arrowIdx < 0) {
            this.showToast('Out of Arrows!');
            return;
          }
          p.inventory[arrowIdx]!.count--;
          if (p.inventory[arrowIdx]!.count <= 0) p.inventory[arrowIdx] = null;
        }
        const ang = Math.atan2(worldY - (p.y + 0.7), worldX - p.x);
        const speed = heldDef.toolCategory === ToolCategory.Crossbow ? 24 : 20;
        const pwrBonus = (held.enchants?.power ?? 0) * 1.6;
        this.projectiles.push({
          uid: allocUid(),
          dim: p.dim,
          kind: 'arrow',
          x: p.x + Math.cos(ang) * 0.7,
          y: p.y + 0.7,
          vx: Math.cos(ang) * speed,
          vy: Math.sin(ang) * speed,
          fromHostile: false,
          ownerId: 'local',
          damage: (heldDef.attackDamage ?? 7) + pwrBonus,
          life: 4.0,
          flaming: (held.enchants?.flame ?? 0) > 0,
        });
        sound.playBowShoot();
        p.swingTimer = 0.2;
        if (held.durability !== undefined && this.gameMode !== 'creative' && !shouldSkipDurabilityLoss(held)) {
          held.durability--;
          if (held.durability <= 0) p.inventory[p.selectedSlot] = null;
        }
        this.emitHud();
        return;
      }

      // E. Trident Throw
      if (heldDef.toolCategory === ToolCategory.Trident) {
        const ang = Math.atan2(worldY - (p.y + 0.7), worldX - p.x);
        this.projectiles.push({
          uid: allocUid(),
          dim: p.dim,
          kind: 'trident',
          x: p.x + Math.cos(ang) * 0.8,
          y: p.y + 0.7,
          vx: Math.cos(ang) * 21,
          vy: Math.sin(ang) * 21,
          fromHostile: false,
          ownerId: 'local',
          damage: (heldDef.attackDamage ?? 9) + getSharpnessDamage(held),
          life: 2.5,
        });
        sound.playBowShoot();
        p.swingTimer = 0.22;
        if (held.durability !== undefined && this.gameMode !== 'creative') {
          held.durability--;
          if (held.durability <= 0) p.inventory[p.selectedSlot] = null;
        }
        this.emitHud();
        return;
      }

      // F. Drink Potion
      if (held.id === 'potion') {
        const pType: PotionType = held.potion ?? 'water';
        const spec = POTION_SPECS[pType];
        if (spec) {
          if (spec.instantHeal) {
            p.hp = Math.min(p.maxHp, p.hp + spec.instantHeal);
          }
          if (spec.effect) {
            this.addStatusEffect(spec.effect, spec.duration, 1);
          }
          sound.playSplashPotion();
          this.spawnParticles(p.x, p.y + 0.6, spec.color, 12);
          if (this.gameMode !== 'creative') {
            p.inventory[p.selectedSlot] = { id: 'glass_bottle', count: 1 };
          }
          this.showToast(spec.name);
          this.emitHud();
        }
        return;
      }

      // G. Bone Meal -> Instant tree or crop growth
      if (held.id === 'bone_meal' && target.inReach) {
        const tb = this.world.getBlock(target.wx, target.wy, p.dim);
        const posKey = `${p.dim}:${target.wx},${target.wy}`;
        if (getTreeKindForSapling(tb)) {
          const ok = this.isMultiplayer
            ? await networkClient.boneMealSapling(p.dim, target.wx, target.wy)
            : this.world.growTreeAt(target.wx, target.wy, p.dim).length > 0;
          if (ok) {
            sound.playPickup();
            this.spawnParticles(target.wx + 0.5, target.wy + 0.5, '#65a30d', 16);
            p.swingTimer = 0.16;
            if (this.gameMode !== 'creative') {
              held.count--;
              if (held.count <= 0) p.inventory[p.selectedSlot] = null;
              this.emitHud();
            }
          }
        } else if (getBlockDef(tb).isCrop && (this.world.crops[posKey] ?? 0) < 3) {
          this.world.crops[posKey] = 3;
          sound.playPickup();
          this.spawnParticles(target.wx + 0.5, target.wy + 0.5, '#84cc16', 12);
          if (this.gameMode !== 'creative') {
            held.count--;
            if (held.count <= 0) p.inventory[p.selectedSlot] = null;
            this.emitHud();
          }
        }
        return;
      }

      // H. Flint and Steel -> Ignite Nether Portal or TNT
      if (held.id === 'flint_and_steel' && target.inReach) {
        const tb = this.world.getBlock(target.wx, target.wy, p.dim);
        if (tb === BlockId.TNT && !this.isMultiplayer) {
          this.world.setBlock(target.wx, target.wy, BlockId.Air, p.dim);
          this.explodeAt(target.wx + 0.5, target.wy + 0.5, 3.8, p.dim);
          return;
        }
        const ignited = this.isMultiplayer
          ? await networkClient.ignitePortal(p.dim, target.wx, target.wy)
          : this.world.tryIgniteNetherPortal(target.wx, target.wy, p.dim);
        if (ignited) {
          sound.playExplosion();
          this.spawnParticles(target.wx + 0.5, target.wy + 0.5, '#c084fc', 16);
          this.showToast('Nether Portal Ignited!');
          if (held.durability !== undefined && this.gameMode !== 'creative') {
            held.durability--;
            if (held.durability <= 0) p.inventory[p.selectedSlot] = null;
            this.emitHud();
          }
        } else {
          this.showToast('Build a closed Obsidian frame (at least 4×5) to ignite!');
        }
        return;
      }

      // I. Eye of Ender -> Activate End Portal Frame OR Seek Stronghold
      if (held.id === 'ender_eye') {
        if (target.inReach && this.world.getBlock(target.wx, target.wy, p.dim) === BlockId.EndPortalFrame) {
          const ok = this.isMultiplayer
            ? await networkClient.insertEnderEye(target.wx, target.wy)
            : this.world.tryActivateEndFrame(target.wx, target.wy);
          if (ok) {
            sound.playPickup();
            this.spawnParticles(target.wx + 0.5, target.wy, '#34d399', 14);
            if (this.gameMode !== 'creative') {
              held.count--;
              if (held.count <= 0) p.inventory[p.selectedSlot] = null;
              this.emitHud();
            }
          }
          return;
        }
        if (p.dim === DimensionId.Overworld) {
          const shX = this.world.getNearestStrongholdX(p.x);
          const dx = shX - p.x;
          const dirLabel = dx >= 0 ? 'East (Right)' : 'West (Left)';
          this.projectiles.push({
            uid: allocUid(),
            dim: DimensionId.Overworld,
            kind: 'ender_eye',
            x: p.x,
            y: p.y + 0.6,
            vx: (dx >= 0 ? 1 : -1) * 9,
            vy: -3.5,
            fromHostile: false,
            damage: 0,
            life: 1.8,
          });
          sound.playPickup();
          this.showToast(`Stronghold: ${Math.abs(Math.round(dx))} blocks ${dirLabel} (depth Y ~142)`);
        }
        return;
      }

      // J. Plant Crops if standing next to Farmland/SoulSand
      if (heldDef.plantCropId !== undefined && target.inReach) {
        const cur = this.world.getBlock(target.wx, target.wy, p.dim);
        const below = this.world.getBlock(target.wx, target.wy + 1, p.dim);
        const canPlant =
          (cur === BlockId.Air || cur === BlockId.TallGrass) &&
          ((heldDef.plantCropId === BlockId.NetherWartCrop && below === BlockId.SoulSand) ||
            (heldDef.plantCropId !== BlockId.NetherWartCrop && below === BlockId.Farmland));
        if (canPlant) {
          this.world.setBlock(target.wx, target.wy, heldDef.plantCropId, p.dim);
          if (this.isMultiplayer) networkClient.sendPlaceBlock(p.dim, target.wx, target.wy, heldDef.plantCropId);
          sound.playPlace('grass');
          if (this.gameMode !== 'creative') {
            held.count--;
            if (held.count <= 0) p.inventory[p.selectedSlot] = null;
            this.emitHud();
          }
          return;
        }
      }

      // K. Eat Food
      if (heldDef.foodHunger && (this.gameMode === 'survival' || this.gameMode === 'adventure') && p.hunger < p.maxHunger) {
        p.hunger = Math.min(p.maxHunger, p.hunger + heldDef.foodHunger);
        p.saturation = Math.min(20, p.saturation + (heldDef.foodSaturation ?? 2));
        if (held.id === 'golden_apple') {
          this.addStatusEffect('regeneration', 12, 1);
        }
        held.count--;
        if (held.count <= 0) p.inventory[p.selectedSlot] = null;
        sound.playEat();
        this.emitHud();
        return;
      }

      // L. Quick-equip Armor
      if (heldDef.armorSlot !== undefined) {
        const prevArmor = p.armor[heldDef.armorSlot];
        p.armor[heldDef.armorSlot] = held;
        p.inventory[p.selectedSlot] = prevArmor;
        sound.playPlace('stone');
        this.emitHud();
        return;
      }

      // M. Place Block
      if (heldDef.placeBlockId !== undefined && heldDef.plantCropId === undefined && target.inReach) {
        const cur = this.world.getBlock(target.wx, target.wy, p.dim);
        const replaceable =
          cur === BlockId.Air || cur === BlockId.Water || cur === BlockId.Lava || cur === BlockId.TallGrass;
        if (!replaceable) return;

        const placeDef = getBlockDef(heldDef.placeBlockId);
        if (placeDef.isSapling) {
          const soil = this.world.getBlock(target.wx, target.wy + 1, p.dim);
          if (soil !== BlockId.Grass && soil !== BlockId.Dirt && soil !== BlockId.SnowGrass) {
            this.showToast('Saplings must be planted on Dirt or Grass!');
            return;
          }
        }
        if (placeDef.solid) {
          const pLeft = p.x - p.width / 2;
          const pRight = p.x + p.width / 2;
          const pTop = p.y;
          const pBot = p.y + p.height;
          if (
            target.wx + 1 > pLeft + 0.04 &&
            target.wx < pRight - 0.04 &&
            target.wy + 1 > pTop + 0.04 &&
            target.wy < pBot - 0.04
          ) {
            return;
          }
        }

        this.world.setBlock(target.wx, target.wy, heldDef.placeBlockId, p.dim);
        if (this.isMultiplayer) {
          networkClient.sendPlaceBlock(p.dim, target.wx, target.wy, heldDef.placeBlockId);
        } else {
          this.applyRedstoneResult(this.redstone.notifyBlockChanged(this.world, p.dim, target.wx, target.wy));
        }
        sound.playPlace(placeDef.soundMaterial);
        p.swingTimer = 0.16;

        if (this.gameMode !== 'creative' && heldDef.placeBlockId !== BlockId.Water && heldDef.placeBlockId !== BlockId.Lava) {
          held.count--;
          if (held.count <= 0) p.inventory[p.selectedSlot] = null;
          this.emitHud();
        }

        // Check Wither Summoning Pattern when placing WitherSkullBlock!
        if (heldDef.placeBlockId === BlockId.WitherSkullBlock) {
          this.checkWitherSummon(target.wx, target.wy, p.dim);
        }
      }
    }
  }

  private checkWitherSummon(wx: number, wy: number, dim: DimensionId) {
    for (const cx of [wx - 1, wx, wx + 1]) {
      const sCenter = this.world.getBlock(cx, wy + 1, dim);
      const sLeft = this.world.getBlock(cx - 1, wy + 1, dim);
      const sRight = this.world.getBlock(cx + 1, wy + 1, dim);
      const sBot = this.world.getBlock(cx, wy + 2, dim);
      const h1 = this.world.getBlock(cx - 1, wy, dim);
      const h2 = this.world.getBlock(cx, wy, dim);
      const h3 = this.world.getBlock(cx + 1, wy, dim);

      if (
        sCenter === BlockId.SoulSand &&
        sLeft === BlockId.SoulSand &&
        sRight === BlockId.SoulSand &&
        sBot === BlockId.SoulSand &&
        h1 === BlockId.WitherSkullBlock &&
        h2 === BlockId.WitherSkullBlock &&
        h3 === BlockId.WitherSkullBlock
      ) {
        const clearCoords = [
          [cx - 1, wy],
          [cx, wy],
          [cx + 1, wy],
          [cx - 1, wy + 1],
          [cx, wy + 1],
          [cx + 1, wy + 1],
          [cx, wy + 2],
        ];
        for (const [bx, by] of clearCoords) {
          this.world.setBlock(bx, by, BlockId.Air, dim);
          if (this.isMultiplayer) networkClient.sendBreakBlock(dim, bx, by, false);
        }
        if (this.isMultiplayer) {
          networkClient.summonWither(dim, cx, wy);
        } else if (!this.wither?.alive) {
          this.wither = createWither(cx + 0.5, wy, dim);
          sound.playExplosion();
          this.triggerShake(10, 0.35);
          this.showToast('The Wither has been summoned!');
        }
        break;
      }
    }
  }

  private breakBlockAt(wx: number, wy: number, b: BlockId, shouldDrop: boolean, held: ItemStack | null) {
    const dim = this.player.dim;
    const bdef = getBlockDef(b);
    sound.playBreak(bdef.soundMaterial);
    this.spawnParticles(wx + 0.5, wy + 0.5, this.getBlockParticleColor(b), 10);

    if (this.isMultiplayer) {
      this.world.setBlock(wx, wy, BlockId.Air, dim);
      networkClient.sendBreakBlock(dim, wx, wy, shouldDrop);
      return;
    }

    const key = `${dim}:${wx},${wy}`;
    const cropStage = this.world.crops[key] ?? 0;

    if (
      (b === BlockId.Chest || b === BlockId.Dispenser || b === BlockId.Dropper || b === BlockId.Hopper) &&
      this.world.chests[key]
    ) {
      for (const s of this.world.chests[key].slots) {
        if (s) this.spawnDrop(wx + 0.5, wy + 0.4, s, dim);
      }
    } else if (
      (b === BlockId.Furnace || b === BlockId.BlastFurnace || b === BlockId.Smoker) &&
      this.world.furnaces[key]
    ) {
      const f = this.world.furnaces[key];
      if (f.input) this.spawnDrop(wx + 0.5, wy + 0.4, f.input, dim);
      if (f.fuel) this.spawnDrop(wx + 0.5, wy + 0.4, f.fuel, dim);
      if (f.output) this.spawnDrop(wx + 0.5, wy + 0.4, f.output, dim);
    } else if (b === BlockId.BrewingStand && this.world.brewingStands[key]) {
      const br = this.world.brewingStands[key];
      if (br.ingredient) this.spawnDrop(wx + 0.5, wy + 0.4, br.ingredient, dim);
      if (br.fuel) this.spawnDrop(wx + 0.5, wy + 0.4, br.fuel, dim);
      for (const bt of br.bottles) {
        if (bt) this.spawnDrop(wx + 0.5, wy + 0.4, bt, dim);
      }
    }

    this.world.setBlock(wx, wy, BlockId.Air, dim);
    this.applyRedstoneResult(this.redstone.notifyBlockChanged(this.world, dim, wx, wy));

    if (shouldDrop) {
      if (bdef.isCrop) {
        if (b === BlockId.WheatCrop) {
          this.spawnDrop(wx + 0.5, wy + 0.5, { id: 'wheat_seeds', count: cropStage >= 3 ? 2 : 1 }, dim);
          if (cropStage >= 3) this.spawnDrop(wx + 0.5, wy + 0.5, { id: 'wheat', count: 1 }, dim);
        } else if (b === BlockId.CarrotCrop) {
          this.spawnDrop(wx + 0.5, wy + 0.5, { id: 'carrot', count: cropStage >= 3 ? 3 : 1 }, dim);
        } else if (b === BlockId.PotatoCrop) {
          this.spawnDrop(wx + 0.5, wy + 0.5, { id: 'potato', count: cropStage >= 3 ? 3 : 1 }, dim);
        } else if (b === BlockId.BeetrootCrop) {
          this.spawnDrop(wx + 0.5, wy + 0.5, { id: 'beetroot_seeds', count: cropStage >= 3 ? 2 : 1 }, dim);
          if (cropStage >= 3) this.spawnDrop(wx + 0.5, wy + 0.5, { id: 'beetroot', count: 1 }, dim);
        } else if (b === BlockId.NetherWartCrop) {
          this.spawnDrop(wx + 0.5, wy + 0.5, { id: 'nether_wart', count: cropStage >= 3 ? 3 : 1 }, dim);
        }
        return;
      }

      if (hasSilkTouch(held) && bdef.itemId) {
        this.spawnDrop(wx + 0.5, wy + 0.5, { id: bdef.itemId, count: 1 }, dim);
        return;
      }

      if (bdef.dropItemId) {
        const isFortuneOre =
          b === BlockId.CoalOre ||
          b === BlockId.CopperOre ||
          b === BlockId.IronOre ||
          b === BlockId.GoldOre ||
          b === BlockId.RedstoneOre ||
          b === BlockId.LapisOre ||
          b === BlockId.DiamondOre ||
          b === BlockId.EmeraldOre ||
          b === BlockId.NetherQuartzOre;
        const extra = isFortuneOre ? getFortuneExtraCount(held) : 0;

        if (b === BlockId.Gravel && Math.random() < 0.45) {
          this.spawnDrop(wx + 0.5, wy + 0.5, { id: 'flint', count: 1 }, dim);
        } else {
          this.spawnDrop(
            wx + 0.5,
            wy + 0.5,
            { id: bdef.dropItemId, count: (bdef.dropCount ?? 1) + extra },
            dim
          );
        }
        if (isFortuneOre) this.addXp(2);
      }

      const saplingId = getSaplingForLeaves(b);
      if (saplingId && Math.random() < 0.22) {
        const sapDef = getBlockDef(saplingId);
        if (sapDef.itemId) {
          this.spawnDrop(wx + 0.5, wy + 0.5, { id: sapDef.itemId, count: 1 }, dim);
        }
      }
      if ((b === BlockId.Leaves || b === BlockId.DarkOakLeaves || b === BlockId.CherryLeaves) && Math.random() < 0.08) {
        this.spawnDrop(wx + 0.5, wy + 0.5, { id: 'apple', count: 1 }, dim);
      }
    }
  }

  private spawnDrop(x: number, y: number, item: ItemStack, dim: DimensionId) {
    this.drops.push({
      uid: allocUid(),
      dim,
      x,
      y,
      vx: (Math.random() - 0.5) * 2.4,
      vy: -3.2 - Math.random() * 1.2,
      item: { ...item },
      age: 0,
      pickupDelay: 0.25,
    });
  }

  public addItemToInventory(stack: ItemStack): boolean {
    const def = getItemDef(stack.id);
    const maxStack = def?.maxStack ?? 64;
    let remaining = stack.count;
    const isStackable = maxStack > 1 && stack.durability === undefined && !stack.enchants && !stack.potion;

    if (isStackable) {
      for (let i = 0; i < 36 && remaining > 0; i++) {
        const slot = this.player.inventory[i];
        if (
          slot &&
          slot.id === stack.id &&
          slot.count < maxStack &&
          slot.durability === undefined &&
          !slot.enchants &&
          !slot.potion
        ) {
          const add = Math.min(remaining, maxStack - slot.count);
          slot.count += add;
          remaining -= add;
        }
      }
    }

    for (let i = 0; i < 36 && remaining > 0; i++) {
      if (!this.player.inventory[i]) {
        const add = Math.min(remaining, maxStack);
        this.player.inventory[i] = {
          id: stack.id,
          count: add,
          durability: stack.durability ?? def?.maxDurability,
          enchants: stack.enchants ? { ...stack.enchants } : undefined,
          potion: stack.potion,
          customName: stack.customName,
        };
        remaining -= add;
      }
    }

    if (remaining < stack.count) this.emitHud();
    return remaining === 0;
  }

  private damagePlayer(rawAmount: number, knockX: number) {
    if (this.gameMode === 'creative' || this.gameMode === 'spectator' || this.player.hp <= 0) return;
    if (this.damageCooldown > 0 && knockX !== 0) return;

    // Shield in offhand blocks 70% damage!
    const off = this.player.offhand;
    let blockedMul = 1.0;
    if (off && off.id === 'shield' && knockX !== 0) {
      blockedMul = 0.3;
      sound.playPlace('wood');
      if (off.durability !== undefined) {
        off.durability--;
        if (off.durability <= 0) this.player.offhand = null;
      }
    }

    const armorPts = this.getArmorPoints();
    const protBonus = getProtectionBonus(this.player.armor);
    const reduction = Math.min(0.85, armorPts * 0.036 + protBonus);
    const finalDmg = Math.max(1, Math.round(rawAmount * blockedMul * (1 - reduction)));

    this.player.hp = Math.max(0, this.player.hp - finalDmg);
    this.player.hurtTimer = 0.45;
    if (knockX !== 0) {
      this.damageCooldown = 0.45;
      this.player.vx = knockX;
      this.player.vy = -4.5;
    }

    for (let i = 0; i < 4; i++) {
      const a = this.player.armor[i];
      if (a && a.durability !== undefined && !shouldSkipDurabilityLoss(a)) {
        a.durability--;
        if (a.durability <= 0) this.player.armor[i] = null;
      }
    }

    sound.playHurt();
    this.triggerShake(5, 0.18);
    this.emitHud();

    if (this.player.hp <= 0) {
      this.setModal('dead');
    }
  }

  private explodeAt(cx: number, cy: number, radius: number, dim: DimensionId) {
    sound.playExplosion();
    this.triggerShake(10, 0.35);
    this.hitstopTimer = 0.05;
    this.spawnParticles(cx, cy, '#f97316', 24);
    this.spawnParticles(cx, cy, '#4b5563', 18);

    const minX = Math.floor(cx - radius);
    const maxX = Math.ceil(cx + radius);
    const minY = Math.floor(cy - radius);
    const maxY = Math.ceil(cy + radius);

    for (let wx = minX; wx <= maxX; wx++) {
      for (let wy = minY; wy <= maxY; wy++) {
        if (Math.hypot(wx + 0.5 - cx, wy + 0.5 - cy) <= radius) {
          const b = this.world.getBlock(wx, wy, dim);
          if (b !== BlockId.Air && b !== BlockId.Bedrock && b !== BlockId.Obsidian) {
            if (Math.random() < 0.45) {
              const def = getBlockDef(b);
              if (def.dropItemId) this.spawnDrop(wx + 0.5, wy + 0.5, { id: def.dropItemId, count: 1 }, dim);
            }
            this.world.setBlock(wx, wy, BlockId.Air, dim);
          }
        }
      }
    }

    if (dim === this.player.dim) {
      const dist = Math.hypot(this.player.x - cx, this.player.y + this.player.height * 0.5 - cy);
      if (dist < radius + 2.2) {
        const dmg = Math.max(2, Math.round((1 - dist / (radius + 2.5)) * 14));
        const knock = (this.player.x >= cx ? 1 : -1) * 7.5;
        this.damagePlayer(dmg, knock);
      }
    }
  }

  private handleMobDeath(mob: MobEntity) {
    this.addXp(mob.hostile ? 8 : 3);
    this.spawnParticles(mob.x, mob.y + mob.height * 0.5, '#e5e7eb', 10);
    const spec = MOB_SPECS[mob.type];
    for (const drop of spec.drops) {
      const count = drop.min + Math.floor(Math.random() * (drop.max - drop.min + 1));
      if (count > 0) this.spawnDrop(mob.x, mob.y + mob.height * 0.4, { id: drop.id, count }, mob.dim);
    }
  }

  private updateProjectiles(dt: number) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const pr = this.projectiles[i];
      pr.life -= dt;
      if (pr.kind === 'arrow' || pr.kind === 'trident' || pr.kind === 'potion') pr.vy += 12 * dt;
      pr.x += pr.vx * dt;
      pr.y += pr.vy * dt;

      if (pr.life <= 0) {
        this.projectiles.splice(i, 1);
        continue;
      }

      if (pr.kind === 'ender_eye') continue;

      const b = this.world.getBlock(Math.floor(pr.x), Math.floor(pr.y), pr.dim);
      if (getBlockDef(b).solid) {
        if (pr.kind === 'dragon_fireball') {
          this.hazardClouds.push({ uid: allocUid(), dim: pr.dim, x: pr.x, y: pr.y, radius: 2.6, life: 6.5 });
          this.spawnParticles(pr.x, pr.y, '#c084fc', 12);
        } else if (pr.kind === 'fireball' || pr.kind === 'wither_skull') {
          this.spawnParticles(pr.x, pr.y, pr.kind === 'wither_skull' ? '#475569' : '#f97316', 10);
        } else if (pr.kind === 'trident' && !pr.fromHostile) {
          this.spawnDrop(pr.x, pr.y - 0.3, { id: 'trident', count: 1, durability: 249 }, pr.dim);
        }
        this.projectiles.splice(i, 1);
        continue;
      }

      if (pr.fromHostile && pr.dim === this.player.dim) {
        const p = this.player;
        if (pr.x >= p.x - p.width / 2 && pr.x <= p.x + p.width / 2 && pr.y >= p.y && pr.y <= p.y + p.height) {
          if (pr.kind === 'potion') {
            this.addStatusEffect('poison', 6, 1);
            sound.playSplashPotion();
          } else if (pr.kind === 'wither_skull') {
            this.addStatusEffect('wither', 5, 1);
          }
          this.damagePlayer(pr.damage, pr.vx >= 0 ? 4 : -4);
          this.projectiles.splice(i, 1);
          continue;
        }
      } else if (!pr.fromHostile) {
        let hitTarget = false;
        // Player arrow/trident hitting Wither
        if (
          this.wither &&
          this.wither.alive &&
          this.wither.dim === pr.dim &&
          this.wither.chargeTimer <= 0 &&
          Math.hypot(this.wither.x - pr.x, this.wither.y - pr.y) <= 1.8
        ) {
          this.wither.hp = Math.max(0, this.wither.hp - pr.damage);
          this.wither.hurtTimer = 0.25;
          hitTarget = true;
        }
        // Player arrow/trident hitting Dragon
        if (
          !hitTarget &&
          pr.dim === DimensionId.End &&
          this.dragon.alive &&
          this.dragon.phase !== 'dying' &&
          Math.hypot(this.dragon.x - pr.x, this.dragon.y - pr.y) <= 3.0
        ) {
          this.dragon.hp = Math.max(0, this.dragon.hp - pr.damage);
          this.dragon.hurtTimer = 0.25;
          hitTarget = true;
        }
        // Player arrow/trident hitting Mobs
        if (!hitTarget) {
          for (let mi = this.mobs.length - 1; mi >= 0; mi--) {
            const m = this.mobs[mi];
            if (m.dim !== pr.dim) continue;
            if (pr.x >= m.x - m.width / 2 && pr.x <= m.x + m.width / 2 && pr.y >= m.y && pr.y <= m.y + m.height) {
              m.hp -= pr.damage + (pr.flaming ? 3 : 0);
              m.hurtTimer = 0.28;
              m.aggro = true;
              m.vx = (pr.vx >= 0 ? 1 : -1) * 5;
              m.vy = -3;
              this.spawnParticles(m.x, m.y + m.height * 0.5, pr.flaming ? '#f97316' : '#ef4444', 8);
              if (m.hp <= 0) {
                this.handleMobDeath(m);
                this.mobs.splice(mi, 1);
              }
              hitTarget = true;
              break;
            }
          }
        }
        if (hitTarget) {
          if (pr.kind === 'trident') {
            this.addItemToInventory({ id: 'trident', count: 1, durability: 249 });
          }
          sound.playAttack();
          this.projectiles.splice(i, 1);
        }
      }
    }
  }

  private checkMultiplayerPickup() {
    const p = this.player;
    const pcx = p.x;
    const pcy = p.y + p.height * 0.5;
    for (const d of this.drops) {
      if (d.dim !== p.dim || d.pickupDelay > 0) continue;
      const dist = Math.hypot(pcx - d.x, pcy - d.y);
      if (dist < 1.15) {
        d.pickupDelay = 1.0;
        networkClient.claimPickup(d.uid).then((res) => {
          if (res.ok && res.item) {
            this.addItemToInventory(res.item);
            sound.playPickup();
          }
        });
      }
    }
  }

  private updateDrops(dt: number) {
    const p = this.player;
    const pcx = p.x;
    const pcy = p.y + p.height * 0.5;

    for (let i = this.drops.length - 1; i >= 0; i--) {
      const d = this.drops[i];
      d.age += dt;
      if (d.pickupDelay > 0) d.pickupDelay -= dt;
      if (d.age > 180) {
        this.drops.splice(i, 1);
        continue;
      }

      d.vy += 20 * dt;
      if (d.vy > 12) d.vy = 12;
      d.vx *= 0.92;

      const nx = d.x + d.vx * dt;
      if (!getBlockDef(this.world.getBlock(Math.floor(nx), Math.floor(d.y), d.dim)).solid) d.x = nx;
      else d.vx = 0;

      const ny = d.y + d.vy * dt;
      if (!getBlockDef(this.world.getBlock(Math.floor(d.x), Math.floor(ny + 0.18), d.dim)).solid) d.y = ny;
      else d.vy = 0;

      if (d.dim === p.dim) {
        const dist = Math.hypot(pcx - d.x, pcy - d.y);
        if (d.pickupDelay <= 0 && dist < 2.1) {
          d.x += (pcx - d.x) * Math.min(1, dt * 8);
          d.y += (pcy - d.y) * Math.min(1, dt * 8);
          if (dist < 0.85) {
            if (this.addItemToInventory(d.item)) {
              sound.playPickup();
              this.drops.splice(i, 1);
            }
          }
        }
      }
    }
  }

  private updateFurnaces(dt: number) {
    for (const [key, f] of Object.entries(this.world.furnaces)) {
      const colon = key.indexOf(':');
      const dim = key.slice(0, colon) as DimensionId;
      const [wxStr, wyStr] = key.slice(colon + 1).split(',');
      const blockAt = this.world.getBlock(Number(wxStr), Number(wyStr), dim);
      const stationKind =
        blockAt === BlockId.BlastFurnace ? 'blast_furnace' : blockAt === BlockId.Smoker ? 'smoker' : 'furnace';

      const smelt = f.input ? getSmeltResult(f.input.id, stationKind) : null;
      const canOutput =
        smelt && (!f.output || (f.output.id === smelt.outputId && f.output.count + smelt.count <= 64));

      if (f.burnTime > 0) f.burnTime = Math.max(0, f.burnTime - dt);

      if (smelt && canOutput) {
        if (f.burnTime <= 0 && f.fuel && f.fuel.count > 0) {
          const fuelDef = getItemDef(f.fuel.id);
          if (fuelDef?.fuelTime) {
            f.maxBurnTime = fuelDef.fuelTime;
            f.burnTime = fuelDef.fuelTime;
            f.fuel.count--;
            if (f.fuel.count <= 0) f.fuel = null;
          }
        }

        if (f.burnTime > 0) {
          f.maxCookTime = smelt.cookTime;
          f.cookTime += dt;
          if (f.cookTime >= f.maxCookTime) {
            f.cookTime = 0;
            f.input!.count--;
            if (f.input!.count <= 0) f.input = null;
            if (!f.output) f.output = { id: smelt.outputId, count: smelt.count };
            else f.output.count += smelt.count;
            this.addXp(2);
          }
        } else {
          f.cookTime = 0;
        }
      } else {
        f.cookTime = 0;
      }
    }
  }

  private updateBrewingStands(dt: number) {
    for (const br of Object.values(this.world.brewingStands)) {
      const ing = br.ingredient;
      const canAny =
        ing &&
        br.bottles.some((b) => b && b.id === 'potion' && getBrewResult(b.potion, ing.id) !== null);
      if (canAny) {
        if (br.fuelLevel <= 0 && br.fuel && br.fuel.id === 'blaze_powder' && br.fuel.count > 0) {
          br.fuelLevel = 20;
          br.fuel.count--;
          if (br.fuel.count <= 0) br.fuel = null;
        }
        if (br.fuelLevel > 0) {
          br.brewTime += dt;
          if (br.brewTime >= br.maxBrewTime) {
            br.brewTime = 0;
            br.fuelLevel--;
            for (let bi = 0; bi < br.bottles.length; bi++) {
              const bt = br.bottles[bi];
              if (bt && bt.id === 'potion') {
                const resPotion = getBrewResult(bt.potion, ing.id);
                if (resPotion) br.bottles[bi] = { id: 'potion', count: 1, potion: resPotion };
              }
            }
            ing.count--;
            if (ing.count <= 0) br.ingredient = null;
            sound.playSplashPotion();
          }
        } else {
          br.brewTime = 0;
        }
      } else {
        br.brewTime = 0;
      }
    }
  }

  private updateLiquids() {
    const dim = this.player.dim;
    const px = Math.floor(this.player.x);
    const py = Math.floor(this.player.y);
    const radius = 14;
    const changes: [number, number, BlockId][] = [];

    for (let wx = px - radius; wx <= px + radius; wx++) {
      for (let wy = Math.max(1, py - radius); wy <= Math.min(WORLD_HEIGHT - 4, py + radius); wy++) {
        const b = this.world.getBlock(wx, wy, dim);
        if (b !== BlockId.Water && b !== BlockId.Lava) continue;

        const below = this.world.getBlock(wx, wy + 1, dim);
        if (below === BlockId.Air) {
          changes.push([wx, wy + 1, b]);
          continue;
        }
        if (b === BlockId.Water && below === BlockId.Lava) {
          changes.push([wx, wy + 1, BlockId.Obsidian]);
          continue;
        }
        if (b === BlockId.Lava && below === BlockId.Water) {
          changes.push([wx, wy + 1, BlockId.Cobblestone]);
          continue;
        }

        if (getBlockDef(below).solid) {
          const left = this.world.getBlock(wx - 1, wy, dim);
          const right = this.world.getBlock(wx + 1, wy, dim);
          if (left === BlockId.Air && Math.random() < (b === BlockId.Water ? 0.5 : 0.2)) {
            changes.push([wx - 1, wy, b]);
          }
          if (right === BlockId.Air && Math.random() < (b === BlockId.Water ? 0.5 : 0.2)) {
            changes.push([wx + 1, wy, b]);
          }
        }
      }
    }

    for (const [wx, wy, nb] of changes) {
      this.world.setBlock(wx, wy, nb, dim);
    }
  }

  private trySpawnMobs() {
    const dim = this.player.dim;
    const dimMobs = this.mobs.filter((m) => m.dim === dim);
    if (dimMobs.length >= 20) return;

    const px = Math.floor(this.player.x);
    const offset = (Math.random() < 0.5 ? -1 : 1) * (14 + Math.floor(Math.random() * 16));
    const sx = px + offset;

    if (dim === DimensionId.End) {
      if (this.difficulty !== 'peaceful' && Math.abs(sx) <= 58) {
        this.mobs.push(createMob(MobType.Enderman, sx + 0.5, END_ISLAND_Y - 3, DimensionId.End));
      }
      return;
    }

    if (dim === DimensionId.Nether) {
      const sy = this.world.getSurfaceHeight(sx, DimensionId.Nether);
      if (sy < NETHER_LAVA_LEVEL - 2) {
        const pool =
          this.difficulty === 'peaceful'
            ? [MobType.ZombiePiglin]
            : [
                MobType.ZombiePiglin,
                MobType.Piglin,
                MobType.Ghast,
                MobType.MagmaCube,
                MobType.Blaze,
                MobType.WitherSkeleton,
              ];
        const t = pool[Math.floor(Math.random() * pool.length)];
        const yOff = t === MobType.Ghast || t === MobType.Blaze ? sy - 8 : sy - 2;
        this.mobs.push(createMob(t, sx + 0.5, yOff, DimensionId.Nether));
      }
      return;
    }

    // Overworld
    const biome = this.world.getBiomeAt(sx, DimensionId.Overworld);
    const surfY = this.world.getSurfaceHeight(sx, DimensionId.Overworld);
    const night = isNightTime(this.timeOfDay);

    if (surfY > SEA_LEVEL + 2) {
      const aquaticPool =
        this.difficulty === 'peaceful' ? [MobType.Turtle] : [MobType.Turtle, MobType.Drowned, MobType.Guardian];
      const t = aquaticPool[Math.floor(Math.random() * aquaticPool.length)];
      this.mobs.push(createMob(t, sx + 0.5, SEA_LEVEL + 2, DimensionId.Overworld));
      return;
    }

    let spawnY = surfY - 2;
    let isDarkSpawn = night;

    if (Math.random() < 0.3) {
      for (let ty = surfY + 8; ty < WORLD_HEIGHT - 8; ty++) {
        if (
          this.world.getBlock(sx, ty, dim) === BlockId.Air &&
          this.world.getBlock(sx, ty - 1, dim) === BlockId.Air &&
          getBlockDef(this.world.getBlock(sx, ty + 1, dim)).solid
        ) {
          spawnY = ty - 1;
          isDarkSpawn = true;
          break;
        }
      }
    }

    if (isDarkSpawn && this.difficulty !== 'peaceful') {
      const hostiles = [
        MobType.Zombie,
        MobType.Skeleton,
        MobType.Spider,
        MobType.Creeper,
        MobType.Enderman,
        MobType.Witch,
        MobType.Phantom,
        MobType.Pillager,
        MobType.Slime,
      ];
      const t = hostiles[Math.floor(Math.random() * hostiles.length)];
      this.mobs.push(createMob(t, sx + 0.5, t === MobType.Phantom ? spawnY - 7 : spawnY, DimensionId.Overworld));
    } else {
      const passives =
        biome === BiomeType.Desert
          ? [MobType.Rabbit]
          : biome === BiomeType.Snow || biome === BiomeType.Taiga
            ? [MobType.Wolf, MobType.Fox, MobType.Rabbit, MobType.Sheep]
            : biome === BiomeType.Savanna || biome === BiomeType.Plains
              ? [MobType.Cow, MobType.Pig, MobType.Sheep, MobType.Chicken, MobType.Horse, MobType.Donkey]
              : [MobType.Cow, MobType.Pig, MobType.Sheep, MobType.Chicken, MobType.Cat, MobType.Bee, MobType.Fox];
      const t = passives[Math.floor(Math.random() * passives.length)];
      this.mobs.push(createMob(t, sx + 0.5, spawnY, DimensionId.Overworld));
    }
  }

  private spawnParticles(wx: number, wy: number, color: string, count: number) {
    for (let i = 0; i < count; i++) {
      this.particles.push({
        x: wx,
        y: wy,
        vx: (Math.random() - 0.5) * 5,
        vy: -1.5 - Math.random() * 4,
        color,
        size: 3 + Math.random() * 3,
        life: 0.35 + Math.random() * 0.3,
        maxLife: 0.65,
        gravity: 16,
      });
    }
  }

  private updateParticles(dt: number) {
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      pt.vy += pt.gravity * dt;
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
    }
  }

  private triggerShake(intensity: number, duration: number) {
    this.shakeIntensity = intensity;
    this.shakeTime = duration;
  }

  private getBlockParticleColor(b: BlockId): string {
    switch (b) {
      case BlockId.Grass:
      case BlockId.Leaves:
      case BlockId.SpruceLeaves:
      case BlockId.JungleLeaves:
      case BlockId.AcaciaLeaves:
      case BlockId.DarkOakLeaves:
      case BlockId.TallGrass:
      case BlockId.Cactus:
      case BlockId.SugarCane:
      case BlockId.Vines:
      case BlockId.Bamboo:
        return '#5da132';
      case BlockId.CherryLeaves:
        return '#f472b6';
      case BlockId.BirchLeaves:
        return '#78a850';
      case BlockId.BirchWood:
        return '#e5e2d8';
      case BlockId.Dirt:
      case BlockId.Farmland:
      case BlockId.OakWood:
      case BlockId.SpruceWood:
      case BlockId.DarkOakWood:
        return '#866043';
      case BlockId.AcaciaWood:
        return '#946244';
      case BlockId.Deepslate:
        return '#3c3e47';
      case BlockId.Netherrack:
      case BlockId.CrimsonNylium:
      case BlockId.RedstoneOre:
      case BlockId.RedMushroom:
        return '#b83232';
      case BlockId.CopperOre:
        return '#d97643';
      case BlockId.LapisOre:
        return '#2563eb';
      case BlockId.EmeraldOre:
        return '#10b981';
      case BlockId.Ice:
      case BlockId.Prismarine:
        return '#5eead4';
      case BlockId.WarpedNylium:
        return '#1e948a';
      case BlockId.EndStone:
      case BlockId.EndStoneBricks:
        return '#dfdca8';
      case BlockId.PurpurBlock:
        return '#a675a6';
      case BlockId.Obsidian:
        return '#2b1e3e';
      case BlockId.DiamondOre:
        return '#42dce6';
      case BlockId.GoldOre:
      case BlockId.Glowstone:
      case BlockId.GoldBlock:
        return '#f8d336';
      default:
        return '#8a8a8a';
    }
  }

  private render() {
    const ctx = this.ctx;
    const width = this.canvas.width;
    const height = this.canvas.height;
    const dim = this.player.dim;
    ctx.imageSmoothingEnabled = false;

    const shakeX = this.shakeTime > 0 ? (Math.random() - 0.5) * this.shakeIntensity * 2 : 0;
    const shakeY = this.shakeTime > 0 ? (Math.random() - 0.5) * this.shakeIntensity * 2 : 0;
    const camX = Math.round(this.camX + shakeX);
    const camY = Math.round(this.camY + shakeY);

    drawSkyAndParallax(ctx, width, height, camX, camY, this.timeOfDay, dim, this.weather);

    const startWX = Math.floor(camX / TILE_SIZE) - 1;
    const endWX = Math.ceil((camX + width) / TILE_SIZE) + 1;
    const startWY = Math.max(0, Math.floor(camY / TILE_SIZE) - 1);
    const endWY = Math.min(WORLD_HEIGHT - 1, Math.ceil((camY + height) / TILE_SIZE) + 1);

    const lightGrid =
      this.cachedLightGrid ??
      computeLightGrid(this.world, dim, startWX, endWX, startWY, endWY, this.timeOfDay);

    if (dim === DimensionId.Overworld) {
      for (let wx = startWX; wx <= endWX; wx++) {
        const surfY = this.world.getSurfaceHeight(wx, dim);
        const sx = wx * TILE_SIZE - camX;
        const caveTopSY = (surfY + 2) * TILE_SIZE - camY;
        if (caveTopSY < height) {
          const drawY = Math.max(0, caveTopSY);
          ctx.fillStyle = '#24201d';
          ctx.fillRect(sx, drawY, TILE_SIZE, height - drawY);
        }
      }
    }

    const pEyeX = this.player.x;
    const pEyeY = this.player.y + this.player.height * 0.45;
    const hasNV = this.hasEffect('night_vision');
    const heldId = this.player.inventory[this.player.selectedSlot]?.id;
    const offId = this.player.offhand?.id;
    const holdsTorch = heldId === 'torch' || offId === 'torch' || heldId === 'lantern' || offId === 'lantern';

    const tileLight = (wx: number, wy: number): number => {
      const base = getLightAt(lightGrid, wx, wy);
      const dist = Math.hypot(wx + 0.5 - pEyeX, wy + 0.5 - pEyeY);
      const auraRange = holdsTorch ? 10.5 : 7.5;
      const auraPeak = holdsTorch ? 13 : 9.0;
      const aura = dist < auraRange ? (1 - dist / auraRange) * auraPeak : 0;
      const lv = Math.max(base, aura);
      return hasNV ? Math.max(lv, 13) : lv;
    };

    for (let wy = startWY; wy <= endWY; wy++) {
      for (let wx = startWX; wx <= endWX; wx++) {
        const b = this.world.getBlock(wx, wy, dim);
        const sx = wx * TILE_SIZE - camX;
        const sy = wy * TILE_SIZE - camY;
        if (b === BlockId.Air) {
          if (dim === DimensionId.Overworld) {
            const surfY = this.world.getSurfaceHeight(wx, dim);
            if (wy > surfY + 1) {
              const backTile = wy >= 133 ? BlockId.Deepslate : wy <= surfY + 6 ? BlockId.Dirt : BlockId.Stone;
              ctx.globalAlpha = 0.28;
              ctx.drawImage(getBlockTexture(backTile), sx, sy, TILE_SIZE, TILE_SIZE);
              ctx.globalAlpha = 1;
              const lv = tileLight(wx, wy);
              if (lv < 15) {
                ctx.fillStyle = `rgba(0, 0, 0, ${Math.min(0.74, (1 - lv / 15) * 0.8)})`;
                ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);
              }
            }
          }
          continue;
        }

        const bdef = getBlockDef(b);
        if (bdef.isCrop) {
          const stage = this.world.crops[`${dim}:${wx},${wy}`] ?? 0;
          const hFrac = 0.35 + stage * 0.21;
          const drawH = Math.round(TILE_SIZE * hFrac);
          ctx.drawImage(getBlockTexture(b), sx, sy + (TILE_SIZE - drawH), TILE_SIZE, drawH);
        } else {
          ctx.drawImage(getBlockTexture(b), sx, sy, TILE_SIZE, TILE_SIZE);
        }

        if (b === BlockId.Beacon) {
          ctx.fillStyle = 'rgba(103, 232, 249, 0.24)';
          ctx.fillRect(sx + 9, 0, 14, sy);
        }

        if (b === BlockId.Torch || b === BlockId.Lantern || b === BlockId.NetherPortal || b === BlockId.EndPortal || b === BlockId.SeaLantern) {
          const glowCol =
            b === BlockId.NetherPortal
              ? 'rgba(168, 85, 247, 0.25)'
              : b === BlockId.EndPortal || b === BlockId.SeaLantern
                ? 'rgba(56, 189, 248, 0.26)'
                : 'rgba(255, 190, 60, 0.16)';
          ctx.fillStyle = glowCol;
          ctx.fillRect(sx - 8, sy - 8, TILE_SIZE + 16, TILE_SIZE + 16);
        }

        const lv = tileLight(wx, wy);
        if (lv < 15) {
          ctx.fillStyle = `rgba(0, 0, 0, ${Math.min(0.76, (1 - lv / 15) * 0.82)})`;
          ctx.fillRect(sx, sy, TILE_SIZE, TILE_SIZE);
        }
      }
    }

    // Target outline & mining cracks
    if (this.activeModal === 'none' && this.gameMode !== 'spectator') {
      const target = this.getTargetTile();
      if (target.inReach) {
        const tx = target.wx * TILE_SIZE - camX;
        const ty = target.wy * TILE_SIZE - camY;
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.68)';
        ctx.lineWidth = 2;
        ctx.strokeRect(tx + 1, ty + 1, TILE_SIZE - 2, TILE_SIZE - 2);

        if (this.miningPos && this.miningPos.x === target.wx && this.miningPos.y === target.wy && this.miningProgress > 0) {
          const stage = Math.min(9, Math.floor(this.miningProgress * 10));
          ctx.drawImage(getCrackTexture(stage), tx, ty, TILE_SIZE, TILE_SIZE);
        }
      }
    }

    // End Crystals & Ender Dragon
    if (dim === DimensionId.End) {
      for (const c of this.crystals) {
        drawEndCrystal(ctx, c, TILE_SIZE, camX, camY);
      }
      drawEnderDragon(ctx, this.dragon, this.crystals, TILE_SIZE, camX, camY);
    }

    // Wither Boss
    if (this.wither && this.wither.alive && this.wither.dim === dim) {
      drawWither(ctx, this.wither, TILE_SIZE, camX, camY);
    }

    // Fishing Bobber & Line
    if (this.fishingBobber && this.fishingBobber.active) {
      const rx = this.player.x * TILE_SIZE - camX + this.player.facing * 12;
      const ry = (this.player.y + 0.7) * TILE_SIZE - camY;
      const bx = this.fishingBobber.x * TILE_SIZE - camX;
      const by = this.fishingBobber.y * TILE_SIZE - camY;
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(bx, by);
      ctx.stroke();
      ctx.fillStyle = this.fishingBobber.biteReady ? '#ef4444' : '#f8fafc';
      ctx.fillRect(bx - 3, by - 3, 6, 6);
    }

    // Hazard Clouds (Dragon's Breath)
    for (const hc of this.hazardClouds) {
      if (hc.dim !== dim) continue;
      const hx = hc.x * TILE_SIZE - camX;
      const hy = hc.y * TILE_SIZE - camY;
      ctx.fillStyle = 'rgba(192, 38, 211, 0.32)';
      ctx.beginPath();
      ctx.arc(hx, hy, hc.radius * TILE_SIZE, 0, Math.PI * 2);
      ctx.fill();
    }

    // Drops
    const now = performance.now() / 1000;
    for (const d of this.drops) {
      if (d.dim !== dim) continue;
      const bob = Math.sin(now * 4 + d.uid) * 3;
      const dx = Math.round(d.x * TILE_SIZE - camX - 9);
      const dy = Math.round(d.y * TILE_SIZE - camY - 14 + bob);
      ctx.drawImage(getItemTexture(d.item.id), dx, dy, 18, 18);
    }

    // Mobs
    for (const m of this.mobs) {
      if (m.dim !== dim) continue;
      const lv = hasNV ? 14 : getLightAt(lightGrid, Math.floor(m.x), Math.floor(m.y + 0.5));
      drawMob(ctx, m, TILE_SIZE, camX, camY, Math.max(0.22, lv / 15));
    }

    // Projectiles
    for (const pr of this.projectiles) {
      if (pr.dim !== dim) continue;
      const px = pr.x * TILE_SIZE - camX;
      const py = pr.y * TILE_SIZE - camY;
      if (pr.kind === 'ender_eye') {
        ctx.drawImage(getItemTexture('ender_eye'), px - 10, py - 10, 20, 20);
      } else if (pr.kind === 'trident') {
        ctx.drawImage(getItemTexture('trident'), px - 10, py - 10, 20, 20);
      } else if (pr.kind === 'dragon_fireball' || pr.kind === 'wither_skull') {
        ctx.fillStyle = pr.kind === 'wither_skull' ? '#1c1917' : '#d946ef';
        ctx.beginPath();
        ctx.arc(px, py, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = pr.kind === 'wither_skull' ? '#93c5fd' : '#fae8ff';
        ctx.beginPath();
        ctx.arc(px, py, 4, 0, Math.PI * 2);
        ctx.fill();
      } else if (pr.kind === 'potion') {
        ctx.fillStyle = '#a855f7';
        ctx.beginPath();
        ctx.arc(px, py, 6, 0, Math.PI * 2);
        ctx.fill();
      } else if (pr.kind === 'fireball') {
        ctx.fillStyle = '#f97316';
        ctx.beginPath();
        ctx.arc(px, py, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(px, py, 3, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.save();
        ctx.translate(px, py);
        ctx.rotate(Math.atan2(pr.vy, pr.vx));
        ctx.fillStyle = pr.flaming ? '#f97316' : '#6e4a27';
        ctx.fillRect(-8, -1, 14, 2);
        ctx.fillStyle = '#d1d5db';
        ctx.fillRect(5, -2, 4, 4);
        ctx.restore();
      }
    }

    // Remote Multiplayer Players
    for (const rp of this.remotePlayers.values()) {
      if (rp.dim !== dim || !rp.alive) continue;
      this.drawCharacter(
        ctx,
        rp.x,
        rp.y,
        0.65,
        1.75,
        rp.facing,
        rp.walkCycle,
        rp.swingTimer,
        rp.armorIds,
        rp.heldItemId,
        rp.offhandId ?? null,
        rp.skinId ?? 'steve',
        Boolean(rp.sneaking),
        Boolean(rp.onFire),
        false,
        false,
        camX,
        camY,
        lightGrid,
        rp.name
      );
    }

    // Local Player
    this.drawCharacter(
      ctx,
      this.player.x,
      this.player.y,
      this.player.width,
      this.player.height,
      this.player.facing,
      this.player.walkCycle,
      this.player.swingTimer,
      this.player.armor.map((a) => a?.id ?? null),
      this.player.inventory[this.player.selectedSlot]?.id ?? null,
      this.player.offhand?.id ?? null,
      this.player.skinId ?? 'steve',
      Boolean(this.player.sneaking),
      (this.player.fireTimer ?? 0) > 0,
      this.hasEffect('invisibility') || this.gameMode === 'spectator',
      this.player.hurtTimer > 0,
      camX,
      camY,
      lightGrid
    );

    // Particles
    for (const pt of this.particles) {
      ctx.fillStyle = pt.color;
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillRect(
        Math.round(pt.x * TILE_SIZE - camX - pt.size / 2),
        Math.round(pt.y * TILE_SIZE - camY - pt.size / 2),
        pt.size,
        pt.size
      );
    }
    ctx.globalAlpha = 1;

    // Weather Rain / Snow / Lightning Overlay
    if (dim === DimensionId.Overworld) {
      const biome = this.world.getBiomeAt(Math.floor(this.player.x), dim);
      drawWeatherOverlay(ctx, width, height, this.weather, now, this.lightningFlash, biome);
    }

    // Nether / End Portal Purple Swirl Overlay
    if (this.portalProgress > 0.02) {
      ctx.fillStyle = `rgba(147, 51, 234, ${Math.min(0.65, this.portalProgress * 0.65)})`;
      ctx.fillRect(0, 0, width, height);
    }
  }

  private drawCharacter(
    ctx: CanvasRenderingContext2D,
    px: number,
    py: number,
    pw: number,
    ph: number,
    facing: 1 | -1,
    walkCycle: number,
    swingTimer: number,
    armorIds: (string | null)[],
    heldItemId: string | null,
    offhandId: string | null,
    skinId: PlayerSkinId,
    sneaking: boolean,
    onFire: boolean,
    invisible: boolean,
    hurt: boolean,
    camX: number,
    camY: number,
    lightGrid: LightGrid,
    nametag?: string
  ) {
    const sx = Math.round(px * TILE_SIZE - camX);
    const sy = Math.round(py * TILE_SIZE - camY);
    const w = Math.round(pw * TILE_SIZE);
    const h = Math.round(ph * TILE_SIZE * (sneaking ? 0.86 : 1));
    const legAngle = Math.sin(walkCycle) * 0.55;
    const armSwing = swingTimer > 0 ? -Math.sin((swingTimer / 0.24) * Math.PI) * 1.4 : -legAngle * 0.8;
    const skin = PLAYER_SKIN_PALETTES[skinId] ?? PLAYER_SKIN_PALETTES.steve;

    const armorColor = (slot: number): string | null => {
      const id = armorIds[slot];
      if (!id) return null;
      if (id.startsWith('leather')) return '#9e5b34';
      if (id.startsWith('iron')) return '#cfd6de';
      if (id.startsWith('gold')) return '#f2c729';
      if (id.startsWith('diamond')) return '#42dce6';
      if (id.startsWith('netherite')) return '#4d444d';
      return null;
    };

    ctx.save();
    if (invisible) ctx.globalAlpha = 0.28;
    ctx.translate(sx, Math.round(py * TILE_SIZE - camY) + Math.round(ph * TILE_SIZE));
    ctx.scale(facing, 1);

    ctx.save();
    ctx.translate(0, -h * 0.38);
    ctx.rotate(-legAngle);
    ctx.fillStyle = armorColor(2) ?? skin.pants;
    ctx.fillRect(-w * 0.22, 0, w * 0.44, h * 0.38);
    if (armorColor(3)) {
      ctx.fillStyle = armorColor(3)!;
      ctx.fillRect(-w * 0.24, h * 0.26, w * 0.48, h * 0.12);
    }
    ctx.restore();

    ctx.save();
    ctx.translate(0, -h * 0.38);
    ctx.rotate(legAngle);
    ctx.fillStyle = armorColor(2) ?? skin.pants;
    ctx.fillRect(-w * 0.22, 0, w * 0.44, h * 0.38);
    if (armorColor(3)) {
      ctx.fillStyle = armorColor(3)!;
      ctx.fillRect(-w * 0.24, h * 0.26, w * 0.48, h * 0.12);
    }
    ctx.restore();

    ctx.fillStyle = armorColor(1) ?? skin.shirt;
    ctx.fillRect(-w * 0.28, -h * 0.72, w * 0.56, h * 0.35);

    ctx.fillStyle = skin.skin;
    ctx.fillRect(-w * 0.34, -h, w * 0.68, h * 0.28);
    ctx.fillStyle = skin.hair;
    ctx.fillRect(-w * 0.34, -h, w * 0.68, h * 0.08);
    ctx.fillRect(-w * 0.34, -h, w * 0.22, h * 0.15);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(w * 0.1, -h * 0.87, w * 0.18, h * 0.05);
    ctx.fillStyle = skin.eyes;
    ctx.fillRect(w * 0.2, -h * 0.87, w * 0.08, h * 0.05);

    if (armorColor(0)) {
      ctx.fillStyle = armorColor(0)!;
      ctx.fillRect(-w * 0.38, -h - 2, w * 0.76, h * 0.12);
      ctx.fillRect(-w * 0.38, -h, w * 0.16, h * 0.24);
    }

    if (offhandId) {
      const oTex = getItemTexture(offhandId);
      ctx.drawImage(oTex, -w * 0.55, -h * 0.62, 15, 15);
    }

    ctx.save();
    ctx.translate(0, -h * 0.68);
    ctx.rotate(armSwing);
    ctx.fillStyle = armorColor(1) ?? skin.shirt;
    ctx.fillRect(-w * 0.14, 0, w * 0.28, h * 0.14);
    ctx.fillStyle = skin.skin;
    ctx.fillRect(-w * 0.14, h * 0.14, w * 0.28, h * 0.18);

    if (heldItemId) {
      const tex = getItemTexture(heldItemId);
      ctx.save();
      ctx.translate(w * 0.14, h * 0.24);
      ctx.rotate(-0.65);
      ctx.drawImage(tex, 0, -14, 16, 16);
      ctx.restore();
    }
    ctx.restore();

    if (onFire) {
      const flicker = Math.sin(performance.now() * 0.025) * 4;
      ctx.fillStyle = 'rgba(249, 115, 22, 0.75)';
      ctx.fillRect(-w * 0.36, -h * 0.65 + flicker, w * 0.72, h * 0.65);
      ctx.fillStyle = 'rgba(250, 204, 21, 0.8)';
      ctx.fillRect(-w * 0.22, -h * 0.45 - flicker, w * 0.44, h * 0.45);
    }

    if (hurt) {
      ctx.fillStyle = 'rgba(235, 40, 40, 0.45)';
      ctx.fillRect(-w * 0.4, -h, w * 0.8, h);
    }

    const lv = this.hasEffect('night_vision') ? 14 : getLightAt(lightGrid, Math.floor(px), Math.floor(py + 0.5));
    if (lv < 15) {
      ctx.fillStyle = `rgba(0,0,0,${(1 - lv / 15) * 0.65})`;
      ctx.fillRect(-w * 0.4, -h, w * 0.8, h);
    }

    ctx.restore();

    if (nametag && !invisible) {
      ctx.font = 'bold 11px "Plus Jakarta Sans", sans-serif';
      const tw = ctx.measureText(nametag).width;
      ctx.fillStyle = 'rgba(0, 0, 0, 0.62)';
      ctx.fillRect(sx - tw / 2 - 5, sy - 20, tw + 10, 15);
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.fillText(nametag, sx, sy - 9);
      ctx.textAlign = 'left';
    }
  }
}
