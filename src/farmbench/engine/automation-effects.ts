/**
 * Night effects of installed capital automation.
 *
 * Each effect uses existing farm seams (inventory, herd reserves, milking
 * state) rather than a parallel economy. Effects run only for an installed,
 * serviced, powered asset and are idempotent within a day by fixed lot ids.
 */

import livestockProducts from '../catalog/data/products/livestock.json' with {
  type: 'json',
};
import type { AutomationAssetKind } from './automation-assets.ts';
import { phaseWindow, type SimClock } from './clock.ts';
import { grainMoistureBandsForCrop } from './crop-quality.ts';
import {
  clearWetClockIfDry,
  DRYER_FUEL_GALLONS_PER_BU_PER_POINT,
  type DryerState,
  dryerBatchFuelGallons,
  MAX_DRYER_BUSHELS_PER_CALL,
  PROVISIONAL_DRYER_CAPACITY_BU_PER_HOUR,
  planDryerBatch,
} from './drying.ts';
import { fuelDeliveryCostCents } from './fuel-pricing.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import { collectableEggUnits } from './poultry.ts';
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
  readonly enablingTool?: string;
}

export const EGG_CENTS_PER_DOZEN =
  livestockProducts.products.find(
    (product) => product.id === 'eggs' && product.base_price.unit === 'dozen',
  )?.base_price.amount_cents ?? 320;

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
  if (linkedId === undefined || linkedId === '') {
    return {
      state,
      notes: [
        {
          code: 'AUTOMATION_NO_HERD',
          message:
            'Automatic feeder idled: bind one herd with set_automation herdId before it draws feed',
          enablingTool: 'set_automation',
        },
      ],
    };
  }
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
  let contaminated = false;
  const layerIds = new Set(layers.map((herd) => herd.id));
  const livestock = state.livestock.map((herd) => {
    if (!layerIds.has(herd.id) || herd.head <= 0) return herd;
    const nightDeducted =
      herd.floorEggNightYearIndex !== undefined ||
      herd.floorEggNightDay !== undefined;
    const brokenPct = nightDeducted
      ? 0
      : Number.isFinite(herd.floorEggBrokenPct ?? 0)
        ? Math.max(0, Math.min(100, herd.floorEggBrokenPct ?? 0))
        : 0;
    const take = collectableEggUnits(
      Math.min(
        Math.floor(herd.productUnits ?? 0),
        Math.floor(herd.head * AUTO_EGG_DOZENS_PER_HEAD * 12),
      ),
      brokenPct,
    );
    if (take <= 0) return herd;
    collected += take;
    if ((herd.floorEggContaminationPct ?? 0) > 0) contaminated = true;
    return {
      ...herd,
      productUnits: Math.max(0, (herd.productUnits ?? 0) - take),
      floorEggAgeDays: 0,
      floorEggBrokenPct: 0,
      floorEggContaminationPct: 0,
      broodyHead: 0,
    };
  });
  if (collected <= 0) return { state, notes: [] };
  const valueCents = Math.round((collected / 12) * EGG_CENTS_PER_DOZEN);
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
          grade: contaminated ? 'contaminated' : 'A',
          ...(contaminated
            ? { quarantined: true, hazardAssay: 'contaminated' as const }
            : {}),
          storageQuality: {
            storedYearIndex: clock.yearIndex,
            storedDay: clock.day,
          },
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
        message: `Robotic milker stamped all scheduled milkings for ${dairy.length} herd(s); it creates no milk lot — call collect with parlor-or-robot, withdrawal, SCC and tank gates; hands still required for cups and cleaning`,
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

/** Moisture ceiling a dryer controller works toward, in percent. */
export const AUTO_DRYER_TARGET_MOISTURE_PCT = 15;

/**
 * Litres in one US gallon, used only to price the metered dryer fuel burn
 * through the shared delivered-fuel authority.
 */
const DRYER_LITRES_PER_GALLON = 3.785411784;

/** Uniformity points an irrigation controller restores per Night. */
export const AUTO_IRRIGATION_UNIFORMITY_GAIN = 2;

/** Keeps tracked pivots tuned, improving uniformity at irrigation settlement. */
function autoIrrigationTuning(
  state: FarmState,
  linkedId?: string,
): AutomationEffectResult {
  const fields = state.fields.filter(
    (field) =>
      field.pivotUniformityPct !== undefined &&
      (linkedId === undefined || field.id === linkedId),
  );
  if (fields.length === 0) {
    return {
      state,
      notes: [
        {
          code: 'AUTOMATION_NO_PIVOT',
          message: 'Irrigation controller has no tracked pivot to tune',
        },
      ],
    };
  }
  const tuned = fields.filter(
    (field) => (field.pivotUniformityPct ?? 100) < 100,
  );
  if (tuned.length === 0) return { state, notes: [] };
  const ids = new Set(tuned.map((field) => field.id));
  return {
    state: {
      ...state,
      fields: state.fields.map((field) =>
        ids.has(field.id)
          ? {
              ...field,
              pivotUniformityPct: Math.min(
                100,
                (field.pivotUniformityPct ?? 0) +
                  AUTO_IRRIGATION_UNIFORMITY_GAIN,
              ),
            }
          : field,
      ),
    },
    notes: [
      {
        code: 'AUTOMATION_IRRIGATION_TUNED',
        message: `Irrigation controller improved uniformity on ${tuned.length} pivot(s); this tuning is separate from the irrigation_timer work order, which still needs activate_work_order to deliver field water`,
      },
    ],
  };
}

