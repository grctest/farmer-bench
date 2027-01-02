/** Manages inventory movement, storage capacity, and grain logistics across the farm. */
import { absoluteRunDay } from '../core/calendar.ts';
import { assertNonNegativeInteger } from '../core/money.ts';
import { CALIBRATED_MACHINERY } from './calibrated-livestock.ts';
import type { SimClock } from './clock.ts';
import { PROVISIONAL_GRAIN_TEMPERATURE_C } from './food-safety.ts';
import { resolveAerationHumidity } from './harvest-moisture.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import type {
  InventoryLotState,
  InventoryStorageQualityState,
  StructureState,
} from './state/storage-state.ts';
import type { FarmState } from './state/types.ts';
import { airTemperatureForPhase } from './weather.ts';

/**
 * Storage-quality record a bin entry must persist: the stored date starts the
 * grade-aging clock and the handling class is read by the Night pass and sale gate.
 * Fills missing fields only and records no `storability`, so one sweep shrinks a lot.
 * Shared by every public bin-entry path (`store_grain`, `move`, `unload_grain`,
 * `manage_storage action=enter_bin`) so a lot never lands in a bin without a clock.
 */
export function storageQualityAtBinEntry(
  lot: InventoryLotState,
  handlingClass: string,
  clock: FarmState['clock'],
): InventoryStorageQualityState | undefined {
  const prior = lot.storageQuality;
  const needsStamp =
    prior === undefined ||
    prior.storedYearIndex === undefined ||
    prior.storedDay === undefined ||
    prior.handlingClass === undefined ||
    prior.cropId === undefined;
  if (!needsStamp) return prior;
  const startsClock = prior === undefined || prior.storedDay === undefined;
  return {
    ...prior,
    cropId: prior?.cropId ?? lot.productId,
    handlingClass:
      prior?.handlingClass ??
      (handlingClass === 'oilseed' ? 'oilseed' : 'grain'),
    storedYearIndex: prior?.storedYearIndex ?? clock.yearIndex,
    storedDay: prior?.storedDay ?? clock.day,
    ...(prior?.storageLossPct === undefined ? { storageLossPct: 0 } : {}),
    ...(startsClock && typeof lot.grade === 'string'
      ? { gradeAtStorageEntry: lot.grade }
      : {}),
  };
}

/**
 * Residual value haircut after a dry-bean overheat: recovery is one bounded step
 * through `clampDryBeanHeatRecovery`, never a full restoration.
 */
export const DRY_BEAN_RESIDUAL_HEAT_DOCK_SHARE = 0.1;

/**
 * Clamps dry-bean heat recovery to one bounded step with a residual dock.
 * Purpose: a repeat overheat must not compound the discount, and a safe
 * re-dry must not erase it; the stamped share persists with at least the
 * residual floor. Both shares are bounded in [0, 1]; non-finite inputs throw.
 */
export function clampDryBeanHeatRecovery(
  priorShare: number,
  newShare: number,
): number {
  if (!Number.isFinite(priorShare) || !Number.isFinite(newShare)) {
    throw new RangeError('heat damage shares must be finite');
  }
  const boundedPrior = Math.max(0, Math.min(1, priorShare));
  const boundedNext = Math.max(0, Math.min(1, newShare));
  const stepped = Math.max(boundedPrior, boundedNext);
  if (boundedPrior <= 0) return stepped;
  return Math.max(stepped, DRY_BEAN_RESIDUAL_HEAT_DOCK_SHARE);
}

/** Provenance of an aeration equilibrium target: the crop, lot state and air used. */
export interface AerationEquilibriumStamp {
  readonly cropId: string;
  readonly moisturePct?: number;
  readonly grainTemperatureC?: number;
  readonly airTemperatureC: number;
  readonly relativeHumidityPct: number;
}

declare module './state/storage-state.ts' {
  interface InventoryLotState {
    readonly grainTemperatureC?: number;
    readonly grainHumidityPct?: number;
    readonly heatDamageShare?: number;
    readonly lastAeratedDay?: number;
    readonly lastAeratedYearIndex?: number;
    readonly aerationEquilibriumTargetPct?: number;
    /** Provenance of the target; a missing or drifted stamp ignores it. */
    readonly aerationEquilibriumStamp?: AerationEquilibriumStamp;
    /** Sticky contamination stamp read by buyer gates until a paid bait. */
    readonly pestContaminated?: boolean;
    readonly pestExposureYearIndex?: number;
    readonly pestExposureDay?: number;
  }
  interface StructureState {
    readonly stormDamagePct?: number;
    readonly lastStormDamageDay?: number;
    readonly floodProtected?: boolean;
    readonly floodProtectedThroughDay?: number;
    readonly floodProtectedYearIndex?: number;
    readonly lastFloodDamageYearIndex?: number;
    readonly lastFloodDamageEventId?: string;
    readonly fullResaleValueCents?: number;
    readonly cause?: string;
    /** Bounded pest population index 0..100; absent means no infestation. */
    readonly pestPopulation?: number;
    readonly lastPestBaitYearIndex?: number;
    readonly lastPestBaitDay?: number;
  }
}

declare module './state/types.ts' {
  interface InventoryLotState {
    /** Sticky contamination stamp read by buyer gates until a paid bait. */
    readonly pestContaminated?: boolean;
    readonly pestExposureYearIndex?: number;
    readonly pestExposureDay?: number;
    readonly coStoredMateRiskIndexes?: readonly number[];
  }
}

declare module './state/record-state.ts' {
  interface NoticeState {
    /** Registered tool that resolves this notice; agent-facing only. */
    readonly enablingTool?: string;
  }
}

/** Moisture distance within which a lot is treated as having approached its aeration equilibrium. */
export const AERATION_EQUILIBRIUM_APPROACH_PCT = 1.5;
/** Days an aeration equilibrium can cap mould risk before the Night pass retires it. */
export const AERATION_EQUILIBRIUM_VALID_DAYS = 14;
/** Lot-moisture move that invalidates an aeration equilibrium. */
export const AERATION_EQUILIBRIUM_MOISTURE_DRIFT_PCT = 0.5;
/** Grain-temperature move that invalidates an aeration equilibrium. */
export const AERATION_EQUILIBRIUM_TEMPERATURE_DRIFT_C = 3;

type LotWithAeration = InventoryLotState & {
  readonly aerationEquilibriumTargetPct?: number;
  readonly aerationEquilibriumStamp?: AerationEquilibriumStamp;
  readonly lastAeratedDay?: number;
  readonly lastAeratedYearIndex?: number;
};

/** Drops every aeration-equilibrium stamp from a lot. */
function withoutAerationEquilibrium(lot: InventoryLotState): InventoryLotState {
  const {
    aerationEquilibriumTargetPct: _target,
    aerationEquilibriumStamp: _stamp,
    ...rest
  } = lot as LotWithAeration;
  return rest;
}

/**
 * The stamped equilibrium that may still cap mould risk, or undefined.
 * Purpose: a target is only honoured for the same crop while the lot's
 * moisture and grain temperature have not moved away from what the fan saw;
 * otherwise the cap would keep under-pricing risk from a stale air run.
 * Owner: engine/storage-logistics.ts. Sync: the day window is enforced by
 * `expireAerationEquilibria` on the Night pass.
 */
