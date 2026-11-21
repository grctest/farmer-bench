/** Models colony health, forage, pollination services, honey production, and contracts. */

export {
  APIARY_BLOOM_CALENDAR,
  apiaryWinterSurvivors,
  CALIBRATED_APIARY,
  surplusHoneyRevenueCentsPerHive,
} from './calibrated-livestock.ts';

import { uniqueNoticeId } from '../core/ids.ts';
import { rngPhaseCoordinate, uniform } from '../core/rng.ts';
import {
  assessHiveSiting,
  beekeeperFallout,
  bloomBonusForField,
  buyerStanding,
  forageIndex,
} from './apiary-quality.ts';
import {
  APIARY_BLOOM_CALENDAR,
  CALIBRATED_APIARY,
} from './calibrated-livestock.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import { beeFeedTicksRemaining } from './operational-rule-helpers.ts';
import type { FarmState } from './state/types.ts';
import { weatherForRunDay } from './weather.ts';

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
}

/** Persisted honey-buyer standing and its inputs. */
export interface ApiaryBuyerStandingState {
  readonly score: number;
  readonly band: 'preferred' | 'reliable' | 'watch' | 'suspended';
  readonly deliveredContracts?: number;
  readonly missedContracts?: number;
  readonly residueViolations?: number;
  readonly yearsTrading?: number;
  readonly lastUpdateYearIndex?: number;
  readonly lastUpdateDay?: number;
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
  readonly fulfilledColonies?: number;
  readonly settlementCents?: number;
  readonly pollinationDelivered?: boolean;
  readonly settlementNote?: string;
}

/** Standing derived from settled contracts and residue history, not self-reporting. */
export function derivedApiaryBuyerStanding(
  state: FarmState,
): ApiaryBuyerStandingState {
  const contracts = state.apiaryContracts ?? [];
  const deliveredContracts = contracts.filter(
    (contract) => contract.status === 'settled',
  ).length;
  const missedContracts = contracts.filter(
    (contract) =>
      contract.status === 'accepted' && contract.endDay < state.clock.day,
  ).length;
  const residueViolations = state.apiary.filter(
    (entry) => entry.colony.chemicalResidueViolation === true,
  ).length;
  const yearsTrading = state.clock.yearIndex + 1;
  const standing = buyerStanding({
    deliveredContracts,
    missedContracts,
    residueViolations,
    yearsTrading,
  });
  return {
    score: standing.score,
    band: standing.band,
    deliveredContracts,
    missedContracts,
    residueViolations,
    yearsTrading,
    lastUpdateYearIndex: state.clock.yearIndex,
    lastUpdateDay: state.clock.day,
  };
}

/** Structured bee update exchanged between bees callers. */
export interface BeeUpdate {
  readonly nectarFlow: number;
  readonly miteGrowth: number;
  readonly mortalityRate: number;
  readonly forageWeather?: number;
}

// @lat: [[livestock#Livestock and apiary#Apiary]]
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
  const miteLevel = Math.min(
    1,
    colony.miteLevel + update.miteGrowth * (1 - colony.healthPct / 100),
  );
  const healthPct =
    population <= 0
      ? 0
      : miteLevel > 0.5
        ? Math.max(0, colony.healthPct - 5)
        : Math.min(100, colony.healthPct + 1);
  return { ...colony, population, honeyKg, miteLevel, healthPct };
}

/** Returns pollination contribution score. */
export function pollinationContribution(colony: ColonyState): number {
  return colony.healthPct * colony.population;
}

/**
 * Bumper-flow oversupply. Honey the buyer channel cannot take
 * in the week either waits in booked dry storage (carryover cost per
 * lb-week) or sells late at an oversupply discount. A bumper flow above
 * buyer capacity without storage planning discounts the crop.
 */

/** Carryover dry-storage cost per lb per week (provisional). */
export const HONEY_CARRYOVER_STORAGE_CENTS_PER_LB_WEEK = 3;

/** Late-sale discount share on honey the channel and store cannot take. */
export const HONEY_OVERSUPPLY_DISCOUNT_SHARE = 0.25;

/** Share of the contract fee retained when no field pollination was delivered. */
export const POLLINATION_BOOKING_FEE_SHARE = 0.25;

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

/**
 * Prices a bumper honey flow against buyer capacity. The channel clears up
 * to its weekly cap at full price; booked storage carries the rest at a
 * weekly cost; honey with nowhere to go discounts. Storage planning is
 * what keeps a bumper flow whole.
 */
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

/** Stress of one hive move, applied through existing colony health. */
export interface HiveMoveStress {
  /** Colony health points lost to the move. */
  readonly healthLoss: number;
  readonly note: string;
}

