import { useEffect, useRef, useState } from 'react';
import { ActiveModalType, HUDState, WorldSaveData } from './game/types';
import { GameEngine } from './game/engine';
import { JoinedRoomPayload, networkClient } from './game/network';
import { exportWorldBackup } from './game/storage';
import { TitleScreen } from './components/TitleScreen';
import { GameHUD } from './components/GameHUD';
import { MobileControls } from './components/MobileControls';
import { InventoryModal } from './components/InventoryModal';
import { VillagerModal } from './components/VillagerModal';
import { DeathModal, PauseModal } from './components/PauseAndDeathModals';

interface ActiveSession {
  worldData: WorldSaveData;
  mpJoined?: JoinedRoomPayload;
}

const INVENTORY_BACKED_MODALS = new Set<ActiveModalType>([
  'inventory',
  'crafting_table',
  'furnace',
  'blast_furnace',
  'smoker',
  'chest',
  'dispenser',
  'dropper',
  'hopper',
  'anvil',
  'enchanting_table',
  'brewing_stand',
  'grindstone',
  'smithing_table',
  'loom',
  'stonecutter',
]);

function downloadJsonFile(filename: string, data: unknown) {
  const text = typeof data === 'string' ? data : JSON.stringify(data, null, 2);
  const blob = new Blob([text], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export default function App() {
  const [session, setSession] = useState<ActiveSession | null>(null);
  const [hud, setHud] = useState<HUDState | null>(null);
  const [chatOpen, setChatOpen] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);

  useEffect(() => {
    if (!session || !canvasRef.current) return;

    const canvas = canvasRef.current;
    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const engine = new GameEngine(
      canvas,
      session.worldData,
      (nextHud) => setHud(nextHud),
      session.mpJoined,
      () => setChatOpen(true)
    );
    engineRef.current = engine;
    engine.start();

    return () => {
      window.removeEventListener('resize', resize);
      engine.destroy();
      engineRef.current = null;
      setChatOpen(false);
    };
  }, [session]);

  useEffect(() => {
    engineRef.current?.setChatFocused(chatOpen);
  }, [chatOpen]);

  const handleQuitToTitle = async () => {
    if (engineRef.current) {
      if (engineRef.current.isMultiplayer) {
        networkClient.disconnect();
      } else {
        await engineRef.current.persistNow();
      }
    }
    setChatOpen(false);
    setSession(null);
    setHud(null);
  };

  const handleExportBackup = async () => {
    const engine = engineRef.current;
    if (!engine) return;
    if (engine.isMultiplayer) {
      const serverBackup = await networkClient.requestBackup();
      if (serverBackup) {
        downloadJsonFile(`multiplayer_${engine.roomId || 'world'}_backup.json`, serverBackup);
        engine.showToast('World Backup Downloaded');
      } else {
        engine.showToast('Could not fetch server backup');
      }
    } else {
      await engine.persistNow();
      const slug = engine.saveData.name.toLowerCase().replace(/[^a-z0-9]+/g, '_') || 'world';
      downloadJsonFile(`${slug}_backup.json`, exportWorldBackup(engine.saveData));
      engine.showToast('World Backup Downloaded');
    }
  };

  if (!session) {
    return (
      <TitleScreen
        onStartWorld={(worldData) => setSession({ worldData })}
        onJoinMultiplayer={(worldData, mpJoined) => setSession({ worldData, mpJoined })}
      />
    );
  }

  const engine = engineRef.current;

  return (
    <div className="relative w-full h-full overflow-hidden bg-stone-950">
      <canvas ref={canvasRef} className="block w-full h-full cursor-crosshair" />

      {hud && engine && (
        <>
          <GameHUD
            hud={hud}
            chatOpen={chatOpen}
            onToggleChat={(open) => setChatOpen(open)}
            onSendChat={(text) => engine.sendChatMessage(text)}
            onSelectSlot={(slot) => engine.setSelectedSlot(slot)}
            onSwapOffhand={() => engine.swapOffhand()}
            onOpenInventory={() =>
              engine.setModal(hud.activeModal === 'none' ? 'inventory' : 'none')
            }
            onPause={() => engine.setModal(hud.activeModal === 'pause' ? 'none' : 'pause')}
            onToggleMute={() => engine.toggleMute()}
            onToggleMobile={() => engine.toggleMobileMode()}
          />

          {hud.mobileMode && hud.activeModal === 'none' && (
            <MobileControls
              flying={hud.flying}
              onMoveInput={(mx, my, jump, brk) => engine.setVirtualInput(mx, my, jump, brk)}
              onPlace={() => engine.triggerVirtualPlace()}
            />
          )}

          {INVENTORY_BACKED_MODALS.has(hud.activeModal) && (
            <InventoryModal
              engine={engine}
              hud={hud}
              onClose={() => engine.setModal('none')}
            />
          )}

          {hud.activeModal === 'villager' && (
            <VillagerModal
              engine={engine}
              hud={hud}
              onClose={() => engine.setModal('none')}
            />
          )}

          {hud.activeModal === 'pause' && (
            <PauseModal
              hud={hud}
              onResume={() => engine.setModal('none')}
              onSaveNow={async () => {
                await engine.persistNow();
                engine.showToast('World Saved');
                engine.setModal('none');
              }}
              onExportBackup={handleExportBackup}
              onToggleMode={() => engine.toggleGameMode()}
              onSetDifficulty={(d) => engine.setDifficulty(d)}
              onSetWeather={(w) => engine.setWeather(w)}
              onToggleMute={() => engine.toggleMute()}
              onToggleMobile={() => engine.toggleMobileMode()}
              onQuitToTitle={handleQuitToTitle}
            />
          )}

          {hud.activeModal === 'dead' && (
            <DeathModal
              onRespawn={() => engine.respawnPlayer()}
              onQuitToTitle={handleQuitToTitle}
            />
          )}
        </>
      )}
    </div>
  );
}
