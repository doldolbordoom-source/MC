import { ArmorSlot, BlockId, PotionType, ToolCategory, ToolTier } from './types';
import { BLOCK_DEFS } from './blocks';

export interface ItemDefinition {
  id: string;
  name: string;
  maxStack: number;
  placeBlockId?: BlockId;
  plantCropId?: BlockId;
  toolCategory?: ToolCategory;
  toolTier?: ToolTier;
  miningSpeed?: number;
  maxDurability?: number;
  attackDamage?: number;
  armorSlot?: ArmorSlot;
  armorDefense?: number;
  foodHunger?: number;
  foodSaturation?: number;
  fuelTime?: number;
  potionType?: PotionType;
}

export const ITEM_DEFS: Record<string, ItemDefinition> = {};

function register(def: ItemDefinition) {
  ITEM_DEFS[def.id] = def;
}

const SKIP_BLOCK_ITEMS = new Set([
  BlockId.Air,
  BlockId.Water,
  BlockId.Lava,
  BlockId.Bedrock,
  BlockId.NetherPortal,
  BlockId.EndPortal,
  BlockId.EndPortalFrame,
  BlockId.EndPortalFrameActive,
  BlockId.EndGateway,
  BlockId.OakDoorOpen,
  BlockId.OakTrapdoorOpen,
  BlockId.PistonHead,
  BlockId.RedstoneWireOn,
  BlockId.RedstoneTorchOff,
  BlockId.LeverOn,
  BlockId.StoneButtonOn,
  BlockId.PressurePlateOn,
  BlockId.RepeaterOn,
  BlockId.ComparatorOn,
  BlockId.RedstoneLampOn,
  BlockId.WheatCrop,
  BlockId.CarrotCrop,
  BlockId.PotatoCrop,
  BlockId.BeetrootCrop,
  BlockId.NetherWartCrop,
]);

for (const block of Object.values(BLOCK_DEFS)) {
  if (SKIP_BLOCK_ITEMS.has(block.id)) continue;
  const fuelTime =
    block.id === BlockId.OakWood ||
    block.id === BlockId.BirchWood ||
    block.id === BlockId.SpruceWood ||
    block.id === BlockId.JungleWood ||
    block.id === BlockId.AcaciaWood ||
    block.id === BlockId.DarkOakWood ||
    block.id === BlockId.CherryWood ||
    block.id === BlockId.StrippedOakWood ||
    block.id === BlockId.StrippedBirchWood ||
    block.id === BlockId.StrippedSpruceWood ||
    block.id === BlockId.StrippedCherryWood ||
    block.id === BlockId.CrimsonStem ||
    block.id === BlockId.WarpedStem
      ? 15
      : block.id === BlockId.Planks ||
          block.id === BlockId.CraftingTable ||
          block.id === BlockId.Chest ||
          block.id === BlockId.OakStairs ||
          block.id === BlockId.OakFence ||
          block.id === BlockId.OakDoorClosed ||
          block.id === BlockId.OakTrapdoorClosed ||
          block.id === BlockId.Loom ||
          block.id === BlockId.SmithingTable
        ? 12
        : block.id === BlockId.OakSlab || block.isSapling
          ? 6
          : block.id === BlockId.Bamboo
            ? 3
            : 0;
  register({
    id: block.itemId,
    name: block.name,
    maxStack: 64,
    placeBlockId: block.id,
    fuelTime: fuelTime || undefined,
  });
}

register({ id: 'bedrock', name: 'Bedrock', maxStack: 64, placeBlockId: BlockId.Bedrock });
register({ id: 'water_bucket', name: 'Water Bucket', maxStack: 1, placeBlockId: BlockId.Water });
register({ id: 'lava_bucket', name: 'Lava Bucket', maxStack: 1, placeBlockId: BlockId.Lava, fuelTime: 80 });

