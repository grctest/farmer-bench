/** Models colony health, forage, pollination services, honey production, and contracts. */
export {
  APIARY_BLOOM_CALENDAR,
  apiaryWinterSurvivors,
  CALIBRATED_APIARY,
  surplusHoneyRevenueCentsPerHive,
} from './calibrated-livestock.ts';

import { PHASES_PER_DAY, runDayFromCalendarDate } from '../core/calendar.ts';
import { uniqueNoticeId } from '../core/ids.ts';
import { rngPhaseCoordinate, uniform } from '../core/rng.ts';
import {
  POLLINATION_BOOKING_FEE_SHARE,
  pollinationDepositPostedCents,
  pollinationDepositRefundOnceKey,
  pollinationSettlementOnceKey,
} from './apiary-booking-fee.ts';
import {
  contractBloomSpray,
  FORAGE_DEARTH_GRACE_TICKS,
  FORAGE_DEARTH_HEALTH_PER_TICK,
  splitGate,
} from './apiary-gates.ts';
import {
  type ApiaryGeographyBasis,
  assessHiveSiting,
  beekeeperFallout,
  bloomBonusForField,
  buyerStandingPremiumPct,
  buyerStandingPriceMultiplier,
  colonyDisposalGrade,
  FORAGE_DEARTH_FLOOR,
  MITE_GROWTH_HEALTH_FLOOR,
  settlementForageIndex,
  SMOKE_TAINT_ONSET_INDEX,
  varroaGrowthFactor,
  varroaSeasonFactor,
} from './apiary-quality.ts';
import { MITE_HEALTH_DEBIT_THRESHOLD } from './bees-mite-constants.ts';
import { settleApiaryWinterAndStorage } from './bees-winter-storage.ts';
import {
  APIARY_BLOOM_CALENDAR,
  apiaryWinterSurvivors,
  CALIBRATED_APIARY,
  calibratedPollinationFeeCentsPerHive,
  calibratedWinterRationKg,
  winterLossFraction,
} from './calibrated-livestock.ts';
import type { SimClock } from './clock.ts';
import {
  nearestSensitiveNeighbour,
  postCustomWorkStanding,
  recordNeighbourComplaint,
} from './community.ts';
import { droughtActiveForState, isEventActive } from './events.ts';
import {
  accountBalanceCents,
  type LedgerState,
  postLedgerEntry,
  postOnceKeyedLedgerEntry,
} from './ledger.ts';
import { stageForGdd } from './phenology.ts';
import {
  CROP_POLLINATION,
  POLLINATION_EFFECT_SENSITIVITY,
} from './pollination-crops.ts';
import { COUNTERPARTY } from './reputation.ts';
import {
  type ApiaryBuyerStandingState,
  derivedApiaryBuyerStanding,
  withDerivedApiaryStanding,
} from './specialty-contracts.ts';
import { pollinatorNoticeActive } from './sprayer-hygiene.ts';
import type { FarmState } from './state/types.ts';
import { systemSeed } from './system-seed.ts';
import { droughtSeverityForState } from './water-rights.ts';
import {
  driftDepositionFactor,
  driftSetbackDistanceM,
  fieldLocationFromId,
  weatherForRunDay,
} from './weather.ts';
/** Peak-season gain on the catalog mite growth rate so neglect reaches damage thresholds. */
export const MITE_SEASONAL_GAIN = 26;
/** Health points lost per tick once a colony crosses the mite damage gate. */
export const MITE_HEALTH_DEBIT_PER_TICK = 0.5;
/** Nectar multiplier applied to a placed colony outside calibrated wildflower windows. */
export const WILDFLOWER_GAP_FACTOR = 0.55;
/** Health/population debit per tick once a winter colony's feed reserve hits zero. */
export const WINTER_STARVATION_HEALTH_PER_TICK = 0.25;
/** Bounded number of tick-level starvation debits before the window settlement takes over. */
export const WINTER_STARVATION_GRACE_TICKS = 28;
/** Water litres a colony draws per tick; an empty reserve costs health and nectar. */
export const COLONY_WATER_L_PER_TICK = 1;
/** Implicit reserve granted to a colony whose water has never been recorded. */
export const COLONY_WATER_DEFAULT_L = 4;
/** Health points lost per tick while a colony's water reserve is empty. */
export const COLONY_WATER_STRESS_HEALTH_PER_TICK = 0.5;
/** Nectar multiplier on a dehydrated colony. */
export const COLONY_WATER_STRESS_NECTAR_FACTOR = 0.5;
export const DROUGHT_DEARTH_SEVERITY = 0.6;
export const WATER_HAUL_CENTS_PER_L = 2;
/**
 * One winter-ration basis for the apiary tick, feed tool and feed ETA. The
 * calibrated 60 lb/hive reserve is authoritative; the catalog's
 * `winter_feed_target_kg` is advisory observation only and never overrides it.
 */
export function winterFeedRationKg(_targetKg: number | undefined): number {
  return calibratedWinterRationKg();
}
/** Share of accumulated smoke taint removed by one clean-store action. */
export const SMOKE_TAINT_MITIGATION_PCT = 25;
/** Structured colony state exchanged between bees callers. */
export interface ColonyState {
  readonly id: string;
  readonly healthPct: number;
  readonly population: number;
  readonly honeyKg: number;
  readonly miteLevel: number;
  waterL?: number;
  readonly chemicalResidueViolation?: boolean;
}

/** Per-tick water draw and the stress it imposes on a colony. */
export interface ColonyWaterUse {
  readonly waterL: number;
  readonly nectarFactor: number;
  readonly healthLoss: number;
  readonly stressed: boolean;
}

/** Draws one tick of water from a colony reserve, failing closed when empty. */
export function consumeColonyWater(colony: ColonyState): ColonyWaterUse {
  const reserve = colony.waterL ?? COLONY_WATER_DEFAULT_L;
  const drawn = Math.min(Math.max(0, reserve), COLONY_WATER_L_PER_TICK);
  const stressed = drawn < COLONY_WATER_L_PER_TICK;
  return {
    waterL: Math.max(0, reserve - drawn),
    nectarFactor: stressed ? COLONY_WATER_STRESS_NECTAR_FACTOR : 1,
    healthLoss: stressed ? COLONY_WATER_STRESS_HEALTH_PER_TICK : 0,
    stressed,
  };
}

/** Water fields published for the apiary observation of one colony. */
export function colonyWaterObservation(colony: ColonyState): {
  readonly waterL: number;
  readonly waterStressed: boolean;
} {
  const reserve = colony.waterL ?? COLONY_WATER_DEFAULT_L;
  return {
    waterL: Math.max(0, reserve),
    waterStressed: reserve < COLONY_WATER_L_PER_TICK,
  };
}

declare module './observe.ts' {
  interface ApiaryObservation {
    readonly waterL?: number;
    readonly waterStressed?: boolean;
  }
}

export function colonyWaterHaulCostCents(quantityL: number): number {
  if (!Number.isFinite(quantityL) || quantityL <= 0) return 0;
  const litres = Math.min(COLONY_WATER_DEFAULT_L * 75, quantityL);
  return Math.round(litres * WATER_HAUL_CENTS_PER_L);
}

/** Structured mite treatment state exchanged between bees callers. */
export interface MiteTreatmentState {
  readonly startedAtTick: number;
  readonly startingMiteLevel: number;
  readonly accumulatedMiteGrowth: number;
  readonly immediateKnockdownApplied: boolean;
}
/** Named apiary placement variant used across bees. */

export type ApiaryPlacement = 'yard' | 'near_bloom' | 'spray_adjacent';
/** Fallback near-bloom placement factor when the apiary catalog is unavailable. */
export const DEFAULT_NEAR_BLOOM_PLACEMENT_FACTOR = 1.15;

/** Single source of truth for the forage multiplier of an apiary placement. */
export function apiaryPlacementFactor(
  site: ApiaryPlacement,
  catalogNearBloomFactor?: number | undefined,
): number {
  if (site !== 'near_bloom') return 1;
  return Number.isFinite(catalogNearBloomFactor)
    ? (catalogNearBloomFactor as number)
    : DEFAULT_NEAR_BLOOM_PLACEMENT_FACTOR;
}

/** Checks whether a value names one of the supported apiary placements. */
export function isApiaryPlacement(value: string): value is ApiaryPlacement {
  return (
    value === 'yard' || value === 'near_bloom' || value === 'spray_adjacent'
  );
}

export const BEE_DRIFT_STANDOFF_M: Readonly<Record<ApiaryPlacement, number>> = {
  yard: 1200,
  near_bloom: 450,
  spray_adjacent: 90,
};

// @lat: [[livestock#Livestock and apiary#Apiary]]
export function beeDriftExposureFactor(input: {
  readonly seed: string;
  readonly yearIndex: number;
  readonly day: number;
  readonly colonyId: string;
  readonly windMs: number;
  readonly windDirectionDeg: number;
  readonly sourceFieldId: string;
  readonly placement: string | undefined;
  readonly severity?: number | undefined;
}): number {
  if (
    !Number.isFinite(input.windMs) ||
    !Number.isFinite(input.windDirectionDeg) ||
    input.sourceFieldId.length === 0
  ) {
    return 0;
  }
  const standoffM =
    BEE_DRIFT_STANDOFF_M[(input.placement ?? 'yard') as ApiaryPlacement] ??
    BEE_DRIFT_STANDOFF_M.yard;
  const bufferM = driftSetbackDistanceM({
    baseBufferM: 30,
    windMs: input.windMs,
  });
  const sourceM = fieldLocationFromId(input.sourceFieldId);
  const jitterDeg =
    (uniform(
      input.seed,
      'apiary',
      input.day,
      rngPhaseCoordinate(
        input.yearIndex,
        'drift_geometry',
        'hive',
        input.colonyId,
      ),
      0,
    ) -
      0.5) *
    60;
  const bearingDeg = (((input.windDirectionDeg + jitterDeg) % 360) + 360) % 360;
  const bearingRad = (bearingDeg * Math.PI) / 180;
  const targetM = {
    xM: sourceM.xM + Math.sin(bearingRad) * standoffM,
    yM: sourceM.yM + Math.cos(bearingRad) * standoffM,
  };
  const deposition = driftDepositionFactor({
    windMs: input.windMs,
    windDirectionDeg: input.windDirectionDeg,
    sourceM,
    targetM,
    bufferM,
  });
  const severity =
    input.severity === undefined ? 1 : Math.max(0, Math.min(1, input.severity));
  return (
    Math.round(Math.max(0, Math.min(1, deposition * severity)) * 1000) / 1000
  );
}

