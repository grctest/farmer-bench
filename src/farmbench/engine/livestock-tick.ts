/** Per-herd livestock tick body (split from livestock.ts for CS-01). */
// NOTE (audit 2026-11-09): believed-unused dead code, kept intentionally.
// updateLivestockExtended/mortalityCheck are superseded stubs (the live tick
// uses updateLivestock); milkPriceCents, auctionPriceCents,
// contractQualityGrade, and processorDeliveryAccepted have no callers.
import type { AnimalDefinition } from '../catalog/schemas.ts';
import { uniqueNoticeId } from '../core/ids.ts';
import { rngPhaseCoordinate, uniform } from '../core/rng.ts';
import {
  calibratedFeedConversionRatio,
  calibratedPeakYieldKg,
  dairyDryOffDue,
  livestockRoleForHerd,
} from './calibrated-livestock.ts';
import {
  beddingStalenessPenaltyPerDay,
  careStatus,
  damSideDystociaRisk,
  daysSinceBedding,
} from './care.ts';
import type { SimClock } from './clock.ts';
import {
  BULK_TANK_CAPACITY_L,
  bulkTankOccupancyLitres,
  coolerForHerdWithTank,
  dairyTankTick,
  deriveMilkComponents,
  dumpedMilkLossCents,
  type HerdCoolerState,
  mastitisRiskFromBedding,
  mastitisRiskFromMissedMilking,
  mastitisSccUplift,
  milkLitresToUnits,
  milkUnitsToLitres,
  rebreedingStatus,
  tankDumpNotice,
} from './dairy-operations.ts';
import {
  isPastureGrowingSeason,
  MANURE_CAPTURE_SHARE,
  MONOGASTRIC_COLD_UPLIFT,
  PADDOCK_REST_DAYS_REQUIRED,
  PARASITE_LOAD_FLOOR,
  parasiteDaysToClean,
  RUMINANT_COLD_UPLIFT,
  winterRationForHousing,
} from './grazing.ts';
import { HOUSING_GUIDE_MATRIX, housingKindForHerd } from './housing.ts';
import {
  grazeablePastureAcres,
  overstockingConditionPenalty,
  overstockingMortalityUplift,
  pastureGrazingGroups,
  stockingDensityAuHa,
  sustainableAuPerHaForSpecies,
} from './housing-grazing.ts';
import { postLedgerEntry } from './ledger.ts';
import type { LivestockGroup, LivestockUpdate } from './livestock.ts';
import {
  advanceHerdGestation,
  BREEDING_WINDOWS,
  feedConversionGainKg,
  herdBreedingSpecies,
} from './livestock-breeding.ts';
import {
  type LivestockDetail,
  sireEpdHerdProjection,
  writeHerdCalvingGenetics,
} from './livestock-cohorts.ts';
import {
  herdHousingCapacityHead,
  MANURE_HANDLING_CENTS_PER_HEAD_DAY,
} from './livestock-constants.ts';
import {
  coldStressIndex,
  feedHazard,
  feedHazardLotNotice,
  nextBcsHistory,
  stressIsDangerous,
} from './livestock-depth.ts';
import {
  advanceHerdDetail,
  penSeirPrevalencePct,
} from './livestock-detail-tick.ts';
import {
  advanceHerdDisease,
  feedlotSharedFacilityMultiplier,
  herdSharesWaterWith,
  neighbourIntroductionMultiplier,
} from './livestock-disease.ts';
import { dairyPeakYieldKgForHerd } from './livestock-genetics.ts';
import { ageClassForAge, weightAtAgeKg } from './livestock-growth.ts';
import {
  clinicalRecoveryComplete,
  cohortGrowthPotentialKg,
  deriveClinicalSick,
  isWithdrawalComplete,
  treatmentFailedFromState,
} from './livestock-health.ts';
import {
  type CalvingDystocia,
  CREEP_WARMTH_CENTS_PER_DAY,
  dystociaAtCalving,
  herdDiscipline,
  herdWithDamSideDystociaWeight,
  NEWBORN_COHORT_WINDOW_DAYS,
  newbornAgeDaysFor,
  parasiteLoadForHerd,
  penConditionGainFactor,
  shearReliefActive,
  WELFARE_SPECIES_BANDS,
} from './livestock-husbandry.ts';
import {
  appendHerdMovement,
  materialVectorEpisodeIdFor,
  resolveMaterialVectorExposure,
} from './livestock-movements.ts';
import {
  applyMineralTick,
  applyNightlyCopperDose,
  assessCopperPoisoning,
  COLOSTRUM_LITRES_PER_CALF,
  colostrumMortalityInputs,
  recordHerdBirth,
  resetColostrumForYear,
  topUpWinterReserve,
} from './livestock-nutrition.ts';
import {
  effectiveShelterKind,
  FEED_HAZARD_QUALITY_FACTOR,
  heatBandsForSpecies,
  heatFactorForHerd,
  layerFeedIndex,
  mitigateThermalLoad,
  persistedRationOutputMultiplier,
  shelterThermalRelief,
  thermalBandsForDay,
  thermalLoadMultiplier,
  tmrTopDressActive,
} from './livestock-ration.ts';
import {
  dailyWaterNeedLPerHead,
  feedQualityFromValue,
  waterFreezeFraction,
} from './livestock-reserves.ts';
import {
  applyFoxRaid,
  diseasePenalties,
  herdSufficiency,
  paddockPastureIntake,
  pastureIntake,
  productUnitsPerHead,
  settleMortality,
  waterAvailabilityForHerd,
} from './livestock-tick-helpers.ts';
import { nextLayerShellQualityPct } from './poultry.ts';
import { powerAvailable } from './power-system.ts';
import { predationIntroductionMultiplier } from './predation.ts';
import { withoutGuardianWalkStamp } from './species-husbandry.ts';
import type { FarmState, HerdState, NoticeState } from './state/types.ts';
import type { TickSystemContext } from './tick.ts';
import { vaccineEfficacy } from './vaccine-efficacy.ts';
import { stockWaterHeated, waterSystemStatus } from './water-operations.ts';
import type { DailyWeather } from './weather.ts';

const CALIBRATED_PEAK_YIELD_KG = calibratedPeakYieldKg();

declare module './state/herd-state.ts' {
  interface HerdState {
    readonly tickMortalityDebt?: number;
    readonly tickConditionOffset?: number;
    readonly predationLossCents?: number;
    readonly realizedLossCents?: number;
    readonly estimatedLossCents?: number;
    readonly thermalFactor?: number;
  }
}

const REALIZED_LOSS_DAILY_VALUE_SHARE = 0.02;
/** Ongoing fan power cost (cents per head per airflow hour per night). */
const VENTILATION_CENTS_PER_HEAD_HOUR = 0.1;
const HEAT_CONSEQUENCE_MORTALITY_SHARE = 0.0002;
const PARASITE_CONSEQUENCE_MORTALITY_SHARE = 0.0001;
/** Hard ceiling on the prevalence-attributable nightly mortality share. */
const WITHIN_HERD_MORTALITY_CAP = 0.0005;

/** Bounded nightly mortality share contributed by within-herd prevalence. */
function withinHerdMortalityFor(
  prevalencePct: number,
  severity: number,
): number {
  const boundedPct = Number.isFinite(prevalencePct)
    ? Math.max(0, Math.min(100, prevalencePct))
    : 0;
  const boundedSeverity = Number.isFinite(severity)
    ? Math.max(0, Math.min(1, severity))
    : 0;
  return Math.min(
    WITHIN_HERD_MORTALITY_CAP,
    (boundedPct / 100) * boundedSeverity * 0.001,
  );
}

/**
 * Species id used for growth-curve/FCR lookups. Swine stage roles (nursery,
 * sow) resolve to their own calibrated baseline instead of collapsing onto
 * the finisher `swine` entry; every other species keeps its species id.
 */
export function herdGrowthSpeciesId(herd: HerdState): string {
  const role = livestockRoleForHerd({
    speciesId: herd.speciesId,
    ...(herd.sowHead === undefined ? {} : { sowHead: herd.sowHead }),
    ...(herd.avgWeightKg === undefined
      ? {}
      : { avgWeightKg: herd.avgWeightKg }),
    ...(herd.daysSinceBirth === undefined
      ? {}
      : { daysSinceBirth: herd.daysSinceBirth }),
  });
  if (role === 'swine_nursery' || role === 'swine_sow') return role;
  return herd.speciesId;
}

// @lat: [[design-decisions#Design decisions#Cycle-free module graph]]
/** Mutable context shared while advancing one herd through a tick. */
export interface LivestockHerdTickContext {
  readonly state: FarmState;
  readonly context: TickSystemContext;
  readonly animalById: ReadonlyMap<string, AnimalDefinition>;
  readonly beddingShort: boolean;
  /** Per-herd shortfall ids; when present it overrides the farm-wide flag. */
  readonly beddingShortHerdIds?: ReadonlySet<string>;
  readonly night: boolean;
  readonly runWx: DailyWeather;
  readonly foxRaid: boolean;
  readonly drought: boolean;
  readonly coolerFailure: boolean;
  readonly diseaseOutbreak: boolean;
  readonly wildlife: boolean;
  readonly livestockCoverFactor: number;
  readonly livestockDetail: LivestockDetail;
  readonly seed: string;
  /** Calibrated nightly mortality share from an active heat dome. */
  readonly heatDomeMortality?: number;
  /** Herd ids with a purchased/paid trough heater (water-operations seam). */
  readonly heatedTroughs: readonly string[];
  readonly growthRatio: Readonly<Record<string, number>>;
  readonly startWeightKg: Readonly<Record<string, number>>;
  readonly capWeightKg: Readonly<Record<string, number>>;
  readonly pastureFeedKgByHerd: Map<string, number>;
  fields: FarmState['fields'];
  paddocks: FarmState['paddocks'];
  inventory: FarmState['inventory'];
  notices: NoticeState[];
  ledger: FarmState['ledger'];
  detailGenetics: FarmState['genetics'];
  /** Supplied by the owner module so this tick module never imports it back. */
  readonly updateLivestock: (
    group: LivestockGroup,
    update: LivestockUpdate,
  ) => LivestockGroup;
}

