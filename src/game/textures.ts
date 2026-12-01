import { BlockId } from './types';
import { BLOCK_DEFS } from './blocks';

const blockCanvasCache = new Map<BlockId, HTMLCanvasElement>();
const itemCanvasCache = new Map<string, HTMLCanvasElement>();
const itemDataUrlCache = new Map<string, string>();
const crackCanvasCache: HTMLCanvasElement[] = [];

function createCanvas16(): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = 16;
  c.height = 16;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  return [c, ctx];
}

function seededRand(seed: number) {
  let s = seed | 0;
  return () => {
    s = (s * 1664525 + 1013904223) | 0;
    return ((s >>> 0) % 1000) / 1000;
  };
}

function fillNoise(
  ctx: CanvasRenderingContext2D,
  palette: string[],
  seed: number,
  x0 = 0,
  y0 = 0,
  w = 16,
  h = 16
) {
  const rng = seededRand(seed);
  for (let y = y0; y < y0 + h; y++) {
    for (let x = x0; x < x0 + w; x++) {
      ctx.fillStyle = palette[Math.floor(rng() * palette.length)];
      ctx.fillRect(x, y, 1, 1);
    }
  }
}

function drawBlockTexture(id: BlockId): HTMLCanvasElement {
  const [c, ctx] = createCanvas16();

  switch (id) {
    case BlockId.Dirt: {
      fillNoise(ctx, ['#866043', '#79553a', '#6b4931', '#966c4b'], 101);
      ctx.fillStyle = '#573b27';
      ctx.fillRect(3, 5, 2, 1);
      ctx.fillRect(11, 10, 2, 2);
      ctx.fillRect(6, 13, 1, 1);
      break;
    }
    case BlockId.Grass: {
      fillNoise(ctx, ['#866043', '#79553a', '#6b4931', '#966c4b'], 101);
      fillNoise(ctx, ['#5da132', '#52942c', '#6ab33b', '#488225'], 102, 0, 0, 16, 4);
      const overhang = [2, 1, 3, 2, 1, 2, 3, 1, 2, 2, 1, 3, 2, 1, 2, 1];
      for (let x = 0; x < 16; x++) {
        ctx.fillStyle = x % 2 === 0 ? '#52942c' : '#488225';
        ctx.fillRect(x, 4, 1, overhang[x]);
      }
      break;
    }
    case BlockId.SnowGrass: {
      fillNoise(ctx, ['#866043', '#79553a', '#6b4931'], 101);
      fillNoise(ctx, ['#f3f8fc', '#e2eef7', '#ffffff'], 103, 0, 0, 16, 4);
      const overhang = [2, 3, 1, 2, 2, 1, 3, 2, 1, 2, 3, 2, 1, 2, 2, 1];
      for (let x = 0; x < 16; x++) {
        ctx.fillStyle = x % 2 === 0 ? '#e2eef7' : '#d2e2ee';
        ctx.fillRect(x, 4, 1, overhang[x]);
      }
      break;
    }
    case BlockId.SnowBlock: {
      fillNoise(ctx, ['#f5fafe', '#e7f1fa', '#ffffff', '#dce9f4'], 104);
      break;
    }
    case BlockId.Stone: {
      fillNoise(ctx, ['#7f7f7f', '#757575', '#8a8a8a', '#6d6d6d'], 201);
      ctx.fillStyle = '#626262';
      ctx.fillRect(2, 4, 5, 1);
      ctx.fillRect(9, 10, 6, 1);
      ctx.fillRect(4, 13, 4, 1);
      ctx.fillStyle = '#999999';
      ctx.fillRect(3, 3, 4, 1);
      ctx.fillRect(10, 9, 4, 1);
      break;
    }
    case BlockId.Cobblestone: {
      fillNoise(ctx, ['#555555', '#4c4c4c'], 202);
      const stones = [
        [0, 0, 7, 5, '#858585', '#9c9c9c'],
        [8, 0, 8, 4, '#767676', '#8d8d8d'],
        [0, 6, 4, 5, '#777777', '#909090'],
        [5, 5, 6, 6, '#8b8b8b', '#a3a3a3'],
        [12, 5, 4, 5, '#707070', '#878787'],
        [0, 12, 6, 4, '#808080', '#969696'],
        [7, 12, 9, 4, '#737373', '#8b8b8b'],
      ] as const;
      for (const [x, y, w, h, c1, c2] of stones) {
        ctx.fillStyle = c1;
        ctx.fillRect(x, y, w, h);
        ctx.fillStyle = c2;
        ctx.fillRect(x, y, w - 1, 1);
        ctx.fillRect(x, y, 1, h - 1);
      }
      break;
    }
    case BlockId.MossyCobblestone: {
      ctx.drawImage(drawBlockTexture(BlockId.Cobblestone), 0, 0);
      ctx.fillStyle = '#4c7a32';
      ctx.fillRect(1, 4, 5, 2);
      ctx.fillRect(10, 1, 4, 3);
      ctx.fillRect(5, 10, 4, 3);
      ctx.fillRect(12, 12, 3, 2);
      ctx.fillStyle = '#639b43';
      ctx.fillRect(2, 4, 2, 1);
      ctx.fillRect(11, 2, 2, 1);
      break;
    }
    case BlockId.StoneBricks: {
      ctx.fillStyle = '#555555';
      ctx.fillRect(0, 0, 16, 16);
      const bricks = [
        [0, 0, 7, 7],
        [8, 0, 8, 7],
        [0, 8, 3, 7],
        [4, 8, 7, 7],
        [12, 8, 4, 7],
      ];
      for (const [x, y, w, h] of bricks) {
        ctx.fillStyle = '#7e7e7e';
        ctx.fillRect(x, y, w, h);
        ctx.fillStyle = '#969696';
        ctx.fillRect(x, y, w, 1);
        ctx.fillRect(x, y, 1, h);
      }
      break;
    }
    case BlockId.IronBars: {
      ctx.fillStyle = '#8b939c';
      ctx.fillRect(3, 0, 2, 16);
      ctx.fillRect(11, 0, 2, 16);
      ctx.fillRect(0, 4, 16, 1);
      ctx.fillRect(0, 11, 16, 1);
      ctx.fillStyle = '#cfd5dc';
      ctx.fillRect(3, 0, 1, 16);
      ctx.fillRect(11, 0, 1, 16);
      break;
    }
    case BlockId.OakWood: {
      fillNoise(ctx, ['#6c5134', '#5c4329', '#775a3a'], 301);
      for (let x = 0; x < 16; x += 3) {
        ctx.fillStyle = '#4a351e';
        ctx.fillRect(x, 0, 1, 16);
      }
      ctx.fillStyle = '#856542';
      ctx.fillRect(2, 2, 1, 7);
      ctx.fillRect(8, 5, 1, 8);
      ctx.fillRect(14, 1, 1, 6);
      break;
    }
    case BlockId.JungleWood: {
      fillNoise(ctx, ['#554426', '#4a3a20', '#634f2c'], 302);
      for (let y = 0; y < 16; y += 3) {
        ctx.fillStyle = '#3d3019';
        ctx.fillRect(0, y, 16, 1);
      }
      ctx.fillStyle = '#6b7730';
      ctx.fillRect(2, 3, 4, 2);
      ctx.fillRect(10, 10, 4, 2);
      break;
    }
    case BlockId.Leaves: {
      fillNoise(ctx, ['#3b7d22', '#2f6b19', '#4a942c', '#255414'], 303);
      ctx.clearRect(1, 2, 2, 1);
      ctx.clearRect(12, 4, 2, 2);
      ctx.clearRect(5, 11, 2, 2);
      ctx.clearRect(13, 13, 1, 2);
      break;
    }
    case BlockId.JungleLeaves: {
      fillNoise(ctx, ['#2b8c25', '#1f701a', '#3aa832', '#175413'], 304);
      ctx.clearRect(2, 1, 2, 2);
      ctx.clearRect(10, 7, 2, 1);
      ctx.clearRect(4, 13, 2, 1);
      break;
    }
    case BlockId.Planks: {
      fillNoise(ctx, ['#bc9862', '#b08b55', '#c5a26c'], 305);
      ctx.fillStyle = '#7e6036';
      ctx.fillRect(0, 0, 16, 1);
      ctx.fillRect(0, 4, 16, 1);
      ctx.fillRect(0, 8, 16, 1);
      ctx.fillRect(0, 12, 16, 1);
      ctx.fillRect(6, 0, 1, 4);
      ctx.fillRect(12, 4, 1, 4);
      ctx.fillRect(3, 8, 1, 4);
      ctx.fillRect(10, 12, 1, 4);
      break;
    }
    case BlockId.Sand:
      fillNoise(ctx, ['#e2d49c', '#d8c98e', '#ebdfab', '#ceb97f'], 401);
      break;
    case BlockId.Sandstone: {
      fillNoise(ctx, ['#dfd196', '#d3c386', '#e8dca4'], 402);
      ctx.fillStyle = '#c2b071';
      ctx.fillRect(0, 3, 16, 1);
      ctx.fillRect(0, 11, 16, 1);
      ctx.fillStyle = '#efe5b4';
      ctx.fillRect(0, 0, 16, 2);
      break;
    }
    case BlockId.Gravel:
      fillNoise(ctx, ['#827d7d', '#6e6a6a', '#979191', '#5c5858', '#aba4a4'], 403);
      break;
    case BlockId.Clay:
      fillNoise(ctx, ['#9aa3b2', '#8f98a8', '#a6afbd', '#828b9b'], 404);
      break;
    case BlockId.Water: {
      fillNoise(ctx, ['rgba(44, 118, 224, 0.78)', 'rgba(54, 132, 238, 0.76)', 'rgba(38, 105, 208, 0.8)'], 501);
      ctx.fillStyle = 'rgba(152, 207, 255, 0.55)';
      ctx.fillRect(1, 2, 5, 1);
      ctx.fillRect(9, 7, 5, 1);
      ctx.fillRect(3, 13, 6, 1);
      break;
    }
    case BlockId.Lava: {
      fillNoise(ctx, ['#e85112', '#d43a08', '#f57816', '#f9a91b'], 502);
      ctx.fillStyle = '#ffe552';
      ctx.fillRect(2, 3, 3, 2);
      ctx.fillRect(10, 9, 4, 2);
      ctx.fillRect(5, 13, 3, 1);
      break;
    }
    case BlockId.CoalOre:
    case BlockId.IronOre:
    case BlockId.GoldOre:
    case BlockId.DiamondOre: {
      ctx.drawImage(drawBlockTexture(BlockId.Stone), 0, 0);
      const specs: [number, number, number, number][] = [
        [2, 2, 3, 2],
        [9, 3, 3, 3],
        [4, 8, 3, 2],
        [11, 10, 3, 3],
        [2, 12, 2, 2],
      ];
      let c1 = '#1f1f1f', c2 = '#383838';
      if (id === BlockId.IronOre) { c1 = '#d8af93'; c2 = '#a97a5e'; }
      else if (id === BlockId.GoldOre) { c1 = '#f8d336'; c2 = '#c99414'; }
      else if (id === BlockId.DiamondOre) { c1 = '#5decf5'; c2 = '#25b5c4'; }
      for (const [x, y, w, h] of specs) {
        ctx.fillStyle = c2;
        ctx.fillRect(x, y, w, h);
        ctx.fillStyle = c1;
        ctx.fillRect(x, y, Math.max(1, w - 1), Math.max(1, h - 1));
      }
      break;
    }
    case BlockId.Bedrock:
      fillNoise(ctx, ['#2b2b2b', '#444444', '#1a1a1a', '#555555'], 601);
      break;
    case BlockId.Obsidian: {
      fillNoise(ctx, ['#14101d', '#1c1529', '#2b1e3e', '#0d0914'], 602);
      ctx.fillStyle = '#4c326e';
      ctx.fillRect(2, 3, 2, 2);
      ctx.fillRect(11, 9, 2, 2);
      ctx.fillRect(6, 13, 2, 1);
      break;
    }
    case BlockId.Glass: {
      ctx.fillStyle = 'rgba(190, 232, 248, 0.22)';
      ctx.fillRect(0, 0, 16, 16);
      ctx.fillStyle = '#9dd5ea';
      ctx.fillRect(0, 0, 16, 1);
      ctx.fillRect(0, 15, 16, 1);
      ctx.fillRect(0, 0, 1, 16);
      ctx.fillRect(15, 0, 1, 16);
      ctx.fillStyle = '#eefaff';
      ctx.fillRect(3, 3, 3, 1);
      ctx.fillRect(2, 4, 2, 2);
      ctx.fillRect(10, 10, 3, 1);
      ctx.fillRect(11, 11, 1, 2);
      break;
    }
    case BlockId.Bricks: {
      ctx.fillStyle = '#b9b4ab';
      ctx.fillRect(0, 0, 16, 16);
      const rows = [
        [0, 0, 7, 3], [8, 0, 8, 3],
        [0, 4, 3, 3], [4, 4, 7, 3], [12, 4, 4, 3],
        [0, 8, 7, 3], [8, 8, 8, 3],
        [0, 12, 3, 3], [4, 12, 7, 3], [12, 12, 4, 3],
      ];
      for (let i = 0; i < rows.length; i++) {
        const [x, y, w, h] = rows[i];
        ctx.fillStyle = i % 2 === 0 ? '#9e4736' : '#8b3c2d';
        ctx.fillRect(x, y, w, h);
        ctx.fillStyle = '#b45844';
        ctx.fillRect(x, y, w, 1);
      }
      break;
    }
    case BlockId.CraftingTable: {
      ctx.drawImage(drawBlockTexture(BlockId.Planks), 0, 0);
      ctx.fillStyle = '#6c4223';
      ctx.fillRect(0, 0, 16, 3);
      ctx.fillStyle = '#472a15';
      ctx.fillRect(0, 3, 16, 1);
      ctx.fillStyle = '#9aa0a6';
      ctx.fillRect(3, 6, 3, 2);
      ctx.fillRect(10, 6, 3, 4);
      ctx.fillStyle = '#4e3319';
      ctx.fillRect(4, 8, 1, 5);
      ctx.fillRect(11, 10, 1, 4);
      break;
    }
    case BlockId.Furnace: {
      ctx.drawImage(drawBlockTexture(BlockId.Cobblestone), 0, 0);
      ctx.fillStyle = '#222222';
      ctx.fillRect(4, 5, 8, 4);
      ctx.fillRect(4, 11, 8, 4);
      ctx.fillStyle = '#f56c18';
      ctx.fillRect(5, 13, 6, 2);
      ctx.fillStyle = '#ffd54a';
      ctx.fillRect(6, 14, 4, 1);
      break;
    }
    case BlockId.Chest: {
      ctx.fillStyle = '#9e6d36';
      ctx.fillRect(1, 1, 14, 14);
      ctx.fillStyle = '#603f1c';
      ctx.fillRect(0, 0, 16, 1);
      ctx.fillRect(0, 15, 16, 1);
      ctx.fillRect(0, 0, 1, 16);
      ctx.fillRect(15, 0, 1, 16);
      ctx.fillRect(1, 6, 14, 1);
      ctx.fillStyle = '#d7dce2';
      ctx.fillRect(7, 5, 2, 3);
      break;
    }
    case BlockId.Torch: {
      ctx.fillStyle = '#6e4a27';
      ctx.fillRect(7, 6, 2, 10);
      ctx.fillStyle = '#ff981a';
      ctx.fillRect(6, 3, 4, 4);
      ctx.fillStyle = '#ffe95c';
      ctx.fillRect(7, 2, 2, 4);
      break;
    }
    case BlockId.Cactus: {
      ctx.fillStyle = '#3b7c26';
      ctx.fillRect(2, 0, 12, 16);
      ctx.fillStyle = '#539e37';
      ctx.fillRect(4, 0, 2, 16);
      ctx.fillRect(9, 0, 2, 16);
      ctx.fillStyle = '#265417';
      ctx.fillRect(2, 0, 1, 16);
      ctx.fillRect(13, 0, 1, 16);
      ctx.fillStyle = '#dce8c6';
      ctx.fillRect(1, 3, 1, 1);
      ctx.fillRect(14, 6, 1, 1);
      ctx.fillRect(1, 11, 1, 1);
      ctx.fillRect(14, 13, 1, 1);
      break;
    }
    case BlockId.TallGrass: {
      ctx.fillStyle = '#4e9129';
      ctx.fillRect(2, 9, 1, 7);
      ctx.fillRect(5, 6, 1, 10);
      ctx.fillRect(8, 8, 1, 8);
      ctx.fillRect(11, 5, 1, 11);
      ctx.fillRect(14, 10, 1, 6);
      ctx.fillStyle = '#6cc03d';
      ctx.fillRect(3, 8, 1, 6);
      ctx.fillRect(6, 7, 1, 7);
      ctx.fillRect(12, 6, 1, 8);
      break;
    }
    case BlockId.FlowerRed: {
      ctx.fillStyle = '#3c8525';
      ctx.fillRect(7, 8, 2, 8);
      ctx.fillRect(5, 11, 2, 2);
      ctx.fillStyle = '#d92626';
      ctx.fillRect(5, 3, 6, 5);
      ctx.fillStyle = '#ff5959';
      ctx.fillRect(6, 4, 2, 2);
      ctx.fillStyle = '#2b1b12';
      ctx.fillRect(7, 5, 2, 2);
      break;
    }
    case BlockId.FlowerYellow: {
      ctx.fillStyle = '#3c8525';
      ctx.fillRect(7, 8, 2, 8);
      ctx.fillRect(9, 11, 2, 2);
      ctx.fillStyle = '#f5c71a';
      ctx.fillRect(5, 4, 6, 4);
      ctx.fillStyle = '#fff066';
      ctx.fillRect(6, 3, 4, 3);
      break;
    }
    // Nether Blocks
    case BlockId.Netherrack: {
      fillNoise(ctx, ['#6c2a2a', '#592020', '#7a3333', '#4b1a1a'], 701);
      ctx.fillStyle = '#873d3d';
      ctx.fillRect(3, 4, 3, 1);
      ctx.fillRect(10, 11, 4, 1);
      break;
    }
    case BlockId.SoulSand: {
      fillNoise(ctx, ['#4e3b30', '#413026', '#5b463a', '#35251d'], 702);
      ctx.fillStyle = '#281a13';
      ctx.fillRect(3, 4, 2, 2);
      ctx.fillRect(8, 5, 2, 2);
      ctx.fillRect(5, 9, 3, 2);
      break;
    }
    case BlockId.Basalt: {
      fillNoise(ctx, ['#47474e', '#3a3a40', '#585861', '#2c2c32'], 703);
      ctx.fillStyle = '#666670';
      ctx.fillRect(3, 0, 2, 16);
      ctx.fillRect(10, 0, 2, 16);
      break;
    }
    case BlockId.Blackstone: {
      fillNoise(ctx, ['#2b2730', '#211d26', '#38333d'], 704);
      ctx.fillStyle = '#18151c';
      ctx.fillRect(0, 7, 16, 1);
      ctx.fillRect(7, 0, 1, 7);
      ctx.fillRect(12, 8, 1, 8);
      break;
    }
    case BlockId.Glowstone: {
      fillNoise(ctx, ['#d49735', '#f2bd52', '#ffe68a', '#9e6820'], 705);
      ctx.fillStyle = '#fff7cc';
      ctx.fillRect(3, 3, 4, 4);
      ctx.fillRect(9, 9, 4, 4);
      break;
    }
    case BlockId.NetherQuartzOre: {
      ctx.drawImage(drawBlockTexture(BlockId.Netherrack), 0, 0);
      ctx.fillStyle = '#eae2d8';
      ctx.fillRect(3, 3, 3, 2);
      ctx.fillRect(10, 4, 3, 3);
      ctx.fillRect(5, 10, 4, 2);
      ctx.fillRect(11, 11, 2, 3);
      break;
    }
    case BlockId.NetherGoldOre: {
      ctx.drawImage(drawBlockTexture(BlockId.Netherrack), 0, 0);
      ctx.fillStyle = '#f8d336';
      ctx.fillRect(2, 3, 2, 2);
      ctx.fillRect(9, 2, 3, 2);
      ctx.fillRect(4, 9, 3, 2);
      ctx.fillRect(11, 11, 3, 2);
      break;
    }
    case BlockId.AncientDebris: {
      fillNoise(ctx, ['#573e36', '#45302a', '#6b4d43'], 706);
      ctx.fillStyle = '#2d1e1a';
      ctx.fillRect(0, 3, 16, 2);
      ctx.fillRect(0, 11, 16, 2);
      ctx.fillStyle = '#8a685b';
      ctx.fillRect(3, 6, 10, 3);
      break;
    }
    case BlockId.NetherBricks: {
      ctx.fillStyle = '#1f1014';
      ctx.fillRect(0, 0, 16, 16);
      const nb = [
        [0, 0, 7, 3], [8, 0, 8, 3],
        [0, 4, 3, 3], [4, 4, 7, 3], [12, 4, 4, 3],
        [0, 8, 7, 3], [8, 8, 8, 3],
        [0, 12, 3, 3], [4, 12, 7, 3], [12, 12, 4, 3],
      ];
      for (const [x, y, w, h] of nb) {
        ctx.fillStyle = '#381d24';
        ctx.fillRect(x, y, w, h);
        ctx.fillStyle = '#47252e';
        ctx.fillRect(x, y, w, 1);
      }
      break;
    }
    case BlockId.CrimsonNylium: {
      ctx.drawImage(drawBlockTexture(BlockId.Netherrack), 0, 0);
      fillNoise(ctx, ['#9e222e', '#bd2d3b', '#7d1822'], 707, 0, 0, 16, 4);
      break;
    }
    case BlockId.WarpedNylium: {
      ctx.drawImage(drawBlockTexture(BlockId.Netherrack), 0, 0);
      fillNoise(ctx, ['#18827a', '#21a69b', '#12635c'], 708, 0, 0, 16, 4);
      break;
    }
    case BlockId.CrimsonStem: {
      fillNoise(ctx, ['#6e1d35', '#521326', '#8a2846'], 709);
      ctx.fillStyle = '#a33b5b';
      ctx.fillRect(3, 0, 2, 16);
      ctx.fillRect(10, 0, 2, 16);
      break;
    }
    case BlockId.WarpedStem: {
      fillNoise(ctx, ['#1d6b66', '#144d49', '#288a83'], 710);
      ctx.fillStyle = '#3bb5ac';
      ctx.fillRect(4, 0, 2, 16);
      ctx.fillRect(11, 0, 2, 16);
      break;
    }
    case BlockId.CrimsonWart:
      fillNoise(ctx, ['#8c1c1c', '#a82727', '#6e1414'], 711);
      break;
    case BlockId.WarpedWart:
      fillNoise(ctx, ['#148f7e', '#1cb09c', '#0e695c'], 712);
      break;
    case BlockId.MagmaBlock: {
      fillNoise(ctx, ['#3b1b14', '#522216', '#f26a1b', '#ffb52e'], 713);
      ctx.fillStyle = '#ffe552';
      ctx.fillRect(4, 4, 3, 2);
      ctx.fillRect(10, 10, 3, 2);
      break;
    }
    case BlockId.NetherPortal: {
      fillNoise(ctx, ['rgba(147, 51, 234, 0.72)', 'rgba(168, 85, 247, 0.78)', 'rgba(107, 33, 168, 0.75)'], 714);
      ctx.fillStyle = 'rgba(233, 213, 255, 0.65)';
      ctx.fillRect(3, 2, 2, 6);
      ctx.fillRect(10, 7, 2, 7);
      break;
    }
    // Stronghold & End Blocks
    case BlockId.EndPortalFrame:
    case BlockId.EndPortalFrameActive: {
      fillNoise(ctx, ['#386b5e', '#2b5449', '#468273'], 801);
      ctx.fillStyle = '#d6d09c';
      ctx.fillRect(0, 5, 16, 11);
      ctx.fillStyle = '#b8b17e';
      ctx.fillRect(2, 7, 12, 7);
      if (id === BlockId.EndPortalFrameActive) {
        ctx.fillStyle = '#18b89b';
        ctx.fillRect(5, 1, 6, 4);
        ctx.fillStyle = '#9bfcf0';
        ctx.fillRect(7, 2, 2, 2);
      }
      break;
    }
    case BlockId.EndPortal:
    case BlockId.EndGateway: {
      ctx.fillStyle = id === BlockId.EndGateway ? '#090717' : '#050814';
      ctx.fillRect(0, 0, 16, 16);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(3, 3, 2, 2);
      ctx.fillRect(11, 6, 2, 2);
      ctx.fillStyle = '#c084fc';
      ctx.fillRect(6, 11, 2, 2);
      ctx.fillRect(12, 12, 1, 1);
      break;
    }
    case BlockId.EndStone:
      fillNoise(ctx, ['#dfdca8', '#d2ce96', '#ece9b9', '#c4bf86'], 802);
      break;
    case BlockId.EndStoneBricks: {
      ctx.fillStyle = '#b5b07c';
      ctx.fillRect(0, 0, 16, 16);
      ctx.fillStyle = '#e2dfb0';
      ctx.fillRect(0, 0, 7, 7);
      ctx.fillRect(8, 0, 8, 7);
      ctx.fillRect(0, 8, 3, 7);
      ctx.fillRect(4, 8, 7, 7);
      ctx.fillRect(12, 8, 4, 7);
      break;
    }
    case BlockId.PurpurBlock: {
      ctx.fillStyle = '#7c537c';
      ctx.fillRect(0, 0, 16, 16);
      ctx.fillStyle = '#a675a6';
      ctx.fillRect(1, 1, 6, 6);
      ctx.fillRect(9, 1, 6, 6);
      ctx.fillRect(1, 9, 6, 6);
      ctx.fillRect(9, 9, 6, 6);
      ctx.fillStyle = '#be92be';
      ctx.fillRect(2, 2, 4, 1);
      ctx.fillRect(10, 10, 4, 1);
      break;
    }
    case BlockId.ChorusPlant: {
      ctx.fillStyle = '#6b3b6b';
      ctx.fillRect(5, 0, 6, 16);
      ctx.fillStyle = '#995c99';
      ctx.fillRect(6, 2, 2, 12);
      ctx.fillStyle = '#e4c2e4';
      ctx.fillRect(4, 3, 8, 4);
      break;
    }
    case BlockId.DragonEgg: {
      ctx.fillStyle = '#17111f';
      ctx.fillRect(3, 3, 10, 12);
      ctx.fillRect(5, 1, 6, 14);
      ctx.fillStyle = '#a855f7';
      ctx.fillRect(5, 5, 2, 2);
      ctx.fillRect(9, 8, 2, 2);
      ctx.fillRect(6, 11, 2, 2);
      break;
    }
    // New Wood & Leaves
    case BlockId.BirchWood: {
      fillNoise(ctx, ['#e4e1d8', '#d5d1c5', '#edeae1'], 311);
      ctx.fillStyle = '#33312e';
      ctx.fillRect(1, 2, 5, 1);
      ctx.fillRect(10, 4, 4, 1);
      ctx.fillRect(4, 7, 6, 2);
      ctx.fillRect(11, 11, 4, 1);
      ctx.fillRect(1, 13, 5, 1);
      break;
    }
    case BlockId.BirchLeaves: {
      fillNoise(ctx, ['#689e3c', '#588c30', '#7bb34a', '#497527'], 312);
      ctx.clearRect(2, 2, 2, 1);
      ctx.clearRect(11, 5, 2, 2);
      ctx.clearRect(6, 12, 2, 1);
      break;
    }
    case BlockId.SpruceWood: {
      fillNoise(ctx, ['#3b2715', '#2e1d0f', '#4a331d'], 313);
      for (let x = 1; x < 16; x += 3) {
        ctx.fillStyle = '#1e1209';
        ctx.fillRect(x, 0, 1, 16);
      }
      break;
    }
    case BlockId.SpruceLeaves: {
      fillNoise(ctx, ['#254a2a', '#1d3b21', '#2f5c35', '#152b18'], 314);
      ctx.clearRect(1, 3, 2, 1);
      ctx.clearRect(12, 8, 2, 1);
      ctx.clearRect(4, 13, 2, 1);
      break;
    }
    case BlockId.AcaciaWood: {
      fillNoise(ctx, ['#6b655e', '#59534c', '#7a736b'], 315);
      for (let x = 2; x < 16; x += 4) {
        ctx.fillStyle = '#433e38';
        ctx.fillRect(x, 0, 1, 16);
      }
      ctx.fillStyle = '#a85a32';
      ctx.fillRect(7, 4, 1, 5);
      break;
    }
    case BlockId.AcaciaLeaves: {
      fillNoise(ctx, ['#6e8528', '#5b701d', '#829c33', '#495b15'], 316);
      ctx.clearRect(1, 1, 2, 2);
      ctx.clearRect(10, 6, 2, 1);
      ctx.clearRect(5, 12, 2, 2);
      break;
    }
    case BlockId.DarkOakWood: {
      fillNoise(ctx, ['#3b2a19', '#2e2012', '#4a3621'], 317);
      for (let x = 0; x < 16; x += 3) {
        ctx.fillStyle = '#22170c';
        ctx.fillRect(x, 0, 1, 16);
      }
      break;
    }
    case BlockId.DarkOakLeaves: {
      fillNoise(ctx, ['#235418', '#1a4211', '#2d691f', '#12300b'], 318);
      ctx.clearRect(3, 2, 2, 1);
      ctx.clearRect(11, 10, 2, 2);
      break;
    }
    // 6 Saplings
    case BlockId.OakSapling:
    case BlockId.BirchSapling:
    case BlockId.SpruceSapling:
    case BlockId.JungleSapling:
    case BlockId.AcaciaSapling:
    case BlockId.DarkOakSapling: {
      const stem =
        id === BlockId.BirchSapling
          ? '#d6d2c4'
          : id === BlockId.SpruceSapling || id === BlockId.DarkOakSapling
            ? '#3b2715'
            : '#6e4a27';
      const leaf1 =
        id === BlockId.BirchSapling
          ? '#689e3c'
          : id === BlockId.SpruceSapling
            ? '#254a2a'
            : id === BlockId.JungleSapling
              ? '#2b8c25'
              : id === BlockId.AcaciaSapling
                ? '#789428'
                : id === BlockId.DarkOakSapling
                  ? '#1f4f15'
                  : '#4a942c';
      const leaf2 =
        id === BlockId.SpruceSapling
          ? '#34663b'
          : id === BlockId.AcaciaSapling
            ? '#9bb83b'
            : '#6cc03d';
      ctx.fillStyle = stem;
      ctx.fillRect(7, 9, 2, 7);
      ctx.fillStyle = leaf1;
      ctx.fillRect(4, 5, 8, 5);
      ctx.fillRect(5, 3, 6, 3);
      ctx.fillStyle = leaf2;
      ctx.fillRect(6, 4, 4, 3);
      ctx.fillRect(9, 6, 2, 2);
      break;
    }
    // Deepslate & New Ores
    case BlockId.Deepslate: {
      fillNoise(ctx, ['#4b4d52', '#3f4146', '#56585e', '#34363b'], 211);
      ctx.fillStyle = '#2b2c30';
      ctx.fillRect(0, 4, 16, 1);
      ctx.fillRect(0, 11, 16, 1);
      ctx.fillStyle = '#62656c';
      ctx.fillRect(3, 3, 5, 1);
      ctx.fillRect(9, 10, 5, 1);
      break;
    }
    case BlockId.CopperOre:
    case BlockId.RedstoneOre:
    case BlockId.LapisOre:
    case BlockId.EmeraldOre: {
      const base =
        id === BlockId.RedstoneOre || id === BlockId.LapisOre
          ? BlockId.Deepslate
          : BlockId.Stone;
      ctx.drawImage(drawBlockTexture(base), 0, 0);
      const specks: [number, number, number, number][] = [
        [2, 2, 3, 2],
        [10, 3, 3, 3],
        [4, 8, 3, 2],
        [11, 10, 3, 3],
        [2, 12, 3, 2],
      ];
      let c1 = '#e07b42';
      let c2 = '#399e85';
      if (id === BlockId.RedstoneOre) {
        c1 = '#ef2323';
        c2 = '#991111';
      } else if (id === BlockId.LapisOre) {
        c1 = '#2563eb';
        c2 = '#1e3a8a';
      } else if (id === BlockId.EmeraldOre) {
        c1 = '#22c55e';
        c2 = '#15803d';
      }
      for (let i = 0; i < specks.length; i++) {
        const [x, y, w, h] = specks[i];
        ctx.fillStyle = id === BlockId.CopperOre && i % 2 === 1 ? c2 : c1;
        ctx.fillRect(x, y, w, h);
        ctx.fillStyle = c2;
        ctx.fillRect(x + w - 1, y + h - 1, 1, 1);
      }
      break;
    }
    // Environment & Flora
    case BlockId.Ice: {
      fillNoise(ctx, ['rgba(155, 208, 255, 0.72)', 'rgba(135, 194, 248, 0.76)', 'rgba(182, 224, 255, 0.7)'], 503);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.75)';
      ctx.fillRect(2, 2, 5, 1);
      ctx.fillRect(3, 3, 2, 2);
      ctx.fillRect(10, 9, 4, 1);
      ctx.fillRect(11, 10, 2, 2);
      break;
    }
    case BlockId.SugarCane: {
      ctx.fillStyle = '#5bb83b';
      ctx.fillRect(3, 0, 2, 16);
      ctx.fillRect(7, 0, 2, 16);
      ctx.fillRect(11, 0, 2, 16);
      ctx.fillStyle = '#8be356';
      ctx.fillRect(3, 2, 1, 12);
      ctx.fillRect(11, 1, 1, 13);
      ctx.fillStyle = '#3d8225';
      ctx.fillRect(3, 5, 2, 1);
      ctx.fillRect(7, 9, 2, 1);
      ctx.fillRect(11, 6, 2, 1);
      break;
    }
    case BlockId.RedMushroom: {
      ctx.fillStyle = '#d9ccb8';
      ctx.fillRect(6, 9, 4, 7);
      ctx.fillStyle = '#c92424';
      ctx.fillRect(3, 4, 10, 6);
      ctx.fillRect(5, 3, 6, 2);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(5, 5, 2, 2);
      ctx.fillRect(10, 6, 2, 2);
      ctx.fillRect(7, 3, 2, 1);
      break;
    }
    case BlockId.BrownMushroom: {
      ctx.fillStyle = '#d9ccb8';
      ctx.fillRect(6, 10, 4, 6);
      ctx.fillStyle = '#8c6239';
      ctx.fillRect(3, 5, 10, 5);
      ctx.fillRect(5, 4, 6, 2);
      ctx.fillStyle = '#ab7d4f';
      ctx.fillRect(5, 5, 5, 2);
      break;
    }
    case BlockId.Vines: {
      ctx.fillStyle = '#2d6e1e';
      ctx.fillRect(2, 0, 2, 14);
      ctx.fillRect(7, 0, 2, 16);
      ctx.fillRect(12, 0, 2, 12);
      ctx.fillStyle = '#4aa332';
      ctx.fillRect(1, 3, 3, 3);
      ctx.fillRect(6, 7, 4, 3);
      ctx.fillRect(11, 4, 3, 3);
      ctx.fillRect(8, 12, 3, 3);
      break;
    }
    // Architectural Blocks: Stairs, Slabs, Fences, Doors, Rails
    case BlockId.OakStairs:
    case BlockId.CobblestoneStairs:
    case BlockId.StoneBrickStairs: {
      const baseBlock =
        id === BlockId.OakStairs
          ? BlockId.Planks
          : id === BlockId.CobblestoneStairs
            ? BlockId.Cobblestone
            : BlockId.StoneBricks;
      ctx.drawImage(drawBlockTexture(baseBlock), 0, 0);
      ctx.clearRect(8, 0, 8, 8);
      break;
    }
    case BlockId.OakSlab:
    case BlockId.CobblestoneSlab:
    case BlockId.StoneBrickSlab: {
      const baseBlock =
        id === BlockId.OakSlab
          ? BlockId.Planks
          : id === BlockId.CobblestoneSlab
            ? BlockId.Cobblestone
            : BlockId.StoneBricks;
      ctx.drawImage(drawBlockTexture(baseBlock), 0, 0);
      ctx.clearRect(0, 0, 16, 8);
      break;
    }
    case BlockId.OakFence:
    case BlockId.NetherBrickFence: {
      const cMain = id === BlockId.OakFence ? '#b08b55' : '#3d2028';
      const cHi = id === BlockId.OakFence ? '#cca66c' : '#57303b';
      const cDark = id === BlockId.OakFence ? '#7d5f35' : '#241116';
      // Crossbars
      ctx.fillStyle = cMain;
      ctx.fillRect(0, 4, 16, 3);
      ctx.fillRect(0, 11, 16, 3);
      ctx.fillStyle = cDark;
      ctx.fillRect(0, 6, 16, 1);
      ctx.fillRect(0, 13, 16, 1);
      // Center vertical post
      ctx.fillStyle = cMain;
      ctx.fillRect(6, 0, 4, 16);
      ctx.fillStyle = cHi;
      ctx.fillRect(6, 0, 1, 16);
      ctx.fillStyle = cDark;
      ctx.fillRect(9, 0, 1, 16);
      break;
    }
    case BlockId.OakDoorClosed: {
      ctx.fillStyle = '#9c713b';
      ctx.fillRect(2, 0, 12, 16);
      ctx.fillStyle = '#6b4920';
      ctx.fillRect(2, 0, 12, 1);
      ctx.fillRect(2, 0, 1, 16);
      ctx.fillRect(13, 0, 1, 16);
      ctx.fillRect(2, 15, 12, 1);
      // Window cutouts
      ctx.clearRect(5, 2, 2, 4);
      ctx.clearRect(9, 2, 2, 4);
      // Lower inset & brass handle
      ctx.fillStyle = '#7d582a';
      ctx.fillRect(5, 9, 6, 5);
      ctx.fillStyle = '#eab308';
      ctx.fillRect(10, 7, 2, 2);
      break;
    }
    case BlockId.OakDoorOpen: {
      ctx.fillStyle = '#8c6332';
      ctx.fillRect(1, 0, 3, 16);
      ctx.fillStyle = '#6b4920';
      ctx.fillRect(3, 0, 1, 16);
      ctx.fillStyle = '#eab308';
      ctx.fillRect(4, 7, 1, 2);
      break;
    }
    case BlockId.Rail: {
      ctx.fillStyle = '#754e29';
      ctx.fillRect(2, 13, 2, 3);
      ctx.fillRect(7, 13, 2, 3);
      ctx.fillRect(12, 13, 2, 3);
      ctx.fillStyle = '#aeb6bf';
      ctx.fillRect(0, 12, 16, 2);
      ctx.fillStyle = '#e5e9f0';
      ctx.fillRect(0, 12, 16, 1);
      break;
    }
    // --- STAGE 1 UPGRADE BLOCK TEXTURES (98..173) ---
    case BlockId.CherryWood: {
      fillNoise(ctx, ['#472c38', '#3a212c', '#573746'], 331);
      for (let x = 1; x < 16; x += 4) {
        ctx.fillStyle = '#2b1620';
        ctx.fillRect(x, 0, 1, 16);
      }
      ctx.fillStyle = '#8c5a6c';
      ctx.fillRect(2, 4, 2, 2);
      ctx.fillRect(10, 10, 2, 2);
      break;
    }
    case BlockId.CherryLeaves: {
      fillNoise(ctx, ['#f4a6c6', '#eb8ab2', '#f9c2d9', '#dc6e9c'], 332);
      ctx.clearRect(1, 2, 2, 1);
      ctx.clearRect(12, 5, 2, 2);
      ctx.clearRect(5, 12, 2, 1);
      break;
    }
    case BlockId.CherrySapling: {
      ctx.fillStyle = '#472c38';
      ctx.fillRect(7, 9, 2, 7);
      ctx.fillStyle = '#eb8ab2';
      ctx.fillRect(4, 4, 8, 5);
      ctx.fillRect(5, 2, 6, 3);
      ctx.fillStyle = '#f9c2d9';
      ctx.fillRect(6, 4, 4, 3);
      break;
    }
    case BlockId.StrippedOakWood:
    case BlockId.StrippedBirchWood:
    case BlockId.StrippedSpruceWood:
    case BlockId.StrippedCherryWood: {
      const cols =
        id === BlockId.StrippedBirchWood
          ? ['#dfd5a8', '#d3c898', '#ebe2ba']
          : id === BlockId.StrippedSpruceWood
            ? ['#6e4f2d', '#5c4123', '#805e37']
            : id === BlockId.StrippedCherryWood
              ? ['#d49a9e', '#c2868b', '#e3aeb2']
              : ['#b38f59', '#a3804c', '#c29e67'];
      fillNoise(ctx, cols, 333 + id);
      ctx.fillStyle = 'rgba(0,0,0,0.14)';
      ctx.fillRect(4, 0, 1, 16);
      ctx.fillRect(11, 0, 1, 16);
      break;
    }
    case BlockId.RedSand:
      fillNoise(ctx, ['#bf632c', '#b05622', '#cf7238', '#9c491b'], 405);
      break;
    case BlockId.RedSandstone: {
      fillNoise(ctx, ['#ba5e27', '#a8511e', '#c96c32'], 406);
      ctx.fillStyle = '#8f4114';
      ctx.fillRect(0, 4, 16, 1);
      ctx.fillRect(0, 12, 16, 1);
      ctx.fillStyle = '#d97d43';
      ctx.fillRect(0, 0, 16, 2);
      break;
    }
    case BlockId.Mycelium: {
      fillNoise(ctx, ['#866043', '#79553a', '#6b4931'], 101);
      fillNoise(ctx, ['#7d6a75', '#6e5c67', '#8d7a85', '#5d4d57'], 407, 0, 0, 16, 5);
      break;
    }
    case BlockId.Fern: {
      ctx.fillStyle = '#2d7a22';
      ctx.fillRect(7, 5, 2, 11);
      ctx.fillRect(4, 7, 8, 2);
      ctx.fillRect(2, 10, 12, 2);
      ctx.fillStyle = '#48a836';
      ctx.fillRect(5, 4, 6, 3);
      ctx.fillRect(3, 8, 4, 2);
      ctx.fillRect(9, 8, 4, 2);
      break;
    }
    case BlockId.Bamboo: {
      ctx.fillStyle = '#5ea829';
      ctx.fillRect(6, 0, 4, 16);
      ctx.fillStyle = '#85cf48';
      ctx.fillRect(7, 0, 1, 16);
      ctx.fillStyle = '#3d7518';
      ctx.fillRect(6, 4, 4, 1);
      ctx.fillRect(6, 11, 4, 1);
      ctx.fillStyle = '#6ec232';
      ctx.fillRect(3, 5, 3, 2);
      ctx.fillRect(10, 9, 3, 2);
      break;
    }
    case BlockId.DeadBush: {
      ctx.fillStyle = '#6e4e2a';
      ctx.fillRect(7, 10, 2, 6);
      ctx.fillRect(4, 7, 2, 4);
      ctx.fillRect(10, 6, 2, 5);
      ctx.fillRect(2, 5, 2, 3);
      ctx.fillRect(12, 4, 2, 3);
      break;
    }
    case BlockId.LilyPad: {
      ctx.fillStyle = '#287a24';
      ctx.fillRect(2, 12, 12, 4);
      ctx.fillStyle = '#3ea638';
      ctx.fillRect(3, 12, 10, 2);
      ctx.clearRect(8, 12, 2, 2);
      break;
    }
    case BlockId.Prismarine: {
      fillNoise(ctx, ['#53968c', '#458278', '#68aba1', '#3b7068'], 408);
      ctx.fillStyle = '#85cfc4';
      ctx.fillRect(2, 2, 5, 4);
      ctx.fillRect(9, 9, 5, 5);
      break;
    }
    case BlockId.SeaLantern: {
      ctx.fillStyle = '#9dd9ce';
      ctx.fillRect(0, 0, 16, 16);
      ctx.fillStyle = '#d7f7f2';
      ctx.fillRect(2, 2, 12, 12);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(4, 4, 8, 8);
      break;
    }
    case BlockId.Farmland: {
      fillNoise(ctx, ['#5e3c23', '#4f311b', '#6b4529'], 409);
      ctx.fillStyle = '#3b2312';
      ctx.fillRect(0, 0, 16, 2);
      ctx.fillRect(2, 1, 3, 2);
      ctx.fillRect(9, 1, 3, 2);
      break;
    }
    case BlockId.WheatCrop: {
      ctx.fillStyle = '#5bb83b';
      for (const x of [2, 6, 10, 13]) ctx.fillRect(x, 6, 2, 10);
      ctx.fillStyle = '#e5c147';
      for (const x of [2, 6, 10, 13]) ctx.fillRect(x, 3, 2, 5);
      break;
    }
    case BlockId.CarrotCrop: {
      ctx.fillStyle = '#3fa32b';
      for (const x of [3, 8, 12]) {
        ctx.fillRect(x - 1, 7, 4, 4);
        ctx.fillRect(x, 11, 2, 5);
      }
      ctx.fillStyle = '#ea580c';
      ctx.fillRect(3, 14, 2, 2);
      ctx.fillRect(8, 14, 2, 2);
      break;
    }
    case BlockId.PotatoCrop: {
      ctx.fillStyle = '#348a24';
      for (const x of [2, 7, 11]) ctx.fillRect(x, 8, 3, 8);
      ctx.fillStyle = '#c9a36b';
      ctx.fillRect(3, 14, 2, 2);
      ctx.fillRect(8, 13, 3, 3);
      break;
    }
    case BlockId.BeetrootCrop: {
      ctx.fillStyle = '#398a29';
      ctx.fillRect(3, 7, 2, 7);
      ctx.fillRect(8, 6, 2, 8);
      ctx.fillRect(12, 8, 2, 6);
      ctx.fillStyle = '#9e1b32';
      ctx.fillRect(3, 13, 3, 3);
      ctx.fillRect(8, 13, 3, 3);
      break;
    }
    case BlockId.Pumpkin: {
      ctx.fillStyle = '#d97716';
      ctx.fillRect(0, 0, 16, 16);
      ctx.fillStyle = '#b85c0b';
      ctx.fillRect(3, 0, 1, 16);
      ctx.fillRect(8, 0, 1, 16);
      ctx.fillRect(12, 0, 1, 16);
      ctx.fillStyle = '#4c7a26';
      ctx.fillRect(7, 0, 2, 2);
      break;
    }
    case BlockId.MelonBlock: {
      ctx.fillStyle = '#6da82a';
      ctx.fillRect(0, 0, 16, 16);
      ctx.fillStyle = '#3b6e18';
      ctx.fillRect(2, 0, 2, 16);
      ctx.fillRect(7, 0, 2, 16);
      ctx.fillRect(12, 0, 2, 16);
      break;
    }
    case BlockId.NetherWartCrop: {
      ctx.fillStyle = '#8a1426';
      ctx.fillRect(2, 9, 3, 7);
      ctx.fillRect(7, 7, 3, 9);
      ctx.fillRect(11, 10, 3, 6);
      ctx.fillStyle = '#c4233b';
      ctx.fillRect(2, 8, 3, 3);
      ctx.fillRect(7, 6, 3, 3);
      ctx.fillRect(11, 9, 3, 3);
      break;
    }
    case BlockId.WhiteConcrete:
      fillNoise(ctx, ['#e2e8f0', '#cbd5e1', '#f1f5f9'], 410);
      break;
    case BlockId.RedConcrete:
      fillNoise(ctx, ['#991b1b', '#b91c1c', '#7f1d1d'], 411);
      break;
    case BlockId.BlueConcrete:
      fillNoise(ctx, ['#1e40af', '#1d4ed8', '#1e3a8a'], 412);
      break;
    case BlockId.YellowConcrete:
      fillNoise(ctx, ['#eab308', '#ca8a04', '#facc15'], 413);
      break;
    case BlockId.GreenConcrete:
      fillNoise(ctx, ['#166534', '#15803d', '#14532d'], 414);
      break;
    case BlockId.BlackConcrete:
      fillNoise(ctx, ['#111827', '#1f2937', '#090d16'], 415);
      break;
    case BlockId.WhiteWool:
      fillNoise(ctx, ['#f3f3f3', '#e5e5e5', '#ffffff'], 420);
      break;
    case BlockId.RedWool:
      fillNoise(ctx, ['#dc2626', '#b91c1c', '#ef4444'], 421);
      break;
    case BlockId.BlueWool:
      fillNoise(ctx, ['#2563eb', '#1d4ed8', '#3b82f6'], 422);
      break;
    case BlockId.YellowWool:
      fillNoise(ctx, ['#facc15', '#eab308', '#fde047'], 423);
      break;
    case BlockId.GreenWool:
      fillNoise(ctx, ['#22c55e', '#16a34a', '#4ade80'], 424);
      break;
    case BlockId.Terracotta:
      fillNoise(ctx, ['#9e5b44', '#8f4f39', '#ab664f'], 425);
      break;
    case BlockId.Lantern: {
      ctx.fillStyle = '#334155';
      ctx.fillRect(6, 0, 4, 3);
      ctx.fillRect(4, 3, 8, 2);
      ctx.fillRect(4, 13, 8, 3);
      ctx.fillRect(4, 5, 1, 8);
      ctx.fillRect(11, 5, 1, 8);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(5, 5, 6, 8);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(6, 6, 4, 6);
      break;
    }
    case BlockId.OakTrapdoorClosed: {
      ctx.fillStyle = '#9c713b';
      ctx.fillRect(0, 12, 16, 4);
      ctx.fillStyle = '#6b4920';
      ctx.fillRect(0, 12, 16, 1);
      ctx.fillRect(3, 13, 3, 2);
      ctx.fillRect(10, 13, 3, 2);
      break;
    }
    case BlockId.OakTrapdoorOpen: {
      ctx.fillStyle = '#9c713b';
      ctx.fillRect(0, 0, 3, 16);
      ctx.fillStyle = '#6b4920';
      ctx.fillRect(2, 0, 1, 16);
      break;
    }
    case BlockId.Spawner: {
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(0, 0, 16, 2);
      ctx.fillRect(0, 14, 16, 2);
      ctx.fillRect(0, 0, 2, 16);
      ctx.fillRect(14, 0, 2, 16);
      ctx.fillRect(5, 0, 1, 16);
      ctx.fillRect(10, 0, 1, 16);
      ctx.fillRect(0, 5, 16, 1);
      ctx.fillRect(0, 10, 16, 1);
      ctx.fillStyle = '#f97316';
      ctx.fillRect(6, 6, 4, 4);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(7, 7, 2, 2);
      break;
    }
    case BlockId.GoldBlock: {
      ctx.fillStyle = '#d9a414';
      ctx.fillRect(0, 0, 16, 16);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(1, 1, 14, 14);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(2, 2, 11, 3);
      ctx.fillRect(2, 2, 3, 11);
      break;
    }
    case BlockId.Beacon: {
      ctx.fillStyle = '#7dd3fc';
      ctx.fillRect(0, 0, 16, 16);
      ctx.fillStyle = '#1e1b4b';
      ctx.fillRect(1, 13, 14, 3);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(3, 3, 10, 10);
      ctx.fillStyle = '#e0f2fe';
      ctx.fillRect(5, 5, 6, 6);
      break;
    }
    case BlockId.WitherSkullBlock: {
      ctx.fillStyle = '#1c1917';
      ctx.fillRect(3, 5, 10, 11);
      ctx.fillStyle = '#57534e';
      ctx.fillRect(4, 6, 8, 2);
      ctx.fillStyle = '#a8a29e';
      ctx.fillRect(5, 10, 2, 2);
      ctx.fillRect(9, 10, 2, 2);
      break;
    }
    case BlockId.TNT: {
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(0, 0, 16, 16);
      ctx.fillStyle = '#b91c1c';
      ctx.fillRect(3, 0, 2, 16);
      ctx.fillRect(11, 0, 2, 16);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(0, 5, 16, 6);
      ctx.fillStyle = '#111827';
      ctx.fillRect(2, 6, 3, 1);
      ctx.fillRect(3, 6, 1, 4);
      ctx.fillRect(6, 6, 1, 4);
      ctx.fillRect(7, 7, 1, 1);
      ctx.fillRect(8, 8, 1, 1);
      ctx.fillRect(9, 6, 1, 4);
      ctx.fillRect(11, 6, 3, 1);
      ctx.fillRect(12, 6, 1, 4);
      break;
    }
    case BlockId.BlastFurnace: {
      ctx.drawImage(drawBlockTexture(BlockId.StoneBricks), 0, 0);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(3, 4, 10, 10);
      ctx.fillStyle = '#f97316';
      ctx.fillRect(4, 9, 8, 4);
      ctx.fillStyle = '#64748b';
      ctx.fillRect(3, 5, 10, 2);
      break;
    }
    case BlockId.Smoker: {
      ctx.drawImage(drawBlockTexture(BlockId.OakWood), 0, 0);
      ctx.fillStyle = '#3f3f46';
      ctx.fillRect(3, 4, 10, 10);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(5, 10, 6, 3);
      break;
    }
    case BlockId.Anvil: {
      ctx.fillStyle = '#334155';
      ctx.fillRect(2, 12, 12, 4);
      ctx.fillRect(5, 8, 6, 4);
      ctx.fillRect(1, 2, 14, 6);
      ctx.fillStyle = '#64748b';
      ctx.fillRect(2, 2, 12, 2);
      break;
    }
    case BlockId.EnchantingTable: {
      ctx.drawImage(drawBlockTexture(BlockId.Obsidian), 0, 0);
      ctx.fillStyle = '#be123c';
      ctx.fillRect(0, 4, 16, 4);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(2, 4, 2, 2);
      ctx.fillRect(12, 4, 2, 2);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(5, 1, 6, 3);
      break;
    }
    case BlockId.BrewingStand: {
      ctx.fillStyle = '#475569';
      ctx.fillRect(2, 13, 12, 3);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(7, 2, 2, 12);
      ctx.fillRect(3, 5, 10, 2);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(3, 8, 3, 4);
      ctx.fillStyle = '#ec4899';
      ctx.fillRect(10, 8, 3, 4);
      break;
    }
    case BlockId.Grindstone: {
      ctx.fillStyle = '#6e4a27';
      ctx.fillRect(2, 8, 2, 8);
      ctx.fillRect(12, 8, 2, 8);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(4, 3, 8, 9);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(5, 4, 6, 3);
      break;
    }
    case BlockId.SmithingTable: {
      ctx.drawImage(drawBlockTexture(BlockId.Planks), 0, 0);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(0, 0, 16, 5);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(3, 7, 4, 4);
      ctx.fillRect(9, 7, 4, 4);
      break;
    }
    case BlockId.Loom: {
      ctx.drawImage(drawBlockTexture(BlockId.Planks), 0, 0);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(3, 3, 10, 10);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(5, 3, 2, 10);
      ctx.fillStyle = '#3b82f6';
      ctx.fillRect(9, 3, 2, 10);
      break;
    }
    case BlockId.Stonecutter: {
      ctx.fillStyle = '#78716c';
      ctx.fillRect(0, 8, 16, 8);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(3, 3, 10, 6);
      ctx.fillStyle = '#64748b';
      ctx.fillRect(5, 5, 6, 3);
      break;
    }
    case BlockId.RedstoneWireOff:
    case BlockId.RedstoneWireOn: {
      const col = id === BlockId.RedstoneWireOn ? '#ff2a2a' : '#7f1d1d';
      const hi = id === BlockId.RedstoneWireOn ? '#fca5a5' : '#991b1b';
      ctx.fillStyle = col;
      ctx.fillRect(0, 12, 16, 3);
      ctx.fillRect(6, 9, 4, 6);
      ctx.fillStyle = hi;
      ctx.fillRect(2, 13, 12, 1);
      break;
    }
    case BlockId.RedstoneTorchOn:
    case BlockId.RedstoneTorchOff: {
      ctx.fillStyle = '#6e4a27';
      ctx.fillRect(7, 6, 2, 10);
      ctx.fillStyle = id === BlockId.RedstoneTorchOn ? '#ef4444' : '#571515';
      ctx.fillRect(6, 3, 4, 4);
      if (id === BlockId.RedstoneTorchOn) {
        ctx.fillStyle = '#fca5a5';
        ctx.fillRect(7, 2, 2, 3);
      }
      break;
    }
    case BlockId.LeverOff:
    case BlockId.LeverOn: {
      ctx.fillStyle = '#64748b';
      ctx.fillRect(4, 12, 8, 4);
      ctx.fillStyle = '#785028';
      if (id === BlockId.LeverOn) {
        ctx.fillRect(9, 6, 3, 7);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(10, 5, 2, 2);
      } else {
        ctx.fillRect(4, 6, 3, 7);
      }
      break;
    }
    case BlockId.StoneButtonOff:
    case BlockId.StoneButtonOn: {
      ctx.fillStyle = '#9ca3af';
      ctx.fillRect(4, id === BlockId.StoneButtonOn ? 12 : 9, 8, id === BlockId.StoneButtonOn ? 4 : 6);
      ctx.fillStyle = '#d1d5db';
      ctx.fillRect(5, id === BlockId.StoneButtonOn ? 12 : 9, 6, 1);
      break;
    }
    case BlockId.PressurePlateOff:
    case BlockId.PressurePlateOn: {
      ctx.fillStyle = id === BlockId.PressurePlateOn ? '#ef4444' : '#94a3b8';
      ctx.fillRect(1, id === BlockId.PressurePlateOn ? 14 : 12, 14, id === BlockId.PressurePlateOn ? 2 : 4);
      break;
    }
    case BlockId.RepeaterOff:
    case BlockId.RepeaterOn: {
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(0, 11, 16, 5);
      ctx.fillStyle = id === BlockId.RepeaterOn ? '#ef4444' : '#641e1e';
      ctx.fillRect(3, 6, 2, 6);
      ctx.fillRect(11, 6, 2, 6);
      ctx.fillStyle = id === BlockId.RepeaterOn ? '#fca5a5' : '#475569';
      ctx.fillRect(5, 11, 6, 2);
      break;
    }
    case BlockId.ComparatorOff:
    case BlockId.ComparatorOn: {
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(0, 11, 16, 5);
      ctx.fillStyle = id === BlockId.ComparatorOn ? '#ef4444' : '#641e1e';
      ctx.fillRect(3, 6, 2, 6);
      ctx.fillRect(7, 5, 2, 7);
      ctx.fillRect(11, 6, 2, 6);
      break;
    }
    case BlockId.Piston:
    case BlockId.StickyPiston: {
      ctx.drawImage(drawBlockTexture(BlockId.Cobblestone), 0, 0);
      ctx.fillStyle = '#b08b55';
      ctx.fillRect(12, 0, 4, 16);
      if (id === BlockId.StickyPiston) {
        ctx.fillStyle = '#4ade80';
        ctx.fillRect(14, 1, 2, 14);
      }
      break;
    }
    case BlockId.PistonHead: {
      ctx.fillStyle = '#785028';
      ctx.fillRect(0, 6, 12, 4);
      ctx.fillStyle = '#b08b55';
      ctx.fillRect(12, 0, 4, 16);
      break;
    }
    case BlockId.Dispenser:
    case BlockId.Dropper: {
      ctx.drawImage(drawBlockTexture(BlockId.Cobblestone), 0, 0);
      ctx.fillStyle = '#18181b';
      if (id === BlockId.Dispenser) {
        ctx.fillRect(5, 4, 6, 5);
        ctx.fillRect(7, 9, 2, 4);
      } else {
        ctx.fillRect(6, 5, 4, 4);
        ctx.fillRect(7, 10, 2, 2);
      }
      break;
    }
    case BlockId.Hopper: {
      ctx.fillStyle = '#475569';
      ctx.fillRect(1, 2, 14, 5);
      ctx.fillRect(4, 7, 8, 5);
      ctx.fillRect(6, 12, 4, 4);
      ctx.fillStyle = '#64748b';
      ctx.fillRect(2, 2, 12, 2);
      break;
    }
    case BlockId.Observer: {
      ctx.drawImage(drawBlockTexture(BlockId.Cobblestone), 0, 0);
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(3, 4, 3, 3);
      ctx.fillRect(10, 4, 3, 3);
      ctx.fillRect(5, 10, 6, 3);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(0, 7, 2, 2);
      break;
    }
    case BlockId.RedstoneLampOff: {
      fillNoise(ctx, ['#573b23', '#472f1b', '#6b492c'], 430);
      ctx.fillStyle = '#301d10';
      ctx.fillRect(0, 0, 16, 1);
      ctx.fillRect(0, 15, 16, 1);
      ctx.fillRect(0, 0, 1, 16);
      ctx.fillRect(15, 0, 1, 16);
      break;
    }
    case BlockId.RedstoneLampOn: {
      fillNoise(ctx, ['#fde047', '#facc15', '#fef08a'], 431);
      ctx.fillStyle = '#a16207';
      ctx.fillRect(0, 0, 16, 1);
      ctx.fillRect(0, 15, 16, 1);
      ctx.fillRect(0, 0, 1, 16);
      ctx.fillRect(15, 0, 1, 16);
      break;
    }
    default:
      break;
  }

  return c;
}