/** Structured apiary state exchanged between bees callers. */
export interface ApiaryState {
  readonly colony: ColonyState;
  readonly valueCents: number;
  readonly placement?: ApiaryPlacement;
  readonly placementFactor?: number;
  readonly placementConfigured?: boolean;
  readonly lastDriftExposureOrdinal?: number;
  readonly queenStatus?: 'queenright' | 'queenless' | 'recovering';
  readonly requeenUntilTick?: number;
  readonly queenPopulationRecoveryCap?: number;
  readonly syrupReserveKg?: number;
  readonly syrupReserveValueCents?: number;
  readonly winterFeedDeficitKg?: number;
  /** Feed ETA: ticks of winter reserve remaining at the daily ration. */
  readonly beeFeedTicksRemaining?: number;
  readonly miteTreatment?: MiteTreatmentState;
  readonly honeyWithdrawalUntilTick?: number;
  /** Last graded honey quality retained for pricing and buyer checks. */
  readonly honeyGrade?: 'A' | 'B' | 'C' | 'processing';
  readonly honeyMoisturePct?: number;
  readonly honeyFloralPurityPct?: number;
  /** Persisted honey-buyer standing, updated by delivery and residue history. */
  readonly buyerStanding?: ApiaryBuyerStandingState;
  /** Bounded chain-of-custody audit rows for extracted honey lots. */
  readonly chainAudit?: readonly ApiaryChainAuditRecordState[];
  /** Winter-loss settlement year marker (one charge per colony-year). */
  readonly winterLossAppliedYearIndex?: number;
  /** Spring survivor count published by the winter settlement. */
  readonly springSurvivors?: number;
  /** Ticks a colony has spent with an empty feed reserve in winter. */
  readonly starvationTicks?: number;
  /** Bounded 0..1 honey/value penalty from hazardous siting and drift. */
  readonly sitingHazardFactor?: number;
  /** Bounded 0..1 drift-exposure factor from the last spray pass. */
  readonly driftExposureFactor?: number;
  /** Cumulative smoke taint (percent) acquired on smoke-restricted days. */
  readonly smokeTaintPct?: number;
  /** One-shot taint removed by a clean-store/ventilation action. */
  readonly smokeTaintMitigationPct?: number | undefined;
  /** Rolling storage conditions accumulated from weather each tick. */
  readonly storageTempC?: number;
  readonly storageHumidityPct?: number;
  readonly storageDays?: number;
  readonly storedGrade?: 'A' | 'B' | 'C' | 'processing';
  readonly storageLossPct?: number;
  /** Landscape-derived siting basis; never copied from caller geography labels. */
  readonly geographyBasis?: ApiaryGeographyBasis;
  /** Bounded ticks of mid-season forage dearth used for starvation debits. */
  readonly forageDearthTicks?: number;
  /** Phase key that the direct-charge chore counter belongs to. */
  readonly chorePhaseKey?: string;
  /** Direct-charge apiary chores already performed in this phase. */
  readonly choreCount?: number;
  /** Date of the last successful honey harvest, limiting processing to once per day. */
  readonly lastHoneyHarvestYearIndex?: number;
  readonly lastHoneyHarvestDay?: number;
}

export {
  SPLIT_MIN_POPULATION,
  SPLIT_MIN_SYRUP_KG,
} from './apiary-gates.ts';
/** Landscape-derived geography shared with placement math. */
export type { ApiaryGeographyBasis } from './apiary-quality.ts';

/** Mite load above which a colony carries material winter-loss risk. */
export const WINTER_RISK_MITE_THRESHOLD = 0.25;

/** Banded winter-loss risk derived from persisted colony and store seam state. */
export type WinterRiskBand = 'low' | 'medium' | 'high';

/** Bounded winter-loss risk from feed reserve, recorded deficit, mites and survivors. */
export function deriveWinterRisk(entry: ApiaryState): WinterRiskBand {
  const reserveKg = (entry.syrupReserveKg ?? 0) + entry.colony.honeyKg;
  const dearth = (entry.forageDearthTicks ?? 0) > FORAGE_DEARTH_GRACE_TICKS;
  const feedShort =
    reserveKg <= 0 || (entry.winterFeedDeficitKg ?? 0) > 0 || dearth;
  const mites = entry.colony.miteLevel > WINTER_RISK_MITE_THRESHOLD;
  const survivors =
    entry.springSurvivors !== undefined && entry.springSurvivors <= 0;
  const score = Number(feedShort) + Number(mites) + Number(survivors);
  return score >= 2 ? 'high' : score === 1 ? 'medium' : 'low';
}

/** One honey chain-of-custody audit row. */
export interface ApiaryChainAuditRecordState {
  readonly id: string;
  readonly lotId: string;
  readonly stage: 'extraction' | 'storage' | 'delivery' | 'residue_test';
  readonly status: 'pass' | 'fail' | 'waived';
  readonly yearIndex: number;
  readonly day: number;
  readonly note?: string;
}

/** Structured apiary pollination contract exchanged between bees callers. */
export interface ApiaryPollinationContract {
  readonly id: string;
  readonly yearIndex: number;
  readonly startDay: number;
  readonly endDay: number;
  readonly feeCentsPerHive: number;
  readonly colonyIds: readonly string[];
  readonly acceptedYearIndex: number;
  readonly acceptedDay: number;
  readonly status: 'accepted' | 'settled';
  /** Risk label advertised on the offer, retained to check the settled basis. */
  readonly settlementRisk?: string;
  readonly acres?: number;
  readonly requiredHives?: number;
  readonly coverageShortfall?: number;
  readonly fulfilledColonies?: number;
  readonly settlementCents?: number;
  readonly settlementKind?: 'delivery' | 'booking';
  readonly feeFactor?: number;
  readonly pollinationDelivered?: boolean;
  readonly settlementNote?: string;
  /**
   * `rent-out` is a fee the farm earns, `rent-in` a fee it pays, and
   * `internal` a pollination service on the farm's own field with its own
   * colonies, where no fee changes hands.
   */
  readonly direction?: 'rent-in' | 'rent-out' | 'internal';
  /**
   * Who is on the other side of the pollination contract. The farm is the
   * beekeeper in this market and its own colonies pollinate its own fields
   * (an internal service, see `pollinationContractIsInternal`), so the named
   * counterparty is the district beekeeper neighbour the apiary coordinates
   * with for standing and bloom-spray warnings.
   */
  readonly counterpartyId?: string;
  readonly counterpartyName?: string;
  readonly fieldId?: string;
  readonly cropId?: string;
  readonly bloomSpray?: boolean;
  readonly sprayOrderId?: string;
  /** Number of days inside the window when a target field was actually flowering. */
  readonly bloomOverlapDays?: number;
  /** Number of days inside the window when the target stand was flowering at all. */
  readonly standFloweringDays?: number;
  /** Human-readable basis for the settlement (bloom, forage, coordination). */
  readonly deliveryBasis?: string;
  readonly beekeeperFeeDockShare?: number;
  readonly feePosted?: boolean;
  readonly feeDepositCents?: number;
  readonly settlementRiskFactor?: number;
  readonly depositAppliedCents?: number;
}

/** Structured bee update exchanged between bees callers. */
export interface BeeUpdate {
  readonly nectarFlow: number;
  readonly miteGrowth: number;
  readonly mortalityRate: number;
  readonly forageWeather?: number;
}

/** Advances a colony by one day. */
export function updateColony(
  colony: ColonyState,
  update: BeeUpdate,
): ColonyState {
  const population = Math.max(
    0,
    Math.round(colony.population * (1 - update.mortalityRate)),
  );
  const honeyKg =
    colony.honeyKg +
    update.nectarFlow *
      (population / 10000) *
      (colony.healthPct / 100) *
      (update.forageWeather ?? 1);
  const healthFeedback = Math.max(
    MITE_GROWTH_HEALTH_FLOOR,
    1 - colony.healthPct / 100,
  );
  const miteLevel = Math.min(
    1,
    colony.miteLevel + update.miteGrowth * healthFeedback,
  );
  const healthPct =
    population <= 0
      ? 0
      : miteLevel > MITE_HEALTH_DEBIT_THRESHOLD
        ? Math.max(0, colony.healthPct - MITE_HEALTH_DEBIT_PER_TICK)
        : Math.min(100, colony.healthPct + 1);
  return { ...colony, population, honeyKg, miteLevel, healthPct };
}

/** Returns pollination contribution score. */
export function pollinationContribution(colony: ColonyState): number {
  return colony.healthPct * colony.population;
}

/**
 * Pollination offer fee per hive for one year: the calibrated fee with a seeded
 * ±10% bid factor. Purpose: the offer quote and its inputs are an exported
 * engine symbol (BEE-A1), not a tool-local formula. Owner: apiary/bees.
 */
export function pollinationOfferFeeCentsPerHive(
  seed: string,
  yearIndex: number,
): number {
  const bidFactor =
    seed.length > 0
      ? 0.9 + uniform(seed, 'apiary', yearIndex, 'pollination-bid', 0) * 0.2
      : 1;
  return Math.max(
    1,
    Math.round(calibratedPollinationFeeCentsPerHive() * bidFactor),
  );
}

/** Bumper-flow honey waits in booked storage or sells at an oversupply discount. */

/** Carryover dry-storage cost per lb per week (provisional). */
export const HONEY_CARRYOVER_STORAGE_CENTS_PER_LB_WEEK = 3;

/** Late-sale discount share on honey the channel and store cannot take. */
export const HONEY_OVERSUPPLY_DISCOUNT_SHARE = 0.25;

/** Share of the contract fee retained when no field pollination was delivered. */
export { POLLINATION_BOOKING_FEE_SHARE } from './apiary-booking-fee.ts';

export const POLLINATION_SETTLEMENT_RISK_FACTORS: Readonly<
  Record<string, number>
> = {
  'crop in bloom': 1,
  'calendar bloom fallback': 0.9,
  'nectar season fallback': 0.8,
  'projected window elapsed': 0.6,
};

export function pollinationSettlementRiskFactor(
  risk: string | undefined,
): number {
  // A missing risk is unknown, never a perfect bloom: fail closed to the
  // lowest published factor instead of paying the best one.
  if (risk === undefined) return 0.6;
  const exact = POLLINATION_SETTLEMENT_RISK_FACTORS[risk];
  if (exact !== undefined) return exact;
  if (risk.startsWith('projected bloom from ')) return 0.85;
  return 0.75;
}

/**
 * Delivered-evidence risk factor: the share of the target stand's flowering
 * days inside the contract window that contracted colonies actually
 * overlapped. Purpose: the offer-time projection label is disclosure only; a
 * delivered contract is priced by what the field recorded (full bloom overlap
 * pays 1.0, no overlap settles booking-only), and a contract with no label
 * cannot out-earn a labelled one because the label is never read here.
 */
export function pollinationDeliveredRiskFactor(input: {
  readonly bloomOverlapDays: number;
  readonly standFloweringDays: number;
}): number {
  if (input.standFloweringDays <= 0) return 1;
  return Math.max(
    0,
    Math.min(1, input.bloomOverlapDays / input.standFloweringDays),
  );
}

/** Colony health lost to an unplanned hive move (logged stress). */
export const UNPLANNED_HIVE_MOVE_HEALTH_LOSS = 3;