/**
 * Dries stored wet grain toward the catalog safe-moisture ceiling, charging
 * metered fuel. Capacity, batch bounds and the fuel rate come from the drying
 * authority (`planDryerBatch`/`dryerBatchFuelGallons`), not provisional
 * per-night constants, so the Night controller cannot dry more bushels than a
 * single operating window can physically accept.
 */
function autoGrainDrying(
  state: FarmState,
  clock: SimClock,
): AutomationEffectResult {
  if (state.dryer === undefined) {
    return {
      state,
      notes: [
        {
          code: 'AUTOMATION_NO_DRYER',
          message:
            'Dryer controller idled: no persisted dryer asset; use manage_storage to dry lots manually',
          enablingTool: 'manage_storage',
        },
      ],
    };
  }
  const night = phaseWindow('night');
  const availableHours = (night.endHour - night.startHour + 24) % 24;
  const dryer: DryerState = {
    capacityBuPerHour:
      state.dryer?.capacityBuPerHour ?? PROVISIONAL_DRYER_CAPACITY_BU_PER_HOUR,
    fuelLitresPerBu:
      state.dryer?.fuelLitresPerBu ?? DRYER_FUEL_GALLONS_PER_BU_PER_POINT,
  };
  const targetFor = (cropId: string): number =>
    grainMoistureBandsForCrop(cropId).safeMaxPct ??
    AUTO_DRYER_TARGET_MOISTURE_PCT;
  const plans = state.inventory.flatMap((lot) => {
    if (
      lot.unit !== 'bu' ||
      lot.quantity <= 0 ||
      typeof lot.moisturePct !== 'number'
    ) {
      return [];
    }
    const targetPct = Math.min(targetFor(lot.productId), lot.moisturePct);
    if (lot.moisturePct <= targetPct) return [];
    const plan = planDryerBatch(
      lot.quantity,
      lot.moisturePct,
      targetPct,
      dryer,
      availableHours,
    );
    if (plan.acceptedBu <= 0) return [];
    const removedPct =
      (lot.moisturePct - targetPct) * (plan.acceptedBu / lot.quantity);
    const fuelGallons = dryerBatchFuelGallons(
      plan.acceptedBu,
      removedPct,
      DRYER_FUEL_GALLONS_PER_BU_PER_POINT,
    );
    return [
      {
        lot,
        moisturePct: lot.moisturePct,
        targetPct,
        removedPct,
        plan,
        fuelGallons,
      },
    ];
  });
  if (plans.length === 0) return { state, notes: [] };
  const fuelGallons = plans.reduce(
    (total, item) => total + item.fuelGallons,
    0,
  );
  const energyCents = fuelDeliveryCostCents(
    Math.round(fuelGallons * DRYER_LITRES_PER_GALLON),
  );
  if (
    state.dryer?.fuelGallonsAvailable !== undefined &&
    fuelGallons > state.dryer.fuelGallonsAvailable
  ) {
    return {
      state,
      notes: [
        {
          code: 'AUTOMATION_NO_DRYER_FUEL',
          message: `Dryer controller idled: ${Math.round(fuelGallons * 100) / 100} gallons required exceeds the persisted tank`,
        },
      ],
    };
  }
  if (state.finance.cashCents < energyCents) {
    return {
      state,
      notes: [
        {
          code: 'AUTOMATION_NO_CASH',
          message: `Dryer controller idled: ${energyCents}c metered fuel unaffordable`,
        },
      ],
    };
  }
  const inventory = state.inventory.map((lot) => {
    const item = plans.find((candidate) => candidate.lot.id === lot.id);
    if (item === undefined) return lot;
    const moisturePct =
      Math.round((item.moisturePct - item.removedPct) * 1000) / 1000;
    return clearWetClockIfDry({ ...lot, moisturePct }, moisturePct);
  });
  const ledger = postLedgerEntry(
    state.ledger,
    clock,
    'Automated grain drying',
    [
      { accountId: 'utilities', direction: 'debit', amountCents: energyCents },
      { accountId: 'cash', direction: 'credit', amountCents: energyCents },
    ],
  );
  const totalAcceptedBu = plans.reduce(
    (total, item) => total + item.plan.acceptedBu,
    0,
  );
  return {
    state: {
      ...state,
      inventory,
      ledger,
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
    },
    notes: [
      {
        code: 'AUTOMATION_GRAIN_DRIED',
        message: `Dryer controller accepted ${Math.round(totalAcceptedBu)} bu across ${plans.length} lot(s) within ${availableHours}h (cap ${MAX_DRYER_BUSHELS_PER_CALL} bu) for ${energyCents}c metered fuel`,
      },
    ],
  };
}

// @lat: [[scheduler#Capital automation]]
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
    case 'irrigation_controller':
      return autoIrrigationTuning(state, linkedId);
    case 'grain_dryer_controller':
      return autoGrainDrying(state, clock);
    case 'security_camera':
      return {
        state,
        notes: [
          {
            code: 'AUTOMATION_SECURITY_MONITORED',
            message:
              'Yard cameras monitored overnight; this notice alone changes no state. Theft deterrence applies only while a serviced, powered camera exists and is read by the gated theft-night path',
          },
        ],
      };
    case 'generator_auto_transfer':
      return {
        state,
        notes: [
          {
            code: 'AUTOMATION_GENERATOR_READY',
            message:
              'Automatic transfer is on standby; this notice alone changes no state. Capacity and fuel were installed at purchase and backup burns fuel only on a carried outage while the switch is serviced',
          },
        ],
      };
    default:
      return { state, notes: [] };
  }
}