// Basic Materials & Drops
register({ id: 'stick', name: 'Stick', maxStack: 64, fuelTime: 5 });
register({ id: 'flint', name: 'Flint', maxStack: 64 });
register({ id: 'flint_and_steel', name: 'Flint and Steel', maxStack: 1, maxDurability: 64 });
register({ id: 'coal', name: 'Coal', maxStack: 64, fuelTime: 40 });
register({ id: 'raw_copper', name: 'Raw Copper', maxStack: 64 });
register({ id: 'copper_ingot', name: 'Copper Ingot', maxStack: 64 });
register({ id: 'raw_iron', name: 'Raw Iron', maxStack: 64 });
register({ id: 'iron_ingot', name: 'Iron Ingot', maxStack: 64 });
register({ id: 'raw_gold', name: 'Raw Gold', maxStack: 64 });
register({ id: 'gold_ingot', name: 'Gold Ingot', maxStack: 64 });
register({ id: 'gold_nugget', name: 'Gold Nugget', maxStack: 64 });
register({ id: 'redstone', name: 'Redstone Dust', maxStack: 64, placeBlockId: BlockId.RedstoneWireOff });
register({ id: 'lapis_lazuli', name: 'Lapis Lazuli', maxStack: 64 });
register({ id: 'diamond', name: 'Diamond', maxStack: 64 });
register({ id: 'emerald', name: 'Emerald', maxStack: 64 });
register({ id: 'clay_ball', name: 'Clay Ball', maxStack: 64 });
register({ id: 'brick', name: 'Brick', maxStack: 64 });
register({ id: 'leather', name: 'Leather', maxStack: 64 });
register({ id: 'string', name: 'String', maxStack: 64 });
register({ id: 'bone', name: 'Bone', maxStack: 64 });
register({ id: 'bone_meal', name: 'Bone Meal', maxStack: 64 });
register({ id: 'gunpowder', name: 'Gunpowder', maxStack: 64 });
register({ id: 'rotten_flesh', name: 'Rotten Flesh', maxStack: 64, foodHunger: 2, foodSaturation: 1 });
register({ id: 'feather', name: 'Feather', maxStack: 64 });
register({ id: 'book', name: 'Book', maxStack: 64 });
register({ id: 'enchanted_book', name: 'Enchanted Book', maxStack: 1 });
register({ id: 'glass_bottle', name: 'Glass Bottle', maxStack: 64 });
register({ id: 'potion', name: 'Potion', maxStack: 1, potionType: 'water' });
register({ id: 'saddle', name: 'Saddle', maxStack: 1 });
register({ id: 'nautilus_shell', name: 'Nautilus Shell', maxStack: 64 });
register({ id: 'prismarine_shard', name: 'Prismarine Shard', maxStack: 64 });
register({ id: 'scute', name: 'Turtle Scute', maxStack: 64 });
register({ id: 'honeycomb', name: 'Honeycomb', maxStack: 64 });
register({ id: 'honey_bottle', name: 'Honey Bottle', maxStack: 16, foodHunger: 6, foodSaturation: 1.2 });

// Dyes
register({ id: 'red_dye', name: 'Red Dye', maxStack: 64 });
register({ id: 'blue_dye', name: 'Blue Dye', maxStack: 64 });
register({ id: 'yellow_dye', name: 'Yellow Dye', maxStack: 64 });
register({ id: 'green_dye', name: 'Green Dye', maxStack: 64 });
register({ id: 'pink_dye', name: 'Pink Dye', maxStack: 64 });
register({ id: 'white_dye', name: 'White Dye', maxStack: 64 });
register({ id: 'black_dye', name: 'Black Dye', maxStack: 64 });

// Nether & End Resources
register({ id: 'nether_quartz', name: 'Nether Quartz', maxStack: 64 });
register({ id: 'glowstone_dust', name: 'Glowstone Dust', maxStack: 64 });
register({ id: 'netherite_scrap', name: 'Netherite Scrap', maxStack: 64 });
register({ id: 'netherite_ingot', name: 'Netherite Ingot', maxStack: 64 });
register({ id: 'blaze_rod', name: 'Blaze Rod', maxStack: 64, fuelTime: 90 });
register({ id: 'blaze_powder', name: 'Blaze Powder', maxStack: 64 });
register({ id: 'magma_cream', name: 'Magma Cream', maxStack: 64 });
register({ id: 'ghast_tear', name: 'Ghast Tear', maxStack: 64 });
register({ id: 'nether_star', name: 'Nether Star', maxStack: 64 });
register({ id: 'ender_pearl', name: 'Ender Pearl', maxStack: 16 });
register({ id: 'ender_eye', name: 'Eye of Ender', maxStack: 16 });
register({ id: 'chorus_fruit', name: 'Chorus Fruit', maxStack: 64, foodHunger: 4, foodSaturation: 2.4 });
register({ id: 'nether_wart', name: 'Nether Wart', maxStack: 64, placeBlockId: BlockId.NetherWartCrop, plantCropId: BlockId.NetherWartCrop });

