import crypto from 'crypto';
import express from 'express';
import http from 'http';
import path from 'path';
import { Server as SocketIOServer } from 'socket.io';
import { createServer as createViteServer } from 'vite';
import {
  BlockId,
  ChatMessage,
  ChestState,
  DimensionId,
  DroppedItem,
  EndCrystalEntity,
  EnderDragonState,
  FurnaceState,
  GameMode,
  ItemStack,
  MobEntity,
  MobType,
  ProjectileEntity,
  RemotePlayer,
  RoomInfo,
} from './src/game/types';
import { getBlockDef } from './src/game/blocks';
import { getItemDef } from './src/game/items';
import { getSmeltResult } from './src/game/recipes';
import {
  END_ISLAND_Y,
  getSaplingForLeaves,
  NETHER_LAVA_LEVEL,
  SEA_LEVEL,
  World,
  WORLD_HEIGHT,
} from './src/game/worldGen';
import {
  allocUid,
  createEnderDragon,
  createMob,
  MOB_SPECS,
  MobTargetPlayer,
  updateEnderDragon,
  updateMobs,
} from './src/game/mobs';
import { isNightTime } from './src/game/lighting';

interface ServerPlayer extends RemotePlayer {
  isCreative: boolean;
  wearsGold: boolean;
}

interface GameRoom {
  roomId: string;
  name: string;
  hostName: string;
  passwordHash: string | null;
  passwordSalt: string | null;
  maxPlayers: number;
  gameMode: GameMode;
  world: World;
  players: Map<string, ServerPlayer>;
  mobs: MobEntity[];
  drops: DroppedItem[];
  projectiles: ProjectileEntity[];
  crystals: EndCrystalEntity[];
  dragon: EnderDragonState;
  dragonDefeated: boolean;
  timeOfDay: number;
  dayCount: number;
  chat: ChatMessage[];
  emptySince: number | null;
  mobSpawnAccum: number;
  liquidAccum: number;
}

const rooms = new Map<string, GameRoom>();

function hashPassword(pw: string, salt: string): string {
  return crypto.scryptSync(pw, salt, 32).toString('hex');
}

function verifyPassword(pw: string, salt: string, expectedHash: string): boolean {
  const actual = Buffer.from(hashPassword(pw, salt), 'hex');
  const expected = Buffer.from(expectedHash, 'hex');
  if (actual.length !== expected.length) return false;
  return crypto.timingSafeEqual(actual, expected);
}

