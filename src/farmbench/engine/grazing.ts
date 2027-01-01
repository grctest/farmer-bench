/**
 * Rotational grazing: paddocks, rotation checks, degradation/recovery, winter
 * switchover, per-pen manure and housing-pair economics. Multiplier bands are
 * provisional estimates; retunes go through `calibration.json` and provenance.
 */

import { eggPremiumMultiplierFor, HOUSING_GUIDE_MATRIX } from './housing.ts';
import {
  dailyBeddingKg,
  PASTURE_FORAGE_CEILING_KG_HA,
} from './housing-grazing.ts';
import {
  DAILY_FEED_KG_PER_HEAD,
  DAILY_MANURE_KG_PER_HEAD,
  MANURE_CAPTURE_SHARE,
  MONOGASTRIC_COLD_UPLIFT,
  RUMINANT_COLD_UPLIFT,
} from './livestock-constants.ts';

export { MONOGASTRIC_COLD_UPLIFT, RUMINANT_COLD_UPLIFT };

import { layerFeedIndex, silageNeedAdjustment } from './livestock-ration.ts';
import { waterFreezeFraction } from './livestock-reserves.ts';
import {
  isWithinProvisionalWinterManureBan,
  type ManureApplicationMethod,
  manureSetbackCheck,
} from './manure-application.ts';

/* ---------------- Paddock state ---------------- */

/** One fenced grazing paddock (sheep/cattle; layers range on it too). */
export interface PaddockState {
  readonly id: string;
  /** Grazable acres (fence line, excluding lanes/water). */
  readonly acres: number;
  /** Standing forage right now. */
  readonly forageKgHa: number;
  /** Degradable ceiling: overgrazing lowers it, long rest restores it. */
  readonly forageCeilingKgHa: number;
  /** Undamaged reference ceiling (new-seed baseline) for recovery. */
  readonly forageCeilingMaxKgHa: number;
  /** Full days since animals last left (rest clock). */
  readonly restDays: number;
  /** Residual sward height; below the minimum the bout overgrazes. */
  readonly residualCm: number;
  /** Parasite burden 0..1; grazing raises it, rest decays it. */
  readonly parasiteLoad: number;
  /** False means the fence is down: rotation onto it is refused. */
  readonly fenceOk: boolean;
  /** True means a water heater SKU is installed: no freeze block. */
  readonly waterHeated: boolean;
}

/** Rotation refusal codes (tool errors surface these verbatim). */
export const GRAZING_ERRORS = {
  FENCE_DOWN: 'FENCE_DOWN',
  WATER_FROZEN: 'WATER_FROZEN',
  PASTURE_REST_REQUIRED: 'PASTURE_REST_REQUIRED',
} as const;

/** Named grazing error code variant used across grazing. */
export type GrazingErrorCode =
  (typeof GRAZING_ERRORS)[keyof typeof GRAZING_ERRORS];

/* ---------------- Provisional bands (estimate; M13-10 review) ---------------- */

/** Crop-year days (day 1 = Mar 1): pasture grows Mar–Oct, stalls Nov–Feb. */
export const PASTURE_GROWTH_START_DAY = 1; /** Shared pasture growth end day constant used across grazing calculations. */
export const PASTURE_GROWTH_END_DAY = 245;
// @lat: [[livestock-systems#Livestock systems#Housing and grazing]]
// @lat: [[crops#Crops and soil#Intercropping and polyculture]]
/** Full rest days before a grazed paddock may be re-entered. */
export const PADDOCK_REST_DAYS_REQUIRED = 21;
/** Residual below this after a bout counts as overgrazing. */
export const RESIDUAL_MIN_CM = 8;
/** Fresh residual after animals leave a cleanly grazed paddock. */
export const RESIDUAL_AFTER_GRAZE_CM = 10;
/** Ceiling multiplier applied per overgrazed bout. */
export const OVERGRAZE_CEILING_FACTOR = 0.9;
/** Ceiling recovery per rest day beyond the required rest (fraction). */
export const CEILING_RECOVERY_PER_REST_DAY = 0.02;

/**
 * Recovers a degraded forage ceiling toward its undamaged maximum once the
 * required rest has passed. Recovery is a fraction of the remaining deficit,
 * so a heavily degraded (even zero) ceiling still climbs instead of being
 * stuck at a multiplicative zero.
 */
export function recoverForageCeilingKgHa(input: {
  readonly ceilingKgHa: number;
  readonly ceilingMaxKgHa: number;
  readonly extraRestDays: number;
}): number {
  if (input.extraRestDays <= 0) return input.ceilingKgHa;
  const max = Math.max(input.ceilingKgHa, input.ceilingMaxKgHa);
  const deficit = max - input.ceilingKgHa;
  if (deficit <= 0) return max;
  const recovered =
    input.ceilingKgHa +
    deficit * CEILING_RECOVERY_PER_REST_DAY * input.extraRestDays;
  return Math.round(Math.min(max, recovered) * 1000) / 1000;
}
/** Parasite added per grazing day (0..1 scale). */
export const PARASITE_GAIN_PER_GRAZE_DAY = 0.05;
/** Parasite decay per rest day (multiplicative). */
export const PARASITE_DECAY_PER_REST_DAY = 0.95;
/**
 * Clean parasite floor a resting paddock decays toward. Sync: the paddock
 * readout (`observe-views.ts#PARASITE_CLEAN_FLOOR`) publishes the same floor
 * and prices `daysToClean` from this decay.
 */
export const PARASITE_LOAD_FLOOR = 0.01;

/**
 * Parasite burden after `days` rest days: geometric decay toward the clean
 * floor. A load already at or below the floor is returned unchanged, so the
 * floor never raises a clean paddock. Owner: grazing; every rest path and the
 * readout share this one decay.
 */
export function decayParasiteLoad(load: number, days: number): number {
  if (!Number.isFinite(load) || load < 0) {
    throw new RangeError('parasite load must be finite and non-negative');
  }
  if (!Number.isSafeInteger(days) || days < 0) {
    throw new RangeError('rest days must be a non-negative integer');
  }
  if (load <= PARASITE_LOAD_FLOOR) return load;
  return Math.max(
    PARASITE_LOAD_FLOOR,
    load * PARASITE_DECAY_PER_REST_DAY ** days,
  );
}

/**
 * Rest days needed to decay `load` to the clean floor. Shared by the paddock
 * readout and the parasite alert so both band and notice agree.
 */
export function parasiteDaysToClean(load: number): number {
  if (!Number.isFinite(load) || load < 0) {
    throw new RangeError('parasite load must be finite and non-negative');
  }
  if (load <= PARASITE_LOAD_FLOOR) return 0;
  return Math.max(
    0,
    Math.ceil(
      Math.log(PARASITE_LOAD_FLOOR / load) /
        Math.log(PARASITE_DECAY_PER_REST_DAY),
    ),
  );
}

