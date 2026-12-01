export enum DimensionId {
  Overworld = 'overworld',
  Nether = 'nether',
  End = 'end',
}

export enum BlockId {
  Air = 0,
  Grass = 1,
  Dirt = 2,
  Stone = 3,
  Cobblestone = 4,
  OakWood = 5,
  Leaves = 6,
  Sand = 7,
  Gravel = 8,
  Water = 9,
  Lava = 10,
  CoalOre = 11,
  IronOre = 12,
  GoldOre = 13,
  DiamondOre = 14,
  Bedrock = 15,
  Glass = 16,
  Bricks = 17,
  Planks = 18,
  Obsidian = 19,
  CraftingTable = 20,
  Furnace = 21,
  Chest = 22,
  Torch = 23,
  SnowGrass = 24,
  SnowBlock = 25,
  Cactus = 26,
  TallGrass = 27,
  FlowerRed = 28,
  FlowerYellow = 29,
  JungleWood = 30,
  JungleLeaves = 31,
  Clay = 32,
  Sandstone = 33,
  MossyCobblestone = 34,
  // Nether blocks
  Netherrack = 35,
  SoulSand = 36,
  Basalt = 37,
  Blackstone = 38,
  Glowstone = 39,
  NetherQuartzOre = 40,
  NetherGoldOre = 41,
  AncientDebris = 42,
  NetherBricks = 43,
  CrimsonNylium = 44,
  WarpedNylium = 45,
  CrimsonStem = 46,
  WarpedStem = 47,
  CrimsonWart = 48,
  WarpedWart = 49,
  MagmaBlock = 50,
  NetherPortal = 51,
  // Stronghold & End blocks
  StoneBricks = 52,
  IronBars = 53,
  EndPortalFrame = 54,
  EndPortalFrameActive = 55,
  EndPortal = 56,
  EndStone = 57,
  EndStoneBricks = 58,
  PurpurBlock = 59,
  ChorusPlant = 60,
  EndGateway = 61,
  DragonEgg = 62,
  // Additional Trees & Saplings
  BirchWood = 63,
  BirchLeaves = 64,
  SpruceWood = 65,
  SpruceLeaves = 66,
  AcaciaWood = 67,
  AcaciaLeaves = 68,
  DarkOakWood = 69,
  DarkOakLeaves = 70,
  OakSapling = 71,
  BirchSapling = 72,
  SpruceSapling = 73,
  JungleSapling = 74,
  AcaciaSapling = 75,
  DarkOakSapling = 76,
  // Additional Underground Ores & Stone
  Deepslate = 77,
  CopperOre = 78,
  RedstoneOre = 79,
  LapisOre = 80,
  EmeraldOre = 81,
  // Additional Environment & Flora
  Ice = 82,
  SugarCane = 83,
  RedMushroom = 84,
  BrownMushroom = 85,
  Vines = 86,
  // Architectural Building Blocks
  OakStairs = 87,
  CobblestoneStairs = 88,
  StoneBrickStairs = 89,
  OakSlab = 90,
  CobblestoneSlab = 91,
  StoneBrickSlab = 92,
  OakFence = 93,
  NetherBrickFence = 94,
  OakDoorClosed = 95,
  OakDoorOpen = 96,
  Rail = 97,
}

export enum BiomeType {
  Plains = 'Plains',
  Forest = 'Forest',
  DarkForest = 'Dark Forest',
  Savanna = 'Savanna',
  Desert = 'Desert',
  Snow = 'Snow',
  Jungle = 'Jungle',
  Ocean = 'Ocean',
  Mountains = 'Mountains',
  // Nether Biomes
  NetherWastes = 'Nether Wastes',
  CrimsonForest = 'Crimson Forest',
  WarpedForest = 'Warped Forest',
  SoulSandValley = 'Soul Sand Valley',
  BasaltDeltas = 'Basalt Deltas',
  // End Biomes
  TheEnd = 'The End',
  EndHighlands = 'End Highlands',
}

export enum ToolCategory {
  None = 'none',
  Pickaxe = 'pickaxe',
  Axe = 'axe',
  Shovel = 'shovel',
  Sword = 'sword',
}

export enum ToolTier {
  Hand = 0,
  Wood = 1,
  Stone = 2,
  Iron = 3,
  Gold = 4,
  Diamond = 5,
  Netherite = 6,
}

export enum ArmorSlot {
  Helmet = 0,
  Chestplate = 1,
  Leggings = 2,
  Boots = 3,
}

export type GameMode = 'survival' | 'creative';

export interface ItemStack {
  id: string;
  count: number;
  durability?: number;
}

export interface FurnaceState {
  input: ItemStack | null;
  fuel: ItemStack | null;
  output: ItemStack | null;
  burnTime: number;
  maxBurnTime: number;
  cookTime: number;
  maxCookTime: number;
}

export interface ChestState {
  slots: (ItemStack | null)[];
}

export enum MobType {
  Zombie = 'zombie',
  Skeleton = 'skeleton',
  Spider = 'spider',
  Creeper = 'creeper',
  Enderman = 'enderman',
  Cow = 'cow',
  Pig = 'pig',
  Sheep = 'sheep',
  Chicken = 'chicken',
  Villager = 'villager',
  // Nether mobs
  ZombiePiglin = 'zombie_piglin',
  Piglin = 'piglin',
  Ghast = 'ghast',
  MagmaCube = 'magma_cube',
  Blaze = 'blaze',
  WitherSkeleton = 'wither_skeleton',
}