// Crops, Seeds & Foods
register({ id: 'wheat_seeds', name: 'Wheat Seeds', maxStack: 64, placeBlockId: BlockId.WheatCrop, plantCropId: BlockId.WheatCrop });
register({ id: 'wheat', name: 'Wheat', maxStack: 64 });
register({ id: 'bread', name: 'Bread', maxStack: 64, foodHunger: 5, foodSaturation: 6 });
register({ id: 'carrot', name: 'Carrot', maxStack: 64, foodHunger: 3, foodSaturation: 3.6, placeBlockId: BlockId.CarrotCrop, plantCropId: BlockId.CarrotCrop });
register({ id: 'potato', name: 'Potato', maxStack: 64, foodHunger: 1, foodSaturation: 0.6, placeBlockId: BlockId.PotatoCrop, plantCropId: BlockId.PotatoCrop });
register({ id: 'baked_potato', name: 'Baked Potato', maxStack: 64, foodHunger: 5, foodSaturation: 6 });
register({ id: 'beetroot_seeds', name: 'Beetroot Seeds', maxStack: 64, placeBlockId: BlockId.BeetrootCrop, plantCropId: BlockId.BeetrootCrop });
register({ id: 'beetroot', name: 'Beetroot', maxStack: 64, foodHunger: 1, foodSaturation: 1.2 });
register({ id: 'pumpkin_seeds', name: 'Pumpkin Seeds', maxStack: 64 });
register({ id: 'pumpkin_pie', name: 'Pumpkin Pie', maxStack: 64, foodHunger: 8, foodSaturation: 4.8 });
register({ id: 'melon_slice', name: 'Melon Slice', maxStack: 64, foodHunger: 2, foodSaturation: 1.2 });
register({ id: 'melon_seeds', name: 'Melon Seeds', maxStack: 64 });
register({ id: 'cake', name: 'Cake', maxStack: 1, foodHunger: 10, foodSaturation: 6 });
register({ id: 'apple', name: 'Apple', maxStack: 64, foodHunger: 4, foodSaturation: 2.4 });
register({ id: 'golden_apple', name: 'Golden Apple', maxStack: 64, foodHunger: 4, foodSaturation: 9.6 });
register({ id: 'raw_beef', name: 'Raw Beef', maxStack: 64, foodHunger: 3, foodSaturation: 1.8 });
register({ id: 'cooked_beef', name: 'Steak', maxStack: 64, foodHunger: 8, foodSaturation: 8 });
register({ id: 'raw_porkchop', name: 'Raw Porkchop', maxStack: 64, foodHunger: 3, foodSaturation: 1.8 });
register({ id: 'cooked_porkchop', name: 'Cooked Porkchop', maxStack: 64, foodHunger: 8, foodSaturation: 8 });
register({ id: 'raw_chicken', name: 'Raw Chicken', maxStack: 64, foodHunger: 2, foodSaturation: 1.2 });
register({ id: 'cooked_chicken', name: 'Cooked Chicken', maxStack: 64, foodHunger: 6, foodSaturation: 6 });

// Fish
register({ id: 'raw_cod', name: 'Raw Cod', maxStack: 64, foodHunger: 2, foodSaturation: 0.4 });
register({ id: 'cooked_cod', name: 'Cooked Cod', maxStack: 64, foodHunger: 5, foodSaturation: 6 });
register({ id: 'raw_salmon', name: 'Raw Salmon', maxStack: 64, foodHunger: 2, foodSaturation: 0.4 });
register({ id: 'cooked_salmon', name: 'Cooked Salmon', maxStack: 64, foodHunger: 6, foodSaturation: 9.6 });
register({ id: 'tropical_fish', name: 'Tropical Fish', maxStack: 64, foodHunger: 1, foodSaturation: 0.2 });
register({ id: 'pufferfish', name: 'Pufferfish', maxStack: 64, foodHunger: 1, foodSaturation: 0.2 });

// Ranged Weapons, Utility Gear & Fishing
register({ id: 'bow', name: 'Bow', maxStack: 1, toolCategory: ToolCategory.Bow, maxDurability: 384, attackDamage: 7 });
register({ id: 'crossbow', name: 'Crossbow', maxStack: 1, toolCategory: ToolCategory.Crossbow, maxDurability: 465, attackDamage: 9 });
register({ id: 'arrow', name: 'Arrow', maxStack: 64 });
register({ id: 'trident', name: 'Trident', maxStack: 1, toolCategory: ToolCategory.Trident, toolTier: ToolTier.Diamond, maxDurability: 250, attackDamage: 9 });
register({ id: 'shield', name: 'Shield', maxStack: 1, toolCategory: ToolCategory.Shield, maxDurability: 336 });
register({ id: 'shears', name: 'Shears', maxStack: 1, maxDurability: 238, miningSpeed: 5 });
register({ id: 'fishing_rod', name: 'Fishing Rod', maxStack: 1, toolCategory: ToolCategory.FishingRod, maxDurability: 64 });

