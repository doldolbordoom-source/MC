import {
  EnchantmentId,
  ItemStack,
  PotionType,
  StatusEffectType,
  ToolCategory,
  VillagerProfession,
} from './types';
import { getItemDef } from './items';

export interface EnchantmentSpec {
  id: EnchantmentId;
  name: string;
  maxLevel: number;
  appliesTo: ('melee' | 'tool' | 'bow' | 'armor' | 'boots')[];
}

export const ENCHANTMENTS: Record<EnchantmentId, EnchantmentSpec> = {
  sharpness: { id: 'sharpness', name: 'Sharpness', maxLevel: 5, appliesTo: ['melee'] },
  protection: { id: 'protection', name: 'Protection', maxLevel: 4, appliesTo: ['armor'] },
  efficiency: { id: 'efficiency', name: 'Efficiency', maxLevel: 5, appliesTo: ['tool'] },
  unbreaking: { id: 'unbreaking', name: 'Unbreaking', maxLevel: 3, appliesTo: ['melee', 'tool', 'bow', 'armor'] },
  fortune: { id: 'fortune', name: 'Fortune', maxLevel: 3, appliesTo: ['tool'] },
  silk_touch: { id: 'silk_touch', name: 'Silk Touch', maxLevel: 1, appliesTo: ['tool'] },
  power: { id: 'power', name: 'Power', maxLevel: 5, appliesTo: ['bow'] },
  flame: { id: 'flame', name: 'Flame', maxLevel: 1, appliesTo: ['bow'] },
  infinity: { id: 'infinity', name: 'Infinity', maxLevel: 1, appliesTo: ['bow'] },
  feather_falling: { id: 'feather_falling', name: 'Feather Falling', maxLevel: 4, appliesTo: ['boots'] },
};

export function getEnchantSummary(enchants?: Partial<Record<EnchantmentId, number>>): string {
  if (!enchants) return '';
  return Object.entries(enchants)
    .filter(([, lv]) => (lv ?? 0) > 0)
    .map(([id, lv]) => `${ENCHANTMENTS[id as EnchantmentId]?.name ?? id} ${lv}`)
    .join(', ');
}

export function getEligibleEnchants(itemId: string): EnchantmentId[] {
  if (itemId === 'book' || itemId === 'enchanted_book') {
    return Object.keys(ENCHANTMENTS) as EnchantmentId[];
  }
  const def = getItemDef(itemId);
  if (!def) return [];
  const tags: ('melee' | 'tool' | 'bow' | 'armor' | 'boots')[] = [];
  if (def.toolCategory === ToolCategory.Sword || def.toolCategory === ToolCategory.Axe || def.toolCategory === ToolCategory.Trident) {
    tags.push('melee');
  }
  if (def.toolCategory === ToolCategory.Pickaxe || def.toolCategory === ToolCategory.Axe || def.toolCategory === ToolCategory.Shovel || def.toolCategory === ToolCategory.Hoe) {
    tags.push('tool');
  }
  if (def.toolCategory === ToolCategory.Bow || def.toolCategory === ToolCategory.Crossbow) {
    tags.push('bow');
  }
  if (def.armorSlot !== undefined) {
    tags.push('armor');
    if (def.armorSlot === 3) tags.push('boots');
  }
  if (tags.length === 0) return [];
  return (Object.keys(ENCHANTMENTS) as EnchantmentId[]).filter((id) =>
    ENCHANTMENTS[id].appliesTo.some((t) => tags.includes(t))
  );
}

export interface EnchantOffer {
  slot: number;
  costLevels: number;
  lapisCost: number;
  enchants: Partial<Record<EnchantmentId, number>>;
  previewText: string;
}