export function validAerationEquilibriumPct(lot: {
  readonly productId: string;
  readonly moisturePct?: number | null;
  readonly grainTemperatureC?: number;
  readonly aerationEquilibriumTargetPct?: number | null | undefined;
  readonly aerationEquilibriumStamp?: AerationEquilibriumStamp;
}): number | undefined {
  const target = lot.aerationEquilibriumTargetPct;
  if (
    typeof target !== 'number' ||
    !Number.isFinite(target) ||
    target < 0 ||
    target > 100
  ) {
    return undefined;
  }
  const stamp = lot.aerationEquilibriumStamp;
  if (stamp === undefined || stamp.cropId !== lot.productId) {
    return undefined;
  }
  if (
    typeof stamp.moisturePct === 'number' &&
    typeof lot.moisturePct === 'number' &&
    Math.abs(lot.moisturePct - stamp.moisturePct) >
      AERATION_EQUILIBRIUM_MOISTURE_DRIFT_PCT
  ) {
    return undefined;
  }
  if (
    typeof stamp.grainTemperatureC === 'number' &&
    typeof lot.grainTemperatureC === 'number' &&
    Math.abs(lot.grainTemperatureC - stamp.grainTemperatureC) >
      AERATION_EQUILIBRIUM_TEMPERATURE_DRIFT_C
  ) {
    return undefined;
  }
  return target;
}

/**
 * Retires aeration equilibria that are no longer trustworthy: past the day
 * window, or invalidated by a crop, moisture or temperature change. Runs on
 * the Night pass so every read site sees one bounded stamp without carrying a
 * clock. Returns the same array when nothing changed.
 */
export function expireAerationEquilibria(state: FarmState): FarmState {
  const today = absoluteRunDay(state.clock.yearIndex, state.clock.day);
  let changed = false;
  const inventory = state.inventory.map((lot) => {
    const stamped = lot as LotWithAeration;
    if (
      stamped.aerationEquilibriumTargetPct === undefined &&
      stamped.aerationEquilibriumStamp === undefined
    ) {
      return lot;
    }
    const stampedDay =
      stamped.lastAeratedYearIndex === undefined ||
      stamped.lastAeratedDay === undefined
        ? undefined
        : absoluteRunDay(stamped.lastAeratedYearIndex, stamped.lastAeratedDay);
    const fresh =
      stampedDay !== undefined &&
      today - stampedDay <= AERATION_EQUILIBRIUM_VALID_DAYS;
    if (fresh && validAerationEquilibriumPct(stamped) !== undefined) {
      return lot;
    }
    changed = true;
    return withoutAerationEquilibrium(lot);
  });
  return changed ? { ...state, inventory } : state;
}

// @lat: [[crop-operations#Crop operations#Hauling and storage#Storage logistics and market settlement]]
// @lat: [[machinery-labor#Machinery, labor, and stores#Fuel and logistics]]
/**
 * Persists the aeration equilibrium target on the lot after a fan run.
 *
 * Purpose: the equilibrium only caps risk when the lot actually approached
 * it, so a fan run that barely moved the grain clears the old target instead
 * of keeping a stale cap. The air actually used is recorded beside the target
 * (the bin's own sensor readings stay untouched). Owner:
 * engine/storage-logistics.ts. Sync: `validAerationEquilibriumPct` is the read
 * authority and `expireAerationEquilibria` the Night expiry.
 */
export function withAerationMetadata(
  state: FarmState,
  lotId: string,
  air: StorageAir,
  equilibriumMoisturePct: number,
): FarmState {
  const equilibrium =
    Number.isFinite(equilibriumMoisturePct) &&
    equilibriumMoisturePct >= 0 &&
    equilibriumMoisturePct <= 100
      ? equilibriumMoisturePct
      : undefined;
  return {
    ...state,
    inventory: state.inventory.map((lot) => {
      if (lot.id !== lotId) return lot;
      const moisturePct =
        typeof lot.moisturePct === 'number' && Number.isFinite(lot.moisturePct)
          ? lot.moisturePct
          : undefined;
      if (
        equilibrium === undefined ||
        (moisturePct !== undefined &&
          Math.abs(moisturePct - equilibrium) >
            AERATION_EQUILIBRIUM_APPROACH_PCT)
      ) {
        return withoutAerationEquilibrium(lot);
      }
      return {
        ...lot,
        lastAeratedDay: state.clock.day,
        lastAeratedYearIndex: state.clock.yearIndex,
        aerationEquilibriumTargetPct: equilibrium,
        aerationEquilibriumStamp: {
          cropId: lot.productId,
          ...(moisturePct === undefined ? {} : { moisturePct }),
          ...(typeof lot.grainTemperatureC === 'number'
            ? { grainTemperatureC: lot.grainTemperatureC }
            : {}),
          airTemperatureC: air.airTemperatureC,
          relativeHumidityPct: air.relativeHumidityPct,
        },
      };
    }),
  };
}

/** Resolved ambient air for a storage read or fan run. */
export interface StorageAir {
  readonly airTemperatureC: number;
  readonly relativeHumidityPct: number;
  readonly source: 'caller' | 'weather' | 'default';
  readonly ignoredArgs: readonly string[];
}

export const STORAGE_AIR_OVERRIDE_KEYS = [
  'airTemperatureC',
  'relativeHumidityPct',
  'grainTemperatureC',
  'temperatureC',
  'humidityPct',
  'tMinC',
  'tMaxC',
] as const;

/** Published weight conversions for root-capacity structures. */
const CWT_PER_TONNE = 22.046226;
const CWT_PER_SHORT_TON = 20;

/** True when a lot/structure unit is a root-crop weight unit. */
export function isRootWeightUnit(unit: string): boolean {
  return unit === 'cwt' || unit === 't' || unit === 'short_ton';
}

/** Converts a root weight quantity to hundredweight for capacity checks.
 * Tonne lots are rounded once at this boundary so occupancy and capacity stay
 * whole hundredweight; repeated adds/subtracts cannot drift on 22.046226. */
export function rootQuantityCwt(quantity: number, unit: string): number {
  if (unit === 't') return Math.round(quantity * CWT_PER_TONNE);
  if (unit === 'short_ton') return quantity * CWT_PER_SHORT_TON;
  return quantity;
}

/** Converts hundredweight back into the structure's own capacity unit. */
export function rootQuantityFromCwt(cwt: number, unit: string): number {
  if (unit === 't') return cwt / CWT_PER_TONNE;
  if (unit === 'short_ton') return cwt / CWT_PER_SHORT_TON;
  return cwt;
}

/**
 * Provisional 60 lb/bu equivalence used only to price weight-denominated root
 * stores against the calibrated per-bushel bin capital band. Purpose: give both
 * root-store creation paths one state/catalog-derived price instead of a caller
 * number. Owner: engine/storage-logistics; Sync: mirrors the calibrated bin
 * capital band in calibrated-livestock.ts, never a per-agent quote.
 */
const ROOT_STORE_LB_PER_BU_EQUIVALENT = 60;

/** Converts root hundredweight into the published bushel-equivalent basis. */
export function rootCwtToBuEquivalent(cwt: number): number {
  return (cwt * 100) / ROOT_STORE_LB_PER_BU_EQUIVALENT;
}

/** Owner hours charged once for installing a ventilated root store. */
export const ROOT_STORE_BUILD_OWNER_HOURS = 4;

/** Catalog/calibration-derived capital quote for a root store of this capacity. */
export function rootStoreBuildQuoteCents(
  capacity: number,
  capacityUnit: string,
): number {
  if (!Number.isFinite(capacity) || capacity <= 0) {
    throw new RangeError('root store capacity must be finite and positive');
  }
  const band = CALIBRATED_MACHINERY.binCapitalCostCentsPerBu;
  const perBu = (band.min + band.max) / 2;
  const quote = Math.round(
    rootCwtToBuEquivalent(rootQuantityCwt(capacity, capacityUnit)) * perBu,
  );
  if (!Number.isSafeInteger(quote) || quote <= 0) {
    throw new RangeError(
      'root store build quote exceeds the safe integer range',
    );
  }
  return quote;
}