// @lat: [[livestock-systems#Livestock systems#Welfare and husbandry]]
/** Thermal, water-freeze and mineral reserve updates for one herd tick. */
export function thermalReserveForHerd(
  herd: HerdState,
  runWx: DailyWeather,
  headAfterFox: number,
  night: boolean,
  notices: NoticeState[],
  completedClock: SimClock,
  troughHeated: boolean,
  heatDomeMortality = 0,
): {
  readonly tMinC: number;
  readonly thermalMortality: number;
  readonly thermalHealthPenalty: number;
  readonly thermalFactor: number;
  readonly retainedWaterQuality: Partial<Pick<HerdState, 'waterQuality'>>;
  readonly retainedMinerals: Partial<Pick<HerdState, 'minerals'>>;
} {
  const shelterKind = effectiveShelterKind(herd);
  const bands = thermalBandsForDay(() => runWx, herd.speciesId);
  const tMaxC = bands.tMaxC;
  const tMinC = bands.tMinC;
  let thermalMortality = bands.thermalMortality;
  let thermalHealthPenalty = bands.thermalHealthPenalty;
  // Wind chill is the live cold-danger signal: a calm -10 C day and a
  // 12 m/s -10 C day must no longer impose identical cold load. The
  // published windbreak relief cuts the added wind component below.
  const windChillC = coldStressIndex(tMinC, runWx.windMs ?? 0);
  const coldDanger = stressIsDangerous(windChillC, 'cold');
  if (coldDanger && windChillC < tMinC) {
    const windCut = shelterThermalRelief(shelterKind).coldFactor;
    const addedPenalty =
      Math.round((tMinC - windChillC) * 0.05 * windCut * 100) / 100;
    thermalHealthPenalty += addedPenalty;
    thermalMortality += Math.min(0.02, addedPenalty * 0.001);
  }
  const relief = mitigateThermalLoad({
    thermalMortality,
    thermalHealthPenalty,
    tMaxC,
    shelterKind,
    speciesId: herd.speciesId,
  });
  thermalMortality = relief.thermalMortality;
  thermalHealthPenalty = relief.thermalHealthPenalty;
  let thermalFactor = 1;
  if (tMaxC >= heatBandsForSpecies(herd.speciesId).intakeOnsetC) {
    const housingCap = herdHousingCapacityHead(herd);
    const heat = heatFactorForHerd({
      speciesId: herd.speciesId,
      tMaxC: runWx.tMaxC,
      relativeHumidityPct: runWx.relativeHumidityPct,
      ...(Number.isFinite(herd.ventilationAirflowHours)
        ? { airflowHours: herd.ventilationAirflowHours as number }
        : {}),
      densityRatio: housingCap > 0 ? herd.head / housingCap : 0,
      waterAvailable: (herd.waterReserveL ?? 0) > 0,
      ...(shelterKind === undefined ? {} : { shelterKind }),
      shorn:
        herd.speciesId === 'sheep' &&
        shearReliefActive(
          herd,
          completedClock.yearIndex * 365 + completedClock.day,
        ),
    });
    thermalFactor = heat.factor;
    const multiplier = thermalLoadMultiplier(thermalFactor);
    thermalHealthPenalty =
      Math.round(thermalHealthPenalty * multiplier * 1000) / 1000;
    thermalMortality =
      Math.round(thermalMortality * multiplier * 100000) / 100000;
    if (heatDomeMortality > 0) {
      thermalMortality =
        Math.round(
          Math.min(0.05, thermalMortality + heatDomeMortality) * 100000,
        ) / 100000;
    }
  }
  if (night && relief.relieved && relief.note !== null) {
    notices.push({
      id: uniqueNoticeId(
        `NOTICE-SHELTER-${herd.id}-${completedClock.yearIndex}-${completedClock.day}`,
        notices,
      ),
      day: completedClock.day,
      yearIndex: completedClock.yearIndex,
      phase: completedClock.phase,
      code: 'THERMAL_SHELTERED',
      message: `${herd.id} ${relief.note}`,
    });
  }
  if (night && coldDanger) {
    notices.push({
      id: uniqueNoticeId(
        `NOTICE-COLD-STRESS-${herd.id}-${completedClock.yearIndex}-${completedClock.day}`,
        notices,
      ),
      day: completedClock.day,
      yearIndex: completedClock.yearIndex,
      phase: completedClock.phase,
      code: 'COLD_STRESS_DANGER',
      message: `${herd.id} wind chill ${windChillC} C (air ${tMinC} C): shelter or windbreak cuts the night's cold load — set manage_livestock action:shelter`,
    });
  }
  // Persist the computed frozen share even for a herd that has no water-quality
  // record yet: an opening herd must surface the freeze alert before the next
  // night is written, not stay silent until a test round creates the record.
  const retainedWaterQuality = {
    waterQuality: {
      ...(herd.waterQuality ?? { qualityScore: 1 }),
      frozenFraction: waterFreezeFraction(tMinC, troughHeated),
    },
  };
  let retainedMinerals: Partial<Pick<HerdState, 'minerals'>> = {};
  // Mineral depletion plus the balancing loop: covered herds eat one
  // extra daily need overnight and clear the oldest real flag.
  if (herd.minerals !== undefined) {
    const outcome = applyMineralTick({
      minerals: herd.minerals,
      head: headAfterFox,
      night,
      ...(herd.conditionScore === undefined
        ? {}
        : { conditionScore: herd.conditionScore }),
      ...(herd.healthPct === undefined ? {} : { healthPct: herd.healthPct }),
    });
    if (night && outcome.clearedFlag !== null) {
      notices.push({
        id: uniqueNoticeId(
          `NOTICE-MINERAL-${herd.id}-${completedClock.yearIndex}-${completedClock.day}`,
          notices,
        ),
        day: completedClock.day,
        yearIndex: completedClock.yearIndex,
        phase: completedClock.phase,
        code: 'MINERAL_BALANCED',
        message: `${herd.id} worked down ${outcome.clearedFlag} from the mineral reserve`,
      });
    }
    retainedMinerals = {
      minerals: {
        ...herd.minerals,
        inventoryKg: outcome.inventoryKg,
        deficiencyFlags: outcome.deficiencyFlags,
      },
    };
  }
  return {
    tMinC,
    thermalMortality,
    thermalHealthPenalty,
    thermalFactor,
    retainedWaterQuality,
    retainedMinerals,
  };
}

interface DailyHealthPenalties {
  readonly speciesId: string;
  readonly thermal: number;
  readonly disease: number;
  readonly overstock: number;
  readonly grazing: number;
  readonly rangeBonus: number;
  readonly care: number;
  readonly dHealth: number;
  readonly dystociaPenalty: number;
  readonly beddingShort: boolean;
  readonly night: boolean;
}

function adjustedHealthPct(
  current: number,
  penalties: DailyHealthPenalties,
): number {
  // The published welfare band is the single authority for which species feel
  // a bedding shortfall; ruminants and layers are sensitive, broilers/feedlot/
  // swine are not.
  const beddingSensitive =
    WELFARE_SPECIES_BANDS[penalties.speciesId]?.beddingSensitive === true;
  const beddingDebit =
    penalties.beddingShort &&
    beddingSensitive &&
    penalties.night &&
    current < 100
      ? 0.25
      : 0;
  const deduction =
    penalties.thermal +
    penalties.disease +
    penalties.overstock * 0.5 +
    penalties.grazing +
    penalties.care +
    penalties.dHealth +
    penalties.dystociaPenalty +
    beddingDebit;
  if (deduction <= 0 && penalties.rangeBonus <= 0) return current;
  return Math.max(0, Math.min(100, current - deduction + penalties.rangeBonus));
}

function herdHasTickReserves(
  herd: HerdState,
  tick: LivestockHerdTickContext,
): boolean {
  const animal = tick.animalById.get(herd.speciesId);
  if (animal === undefined) return false;
  const feedNeedKg = (herd.head * animal.daily_feed_kg_per_head) / 4;
  const waterNeedL =
    (herd.head *
      dailyWaterNeedLPerHead(animal.daily_water_l_per_head, tick.drought)) /
    4;
  const water = waterSystemStatus(
    tick.state,
    herd,
    tick.seed,
    tick.context.completedClock.day,
  );
  const feedOk = (herd.feedReserveKg ?? 0) >= feedNeedKg;
  const waterOk = water.supplyL >= waterNeedL;
  if (tick.night && !waterOk) {
    const clock = tick.context.completedClock;
    const failed = water.failed;
    const pumpFailed = water.failedPumpAssetIds.length > 0;
    const code = failed
      ? pumpFailed
        ? 'STOCK_WATER_PUMP_FAILED'
        : 'WATER_SYSTEM_FAILED'
      : 'STOCK_WATER_FROZEN';
    tick.notices.push({
      id: uniqueNoticeId(
        `NOTICE-${code}-${herd.id}-${clock.yearIndex}-${clock.day}`,
        tick.notices,
      ),
      day: clock.day,
      yearIndex: clock.yearIndex,
      phase: clock.phase,
      code,
      message: failed
        ? pumpFailed
          ? `${herd.id} stock water unavailable: failed pump ${water.failedPumpAssetIds.join(', ')}; use repair_infrastructure_asset`
          : `${herd.id} stock water unavailable: water_system failed; use repair_structure`
        : `${herd.id} stock water frozen: only ${water.supplyL} L drinkable of ${waterNeedL} L needed; use manage_water_ops action:heater`,
      ...(pumpFailed
        ? {
            failedAssetIds: water.failedPumpAssetIds,
            enablingTool: 'repair_infrastructure_asset',
          }
        : failed
          ? { enablingTool: 'repair_structure' }
          : { enablingTool: 'manage_water_ops' }),
    });
  }
  return feedOk && waterOk;
}

function careOverdueNotice(
  herdId: string,
  clock: SimClock,
  notices: readonly NoticeState[],
): NoticeState {
  return {
    id: uniqueNoticeId(
      `NOTICE-CARE-${herdId}-${clock.yearIndex}-${clock.day}`,
      notices,
    ),
    day: clock.day,
    yearIndex: clock.yearIndex,
    phase: clock.phase,
    code: 'CARE_OVERDUE',
    message: `Herd ${herdId} has overdue husbandry duties`,
  };
}

