import React, { useState } from 'react';
import {
  Play,
  Save,
  Home,
  Volume2,
  VolumeX,
  Smartphone,
  RefreshCw,
  Skull,
  Download,
  Copy,
  Check,
  Users,
} from 'lucide-react';
import { HUDState } from '../game/types';

interface PauseModalProps {
  hud: HUDState;
  onResume: () => void;
  onSaveNow: () => void;
  onExportBackup: () => void;
  onToggleMode: () => void;
  onToggleMute: () => void;
  onToggleMobile: () => void;
  onQuitToTitle: () => void;
}

export const PauseModal: React.FC<PauseModalProps> = ({
  hud,
  onResume,
  onSaveNow,
  onExportBackup,
  onToggleMode,
  onToggleMute,
  onToggleMobile,
  onQuitToTitle,
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopyInvite = async () => {
    if (!hud.roomId) return;
    const url = `${window.location.origin}/?room=${encodeURIComponent(hud.roomId)}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked in some embedded contexts
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
      <div className="mc-panel w-full max-w-md p-6 flex flex-col gap-3">
        <h2 className="font-pixel text-xl text-center text-stone-900 mb-1">Game Paused</h2>

        {hud.isMultiplayer && hud.roomId && (
          <div className="bg-stone-800/90 text-stone-100 border border-stone-950 p-3 flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[11px] text-stone-300">
                <Users className="w-3.5 h-3.5 text-lime-400" />
                <span>Multiplayer Room · {hud.connectedPlayers.length + 1} Online</span>
              </div>
              <div className="font-mono-num text-sm font-bold text-white tracking-wider mt-0.5">
                {hud.roomId}
              </div>
            </div>
            <button
              type="button"
              onClick={handleCopyInvite}
              className="px-2.5 py-1.5 bg-lime-700 hover:bg-lime-600 text-white text-xs font-semibold flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? 'Copied' : 'Copy Invite'}
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={onResume}
          className="w-full py-2.5 px-4 mc-btn mc-btn-primary font-pixel text-sm flex items-center justify-center gap-2 cursor-pointer"
        >
          <Play className="w-4 h-4 fill-current" />
          Resume Game
        </button>

        {!hud.isMultiplayer && (
          <button
            type="button"
            onClick={onSaveNow}
            className="w-full py-2.5 px-4 mc-btn text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            Save World
          </button>
        )}

        <button
          type="button"
          onClick={onExportBackup}
          className="w-full py-2.5 px-4 mc-btn text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer"
        >
          <Download className="w-4 h-4" />
          Export World Backup (.json)
        </button>

        <button
          type="button"
          onClick={onToggleMode}
          disabled={hud.isMultiplayer}
          className={`w-full py-2.5 px-4 mc-btn text-sm font-semibold flex items-center justify-center gap-2 ${
            hud.isMultiplayer ? 'opacity-60 cursor-not-allowed' : 'cursor-pointer'
          }`}
        >
          <RefreshCw className="w-4 h-4" />
          {hud.isMultiplayer
            ? `Server Mode: ${hud.gameMode === 'survival' ? 'Survival' : 'Creative'}`
            : `Switch to ${hud.gameMode === 'survival' ? 'Creative' : 'Survival'} Mode`}
        </button>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onToggleMute}
            className="py-2.5 px-3 mc-btn text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            {hud.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            {hud.muted ? 'Sound Off' : 'Sound On'}
          </button>
          <button
            type="button"
            onClick={onToggleMobile}
            className="py-2.5 px-3 mc-btn text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Smartphone className="w-4 h-4" />
            {hud.mobileMode ? 'Touch On' : 'Touch Off'}
          </button>
        </div>

        <button
          type="button"
          onClick={onQuitToTitle}
          className="w-full py-2.5 px-4 bg-stone-800 hover:bg-red-800 border-2 border-stone-950 text-white text-sm font-semibold flex items-center justify-center gap-2 mt-1 cursor-pointer"
        >
          <Home className="w-4 h-4" />
          {hud.isMultiplayer ? 'Disconnect & Quit' : 'Save & Quit to Title'}
        </button>

        <div className="mt-1 pt-2 border-t border-stone-500/40 text-[11px] text-stone-700 leading-relaxed">
          <div>PC: A/D Move · Shift Sprint · Space Jump · F Fly (Creative) · T Chat</div>
          <div>Left-Click Break / Attack · Right-Click Place / Eat / Use · E Inventory</div>
        </div>
      </div>
    </div>
  );
};

interface DeathModalProps {
  onRespawn: () => void;
  onQuitToTitle: () => void;
}

export const DeathModal: React.FC<DeathModalProps> = ({ onRespawn, onQuitToTitle }) => {
  return (
    <div className="fixed inset-0 z-50 bg-red-950/75 flex items-center justify-center p-4">
      <div className="mc-panel w-full max-w-sm p-6 flex flex-col items-center text-center gap-4">
        <Skull className="w-12 h-12 text-red-700" />
        <div>
          <h2 className="font-pixel text-2xl text-red-800">You Died!</h2>
          <p className="text-xs text-stone-700 mt-1">
            Respawn back at your world spawn point.
          </p>
        </div>
        <button
          type="button"
          onClick={onRespawn}
          className="w-full py-3 px-4 mc-btn mc-btn-primary font-pixel text-sm cursor-pointer"
        >
          Respawn
        </button>
        <button
          type="button"
          onClick={onQuitToTitle}
          className="w-full py-2.5 px-4 mc-btn text-sm font-semibold cursor-pointer"
        >
          Title Screen
        </button>
      </div>
    </div>
  );
};
