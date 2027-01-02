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
import { dairyDryOffDue } from './calibrated-livestock.ts';
import { phaseWindow, type SimClock } from './clock.ts';
import {
  germinationAfterHeatDamage,
  grainGradeAfterDryingBatch,
  grainMoistureBandsForCrop,
} from './crop-quality.ts';
import {
  clearWetClockIfDry,
  cropHeatDamageShare,
  DRYER_FUEL_GALLONS_PER_BU_PER_POINT,
  type DryerBatchPlan,
  type DryerState,
  dryerBatchFuelGallons,
  dryerBatchOnceKey,
  dryGrainLot,
  dryingBatchId,
  dryingBatchQueueOf,
  dryingHeatDamageApplies,
  effectiveDryingAirTempC,
  MAX_DRYER_BUSHELS_PER_CALL,
  PROVISIONAL_DRYER_CAPACITY_BU_PER_HOUR,
  planDryerBatch,
  recordFinishedDryingBatch,
} from './drying.ts';
import { eggGradeForHerd } from './egg-pricing.ts';
import { isEventActive } from './events.ts';
import { fuelDeliveryCostCents } from './fuel-pricing.ts';
import { applyDryerRuntimeWear } from './infrastructure-assets.ts';
import {
  accountBalanceCents,
  hasLedgerOnceKey,
  postLedgerEntry,
  postOnceKeyedLedgerEntry,
} from './ledger.ts';
import { feedSafetyAssay, isLotQuarantined } from './livestock-depth.ts';
import { rationChangedFromPersisted } from './livestock-ration.ts';
import { dayOrdinal } from './machinery.ts';
import { manureStorageFor, removeManureFromPool } from './manure-storage.ts';
import { collectableEggUnits } from './poultry.ts';
import type { FarmState } from './state/types.ts';
import { weatherForStateRead } from './weather.ts';

// @lat: [[scheduler#Work scheduling#Capital automation]]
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

