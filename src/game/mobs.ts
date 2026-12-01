import {
  BlockId,
  Difficulty,
  DimensionId,
  EndCrystalEntity,
  EnderDragonState,
  MobEntity,
  MobType,
  ProjectileEntity,
  VillagerProfession,
  WitherState,
} from './types';
import { getBlockDef } from './blocks';
import { END_ISLAND_Y, World } from './worldGen';
import { isNightTime } from './lighting';

let nextUid = 100;
export function allocUid(): number {
  return nextUid++;
}

export interface MobTargetPlayer {
  id: string;
  x: number;
  y: number;
  width: number;
  height: number;
  dim: DimensionId;
  hp: number;
  isCreative: boolean;
  wearsGold: boolean;
  invisible?: boolean;
}

export interface MobSpec {
  hostile: boolean;
  flying?: boolean;
  aquatic?: boolean;
  width: number;
  height: number;
  maxHp: number;
  speed: number;
  damage: number;
  drops: { id: string; min: number; max: number }[];
}

export const MOB_SPECS: Record<MobType, MobSpec> = {
  [MobType.Zombie]: {
    hostile: true,
    width: 0.65,
    height: 1.75,
    maxHp: 20,
    speed: 2.8,
    damage: 3,
    drops: [{ id: 'rotten_flesh', min: 1, max: 2 }],
  },
  [MobType.Skeleton]: {
    hostile: true,
    width: 0.65,
    height: 1.75,
    maxHp: 18,
    speed: 2.5,
    damage: 3,
    drops: [{ id: 'bone', min: 1, max: 2 }],
  },
  [MobType.Spider]: {
    hostile: true,
    width: 1.15,
    height: 0.78,
    maxHp: 16,
    speed: 3.9,
    damage: 2.5,
    drops: [{ id: 'string', min: 1, max: 2 }],
  },
  [MobType.Creeper]: {
    hostile: true,
    width: 0.65,
    height: 1.65,
    maxHp: 20,
    speed: 2.6,
    damage: 12,
    drops: [{ id: 'gunpowder', min: 1, max: 2 }],
  },
  [MobType.Enderman]: {
    hostile: true,
    width: 0.68,
    height: 2.55,
    maxHp: 32,
    speed: 4.1,
    damage: 5,
    drops: [{ id: 'ender_pearl', min: 1, max: 2 }],
  },
  [MobType.Cow]: {
    hostile: false,
    width: 1.05,
    height: 1.2,
    maxHp: 10,
    speed: 1.7,
    damage: 0,
    drops: [
      { id: 'raw_beef', min: 1, max: 2 },
      { id: 'leather', min: 1, max: 2 },
    ],
  },
  [MobType.Pig]: {
    hostile: false,
    width: 0.95,
    height: 0.85,
    maxHp: 10,
    speed: 1.8,
    damage: 0,
    drops: [{ id: 'raw_porkchop', min: 1, max: 2 }],
  },
  [MobType.Sheep]: {
    hostile: false,
    width: 0.95,
    height: 1.1,
    maxHp: 8,
    speed: 1.7,
    damage: 0,
    drops: [{ id: 'wool', min: 1, max: 2 }],
  },
  [MobType.Chicken]: {
    hostile: false,
    width: 0.55,
    height: 0.72,
    maxHp: 4,
    speed: 2.1,
    damage: 0,
    drops: [
      { id: 'raw_chicken', min: 1, max: 1 },
      { id: 'feather', min: 1, max: 2 },
    ],
  },
  [MobType.Villager]: {
    hostile: false,
    width: 0.65,
    height: 1.8,
    maxHp: 20,
    speed: 2.0,
    damage: 0,
    drops: [{ id: 'apple', min: 0, max: 1 }],
  },
  // Nether Mobs
  [MobType.ZombiePiglin]: {
    hostile: false, // Neutral until provoked
    width: 0.65,
    height: 1.75,
    maxHp: 22,
    speed: 3.1,
    damage: 4,
    drops: [
      { id: 'gold_nugget', min: 1, max: 3 },
      { id: 'rotten_flesh', min: 1, max: 1 },
    ],
  },
  [MobType.Piglin]: {
    hostile: true,
    width: 0.65,
    height: 1.75,
    maxHp: 18,
    speed: 3.2,
    damage: 4,
    drops: [
      { id: 'gold_nugget', min: 1, max: 2 },
      { id: 'gold_ingot', min: 0, max: 1 },
    ],
  },
  [MobType.Ghast]: {
    hostile: true,
    flying: true,
    width: 2.1,
    height: 2.1,
    maxHp: 14,
    speed: 2.4,
    damage: 6,
    drops: [
      { id: 'gunpowder', min: 1, max: 2 },
      { id: 'ghast_tear', min: 1, max: 1 },
    ],
  },
  [MobType.MagmaCube]: {
    hostile: true,
    width: 1.0,
    height: 0.95,
    maxHp: 16,
    speed: 2.8,
    damage: 3.5,
    drops: [{ id: 'magma_cream', min: 1, max: 2 }],
  },
  [MobType.Blaze]: {
    hostile: true,
    flying: true,
    width: 0.75,
    height: 1.65,
    maxHp: 20,
    speed: 2.7,
    damage: 4,
    drops: [{ id: 'blaze_rod', min: 1, max: 2 }],
  },
  [MobType.WitherSkeleton]: {
    hostile: true,
    width: 0.72,
    height: 2.15,
    maxHp: 24,
    speed: 3.3,
    damage: 5.5,
    drops: [
      { id: 'coal', min: 1, max: 2 },
      { id: 'bone', min: 1, max: 2 },
      { id: 'wither_skull', min: 0, max: 1 },
    ],
  },
  // New Friendly & Neutral Mobs
  [MobType.Horse]: {
    hostile: false,
    width: 1.2,
    height: 1.45,
    maxHp: 22,
    speed: 4.5,
    damage: 0,
    drops: [{ id: 'leather', min: 1, max: 2 }],
  },
  [MobType.Donkey]: {
    hostile: false,
    width: 1.1,
    height: 1.3,
    maxHp: 18,
    speed: 3.6,
    damage: 0,
    drops: [{ id: 'leather', min: 1, max: 2 }],
  },
  [MobType.Wolf]: {
    hostile: false,
    width: 0.75,
    height: 0.8,
    maxHp: 12,
    speed: 3.6,
    damage: 4,
    drops: [{ id: 'bone', min: 0, max: 1 }],
  },
  [MobType.Cat]: {
    hostile: false,
    width: 0.65,
    height: 0.65,
    maxHp: 10,
    speed: 3.2,
    damage: 0,
    drops: [{ id: 'string', min: 0, max: 2 }],
  },
  [MobType.Rabbit]: {
    hostile: false,
    width: 0.55,
    height: 0.55,
    maxHp: 5,
    speed: 3.0,
    damage: 0,
    drops: [{ id: 'leather', min: 0, max: 1 }],
  },
  [MobType.Turtle]: {
    hostile: false,
    aquatic: true,
    width: 0.95,
    height: 0.6,
    maxHp: 24,
    speed: 1.8,
    damage: 0,
    drops: [{ id: 'scute', min: 1, max: 1 }],
  },
  [MobType.Fox]: {
    hostile: false,
    width: 0.75,
    height: 0.68,
    maxHp: 10,
    speed: 3.4,
    damage: 2,
    drops: [{ id: 'feather', min: 0, max: 1 }],
  },
  [MobType.Bee]: {
    hostile: false,
    flying: true,
    width: 0.6,
    height: 0.55,
    maxHp: 10,
    speed: 2.8,
    damage: 2,
    drops: [{ id: 'honeycomb', min: 1, max: 1 }],
  },
  // New Hostile Mobs
  [MobType.Witch]: {
    hostile: true,
    width: 0.65,
    height: 1.85,
    maxHp: 26,
    speed: 2.5,
    damage: 4,
    drops: [
      { id: 'glass_bottle', min: 1, max: 2 },
      { id: 'redstone', min: 1, max: 3 },
      { id: 'glowstone_dust', min: 1, max: 2 },
    ],
  },
  [MobType.Slime]: {
    hostile: true,
    width: 1.0,
    height: 1.0,
    maxHp: 16,
    speed: 2.4,
    damage: 3,
    drops: [{ id: 'emerald', min: 0, max: 1 }],
  },
  [MobType.Drowned]: {
    hostile: true,
    aquatic: true,
    width: 0.65,
    height: 1.75,
    maxHp: 20,
    speed: 2.7,
    damage: 3.5,
    drops: [
      { id: 'rotten_flesh', min: 1, max: 2 },
      { id: 'copper_ingot', min: 0, max: 1 },
      { id: 'nautilus_shell', min: 0, max: 1 },
    ],
  },
  [MobType.Phantom]: {
    hostile: true,
    flying: true,
    width: 1.25,
    height: 0.65,
    maxHp: 20,
    speed: 4.4,
    damage: 4.5,
    drops: [{ id: 'feather', min: 1, max: 2 }],
  },
  [MobType.Pillager]: {
    hostile: true,
    width: 0.68,
    height: 1.8,
    maxHp: 24,
    speed: 2.8,
    damage: 4.5,
    drops: [
      { id: 'emerald', min: 1, max: 2 },
      { id: 'arrow', min: 2, max: 4 },
    ],
  },
  [MobType.Guardian]: {
    hostile: true,
    aquatic: true,
    width: 0.95,
    height: 0.95,
    maxHp: 30,
    speed: 3.1,
    damage: 5,
    drops: [
      { id: 'prismarine_shard', min: 1, max: 3 },
      { id: 'raw_cod', min: 1, max: 2 },
    ],
  },
};