/**
 * Paddock load after a drench clears `efficacy` share of the burden. Owned by
 * grazing so the drench tool cannot mutate pasture state with its own curve.
 * A load already at/below the floor is returned unchanged (never raised).
 */
export function clearParasiteLoad(load: number, efficacy: number): number {
  if (!Number.isFinite(load) || load < 0 || load > 1) {
    throw new RangeError('parasite load must be finite and within 0..1');
  }
  if (!Number.isFinite(efficacy) || efficacy < 0 || efficacy > 1) {
    throw new RangeError('drench efficacy must be finite and within 0..1');
  }
  if (load <= PARASITE_LOAD_FLOOR) return load;
  return Math.max(PARASITE_LOAD_FLOOR, load * (1 - efficacy));
}
/** Indoor ventilation cost, cents per head per day. */
export const INDOOR_VENTILATION_CENTS_PER_HEAD_DAY = 1;
/** Base vet cost, cents per head per day (range gets the health bonus off). */
export const BASE_VET_CENTS_PER_HEAD_DAY = 0.5;
/** Winter bedding multiplier on `dailyBeddingKg` (demand peaks in winter). */
export const WINTER_BEDDING_MULTIPLIER = 1.5;
/** Regrowth multiplier while a declared drought withers pasture (zero supply). */
export const DROUGHT_FORAGE_FACTOR = 0.1;

/** Forage regrowth multiplier from a declared-drought event flag. */
export function droughtForageFactor(drought: boolean | undefined): number {
  return drought === true ? DROUGHT_FORAGE_FACTOR : 1;
}
/** Daily manure output by species (mirrors `animals.json`; kg/head/day). */
export {
  DAILY_MANURE_KG_PER_HEAD,
  MANURE_CAPTURE_SHARE,
} from './livestock-constants.ts';

/* ---------------- Growth / graze / rest ---------------- */

/** True while pasture grows (Mar–Oct on the crop-year calendar). */
export function isPastureGrowingSeason(cropYearDay: number): boolean {
  if (
    !Number.isSafeInteger(cropYearDay) ||
    cropYearDay < 1 ||
    cropYearDay > 365
  ) {
    throw new RangeError('crop-year day must be an integer from 1 to 365');
  }
  return (
    cropYearDay >= PASTURE_GROWTH_START_DAY &&
    cropYearDay <= PASTURE_GROWTH_END_DAY
  );
}

/**
 * Daily regrowth capped by the paddock ceiling (0 outside Mar–Oct).
 * Shape mirrors `pastureGrowthKgHa` (housing-grazing) with the ceiling cap.
 */
export function paddockGrowthKgHa(input: {
  readonly cropYearDay: number;
  readonly rainMm: number;
  readonly nitrogenKgHa: number;
  readonly ceilingKgHa: number;
  readonly drought?: boolean;
}): number {
  if (!Number.isFinite(input.rainMm) || input.rainMm < 0) {
    throw new RangeError('rain must be finite and non-negative');
  }
  if (!Number.isFinite(input.nitrogenKgHa) || input.nitrogenKgHa < 0) {
    throw new RangeError('nitrogen must be finite and non-negative');
  }
  if (!Number.isFinite(input.ceilingKgHa) || input.ceilingKgHa <= 0) {
    throw new RangeError('ceiling must be finite and positive');
  }
  if (!isPastureGrowingSeason(input.cropYearDay)) return 0;
  const water = Math.min(1, input.rainMm / 25);
  const nitrogen = Math.min(1, 0.4 + input.nitrogenKgHa / 100);
  return (
    Math.min(input.ceilingKgHa / 30, 45 * Math.min(water, nitrogen)) *
    droughtForageFactor(input.drought)
  );
}

/** Demand for one grazing bout. */
export interface GrazeDemand {
  readonly head: number;
  readonly auPerHead: number;
  readonly dailyForageKgPerAu: number;
  readonly days: number;
}

function assertPaddock(paddock: PaddockState): void {
  if (!Number.isFinite(paddock.acres) || paddock.acres <= 0) {
    throw new RangeError('paddock acres must be finite and positive');
  }
  for (const value of [
    paddock.forageKgHa,
    paddock.forageCeilingKgHa,
    paddock.forageCeilingMaxKgHa,
    paddock.residualCm,
    paddock.parasiteLoad,
  ]) {
    if (!Number.isFinite(value) || value < 0) {
      throw new RangeError('paddock forage/parasite values must be finite');
    }
  }
  if (paddock.parasiteLoad > 1) {
    throw new RangeError('parasite load must not exceed 1');
  }
  if (!Number.isSafeInteger(paddock.restDays) || paddock.restDays < 0) {
    throw new RangeError('rest days must be a non-negative integer');
  }
}

/** Structured graze result exchanged between grazing callers. */
export interface GrazeResult {
  readonly paddock: PaddockState;
  /** Forage actually eaten (kg); shortfall below demand means hunger. */
  readonly intakeKg: number;
  readonly demandKg: number;
  /** True when residual fell below the minimum: ceiling degrades. */
  readonly overgrazed: boolean;
}

/**
 * Graze a paddock for `days`. Eating below the residual minimum overgrazes:
 * the ceiling degrades one step and parasite load climbs. Rest clock resets.
 */
export function grazePaddock(
  paddock: PaddockState,
  demand: GrazeDemand,
  water?: { readonly tMinC: number; readonly waterHeated: boolean },
): GrazeResult {
  assertPaddock(paddock);
  if (
    !Number.isSafeInteger(demand.head) ||
    demand.head < 0 ||
    !Number.isFinite(demand.auPerHead) ||
    demand.auPerHead <= 0 ||
    !Number.isFinite(demand.dailyForageKgPerAu) ||
    demand.dailyForageKgPerAu < 0 ||
    !Number.isSafeInteger(demand.days) ||
    demand.days <= 0
  ) {
    throw new RangeError('graze demand is out of range');
  }
  const waterShare =
    water === undefined
      ? 1
      : paddockWaterShare({
          tMinC: water.tMinC,
          waterHeated: water.waterHeated,
        });
  const demandKg =
    demand.head *
    demand.auPerHead *
    demand.dailyForageKgPerAu *
    demand.days *
    waterShare;
  const standingKg = paddock.acres * 0.404686 * paddock.forageKgHa;
  const intakeKg = Math.min(demandKg, standingKg);
  const eatenKgHa =
    standingKg > 0
      ? (intakeKg / standingKg) * paddock.forageKgHa
      : paddock.forageKgHa;
  const forageKgHa = Math.max(0, paddock.forageKgHa - eatenKgHa);
  // Residual falls with the size of the take; a full take drives it to stubble.
  const residualCm = Math.max(
    2,
    paddock.residualCm - (standingKg > 0 ? (intakeKg / standingKg) * 10 : 10),
  );
  // Only an actual take can overgraze: a well-rested paddock with no standing
  // forage left must not lose more ceiling every time it is inspected.
  const overgrazed = intakeKg > 0 && residualCm < RESIDUAL_MIN_CM;
  const forageCeilingKgHa = overgrazed
    ? paddock.forageCeilingKgHa * OVERGRAZE_CEILING_FACTOR
    : paddock.forageCeilingKgHa;
  // Parasite gain follows the realised take, not the planned bout length: a
  // near-bare paddock (or an oversized mob) cannot build a full load from a
  // token bite, while a full take adds the full per-day band.
  const takeShare = demandKg > 0 ? Math.min(1, intakeKg / demandKg) : 0;
  return {
    paddock: {
      ...paddock,
      forageKgHa: Math.min(forageKgHa, forageCeilingKgHa),
      forageCeilingKgHa,
      restDays: 0,
      residualCm,
      parasiteLoad: Math.min(
        1,
        paddock.parasiteLoad +
          PARASITE_GAIN_PER_GRAZE_DAY * demand.days * takeShare,
      ),
    },
    intakeKg,
    demandKg,
    overgrazed,
  };
}