/** Draws feed from inventory and tops up herd reserves.
 *
 * Feed-safety holds are authoritative: a quarantined lot or one whose assay is
 * `contaminated` is never drawn, exactly like the manual feed gate. */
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
  const heldLotIds = new Set<string>();
  let tmrLot:
    | {
        readonly id: string;
        readonly components?: readonly string[];
        readonly tmrMix?: { readonly calibrationDebitPct: number };
      }
    | undefined;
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
      if (isLotQuarantined(lot) || feedSafetyAssay(lot) === 'contaminated') {
        heldLotIds.add(lot.id);
        continue;
      }
      const take = Math.min(lot.quantity, remaining);
      if (take <= 1e-9) continue;
      if (productId === 'tmr-ration' && tmrLot === undefined) {
        tmrLot = {
          id: lot.id,
          ...(lot.components === undefined
            ? {}
            : { components: lot.components }),
          ...(lot.tmrMix === undefined
            ? {}
            : {
                tmrMix: {
                  calibrationDebitPct: lot.tmrMix.calibrationDebitPct,
                },
              }),
        };
      }
      remaining -= take;
      // Move value with the feed instead of copying it: the herd reserve is
      // counted alongside the lot in NAV, so leaving the lot's value intact
      // would count every delivered kilogram twice.
      const takenCents =
        lot.quantity <= take + 1e-9
          ? lot.valueCents
          : Math.round((lot.valueCents * take) / lot.quantity);
      valueTaken += takenCents;
      inventory[index] = {
        ...lot,
        quantity: lot.quantity - take,
        valueCents: lot.valueCents - takenCents,
      };
    }
  }
  const heldNotes: AutomationEffectNote[] =
    heldLotIds.size === 0
      ? []
      : [
          {
            code: 'AUTOMATION_FEED_HELD',
            message: `Automatic feeder left held or contaminated feed lot(s) ${[...heldLotIds].join(', ')} untouched; release or dispose them with manage_livestock`,
            enablingTool: 'manage_livestock',
          },
        ];
  const deliveredKg = requiredKg - Math.max(0, remaining);
  const deliveryShare = requiredKg > 0 ? deliveredKg / requiredKg : 0;
  if (deliveredKg <= 1e-9) {
    return {
      state,
      notes:
        heldNotes.length > 0
          ? heldNotes
          : [
              {
                code: 'AUTOMATION_NO_FEED',
                message: 'Automatic feeder found no feed inventory',
              },
            ],
    };
  }
  const ids = new Set(herds.map((herd) => herd.id));
  const clock = state.clock;
  // The automatic feeder is a feed delivery, not a bookkeeping shortcut: when
  // it draws a `tmr-ration` lot it publishes the same feed-lot composition
  // seam, switch stamp and 7-day top-dress the manual feed handler writes, so
  // the Night completeness path cannot disagree with what was delivered.
  const tmrNextComponents =
    tmrLot === undefined ? undefined : (tmrLot.components ?? ['tmr-ration']);
  const tmrUntilDay = clock.day + 7;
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
          ...(tmrLot !== undefined &&
          tmrNextComponents !== undefined &&
          herd.speciesId === 'dairy_cow'
            ? {
                feedLot: {
                  ...(herd.feedLot ?? {}),
                  feedLotId: tmrLot.id,
                  components: [...tmrNextComponents],
                  ...(tmrLot.tmrMix?.calibrationDebitPct === undefined
                    ? {}
                    : {
                        rationOutputDebitPct: tmrLot.tmrMix.calibrationDebitPct,
                      }),
                  ...(rationChangedFromPersisted(
                    herd.feedLot,
                    tmrNextComponents,
                  )
                    ? {
                        lastRationChangeYearIndex: clock.yearIndex,
                        lastRationChangeDay: clock.day,
                      }
                    : {}),
                },
                fedTMRUntilDay:
                  tmrUntilDay > 365 ? tmrUntilDay - 365 : tmrUntilDay,
                fedTMRUntilYear:
                  tmrUntilDay > 365 ? clock.yearIndex + 1 : clock.yearIndex,
              }
            : {}),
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
      ...heldNotes,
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
  // Scope the daily lot to the collector's linked house so a second collector
  // is not treated as a repeat run of the first; an unlinked collector keeps
  // the farm-wide `all` scope and still cannot double-produce in one day.
  const lotId = `AUTO-EGG-${linkedId ?? 'all'}-${clock.yearIndex}-${clock.day}`;
  if (state.inventory.some((lot) => lot.id === lotId)) {
    return { state, notes: [] };
  }
  let collected = 0;
  let contaminated = false;
  let contaminationShare = 0;
  const contributingHerdIds: string[] = [];
  const contributingHerds: FarmState['livestock'][number][] = [];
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
    contributingHerdIds.push(herd.id);
    contributingHerds.push(herd);
    const herdShare =
      Math.max(0, Math.min(100, herd.floorEggContaminationPct ?? 0)) / 100;
    if (herdShare > 0) contaminated = true;
    contaminationShare = Math.max(contaminationShare, herdShare);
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
  const originHerdId =
    contributingHerdIds.length === 1
      ? (contributingHerdIds[0] ?? 'AUTO-EGG')
      : `AUTO-EGG:${contributingHerdIds.join('+')}`;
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
  const storageQuality = {
    storedYearIndex: clock.yearIndex,
    storedDay: clock.day,
  };
  // Stamp the same shell-quality/housing grade manual `collect` uses so an
  // automated lot cannot wear an 'A' label on a B-grade or range flock. A
  // combined multi-herd lot takes the worst contributing grade.
  const contributingGrades = contributingHerds.map((herd) =>
    eggGradeForHerd(state, herd),
  );
  const lotGrade = contaminated
    ? 'contaminated'
    : contributingGrades.includes('B')
      ? 'B'
      : contributingGrades.includes('free-range A')
        ? 'free-range A'
        : 'A';
  // The contamination stamp is the field the egg food-safety authority reads;
  // a grade/quarantine label alone left the lot with no lawful cure.
  const eggLot = {
    id: lotId,
    productId: 'eggs',
    quantity: collected,
    unit: 'egg',
    valueCents,
    origin: {
      herdId: originHerdId,
      day: clock.day,
      yearIndex: clock.yearIndex,
    },
    grade: lotGrade,
    storageQuality,
    ...(contaminated
      ? {
          quarantined: true,
          hazardAssay: 'contaminated' as const,
          eggContaminationPct: contaminationShare,
          storageQuality: {
            ...storageQuality,
            eggContaminationPct: contaminationShare,
          },
        }
      : {}),
  } as FarmState['inventory'][number];
  return {
    state: {
      ...state,
      ledger,
      livestock,
      inventory: [...state.inventory, eggLot],
    },
    notes: [
      {
        code: 'AUTOMATION_EGGS_COLLECTED',
        message: `Automatic collector gathered ${collected} eggs`,
      },
      ...(contaminated
        ? [
            {
              code: 'AUTOMATION_EGGS_CONTAMINATED',
              message: `Collected lot ${lotId} carries ${(contaminationShare * 100).toFixed(1)}% floor-egg contamination; dispose it with dispose_contaminated_eggs`,
              enablingTool: 'dispose_contaminated_eggs',
            },
          ]
        : []),
    ],
  };
}

