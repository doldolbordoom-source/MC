import React, { useMemo, useState } from 'react';
import { X, Flame, ArrowRight, Hammer, Sparkles } from 'lucide-react';
import { ArmorSlot, HUDState, ItemStack } from '../game/types';
import { getAllCatalogItemIds, getItemDef } from '../game/items';
import {
  CRAFTING_RECIPES,
  CraftingRecipe,
  getRecipeRequirements,
  matchCraftingRecipe,
} from '../game/recipes';
import { GameEngine } from '../game/engine';
import { ItemIcon } from './ItemIcon';
import { sound } from '../game/audio';

interface InventoryModalProps {
  engine: GameEngine;
  hud: HUDState;
  onClose: () => void;
}

const ARMOR_LABELS = ['Helmet', 'Chest', 'Legs', 'Boots'];

export const InventoryModal: React.FC<InventoryModalProps> = ({ engine, hud, onClose }) => {
  const isTable = hud.activeModal === 'crafting_table';
  const isFurnace = hud.activeModal === 'furnace';
  const isChest = hud.activeModal === 'chest';
  const gridSize: 2 | 3 = isTable ? 3 : 2;

  const [cursorItem, setCursorItem] = useState<ItemStack | null>(null);
  const [craftGrid, setCraftGrid] = useState<(ItemStack | null)[]>(() =>
    new Array(gridSize * gridSize).fill(null)
  );
  const [activeTab, setActiveTab] = useState<'craft' | 'creative'>(
    hud.gameMode === 'creative' && hud.activeModal === 'inventory' ? 'creative' : 'craft'
  );
  const [recipeCat, setRecipeCat] = useState<'all' | CraftingRecipe['category']>('all');
  const [hoveredName, setHoveredName] = useState<string>('');
  const [, forceTick] = useState(0);

  const matchedRecipe = useMemo(
    () => matchCraftingRecipe(craftGrid, gridSize),
    [craftGrid, gridSize]
  );

  // Return items from craft grid & cursor back to inventory on close
  const handleClose = () => {
    if (cursorItem) {
      engine.addItemToInventory(cursorItem);
      setCursorItem(null);
    }
    for (const s of craftGrid) {
      if (s && s.count > 0) engine.addItemToInventory(s);
    }
    setCraftGrid(new Array(gridSize * gridSize).fill(null));
    onClose();
  };

  const countInInventory = (itemId: string): number => {
    let total = 0;
    for (const s of engine.player.inventory) {
      if (s && s.id === itemId) total += s.count;
    }
    return total;
  };

  const canQuickCraft = (recipe: CraftingRecipe): boolean => {
    if (recipe.requiresTable && !isTable) return false;
    const reqs = getRecipeRequirements(recipe);
    for (const r of reqs) {
      const sum = r.ids.reduce((acc, id) => acc + countInInventory(id), 0);
      if (sum < r.count) return false;
    }
    return true;
  };

  const handleQuickCraft = (recipe: CraftingRecipe) => {
    if (!canQuickCraft(recipe)) return;
    const reqs = getRecipeRequirements(recipe);
    for (const r of reqs) {
      let need = r.count;
      for (let i = 0; i < 36 && need > 0; i++) {
        const slot = engine.player.inventory[i];
        if (slot && r.ids.includes(slot.id)) {
          const take = Math.min(need, slot.count);
          slot.count -= take;
          need -= take;
          if (slot.count <= 0) engine.player.inventory[i] = null;
        }
      }
    }

    const resDef = getItemDef(recipe.result.id);
    engine.addItemToInventory({
      id: recipe.result.id,
      count: recipe.result.count,
      durability: resDef?.maxDurability,
    });
    sound.playPickup();
    engine.emitHud();
    forceTick((n) => n + 1);
  };

  const interactSlot = (
    current: ItemStack | null,
    setter: (next: ItemStack | null) => void,
    e: React.MouseEvent,
    allowFilter?: (item: ItemStack) => boolean
  ) => {
    e.preventDefault();
    const isRight = e.button === 2;

    if (!cursorItem) {
      if (!current) return;
      if (isRight && current.count > 1) {
        const half = Math.ceil(current.count / 2);
        setCursorItem({ ...current, count: half });
        const rem = current.count - half;
        setter(rem > 0 ? { ...current, count: rem } : null);
      } else {
        setCursorItem(current);
        setter(null);
      }
    } else {
      if (allowFilter && !allowFilter(cursorItem)) return;
      const def = getItemDef(cursorItem.id);
      const maxStack = def?.maxStack ?? 64;

      if (!current) {
        if (isRight && cursorItem.count > 1) {
          setter({ ...cursorItem, count: 1 });
          setCursorItem({ ...cursorItem, count: cursorItem.count - 1 });
        } else {
          setter(cursorItem);
          setCursorItem(null);
        }
      } else if (current.id === cursorItem.id && maxStack > 1 && current.durability === undefined) {
        const addAmount = isRight ? 1 : cursorItem.count;
        const space = maxStack - current.count;
        const move = Math.min(space, addAmount);
        if (move > 0) {
          setter({ ...current, count: current.count + move });
          const left = cursorItem.count - move;
          setCursorItem(left > 0 ? { ...cursorItem, count: left } : null);
        }
      } else {
        setter(cursorItem);
        setCursorItem(current);
      }
    }
    engine.syncActiveContainer();
    engine.emitHud();
    forceTick((n) => n + 1);
  };

  const handleInventoryClick = (idx: number, e: React.MouseEvent) => {
    const item = engine.player.inventory[idx];
    if (e.shiftKey && item && !cursorItem) {
      e.preventDefault();
      // Quick transfer between hotbar (0..8) and main (9..35)
      const range = idx < 9 ? [9, 36] : [0, 9];
      for (let i = range[0]; i < range[1]; i++) {
        if (!engine.player.inventory[i]) {
          engine.player.inventory[i] = item;
          engine.player.inventory[idx] = null;
          engine.emitHud();
          forceTick((n) => n + 1);
          return;
        }
      }
    }
    interactSlot(item, (next) => {
      engine.player.inventory[idx] = next;
    }, e);
  };

  const handleCraftOutputClick = () => {
    if (!matchedRecipe) return;
    const res = matchedRecipe.result;
    const resDef = getItemDef(res.id);
    const outStack: ItemStack = {
      id: res.id,
      count: res.count,
      durability: resDef?.maxDurability,
    };

    if (cursorItem) {
      if (cursorItem.id !== outStack.id || (resDef?.maxStack ?? 64) < cursorItem.count + outStack.count) {
        return;
      }
      setCursorItem({ ...cursorItem, count: cursorItem.count + outStack.count });
    } else {
      setCursorItem(outStack);
    }

    // Consume 1 from each occupied craft slot
    const nextGrid = craftGrid.map((s) => {
      if (!s) return null;
      if (s.count <= 1) return null;
      return { ...s, count: s.count - 1 };
    });
    setCraftGrid(nextGrid);
    sound.playPickup();
  };

  const renderSlot = (
    item: ItemStack | null,
    onMouseDown: (e: React.MouseEvent) => void,
    key: string | number,
    placeholder?: string
  ) => {
    const def = item ? getItemDef(item.id) : undefined;
    return (
      <button
        key={key}
        type="button"
        onMouseDown={onMouseDown}
        onContextMenu={(e) => e.preventDefault()}
        onMouseEnter={() => setHoveredName(def?.name ?? placeholder ?? '')}
        onMouseLeave={() => setHoveredName('')}
        className="w-10 h-10 sm:w-11 sm:h-11 mc-slot flex items-center justify-center relative cursor-pointer"
      >
        {item ? (
          <ItemIcon item={item} size={28} />
        ) : placeholder ? (
          <span className="text-[9px] text-stone-700/70 font-medium">{placeholder}</span>
        ) : null}
      </button>
    );
  };

  const furnace = hud.activeFurnace;
  const chest = hud.activeChest;
  const catalogIds = useMemo(() => getAllCatalogItemIds(), []);

  return (
    <div
      className="fixed inset-0 z-40 bg-black/65 flex items-center justify-center p-2 sm:p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div className="mc-panel w-full max-w-4xl max-h-[94vh] overflow-y-auto p-3 sm:p-5 flex flex-col gap-4">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-stone-500/40 pb-2">
          <div className="flex items-center gap-3">
            <h2 className="font-pixel text-base sm:text-lg text-stone-900">
              {isTable
                ? 'Crafting Table'
                : isFurnace
                  ? 'Furnace'
                  : isChest
                    ? 'Chest'
                    : 'Inventory & Crafting'}
            </h2>
            {hud.gameMode === 'creative' && hud.activeModal === 'inventory' && (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setActiveTab('craft')}
                  className={`px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                    activeTab === 'craft' ? 'bg-stone-800 text-white' : 'bg-stone-400/50 text-stone-800'
                  }`}
                >
                  Survival Inv
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('creative')}
                  className={`px-2.5 py-1 text-xs font-semibold flex items-center gap-1 cursor-pointer ${
                    activeTab === 'creative' ? 'bg-amber-700 text-white' : 'bg-stone-400/50 text-stone-800'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Creative Catalog
                </button>
              </div>
            )}
          </div>
          <div className="flex items-center gap-3">
            {hoveredName && (
              <span className="text-xs font-semibold text-stone-800 bg-white/50 px-2 py-0.5">
                {hoveredName}
              </span>
            )}
            <button
              type="button"
              onClick={handleClose}
              className="w-8 h-8 bg-stone-700 hover:bg-red-700 text-white flex items-center justify-center cursor-pointer"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left/Main Inventory + Active Station */}
          <div className="lg:col-span-7 flex flex-col gap-4">
            {activeTab === 'creative' ? (
              <div className="bg-stone-400/40 p-2 border border-stone-600/40 max-h-[340px] overflow-y-auto">
                <div className="grid grid-cols-7 sm:grid-cols-9 gap-1">
                  {catalogIds.map((id) => {
                    const def = getItemDef(id)!;
                    const sample: ItemStack = {
                      id,
                      count: def.maxStack,
                      durability: def.maxDurability,
                    };
                    return renderSlot(
                      sample,
                      (e) => {
                        e.preventDefault();
                        setCursorItem({
                          id,
                          count: e.button === 2 ? 1 : def.maxStack,
                          durability: def.maxDurability,
                        });
                      },
                      id
                    );
                  })}
                </div>
              </div>
            ) : (
              <>
                {/* Top Station Area: Chest / Furnace / Armor+Crafting */}
                {isChest && chest && (
                  <div className="bg-stone-500/20 p-2.5 border border-stone-600/30">
                    <div className="text-xs font-semibold text-stone-800 mb-2">Chest Storage</div>
                    <div className="grid grid-cols-9 gap-1 w-fit">
                      {chest.slots.map((slot, idx) =>
                        renderSlot(
                          slot,
                          (e) =>
                            interactSlot(
                              slot,
                              (next) => {
                                chest.slots[idx] = next;
                              },
                              e
                            ),
                          `chest-${idx}`
                        )
                      )}
                    </div>
                  </div>
                )}

                {isFurnace && furnace && (
                  <div className="bg-stone-500/20 p-3 border border-stone-600/30 flex items-center justify-center gap-6">
                    <div className="flex flex-col items-center gap-2">
                      {renderSlot(
                        furnace.input,
                        (e) =>
                          interactSlot(
                            furnace.input,
                            (next) => {
                              furnace.input = next;
                            },
                            e
                          ),
                        'f-in',
                        'Ore/Raw'
                      )}
                      <div className="flex items-center gap-1.5 text-xs font-mono-num text-stone-800">
                        <Flame
                          className={`w-5 h-5 ${
                            furnace.burnTime > 0 ? 'text-orange-600 fill-orange-500' : 'text-stone-600'
                          }`}
                        />
                        {furnace.burnTime > 0 && (
                          <span>{Math.ceil(furnace.burnTime)}s</span>
                        )}
                      </div>
                      {renderSlot(
                        furnace.fuel,
                        (e) =>
                          interactSlot(
                            furnace.fuel,
                            (next) => {
                              furnace.fuel = next;
                            },
                            e
                          ),
                        'f-fuel',
                        'Fuel'
                      )}
                    </div>

                    <div className="flex flex-col items-center gap-1">
                      <ArrowRight className="w-7 h-7 text-stone-700" />
                      <div className="w-16 h-2 bg-stone-700 overflow-hidden">
                        <div
                          className="h-full bg-amber-500"
                          style={{
                            width: `${Math.min(
                              100,
                              Math.round((furnace.cookTime / Math.max(1, furnace.maxCookTime)) * 100)
                            )}%`,
                          }}
                        />
                      </div>
                    </div>

                    <div>
                      {renderSlot(
                        furnace.output,
                        (e) => {
                          if (!cursorItem && furnace.output) {
                            setCursorItem(furnace.output);
                            furnace.output = null;
                            engine.syncActiveContainer();
                            engine.emitHud();
                            forceTick((n) => n + 1);
                          }
                        },
                        'f-out',
                        'Output'
                      )}
                    </div>
                  </div>
                )}

                {!isChest && !isFurnace && (
                  <div className="flex flex-wrap items-center justify-between gap-4 bg-stone-500/15 p-3 border border-stone-600/30">
                    {/* Armor Slots */}
                    {!isTable && (
                      <div>
                        <div className="text-xs font-semibold text-stone-800 mb-1.5">Armor</div>
                        <div className="flex gap-1">
                          {engine.player.armor.map((piece, idx) =>
                            renderSlot(
                              piece,
                              (e) =>
                                interactSlot(
                                  piece,
                                  (next) => {
                                    engine.player.armor[idx] = next;
                                  },
                                  e,
                                  (cand) => getItemDef(cand.id)?.armorSlot === (idx as ArmorSlot)
                                ),
                              `armor-${idx}`,
                              ARMOR_LABELS[idx]
                            )
                          )}
                        </div>
                      </div>
                    )}

                    {/* Crafting Grid 2x2 or 3x3 */}
                    <div>
                      <div className="text-xs font-semibold text-stone-800 mb-1.5">
                        {isTable ? '3×3 Crafting' : '2×2 Crafting'}
                      </div>
                      <div className="flex items-center gap-3">
                        <div
                          className="grid gap-1"
                          style={{ gridTemplateColumns: `repeat(${gridSize}, minmax(0, 1fr))` }}
                        >
                          {craftGrid.map((slot, idx) =>
                            renderSlot(
                              slot,
                              (e) =>
                                interactSlot(
                                  slot,
                                  (next) => {
                                    const copy = [...craftGrid];
                                    copy[idx] = next;
                                    setCraftGrid(copy);
                                  },
                                  e
                                ),
                              `cg-${idx}`
                            )
                          )}
                        </div>
                        <ArrowRight className="w-5 h-5 text-stone-700" />
                        <button
                          type="button"
                          onClick={handleCraftOutputClick}
                          className="w-12 h-12 mc-slot flex items-center justify-center cursor-pointer"
                          title={matchedRecipe ? `Craft ${matchedRecipe.name}` : 'Output'}
                        >
                          {matchedRecipe ? <ItemIcon item={matchedRecipe.result} size={32} /> : null}
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}

            {/* Player 27-slot Main Inventory */}
            <div>
              <div className="text-xs font-semibold text-stone-800 mb-1">Inventory</div>
              <div className="grid grid-cols-9 gap-1 w-fit">
                {engine.player.inventory.slice(9, 36).map((item, i) =>
                  renderSlot(item, (e) => handleInventoryClick(i + 9, e), `inv-${i + 9}`)
                )}
              </div>
            </div>

            {/* Player 9-slot Hotbar */}
            <div>
              <div className="text-xs font-semibold text-stone-800 mb-1">Hotbar</div>
              <div className="grid grid-cols-9 gap-1 w-fit">
                {engine.player.inventory.slice(0, 9).map((item, i) =>
                  renderSlot(item, (e) => handleInventoryClick(i, e), `hb-${i}`)
                )}
              </div>
            </div>
          </div>

          {/* Right Column: Recipe Book (1-click crafting + recipe guide) */}
          <div className="lg:col-span-5 bg-stone-500/20 border border-stone-600/35 p-3 flex flex-col">
            <div className="flex items-center justify-between mb-2">
              <h3 className="font-pixel text-sm text-stone-900 flex items-center gap-1.5">
                <Hammer className="w-4 h-4" />
                Recipe Book
              </h3>
              <span className="text-[11px] text-stone-700">
                {isTable ? 'All 3×3 Recipes' : '2×2 Recipes'}
              </span>
            </div>

            {/* Category filter */}
            <div className="flex flex-wrap gap-1 mb-2.5">
              {(['all', 'basics', 'tools', 'weapons', 'armor', 'blocks'] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setRecipeCat(cat)}
                  className={`px-2 py-1 text-[11px] font-semibold capitalize cursor-pointer ${
                    recipeCat === cat ? 'bg-stone-800 text-white' : 'bg-stone-400/50 text-stone-800 hover:bg-stone-400'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>

            <div className="flex-1 overflow-y-auto max-h-[340px] space-y-1.5 pr-1">
              {CRAFTING_RECIPES.filter((r) => recipeCat === 'all' || r.category === recipeCat).map(
                (r) => {
                  const needsTable = r.requiresTable && !isTable;
                  const craftable = canQuickCraft(r);
                  const reqs = r.shapeless
                    ? r.shapeless.map((s) => ({
                        id: Array.isArray(s.id) ? s.id[0] : s.id,
                        count: s.count,
                      }))
                    : getRecipeRequirements(r);

                  return (
                    <button
                      key={r.id}
                      type="button"
                      disabled={!craftable}
                      onClick={() => handleQuickCraft(r)}
                      className={`w-full p-2 flex items-center justify-between gap-2 text-left border transition-colors ${
                        craftable
                          ? 'bg-lime-700/25 hover:bg-lime-700/40 border-lime-800/60 cursor-pointer'
                          : 'bg-stone-400/30 border-stone-500/40 opacity-70 cursor-not-allowed'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <div className="w-8 h-8 mc-slot flex items-center justify-center shrink-0">
                          <ItemIcon item={r.result} size={22} />
                        </div>
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-stone-900 truncate">
                            {r.name} {r.result.count > 1 ? `×${r.result.count}` : ''}
                          </div>
                          <div className="text-[10px] text-stone-700 truncate">
                            {reqs
                              .map((q) => `${q.count}× ${getItemDef(q.id)?.name ?? q.id}`)
                              .join(', ')}
                            {needsTable ? ' · Needs Crafting Table' : ''}
                          </div>
                        </div>
                      </div>
                      {craftable && (
                        <span className="px-2 py-0.5 bg-lime-700 text-white text-[10px] font-bold shrink-0">
                          Craft
                        </span>
                      )}
                    </button>
                  );
                }
              )}
            </div>
          </div>
        </div>

        {/* Held cursor item floating indicator */}
        {cursorItem && (
          <div className="text-xs font-semibold text-stone-900 bg-amber-200/90 border border-amber-700 px-3 py-1.5 flex items-center gap-2 self-start">
            <ItemIcon item={cursorItem} size={20} />
            <span>Holding: {getItemDef(cursorItem.id)?.name ?? cursorItem.id} (×{cursorItem.count}) — Click a slot to place</span>
          </div>
        )}
      </div>
    </div>
  );
};