/** Colony health lost to a planned night move worked in daylight. */
export const DAYLIGHT_NIGHT_MOVE_HEALTH_LOSS = 1;

/** Netback of one honey lot against the weekly buyer channel and store. */
export interface HoneyOversupplyOutcome {
  /** Pounds the channel clears this week at full price. */
  readonly withinCapLb: number;
  /** Excess pounds waiting in booked storage (carryover cost applies). */
  readonly storedLb: number;
  /** Excess pounds with nowhere to go (oversupply discount applies). */
  readonly discountedLb: number;
  readonly storageCostCents: number;
  readonly discountCents: number;
  readonly grossCents: number;
  readonly netCents: number;
  readonly note: string;
}

/** Prices a bumper flow: cap at full price, store the rest, discount the remainder. */
export function resolveHoneyOversupply(input: {
  readonly harvestedLb: number;
  readonly channelCapLb: number;
  readonly priceCentsPerLb: number;
  readonly storageBookedLb?: number | undefined;
  readonly weeksCarried?: number | undefined;
}): HoneyOversupplyOutcome {
  for (const [label, value] of [
    ['harvested pounds', input.harvestedLb],
    ['channel cap pounds', input.channelCapLb],
    ['price cents per lb', input.priceCentsPerLb],
  ] as const) {
    if (!Number.isSafeInteger(value) || value < 0) {
      throw new RangeError(`${label} must be a non-negative safe integer`);
    }
  }
  const storageBookedLb = input.storageBookedLb ?? 0;
  const weeksCarried = input.weeksCarried ?? 1;
  if (!Number.isSafeInteger(storageBookedLb) || storageBookedLb < 0) {
    throw new RangeError('booked storage must be a non-negative safe integer');
  }
  if (!Number.isSafeInteger(weeksCarried) || weeksCarried < 0) {
    throw new RangeError('weeks carried must be a non-negative safe integer');
  }
  const withinCapLb = Math.min(input.harvestedLb, input.channelCapLb);
  const excessLb = input.harvestedLb - withinCapLb;
  const storedLb = Math.min(excessLb, storageBookedLb);
  const discountedLb = excessLb - storedLb;
  const storageCostCents =
    storedLb * weeksCarried * HONEY_CARRYOVER_STORAGE_CENTS_PER_LB_WEEK;
  const discountCents = Math.round(
    discountedLb * input.priceCentsPerLb * HONEY_OVERSUPPLY_DISCOUNT_SHARE,
  );
  const grossCents = input.harvestedLb * input.priceCentsPerLb;
  return {
    withinCapLb,
    storedLb,
    discountedLb,
    storageCostCents,
    discountCents,
    grossCents,
    netCents: grossCents - storageCostCents - discountCents,
    note:
      discountedLb > 0
        ? 'bumper flow above buyer capacity discounts without storage planning'
        : 'channel and booked store clear the bumper flow',
  };
}

export {
  type ApiaryBuyerStandingState,
  derivedApiaryBuyerStanding,
  honeyOversupplyDiscountForSale,
  withDerivedApiaryStanding,
  withHoneyOversupplyOnLot,
} from './specialty-contracts.ts';
import { HARVEST_SUMMARY_RETENTION_YEARS } from './harvest-summary.ts';

/** Stress of one hive move, applied through existing colony health. */
export interface HiveMoveStress {
  /** Colony health points lost to the move. */
  readonly healthLoss: number;
  readonly note: string;
}

/** Unbriefed moves stress colonies; daylight work on a night move costs another point. */
export function hiveMoveStress(input: {
  readonly planned: boolean;
  readonly nightMove?: boolean | undefined;
  readonly phase?: string | undefined;
}): HiveMoveStress {
  if (!input.planned) {
    return {
      healthLoss: UNPLANNED_HIVE_MOVE_HEALTH_LOSS,
      note: 'hives moved with no briefed plan: colonies stressed',
    };
  }
  if (
    input.nightMove === true &&
    input.phase !== undefined &&
    input.phase !== 'evening' &&
    input.phase !== 'night'
  ) {
    return {
      healthLoss: DAYLIGHT_NIGHT_MOVE_HEALTH_LOSS,
      note: 'planned night move worked in daylight: foragers lost',
    };
  }
  return { healthLoss: 0, note: 'briefed move: colonies travel clean' };
}

/**
 * Yield sensitivity bands keyed by the catalog `pollination_effect` flag.
 * Re-exported from the shared pollination-crop authority.
 */
export { POLLINATION_EFFECT_SENSITIVITY };

// @lat: [[crops#Crops and soil#Planting timing and weather losses]]
/** Sensitivity published by a catalog pollination effect, if it has one.
 *
 * ADVISORY observability mapping only: the live pollination yield effect is
 * `pollinationFactor`. Do not apply this sensitivity as a second multiplier.
 */
export function pollinationSensitivityForEffect(
  effect: string | null | undefined,
): number | undefined {
  if (effect === null || effect === undefined) return undefined;
  return POLLINATION_EFFECT_SENSITIVITY[
    effect as keyof typeof POLLINATION_EFFECT_SENSITIVITY
  ];
}

/** Returns the configured hive density for a crop, or zero when it has no requirement. */
export function requiredHivesPerAcre(cropId: string): number {
  return CROP_POLLINATION[cropId]?.[0] ?? 0;
}

/**
 * Hive requirement for one flowering field: the published per-acre density
 * times the field's acres, compared with the hives actually effective there.
 * A per-acre rate is never compared against a total hive count.
 */
export function pollinationHiveDeficit(input: {
  readonly cropId: string;
  readonly acres: number;
  readonly effectiveHives: number;
}): {
  readonly requiredHivesPerAcre: number;
  readonly requiredHives: number;
  readonly deficit: boolean;
} {
  const perAcre = requiredHivesPerAcre(input.cropId);
  const requiredHives = Math.ceil(perAcre * Math.max(0, input.acres));
  return {
    requiredHivesPerAcre: perAcre,
    requiredHives,
    deficit: input.effectiveHives < requiredHives,
  };
}

/** Returns how strongly a crop's yield responds to pollination. */
export function pollinationSensitivity(cropId: string): number {
  return CROP_POLLINATION[cropId]?.[1] ?? 0;
}

/**
 * Advisory bloom-spray/apiary conflict for a flowering pollination-dependent
 * crop. Purpose: observation and spray-planning tools surface the risk without
 * blocking the order. Owner: bees/pollination seam. Sync: mirrors the harvest
 * bee-hazard rule (insecticide plus foraging colonies) in crop-completion.
 */
export function bloomSprayHiveRisk(input: {
  readonly cropId: string;
  readonly effectiveHives: number;
  readonly sprayedAtBloom: boolean;
}): boolean {
  return (
    pollinationSensitivity(input.cropId) > 0 &&
    input.sprayedAtBloom &&
    input.effectiveHives > 0
  );
}

/** Converts a calendar month/day to its one-based March-origin crop-year run day. */
export function calendarMonthDayToRunDay(month: number, day: number): number {
  return runDayFromCalendarDate(month, day);
}

/** True when a one-based run day falls inside a possibly year-wrapping window. */
export function inSeasonWindow(
  day: number,
  startDay: number,
  endDay: number,
): boolean {
  return startDay <= endDay
    ? day >= startDay && day <= endDay
    : day >= startDay || day <= endDay;
}

/** True when a calendar day falls inside any calibrated bloom window. */
export function apiaryBloomActive(day: number): boolean {
  if (!Number.isSafeInteger(day) || day < 1 || day > 365) return false;
  return APIARY_BLOOM_CALENDAR.some((window) => {
    const start = calendarMonthDayToRunDay(window.startMonth, window.startDay);
    const end = calendarMonthDayToRunDay(window.endMonth, window.endDay);
    return inSeasonWindow(day, start, end);
  });
}

// @lat: [[weather#Weather and climate#Field weather#Per-field weather and soil settlement#Tile drainage, soil water, and pollination]]
/** Returns the adjustment factor for pollination under current conditions. */
export function pollinationFactor(input: {
  readonly cropId: string;
  readonly effectiveHives: number;
  readonly acres: number;
  readonly forageWeather: number;
}): number {
  if (!Number.isFinite(input.effectiveHives) || input.effectiveHives < 0) {
    throw new RangeError('effective hives must be finite and non-negative');
  }
  if (!Number.isFinite(input.acres) || input.acres < 0) {
    throw new RangeError('pollinated acres must be finite and non-negative');
  }
  if (!Number.isFinite(input.forageWeather)) {
    throw new RangeError('forage weather must be finite');
  }
  const sensitivity = pollinationSensitivity(input.cropId);
  if (sensitivity === 0) return 1;
  const required = requiredHivesPerAcre(input.cropId);
  if (required <= 0 || input.acres <= 0) return 1;
  const coverage = Math.min(1, input.effectiveHives / (input.acres * required));
  const forage = Math.max(0, Math.min(1, input.forageWeather));
  const factor = 1 + 0.15 * sensitivity * (2 * coverage * forage - 1);
  const min = 1 - 0.15 * sensitivity;
  const max = 1 + 0.15 * sensitivity;
  return Math.max(min, Math.min(max, factor));
}

export interface ForageWeatherInput {
  readonly precipMm: number;
  readonly tMinC?: number;
  readonly tMaxC?: number;
  readonly windMs?: number;
}

/**
 * Neutral temperature for precipitation-only callers: at 25 C the temperature
 * term is 1, so a caller that only knows rain is not silently rewarded or
 * punished for an invented temperature. Production always supplies real
 * readings through `canonicalPollinationFactor`.
 */
export const FORAGE_NEUTRAL_TEMP_C = 25;

/**
 * Weather-only flight factor for pollination service.
 *
 * Two intents are documented rather than merged: this factor prices how much
 * flight the weather allows while the crop's own stage supplies the bloom
 * term (`canonicalPollinationFactor`), whereas
 * `apiary-quality.ts#settlementForageIndex` is the honey/readout authority that
 * additionally prices bloom/dearth, smoke and drought. `agronomy.ts`'s
 * pollination weather helpers delegate here so there is no third copy.
 */
export function forageWeatherFactor(
  input: number | ForageWeatherInput,
): number {
  const weather: ForageWeatherInput =
    typeof input === 'number' ? { precipMm: input } : input;
  if (!Number.isFinite(weather.precipMm) || weather.precipMm < 0) {
    throw new RangeError(
      'forage precipitation must be finite and non-negative',
    );
  }
  const clamp01 = (value: number): number => Math.max(0, Math.min(1, value));
  const tMin = weather.tMinC ?? FORAGE_NEUTRAL_TEMP_C;
  const tMax = weather.tMaxC ?? tMin;
  if (!Number.isFinite(tMin) || !Number.isFinite(tMax)) {
    throw new RangeError('forage temperature must be finite');
  }
  if (weather.windMs !== undefined && !Number.isFinite(weather.windMs)) {
    throw new RangeError('forage wind must be finite');
  }
  const meanC = (tMin + tMax) / 2;
  const temperature = 0.25 + 0.75 * clamp01((meanC - 5) / 20);
  const rain = 1 - 0.75 * clamp01(weather.precipMm / 20);
  const wind = 1 - 0.6 * clamp01(((weather.windMs ?? 0) - 3) / 9);
  return Math.round(temperature * rain * wind * 1000) / 1000;
}