/** True when a dairy herd can actually be milked tonight. */
function milkableDairyHerd(herd: FarmState['livestock'][number]): boolean {
  if (herd.speciesId !== 'dairy_cow' || herd.head <= 0) return false;
  // A dry cow has no milking to complete; the dry-off is a husbandry action,
  // not something the robot can stamp away.
  const lactationDay = Math.max(
    0,
    Math.min(305, Math.floor(herd.lactationDay ?? 0)),
  );
  return !dairyDryOffDue(lactationDay);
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
  const dairy = scopedHerds(state, linkedId, milkableDairyHerd);
  if (dairy.length === 0) return { state, notes: [] };
  const todayOrdinal = dayOrdinal(clock.yearIndex, clock.day);
  const changed = dairy.filter((herd) => {
    const milkings = herd.milkingsPerDay ?? 2;
    return (
      (herd.missedMilkings ?? 0) !== 0 ||
      herd.lastMilkDay !== clock.day ||
      herd.lastMilkYear !== clock.yearIndex ||
      (herd.milkingsToday !== undefined &&
        (herd.lastMilkingOrdinal !== todayOrdinal ||
          herd.milkingsToday < milkings))
    );
  });
  // Stamping an already-clean clock changes nothing; returning the same state
  // keeps the Night caller from wearing the asset for a no-op.
  if (changed.length === 0) return { state, notes: [] };
  const changedIds = new Set(changed.map((herd) => herd.id));
  return {
    state: {
      ...state,
      livestock: state.livestock.map((herd) =>
        changedIds.has(herd.id)
          ? {
              ...herd,
              missedMilkings: 0,
              lastMilkDay: clock.day,
              lastMilkYear: clock.yearIndex,
              // The Night livestock roll reads `lastMilkingOrdinal` and
              // `milkingsToday` for any herd that has ever been collected and
              // recomputes `missed` from them; write the same session stamp
              // the completed milking leaves behind so the roll keeps `missed`
              // at zero instead of overwriting this stamp.
              lastMilkingOrdinal: todayOrdinal,
              ...(herd.milkingsToday === undefined
                ? {}
                : { milkingsToday: herd.milkingsPerDay ?? 2 }),
            }
          : herd,
      ),
    },
    notes: [
      {
        code: 'AUTOMATION_MILKING_DONE',
        message: `Robotic milker stamped all scheduled milkings for ${changed.length} herd(s); it creates no milk lot — call collect with parlor-or-robot, withdrawal, SCC and tank gates; hands still required for cups and cleaning`,
      },
    ],
  };
}

/** Share of the housing manure pool one scraper Night clears. */
const AUTO_SCRAPER_CLEARED_SHARE = 0.4;

