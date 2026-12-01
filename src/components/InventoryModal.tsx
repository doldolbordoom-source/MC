import React, { useMemo, useState } from 'react';
import {
  X,
  Flame,
  ArrowRight,
  Hammer,
  Sparkles,
  ArrowUpDown,
  FlaskConical,
  Wand2,
  Anvil as AnvilIcon,
  Scissors,
} from 'lucide-react';
import { ArmorSlot, HUDState, ItemStack } from '../game/types';
import { getAllCatalogItemIds, getItemDef } from '../game/items';
import {
  CRAFTING_RECIPES,
  CraftingRecipe,
  getRecipeRequirements,
  matchCraftingRecipe,
  STONECUTTER_RECIPES,
} from '../game/recipes';
import {
  combineAnvilItems,
  disenchantGrindstone,
  generateEnchantOffers,
  getEnchantSummary,
  POTION_SPECS,
  upgradeSmithingItem,
} from '../game/enchanting';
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
  const modal = hud.activeModal;
  const isTable = modal === 'crafting_table';
  const isFurnace = modal === 'furnace' || modal === 'blast_furnace' || modal === 'smoker';
  const isChest = modal === 'chest' || modal === 'dispenser' || modal === 'dropper' || modal === 'hopper';
  const isBrewing = modal === 'brewing_stand';
  const isEnchanting = modal === 'enchanting_table';
  const isAnvil = modal === 'anvil';
  const isGrindstone = modal === 'grindstone';
  const isSmithing = modal === 'smithing_table';
  const isStonecutter = modal === 'stonecutter';
  const isLoom = modal === 'loom';

  const gridSize: 2 | 3 = isTable ? 3 : 2;

  const [cursorItem, setCursorItem] = useState<ItemStack | null>(null);
  const [craftGrid, setCraftGrid] = useState<(ItemStack | null)[]>(() =>
    new Array(gridSize * gridSize).fill(null)
  );
  const [activeTab, setActiveTab] = useState<'craft' | 'creative'>(
    hud.gameMode === 'creative' && modal === 'inventory' ? 'creative' : 'craft'
  );
  const [recipeCat, setRecipeCat] = useState<'all' | CraftingRecipe['category']>('all');
  const [hoveredName, setHoveredName] = useState<string>('');
  const [, forceTick] = useState(0);

  // Local station slots (returned to player inventory on close)
  const [enchTarget, setEnchTarget] = useState<ItemStack | null>(null);
  const [enchLapis, setEnchLapis] = useState<ItemStack | null>(null);
  const [anvilLeft, setAnvilLeft] = useState<ItemStack | null>(null);
  const [anvilRight, setAnvilRight] = useState<ItemStack | null>(null);
  const [grindItem, setGrindItem] = useState<ItemStack | null>(null);
  const [smithGear, setSmithGear] = useState<ItemStack | null>(null);
  const [smithIngot, setSmithIngot] = useState<ItemStack | null>(null);
  const [loomWool, setLoomWool] = useState<ItemStack | null>(null);
  const [loomDye, setLoomDye] = useState<ItemStack | null>(null);

  const matchedRecipe = useMemo(
    () => matchCraftingRecipe(craftGrid, gridSize),
    [craftGrid, gridSize]
  );

  const returnOrNull = (item: ItemStack | null) => {
    if (item && item.count > 0) engine.addItemToInventory(item);
  };

  const handleClose = () => {
    returnOrNull(cursorItem);
    setCursorItem(null);
    for (const s of craftGrid) returnOrNull(s);
    setCraftGrid(new Array(gridSize * gridSize).fill(null));
    returnOrNull(enchTarget);
    returnOrNull(enchLapis);
    returnOrNull(anvilLeft);
    returnOrNull(anvilRight);
    returnOrNull(grindItem);
    returnOrNull(smithGear);
    returnOrNull(smithIngot);
    returnOrNull(loomWool);
    returnOrNull(loomDye);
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
      potion: recipe.result.potion,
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
      const canMerge =
        current &&
        current.id === cursorItem.id &&
        maxStack > 1 &&
        current.durability === undefined &&
        cursorItem.durability === undefined &&
        !current.enchants &&
        !cursorItem.enchants &&
        !current.potion &&
        !cursorItem.potion;

      if (!current) {
        if (isRight && cursorItem.count > 1) {
          setter({ ...cursorItem, count: 1 });
          setCursorItem({ ...cursorItem, count: cursorItem.count - 1 });
        } else {
          setter(cursorItem);
          setCursorItem(null);
        }
      } else if (canMerge) {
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
      potion: res.potion,
    };

    if (cursorItem) {
      if (
        cursorItem.id !== outStack.id ||
        cursorItem.potion !== outStack.potion ||
        (resDef?.maxStack ?? 64) < cursorItem.count + outStack.count
      ) {
        return;
      }
      setCursorItem({ ...cursorItem, count: cursorItem.count + outStack.count });
    } else {
      setCursorItem(outStack);
    }

    const nextGrid = craftGrid.map((s) => {
      if (!s) return null;
      if (s.count <= 1) return null;
      return { ...s, count: s.count - 1 };
    });
    setCraftGrid(nextGrid);
    sound.playPickup();
  };

  const formatItemHover = (item: ItemStack | null, placeholder?: string): string => {
    if (!item) return placeholder ?? '';
    const base =
      item.id === 'potion' && item.potion
        ? POTION_SPECS[item.potion]?.name ?? 'Potion'
        : getItemDef(item.id)?.name ?? item.id;
    const ench = item.enchants ? getEnchantSummary(item.enchants) : '';
    return ench ? `${base} (${ench})` : base;
  };

  const renderSlot = (
    item: ItemStack | null,
    onMouseDown: (e: React.MouseEvent) => void,
    key: string | number,
    placeholder?: string
  ) => {
    return (
      <button
        key={key}
        type="button"
        onMouseDown={onMouseDown}
        onContextMenu={(e) => e.preventDefault()}
        onMouseEnter={() => setHoveredName(formatItemHover(item, placeholder))}
        onMouseLeave={() => setHoveredName('')}
        className="w-10 h-10 sm:w-11 sm:h-11 mc-slot flex items-center justify-center relative cursor-pointer"
      >
        {item ? (
          <ItemIcon item={item} size={28} />
        ) : placeholder ? (
          <span className="text-[9px] text-stone-700/70 font-medium text-center leading-tight px-0.5">
            {placeholder}
          </span>
        ) : null}
      </button>
    );
  };

  const furnace = hud.activeFurnace;
  const chest = hud.activeChest;
  const brewing = hud.activeBrewing;
  const catalogIds = useMemo(() => getAllCatalogItemIds(), []);

  const enchantSeed = (engine.player.xp ?? 0) + engine.dayCount;
  const enchantOffers = enchTarget ? generateEnchantOffers(enchTarget.id, enchantSeed) : [];
  const anvilPreview = useMemo(() => combineAnvilItems(anvilLeft, anvilRight), [anvilLeft, anvilRight]);
  const grindPreview = useMemo(() => disenchantGrindstone(grindItem), [grindItem]);
  const smithPreview = useMemo(() => upgradeSmithingItem(smithGear, smithIngot), [smithGear, smithIngot]);

  const modalTitle =
    modal === 'crafting_table'
      ? 'Crafting Table'
      : modal === 'furnace'
        ? 'Furnace'
        : modal === 'blast_furnace'
          ? 'Blast Furnace (2× Ores)'
          : modal === 'smoker'
            ? 'Smoker (2× Food)'
            : modal === 'chest'
              ? 'Chest'
              : modal === 'dispenser'
                ? 'Dispenser (3×3)'
                : modal === 'dropper'
                  ? 'Dropper (3×3)'
                  : modal === 'hopper'
                    ? 'Hopper (5-Slot)'
                    : modal === 'brewing_stand'
                      ? 'Brewing Stand'
                      : modal === 'enchanting_table'
                        ? 'Enchanting Table'
                        : modal === 'anvil'
                          ? 'Anvil'
                          : modal === 'grindstone'
                            ? 'Grindstone'
                            : modal === 'smithing_table'
                              ? 'Smithing Table'
                              : modal === 'stonecutter'
                                ? 'Stonecutter'
                                : modal === 'loom'
                                  ? 'Loom'
                                  : 'Inventory & Crafting';

  const chestGridCols =
    modal === 'hopper' ? 5 : modal === 'dispenser' || modal === 'dropper' ? 3 : 9;

  return (
    <div
      className="fixed inset-0 z-40 bg-black/65 flex items-center justify-center p-2 sm:p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div className="mc-panel w-full max-w-4xl max-h-[94vh] overflow-y-auto p-3 sm:p-5 flex flex-col gap-4">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-stone-500/40 pb-2 gap-2 flex-wrap">
          <div className="flex items-center gap-3 flex-wrap">
            <h2 className="font-pixel text-base sm:text-lg text-stone-900">{modalTitle}</h2>
            {hud.gameMode === 'creative' && modal === 'inventory' && (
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
          <div className="flex items-center gap-2">
            {hoveredName && (
              <span className="text-xs font-semibold text-stone-900 bg-white/70 px-2 py-0.5 max-w-[260px] truncate">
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
                {/* Chest / Dispenser / Dropper / Hopper */}
                {isChest && chest && (
                  <div className="bg-stone-500/20 p-2.5 border border-stone-600/30">
                    <div className="text-xs font-semibold text-stone-800 mb-2">{modalTitle}</div>
                    <div
                      className="grid gap-1 w-fit"
                      style={{ gridTemplateColumns: `repeat(${chestGridCols}, minmax(0, 1fr))` }}
                    >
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

                {/* Furnace / Blast Furnace / Smoker */}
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
                        modal === 'blast_furnace' ? 'Ore' : modal === 'smoker' ? 'Food' : 'Input'
                      )}
                      <div className="flex items-center gap-1.5 text-xs font-mono-num text-stone-800">
                        <Flame
                          className={`w-5 h-5 ${
                            furnace.burnTime > 0 ? 'text-orange-600 fill-orange-500' : 'text-stone-600'
                          }`}
                        />
                        {furnace.burnTime > 0 && <span>{Math.ceil(furnace.burnTime)}s</span>}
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
                        () => {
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

                {/* Brewing Stand */}
                {isBrewing && brewing && (
                  <div className="bg-stone-500/20 p-3 border border-stone-600/30 flex flex-col items-center gap-3">
                    <div className="flex items-center gap-6">
                      <div className="flex flex-col items-center gap-1">
                        <span className="text-[10px] font-semibold text-stone-800">Fuel</span>
                        {renderSlot(
                          brewing.fuel,
                          (e) =>
                            interactSlot(
                              brewing.fuel,
                              (next) => {
                                brewing.fuel = next;
                              },
                              e
                            ),
                          'brew-fuel',
                          'Blaze'
                        )}
                        <div className="w-11 h-1.5 bg-stone-700">
                          <div
                            className="h-full bg-amber-500"
                            style={{ width: `${Math.min(100, (brewing.fuelLevel / 20) * 100)}%` }}
                          />
                        </div>
                      </div>

                      <div className="flex flex-col items-center gap-1">
                        <span className="text-[10px] font-semibold text-stone-800">Ingredient</span>
                        {renderSlot(
                          brewing.ingredient,
                          (e) =>
                            interactSlot(
                              brewing.ingredient,
                              (next) => {
                                brewing.ingredient = next;
                              },
                              e
                            ),
                          'brew-ing',
                          'Reagent'
                        )}
                      </div>

                      <div className="flex flex-col items-center gap-1">
                        <FlaskConical className="w-5 h-5 text-fuchsia-800" />
                        <div className="w-16 h-2 bg-stone-700 overflow-hidden">
                          <div
                            className="h-full bg-fuchsia-500"
                            style={{
                              width: `${Math.min(
                                100,
                                Math.round((brewing.brewTime / Math.max(1, brewing.maxBrewTime)) * 100)
                              )}%`,
                            }}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      {brewing.bottles.map((bottle, idx) =>
                        renderSlot(
                          bottle,
                          (e) =>
                            interactSlot(
                              bottle,
                              (next) => {
                                brewing.bottles[idx] = next;
                              },
                              e
                            ),
                          `brew-bot-${idx}`,
                          'Bottle'
                        )
                      )}
                    </div>
                  </div>
                )}

                {/* Enchanting Table */}
                {isEnchanting && (
                  <div className="bg-stone-500/20 p-3 border border-stone-600/30 flex flex-col gap-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-stone-800 flex items-center gap-1.5">
                        <Wand2 className="w-4 h-4 text-fuchsia-800" />
                        XP Level: <strong className="font-mono-num">{hud.xpLevel}</strong>
                      </span>
                      <div className="flex items-center gap-2">
                        {renderSlot(
                          enchTarget,
                          (e) => interactSlot(enchTarget, setEnchTarget, e),
                          'ench-target',
                          'Gear/Book'
                        )}
                        {renderSlot(
                          enchLapis,
                          (e) => interactSlot(enchLapis, setEnchLapis, e),
                          'ench-lapis',
                          'Lapis'
                        )}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      {enchantOffers.length === 0 ? (
                        <div className="text-xs text-stone-700">
                          Place a Tool, Weapon, Armor piece, or Book to view enchantments.
                        </div>
                      ) : (
                        enchantOffers.map((offer, idx) => (
                          <button
                            key={offer.slot}
                            type="button"
                            onClick={() => {
                              if (!enchTarget) return;
                              const res = engine.applyEnchantmentToItem(
                                enchTarget,
                                idx,
                                enchLapis,
                                enchantSeed
                              );
                              if (!res) return;
                              setEnchTarget(res.enchanted);
                              if (res.lapisUsed > 0 && enchLapis) {
                                const rem = enchLapis.count - res.lapisUsed;
                                setEnchLapis(rem > 0 ? { ...enchLapis, count: rem } : null);
                              }
                            }}
                            className="w-full p-2 bg-fuchsia-950/75 hover:bg-fuchsia-900 border border-fuchsia-500/70 text-white flex items-center justify-between text-xs cursor-pointer"
                          >
                            <span className="font-semibold">{offer.previewText}</span>
                            <span className="font-mono-num text-lime-300">
                              Lv {offer.costLevels} · {offer.lapisCost} Lapis
                            </span>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                )}

                {/* Anvil */}
                {isAnvil && (
                  <div className="bg-stone-500/20 p-3 border border-stone-600/30 flex items-center justify-between gap-3 flex-wrap">
                    <div className="flex items-center gap-2">
                      <AnvilIcon className="w-5 h-5 text-stone-800" />
                      {renderSlot(anvilLeft, (e) => interactSlot(anvilLeft, setAnvilLeft, e), 'anv-l', 'Item')}
                      <span className="font-bold text-stone-800">+</span>
                      {renderSlot(anvilRight, (e) => interactSlot(anvilRight, setAnvilRight, e), 'anv-r', 'Book/Mat')}
                      <ArrowRight className="w-5 h-5 text-stone-700" />
                    </div>
                    <button
                      type="button"
                      disabled={!anvilPreview}
                      onClick={() => {
                        const out = engine.applyAnvilCombine(anvilLeft, anvilRight);
                        if (!out) return;
                        setAnvilLeft(null);
                        setAnvilRight(null);
                        if (!cursorItem) setCursorItem(out);
                        else engine.addItemToInventory(out);
                      }}
                      className={`px-3 py-2 flex items-center gap-2 text-xs font-semibold ${
                        anvilPreview
                          ? 'mc-btn mc-btn-primary cursor-pointer'
                          : 'bg-stone-400/50 text-stone-700 border border-stone-500 cursor-not-allowed'
                      }`}
                    >
                      {anvilPreview ? (
                        <>
                          <ItemIcon item={anvilPreview.result} size={22} />
                          <span>Combine (Lv {anvilPreview.xpCost})</span>
                        </>
                      ) : (
                        <span>Insert Items</span>
                      )}
                    </button>
                  </div>
                )}

                {/* Grindstone */}
                {isGrindstone && (
                  <div className="bg-stone-500/20 p-3 border border-stone-600/30 flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      {renderSlot(grindItem, (e) => interactSlot(grindItem, setGrindItem, e), 'grind-in', 'Enchanted')}
                      <ArrowRight className="w-5 h-5 text-stone-700" />
                    </div>
                    <button
                      type="button"
                      disabled={!grindPreview}
                      onClick={() => {
                        const out = engine.applyGrindstone(grindItem);
                        if (!out) return;
                        setGrindItem(null);
                        if (!cursorItem) setCursorItem(out);
                        else engine.addItemToInventory(out);
                      }}
                      className={`px-3 py-2 flex items-center gap-2 text-xs font-semibold ${
                        grindPreview
                          ? 'mc-btn mc-btn-primary cursor-pointer'
                          : 'bg-stone-400/50 text-stone-700 border border-stone-500 cursor-not-allowed'
                      }`}
                    >
                      {grindPreview ? (
                        <>
                          <ItemIcon item={grindPreview.result} size={22} />
                          <span>Disenchant (+{grindPreview.xpGrant} XP)</span>
                        </>
                      ) : (
                        <span>Insert Enchanted Gear</span>
                      )}
                    </button>
                  </div>
                )}

                {/* Smithing Table */}
                {isSmithing && (
                  <div className="bg-stone-500/20 p-3 border border-stone-600/30 flex items-center justify-between gap-3 flex-wrap">
                    <div className="flex items-center gap-2">
                      {renderSlot(smithGear, (e) => interactSlot(smithGear, setSmithGear, e), 'sm-gear', 'Diamond')}
                      <span className="font-bold text-stone-800">+</span>
                      {renderSlot(smithIngot, (e) => interactSlot(smithIngot, setSmithIngot, e), 'sm-ing', 'Netherite')}
                      <ArrowRight className="w-5 h-5 text-stone-700" />
                    </div>
                    <button
                      type="button"
                      disabled={!smithPreview}
                      onClick={() => {
                        const out = engine.applySmithingUpgrade(smithGear, smithIngot);
                        if (!out || !smithIngot) return;
                        setSmithGear(null);
                        const rem = smithIngot.count - 1;
                        setSmithIngot(rem > 0 ? { ...smithIngot, count: rem } : null);
                        if (!cursorItem) setCursorItem(out);
                        else engine.addItemToInventory(out);
                      }}
                      className={`px-3 py-2 flex items-center gap-2 text-xs font-semibold ${
                        smithPreview
                          ? 'mc-btn mc-btn-primary cursor-pointer'
                          : 'bg-stone-400/50 text-stone-700 border border-stone-500 cursor-not-allowed'
                      }`}
                    >
                      {smithPreview ? (
                        <>
                          <ItemIcon item={smithPreview} size={22} />
                          <span>Upgrade to Netherite</span>
                        </>
                      ) : (
                        <span>Diamond Gear + Netherite</span>
                      )}
                    </button>
                  </div>
                )}

                {/* Stonecutter */}
                {isStonecutter && (
                  <div className="bg-stone-500/20 p-3 border border-stone-600/30">
                    <div className="text-xs font-semibold text-stone-800 mb-2 flex items-center gap-1.5">
                      <Scissors className="w-4 h-4" />
                      Stonecutter (Click to Cut from Inventory)
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                      {STONECUTTER_RECIPES.map((rec) => {
                        const avail = countInInventory(rec.inputId) >= 1;
                        return (
                          <button
                            key={rec.id}
                            type="button"
                            disabled={!avail}
                            onClick={() => {
                              engine.craftStonecutter(rec.id);
                              forceTick((n) => n + 1);
                            }}
                            className={`p-1.5 border flex items-center gap-2 text-left text-[11px] ${
                              avail
                                ? 'bg-lime-700/25 hover:bg-lime-700/40 border-lime-800/60 cursor-pointer'
                                : 'bg-stone-400/30 border-stone-500/40 opacity-60 cursor-not-allowed'
                            }`}
                          >
                            <ItemIcon item={{ id: rec.outputId, count: rec.count }} size={22} />
                            <span className="truncate font-semibold text-stone-900">
                              {getItemDef(rec.outputId)?.name ?? rec.outputId}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Loom */}
                {isLoom && (
                  <div className="bg-stone-500/20 p-3 border border-stone-600/30 flex items-center justify-between gap-3 flex-wrap">
                    <div className="flex items-center gap-2">
                      {renderSlot(loomWool, (e) => interactSlot(loomWool, setLoomWool, e), 'lm-wool', 'Wool')}
                      <span className="font-bold text-stone-800">+</span>
                      {renderSlot(loomDye, (e) => interactSlot(loomDye, setLoomDye, e), 'lm-dye', 'Dye')}
                      <ArrowRight className="w-5 h-5 text-stone-700" />
                    </div>
                    <button
                      type="button"
                      disabled={!loomWool || !loomDye}
                      onClick={() => {
                        const out = engine.craftLoomDye(loomWool, loomDye);
                        if (!out || !loomWool || !loomDye) {
                          engine.showToast('Needs Wool + Dye');
                          return;
                        }
                        const rw = loomWool.count - 1;
                        const rd = loomDye.count - 1;
                        setLoomWool(rw > 0 ? { ...loomWool, count: rw } : null);
                        setLoomDye(rd > 0 ? { ...loomDye, count: rd } : null);
                        if (!cursorItem) setCursorItem(out);
                        else engine.addItemToInventory(out);
                      }}
                      className="mc-btn mc-btn-primary px-3 py-2 text-xs font-semibold cursor-pointer"
                    >
                      Dye Wool
                    </button>
                  </div>
                )}

                {/* Standard Inventory Armor + Offhand + Crafting Grid */}
                {(modal === 'inventory' || modal === 'crafting_table') && (
                  <div className="flex flex-wrap items-center justify-between gap-4 bg-stone-500/15 p-3 border border-stone-600/30">
                    {!isTable && (
                      <div className="flex flex-col gap-1.5">
                        <div className="text-xs font-semibold text-stone-800">Armor & Offhand</div>
                        <div className="flex gap-1 items-center">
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
                          <div className="w-px h-8 bg-stone-600/40 mx-1" />
                          {renderSlot(
                            engine.player.offhand ?? null,
                            (e) =>
                              interactSlot(
                                engine.player.offhand ?? null,
                                (next) => {
                                  engine.player.offhand = next;
                                },
                                e
                              ),
                            'offhand',
                            'Offhand'
                          )}
                        </div>
                      </div>
                    )}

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

            {/* Player 27-slot Main Inventory + Sort Button */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-semibold text-stone-800">Inventory</span>
                <button
                  type="button"
                  onClick={() => {
                    engine.sortInventory();
                    forceTick((n) => n + 1);
                  }}
                  className="px-2 py-0.5 bg-stone-700 hover:bg-stone-600 text-white text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                >
                  <ArrowUpDown className="w-3 h-3" />
                  Sort Inventory
                </button>
              </div>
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

          {/* Right Column: Recipe Book */}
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
            <span>Holding: {formatItemHover(cursorItem)} (×{cursorItem.count}) — Click a slot to place</span>
          </div>
        )}
      </div>
    </div>
  );
};