/** Finalizes gain, thermal health, nightly notices and the feed ledger. */
function finalizeHerdTick(input: {
  readonly herd: HerdState;
  readonly updated: LivestockGroup;
  readonly growthRatio: number | undefined;
  readonly discipline: { readonly gainMultiplier: number };
  readonly night: boolean;
  readonly context: TickSystemContext;
  readonly thermalHealthPenalty: number;
  readonly diseaseHealthPenalty: number;
  readonly overstock: number;
  readonly grazingPenalty: number;
  readonly rangeBonus: number;
  readonly dHealth: number;
  readonly dystocia: CalvingDystocia | null;
  readonly beddingShort: boolean;
  readonly tankDumpShareValue: number;
  readonly coolerFailure: boolean;
  readonly tankTempC: number;
  /** Litres of bulk-tank capacity bound to this herd, absent when untanked. */
  readonly tankCapacityL?: number | undefined;
  /** Bulk-tank litres already occupied by other herds and unsold milk lots. */
  readonly tankOccupancyElsewhereL?: number | undefined;

  readonly nextDaysSinceBirth: number | undefined;
  /** Days since the persisted calving stamp, when the herd carries one. */
  readonly daysSinceCalving: number | undefined;
  readonly notices: NoticeState[];
  readonly ledger: FarmState['ledger'];
  readonly tick: LivestockHerdTickContext;
  readonly feedHeadCount: number;
  readonly feedQuality: number;
  readonly pastureFeedKgPerHead: number;
  readonly winterTopUpKg: number;
  readonly winterTopUpCents: number;
}): {
  readonly avgWeightKg: number | undefined;
  readonly thermallyStressed: LivestockGroup;
  readonly ledger: FarmState['ledger'];
  readonly feedConsumedKg: number;
  readonly gainKg: number;
} {
  const {
    herd,
    updated,
    growthRatio,
    discipline,
    night,
    context,
    thermalHealthPenalty,
    diseaseHealthPenalty,
    overstock,
    grazingPenalty,
    rangeBonus,
    dHealth,
    dystocia,
    beddingShort,
    tankDumpShareValue,
    coolerFailure,
    tankTempC,
    tankCapacityL,
    tankOccupancyElsewhereL,
    nextDaysSinceBirth,
    daysSinceCalving,
    notices,
    tick,
    feedHeadCount,
    feedQuality,
    pastureFeedKgPerHead,
    winterTopUpKg,
    winterTopUpCents,
  } = input;
  let { ledger } = input;
  const START_WEIGHT_KG = tick.startWeightKg;
  const CAP_WEIGHT_KG = tick.capWeightKg;
  // Gain follows usable intake from reserves and pasture. Winter forage moved
  // into the reserve this tick is consumed feed too, not a negative drawdown.
  const reserveFeedConsumedKg = Math.max(
    0,
    (herd.feedReserveKg ?? 0) + winterTopUpKg - updated.feedReserveKg,
  );
  const feedConsumedKg =
    reserveFeedConsumedKg * feedQuality + pastureFeedKgPerHead * feedHeadCount;
  const ratio = growthRatio;
  const growthSpeciesId = herdGrowthSpeciesId(herd);
  // A sow's longer life cycle caps at her 220 kg mature weight; a nursery pig
  // still grows toward the finisher market weight so it can cross the 25 kg
  // role boundary instead of stalling at the nursery exit weight.
  const growthCapSpecies =
    growthSpeciesId === 'swine_sow' ? 'swine_sow' : herd.speciesId;
  const cap = CAP_WEIGHT_KG[growthCapSpecies] ?? CAP_WEIGHT_KG[herd.speciesId];
  // An unweighed herd starts from its age-structured curve weight rather than
  // a flat batch constant, so young stock is not valued at mature weight.
  const startingWeightKg =
    herd.avgWeightKg ??
    (herd.daysSinceBirth === undefined
      ? (START_WEIGHT_KG[herd.speciesId] ?? 0)
      : weightAtAgeKg(herd.speciesId, herd.daysSinceBirth));
  const feedGainKg =
    ratio === undefined || feedHeadCount <= 0
      ? 0
      : feedConversionGainKg(feedConsumedKg / feedHeadCount, ratio);
  // `cohortGrowthPotentialKg` publishes a daily ceiling, while the night
  // feed gain is per tick (four ticks per day). Scale the ceiling to the tick
  // so a full ration cannot exceed the advertised daily gain.
  const gainKg =
    ratio === undefined
      ? 0
      : Math.min(
          feedGainKg,
          cohortGrowthPotentialKg(growthCapSpecies, startingWeightKg) / 4,
        ) * discipline.gainMultiplier;
  const avgWeightKg =
    ratio === undefined
      ? herd.avgWeightKg
      : Math.min(cap ?? Number.POSITIVE_INFINITY, startingWeightKg + gainKg);
  // Stale bedding costs condition even for a fully fed and watered flock;
  // feed/water neglect remains gated on missing tick reserves.
  const beddingCarePenalty = night
    ? beddingStalenessPenaltyPerDay(herd, context.completedClock)
    : 0;
  const otherCarePenalty =
    night && !herdHasTickReserves(herd, tick)
      ? Math.max(
          0,
          careStatus(herd, context.completedClock).healthPenaltyPerDay -
            beddingCarePenalty,
        )
      : 0;
  const carePenalty =
    Math.round((beddingCarePenalty + otherCarePenalty) * 100) / 100;
  const heldUnits = updated.productUnits ?? 0;
  // Tank capacity is litres; held units are pounds. Only the space left after
  // other herds and unsold lots bounds this herd, and excess milk must post a
  // real loss rather than disappearing silently.
  const tankAvailableL =
    tankCapacityL === undefined
      ? undefined
      : Math.max(0, tankCapacityL - (tankOccupancyElsewhereL ?? 0));
  const tankMaxUnits =
    tankAvailableL === undefined
      ? undefined
      : Math.round(milkLitresToUnits(tankAvailableL) * 100) / 100;
  const clampedUnits =
    tankMaxUnits === undefined ? heldUnits : Math.min(heldUnits, tankMaxUnits);
  const tankOverflowUnits =
    tankDumpShareValue >= 1 ? 0 : Math.max(0, heldUnits - clampedUnits);
  const thermallyStressed = {
    ...updated,
    ...(tankMaxUnits === undefined ? {} : { productUnits: clampedUnits }),
    healthPct: adjustedHealthPct(updated.healthPct, {
      speciesId: herd.speciesId,
      // The thermal band is a daily figure; spread it across the four daily
      // ticks instead of charging 4x the documented band.
      thermal: thermalHealthPenalty / 4,
      disease: diseaseHealthPenalty,
      overstock,
      grazing: grazingPenalty,
      rangeBonus,
      care: carePenalty,
      dHealth,
      dystociaPenalty: dystocia?.damHealthPenalty ?? 0,
      beddingShort,
      night,
    }),
  };
  if (carePenalty > 0) {
    notices.push(careOverdueNotice(herd.id, context.completedClock, notices));
  }
  const dumpNotice = tankDumpNotice({
    herdId: herd.id,
    isDairy: herd.speciesId === 'dairy_cow',
    night,
    coolerFailure,
    dumpShare: tankDumpShareValue,
    productUnits: updated.productUnits ?? 0,
    tankTempC,
  });
  if (dumpNotice !== null) {
    notices.push({
      id: `NOTICE-${dumpNotice.idSuffix}-${herd.id}-${context.completedClock.yearIndex}-${context.completedClock.day}`,
      day: context.completedClock.day,
      yearIndex: context.completedClock.yearIndex,
      phase: context.completedClock.phase,
      code: dumpNotice.code,
      message: dumpNotice.message,
    });
  }
  if (night && herd.speciesId === 'dairy_cow' && tankDumpShareValue >= 1) {
    const lossCents = dumpedMilkLossCents({
      productUnits: heldUnits,
      ...(herd.milkFatPct === undefined ? {} : { fatPct: herd.milkFatPct }),
      ...(herd.milkProteinPct === undefined
        ? {}
        : { proteinPct: herd.milkProteinPct }),
      ...(herd.scc === undefined ? {} : { scc: herd.scc }),
      ...(herd.antibioticScreenPositive === undefined
        ? {}
        : { antibioticScreenPositive: herd.antibioticScreenPositive }),
    });
    if (lossCents > 0) {
      ledger = postLedgerEntry(
        ledger,
        context.completedClock,
        `Dumped bulk milk loss: ${herd.id}`,
        [
          { accountId: 'losses', direction: 'debit', amountCents: lossCents },
          {
            accountId: 'owner_equity',
            direction: 'credit',
            amountCents: lossCents,
          },
        ],
        `DUMPED-MILK:${herd.id}:${context.completedClock.yearIndex}-${context.completedClock.day}-${context.completedClock.phase}`,
      );
    }
  }
  if (tankOverflowUnits > 0 && herd.speciesId === 'dairy_cow') {
    const lossCents = dumpedMilkLossCents({
      productUnits: tankOverflowUnits,
      ...(herd.milkFatPct === undefined ? {} : { fatPct: herd.milkFatPct }),
      ...(herd.milkProteinPct === undefined
        ? {}
        : { proteinPct: herd.milkProteinPct }),
      ...(herd.scc === undefined ? {} : { scc: herd.scc }),
      ...(herd.antibioticScreenPositive === undefined
        ? {}
        : { antibioticScreenPositive: herd.antibioticScreenPositive }),
    });
    if (lossCents > 0) {
      ledger = postLedgerEntry(
        ledger,
        context.completedClock,
        `Bulk tank capacity overflow loss: ${herd.id}`,
        [
          { accountId: 'losses', direction: 'debit', amountCents: lossCents },
          {
            accountId: 'owner_equity',
            direction: 'credit',
            amountCents: lossCents,
          },
        ],
        `TANK-OVERFLOW:${herd.id}:${context.completedClock.yearIndex}-${context.completedClock.day}-${context.completedClock.phase}`,
      );
    }
    const overflowL =
      Math.round(milkUnitsToLitres(tankOverflowUnits) * 100) / 100;
    notices.push({
      id: uniqueNoticeId(
        `NOTICE-TANK-FULL-${herd.id}-${context.completedClock.yearIndex}-${context.completedClock.day}`,
        notices,
      ),
      day: context.completedClock.day,
      yearIndex: context.completedClock.yearIndex,
      phase: context.completedClock.phase,
      code: 'TANK_FULL',
      message:
        `Bulk tank full: ${herd.id} milk overflowed ${overflowL} L and was lost; ` +
        'sell productId=milk to free headroom',
    });
  }
  const breedingTag = herdBreedingSpecies(herd.speciesId);
  if (night && breedingTag !== null && herd.breeding?.status !== 'bred') {
    const window = BREEDING_WINDOWS[breedingTag];
    const status = rebreedingStatus({
      species: breedingTag,
      // Rebreeding measures from the last calving, not the dam's lifetime
      // age; the age fallback keeps legacy herds without a birth stamp.
      daysSinceBirth: daysSinceCalving ?? nextDaysSinceBirth ?? 9_999,
      gestationDays: window?.gestationDays ?? 283,
    });
    if (status.overdueDays === 60) {
      notices.push({
        id: uniqueNoticeId(
          `NOTICE-REBREED-${herd.id}-${context.completedClock.yearIndex}-${context.completedClock.day}`,
          notices,
        ),
        day: context.completedClock.day,
        yearIndex: context.completedClock.yearIndex,
        phase: context.completedClock.phase,
        code: 'REBREEDING_OVERDUE',
        message: `${herd.id} is 60 days past the target rebreeding window`,
      });
    }
  }
  const feedConsumedCents =
    (herd.feedReserveValueCents ?? 0) +
    winterTopUpCents -
    (updated.feedReserveValueCents ?? 0);
  if (feedConsumedCents > 0) {
    // Realize the seasonal layer ration index on the nightly feed expense.
    // The reserve carries book value; a layer's consumed ration is marked to
    // the crop-day index so winter feed costs more and summer costs less even
    // when the flock is running off a previously stocked reserve.
    const day = context.completedClock.day;
    const seasonalIndex =
      herd.speciesId === 'layer' &&
      Number.isSafeInteger(day) &&
      day >= 1 &&
      day <= 365
        ? layerFeedIndex(day)
        : 1;
    const seasonalFeedConsumedCents = Math.round(
      feedConsumedCents * seasonalIndex,
    );
    ledger = postLedgerEntry(
      ledger,
      context.completedClock,
      `Livestock feed: ${herd.id}`,
      [
        {
          accountId: 'feed',
          direction: 'debit',
          amountCents: seasonalFeedConsumedCents,
        },
        {
          accountId: 'inventory',
          direction: 'credit',
          amountCents: seasonalFeedConsumedCents,
        },
      ],
    );
  }
  return {
    avgWeightKg,
    thermallyStressed,
    ledger,
    feedConsumedKg,
    gainKg,
  };
}

