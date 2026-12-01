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
  // --- STAGE 1 UPGRADE BLOCKS (98+) ---
  CherryWood = 98,
  CherryLeaves = 99,
  CherrySapling = 100,
  StrippedOakWood = 101,
  StrippedBirchWood = 102,
  StrippedSpruceWood = 103,
  StrippedCherryWood = 104,
  RedSand = 105,
  RedSandstone = 106,
  Mycelium = 107,
  Fern = 108,
  Bamboo = 109,
  DeadBush = 110,
  LilyPad = 111,
  Prismarine = 112,
  SeaLantern = 113,
  // Crops & Farming
  Farmland = 114,
  WheatCrop = 115,
  CarrotCrop = 116,
  PotatoCrop = 117,
  BeetrootCrop = 118,
  Pumpkin = 119,
  MelonBlock = 120,
  NetherWartCrop = 121,
  // Building, Colors & Special Blocks
  WhiteConcrete = 122,
  RedConcrete = 123,
  BlueConcrete = 124,
  YellowConcrete = 125,
  GreenConcrete = 126,
  BlackConcrete = 127,
  WhiteWool = 128,
  RedWool = 129,
  BlueWool = 130,
  YellowWool = 131,
  GreenWool = 132,
  Terracotta = 133,
  Lantern = 134,
  OakTrapdoorClosed = 135,
  OakTrapdoorOpen = 136,
  Spawner = 137,
  GoldBlock = 138,
  Beacon = 139,
  WitherSkullBlock = 140,
  TNT = 141,
  // Functional Utility Stations
  BlastFurnace = 142,
  Smoker = 143,
  Anvil = 144,
  EnchantingTable = 145,
  BrewingStand = 146,
  Grindstone = 147,
  SmithingTable = 148,
  Loom = 149,
  Stonecutter = 150,
  // Redstone & Automation
  RedstoneWireOff = 151,
  RedstoneWireOn = 152,
  RedstoneTorchOn = 153,
  RedstoneTorchOff = 154,
  LeverOff = 155,
  LeverOn = 156,
  StoneButtonOff = 157,
  StoneButtonOn = 158,
  PressurePlateOff = 159,
  PressurePlateOn = 160,
  RepeaterOff = 161,
  RepeaterOn = 162,
  ComparatorOff = 163,
  ComparatorOn = 164,
  Piston = 165,
  PistonHead = 166,
  StickyPiston = 167,
  Dispenser = 168,
  Dropper = 169,
  Hopper = 170,
  Observer = 171,
  RedstoneLampOff = 172,
  RedstoneLampOn = 173,
}