export interface MobEntity {
  uid: number;
  dim: DimensionId;
  type: MobType;
  hostile: boolean;
  aggro?: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  width: number;
  height: number;
  hp: number;
  maxHp: number;
  facing: 1 | -1;
  onGround: boolean;
  inWater: boolean;
  animTime: number;
  hurtTimer: number;
  aiTimer: number;
  moveDir: -1 | 0 | 1;
  attackCooldown: number;
  fuseTimer: number;
  fusing: boolean;
}

export interface EndCrystalEntity {
  uid: number;
  x: number;
  y: number;
  hp: number;
  alive: boolean;
}

export type DragonPhase = 'circle' | 'fireball' | 'dive' | 'perch' | 'dying' | 'dead';

export interface EnderDragonState {
  active: boolean;
  alive: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  facing: 1 | -1;
  phase: DragonPhase;
  phaseTimer: number;
  wingAngle: number;
  hurtTimer: number;
  deathTimer: number;
  targetX: number;
  targetY: number;
  healingCrystalUid: number | null;
}

export interface ProjectileEntity {
  uid: number;
  dim: DimensionId;
  kind: 'arrow' | 'fireball' | 'dragon_fireball' | 'ender_eye';
  x: number;
  y: number;
  vx: number;
  vy: number;
  fromHostile: boolean;
  damage: number;
  life: number;
}

export interface HazardCloud {
  uid: number;
  dim: DimensionId;
  x: number;
  y: number;
  radius: number;
  life: number;
}

export interface DroppedItem {
  uid: number;
  dim: DimensionId;
  x: number;
  y: number;
  vx: number;
  vy: number;
  item: ItemStack;
  age: number;
  pickupDelay: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
  size: number;
  life: number;
  maxLife: number;
  gravity: number;
}

export interface PlayerState {
  x: number;
  y: number;
  vx: number;
  vy: number;
  width: number;
  height: number;
  dim: DimensionId;
  facing: 1 | -1;
  onGround: boolean;
  inWater: boolean;
  inLava: boolean;
  flying: boolean;
  sprinting: boolean;
  hp: number;
  maxHp: number;
  hunger: number;
  maxHunger: number;
  saturation: number;
  oxygen: number;
  maxOxygen: number;
  xp: number;
  selectedSlot: number;
  inventory: (ItemStack | null)[];
  armor: (ItemStack | null)[];
  hurtTimer: number;
  swingTimer: number;
  walkCycle: number;
  spawnX: number;
  spawnY: number;
  fallStartY: number;
  score: number;
}

export interface RemotePlayer {
  id: string;
  name: string;
  dim: DimensionId;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  swingTimer: number;
  walkCycle: number;
  heldItemId: string | null;
  armorIds: (string | null)[];
  alive: boolean;
}

export interface ChatMessage {
  id: string;
  sender: string;
  text: string;
  system?: boolean;
  timestamp: number;
}

export interface RoomInfo {
  roomId: string;
  name: string;
  seed: number;
  gameMode: GameMode;
  playerCount: number;
  maxPlayers: number;
  hasPassword: boolean;
  hostName: string;
  dayCount: number;
  dragonDefeated: boolean;
}

export type ActiveModalType =
  | 'none'
  | 'inventory'
  | 'crafting_table'
  | 'furnace'
  | 'chest'
  | 'pause'
  | 'dead';

export interface WorldSaveMeta {
  id: string;
  name: string;
  seed: number;
  gameMode: GameMode;
  createdAt: number;
  updatedAt: number;
  dayCount: number;
}

export interface WorldSaveData extends WorldSaveMeta {
  timeOfDay: number;
  player: PlayerState;
  // chunkKey ("dim:cx,cy") -> { "lx,ly": blockId }
  modifiedChunks: Record<string, Record<string, number>>;
  // key: "dim:wx,wy"
  furnaces: Record<string, FurnaceState>;
  chests: Record<string, ChestState>;
  saplings?: Record<string, number>;
  dragonDefeated?: boolean;
}

export interface HUDState {
  hp: number;
  maxHp: number;
  hunger: number;
  maxHunger: number;
  armorPoints: number;
  oxygen: number;
  maxOxygen: number;
  xp: number;
  selectedSlot: number;
  hotbar: (ItemStack | null)[];
  inventory: (ItemStack | null)[];
  armor: (ItemStack | null)[];
  biome: BiomeType;
  dim: DimensionId;
  dayCount: number;
  timeOfDay: number;
  coords: { x: number; y: number };
  gameMode: GameMode;
  flying: boolean;
  activeModal: ActiveModalType;
  activeBlockPos: { x: number; y: number } | null;
  activeFurnace: FurnaceState | null;
  activeChest: ChestState | null;
  muted: boolean;
  mobileMode: boolean;
  statusToast: string | null;
  portalProgress: number;
  // Dragon Boss Bar
  dragonBar: { hp: number; maxHp: number; alive: boolean } | null;
  // Multiplayer HUD
  isMultiplayer: boolean;
  roomId: string | null;
  connectedPlayers: { id: string; name: string; dim: DimensionId; hp: number }[];
  chatMessages: ChatMessage[];
}
