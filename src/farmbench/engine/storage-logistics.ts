/** Manages inventory movement, storage capacity, and grain logistics across the farm. */
import type { SimClock } from './clock.ts';
import type {
  FarmState,
  InventoryLotState,
  StructureState,
} from './state/types.ts';

/** Neutral RH fallback matching the weather module's published neutral day. */
const NEUTRAL_STORAGE_HUMIDITY_PCT = 65;

declare module './state/storage-state.ts' {
  interface InventoryLotState {
    readonly grainTemperatureC?: number;
    readonly grainHumidityPct?: number;
    readonly heatDamageShare?: number;
    readonly lastAeratedDay?: number;
    readonly lastAeratedYearIndex?: number;
    readonly aerationEquilibriumTargetPct?: number;
  }
  interface StructureState {
    readonly stormDamagePct?: number;
    readonly lastStormDamageDay?: number;
    readonly floodProtected?: boolean;
    readonly fullResaleValueCents?: number;
    readonly cause?: string;
  }
}

// @lat: [[crop-operations#Crop operations#Hauling and storage]]
// @lat: [[machinery-labor#Machinery, labor, and stores#Fuel and logistics]]
/** Persists the equilibrium target and air used by an aeration run. */
export function withAerationMetadata(
  state: FarmState,
  lotId: string,
  air: StorageAir,
  equilibriumMoisturePct: number,
): FarmState {
  return {
    ...state,
    inventory: state.inventory.map((lot) =>
      lot.id === lotId
        ? {
            ...lot,
            lastAeratedDay: state.clock.day,
            lastAeratedYearIndex: state.clock.yearIndex,
            aerationEquilibriumTargetPct: equilibriumMoisturePct,
            grainTemperatureC: air.airTemperatureC,
            grainHumidityPct: air.relativeHumidityPct,
          }
        : lot,
    ),
  };
}

/** Resolved ambient air for a storage read or fan run. */
export interface StorageAir {
  readonly airTemperatureC: number;
  readonly relativeHumidityPct: number;
  readonly source: 'caller' | 'weather' | 'default';
}

/** Published weight conversions for root-capacity structures. */
const CWT_PER_TONNE = 22.046226;
const CWT_PER_SHORT_TON = 20;

/** True when a lot/structure unit is a root-crop weight unit. */
export function isRootWeightUnit(unit: string): boolean {
  return unit === 'cwt' || unit === 't' || unit === 'short_ton';
}

/** Converts a root weight quantity to hundredweight for capacity checks. */
export function rootQuantityCwt(quantity: number, unit: string): number {
  if (unit === 't') return quantity * CWT_PER_TONNE;
  if (unit === 'short_ton') return quantity * CWT_PER_SHORT_TON;
  return quantity;
}

/** Converts hundredweight back into the structure's own capacity unit. */
export function rootQuantityFromCwt(cwt: number, unit: string): number {
  if (unit === 't') return cwt / CWT_PER_TONNE;
  if (unit === 'short_ton') return cwt / CWT_PER_SHORT_TON;
  return cwt;
}

/** Occupied hundredweight in one structure, excluding an in-flight lot. */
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
        lot.id !== excludeLotId && lot.storageStructureId === structureId,
    )
    .reduce((sum, lot) => sum + rootQuantityCwt(lot.quantity, lot.unit), 0);
}

/**
 * Resolves storage air from caller overrides, then the real daily weather,
 * then the documented neutral fallback. Weather access is defensive so a
 * session without a climate seam keeps the legacy neutral values.
 */