export function generateEnchantOffers(itemId: string, rollSeed: number): EnchantOffer[] {
  const pool = getEligibleEnchants(itemId);
  if (pool.length === 0) return [];

  const pick = (offset: number, powerTier: 1 | 2 | 3): EnchantOffer => {
    const idx = Math.abs(Math.floor(rollSeed * 31 + offset * 7)) % pool.length;
    const primary = pool[idx];
    const spec = ENCHANTMENTS[primary];
    const lv = Math.min(spec.maxLevel, powerTier === 1 ? 1 : powerTier === 2 ? Math.max(1, Math.ceil(spec.maxLevel * 0.6)) : spec.maxLevel);
    const enchants: Partial<Record<EnchantmentId, number>> = { [primary]: lv };

    if (powerTier === 3 && pool.length > 1) {
      const sec = pool[(idx + 1) % pool.length];
      if (!(primary === 'silk_touch' && sec === 'fortune') && !(primary === 'fortune' && sec === 'silk_touch')) {
        enchants[sec] = Math.min(ENCHANTMENTS[sec].maxLevel, 2);
      }
    }

    return {
      slot: powerTier - 1,
      costLevels: powerTier === 1 ? 1 : powerTier === 2 ? 3 : 5,
      lapisCost: powerTier,
      enchants,
      previewText: getEnchantSummary(enchants),
    };
  };

  return [pick(1, 1), pick(2, 2), pick(3, 3)];
}

export function getSharpnessDamage(item: ItemStack | null): number {
  const lv = item?.enchants?.sharpness ?? 0;
  return lv > 0 ? 1 + lv * 1.1 : 0;
}

export function getEfficiencyMultiplier(item: ItemStack | null): number {
  const lv = item?.enchants?.efficiency ?? 0;
  return lv > 0 ? 1 + lv * 0.45 : 1;
}

export function getFortuneExtraCount(item: ItemStack | null): number {
  const lv = item?.enchants?.fortune ?? 0;
  if (lv <= 0) return 0;
  return Math.floor(Math.random() * (lv + 1));
}

export function hasSilkTouch(item: ItemStack | null): boolean {
  return (item?.enchants?.silk_touch ?? 0) > 0;
}

export function shouldSkipDurabilityLoss(item: ItemStack | null): boolean {
  const lv = item?.enchants?.unbreaking ?? 0;
  if (lv <= 0) return false;
  return Math.random() < lv / (lv + 1);
}

export function getProtectionBonus(armor: (ItemStack | null)[]): number {
  let sum = 0;
  for (const a of armor) {
    sum += (a?.enchants?.protection ?? 0) * 0.03;
  }
  return Math.min(0.36, sum);
}

export function getFeatherFallingReduction(armor: (ItemStack | null)[]): number {
  const boots = armor[3];
  const lv = boots?.enchants?.feather_falling ?? 0;
  return Math.min(0.56, lv * 0.14);
}

export function combineAnvilItems(
  left: ItemStack | null,
  right: ItemStack | null
): { result: ItemStack; xpCost: number } | null {
  if (!left || !right) return null;
  const leftDef = getItemDef(left.id);
  const rightDef = getItemDef(right.id);
  if (!leftDef || !rightDef) return null;

  const merged: Partial<Record<EnchantmentId, number>> = { ...(left.enchants ?? {}) };
  let addedWork = 0;

  if (right.id === 'enchanted_book' && right.enchants) {
    const eligible = new Set(getEligibleEnchants(left.id));
    for (const [k, v] of Object.entries(right.enchants)) {
      const eId = k as EnchantmentId;
      if (!eligible.has(eId) && left.id !== 'enchanted_book') continue;
      const cur = merged[eId] ?? 0;
      const inc = v ?? 1;
      const maxLv = ENCHANTMENTS[eId].maxLevel;
      merged[eId] = cur === inc && cur < maxLv ? cur + 1 : Math.max(cur, inc);
      addedWork += 2;
    }
    if (addedWork === 0) return null;
    return {
      result: { ...left, enchants: merged },
      xpCost: addedWork,
    };
  }

  // Repair same item or material repair
  const maxDur = leftDef.maxDurability;
  if (left.id === right.id && maxDur) {
    const curL = left.durability ?? maxDur;
    const curR = right.durability ?? maxDur;
    const nextDur = Math.min(maxDur, curL + curR + Math.round(maxDur * 0.12));
    if (right.enchants) {
      for (const [k, v] of Object.entries(right.enchants)) {
        const eId = k as EnchantmentId;
        const cur = merged[eId] ?? 0;
        const inc = v ?? 1;
        merged[eId] = cur === inc && cur < ENCHANTMENTS[eId].maxLevel ? cur + 1 : Math.max(cur, inc);
      }
    }
    return {
      result: {
        ...left,
        durability: nextDur,
        enchants: Object.keys(merged).length > 0 ? merged : undefined,
      },
      xpCost: 2,
    };
  }

  const repairMat = left.id.startsWith('iron_')
    ? 'iron_ingot'
    : left.id.startsWith('diamond_')
      ? 'diamond'
      : left.id.startsWith('gold_')
        ? 'gold_ingot'
        : left.id.startsWith('netherite_')
          ? 'netherite_ingot'
          : left.id.startsWith('stone_')
            ? 'cobblestone'
            : left.id.startsWith('wood_')
              ? 'planks'
              : left.id.startsWith('leather_')
                ? 'leather'
                : null;

  if (repairMat && right.id === repairMat && maxDur) {
    const nextDur = Math.min(maxDur, (left.durability ?? maxDur) + Math.round(maxDur * 0.35));
    return {
      result: { ...left, durability: nextDur },
      xpCost: 1,
    };
  }

  return null;
}

