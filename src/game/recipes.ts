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
          'cherry_wood',
          'stripped_oak_wood',
          'stripped_birch_wood',
          'stripped_spruce_wood',
          'stripped_cherry_wood',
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
  {
    id: 'cherry_sapling_craft',
    name: 'Cherry Sapling',
    category: 'basics',
    requiresTable: false,
    shapeless: [{ id: 'cherry_leaves', count: 2 }, { id: 'stick', count: 1 }],
    result: { id: 'cherry_sapling', count: 1 },
  },
  // Ranged Weapons, Gear & Utility
  {
    id: 'bow',
    name: 'Bow',
    category: 'weapons',
    requiresTable: true,
    pattern: [' ST', 'S T', ' ST'],
    key: { S: 'stick', T: 'string' },
    result: { id: 'bow', count: 1, durability: 384 },
  },
  {
    id: 'crossbow',
    name: 'Crossbow',
    category: 'weapons',
    requiresTable: true,
    pattern: ['SIS', 'TRT', ' S '],
    key: { S: 'stick', I: 'iron_ingot', T: 'string', R: 'redstone' },
    result: { id: 'crossbow', count: 1, durability: 465 },
  },
  {
    id: 'arrow',
    name: 'Arrows',
    category: 'weapons',
    requiresTable: true,
    pattern: ['F', 'S', 'E'],
    key: { F: 'flint', S: 'stick', E: 'feather' },
    result: { id: 'arrow', count: 4 },
  },
  {
    id: 'shield',
    name: 'Shield',
    category: 'armor',
    requiresTable: true,
    pattern: ['PIP', 'PPP', ' P '],
    key: { P: 'planks', I: 'iron_ingot' },
    result: { id: 'shield', count: 1, durability: 336 },
  },
  {
    id: 'trident_craft',
    name: 'Trident',
    category: 'weapons',
    requiresTable: true,
    pattern: ['PPP', ' D ', ' N '],
    key: { P: 'prismarine_shard', D: 'diamond', N: 'nautilus_shell' },
    result: { id: 'trident', count: 1, durability: 250 },
  },
  {
    id: 'shears',
    name: 'Shears',
    category: 'tools',
    requiresTable: false,
    pattern: [' I', 'I '],
    key: { I: 'iron_ingot' },
    result: { id: 'shears', count: 1, durability: 238 },
  },
  {
    id: 'fishing_rod',
    name: 'Fishing Rod',
    category: 'tools',
    requiresTable: true,
    pattern: ['  S', ' ST', 'S T'],
    key: { S: 'stick', T: 'string' },
    result: { id: 'fishing_rod', count: 1, durability: 64 },
  },
  {
    id: 'book',
    name: 'Book',
    category: 'basics',
    requiresTable: true,
    shapeless: [{ id: 'sugar_cane', count: 3 }, { id: 'leather', count: 1 }],
    result: { id: 'book', count: 1 },
  },
  {
    id: 'glass_bottle',
    name: 'Glass Bottle',
    category: 'basics',
    requiresTable: true,
    pattern: ['G G', ' G '],
    key: { G: 'glass' },
    result: { id: 'glass_bottle', count: 3 },
  },
  {
    id: 'water_bottle_craft',
    name: 'Water Bottle',
    category: 'basics',
    requiresTable: false,
    shapeless: [{ id: 'glass_bottle', count: 1 }, { id: 'water_bucket', count: 1 }],
    result: { id: 'potion', count: 1, potion: 'water' },
  },
  // Food & Farming
  {
    id: 'bread',
    name: 'Bread',
    category: 'basics',
    requiresTable: true,
    pattern: ['WWW'],
    key: { W: 'wheat' },
    result: { id: 'bread', count: 1 },
  },
  {
    id: 'golden_apple',
    name: 'Golden Apple',
    category: 'basics',
    requiresTable: true,
    pattern: ['GGG', 'GAG', 'GGG'],
    key: { G: 'gold_ingot', A: 'apple' },
    result: { id: 'golden_apple', count: 1 },
  },
  {
    id: 'pumpkin_seeds_craft',
    name: 'Pumpkin Seeds',
    category: 'basics',
    requiresTable: false,
    shapeless: [{ id: 'pumpkin', count: 1 }],
    result: { id: 'pumpkin_seeds', count: 4 },
  },
  {
    id: 'melon_seeds_craft',
    name: 'Melon Seeds',
    category: 'basics',
    requiresTable: false,
    shapeless: [{ id: 'melon_slice', count: 1 }],
    result: { id: 'melon_seeds', count: 1 },
  },
  {
    id: 'pumpkin_pie',
    name: 'Pumpkin Pie',
    category: 'basics',
    requiresTable: false,
    shapeless: [{ id: 'pumpkin', count: 1 }, { id: 'sugar_cane', count: 1 }, { id: 'wheat', count: 1 }],
    result: { id: 'pumpkin_pie', count: 1 },
  },
  {
    id: 'cake',
    name: 'Cake',
    category: 'basics',
    requiresTable: true,
    pattern: ['SSS', 'WWW', 'AAA'],
    key: { S: 'sugar_cane', W: 'wheat', A: 'apple' },
    result: { id: 'cake', count: 1 },
  },
  // Dyes & Colored Blocks
  { id: 'red_dye', name: 'Red Dye', category: 'basics', requiresTable: false, shapeless: [{ id: 'flower_red', count: 1 }], result: { id: 'red_dye', count: 1 } },
  { id: 'yellow_dye', name: 'Yellow Dye', category: 'basics', requiresTable: false, shapeless: [{ id: 'flower_yellow', count: 1 }], result: { id: 'yellow_dye', count: 1 } },
  { id: 'blue_dye', name: 'Blue Dye', category: 'basics', requiresTable: false, shapeless: [{ id: 'lapis_lazuli', count: 1 }], result: { id: 'blue_dye', count: 1 } },
  { id: 'green_dye', name: 'Green Dye', category: 'basics', requiresTable: false, shapeless: [{ id: 'cactus', count: 1 }], result: { id: 'green_dye', count: 1 } },
  { id: 'white_dye', name: 'White Dye', category: 'basics', requiresTable: false, shapeless: [{ id: 'bone_meal', count: 1 }], result: { id: 'white_dye', count: 1 } },
  { id: 'black_dye', name: 'Black Dye', category: 'basics', requiresTable: false, shapeless: [{ id: 'coal', count: 1 }], result: { id: 'black_dye', count: 1 } },
  { id: 'red_wool', name: 'Red Wool', category: 'blocks', requiresTable: false, shapeless: [{ id: 'wool', count: 1 }, { id: 'red_dye', count: 1 }], result: { id: 'red_wool', count: 1 } },
  { id: 'blue_wool', name: 'Blue Wool', category: 'blocks', requiresTable: false, shapeless: [{ id: 'wool', count: 1 }, { id: 'blue_dye', count: 1 }], result: { id: 'blue_wool', count: 1 } },
  { id: 'yellow_wool', name: 'Yellow Wool', category: 'blocks', requiresTable: false, shapeless: [{ id: 'wool', count: 1 }, { id: 'yellow_dye', count: 1 }], result: { id: 'yellow_wool', count: 1 } },
  { id: 'green_wool', name: 'Green Wool', category: 'blocks', requiresTable: false, shapeless: [{ id: 'wool', count: 1 }, { id: 'green_dye', count: 1 }], result: { id: 'green_wool', count: 1 } },
  { id: 'white_concrete', name: 'White Concrete', category: 'blocks', requiresTable: false, shapeless: [{ id: 'sand', count: 1 }, { id: 'gravel', count: 1 }, { id: 'white_dye', count: 1 }], result: { id: 'white_concrete', count: 4 } },
  { id: 'red_concrete', name: 'Red Concrete', category: 'blocks', requiresTable: false, shapeless: [{ id: 'sand', count: 1 }, { id: 'gravel', count: 1 }, { id: 'red_dye', count: 1 }], result: { id: 'red_concrete', count: 4 } },
  { id: 'blue_concrete', name: 'Blue Concrete', category: 'blocks', requiresTable: false, shapeless: [{ id: 'sand', count: 1 }, { id: 'gravel', count: 1 }, { id: 'blue_dye', count: 1 }], result: { id: 'blue_concrete', count: 4 } },
  { id: 'yellow_concrete', name: 'Yellow Concrete', category: 'blocks', requiresTable: false, shapeless: [{ id: 'sand', count: 1 }, { id: 'gravel', count: 1 }, { id: 'yellow_dye', count: 1 }], result: { id: 'yellow_concrete', count: 4 } },
  { id: 'green_concrete', name: 'Green Concrete', category: 'blocks', requiresTable: false, shapeless: [{ id: 'sand', count: 1 }, { id: 'gravel', count: 1 }, { id: 'green_dye', count: 1 }], result: { id: 'green_concrete', count: 4 } },
  { id: 'black_concrete', name: 'Black Concrete', category: 'blocks', requiresTable: false, shapeless: [{ id: 'sand', count: 1 }, { id: 'gravel', count: 1 }, { id: 'black_dye', count: 1 }], result: { id: 'black_concrete', count: 4 } },
  // Building, Special & Stations
  { id: 'oak_trapdoor', name: 'Oak Trapdoor', category: 'blocks', requiresTable: true, pattern: ['PPP', 'PPP'], key: { P: 'planks' }, result: { id: 'oak_trapdoor', count: 2 } },
  { id: 'lantern', name: 'Lantern', category: 'blocks', requiresTable: true, pattern: ['III', 'ITI', 'III'], key: { I: 'iron_ingot', T: 'torch' }, result: { id: 'lantern', count: 2 } },
  { id: 'gold_block', name: 'Block of Gold', category: 'blocks', requiresTable: true, pattern: ['GGG', 'GGG', 'GGG'], key: { G: 'gold_ingot' }, result: { id: 'gold_block', count: 1 } },
  { id: 'tnt', name: 'TNT', category: 'blocks', requiresTable: true, pattern: ['GSG', 'SGS', 'GSG'], key: { G: 'gunpowder', S: 'sand' }, result: { id: 'tnt', count: 1 } },
  { id: 'beacon', name: 'Beacon', category: 'blocks', requiresTable: true, pattern: ['GGG', 'GNG', 'OOO'], key: { G: 'glass', N: 'nether_star', O: 'obsidian' }, result: { id: 'beacon', count: 1 } },
  { id: 'blast_furnace', name: 'Blast Furnace', category: 'basics', requiresTable: true, pattern: ['III', 'IFI', 'SSS'], key: { I: 'iron_ingot', F: 'furnace', S: 'stone' }, result: { id: 'blast_furnace', count: 1 } },
  { id: 'smoker', name: 'Smoker', category: 'basics', requiresTable: true, pattern: [' W ', 'WFW', ' W '], key: { W: ['oak_wood', 'birch_wood', 'spruce_wood', 'cherry_wood'], F: 'furnace' }, result: { id: 'smoker', count: 1 } },
  { id: 'anvil', name: 'Anvil', category: 'basics', requiresTable: true, pattern: ['III', ' I ', 'III'], key: { I: 'iron_ingot' }, result: { id: 'anvil', count: 1 } },
  { id: 'enchanting_table', name: 'Enchanting Table', category: 'basics', requiresTable: true, pattern: [' B ', 'DOD', 'OOO'], key: { B: 'book', D: 'diamond', O: 'obsidian' }, result: { id: 'enchanting_table', count: 1 } },
  { id: 'brewing_stand', name: 'Brewing Stand', category: 'basics', requiresTable: true, pattern: [' B ', 'CCC'], key: { B: 'blaze_rod', C: 'cobblestone' }, result: { id: 'brewing_stand', count: 1 } },
  { id: 'grindstone', name: 'Grindstone', category: 'basics', requiresTable: true, pattern: ['SCS', 'P P'], key: { S: 'stick', C: 'cobblestone', P: 'planks' }, result: { id: 'grindstone', count: 1 } },
  { id: 'smithing_table', name: 'Smithing Table', category: 'basics', requiresTable: true, pattern: ['II', 'PP', 'PP'], key: { I: 'iron_ingot', P: 'planks' }, result: { id: 'smithing_table', count: 1 } },
  { id: 'loom', name: 'Loom', category: 'basics', requiresTable: true, pattern: ['TT', 'PP'], key: { T: 'string', P: 'planks' }, result: { id: 'loom', count: 1 } },
  { id: 'stonecutter', name: 'Stonecutter', category: 'basics', requiresTable: true, pattern: [' I ', 'SSS'], key: { I: 'iron_ingot', S: 'stone' }, result: { id: 'stonecutter', count: 1 } },
  // Redstone Components
  { id: 'redstone_torch', name: 'Redstone Torch', category: 'blocks', requiresTable: false, pattern: ['R', 'S'], key: { R: 'redstone', S: 'stick' }, result: { id: 'redstone_torch', count: 1 } },
  { id: 'lever', name: 'Lever', category: 'blocks', requiresTable: false, pattern: ['S', 'C'], key: { S: 'stick', C: 'cobblestone' }, result: { id: 'lever', count: 1 } },
  { id: 'stone_button', name: 'Stone Button', category: 'blocks', requiresTable: false, shapeless: [{ id: 'stone', count: 1 }], result: { id: 'stone_button', count: 2 } },
  { id: 'pressure_plate', name: 'Pressure Plate', category: 'blocks', requiresTable: false, pattern: ['SS'], key: { S: 'stone' }, result: { id: 'pressure_plate', count: 1 } },
  { id: 'repeater', name: 'Redstone Repeater', category: 'blocks', requiresTable: true, pattern: ['TRT', 'SSS'], key: { T: 'redstone_torch', R: 'redstone', S: 'stone' }, result: { id: 'repeater', count: 1 } },
  { id: 'comparator', name: 'Redstone Comparator', category: 'blocks', requiresTable: true, pattern: [' T ', 'TQT', 'SSS'], key: { T: 'redstone_torch', Q: 'nether_quartz', S: 'stone' }, result: { id: 'comparator', count: 1 } },
  { id: 'piston', name: 'Piston', category: 'blocks', requiresTable: true, pattern: ['PPP', 'CIC', 'CRC'], key: { P: 'planks', C: 'cobblestone', I: 'iron_ingot', R: 'redstone' }, result: { id: 'piston', count: 1 } },
  { id: 'sticky_piston', name: 'Sticky Piston', category: 'blocks', requiresTable: false, shapeless: [{ id: 'piston', count: 1 }, { id: ['magma_cream', 'vines', 'honeycomb'], count: 1 }], result: { id: 'sticky_piston', count: 1 } },
  { id: 'dispenser', name: 'Dispenser', category: 'blocks', requiresTable: true, pattern: ['CCC', 'CBC', 'CRC'], key: { C: 'cobblestone', B: 'bow', R: 'redstone' }, result: { id: 'dispenser', count: 1 } },
  { id: 'dropper', name: 'Dropper', category: 'blocks', requiresTable: true, pattern: ['CCC', 'C C', 'CRC'], key: { C: 'cobblestone', R: 'redstone' }, result: { id: 'dropper', count: 1 } },
  { id: 'hopper', name: 'Hopper', category: 'blocks', requiresTable: true, pattern: ['I I', 'ICI', ' I '], key: { I: 'iron_ingot', C: 'chest' }, result: { id: 'hopper', count: 1 } },
  { id: 'observer', name: 'Observer', category: 'blocks', requiresTable: true, pattern: ['CCC', 'RRQ', 'CCC'], key: { C: 'cobblestone', R: 'redstone', Q: 'nether_quartz' }, result: { id: 'observer', count: 1 } },
  { id: 'redstone_lamp', name: 'Redstone Lamp', category: 'blocks', requiresTable: true, pattern: [' R ', 'RGR', ' R '], key: { R: 'redstone', G: 'glowstone' }, result: { id: 'redstone_lamp', count: 1 } },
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
    },
    {
      id: `${m.key}_hoe`,
      name: `${m.label} Hoe`,
      category: 'tools',
      requiresTable: true,
      pattern: ['MM', ' S', ' S'],
      key: { M: m.mat, S: 'stick' },
      result: { id: `${m.key}_hoe`, count: 1 },
    }
  );
}

