import React from 'react';
import { X, ArrowRight, Store } from 'lucide-react';
import { HUDState } from '../game/types';
import { GameEngine } from '../game/engine';
import { getItemDef } from '../game/items';
import { getEnchantSummary, POTION_SPECS, VILLAGER_TRADES } from '../game/enchanting';
import { ItemIcon } from './ItemIcon';

interface VillagerModalProps {
  engine: GameEngine;
  hud: HUDState;
  onClose: () => void;
}

export const VillagerModal: React.FC<VillagerModalProps> = ({ engine, hud, onClose }) => {
  const active = hud.activeVillager;
  const profession = active?.profession ?? 'farmer';
  const trades = VILLAGER_TRADES[profession] ?? [];

  const countInInventory = (itemId: string): number => {
    let total = 0;
    for (const s of hud.inventory) {
      if (s && s.id === itemId) total += s.count;
    }
    return total;
  };

  const emeraldCount = countInInventory('emerald');

  return (
    <div
      className="fixed inset-0 z-40 bg-black/65 flex items-center justify-center p-3"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="mc-panel w-full max-w-lg p-4 sm:p-5 flex flex-col gap-3">
        <div className="flex items-center justify-between border-b border-stone-500/40 pb-2">
          <div className="flex items-center gap-2">
            <Store className="w-5 h-5 text-emerald-800" />
            <h2 className="font-pixel text-base sm:text-lg text-stone-900 capitalize">
              Villager · {profession}
            </h2>
          </div>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5 px-2.5 py-1 bg-emerald-800/20 border border-emerald-900/40 text-xs font-bold text-emerald-950 font-mono-num">
              <ItemIcon item={{ id: 'emerald', count: 1 }} size={18} />
              <span>{emeraldCount}</span>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 bg-stone-700 hover:bg-red-700 text-white flex items-center justify-center cursor-pointer"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="space-y-2 max-h-[360px] overflow-y-auto pr-1">
          {trades.map((trade) => {
            const have = countInInventory(trade.cost.id);
            const canAfford = have >= trade.cost.count;
            const costName = getItemDef(trade.cost.id)?.name ?? trade.cost.id;
            const rewardBaseName =
              trade.reward.id === 'potion' && trade.reward.potion
                ? POTION_SPECS[trade.reward.potion]?.name ?? 'Potion'
                : getItemDef(trade.reward.id)?.name ?? trade.reward.id;
            const enchantDesc = getEnchantSummary(trade.reward.enchants);

            return (
              <div
                key={trade.id}
                className="bg-stone-500/20 border border-stone-600/40 p-2.5 flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <div className="w-9 h-9 mc-slot flex items-center justify-center shrink-0">
                      <ItemIcon item={{ id: trade.cost.id, count: trade.cost.count }} size={24} />
                    </div>
                    <span className="text-[11px] font-mono-num text-stone-800">
                      ({have}/{trade.cost.count})
                    </span>
                  </div>

                  <ArrowRight className="w-4 h-4 text-stone-700 shrink-0" />

                  <div className="flex items-center gap-2 min-w-0">
                    <div className="w-9 h-9 mc-slot flex items-center justify-center shrink-0">
                      <ItemIcon item={trade.reward} size={24} />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-stone-900 truncate">
                        {rewardBaseName}
                        {trade.reward.count > 1 ? ` ×${trade.reward.count}` : ''}
                      </div>
                      <div className="text-[10px] text-stone-700 truncate">
                        {enchantDesc ? enchantDesc : `Cost: ${trade.cost.count}× ${costName}`}
                      </div>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={!canAfford}
                  onClick={() => engine.executeVillagerTrade(trade.id)}
                  className={`px-3 py-1.5 text-xs font-semibold shrink-0 ${
                    canAfford
                      ? 'mc-btn mc-btn-primary cursor-pointer'
                      : 'bg-stone-500/40 text-stone-700 border border-stone-600/40 cursor-not-allowed'
                  }`}
                >
                  Trade
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