const PROFESSIONS: VillagerProfession[] = ['farmer', 'blacksmith', 'librarian', 'cleric', 'fletcher'];

export function createMob(
  type: MobType,
  x: number,
  y: number,
  dim: DimensionId,
  profession?: VillagerProfession
): MobEntity {
  const spec = MOB_SPECS[type];
  return {
    uid: allocUid(),
    dim,
    type,
    hostile: spec.hostile,
    aggro: false,
    x,
    y,
    vx: 0,
    vy: 0,
    width: spec.width,
    height: spec.height,
    hp: spec.maxHp,
    maxHp: spec.maxHp,
    facing: Math.random() < 0.5 ? 1 : -1,
    onGround: false,
    inWater: false,
    animTime: Math.random() * 10,
    hurtTimer: 0,
    aiTimer: 1 + Math.random() * 2,
    moveDir: 0,
    attackCooldown: 0,
    fuseTimer: 0,
    fusing: false,
    profession:
      type === MobType.Villager
        ? profession ?? PROFESSIONS[Math.floor(Math.random() * PROFESSIONS.length)]
        : undefined,
  };
}

function isSolidAt(world: World, wx: number, wy: number, dim: DimensionId): boolean {
  return getBlockDef(world.getBlock(wx, wy, dim)).solid;
}

function moveAndCollideMob(mob: MobEntity, world: World, dt: number) {
  const spec = MOB_SPECS[mob.type];
  const hw = mob.width / 2;
  const hh = mob.height;

  if (spec.flying) {
    const nx = mob.x + mob.vx * dt;
    const ny = mob.y + mob.vy * dt;
    if (!isSolidAt(world, Math.floor(nx), Math.floor(mob.y + hh * 0.5), mob.dim)) {
      mob.x = nx;
    } else {
      mob.vx = -mob.vx * 0.5;
    }
    if (!isSolidAt(world, Math.floor(mob.x), Math.floor(ny + hh * 0.5), mob.dim)) {
      mob.y = Math.max(8, Math.min(180, ny));
    } else {
      mob.vy = -mob.vy * 0.5;
    }
    return;
  }

  const midBlock = world.getBlock(Math.floor(mob.x), Math.floor(mob.y + hh * 0.5), mob.dim);
  mob.inWater = midBlock === BlockId.Water;
  const inLava = midBlock === BlockId.Lava;
  const fireImmune = mob.dim === DimensionId.Nether;

  if (inLava && !fireImmune) {
    mob.hp -= 4 * dt;
    mob.hurtTimer = 0.2;
  }

  const grav = mob.type === MobType.Chicken && mob.vy > 0 ? 7.5 : mob.inWater ? 8 : 26;
  mob.vy += grav * dt;
  if (mob.inWater && mob.vy > 2.5) mob.vy = 2.5;
  if (mob.vy > 18) mob.vy = 18;

  const nextX = mob.x + mob.vx * dt;
  const topY = Math.floor(mob.y + 0.08);
  const botY = Math.floor(mob.y + hh - 0.08);
  let blockedX = false;
  const checkX = mob.vx >= 0 ? Math.floor(nextX + hw) : Math.floor(nextX - hw);

  for (let by = topY; by <= botY; by++) {
    if (isSolidAt(world, checkX, by, mob.dim)) {
      blockedX = true;
      break;
    }
  }

  if (!blockedX) {
    mob.x = nextX;
  } else {
    if (mob.vx > 0) mob.x = checkX - hw - 0.001;
    else if (mob.vx < 0) mob.x = checkX + 1 + hw + 0.001;
    mob.vx = 0;
    if (mob.onGround || (mob.type === MobType.Spider && mob.moveDir !== 0)) {
      mob.vy = mob.type === MobType.Spider ? -7.8 : -7.6;
      mob.onGround = false;
    }
  }

  const nextY = mob.y + mob.vy * dt;
  const leftX = Math.floor(mob.x - hw + 0.05);
  const rightX = Math.floor(mob.x + hw - 0.05);
  mob.onGround = false;

  if (mob.vy >= 0) {
    const footY = Math.floor(nextY + hh);
    let hit = false;
    for (let bx = leftX; bx <= rightX; bx++) {
      if (isSolidAt(world, bx, footY, mob.dim)) {
        hit = true;
        break;
      }
    }
    if (hit) {
      mob.y = footY - hh;
      mob.vy = 0;
      mob.onGround = true;
    } else {
      mob.y = nextY;
    }
  } else {
    const headY = Math.floor(nextY);
    let hit = false;
    for (let bx = leftX; bx <= rightX; bx++) {
      if (isSolidAt(world, bx, headY, mob.dim)) {
        hit = true;
        break;
      }
    }
    if (hit) {
      mob.y = headY + 1;
      mob.vy = 0;
    } else {
      mob.y = nextY;
    }
  }

  if (mob.inWater && mob.moveDir !== 0 && Math.random() < 0.08) {
    mob.vy = -4.5;
  }
}

export interface MobUpdateCallbacks {
  onDamagePlayer: (playerId: string, amount: number, knockX: number) => void;
  onCreeperExplode: (x: number, y: number, dim: DimensionId) => void;
  onCreeperHiss: () => void;
  onSpawnProjectile: (proj: ProjectileEntity) => void;
  onMobDied: (mob: MobEntity) => void;
}

