import React, { useEffect, useRef, useState } from 'react';
import {
  Play,
  Plus,
  Trash2,
  Compass,
  Users,
  Server,
  RefreshCw,
  Lock,
  Download,
  Upload,
} from 'lucide-react';
import { DimensionId, GameMode, RoomInfo, WorldSaveData, WorldSaveMeta } from '../game/types';
import {
  createNewWorldData,
  deleteWorld,
  exportWorldBackup,
  hashSeedString,
  importWorldBackup,
  listWorlds,
  loadWorld,
  saveWorld,
} from '../game/storage';
import { drawSkyAndParallax } from '../game/lighting';
import { World, WORLD_HEIGHT } from '../game/worldGen';
import { getBlockTexture } from '../game/textures';
import { JoinedRoomPayload, networkClient } from '../game/network';

interface TitleScreenProps {
  onStartWorld: (worldData: WorldSaveData) => void;
  onJoinMultiplayer: (worldData: WorldSaveData, joined: JoinedRoomPayload) => void;
}

type LauncherTab = 'singleplayer' | 'multiplayer' | 'host';

function getStoredPlayerName(): string {
  try {
    return localStorage.getItem('craftlands_player_name') || 'Steve';
  } catch {
    return 'Steve';
  }
}

function setStoredPlayerName(name: string) {
  try {
    localStorage.setItem('craftlands_player_name', name);
  } catch {
    // Ignore storage errors
  }
}