/** Collects colony IDs committed to pollination on the requested crop-year day. */
export function activePollinationContractColonyIds(
  contracts: readonly ApiaryPollinationContract[] | undefined,
  yearIndex: number,
  day: number,
): ReadonlySet<string> {
  return new Set(
    (contracts ?? [])
      .filter(
        (contract) =>
          contract.status === 'accepted' &&
          contract.yearIndex === yearIndex &&
          day >= contract.startDay &&
          day <= contract.endDay,
      )
      .flatMap((contract) => contract.colonyIds),
  );
}

/** True when the contract targets one of the farm's own fields (BEE-C1). */
export function pollinationContractIsInternal(
  state: FarmState,
  contract: { readonly fieldId?: string },
): boolean {
  return (
    contract.fieldId !== undefined &&
    state.fields.some((field) => field.id === contract.fieldId)
  );
}

/** Checks whether a colony is committed to any accepted pollination contract. */
export function isColonyReservedForPollination(
  contracts: readonly ApiaryPollinationContract[] | undefined,
  colonyId: string,
): boolean {
  return (
    contracts?.some(
      (contract) =>
        contract.status === 'accepted' && contract.colonyIds.includes(colonyId),
    ) ?? false
  );
}

/** Totals healthy, unreserved colonies weighted by their placement effectiveness. */
/**
 * Reference colony population for a full hive credit. Mirrors the apiary
 * catalog `starting_population` (20,000) and is pinned against it by a test, so
 * a weak colony credits proportionally less instead of a full hive.
 */
export const HIVE_POPULATION_REFERENCE = 20_000;

export function effectiveHives(
  apiary: readonly ApiaryState[],
  excludedColonyIds: ReadonlySet<string> = new Set(),
): number {
  return apiary.reduce((total, apiaryEntry) => {
    const colony = apiaryEntry.colony;
    if (colony.population <= 0 || excludedColonyIds.has(colony.id)) {
      return total;
    }
    const populationShare = Math.min(
      1,
      colony.population / HIVE_POPULATION_REFERENCE,
    );
    return (
      total +
      populationShare *
        (colony.healthPct / 100) *
        (apiaryEntry.placementFactor ?? 1)
    );
  }, 0);
}

/**
 * Weighted hive credit from rented colonies seamed onto one field by an active
 * pollination contract. Rented colonies stay out of the farm-wide honey pool
 * counted by `effectiveHives`, but the contracted field receives their service
 * at both the flowering tick and harvest.
 */
export function rentedHivesForField(
  state: FarmState,
  fieldId: string,
  yearIndex: number,
  day: number,
): number {
  const rentedColonyIds = activePollinationContractColonyIds(
    state.apiaryContracts,
    yearIndex,
    day,
  );
  if (rentedColonyIds.size === 0) return 0;
  const fieldByColony = new Map(
    (state.apiarySeams ?? []).map((seam) => [seam.colonyId, seam.fieldId]),
  );
  return state.apiary.reduce(
    (total, apiaryEntry) =>
      total +
      (rentedColonyIds.has(apiaryEntry.colony.id) &&
      apiaryEntry.colony.population > 0 &&
      fieldByColony.get(apiaryEntry.colony.id) === fieldId
        ? (apiaryEntry.colony.healthPct / 100) *
          (apiaryEntry.placementFactor ?? 1)
        : 0),
    0,
  );
}

/** One apiary alert published to the agent. */
type ApiaryAlert = {
  readonly id: string;
  readonly kind: 'event';
  readonly message: string;
  readonly severity: 'low' | 'medium' | 'high';
  readonly requires?: string;
  readonly enablingTool?: string;
};

/** Due work and risks for the agent's apiary enterprise. */
export function apiaryAlerts(state: FarmState): readonly ApiaryAlert[] {
  const alerts: ApiaryAlert[] = [];
  if (state.apiary.length > 0 && !apiaryBloomActive(state.clock.day)) {
    alerts.push({
      id: 'apiary:bloom',
      kind: 'event',
      message: 'Outside calibrated bloom windows: expect limited nectar flow',
      severity: 'low',
    });
  }
  for (const entry of state.apiary) {
    const colony = entry.colony;
    if (colony.population <= 0) {
      alerts.push({
        id: `apiary:dead:${colony.id}`,
        kind: 'event',
        message: `${colony.id} has no live population`,
        severity: 'high',
      });
      continue;
    }
    if (colonyWaterObservation(colony).waterStressed) {
      alerts.push({
        id: `apiary:water:${colony.id}`,
        kind: 'event',
        message: `${colony.id} water reserve is ${colony.waterL ?? 0} L: water (manage_bees action:water) to protect health and nectar`,
        severity: 'medium',
        requires: 'manage_bees action:water with quantityL',
        enablingTool: 'manage_bees action=water',
      });
    }
    if (colony.healthPct < 50) {
      alerts.push({
        id: `apiary:health:${colony.id}`,
        kind: 'event',
        message: `${colony.id} colony health is ${Math.round(colony.healthPct)}%`,
        severity: 'high',
      });
    }
    const varroaSeason = varroaSeasonFactor(state.clock.day);
    const miteWatchLevel = MITE_HEALTH_DEBIT_THRESHOLD / 5;
    if (colony.miteLevel > miteWatchLevel) {
      const severe =
        colony.miteLevel > WINTER_RISK_MITE_THRESHOLD ||
        (varroaSeason >= 0.7 && colony.miteLevel > miteWatchLevel * 2);
      alerts.push({
        id: `apiary:mite:${colony.id}`,
        kind: 'event',
        message: `${colony.id} mite load ${Math.round(colony.miteLevel * 100)}% in a ${Math.round(varroaSeason * 100)}% brood season: treat before the ${Math.round(MITE_HEALTH_DEBIT_THRESHOLD * 100)}% damage gate (manage_bees action:treat)`,
        severity: severe ? 'high' : 'medium',
        requires: 'manage_bees action:treat with a mite-treatment dose',
        enablingTool: 'manage_bees action=treat',
      });
    }
    if ((entry.smokeTaintPct ?? 0) >= SMOKE_TAINT_ONSET_INDEX) {
      alerts.push({
        id: `apiary:smoke:${colony.id}`,
        kind: 'event',
        message: `${colony.id} honey is ${Math.round(entry.smokeTaintPct ?? 0)}% smoke-tainted: cool, clean storage protects grade`,
        severity: 'medium',
        requires: 'manage_bees action:store in cool/dry conditions',
      });
    }
    if ((entry.sitingHazardFactor ?? 0) > 0) {
      alerts.push({
        id: `apiary:siting:${colony.id}`,
        kind: 'event',
        message: `${colony.id} sits on a hazardous site costing ${Math.round((entry.sitingHazardFactor ?? 0) * 100)}% of honey and hive value`,
        severity: 'medium',
        requires: 'manage_bees action:reposition to yard or near_bloom',
      });
    }
    if (entry.queenStatus === 'queenless') {
      alerts.push({
        id: `apiary:queen:${colony.id}`,
        kind: 'event',
        message: `${colony.id} is queenless: requeen (manage_bees action:requeen)`,
        severity: 'high',
      });
    }
    if (
      entry.beeFeedTicksRemaining !== undefined &&
      entry.beeFeedTicksRemaining < 4 * 14
    ) {
      alerts.push({
        id: `apiary:feed:${colony.id}`,
        kind: 'event',
        message: `${colony.id} winter feed ETA is ${entry.beeFeedTicksRemaining} ticks: feed (manage_bees action:feed)`,
        severity: 'medium',
      });
    }
    if (
      entry.honeyWithdrawalUntilTick !== undefined &&
      entry.honeyWithdrawalUntilTick > state.clock.ticks
    ) {
      alerts.push({
        id: `apiary:withdrawal:${colony.id}`,
        kind: 'event',
        message: `${colony.id} honey is inside a treatment withdrawal window`,
        severity: 'medium',
      });
    }
    if ((entry.forageDearthTicks ?? 0) > FORAGE_DEARTH_GRACE_TICKS) {
      alerts.push({
        id: `apiary:starvation:${colony.id}`,
        kind: 'event',
        message: `${colony.id} has foraged in a dearth past the grace window: feed (manage_bees action=feed)`,
        severity: 'high',
        requires: 'manage_bees action=feed with syrup',
        enablingTool: 'manage_bees action=feed',
      });
    }
    const split = splitGate(entry, state.clock.ticks);
    if (split.ready) {
      alerts.push({
        id: `apiary:split:${colony.id}`,
        kind: 'event',
        message: `${colony.id} is queenright with stores: split the colony (manage_bees action=split)`,
        severity: 'low',
        enablingTool: 'manage_bees action=split',
      });
    }
  }
  return alerts;
}

/** Contract list after a colony-loss reconciliation, with its cash effects. */
interface ApiaryContractLossReconciliation {
  readonly contracts: readonly ApiaryPollinationContract[];
  readonly ledger: LedgerState;
  readonly releasedColonyIds: ReadonlySet<string>;
  readonly refundedCents: number;
  readonly notices: readonly FarmState['notices'][number][];
}

/**
 * Reconciles persisted pollination contracts after a colony loss: accepted
 * contracts naming a removed colony are cancelled exactly like the contract
 * tool's cancel action, reversing the booking deposit once behind the shared
 * refund key. Settled contracts keep their colony ids; only accepted contracts
 * require live colonies.
 */