export function updateMobs(
  mobs: MobEntity[],
  world: World,
  players: MobTargetPlayer[],
  timeOfDay: number,
  dt: number,
  cb: MobUpdateCallbacks,
  difficulty: Difficulty = 'normal'
) {
  const night = isNightTime(timeOfDay);
  const diffMul = difficulty === 'easy' ? 0.65 : difficulty === 'hard' ? 1.5 : 1.0;

  for (let i = mobs.length - 1; i >= 0; i--) {
    const m = mobs[i];
    if (difficulty === 'peaceful' && m.hostile) {
      mobs.splice(i, 1);
      continue;
    }
    const spec = MOB_SPECS[m.type];
    m.animTime += dt * (Math.abs(m.vx) > 0.2 ? 3.2 : 1.0);
    if (m.hurtTimer > 0) m.hurtTimer = Math.max(0, m.hurtTimer - dt);
    if (m.attackCooldown > 0) m.attackCooldown = Math.max(0, m.attackCooldown - dt);
    if (m.loveTimer && m.loveTimer > 0) m.loveTimer = Math.max(0, m.loveTimer - dt);
    if (m.breedCooldown && m.breedCooldown > 0) m.breedCooldown = Math.max(0, m.breedCooldown - dt);

    // Find nearest living player in same dimension
    let target: MobTargetPlayer | null = null;
    let bestDist = Infinity;
    for (const p of players) {
      if (p.dim !== m.dim) continue;
      const d = Math.hypot(p.x - m.x, (p.y + p.height * 0.5) - (m.y + m.height * 0.5));
      if (d < bestDist) {
        bestDist = d;
        target = p;
      }
    }

    if (!target || bestDist > 68) {
      mobs.splice(i, 1);
      continue;
    }

    // Mounted Horse/Donkey stays synced to rider
    if (m.ridingPlayerId) {
      const rider = players.find((p) => p.id === m.ridingPlayerId);
      if (!rider || rider.hp <= 0 || rider.dim !== m.dim) {
        m.ridingPlayerId = undefined;
      } else {
        m.x = rider.x;
        m.y = rider.y + rider.height - m.height + 0.15;
        m.vx = 0;
        m.vy = 0;
        m.facing = rider.x >= m.x ? 1 : m.facing;
        continue;
      }
    }

    // Overworld sunlight burn for Zombies, Skeletons & Phantoms
    if (
      m.dim === DimensionId.Overworld &&
      !night &&
      (m.type === MobType.Zombie || m.type === MobType.Skeleton || m.type === MobType.Phantom)
    ) {
      const lx = Math.floor(m.x);
      const ly = Math.floor(m.y);
      let hasRoof = false;
      for (let sy = ly - 1; sy >= Math.max(0, ly - 24); sy--) {
        if (getBlockDef(world.getBlock(lx, sy, m.dim)).solid) {
          hasRoof = true;
          break;
        }
      }
      if (!hasRoof) {
        m.hp -= 2.2 * dt;
        m.hurtTimer = 0.15;
      }
    }

    // Enderman dislikes water
    if (m.type === MobType.Enderman && m.inWater) {
      m.hp -= 3 * dt;
      m.hurtTimer = 0.2;
      m.x += (Math.random() - 0.5) * 10;
    }

    if (m.hp <= 0) {
      cb.onMobDied(m);
      mobs.splice(i, 1);
      continue;
    }

    // Tamed Wolf AI: attacks nearby hostile mobs or follows owner
    if (m.type === MobType.Wolf && m.tamed) {
      let prey: MobEntity | null = null;
      let preyDist = 14;
      for (const other of mobs) {
        if (other.dim === m.dim && other.hostile && other.hp > 0) {
          const pd = Math.hypot(other.x - m.x, other.y - m.y);
          if (pd < preyDist) {
            preyDist = pd;
            prey = other;
          }
        }
      }
      if (prey) {
        const wDir: -1 | 1 = prey.x >= m.x ? 1 : -1;
        m.facing = wDir;
        m.moveDir = wDir;
        m.vx = wDir * spec.speed * 1.2;
        if (preyDist < 1.3 && m.attackCooldown <= 0) {
          m.attackCooldown = 0.85;
          prey.hp -= spec.damage;
          prey.hurtTimer = 0.2;
          prey.vx = wDir * 4;
          prey.vy = -3;
        }
      } else if (bestDist > 4 && bestDist < 28) {
        const wDir: -1 | 1 = target.x >= m.x ? 1 : -1;
        m.facing = wDir;
        m.moveDir = wDir;
        m.vx = wDir * spec.speed;
      } else {
        wanderAI(m, spec.speed, dt);
      }
      moveAndCollideMob(m, world, dt);
      continue;
    }

    const dx = target.x - m.x;
    const dy = (target.y + target.height * 0.5) - (m.y + m.height * 0.5);
    const detectRange = target.invisible ? 3.5 : 22;
    const isAggro =
      (m.hostile || m.aggro) &&
      !(m.type === MobType.Piglin && target.wearsGold && !m.aggro) &&
      !(m.type === MobType.Enderman && !m.aggro && m.dim === DimensionId.Overworld && bestDist > 4.5);

    if (isAggro && !target.isCreative && target.hp > 0 && bestDist < detectRange) {
      const dir: -1 | 1 = dx >= 0 ? 1 : -1;
      m.facing = dir;

      if (m.type === MobType.Creeper) {
        if (bestDist < 2.3) {
          if (!m.fusing) {
            m.fusing = true;
            m.fuseTimer = 1.35;
            cb.onCreeperHiss();
          }
          m.moveDir = 0;
          m.vx *= 0.7;
          m.fuseTimer -= dt;
          if (m.fuseTimer <= 0) {
            cb.onCreeperExplode(m.x, m.y + m.height * 0.5, m.dim);
            mobs.splice(i, 1);
            continue;
          }
        } else {
          if (m.fusing && bestDist > 3.8) {
            m.fusing = false;
            m.fuseTimer = 0;
          }
          m.moveDir = dir;
          m.vx = dir * spec.speed;
        }
      } else if (m.type === MobType.Skeleton || m.type === MobType.Pillager || m.type === MobType.Witch) {
        if (bestDist < 5.0) {
          m.moveDir = (dir === 1 ? -1 : 1) as -1 | 1;
          m.vx = m.moveDir * spec.speed;
        } else if (bestDist > 9.5) {
          m.moveDir = dir;
          m.vx = dir * spec.speed;
        } else {
          m.moveDir = 0;
          m.vx *= 0.8;
        }
        if (m.attackCooldown <= 0 && bestDist < 15) {
          m.attackCooldown = m.type === MobType.Witch ? 2.6 : 2.1;
          const speed = m.type === MobType.Witch ? 10.5 : 14;
          const angle = Math.atan2(dy - 0.5, dx);
          cb.onSpawnProjectile({
            uid: allocUid(),
            dim: m.dim,
            kind: m.type === MobType.Witch ? 'potion' : 'arrow',
            x: m.x + dir * 0.4,
            y: m.y + m.height * 0.35,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 1.5,
            fromHostile: true,
            damage: spec.damage * diffMul,
            life: 3.5,
          });
        }
      } else if (m.type === MobType.Ghast || m.type === MobType.Blaze || m.type === MobType.Phantom) {
        if (m.type === MobType.Phantom) {
          m.vx = dir * spec.speed;
          const targetY = target.y + Math.sin(m.animTime * 2) * 1.4 - (bestDist > 4 ? 3.0 : 0.2);
          m.vy = Math.max(-4.5, Math.min(4.5, (targetY - m.y) * 2.2));
          if (bestDist < 1.5 && m.attackCooldown <= 0) {
            m.attackCooldown = 1.2;
            cb.onDamagePlayer(target.id, spec.damage * diffMul, dir * 5.0);
          }
        } else {
          const idealDist = m.type === MobType.Ghast ? 11 : 7;
          const hoverOffset = m.type === MobType.Ghast ? -5.5 : -2.5;
          if (bestDist < idealDist - 2) m.vx = -dir * spec.speed;
          else if (bestDist > idealDist + 2) m.vx = dir * spec.speed;
          else m.vx *= 0.85;
          const desiredY = target.y + hoverOffset + Math.sin(m.animTime * 0.7) * 1.2;
          m.vy = Math.max(-3, Math.min(3, (desiredY - m.y) * 1.4));

          if (m.attackCooldown <= 0 && bestDist < 20) {
            m.attackCooldown = m.type === MobType.Ghast ? 3.1 : 2.3;
            const angle = Math.atan2(dy, dx);
            const count = m.type === MobType.Blaze ? 3 : 1;
            for (let b = 0; b < count; b++) {
              const spread = (b - (count - 1) / 2) * 0.14;
              const spd = m.type === MobType.Ghast ? 9.5 : 11.5;
              cb.onSpawnProjectile({
                uid: allocUid(),
                dim: m.dim,
                kind: 'fireball',
                x: m.x + dir * 0.8,
                y: m.y + m.height * 0.4,
                vx: Math.cos(angle + spread) * spd,
                vy: Math.sin(angle + spread) * spd,
                fromHostile: true,
                damage: spec.damage * diffMul,
                life: 3.5,
              });
            }
          }
        }
      } else {
        // Melee & Aquatic chase (Zombie, Spider, Enderman, MagmaCube, Slime, Drowned, Guardian, Piglin, ZombiePiglin, WitherSkeleton, Wolf, Bee)
        m.moveDir = dir;
        m.vx = dir * spec.speed;
        if (spec.aquatic && m.inWater) {
          m.vy = Math.max(-3.5, Math.min(3.5, dy * 1.6));
        }
        if ((m.type === MobType.MagmaCube || m.type === MobType.Slime) && m.onGround) {
          m.vy = -7.8;
        }
        if (m.type === MobType.Spider && m.onGround && bestDist < 5 && bestDist > 1.8 && Math.random() < 0.03) {
          m.vy = -7.2;
          m.vx = dir * (spec.speed * 1.45);
        }
        if (bestDist < 1.35 && m.attackCooldown <= 0) {
          m.attackCooldown = 1.0;
          cb.onDamagePlayer(target.id, spec.damage * diffMul, dir * 5.5);
        }
      }
    } else {
      if (m.type === MobType.Villager) {
        let threat: MobEntity | null = null;
        for (const other of mobs) {
          if (other.dim === m.dim && other.hostile && Math.abs(other.x - m.x) < 7 && Math.abs(other.y - m.y) < 3) {
            threat = other;
            break;
          }
        }
        if (threat) {
          const fleeDir: -1 | 1 = threat.x > m.x ? -1 : 1;
          m.moveDir = fleeDir;
          m.facing = fleeDir;
          m.vx = fleeDir * spec.speed * 1.35;
        } else {
          wanderAI(m, spec.speed, dt);
        }
      } else if (spec.flying) {
        m.aiTimer -= dt;
        if (m.aiTimer <= 0) {
          m.aiTimer = 1.5 + Math.random() * 2.5;
          m.vx = (Math.random() - 0.5) * spec.speed;
          m.vy = (Math.random() - 0.5) * 1.8;
          if (Math.abs(m.vx) > 0.2) m.facing = m.vx >= 0 ? 1 : -1;
        }
      } else {
        wanderAI(m, spec.speed, dt);
        if (m.type === MobType.Rabbit && m.onGround && m.moveDir !== 0) {
          m.vy = -5.5;
        }
      }
    }

    moveAndCollideMob(m, world, dt);
  }
}

