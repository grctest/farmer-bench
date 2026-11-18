/**
 * Night effects of installed capital automation.
 *
 * Each effect uses existing farm seams (inventory, herd reserves, milking
 * state) rather than a parallel economy. Effects run only for an installed,
 * serviced, powered asset and are idempotent within a day by fixed lot ids.
 */

import type { AutomationAssetKind } from './automation-assets.ts';
import type { SimClock } from './clock.ts';
import { postLedgerEntry } from './ledger.ts';
import type { FarmState } from './state/types.ts';

/** Feed product ids an automatic feeder can draw, preferred first. */
const FEED_PRODUCTS = [
  'tmr-ration',
  'cattle-grain',
  'layer-ration',
  'hay',
  'silage',
  'soy-meal',
] as const;

/** Kilograms of feed delivered per head per Night. */
export const AUTO_FEED_KG_PER_HEAD = 2;

/** Eggs collected per layer head per Night (in dozens); above the 0.85/head lay rate. */
export const AUTO_EGG_DOZENS_PER_HEAD = 0.08;

/** One applied effect note. */
export interface AutomationEffectNote {
  readonly code: string;
  readonly message: string;
}

/** Result of one Night automation effect. */
export interface AutomationEffectResult {
  readonly state: FarmState;
  readonly notes: readonly AutomationEffectNote[];
}

/** Herds targeted by an asset: its linked herd, or every herd. */
function scopedHerds(
  state: FarmState,
  linkedId: string | undefined,
  predicate: (herd: FarmState['livestock'][number]) => boolean = () => true,
): readonly FarmState['livestock'][number][] {
  return state.livestock.filter(
    (herd) =>
      predicate(herd) && (linkedId === undefined || herd.id === linkedId),
  );
}

/** Draws feed from inventory and tops up herd reserves. */
function autoFeed(state: FarmState, linkedId?: string): AutomationEffectResult {
  const herds = scopedHerds(state, linkedId);
  const head = herds.reduce((total, herd) => total + Math.max(0, herd.head), 0);
  if (head <= 0) return { state, notes: [] };
  const requiredKg = head * AUTO_FEED_KG_PER_HEAD;
  let remaining = requiredKg;
  const inventory = [...state.inventory];
  let valueTaken = 0;
  for (const productId of FEED_PRODUCTS) {
    if (remaining <= 1e-9) break;
    for (let index = 0; index < inventory.length; index += 1) {
      const lot = inventory[index];
      if (
        lot === undefined ||
        lot.productId !== productId ||
        lot.unit !== 'kg'
      ) {
        continue;
      }
      const take = Math.min(lot.quantity, remaining);
      if (take <= 1e-9) continue;
      remaining -= take;
      valueTaken += lot.valueCents * (take / Math.max(1, lot.quantity));
      inventory[index] = { ...lot, quantity: lot.quantity - take };
    }
  }
  const deliveredKg = requiredKg - Math.max(0, remaining);
  const deliveryShare = requiredKg > 0 ? deliveredKg / requiredKg : 0;
  if (deliveredKg <= 1e-9) {
    return {
      state,
      notes: [
        {
          code: 'AUTOMATION_NO_FEED',
          message: 'Automatic feeder found no feed inventory',
        },
      ],
    };
  }
  const ids = new Set(herds.map((herd) => herd.id));
  const livestock = state.livestock.map((herd) =>
    ids.has(herd.id)
      ? {
          ...herd,
          feedReserveKg:
            (herd.feedReserveKg ?? 0) +
            AUTO_FEED_KG_PER_HEAD * herd.head * deliveryShare,
          feedReserveValueCents:
            (herd.feedReserveValueCents ?? 0) +
            Math.round((valueTaken * herd.head) / Math.max(1, head)),
        }
      : herd,
  );
  const remainingInventory = inventory.filter((lot) => lot.quantity > 1e-9);
  return {
    state: { ...state, inventory: remainingInventory, livestock },
    notes: [
      {
        code: 'AUTOMATION_FEED_DELIVERED',
        message: `Automatic feeder delivered ${Math.round(deliveredKg)} kg across ${herds.length} herd(s)`,
      },
    ],
  };
}

/**
 * Collects eggs from layer herds into a saleable lot.
 *
 * This converts the tick-accrued productUnits exactly like a manual collect,
 * so an automated house cannot double-produce against the daily lay rate.
 */