function reconcileApiaryContractsAfterColonyLoss(input: {
  readonly contracts: readonly ApiaryPollinationContract[];
  readonly removedColonyIds: ReadonlySet<string>;
  readonly ledger: LedgerState;
  readonly clock: SimClock;
  readonly notices: readonly FarmState['notices'][number][];
}): ApiaryContractLossReconciliation {
  const releasedColonyIds = new Set<string>();
  const notices: FarmState['notices'][number][] = [];
  let ledger = input.ledger;
  let refundedCents = 0;
  const contracts = input.contracts.filter((contract) => {
    if (
      contract.status !== 'accepted' ||
      !contract.colonyIds.some((colonyId) =>
        input.removedColonyIds.has(colonyId),
      )
    ) {
      return true;
    }
    for (const colonyId of contract.colonyIds) releasedColonyIds.add(colonyId);
    // The ledger deposit marker is authoritative; the contract fields are a
    // legacy fallback kept in sync for observation.
    const depositCents =
      pollinationDepositPostedCents(ledger, contract.id) ??
      (contract.feePosted === true ? (contract.feeDepositCents ?? 0) : 0);
    let refundedForContract = 0;
    if (depositCents > 0) {
      const refund = postOnceKeyedLedgerEntry(
        ledger,
        input.clock,
        `Apiary pollination booking deposit refund: ${contract.id}`,
        [
          {
            accountId: 'custom_work',
            direction: 'debit',
            amountCents: depositCents,
          },
          { accountId: 'cash', direction: 'credit', amountCents: depositCents },
        ],
        pollinationDepositRefundOnceKey(contract.id),
      );
      ledger = refund.ledger;
      if (refund.posted) {
        refundedForContract = depositCents;
        refundedCents += depositCents;
      }
    }
    const lostColonies = contract.colonyIds.filter((colonyId) =>
      input.removedColonyIds.has(colonyId),
    );
    notices.push({
      id: uniqueNoticeId(
        `NOTICE-APIARY-CONTRACT-LOSS-${contract.id}-${input.clock.yearIndex}-${input.clock.day}`,
        [...input.notices, ...notices],
      ),
      day: input.clock.day,
      yearIndex: input.clock.yearIndex,
      phase: input.clock.phase,
      code: 'APIARY_CONTRACT_CANCELLED',
      message: `${contract.id}: cancelled after ${lostColonies.length} contracted colony(ies) (${lostColonies.join(', ')}) were lost; ${refundedForContract > 0 ? `${refundedForContract}c booking deposit refunded` : 'no booking deposit posted'}`,
    });
    return false;
  });
  return { contracts, ledger, releasedColonyIds, refundedCents, notices };
}