function wanderAI(m: MobEntity, speed: number, dt: number) {
  m.aiTimer -= dt;
  if (m.aiTimer <= 0) {
    m.aiTimer = 1.2 + Math.random() * 2.8;
    const r = Math.random();
    if (r < 0.36) m.moveDir = -1;
    else if (r < 0.72) m.moveDir = 1;
    else m.moveDir = 0;
    if (m.moveDir !== 0) m.facing = m.moveDir;
  }
  m.vx = m.moveDir * speed * 0.75;
}

// --- ENDER DRAGON BOSS FIGHT AI ---

export function createEnderDragon(): EnderDragonState {
  return {
    active: true,
    alive: true,
    x: 0,
    y: END_ISLAND_Y - 26,
    vx: 6,
    vy: 0,
    hp: 200,
    maxHp: 200,
    facing: 1,
    phase: 'circle',
    phaseTimer: 6,
    wingAngle: 0,
    hurtTimer: 0,
    deathTimer: 0,
    targetX: 25,
    targetY: END_ISLAND_Y - 24,
    healingCrystalUid: null,
  };
}

export interface DragonCallbacks {
  onDamagePlayer: (playerId: string, amount: number, knockX: number) => void;
  onSpawnProjectile: (proj: ProjectileEntity) => void;
  onDragonDefeated: () => void;
}

export function updateEnderDragon(
  dragon: EnderDragonState,
  crystals: EndCrystalEntity[],
  playersInEnd: MobTargetPlayer[],
  dt: number,
  cb: DragonCallbacks
) {
  if (!dragon.alive) return;

  dragon.wingAngle += dt * (dragon.phase === 'dive' ? 11 : 6.5);
  if (dragon.hurtTimer > 0) dragon.hurtTimer = Math.max(0, dragon.hurtTimer - dt);

  if (dragon.phase === 'dying') {
    dragon.deathTimer -= dt;
    dragon.vx *= 0.92;
    dragon.vy = -2.2;
    dragon.y += dragon.vy * dt;
    if (dragon.deathTimer <= 0) {
      dragon.phase = 'dead';
      dragon.alive = false;
      dragon.active = false;
      cb.onDragonDefeated();
    }
    return;
  }

  if (dragon.hp <= 0) {
    dragon.hp = 0;
    dragon.phase = 'dying';
    dragon.deathTimer = 3.2;
    dragon.healingCrystalUid = null;
    return;
  }

  // Heal from nearest alive End Crystal within 28 blocks
  let bestCrystal: EndCrystalEntity | null = null;
  let bestCrysDist = 28;
  for (const c of crystals) {
    if (!c.alive) continue;
    const d = Math.hypot(c.x - dragon.x, c.y - dragon.y);
    if (d < bestCrysDist) {
      bestCrysDist = d;
      bestCrystal = c;
    }
  }
  if (bestCrystal) {
    dragon.healingCrystalUid = bestCrystal.uid;
    dragon.hp = Math.min(dragon.maxHp, dragon.hp + 2.2 * dt);
  } else {
    dragon.healingCrystalUid = null;
  }

  // Find target player in The End
  const validTargets = playersInEnd.filter((p) => !p.isCreative && p.hp > 0);
  const nearestTarget =
    validTargets.length > 0
      ? validTargets.reduce((a, b) =>
          Math.hypot(a.x - dragon.x, a.y - dragon.y) < Math.hypot(b.x - dragon.x, b.y - dragon.y) ? a : b
        )
      : playersInEnd[0] ?? null;

  dragon.phaseTimer -= dt;
  if (dragon.phaseTimer <= 0) {
    if (dragon.phase === 'circle') {
      const r = Math.random();
      if (r < 0.42 && nearestTarget) {
        dragon.phase = 'fireball';
        dragon.phaseTimer = 3.0;
      } else if (r < 0.78 && nearestTarget) {
        dragon.phase = 'dive';
        dragon.phaseTimer = 2.8;
        dragon.targetX = nearestTarget.x;
        dragon.targetY = nearestTarget.y - 1.5;
      } else {
        dragon.phase = 'perch';
        dragon.phaseTimer = 4.2;
        dragon.targetX = 0;
        dragon.targetY = END_ISLAND_Y - 5;
      }
    } else {
      dragon.phase = 'circle';
      dragon.phaseTimer = 5.5 + Math.random() * 2.5;
    }
  }

  if (dragon.phase === 'circle') {
    const t = performance.now() * 0.00055;
    dragon.targetX = Math.sin(t) * 38;
    dragon.targetY = END_ISLAND_Y - 24 + Math.cos(t * 2) * 7;
  } else if (dragon.phase === 'fireball' && nearestTarget) {
    dragon.targetX = nearestTarget.x + (dragon.x >= nearestTarget.x ? 14 : -14);
    dragon.targetY = END_ISLAND_Y - 20;
    // Shoot fireball every ~1.1s
    if (Math.floor((dragon.phaseTimer + dt) * 1.1) !== Math.floor(dragon.phaseTimer * 1.1)) {
      const ang = Math.atan2(nearestTarget.y - dragon.y, nearestTarget.x - dragon.x);
      cb.onSpawnProjectile({
        uid: allocUid(),
        dim: DimensionId.End,
        kind: 'dragon_fireball',
        x: dragon.x + dragon.facing * 2.5,
        y: dragon.y,
        vx: Math.cos(ang) * 14,
        vy: Math.sin(ang) * 14,
        fromHostile: true,
        damage: 7,
        life: 4.5,
      });
    }
  } else if (dragon.phase === 'dive' && nearestTarget) {
    dragon.targetX = nearestTarget.x;
    dragon.targetY = nearestTarget.y - 0.5;
  }

  // Smooth steering velocity
  const dx = dragon.targetX - dragon.x;
  const dy = dragon.targetY - dragon.y;
  const dist = Math.hypot(dx, dy) || 1;
  const maxSpeed = dragon.phase === 'dive' ? 15.5 : dragon.phase === 'perch' ? 7.5 : 10.5;
  const desiredVx = (dx / dist) * maxSpeed;
  const desiredVy = (dy / dist) * maxSpeed;

  dragon.vx += (desiredVx - dragon.vx) * Math.min(1, dt * 3.5);
  dragon.vy += (desiredVy - dragon.vy) * Math.min(1, dt * 3.5);
  dragon.x += dragon.vx * dt;
  dragon.y += dragon.vy * dt;
  if (Math.abs(dragon.vx) > 0.3) dragon.facing = dragon.vx >= 0 ? 1 : -1;

  // Body collision damage on dive/perch
  for (const p of validTargets) {
    if (Math.abs(p.x - dragon.x) < 2.8 && Math.abs((p.y + p.height * 0.5) - dragon.y) < 2.2) {
      cb.onDamagePlayer(p.id, 6, (p.x >= dragon.x ? 1 : -1) * 9);
    }
  }
}