/** Structured rest result exchanged between grazing callers. */
export interface RestResult {
  readonly paddock: PaddockState;
  /** Whether the ceiling recovered toward max on this rest. */
  readonly recovered: boolean;
}

/**
 * Rest a paddock: regrow toward the ceiling, decay parasites, and — once
 * past the required rest — recover a degraded ceiling toward max. This is
 * the recover leg of overgraze → degrade → recover.
 */
export function restPaddockGrowth(
  paddock: PaddockState,
  input: {
    readonly days: number;
    readonly cropYearDay: number;
    readonly rainMm?: number;
    readonly nitrogenKgHa?: number;
    readonly drought?: boolean;
  },
): RestResult {
  assertPaddock(paddock);
  if (!Number.isSafeInteger(input.days) || input.days <= 0) {
    throw new RangeError('rest days must be a positive integer');
  }
  const restDays = paddock.restDays + input.days;
  const extraRest = Math.max(0, restDays - PADDOCK_REST_DAYS_REQUIRED);
  const recovered =
    extraRest > 0 && paddock.forageCeilingKgHa < paddock.forageCeilingMaxKgHa;
  const forageCeilingKgHa = recoverForageCeilingKgHa({
    ceilingKgHa: paddock.forageCeilingKgHa,
    ceilingMaxKgHa: paddock.forageCeilingMaxKgHa,
    extraRestDays: extraRest,
  });
  const growth =
    paddockGrowthKgHa({
      cropYearDay: input.cropYearDay,
      rainMm: input.rainMm ?? 12,
      nitrogenKgHa: input.nitrogenKgHa ?? 40,
      ceilingKgHa: Math.max(1, forageCeilingKgHa),
      ...(input.drought === undefined ? {} : { drought: input.drought }),
    }) * input.days;
  const forageKgHa = Math.min(forageCeilingKgHa, paddock.forageKgHa + growth);
  return {
    paddock: {
      ...paddock,
      forageKgHa,
      forageCeilingKgHa,
      restDays,
      residualCm: Math.min(14, paddock.residualCm + input.days * 0.3),
      parasiteLoad: decayParasiteLoad(paddock.parasiteLoad, input.days),
    },
    recovered,
  };
}

/** Backward-compatible alias; prefer the intent-named growth/rest helper. */
export const restPaddock = restPaddockGrowth;

/**
 * Nightly rest clock and regrowth for persisted paddocks: every paddock gains a
 * rest day, forage regrows in season toward a ceiling that recovers after required
 * rest, and empty paddocks shed parasite load. Works on the record without importing it.
 */
/** Wind speed (m/s) at which a Night storm knocks a paddock fence down. */
export const PADDOCK_FENCE_BREAK_WIND_MS = 12;

/**
 * One Night of paddock rest, growth and parasite decay. A severe-wind night
 * (`windMs >= PADDOCK_FENCE_BREAK_WIND_MS`) breaks any standing fence so
 * `graze_paddock`/`rotate_pasture` then refuse with FENCE_DOWN until a paid
 * `fence_check repair` restores it.
 */
export function advancePaddocksNight<
  T extends {
    readonly id: string;
    readonly forageKgHa: number;
    readonly restDays: number;
    readonly forageCeilingKgHa?: number;
    readonly forageCeilingMaxKgHa?: number;
    readonly parasiteLoad?: number;
    readonly fenceOk?: boolean;
  },
>(
  paddocks: readonly T[],
  input: {
    readonly cropYearDay: number;
    readonly rainMm: number;
    readonly nitrogenKgHa?: number;
    readonly drought?: boolean;
    /** Paddocks a herd currently stands in; their rest clock stays at zero. */
    readonly occupiedPaddockIds?: ReadonlySet<string>;
    /** Night wind speed; severe nights break fences. */
    readonly windMs?: number;
  },
): T[] {
  const fenceBroken =
    input.windMs !== undefined &&
    Number.isFinite(input.windMs) &&
    input.windMs >= PADDOCK_FENCE_BREAK_WIND_MS;
  return paddocks.map((paddock) => {
    const fencePatch: { readonly fenceOk?: boolean } =
      fenceBroken && paddock.fenceOk !== false ? { fenceOk: false } : {};
    if (input.occupiedPaddockIds?.has(paddock.id) === true) {
      return { ...paddock, restDays: 0, ...fencePatch } as T;
    }
    const ceilingMax = Math.max(
      PASTURE_FORAGE_CEILING_KG_HA,
      paddock.forageCeilingMaxKgHa ?? 0,
      paddock.forageKgHa,
    );
    // A paddock without a persisted ceiling is at full site potential; an
    // explicit degraded ceiling is honoured.
    const ceiling = Math.min(
      ceilingMax,
      paddock.forageCeilingKgHa ?? ceilingMax,
    );
    const restDays = paddock.restDays + 1;
    const extraRest = Math.max(0, restDays - PADDOCK_REST_DAYS_REQUIRED);
    const recoveredCeiling = recoverForageCeilingKgHa({
      ceilingKgHa: ceiling,
      ceilingMaxKgHa: ceilingMax,
      extraRestDays: extraRest,
    });
    const growth = isPastureGrowingSeason(input.cropYearDay)
      ? paddockGrowthKgHa({
          cropYearDay: input.cropYearDay,
          rainMm: input.rainMm,
          nitrogenKgHa: input.nitrogenKgHa ?? 40,
          ceilingKgHa: Math.max(1, recoveredCeiling),
          ...(input.drought === undefined ? {} : { drought: input.drought }),
        })
      : 0;
    return {
      ...paddock,
      restDays,
      forageKgHa:
        Math.round(
          Math.min(recoveredCeiling, paddock.forageKgHa + growth) * 1000,
        ) / 1000,
      // One rest day of parasite decay; absent stays absent so a paddock
      // without the field is byte-identical.
      ...(paddock.parasiteLoad === undefined
        ? {}
        : { parasiteLoad: decayParasiteLoad(paddock.parasiteLoad, 1) }),
      forageCeilingKgHa: Math.round(recoveredCeiling * 1000) / 1000,
      forageCeilingMaxKgHa: ceilingMax,
      ...fencePatch,
    } as T;
  });
}