export function getBlockTexture(id: BlockId): HTMLCanvasElement {
  let cached = blockCanvasCache.get(id);
  if (!cached) {
    cached = drawBlockTexture(id);
    blockCanvasCache.set(id, cached);
  }
  return cached;
}

function drawTool(
  ctx: CanvasRenderingContext2D,
  kind: 'pickaxe' | 'axe' | 'shovel' | 'sword' | 'hoe',
  headColor: string,
  highlightColor: string
) {
  const handle = '#754e29';
  const handleDark = '#523419';

  if (kind === 'pickaxe') {
    for (let i = 2; i <= 11; i++) {
      ctx.fillStyle = i % 2 === 0 ? handle : handleDark;
      ctx.fillRect(i, 15 - i, 2, 2);
    }
    ctx.fillStyle = headColor;
    ctx.fillRect(5, 2, 7, 2);
    ctx.fillRect(11, 3, 3, 2);
    ctx.fillRect(12, 5, 2, 6);
    ctx.fillRect(3, 3, 2, 1);
    ctx.fillStyle = highlightColor;
    ctx.fillRect(6, 2, 5, 1);
    ctx.fillRect(12, 4, 1, 5);
  } else if (kind === 'axe') {
    for (let i = 2; i <= 12; i++) {
      ctx.fillStyle = i % 2 === 0 ? handle : handleDark;
      ctx.fillRect(i, 15 - i, 2, 2);
    }
    ctx.fillStyle = headColor;
    ctx.fillRect(7, 2, 6, 4);
    ctx.fillRect(9, 6, 4, 3);
    ctx.fillStyle = highlightColor;
    ctx.fillRect(8, 2, 4, 1);
    ctx.fillRect(12, 3, 1, 5);
  } else if (kind === 'shovel') {
    for (let i = 2; i <= 10; i++) {
      ctx.fillStyle = i % 2 === 0 ? handle : handleDark;
      ctx.fillRect(i, 15 - i, 2, 2);
    }
    ctx.fillStyle = headColor;
    ctx.fillRect(9, 2, 5, 5);
    ctx.fillRect(10, 1, 4, 2);
    ctx.fillStyle = highlightColor;
    ctx.fillRect(10, 2, 3, 2);
  } else if (kind === 'hoe') {
    for (let i = 2; i <= 11; i++) {
      ctx.fillStyle = i % 2 === 0 ? handle : handleDark;
      ctx.fillRect(i, 15 - i, 2, 2);
    }
    ctx.fillStyle = headColor;
    ctx.fillRect(6, 2, 7, 2);
    ctx.fillRect(11, 4, 2, 2);
    ctx.fillStyle = highlightColor;
    ctx.fillRect(7, 2, 5, 1);
  } else if (kind === 'sword') {
    ctx.fillStyle = handle;
    ctx.fillRect(2, 12, 2, 2);
    ctx.fillRect(3, 11, 2, 2);
    ctx.fillStyle = '#4e351e';
    ctx.fillRect(3, 8, 2, 2);
    ctx.fillRect(6, 11, 2, 2);
    ctx.fillRect(4, 9, 3, 3);
    for (let i = 5; i <= 13; i++) {
      ctx.fillStyle = headColor;
      ctx.fillRect(i, 15 - i, 2, 2);
      ctx.fillStyle = highlightColor;
      ctx.fillRect(i, 14 - i, 1, 1);
    }
    ctx.fillStyle = highlightColor;
    ctx.fillRect(13, 1, 2, 2);
  }
}