export function drawEndCrystal(
  ctx: CanvasRenderingContext2D,
  crystal: EndCrystalEntity,
  tileSize: number,
  camX: number,
  camY: number
) {
  if (!crystal.alive) return;
  const t = performance.now() * 0.004;
  const bob = Math.sin(t + crystal.uid) * 5;
  const sx = Math.round(crystal.x * tileSize - camX);
  const sy = Math.round(crystal.y * tileSize - camY + bob);

  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(t * 0.8);
  // Outer pink wireframe frame
  ctx.strokeStyle = '#f472b6';
  ctx.lineWidth = 2;
  ctx.strokeRect(-11, -11, 22, 22);
  // Inner purple crystal core
  ctx.rotate(0.78);
  ctx.fillStyle = '#c026d3';
  ctx.fillRect(-8, -8, 16, 16);
  ctx.fillStyle = '#f5d0fe';
  ctx.fillRect(-4, -4, 8, 8);
  ctx.restore();
}

export function drawEnderDragon(
  ctx: CanvasRenderingContext2D,
  dragon: EnderDragonState,
  crystals: EndCrystalEntity[],
  tileSize: number,
  camX: number,
  camY: number
) {
  if (!dragon.alive) return;

  // Healing beam from crystal
  if (dragon.healingCrystalUid !== null) {
    const crys = crystals.find((c) => c.uid === dragon.healingCrystalUid && c.alive);
    if (crys) {
      const cx1 = crys.x * tileSize - camX;
      const cy1 = crys.y * tileSize - camY;
      const dx2 = dragon.x * tileSize - camX;
      const dy2 = dragon.y * tileSize - camY;
      ctx.save();
      ctx.strokeStyle = 'rgba(232, 121, 249, 0.78)';
      ctx.lineWidth = 5;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.moveTo(cx1, cy1);
      ctx.lineTo(dx2, dy2);
      ctx.stroke();
      ctx.restore();
    }
  }

  const sx = Math.round(dragon.x * tileSize - camX);
  const sy = Math.round(dragon.y * tileSize - camY);
  const flap = Math.sin(dragon.wingAngle) * 28;

  ctx.save();
  ctx.translate(sx, sy);
  ctx.scale(dragon.facing, 1);

  if (dragon.phase === 'dying') {
    const progress = 1 - dragon.deathTimer / 3.2;
    ctx.globalAlpha = Math.max(0.15, 1 - progress * 0.8);
    // Glowing purple death rays
    for (let r = 0; r < 6; r++) {
      ctx.save();
      ctx.rotate(progress * 4 + r * 1.05);
      ctx.fillStyle = 'rgba(216, 180, 254, 0.55)';
      ctx.fillRect(0, -6, 130 * progress + 30, 12);
      ctx.restore();
    }
  }

  const bodyCol = dragon.hurtTimer > 0 ? '#9f1239' : '#18181b';
  const scaleCol = dragon.hurtTimer > 0 ? '#f43f5e' : '#3f3f46';

  // Articulated Tail
  for (let seg = 1; seg <= 5; seg++) {
    const tx = -38 - seg * 15;
    const ty = Math.sin(dragon.wingAngle * 0.7 + seg * 0.6) * 5;
    const sz = Math.max(6, 18 - seg * 2);
    ctx.fillStyle = bodyCol;
    ctx.fillRect(tx, ty - sz / 2, 16, sz);
    ctx.fillStyle = scaleCol;
    ctx.fillRect(tx + 4, ty - sz / 2 - 4, 6, 4);
  }

  // Back Wing
  ctx.fillStyle = '#09090b';
  ctx.beginPath();
  ctx.moveTo(-10, -8);
  ctx.lineTo(-42, -38 - flap * 0.8);
  ctx.lineTo(18, -22 - flap * 0.6);
  ctx.closePath();
  ctx.fill();

  // Torso
  ctx.fillStyle = bodyCol;
  ctx.fillRect(-36, -16, 72, 30);
  // Spine spikes
  ctx.fillStyle = scaleCol;
  for (let i = -30; i <= 24; i += 14) {
    ctx.fillRect(i, -22, 8, 6);
  }

  // Front Wing
  ctx.fillStyle = '#27272a';
  ctx.beginPath();
  ctx.moveTo(0, -10);
  ctx.lineTo(-34, -46 + flap);
  ctx.lineTo(28, -28 + flap * 0.7);
  ctx.closePath();
  ctx.fill();

  // Neck & Head
  ctx.fillStyle = bodyCol;
  ctx.fillRect(34, -18, 22, 16);
  ctx.fillRect(52, -24, 30, 22);
  // Jaw
  ctx.fillRect(56, -2, 24, 8);
  // Horns
  ctx.fillStyle = scaleCol;
  ctx.fillRect(54, -32, 8, 8);
  // Glowing Purple Ender Eyes
  ctx.fillStyle = '#e879f9';
  ctx.fillRect(72, -18, 6, 4);

  ctx.restore();
}

// --- THE WITHER BOSS ---

export function createWither(x: number, y: number, dim: DimensionId): WitherState {
  return {
    active: true,
    alive: true,
    dim,
    x,
    y: y - 2,
    vx: 0,
    vy: 0,
    hp: 300,
    maxHp: 300,
    facing: 1,
    chargeTimer: 2.0,
    attackTimer: 1.5,
    hurtTimer: 0,
    aiTimer: 0,
  };
}