/* ---------------- Rotation move checks ---------------- */

/** One paddock's rotation readiness, shared by the tool gate and observation. */
export interface RotationGate {
  readonly ok: boolean;
  readonly code?: GrazingErrorCode;
  readonly message?: string;
  /** Rest days still missing; only set when rest is the refusing gate. */
  readonly restDaysShort?: number;
}

/**
 * Fence and water-freeze access gates for a paddock, independent of rest.
 * Shared by entry rotation (which also needs rest) and staying on a paddock
 * (a herd already standing in it is not re-entering the rest gate).
 */
export function paddockAccessGate(input: {
  readonly paddockId: string;
  readonly fenceOk: boolean;
  readonly waterHeated: boolean;
  readonly tMinC: number;
}): RotationGate {
  if (!Number.isFinite(input.tMinC)) {
    throw new RangeError('minimum temperature must be finite');
  }
  if (!input.fenceOk) {
    return {
      ok: false,
      code: GRAZING_ERRORS.FENCE_DOWN,
      message: `Paddock ${input.paddockId} fence is down; walk and repair it before rotating`,
    };
  }
  const frozen = waterFreezeFraction(input.tMinC, input.waterHeated);
  if (frozen >= 0.5) {
    return {
      ok: false,
      code: GRAZING_ERRORS.WATER_FROZEN,
      message: `Paddock ${input.paddockId} water is frozen solid; intake falls and health follows unless heaters or ice-breaking labor are arranged`,
    };
  }
  return { ok: true };
}

/**
 * Rotation gate over the persisted paddock facts: fence down refuses, frozen
 * unheated water refuses (thirst preserved - intake falls, it is never
 * silently replaced), and a paddock still inside its required rest refuses.
 * `checkRotation` and the observation read the same verdicts here.
 */
export function rotationGate(input: {
  readonly paddockId: string;
  readonly restDays: number;
  readonly fenceOk: boolean;
  readonly waterHeated: boolean;
  readonly tMinC: number;
}): RotationGate {
  const access = paddockAccessGate(input);
  if (!access.ok) return access;
  const restDaysShort = PADDOCK_REST_DAYS_REQUIRED - input.restDays;
  if (restDaysShort > 0) {
    return {
      ok: false,
      code: GRAZING_ERRORS.PASTURE_REST_REQUIRED,
      message: `Paddock ${input.paddockId} needs ${restDaysShort} more rest days before re-entry`,
      restDaysShort,
    };
  }
  return { ok: true };
}

/** Check fence and water only: the stay gate for a herd already on the paddock. */
export function checkPaddockAccess(
  paddock: PaddockState,
  input: { readonly tMinC: number },
):
  | { readonly ok: true }
  | {
      readonly ok: false;
      readonly code: GrazingErrorCode;
      readonly message: string;
    } {
  assertPaddock(paddock);
  const gate = paddockAccessGate({
    paddockId: paddock.id,
    fenceOk: paddock.fenceOk,
    waterHeated: paddock.waterHeated,
    tMinC: input.tMinC,
  });
  if (gate.ok) return { ok: true };
  return {
    ok: false,
    code: gate.code ?? GRAZING_ERRORS.FENCE_DOWN,
    message: gate.message ?? `Paddock ${paddock.id} is not accessible`,
  };
}

/** Check a rotation onto `paddock` through the shared {@link rotationGate}. */
export function checkRotation(
  paddock: PaddockState,
  input: { readonly tMinC: number },
):
  | { readonly ok: true }
  | {
      readonly ok: false;
      readonly code: GrazingErrorCode;
      readonly message: string;
    } {
  assertPaddock(paddock);
  const gate = rotationGate({
    paddockId: paddock.id,
    restDays: paddock.restDays,
    fenceOk: paddock.fenceOk,
    waterHeated: paddock.waterHeated,
    tMinC: input.tMinC,
  });
  if (gate.ok) return { ok: true };
  return {
    ok: false,
    code: gate.code ?? GRAZING_ERRORS.PASTURE_REST_REQUIRED,
    message: gate.message ?? `Paddock ${paddock.id} is not ready to rotate`,
  };
}

/** Usable drinking-water share on a paddock (heaters hold it at full). */
export function paddockWaterShare(input: {
  readonly tMinC: number;
  readonly waterHeated: boolean;
}): number {
  if (!Number.isFinite(input.tMinC)) {
    throw new RangeError('minimum temperature must be finite');
  }
  return 1 - waterFreezeFraction(input.tMinC, input.waterHeated) * 0.9;
}

/* ---------------- Winter switchover per housing ---------------- */

export type HousingKind = 'confined' | 'range';

/** Structured winter ration exchanged between grazing callers. */
export interface WinterRation {
  /** True outside Mar–Oct: pasture is stalled, stored forage is required. */
  readonly winterActive: boolean;
  /** Hay kg/head/day (0 while pasture grows). */
  readonly hayKgPerHeadDay: number;
  /** Silage kg/head/day (0 while pasture grows). */
  readonly silageKgPerHeadDay: number;
  /** Bedding kg/head/day (winter peak; `dailyBeddingKg` baseline scaled). */
  readonly beddingKgPerHeadDay: number;
  /** Frozen-water share (heaters hold troughs at 0). */
  readonly frozenWaterFraction: number;
  /** Extra labor hours/day for ice-breaking when water freezes unheated. */
  readonly iceBreakingHoursPerDay: number;
  /** Cold uplift applied below 0 C, as a percent (0 when not freezing). */
  readonly coldUpliftPct: number;
  /** Un-uplifted daily feed need (stored ration, or caller baseline). */
  readonly baselineFeedKgPerHeadDay: number;
  /** Daily feed need after the cold uplift (every species). */
  readonly upliftedFeedKgPerHeadDay: number;
}

const WINTER_HAY_KG: Readonly<Record<string, number>> = {
  beef_cow_calf: 12,
  dairy_cow: 8,
  sheep: 2,
  feedlot: 4,
  swine: 0,
  layer: 0,
  broiler: 0,
};