function generateRoomId(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = 'MC-';
  for (let i = 0; i < 4; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return rooms.has(code) ? generateRoomId() : code;
}

function sanitizeText(s: unknown, maxLen: number): string {
  if (typeof s !== 'string') return '';
  return s.replace(/[\r\n\t]+/g, ' ').trim().slice(0, maxLen);
}

function toRoomInfo(r: GameRoom): RoomInfo {
  return {
    roomId: r.roomId,
    name: r.name,
    seed: r.world.seed,
    gameMode: r.gameMode,
    playerCount: r.players.size,
    maxPlayers: r.maxPlayers,
    hasPassword: Boolean(r.passwordHash),
    hostName: r.hostName,
    dayCount: r.dayCount,
    dragonDefeated: r.dragonDefeated,
  };
}

function addSystemChat(io: SocketIOServer, room: GameRoom, text: string) {
  const msg: ChatMessage = {
    id: `sys_${Date.now()}_${Math.random()}`,
    sender: 'Server',
    text,
    system: true,
    timestamp: Date.now(),
  };
  room.chat.push(msg);
  if (room.chat.length > 40) room.chat.shift();
  io.to(room.roomId).emit('chat:msg', msg);
}

function spawnDrop(room: GameRoom, dim: DimensionId, x: number, y: number, item: ItemStack): DroppedItem {
  const drop: DroppedItem = {
    uid: allocUid(),
    dim,
    x,
    y,
    vx: (Math.random() - 0.5) * 2.2,
    vy: -2.8,
    item: { ...item },
    age: 0,
    pickupDelay: 0.25,
  };
  room.drops.push(drop);
  return drop;
}

function findSafeSpawn(world: World): { x: number; y: number } {
  let sx = 4;
  for (let x = -8; x <= 12; x++) {
    if (world.getSurfaceHeight(x, DimensionId.Overworld) <= SEA_LEVEL - 1) {
      sx = x;
      break;
    }
  }
  return { x: sx + 0.5, y: world.getSurfaceHeight(sx, DimensionId.Overworld) - 2.2 };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '4mb' }));

  const server = http.createServer(app);
  const io = new SocketIOServer(server, {
    cors: { origin: '*', methods: ['GET', 'POST'] },
    maxHttpBufferSize: 5e6,
  });

  // Public Server Browser Endpoint
  app.get('/api/rooms', (_req, res) => {
    const list = Array.from(rooms.values()).map(toRoomInfo);
    res.json({ rooms: list });
  });

  io.on('connection', (socket) => {
    let currentRoomId: string | null = null;

    socket.on('rooms:list', (cb) => {
      if (typeof cb === 'function') {
        cb(Array.from(rooms.values()).map(toRoomInfo));
      }
    });

    socket.on('room:create', (payload, cb) => {
      try {
        const playerName = sanitizeText(payload?.playerName, 18) || 'Explorer';
        const roomName = sanitizeText(payload?.roomName, 28) || `${playerName}'s World`;
        const maxPlayers = Math.max(2, Math.min(32, Number(payload?.maxPlayers) || 8));
        const gameMode: GameMode = payload?.gameMode === 'creative' ? 'creative' : 'survival';
        const seed = Math.abs(Math.floor(Number(payload?.seed) || Math.floor(Math.random() * 2147483647))) || 1;
        const password = typeof payload?.password === 'string' ? payload.password.trim() : '';

        let passwordSalt: string | null = null;
        let passwordHash: string | null = null;
        if (password.length > 0) {
          passwordSalt = crypto.randomBytes(16).toString('hex');
          passwordHash = hashPassword(password, passwordSalt);
        }

        const backup = payload?.worldBackup;
        const world = new World(
          backup?.seed ?? seed,
          backup?.modifiedChunks ?? {},
          backup?.furnaces ?? {},
          backup?.chests ?? {},
          backup?.saplings ?? {}
        );

        const roomId = generateRoomId();
        const dragonDefeated = Boolean(backup?.dragonDefeated);
        const dragon = createEnderDragon();
        if (dragonDefeated) {
          dragon.alive = false;
          dragon.active = false;
          dragon.phase = 'dead';
          dragon.hp = 0;
        }

        const room: GameRoom = {
          roomId,
          name: roomName,
          hostName: playerName,
          passwordHash,
          passwordSalt,
          maxPlayers,
          gameMode,
          world,
          players: new Map(),
          mobs: [],
          drops: [],
          projectiles: [],
          crystals: world.createInitialEndCrystals(),
          dragon,
          dragonDefeated,
          timeOfDay: backup?.timeOfDay ?? 0.18,
          dayCount: backup?.dayCount ?? 1,
          chat: [],
          emptySince: null,
          mobSpawnAccum: 0,
          liquidAccum: 0,
        };
        rooms.set(roomId, room);

        joinRoomInternal(room, playerName);
        if (typeof cb === 'function') cb({ ok: true, roomId });
      } catch (err) {
        if (typeof cb === 'function') cb({ ok: false, error: 'Failed to create room.' });
      }
    });

    socket.on('room:join', (payload, cb) => {
      const roomId = sanitizeText(payload?.roomId, 16).toUpperCase();
      const playerName = sanitizeText(payload?.playerName, 18) || 'Explorer';
      const password = typeof payload?.password === 'string' ? payload.password.trim() : '';

      const room = rooms.get(roomId);
      if (!room) {
        if (typeof cb === 'function') cb({ ok: false, error: 'Room not found.' });
        return;
      }
      if (room.players.size >= room.maxPlayers) {
        if (typeof cb === 'function') cb({ ok: false, error: 'Server is full.' });
        return;
      }
      if (room.passwordHash && room.passwordSalt) {
        if (!verifyPassword(password, room.passwordSalt, room.passwordHash)) {
          if (typeof cb === 'function') cb({ ok: false, error: 'Incorrect room password.' });
          return;
        }
      }

      joinRoomInternal(room, playerName);
      if (typeof cb === 'function') cb({ ok: true, roomId });
    });

    function joinRoomInternal(room: GameRoom, playerName: string) {
      if (currentRoomId && currentRoomId !== room.roomId) {
        leaveCurrentRoom();
      }
      currentRoomId = room.roomId;
      room.emptySince = null;
      socket.join(room.roomId);

      const spawn = findSafeSpawn(room.world);
      const sp: ServerPlayer = {
        id: socket.id,
        name: playerName,
        dim: DimensionId.Overworld,
        x: spawn.x,
        y: spawn.y,
        vx: 0,
        vy: 0,
        facing: 1,
        hp: 20,
        maxHp: 20,
        swingTimer: 0,
        walkCycle: 0,
        heldItemId: null,
        armorIds: [null, null, null, null],
        alive: true,
        isCreative: room.gameMode === 'creative',
        wearsGold: false,
      };
      room.players.set(socket.id, sp);

      socket.emit('room:joined', {
        roomInfo: toRoomInfo(room),
        playerId: socket.id,
        spawn,
        timeOfDay: room.timeOfDay,
        dayCount: room.dayCount,
        modifiedChunks: room.world.modifiedChunks,
        furnaces: room.world.furnaces,
        chests: room.world.chests,
        saplings: room.world.saplings,
        dragon: room.dragon,
        crystals: room.crystals,
        dragonDefeated: room.dragonDefeated,
        mobs: room.mobs,
        drops: room.drops,
        players: Array.from(room.players.values()),
        chat: room.chat,
      });

      addSystemChat(io, room, `${playerName} joined the game`);
    }

    function leaveCurrentRoom() {
      if (!currentRoomId) return;
      const room = rooms.get(currentRoomId);
      if (room) {
        const p = room.players.get(socket.id);
        room.players.delete(socket.id);
        socket.leave(room.roomId);
        if (p) {
          addSystemChat(io, room, `${p.name} left the game`);
        }
        if (room.players.size === 0) {
          room.emptySince = Date.now();
        }
      }
      currentRoomId = null;
    }

    socket.on('room:leave', () => {
      leaveCurrentRoom();
    });

    socket.on('player:move', (data) => {
      if (!currentRoomId) return;
      const room = rooms.get(currentRoomId);
      const p = room?.players.get(socket.id);
      if (!room || !p) return;

      if (typeof data?.x === 'number' && Number.isFinite(data.x)) p.x = data.x;
      if (typeof data?.y === 'number' && Number.isFinite(data.y)) p.y = data.y;
      if (typeof data?.vx === 'number' && Number.isFinite(data.vx)) p.vx = data.vx;
      if (typeof data?.vy === 'number' && Number.isFinite(data.vy)) p.vy = data.vy;
      if (data?.facing === 1 || data?.facing === -1) p.facing = data.facing;
      if (typeof data?.swingTimer === 'number') p.swingTimer = data.swingTimer;
      if (typeof data?.walkCycle === 'number') p.walkCycle = data.walkCycle;
      if (data?.heldItemId === null || typeof data?.heldItemId === 'string') p.heldItemId = data.heldItemId;
      if (Array.isArray(data?.armorIds)) {
        p.armorIds = data.armorIds.slice(0, 4);
        p.wearsGold = p.armorIds.some((id) => typeof id === 'string' && id.startsWith('gold_'));
      }
      if (typeof data?.hp === 'number') p.hp = data.hp;
      if (typeof data?.alive === 'boolean') {
        if (p.alive && !data.alive) {
          addSystemChat(io, room, `${p.name} died`);
        } else if (!p.alive && data.alive) {
          addSystemChat(io, room, `${p.name} respawned`);
        }
        p.alive = data.alive;
      }
    });

    socket.on('block:break', (data) => {
      if (!currentRoomId) return;
      const room = rooms.get(currentRoomId);
      const p = room?.players.get(socket.id);
      if (!room || !p) return;

      const wx = Math.floor(Number(data?.wx));
      const wy = Math.floor(Number(data?.wy));
      const dim = (data?.dim as DimensionId) || p.dim;
      if (!Number.isFinite(wx) || !Number.isFinite(wy) || wy < 0 || wy >= WORLD_HEIGHT) return;

      const cur = room.world.getBlock(wx, wy, dim);
      const def = getBlockDef(cur);
      if (cur === BlockId.Air || !def.breakable) return;

      // Drop container contents
      const posKey = `${dim}:${wx},${wy}`;
      if (cur === BlockId.Chest && room.world.chests[posKey]) {
        for (const s of room.world.chests[posKey].slots) {
          if (s) spawnDrop(room, dim, wx + 0.5, wy + 0.4, s);
        }
      } else if (cur === BlockId.Furnace && room.world.furnaces[posKey]) {
        const f = room.world.furnaces[posKey];
        if (f.input) spawnDrop(room, dim, wx + 0.5, wy + 0.4, f.input);
        if (f.fuel) spawnDrop(room, dim, wx + 0.5, wy + 0.4, f.fuel);
        if (f.output) spawnDrop(room, dim, wx + 0.5, wy + 0.4, f.output);
      }

      room.world.setBlock(wx, wy, BlockId.Air, dim);
      io.to(room.roomId).emit('block:update', { dim, wx, wy, id: BlockId.Air });

      if (data?.shouldDrop && def.dropItemId && room.gameMode === 'survival') {
        if (cur === BlockId.Gravel && Math.random() < 0.45) {
          spawnDrop(room, dim, wx + 0.5, wy + 0.5, { id: 'flint', count: 1 });
        } else {
          spawnDrop(room, dim, wx + 0.5, wy + 0.5, {
            id: def.dropItemId,
            count: def.dropCount ?? 1,
          });
        }
        const saplingId = getSaplingForLeaves(cur);
        if (saplingId && Math.random() < 0.22) {
          const sapDef = getBlockDef(saplingId);
          if (sapDef.itemId) {
            spawnDrop(room, dim, wx + 0.5, wy + 0.5, { id: sapDef.itemId, count: 1 });
          }
        }
        if ((cur === BlockId.Leaves || cur === BlockId.DarkOakLeaves) && Math.random() < 0.08) {
          spawnDrop(room, dim, wx + 0.5, wy + 0.5, { id: 'apple', count: 1 });
        }
      }
    });

    socket.on('block:place', (data) => {
      if (!currentRoomId) return;
      const room = rooms.get(currentRoomId);
      const p = room?.players.get(socket.id);
      if (!room || !p) return;

      const wx = Math.floor(Number(data?.wx));
      const wy = Math.floor(Number(data?.wy));
      const dim = (data?.dim as DimensionId) || p.dim;
      const blockId = Number(data?.id) as BlockId;
      if (!Number.isFinite(wx) || !Number.isFinite(wy) || wy < 0 || wy >= WORLD_HEIGHT) return;
      if (!getBlockDef(blockId)) return;

      room.world.setBlock(wx, wy, blockId, dim);
      io.to(room.roomId).emit('block:update', { dim, wx, wy, id: blockId });
    });

    socket.on('portal:ignite', (data, cb) => {
      if (!currentRoomId) return;
      const room = rooms.get(currentRoomId);
      if (!room) return;
      const wx = Math.floor(Number(data?.wx));
      const wy = Math.floor(Number(data?.wy));
      const dim = (data?.dim as DimensionId) || DimensionId.Overworld;
      const ok = room.world.tryIgniteNetherPortal(wx, wy, dim);
      if (ok) {
        // Broadcast updated portal area
        const updates: { dim: DimensionId; wx: number; wy: number; id: BlockId }[] = [];
        for (let x = wx - 8; x <= wx + 8; x++) {
          for (let y = wy - 10; y <= wy + 10; y++) {
            if (room.world.getBlock(x, y, dim) === BlockId.NetherPortal) {
              updates.push({ dim, wx: x, wy: y, id: BlockId.NetherPortal });
            }
          }
        }
        io.to(room.roomId).emit('blocks:batch', updates);
      }
      if (typeof cb === 'function') cb({ ok });
    });

    socket.on('sapling:bonemeal', (data, cb) => {
      if (!currentRoomId) return;
      const room = rooms.get(currentRoomId);
      if (!room) return;
      const wx = Math.floor(Number(data?.wx));
      const wy = Math.floor(Number(data?.wy));
      const dim = (data?.dim as DimensionId) || DimensionId.Overworld;
      const changes = room.world.growTreeAt(wx, wy, dim);
      if (changes.length > 0) {
        io.to(room.roomId).emit('blocks:batch', changes);
      }
      if (typeof cb === 'function') cb({ ok: changes.length > 0 });
    });

    socket.on('ender_eye:insert', (data, cb) => {
      if (!currentRoomId) return;
      const room = rooms.get(currentRoomId);
      if (!room) return;
      const wx = Math.floor(Number(data?.wx));
      const wy = Math.floor(Number(data?.wy));
      const ok = room.world.tryActivateEndFrame(wx, wy);
      if (ok) {
        const updates: { dim: DimensionId; wx: number; wy: number; id: BlockId }[] = [];
        for (let x = wx - 6; x <= wx + 6; x++) {
          for (let y = wy - 2; y <= wy + 1; y++) {
            const id = room.world.getBlock(x, y, DimensionId.Overworld);
            if (id === BlockId.EndPortalFrameActive || id === BlockId.EndPortal) {
              updates.push({ dim: DimensionId.Overworld, wx: x, wy: y, id });
            }
          }
        }
        io.to(room.roomId).emit('blocks:batch', updates);
      }
      if (typeof cb === 'function') cb({ ok });
    });

    socket.on('dimension:change', (data, cb) => {
      if (!currentRoomId) return;
      const room = rooms.get(currentRoomId);
      const p = room?.players.get(socket.id);
      if (!room || !p) return;

      const targetDim = data?.targetDim as DimensionId;
      let dest = { x: 0.5, y: END_ISLAND_Y - 2.2 };
      const updates: { dim: DimensionId; wx: number; wy: number; id: BlockId }[] = [];

      if (targetDim === DimensionId.Nether || (targetDim === DimensionId.Overworld && p.dim === DimensionId.Nether)) {
        const scale = targetDim === DimensionId.Nether ? 0.25 : 4;
        const tx = Math.round(p.x * scale);
        dest = room.world.ensureReturnNetherPortal(targetDim, tx, Math.round(p.y));
        const dpx = Math.floor(dest.x);
        const dpy = Math.floor(dest.y);
        for (let x = dpx - 4; x <= dpx + 5; x++) {
          for (let y = dpy - 5; y <= dpy + 5; y++) {
            updates.push({ dim: targetDim, wx: x, wy: y, id: room.world.getBlock(x, y, targetDim) });
          }
        }
      } else if (targetDim === DimensionId.End) {
        dest = { x: 0.5, y: END_ISLAND_Y - 2.2 };
      } else if (targetDim === DimensionId.Overworld && p.dim === DimensionId.End) {
        dest = findSafeSpawn(room.world);
      }

      p.dim = targetDim;
      p.x = dest.x;
      p.y = dest.y;
      if (updates.length > 0) {
        io.to(room.roomId).emit('blocks:batch', updates);
      }

      const dimLabel =
        targetDim === DimensionId.Nether
          ? 'The Nether'
          : targetDim === DimensionId.End
            ? 'The End'
            : 'The Overworld';
      addSystemChat(io, room, `${p.name} entered ${dimLabel}`);
      if (typeof cb === 'function') cb({ dim: targetDim, x: dest.x, y: dest.y });
    });

    socket.on('container:sync', (data) => {
      if (!currentRoomId) return;
      const room = rooms.get(currentRoomId);
      if (!room) return;
      const key = String(data?.key || '');
      if (data?.kind === 'chest' && Array.isArray(data?.slots)) {
        room.world.chests[key] = { slots: data.slots.slice(0, 27) };
        socket.to(room.roomId).emit('container:update', {
          kind: 'chest',
          key,
          chest: room.world.chests[key],
        });
      } else if (data?.kind === 'furnace' && data?.furnace) {
        room.world.furnaces[key] = data.furnace;
        socket.to(room.roomId).emit('container:update', {
          kind: 'furnace',
          key,
          furnace: room.world.furnaces[key],
        });
      }
    });

    socket.on('item:pickup', (uid: number, cb) => {
      if (!currentRoomId) return;
      const room = rooms.get(currentRoomId);
      if (!room) return;
      const idx = room.drops.findIndex((d) => d.uid === uid);
      if (idx === -1) {
        if (typeof cb === 'function') cb({ ok: false });
        return;
      }
      const [picked] = room.drops.splice(idx, 1);
      if (typeof cb === 'function') cb({ ok: true, item: picked.item });
    });

    socket.on('mob:hit', (data) => {
      if (!currentRoomId) return;
      const room = rooms.get(currentRoomId);
      if (!room) return;
      const mob = room.mobs.find((m) => m.uid === data?.uid);
      if (!mob) return;
      const dmg = Math.max(1, Math.min(30, Number(data?.damage) || 2));
      mob.hp -= dmg;
      mob.hurtTimer = 0.28;
      mob.aggro = true;
      mob.vx = (Number(data?.knockDir) || 1) * 6.5;
      mob.vy = -4.2;
      if (mob.hp <= 0) {
        const spec = MOB_SPECS[mob.type];
        for (const drop of spec.drops) {
          const count = drop.min + Math.floor(Math.random() * (drop.max - drop.min + 1));
          if (count > 0) spawnDrop(room, mob.dim, mob.x, mob.y + 0.4, { id: drop.id, count });
        }
        room.mobs = room.mobs.filter((m) => m.uid !== mob.uid);
      }
    });

    socket.on('crystal:hit', (uid: number) => {
      if (!currentRoomId) return;
      const room = rooms.get(currentRoomId);
      if (!room) return;
      const crys = room.crystals.find((c) => c.uid === uid && c.alive);
      if (!crys) return;
      crys.alive = false;
      crys.hp = 0;
      if (room.dragon.healingCrystalUid === crys.uid) {
        room.dragon.hp = Math.max(1, room.dragon.hp - 12);
        room.dragon.hurtTimer = 0.35;
        room.dragon.healingCrystalUid = null;
      }
      io.to(room.roomId).emit('crystal:destroyed', { uid: crys.uid, x: crys.x, y: crys.y });
    });

    socket.on('dragon:hit', (damage: number) => {
      if (!currentRoomId) return;
      const room = rooms.get(currentRoomId);
      if (!room || !room.dragon.alive || room.dragon.phase === 'dying') return;
      const dmg = Math.max(1, Math.min(25, Number(damage) || 4));
      room.dragon.hp = Math.max(0, room.dragon.hp - dmg);
      room.dragon.hurtTimer = 0.25;
    });

    socket.on('chat:send', (text: string) => {
      if (!currentRoomId) return;
      const room = rooms.get(currentRoomId);
      const p = room?.players.get(socket.id);
      if (!room || !p) return;
      const clean = sanitizeText(text, 240);
      if (!clean) return;
      const msg: ChatMessage = {
        id: `msg_${Date.now()}_${Math.random()}`,
        sender: p.name,
        text: clean,
        timestamp: Date.now(),
      };
      room.chat.push(msg);
      if (room.chat.length > 40) room.chat.shift();
      io.to(room.roomId).emit('chat:msg', msg);
    });

    socket.on('world:backup', (cb) => {
      if (!currentRoomId) return;
      const room = rooms.get(currentRoomId);
      if (!room || typeof cb !== 'function') return;
      cb({
        name: room.name,
        seed: room.world.seed,
        gameMode: room.gameMode,
        dayCount: room.dayCount,
        timeOfDay: room.timeOfDay,
        modifiedChunks: room.world.modifiedChunks,
        furnaces: room.world.furnaces,
        chests: room.world.chests,
        saplings: room.world.saplings,
        dragonDefeated: room.dragonDefeated,
      });
    });

    socket.on('disconnect', () => {
      leaveCurrentRoom();
    });
  });

  // Authoritative 20Hz Server Simulation Loop across all active rooms
  setInterval(() => {
    const dt = 0.05;
    const now = Date.now();

    for (const [roomId, room] of rooms.entries()) {
      if (room.players.size === 0) {
        if (room.emptySince && now - room.emptySince > 10 * 60 * 1000) {
          rooms.delete(roomId);
        }
        continue;
      }

      // Day/Night cycle
      room.timeOfDay += dt / 360;
      if (room.timeOfDay >= 1) {
        room.timeOfDay -= 1;
        room.dayCount++;
      }

      // Tick planted saplings & broadcast grown trees
      const grownBlocks = room.world.tickSaplings(dt);
      if (grownBlocks.length > 0) {
        io.to(roomId).emit('blocks:batch', grownBlocks);
      }

      // Tick furnaces
      for (const [key, f] of Object.entries(room.world.furnaces)) {
        const smelt = f.input ? getSmeltResult(f.input.id) : null;
        const canOut = smelt && (!f.output || (f.output.id === smelt.outputId && f.output.count + smelt.count <= 64));
        if (f.burnTime > 0) f.burnTime = Math.max(0, f.burnTime - dt);
        if (smelt && canOut) {
          if (f.burnTime <= 0 && f.fuel && f.fuel.count > 0) {
            const fd = getItemDef(f.fuel.id);
            if (fd?.fuelTime) {
              f.maxBurnTime = fd.fuelTime;
              f.burnTime = fd.fuelTime;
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
              io.to(roomId).emit('container:update', { kind: 'furnace', key, furnace: f });
            }
          } else {
            f.cookTime = 0;
          }
        } else {
          f.cookTime = 0;
        }
      }

      // Build player target array
      const targets: MobTargetPlayer[] = Array.from(room.players.values()).map((p) => ({
        id: p.id,
        x: p.x,
        y: p.y,
        width: 0.65,
        height: 1.75,
        dim: p.dim,
        hp: p.hp,
        isCreative: p.isCreative,
        wearsGold: p.wearsGold,
      }));

      // Spawn mobs around active players
      room.mobSpawnAccum += dt;
      if (room.mobSpawnAccum >= 3.5 && room.mobs.length < 22) {
        room.mobSpawnAccum = 0;
        const sample = Array.from(room.players.values())[Math.floor(Math.random() * room.players.size)];
        if (sample) {
          const sx = Math.floor(sample.x) + (Math.random() < 0.5 ? -1 : 1) * (13 + Math.floor(Math.random() * 14));
          if (sample.dim === DimensionId.Overworld) {
            const sy = room.world.getSurfaceHeight(sx, DimensionId.Overworld);
            const night = isNightTime(room.timeOfDay);
            if (sy <= SEA_LEVEL) {
              const pool = night
                ? [MobType.Zombie, MobType.Skeleton, MobType.Spider, MobType.Creeper, MobType.Enderman]
                : [MobType.Cow, MobType.Pig, MobType.Sheep, MobType.Chicken, MobType.Villager];
              room.mobs.push(createMob(pool[Math.floor(Math.random() * pool.length)], sx + 0.5, sy - 2, DimensionId.Overworld));
            }
          } else if (sample.dim === DimensionId.Nether) {
            const sy = room.world.getSurfaceHeight(sx, DimensionId.Nether);
            if (sy < NETHER_LAVA_LEVEL - 2) {
              const pool = [
                MobType.ZombiePiglin,
                MobType.Piglin,
                MobType.Ghast,
                MobType.MagmaCube,
                MobType.Blaze,
                MobType.WitherSkeleton,
              ];
              const t = pool[Math.floor(Math.random() * pool.length)];
              const yOff = t === MobType.Ghast || t === MobType.Blaze ? sy - 9 : sy - 2;
              room.mobs.push(createMob(t, sx + 0.5, yOff, DimensionId.Nether));
            }
          } else if (sample.dim === DimensionId.End && Math.abs(sx) <= 60) {
            room.mobs.push(createMob(MobType.Enderman, sx + 0.5, END_ISLAND_Y - 3, DimensionId.End));
          }
        }
      }

      // Update Mobs
      updateMobs(room.mobs, room.world, targets, room.timeOfDay, dt, {
        onDamagePlayer: (pid, amt, knockX) => {
          io.to(pid).emit('player:hurt', { amount: amt, knockX });
        },
        onCreeperExplode: (ex, ey, dim) => {
          const updates: { dim: DimensionId; wx: number; wy: number; id: BlockId }[] = [];
          for (let wx = Math.floor(ex - 3); wx <= Math.ceil(ex + 3); wx++) {
            for (let wy = Math.floor(ey - 3); wy <= Math.ceil(ey + 3); wy++) {
              if (Math.hypot(wx + 0.5 - ex, wy + 0.5 - ey) <= 3.1) {
                const b = room.world.getBlock(wx, wy, dim);
                if (b !== BlockId.Air && b !== BlockId.Bedrock && b !== BlockId.Obsidian) {
                  room.world.setBlock(wx, wy, BlockId.Air, dim);
                  updates.push({ dim, wx, wy, id: BlockId.Air });
                }
              }
            }
          }
          io.to(roomId).emit('blocks:batch', updates);
          io.to(roomId).emit('explosion', { dim, x: ex, y: ey, radius: 3.1 });
        },
        onCreeperHiss: () => {},
        onSpawnProjectile: (proj) => {
          room.projectiles.push(proj);
        },
        onMobDied: (mob) => {
          const spec = MOB_SPECS[mob.type];
          for (const drop of spec.drops) {
            const count = drop.min + Math.floor(Math.random() * (drop.max - drop.min + 1));
            if (count > 0) spawnDrop(room, mob.dim, mob.x, mob.y + 0.4, { id: drop.id, count });
          }
        },
      });

      // Update Ender Dragon if any player is in The End
      const endPlayers = targets.filter((p) => p.dim === DimensionId.End);
      if (endPlayers.length > 0 && room.dragon.alive) {
        updateEnderDragon(room.dragon, room.crystals, endPlayers, dt, {
          onDamagePlayer: (pid, amt, knockX) => {
            io.to(pid).emit('player:hurt', { amount: amt, knockX });
          },
          onSpawnProjectile: (proj) => {
            room.projectiles.push(proj);
          },
          onDragonDefeated: () => {
            room.dragonDefeated = true;
            room.world.spawnEndReturnPortal();
            const updates: { dim: DimensionId; wx: number; wy: number; id: BlockId }[] = [];
            for (let dx = -2; dx <= 2; dx++) {
              for (let dy = -3; dy <= 0; dy++) {
                const wy = END_ISLAND_Y + dy;
                updates.push({
                  dim: DimensionId.End,
                  wx: dx,
                  wy,
                  id: room.world.getBlock(dx, wy, DimensionId.End),
                });
              }
            }
            io.to(roomId).emit('blocks:batch', updates);
            io.to(roomId).emit('dragon:defeated');
            addSystemChat(io, room, 'The Ender Dragon has been defeated! Return portal & Dragon Egg spawned!');
          },
        });
      }

      // Update Projectiles
      for (let i = room.projectiles.length - 1; i >= 0; i--) {
        const pr = room.projectiles[i];
        pr.life -= dt;
        if (pr.kind === 'arrow') pr.vy += 12 * dt;
        pr.x += pr.vx * dt;
        pr.y += pr.vy * dt;
        if (pr.life <= 0) {
          room.projectiles.splice(i, 1);
          continue;
        }
        const b = room.world.getBlock(Math.floor(pr.x), Math.floor(pr.y), pr.dim);
        if (getBlockDef(b).solid) {
          if (pr.kind === 'dragon_fireball') {
            io.to(roomId).emit('hazard:cloud', { dim: pr.dim, x: pr.x, y: pr.y });
          }
          room.projectiles.splice(i, 1);
          continue;
        }
        for (const p of targets) {
          if (p.dim !== pr.dim) continue;
          if (pr.x >= p.x - 0.35 && pr.x <= p.x + 0.35 && pr.y >= p.y && pr.y <= p.y + 1.75) {
            io.to(p.id).emit('player:hurt', { amount: pr.damage, knockX: pr.vx >= 0 ? 4 : -4 });
            room.projectiles.splice(i, 1);
            break;
          }
        }
      }

      // Update Drops physics
      for (let i = room.drops.length - 1; i >= 0; i--) {
        const d = room.drops[i];
        d.age += dt;
        if (d.pickupDelay > 0) d.pickupDelay -= dt;
        if (d.age > 180) {
          room.drops.splice(i, 1);
          continue;
        }
        d.vy = Math.min(12, d.vy + 20 * dt);
        d.vx *= 0.9;
        const nx = d.x + d.vx * dt;
        if (!getBlockDef(room.world.getBlock(Math.floor(nx), Math.floor(d.y), d.dim)).solid) d.x = nx;
        const ny = d.y + d.vy * dt;
        if (!getBlockDef(room.world.getBlock(Math.floor(d.x), Math.floor(ny + 0.18), d.dim)).solid) d.y = ny;
        else d.vy = 0;
      }

      // Broadcast world snapshot
      io.to(roomId).emit('world:tick', {
        timeOfDay: room.timeOfDay,
        dayCount: room.dayCount,
        players: Array.from(room.players.values()),
        mobs: room.mobs,
        drops: room.drops,
        projectiles: room.projectiles,
        dragon: room.dragon,
        crystals: room.crystals,
        dragonDefeated: room.dragonDefeated,
      });
    }
  }, 50);

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const port = Number(process.env.PORT) || 3000;
  server.listen(port, '0.0.0.0', () => {
    console.log(`Craftlands 2D server listening on http://0.0.0.0:${port}`);
  });
}

startServer();
