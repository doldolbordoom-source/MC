import React from 'react';
import { ItemStack } from '../game/types';
import { getItemDef } from '../game/items';
import { getItemDataUrl } from '../game/textures';
import { POTION_SPECS } from '../game/enchanting';

interface ItemIconProps {
  item: ItemStack | null;
  size?: number;
}

export const ItemIcon: React.FC<ItemIconProps> = ({ item, size = 32 }) => {
  if (!item || item.count <= 0) return null;
  const def = getItemDef(item.id);
  const src = getItemDataUrl(item.id);
  const maxDur = def?.maxDurability;
  const durRatio =
    maxDur && item.durability !== undefined ? Math.max(0, Math.min(1, item.durability / maxDur)) : null;
  const isEnchanted = Boolean(item.enchants && Object.keys(item.enchants).length > 0);
  const potionColor = item.id === 'potion' && item.potion ? POTION_SPECS[item.potion]?.color : null;

  return (
    <div
      className={`relative flex items-center justify-center pointer-events-none ${
        isEnchanted ? 'ring-1 ring-fuchsia-400/75 shadow-[0_0_8px_rgba(217,70,239,0.55)]' : ''
      }`}
      style={{ width: size, height: size }}
    >
      <img
        src={src}
        alt={def?.name ?? item.id}
        className="pixelated w-full h-full object-contain"
        draggable={false}
      />
      {potionColor && (
        <span
          className="absolute top-0.5 right-0.5 w-2 h-2 rounded-full border border-black/50"
          style={{ backgroundColor: potionColor }}
        />
      )}
      {item.count > 1 && (
        <span
          className="font-mono-num absolute -bottom-1 -right-1 text-[11px] font-bold text-white leading-none"
          style={{ textShadow: '1px 1px 0 #111, -1px -1px 0 #111, 1px -1px 0 #111, -1px 1px 0 #111' }}
        >
          {item.count}
        </span>
      )}
      {durRatio !== null && durRatio < 1 && (
        <div className="absolute bottom-0 left-0.5 right-0.5 h-[3px] bg-stone-900">
          <div
            className="h-full"
            style={{
              width: `${Math.round(durRatio * 100)}%`,
              backgroundColor: durRatio > 0.5 ? '#22c55e' : durRatio > 0.25 ? '#eab308' : '#ef4444',
            }}
          />
        </div>
      )}
    </div>
  );
};