const WINTER_SILAGE_KG: Readonly<Record<string, number>> = {
  beef_cow_calf: 8,
  dairy_cow: 25,
  sheep: 1,
  feedlot: 10,
  swine: 0,
  layer: 0,
  broiler: 0,
};

/**
 * Winter switchover per housing: herds move to hay/silage, bedding demand peaks and
 * unheated water freezes. Poor silage quality forces more kilograms for the same
 * energy; absent quality keeps the legacy ration exactly.
 */
export function winterRationForHousing(input: {
  readonly speciesId: string;
  readonly housing: HousingKind;
  readonly cropYearDay: number;
  readonly tMinC: number;
  readonly silageQuality?: number;
  readonly waterHeated?: boolean;
  /** Caller-supplied un-uplifted daily feed baseline (e.g. catalog baseline). */
  readonly baselineFeedKgPerHeadDay?: number;
}): WinterRation {
  if (!Number.isFinite(input.tMinC)) {
    throw new RangeError('minimum temperature must be finite');
  }
  const winterActive = !isPastureGrowingSeason(input.cropYearDay);
  // Water heating is explicit: confinement does not imply a heated trough.
  const heated = input.waterHeated === true;
  const frozenWaterFraction = waterFreezeFraction(input.tMinC, heated);
  const ruminant = ['beef_cow_calf', 'dairy_cow', 'sheep', 'feedlot'].includes(
    input.speciesId,
  );
  const uplift =
    input.tMinC < 0
      ? ruminant
        ? RUMINANT_COLD_UPLIFT
        : MONOGASTRIC_COLD_UPLIFT
      : 0;
  const hayKgPerHeadDay = winterActive
    ? (WINTER_HAY_KG[input.speciesId] ?? 0) * (1 + uplift)
    : 0;
  const silageKgPerHeadDay = winterActive
    ? (WINTER_SILAGE_KG[input.speciesId] ?? 0) *
      (1 + uplift) *
      (input.silageQuality === undefined
        ? 1
        : silageNeedAdjustment(input.silageQuality))
    : 0;
  const beddingKgPerHeadDay =
    dailyBeddingKg(1) * (winterActive ? WINTER_BEDDING_MULTIPLIER : 1);
  // Stored-forage baseline before the cold uplift; callers may pass a daily
  // feed baseline (monogastrics, pasture-season reads) so the uplift is still
  // visible when the stored tables are zero.
  const storedBaseline = winterActive
    ? (WINTER_HAY_KG[input.speciesId] ?? 0) +
      (WINTER_SILAGE_KG[input.speciesId] ?? 0)
    : 0;
  const baselineFeedKgPerHeadDay =
    storedBaseline > 0
      ? storedBaseline
      : Math.max(0, input.baselineFeedKgPerHeadDay ?? 0);
  return {
    winterActive,
    hayKgPerHeadDay,
    silageKgPerHeadDay,
    beddingKgPerHeadDay,
    frozenWaterFraction,
    iceBreakingHoursPerDay: !heated && frozenWaterFraction > 0 ? 1 : 0,
    coldUpliftPct: Math.round(uplift * 100),
    baselineFeedKgPerHeadDay,
    upliftedFeedKgPerHeadDay: baselineFeedKgPerHeadDay * (1 + uplift),
  };
}

/**
 * Species- and climate-aware daily feed need for one head on a given crop day
 * and minimum temperature. Ruminants take the stored winter ration outside the
 * pasture season (with the cold uplift); every other case uses the catalog
 * baseline with the same published cold uplift.
 */
export function dailyFeedNeedKgPerHead(input: {
  readonly speciesId: string;
  readonly cropYearDay: number;
  readonly tMinC: number;
  readonly baselineFeedKgPerHeadDay?: number;
}): {
  readonly winterActive: boolean;
  readonly baselineKgPerHeadDay: number;
  readonly dailyKgPerHeadDay: number;
  readonly coldUpliftPct: number;
} {
  const baseline =
    input.baselineFeedKgPerHeadDay ??
    DAILY_FEED_KG_PER_HEAD[input.speciesId] ??
    0;
  const ration = winterRationForHousing({
    speciesId: input.speciesId,
    housing: 'range',
    cropYearDay: input.cropYearDay,
    tMinC: input.tMinC,
    waterHeated: true,
    baselineFeedKgPerHeadDay: baseline,
  });
  const stored = ration.hayKgPerHeadDay + ration.silageKgPerHeadDay;
  return {
    winterActive: ration.winterActive,
    baselineKgPerHeadDay:
      stored > 0 ? ration.baselineFeedKgPerHeadDay : baseline,
    dailyKgPerHeadDay: stored > 0 ? stored : ration.upliftedFeedKgPerHeadDay,
    coldUpliftPct: ration.coldUpliftPct,
  };
}

/* ---------------- Per-pen manure volumes → E's frozen zone spread ---------------- */

/** Daily manure captured to storage for one pen/housing. */
export function penManureKgPerDay(input: {
  readonly speciesId: string;
  readonly head: number;
  readonly housing: HousingKind;
}): number {
  if (!Number.isSafeInteger(input.head) || input.head < 0) {
    throw new RangeError('head must be a non-negative safe integer');
  }
  const perHead = DAILY_MANURE_KG_PER_HEAD[input.speciesId];
  if (perHead === undefined) {
    throw new TypeError(`species ${input.speciesId} has no manure rate`);
  }
  return input.head * perHead * MANURE_CAPTURE_SHARE[input.housing];
}

/** Published storage window (days) a pen manure pool may hold before overflow. */
export const PEN_MANURE_STORAGE_DAYS = 180;

/**
 * Herd-pool manure capacity (kg) for one pen at its current head. Bounds the
 * unbounded `HerdState.manureKg` accrual so a neglected pen raises the published
 * MANURE_OVERFLOW event instead of growing without limit.
 */
export function penManureStorageCapacityKg(input: {
  readonly speciesId: string;
  readonly head: number;
  readonly housing: HousingKind;
}): number {
  if (!Number.isSafeInteger(input.head) || input.head <= 0) return 0;
  return penManureKgPerDay(input) * PEN_MANURE_STORAGE_DAYS;
}

/** Structured pen spread plan exchanged between grazing callers. */
export interface PenSpreadPlan {
  /** E's `applyManureToZones` input, built exactly to the frozen signature. */
  readonly spreadInput: {
    readonly fieldId: string;
    readonly workOrderId: string;
    readonly speciesId: string;
    readonly manureKg: number;
    readonly targetZoneIds: readonly string[];
    readonly targetAcres: number;
    readonly fieldAcres: number;
    readonly applicationMethod: ManureApplicationMethod;
    readonly yearIndex: number;
    readonly day: number;
    readonly distanceToWaterM?: number;
    readonly distanceToWellM?: number;
    readonly distanceToHouseM?: number;
    readonly hoursToIncorporation?: number;
    readonly workedFraction?: number;
  };
  /** True during the Dec 21–Apr 1 provisional winter ban (still books). */
  readonly winterBan: boolean;
  readonly setbackBreach: boolean;
  readonly warnings: readonly string[];
}