export function disenchantGrindstone(item: ItemStack | null): { result: ItemStack; xpGrant: number } | null {
  if (!item || !item.enchants || Object.keys(item.enchants).length === 0) return null;
  const levels = Object.values(item.enchants).reduce((a, b) => a + (b ?? 0), 0);
  const clean: ItemStack = { id: item.id, count: item.count, durability: item.durability };
  return { result: clean, xpGrant: Math.max(4, levels * 5) };
}

export function upgradeSmithingItem(gear: ItemStack | null, ingot: ItemStack | null): ItemStack | null {
  if (!gear || !ingot || ingot.id !== 'netherite_ingot') return null;
  if (!gear.id.startsWith('diamond_')) return null;
  const targetId = gear.id.replace('diamond_', 'netherite_');
  const def = getItemDef(targetId);
  if (!def) return null;
  return {
    ...gear,
    id: targetId,
    durability: def.maxDurability ?? gear.durability,
  };
}

// --- POTIONS & BREWING ---

export interface PotionSpec {
  id: PotionType;
  name: string;
  color: string;
  effect?: StatusEffectType;
  duration: number;
  instantHeal?: number;
}

export const POTION_SPECS: Record<PotionType, PotionSpec> = {
  water: { id: 'water', name: 'Water Bottle', color: '#38bdf8', duration: 0 },
  awkward: { id: 'awkward', name: 'Awkward Potion', color: '#60a5fa', duration: 0 },
  healing: { id: 'healing', name: 'Potion of Healing', color: '#ef4444', duration: 0, instantHeal: 8 },
  strength: { id: 'strength', name: 'Potion of Strength', color: '#b91c1c', effect: 'strength', duration: 60 },
  speed: { id: 'speed', name: 'Potion of Swiftness', color: '#38bdf8', effect: 'speed', duration: 60 },
  fire_resistance: { id: 'fire_resistance', name: 'Potion of Fire Resistance', color: '#f97316', effect: 'fire_resistance', duration: 90 },
  night_vision: { id: 'night_vision', name: 'Potion of Night Vision', color: '#3b82f6', effect: 'night_vision', duration: 90 },
  water_breathing: { id: 'water_breathing', name: 'Potion of Water Breathing', color: '#06b6d4', effect: 'water_breathing', duration: 90 },
  regeneration: { id: 'regeneration', name: 'Potion of Regeneration', color: '#ec4899', effect: 'regeneration', duration: 45 },
  invisibility: { id: 'invisibility', name: 'Potion of Invisibility', color: '#cbd5e1', effect: 'invisibility', duration: 60 },
};

export function getBrewResult(current: PotionType | undefined, ingredientId: string): PotionType | null {
  const base = current ?? 'water';
  if (base === 'water' && ingredientId === 'nether_wart') return 'awkward';
  if (base === 'awkward') {
    if (ingredientId === 'melon_slice' || ingredientId === 'golden_apple') return 'healing';
    if (ingredientId === 'blaze_powder') return 'strength';
    if (ingredientId === 'sugar_cane') return 'speed';
    if (ingredientId === 'magma_cream') return 'fire_resistance';
    if (ingredientId === 'carrot') return 'night_vision';
    if (ingredientId === 'pufferfish') return 'water_breathing';
    if (ingredientId === 'ghast_tear') return 'regeneration';
    if (ingredientId === 'chorus_fruit') return 'invisibility';
  }
  return null;
}

// --- VILLAGER TRADING & PIGLIN BARTERING ---