/** First free root-structure id across both historical prefixes. */
export function nextRootStructureId(
  structures: readonly { readonly id: string }[],
): string {
  let sequence = 1;
  while (
    structures.some(
      (structure) =>
        structure.id === `ROOT-STORAGE-${sequence}` ||
        structure.id === `ROOT-STORE-${sequence}`,
    )
  ) {
    sequence += 1;
  }
  return `ROOT-STORAGE-${sequence}`;
}

/**
 * Bounded decay multiplier for a storm-damaged or failed root cellar.
 * Purpose: a low-condition structure spoils roots faster than a sound one in
 * the single authoritative Night decay path. Owner: engine/storage-logistics;
 * Sync: reads StructureState.condition (0..100) and is bounded to 2x.
 */
export function rootStructureConditionFactor(condition: number): number {
  if (!Number.isFinite(condition)) return 1;
  return 1 + Math.max(0, Math.min(100, 100 - condition)) / 100;
}

/**
 * Posts the funded root-store capital once and returns the reconciled state.
 * Purpose: both the build tool and the auto-create path settle through one
 * ledger/balance seam so no root cellar is minted at a zero cash basis.
 * Owner: engine/storage-logistics; Sync: uses the calibrated quote above and
 * the shared `structures`/`cash` ledger accounts.
 */