function drawArmor(
  ctx: CanvasRenderingContext2D,
  part: 'helmet' | 'chestplate' | 'leggings' | 'boots',
  base: string,
  highlight: string,
  dark: string
) {
  if (part === 'helmet') {
    ctx.fillStyle = base;
    ctx.fillRect(3, 3, 10, 9);
    ctx.clearRect(5, 8, 6, 4);
    ctx.fillStyle = highlight;
    ctx.fillRect(4, 3, 8, 2);
    ctx.fillStyle = dark;
    ctx.fillRect(3, 10, 2, 2);
    ctx.fillRect(11, 10, 2, 2);
  } else if (part === 'chestplate') {
    ctx.fillStyle = base;
    ctx.fillRect(2, 3, 12, 10);
    ctx.clearRect(6, 3, 4, 2);
    ctx.clearRect(2, 7, 2, 6);
    ctx.clearRect(12, 7, 2, 6);
    ctx.fillStyle = highlight;
    ctx.fillRect(4, 4, 8, 2);
    ctx.fillStyle = dark;
    ctx.fillRect(4, 11, 8, 2);
  } else if (part === 'leggings') {
    ctx.fillStyle = base;
    ctx.fillRect(3, 2, 10, 4);
    ctx.fillRect(3, 6, 4, 8);
    ctx.fillRect(9, 6, 4, 8);
    ctx.fillStyle = highlight;
    ctx.fillRect(4, 3, 8, 1);
    ctx.fillStyle = dark;
    ctx.fillRect(3, 12, 4, 2);
    ctx.fillRect(9, 12, 4, 2);
  } else {
    ctx.fillStyle = base;
    ctx.fillRect(2, 7, 5, 6);
    ctx.fillRect(9, 7, 5, 6);
    ctx.fillStyle = highlight;
    ctx.fillRect(3, 7, 3, 2);
    ctx.fillRect(10, 7, 3, 2);
    ctx.fillStyle = dark;
    ctx.fillRect(2, 11, 5, 2);
    ctx.fillRect(9, 11, 5, 2);
  }
}