/**
 * Stress for a hive move: moves without a briefed plan stress the colony
 * (logged, health effect via existing bee health); a planned night move
 * worked in daylight costs a further point. Briefed night moves are clean.
 */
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

const REQUIRED_HIVES_PER_ACRE: Readonly<Record<string, number>> = {
  pumpkin: 1.0,
  canola: 0.5,
  sunflower: 0.5,
  potato: 0.5,
  soybean: 0.25,
  apple: 1.0,
  almond: 2.0,
  buckwheat: 0.5,
  cucumber: 1.0,
  melon: 1.0,
  berry: 1.0,
  alfalfa: 0.5,
  dry_bean: 0.5,
  sugar_beet: 0.25,
  cover_mix: 0.25,
};

const CROP_SENSITIVITY: Readonly<Record<string, number>> = {
  pumpkin: 1.0,
  canola: 0.7,
  sunflower: 0.7,
  potato: 0.7,
  soybean: 0.25,
  apple: 0.9,
  almond: 1.0,
  buckwheat: 0.8,
  cucumber: 0.9,
  melon: 0.9,
  berry: 0.9,
  alfalfa: 0.7,
  dry_bean: 0.6,
  sugar_beet: 0.35,
  cover_mix: 0.3,
};

/** Returns the configured hive density for a crop, or zero when it has no requirement. */
export function requiredHivesPerAcre(cropId: string): number {
  return REQUIRED_HIVES_PER_ACRE[cropId] ?? 0;
}

/** Returns how strongly a crop's yield responds to pollination. */
export function pollinationSensitivity(cropId: string): number {
  return CROP_SENSITIVITY[cropId] ?? 0;
}

/** True when a calendar day falls inside any calibrated bloom window. */
export function apiaryBloomActive(day: number): boolean {
  if (!Number.isSafeInteger(day) || day < 1 || day > 365) return false;
  return APIARY_BLOOM_CALENDAR.some((window) => {
    const start = (window.startMonth - 1) * 30 + window.startDay;
    const end = (window.endMonth - 1) * 30 + window.endDay;
    return start <= end
      ? day >= start && day <= end
      : day >= start || day <= end;
  });
}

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
  const tMin = weather.tMinC ?? 25;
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
export function effectiveHives(
  apiary: readonly ApiaryState[],
  excludedColonyIds: ReadonlySet<string> = new Set(),
): number {
  return apiary.reduce(
    (total, apiaryEntry) =>
      total +
      (apiaryEntry.colony.population > 0 &&
      !excludedColonyIds.has(apiaryEntry.colony.id)
        ? (apiaryEntry.colony.healthPct / 100) *
          (apiaryEntry.placementFactor ?? 1)
        : 0),
    0,
  );
}