export function fundRootStore(
  state: FarmState,
  structure: StructureState,
  costCents: number,
): FarmState {
  const ledger = postLedgerEntry(
    state.ledger,
    state.clock,
    `Root storage ${structure.id}`,
    [
      { accountId: 'structures', direction: 'debit', amountCents: costCents },
      { accountId: 'cash', direction: 'credit', amountCents: costCents },
    ],
  );
  return {
    ...state,
    ledger,
    finance: {
      ...state.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
  };
}

/**
 * Occupied hundredweight in one structure, excluding an in-flight lot.
 * Purpose: only root weight units (cwt/t/short_ton) occupy a root store; a
 * grain lot mis-assigned to the same structure id must not be counted as
 * hundredweight and falsely fill it. Owner: engine/storage-logistics.
 */
export function rootOccupancyCwt(
  inventory: readonly {
    readonly id: string;
    readonly quantity: number;
    readonly unit: string;
    readonly storageStructureId?: string;
  }[],
  structureId: string,
  excludeLotId: string,
): number {
  return inventory
    .filter(
      (lot) =>
        lot.id !== excludeLotId &&
        lot.storageStructureId === structureId &&
        isRootWeightUnit(lot.unit),
    )
    .reduce((sum, lot) => sum + rootQuantityCwt(lot.quantity, lot.unit), 0);
}

/**
 * Resolves storage air only from the seeded daily weather, with a documented
 * neutral fallback. Caller temperature/humidity overrides are ignored so a
 * what-if argument cannot mask heating or wet-storage risk.
 */
export function storageAirForDay(
  overrides: {
    readonly airTemperatureC?: unknown;
    readonly relativeHumidityPct?: unknown;
    readonly [key: string]: unknown;
  } = {},
  weather?: {
    readonly tMinC: number;
    readonly tMaxC: number;
    readonly relativeHumidityPct: number;
  },
  phase?: 'morning' | 'afternoon' | 'evening' | 'night',
): StorageAir {
  const weatherTemp =
    weather !== undefined &&
    Number.isFinite(weather.tMinC) &&
    Number.isFinite(weather.tMaxC)
      ? phase === undefined
        ? (weather.tMinC + weather.tMaxC) / 2
        : airTemperatureForPhase(weather, phase)
      : undefined;
  const weatherRh =
    weather !== undefined && Number.isFinite(weather.relativeHumidityPct)
      ? weather.relativeHumidityPct
      : undefined;
  const ignoredArgs = STORAGE_AIR_OVERRIDE_KEYS.filter(
    (key) => (overrides as Record<string, unknown>)[key] !== undefined,
  );
  const humidity = resolveAerationHumidity({
    ...(weatherRh === undefined
      ? {}
      : { weatherRelativeHumidityPct: weatherRh }),
  });
  return {
    airTemperatureC: weatherTemp ?? 20,
    // Only seeded weather may supply humidity; caller keys are never passed.
    // The resolver is the one humidity authority, including its neutral value.
    relativeHumidityPct: humidity.relativeHumidityPct,
    source:
      weatherTemp !== undefined && weatherRh !== undefined
        ? 'weather'
        : 'default',
    ignoredArgs,
  };
}

export function selectStorageLotsForAir(
  inventory: readonly InventoryLotState[],
  requestedLotIds: readonly string[],
): readonly InventoryLotState[] {
  const wanted = new Set(
    requestedLotIds.filter(
      (id): id is string => typeof id === 'string' && id.length > 0,
    ),
  );
  return wanted.size === 0
    ? inventory
    : inventory.filter((lot) => wanted.has(lot.id));
}

/**
 * T4 bin-prep economics (provisional — mirrors drying.ts; extension-service
 * magnitudes pending calibration). Fresh prep = swept/aerated within
 * BIN_PREP_FRESH_DAYS; baited cuts vermin pressure further; anything else
 * (absent, partial, stale, future-dated) prices as unprepped.
 */
export const BIN_PREP_FRESH_DAYS = 180;
/** Shared bin prep multiplier prepped constant used across storage logistics calculations. */
export const BIN_PREP_MULTIPLIER_PREPPED = 0.6;
/** Shared bin prep multiplier baited constant used across storage logistics calculations. */
export const BIN_PREP_MULTIPLIER_BAITED = 0.45;
/** Shared bin prep multiplier unprepped constant used across storage logistics calculations. */
export const BIN_PREP_MULTIPLIER_UNPREPPED = 1.0;
/** Provisional ritual price: sweep + bait + aeration check. */
export const BIN_PREP_COST_CENTS = 2_500;
/** Owner hours consumed by one paid bin-prep ritual. */
export const BIN_PREP_OWNER_HOURS = 2;

/** Published cost to cover one outdoor grain pile with a tarp. */
export const STAGE_COVER_COST_CENTS = 1_500;
/** Owner hours consumed to cover or uncover one outdoor grain pile. */
export const STAGE_COVER_OWNER_HOURS = 1;
/** Published cost to bait/control vermin around one outdoor grain pile. */
export const STAGE_VERMIN_CONTROL_COST_CENTS = 900;
/** Owner hours consumed by one pile vermin-control pass. */
export const STAGE_VERMIN_CONTROL_OWNER_HOURS = 0.5;
/** Per-bushel handling cost when moving harvested grain into a bin. */
export const GRAIN_STORE_HANDLING_CENTS_PER_BU = 1;
/** Minimum handling charge for one grain binning operation. */
export const GRAIN_STORE_MIN_COST_CENTS = 500;
/** Owner hours consumed to move one grain lot into a bin. */
export const GRAIN_STORE_OWNER_HOURS = 0.5;
/** Wet-holding hours credited per dry phase for grain staged in the open air. */
export const OPEN_AIR_WET_HOLDING_DRYDOWN_HOURS_PER_PHASE = 1;

/** Price one root-store loading operation from the lot's hundredweight. */
export const ROOT_STORE_HANDLING_CENTS_PER_CWT = 1;
export const ROOT_STORE_MIN_COST_CENTS = 500;
export const ROOT_STORE_LOAD_OWNER_HOURS = 0.5;

/** Prices the labour and handling charge for moving one root lot into store. */
export function rootStorageHandlingCostCents(cwt: number): number {
  if (!Number.isFinite(cwt) || cwt <= 0) {
    return ROOT_STORE_MIN_COST_CENTS;
  }
  return Math.max(
    ROOT_STORE_MIN_COST_CENTS,
    Math.round(cwt * ROOT_STORE_HANDLING_CENTS_PER_CWT),
  );
}

/** Prices one grain binning operation from the lot's bushel quantity. */
export function grainStorageHandlingCostCents(bushels: number): number {
  if (!Number.isFinite(bushels) || bushels <= 0) {
    return GRAIN_STORE_MIN_COST_CENTS;
  }
  return Math.max(
    GRAIN_STORE_MIN_COST_CENTS,
    Math.round(bushels * GRAIN_STORE_HANDLING_CENTS_PER_BU),
  );
}
/** A bin holding more than ~2% of capacity (min 1 bu) is not empty-ish. */
export const BIN_PREP_EMPTY_FRACTION = 0.02;

/** Ceiling on a structure's pest population index. */
export const MAX_STORAGE_PEST_POPULATION = 100;

/** Bounded nightly pest growth in an occupied, unbaited structure. */
export const STORAGE_PEST_NIGHT_GROWTH = 2;

/** Extra nightly pest growth for warm/moist grain (estimate/low). */
export const STORAGE_PEST_WET_GROWTH_BONUS = 2;

/** Population at which pests spread to every co-stored lot. */
export const STORAGE_PEST_SPREAD_THRESHOLD = 40;

// @lat: [[compliance-trade#Compliance and trade integrity#Food safety]]
/** Integer-cent price of a paid bait/clean recovery visit. */
export const STORAGE_PEST_BAIT_COST_CENTS = 4_000;

/** Nights a paid bait keeps a structure pest-free. */
export const STORAGE_PEST_BAIT_FRESH_DAYS = 90;

export const STORAGE_PEST_NOTICE_CODE = 'STORAGE_PEST_SPREAD';
export const STORAGE_PEST_REFUSAL_CODE = 'PEST_CONTAMINATED_LOT';
export const STORAGE_PEST_ENABLING_TOOL = 'manage_storage';

/** Reads a bounded integer pest population, defaulting to zero. */
export function pestPopulationFor(
  structure: Pick<StructureState, 'pestPopulation'> | undefined,
): number {
  const value = structure?.pestPopulation;
  if (!Number.isFinite(value)) return 0;
  return Math.round(
    Math.max(0, Math.min(MAX_STORAGE_PEST_POPULATION, value as number)),
  );
}

/** True when a paid bait is still inside its freshness window. */
function pestBaitFresh(
  structure: StructureState,
  clock: Pick<SimClock, 'yearIndex' | 'day'>,
): boolean {
  const year = structure.lastPestBaitYearIndex;
  const day = structure.lastPestBaitDay;
  if (
    !Number.isSafeInteger(year) ||
    !Number.isSafeInteger(day) ||
    !Number.isSafeInteger(clock.yearIndex) ||
    !Number.isSafeInteger(clock.day)
  ) {
    return false;
  }
  const elapsed =
    (clock.yearIndex as number) * 365 +
    clock.day -
    ((year as number) * 365 + (day as number));
  return elapsed >= 0 && elapsed <= STORAGE_PEST_BAIT_FRESH_DAYS;
}

/**
 * Bounded one-night pest growth for an occupied structure.
 * Purpose: a baited or empty bin does not breed pests; warm/moist grain does.
 * Owner: storage-logistics; Sync: all inputs are state-derived and the result
 * is clamped to the remaining room below `MAX_STORAGE_PEST_POPULATION`.
 */
export function storagePestNightGrowth(
  population: number,
  baited: boolean,
  lots: readonly Pick<InventoryLotState, 'moisturePct'>[],
): number {
  if (baited || lots.length === 0) return 0;
  const wet = lots.some(
    (lot) => typeof lot.moisturePct === 'number' && lot.moisturePct > 14,
  );
  const room =
    MAX_STORAGE_PEST_POPULATION -
    pestPopulationFor({ pestPopulation: population });
  return Math.max(
    0,
    Math.min(
      room,
      STORAGE_PEST_NIGHT_GROWTH + (wet ? STORAGE_PEST_WET_GROWTH_BONUS : 0),
    ),
  );
}

/**
 * Night spread of pest infestation across co-stored lots: a bounded structure-level
 * population that contaminates lots past the spread threshold; fresh bait clears it.
 */
export function advanceStoragePestsNight(
  state: FarmState,
  clock: SimClock,
): FarmState {
  if (clock.phase !== 'night') return state;
  let structures: readonly StructureState[] = state.structures;
  let inventory = state.inventory;
  let notices = state.notices;
  for (const structure of state.structures) {
    if (structure.capacityUnit === 'L') continue;
    const lots = inventory.filter(
      (lot) => lot.storageStructureId === structure.id && lot.quantity > 0,
    );
    if (lots.length === 0) continue;
    const before = pestPopulationFor(structure);
    const growth = storagePestNightGrowth(
      before,
      pestBaitFresh(structure, clock),
      lots,
    );
    const population = Math.max(
      0,
      Math.min(MAX_STORAGE_PEST_POPULATION, before + growth),
    );
    structures = structures.map((candidate) =>
      candidate.id === structure.id
        ? { ...candidate, pestPopulation: population }
        : candidate,
    );
    if (population < STORAGE_PEST_SPREAD_THRESHOLD) continue;
    inventory = inventory.map((lot) =>
      lot.storageStructureId === structure.id &&
      lot.quantity > 0 &&
      lot.pestContaminated !== true
        ? {
            ...lot,
            pestContaminated: true,
            pestExposureYearIndex: clock.yearIndex,
            pestExposureDay: clock.day,
          }
        : lot,
    );
    const id = `NOTICE-${STORAGE_PEST_NOTICE_CODE}-${clock.yearIndex}-${clock.day}-${structure.id}`;
    if (!notices.some((notice) => notice.id === id)) {
      notices = [
        ...notices,
        {
          id,
          day: clock.day,
          yearIndex: clock.yearIndex,
          phase: clock.phase,
          code: STORAGE_PEST_NOTICE_CODE,
          enablingTool: STORAGE_PEST_ENABLING_TOOL,
          message:
            `Pest population ${population} in ${structure.id} contaminated ${lots.length} co-stored lot(s); ` +
            `use ${STORAGE_PEST_ENABLING_TOOL} for a paid bait/clean before sale`,
        },
      ];
    }
  }
  if (
    structures === state.structures &&
    inventory === state.inventory &&
    notices === state.notices
  ) {
    return state;
  }
  return { ...state, structures, inventory, notices };
}

/**
 * Paid bait/clean recovery for one infested structure: one integer-cent posting,
 * zero pest population, fresh bait and cleared lot stamps. No cash, no reset.
 */
export function baitStoragePests(
  state: FarmState,
  structureId: string,
  clock: SimClock,
): {
  readonly state: FarmState;
  readonly baited: boolean;
  readonly costCents: number;
} {
  const structure = state.structures.find(
    (candidate) => candidate.id === structureId,
  );
  if (
    structure === undefined ||
    structure.capacityUnit === 'L' ||
    state.finance.cashCents < STORAGE_PEST_BAIT_COST_CENTS
  ) {
    return { state, baited: false, costCents: 0 };
  }
  const contaminated = state.inventory.some(
    (lot) =>
      lot.storageStructureId === structureId && lot.pestContaminated === true,
  );
  if (
    pestPopulationFor(structure) === 0 &&
    pestBaitFresh(structure, clock) &&
    !contaminated
  ) {
    return { state, baited: false, costCents: 0 };
  }
  const ledger = postLedgerEntry(
    state.ledger,
    clock,
    `Storage pest bait ${structureId}`,
    [
      {
        accountId: 'storage',
        direction: 'debit',
        amountCents: STORAGE_PEST_BAIT_COST_CENTS,
      },
      {
        accountId: 'cash',
        direction: 'credit',
        amountCents: STORAGE_PEST_BAIT_COST_CENTS,
      },
    ],
  );
  const structures: readonly StructureState[] = state.structures.map(
    (candidate) =>
      candidate.id === structureId
        ? {
            ...candidate,
            pestPopulation: 0,
            lastPestBaitYearIndex: clock.yearIndex,
            lastPestBaitDay: clock.day,
          }
        : candidate,
  );
  return {
    state: {
      ...state,
      ledger,
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
      structures,
      inventory: state.inventory.map((lot) =>
        lot.storageStructureId === structureId && lot.pestContaminated === true
          ? { ...lot, pestContaminated: false }
          : lot,
      ),
    },
    baited: true,
    costCents: STORAGE_PEST_BAIT_COST_CENTS,
  };
}

export function storagePestExposure(state: FarmState): readonly string[] {
  return state.inventory
    .filter((lot) => lot.pestContaminated === true)
    .map((lot) => lot.id);
}

/** Buyer gate result for a lot offered for sale or haul. */
export type StoragePestBuyerGate =
  | { readonly ok: true }
  | {
      readonly ok: false;
      readonly code: typeof STORAGE_PEST_REFUSAL_CODE;
      readonly data: {
        readonly lotId: string;
        readonly structureId?: string;
        readonly enablingTool: typeof STORAGE_PEST_ENABLING_TOOL;
      };
    };

/**
 * Buyer refusal for a pest-contaminated lot.
 * Purpose: a contaminated lot cannot be silently graded or settled at a
 * premium; the refusal names the one paid recovery. Owner: storage-logistics.
 */
export function storagePestBuyerGate(
  state: FarmState,
  lotId: string,
): StoragePestBuyerGate {
  const lot = state.inventory.find((candidate) => candidate.id === lotId);
  if (lot === undefined || lot.pestContaminated !== true) return { ok: true };
  return {
    ok: false,
    code: STORAGE_PEST_REFUSAL_CODE,
    data: {
      lotId,
      ...(lot.storageStructureId === undefined
        ? {}
        : { structureId: lot.storageStructureId }),
      enablingTool: STORAGE_PEST_ENABLING_TOOL,
    },
  };
}

/** Rejects T4 spoilage multiplier inputs (bounded, presence-safe). */
function assertPrepMultiplier(value: number, label: string): void {
  if (!Number.isFinite(value) || value < 0 || value > 3) {
    throw new RangeError(`${label} must be between 0 and 3`);
  }
}

export function binPrepStampMatchesYear(
  structure:
    | Pick<StructureState, 'lastBinPrepYearIndex' | 'lastBinPrepDay'>
    | undefined,
  clock: Pick<SimClock, 'yearIndex' | 'day'> | undefined,
): boolean {
  if (structure === undefined || clock === undefined) return false;
  const { lastBinPrepYearIndex, lastBinPrepDay } = structure;
  if (
    lastBinPrepYearIndex === undefined ||
    lastBinPrepDay === undefined ||
    !Number.isSafeInteger(lastBinPrepYearIndex) ||
    !Number.isSafeInteger(lastBinPrepDay) ||
    !Number.isSafeInteger(clock.yearIndex) ||
    !Number.isSafeInteger(clock.day)
  ) {
    return false;
  }
  const elapsed =
    clock.yearIndex * 365 +
    clock.day -
    (lastBinPrepYearIndex * 365 + lastBinPrepDay);
  return (
    Number.isFinite(elapsed) && elapsed >= 0 && elapsed <= BIN_PREP_FRESH_DAYS
  );
}

/**
 * Resolves the Night-shrink/spoilage multiplier for one bin. Presence-agnostic:
 * any absent, partial, stale (>180 d) or future-dated prep record returns 1.0;
 * freshness is measured on absolute run days so a stamp carries across the
 * year boundary until the 180-day window expires.
 */
export function binPrepSpoilageMultiplier(
  structure:
    | (Pick<
        StructureState,
        'lastBinPrepYearIndex' | 'lastBinPrepDay' | 'binBaited'
      > & { readonly capacity?: number })
    | undefined,
  clock: Pick<SimClock, 'yearIndex' | 'day'> | undefined,
  storedQuantity?: number,
): number {
  if (structure === undefined || clock === undefined) {
    return BIN_PREP_MULTIPLIER_UNPREPPED;
  }
  const capacity = structure.capacity;
  if (
    typeof storedQuantity === 'number' &&
    Number.isFinite(storedQuantity) &&
    typeof capacity === 'number' &&
    Number.isFinite(capacity) &&
    capacity > 0 &&
    storedQuantity <= Math.max(1, capacity * BIN_PREP_EMPTY_FRACTION)
  ) {
    return BIN_PREP_MULTIPLIER_UNPREPPED;
  }
  if (!binPrepStampMatchesYear(structure, clock)) {
    return BIN_PREP_MULTIPLIER_UNPREPPED;
  }
  return structure.binBaited === true
    ? BIN_PREP_MULTIPLIER_BAITED
    : BIN_PREP_MULTIPLIER_PREPPED;
}

/**
 * Days of bin-prep freshness left at the supplied clock. Purpose: publish the
 * same freshness window the Night multiplier reads so an agent can see prep
 * expiring before committing wet grain; owner: storage-logistics; sync: shares
 * `BIN_PREP_FRESH_DAYS` and the absolute year/day arithmetic with
 * `binPrepSpoilageMultiplier`; stale, future or absent records read 0.
 */
export function binPrepFreshDaysRemaining(
  structure:
    | Pick<StructureState, 'lastBinPrepYearIndex' | 'lastBinPrepDay'>
    | undefined,
  clock: Pick<SimClock, 'yearIndex' | 'day'> | undefined,
): number {
  if (structure === undefined || clock === undefined) return 0;
  const { lastBinPrepYearIndex, lastBinPrepDay } = structure;
  if (
    lastBinPrepYearIndex === undefined ||
    lastBinPrepDay === undefined ||
    !Number.isSafeInteger(lastBinPrepYearIndex) ||
    !Number.isSafeInteger(lastBinPrepDay) ||
    !Number.isSafeInteger(clock.yearIndex) ||
    !Number.isSafeInteger(clock.day)
  ) {
    return 0;
  }
  const elapsed =
    clock.yearIndex * 365 +
    clock.day -
    (lastBinPrepYearIndex * 365 + lastBinPrepDay);
  if (
    !Number.isFinite(elapsed) ||
    elapsed < 0 ||
    elapsed > BIN_PREP_FRESH_DAYS
  ) {
    return 0;
  }
  return BIN_PREP_FRESH_DAYS - elapsed;
}

/** Calculates the number of truckloads needed for the supplied quantity. */
export function truckLoads(quantity: number, truckCapacity: number): number {
  if (truckCapacity <= 0)
    throw new RangeError('truck capacity must be positive');
  return Math.ceil(quantity / truckCapacity);
}

/** Estimates waiting time from the elevator queue and service rate. */
export function elevatorQueueWaitMinutes(
  queueDepth: number,
  throughputBuPerHour: number,
): number {
  if (throughputBuPerHour <= 0) return 0;
  return Math.round((queueDepth / throughputBuPerHour) * 60);
}

/** Returns the unused capacity available in the selected structure. */
export function storageCapacityAvailable(
  used: number,
  capacity: number,
): number {
  return Math.max(0, capacity - used);
}

/** Totals the quantity currently held in one storage structure. */
export function storedQuantityInStructure(
  inventory: readonly InventoryLotState[],
  structureId: string,
): number {
  return inventory.reduce(
    (total, lot) =>
      lot.storageStructureId === structureId ? total + lot.quantity : total,
    0,
  );
}

/** Totals stored quantities grouped by measurement unit. */
export function storedQuantityByUnit(
  inventory: readonly InventoryLotState[],
  unit: string,
): number {
  return inventory.reduce(
    (total, lot) =>
      lot.storageStructureId !== undefined && lot.unit === unit
        ? total + lot.quantity
        : total,
    0,
  );
}

/**
 * Advances wet-grain holding time and reports any lot that crossed its limit.
 * The tick helper only ages the clock; the physical spoilage debit is produced
 * by `grainNightShrinkLoss` (drying.ts) in the same Night tick (`market-system.ts`).
 */
export function advanceWetHoldingClocks(
  inventory: readonly InventoryLotState[],
  elapsedHours: number,
  options: {
    readonly stagedOutdoor?: (lot: InventoryLotState) => boolean;
    readonly precipMm?: number;
  } = {},
): {
  readonly inventory: readonly InventoryLotState[];
  readonly limitsReached: readonly {
    readonly lotId: string;
    readonly limitHours: number;
  }[];
} {
  if (!Number.isFinite(elapsedHours) || elapsedHours < 0) {
    throw new RangeError(
      'storage elapsed hours must be finite and non-negative',
    );
  }

  const limitsReached: { lotId: string; limitHours: number }[] = [];
  let changed = false;
  const dryOpenAir = !(
    Number.isFinite(options.precipMm) && (options.precipMm ?? 0) > 0
  );
  const nextInventory = inventory.map((lot) => {
    if (
      lot.quantity <= 0 ||
      lot.wetHoldingHours === undefined ||
      lot.wetHoldingLimitHours === undefined
    ) {
      return lot;
    }

    const stagedOutdoor = options.stagedOutdoor?.(lot) ?? false;
    const drydownCredit =
      stagedOutdoor && dryOpenAir
        ? Math.min(elapsedHours, OPEN_AIR_WET_HOLDING_DRYDOWN_HOURS_PER_PHASE)
        : 0;
    const wetHoldingHours = Math.max(
      0,
      lot.wetHoldingHours + elapsedHours - drydownCredit,
    );
    if (!Number.isFinite(wetHoldingHours)) {
      throw new RangeError(
        `wet holding time exceeds finite range for ${lot.id}`,
      );
    }
    if (
      lot.wetHoldingHours < lot.wetHoldingLimitHours &&
      wetHoldingHours >= lot.wetHoldingLimitHours
    ) {
      limitsReached.push({
        lotId: lot.id,
        limitHours: lot.wetHoldingLimitHours,
      });
    }
    changed = true;
    return { ...lot, wetHoldingHours };
  });

  return {
    inventory: changed ? nextInventory : inventory,
    limitsReached,
  };
}

/**
 * Returns the number of truckloads needed to haul a quantity.
 *
 * @deprecated Use {@link truckLoadsForBushels} from elevator.ts instead; it is
 * the wired equivalent. This alias is retained for compatibility and will not
 * gain new behaviour.
 */
export function haulLoads(quantity: number, truckCapacity: number): number {
  if (!Number.isFinite(quantity) || quantity < 0) {
    throw new RangeError('haul quantity must be finite and non-negative');
  }
  if (!Number.isFinite(truckCapacity) || truckCapacity <= 0) {
    throw new RangeError('truck capacity must be finite and positive');
  }
  return Math.ceil(quantity / truckCapacity);
}

// @lat: [[crop-operations#Crop operations#Value-added processing]]
/**
 * Decrements an inventory lot by a settled quantity, pro-rating its value.
 *
 * Settlement paths must consume what they sell: uncapped caller quantities
 * mint cash from nothing. Throws on unknown lots and over-draws; callers cap
 * first and map the throw to a coded envelope at the tool boundary.
 */
export function consumeInventoryQuantity(
  inventory: readonly InventoryLotState[],
  lotId: string,
  quantity: number,
  options: { readonly allowFractional?: boolean } = {},
): readonly InventoryLotState[] {
  const lot = inventory.find((candidate) => candidate.id === lotId);
  if (lot === undefined) {
    throw new RangeError(`inventory lot does not exist: ${lotId}`);
  }
  if (!Number.isFinite(quantity) || quantity <= 0) {
    throw new RangeError('settlement quantity must be finite and positive');
  }
  if (
    options.allowFractional !== true &&
    !lot.productId.startsWith('processed_')
  ) {
    assertNonNegativeInteger(quantity, 'settlement quantity');
  }
  if (quantity - lot.quantity > 1e-9) {
    throw new RangeError(
      `settlement quantity ${quantity} exceeds lot ${lotId} quantity ${lot.quantity}`,
    );
  }
  const take = Math.min(quantity, lot.quantity);
  if (take >= lot.quantity) {
    return inventory.filter((candidate) => candidate.id !== lotId);
  }
  const reduction = Math.round((lot.valueCents * take) / lot.quantity);
  const weanedPremiumReduction =
    Number.isSafeInteger(lot.weanedPremiumCents) &&
    (lot.weanedPremiumCents ?? 0) > 0
      ? Math.round(((lot.weanedPremiumCents ?? 0) * take) / lot.quantity)
      : undefined;
  const dryingFeePaidValue = (lot as { dryingFeePaidCents?: unknown })
    .dryingFeePaidCents;
  // A prepaid `dry_batch` charge is a lot-carried credit that a sale claims at
  // settlement; consuming part of the lot must consume the matching share of
  // that credit so a second partial sale cannot claim the same prepayment
  // again. Owner: storage-logistics; Sync: lots without a stamp stay clean.
  const dryingFeeReduction =
    typeof dryingFeePaidValue === 'number' &&
    Number.isFinite(dryingFeePaidValue) &&
    dryingFeePaidValue > 0
      ? Math.round((dryingFeePaidValue * take) / lot.quantity)
      : 0;
  return inventory.map((candidate) => {
    if (candidate.id !== lotId) return candidate;
    const next: InventoryLotState & { dryingFeePaidCents?: number } = {
      ...candidate,
      quantity: candidate.quantity - take,
      valueCents: Math.max(0, candidate.valueCents - reduction),
      ...(weanedPremiumReduction === undefined
        ? {}
        : {
            weanedPremiumCents: Math.max(
              0,
              (candidate.weanedPremiumCents ?? 0) - weanedPremiumReduction,
            ),
          }),
    };
    if (dryingFeeReduction > 0) {
      const remaining = Math.max(
        0,
        Math.round(dryingFeePaidValue as number) - dryingFeeReduction,
      );
      if (remaining > 0) {
        next.dryingFeePaidCents = remaining;
      } else {
        delete next.dryingFeePaidCents;
      }
    }
    return next;
  });
}

/** Transfers a grain lot to another structure when capacity allows. */
export function transferGrainLot(
  inventory: readonly InventoryLotState[],
  lotId: string,
  toStructureId: string,
  capacity: number,
): readonly InventoryLotState[] {
  const lot = inventory.find((candidate) => candidate.id === lotId);
  if (lot === undefined) {
    throw new RangeError(`inventory lot does not exist: ${lotId}`);
  }
  if (lot.storageStructureId === toStructureId) {
    return inventory;
  }
  const occupied = inventory.reduce(
    (total, candidate) =>
      candidate.storageStructureId === toStructureId && candidate.id !== lotId
        ? total + candidate.quantity
        : total,
    0,
  );
  if (occupied + lot.quantity > capacity) {
    throw new RangeError('destination structure lacks capacity');
  }
  const moved = inventory.map((candidate) =>
    candidate.id === lotId
      ? { ...candidate, storageStructureId: toStructureId }
      : candidate,
  );
  // Membership changed in both bins: drop stale co-storage stamps now so an
  // isolated wet lot stops uplifting its former mates before the next Night.
  return clearCoStorageStamps(moved, [lot.storageStructureId, toStructureId]);
}

/**
 * Drops stale co-storage risk stamps for every lot in the affected structures.
 * Purpose: any bin membership change (bushel or unit-converted move)
 * invalidates the mates' risk indexes; clearing them here keeps one rule for
 * every mover instead of each path re-implementing the filter.
 */
export function clearCoStorageStamps(
  inventory: readonly InventoryLotState[],
  structureIds: Iterable<string | undefined>,
): readonly InventoryLotState[] {
  const affected = new Set(
    [...structureIds].filter((id): id is string => id !== undefined),
  );
  if (affected.size === 0) return inventory;
  return inventory.map((candidate) => {
    if (
      candidate.storageStructureId === undefined ||
      !affected.has(candidate.storageStructureId) ||
      candidate.coStoredMateRiskIndexes === undefined
    ) {
      return candidate;
    }
    const { coStoredMateRiskIndexes: _stale, ...uncoupled } = candidate;
    return uncoupled;
  });
}

/** Returns the quantity that exceeds the selected storage capacity. */
export function storageOverflowBu(quantity: number, capacity: number): number {
  if (!Number.isFinite(quantity) || quantity < 0) {
    throw new RangeError('storage quantity must be finite and non-negative');
  }
  if (!Number.isFinite(capacity) || capacity < 0) {
    throw new RangeError('storage capacity must be finite and non-negative');
  }
  return Math.max(0, quantity - capacity);
}

/** Estimates grain lost to calibrated storage decay over time. */
export function grainQualityDecayBu(
  quantity: number,
  days: number,
  ratePerDay: number,
  prepMultiplier: number = 1,
): number {
  if (!Number.isFinite(quantity) || quantity < 0) {
    throw new RangeError('grain quantity must be finite and non-negative');
  }
  if (!Number.isFinite(days) || days < 0) {
    throw new RangeError('storage days must be finite and non-negative');
  }
  if (!Number.isFinite(ratePerDay) || ratePerDay < 0 || ratePerDay > 1) {
    throw new RangeError('storage decay rate must be between 0 and 1');
  }
  assertPrepMultiplier(prepMultiplier, 'prep multiplier');
  const decayed = Math.round(
    quantity * (1 - (1 - ratePerDay) ** days) * prepMultiplier,
  );
  if (!Number.isSafeInteger(decayed)) {
    throw new RangeError('storage decay exceeds the safe integer range');
  }
  return Math.max(0, decayed);
}

/** Grain silo-heating gate; shared with the proposed event roll rule. */
export const SILO_HEATING_GRAIN_THRESHOLDS = {
  moisturePctAbove: 20,
  temperatureCAbove: 20,
  holdingHoursAbove: 24,
} as const;

/**
 * Oilseed silo-heating gate (provisional estimate/low): high oil content
 * self-heats sooner, so the same predicate fires at lower moisture, warmth and
 * holding time. Purpose: the Night notice and the proposed event read one gate.
 * Owner: storage-logistics; Sync: keep the event proposal fields derived from
 * these constants rather than copied literals.
 */
export const SILO_HEATING_OILSEED_THRESHOLDS = {
  moisturePctAbove: 15,
  temperatureCAbove: 15,
  holdingHoursAbove: 12,
} as const;

// @lat: [[crop-operations#Crop operations#Harvest losses and field history]]
/** Reports whether warm, moist grain or oilseed is at risk of silo heating. */
export function siloHeatingRisk(
  moisturePct: number,
  temperatureC: number,
  hours: number,
  oilseed = false,
): boolean {
  if (!Number.isFinite(moisturePct) || moisturePct < 0 || moisturePct > 100) {
    throw new RangeError('moisture must be between 0 and 100');
  }
  if (!Number.isFinite(temperatureC)) {
    throw new RangeError('temperature must be finite');
  }
  if (!Number.isFinite(hours) || hours < 0) {
    throw new RangeError('holding hours must be finite and non-negative');
  }
  const gate = oilseed
    ? SILO_HEATING_OILSEED_THRESHOLDS
    : SILO_HEATING_GRAIN_THRESHOLDS;
  return (
    moisturePct > gate.moisturePctAbove &&
    temperatureC > gate.temperatureCAbove &&
    hours > gate.holdingHoursAbove
  );
}

/**
 * Lot ids currently at silo-heating risk. A lot's own recorded
 * `grainTemperatureC` is authoritative; lots without a reading fall back to
 * the caller's aggregate temperature (defaulting to the published provisional
 * 20 C warm-grain assumption). Purpose: one risk facade for the contagion pass,
 * the proposed event and tests so every caller sees the same lot set.
 */
export function siloHeatingRiskLots(
  lots: readonly {
    readonly id: string;
    readonly moisturePct?: number | null;
    readonly wetHoldingHours?: number;
    readonly grainTemperatureC?: number;
    readonly storageQuality?: { readonly handlingClass?: string };
  }[],
  grainTemperatureC: number = PROVISIONAL_GRAIN_TEMPERATURE_C,
): readonly string[] {
  if (!Number.isFinite(grainTemperatureC)) {
    throw new RangeError('grain temperature must be finite');
  }
  return lots
    .filter(
      (lot) =>
        typeof lot.moisturePct === 'number' &&
        typeof lot.wetHoldingHours === 'number' &&
        siloHeatingRisk(
          lot.moisturePct,
          lot.grainTemperatureC ?? grainTemperatureC,
          lot.wetHoldingHours,
          lot.storageQuality?.handlingClass === 'oilseed',
        ),
    )
    .map((lot) => lot.id);
}

/**
 * `silo_heating` EVENT catalog row and roll rule, wired deterministically in
 * `events.ts` at Night (per-lot coordinate `silo_heating:<lotId>`) with no new
 * RNG stream. The predicate thresholds must stay identical to
 * `siloHeatingRisk` or the notice, the loss and the event would disagree.
 */
export const SILO_HEATING_EVENT_PROPOSAL = {
  catalogRow: {
    id: 'silo_heating',
    name: 'Silo heating detected',
    trigger: 'storage',
    annual_probability: 0,
    duration_ticks: 4,
    severity: 'medium',
    affected_systems: ['storage'],
  },
  rollRule: {
    gate: 'fires deterministically at Night for each lot in siloHeatingRiskLots(inventory); no RNG roll',
    moisturePctAbove: SILO_HEATING_GRAIN_THRESHOLDS.moisturePctAbove,
    temperatureCAbove: SILO_HEATING_GRAIN_THRESHOLDS.temperatureCAbove,
    holdingHoursAbove: SILO_HEATING_GRAIN_THRESHOLDS.holdingHoursAbove,
    oilseedGate: SILO_HEATING_OILSEED_THRESHOLDS,
    stream:
      'no new stream: events.ts emits one per-lot coordinate silo_heating:<lotId> per year from persisted lot state',
  },
  determinismNote:
    'predicate is a pure function of each lot moisture/hours and its own grainTemperatureC (falling back to the published provisional 20 C); grain and oilseed gates are shared constants with siloHeatingRisk so the notice and event cannot disagree.',
} as const;

/**
 * Provisional one-night silo-heating loss rate. Purpose: gives the Night
 * heating notice a real bushel consequence instead of an advisory-only string.
 * Owner: storage-logistics; Sync: estimate/low pending calibration, shared by
 * the market-system Night pass so grade aging and the shrink ledger agree.
 */
export const SILO_HEATING_LOSS_RATE_PER_DAY = 0.002;

/** Estimates grain lost to silo heating over the supplied holding period. */
export function siloHeatingLossBu(
  quantity: number,
  days: number,
  ratePerDay: number,
  prepMultiplier: number = 1,
): number {
  return grainQualityDecayBu(quantity, days, ratePerDay, prepMultiplier);
}

/** Shared storage decay bu constant used across storage logistics calculations. */
export const storageDecayBu = grainQualityDecayBu;
/** Shared storage overflow quantity bu constant used across storage logistics calculations. */
export const storageOverflowQuantityBu = storageOverflowBu;

/** Shared grain haul loads constant used across storage logistics calculations. */
export const grainHaulLoads = haulLoads;
/** Shared move grain lot constant used across storage logistics calculations. */
export const moveGrainLot = transferGrainLot;

/** Moisture spread above which wet-into-dry bin mixing is blocked (points). */
export const BIN_MOISTURE_SPREAD_LIMIT_PCT = 2;

/** Outcome of checking a new lot against the lots already in a bin. */
export interface BinMixingDecision {
  readonly allowed: boolean;
  readonly code?: 'BIN_MOISTURE_SPREAD' | 'BIN_HANDLING_CLASS_MISMATCH';
  readonly spreadPct: number;
  readonly detail: string;
}

/**
 * Wet-into-dry averaging gate: blending lots across moisture bins above the
 * documented spread rots the bin. The structure id is the provenance the
 * elevator dockage path reads back at settlement.
 */
export function binMixingDecision(
  newMoisturePct: number | null | undefined,
  residentMoisturesPct: readonly (number | null | undefined)[],
  limitPct: number = BIN_MOISTURE_SPREAD_LIMIT_PCT,
  newHandlingClass?: string | null,
  residentHandlingClasses?: readonly (string | null | undefined)[],
): BinMixingDecision {
  if (
    typeof newHandlingClass === 'string' &&
    residentHandlingClasses?.some(
      (resident) =>
        typeof resident === 'string' && resident !== newHandlingClass,
    ) === true
  ) {
    return {
      allowed: false,
      code: 'BIN_HANDLING_CLASS_MISMATCH',
      spreadPct: 0,
      detail: `handling class ${newHandlingClass} cannot share a bin with a different class`,
    };
  }
  if (typeof newMoisturePct !== 'number' || residentMoisturesPct.length === 0) {
    return { allowed: true, spreadPct: 0, detail: 'no moisture comparison' };
  }
  let spread = 0;
  for (const resident of residentMoisturesPct) {
    if (typeof resident !== 'number') continue;
    spread = Math.max(spread, Math.abs(newMoisturePct - resident));
  }
  spread = Math.round(spread * 10) / 10;
  if (spread > limitPct) {
    return {
      allowed: false,
      code: 'BIN_MOISTURE_SPREAD',
      spreadPct: spread,
      detail: `moisture spread ${spread}pts exceeds the ${limitPct}pt bin-mixing limit`,
    };
  }
  return {
    allowed: true,
    spreadPct: spread,
    detail: 'moisture spread within limit',
  };
}

/**
 * Extra spoilage share when co-located bin lots span a moisture spread.
 * Segregated storage pays nothing; averaging wet into dry pays at settlement.
 */
export function binMixingSpoilageShare(spreadPct: number): number {
  if (!Number.isFinite(spreadPct) || spreadPct < 0) {
    throw new RangeError('moisture spread must be finite and non-negative');
  }
  if (spreadPct <= BIN_MOISTURE_SPREAD_LIMIT_PCT) return 0;
  return Math.min(0.25, (spreadPct - BIN_MOISTURE_SPREAD_LIMIT_PCT) * 0.04);
}

/** Extra bin loss from a co-located moisture spread, in the lot's own unit. */
export function binMixingSpoilageLoss(
  quantity: number,
  mixingShare: number,
  prepMultiplier: number = 1,
): number {
  if (!Number.isFinite(quantity) || quantity < 0) {
    throw new RangeError('bin quantity must be finite and non-negative');
  }
  if (!Number.isFinite(mixingShare) || mixingShare < 0 || mixingShare > 0.25) {
    throw new RangeError('mixing spoilage share must be between 0 and 0.25');
  }
  assertPrepMultiplier(prepMultiplier, 'prep multiplier');
  const extra = Math.round(quantity * mixingShare * prepMultiplier);
  if (!Number.isSafeInteger(extra)) {
    throw new RangeError('mixing spoilage exceeds the safe integer range');
  }
  return extra;
}

export function binSpoilageLossBu(
  quantity: number,
  days: number,
  ratePerDay: number,
  prepMultiplier: number = 1,
  mixingShare: number = 0,
): number {
  const baseline = grainQualityDecayBu(
    quantity,
    days,
    ratePerDay,
    prepMultiplier,
  );
  return Math.min(
    quantity,
    baseline + binMixingSpoilageLoss(quantity, mixingShare, prepMultiplier),
  );
}

/** Moisture spread between a lot and the residents of its bin. */
export function binMixingSpreadPct(
  lot: {
    readonly moisturePct?: number | null;
    readonly storageQuality?: {
      readonly handlingClass?: string | null;
    };
  },
  residentMoisturesPct: readonly (number | null | undefined)[],
  residentHandlingClasses?: readonly (string | null | undefined)[],
): number {
  return binMixingDecision(
    lot.moisturePct,
    residentMoisturesPct,
    BIN_MOISTURE_SPREAD_LIMIT_PCT,
    lot.storageQuality?.handlingClass,
    residentHandlingClasses,
  ).spreadPct;
}

/**
 * Bin spoilage loss expressed in the lot's own unit. Root weight units convert
 * to hundredweight for the shared decay/mixing math and back, so cwt/t/short_ton
 * lots shrink in their own unit instead of being skipped as non-bushel lots.
 */
export function binSpoilageLossByUnit(
  quantity: number,
  unit: string,
  days: number,
  ratePerDay: number,
  prepMultiplier: number = 1,
  mixingShare: number = 0,
): number {
  const cwtQuantity = rootQuantityCwt(quantity, unit);
  const lossCwt = binSpoilageLossBu(
    cwtQuantity,
    days,
    ratePerDay,
    prepMultiplier,
    mixingShare,
  );
  const loss = rootQuantityFromCwt(lossCwt, unit);
  if (!Number.isFinite(loss) || loss < 0 || loss > quantity + 1e-9) {
    throw new RangeError('bin spoilage loss exceeds the lot quantity');
  }
  return Math.min(quantity, loss);
}