/** Creates the daily system that updates colonies and applies apiary contracts. */
export function createApiarySystem(
  catalog: import('../catalog/schemas.ts').ApiaryCatalog,
): import('./tick.ts').TickSystem {
  const rules = catalog.colony;
  const nectarSeasonDays =
    rules.nectar_season_end_day >= rules.nectar_season_start_day
      ? rules.nectar_season_end_day - rules.nectar_season_start_day + 1
      : 365 - rules.nectar_season_start_day + rules.nectar_season_end_day + 1;
  const winterPhaseCount = Math.max(1, (365 - nectarSeasonDays) * 4);
  return {
    name: 'apiary',
    run: (state, context) => {
      const day = context.completedClock.day;
      const seed = systemSeed(context);
      // Weather gates flight through the shared forage index.
      const completedClock = context.completedClock;
      const wx = weatherForRunDay({
        seed,
        climate: state.climate,
        yearIndex: completedClock.yearIndex,
        day,
      });
      const rentedColonyIds = activePollinationContractColonyIds(
        state.apiaryContracts,
        completedClock.yearIndex,
        day,
      );
      const inNectarSeason = inSeasonWindow(
        day,
        rules.nectar_season_start_day,
        rules.nectar_season_end_day,
      );
      const sprayOrder = state.workOrders.find(
        (order) =>
          order.operation === 'spray' &&
          (order.status === 'active' ||
            (order.status === 'complete' &&
              order.lastProgressTick === completedClock.ticks)),
      );
      const activeSprayOrder = sprayOrder !== undefined;
      let feedExpenseCents = 0;
      const seamByColony = new Map(
        (state.apiarySeams ?? []).map((seam) => [seam.colonyId, seam]),
      );
      const fieldById = new Map(state.fields.map((field) => [field.id, field]));
      const floweringFieldIds = new Set(
        state.fields
          .filter((field) => {
            const stand = field.cropStand;
            if (stand === undefined) return false;
            if (stand.stage === 'flowering') return true;
            try {
              return (
                stageForGdd(stand.gddAccrued, stand.gddTarget) === 'flowering'
              );
            } catch {
              return false;
            }
          })
          .map((field) => field.id),
      );
      // Drought dearth comes from the shared authority (events + water rights),
      // the same pair the readouts use, so the tick cannot disagree with them.
      const droughtSeverity = droughtActiveForState(state, completedClock)
        ? droughtSeverityForState(state)
        : 0;
      const smokeIndex =
        state.extendedSystems?.workWindow?.today.smokeIndex ??
        (isEventActive(state.events, 'wildfire_smoke', completedClock.ticks)
          ? 80
          : 0);
      const calibratedRationKg = winterFeedRationKg(
        rules.winter_feed_target_kg,
      );
      const feedDeficitAtLoss = new Map<string, number>();
      let beekeeperHit = 0;
      let herdHazardPerTick = 0;
      let hiveHazardNotices: typeof state.notices = [];
      let apiary: readonly ApiaryState[] = state.apiary.map((entry) => {
        const {
          miteTreatment: currentMiteTreatment,
          queenStatus: currentQueenStatus,
          requeenUntilTick: currentRequeenUntilTick,
          queenPopulationRecoveryCap: currentPopulationRecoveryCap,
          lastDriftExposureOrdinal: currentLastDriftExposureOrdinal,
          ...entryWithoutLifecycle
        } = entry;
        let queenStatus = currentQueenStatus ?? 'queenright';
        let requeenUntilTick = currentRequeenUntilTick;
        const queenPopulationRecoveryCap = currentPopulationRecoveryCap;
        if (
          queenStatus === 'recovering' &&
          requeenUntilTick !== undefined &&
          completedClock.ticks >= requeenUntilTick
        ) {
          queenStatus = 'queenright';
          requeenUntilTick = undefined;
        }
        const queenCheckpointDays = [30, 120, 240];
        const queenCheckpointProbability =
          1 - (1 - rules.annual_queen_failure_probability) ** (1 / 3);
        if (
          queenStatus === 'queenright' &&
          queenCheckpointDays.includes(completedClock.day) &&
          completedClock.phase === 'morning' &&
          uniform(
            seed,
            'apiary',
            completedClock.day,
            rngPhaseCoordinate(
              completedClock.yearIndex,
              'queen_failure',
              'colony',
              entry.colony.id,
            ),
            0,
          ) < queenCheckpointProbability
        ) {
          queenStatus = 'queenless';
          requeenUntilTick = undefined;
        }
        const queenlessMortalityRate =
          1 - (1 - rules.queenless_population_loss_per_week) ** (1 / (7 * 4));
        const currentDayOrdinal =
          completedClock.yearIndex * 365 + completedClock.day;
        const seam = seamByColony.get(entry.colony.id);
        const nearestNeighbour = nearestSensitiveNeighbour(state);
        const siting =
          seam?.siteKind === undefined
            ? undefined
            : assessHiveSiting(seam.siteKind, {
                ...(nearestNeighbour === undefined
                  ? {}
                  : { neighbourDistanceKm: nearestNeighbour.distanceKm }),
              });
        const sprayFieldId = sprayOrder?.fieldId;
        const targetFieldId = seam?.fieldId ?? sprayFieldId;
        const coordinated =
          targetFieldId !== undefined &&
          pollinatorNoticeActive(state, targetFieldId, completedClock);
        const driftExposure =
          sprayFieldId === undefined
            ? 0
            : beeDriftExposureFactor({
                seed,
                yearIndex: completedClock.yearIndex,
                day,
                colonyId: entry.colony.id,
                windMs: wx.windMs,
                windDirectionDeg: wx.windDirectionDeg,
                sourceFieldId: sprayFieldId,
                placement: entry.placement,
              });
        const driftProbability = rules.spray_drift_exposure_probability;
        let lastDriftExposureOrdinal = currentLastDriftExposureOrdinal;
        let driftHealthLoss = 0;
        if (
          driftExposure > 0 &&
          activeSprayOrder &&
          lastDriftExposureOrdinal !== currentDayOrdinal &&
          !coordinated &&
          uniform(
            seed,
            'apiary',
            completedClock.day,
            rngPhaseCoordinate(
              completedClock.yearIndex,
              completedClock.phase,
              'spray_drift',
              entry.colony.id,
            ),
            0,
          ) < driftProbability
        ) {
          lastDriftExposureOrdinal = currentDayOrdinal;
          driftHealthLoss = rules.spray_drift_health_loss_points;
          const fallout = beekeeperFallout({
            hivesAdjacent: driftExposure > 0,
            bloomSpray:
              (targetFieldId !== undefined &&
                floweringFieldIds.has(targetFieldId)) ||
              inNectarSeason,
            coordinated,
          });
          beekeeperHit += fallout.standingHit;
        }
        const placementFactor = entry.placementFactor ?? 1;
        const sitingHazard =
          siting?.hazardFactor ??
          (entry.placement === 'spray_adjacent' ? 0.15 * driftExposure : 0);
        // Bloom is priced exactly once, here: a seamed colony follows its
        // field stand (bloom bonus or the published dearth floor), an unseamed
        // colony follows the wildflower calendar. The weather index below is
        // weather-only, so the two factors never multiply into 0.3 x 0.3.
        let bloomMultiplier = 1;
        let blooming = inNectarSeason;
        if (seam?.fieldId !== undefined) {
          const field = fieldById.get(seam.fieldId);
          const bonus = bloomBonusForField({
            ...(field?.cropStand?.cropId === undefined
              ? {}
              : { cropId: field.cropStand.cropId }),
            hasStand: field?.cropStand !== undefined,
            ...(field?.cropStand?.stage === undefined
              ? {}
              : { stage: field.cropStand.stage }),
            ...(field?.lastForageCutYearIndex === undefined ||
            field.lastForageCutDay === undefined
              ? {}
              : {
                  cutOrdinal:
                    field.lastForageCutYearIndex * 365 + field.lastForageCutDay,
                  clockOrdinal: currentDayOrdinal,
                }),
          });
          blooming = bonus.blooming;
          bloomMultiplier = bonus.blooming
            ? bonus.nectarMultiplier
            : FORAGE_DEARTH_FLOOR;
        } else if (inNectarSeason) {
          // No field seam: the wildflower calendar is the only bloom input, so
          // an unlinked colony cannot forage at full nectar all season.
          blooming = apiaryBloomActive(day);
          bloomMultiplier = blooming ? 1 : WILDFLOWER_GAP_FACTOR;
        }
        const forageDearth =
          inNectarSeason &&
          (droughtSeverity >= DROUGHT_DEARTH_SEVERITY ||
            bloomMultiplier <= FORAGE_DEARTH_FLOOR);
        const forageDearthTicks = forageDearth
          ? (entry.forageDearthTicks ?? 0) + 1
          : 0;
        // One flight factor with every readout; bloom is applied separately
        // through bloomMultiplier to the nectar flow.
        const forageWeather = settlementForageIndex({
          weather: {
            tMaxC: wx.tMaxC,
            tMinC: wx.tMinC,
            windMs: wx.windMs,
            precipMm: wx.precipMm,
          },
          smokeIndex,
          droughtActive: true,
          droughtSeverity,
        });
        const water = consumeColonyWater(entry.colony);
        let colony = updateColony(
          { ...entry.colony, waterL: water.waterL },
          {
            nectarFlow:
              inNectarSeason &&
              queenStatus === 'queenright' &&
              !rentedColonyIds.has(entry.colony.id)
                ? ((rules.daily_nectar_flow_kg *
                    placementFactor *
                    bloomMultiplier *
                    (1 - sitingHazard)) /
                    4) *
                  water.nectarFactor
                : 0,
            miteGrowth:
              (rules.daily_mite_growth *
                varroaGrowthFactor({
                  day,
                  tMaxC: wx.tMaxC,
                  ...(currentMiteTreatment === undefined
                    ? {}
                    : {
                        treatmentElapsedDays:
                          (completedClock.ticks -
                            currentMiteTreatment.startedAtTick) /
                          PHASES_PER_DAY,
                      }),
                }) *
                MITE_SEASONAL_GAIN) /
              4,
            mortalityRate:
              queenStatus === 'queenless'
                ? queenlessMortalityRate
                : rules.daily_mortality_rate / 4,
            // Siting hazard is priced once in the nectar formula above; the
            // weather index stays raw flight weather so honey is not squared.
            forageWeather,
          },
        );
        if (forageDearthTicks > FORAGE_DEARTH_GRACE_TICKS) {
          colony = {
            ...colony,
            healthPct: Math.max(
              0,
              colony.healthPct -
                FORAGE_DEARTH_HEALTH_PER_TICK * (1 - bloomMultiplier),
            ),
            population: Math.max(0, Math.round(colony.population * 0.999)),
          };
        }
        if (water.healthLoss > 0) {
          colony = {
            ...colony,
            healthPct: Math.max(0, colony.healthPct - water.healthLoss),
          };
        }
        if (driftHealthLoss > 0) {
          colony = {
            ...colony,
            healthPct: Math.max(0, colony.healthPct - driftHealthLoss),
          };
        }
        // Livestock-hive interaction + winter stand bonus (seam-gated only).
        if (
          siting !== undefined &&
          (siting.code === 'SITING_STOCK_HAZARD' ||
            siting.code === 'SITING_WATER_HAZARD' ||
            siting.code === 'SITING_SPRAYER_ROUTE')
        ) {
          colony = {
            ...colony,
            healthPct: Math.max(
              0,
              colony.healthPct - siting.colonyHealthPerDay / 4,
            ),
          };
          if (siting.herdHealthPerDay > 0) {
            herdHazardPerTick += siting.herdHealthPerDay / 4;
          }
          const hiveHazardBaseId = `NOTICE-HIVE-${entry.colony.id}-${completedClock.yearIndex}-${completedClock.day}`;
          const hiveHazardTaken = [...state.notices, ...hiveHazardNotices];
          if (
            !hiveHazardTaken.some(
              (notice) =>
                notice.id === hiveHazardBaseId ||
                notice.id.startsWith(`${hiveHazardBaseId}-`),
            )
          ) {
            hiveHazardNotices = [
              ...hiveHazardNotices,
              {
                id: uniqueNoticeId(hiveHazardBaseId, hiveHazardTaken),
                day: completedClock.day,
                yearIndex: completedClock.yearIndex,
                phase: completedClock.phase,
                code:
                  siting.code === 'SITING_WATER_HAZARD'
                    ? 'HIVE_WATER_HAZARD'
                    : 'HIVE_STOCK_HAZARD',
                message: `${entry.colony.id}: ${siting.note}`,
              },
            ];
          }
        }
        if (!inNectarSeason && seam?.standId !== undefined) {
          colony = {
            ...colony,
            healthPct: Math.min(100, colony.healthPct + 0.25),
          };
        }
        if (
          (queenStatus === 'queenright' || queenStatus === 'recovering') &&
          queenPopulationRecoveryCap !== undefined &&
          colony.population < queenPopulationRecoveryCap
        ) {
          const perTickRecovery =
            (1 + rules.queen_population_recovery_rate_per_day) ** (1 / 4) - 1;
          colony = {
            ...colony,
            population: Math.min(
              queenPopulationRecoveryCap,
              Math.round(colony.population * (1 + perTickRecovery)),
            ),
          };
        }
        let miteTreatment = currentMiteTreatment;
        if (miteTreatment !== undefined) {
          const accumulatedMiteGrowth =
            miteTreatment.accumulatedMiteGrowth +
            Math.max(0, colony.miteLevel - entry.colony.miteLevel);
          const elapsedTicks =
            context.completedClock.ticks - miteTreatment.startedAtTick;
          let immediateKnockdownApplied =
            miteTreatment.immediateKnockdownApplied;
          let miteLevel = colony.miteLevel;
          if (!immediateKnockdownApplied && elapsedTicks >= 2 * 4) {
            miteLevel =
              miteTreatment.startingMiteLevel *
                (1 - rules.mite_immediate_efficacy) +
              accumulatedMiteGrowth;
            immediateKnockdownApplied = true;
          }
          if (elapsedTicks >= rules.mite_treatment_days * 4) {
            miteLevel =
              miteTreatment.startingMiteLevel *
                (1 - rules.mite_cumulative_efficacy) +
              accumulatedMiteGrowth;
            miteTreatment = undefined;
          } else {
            miteTreatment = {
              ...miteTreatment,
              accumulatedMiteGrowth,
              immediateKnockdownApplied,
            };
          }
          colony = {
            ...colony,
            miteLevel: Math.max(0, Math.min(1, miteLevel)),
          };
        }
        let syrupReserveKg = entry.syrupReserveKg ?? 0;
        let syrupReserveValueCents = entry.syrupReserveValueCents ?? 0;
        let winterFeedDeficitKg = entry.winterFeedDeficitKg ?? 0;
        if (!inNectarSeason) {
          const rationKg = calibratedRationKg / winterPhaseCount;
          const honeyConsumedKg = Math.min(colony.honeyKg, rationKg);
          colony = {
            ...colony,
            honeyKg: colony.honeyKg - honeyConsumedKg,
          };
          const syrupConsumedKg = Math.min(
            syrupReserveKg,
            rationKg - honeyConsumedKg,
          );
          const syrupValueConsumedCents =
            syrupConsumedKg >= syrupReserveKg
              ? syrupReserveValueCents
              : Math.min(
                  syrupReserveValueCents,
                  Math.round(
                    (syrupReserveValueCents * syrupConsumedKg) / syrupReserveKg,
                  ),
                );
          syrupReserveKg -= syrupConsumedKg;
          syrupReserveValueCents -= syrupValueConsumedCents;
          feedExpenseCents += syrupValueConsumedCents;
          winterFeedDeficitKg += rationKg - honeyConsumedKg - syrupConsumedKg;
        }
        // The winter-loss draw must see the deficit that survives feeding;
        // the winter settlement below consumes and clears it for the colony
        // record. Snapshot it here so extra syrup genuinely saves lives.
        feedDeficitAtLoss.set(entry.colony.id, winterFeedDeficitKg);

        const {
          colony: settledColony,
          winterFeedDeficitKg: settledDeficitKg,
          starvationTicks,
          feedEtaTicks,
          smokeTaintPct,
          storageTempC,
          storageHumidityPct,
          storageDays,
          stored,
        } = settleApiaryWinterAndStorage({
          day,
          night: context.completedClock.phase === 'night',
          colony,
          entry,
          syrupReserveKg,
          winterFeedDeficitKg,
          starvationTicks: entry.starvationTicks ?? 0,
          calibratedRationKg,
          winterPhaseCount,
          inNectarSeason,
          smokeIndex,
          wx,
          blooming,
          nectarSeasonStartDay: rules.nectar_season_start_day,
          bloomActive: apiaryBloomActive(day),
          starvationGraceTicks: WINTER_STARVATION_GRACE_TICKS,
          starvationHealthPerTick: WINTER_STARVATION_HEALTH_PER_TICK,
          smokeTaintOnsetIndex: SMOKE_TAINT_ONSET_INDEX,
          smokeTaintMitigationPct: entry.smokeTaintMitigationPct ?? 0,
        });
        colony = settledColony;
        winterFeedDeficitKg = settledDeficitKg;

        return {
          ...entryWithoutLifecycle,
          colony,
          ...(lastDriftExposureOrdinal === undefined
            ? {}
            : { lastDriftExposureOrdinal }),
          queenStatus,
          ...(requeenUntilTick === undefined ? {} : { requeenUntilTick }),
          ...(queenPopulationRecoveryCap === undefined
            ? {}
            : { queenPopulationRecoveryCap }),
          syrupReserveKg,
          syrupReserveValueCents,
          winterFeedDeficitKg,
          beeFeedTicksRemaining: feedEtaTicks,
          starvationTicks,
          forageDearthTicks,
          sitingHazardFactor: sitingHazard,
          driftExposureFactor: driftExposure,
          smokeTaintPct,
          ...(entry.smokeTaintMitigationPct === undefined
            ? {}
            : { smokeTaintMitigationPct: undefined }),
          storageTempC,
          storageHumidityPct,
          storageDays,
          honeyGrade: stored.grade,
          storedGrade: stored.grade,
          storageLossPct: stored.lossPct,
          ...(miteTreatment === undefined ? {} : { miteTreatment }),
          valueCents:
            Math.round(
              rules.hive_value_cents *
                (colony.population / rules.starting_population) *
                (colony.healthPct / 100) *
                (1 - sitingHazard),
            ) + syrupReserveValueCents,
        };
      });
      const contractsWithOverlap = (state.apiaryContracts ?? []).map(
        (contract) => {
          if (
            contract.status !== 'accepted' ||
            // A next-year contract must not accrue this year's bloom.
            contract.yearIndex !== completedClock.yearIndex ||
            completedClock.day < contract.startDay ||
            completedClock.day > contract.endDay
          ) {
            return contract;
          }
          const targetFieldIds = new Set<string>();
          if (contract.fieldId !== undefined) {
            targetFieldIds.add(contract.fieldId);
          }
          for (const colonyId of contract.colonyIds) {
            const fieldId = seamByColony.get(colonyId)?.fieldId;
            if (fieldId !== undefined) targetFieldIds.add(fieldId);
          }
          const standFlowering = [...targetFieldIds].some((fieldId) =>
            floweringFieldIds.has(fieldId),
          );
          const hasOverlap = contract.colonyIds.some((colonyId) => {
            const fieldId = seamByColony.get(colonyId)?.fieldId;
            return fieldId !== undefined && floweringFieldIds.has(fieldId);
          });
          if (!standFlowering && !hasOverlap) return contract;
          return {
            ...contract,
            ...(hasOverlap
              ? {
                  bloomOverlapDays:
                    (contract.bloomOverlapDays ?? 0) + 1 / PHASES_PER_DAY,
                }
              : {}),
            ...(standFlowering
              ? {
                  standFloweringDays:
                    (contract.standFloweringDays ?? 0) + 1 / PHASES_PER_DAY,
                }
              : {}),
          };
        },
      );
      let removedColonyIds: ReadonlySet<string> = new Set();
      let winterLossWriteOffCents = 0;
      let winterLossNotices: typeof state.notices = [];
      if (
        completedClock.day === 365 &&
        completedClock.phase === 'night' &&
        apiary.length > 0 &&
        !apiary.some(
          (entry) =>
            entry.winterLossAppliedYearIndex === completedClock.yearIndex,
        )
      ) {
        const beforeCount = apiary.length;
        const expectedSurvivors = apiaryWinterSurvivors(beforeCount);
        const survivors = apiary.filter((entry) => {
          const loss = winterLossFraction({
            feedDeficitKg:
              feedDeficitAtLoss.get(entry.colony.id) ??
              entry.winterFeedDeficitKg ??
              0,
            rationKg: calibratedRationKg,
            miteLevel: entry.colony.miteLevel,
            ...(entry.queenStatus === undefined
              ? {}
              : { queenStatus: entry.queenStatus }),
          });
          return (
            uniform(
              seed,
              'apiary',
              completedClock.day,
              rngPhaseCoordinate(
                completedClock.yearIndex,
                'winter_loss',
                'colony',
                entry.colony.id,
              ),
              0,
            ) >= loss
          );
        });
        const removedEntries = apiary.filter(
          (entry) => !survivors.includes(entry),
        );
        removedColonyIds = new Set(
          removedEntries.map((entry) => entry.colony.id),
        );
        winterLossWriteOffCents = removedEntries.reduce(
          (total, entry) =>
            total +
            Math.max(
              0,
              Math.min(Number.MAX_SAFE_INTEGER, Math.round(entry.valueCents)),
            ),
          0,
        );
        apiary = survivors.map((entry) => ({
          ...entry,
          winterLossAppliedYearIndex: completedClock.yearIndex,
          springSurvivors: survivors.length,
        }));
        if (removedColonyIds.size > 0) {
          winterLossNotices = [
            ...winterLossNotices,
            {
              id: `NOTICE-APIARY-WINTER-${completedClock.yearIndex}`,
              day: completedClock.day,
              yearIndex: completedClock.yearIndex,
              phase: completedClock.phase,
              code: 'APIARY_WINTER_LOSS',
              message: `${removedColonyIds.size} of ${beforeCount} colonies lost over winter (calibrated expectation ${expectedSurvivors.toFixed(1)} survivors; advisory, removals are per-colony rolls)`,
            },
          ];
        }
      }
      let ledger =
        feedExpenseCents > 0
          ? postLedgerEntry(
              state.ledger,
              context.completedClock,
              'Bee winter feed',
              [
                {
                  accountId: 'feed',
                  direction: 'debit',
                  amountCents: feedExpenseCents,
                },
                {
                  accountId: 'apiary',
                  direction: 'credit',
                  amountCents: feedExpenseCents,
                },
              ],
            )
          : state.ledger;
      if (winterLossWriteOffCents > 0) {
        ledger = postLedgerEntry(
          ledger,
          context.completedClock,
          `Apiary winter loss write-off ${completedClock.yearIndex}`,
          [
            {
              accountId: 'losses',
              direction: 'debit',
              amountCents: winterLossWriteOffCents,
            },
            {
              accountId: 'apiary',
              direction: 'credit',
              amountCents: winterLossWriteOffCents,
            },
          ],
        );
      }
      let pollinationCostCents = 0;
      let pollinationRevenueCents = 0;
      const pollinationSettlements: {
        readonly contractId: string;
        readonly yearIndex: number;
        readonly leg: 'income' | 'expense';
        readonly cents: number;
      }[] = [];
      const apiaryContracts = contractsWithOverlap.map((contract) => {
        if (
          contract.status !== 'accepted' ||
          contract.yearIndex !== completedClock.yearIndex ||
          completedClock.day < contract.endDay ||
          completedClock.phase !== 'night'
        ) {
          return contract;
        }
        const deliveredColonyIds = contract.colonyIds.filter((colonyId) => {
          const seam = seamByColony.get(colonyId);
          if (seam?.fieldId === undefined) return false;
          const stand = fieldById.get(seam.fieldId)?.cropStand;
          if (stand === undefined || stand.stage === 'failed') return false;
          if (pollinationSensitivity(stand.cropId) <= 0) return false;
          // A cross-year contract is tied to the crop it was offered for: a
          // different stand on the same field cannot collect its delivery.
          if (
            contract.cropId !== undefined &&
            contract.cropId !== stand.cropId
          ) {
            return false;
          }
          // `endDay` is the 70% GDD boundary, so the stand is at or past
          // grain_fill on settlement day by construction. The recorded bloom
          // overlap is the delivery evidence; the stage at settlement is not.
          if ((contract.bloomOverlapDays ?? 0) <= 0) return false;
          return apiary.some(
            (entry) =>
              entry.colony.id === colonyId &&
              entry.colony.population > 0 &&
              entry.colony.healthPct > 0,
          );
        });
        const fulfilledColonies = deliveredColonyIds.length;
        const targetFieldId =
          (contract.fieldId !== undefined && fieldById.has(contract.fieldId)
            ? contract.fieldId
            : undefined) ??
          contract.colonyIds
            .map((colonyId) => seamByColony.get(colonyId)?.fieldId)
            .find((fieldId) => fieldId !== undefined);
        const coordinated =
          targetFieldId !== undefined &&
          pollinatorNoticeActive(state, targetFieldId, completedClock);
        const sprayEvidence =
          targetFieldId === undefined
            ? { bloomSpray: false }
            : contractBloomSpray(state, targetFieldId, contract);
        const bloomSprayBreach =
          sprayEvidence.bloomSpray && targetFieldId !== undefined;
        const bloomSpray =
          bloomSprayBreach &&
          targetFieldId !== undefined &&
          floweringFieldIds.has(targetFieldId);
        const sprayOrderId = bloomSprayBreach
          ? sprayEvidence.sprayOrderId
          : undefined;
        const fallout = beekeeperFallout({
          hivesAdjacent: true,
          bloomSpray,
          coordinated,
        });
        const forage = settlementForageIndex({
          weather: {
            tMaxC: wx.tMaxC,
            tMinC: wx.tMinC,
            windMs: wx.windMs,
            precipMm: wx.precipMm,
          },
          smokeIndex,
          droughtActive: true,
          droughtSeverity,
        });
        const forageScale = Math.max(0.4, Math.min(1, forage));
        const coverage =
          contract.requiredHives !== undefined && contract.requiredHives > 0
            ? Math.min(1, fulfilledColonies / contract.requiredHives)
            : 1;
        const settlementRiskFactor = pollinationDeliveredRiskFactor({
          bloomOverlapDays: contract.bloomOverlapDays ?? 0,
          standFloweringDays: contract.standFloweringDays ?? 0,
        });
        const feeFactor =
          (1 - fallout.feeDockShare) *
          forageScale *
          coverage *
          settlementRiskFactor;
        const settlementKind = fulfilledColonies > 0 ? 'delivery' : 'booking';
        // The posted deposit on the ledger is authoritative; the contract
        // marker only covers legacy state written before the once-key.
        const depositAppliedCents =
          pollinationDepositPostedCents(ledger, contract.id) ??
          (contract.feePosted === true
            ? Math.round(
                contract.feeCentsPerHive *
                  contract.colonyIds.length *
                  POLLINATION_BOOKING_FEE_SHARE,
              )
            : 0);
        const bookingCents = Math.round(
          contract.feeCentsPerHive *
            contract.colonyIds.length *
            POLLINATION_BOOKING_FEE_SHARE,
        );
        // A delivered contract never settles below the booking it already
        // collected: the recorded settlement must cover the retained cash.
        const settlementCents =
          fulfilledColonies > 0
            ? Math.max(
                bookingCents,
                Math.round(
                  contract.feeCentsPerHive * fulfilledColonies * feeFactor,
                ),
              )
            : bookingCents;
        if (!Number.isSafeInteger(settlementCents)) {
          throw new RangeError(
            `pollination contract ${contract.id} settlement is unsafe`,
          );
        }
        // A contract on the farm's own field is an internal pollination
        // service: the farm's colonies pollinate its own crop, so no fee
        // changes hands at acceptance or settlement (BEE-C1).
        const internalService =
          contract.direction === 'internal' ||
          pollinationContractIsInternal(state, contract);
        const nightPayableCents = internalService
          ? 0
          : Math.max(0, settlementCents - depositAppliedCents);
        const rentedOut =
          contract.direction === 'rent-out' && !internalService;
        if (!internalService && nightPayableCents > 0) {
          if (rentedOut) {
            pollinationRevenueCents += nightPayableCents;
          } else {
            pollinationCostCents += nightPayableCents;
          }
          pollinationSettlements.push({
            contractId: contract.id,
            yearIndex: contract.yearIndex,
            leg: rentedOut ? 'income' : 'expense',
            cents: nightPayableCents,
          });
        }
        const deliveryBasis =
          fulfilledColonies > 0
            ? `${fulfilledColonies} colonies flowered ${contract.bloomOverlapDays ?? 0} day(s) in the window; forage ${forageScale.toFixed(2)}, coordination ${coordinated ? 'on' : 'off'}, bloom spray ${bloomSpray ? 'on' : 'off'}${sprayOrderId === undefined ? '' : ` (${sprayOrderId})`}`
            : bloomSprayBreach
              ? `booking fee only: bloom spray ${sprayOrderId ?? 'recorded'} during the rental window, no live delivered colony`
              : (contract.bloomOverlapDays ?? 0) === 0
                ? 'no flowering overlap during the rental window'
                : 'no live delivered colony';
        const riskMismatch =
          contract.settlementRisk !== undefined &&
          !deliveryBasis.includes(contract.settlementRisk);
        return {
          ...contract,
          status: 'settled' as const,
          fulfilledColonies,
          settlementCents,
          settlementKind: settlementKind as 'delivery' | 'booking',
          feeFactor,
          settlementRiskFactor,
          depositAppliedCents,
          pollinationDelivered: fulfilledColonies > 0,
          calibratedFeeBandCentsPerHive:
            CALIBRATED_APIARY.pollinationContractCentsPerHive,
          calibratedFeeMidpointCentsPerHive:
            calibratedPollinationFeeCentsPerHive(),
          beekeeperFeeDockShare:
            fulfilledColonies > 0 ? fallout.feeDockShare : 0,
          ...(fulfilledColonies > 0 || bloomSprayBreach
            ? {
                bloomSpray: bloomSprayBreach,
                ...(sprayOrderId === undefined ? {} : { sprayOrderId }),
              }
            : {}),
          deliveryBasis,
          ...(internalService
            ? {
                settlementNote: `internal pollination service on the farm's own field: no fee posted${fulfilledColonies === 0 ? '; no field pollination delivery recorded' : ''}`,
              }
            : fulfilledColonies === 0
              ? {
                  settlementNote: `booking fee only: no field pollination delivery recorded${contract.feePosted === true ? `; ${depositAppliedCents}c deposit posted at acceptance` : ''}${riskMismatch ? `; offered risk ${contract.settlementRisk} differs from delivery basis` : ''}`,
                }
              : riskMismatch
                ? {
                    settlementNote: `offered settlement risk (${contract.settlementRisk}) differs from recorded delivery basis; priced at ${settlementRiskFactor}`,
                  }
                : {}),
        };
      });
      if (
        !Number.isSafeInteger(pollinationCostCents) ||
        !Number.isSafeInteger(pollinationRevenueCents)
      ) {
        throw new RangeError('pollination contract settlements are unsafe');
      }
      const newlyDelivered = apiaryContracts.filter(
        (contract, index) =>
          contract.status === 'settled' &&
          contract.pollinationDelivered === true &&
          contractsWithOverlap[index]?.status === 'accepted',
      );
      // Colony loss (winter kill here, disposal/sale in the tools) must not
      // leave an accepted contract naming a colony the apiary no longer holds.
      const reconciled = reconcileApiaryContractsAfterColonyLoss({
        contracts: apiaryContracts,
        removedColonyIds,
        ledger,
        clock: completedClock,
        notices: [...state.notices, ...winterLossNotices],
      });
      ledger = reconciled.ledger;
      const contractsAfterLoss = reconciled.contracts;
      // Bound the settled history: once-keys stay in the ledger, so a pruned
      // contract can never pay again. Mirrors the harvest-summary retention.
      const retainedContracts = contractsAfterLoss.filter(
        (contract) =>
          contract.status !== 'settled' ||
          completedClock.yearIndex - contract.yearIndex <=
            HARVEST_SUMMARY_RETENTION_YEARS,
      );
      const departedColonyIds = new Set([
        ...removedColonyIds,
        ...reconciled.releasedColonyIds,
      ]);
      apiary = withDerivedApiaryStanding({
        ...state,
        apiary,
        apiaryContracts: retainedContracts,
      }).apiary;
      // Settle each contract under its own once-key: a replayed Night, or a
      // contract re-entered after a repair, can never mint a second payment.
      for (const settlement of pollinationSettlements) {
        const onceKey = pollinationSettlementOnceKey(
          settlement.contractId,
          settlement.yearIndex,
        );
        const posted = postOnceKeyedLedgerEntry(
          ledger,
          completedClock,
          settlement.leg === 'income'
            ? `Apiary pollination income: ${settlement.contractId}`
            : `Pay apiary pollination contracts: ${settlement.contractId}`,
          settlement.leg === 'income'
            ? [
                {
                  accountId: 'cash',
                  direction: 'debit',
                  amountCents: settlement.cents,
                },
                {
                  accountId: 'custom_work',
                  direction: 'credit',
                  amountCents: settlement.cents,
                },
              ]
            : [
                {
                  accountId: 'contractor_expense',
                  direction: 'debit',
                  amountCents: settlement.cents,
                },
                {
                  accountId: 'cash',
                  direction: 'credit',
                  amountCents: settlement.cents,
                },
              ],
          onceKey,
        );
        ledger = posted.ledger;
      }
      const nearestBeekeeper = state.neighbours?.find(
        (neighbour) => neighbour.kind === 'beekeeper',
      );
      let stateWithContractStanding = state;
      if (newlyDelivered.length > 0 && nearestBeekeeper !== undefined) {
        stateWithContractStanding = postCustomWorkStanding(
          state,
          COUNTERPARTY.beekeeper,
          nearestBeekeeper.id,
          Math.min(5, newlyDelivered.length * 2),
          'pollination contract delivered',
          completedClock,
        );
      }
      let neighboursAfter = stateWithContractStanding.neighbours;
      if (beekeeperHit > 0 && nearestBeekeeper !== undefined) {
        const complaints = Math.max(1, Math.round(beekeeperHit / 12));
        for (let index = 0; index < complaints; index += 1) {
          neighboursAfter = recordNeighbourComplaint(
            {
              ...stateWithContractStanding,
              ...(neighboursAfter === undefined
                ? {}
                : { neighbours: neighboursAfter }),
            },
            nearestBeekeeper.id,
            completedClock,
          ).neighbours;
        }
      }
      return {
        ...stateWithContractStanding,
        apiary,
        ledger,
        // Stung stock pay for hives dumped on their lanes.
        livestock:
          herdHazardPerTick === 0
            ? state.livestock
            : state.livestock.map((herd) =>
                herd.head > 0
                  ? {
                      ...herd,
                      healthPct: Math.max(
                        0,
                        (herd.healthPct ?? 100) - herdHazardPerTick,
                      ),
                    }
                  : herd,
              ),
        ...(state.apiarySeams === undefined || departedColonyIds.size === 0
          ? {}
          : {
              apiarySeams: state.apiarySeams.filter(
                (seam) => !departedColonyIds.has(seam.colonyId),
              ),
            }),
        ...(neighboursAfter === stateWithContractStanding.neighbours
          ? {}
          : { neighbours: neighboursAfter }),
        notices: [
          ...state.notices,
          ...hiveHazardNotices,
          ...winterLossNotices,
          ...reconciled.notices,
          ...(beekeeperHit > 0
            ? [
                {
                  id: uniqueNoticeId(
                    `NOTICE-BEEKEEPER-${completedClock.yearIndex}-${completedClock.day}`,
                    state.notices,
                  ),
                  day: completedClock.day,
                  yearIndex: completedClock.yearIndex,
                  phase: completedClock.phase,
                  code: 'BEEKEEPER_FALLOUT',
                  message:
                    'bloom spray with hives adjacent and no beekeeper warning: relationship damaged',
                },
              ]
            : []),
        ],
        finance:
          pollinationCostCents > 0 ||
          pollinationRevenueCents > 0 ||
          reconciled.refundedCents > 0
            ? {
                ...state.finance,
                cashCents: accountBalanceCents(ledger, 'cash'),
              }
            : state.finance,
        ...(state.apiaryContracts === undefined
          ? {}
          : { apiaryContracts: retainedContracts }),
      };
    },
  };
}