// Tools & Weapons
const TIERS: { key: string; name: string; tier: ToolTier; speed: number; dur: number; dmgBonus: number }[] = [
  { key: 'wood', name: 'Wooden', tier: ToolTier.Wood, speed: 2.6, dur: 60, dmgBonus: 0 },
  { key: 'stone', name: 'Stone', tier: ToolTier.Stone, speed: 4.2, dur: 132, dmgBonus: 1 },
  { key: 'iron', name: 'Iron', tier: ToolTier.Iron, speed: 6.4, dur: 251, dmgBonus: 2 },
  { key: 'gold', name: 'Golden', tier: ToolTier.Gold, speed: 9.0, dur: 45, dmgBonus: 1 },
  { key: 'diamond', name: 'Diamond', tier: ToolTier.Diamond, speed: 8.8, dur: 1562, dmgBonus: 3 },
  { key: 'netherite', name: 'Netherite', tier: ToolTier.Netherite, speed: 11.2, dur: 2031, dmgBonus: 4.5 },
];

for (const t of TIERS) {
  register({
    id: `${t.key}_pickaxe`,
    name: `${t.name} Pickaxe`,
    maxStack: 1,
    toolCategory: ToolCategory.Pickaxe,
    toolTier: t.tier,
    miningSpeed: t.speed,
    maxDurability: t.dur,
    attackDamage: 2 + t.dmgBonus,
  });
  register({
    id: `${t.key}_axe`,
    name: `${t.name} Axe`,
    maxStack: 1,
    toolCategory: ToolCategory.Axe,
    toolTier: t.tier,
    miningSpeed: t.speed,
    maxDurability: t.dur,
    attackDamage: 3 + t.dmgBonus,
  });
  register({
    id: `${t.key}_shovel`,
    name: `${t.name} Shovel`,
    maxStack: 1,
    toolCategory: ToolCategory.Shovel,
    toolTier: t.tier,
    miningSpeed: t.speed,
    maxDurability: t.dur,
    attackDamage: 1.5 + t.dmgBonus,
  });
  register({
    id: `${t.key}_sword`,
    name: `${t.name} Sword`,
    maxStack: 1,
    toolCategory: ToolCategory.Sword,
    toolTier: t.tier,
    miningSpeed: 1.5,
    maxDurability: t.dur,
    attackDamage: 4 + t.dmgBonus * 1.5,
  });
  register({
    id: `${t.key}_hoe`,
    name: `${t.name} Hoe`,
    maxStack: 1,
    toolCategory: ToolCategory.Hoe,
    toolTier: t.tier,
    miningSpeed: t.speed,
    maxDurability: t.dur,
    attackDamage: 1.5 + t.dmgBonus * 0.5,
  });
}

// Armor Sets
const ARMOR_SETS: {
  key: string;
  name: string;
  durMul: number;
  def: [number, number, number, number];
}[] = [
  { key: 'leather', name: 'Leather', durMul: 1, def: [1, 3, 2, 1] },
  { key: 'iron', name: 'Iron', durMul: 3, def: [2, 6, 5, 2] },
  { key: 'gold', name: 'Golden', durMul: 1.6, def: [2, 5, 3, 1] },
  { key: 'diamond', name: 'Diamond', durMul: 7, def: [3, 8, 6, 3] },
  { key: 'netherite', name: 'Netherite', durMul: 9.5, def: [4, 9, 7, 4] },
];

const ARMOR_PARTS: { key: string; name: string; slot: ArmorSlot; baseDur: number }[] = [
  { key: 'helmet', name: 'Helmet', slot: ArmorSlot.Helmet, baseDur: 55 },
  { key: 'chestplate', name: 'Chestplate', slot: ArmorSlot.Chestplate, baseDur: 80 },
  { key: 'leggings', name: 'Leggings', slot: ArmorSlot.Leggings, baseDur: 75 },
  { key: 'boots', name: 'Boots', slot: ArmorSlot.Boots, baseDur: 65 },
];

for (const set of ARMOR_SETS) {
  ARMOR_PARTS.forEach((part, idx) => {
    register({
      id: `${set.key}_${part.key}`,
      name: `${set.name} ${part.name}`,
      maxStack: 1,
      armorSlot: part.slot,
      armorDefense: set.def[idx],
      maxDurability: Math.round(part.baseDur * set.durMul),
    });
  });
}

export function getItemDef(id: string): ItemDefinition | undefined {
  return ITEM_DEFS[id];
}

export function getAllCatalogItemIds(): string[] {
  return Object.keys(ITEM_DEFS);
}