export interface VillagerTrade {
  id: string;
  cost: { id: string; count: number };
  reward: ItemStack;
}

export const VILLAGER_TRADES: Record<VillagerProfession, VillagerTrade[]> = {
  farmer: [
    { id: 'f_wheat', cost: { id: 'wheat', count: 10 }, reward: { id: 'emerald', count: 1 } },
    { id: 'f_carrot', cost: { id: 'carrot', count: 10 }, reward: { id: 'emerald', count: 1 } },
    { id: 'f_bread', cost: { id: 'emerald', count: 1 }, reward: { id: 'bread', count: 6 } },
    { id: 'f_pie', cost: { id: 'emerald', count: 2 }, reward: { id: 'pumpkin_pie', count: 4 } },
    { id: 'f_gapple', cost: { id: 'emerald', count: 6 }, reward: { id: 'golden_apple', count: 1 } },
  ],
  blacksmith: [
    { id: 'b_coal', cost: { id: 'coal', count: 12 }, reward: { id: 'emerald', count: 1 } },
    { id: 'b_iron', cost: { id: 'iron_ingot', count: 4 }, reward: { id: 'emerald', count: 1 } },
    { id: 'b_pick', cost: { id: 'emerald', count: 4 }, reward: { id: 'iron_pickaxe', count: 1, durability: 251 } },
    { id: 'b_dpick', cost: { id: 'emerald', count: 12 }, reward: { id: 'diamond_pickaxe', count: 1, durability: 1562, enchants: { efficiency: 2 } } },
    { id: 'b_chest', cost: { id: 'emerald', count: 14 }, reward: { id: 'diamond_chestplate', count: 1, durability: 560, enchants: { protection: 2 } } },
  ],
  librarian: [
    { id: 'l_book', cost: { id: 'book', count: 4 }, reward: { id: 'emerald', count: 1 } },
    { id: 'l_sharp', cost: { id: 'emerald', count: 8 }, reward: { id: 'enchanted_book', count: 1, enchants: { sharpness: 3 } } },
    { id: 'l_eff', cost: { id: 'emerald', count: 8 }, reward: { id: 'enchanted_book', count: 1, enchants: { efficiency: 3 } } },
    { id: 'l_fort', cost: { id: 'emerald', count: 10 }, reward: { id: 'enchanted_book', count: 1, enchants: { fortune: 2 } } },
    { id: 'l_lantern', cost: { id: 'emerald', count: 1 }, reward: { id: 'lantern', count: 2 } },
  ],
  cleric: [
    { id: 'c_rotten', cost: { id: 'rotten_flesh', count: 16 }, reward: { id: 'emerald', count: 1 } },
    { id: 'c_redstone', cost: { id: 'emerald', count: 1 }, reward: { id: 'redstone', count: 4 } },
    { id: 'c_lapis', cost: { id: 'emerald', count: 1 }, reward: { id: 'lapis_lazuli', count: 3 } },
    { id: 'c_glow', cost: { id: 'emerald', count: 2 }, reward: { id: 'glowstone', count: 1 } },
    { id: 'c_pearl', cost: { id: 'emerald', count: 5 }, reward: { id: 'ender_pearl', count: 1 } },
  ],
  fletcher: [
    { id: 'fl_stick', cost: { id: 'stick', count: 24 }, reward: { id: 'emerald', count: 1 } },
    { id: 'fl_arrows', cost: { id: 'emerald', count: 1 }, reward: { id: 'arrow', count: 16 } },
    { id: 'fl_bow', cost: { id: 'emerald', count: 3 }, reward: { id: 'bow', count: 1, durability: 384 } },
    { id: 'fl_crossbow', cost: { id: 'emerald', count: 5 }, reward: { id: 'crossbow', count: 1, durability: 465 } },
  ],
};

export const PIGLIN_BARTER_DROPS: ItemStack[] = [
  { id: 'ender_pearl', count: 2 },
  { id: 'obsidian', count: 2 },
  { id: 'potion', count: 1, potion: 'fire_resistance' },
  { id: 'nether_quartz', count: 6 },
  { id: 'soul_sand', count: 6 },
  { id: 'nether_bricks', count: 8 },
  { id: 'iron_ingot', count: 4 },
  { id: 'arrow', count: 12 },
  { id: 'string', count: 6 },
];