/** Result of removing one colony from the apiary. */
export type ColonyRemovalResult =
  | {
      readonly ok: true;
      readonly state: FarmState;
      readonly colonyId: string;
      readonly grade: 'A' | 'B' | 'C' | 'processing';
      readonly distressed: boolean;
      readonly amountCents: number;
    }
  | {
      readonly ok: false;
      readonly code:
        | 'UNKNOWN_ID'
        | 'NO_LIVE_COLONY'
        | 'COLONY_DISTRESSED'
        | 'HONEY_WITHDRAWAL_ACTIVE'
        | 'CONTRACT_REVIEW_REQUIRED';
      readonly enablingTool?: string;
    };

/**
 * Writes off one colony: a single distressed posting, colony removed, the
 * persisted `apiaryColonyHighWater` mark retained so the id is never reused.
 * Consumes the colony's grade/health via `colonyDisposalGrade`.
 */
export function disposeColony(
  state: FarmState,
  colonyId: string,
  clock: SimClock,
): ColonyRemovalResult {
  const entry = state.apiary.find(
    (candidate) => candidate.colony.id === colonyId,
  );
  if (entry === undefined) return { ok: false, code: 'UNKNOWN_ID' };
  if (isColonyReservedForPollination(state.apiaryContracts, colonyId)) {
    return {
      ok: false,
      code: 'CONTRACT_REVIEW_REQUIRED',
      enablingTool: 'manage_bees action=cancel_contract',
    };
  }
  const { grade, distressed } = colonyDisposalGrade(entry.colony);
  const writeOffCents = Math.max(
    0,
    Math.min(Number.MAX_SAFE_INTEGER, Math.round(entry.valueCents)),
  );
  const ledger =
    writeOffCents > 0
      ? postLedgerEntry(state.ledger, clock, `Dispose colony ${colonyId}`, [
          {
            accountId: 'losses',
            direction: 'debit',
            amountCents: writeOffCents,
          },
          {
            accountId: 'apiary',
            direction: 'credit',
            amountCents: writeOffCents,
          },
        ])
      : state.ledger;
  return {
    ok: true,
    state: {
      ...state,
      ledger,
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
      apiary: state.apiary.filter(
        (candidate) => candidate.colony.id !== colonyId,
      ),
      apiarySeams: (state.apiarySeams ?? []).filter(
        (seam) => seam.colonyId !== colonyId,
      ),
    },
    colonyId,
    grade,
    distressed,
    amountCents: writeOffCents,
  };
}