/**
 * Per-pen manure volume → zone-scoped spread: builds E's frozen
 * `applyManureToZones` input without touching its signature, and surfaces
 * the compliance gates (winter ban, frozen/saturated ground, setbacks) that
 * E prices through efficacy. Frozen ground blocks the same as the ban leg.
 */
export function penManureZoneSpread(input: {
  readonly speciesId: string;
  readonly head: number;
  readonly housing: HousingKind;
  readonly storageDays: number;
  readonly fieldId: string;
  readonly workOrderId: string;
  readonly targetZoneIds: readonly string[];
  readonly targetAcres: number;
  readonly fieldAcres: number;
  readonly applicationMethod: ManureApplicationMethod;
  readonly yearIndex: number;
  readonly day: number;
  readonly groundFrozen?: boolean;
  readonly groundSaturated?: boolean;
  readonly distanceToWaterM?: number;
  readonly distanceToWellM?: number;
  readonly distanceToHouseM?: number;
  readonly hoursToIncorporation?: number;
  readonly workedFraction?: number;
}): PenSpreadPlan {
  if (!Number.isFinite(input.storageDays) || input.storageDays <= 0) {
    throw new RangeError('storage days must be finite and positive');
  }
  if (input.targetZoneIds.length === 0) {
    throw new RangeError('at least one target zone is required');
  }
  const manureKg =
    penManureKgPerDay({
      speciesId: input.speciesId,
      head: input.head,
      housing: input.housing,
    }) * input.storageDays;
  if (!(manureKg > 0)) {
    throw new RangeError('pen produces no storable manure to spread');
  }
  const winterBan = isWithinProvisionalWinterManureBan(input.day);
  const setback = manureSetbackCheck({
    ...(input.distanceToWaterM === undefined
      ? {}
      : { distanceToWaterM: input.distanceToWaterM }),
    ...(input.distanceToWellM === undefined
      ? {}
      : { distanceToWellM: input.distanceToWellM }),
    ...(input.distanceToHouseM === undefined
      ? {}
      : { distanceToHouseM: input.distanceToHouseM }),
  });
  const warnings: string[] = [...setback.warnings];
  if (winterBan) warnings.push('winter_ban:Dec21-Apr1_efficacy_halved');
  if (input.groundFrozen === true || input.groundSaturated === true) {
    warnings.push('ground_block:frozen_or_saturated_do_not_spread');
  }
  const spreadInput: PenSpreadPlan['spreadInput'] = {
    fieldId: input.fieldId,
    workOrderId: input.workOrderId,
    speciesId: input.speciesId,
    manureKg,
    targetZoneIds: input.targetZoneIds,
    targetAcres: input.targetAcres,
    fieldAcres: input.fieldAcres,
    applicationMethod: input.applicationMethod,
    yearIndex: input.yearIndex,
    day: input.day,
    ...(input.distanceToWaterM === undefined
      ? {}
      : { distanceToWaterM: input.distanceToWaterM }),
    ...(input.distanceToWellM === undefined
      ? {}
      : { distanceToWellM: input.distanceToWellM }),
    ...(input.distanceToHouseM === undefined
      ? {}
      : { distanceToHouseM: input.distanceToHouseM }),
    ...(input.hoursToIncorporation === undefined
      ? {}
      : { hoursToIncorporation: input.hoursToIncorporation }),
    ...(input.workedFraction === undefined
      ? {}
      : { workedFraction: input.workedFraction }),
  };
  return {
    spreadInput,
    winterBan,
    setbackBreach: setback.breach,
    warnings,
  };
}

/* ---------------- Manure handling economics (explicitly unposted) ---------------- */

/** Spreader + tractor cost per stored tonne handled (cents, provisional). */
export const MANURE_EQUIPMENT_CENTS_PER_TONNE = 1_100;
/** Labour hours per stored tonne from stack to spreader (provisional). */
export const MANURE_LABOUR_HOURS_PER_TONNE = 0.4;
/** Haul cost per tonne-km to the spreading field (cents, provisional). */
export const MANURE_HAUL_CENTS_PER_TONNE_KM = 85;
/** Snow depth (cm) at or above which spreading is blocked without clearing. */
export const MANURE_SNOW_BLOCK_CM = 10;
/** Organic-N release shares by year after application (later-year value). */
export const MANURE_ORGANIC_N_RELEASE_SHARES = [0.6, 0.25, 0.15] as const;

/** Structured manure handling economics exchanged between grazing callers. */
export interface ManureHandlingEconomics {
  readonly manureKg: number;
  /** Equipment cost (cents) to load, haul and spread the stored volume. */
  readonly equipmentCostCents: number;
  /** Haul cost (cents) for the field distance. */
  readonly haulCostCents: number;
  readonly handlingCostCents: number;
  readonly equipmentHours: number;
  readonly labourHours: number;
  /** Organic-N (kg) released per year after application. */
  readonly organicNReleaseKg: readonly number[];
  /** True while the provisional winter ban, frozen ground or snow blocks. */
  readonly blocked: boolean;
  readonly setbackBreach: boolean;
  readonly warnings: readonly string[];
  readonly note: string;
}

// @lat: [[environmental-systems#Environmental systems#Waste handling]]
/**
 * Manure handling economics for a stored pen volume: equipment + time to
 * handle it, later-year organic-N release, and frozen/snow/setback blocks.
 * Pure and unposted — the tick keeps booking manure kilograms only (see the
 * not_modeled note on the tick); this prices the handling behind the
 * existing pen-manure path without changing any posting.
 */
