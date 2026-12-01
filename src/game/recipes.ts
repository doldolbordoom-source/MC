import { ItemStack } from './types';

export interface CraftingRecipe {
  id: string;
  name: string;
  category: 'tools' | 'weapons' | 'armor' | 'blocks' | 'basics';
  requiresTable: boolean;
  pattern?: string[];
  key?: Record<string, string | string[]>;
  shapeless?: { id: string | string[]; count: number }[];
  result: ItemStack;
}

export const CRAFTING_RECIPES: CraftingRecipe[] = [
  {
    id: 'planks_oak',
    name: 'Wooden Planks',
    category: 'basics',
    requiresTable: false,
    shapeless: [
      {
        id: [
          'oak_wood',
          'birch_wood',
          'spruce_wood',
          'jungle_wood',
          'acacia_wood',
          'dark_oak_wood',
          'crimson_stem',
          'warped_stem',
        ],
        count: 1,
      },
    ],
    result: { id: 'planks', count: 4 },
  },
  {
    id: 'bone_meal',
    name: 'Bone Meal',
    category: 'basics',
    requiresTable: false,
    shapeless: [{ id: 'bone', count: 1 }],
    result: { id: 'bone_meal', count: 3 },
  },
  {
    id: 'sticks',
    name: 'Sticks',
    category: 'basics',
    requiresTable: false,
    pattern: ['P', 'P'],
    key: { P: 'planks' },
    result: { id: 'stick', count: 4 },
  },
  {
    id: 'crafting_table',
    name: 'Crafting Table',
    category: 'basics',
    requiresTable: false,
    pattern: ['PP', 'PP'],
    key: { P: 'planks' },
    result: { id: 'crafting_table', count: 1 },
  },
  {
    id: 'torch',
    name: 'Torches',
    category: 'basics',
    requiresTable: false,
    pattern: ['C', 'S'],
    key: { C: 'coal', S: 'stick' },
    result: { id: 'torch', count: 4 },
  },
  {
    id: 'flint_and_steel',
    name: 'Flint and Steel',
    category: 'tools',
    requiresTable: false,
    shapeless: [
      { id: 'iron_ingot', count: 1 },
      { id: 'flint', count: 1 },
    ],
    result: { id: 'flint_and_steel', count: 1, durability: 64 },
  },
  {
    id: 'blaze_powder',
    name: 'Blaze Powder',
    category: 'basics',
    requiresTable: false,
    shapeless: [{ id: 'blaze_rod', count: 1 }],
    result: { id: 'blaze_powder', count: 2 },
  },
  {
    id: 'ender_eye',
    name: 'Eye of Ender',
    category: 'basics',
    requiresTable: false,
    shapeless: [
      { id: 'ender_pearl', count: 1 },
      { id: 'blaze_powder', count: 1 },
    ],
    result: { id: 'ender_eye', count: 1 },
  },
  {
    id: 'gold_ingot_from_nuggets',
    name: 'Gold Ingot (Nuggets)',
    category: 'basics',
    requiresTable: true,
    pattern: ['NNN', 'NNN', 'NNN'],
    key: { N: 'gold_nugget' },
    result: { id: 'gold_ingot', count: 1 },
  },
  {
    id: 'netherite_ingot',
    name: 'Netherite Ingot',
    category: 'basics',
    requiresTable: true,
    shapeless: [
      { id: 'netherite_scrap', count: 4 },
      { id: 'gold_ingot', count: 4 },
    ],
    result: { id: 'netherite_ingot', count: 1 },
  },
  {
    id: 'furnace',
    name: 'Furnace',
    category: 'basics',
    requiresTable: true,
    pattern: ['CCC', 'C C', 'CCC'],
    key: { C: ['cobblestone', 'deepslate'] },
    result: { id: 'furnace', count: 1 },
  },
  {
    id: 'chest',
    name: 'Chest',
    category: 'basics',
    requiresTable: true,
    pattern: ['PPP', 'P P', 'PPP'],
    key: { P: 'planks' },
    result: { id: 'chest', count: 1 },
  },
  // Saplings (craftable from leaves + stick, or dropped from leaves)
  {
    id: 'oak_sapling_craft',
    name: 'Oak Sapling',
    category: 'basics',
    requiresTable: false,
    shapeless: [{ id: 'leaves', count: 2 }, { id: 'stick', count: 1 }],
    result: { id: 'oak_sapling', count: 1 },
  },
  {
    id: 'birch_sapling_craft',
    name: 'Birch Sapling',
    category: 'basics',
    requiresTable: false,
    shapeless: [{ id: 'birch_leaves', count: 2 }, { id: 'stick', count: 1 }],
    result: { id: 'birch_sapling', count: 1 },
  },
  {
    id: 'spruce_sapling_craft',
    name: 'Spruce Sapling',
    category: 'basics',
    requiresTable: false,
    shapeless: [{ id: 'spruce_leaves', count: 2 }, { id: 'stick', count: 1 }],
    result: { id: 'spruce_sapling', count: 1 },
  },
  {
    id: 'jungle_sapling_craft',
    name: 'Jungle Sapling',
    category: 'basics',
    requiresTable: false,
    shapeless: [{ id: 'jungle_leaves', count: 2 }, { id: 'stick', count: 1 }],
    result: { id: 'jungle_sapling', count: 1 },
  },
  {
    id: 'acacia_sapling_craft',
    name: 'Acacia Sapling',
    category: 'basics',
    requiresTable: false,
    shapeless: [{ id: 'acacia_leaves', count: 2 }, { id: 'stick', count: 1 }],
    result: { id: 'acacia_sapling', count: 1 },
  },
  {
    id: 'dark_oak_sapling_craft',
    name: 'Dark Oak Sapling',
    category: 'basics',
    requiresTable: false,
    shapeless: [{ id: 'dark_oak_leaves', count: 2 }, { id: 'stick', count: 1 }],
    result: { id: 'dark_oak_sapling', count: 1 },
  },
  // Building blocks & Architecture
  {
    id: 'oak_stairs',
    name: 'Oak Stairs',
    category: 'blocks',
    requiresTable: true,
    pattern: ['P  ', 'PP ', 'PPP'],
    key: { P: 'planks' },
    result: { id: 'oak_stairs', count: 4 },
  },
  {
    id: 'cobblestone_stairs',
    name: 'Cobblestone Stairs',
    category: 'blocks',
    requiresTable: true,
    pattern: ['C  ', 'CC ', 'CCC'],
    key: { C: 'cobblestone' },
    result: { id: 'cobblestone_stairs', count: 4 },
  },
  {
    id: 'stone_brick_stairs',
    name: 'Stone Brick Stairs',
    category: 'blocks',
    requiresTable: true,
    pattern: ['B  ', 'BB ', 'BBB'],
    key: { B: 'stone_bricks' },
    result: { id: 'stone_brick_stairs', count: 4 },
  },
  {
    id: 'oak_slab',
    name: 'Oak Slab',
    category: 'blocks',
    requiresTable: true,
    pattern: ['PPP'],
    key: { P: 'planks' },
    result: { id: 'oak_slab', count: 6 },
  },
  {
    id: 'cobblestone_slab',
    name: 'Cobblestone Slab',
    category: 'blocks',
    requiresTable: true,
    pattern: ['CCC'],
    key: { C: 'cobblestone' },
    result: { id: 'cobblestone_slab', count: 6 },
  },
  {
    id: 'stone_brick_slab',
    name: 'Stone Brick Slab',
    category: 'blocks',
    requiresTable: true,
    pattern: ['BBB'],
    key: { B: 'stone_bricks' },
    result: { id: 'stone_brick_slab', count: 6 },
  },
  {
    id: 'oak_door',
    name: 'Oak Door',
    category: 'blocks',
    requiresTable: true,
    pattern: ['PP', 'PP', 'PP'],
    key: { P: 'planks' },
    result: { id: 'oak_door', count: 3 },
  },
  {
    id: 'oak_fence',
    name: 'Oak Fence',
    category: 'blocks',
    requiresTable: true,
    pattern: ['PSP', 'PSP'],
    key: { P: 'planks', S: 'stick' },
    result: { id: 'oak_fence', count: 3 },
  },
  {
    id: 'nether_brick_fence',
    name: 'Nether Brick Fence',
    category: 'blocks',
    requiresTable: true,
    pattern: ['NNN', 'NNN'],
    key: { N: 'nether_bricks' },
    result: { id: 'nether_brick_fence', count: 6 },
  },
  {
    id: 'rail_craft',
    name: 'Rail',
    category: 'blocks',
    requiresTable: true,
    pattern: ['I I', 'ISI', 'I I'],
    key: { I: 'iron_ingot', S: 'stick' },
    result: { id: 'rail', count: 8 },
  },
  {
    id: 'bricks_block',
    name: 'Bricks',
    category: 'blocks',
    requiresTable: false,
    pattern: ['BB', 'BB'],
    key: { B: 'brick' },
    result: { id: 'bricks', count: 1 },
  },
  {
    id: 'sandstone_block',
    name: 'Sandstone',
    category: 'blocks',
    requiresTable: false,
    pattern: ['SS', 'SS'],
    key: { S: 'sand' },
    result: { id: 'sandstone', count: 1 },
  },
  {
    id: 'stone_bricks',
    name: 'Stone Bricks',
    category: 'blocks',
    requiresTable: false,
    pattern: ['SS', 'SS'],
    key: { S: 'stone' },
    result: { id: 'stone_bricks', count: 4 },
  },
  {
    id: 'glowstone_block',
    name: 'Glowstone',
    category: 'blocks',
    requiresTable: false,
    pattern: ['GG', 'GG'],
    key: { G: 'glowstone_dust' },
    result: { id: 'glowstone', count: 1 },
  },
  {
    id: 'end_stone_bricks',
    name: 'End Stone Bricks',
    category: 'blocks',
    requiresTable: false,
    pattern: ['EE', 'EE'],
    key: { E: 'end_stone' },
    result: { id: 'end_stone_bricks', count: 4 },
  },
  {
    id: 'mossy_cobble',
    name: 'Mossy Cobblestone',
    category: 'blocks',
    requiresTable: false,
    shapeless: [
      { id: 'cobblestone', count: 1 },
      { id: ['leaves', 'tall_grass', 'vines'], count: 1 },
    ],
    result: { id: 'mossy_cobblestone', count: 1 },
  },
];

