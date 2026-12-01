import React from 'react';
import { ItemStack } from '../game/types';
import { getItemDef } from '../game/items';
import { getItemDataUrl } from '../game/textures';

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

  return (
    <div
      className="relative flex items-center justify-center pointer-events-none"
      style={{ width: size, height: size }}
    >
      <img
        src={src}
        alt={def?.name ?? item.id}
        className="pixelated w-full h-full object-contain"
        draggable={false}
      />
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