export function manureHandlingEconomics(input: {
  readonly speciesId: string;
  readonly head: number;
  readonly housing: HousingKind;
  readonly storageDays: number;
  readonly distanceKm: number;
  readonly yearIndex: number;
  readonly day: number;
  readonly groundFrozen?: boolean;
  readonly snowCoverCm?: number;
  readonly totalNKg?: number;
  readonly labourRateCentsPerHour?: number;
  readonly distanceToWaterM?: number;
  readonly distanceToWellM?: number;
  readonly distanceToHouseM?: number;
}): ManureHandlingEconomics {
  const manureKg =
    penManureKgPerDay({
      speciesId: input.speciesId,
      head: input.head,
      housing: input.housing,
    }) * input.storageDays;
  if (!Number.isFinite(input.distanceKm) || input.distanceKm < 0) {
    throw new RangeError('distance must be finite and non-negative');
  }
  const tonnes = manureKg / 1000;
  const equipmentCostCents = Math.round(
    tonnes * MANURE_EQUIPMENT_CENTS_PER_TONNE,
  );
  const haulCostCents = Math.round(
    tonnes * input.distanceKm * MANURE_HAUL_CENTS_PER_TONNE_KM,
  );
  const labourRate = Math.max(0, input.labourRateCentsPerHour ?? 1800);
  const labourHours =
    Math.round(tonnes * MANURE_LABOUR_HOURS_PER_TONNE * 10) / 10;
  const handlingCostCents =
    equipmentCostCents + haulCostCents + Math.round(labourHours * labourRate);
  const totalN = input.totalNKg ?? Math.round(manureKg * 0.005 * 100) / 100;
  const organicNReleaseKg = MANURE_ORGANIC_N_RELEASE_SHARES.map(
    (share) => Math.round(totalN * share * 100) / 100,
  );
  const winterBan = isWithinProvisionalWinterManureBan(input.day);
  const setback = manureSetbackCheck({
    ...(input.distanceToWaterM === undefined
      ? {}
      : { distanceToWaterM: input.distanceToWaterM }),
    ...(input.distanceToWellM === undefined
      ? {}
      : { distanceToWellM: input.distanceToWellM }),
    ...(input.distanceToHouseM === undefined
      ? {}
      : { distanceToHouseM: input.distanceToHouseM }),
  });
  const warnings: string[] = [...setback.warnings];
  if (winterBan) warnings.push('winter_ban:Dec21-Apr1_handling_waits');
  if (input.groundFrozen === true)
    warnings.push('ground_block:frozen_do_not_spread');
  const snowCm = input.snowCoverCm ?? 0;
  if (snowCm >= MANURE_SNOW_BLOCK_CM)
    warnings.push('ground_block:snow_cover_do_not_spread');
  const blocked =
    winterBan || input.groundFrozen === true || snowCm >= MANURE_SNOW_BLOCK_CM;
  return {
    manureKg: Math.round(manureKg * 100) / 100,
    equipmentCostCents,
    haulCostCents,
    handlingCostCents,
    equipmentHours: Math.round(tonnes * 0.25 * 10) / 10,
    labourHours,
    organicNReleaseKg,
    blocked,
    setbackBreach: setback.breach,
    warnings,
    note: blocked
      ? 'handling waits: winter ban, frozen ground or snow blocks spreading'
      : 'stored volume priced: equipment, haul and later-year organic N',
  };
}

/* ---------------- 60+60 pair fixture: free-range vs indoor ---------------- */
export interface PairHerdLeg {
  readonly herdId: string;
  readonly housing: HousingKind;
  readonly head: number;
  readonly predatorProofed: boolean;
}

/** Structured pair leg result exchanged between grazing callers. */
export interface PairLegResult {
  readonly herdId: string;
  readonly housing: HousingKind;
  readonly endHead: number;
  readonly mortalityHead: number;
  readonly feedKg: number;
  readonly feedCostCents: number;
  /** Dozens sold, graded per housing. */
  readonly eggDozens: number;
  /** Grade label per housing (premium story is the point of the fixture). */
  readonly eggGrade: string;
  readonly eggRevenueCents: number;
  readonly vetCostCents: number;
  readonly ventilationCostCents: number;
  /** Livestock-value + cash contribution for the NAV additivity check. */
  readonly navContributionCents: number;
}

/** Structured pair fixture result exchanged between grazing callers. */
export interface PairFixtureResult {
  readonly range: PairLegResult;
  readonly confined: PairLegResult;
  readonly combinedNavContributionCents: number;
  /** True when the economics diverged (never identical legs). */
  readonly diverged: boolean;
}

/**
 * The acceptance-gate pair: free-range plus indoor layers on the same feed, using
 * the engine's own rates so the fixture mirrors tick behavior. Combined NAV is the
 * exact sum of the legs (additivity gate).
 */
export function runHousingPairFixture(input: {
  readonly days: number;
  readonly raidNights: number;
  readonly outbreakNights: number;
  readonly layerRationCentsPerKg?: number;
  readonly eggBaseCentsPerDozen?: number;
  readonly layerHeadValueCents?: number;
  readonly feedKgPerHeadDay?: number;
  readonly eggsPerHeadDay?: number;
  /** Crop-year day anchoring the layer feed-cost index; absent keeps 1.0. */
  readonly cropDay?: number;
}): PairFixtureResult {
  if (!Number.isSafeInteger(input.days) || input.days <= 0) {
    throw new RangeError('days must be a positive safe integer');
  }
  if (
    !Number.isSafeInteger(input.raidNights) ||
    input.raidNights < 0 ||
    input.raidNights > input.days
  ) {
    throw new RangeError('raid nights must be within the fixture days');
  }
  if (
    !Number.isSafeInteger(input.outbreakNights) ||
    input.outbreakNights < 0 ||
    input.outbreakNights > input.days
  ) {
    throw new RangeError('outbreak nights must be within the fixture days');
  }
  const feedPrice = input.layerRationCentsPerKg ?? 38;
  const eggBase = input.eggBaseCentsPerDozen ?? 320;
  const headValue = input.layerHeadValueCents ?? 800;
  const feedRate = input.feedKgPerHeadDay ?? 0.11;
  const layRate = input.eggsPerHeadDay ?? 0.85;
  // Layer feed-index variation: anchoring the fixture to a crop-year day
  // prices the ration on the seasonal index; unanchored runs keep 1.0.
  const feedIndex =
    input.cropDay === undefined ? 1 : layerFeedIndex(input.cropDay);

  const runLeg = (
    leg: PairHerdLeg,
    eggCentsPerDozen: number,
    eggGrade: string,
  ): PairLegResult => {
    let head = leg.head;
    let mortalityHead = 0;
    let feedKg = 0;
    let eggs = 0;
    let vetCents = 0;
    let ventilationCents = 0;
    for (let dayIndex = 0; dayIndex < input.days; dayIndex += 1) {
      const raidNight = dayIndex < input.raidNights;
      const outbreakNight = dayIndex < input.outbreakNights;
      if (
        raidNight &&
        leg.housing === 'range' &&
        !leg.predatorProofed &&
        head > 0
      ) {
        // Same take as the livestock tick (`FOX_RAID` notice math), from the
        // published free-range matrix row.
        const taken = Math.max(
          1,
          Math.ceil(
            head * HOUSING_GUIDE_MATRIX.freerange.predationTakeSharePerNight,
          ),
        );
        head -= taken;
        mortalityHead += taken;
      }
      if (outbreakNight && leg.housing === 'confined' && head > 0) {
        // Same rate as the confined outbreak leg of the livestock tick.
        const lost =
          head * HOUSING_GUIDE_MATRIX.confinement.diseaseMortalityPerDay;
        const taken = Math.min(head, lost);
        head -= taken;
        mortalityHead += taken;
      }
      const ration =
        feedRate *
        (leg.housing === 'range'
          ? HOUSING_GUIDE_MATRIX.freerange.feedMultiplier
          : 1);
      feedKg += head * ration;
      eggs += head * layRate;
      const vetRate =
        BASE_VET_CENTS_PER_HEAD_DAY *
        (leg.housing === 'range'
          ? 1 - HOUSING_GUIDE_MATRIX.freerange.nightHealthBonus
          : 1);
      vetCents += head * vetRate;
      if (leg.housing === 'confined') {
        ventilationCents += head * INDOOR_VENTILATION_CENTS_PER_HEAD_DAY;
      }
    }
    const endHead = Math.round(head * 1000) / 1000;
    const eggDozens = eggs / 12;
    const eggRevenueCents = Math.round(eggDozens * eggCentsPerDozen);
    const feedCostCents = Math.round(feedKg * feedPrice * feedIndex);
    const vetCostCents = Math.round(vetCents);
    const ventilationCostCents = Math.round(ventilationCents);
    const navContributionCents =
      Math.round(endHead * headValue) +
      eggRevenueCents -
      feedCostCents -
      vetCostCents -
      ventilationCostCents;
    return {
      herdId: leg.herdId,
      housing: leg.housing,
      endHead,
      mortalityHead: Math.round(mortalityHead * 1000) / 1000,
      feedKg: Math.round(feedKg * 1000) / 1000,
      feedCostCents,
      eggDozens: Math.round(eggDozens * 1000) / 1000,
      eggGrade,
      eggRevenueCents,
      vetCostCents,
      ventilationCostCents,
      navContributionCents,
    };
  };

  const range = runLeg(
    {
      herdId: 'H-RANGE-60',
      housing: 'range',
      head: 60,
      predatorProofed: false,
    },
    Math.round(eggBase * eggPremiumMultiplierFor('freerange')),
    'free-range grade A (premium)',
  );
  const confined = runLeg(
    {
      herdId: 'H-HOUSE-60',
      housing: 'confined',
      head: 60,
      predatorProofed: false,
    },
    eggBase,
    'indoor grade A (standard)',
  );
  return {
    range,
    confined,
    combinedNavContributionCents:
      range.navContributionCents + confined.navContributionCents,
    diverged:
      range.navContributionCents !== confined.navContributionCents &&
      range.eggRevenueCents !== confined.eggRevenueCents &&
      range.mortalityHead !== confined.mortalityHead,
  };
}

