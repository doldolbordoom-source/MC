import { io, Socket } from 'socket.io-client';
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
  ProjectileEntity,
  RemotePlayer,
  RoomInfo,
} from './types';

export interface JoinedRoomPayload {
  roomInfo: RoomInfo;
  playerId: string;
  spawn: { x: number; y: number };
  timeOfDay: number;
  dayCount: number;
  modifiedChunks: Record<string, Record<string, number>>;
  furnaces: Record<string, FurnaceState>;
  chests: Record<string, ChestState>;
  saplings?: Record<string, number>;
  dragon: EnderDragonState;
  crystals: EndCrystalEntity[];
  dragonDefeated: boolean;
  mobs: MobEntity[];
  drops: DroppedItem[];
  players: RemotePlayer[];
  chat: ChatMessage[];
}

export class NetworkClient {
  public socket: Socket | null = null;
  public playerId: string | null = null;
  public roomId: string | null = null;

  public connect(): Socket {
    if (!this.socket) {
      this.socket = io({
        transports: ['websocket', 'polling'],
        reconnection: true,
        reconnectionAttempts: 10,
      });
    }
    return this.socket;
  }

  public disconnect() {
    if (this.socket) {
      this.socket.emit('room:leave');
      this.socket.disconnect();
      this.socket = null;
    }
    this.playerId = null;
    this.roomId = null;
  }

  public async listRooms(): Promise<RoomInfo[]> {
    try {
      const res = await fetch('/api/rooms');
      if (!res.ok) return [];
      const data = await res.json();
      return data.rooms ?? [];
    } catch {
      return [];
    }
  }

  public createRoom(params: {
    playerName: string;
    roomName: string;
    password?: string;
    maxPlayers: number;
    seed?: number;
    gameMode: GameMode;
    worldBackup?: unknown;
  }): Promise<{ ok: boolean; roomId?: string; error?: string; joined?: JoinedRoomPayload }> {
    const sock = this.connect();
    return new Promise((resolve) => {
      let joinedPayload: JoinedRoomPayload | undefined;
      const onJoined = (p: JoinedRoomPayload) => {
        joinedPayload = p;
        this.playerId = p.playerId;
        this.roomId = p.roomInfo.roomId;
      };
      sock.once('room:joined', onJoined);
      sock.emit('room:create', params, (res: { ok: boolean; roomId?: string; error?: string }) => {
        if (!res.ok) {
          sock.off('room:joined', onJoined);
        }
        resolve({ ...res, joined: joinedPayload });
      });
    });
  }

  public joinRoom(params: {
    roomId: string;
    playerName: string;
    password?: string;
  }): Promise<{ ok: boolean; roomId?: string; error?: string; joined?: JoinedRoomPayload }> {
    const sock = this.connect();
    return new Promise((resolve) => {
      let joinedPayload: JoinedRoomPayload | undefined;
      const onJoined = (p: JoinedRoomPayload) => {
        joinedPayload = p;
        this.playerId = p.playerId;
        this.roomId = p.roomInfo.roomId;
      };
      sock.once('room:joined', onJoined);
      sock.emit('room:join', params, (res: { ok: boolean; roomId?: string; error?: string }) => {
        if (!res.ok) {
          sock.off('room:joined', onJoined);
        }
        resolve({ ...res, joined: joinedPayload });
      });
    });
  }

  public sendMove(data: {
    x: number;
    y: number;
    vx: number;
    vy: number;
    facing: 1 | -1;
    swingTimer: number;
    walkCycle: number;
    heldItemId: string | null;
    armorIds: (string | null)[];
    hp: number;
    alive: boolean;
  }) {
    this.socket?.emit('player:move', data);
  }

  public sendBreakBlock(dim: DimensionId, wx: number, wy: number, shouldDrop: boolean) {
    this.socket?.emit('block:break', { dim, wx, wy, shouldDrop });
  }

  public sendPlaceBlock(dim: DimensionId, wx: number, wy: number, id: BlockId) {
    this.socket?.emit('block:place', { dim, wx, wy, id });
  }

  public ignitePortal(dim: DimensionId, wx: number, wy: number): Promise<boolean> {
    return new Promise((resolve) => {
      if (!this.socket) return resolve(false);
      this.socket.emit('portal:ignite', { dim, wx, wy }, (res: { ok: boolean }) => resolve(Boolean(res?.ok)));
    });
  }

  public boneMealSapling(dim: DimensionId, wx: number, wy: number): Promise<boolean> {
    return new Promise((resolve) => {
      if (!this.socket) return resolve(false);
      this.socket.emit('sapling:bonemeal', { dim, wx, wy }, (res: { ok: boolean }) => resolve(Boolean(res?.ok)));
    });
  }

  public insertEnderEye(wx: number, wy: number): Promise<boolean> {
    return new Promise((resolve) => {
      if (!this.socket) return resolve(false);
      this.socket.emit('ender_eye:insert', { wx, wy }, (res: { ok: boolean }) => resolve(Boolean(res?.ok)));
    });
  }

  public changeDimension(targetDim: DimensionId): Promise<{ dim: DimensionId; x: number; y: number } | null> {
    return new Promise((resolve) => {
      if (!this.socket) return resolve(null);
      this.socket.emit('dimension:change', { targetDim }, (res: { dim: DimensionId; x: number; y: number }) =>
        resolve(res ?? null)
      );
    });
  }

  public syncChest(key: string, slots: (ItemStack | null)[]) {
    this.socket?.emit('container:sync', { kind: 'chest', key, slots });
  }

  public syncFurnace(key: string, furnace: FurnaceState) {
    this.socket?.emit('container:sync', { kind: 'furnace', key, furnace });
  }

  public claimPickup(uid: number): Promise<{ ok: boolean; item?: ItemStack }> {
    return new Promise((resolve) => {
      if (!this.socket) return resolve({ ok: false });
      this.socket.emit('item:pickup', uid, (res: { ok: boolean; item?: ItemStack }) => resolve(res ?? { ok: false }));
    });
  }

  public hitMob(uid: number, damage: number, knockDir: number) {
    this.socket?.emit('mob:hit', { uid, damage, knockDir });
  }

  public hitCrystal(uid: number) {
    this.socket?.emit('crystal:hit', uid);
  }

  public hitDragon(damage: number) {
    this.socket?.emit('dragon:hit', damage);
  }

  public sendChat(text: string) {
    this.socket?.emit('chat:send', text);
  }

  public requestBackup(): Promise<unknown> {
    return new Promise((resolve) => {
      if (!this.socket) return resolve(null);
      this.socket.emit('world:backup', (data: unknown) => resolve(data ?? null));
    });
  }
}

export const networkClient = new NetworkClient();
