import React, { useEffect, useRef, useState } from 'react';
import {
  Volume2,
  VolumeX,
  Pause,
  Backpack,
  Smartphone,
  MessageSquare,
  Users,
  Send,
  X,
  Sun,
  CloudRain,
  CloudLightning,
  Snowflake,
  Flame,
} from 'lucide-react';
import { DimensionId, HUDState, LanguageCode, WeatherType } from '../game/types';
import { getItemDef } from '../game/items';
import { getEnchantSummary, POTION_SPECS } from '../game/enchanting';
import { loadAppSettings, t } from '../game/i18n';
import { ItemIcon } from './ItemIcon';

interface GameHUDProps {
  hud: HUDState;
  chatOpen: boolean;
  onToggleChat: (open: boolean) => void;
  onSendChat: (text: string) => void;
  onSelectSlot: (slot: number) => void;
  onSwapOffhand: () => void;
  onOpenInventory: () => void;
  onPause: () => void;
  onToggleMute: () => void;
  onToggleMobile: () => void;
}

function getTimeLabel(timeVal: number, lang: LanguageCode): string {
  if (timeVal < 0.12) return t('sunrise', lang);
  if (timeVal < 0.42) return t('day', lang);
  if (timeVal < 0.54) return t('sunset', lang);
  return t('night', lang);
}

function getDimLabel(dim: DimensionId, lang: LanguageCode): string {
  if (dim === DimensionId.Nether) return t('nether', lang);
  if (dim === DimensionId.End) return t('theEnd', lang);
  return t('overworld', lang);
}

function getDimColor(dim: DimensionId): string {
  if (dim === DimensionId.Nether) return 'text-orange-400';
  if (dim === DimensionId.End) return 'text-fuchsia-300';
  return 'text-lime-300';
}