/* ---------------- Herd fire/spill incident consumption (explicit only) ----------------
 *
 * Engine-owned persisted damage/contamination writes down health, condition
 * score, feed reserves and lot grade each tick, with a bounded residual history
 * carried forward. Severity comes only from the incident seam (`species-husbandry.ts`):
 * never infer it from manure, litter, grazing, minerals, predation or smoke.
 */

/** Health points debited per persisted incident severity point per tick. */
export const HERD_INCIDENT_TICK_HEALTH_PER_POINT = 0.2;
/** Bound on retained per-herd incident residual history entries. */
export const HERD_INCIDENT_TICK_HISTORY_CAP = 8;

/** Persisted incident damage consumed by one tick. */
export interface HerdIncidentDamage {
  /** Persisted fire damage points (0..100); absent means none. */
  readonly fireDamage?: number;
  /** Persisted spill contamination points (0..100); absent means none. */
  readonly spillContamination?: number;
  /** Bounded residual history carried from prior ticks. */
  readonly history?: readonly number[];
}

/** One tick of incident consumption exchanged between grazing callers. */
export interface HerdIncidentConsumption {
  readonly healthDebit: number;
  readonly conditionDebit: number;
  readonly feedLossKg: number;
  readonly gradeWriteDownShare: number;
  readonly residualFireDamage: number;
  readonly residualSpillContamination: number;
  readonly history: readonly number[];
}

function clampIncidentPoints(value: number | undefined): number {
  if (!Number.isFinite(value ?? 0) || (value ?? 0) <= 0) return 0;
  return Math.max(0, Math.min(100, value as number));
}

/**
 * Consumes one tick of persisted herd fire/spill damage: health, condition
 * and feed reserves write down from the explicit severity, and sale lots
 * carry the grade write-down share. Residuals decay 25% per tick with a
 * bounded history; a fully decayed incident clears to zero.
 */
export function consumeHerdIncidentTick(
  damage: HerdIncidentDamage,
): HerdIncidentConsumption {
  const fire = clampIncidentPoints(damage.fireDamage);
  const spill = clampIncidentPoints(damage.spillContamination);
  const severity = Math.max(0, Math.min(100, fire + spill));
  if (severity <= 0) {
    return {
      healthDebit: 0,
      conditionDebit: 0,
      feedLossKg: 0,
      gradeWriteDownShare: 0,
      residualFireDamage: 0,
      residualSpillContamination: 0,
      history: damage.history ?? [],
    };
  }
  const residualFireDamage = Math.round(Math.max(0, fire * 0.75) * 100) / 100;
  const residualSpillContamination =
    Math.round(Math.max(0, spill * 0.75) * 100) / 100;
  const history = [...(damage.history ?? []), severity].slice(
    -HERD_INCIDENT_TICK_HISTORY_CAP,
  );
  return {
    healthDebit:
      Math.round(severity * HERD_INCIDENT_TICK_HEALTH_PER_POINT * 100) / 100,
    conditionDebit: Math.round(severity * 0.01 * 100) / 100,
    feedLossKg: Math.round(severity * 0.5 * 100) / 100,
    gradeWriteDownShare:
      Math.round(Math.min(0.5, severity / 200) * 1000) / 1000,
    residualFireDamage,
    residualSpillContamination,
    history,
  };
}

/**
 * Live consumer for the incident grade write-down: derives the share from the
 * herd's persisted fire/spill severity (never a caller label) so a minted sale
 * lot can price the damage instead of publishing a share nobody applies.
 * Owner: grazing; Sync: uses the same incident curve as `consumeHerdIncidentTick`.
 */
export function incidentGradeWriteDownShare(herd: {
  readonly incident?: {
    readonly kind?: string;
    readonly severityPoints?: number;
  } | null;
}): number {
  const incident = herd.incident;
  if (incident === undefined || incident === null) return 0;
  const points = Number.isFinite(incident.severityPoints)
    ? Math.max(0, Math.min(100, incident.severityPoints as number))
    : 0;
  if (points <= 0) return 0;
  return consumeHerdIncidentTick(
    incident.kind === 'fire'
      ? { fireDamage: points }
      : { spillContamination: points },
  ).gradeWriteDownShare;
}