export function storageAirForDay(
  overrides: {
    readonly airTemperatureC?: unknown;
    readonly relativeHumidityPct?: unknown;
  } = {},
  weather?: {
    readonly tMinC: number;
    readonly tMaxC: number;
    readonly relativeHumidityPct: number;
  },
): StorageAir {
  const weatherTemp =
    weather !== undefined &&
    Number.isFinite(weather.tMinC) &&
    Number.isFinite(weather.tMaxC)
      ? (weather.tMinC + weather.tMaxC) / 2
      : undefined;
  const weatherRh =
    weather !== undefined && Number.isFinite(weather.relativeHumidityPct)
      ? weather.relativeHumidityPct
      : undefined;
  const callerTemp = overrides.airTemperatureC;
  const callerRh = overrides.relativeHumidityPct;
  return {
    airTemperatureC:
      typeof callerTemp === 'number' && Number.isFinite(callerTemp)
        ? callerTemp
        : (weatherTemp ?? 20),
    relativeHumidityPct:
      typeof callerRh === 'number' && Number.isFinite(callerRh)
        ? callerRh
        : (weatherRh ?? NEUTRAL_STORAGE_HUMIDITY_PCT),
    source:
      callerTemp !== undefined || callerRh !== undefined
        ? 'caller'
        : weatherTemp !== undefined && weatherRh !== undefined
          ? 'weather'
          : 'default',
  };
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
/** Shared bin prep owner hours constant used across storage logistics calculations. */
export const BIN_PREP_OWNER_HOURS = 2;
/** A bin holding more than ~2% of capacity (min 1 bu) is not empty-ish. */
export const BIN_PREP_EMPTY_FRACTION = 0.02;

/** Rejects T4 spoilage multiplier inputs (bounded, presence-safe). */
function assertPrepMultiplier(value: number, label: string): void {
  if (!Number.isFinite(value) || value < 0 || value > 3) {
    throw new RangeError(`${label} must be between 0 and 3`);
  }
}

/**
 * Resolves the Night-shrink/spoilage multiplier for one bin. Presence-agnostic:
 * any absent, partial, stale (>180 d) or future-dated prep record returns 1.0.
 */
export function binPrepSpoilageMultiplier(
  structure:
    | Pick<
        StructureState,
        'lastBinPrepYearIndex' | 'lastBinPrepDay' | 'binBaited'
      >
    | undefined,
  clock: Pick<SimClock, 'yearIndex' | 'day'> | undefined,
): number {
  if (structure === undefined || clock === undefined) {
    return BIN_PREP_MULTIPLIER_UNPREPPED;
  }
  const { lastBinPrepYearIndex, lastBinPrepDay, binBaited } = structure;
  if (
    lastBinPrepYearIndex === undefined ||
    lastBinPrepDay === undefined ||
    !Number.isSafeInteger(lastBinPrepYearIndex) ||
    !Number.isSafeInteger(lastBinPrepDay) ||
    !Number.isSafeInteger(clock.yearIndex) ||
    !Number.isSafeInteger(clock.day)
  ) {
    return BIN_PREP_MULTIPLIER_UNPREPPED;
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
    return BIN_PREP_MULTIPLIER_UNPREPPED;
  }
  return binBaited === true
    ? BIN_PREP_MULTIPLIER_BAITED
    : BIN_PREP_MULTIPLIER_PREPPED;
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

/** Advances wet-grain holding time and applies any resulting spoilage. */
export function advanceWetHoldingClocks(
  inventory: readonly InventoryLotState[],
  elapsedHours: number,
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
  const nextInventory = inventory.map((lot) => {
    if (
      lot.quantity <= 0 ||
      lot.wetHoldingHours === undefined ||
      lot.wetHoldingLimitHours === undefined
    ) {
      return lot;
    }

    const wetHoldingHours = lot.wetHoldingHours + elapsedHours;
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
): readonly InventoryLotState[] {
  const lot = inventory.find((candidate) => candidate.id === lotId);
  if (lot === undefined) {
    throw new RangeError(`inventory lot does not exist: ${lotId}`);
  }
  if (!Number.isFinite(quantity) || quantity <= 0) {
    throw new RangeError('settlement quantity must be finite and positive');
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
  return inventory.map((candidate) =>
    candidate.id === lotId
      ? {
          ...candidate,
          quantity: candidate.quantity - take,
          valueCents: Math.max(0, candidate.valueCents - reduction),
        }
      : candidate,
  );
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
  return inventory.map((candidate) =>
    candidate.id === lotId
      ? { ...candidate, storageStructureId: toStructureId }
      : candidate,
  );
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

/** Reports whether warm, moist grain is at risk of silo heating. */
export function siloHeatingRisk(
  moisturePct: number,
  temperatureC: number,
  hours: number,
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
  return moisturePct > 20 && temperatureC > 20 && hours > 24;
}

/**
 * Lot ids currently at silo-heating risk. Lots carry no temperature probe,
 * so callers pass the provisional warm-grain assumption explicitly (the
 * Night tick uses 25 C for warm wet holding).
 */
export function siloHeatingRiskLots(
  lots: readonly {
    readonly id: string;
    readonly moisturePct?: number | null;
    readonly wetHoldingHours?: number;
  }[],
  grainTemperatureC: number,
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
          grainTemperatureC,
          lot.wetHoldingHours,
        ),
    )
    .map((lot) => lot.id);
}

/**
 * Proposed `silo_heating` EVENT catalog row + roll rule (chunk 25 proposal;
 * chunk 26 reviews determinism impact before anything is added to events.ts).
 *
 * The notice path (SILO_HEATING in the Night tick) already prices the loss;
 * the event is the flare: "silo heating detected — aerate now", staged as a
 * low/medium storage event on the affected lot. Trigger is lot-conditional:
 * the seeded schedule draw fires only when at least one lot satisfies the
 * siloHeatingRisk predicate above, so calm farms never roll it.
 *
 * Determinism note for 26: no new RNG stream. Either reuse the `events`
 * stream with a per-lot phase coordinate (`silo_heating:<lotId>`, same
 * addressing as seededBriefingRumours) or gate fully deterministically on
 * the predicate (no draw at all). The predicate thresholds below must stay
 * identical to siloHeatingRisk or the notice and the event disagree.
 */
export const SILO_HEATING_EVENT_PROPOSAL = {
  catalogRow: {
    id: 'silo_heating',
    name: 'Silo heating detected',
    trigger: 'storage',
    annual_probability: 0.5,
    duration_ticks: 4,
    severity: 'medium',
    affected_systems: ['storage'],
  },
  rollRule: {
    gate: 'fires only when siloHeatingRiskLots(inventory, 25) is non-empty',
    moisturePctAbove: 20,
    temperatureCAbove: 20,
    holdingHoursAbove: 24,
    stream:
      'events (existing; per-lot coordinate silo_heating:<lotId>) or fully deterministic gate — 26 decides',
  },
  determinismNote:
    'predicate is a pure function of lot moisture/hours plus the provisional 25 C warm-grain assumption; no new stream required.',
} as const;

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
  readonly code?: 'BIN_MOISTURE_SPREAD';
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
): BinMixingDecision {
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
  lot: { readonly moisturePct?: number | null },
  residentMoisturesPct: readonly (number | null | undefined)[],
): number {
  return binMixingDecision(lot.moisturePct, residentMoisturesPct).spreadPct;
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