function WeatherBadge({ weather, lang }: { weather: WeatherType; lang: LanguageCode }) {
  if (weather === 'thunder') {
    return (
      <span className="inline-flex items-center gap-1 text-amber-300">
        <CloudLightning className="w-3 h-3" />
        {t('thunder', lang)}
      </span>
    );
  }
  if (weather === 'rain') {
    return (
      <span className="inline-flex items-center gap-1 text-sky-300">
        <CloudRain className="w-3 h-3" />
        {t('rain', lang)}
      </span>
    );
  }
  if (weather === 'snow') {
    return (
      <span className="inline-flex items-center gap-1 text-cyan-200">
        <Snowflake className="w-3 h-3" />
        {t('snow', lang)}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-yellow-300">
      <Sun className="w-3 h-3" />
      {t('clear', lang)}
    </span>
  );
}

export const GameHUD: React.FC<GameHUDProps> = ({
  hud,
  chatOpen,
  onToggleChat,
  onSendChat,
  onSelectSlot,
  onSwapOffhand,
  onOpenInventory,
  onPause,
  onToggleMute,
  onToggleMobile,
}) => {
  const lang = loadAppSettings().language;
  const heldItem = hud.hotbar[hud.selectedSlot];
  const heldBaseName = heldItem
    ? heldItem.id === 'potion' && heldItem.potion
      ? POTION_SPECS[heldItem.potion]?.name ?? 'Potion'
      : getItemDef(heldItem.id)?.name ?? heldItem.id
    : null;
  const heldEnchants = heldItem?.enchants ? getEnchantSummary(heldItem.enchants) : '';

  const [playersOpen, setPlayersOpen] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const chatInputRef = useRef<HTMLInputElement | null>(null);
  const chatLogRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (chatOpen) {
      setTimeout(() => chatInputRef.current?.focus(), 10);
    }
  }, [chatOpen]);

  useEffect(() => {
    if (chatLogRef.current) {
      chatLogRef.current.scrollTop = chatLogRef.current.scrollHeight;
    }
  }, [hud.chatMessages.length, chatOpen]);

  const handleChatSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = chatInput.trim();
    if (trimmed) {
      onSendChat(trimmed);
    }
    setChatInput('');
    onToggleChat(false);
  };

  const recentMessages = chatOpen ? hud.chatMessages : hud.chatMessages.slice(-5);
  const showVitals = hud.gameMode === 'survival' || hud.gameMode === 'adventure';

  return (
    <div className="fixed inset-0 pointer-events-none z-20 flex flex-col justify-between p-3 sm:p-4">
      {/* Top Bar */}
      <div className="flex items-start justify-between gap-3">
        {/* Top-Left World Telemetry + Effects + Online Players */}
        <div className="flex flex-col gap-1.5 pointer-events-auto">
          <div className="bg-stone-950/75 border border-stone-700/60 px-3 py-2 text-xs text-stone-100">
            <div className="flex items-center gap-2 font-mono-num flex-wrap">
              <span className="font-semibold text-white">
                {t('day', lang)} {hud.dayCount}
              </span>
              <span aria-hidden="true" className="text-stone-500">·</span>
              <span>
                {hud.dim === DimensionId.Overworld ? getTimeLabel(hud.timeOfDay, lang) : getDimLabel(hud.dim, lang)}
              </span>
              <span aria-hidden="true" className="text-stone-500">·</span>
              <span className={getDimColor(hud.dim)}>{hud.biome}</span>
              {hud.dim === DimensionId.Overworld && (
                <>
                  <span aria-hidden="true" className="text-stone-500">·</span>
                  <WeatherBadge weather={hud.weather} lang={lang} />
                </>
              )}
            </div>
            <div className="font-mono-num text-[11px] text-stone-300 mt-0.5 flex items-center gap-2 flex-wrap">
              <span>X {hud.coords.x} / Y {hud.coords.y}</span>
              <span aria-hidden="true" className="text-stone-500">·</span>
              <span className="capitalize">
                {hud.gameMode}
                {hud.flying ? ' (Flying)' : hud.sneaking ? ' (Sneaking)' : ''}
              </span>
              <span aria-hidden="true" className="text-stone-500">·</span>
              <span className="capitalize text-amber-300">{hud.difficulty}</span>
              <span aria-hidden="true" className="text-stone-500">·</span>
              <span className="text-emerald-300">Lv {hud.xpLevel}</span>
            </div>

            {hud.isMultiplayer && hud.roomId && (
              <div className="font-mono-num text-[11px] text-sky-300 mt-1 pt-1 border-t border-stone-700/70 flex items-center justify-between gap-3">
                <span>Room {hud.roomId}</span>
                <button
                  type="button"
                  onClick={() => setPlayersOpen((v) => !v)}
                  className="flex items-center gap-1 text-stone-200 hover:text-white cursor-pointer"
                >
                  <Users className="w-3.5 h-3.5 text-lime-400" />
                  <span>{hud.connectedPlayers.length + 1} Online</span>
                </button>
              </div>
            )}
          </div>

          {/* Active Status Effects / On Fire */}
          {(hud.onFire || hud.effects.length > 0) && (
            <div className="flex flex-wrap gap-1 max-w-[300px]">
              {hud.onFire && (
                <span className="px-2 py-0.5 bg-orange-950/90 border border-orange-500/80 text-[11px] text-orange-200 flex items-center gap-1 font-medium">
                  <Flame className="w-3 h-3 text-orange-400" />
                  On Fire
                </span>
              )}
              {hud.effects.map((ef) => (
                <span
                  key={ef.type}
                  className="px-2 py-0.5 bg-stone-950/80 border border-sky-600/60 text-[11px] text-sky-200 capitalize font-mono-num"
                >
                  {ef.type.replace(/_/g, ' ')} {Math.ceil(ef.duration)}s
                </span>
              ))}
            </div>
          )}

          {hud.isMultiplayer && playersOpen && (
            <div className="bg-stone-950/85 border border-stone-700/80 px-3 py-2 text-xs text-stone-100 max-w-[260px]">
              <div className="text-[11px] font-semibold text-stone-300 mb-1 flex items-center justify-between">
                <span>Online Players</span>
                <button
                  type="button"
                  onClick={() => setPlayersOpen(false)}
                  className="text-stone-400 hover:text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="space-y-1 max-h-36 overflow-y-auto">
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="text-lime-300 font-semibold truncate">You</span>
                  <span className="font-mono-num text-stone-400 shrink-0">
                    {getDimLabel(hud.dim, lang)} · {hud.hp} HP
                  </span>
                </div>
                {hud.connectedPlayers.map((p) => (
                  <div key={p.id} className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="text-stone-100 truncate">{p.name}</span>
                    <span className="font-mono-num text-stone-400 shrink-0">
                      {getDimLabel(p.dim, lang)} · {Math.ceil(p.hp)} HP
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Top-Center: Boss Health Bars (Ender Dragon + Wither) */}
        <div className="flex-1 max-w-md mx-auto pt-0.5 flex flex-col gap-1.5 pointer-events-none">
          {hud.dragonBar && hud.dragonBar.alive && (
            <div className="bg-stone-950/80 border border-fuchsia-700/70 px-3 py-1.5">
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="font-pixel text-fuchsia-200 tracking-wide">Ender Dragon</span>
                <span className="font-mono-num text-[11px] text-fuchsia-300">
                  {hud.dragonBar.hp} / {hud.dragonBar.maxHp}
                </span>
              </div>
              <div className="w-full h-2.5 bg-stone-900 border border-stone-700 overflow-hidden">
                <div
                  className="h-full bg-fuchsia-500 transition-all duration-150"
                  style={{
                    width: `${Math.max(0, Math.min(100, (hud.dragonBar.hp / hud.dragonBar.maxHp) * 100))}%`,
                  }}
                />
              </div>
            </div>
          )}

          {hud.witherBar && hud.witherBar.alive && (
            <div className="bg-stone-950/85 border border-cyan-500/70 px-3 py-1.5">
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="font-pixel text-cyan-200 tracking-wide">The Wither</span>
                <span className="font-mono-num text-[11px] text-cyan-300">
                  {hud.witherBar.hp} / {hud.witherBar.maxHp}
                </span>
              </div>
              <div className="w-full h-2.5 bg-stone-900 border border-stone-700 overflow-hidden">
                <div
                  className="h-full bg-cyan-500 transition-all duration-150"
                  style={{
                    width: `${Math.max(0, Math.min(100, (hud.witherBar.hp / hud.witherBar.maxHp) * 100))}%`,
                  }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Top-Right Action Buttons */}
        <div className="flex items-center gap-1.5 pointer-events-auto">
          <button
            type="button"
            onClick={() => onToggleChat(!chatOpen)}
            title="Chat (T)"
            className={`w-10 h-10 border flex items-center justify-center cursor-pointer ${
              chatOpen
                ? 'bg-sky-700 border-sky-400 text-white'
                : 'bg-stone-950/80 hover:bg-stone-800 border-stone-600/80 text-stone-100'
            }`}
          >
            <MessageSquare className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onToggleMute}
            title={hud.muted ? 'Unmute Sound' : 'Mute Sound'}
            className="w-10 h-10 bg-stone-950/80 hover:bg-stone-800 border border-stone-600/80 text-stone-100 flex items-center justify-center cursor-pointer"
          >
            {hud.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={onToggleMobile}
            title="Toggle Touch Controls"
            className={`w-10 h-10 border flex items-center justify-center cursor-pointer ${
              hud.mobileMode
                ? 'bg-lime-700 border-lime-500 text-white'
                : 'bg-stone-950/80 hover:bg-stone-800 border-stone-600/80 text-stone-100'
            }`}
          >
            <Smartphone className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onOpenInventory}
            title="Inventory (E)"
            className="h-10 px-3 bg-stone-950/80 hover:bg-stone-800 border border-stone-600/80 text-stone-100 flex items-center gap-1.5 text-xs font-medium cursor-pointer"
          >
            <Backpack className="w-4 h-4" />
            <span className="hidden sm:inline">{t('inventory', lang)}</span>
          </button>
          <button
            type="button"
            onClick={onPause}
            title="Pause (Esc)"
            className="w-10 h-10 bg-stone-950/80 hover:bg-stone-800 border border-stone-600/80 text-stone-100 flex items-center justify-center cursor-pointer"
          >
            <Pause className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Status Toast */}
      {hud.statusToast && (
        <div className="self-center bg-stone-950/85 border border-stone-600 px-4 py-1.5 text-xs font-medium text-white">
          {hud.statusToast}
        </div>
      )}

      {/* Bottom Area: Chat Overlay + Survival Meters + XP Bar + Offhand & Hotbar */}
      <div className="relative flex flex-col items-center gap-1.5">
        {/* Chat Feed / Input Box */}
        {(chatOpen || recentMessages.length > 0) && (
          <div
            className={`self-start sm:absolute sm:left-0 sm:bottom-2 w-full max-w-xs sm:max-w-sm pointer-events-auto ${
              chatOpen ? 'bg-stone-950/85 border border-stone-600 p-2' : 'pointer-events-none'
            }`}
          >
            {recentMessages.length > 0 && (
              <div
                ref={chatLogRef}
                className={`space-y-0.5 text-xs pr-1 ${
                  chatOpen ? 'max-h-40 overflow-y-auto mb-2' : 'max-h-24 overflow-hidden'
                }`}
              >
                {recentMessages.map((m) => (
                  <div
                    key={m.id}
                    className={`px-1.5 py-0.5 leading-snug ${
                      chatOpen ? '' : 'bg-stone-950/60'
                    } ${m.system ? 'text-amber-300' : 'text-stone-100'}`}
                  >
                    {!m.system && (
                      <span className="font-semibold text-sky-300 mr-1.5">&lt;{m.sender}&gt;</span>
                    )}
                    <span className="break-words">{m.text}</span>
                  </div>
                ))}
              </div>
            )}

            {chatOpen && (
              <form onSubmit={handleChatSubmit} className="flex items-center gap-1.5">
                <input
                  ref={chatInputRef}
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Escape') {
                      e.preventDefault();
                      onToggleChat(false);
                    }
                  }}
                  maxLength={180}
                  placeholder="Type a message..."
                  className="flex-1 bg-stone-900 border border-stone-700 px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-sky-500"
                />
                <button
                  type="submit"
                  className="p-1.5 bg-sky-700 hover:bg-sky-600 text-white border border-sky-500 cursor-pointer"
                  aria-label="Send message"
                >
                  <Send className="w-3.5 h-3.5" />
                </button>
              </form>
            )}
          </div>
        )}

        {heldBaseName && (
          <div className="text-xs font-medium text-white bg-stone-950/75 px-2.5 py-0.5 text-center">
            <span>{heldBaseName}</span>
            {heldEnchants && (
              <span className="ml-2 text-fuchsia-300 text-[11px]">({heldEnchants})</span>
            )}
          </div>
        )}

        {showVitals && (
          <div className="w-full max-w-[396px] flex flex-col gap-1 px-1">
            {/* Armor + Oxygen row */}
            <div className="flex items-center justify-between min-h-[14px]">
              <div className="flex items-center gap-0.5">
                {hud.armorPoints > 0 &&
                  Array.from({ length: 10 }).map((_, idx) => {
                    const threshold = (idx + 1) * 2;
                    const full = hud.armorPoints >= threshold;
                    const half = !full && hud.armorPoints === threshold - 1;
                    return (
                      <svg key={idx} width="14" height="14" viewBox="0 0 12 12" className="pixelated">
                        <path d="M2 1h8v5l-4 5-4-5V1z" fill="#1f1f1f" />
                        {(full || half) && (
                          <path
                            d={full ? 'M3 2h6v3.5L6 9.5 3 5.5V2z' : 'M3 2h3v7.5L3 5.5V2z'}
                            fill="#d1d5db"
                          />
                        )}
                      </svg>
                    );
                  })}
              </div>
              <div className="flex items-center gap-0.5">
                {hud.oxygen < hud.maxOxygen &&
                  Array.from({ length: 10 }).map((_, idx) => {
                    const filled = idx < hud.oxygen;
                    return (
                      <div
                        key={idx}
                        className={`w-3 h-3 rounded-full border ${
                          filled ? 'bg-sky-400 border-sky-200' : 'bg-stone-900/60 border-stone-600'
                        }`}
                      />
                    );
                  })}
              </div>
            </div>

            {/* Hearts & Hunger Row */}
            <div className="flex items-center justify-between gap-4">
              {/* Hearts */}
              <div className="flex items-center gap-0.5" aria-label={`Health ${hud.hp} of ${hud.maxHp}`}>
                {Array.from({ length: 10 }).map((_, idx) => {
                  const val = hud.hp - idx * 2;
                  return (
                    <svg key={idx} width="16" height="15" viewBox="0 0 16 15" className="pixelated">
                      <path d="M2 1h4v2h4V1h4v2h2v5l-8 7-8-7V3h2V1z" fill="#1f1f1f" />
                      {val >= 2 ? (
                        <path d="M2 2h4v2h4V2h4v5l-6 6-6-6V2z" fill="#dc2626" />
                      ) : val === 1 ? (
                        <path d="M2 2h4v2h2v9L2 7V2z" fill="#dc2626" />
                      ) : (
                        <path d="M2 2h4v2h4V2h4v5l-6 6-6-6V2z" fill="#3f3f46" />
                      )}
                      {val >= 1 && <rect x="3" y="3" width="2" height="2" fill="#fca5a5" />}
                    </svg>
                  );
                })}
              </div>

              {/* Hunger */}
              <div className="flex items-center gap-0.5" aria-label={`Hunger ${hud.hunger} of ${hud.maxHunger}`}>
                {Array.from({ length: 10 }).map((_, idx) => {
                  const val = hud.hunger - idx * 2;
                  return (
                    <svg key={idx} width="15" height="15" viewBox="0 0 16 16" className="pixelated">
                      <rect x="2" y="2" width="12" height="12" rx="2" fill="#1f1f1f" />
                      <rect
                        x="3"
                        y="3"
                        width={val >= 2 ? 10 : val === 1 ? 5 : 10}
                        height="10"
                        fill={val >= 1 ? '#b45309' : '#3f3f46'}
                      />
                      {val >= 1 && <rect x="10" y="10" width="3" height="3" fill="#fde68a" />}
                    </svg>
                  );
                })}
              </div>
            </div>

            {/* Minecraft-style Green XP Progress Bar */}
            <div className="relative w-full h-2 bg-stone-950 border border-stone-700 mt-0.5">
              <div
                className="h-full bg-lime-500 transition-all duration-150"
                style={{ width: `${Math.round(hud.xpProgress * 100)}%` }}
              />
              {hud.xpLevel > 0 && (
                <span
                  className="font-mono-num absolute left-1/2 -translate-x-1/2 -top-3 text-[11px] font-bold text-lime-300"
                  style={{ textShadow: '1px 1px 0 #111, -1px -1px 0 #111' }}
                >
                  {hud.xpLevel}
                </span>
              )}
            </div>
          </div>
        )}

        {/* Offhand Slot + 9-Slot Hotbar */}
        <div className="flex items-center gap-2 pointer-events-auto">
          <button
            type="button"
            onClick={onSwapOffhand}
            title="Offhand Slot (Press F to swap)"
            className="relative w-11 h-11 bg-stone-900/90 border-2 border-stone-600 shadow-2xl flex items-center justify-center cursor-pointer hover:border-stone-400"
          >
            <span className="font-mono-num absolute top-0.5 left-1 text-[9px] text-amber-300 leading-none">
              F
            </span>
            <ItemIcon item={hud.offhand} size={26} />
          </button>

          <div className="bg-stone-900/90 p-1 border-2 border-stone-600 shadow-2xl flex items-center gap-1">
            {hud.hotbar.map((item, idx) => {
              const active = idx === hud.selectedSlot;
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => onSelectSlot(idx)}
                  className={`relative w-10 h-10 sm:w-11 sm:h-11 flex items-center justify-center cursor-pointer transition-transform ${
                    active
                      ? 'bg-stone-700 border-2 border-white scale-105 z-10'
                      : 'mc-slot'
                  }`}
                >
                  <span className="font-mono-num absolute top-0.5 left-1 text-[9px] text-stone-200/80 leading-none">
                    {idx + 1}
                  </span>
                  <ItemIcon item={item} size={28} />
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