// Netherite Smithing Upgrades (Diamond Gear + Netherite Ingot)
for (const kind of ['pickaxe', 'axe', 'shovel', 'sword', 'hoe'] as const) {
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

export const SMELTING_RECIPES: Record<
  string,
  { outputId: string; count: number; cookTime: number; kind: 'ore' | 'food' | 'misc' }
> = {
  raw_copper: { outputId: 'copper_ingot', count: 1, cookTime: 3.5, kind: 'ore' },
  raw_iron: { outputId: 'iron_ingot', count: 1, cookTime: 4, kind: 'ore' },
  raw_gold: { outputId: 'gold_ingot', count: 1, cookTime: 4, kind: 'ore' },
  ancient_debris: { outputId: 'netherite_scrap', count: 1, cookTime: 5, kind: 'ore' },
  sand: { outputId: 'glass', count: 1, cookTime: 3, kind: 'misc' },
  red_sand: { outputId: 'glass', count: 1, cookTime: 3, kind: 'misc' },
  clay_ball: { outputId: 'brick', count: 1, cookTime: 3, kind: 'misc' },
  clay: { outputId: 'terracotta', count: 1, cookTime: 3.5, kind: 'misc' },
  cobblestone: { outputId: 'stone', count: 1, cookTime: 3.5, kind: 'misc' },
  oak_wood: { outputId: 'coal', count: 1, cookTime: 3, kind: 'misc' },
  birch_wood: { outputId: 'coal', count: 1, cookTime: 3, kind: 'misc' },
  spruce_wood: { outputId: 'coal', count: 1, cookTime: 3, kind: 'misc' },
  jungle_wood: { outputId: 'coal', count: 1, cookTime: 3, kind: 'misc' },
  acacia_wood: { outputId: 'coal', count: 1, cookTime: 3, kind: 'misc' },
  dark_oak_wood: { outputId: 'coal', count: 1, cookTime: 3, kind: 'misc' },
  cherry_wood: { outputId: 'coal', count: 1, cookTime: 3, kind: 'misc' },
  raw_beef: { outputId: 'cooked_beef', count: 1, cookTime: 3, kind: 'food' },
  raw_porkchop: { outputId: 'cooked_porkchop', count: 1, cookTime: 3, kind: 'food' },
  raw_chicken: { outputId: 'cooked_chicken', count: 1, cookTime: 3, kind: 'food' },
  potato: { outputId: 'baked_potato', count: 1, cookTime: 2.5, kind: 'food' },
  raw_cod: { outputId: 'cooked_cod', count: 1, cookTime: 2.5, kind: 'food' },
  raw_salmon: { outputId: 'cooked_salmon', count: 1, cookTime: 2.5, kind: 'food' },
};

export function getSmeltResult(
  inputId: string,
  stationKind: 'furnace' | 'blast_furnace' | 'smoker' = 'furnace'
) {
  const rec = SMELTING_RECIPES[inputId];
  if (!rec) return null;
  if (stationKind === 'blast_furnace') {
    if (rec.kind !== 'ore') return null;
    return { ...rec, cookTime: rec.cookTime * 0.5 };
  }
  if (stationKind === 'smoker') {
    if (rec.kind !== 'food') return null;
    return { ...rec, cookTime: rec.cookTime * 0.5 };
  }
  return rec;
}

export interface StonecutterRecipe {
  id: string;
  inputId: string;
  outputId: string;
  count: number;
}

export const STONECUTTER_RECIPES: StonecutterRecipe[] = [
  { id: 'sc_stone_bricks', inputId: 'stone', outputId: 'stone_bricks', count: 1 },
  { id: 'sc_stone_brick_stairs', inputId: 'stone', outputId: 'stone_brick_stairs', count: 1 },
  { id: 'sc_stone_brick_slab', inputId: 'stone', outputId: 'stone_brick_slab', count: 2 },
  { id: 'sc_cobble_stairs', inputId: 'cobblestone', outputId: 'cobblestone_stairs', count: 1 },
  { id: 'sc_cobble_slab', inputId: 'cobblestone', outputId: 'cobblestone_slab', count: 2 },
  { id: 'sc_sb_stairs', inputId: 'stone_bricks', outputId: 'stone_brick_stairs', count: 1 },
  { id: 'sc_sb_slab', inputId: 'stone_bricks', outputId: 'stone_brick_slab', count: 2 },
  { id: 'sc_end_bricks', inputId: 'end_stone', outputId: 'end_stone_bricks', count: 1 },
];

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