export enum BiomeType {
  Plains = 'Plains',
  Forest = 'Forest',
  BirchForest = 'Birch Forest',
  DarkForest = 'Dark Forest',
  Taiga = 'Taiga',
  Savanna = 'Savanna',
  Desert = 'Desert',
  Swamp = 'Swamp',
  Snow = 'Snowy Plains',
  Jungle = 'Jungle',
  Ocean = 'Ocean',
  MushroomFields = 'Mushroom Fields',
  Mountains = 'Mountains',
  CherryGrove = 'Cherry Grove',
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
  Hoe = 'hoe',
  Bow = 'bow',
  Crossbow = 'crossbow',
  Trident = 'trident',
  Shield = 'shield',
  FishingRod = 'fishing_rod',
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

export type GameMode = 'survival' | 'creative' | 'adventure' | 'spectator';
export type Difficulty = 'peaceful' | 'easy' | 'normal' | 'hard';
export type WeatherType = 'clear' | 'rain' | 'snow' | 'thunder';
export type LanguageCode = 'en' | 'es' | 'fr';
export type PlayerSkinId = 'steve' | 'alex' | 'knight' | 'explorer' | 'shadow' | 'cherry';

export type EnchantmentId =
  | 'sharpness'
  | 'protection'
  | 'efficiency'
  | 'unbreaking'
  | 'fortune'
  | 'silk_touch'
  | 'power'
  | 'flame'
  | 'infinity'
  | 'feather_falling';

export type PotionType =
  | 'water'
  | 'awkward'
  | 'healing'
  | 'strength'
  | 'speed'
  | 'fire_resistance'
  | 'night_vision'
  | 'water_breathing'
  | 'regeneration'
  | 'invisibility';

export type StatusEffectType =
  | 'strength'
  | 'speed'
  | 'fire_resistance'
  | 'night_vision'
  | 'water_breathing'
  | 'regeneration'
  | 'invisibility'
  | 'poison'
  | 'wither';

export interface StatusEffect {
  type: StatusEffectType;
  duration: number;
  amplifier: number;
}

export type VillagerProfession = 'farmer' | 'blacksmith' | 'librarian' | 'cleric' | 'fletcher';

export interface ItemStack {
  id: string;
  count: number;
  durability?: number;
  enchants?: Partial<Record<EnchantmentId, number>>;
  potion?: PotionType;
  customName?: string;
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

export interface BrewingState {
  ingredient: ItemStack | null;
  fuel: ItemStack | null;
  bottles: (ItemStack | null)[];
  brewTime: number;
  maxBrewTime: number;
  fuelLevel: number;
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
  // New Friendly & Neutral Mobs
  Horse = 'horse',
  Donkey = 'donkey',
  Wolf = 'wolf',
  Cat = 'cat',
  Rabbit = 'rabbit',
  Turtle = 'turtle',
  Fox = 'fox',
  Bee = 'bee',
  // New Hostile Mobs
  Witch = 'witch',
  Slime = 'slime',
  Drowned = 'drowned',
  Phantom = 'phantom',
  Pillager = 'pillager',
  Guardian = 'guardian',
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
  profession?: VillagerProfession;
  tamed?: boolean;
  ownerId?: string;
  ridingPlayerId?: string;
  breedCooldown?: number;
  loveTimer?: number;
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

export interface WitherState {
  active: boolean;
  alive: boolean;
  dim: DimensionId;
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  facing: 1 | -1;
  chargeTimer: number;
  attackTimer: number;
  hurtTimer: number;
  aiTimer: number;
}

export interface ProjectileEntity {
  uid: number;
  dim: DimensionId;
  kind: 'arrow' | 'fireball' | 'dragon_fireball' | 'ender_eye' | 'trident' | 'wither_skull' | 'potion';
  x: number;
  y: number;
  vx: number;
  vy: number;
  fromHostile: boolean;
  ownerId?: string;
  damage: number;
  life: number;
  flaming?: boolean;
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
  sneaking?: boolean;
  hp: number;
  maxHp: number;
  hunger: number;
  maxHunger: number;
  saturation: number;
  oxygen: number;
  maxOxygen: number;
  xp: number;
  xpLevel?: number;
  selectedSlot: number;
  inventory: (ItemStack | null)[];
  armor: (ItemStack | null)[];
  offhand?: ItemStack | null;
  skinId?: PlayerSkinId;
  effects?: StatusEffect[];
  fireTimer?: number;
  ridingMobUid?: number | null;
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
  offhandId?: string | null;
  armorIds: (string | null)[];
  skinId?: PlayerSkinId;
  sneaking?: boolean;
  onFire?: boolean;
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
  difficulty?: Difficulty;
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
  | 'blast_furnace'
  | 'smoker'
  | 'chest'
  | 'dispenser'
  | 'dropper'
  | 'hopper'
  | 'anvil'
  | 'enchanting_table'
  | 'brewing_stand'
  | 'grindstone'
  | 'smithing_table'
  | 'loom'
  | 'stonecutter'
  | 'villager'
  | 'pause'
  | 'dead';

export interface WorldSaveMeta {
  id: string;
  name: string;
  seed: number;
  gameMode: GameMode;
  difficulty?: Difficulty;
  createdAt: number;
  updatedAt: number;
  dayCount: number;
}

export interface WorldSaveData extends WorldSaveMeta {
  timeOfDay: number;
  weather?: WeatherType;
  player: PlayerState;
  // chunkKey ("dim:cx,cy") -> { "lx,ly": blockId }
  modifiedChunks: Record<string, Record<string, number>>;
  // key: "dim:wx,wy"
  furnaces: Record<string, FurnaceState>;
  chests: Record<string, ChestState>;
  brewingStands?: Record<string, BrewingState>;
  saplings?: Record<string, number>;
  crops?: Record<string, number>;
  spawners?: Record<string, MobType>;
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
  xpLevel: number;
  xpProgress: number;
  selectedSlot: number;
  hotbar: (ItemStack | null)[];
  inventory: (ItemStack | null)[];
  armor: (ItemStack | null)[];
  offhand: ItemStack | null;
  skinId: PlayerSkinId;
  effects: StatusEffect[];
  onFire: boolean;
  biome: BiomeType;
  dim: DimensionId;
  dayCount: number;
  timeOfDay: number;
  weather: WeatherType;
  difficulty: Difficulty;
  coords: { x: number; y: number };
  gameMode: GameMode;
  flying: boolean;
  sneaking: boolean;
  activeModal: ActiveModalType;
  activeBlockPos: { x: number; y: number } | null;
  activeFurnace: FurnaceState | null;
  activeChest: ChestState | null;
  activeBrewing: BrewingState | null;
  activeVillager: { uid: number; profession: VillagerProfession } | null;
  muted: boolean;
  mobileMode: boolean;
  statusToast: string | null;
  portalProgress: number;
  // Boss Bars
  dragonBar: { hp: number; maxHp: number; alive: boolean } | null;
  witherBar: { hp: number; maxHp: number; alive: boolean } | null;
  // Multiplayer HUD
  isMultiplayer: boolean;
  roomId: string | null;
  connectedPlayers: { id: string; name: string; dim: DimensionId; hp: number }[];
  chatMessages: ChatMessage[];
}