const TOOL_MATS: { key: string; mat: string | string[]; label: string }[] = [
  { key: 'wood', mat: 'planks', label: 'Wooden' },
  { key: 'stone', mat: ['cobblestone', 'deepslate'], label: 'Stone' },
  { key: 'iron', mat: 'iron_ingot', label: 'Iron' },
  { key: 'gold', mat: 'gold_ingot', label: 'Golden' },
  { key: 'diamond', mat: 'diamond', label: 'Diamond' },
];

for (const m of TOOL_MATS) {
  CRAFTING_RECIPES.push(
    {
      id: `${m.key}_pickaxe`,
      name: `${m.label} Pickaxe`,
      category: 'tools',
      requiresTable: true,
      pattern: ['MMM', ' S ', ' S '],
      key: { M: m.mat, S: 'stick' },
      result: { id: `${m.key}_pickaxe`, count: 1 },
    },
    {
      id: `${m.key}_axe`,
      name: `${m.label} Axe`,
      category: 'tools',
      requiresTable: true,
      pattern: ['MM', 'MS', ' S'],
      key: { M: m.mat, S: 'stick' },
      result: { id: `${m.key}_axe`, count: 1 },
    },
    {
      id: `${m.key}_shovel`,
      name: `${m.label} Shovel`,
      category: 'tools',
      requiresTable: true,
      pattern: ['M', 'S', 'S'],
      key: { M: m.mat, S: 'stick' },
      result: { id: `${m.key}_shovel`, count: 1 },
    },
    {
      id: `${m.key}_sword`,
      name: `${m.label} Sword`,
      category: 'weapons',
      requiresTable: true,
      pattern: ['M', 'M', 'S'],
      key: { M: m.mat, S: 'stick' },
      result: { id: `${m.key}_sword`, count: 1 },
    }
  );
}