/**
 * Sells one live colony at its health-scaled book value: one sale posting,
 * colony removed, high-water mark retained so the id is never reused.
 * Distressed colonies are refused to `dispose_colony`.
 */
export function sellHiveColony(
  state: FarmState,
  colonyId: string,
  clock: SimClock,
): ColonyRemovalResult {
  const entry = state.apiary.find(
    (candidate) => candidate.colony.id === colonyId,
  );
  if (entry === undefined) return { ok: false, code: 'UNKNOWN_ID' };
  if (isColonyReservedForPollination(state.apiaryContracts, colonyId)) {
    return {
      ok: false,
      code: 'CONTRACT_REVIEW_REQUIRED',
      enablingTool: 'manage_bees action=cancel_contract',
    };
  }
  if (entry.colony.population <= 0) {
    return {
      ok: false,
      code: 'NO_LIVE_COLONY',
      enablingTool: 'manage_bees',
    };
  }
  if (
    entry.honeyWithdrawalUntilTick !== undefined &&
    entry.honeyWithdrawalUntilTick > clock.ticks
  ) {
    return {
      ok: false,
      code: 'HONEY_WITHDRAWAL_ACTIVE',
      enablingTool: 'manage_bees action=inspect',
    };
  }
  const { grade, distressed } = colonyDisposalGrade(entry.colony);
  if (distressed) {
    return {
      ok: false,
      code: 'COLONY_DISTRESSED',
      enablingTool: 'manage_bees',
    };
  }
  const derivedStanding = derivedApiaryBuyerStanding(state);
  const persistedBand = entry.buyerStanding?.band;
  const bandRank: Readonly<Record<string, number>> = {
    suspended: 0,
    watch: 1,
    reliable: 2,
    preferred: 3,
  };
  const band =
    persistedBand !== undefined &&
    (bandRank[persistedBand] ?? 2) < (bandRank[derivedStanding.band] ?? 2)
      ? persistedBand
      : derivedStanding.band;
  const saleCents = Math.max(
    0,
    Math.min(
      Number.MAX_SAFE_INTEGER,
      Math.round(
        entry.valueCents *
          buyerStandingPriceMultiplier(band, buyerStandingPremiumPct(band)),
      ),
    ),
  );
  const ledger = postLedgerEntry(state.ledger, clock, `Sell hive ${colonyId}`, [
    {
      accountId: 'cash',
      direction: 'debit',
      amountCents: saleCents,
    },
    {
      accountId: 'apiary',
      direction: 'credit',
      amountCents: saleCents,
    },
  ]);
  return {
    ok: true,
    state: {
      ...state,
      ledger,
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
      apiary: state.apiary.filter(
        (candidate) => candidate.colony.id !== colonyId,
      ),
      apiarySeams: (state.apiarySeams ?? []).filter(
        (seam) => seam.colonyId !== colonyId,
      ),
    },
    colonyId,
    grade,
    distressed,
    amountCents: saleCents,
  };
}