/**
 * Moves the scraped share of housing manure into storage. The herd pool is the
 * single manure authority: the scraper draws through `removeManureFromPool`
 * and credits the same kilograms to storage and the mass ledger. Without
 * storage headroom the pool is untouched; the note names the enabling tool.
 */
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
  const storage = manureStorageFor(state);
  const facilities = storage?.facilities ?? [];
  const headroomKg = facilities.reduce(
    (sum, facility) =>
      sum + Math.max(0, facility.capacityKg - facility.levelKg),
    0,
  );
  if (storage === undefined || facilities.length === 0 || headroomKg <= 1e-9) {
    return {
      state,
      notes: [
        {
          code: 'AUTOMATION_NO_MANURE_STORAGE',
          message:
            'Automatic scraper idled: no manure storage headroom to receive the scraped manure, so the housing pool is unchanged. Register or expand storage with manage_manure',
          enablingTool: 'manage_manure',
        },
      ],
    };
  }
  const targetKg = targets.reduce(
    (sum, herd) => sum + Math.max(0, herd.manureKg ?? 0),
    0,
  );
  const desiredKg = targetKg * AUTO_SCRAPER_CLEARED_SHARE;
  const plannedKg = Math.min(desiredKg, headroomKg);
  if (plannedKg <= 1e-9) return { state, notes: [] };
  const scale = plannedKg / desiredKg;
  let next = state;
  let removedKg = 0;
  targets.forEach((herd, index) => {
    const availableKg = Math.max(0, herd.manureKg ?? 0);
    const share =
      index === targets.length - 1
        ? plannedKg - removedKg
        : availableKg * AUTO_SCRAPER_CLEARED_SHARE * scale;
    const take = Math.min(share, plannedKg - removedKg, availableKg);
    if (take <= 1e-9) return;
    const draw = removeManureFromPool(next, take, herd.id);
    next = draw.state;
    removedKg += draw.removedKg;
  });
  if (removedKg <= 1e-9) return { state, notes: [] };
  const currentStorage = manureStorageFor(next) ?? storage;
  const levelBeforeKg = currentStorage.facilities.reduce(
    (sum, facility) => sum + facility.levelKg,
    0,
  );
  let toCreditKg = removedKg;
  const creditedFacilities = currentStorage.facilities.map((facility) => {
    const roomKg = Math.max(0, facility.capacityKg - facility.levelKg);
    const addKg = Math.min(roomKg, toCreditKg);
    toCreditKg -= addKg;
    return addKg > 0
      ? { ...facility, levelKg: facility.levelKg + addKg }
      : facility;
  });
  const creditedKg = removedKg - toCreditKg;
  const windrowFeedKg = currentStorage.windrows.reduce(
    (sum, windrow) => sum + windrow.feedstockKg,
    0,
  );
  const massLedger = currentStorage.massLedger ?? {
    filledKg: levelBeforeKg + windrowFeedKg,
    appliedKg: 0,
    hauledKg: 0,
    windrowFeedKg,
    clampLossKg: 0,
  };
  next = {
    ...next,
    extendedSystems: {
      ...next.extendedSystems,
      manureStorage: {
        ...currentStorage,
        facilities: creditedFacilities,
        massLedger: {
          ...massLedger,
          filledKg: massLedger.filledKg + creditedKg,
        },
      },
    },
  };
  return {
    state: next,
    notes: [
      {
        code: 'AUTOMATION_SCRAPING_DONE',
        message: `Automatic scraper moved ${Math.round(creditedKg)} kg of manure from housing into storage`,
        enablingTool: 'manage_manure',
      },
    ],
  };
}

/** Frost threshold in °C at which the frost heater runs. */
const AUTO_HEATER_FROST_C = 0;

/**
 * True when tonight is a frost night: a declared `frost` event is active or
 * the seeded weather minimum reaches the freezing threshold. Purpose: the
 * ventilation controller executes the `frost_heater` rule, so a warm Night
 * must not run (or wear) it.
 */
function heaterFrostTonight(
  state: FarmState,
  clock: SimClock,
  seed?: string,
): boolean {
  if (isEventActive(state.events, 'frost', clock.ticks)) return true;
  const weather = weatherForStateRead({
    seed: seed ?? state.runConfig?.weatherSeed ?? 'farmbench',
    climate: state.climate,
    yearIndex: clock.yearIndex,
    day: clock.day,
  });
  return weather !== undefined && weather.tMinC <= AUTO_HEATER_FROST_C;
}