// Netherite Smithing Upgrades (Diamond Gear + Netherite Ingot)
for (const kind of ['pickaxe', 'axe', 'shovel', 'sword'] as const) {
  CRAFTING_RECIPES.push({
    id: `netherite_${kind}`,
    name: `Netherite ${kind[0].toUpperCase() + kind.slice(1)}`,
    category: kind === 'sword' ? 'weapons' : 'tools',
    requiresTable: false,
    shapeless: [
      { id: `diamond_${kind}`, count: 1 },
      { id: 'netherite_ingot', count: 1 },
    ],
    result: { id: `netherite_${kind}`, count: 1 },
  });
}

const ARMOR_MATS: { key: string; mat: string; label: string }[] = [
  { key: 'leather', mat: 'leather', label: 'Leather' },
  { key: 'iron', mat: 'iron_ingot', label: 'Iron' },
  { key: 'gold', mat: 'gold_ingot', label: 'Golden' },
  { key: 'diamond', mat: 'diamond', label: 'Diamond' },
];

for (const m of ARMOR_MATS) {
  CRAFTING_RECIPES.push(
    {
      id: `${m.key}_helmet`,
      name: `${m.label} Helmet`,
      category: 'armor',
      requiresTable: true,
      pattern: ['MMM', 'M M'],
      key: { M: m.mat },
      result: { id: `${m.key}_helmet`, count: 1 },
    },
    {
      id: `${m.key}_chestplate`,
      name: `${m.label} Chestplate`,
      category: 'armor',
      requiresTable: true,
      pattern: ['M M', 'MMM', 'MMM'],
      key: { M: m.mat },
      result: { id: `${m.key}_chestplate`, count: 1 },
    },
    {
      id: `${m.key}_leggings`,
      name: `${m.label} Leggings`,
      category: 'armor',
      requiresTable: true,
      pattern: ['MMM', 'M M', 'M M'],
      key: { M: m.mat },
      result: { id: `${m.key}_leggings`, count: 1 },
    },
    {
      id: `${m.key}_boots`,
      name: `${m.label} Boots`,
      category: 'armor',
      requiresTable: true,
      pattern: ['M M', 'M M'],
      key: { M: m.mat },
      result: { id: `${m.key}_boots`, count: 1 },
    }
  );
}