function drawItemTexture(id: string): HTMLCanvasElement {
  const overrideItems = new Set(['wheat_seeds', 'carrot', 'potato', 'beetroot_seeds', 'nether_wart', 'redstone', 'wither_skull']);
  if (!overrideItems.has(id)) {
    for (const def of Object.values(BLOCK_DEFS)) {
      if (def.itemId === id && def.id !== BlockId.Air) {
        const [c, ctx] = createCanvas16();
        ctx.drawImage(getBlockTexture(def.id), 0, 0);
        return c;
      }
    }
  }

  const [c, ctx] = createCanvas16();

  const matColors: Record<string, [string, string, string]> = {
    wood: ['#9e7540', '#c2985d', '#6d4e27'],
    stone: ['#8a8a8a', '#b2b2b2', '#5b5b5b'],
    iron: ['#c6ccd2', '#eef4fa', '#848b92'],
    gold: ['#f0c126', '#fff078', '#b5840e'],
    diamond: ['#42dce6', '#a4faff', '#1f9aa6'],
    netherite: ['#4c444c', '#7a6f7a', '#2b252b'],
    leather: ['#9e5b34', '#c17a4f', '#6b3b1e'],
  };

  for (const mat of ['wood', 'stone', 'iron', 'gold', 'diamond', 'netherite'] as const) {
    for (const kind of ['pickaxe', 'axe', 'shovel', 'sword', 'hoe'] as const) {
      if (id === `${mat}_${kind}`) {
        const [base, hi] = matColors[mat];
        drawTool(ctx, kind, base, hi);
        return c;
      }
    }
  }

  for (const mat of ['leather', 'iron', 'gold', 'diamond', 'netherite'] as const) {
    for (const part of ['helmet', 'chestplate', 'leggings', 'boots'] as const) {
      if (id === `${mat}_${part}`) {
        const [base, hi, dark] = matColors[mat];
        drawArmor(ctx, part, base, hi, dark);
        return c;
      }
    }
  }

  switch (id) {
    case 'bedrock':
      ctx.drawImage(getBlockTexture(BlockId.Bedrock), 0, 0);
      break;
    case 'stick':
      for (let i = 3; i <= 12; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#7b532b' : '#5e3c1b';
        ctx.fillRect(i, 15 - i, 2, 2);
      }
      break;
    case 'flint':
      ctx.fillStyle = '#33363b';
      ctx.fillRect(4, 4, 8, 9);
      ctx.fillStyle = '#5c626b';
      ctx.fillRect(5, 5, 4, 4);
      break;
    case 'flint_and_steel':
      ctx.fillStyle = '#c5ccd4';
      ctx.fillRect(3, 4, 4, 8);
      ctx.fillRect(5, 3, 5, 2);
      ctx.fillStyle = '#40444a';
      ctx.fillRect(9, 7, 4, 5);
      ctx.fillStyle = '#ff981a';
      ctx.fillRect(8, 5, 2, 2);
      break;
    case 'coal':
      ctx.fillStyle = '#1f1f22';
      ctx.fillRect(4, 3, 8, 10);
      ctx.fillRect(3, 5, 10, 6);
      ctx.fillStyle = '#3a3a40';
      ctx.fillRect(5, 4, 4, 3);
      break;
    case 'raw_iron':
      ctx.fillStyle = '#b4876c';
      ctx.fillRect(4, 4, 8, 8);
      ctx.fillStyle = '#e0b79d';
      ctx.fillRect(5, 5, 4, 3);
      break;
    case 'raw_gold':
      ctx.fillStyle = '#d49a1a';
      ctx.fillRect(4, 4, 8, 8);
      ctx.fillStyle = '#ffe052';
      ctx.fillRect(5, 5, 4, 3);
      break;
    case 'gold_nugget':
      ctx.fillStyle = '#f2c729';
      ctx.fillRect(5, 5, 6, 6);
      ctx.fillStyle = '#fff085';
      ctx.fillRect(6, 6, 3, 3);
      break;
    case 'iron_ingot':
    case 'gold_ingot':
    case 'netherite_ingot':
    case 'netherite_scrap': {
      const col = id === 'iron_ingot' ? '#cfd5dc' : id === 'gold_ingot' ? '#f2c729' : id === 'netherite_ingot' ? '#4d444d' : '#63483f';
      const hi = id === 'iron_ingot' ? '#f5f8fc' : id === 'gold_ingot' ? '#fff085' : id === 'netherite_ingot' ? '#7a6c7a' : '#8a665a';
      const sh = id === 'iron_ingot' ? '#8c949e' : id === 'gold_ingot' ? '#b88812' : '#292229';
      ctx.fillStyle = sh;
      ctx.fillRect(3, 6, 10, 5);
      ctx.fillStyle = col;
      ctx.fillRect(4, 5, 8, 4);
      ctx.fillStyle = hi;
      ctx.fillRect(5, 5, 6, 2);
      break;
    }
    case 'diamond':
      ctx.fillStyle = '#2abec9';
      ctx.fillRect(4, 3, 8, 10);
      ctx.fillRect(3, 5, 10, 6);
      ctx.fillStyle = '#8ef8ff';
      ctx.fillRect(5, 4, 5, 4);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(6, 5, 2, 2);
      break;
    case 'nether_quartz':
      ctx.fillStyle = '#ebe6df';
      ctx.fillRect(4, 3, 8, 10);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(5, 4, 4, 5);
      break;
    case 'glowstone_dust':
      fillNoise(ctx, ['#f5be42', '#ffe570', '#d48d1c'], 910, 4, 4, 8, 8);
      break;
    case 'blaze_rod':
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(7, 2, 2, 12);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(7, 3, 1, 10);
      break;
    case 'blaze_powder':
      fillNoise(ctx, ['#f97316', '#facc15', '#ea580c'], 911, 4, 5, 8, 7);
      break;
    case 'magma_cream':
      ctx.fillStyle = '#ea580c';
      ctx.fillRect(4, 4, 8, 8);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(5, 5, 4, 4);
      break;
    case 'ghast_tear':
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(6, 4, 4, 8);
      ctx.fillRect(5, 7, 6, 4);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(6, 5, 2, 3);
      break;
    case 'wither_skull':
      ctx.fillStyle = '#292524';
      ctx.fillRect(3, 3, 10, 10);
      ctx.fillStyle = '#78716c';
      ctx.fillRect(5, 7, 2, 2);
      ctx.fillRect(9, 7, 2, 2);
      break;
    case 'ender_pearl':
      ctx.fillStyle = '#0f4c43';
      ctx.fillRect(4, 4, 8, 8);
      ctx.fillStyle = '#14b8a6';
      ctx.fillRect(5, 5, 6, 6);
      ctx.fillStyle = '#99f6e4';
      ctx.fillRect(6, 6, 2, 2);
      break;
    case 'ender_eye':
      ctx.fillStyle = '#10b981';
      ctx.fillRect(4, 4, 8, 8);
      ctx.fillStyle = '#a7f3d0';
      ctx.fillRect(5, 5, 6, 6);
      ctx.fillStyle = '#064e3b';
      ctx.fillRect(7, 5, 2, 6);
      break;
    case 'chorus_fruit':
      ctx.fillStyle = '#9333ea';
      ctx.fillRect(4, 4, 8, 8);
      ctx.fillStyle = '#d8b4fe';
      ctx.fillRect(5, 5, 4, 4);
      break;
    case 'clay_ball':
      ctx.fillStyle = '#9aa3b2';
      ctx.fillRect(4, 4, 8, 8);
      ctx.fillStyle = '#bac3d1';
      ctx.fillRect(5, 5, 3, 3);
      break;
    case 'brick':
      ctx.fillStyle = '#9e4736';
      ctx.fillRect(2, 6, 12, 5);
      ctx.fillStyle = '#c2604c';
      ctx.fillRect(3, 6, 10, 2);
      break;
    case 'leather':
      ctx.fillStyle = '#9c5832';
      ctx.fillRect(3, 3, 10, 10);
      ctx.fillStyle = '#bd7448';
      ctx.fillRect(4, 4, 6, 5);
      break;
    case 'wool':
      fillNoise(ctx, ['#f3f3f3', '#e5e5e5', '#ffffff'], 701, 2, 2, 12, 12);
      break;
    case 'string':
      ctx.fillStyle = '#e8ecf0';
      ctx.fillRect(3, 11, 3, 2);
      ctx.fillRect(5, 8, 4, 3);
      ctx.fillRect(8, 5, 3, 3);
      ctx.fillRect(10, 3, 3, 2);
      break;
    case 'bone':
      ctx.fillStyle = '#ebe6d8';
      ctx.fillRect(4, 4, 2, 8);
      ctx.fillRect(5, 5, 6, 2);
      ctx.fillRect(10, 4, 2, 8);
      break;
    case 'gunpowder':
      fillNoise(ctx, ['#4a4a4a', '#636363', '#363636'], 702, 4, 5, 8, 7);
      break;
    case 'feather':
      ctx.fillStyle = '#f2f5f7';
      ctx.fillRect(5, 3, 6, 8);
      ctx.fillRect(4, 11, 2, 3);
      ctx.fillStyle = '#ccd5dc';
      ctx.fillRect(7, 4, 1, 8);
      break;
    case 'apple':
      ctx.fillStyle = '#d42626';
      ctx.fillRect(4, 5, 8, 8);
      ctx.fillRect(5, 4, 6, 9);
      ctx.fillStyle = '#ff6b6b';
      ctx.fillRect(5, 6, 2, 3);
      ctx.fillStyle = '#5c3b1e';
      ctx.fillRect(7, 2, 2, 3);
      ctx.fillStyle = '#4ea62b';
      ctx.fillRect(9, 2, 2, 2);
      break;
    case 'raw_beef':
    case 'cooked_beef':
    case 'raw_porkchop':
    case 'cooked_porkchop':
    case 'raw_chicken':
    case 'cooked_chicken':
    case 'rotten_flesh': {
      const isCooked = id.startsWith('cooked');
      const isRotten = id === 'rotten_flesh';
      const base = isRotten ? '#6f853a' : isCooked ? '#7d4423' : '#d65d5d';
      const hi = isRotten ? '#92ab4f' : isCooked ? '#a35d35' : '#f29b9b';
      ctx.fillStyle = base;
      ctx.fillRect(3, 5, 10, 7);
      ctx.fillStyle = hi;
      ctx.fillRect(4, 6, 6, 3);
      break;
    }
    case 'water_bucket':
    case 'lava_bucket': {
      ctx.fillStyle = '#9aa1a8';
      ctx.fillRect(4, 5, 8, 9);
      ctx.fillStyle = '#cfd6de';
      ctx.fillRect(5, 5, 6, 2);
      ctx.fillStyle = id === 'water_bucket' ? '#2c76e0' : '#f56c18';
      ctx.fillRect(5, 6, 6, 3);
      break;
    }
    case 'raw_copper':
      ctx.fillStyle = '#c46835';
      ctx.fillRect(4, 4, 8, 8);
      ctx.fillStyle = '#3ea68b';
      ctx.fillRect(5, 5, 3, 3);
      ctx.fillStyle = '#f0945b';
      ctx.fillRect(8, 7, 3, 3);
      break;
    case 'copper_ingot':
      ctx.fillStyle = '#944a24';
      ctx.fillRect(3, 6, 10, 5);
      ctx.fillStyle = '#cf6d3a';
      ctx.fillRect(4, 5, 8, 4);
      ctx.fillStyle = '#f29a6b';
      ctx.fillRect(5, 5, 6, 2);
      break;
    case 'redstone':
      fillNoise(ctx, ['#dc2626', '#ef4444', '#991b1b'], 920, 4, 5, 8, 7);
      break;
    case 'lapis_lazuli':
      ctx.fillStyle = '#1d4ed8';
      ctx.fillRect(4, 4, 8, 8);
      ctx.fillStyle = '#60a5fa';
      ctx.fillRect(5, 5, 4, 4);
      break;
    case 'emerald':
      ctx.fillStyle = '#16a34a';
      ctx.fillRect(5, 3, 6, 10);
      ctx.fillRect(4, 5, 8, 6);
      ctx.fillStyle = '#86efac';
      ctx.fillRect(6, 4, 3, 5);
      break;
    case 'bone_meal':
      fillNoise(ctx, ['#f1f5f9', '#e2e8f0', '#ffffff'], 921, 4, 5, 8, 7);
      break;
    case 'wheat_seeds':
    case 'beetroot_seeds':
    case 'pumpkin_seeds':
    case 'melon_seeds': {
      ctx.fillStyle = id === 'wheat_seeds' ? '#84cc16' : id === 'beetroot_seeds' ? '#92400e' : id === 'pumpkin_seeds' ? '#fef3c7' : '#1e293b';
      ctx.fillRect(4, 5, 2, 3);
      ctx.fillRect(9, 4, 2, 3);
      ctx.fillRect(6, 9, 2, 3);
      ctx.fillRect(10, 10, 2, 3);
      break;
    }
    case 'wheat':
      ctx.fillStyle = '#eab308';
      ctx.fillRect(4, 4, 2, 8);
      ctx.fillRect(7, 3, 2, 9);
      ctx.fillRect(10, 4, 2, 8);
      ctx.fillStyle = '#ca8a04';
      ctx.fillRect(4, 10, 8, 2);
      break;
    case 'bread':
      ctx.fillStyle = '#b45309';
      ctx.fillRect(2, 6, 12, 5);
      ctx.fillStyle = '#d97706';
      ctx.fillRect(3, 5, 10, 4);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(5, 6, 2, 2);
      ctx.fillRect(9, 6, 2, 2);
      break;
    case 'carrot':
      ctx.fillStyle = '#16a34a';
      ctx.fillRect(10, 2, 3, 3);
      ctx.fillStyle = '#f97316';
      for (let i = 0; i < 7; i++) ctx.fillRect(4 + i, 10 - i, 3, 3);
      break;
    case 'potato':
    case 'baked_potato':
      ctx.fillStyle = id === 'baked_potato' ? '#b45309' : '#d4a359';
      ctx.fillRect(4, 5, 8, 7);
      ctx.fillStyle = id === 'baked_potato' ? '#facc15' : '#e5c07b';
      ctx.fillRect(6, 6, 4, 3);
      break;
    case 'beetroot':
      ctx.fillStyle = '#16a34a';
      ctx.fillRect(6, 2, 4, 3);
      ctx.fillStyle = '#991b1b';
      ctx.fillRect(5, 5, 6, 7);
      ctx.fillRect(7, 12, 2, 2);
      break;
    case 'pumpkin_pie':
      ctx.fillStyle = '#d97706';
      ctx.fillRect(3, 6, 10, 6);
      ctx.fillStyle = '#f97316';
      ctx.fillRect(4, 5, 8, 5);
      ctx.fillStyle = '#fef3c7';
      ctx.fillRect(7, 6, 2, 2);
      break;
    case 'melon_slice':
      ctx.fillStyle = '#15803d';
      ctx.fillRect(3, 10, 10, 3);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(4, 5, 8, 6);
      ctx.fillStyle = '#111827';
      ctx.fillRect(6, 7, 1, 1);
      ctx.fillRect(9, 8, 1, 1);
      break;
    case 'cake':
      ctx.fillStyle = '#b45309';
      ctx.fillRect(2, 8, 12, 6);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(2, 5, 12, 4);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(4, 5, 2, 2);
      ctx.fillRect(10, 5, 2, 2);
      break;
    case 'golden_apple':
      ctx.fillStyle = '#eab308';
      ctx.fillRect(4, 5, 8, 8);
      ctx.fillRect(5, 4, 6, 9);
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(5, 6, 2, 3);
      ctx.fillStyle = '#5c3b1e';
      ctx.fillRect(7, 2, 2, 3);
      break;
    case 'nether_wart':
      ctx.fillStyle = '#991b1b';
      ctx.fillRect(4, 5, 3, 7);
      ctx.fillRect(8, 4, 4, 8);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(5, 5, 2, 3);
      ctx.fillRect(9, 4, 2, 3);
      break;
    case 'bow':
      ctx.fillStyle = '#754e29';
      ctx.fillRect(9, 2, 3, 2);
      ctx.fillRect(11, 4, 2, 8);
      ctx.fillRect(9, 12, 3, 2);
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(5, 3, 1, 10);
      ctx.fillRect(6, 2, 3, 1);
      ctx.fillRect(6, 13, 3, 1);
      break;
    case 'crossbow':
      ctx.fillStyle = '#754e29';
      ctx.fillRect(3, 6, 10, 3);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(9, 2, 2, 12);
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(11, 6, 3, 2);
      break;
    case 'arrow':
      ctx.fillStyle = '#754e29';
      for (let i = 3; i <= 11; i++) ctx.fillRect(i, 15 - i, 1, 1);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(11, 2, 3, 3);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(2, 11, 3, 3);
      break;
    case 'trident':
      ctx.fillStyle = '#0d9488';
      for (let i = 2; i <= 11; i++) ctx.fillRect(i, 15 - i, 2, 2);
      ctx.fillStyle = '#5eead4';
      ctx.fillRect(9, 2, 2, 4);
      ctx.fillRect(12, 2, 2, 5);
      ctx.fillRect(12, 5, 3, 2);
      break;
    case 'shield':
      ctx.fillStyle = '#785028';
      ctx.fillRect(3, 2, 10, 12);
      ctx.fillStyle = '#94a3b8';
      ctx.fillRect(3, 2, 10, 1);
      ctx.fillRect(3, 13, 10, 1);
      ctx.fillRect(3, 2, 1, 12);
      ctx.fillRect(12, 2, 1, 12);
      ctx.fillStyle = '#b45309';
      ctx.fillRect(7, 6, 2, 4);
      break;
    case 'shears':
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(7, 2, 3, 6);
      ctx.fillRect(10, 4, 3, 5);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(3, 9, 4, 4);
      ctx.fillRect(8, 10, 4, 4);
      break;
    case 'fishing_rod':
      ctx.fillStyle = '#754e29';
      for (let i = 2; i <= 11; i++) ctx.fillRect(i, 15 - i, 1, 2);
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(11, 4, 1, 8);
      ctx.fillRect(10, 11, 2, 2);
      break;
    case 'raw_cod':
    case 'cooked_cod':
    case 'raw_salmon':
    case 'cooked_salmon':
    case 'tropical_fish':
    case 'pufferfish': {
      const col =
        id === 'cooked_cod' ? '#b45309' :
        id === 'raw_salmon' ? '#dc2626' :
        id === 'cooked_salmon' ? '#c2410c' :
        id === 'tropical_fish' ? '#f97316' :
        id === 'pufferfish' ? '#eab308' : '#94a3b8';
      ctx.fillStyle = col;
      ctx.fillRect(3, 5, 9, 6);
      ctx.fillRect(12, 4, 2, 8);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(4, 7, 2, 2);
      break;
    }
    case 'book':
    case 'enchanted_book':
      ctx.fillStyle = id === 'enchanted_book' ? '#7c3aed' : '#78350f';
      ctx.fillRect(3, 3, 10, 11);
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(4, 4, 8, 2);
      if (id === 'enchanted_book') {
        ctx.fillStyle = '#facc15';
        ctx.fillRect(6, 7, 4, 3);
      }
      break;
    case 'glass_bottle':
      ctx.fillStyle = '#bae6fd';
      ctx.fillRect(6, 2, 4, 3);
      ctx.fillRect(4, 5, 8, 9);
      ctx.fillStyle = '#e0f2fe';
      ctx.fillRect(5, 6, 2, 6);
      break;
    case 'potion':
      ctx.fillStyle = '#bae6fd';
      ctx.fillRect(6, 2, 4, 3);
      ctx.fillRect(4, 5, 8, 9);
      ctx.fillStyle = '#ec4899';
      ctx.fillRect(5, 7, 6, 6);
      break;
    case 'nether_star':
      ctx.fillStyle = '#fef08a';
      ctx.fillRect(7, 1, 2, 14);
      ctx.fillRect(1, 7, 14, 2);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(5, 5, 6, 6);
      break;
    case 'saddle':
      ctx.fillStyle = '#9a3412';
      ctx.fillRect(3, 5, 10, 6);
      ctx.fillStyle = '#78716c';
      ctx.fillRect(4, 11, 2, 3);
      ctx.fillRect(10, 11, 2, 3);
      break;
    case 'nautilus_shell':
      ctx.fillStyle = '#fde68a';
      ctx.fillRect(4, 4, 8, 8);
      ctx.fillStyle = '#f97316';
      ctx.fillRect(5, 5, 4, 4);
      break;
    case 'prismarine_shard':
      ctx.fillStyle = '#2dd4bf';
      ctx.fillRect(5, 3, 6, 10);
      ctx.fillStyle = '#99f6e4';
      ctx.fillRect(6, 4, 3, 5);
      break;
    case 'scute':
      ctx.fillStyle = '#16a34a';
      ctx.fillRect(4, 4, 8, 8);
      ctx.fillStyle = '#4ade80';
      ctx.fillRect(5, 5, 4, 4);
      break;
    case 'honeycomb':
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(4, 4, 8, 8);
      ctx.fillStyle = '#fde047';
      ctx.fillRect(5, 5, 3, 3);
      ctx.fillRect(8, 8, 3, 3);
      break;
    case 'honey_bottle':
      ctx.fillStyle = '#bae6fd';
      ctx.fillRect(6, 2, 4, 3);
      ctx.fillRect(4, 5, 8, 9);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(5, 7, 6, 6);
      break;
    case 'red_dye':
    case 'blue_dye':
    case 'yellow_dye':
    case 'green_dye':
    case 'pink_dye':
    case 'white_dye':
    case 'black_dye': {
      const col =
        id === 'red_dye' ? '#ef4444' :
        id === 'blue_dye' ? '#2563eb' :
        id === 'yellow_dye' ? '#eab308' :
        id === 'green_dye' ? '#16a34a' :
        id === 'pink_dye' ? '#f472b6' :
        id === 'white_dye' ? '#f8fafc' : '#1f2937';
      fillNoise(ctx, [col, col, '#94a3b8'], 955, 4, 4, 8, 8);
      break;
    }
    default:
      fillNoise(ctx, ['#aa44aa', '#cc66cc'], 999, 4, 4, 8, 8);
      break;
  }

  return c;
}