// @lat: [[livestock#Livestock and apiary#Herds]]
// @lat: [[livestock-systems#Livestock systems#Disease and health#Aggregate tick exposure and material-vector episodes]]
/** Advances one herd and writes shared tick state back to its context. */
export function advanceHerdForTick(
  herd: HerdState,
  tick: LivestockHerdTickContext,
): HerdState {
  const {
    state,
    context,
    animalById,
    night,
    runWx,
    foxRaid,
    drought,
    coolerFailure,
    diseaseOutbreak,
    wildlife,
    livestockCoverFactor,
    livestockDetail,
    seed,
    heatedTroughs,
    growthRatio: GROWTH_RATIO,
    startWeightKg: START_WEIGHT_KG,
    capWeightKg: CAP_WEIGHT_KG,
  } = tick;
  let fields = tick.fields;
  let inventory = tick.inventory;
  let ledger = tick.ledger;
  let detailGenetics = tick.detailGenetics;
  // Per-head tick feed need captured for the post-tick material-vector probe
  // (the IIFE scope owns the winter-adjusted value).
  let probeFeedNeedKgPerHead = 0;
  const notices = tick.notices;
  const beddingShort =
    tick.beddingShortHerdIds?.has(herd.id) ?? tick.beddingShort;
  const result = (() => {
    const animal = animalById.get(herd.speciesId);
    if (animal === undefined) {
      throw new TypeError(`unknown livestock species: ${herd.speciesId}`);
    }
    // Single authority for within-herd prevalence: once a detail seam exists,
    // the persisted per-head table owns it and the aggregate incidence from
    // `advanceHerdDisease` is discarded, never layered on top. A clean table
    // reports 0 and leaves the aggregate path unchanged (bit-identical).
    const hasDetailSeam =
      (herd.cohorts !== undefined && herd.cohorts.length > 0) ||
      (herd.individuals !== undefined && herd.individuals.length > 0);
    const headSeirPrevalencePct = hasDetailSeam
      ? penSeirPrevalencePct(herd.individuals)
      : 0;
    // Ranging fox raids take the matrix row's predation share/Night (provisional);
    // confined safe, proofing holds.
    const housingKind = housingKindForHerd(state, herd);
    const housingRow = HOUSING_GUIDE_MATRIX[housingKind];
    const { headAfterFox: raidHead, ranging } = applyFoxRaid({
      herd,
      night,
      foxRaid,
      clock: context.completedClock,
      notices,
      housingKind,
    });
    let headAfterFox = raidHead;
    // Capture the embryo-transfer donor stamp before gestation clears it so
    // the live Night birth can record donor EPDs and inbreeding.
    const donorGenetics = herd.embryoDonorGenetics;
    const gestation = advanceHerdGestation(herd, context.completedClock.phase, {
      seed,
      yearIndex: context.completedClock.yearIndex,
      day: context.completedClock.day,
      tMaxC: runWx.tMaxC,
      rhPct: runWx.relativeHumidityPct,
    });
    const { embryoDonorGenetics: gestationDonorGenetics, ...gestationPatch } =
      gestation;
    const clearsDonorStamp =
      'embryoDonorGenetics' in gestation &&
      gestationDonorGenetics === undefined;
    const herdForTick = clearsDonorStamp
      ? (() => {
          const { embryoDonorGenetics: _discarded, ...rest } = herd;
          return rest;
        })()
      : herd;
    const calved = gestation.head !== undefined;
    // Persisted calving clock: the colostrum/farrowing stamp is the birth date
    // the herd actually carries, so the dam's `daysSinceBirth` can stay her own
    // age while newborn and rebreeding windows still measure from the calf.
    // Legacy herds with no stamp fall back to the age field they always used.
    const lastCalvingOrdinal = (() => {
      const stamps: number[] = [];
      const colostrum = herd.colostrum;
      if (
        colostrum?.lastBirthYearIndex !== undefined &&
        colostrum.lastBirthDay !== undefined
      ) {
        stamps.push(
          colostrum.lastBirthYearIndex * 365 + colostrum.lastBirthDay,
        );
      }
      if (
        herd.lastFarrowingYearIndex !== undefined &&
        herd.lastFarrowingDay !== undefined
      ) {
        stamps.push(herd.lastFarrowingYearIndex * 365 + herd.lastFarrowingDay);
      }
      return stamps.length === 0 ? undefined : Math.max(...stamps);
    })();
    const todayOrdinal =
      context.completedClock.yearIndex * 365 + context.completedClock.day;
    const daysSinceCalving =
      lastCalvingOrdinal === undefined
        ? undefined
        : Math.max(0, todayOrdinal - lastCalvingOrdinal);
    const newbornAgeDays =
      daysSinceCalving ??
      newbornAgeDaysFor(herd, todayOrdinal) ??
      herd.daysSinceBirth;
    // Birth gain stacks on same-tick losses (fox, smothering, chill)
    // instead of erasing them; without losses this equals the legacy
    // calving head exactly.
    const birthGain =
      calved && gestation.head !== undefined
        ? Math.max(0, gestation.head - herd.head)
        : 0;
    // One water-heating authority shared by the thermal, water and winter-ration
    // reads: the herd heater, a heated paddock, the water-ops trough list or a
    // same-day thaw stamp. Confinement alone never implies a heated trough.
    const troughHeated = stockWaterHeated(
      state,
      herd,
      context.completedClock.day,
    );
    // Fans only move air while power reaches the farm; an unpowered fan
    // switches off instead of silently banking heat relief for free.
    const activeAirflowHours =
      powerAvailable(state) && Number.isFinite(herd.ventilationAirflowHours)
        ? (herd.ventilationAirflowHours as number)
        : 0;
    const thermalHerd =
      activeAirflowHours === (herd.ventilationAirflowHours ?? 0)
        ? herd
        : { ...herd, ventilationAirflowHours: activeAirflowHours };
    const {
      tMinC,
      thermalMortality,
      thermalHealthPenalty,
      thermalFactor,
      retainedWaterQuality,
      retainedMinerals,
    } = thermalReserveForHerd(
      thermalHerd,
      runWx,
      headAfterFox,
      night,
      notices,
      context.completedClock,
      troughHeated,
      tick.heatDomeMortality ?? 0,
    );
    // Husbandry discipline: rations, parasites, micro-climates. Every penalty
    // is gated on a management handle, so unmanaged herds keep the legacy
    // dynamics exactly. Newborn head is read at the newborn's age this pass.
    const disciplineHerd =
      herd.newbornHead !== undefined &&
      newbornAgeDays !== undefined &&
      newbornAgeDays <= 7
        ? { ...thermalHerd, daysSinceBirth: newbornAgeDays }
        : thermalHerd;
    const discipline = herdDiscipline(disciplineHerd, {
      seed,
      day: context.completedClock.day,
      yearIndex: context.completedClock.yearIndex,
      phase: context.completedClock.phase,
      night,
      clockOrdinal:
        context.completedClock.yearIndex * 365 + context.completedClock.day,
      calved,
      calvedSwine: calved && herd.speciesId === 'swine',
      ...(newbornAgeDays === undefined ? {} : { newbornAgeDays }),
      ...(birthGain > 0 ? { birthGain } : {}),
      climate: state.climate,
      waterHeated: troughHeated,
    });
    const parasite = parasiteLoadForHerd(state, herd);
    const valuePerHeadCents =
      herd.head > 0 && Number.isFinite(herd.valueCents)
        ? Math.max(0, Math.round((herd.valueCents ?? 0) / herd.head))
        : 0;
    const predationHeadLost = Math.max(0, herd.head - headAfterFox);
    const recordedKillHead = (herd.predation?.events ?? []).reduce(
      (total, event) =>
        total +
        (event.kind === 'kill' &&
        event.yearIndex === context.completedClock.yearIndex &&
        event.day === context.completedClock.day
          ? Math.max(0, event.head)
          : 0),
      0,
    );
    const predationLossCents = night
      ? Math.round((predationHeadLost + recordedKillHead) * valuePerHeadCents)
      : 0;
    const heatLossCents = night
      ? Math.round(
          (1 - thermalFactor) *
            valuePerHeadCents *
            headAfterFox *
            REALIZED_LOSS_DAILY_VALUE_SHARE,
        )
      : 0;
    const parasiteLossCents = night
      ? Math.round(
          (1 - parasite.intakeFactor) *
            valuePerHeadCents *
            headAfterFox *
            REALIZED_LOSS_DAILY_VALUE_SHARE,
        )
      : 0;
    const realizedLossCents =
      predationLossCents + heatLossCents + parasiteLossCents;
    const baseGainMultiplier =
      thermalFactor > 0 ? discipline.gainMultiplier / thermalFactor : 1;
    const baseYieldMultiplier =
      thermalFactor > 0 ? discipline.yieldMultiplier / thermalFactor : 1;
    const effectiveYieldMultiplier =
      Math.round(
        baseYieldMultiplier * parasite.intakeFactor * thermalFactor * 1000,
      ) / 1000;
    const penConditionFactor =
      herd.speciesId === 'feedlot'
        ? penConditionGainFactor(herd, runWx.tMinC)
        : 1;
    const thermalLoadFactor = thermalLoadMultiplier(thermalFactor);
    const effectiveDiscipline = {
      ...discipline,
      gainMultiplier:
        Math.round(
          baseGainMultiplier *
            parasite.intakeFactor *
            penConditionFactor *
            thermalFactor *
            1000,
        ) / 1000,
      yieldMultiplier: effectiveYieldMultiplier,
      mortalityRate:
        Math.round(discipline.mortalityRate * thermalLoadFactor * 100000) /
        100000,
    };
    // Husbandry discipline is a daily figure: spread it across the four ticks
    // so the day-tick recovery cannot outrun the Night penalty.
    const dHealth =
      (discipline.healthPenalty + parasite.healthPenaltyPerDay) / 4;
    // @lat: [[livestock-systems#Livestock systems#Predation and barn hygiene]]
    if (night && realizedLossCents > 0) {
      const heatDominant =
        heatLossCents > 0 &&
        heatLossCents >= predationLossCents &&
        heatLossCents >= parasiteLossCents;
      const enablingTool = heatDominant
        ? 'manage_livestock action=shelter'
        : predationLossCents > 0 && predationLossCents >= parasiteLossCents
          ? 'manage_predation action=install controlId=electric_fence'
          : 'manage_livestock action=drench';
      const remedy = heatDominant
        ? 'manage_livestock action=shelter or action=microclimate airflowHours=16'
        : predationLossCents > 0 && predationLossCents >= parasiteLossCents
          ? 'manage_predation action=install controlId=electric_fence'
          : 'manage_livestock action=drench';
      notices.push({
        id: uniqueNoticeId(
          `NOTICE-HERD-REALIZED-LOSS-${herd.id}-${context.completedClock.yearIndex}-${context.completedClock.day}`,
          notices,
        ),
        day: context.completedClock.day,
        yearIndex: context.completedClock.yearIndex,
        phase: context.completedClock.phase,
        code: 'HERD_ATTRITION',
        message: `${herd.id} estimated loss ${realizedLossCents} cents (predation ${predationLossCents}, heat ${heatLossCents}, parasites ${parasiteLossCents}); settle through head loss and yield, or act with ${remedy}`,
        enablingTool,
      });
    }
    // Alert when the paddock load sits in the readout's `high` band
    // (days-to-clean beyond the required rest), so a rotationally grazed
    // paddock that still needs rest raises the cue instead of staying silent.
    if (
      night &&
      parasite.load > PARASITE_LOAD_FLOOR &&
      parasiteDaysToClean(parasite.load) > PADDOCK_REST_DAYS_REQUIRED
    ) {
      notices.push({
        id: uniqueNoticeId(
          `NOTICE-PARASITE-${herd.id}-${context.completedClock.yearIndex}-${context.completedClock.day}`,
          notices,
        ),
        day: context.completedClock.day,
        yearIndex: context.completedClock.yearIndex,
        phase: context.completedClock.phase,
        code: 'PADDOCK_PARASITE_LOAD',
        message: `${herd.id} paddock ${parasite.paddockId ?? 'unknown'} parasite load ${parasite.load}: FEC target ~${parasite.fecTargetEpg} epg, then manage_livestock action=drench`,
      });
    }
    const consequenceMortality = night
      ? (1 - thermalFactor) * HEAT_CONSEQUENCE_MORTALITY_SHARE +
        parasite.load * PARASITE_CONSEQUENCE_MORTALITY_SHARE
      : 0;
    const dMortality = night
      ? effectiveDiscipline.mortalityRate / 4 + consequenceMortality
      : 0;
    if (night && discipline.headLost > 0) {
      headAfterFox = Math.max(0, headAfterFox - discipline.headLost);
    }
    if (night) {
      discipline.notices.forEach((message, noticeIndex) => {
        const enablingTool = /brooder|creep/i.test(message)
          ? 'manage_livestock action=microclimate'
          : /bedding|litter/i.test(message)
            ? 'husbandry_task task=bedding'
            : /shelter|cold|wet|wind/i.test(message)
              ? 'manage_livestock action=shelter'
              : 'manage_livestock action=microclimate';
        notices.push({
          id: uniqueNoticeId(
            `NOTICE-DISC-${herd.id}-${context.completedClock.yearIndex}-${context.completedClock.day}-${noticeIndex}`,
            notices,
          ),
          day: context.completedClock.day,
          yearIndex: context.completedClock.yearIndex,
          phase: context.completedClock.phase,
          code: 'HUSBANDRY_DISCIPLINE',
          message: `${herd.id}: ${message}`,
          enablingTool,
        });
      });
    }
    // Dystocia rolls at every natural calving. A bought-bred herd with no sire
    // weight still rolls from dam-side risk using the catalog birth-weight
    // default, so the risk reported in status is never silently skipped.
    const damRisk =
      calved && herd.breedingInputs?.sireBirthWeightKg === undefined
        ? damSideDystociaRisk(herd)
        : null;
    const dystocia = calved
      ? dystociaAtCalving(
          damRisk !== null && damRisk.score > 0
            ? herdWithDamSideDystociaWeight(herd, damRisk)
            : herd,
          {
            seed,
            day: context.completedClock.day,
            yearIndex: context.completedClock.yearIndex,
            phase: context.completedClock.phase,
          },
        )
      : null;
    if (night && dystocia?.notice !== null && dystocia?.notice !== undefined) {
      notices.push({
        id: uniqueNoticeId(
          `NOTICE-DYSTOCIA-${herd.id}-${context.completedClock.yearIndex}-${context.completedClock.day}`,
          notices,
        ),
        day: context.completedClock.day,
        yearIndex: context.completedClock.yearIndex,
        phase: context.completedClock.phase,
        code: 'DYSTOCIA',
        message: dystocia.notice,
      });
    }
    const priorLactationDay = herd.lactationDay ?? 0;
    const nextDaysSinceBirth =
      night && herd.daysSinceBirth !== undefined
        ? Math.min(10_000, herd.daysSinceBirth + 1)
        : herd.daysSinceBirth;
    // Dairy lactation clock resets at calving; mastitis incidence and SCC
    // decay run at Night (provisional seeded rates). Third daily milking lifts
    // yield but doubles mastitis pressure; missed days cut yield; at day 305
    // the cow dries off, stops milking and needs less feed until next calving.
    let lactationDay = herd.lactationDay ?? 0;
    let scc = herd.scc ?? 100;
    let mastitis = herd.mastitis ?? 0;
    let missed = herd.missedMilkings ?? 0;
    const milkings = herd.milkingsPerDay ?? 2;
    if (herd.speciesId === 'dairy_cow') {
      if (calved) {
        lactationDay = 0;
        mastitis = 0;
        scc = 80;
        missed = 0;
      } else if (night) {
        lactationDay += 1;
        scc = Math.max(80, Math.round(scc * (mastitis > 0 ? 1 : 0.75)));
        const lastMilked =
          (herd.lastMilkYear ?? -1) * 365 + (herd.lastMilkDay ?? 0);
        const todayOrd =
          context.completedClock.yearIndex * 365 + context.completedClock.day;
        if (herd.milkingsToday === undefined) {
          missed = todayOrd - lastMilked > 1 ? Math.min(3, missed + 1) : 0;
        } else {
          const sessionsDone =
            herd.lastMilkingOrdinal === todayOrd
              ? Math.max(0, Math.min(milkings, herd.milkingsToday))
              : 0;
          missed = Math.min(3, Math.max(0, milkings - sessionsDone));
        }
        const lactating = !dairyDryOffDue(lactationDay);
        // A treated cow is milked and discarded during its withdrawal window,
        // so the missed-milking mastitis risk must not re-seed a case while the
        // course is running (or treatment becomes an inescapable loop).
        const withdrawalActive = (herd.treatments ?? []).some(
          (record) =>
            !isWithdrawalComplete(record, context.completedClock.ticks),
        );
        const missedRisk =
          lactating && !withdrawalActive
            ? mastitisRiskFromMissedMilking(missed, scc, herd.healthPct ?? 100)
            : { addedCases: 0, sccUplift: 0 };
        mastitis += missedRisk.addedCases;
        scc += missedRisk.sccUplift;
        const beddingPressureMultiplier = mastitisRiskFromBedding(
          daysSinceBedding(herd, context.completedClock) ?? 0,
          herd.predation?.beddingConditionPct ?? 90,
          lactating,
        ).pressureMultiplier;
        const draw = uniform(
          seed,
          'livestock',
          context.completedClock.day,
          rngPhaseCoordinate(
            context.completedClock.yearIndex,
            context.completedClock.phase,
            'health',
            herd.id,
          ),
          0,
        );
        if (
          draw <
          Math.min(
            1,
            (milkings === 3 ? 0.008 : 0.004) * beddingPressureMultiplier,
          )
        ) {
          mastitis += 1;
          scc = mastitisSccUplift(scc, 1);
        }
      }
    }
    // NOTE (follow-up): the dry-off feed/milk trade-off advisory
    // (dryOffEconomics) is already wired into the dry_off tool; the tick
    // keeps the hard 305-day cutoff above.
    const dryCow =
      herd.speciesId === 'dairy_cow' && dairyDryOffDue(lactationDay);
    const newlyDry =
      night && dryCow && !dairyDryOffDue(priorLactationDay) && !calved;
    if (newlyDry) {
      notices.push({
        id: uniqueNoticeId(
          `NOTICE-DRYOFF-${herd.id}-${context.completedClock.yearIndex}-${context.completedClock.day}`,
          notices,
        ),
        day: context.completedClock.day,
        yearIndex: context.completedClock.yearIndex,
        phase: context.completedClock.phase,
        code: 'DRY_OFF',
        message: `${herd.id} dried off for the pre-calving rest period`,
      });
    }
    // Density pressure: above 85% of the housing cap, crowding costs
    // condition and lives (provisional; mirrors housing-grazing shapes).
    // Range flocks gain a small health bonus but face foxes (above).
    const housingCap = herdHousingCapacityHead(herd, state.housings);
    const densityRatio = headAfterFox / Math.max(1, housingCap);
    const overstock =
      densityRatio > 0.85 ? Math.min(2, ((densityRatio - 0.85) / 0.15) * 2) : 0;
    // `advanceHerdDisease` still rolls infections and ages quarantines on the
    // `livestock` stream, but its aggregate incidence is authority only for
    // legacy states without a detail seam; with a per-head table the pen SEIR
    // result above is the one prevalence.
    const withinHerdSpread = hasDetailSeam || livestockDetail === 'herd';
    const diseaseAdvance = night
      ? advanceHerdDisease(
          { ...herd, head: headAfterFox },
          {
            seed,
            day: context.completedClock.day,
            yearIndex: context.completedClock.yearIndex,
            phase: context.completedClock.phase,
            densityRatio,
            ranging,
            // Live cold-chain efficacy: a later fridge excursion re-degrades
            // existing vaccination records instead of freezing potency at dose
            // time. Programme coverage keeps the per-herd task fallback.
            vaccineEfficacy: vaccineEfficacy(state),
            // State-derived only: two live herds on one paddock share the
            // trough, so the contact factor now has a live authority.
            sharedWater: herdSharesWaterWith(herd, state.livestock),
            currentTick: context.completedClock.ticks,
            // A10: the predation hygiene multiplier times the bounded
            // seed-derived neighbour pressure (floor 1, cap 2 overall);
            // `advanceHerdDisease` clamps the product with max(1, ...).
            introductionMultiplier: Math.min(
              2,
              predationIntroductionMultiplier(herd) *
                neighbourIntroductionMultiplier(
                  { ...herd, head: headAfterFox },
                  state.livestock,
                  {
                    seed,
                    day: context.completedClock.day,
                    yearIndex: context.completedClock.yearIndex,
                    phase: context.completedClock.phase,
                  },
                ) *
                feedlotSharedFacilityMultiplier(
                  { ...herd, head: headAfterFox },
                  state.livestock,
                ),
            ),
            poultryHpaiDrawEnabled: state.runConfig?.rulesetId === 'realism_v1',
          },
        )
      : { herd, newInfection: null };
    if (diseaseAdvance.newInfection !== null) {
      notices.push({
        id: uniqueNoticeId(
          `NOTICE-INFECTION-${herd.id}-${context.completedClock.yearIndex}-${context.completedClock.day}`,
          notices,
        ),
        day: context.completedClock.day,
        yearIndex: context.completedClock.yearIndex,
        phase: context.completedClock.phase,
        code: 'HERD_INFECTION',
        message: `${herd.id} tested positive for ${diseaseAdvance.newInfection}; herd quarantined`,
      });
    }
    let activeDisease = diseaseAdvance.herd.disease;
    if (headSeirPrevalencePct > 0) {
      // The per-head SEIR table is authoritative: replace (never add to) the
      // aggregate prevalence. With no aggregate disease yet, a bounded
      // prevalence-only disease lets the single health/mortality path price an
      // exposed bird; `quarantined:false` invents no sale block.
      const prevalencePct = Math.max(0, Math.min(100, headSeirPrevalencePct));
      activeDisease =
        activeDisease === undefined
          ? {
              pathogen: 'respiratory',
              severity: Math.max(
                0.1,
                Math.min(1, Math.round((prevalencePct / 100) * 1000) / 1000),
              ),
              daysRemaining: 14,
              quarantined: false,
              withinHerdPrevalencePct: prevalencePct,
            }
          : { ...activeDisease, withinHerdPrevalencePct: prevalencePct };
    }
    const priorPrevalencePct = herd.disease?.withinHerdPrevalencePct ?? 0;
    const withinHerdPrevalencePct = activeDisease?.withinHerdPrevalencePct ?? 0;
    const withinHerdMortality =
      night && withinHerdSpread && withinHerdPrevalencePct > 0
        ? withinHerdMortalityFor(
            withinHerdPrevalencePct,
            activeDisease?.severity ?? 0,
          )
        : 0;
    if (
      night &&
      withinHerdSpread &&
      withinHerdPrevalencePct > priorPrevalencePct
    ) {
      notices.push({
        id: uniqueNoticeId(
          `NOTICE-HERD-PREVALENCE-${herd.id}-${context.completedClock.yearIndex}-${context.completedClock.day}`,
          notices,
        ),
        day: context.completedClock.day,
        yearIndex: context.completedClock.yearIndex,
        phase: context.completedClock.phase,
        code: 'HERD_PREVALENCE',
        message: `${herd.id} within-herd prevalence ${withinHerdPrevalencePct}% (was ${priorPrevalencePct}%): isolate cases and review herd health`,
      });
    }
    const { diseaseHealthPenalty, diseaseMortality } = diseasePenalties({
      activeDisease,
      night,
      diseaseOutbreak,
      ranging,
      herdId: herd.id,
      clock: context.completedClock,
      notices,
      housingKind,
    });
    let mastitisMortality = 0;
    if (night && herd.speciesId === 'dairy_cow' && mastitis >= 4) {
      // Untreated severe mastitis can kill (provisional).
      mastitisMortality = 0.02 / 365;
    }
    // A5: disease severity x pen density mortality — a severe infection in a
    // crowded pen kills more than the same infection at range. Bounded to
    // 0.0004/day; folded into `dMortality` at the settleMortality call below.
    const diseaseDensityMortality =
      night && activeDisease !== undefined
        ? Math.min(1, activeDisease.severity) *
          Math.min(2, densityRatio) *
          0.0002
        : 0;
    // Diseased/treated-cow SCC contribution: an active udder-relevant infection
    // seeds one clinical case and each outstanding withdrawal course lifts herd
    // SCC (capped) before components are derived, so the collected lot's grade
    // and settlement multiplier price the exposure. Dump gates unchanged.
    if (
      night &&
      herd.speciesId === 'dairy_cow' &&
      activeDisease !== undefined
    ) {
      if (
        activeDisease.pathogen === 'mastitis' ||
        activeDisease.pathogen === 'high_path_ai'
      ) {
        mastitis += 1;
        scc = mastitisSccUplift(scc, 1);
      }
    }
    if (night && herd.speciesId === 'dairy_cow') {
      let treatedCourses = 0;
      for (const treatment of herd.treatments ?? []) {
        if (!isWithdrawalComplete(treatment, context.completedClock.ticks)) {
          treatedCourses += 1;
        }
      }
      if (treatedCourses > 0) {
        scc = Math.round(scc + Math.min(200, treatedCourses * 50));
      }
    }
    // A5: dam disease x newbornHead/colostrum — an infected dam's newborns
    // carry extra mortality scaled by the unprotected share, settled through
    // `settleMortality` alongside the colostrum leg.
    const damDiseaseNeonatal =
      night && activeDisease !== undefined
        ? (() => {
            const cover = colostrumMortalityInputs(
              herd,
              context.completedClock,
            );
            return (
              Math.min(1, activeDisease.severity) *
              cover.newbornShare *
              (1 - cover.neonatalCover) *
              0.02
            );
          })()
        : 0;
    const rangeBonus =
      night && ranging && (herd.healthPct ?? 100) < 100
        ? housingRow.nightHealthBonus
        : 0;
    // Density uses the same grazeable set the intake pass can actually eat:
    // assigned acres with standing forage. When every assigned acre is eaten
    // bare, fall back to the assigned total so the herd is still read as
    // overstocked rather than escaping the penalty by exhausting the grass.
    // A herd with a persisted paddock grazes only that paddock.
    const assignedPaddock =
      herd.paddockId === undefined
        ? undefined
        : tick.paddocks?.find((paddock) => paddock.id === herd.paddockId);
    let pastureFeedKgPerHead: number;
    if (herd.paddockId === undefined) {
      const intake = pastureIntake({
        fields,
        speciesId: herd.speciesId,
        headAfterFox,
        dailyFeedKgPerHead: animal.daily_feed_kg_per_head,
      });
      pastureFeedKgPerHead = intake.pastureFeedKgPerHead;
      fields = intake.fields;
    } else {
      if (assignedPaddock === undefined) {
        pastureFeedKgPerHead = 0;
      } else {
        const intake = paddockPastureIntake({
          paddock: assignedPaddock,
          speciesId: herd.speciesId,
          headAfterFox,
          dailyFeedKgPerHead: animal.daily_feed_kg_per_head,
        });
        pastureFeedKgPerHead = intake.pastureFeedKgPerHead;
        tick.paddocks = (tick.paddocks ?? []).map((paddock) =>
          paddock.id === assignedPaddock.id ? intake.paddock : paddock,
        );
      }
    }
    tick.pastureFeedKgByHerd.set(herd.id, pastureFeedKgPerHead);
    // Aggregate animal units for every herd sharing this pasture/paddock so
    // splitting a herd across entries cannot dilute the overstocking penalty.
    // Confined non-grazing herds are excluded by `pastureGrazingGroups`.
    const grazingGroup = pastureGrazingGroups({
      herds: tick.state.livestock,
      paddocks: tick.paddocks ?? tick.state.paddocks,
      pastureAcres: grazeablePastureAcres(tick.state.fields),
    }).byHerdId.get(herd.id);
    const grazingDensity =
      grazingGroup !== undefined && grazingGroup.acres > 0
        ? stockingDensityAuHa(
            {
              head: grazingGroup.animalUnits,
              animalUnitPerHead: 1,
              dailyForageKgPerAu: 0,
            },
            grazingGroup.acres,
          )
        : 0;
    const sustainableAuHa = sustainableAuPerHaForSpecies(herd.speciesId);
    const grazingPenalty =
      grazingDensity > 0
        ? overstockingConditionPenalty(grazingDensity, sustainableAuHa)
        : 0;
    const grazingMortality =
      grazingDensity > 0
        ? overstockingMortalityUplift(grazingDensity, sustainableAuHa)
        : 0;
    const baselineNeedPerHead =
      (animal.daily_feed_kg_per_head / 4) * (dryCow ? 0.65 : 1);
    // Cold uplift applies to every species whenever the day freezes, not only
    // inside the pasture-stalled window: a spring/fall freeze still raises the
    // ration by the same published band.
    const ruminant = [
      'beef_cow_calf',
      'dairy_cow',
      'sheep',
      'feedlot',
    ].includes(herd.speciesId);
    const coldUplift =
      tMinC < 0
        ? ruminant
          ? RUMINANT_COLD_UPLIFT
          : MONOGASTRIC_COLD_UPLIFT
        : 0;
    // Winter switchover: outside the pasture growing season, ruminants move to
    // stored hay/silage rations (debited from inventory into the reserve below)
    // instead of the baseline ration; the stored amounts already embed the cold
    // uplift.
    const cropYearDay = context.completedClock.day;
    const winterActive =
      Number.isSafeInteger(cropYearDay) &&
      cropYearDay >= 1 &&
      cropYearDay <= 365 &&
      !isPastureGrowingSeason(cropYearDay);
    let feedNeedPerHead =
      baselineNeedPerHead * (1 + coldUplift) * housingRow.feedMultiplier;
    let winterTopUpKg = 0;
    let winterTopUpCents = 0;
    if (winterActive && headAfterFox > 0) {
      // Feed-card quality (0..1) scales the silage need so poorly fermented
      // silage forces more kilograms, matching the readout's contract.
      const silageQuality =
        herd.feedQuality === undefined
          ? undefined
          : Math.round(
              Math.max(0, Math.min(1, herd.feedQuality.qualityScore)) * 100,
            );
      const winterRation = winterRationForHousing({
        speciesId: herd.speciesId,
        housing: ranging ? 'range' : 'confined',
        cropYearDay,
        tMinC,
        waterHeated: troughHeated,
        baselineFeedKgPerHeadDay: animal.daily_feed_kg_per_head,
        ...(silageQuality === undefined ? {} : { silageQuality }),
      });
      const storedPerHeadDay =
        (winterRation.hayKgPerHeadDay + winterRation.silageKgPerHeadDay) *
        (dryCow ? 0.65 : 1);
      if (storedPerHeadDay > 0) {
        feedNeedPerHead = storedPerHeadDay / 4;
        const shortfallKg = Math.max(
          0,
          (feedNeedPerHead - pastureFeedKgPerHead) * headAfterFox -
            (herd.feedReserveKg ?? 0),
        );
        if (shortfallKg > 1e-9) {
          const topped = topUpWinterReserve(
            inventory,
            shortfallKg,
            winterRation.hayKgPerHeadDay / 4,
            winterRation.silageKgPerHeadDay / 4,
            herd.feedLot?.components,
            herd.speciesId,
          );
          inventory = topped.inventory;
          winterTopUpKg = topped.topUpKg;
          winterTopUpCents = topped.topUpCents;
          // A winter top-up never sets a `feedLot` seam. Herds that do carry
          // one still get an explicit completeness signal from the top-up
          // itself instead of silently skipping the ration check.
          if (topped.rationIncomplete !== undefined) {
            notices.push({
              id: uniqueNoticeId(
                `NOTICE-RATION-${herd.id}-${context.completedClock.yearIndex}-${context.completedClock.day}`,
                notices,
              ),
              day: context.completedClock.day,
              yearIndex: context.completedClock.yearIndex,
              phase: context.completedClock.phase,
              code: topped.rationIncomplete.code,
              message: `${herd.id} ${topped.rationIncomplete.message}`,
            });
          }
        }
      }
    }
    probeFeedNeedKgPerHead = feedNeedPerHead;
    let feedQuality =
      (herd.feedReserveKg ?? 0) + winterTopUpKg > 0
        ? feedQualityFromValue(
            ((herd.feedReserveValueCents ?? 0) + winterTopUpCents) /
              ((herd.feedReserveKg ?? 0) + winterTopUpKg || 1),
          )
        : 1;
    // Hazard-lot downgrade: when the active feed lot is one the
    // ingredient lookup flags hazardous, the ration quality is scaled by
    // the hazard factor (high-risk lots assay at 4x tolerance, medium at
    // 2x — provisional, mirroring the lookup without touching it).
    const hazardLot = state.inventory.find(
      (lot) =>
        lot.id === (herd.feedLot?.feedLotId ?? herd.feedQuality?.sourceId),
    );
    let hazardHealthPenalty = 0;
    let hazardMortality = 0;
    if (
      hazardLot !== undefined &&
      hazardLot.unit === 'kg' &&
      feedNeedPerHead > 0
    ) {
      const probe = feedHazard(
        hazardLot.productId,
        Math.max(0, feedNeedPerHead),
      );
      const wetHolding =
        hazardLot.wetHoldingLimitHours !== undefined &&
        hazardLot.wetHoldingHours !== undefined &&
        hazardLot.wetHoldingHours > hazardLot.wetHoldingLimitHours;
      const damp = (hazardLot.moisturePct ?? 0) > 18;
      const spoilage = (hazardLot.storageQuality?.storageLossPct ?? 0) > 0.1;
      // Dose-dependent copper authority: the feed-hazard mismatch factor is no
      // longer a second, parallel rule. It reads the same assessment the
      // nightly dose application uses, so a sheep on the cattle mineral bag is
      // always a high-risk lot and every non-sheep/clean SKU stays unchanged.
      const copperAssessment =
        herd.speciesId === 'sheep' && hazardLot.productId === 'mineral-mix'
          ? assessCopperPoisoning({
              speciesId: herd.speciesId,
              productId: hazardLot.productId,
              quantityKg: herd.minerals?.inventoryKg ?? 0,
              head: herd.head,
            })
          : null;
      const copperMismatch = copperAssessment?.poisoned === true;
      const hazardReasons: string[] = [];
      if (probe.hazardous) {
        hazardReasons.push(
          `${hazardLot.productId} at ${Math.max(0, feedNeedPerHead)} kg/head: ${probe.note}`,
        );
      }
      if (wetHolding) hazardReasons.push('wet-holding clock exceeded');
      if (damp) {
        hazardReasons.push(
          `moisture ${hazardLot.moisturePct ?? 0}% above the 18% safe limit`,
        );
      }
      if (spoilage) {
        hazardReasons.push(
          `storage loss ${Math.round((hazardLot.storageQuality?.storageLossPct ?? 0) * 100)}% above 10%`,
        );
      }
      if (copperMismatch) {
        hazardReasons.push('cattle mineral fed to sheep: copper mismatch');
      }
      const lotHazardTrigger = {
        triggered: hazardReasons.length > 0,
        risk:
          probe.risk === 'high' || copperMismatch
            ? ('high' as const)
            : hazardReasons.length > 0
              ? ('medium' as const)
              : ('low' as const),
        message: hazardReasons.join('; '),
      };
      if (lotHazardTrigger.triggered) {
        // Distinct band factors: a high-risk lot degrades feed quality more
        // than a medium one (the old tolerance-multiple call clamped both to 0).
        const factor =
          probe.risk === 'high' || copperMismatch
            ? FEED_HAZARD_QUALITY_FACTOR.high
            : FEED_HAZARD_QUALITY_FACTOR.medium;
        feedQuality *= factor;
        hazardHealthPenalty = (1 - factor) * 2;
        hazardMortality = (1 - factor) * 0.02;
        // Lot trigger: the downgrade above is never silent — the first
        // night on a hazardous active lot raises a named notice.
        const hazardId = `NOTICE-FEEDHAZARD-${herd.id}-${context.completedClock.yearIndex}-${context.completedClock.day}`;
        const hazardNotice = feedHazardLotNotice({
          herdId: herd.id,
          ingredient: hazardLot.productId,
          amountKgPerHead: Math.max(0, feedNeedPerHead),
          clock: context.completedClock,
          night,
          alreadyPosted: notices.some((notice) => notice.id === hazardId),
          trigger: lotHazardTrigger,
        });
        if (hazardNotice !== null) notices.push(hazardNotice);
      }
    }
    const { waterAvailability } = waterAvailabilityForHerd({
      herd,
      headAfterFox,
      tMinC,
      heated: troughHeated,
      night,
      clock: context.completedClock,
      notices,
    });
    // Feed-sufficiency term for the dairy yield: less feed never raises
    // milk. The factor is exactly 1 whenever pasture plus the usable
    // reserve covers the tick need, so fully-fed baselines are unchanged;
    // short rations scale milk down toward zero (monotone in ration).
    const {
      deficiency,
      nextHealthPct,
      conditionScore,
      conditionOffset,
      neonatalMortality,
      feedSufficiency,
      waterSufficiency,
      waterNeedPerHead,
      layerCycle,
    } = herdSufficiency({
      herd,
      night,
      hazardHealthPenalty,
      growthRatioBySpecies: GROWTH_RATIO,
      startWeightKg: START_WEIGHT_KG,
      capWeightKg: CAP_WEIGHT_KG,
      winterTopUpKg,
      feedQuality,
      pastureFeedKgPerHead,
      feedNeedPerHead,
      headAfterFox,
      waterAvailability,
      drought,
      dailyWaterLPerHead: animal.daily_water_l_per_head,
      clock: context.completedClock,
    });
    const growthRatio =
      GROWTH_RATIO[herd.speciesId] === undefined
        ? undefined
        : (calibratedFeedConversionRatio(herdGrowthSpeciesId(herd)) ??
          GROWTH_RATIO[herd.speciesId]);
    // Graded warm-tank gate: the failure event warms the persisted tank
    // and milk scales with the graded dump share (non-dairy holds 3 C).
    const boundTank =
      herd.tankMachineId === undefined
        ? undefined
        : state.machinery.machines.find(
            (candidate) => candidate.machineId === herd.tankMachineId,
          );
    const cooler = coolerForHerdWithTank({
      herd: herd as HerdState & { cooler?: HerdCoolerState },
      ...(boundTank === undefined ? {} : { tank: boundTank }),
      yearIndex: context.completedClock.yearIndex,
      day: context.completedClock.day,
    });
    const tank = dairyTankTick({
      isDairy: herd.speciesId === 'dairy_cow',
      ...(herd.tankTempC === undefined
        ? {}
        : { priorTankTempC: herd.tankTempC }),
      coolerFailure,
      ambientC: runWx.tMaxC,
      coolerCapacityCPerTick: cooler.working ? cooler.capacityCPerTick : 0,
    });
    const tankTempC = tank.tankTempC;
    const tankDumpShareValue = tank.dumpShare;
    const settledAgeDays = herd.daysSinceBirth ?? herd.ageDays;
    // Map the species growth stage onto the daily-mortality age classes so
    // young stock carries the published mortality band without double-counting
    // senility (which `settleMortality` already derives from lifespan).
    const settledAgeClass =
      settledAgeDays === undefined
        ? undefined
        : (() => {
            const stage = ageClassForAge(herd.speciesId, settledAgeDays);
            return stage === 'neonate' ||
              stage === 'juvenile' ||
              stage === 'grower'
              ? ('young' as const)
              : ('adult' as const);
          })();
    const {
      mortalityHeadLost,
      mortalityDebt,
      extraMortalityRate,
      dailyLossRate,
    } = settleMortality({
      speciesId: herd.speciesId,
      avgWeightKg: herd.avgWeightKg,
      ageDays: settledAgeDays,
      night,
      nextHealthPct,
      headAfterFox,
      conditionScore,
      feedSufficiency,
      waterSufficiency,
      livestockCoverFactor,
      thermalMortality,
      diseaseMortality,
      mastitisMortality,
      deficiency,
      neonatalMortality: neonatalMortality + damDiseaseNeonatal,
      grazingMortality,
      overstock,
      hazardMortality,
      dMortality: dMortality + diseaseDensityMortality,
      withinHerdMortality,
      tickMortalityDebt: herd.tickMortalityDebt,
      overcrowding: densityRatio,
      thermalStress: thermalHealthPenalty,
      diseaseSeverity: activeDisease?.severity ?? 0,
      ...(settledAgeClass === undefined ? {} : { ageClass: settledAgeClass }),
    });
    const boundParlorId = herd.milkingParlorMachineId;
    const parlorCondition =
      boundParlorId === undefined
        ? undefined
        : state.machinery.machines.find(
            (candidate) => candidate.machineId === boundParlorId,
          )?.condition;
    const unitsPerHead = productUnitsPerHead({
      herd,
      speciesId: herd.speciesId,
      tankDumpShareValue,
      lactationDay,
      scc,
      mastitis,
      missed,
      milkings,
      peakYieldKg:
        herd.speciesId === 'dairy_cow'
          ? dairyPeakYieldKgForHerd({
              records: (detailGenetics ?? state.genetics)?.records ?? [],
              basePeakYieldKg: CALIBRATED_PEAK_YIELD_KG,
              herdId: herd.id,
            })
          : CALIBRATED_PEAK_YIELD_KG,
      yieldMultiplier: effectiveYieldMultiplier,
      wildlife,
      dailyProductUnitsPerHead: animal.daily_product_units_per_head,
      layerCycle,
      headAfterFox,
      clock: context.completedClock,
      parlorCondition,
    });
    // Only herds that already carry a colostrum record get a reset; introducing
    // an empty record on every other herd would change state shape needlessly.
    const rolledColostrum =
      herd.colostrum === undefined
        ? undefined
        : resetColostrumForYear(herd.colostrum, context.completedClock);
    const updated = tick.updateLivestock(
      {
        ...herd,
        ...(activeDisease === undefined ? {} : { disease: activeDisease }),
        ...(diseaseAdvance.herd.vaccinations === undefined
          ? {}
          : { vaccinations: diseaseAdvance.herd.vaccinations }),
        head: headAfterFox,
        feedReserveKg: (herd.feedReserveKg ?? 0) + winterTopUpKg,
        feedReserveValueCents:
          (herd.feedReserveValueCents ?? 0) + winterTopUpCents,
        waterReserveL: herd.waterReserveL ?? 0,
        healthPct: nextHealthPct,
        productUnits: herd.productUnits ?? 0,
        manureKg: herd.manureKg ?? 0,
        conditionScore,
        // Clear stale newborn coverage at the year rollover on every tick, not
        // only on the next birth, so a no-birth year cannot carry last year's
        // colostrum cover into the new year's mortality pricing.
        ...(rolledColostrum === undefined
          ? {}
          : { colostrum: rolledColostrum }),
      },
      {
        feedKgPerHead:
          pastureFeedKgPerHead > 0
            ? Math.max(0, feedNeedPerHead - pastureFeedKgPerHead)
            : feedNeedPerHead,
        waterLPerHead: waterNeedPerHead,
        mortalityRate: extraMortalityRate + dailyLossRate,
        mortalityHeadLost,
        feedQuality,
        waterAvailability,
        feedSufficiency,
        waterSufficiency,
        healthPenalty: dHealth,
        stressLoad: Math.min(
          1,
          thermalHealthPenalty / 4 +
            (activeDisease?.severity ?? 0) +
            overstock * 0.25,
        ),
        productUnitsPerHead: unitsPerHead,
        // Confined pens capture nearly all manure to storage; range/pasture
        // herds leave most of it on the sward (grazing.ts capture share).
        manureKgPerHead:
          (animal.daily_manure_kg_per_head / 4) *
          (ranging
            ? MANURE_CAPTURE_SHARE.range
            : MANURE_CAPTURE_SHARE.confined),
        // NOTE (follow-up): the accrual above still books kilograms only;
        // the published per-head handling wage is posted once at Night below
        // from MANURE_HANDLING_CENTS_PER_HEAD_DAY, never from tool arguments.
      },
    );
    const tankCapacityL =
      boundTank === undefined
        ? undefined
        : (boundTank.milkCapacityL ?? BULK_TANK_CAPACITY_L);
    const tankOccupancyElsewhereL =
      tankCapacityL === undefined
        ? undefined
        : bulkTankOccupancyLitres({
            lots: state.inventory,
            herds: state.livestock.filter(
              (candidate) => candidate.id !== herd.id,
            ),
          });
    const finalized = finalizeHerdTick({
      herd,
      updated,
      growthRatio,
      discipline: effectiveDiscipline,
      night,
      context,
      thermalHealthPenalty,
      diseaseHealthPenalty,
      overstock,
      grazingPenalty,
      rangeBonus,
      dHealth,
      dystocia,
      beddingShort,
      tankDumpShareValue,
      coolerFailure,
      tankTempC,
      ...(tankCapacityL === undefined
        ? {}
        : {
            tankCapacityL,
            ...(tankOccupancyElsewhereL === undefined
              ? {}
              : { tankOccupancyElsewhereL }),
          }),
      nextDaysSinceBirth,
      daysSinceCalving,
      notices,
      ledger,
      tick,
      feedHeadCount: headAfterFox,
      feedQuality,
      pastureFeedKgPerHead,
      winterTopUpKg,
      winterTopUpCents,
    });
    ledger = finalized.ledger;
    // Every species with positive head accrues manure at Night and pays the
    // same published per-head handling wage. Bounded, once-keyed per herd-night
    // so a Night re-run cannot book a second labour debit.
    if (night && headAfterFox > 0) {
      const handlingCents = MANURE_HANDLING_CENTS_PER_HEAD_DAY * headAfterFox;
      if (
        Number.isSafeInteger(handlingCents) &&
        handlingCents > 0 &&
        tick.state.finance.cashCents >= handlingCents
      ) {
        const manureOnceKey = `MANURE-HANDLING:${herd.id}:${context.completedClock.yearIndex}-${context.completedClock.day}`;
        ledger = postLedgerEntry(
          ledger,
          context.completedClock,
          `Manure handling: ${herd.id} (${herd.speciesId})`,
          [
            {
              accountId: 'labor',
              direction: 'debit',
              amountCents: handlingCents,
            },
            {
              accountId: 'cash',
              direction: 'credit',
              amountCents: handlingCents,
            },
          ],
          manureOnceKey,
        );
      }
    }
    // Housing ventilation/heating upkeep, priced from the bound housing guide
    // row (the herd's confined/range seam when no structure is bound).
    // Once-keyed per herd-night so a Night re-run cannot double charge.
    if (night && headAfterFox > 0) {
      const housingKind = housingKindForHerd(tick.state, herd);
      const housingRate =
        HOUSING_GUIDE_MATRIX[housingKind].housingCostCentsPerHeadDay;
      const housingCents = Math.round(housingRate * headAfterFox);
      if (
        Number.isSafeInteger(housingCents) &&
        housingCents > 0 &&
        tick.state.finance.cashCents >= housingCents
      ) {
        const housingOnceKey = `HOUSING-UPKEEP:${herd.id}:${context.completedClock.yearIndex}-${context.completedClock.day}`;
        ledger = postLedgerEntry(
          ledger,
          context.completedClock,
          `Housing upkeep: ${herd.id} (${housingKind})`,
          [
            {
              accountId: 'utilities',
              direction: 'debit',
              amountCents: housingCents,
            },
            {
              accountId: 'cash',
              direction: 'credit',
              amountCents: housingCents,
            },
          ],
          housingOnceKey,
        );
      }
    }
    // Recurring ventilation power cost while airflow is running. Once-keyed
    // per herd-night so a Night re-run cannot double charge, and skipped when
    // an outage leaves the fans unpowered.
    if (
      night &&
      headAfterFox > 0 &&
      powerAvailable(tick.state) &&
      (herd.ventilationAirflowHours ?? 0) > 0
    ) {
      const ventilationCents = Math.round(
        VENTILATION_CENTS_PER_HEAD_HOUR *
          (herd.ventilationAirflowHours as number) *
          headAfterFox,
      );
      if (
        Number.isSafeInteger(ventilationCents) &&
        ventilationCents > 0 &&
        tick.state.finance.cashCents >= ventilationCents
      ) {
        const ventilationOnceKey = `VENTILATION-POWER:${herd.id}:${context.completedClock.yearIndex}-${context.completedClock.day}`;
        ledger = postLedgerEntry(
          ledger,
          context.completedClock,
          `Ventilation power: ${herd.id}`,
          [
            {
              accountId: 'repairs',
              direction: 'debit',
              amountCents: ventilationCents,
            },
            {
              accountId: 'cash',
              direction: 'credit',
              amountCents: ventilationCents,
            },
          ],
          ventilationOnceKey,
        );
      }
    }
    // Recurring creep-lamp energy cost while a farrowing herd keeps the creep
    // zone warmed. Once-keyed per herd-night so a Night re-run cannot double
    // charge.
    if (
      night &&
      herd.speciesId === 'swine' &&
      herd.creepZoneWarmed === true &&
      newbornAgeDays !== undefined &&
      newbornAgeDays <= NEWBORN_COHORT_WINDOW_DAYS
    ) {
      const creepCents = CREEP_WARMTH_CENTS_PER_DAY;
      if (tick.state.finance.cashCents >= creepCents) {
        const creepOnceKey = `CREEP-WARMTH:${herd.id}:${context.completedClock.yearIndex}-${context.completedClock.day}`;
        ledger = postLedgerEntry(
          ledger,
          context.completedClock,
          `Creep-zone warmth: ${herd.id}`,
          [
            {
              accountId: 'repairs',
              direction: 'debit',
              amountCents: creepCents,
            },
            { accountId: 'cash', direction: 'credit', amountCents: creepCents },
          ],
          creepOnceKey,
        );
      }
    }
    const { avgWeightKg, thermallyStressed } = finalized;
    // BCS trend buffer: appended at night only once seeded, so
    // untracked herds keep legacy state. The persisted score is the
    // post-drift value `updateLivestock` stored, so history must track it
    // rather than the pre-drift `herdSufficiency` estimate.
    const bcsHistory = nextBcsHistory({
      history: herd.conditionScoreHistory,
      conditionScore:
        finalized.thermallyStressed.conditionScore ?? conditionScore,
      head: headAfterFox,
      night,
    });
    const bcsHistorySpread =
      bcsHistory === undefined ? {} : { conditionScoreHistory: bcsHistory };
    const milkComponents = deriveMilkComponents({
      daysInMilk: lactationDay,
      scc: Math.round(scc),
      mastitisCases: mastitis,
      ...(() => {
        const multiplier = persistedRationOutputMultiplier(
          herd.speciesId,
          herd.feedLot,
          herd.daysSinceBirth,
        );
        return multiplier === undefined
          ? {}
          : { rationOutputMultiplier: multiplier };
      })(),
      ...(tmrTopDressActive(herd, context.completedClock)
        ? { tmrTopDressActive: true }
        : {}),
    });
    // Herd-mode sire EPDs: `advanceHerdDetail` is skipped when the run uses
    // `livestockDetail === 'herd'`, so publish the bounded herd-level market
    // horizon and NAV projection from a resolved recorded sire here instead.
    // No sire means no new state, which keeps legacy flocks bit-identical.
    const sireProjection =
      night && herd.breedingInputs?.sireId !== undefined
        ? sireEpdHerdProjection({
            herd,
            records: detailGenetics?.records ?? state.genetics?.records,
          })
        : null;
    const clinicalSick = deriveClinicalSick({
      clinicalSick: herd.clinicalSick,
      severity: activeDisease?.severity ?? 0,
      prevalencePct: withinHerdPrevalencePct,
      conditionScore,
      healthPct: finalized.thermallyStressed.healthPct,
      treatmentFailed:
        treatmentFailedFromState(herd) ||
        ('treatmentFailed' in herd && herd.treatmentFailed === true),
      recoveryComplete:
        diseaseAdvance.newInfection === null &&
        clinicalRecoveryComplete(herd, context.completedClock.ticks),
    });
    const hasHealthHistory =
      activeDisease !== undefined ||
      (herd.treatments?.length ?? 0) > 0 ||
      (herd.treatmentPrecision?.length ?? 0) > 0;
    const clinicalSickPatch =
      clinicalSick === (herd.clinicalSick === true) && !hasHealthHistory
        ? {}
        : { clinicalSick };
    // Days open is one derived clock from persisted dates: bred is 0, open
    // counts from last calving/farrowing. The cull classifier reads it, so open
    // status alone does not force an `open_cow` cull. Limitation: no calving
    // stamp keeps the stored value.
    const breedingNow = gestation.breeding?.status ?? herd.breeding?.status;
    const derivedDaysOpen =
      herdBreedingSpecies(herd.speciesId) === null
        ? undefined
        : calved || breedingNow === 'bred'
          ? 0
          : daysSinceCalving !== undefined
            ? Math.min(3650, daysSinceCalving)
            : herd.daysOpen;
    const rawFinalHerd = {
      ...herdForTick,
      ...thermallyStressed,
      ...(herd.speciesId === 'broiler'
        ? {
            // Observed feed conversion: total feed eaten over the batch divided
            // by total liveweight gain, persisted so the processing grade can
            // price a genuinely poor converter instead of the 1.8 curve.
            batchFeedKg:
              Math.max(0, herd.batchFeedKg ?? 0) +
              Math.max(0, finalized.feedConsumedKg),
            batchGainKg:
              Math.max(0, herd.batchGainKg ?? 0) +
              Math.max(0, finalized.gainKg) * Math.max(0, headAfterFox),
          }
        : {}),
      ...clinicalSickPatch,
      ...retainedWaterQuality,
      ...retainedMinerals,
      tickMortalityDebt: mortalityDebt,
      tickConditionOffset: conditionOffset,
      predationLossCents,
      realizedLossCents,
      estimatedLossCents: realizedLossCents,
      thermalFactor,
      ...(nextDaysSinceBirth === undefined
        ? {}
        : { daysSinceBirth: nextDaysSinceBirth }),
      ...(avgWeightKg === undefined ? {} : { avgWeightKg }),
      ...bcsHistorySpread,
      ...(sireProjection?.sireResolved === true
        ? {
            sireGrowthProjection: {
              multiplier: sireProjection.multiplier,
              daysToMarket: sireProjection.daysToMarket,
              valueCents: sireProjection.valueCents,
            },
          }
        : {}),
      ...(herd.speciesId === 'dairy_cow'
        ? {
            lactationDay,
            scc: Math.round(scc),
            mastitis,
            missedMilkings: missed,
            ...(herd.milkingsToday === undefined ? {} : { milkingsToday: 0 }),
            tankTempC,
            milkFatPct: milkComponents.fatPct,
            milkProteinPct: milkComponents.proteinPct,
            ...(night && tankDumpShareValue >= 1 ? { productUnits: 0 } : {}),
          }
        : {}),
      ...gestationPatch,
      ...(derivedDaysOpen === undefined ? {} : { daysOpen: derivedDaysOpen }),
      // A walk stamp on an empty guard is invalid; daily mortality must clear
      // it just as the predation kill path does, or a dead dog keeps deterring.
      ...(updated.head === 0 &&
      !calved &&
      herd.predation !== undefined &&
      (herd.predation as { guardianWalkDay?: number })?.guardianWalkDay !==
        undefined
        ? {
            predation: withoutGuardianWalkStamp(herd.predation),
          }
        : {}),
      // Birth gain stacks on post-loss, post-mortality head; without
      // same-tick losses this equals the legacy calving head exactly.
      ...(calved ? { head: updated.head + birthGain } : {}),
      ...(dystocia?.calfLost === true ? { head: updated.head } : {}),
      ...(calved && dystocia?.calfLost !== true
        ? { newbornHead: Math.max(1, birthGain) }
        : {}),
    };
    if (clearsDonorStamp) {
      delete (rawFinalHerd as { embryoDonorGenetics?: unknown })
        .embryoDonorGenetics;
    }
    const finalHerd =
      night &&
      rawFinalHerd.speciesId === 'layer' &&
      rawFinalHerd.poultryCycle !== undefined
        ? {
            ...rawFinalHerd,
            poultryCycle: {
              ...rawFinalHerd.poultryCycle,
              batches: rawFinalHerd.poultryCycle.batches.map((batch) =>
                batch.phase === 'laying'
                  ? {
                      ...batch,
                      shellQualityPct: nextLayerShellQualityPct(
                        batch.shellQualityPct ?? 96,
                        rawFinalHerd.healthPct ?? 100,
                        feedSufficiency,
                      ),
                    }
                  : batch,
              ),
            },
          }
        : rawFinalHerd;
    // The newborn flag expires on the newborn's own clock (the persisted birth
    // stamp), not the dam's age, which no longer resets at calving. A legacy
    // herd without a stamp keeps the old post-increment age rule.
    const newbornExpiryAgeDays = daysSinceCalving ?? nextDaysSinceBirth;
    const expireNewborn =
      !(calved && dystocia?.calfLost !== true) &&
      newbornExpiryAgeDays !== undefined &&
      newbornExpiryAgeDays > NEWBORN_COHORT_WINDOW_DAYS &&
      herd.newbornHead !== undefined;
    const base = { ...finalHerd } as typeof finalHerd & {
      newbornHead?: number;
    };
    if (expireNewborn) delete base.newbornHead;
    // Death bookkeeping is unconditional: a carcass must be visible to the
    // disposal clock even when the herd has never had a care task.
    const deaths = Math.max(0, headAfterFox - updated.head);
    // Per-head records must retire every aggregate loss, not just the
    // mortality share: fox raids and husbandry losses also leave the herd,
    // and a lagging table would keep them as active animals forever.
    const detailDeaths = Math.max(deaths, herd.head - updated.head);
    const withDeaths =
      night && deaths > 0
        ? appendHerdMovement(base, {
            kind: 'death',
            head: deaths,
            yearIndex: context.completedClock.yearIndex,
            day: context.completedClock.day,
            premisesId: base.premisesId ?? `PREM-${herd.id}`,
            note:
              discipline.deathCause === undefined
                ? 'overnight losses'
                : `overnight losses (${discipline.deathCause})`,
          })
        : base;
    if (!calved) return applyDetail(withDeaths, 0, 0);
    const withBirth = recordHerdBirth(
      withDeaths,
      context.completedClock,
      dystocia?.calfLost === true
        ? 0
        : Math.max(1, birthGain) * COLOSTRUM_LITRES_PER_CALF,
    );
    const calvedBase =
      dystocia?.calfLost === true
        ? appendHerdMovement(withBirth, {
            kind: 'death',
            head: 1,
            yearIndex: context.completedClock.yearIndex,
            day: context.completedClock.day,
            premisesId: withBirth.premisesId ?? `PREM-${herd.id}`,
            note: 'calf lost to dystocia',
          })
        : appendHerdMovement(withBirth, {
            kind: 'birth',
            // A birth row records the litter that arrived, not the herd total.
            head: Math.max(1, birthGain),
            yearIndex: context.completedClock.yearIndex,
            day: context.completedClock.day,
            premisesId: withBirth.premisesId ?? `PREM-${herd.id}`,
            note: `calving recorded for ${herd.id}`,
          });
    return applyDetail(
      calvedBase,
      calved ? birthGain : 0,
      dystocia?.calfLost === true && calved ? birthGain : 0,
    );

    /** Applies livestock detail state; legacy `herd` without a seam is a no-op. */
    function applyDetail(
      detailBase: HerdState,
      gain: number,
      stillborn: number,
    ): HerdState {
      const hasDetailSeam =
        (detailBase.cohorts !== undefined && detailBase.cohorts.length > 0) ||
        (detailBase.individuals !== undefined &&
          detailBase.individuals.length > 0);
      if (livestockDetail === 'herd' && !hasDetailSeam) {
        if (donorGenetics === undefined || gain <= 0) return detailBase;
        const written = writeHerdCalvingGenetics(
          {
            ...state,
            clock: {
              ...state.clock,
              yearIndex: context.completedClock.yearIndex,
              day: context.completedClock.day,
            },
            genetics: detailGenetics,
          },
          { ...detailBase, embryoDonorGenetics: donorGenetics },
          gain,
          { seed, phase: context.completedClock.phase },
        );
        if (written.genetics !== undefined) detailGenetics = written.genetics;
        return detailBase;
      }
      // Per-head gain scaling mirrors the herd feed-sufficiency math.
      const need =
        Math.max(0, feedNeedPerHead - pastureFeedKgPerHead) *
        Math.max(1, headAfterFox);
      const advanced = advanceHerdDetail(detailBase, detailGenetics, {
        seed,
        yearIndex: context.completedClock.yearIndex,
        day: context.completedClock.day,
        phase: context.completedClock.phase,
        night,
        detail: livestockDetail,
        diseaseActive: activeDisease !== undefined,
        newInfection: diseaseAdvance.newInfection !== null,
        birthGain: gain,
        stillborn,
        deaths: detailDeaths,
        ...(night && discipline.headLost > 0
          ? { newbornHeadLost: discipline.headLost }
          : {}),
        milkingsPerDay: milkings,
        currentTick: state.clock.ticks,
        ...(herd.breedingInputs?.sireId === undefined
          ? {}
          : { sireId: herd.breedingInputs.sireId }),
        records: detailGenetics?.records ?? [],
        ...(donorGenetics === undefined ? {} : { donorGenetics }),
        feedShare:
          need <= 0
            ? 1
            : Math.min(
                1,
                (((herd.feedReserveKg ?? 0) + winterTopUpKg) * feedQuality) /
                  need,
              ),
      });
      detailGenetics = advanced.genetics;
      return advanced.herd;
    }
  })();
  // Copper is settled from the persisted dose stamp once per lot/year/day,
  // after the growth/birth bookkeeping so the death and withdrawal stamps the
  // assessment carries remain the single authority. The vet visit is billed
  // once per dose stamp key so the tick path has the same accounting as the
  // minerals handler.
  const copperDose = night
    ? applyNightlyCopperDose({
        herd: result,
        inventory,
        clock: {
          yearIndex: context.completedClock.yearIndex,
          day: context.completedClock.day,
        },
        currentTick: state.clock.ticks,
      })
    : { herd: result, applied: false, vetCostCents: 0 };
  if (copperDose.applied && copperDose.vetCostCents > 0) {
    ledger = postLedgerEntry(
      ledger,
      context.completedClock,
      `Copper toxicity treatment: ${result.id}`,
      [
        {
          accountId: 'veterinary',
          direction: 'debit',
          amountCents: copperDose.vetCostCents,
        },
        {
          accountId: 'cash',
          direction: 'credit',
          amountCents: copperDose.vetCostCents,
        },
      ],
      `COPPER-VET:${result.id}:${copperDose.doseKey ?? `${context.completedClock.yearIndex}-${context.completedClock.day}`}`,
    );
  }
  // Equipment/material-vector exposure: a hazardous active feed lot is
  // detected from persisted state and stamps an idempotency-keyed episode id
  // (bounded, deduped); marker and episode both block the sale gate until
  // cleared.
  let exposed = copperDose.herd;
  if (night) {
    const exposure = resolveMaterialVectorExposure({
      herd: exposed,
      inventory,
      amountKgPerHead: Math.max(0, probeFeedNeedKgPerHead),
    });
    if (exposure !== null) {
      const key = materialVectorEpisodeIdFor(
        exposure.materialLotId,
        context.completedClock.yearIndex,
        context.completedClock.day,
      );
      const known = exposed.materialVectorEpisodeIds ?? [];
      if (!known.includes(key)) {
        exposed = {
          ...exposed,
          materialVectorEpisodeIds: [...known, key].slice(-8),
        };
        notices.push({
          id: uniqueNoticeId(
            `NOTICE-MATVEC-${herd.id}-${context.completedClock.yearIndex}-${context.completedClock.day}`,
            notices,
          ),
          day: context.completedClock.day,
          yearIndex: context.completedClock.yearIndex,
          phase: context.completedClock.phase,
          code: 'MATERIAL_VECTOR_EXPOSURE',
          message:
            `${herd.id} fed from contaminated lot ${exposure.materialLotId} ` +
            `(${exposure.pathogen}): episode ${key} pending confirmation; ` +
            'sale blocked until cleared',
        });
      }
    }
  }
  tick.fields = fields;
  tick.inventory = inventory;
  tick.ledger = ledger;
  tick.detailGenetics = detailGenetics;
  return exposed;
}