for (const part of ['helmet', 'chestplate', 'leggings', 'boots'] as const) {
  CRAFTING_RECIPES.push({
    id: `netherite_${part}`,
    name: `Netherite ${part[0].toUpperCase() + part.slice(1)}`,
    category: 'armor',
    requiresTable: false,
    shapeless: [
      { id: `diamond_${part}`, count: 1 },
      { id: 'netherite_ingot', count: 1 },
    ],
    result: { id: `netherite_${part}`, count: 1 },
  });
}

function matchesItem(actualId: string | undefined, expected: string | string[]): boolean {
  if (!actualId) return false;
  if (Array.isArray(expected)) return expected.includes(actualId);
  return actualId === expected;
}

export function matchCraftingRecipe(
  grid: (ItemStack | null)[],
  gridSize: 2 | 3
): CraftingRecipe | null {
  for (const recipe of CRAFTING_RECIPES) {
    if (recipe.requiresTable && gridSize < 3) continue;

    if (recipe.shapeless) {
      const items = grid.filter((s): s is ItemStack => s !== null && s.count > 0);
      const reqs = [...recipe.shapeless];
      if (items.length !== reqs.reduce((a, b) => a + b.count, 0)) continue;
      const used = new Array(items.length).fill(false);
      let ok = true;
      for (const req of reqs) {
        let needed = req.count;
        for (let i = 0; i < items.length && needed > 0; i++) {
          if (!used[i] && matchesItem(items[i].id, req.id)) {
            used[i] = true;
            needed--;
          }
        }
        if (needed > 0) {
          ok = false;
          break;
        }
      }
      if (ok) return recipe;
      continue;
    }

    if (recipe.pattern && recipe.key) {
      const pHeight = recipe.pattern.length;
      const pWidth = Math.max(...recipe.pattern.map((r) => r.length));
      if (pHeight > gridSize || pWidth > gridSize) continue;

      const tryMatch = (flipX: boolean): boolean => {
        for (let oy = 0; oy <= gridSize - pHeight; oy++) {
          for (let ox = 0; ox <= gridSize - pWidth; ox++) {
            let match = true;
            for (let gy = 0; gy < gridSize && match; gy++) {
              for (let gx = 0; gx < gridSize && match; gx++) {
                const slot = grid[gy * gridSize + gx];
                const px = gx - ox;
                const py = gy - oy;
                if (px >= 0 && px < pWidth && py >= 0 && py < pHeight) {
                  const row = recipe.pattern![py];
                  const sampleX = flipX ? pWidth - 1 - px : px;
                  const ch = sampleX < row.length ? row[sampleX] : ' ';
                  if (ch === ' ') {
                    if (slot && slot.count > 0) match = false;
                  } else {
                    const expected = recipe.key![ch];
                    if (!expected || !slot || !matchesItem(slot.id, expected)) {
                      match = false;
                    }
                  }
                } else {
                  if (slot && slot.count > 0) match = false;
                }
              }
            }
            if (match) return true;
          }
        }
        return false;
      };

      if (tryMatch(false) || tryMatch(true)) {
        return recipe;
      }
    }
  }
  return null;
}