/** Due work and risks for the agent's apiary enterprise. */
export function apiaryAlerts(state: FarmState): readonly {
  readonly id: string;
  readonly kind: 'event';
  readonly message: string;
  readonly severity: 'low' | 'medium' | 'high';
}[] {
  const alerts: {
    id: string;
    kind: 'event';
    message: string;
    severity: 'low' | 'medium' | 'high';
  }[] = [];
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
    if (colony.healthPct < 50) {
      alerts.push({
        id: `apiary:health:${colony.id}`,
        kind: 'event',
        message: `${colony.id} colony health is ${Math.round(colony.healthPct)}%`,
        severity: 'high',
      });
    }
    if (colony.miteLevel > 0.4) {
      alerts.push({
        id: `apiary:mite:${colony.id}`,
        kind: 'event',
        message: `${colony.id} mite load ${Math.round(colony.miteLevel * 100)}%: treat (manage_bees action:treat)`,
        severity: colony.miteLevel > 0.6 ? 'high' : 'medium',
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
  }
  return alerts;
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
      const seed =
        typeof context.seed === 'string' ? context.seed : 'farmbench';
      // Calibrated forage weather: temperature, wind and rain gate flight
      // through the shared forage index (bloom-gated per colony below).
      // The rain-only proxy stays exported as the no-weather fallback.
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
      const inNectarSeason =
        day >= rules.nectar_season_start_day &&
        day <= rules.nectar_season_end_day;
      const activeSprayOrder = state.workOrders.some(
        (order) =>
          order.operation === 'spray' &&
          (order.status === 'active' ||
            (order.status === 'complete' &&
              order.lastProgressTick === completedClock.ticks)),
      );
      let feedExpenseCents = 0;
      const seamByColony = new Map(
        (state.apiarySeams ?? []).map((seam) => [seam.colonyId, seam]),
      );
      const stockedHerds = state.livestock.filter((herd) => herd.head > 0);
      let beekeeperHit = 0;
      let hiveHazardNotices: typeof state.notices = [];
      let apiary = state.apiary.map((entry) => {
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
        if (
          queenStatus === 'queenright' &&
          completedClock.day === 1 &&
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
          ) < rules.annual_queen_failure_probability
        ) {
          queenStatus = 'queenless';
          requeenUntilTick = undefined;
        }
        const queenlessMortalityRate =
          1 - (1 - rules.queenless_population_loss_per_week) ** (1 / (7 * 4));
        const currentDayOrdinal =
          completedClock.yearIndex * 365 + completedClock.day;
        let lastDriftExposureOrdinal = currentLastDriftExposureOrdinal;
        let driftExposure = false;
        if (
          entry.placement === 'spray_adjacent' &&
          activeSprayOrder &&
          lastDriftExposureOrdinal !== currentDayOrdinal
        ) {
          lastDriftExposureOrdinal = currentDayOrdinal;
          driftExposure =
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
            ) < rules.spray_drift_exposure_probability;
        }
        const placementFactor = entry.placementFactor ?? 1;
        const seam = seamByColony.get(entry.colony.id);
        // Forage linkage: a colony briefed onto a blooming field draws a
        // nectar bonus; a cut or bare field leaves it on dearth rations.
        // The same bloom read drives the calibrated forage index, so heat,
        // wind and rain measurably move honey, not just rain.
        let bloomMultiplier = 1;
        let blooming = inNectarSeason;
        if (seam?.fieldId !== undefined) {
          const field = state.fields.find(
            (candidate) => candidate.id === seam.fieldId,
          );
          const bonus = bloomBonusForField({
            ...(field?.cropStand?.cropId === undefined
              ? {}
              : { cropId: field.cropStand.cropId }),
            hasStand: field?.cropStand !== undefined,
            ...(field?.lastForageCutYearIndex === undefined ||
            field.lastForageCutDay === undefined
              ? {}
              : {
                  cutOrdinal:
                    field.lastForageCutYearIndex * 365 + field.lastForageCutDay,
                  clockOrdinal: currentDayOrdinal,
                }),
          });
          bloomMultiplier = bonus.nectarMultiplier;
          blooming = bonus.blooming;
        }
        const forageWeather = forageIndex({
          tMaxC: wx.tMaxC,
          tMinC: wx.tMinC,
          windMs: wx.windMs,
          precipMm: wx.precipMm,
          blooming,
        });
        let colony = updateColony(entry.colony, {
          nectarFlow:
            inNectarSeason &&
            queenStatus === 'queenright' &&
            !rentedColonyIds.has(entry.colony.id)
              ? (rules.daily_nectar_flow_kg *
                  placementFactor *
                  bloomMultiplier) /
                4
              : 0,
          miteGrowth: rules.daily_mite_growth / 4,
          mortalityRate:
            queenStatus === 'queenless'
              ? queenlessMortalityRate
              : rules.daily_mortality_rate / 4,
          forageWeather,
        });
        if (driftExposure) {
          colony = {
            ...colony,
            healthPct: Math.max(
              0,
              colony.healthPct - rules.spray_drift_health_loss_points,
            ),
          };
          // Beekeeper/spray coordination fallout: bloom-time drift poisons
          // the beekeeper relationship once per colony-day.
          const fallout = beekeeperFallout({
            hivesAdjacent: true,
            bloomSpray: inNectarSeason,
            coordinated: false,
          });
          beekeeperHit += fallout.standingHit;
        }
        // Livestock-hive interaction + winter stand bonus (seam-gated only).
        if (seam?.siteKind !== undefined && stockedHerds.length > 0) {
          const siting = assessHiveSiting(seam.siteKind);
          if (siting.code === 'SITING_STOCK_HAZARD') {
            colony = {
              ...colony,
              healthPct: Math.max(
                0,
                colony.healthPct - siting.colonyHealthPerDay / 4,
              ),
            };
            hiveHazardNotices = [
              ...hiveHazardNotices,
              {
                id: `NOTICE-HIVE-${entry.colony.id}-${completedClock.yearIndex}-${completedClock.day}`,
                day: completedClock.day,
                yearIndex: completedClock.yearIndex,
                phase: completedClock.phase,
                code: 'HIVE_STOCK_HAZARD',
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
          queenStatus === 'queenright' &&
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
          const rationKg = rules.winter_feed_target_kg / winterPhaseCount;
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

        if (
          day === rules.nectar_season_start_day &&
          context.completedClock.phase === 'night'
        ) {
          const shortfallKg = Math.min(
            rules.winter_feed_target_kg,
            winterFeedDeficitKg,
          );
          const populationLossFraction =
            rules.winter_feed_target_kg > 0
              ? (0.25 * shortfallKg) / rules.winter_feed_target_kg
              : 0;
          colony = {
            ...colony,
            healthPct: Math.max(0, colony.healthPct - shortfallKg),
            population: Math.round(
              colony.population * (1 - populationLossFraction),
            ),
          };
          winterFeedDeficitKg = 0;
        }

        // Feed ETA: ticks of winter reserve remaining at the daily ration.
        // Recomputed every tick from current stores, so it decrements as the
        // colony eats (honey first, then syrup).
        const dailyRationKg =
          (rules.winter_feed_target_kg / winterPhaseCount) * 4;
        const feedEtaTicks = beeFeedTicksRemaining(
          colony.honeyKg + syrupReserveKg,
          dailyRationKg,
        );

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
          ...(miteTreatment === undefined ? {} : { miteTreatment }),
          valueCents:
            Math.round(
              rules.hive_value_cents *
                (colony.population / rules.starting_population) *
                (colony.healthPct / 100),
            ) + syrupReserveValueCents,
        };
      });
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
      let pollinationRevenueCents = 0;
      const apiaryContracts = (state.apiaryContracts ?? []).map((contract) => {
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
          const field = state.fields.find(
            (candidate) => candidate.id === seam.fieldId,
          );
          return (
            field?.cropStand !== undefined &&
            pollinationSensitivity(field.cropStand.cropId) > 0 &&
            apiary.some(
              (entry) =>
                entry.colony.id === colonyId &&
                entry.colony.population > 0 &&
                entry.colony.healthPct > 0,
            )
          );
        });
        const fulfilledColonies = deliveredColonyIds.length;
        const settlementCents =
          fulfilledColonies > 0
            ? contract.feeCentsPerHive * fulfilledColonies
            : Math.round(
                contract.feeCentsPerHive *
                  contract.colonyIds.length *
                  POLLINATION_BOOKING_FEE_SHARE,
              );
        if (!Number.isSafeInteger(settlementCents)) {
          throw new RangeError(
            `pollination contract ${contract.id} settlement is unsafe`,
          );
        }
        pollinationRevenueCents += settlementCents;
        return {
          ...contract,
          status: 'settled' as const,
          fulfilledColonies,
          settlementCents,
          pollinationDelivered: fulfilledColonies > 0,
          calibratedFeeBandCentsPerHive:
            CALIBRATED_APIARY.pollinationContractCentsPerHive,
          ...(fulfilledColonies === 0
            ? {
                settlementNote:
                  'booking fee only: no field pollination delivery recorded',
              }
            : {}),
        };
      });
      if (!Number.isSafeInteger(pollinationRevenueCents)) {
        throw new RangeError('pollination contract settlements are unsafe');
      }
      const derivedStanding = derivedApiaryBuyerStanding({
        ...state,
        apiaryContracts,
      });
      apiary = apiary.map((entry) => ({
        ...entry,
        buyerStanding: derivedStanding,
      }));
      if (pollinationRevenueCents > 0) {
        ledger = postLedgerEntry(
          ledger,
          completedClock,
          'Settle apiary pollination contracts',
          [
            {
              accountId: 'cash',
              direction: 'debit',
              amountCents: pollinationRevenueCents,
            },
            {
              accountId: 'livestock_sales',
              direction: 'credit',
              amountCents: pollinationRevenueCents,
            },
          ],
        );
      }
      return {
        ...state,
        apiary,
        ledger,
        // Stung stock pay for hives dumped on their lanes (seam-gated only).
        livestock:
          hiveHazardNotices.length === 0
            ? state.livestock
            : state.livestock.map((herd) =>
                herd.head > 0
                  ? {
                      ...herd,
                      healthPct: Math.max(0, (herd.healthPct ?? 100) - 0.25),
                    }
                  : herd,
              ),
        // Bloom-time drift poisons the beekeeper relationship.
        ...(beekeeperHit === 0 || state.neighbours === undefined
          ? {}
          : {
              neighbours: state.neighbours.map((neighbour) =>
                neighbour.kind === 'beekeeper'
                  ? {
                      ...neighbour,
                      standing: Math.max(0, neighbour.standing - beekeeperHit),
                      lastInteractionYearIndex: completedClock.yearIndex,
                      lastInteractionDay: completedClock.day,
                    }
                  : neighbour,
              ),
            }),
        notices: [
          ...state.notices,
          ...hiveHazardNotices,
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
          pollinationRevenueCents > 0
            ? {
                ...state.finance,
                cashCents: accountBalanceCents(ledger, 'cash'),
              }
            : state.finance,
        ...(state.apiaryContracts === undefined ? {} : { apiaryContracts }),
      };
    },
  };
}