function triggerJsonDownload(filename: string, content: string) {
  const blob = new Blob([content], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  onStartWorld,
  onJoinMultiplayer,
}) => {
  const bgCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [tab, setTab] = useState<LauncherTab>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('room') ? 'multiplayer' : 'singleplayer';
  });

  // Singleplayer state
  const [worlds, setWorlds] = useState<WorldSaveMeta[]>([]);
  const [loading, setLoading] = useState(true);
  const [worldName, setWorldName] = useState('Overworld');
  const [seedInput, setSeedInput] = useState('');
  const [gameMode, setGameMode] = useState<GameMode>('survival');
  const [creating, setCreating] = useState(false);
  const [spFeedback, setSpFeedback] = useState<string | null>(null);

  // Multiplayer join state
  const [playerName, setPlayerName] = useState<string>(getStoredPlayerName);
  const [joinRoomId, setJoinRoomId] = useState<string>(() => {
    const params = new URLSearchParams(window.location.search);
    return (params.get('room') || '').trim().toUpperCase();
  });
  const [joinPassword, setJoinPassword] = useState('');
  const [rooms, setRooms] = useState<RoomInfo[]>([]);
  const [roomsLoading, setRoomsLoading] = useState(false);
  const [mpError, setMpError] = useState<string | null>(null);
  const [mpBusy, setMpBusy] = useState(false);

  // Host room state
  const [hostRoomName, setHostRoomName] = useState('Craftlands Survival Server');
  const [hostPassword, setHostPassword] = useState('');
  const [hostMaxPlayers, setHostMaxPlayers] = useState(8);
  const [hostSeed, setHostSeed] = useState('');
  const [hostMode, setHostMode] = useState<GameMode>('survival');
  const [hostSourceWorldId, setHostSourceWorldId] = useState<string>('new');
  const [hostError, setHostError] = useState<string | null>(null);
  const [hostBusy, setHostBusy] = useState(false);

  const refreshWorlds = async () => {
    setLoading(true);
    const list = await listWorlds();
    setWorlds(list);
    setLoading(false);
  };

  const refreshRooms = async () => {
    setRoomsLoading(true);
    const list = await networkClient.listRooms();
    setRooms(list);
    setRoomsLoading(false);
  };

  useEffect(() => {
    refreshWorlds();
  }, []);

  useEffect(() => {
    if (tab === 'multiplayer') {
      refreshRooms();
    }
  }, [tab]);

  // Animated live-world panorama backdrop
  useEffect(() => {
    const canvas = bgCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const previewWorld = new World(424242);
    let camX = 0;
    let raf = 0;
    let last = performance.now();
    let time = 0.22;
    let chunkSyncAccum = 0;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const render = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      camX += dt * 42;
      time = (time + dt * 0.004) % 1;
      chunkSyncAccum += dt;

      const w = canvas.width;
      const h = canvas.height;
      const tile = 32;
      const camY = 64 * tile;
      if (chunkSyncAccum > 0.5) {
        chunkSyncAccum = 0;
        previewWorld.updateActiveChunks(DimensionId.Overworld, camX / tile + 18, 76, 5, 4);
      }

      ctx.imageSmoothingEnabled = false;
      drawSkyAndParallax(ctx, w, h, camX, 1850, time, DimensionId.Overworld);

      const startWX = Math.floor(camX / tile) - 1;
      const endWX = Math.ceil((camX + w) / tile) + 1;
      const startWY = Math.max(0, Math.floor(camY / tile) - 1);
      const endWY = Math.min(WORLD_HEIGHT - 1, Math.ceil((camY + h) / tile) + 1);

      for (let wy = startWY; wy <= endWY; wy++) {
        for (let wx = startWX; wx <= endWX; wx++) {
          const b = previewWorld.getBlock(wx, wy, DimensionId.Overworld);
          if (b === 0) continue;
          const sx = wx * tile - Math.round(camX);
          const sy = wy * tile - camY;
          ctx.drawImage(getBlockTexture(b), sx, sy, tile, tile);
        }
      }

      const scrim = ctx.createLinearGradient(0, 0, 0, h);
      scrim.addColorStop(0, 'rgba(10, 14, 20, 0.58)');
      scrim.addColorStop(0.5, 'rgba(10, 14, 20, 0.48)');
      scrim.addColorStop(1, 'rgba(10, 14, 20, 0.80)');
      ctx.fillStyle = scrim;
      ctx.fillRect(0, 0, w, h);

      raf = requestAnimationFrame(render);
    };
    raf = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
    };
  }, []);

  const handleCreateSingleplayer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (creating) return;
    setCreating(true);
    const data = createNewWorldData(worldName, seedInput, gameMode);
    await saveWorld(data);
    onStartWorld(data);
  };

  const handlePlaySaved = async (id: string) => {
    const data = await loadWorld(id);
    if (data) onStartWorld(data);
  };

  const handleExportSaved = async (id: string) => {
    const data = await loadWorld(id);
    if (!data) return;
    const slug = data.name.toLowerCase().replace(/[^a-z0-9]+/g, '_') || 'world';
    triggerJsonDownload(`${slug}_backup.json`, exportWorldBackup(data));
    setSpFeedback(`Exported "${data.name}" backup.`);
    setTimeout(() => setSpFeedback(null), 3000);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const text = await file.text();
    const restored = await importWorldBackup(text);
    if (!restored) {
      setSpFeedback('Invalid world backup file.');
    } else {
      setSpFeedback(`Imported "${restored.name}".`);
      await refreshWorlds();
    }
    setTimeout(() => setSpFeedback(null), 3500);
  };

  const handleDelete = async (id: string) => {
    await deleteWorld(id);
    await refreshWorlds();
  };

  const handleJoinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (mpBusy) return;
    const cleanName = playerName.trim() || 'Player';
    const cleanRoom = joinRoomId.trim().toUpperCase();
    if (!cleanRoom) {
      setMpError('Enter a Room ID to join.');
      return;
    }
    setStoredPlayerName(cleanName);
    setMpError(null);
    setMpBusy(true);
    const res = await networkClient.joinRoom({
      roomId: cleanRoom,
      playerName: cleanName,
      password: joinPassword || undefined,
    });
    setMpBusy(false);
    if (!res.ok || !res.joined) {
      setMpError(res.error || 'Could not join room.');
      return;
    }
    const localShell = createNewWorldData(
      res.joined.roomInfo.name,
      String(res.joined.roomInfo.seed),
      res.joined.roomInfo.gameMode
    );
    onJoinMultiplayer(localShell, res.joined);
  };

  const handleHostSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (hostBusy) return;
    const cleanName = playerName.trim() || 'Host';
    setStoredPlayerName(cleanName);
    setHostError(null);
    setHostBusy(true);

    let worldBackup: WorldSaveData | undefined;
    let effectiveSeed = hostSeed.trim() ? hashSeedString(hostSeed) : undefined;
    let effectiveMode = hostMode;

    if (hostSourceWorldId !== 'new') {
      const saved = await loadWorld(hostSourceWorldId);
      if (saved) {
        worldBackup = saved;
        effectiveSeed = saved.seed;
        effectiveMode = saved.gameMode;
      }
    }

    const res = await networkClient.createRoom({
      playerName: cleanName,
      roomName: hostRoomName.trim() || `${cleanName}'s World`,
      password: hostPassword.trim() || undefined,
      maxPlayers: Math.max(2, Math.min(32, hostMaxPlayers)),
      seed: effectiveSeed,
      gameMode: effectiveMode,
      worldBackup,
    });
    setHostBusy(false);

    if (!res.ok || !res.joined) {
      setHostError(res.error || 'Failed to create multiplayer server.');
      return;
    }

    const localShell = createNewWorldData(
      res.joined.roomInfo.name,
      String(res.joined.roomInfo.seed),
      res.joined.roomInfo.gameMode
    );
    onJoinMultiplayer(localShell, res.joined);
  };

  return (
    <div className="relative w-full h-full overflow-hidden flex flex-col justify-between">
      <canvas ref={bgCanvasRef} className="absolute inset-0 w-full h-full pointer-events-none" />

      <div className="relative z-10 flex-1 overflow-y-auto px-4 py-5 md:px-10 md:py-8 flex flex-col items-center justify-center">
        {/* Title Lockup */}
        <div className="flex flex-col items-center mb-5 text-center">
          <div className="flex items-center gap-3 mb-2">
            <svg width="44" height="44" viewBox="0 0 16 16" className="pixelated drop-shadow-lg">
              <rect x="0" y="0" width="16" height="5" fill="#5da132" />
              <rect x="0" y="5" width="16" height="11" fill="#866043" />
              <rect x="2" y="5" width="3" height="2" fill="#488225" />
              <rect x="8" y="5" width="4" height="2" fill="#52942c" />
              <rect x="13" y="5" width="2" height="2" fill="#488225" />
              <rect x="3" y="9" width="2" height="2" fill="#6b4931" />
              <rect x="10" y="11" width="3" height="2" fill="#6b4931" />
            </svg>
            <h1
              className="font-pixel text-3xl sm:text-5xl font-bold tracking-wider text-white"
              style={{ textShadow: '3px 3px 0 #1c2814, 0 6px 18px rgba(0,0,0,0.6)' }}
            >
              CRAFTLANDS 2D
            </h1>
          </div>
          <p className="text-sm text-stone-200/90 max-w-xl">
            Infinite chunked Overworld, Nether &amp; The End dimensions, Ender Dragon boss fight, and real-time online multiplayer.
          </p>
        </div>

        {/* Mode Switcher Bar */}
        <div className="w-full max-w-4xl grid grid-cols-3 gap-2 mb-4">
          <button
            type="button"
            onClick={() => setTab('singleplayer')}
            className={`py-2.5 px-3 font-pixel text-xs sm:text-sm border flex items-center justify-center gap-2 cursor-pointer transition-colors ${
              tab === 'singleplayer'
                ? 'bg-lime-700 border-lime-400 text-white'
                : 'bg-stone-900/90 border-stone-700 text-stone-300 hover:text-white'
            }`}
          >
            <Compass className="w-4 h-4" />
            Singleplayer
          </button>
          <button
            type="button"
            onClick={() => setTab('multiplayer')}
            className={`py-2.5 px-3 font-pixel text-xs sm:text-sm border flex items-center justify-center gap-2 cursor-pointer transition-colors ${
              tab === 'multiplayer'
                ? 'bg-sky-700 border-sky-400 text-white'
                : 'bg-stone-900/90 border-stone-700 text-stone-300 hover:text-white'
            }`}
          >
            <Users className="w-4 h-4" />
            Multiplayer
          </button>
          <button
            type="button"
            onClick={() => setTab('host')}
            className={`py-2.5 px-3 font-pixel text-xs sm:text-sm border flex items-center justify-center gap-2 cursor-pointer transition-colors ${
              tab === 'host'
                ? 'bg-amber-700 border-amber-400 text-white'
                : 'bg-stone-900/90 border-stone-700 text-stone-300 hover:text-white'
            }`}
          >
            <Server className="w-4 h-4" />
            Host Server
          </button>
        </div>

        {/* TAB 1: SINGLEPLAYER */}
        {tab === 'singleplayer' && (
          <div className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-2 gap-5 items-stretch">
            <form
              onSubmit={handleCreateSingleplayer}
              className="bg-stone-900/90 border border-stone-700/80 p-5 flex flex-col justify-between shadow-2xl"
            >
              <div>
                <h2 className="font-pixel text-lg text-white mb-4 flex items-center gap-2">
                  <Plus className="w-5 h-5 text-lime-400" />
                  Create New World
                </h2>

                <div className="space-y-3.5">
                  <div>
                    <label className="block text-xs font-medium text-stone-300 mb-1">
                      World Name
                    </label>
                    <input
                      type="text"
                      value={worldName}
                      onChange={(e) => setWorldName(e.target.value)}
                      maxLength={28}
                      placeholder="My Survival World"
                      className="w-full px-3 py-2 bg-stone-950 border border-stone-700 text-sm text-white focus:outline-none focus:border-lime-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-stone-300 mb-1">
                      World Seed (optional)
                    </label>
                    <input
                      type="text"
                      value={seedInput}
                      onChange={(e) => setSeedInput(e.target.value)}
                      maxLength={24}
                      placeholder="Random if blank"
                      className="w-full px-3 py-2 bg-stone-950 border border-stone-700 text-sm text-white font-mono-num focus:outline-none focus:border-lime-500"
                    />
                  </div>

                  <div>
                    <span className="block text-xs font-medium text-stone-300 mb-1">
                      Game Mode
                    </span>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setGameMode('survival')}
                        className={`py-2 px-3 text-sm font-medium border cursor-pointer ${
                          gameMode === 'survival'
                            ? 'bg-lime-700 border-lime-500 text-white'
                            : 'bg-stone-950 border-stone-700 text-stone-300 hover:text-white'
                        }`}
                      >
                        Survival
                      </button>
                      <button
                        type="button"
                        onClick={() => setGameMode('creative')}
                        className={`py-2 px-3 text-sm font-medium border cursor-pointer ${
                          gameMode === 'creative'
                            ? 'bg-amber-700 border-amber-500 text-white'
                            : 'bg-stone-950 border-stone-700 text-stone-300 hover:text-white'
                        }`}
                      >
                        Creative
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={creating}
                className="mt-5 w-full py-3 px-4 mc-btn mc-btn-primary font-pixel text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                {creating ? 'Generating World...' : 'Create & Play'}
              </button>
            </form>

            <div className="bg-stone-900/90 border border-stone-700/80 p-5 flex flex-col shadow-2xl min-h-[320px]">
              <div className="flex items-center justify-between gap-2 mb-3">
                <h2 className="font-pixel text-lg text-white flex items-center gap-2">
                  <Compass className="w-5 h-5 text-sky-400" />
                  Saved Worlds
                </h2>
                <div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="application/json,.json"
                    onChange={handleImportFile}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-2.5 py-1.5 bg-stone-800 hover:bg-stone-700 border border-stone-600 text-xs text-stone-200 flex items-center gap-1.5 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    Import Backup
                  </button>
                </div>
              </div>

              {spFeedback && (
                <div className="mb-2 px-2.5 py-1.5 bg-stone-800 border border-lime-600/60 text-xs text-lime-300">
                  {spFeedback}
                </div>
              )}

              {loading ? (
                <div className="flex-1 flex items-center justify-center text-sm text-stone-400">
                  Loading saved worlds...
                </div>
              ) : worlds.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center text-center px-4 text-stone-400">
                  <p className="text-sm">No saved worlds yet.</p>
                  <p className="text-xs mt-1 text-stone-500">
                    Create a world or import a JSON world backup.
                  </p>
                </div>
              ) : (
                <div className="flex-1 overflow-y-auto space-y-2.5 pr-1 max-h-[280px]">
                  {worlds.map((w) => (
                    <div
                      key={w.id}
                      className="bg-stone-950/90 border border-stone-700/70 p-3 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-white truncate">{w.name}</div>
                        <div className="text-xs text-stone-400 flex items-center gap-1.5 mt-0.5 font-mono-num">
                          <span className="capitalize">{w.gameMode}</span>
                          <span aria-hidden="true">·</span>
                          <span>Day {w.dayCount}</span>
                          <span aria-hidden="true">·</span>
                          <span>Seed {w.seed}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handlePlaySaved(w.id)}
                          className="px-3 py-2 mc-btn mc-btn-primary text-xs font-medium flex items-center gap-1 cursor-pointer"
                        >
                          <Play className="w-3.5 h-3.5 fill-current" />
                          Play
                        </button>
                        <button
                          type="button"
                          onClick={() => handleExportSaved(w.id)}
                          title="Export Backup (.json)"
                          className="p-2 bg-stone-800 hover:bg-stone-700 border border-stone-600 text-stone-300 hover:text-white cursor-pointer"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(w.id)}
                          aria-label={`Delete ${w.name}`}
                          className="p-2 bg-stone-800 hover:bg-red-700 border border-stone-600 text-stone-300 hover:text-white cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: MULTIPLAYER JOIN & SERVER BROWSER */}
        {tab === 'multiplayer' && (
          <div className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-12 gap-5 items-stretch">
            <form
              onSubmit={handleJoinSubmit}
              className="md:col-span-5 bg-stone-900/90 border border-stone-700/80 p-5 flex flex-col justify-between shadow-2xl"
            >
              <div>
                <h2 className="font-pixel text-lg text-white mb-4 flex items-center gap-2">
                  <Users className="w-5 h-5 text-sky-400" />
                  Join Server
                </h2>

                <div className="space-y-3.5">
                  <div>
                    <label className="block text-xs font-medium text-stone-300 mb-1">
                      Player Name
                    </label>
                    <input
                      type="text"
                      value={playerName}
                      onChange={(e) => setPlayerName(e.target.value)}
                      maxLength={18}
                      placeholder="Steve"
                      className="w-full px-3 py-2 bg-stone-950 border border-stone-700 text-sm text-white focus:outline-none focus:border-sky-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-stone-300 mb-1">
                      Room ID
                    </label>
                    <input
                      type="text"
                      value={joinRoomId}
                      onChange={(e) => setJoinRoomId(e.target.value.toUpperCase())}
                      maxLength={12}
                      placeholder="MC-XXXX"
                      className="w-full px-3 py-2 bg-stone-950 border border-stone-700 text-sm text-white font-mono-num uppercase focus:outline-none focus:border-sky-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-stone-300 mb-1">
                      Room Password (if private)
                    </label>
                    <input
                      type="password"
                      value={joinPassword}
                      onChange={(e) => setJoinPassword(e.target.value)}
                      maxLength={32}
                      placeholder="Leave blank if public"
                      className="w-full px-3 py-2 bg-stone-950 border border-stone-700 text-sm text-white focus:outline-none focus:border-sky-500"
                    />
                  </div>

                  {mpError && (
                    <div className="px-3 py-2 bg-red-950/80 border border-red-700 text-xs text-red-200">
                      {mpError}
                    </div>
                  )}
                </div>
              </div>

              <button
                type="submit"
                disabled={mpBusy}
                className="mt-5 w-full py-3 px-4 bg-sky-700 hover:bg-sky-600 border-2 border-sky-400 text-white font-pixel text-sm flex items-center justify-center gap-2 cursor-pointer"
              >
                <Play className="w-4 h-4 fill-current" />
                {mpBusy ? 'Connecting...' : 'Join Room'}
              </button>
            </form>

            <div className="md:col-span-7 bg-stone-900/90 border border-stone-700/80 p-5 flex flex-col shadow-2xl min-h-[320px]">
              <div className="flex items-center justify-between gap-2 mb-3">
                <h2 className="font-pixel text-lg text-white flex items-center gap-2">
                  <Server className="w-5 h-5 text-lime-400" />
                  Online Rooms
                </h2>
                <button
                  type="button"
                  onClick={refreshRooms}
                  className="px-2.5 py-1.5 bg-stone-800 hover:bg-stone-700 border border-stone-600 text-xs text-stone-200 flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${roomsLoading ? 'animate-spin' : ''}`} />
                  Refresh
                </button>
              </div>

              {roomsLoading ? (
                <div className="flex-1 flex items-center justify-center text-sm text-stone-400">
                  Scanning active servers...
                </div>
              ) : rooms.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center text-center px-4 text-stone-400">
                  <p className="text-sm">No active multiplayer servers found.</p>
                  <p className="text-xs mt-1 text-stone-500">
                    Switch to the Host Server tab to launch a room and share the Room ID with friends.
                  </p>
                </div>
              ) : (
                <div className="flex-1 overflow-y-auto space-y-2.5 pr-1 max-h-[280px]">
                  {rooms.map((r) => (
                    <div
                      key={r.roomId}
                      className="bg-stone-950/90 border border-stone-700/70 p-3 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-white flex items-center gap-1.5 truncate">
                          {r.hasPassword && <Lock className="w-3.5 h-3.5 text-amber-400 shrink-0" />}
                          <span className="truncate">{r.name}</span>
                        </div>
                        <div className="text-xs text-stone-400 flex items-center gap-1.5 mt-0.5 font-mono-num flex-wrap">
                          <span className="text-sky-300">{r.roomId}</span>
                          <span aria-hidden="true">·</span>
                          <span>Host: {r.hostName}</span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {r.playerCount}/{r.maxPlayers} Players
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="capitalize">{r.gameMode}</span>
                          <span aria-hidden="true">·</span>
                          <span>Day {r.dayCount}</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setJoinRoomId(r.roomId)}
                        className="px-3 py-2 bg-sky-700 hover:bg-sky-600 border border-sky-400 text-white text-xs font-semibold shrink-0 cursor-pointer"
                      >
                        Select
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: HOST MULTIPLAYER SERVER */}
        {tab === 'host' && (
          <form
            onSubmit={handleHostSubmit}
            className="w-full max-w-2xl bg-stone-900/90 border border-stone-700/80 p-5 md:p-6 shadow-2xl"
          >
            <h2 className="font-pixel text-lg text-white mb-4 flex items-center gap-2">
              <Server className="w-5 h-5 text-amber-400" />
              Host Authoritative Multiplayer Server
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-stone-300 mb-1">
                  Your Player Name
                </label>
                <input
                  type="text"
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value)}
                  maxLength={18}
                  placeholder="Host"
                  className="w-full px-3 py-2 bg-stone-950 border border-stone-700 text-sm text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-stone-300 mb-1">
                  Server / Room Name
                </label>
                <input
                  type="text"
                  value={hostRoomName}
                  onChange={(e) => setHostRoomName(e.target.value)}
                  maxLength={32}
                  placeholder="Craftlands Survival Server"
                  className="w-full px-3 py-2 bg-stone-950 border border-stone-700 text-sm text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-stone-300 mb-1">
                  Password (optional)
                </label>
                <input
                  type="password"
                  value={hostPassword}
                  onChange={(e) => setHostPassword(e.target.value)}
                  maxLength={32}
                  placeholder="Blank for public room"
                  className="w-full px-3 py-2 bg-stone-950 border border-stone-700 text-sm text-white focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-stone-300 mb-1">
                  Max Players (2–32)
                </label>
                <input
                  type="number"
                  min={2}
                  max={32}
                  value={hostMaxPlayers}
                  onChange={(e) => setHostMaxPlayers(Number(e.target.value) || 8)}
                  className="w-full px-3 py-2 bg-stone-950 border border-stone-700 text-sm text-white font-mono-num focus:outline-none focus:border-amber-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-stone-300 mb-1">
                  Load Saved World (optional)
                </label>
                <select
                  value={hostSourceWorldId}
                  onChange={(e) => setHostSourceWorldId(e.target.value)}
                  className="w-full px-3 py-2 bg-stone-950 border border-stone-700 text-sm text-white focus:outline-none focus:border-amber-500"
                >
                  <option value="new">Generate Fresh World</option>
                  {worlds.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name} (Day {w.dayCount})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-stone-300 mb-1">
                  World Seed (if fresh world)
                </label>
                <input
                  type="text"
                  value={hostSeed}
                  onChange={(e) => setHostSeed(e.target.value)}
                  disabled={hostSourceWorldId !== 'new'}
                  maxLength={24}
                  placeholder="Random if blank"
                  className="w-full px-3 py-2 bg-stone-950 border border-stone-700 text-sm text-white font-mono-num disabled:opacity-50 focus:outline-none focus:border-amber-500"
                />
              </div>
            </div>

            {hostSourceWorldId === 'new' && (
              <div className="mt-4">
                <span className="block text-xs font-medium text-stone-300 mb-1">
                  Server Game Mode
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setHostMode('survival')}
                    className={`py-2 px-3 text-sm font-medium border cursor-pointer ${
                      hostMode === 'survival'
                        ? 'bg-lime-700 border-lime-500 text-white'
                        : 'bg-stone-950 border-stone-700 text-stone-300 hover:text-white'
                    }`}
                  >
                    Survival
                  </button>
                  <button
                    type="button"
                    onClick={() => setHostMode('creative')}
                    className={`py-2 px-3 text-sm font-medium border cursor-pointer ${
                      hostMode === 'creative'
                        ? 'bg-amber-700 border-amber-500 text-white'
                        : 'bg-stone-950 border-stone-700 text-stone-300 hover:text-white'
                    }`}
                  >
                    Creative
                  </button>
                </div>
              </div>
            )}

            {hostError && (
              <div className="mt-4 px-3 py-2 bg-red-950/80 border border-red-700 text-xs text-red-200">
                {hostError}
              </div>
            )}

            <button
              type="submit"
              disabled={hostBusy}
              className="mt-5 w-full py-3 px-4 mc-btn mc-btn-primary font-pixel text-sm flex items-center justify-center gap-2 cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              {hostBusy ? 'Starting Server...' : 'Launch Multiplayer World'}
            </button>
          </form>
        )}
      </div>

      {/* Control Hint Line */}
      <div className="relative z-10 py-3 px-4 text-center text-xs text-stone-300/90 bg-stone-950/75 border-t border-stone-800/80">
        A / D Move · Space Jump · Left-Click Mine / Attack · Right-Click Place / Ignite / Portal · E Inventory · T Chat · 1–9 Hotbar · Esc Pause
      </div>
    </div>
  );
};