export const SMELTING_RECIPES: Record<string, { outputId: string; count: number; cookTime: number }> = {
  raw_copper: { outputId: 'copper_ingot', count: 1, cookTime: 3.5 },
  raw_iron: { outputId: 'iron_ingot', count: 1, cookTime: 4 },
  raw_gold: { outputId: 'gold_ingot', count: 1, cookTime: 4 },
  ancient_debris: { outputId: 'netherite_scrap', count: 1, cookTime: 5 },
  sand: { outputId: 'glass', count: 1, cookTime: 3 },
  clay_ball: { outputId: 'brick', count: 1, cookTime: 3 },
  cobblestone: { outputId: 'stone', count: 1, cookTime: 3.5 },
  oak_wood: { outputId: 'coal', count: 1, cookTime: 3 },
  birch_wood: { outputId: 'coal', count: 1, cookTime: 3 },
  spruce_wood: { outputId: 'coal', count: 1, cookTime: 3 },
  jungle_wood: { outputId: 'coal', count: 1, cookTime: 3 },
  acacia_wood: { outputId: 'coal', count: 1, cookTime: 3 },
  dark_oak_wood: { outputId: 'coal', count: 1, cookTime: 3 },
  raw_beef: { outputId: 'cooked_beef', count: 1, cookTime: 3 },
  raw_porkchop: { outputId: 'cooked_porkchop', count: 1, cookTime: 3 },
  raw_chicken: { outputId: 'cooked_chicken', count: 1, cookTime: 3 },
};

export function getSmeltResult(inputId: string) {
  return SMELTING_RECIPES[inputId] ?? null;
}

export function getRecipeRequirements(
  recipe: CraftingRecipe
): { id: string; ids: string[]; count: number }[] {
  if (recipe.shapeless) {
    return recipe.shapeless.map((s) => {
      const ids = Array.isArray(s.id) ? s.id : [s.id];
      return { id: ids[0], ids, count: s.count };
    });
  }
  const counts = new Map<string, { id: string; ids: string[]; count: number }>();
  if (recipe.pattern && recipe.key) {
    for (const row of recipe.pattern) {
      for (const ch of row) {
        if (ch === ' ') continue;
        const val: string | string[] | undefined = recipe.key[ch];
        if (!val) continue;
        const ids = Array.isArray(val) ? val : [val];
        const mapKey = ids.join('|');
        const existing = counts.get(mapKey);
        if (existing) {
          existing.count += 1;
        } else {
          counts.set(mapKey, { id: ids[0], ids, count: 1 });
        }
      }
    }
  }
  return Array.from(counts.values());
}