export function updateWither(
  wither: WitherState,
  players: MobTargetPlayer[],
  dt: number,
  cb: {
    onSpawnProjectile: (proj: ProjectileEntity) => void;
    onWitherDefeated: (x: number, y: number, dim: DimensionId) => void;
  },
  difficulty: Difficulty = 'normal'
) {
  if (!wither.alive) return;
  if (wither.hurtTimer > 0) wither.hurtTimer = Math.max(0, wither.hurtTimer - dt);
  wither.aiTimer += dt;

  if (wither.chargeTimer > 0) {
    wither.chargeTimer = Math.max(0, wither.chargeTimer - dt);
    return;
  }

  if (wither.hp <= 0) {
    wither.hp = 0;
    wither.alive = false;
    wither.active = false;
    cb.onWitherDefeated(wither.x, wither.y, wither.dim);
    return;
  }

  const sameDim = players.filter((p) => p.dim === wither.dim && !p.isCreative && p.hp > 0);
  const target =
    sameDim.length > 0
      ? sameDim.reduce((a, b) =>
          Math.hypot(a.x - wither.x, a.y - wither.y) < Math.hypot(b.x - wither.x, b.y - wither.y) ? a : b
        )
      : players.find((p) => p.dim === wither.dim) ?? null;

  if (!target) return;

  const hoverX = target.x + Math.sin(wither.aiTimer * 0.9) * 9;
  const hoverY = target.y - 6.5 + Math.cos(wither.aiTimer * 1.4) * 1.8;
  wither.vx += (Math.max(-8, Math.min(8, (hoverX - wither.x) * 1.6)) - wither.vx) * Math.min(1, dt * 4);
  wither.vy += (Math.max(-6, Math.min(6, (hoverY - wither.y) * 2.0)) - wither.vy) * Math.min(1, dt * 4);
  wither.x += wither.vx * dt;
  wither.y += wither.vy * dt;
  wither.facing = target.x >= wither.x ? 1 : -1;

  const diffMul = difficulty === 'easy' ? 0.7 : difficulty === 'hard' ? 1.4 : 1.0;
  wither.attackTimer -= dt;
  if (wither.attackTimer <= 0 && !target.isCreative) {
    wither.attackTimer = wither.hp < wither.maxHp * 0.5 ? 1.05 : 1.55;
    const ang = Math.atan2(target.y - wither.y, target.x - wither.x);
    cb.onSpawnProjectile({
      uid: allocUid(),
      dim: wither.dim,
      kind: 'wither_skull',
      x: wither.x + wither.facing * 1.2,
      y: wither.y + 0.5,
      vx: Math.cos(ang) * 14.5,
      vy: Math.sin(ang) * 14.5,
      fromHostile: true,
      damage: 8 * diffMul,
      life: 4.0,
    });
  }
}

export function drawWither(
  ctx: CanvasRenderingContext2D,
  wither: WitherState,
  tileSize: number,
  camX: number,
  camY: number
) {
  if (!wither.alive) return;
  const sx = Math.round(wither.x * tileSize - camX);
  const sy = Math.round(wither.y * tileSize - camY);
  const bob = Math.sin(wither.aiTimer * 3.5) * 4;

  ctx.save();
  ctx.translate(sx, sy + bob);
  const bodyCol = wither.hurtTimer > 0 ? '#9f1239' : wither.chargeTimer > 0 ? '#e2e8f0' : '#1c1917';
  const ribCol = '#57534e';

  // Armor aura below 50% HP
  if (wither.hp < wither.maxHp * 0.5) {
    ctx.strokeStyle = 'rgba(147, 197, 253, 0.7)';
    ctx.lineWidth = 3;
    ctx.strokeRect(-26, -34, 52, 68);
  }

  // Spine & Ribs
  ctx.fillStyle = bodyCol;
  ctx.fillRect(-6, -12, 12, 42);
  ctx.fillStyle = ribCol;
  for (let r = -6; r <= 18; r += 8) {
    ctx.fillRect(-16, r, 32, 4);
  }

  // Side Skulls + Center Head
  ctx.fillStyle = bodyCol;
  ctx.fillRect(-26, -24, 14, 14);
  ctx.fillRect(12, -24, 14, 14);
  ctx.fillRect(-10, -32, 20, 20);

  // Glowing Eyes
  ctx.fillStyle = '#e0f2fe';
  ctx.fillRect(-23, -19, 3, 3);
  ctx.fillRect(-17, -19, 3, 3);
  ctx.fillRect(15, -19, 3, 3);
  ctx.fillRect(21, -19, 3, 3);
  ctx.fillRect(-6, -25, 4, 4);
  ctx.fillRect(2, -25, 4, 4);

  ctx.restore();
}