/** Mild health support from controlled ventilation in confinement. */
function autoVentilation(
  state: FarmState,
  clock: SimClock,
  linkedId?: string,
  seed?: string,
): AutomationEffectResult {
  if (!heaterFrostTonight(state, clock, seed)) {
    return {
      state,
      notes: [
        {
          code: 'AUTOMATION_VENTILATION_IDLE',
          message:
            'Frost heater idle: no frost tonight, so no housing was warmed and the asset is unworn',
          enablingTool: 'set_automation',
        },
      ],
    };
  }
  const targets = scopedHerds(
    state,
    linkedId,
    (herd) => herd.housing !== 'range',
  );
  if (targets.length === 0) return { state, notes: [] };
  const ids = new Set(targets.map((herd) => herd.id));
  let changed = false;
  const livestock = state.livestock.map((herd) => {
    if (!ids.has(herd.id)) return herd;
    const healthPct = herd.healthPct ?? 100;
    if (healthPct >= 100) return herd;
    changed = true;
    return { ...herd, healthPct: Math.min(100, healthPct + 0.5) };
  });
  // A capped herd gains nothing, so an empty Night must not wear the asset:
  // returning the same state keeps `didWork` false in the Night caller.
  if (!changed) return { state, notes: [] };
  return {
    state: { ...state, livestock },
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
 * Settles one accepted Night dryer batch through the shared drying authority,
 * mirroring `dry_batch`: dry-matter shrink, re-priced lot value, grade after
 * drying and the bounded heat-damage haircut. Overflow bushels stay in the lot
 * at their original moisture. The Night path bills metered fuel separately, so
 * the commercial drying fee is zero here.
 */
function settleNightDriedLot(
  lot: FarmState['inventory'][number],
  targetMoisturePct: number,
  plan: DryerBatchPlan,
  dryingTempC: number,
): FarmState['inventory'][number] {
  const moisturePct =
    typeof lot.moisturePct === 'number' ? lot.moisturePct : targetMoisturePct;
  const heatShare = dryingHeatDamageApplies(
    moisturePct - targetMoisturePct,
    moisturePct,
    lot.heatDamageApplied,
  )
    ? cropHeatDamageShare(
        {
          dryingTempC,
          moisturePct,
          exposureHours: plan.dryingHours,
        },
        lot.productId,
      )
    : 0;
  const safeMoistureMaxPct = grainMoistureBandsForCrop(
    lot.productId,
  ).safeMaxPct;
  const unitPrice = lot.quantity > 0 ? lot.valueCents / lot.quantity : 0;
  if (plan.overflowBu <= 1e-9) {
    const dried = dryGrainLot(lot, targetMoisturePct, 0);
    const driedQuantity = Math.round(dried.lot.quantity);
    const driedLot = {
      ...dried.lot,
      quantity: driedQuantity,
      valueCents: Math.round(unitPrice * driedQuantity),
      grade: grainGradeAfterDryingBatch({
        productId: lot.productId,
        grade: lot.grade,
        moisturePct: dried.lot.moisturePct ?? targetMoisturePct,
        safeMoistureMaxPct,
        gradeAtStorageEntry: lot.storageQuality?.gradeAtStorageEntry,
        proteinPct: lot.proteinPct ?? lot.harvestReport?.proteinPct,
        germinationPct: lot.germinationPct ?? lot.harvestReport?.germinationPct,
        donRiskPct: lot.donRiskPct,
        fusariumRejected: lot.fusariumRejected,
        cumulativeQuality: lot.harvestReport?.cumulativeDailyQuality,
      }),
    };
    const settled =
      heatShare > 0
        ? {
            ...driedLot,
            valueCents: Math.round(driedLot.valueCents * (1 - heatShare)),
            grade: 'heat_damaged',
            heatDamageShare: heatShare,
            ...(driedLot.productId === 'barley' &&
            typeof driedLot.germinationPct === 'number'
              ? {
                  germinationPct: germinationAfterHeatDamage(
                    driedLot.germinationPct,
                    heatShare,
                  ),
                }
              : {}),
            heatDamageApplied: {
              tempC: dryingTempC,
              share: heatShare,
              moisturePct,
            },
          }
        : driedLot;
    return clearWetClockIfDry(
      settled,
      settled.moisturePct ?? targetMoisturePct,
    );
  }
  const partial = dryGrainLot(
    {
      ...lot,
      quantity: plan.acceptedBu,
      valueCents: Math.round(unitPrice * plan.acceptedBu),
    },
    targetMoisturePct,
    0,
  );
  const mergedQuantity = Math.round(partial.lot.quantity + plan.overflowBu);
  const driedMoisture = partial.lot.moisturePct ?? targetMoisturePct;
  const mergedMoisturePct =
    mergedQuantity > 0
      ? Math.round(
          ((partial.lot.quantity * driedMoisture +
            plan.overflowBu * moisturePct) /
            mergedQuantity) *
            10,
        ) / 10
      : targetMoisturePct;
  const mergedLot = {
    ...partial.lot,
    quantity: mergedQuantity,
    moisturePct: mergedMoisturePct,
    valueCents:
      heatShare > 0
        ? Math.round(
            unitPrice *
              (plan.overflowBu + plan.acceptedBu * Math.max(0, 1 - heatShare)),
          )
        : Math.round(unitPrice * mergedQuantity),
    grade: grainGradeAfterDryingBatch({
      productId: lot.productId,
      grade: lot.grade,
      moisturePct: mergedMoisturePct,
      safeMoistureMaxPct,
      gradeAtStorageEntry: lot.storageQuality?.gradeAtStorageEntry,
      proteinPct: lot.proteinPct ?? lot.harvestReport?.proteinPct,
      germinationPct: lot.germinationPct ?? lot.harvestReport?.germinationPct,
      donRiskPct: lot.donRiskPct,
      fusariumRejected: lot.fusariumRejected,
      cumulativeQuality: lot.harvestReport?.cumulativeDailyQuality,
    }),
  };
  const settled =
    heatShare > 0
      ? {
          ...mergedLot,
          grade: 'heat_damaged',
          heatDamageShare: heatShare,
          ...(mergedLot.productId === 'barley' &&
          typeof mergedLot.germinationPct === 'number'
            ? {
                germinationPct: germinationAfterHeatDamage(
                  mergedLot.germinationPct,
                  heatShare,
                ),
              }
            : {}),
          heatDamageApplied: {
            tempC: dryingTempC,
            share: heatShare,
            moisturePct,
          },
        }
      : mergedLot;
  return clearWetClockIfDry(settled, settled.moisturePct ?? targetMoisturePct);
}

/**
 * Dries stored wet grain toward the catalog safe-moisture ceiling, charging
 * metered fuel. Capacity, batch bounds and fuel rate come from
 * `planDryerBatch`/`dryerBatchFuelGallons`, never per-night constants: Night
 * cannot exceed one operating window, and batches settle like `dry_batch`.
 */
function autoGrainDrying(
  state: FarmState,
  clock: SimClock,
  seed?: string,
): AutomationEffectResult {
  const persistedDryer = state.dryer;
  if (persistedDryer === undefined) {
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
  if (
    persistedDryer.outOfService === true ||
    (persistedDryer.conditionPct ?? 100) <= 0
  ) {
    return {
      state,
      notes: [
        {
          code: 'AUTOMATION_DRYER_UNSERVICED',
          message:
            'Dryer controller idled: the persisted dryer is out of service or at zero condition; repair it with manage_storage',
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
      state.dryer?.fuelLitresPerBu ??
      DRYER_FUEL_GALLONS_PER_BU_PER_POINT * DRYER_LITRES_PER_GALLON,
  };
  // One physical operating window is shared by every wet lot: the budget is
  // the same effective cap a single batch call gets, so N lots cannot consume
  // N Nights of dryer capacity.
  const budgetHours = Math.min(
    availableHours,
    MAX_DRYER_BUSHELS_PER_CALL / dryer.capacityBuPerHour,
  );
  let remainingHours = budgetHours;
  const targetFor = (cropId: string): number =>
    grainMoistureBandsForCrop(cropId).safeMaxPct ??
    AUTO_DRYER_TARGET_MOISTURE_PCT;
  const airTemperatureC = state.dryer?.airTemperatureC;
  const plans = state.inventory.flatMap((lot) => {
    if (remainingHours <= 1e-9) return [];
    if (
      lot.unit !== 'bu' ||
      lot.quantity <= 0 ||
      typeof lot.moisturePct !== 'number'
    ) {
      return [];
    }
    const targetPct = Math.min(targetFor(lot.productId), lot.moisturePct);
    if (lot.moisturePct <= targetPct) return [];
    const lotDryingTempC = effectiveDryingAirTempC(
      airTemperatureC === undefined ? undefined : { airTemperatureC },
      lot.productId,
    );
    const plan = planDryerBatch(
      lot.quantity,
      lot.moisturePct,
      targetPct,
      dryer,
      remainingHours,
      { dryingTempC: lotDryingTempC, cropId: lot.productId },
    );
    if (plan.acceptedBu <= 0) return [];
    remainingHours = Math.max(0, remainingHours - plan.dryingHours);
    // Match the manual `dry_batch` authority: the accepted bushels are billed
    // at the full moisture removal points. `planDryerBatch` already capped the
    // accepted volume, so applying the acceptance fraction again would
    // double-scale the burn on an overflow lot.
    const fuelGallons = dryerBatchFuelGallons(
      plan.acceptedBu,
      lot.moisturePct - targetPct,
      DRYER_FUEL_GALLONS_PER_BU_PER_POINT,
    );
    return [
      {
        lot,
        targetPct,
        plan,
        fuelGallons,
        dryingTempC: lotDryingTempC,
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
    persistedDryer.fuelGallonsAvailable !== undefined &&
    fuelGallons > persistedDryer.fuelGallonsAvailable
  ) {
    return {
      state,
      notes: [
        {
          code: 'AUTOMATION_NO_DRYER_FUEL',
          message: `Dryer controller idled: ${Math.round(fuelGallons * 100) / 100} gallons required exceeds the persisted tank; refuel it with manage_storage action=refuel_dryer`,
          enablingTool: 'manage_storage',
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
          message: `Dryer controller idled: ${energyCents}c metered fuel unaffordable; cover the gap with borrow_operating_line or sell grain`,
          enablingTool: 'borrow_operating_line',
        },
      ],
    };
  }
  let batchQueue = dryingBatchQueueOf(state);
  const recorded = plans.map((item) => {
    const startMoisturePct = item.lot.moisturePct ?? item.targetPct;
    const record = recordFinishedDryingBatch(batchQueue, {
      batchId: dryingBatchId({
        lotId: item.lot.id,
        yearIndex: clock.yearIndex,
        day: clock.day,
        ticks: clock.ticks,
        startMoisturePct,
        targetMoisturePct: item.targetPct,
      }),
      lotId: item.lot.id,
      startMoisturePct,
      targetMoisturePct: item.targetPct,
      hours: item.plan.dryingHours,
      fuelUsedL: item.fuelGallons * DRYER_LITRES_PER_GALLON,
    });
    batchQueue = record.queue;
    return { ...item, batch: record.batch };
  });
  const batchOnceKey = dryerBatchOnceKey(
    recorded
      .map((item) => item.batch.batchId)
      .sort()
      .join('+'),
  );
  // A Night replayed after its ledger commit must not dry or charge again:
  // the batch-derived once key is the completion marker.
  if (hasLedgerOnceKey(state.ledger, batchOnceKey)) {
    return { state, notes: [] };
  }
  const inventory = state.inventory.map((lot) => {
    const item = recorded.find((candidate) => candidate.lot.id === lot.id);
    if (item === undefined) return lot;
    return settleNightDriedLot(
      item.lot,
      item.targetPct,
      item.plan,
      item.dryingTempC,
    );
  });
  const ledger = postOnceKeyedLedgerEntry(
    state.ledger,
    clock,
    'Automated grain drying',
    [
      {
        accountId: 'fuel_expense',
        direction: 'debit',
        amountCents: energyCents,
      },
      { accountId: 'cash', direction: 'credit', amountCents: energyCents },
    ],
    batchOnceKey,
  ).ledger;
  const totalAcceptedBu = plans.reduce(
    (total, item) => total + item.plan.acceptedBu,
    0,
  );
  // Burn the metered tank down like the manual dry_batch path: a read-only
  // fuel gate would let the documented "tank short" refusal never fire again.
  const remainingFuelGallons =
    persistedDryer.fuelGallonsAvailable === undefined
      ? undefined
      : Math.max(0, persistedDryer.fuelGallonsAvailable - fuelGallons);
  const totalDryHours = plans.reduce(
    (total, item) => total + item.plan.dryingHours,
    0,
  );
  const wornDryer = applyDryerRuntimeWear(
    remainingFuelGallons === undefined
      ? persistedDryer
      : { ...persistedDryer, fuelGallonsAvailable: remainingFuelGallons },
    totalDryHours,
    {
      key: `${clock.yearIndex}:${clock.day}:${clock.ticks}:night-dry`,
      ...(seed === undefined ? {} : { seed }),
    },
  ).dryer;
  return {
    state: {
      ...state,
      inventory,
      ledger,
      dryingBatches: batchQueue.batches,
      dryer: wornDryer,
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
    },
    notes: [
      {
        code: 'AUTOMATION_GRAIN_DRIED',
        message: `Dryer controller accepted ${Math.round(totalAcceptedBu)} bu across ${plans.length} lot(s) within ${budgetHours}h (cap ${MAX_DRYER_BUSHELS_PER_CALL} bu) for ${energyCents}c metered fuel`,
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
  seed?: string,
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
      return autoVentilation(state, clock, linkedId, seed);
    case 'irrigation_controller':
      return autoIrrigationTuning(state, linkedId);
    case 'grain_dryer_controller':
      return autoGrainDrying(state, clock, seed);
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