function autoEggCollection(
  state: FarmState,
  clock: SimClock,
  linkedId?: string,
): AutomationEffectResult {
  const layers = scopedHerds(
    state,
    linkedId,
    (herd) => herd.speciesId === 'layer' && herd.head > 0,
  );
  if (layers.length === 0) return { state, notes: [] };
  const lotId = `AUTO-EGG-${clock.yearIndex}-${clock.day}`;
  if (state.inventory.some((lot) => lot.id === lotId)) {
    return { state, notes: [] };
  }
  let collected = 0;
  const layerIds = new Set(layers.map((herd) => herd.id));
  const livestock = state.livestock.map((herd) => {
    if (!layerIds.has(herd.id) || herd.head <= 0) return herd;
    const take = Math.min(
      Math.floor(herd.productUnits ?? 0),
      Math.floor(herd.head * AUTO_EGG_DOZENS_PER_HEAD * 12),
    );
    if (take <= 0) return herd;
    collected += take;
    return {
      ...herd,
      productUnits: Math.max(0, (herd.productUnits ?? 0) - take),
    };
  });
  if (collected <= 0) return { state, notes: [] };
  const valueCents = Math.round((collected / 12) * 320);
  const ledger = postLedgerEntry(
    state.ledger,
    clock,
    'Automated egg collection',
    [
      { accountId: 'inventory', direction: 'debit', amountCents: valueCents },
      {
        accountId: 'livestock_sales',
        direction: 'credit',
        amountCents: valueCents,
      },
    ],
  );
  return {
    state: {
      ...state,
      ledger,
      livestock,
      inventory: [
        ...state.inventory,
        {
          id: lotId,
          productId: 'eggs',
          quantity: collected,
          unit: 'egg',
          valueCents,
          grade: 'A',
        },
      ],
    },
    notes: [
      {
        code: 'AUTOMATION_EGGS_COLLECTED',
        message: `Automatic collector gathered ${collected} eggs`,
      },
    ],
  };
}

/** Completes scheduled milkings without minting milk.
 *
 * The robot stamps the milking clock so the Night roll stops accruing
 * missed sessions, but milk itself still flows through the gated collect
 * path: parlor-or-robot equipment, withdrawal, SCC, tank temperature,
 * component pricing and residue testing all still apply at sale.
 */
function autoMilking(
  state: FarmState,
  clock: SimClock,
  linkedId?: string,
): AutomationEffectResult {
  const dairy = scopedHerds(
    state,
    linkedId,
    (herd) => herd.speciesId === 'dairy_cow',
  );
  if (dairy.length === 0) return { state, notes: [] };
  return {
    state: {
      ...state,
      livestock: state.livestock.map((herd) =>
        dairy.some((target) => target.id === herd.id)
          ? {
              ...herd,
              missedMilkings: 0,
              lastMilkDay: clock.day,
              lastMilkYear: clock.yearIndex,
            }
          : herd,
      ),
    },
    notes: [
      {
        code: 'AUTOMATION_MILKING_DONE',
        message: `Robotic milker completed all scheduled milkings for ${dairy.length} herd(s); hands still required for cups and cleaning`,
      },
    ],
  };
}

/** Removes a bounded share of accumulated manure from housing. */
function autoScraping(
  state: FarmState,
  linkedId?: string,
): AutomationEffectResult {
  const targets = scopedHerds(
    state,
    linkedId,
    (herd) => (herd.manureKg ?? 0) > 0,
  );
  if (targets.length === 0) return { state, notes: [] };
  const ids = new Set(targets.map((herd) => herd.id));
  return {
    state: {
      ...state,
      livestock: state.livestock.map((herd) =>
        ids.has(herd.id)
          ? { ...herd, manureKg: Math.max(0, (herd.manureKg ?? 0) * 0.6) }
          : herd,
      ),
    },
    notes: [
      {
        code: 'AUTOMATION_SCRAPING_DONE',
        message: 'Automatic scraper removed accumulated manure',
      },
    ],
  };
}

/** Mild health support from controlled ventilation in confinement. */
function autoVentilation(
  state: FarmState,
  linkedId?: string,
): AutomationEffectResult {
  const targets = scopedHerds(
    state,
    linkedId,
    (herd) => herd.housing !== 'range',
  );
  if (targets.length === 0) return { state, notes: [] };
  const ids = new Set(targets.map((herd) => herd.id));
  return {
    state: {
      ...state,
      livestock: state.livestock.map((herd) =>
        ids.has(herd.id)
          ? {
              ...herd,
              healthPct: Math.min(100, (herd.healthPct ?? 100) + 0.5),
            }
          : herd,
      ),
    },
    notes: [
      {
        code: 'AUTOMATION_VENTILATION_DONE',
        message: 'Ventilation controller held confinement health steady',
      },
    ],
  };
}

/** Applies the Night effect for one installed asset kind. */
export function applyAutomationEffect(
  state: FarmState,
  kind: AutomationAssetKind,
  clock: SimClock,
  linkedId?: string,
): AutomationEffectResult {
  switch (kind) {
    case 'auto_feeder':
      return autoFeed(state, linkedId);
    case 'egg_collector':
      return autoEggCollection(state, clock, linkedId);
    case 'robotic_milker':
      return autoMilking(state, clock, linkedId);
    case 'auto_scraper':
      return autoScraping(state, linkedId);
    case 'ventilation_controller':
      return autoVentilation(state, linkedId);
    default:
      return { state, notes: [] };
  }
}