export function getItemTexture(id: string): HTMLCanvasElement {
  let cached = itemCanvasCache.get(id);
  if (!cached) {
    cached = drawItemTexture(id);
    itemCanvasCache.set(id, cached);
  }
  return cached;
}

export function getItemDataUrl(id: string): string {
  let url = itemDataUrlCache.get(id);
  if (!url) {
    url = getItemTexture(id).toDataURL();
    itemDataUrlCache.set(id, url);
  }
  return url;
}

export function getCrackTexture(stage: number): HTMLCanvasElement {
  if (crackCanvasCache.length === 0) {
    for (let s = 0; s < 10; s++) {
      const [c, ctx] = createCanvas16();
      ctx.fillStyle = 'rgba(0,0,0,0.65)';
      const lines = Math.min(12, 2 + s * 2);
      const rng = seededRand(800 + s * 37);
      const cx = 8;
      const cy = 8;
      for (let i = 0; i < lines; i++) {
        let px = cx;
        let py = cy;
        const dx = rng() * 2 - 1;
        const dy = rng() * 2 - 1;
        for (let step = 0; step < 3 + Math.floor(s * 0.7); step++) {
          px += dx;
          py += dy;
          const ix = Math.max(0, Math.min(15, Math.round(px)));
          const iy = Math.max(0, Math.min(15, Math.round(py)));
          ctx.fillRect(ix, iy, 1, 1);
        }
      }
      crackCanvasCache.push(c);
    }
  }
  const idx = Math.max(0, Math.min(9, stage));
  return crackCanvasCache[idx];
}