export function drawMob(
  ctx: CanvasRenderingContext2D,
  mob: MobEntity,
  tileSize: number,
  camX: number,
  camY: number,
  lightFactor: number
) {
  const sx = Math.round(mob.x * tileSize - camX);
  const sy = Math.round(mob.y * tileSize - camY);
  const w = Math.round(mob.width * tileSize);
  const h = Math.round(mob.height * tileSize);
  const swing = Math.sin(mob.animTime * 2.4) * (Math.abs(mob.vx) > 0.2 ? 0.35 : 0.04);

  ctx.save();
  ctx.translate(sx, sy + h);

  if (mob.type === MobType.Creeper && mob.fusing) {
    const pulse = 1 + Math.sin(mob.fuseTimer * 28) * 0.08;
    ctx.scale(pulse, pulse);
  }

  ctx.scale(mob.facing, 1);

  const hurt = mob.hurtTimer > 0;
  const flashWhite = mob.type === MobType.Creeper && mob.fusing && Math.floor(mob.fuseTimer * 12) % 2 === 0;

  if (
    mob.type === MobType.Zombie ||
    mob.type === MobType.Skeleton ||
    mob.type === MobType.Villager ||
    mob.type === MobType.WitherSkeleton ||
    mob.type === MobType.ZombiePiglin ||
    mob.type === MobType.Piglin
  ) {
    const isZ = mob.type === MobType.Zombie;
    const isS = mob.type === MobType.Skeleton;
    const isWS = mob.type === MobType.WitherSkeleton;
    const isZP = mob.type === MobType.ZombiePiglin;
    const isPig = mob.type === MobType.Piglin;

    const headCol = isZ
      ? '#568d43'
      : isS
        ? '#e3dfd3'
        : isWS
          ? '#262326'
          : isZP
            ? '#e3969a'
            : isPig
              ? '#eb9ca4'
              : '#c69372';
    const bodyCol = isZ
      ? '#2d7a9e'
      : isS
        ? '#c8c4b8'
        : isWS
          ? '#1a181a'
          : isZP
            ? '#6b492e'
            : isPig
              ? '#5c3824'
              : '#70492e';
    const legCol = isZ ? '#3a397a' : isS ? '#bcb8ac' : isWS ? '#141214' : '#4a311e';

    ctx.save();
    ctx.translate(0, -h * 0.38);
    ctx.rotate(-swing);
    ctx.fillStyle = legCol;
    ctx.fillRect(-w * 0.22, 0, w * 0.44, h * 0.38);
    ctx.restore();

    ctx.save();
    ctx.translate(0, -h * 0.38);
    ctx.rotate(swing);
    ctx.fillStyle = legCol;
    ctx.fillRect(-w * 0.22, 0, w * 0.44, h * 0.38);
    ctx.restore();

    ctx.fillStyle = bodyCol;
    ctx.fillRect(-w * 0.3, -h * 0.72, w * 0.6, h * 0.35);

    ctx.save();
    ctx.translate(0, -h * 0.68);
    ctx.rotate(isZ || isWS || isZP ? -1.4 : isS ? -1.1 : -0.35);
    ctx.fillStyle = headCol;
    ctx.fillRect(-w * 0.14, 0, w * 0.28, h * 0.32);
    if (isS) {
      ctx.fillStyle = '#6e4925';
      ctx.fillRect(w * 0.14, h * 0.12, 3, h * 0.28);
    } else if (isZP || isPig) {
      ctx.fillStyle = '#f2c729';
      ctx.fillRect(w * 0.1, h * 0.24, 3, h * 0.32);
    } else if (isWS) {
      ctx.fillStyle = '#57534e';
      ctx.fillRect(w * 0.1, h * 0.24, 4, h * 0.34);
    }
    ctx.restore();

    const headH = mob.type === MobType.Villager ? h * 0.33 : h * 0.28;
    ctx.fillStyle = headCol;
    ctx.fillRect(-w * 0.34, -h * 0.72 - headH, w * 0.68, headH);
    if (isZP) {
      ctx.fillStyle = '#629c46';
      ctx.fillRect(-w * 0.28, -h * 0.72 - headH, w * 0.42, headH * 0.4);
    }
    if (mob.type === MobType.Villager) {
      ctx.fillStyle = '#3b2517';
      ctx.fillRect(w * 0.05, -h * 0.89, w * 0.25, 2);
      ctx.fillStyle = '#b07b5a';
      ctx.fillRect(w * 0.24, -h * 0.84, w * 0.14, h * 0.1);
    } else {
      ctx.fillStyle = isWS ? '#78716c' : '#1b1b1b';
      ctx.fillRect(w * 0.12, -h * 0.9, w * 0.14, h * 0.05);
    }
  } else if (mob.type === MobType.Enderman) {
    ctx.fillStyle = '#0f0f12';
    ctx.save();
    ctx.translate(0, -h * 0.52);
    ctx.rotate(-swing);
    ctx.fillRect(-w * 0.18, 0, w * 0.36, h * 0.52);
    ctx.restore();
    ctx.save();
    ctx.translate(0, -h * 0.52);
    ctx.rotate(swing);
    ctx.fillRect(-w * 0.18, 0, w * 0.36, h * 0.52);
    ctx.restore();
    ctx.fillRect(-w * 0.28, -h * 0.82, w * 0.56, h * 0.32);
    ctx.fillRect(-w * 0.34, -h, w * 0.68, h * 0.2);
    ctx.fillStyle = '#d946ef';
    ctx.fillRect(w * 0.12, -h * 0.92, w * 0.18, 4);
  } else if (mob.type === MobType.Ghast) {
    ctx.fillStyle = '#f1f5f9';
    ctx.fillRect(-w * 0.45, -h * 0.85, w * 0.9, h * 0.65);
    ctx.fillStyle = '#cbd5e1';
    for (let t = -3; t <= 3; t++) {
      const sway = Math.sin(mob.animTime * 3 + t) * 4;
      ctx.fillRect(t * 7 + sway, -h * 0.22, 4, h * 0.24);
    }
    ctx.fillStyle = '#7f1d1d';
    ctx.fillRect(w * 0.15, -h * 0.65, 6, 5);
    ctx.fillRect(w * 0.22, -h * 0.45, 7, 7);
  } else if (mob.type === MobType.Blaze) {
    ctx.fillStyle = '#f59e0b';
    ctx.fillRect(-w * 0.25, -h * 0.88, w * 0.5, h * 0.3);
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(w * 0.05, -h * 0.78, 5, 4);
    for (let r = 0; r < 4; r++) {
      const ox = Math.sin(mob.animTime * 4 + r * 1.5) * (w * 0.45);
      const oy = -h * 0.45 + Math.cos(mob.animTime * 3 + r) * 10;
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(ox - 3, oy - 8, 5, 16);
    }
  } else if (mob.type === MobType.MagmaCube) {
    ctx.fillStyle = '#291512';
    ctx.fillRect(-w * 0.45, -h * 0.9, w * 0.9, h * 0.9);
    ctx.fillStyle = '#ea580c';
    ctx.fillRect(-w * 0.35, -h * 0.65, w * 0.7, h * 0.25);
    ctx.fillStyle = '#facc15';
    ctx.fillRect(w * 0.12, -h * 0.72, 6, 4);
  } else if (mob.type === MobType.Creeper) {
    ctx.fillStyle = '#358c2c';
    ctx.save();
    ctx.translate(-w * 0.2, -h * 0.24);
    ctx.rotate(swing);
    ctx.fillRect(-w * 0.16, 0, w * 0.32, h * 0.24);
    ctx.restore();
    ctx.save();
    ctx.translate(w * 0.2, -h * 0.24);
    ctx.rotate(-swing);
    ctx.fillRect(-w * 0.16, 0, w * 0.32, h * 0.24);
    ctx.restore();

    ctx.fillStyle = flashWhite ? '#ffffff' : '#43a837';
    ctx.fillRect(-w * 0.3, -h * 0.74, w * 0.6, h * 0.52);
    ctx.fillRect(-w * 0.36, -h, w * 0.72, h * 0.28);
    ctx.fillStyle = '#141f13';
    ctx.fillRect(w * 0.06, -h * 0.92, w * 0.16, h * 0.06);
    ctx.fillRect(w * 0.12, -h * 0.84, w * 0.14, h * 0.08);
  } else if (mob.type === MobType.Spider) {
    ctx.strokeStyle = '#211c21';
    ctx.lineWidth = 2;
    for (let l = -1; l <= 1; l++) {
      ctx.beginPath();
      ctx.moveTo(l * w * 0.2, -h * 0.45);
      ctx.lineTo(l * w * 0.35 + Math.sin(mob.animTime * 4 + l) * 3, 0);
      ctx.stroke();
    }
    ctx.fillStyle = '#2d282e';
    ctx.fillRect(-w * 0.45, -h * 0.78, w * 0.55, h * 0.52);
    ctx.fillStyle = '#3d363e';
    ctx.fillRect(w * 0.05, -h * 0.72, w * 0.36, h * 0.44);
    ctx.fillStyle = '#e62222';
    ctx.fillRect(w * 0.32, -h * 0.62, 4, 3);
  } else if (mob.type === MobType.Cow || mob.type === MobType.Pig || mob.type === MobType.Sheep) {
    const bodyCol =
      mob.type === MobType.Cow ? '#5c3c24' : mob.type === MobType.Pig ? '#f09ca3' : '#f2efe8';
    const legCol =
      mob.type === MobType.Cow ? '#422a18' : mob.type === MobType.Pig ? '#d97e86' : '#c9b8a3';
    ctx.fillStyle = legCol;
    ctx.save();
    ctx.translate(-w * 0.25, -h * 0.35);
    ctx.rotate(swing);
    ctx.fillRect(-3, 0, 6, h * 0.35);
    ctx.restore();
    ctx.save();
    ctx.translate(w * 0.22, -h * 0.35);
    ctx.rotate(-swing);
    ctx.fillRect(-3, 0, 6, h * 0.35);
    ctx.restore();

    ctx.fillStyle = bodyCol;
    ctx.fillRect(-w * 0.38, -h * 0.78, w * 0.68, h * 0.46);
    if (mob.type === MobType.Cow) {
      ctx.fillStyle = '#e8e4dc';
      ctx.fillRect(-w * 0.2, -h * 0.72, w * 0.22, h * 0.2);
    }
    ctx.fillStyle = mob.type === MobType.Sheep ? '#d6c1a8' : bodyCol;
    ctx.fillRect(w * 0.18, -h * 0.94, w * 0.3, h * 0.34);
    if (mob.type === MobType.Pig) {
      ctx.fillStyle = '#f7b7bd';
      ctx.fillRect(w * 0.42, -h * 0.78, w * 0.12, h * 0.14);
    }
    ctx.fillStyle = '#1b1b1b';
    ctx.fillRect(w * 0.36, -h * 0.86, 3, 3);
  } else if (mob.type === MobType.Chicken) {
    ctx.fillStyle = '#e0a526';
    ctx.fillRect(-2, -h * 0.3, 2, h * 0.3);
    ctx.fillRect(2, -h * 0.3, 2, h * 0.3);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(-w * 0.36, -h * 0.68, w * 0.68, h * 0.4);
    ctx.fillRect(w * 0.12, -h * 0.98, w * 0.32, h * 0.35);
    ctx.fillStyle = '#f2b81b';
    ctx.fillRect(w * 0.4, -h * 0.84, w * 0.18, h * 0.1);
    ctx.fillStyle = '#d42626';
    ctx.fillRect(w * 0.34, -h * 0.74, w * 0.12, h * 0.12);
    ctx.fillStyle = '#181818';
    ctx.fillRect(w * 0.32, -h * 0.9, 2, 2);
  } else if (mob.type === MobType.Horse || mob.type === MobType.Donkey) {
    const isH = mob.type === MobType.Horse;
    const coat = isH ? '#8c552b' : '#78716c';
    const mane = isH ? '#3b210e' : '#44403c';
    ctx.fillStyle = mane;
    ctx.fillRect(-w * 0.28, -h * 0.4, 5, h * 0.4);
    ctx.fillRect(w * 0.16, -h * 0.4, 5, h * 0.4);
    ctx.fillStyle = coat;
    ctx.fillRect(-w * 0.36, -h * 0.72, w * 0.68, h * 0.36);
    ctx.fillRect(w * 0.14, -h * 0.98, w * 0.22, h * 0.32);
    ctx.fillRect(w * 0.2, -h * 0.96, w * 0.28, h * 0.16);
    ctx.fillStyle = mane;
    ctx.fillRect(w * 0.1, -h * 0.96, 4, h * 0.24);
    ctx.fillStyle = '#18181b';
    ctx.fillRect(w * 0.36, -h * 0.92, 3, 3);
  } else if (mob.type === MobType.Wolf || mob.type === MobType.Fox || mob.type === MobType.Cat) {
    const body = mob.type === MobType.Wolf ? '#d6d3d1' : mob.type === MobType.Fox ? '#ea580c' : '#f59e0b';
    ctx.fillStyle = body;
    ctx.fillRect(-w * 0.3, -h * 0.32, 4, h * 0.32);
    ctx.fillRect(w * 0.15, -h * 0.32, 4, h * 0.32);
    ctx.fillRect(-w * 0.38, -h * 0.66, w * 0.68, h * 0.36);
    ctx.fillRect(w * 0.15, -h * 0.88, w * 0.32, h * 0.32);
    if (mob.type === MobType.Wolf && mob.tamed) {
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(w * 0.14, -h * 0.66, 5, h * 0.18);
    }
    ctx.fillStyle = '#18181b';
    ctx.fillRect(w * 0.36, -h * 0.78, 3, 3);
  } else if (mob.type === MobType.Rabbit) {
    ctx.fillStyle = '#e7e5e4';
    ctx.fillRect(-w * 0.35, -h * 0.55, w * 0.65, h * 0.55);
    ctx.fillRect(w * 0.08, -h * 0.85, w * 0.32, h * 0.35);
    ctx.fillRect(w * 0.12, -h * 1.15, 3, h * 0.32);
    ctx.fillStyle = '#f43f5e';
    ctx.fillRect(w * 0.32, -h * 0.72, 2, 2);
  } else if (mob.type === MobType.Turtle) {
    ctx.fillStyle = '#15803d';
    ctx.fillRect(-w * 0.4, -h * 0.75, w * 0.72, h * 0.55);
    ctx.fillStyle = '#4ade80';
    ctx.fillRect(w * 0.2, -h * 0.55, w * 0.25, h * 0.32);
    ctx.fillRect(-w * 0.35, -h * 0.22, 5, h * 0.22);
    ctx.fillRect(w * 0.1, -h * 0.22, 5, h * 0.22);
  } else if (mob.type === MobType.Bee) {
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-w * 0.4, -h * 0.75, w * 0.8, h * 0.55);
    ctx.fillStyle = '#1c1917';
    ctx.fillRect(-w * 0.15, -h * 0.75, 4, h * 0.55);
    ctx.fillRect(w * 0.1, -h * 0.75, 4, h * 0.55);
    ctx.fillStyle = 'rgba(240,249,255,0.85)';
    ctx.fillRect(-4, -h * 0.95 + Math.sin(mob.animTime * 18) * 3, 10, 5);
  } else if (mob.type === MobType.Slime) {
    ctx.fillStyle = 'rgba(74, 222, 128, 0.78)';
    ctx.fillRect(-w * 0.48, -h * 0.95, w * 0.96, h * 0.95);
    ctx.fillStyle = '#15803d';
    ctx.fillRect(-w * 0.3, -h * 0.75, w * 0.6, h * 0.55);
    ctx.fillStyle = '#111827';
    ctx.fillRect(w * 0.1, -h * 0.65, 5, 4);
  } else if (mob.type === MobType.Witch || mob.type === MobType.Pillager || mob.type === MobType.Drowned) {
    const isWitch = mob.type === MobType.Witch;
    const isDrowned = mob.type === MobType.Drowned;
    const bodyCol = isWitch ? '#581c87' : isDrowned ? '#115e59' : '#475569';
    const headCol = isDrowned ? '#2dd4bf' : '#94a3b8';
    ctx.fillStyle = '#334155';
    ctx.fillRect(-w * 0.22, -h * 0.38, w * 0.44, h * 0.38);
    ctx.fillStyle = bodyCol;
    ctx.fillRect(-w * 0.3, -h * 0.72, w * 0.6, h * 0.35);
    ctx.fillStyle = headCol;
    ctx.fillRect(-w * 0.32, -h * 0.98, w * 0.64, h * 0.26);
    if (isWitch) {
      ctx.fillStyle = '#1e1b4b';
      ctx.fillRect(-w * 0.44, -h * 1.02, w * 0.88, 5);
      ctx.fillRect(-w * 0.22, -h * 1.24, w * 0.44, h * 0.22);
    }
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(w * 0.12, -h * 0.9, 4, 3);
  } else if (mob.type === MobType.Phantom) {
    const wing = Math.sin(mob.animTime * 9) * 8;
    ctx.fillStyle = '#334155';
    ctx.fillRect(-w * 0.45, -h * 0.6, w * 0.9, h * 0.38);
    ctx.fillStyle = '#475569';
    ctx.fillRect(-w * 0.25, -h * 0.8 + wing, w * 0.5, 6);
    ctx.fillStyle = '#4ade80';
    ctx.fillRect(w * 0.3, -h * 0.55, 4, 3);
  } else if (mob.type === MobType.Guardian) {
    ctx.fillStyle = '#14b8a6';
    ctx.fillRect(-w * 0.42, -h * 0.88, w * 0.84, h * 0.8);
    ctx.fillStyle = '#f97316';
    ctx.fillRect(-w * 0.48, -h * 0.94, 4, 4);
    ctx.fillRect(w * 0.38, -h * 0.94, 4, 4);
    ctx.fillRect(-w * 0.48, -h * 0.18, 4, 4);
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(w * 0.08, -h * 0.64, 8, 8);
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(w * 0.14, -h * 0.58, 4, 4);
  }

  if (hurt) {
    ctx.fillStyle = 'rgba(235, 45, 45, 0.48)';
    ctx.fillRect(-w * 0.5, -h, w, h);
  }
  if (lightFactor < 0.98) {
    ctx.fillStyle = `rgba(0, 0, 0, ${(1 - lightFactor) * 0.82})`;
    ctx.fillRect(-w * 0.5, -h, w, h);
  }

  ctx.restore();

  if (mob.hp < mob.maxHp) {
    const bw = Math.max(24, w);
    const bx = sx - bw / 2;
    const by = sy - 8;
    ctx.fillStyle = 'rgba(0,0,0,0.65)';
    ctx.fillRect(bx - 1, by - 1, bw + 2, 5);
    ctx.fillStyle = mob.hostile ? '#ef4444' : '#22c55e';
    ctx.fillRect(bx, by, bw * Math.max(0, mob.hp / mob.maxHp), 3);
  }
}
