/** Crop work-order completion, harvest settlement and establishment factors (split from crop-operations.ts). */
import equipmentCatalogData from '../catalog/data/equipment.json' with {
  type: 'json',
};
import varietyCatalogData from '../catalog/data/varieties/varieties.json' with {
  type: 'json',
};
import type { GrainHandlingCatalog } from '../catalog/grain-handling.ts';
import type { CropCatalog } from '../catalog/schemas.ts';
import { seedPopulationForCrop } from '../catalog/seed-populations.ts';
import { janDayOfYearFromRunDay } from '../core/calendar.ts';
import { rngPhaseCoordinate, uniform } from '../core/rng.ts';
import { canonicalPollinationFactor } from './agronomy-field-weather.ts';
import { CROP_PROTECTION_LABELS } from './application-constraints.ts';
import {
  activePollinationContractColonyIds,
  effectiveHives,
  rentedHivesForField,
} from './bees.ts';
import { soybeanShatterBushelsPerAcre } from './calibrated-weather.ts';
import {
  calibrationOverdue,
  planterSeedErrorPct,
  unevenEmergencePenaltyPct,
} from './calibration.ts';
import { clockAtTick, type SimClock } from './clock.ts';
import { recordViolation } from './compliance.ts';
import { applyHaulWorkOrder } from './crop-haul.ts';
import {
  applyTileRepairCompletion,
  plantingSeedbedFactor,
} from './crop-interventions.ts';
import {
  barleyProteinPctFromNitrogen,
  settleCropNutrientsAtHarvest,
} from './crop-nutrients.ts';
import {
  applyFertilizerWorkOrder,
  applyLimeWorkOrder,
  applySprayWorkOrder,
  cropOrdinal,
  machinePhysicsForOrder,
  STRAW_BEDDING_CENTS_PER_KG,
  ZERO_NUTRIENT_UPTAKE,
} from './crop-operations.ts';
import {
  alfalfaEstablishmentFactor,
  beeHazardYieldFactor,
  forageMaturityFeedFactor,
  fusariumTimingAdjustment,
  grainMoistureBandsForCrop,
  grainTestWeightBand,
  harvestQualityOverlay,
  maltingBarleyQuality,
  oilseedLbPerBushel,
  potatoBlightTimingAdjustment,
  soilWaterFraction,
} from './crop-quality.ts';
import { PROVISIONAL_HARVEST_COST_RATE } from './crop-valuation.ts';
import {
  dynamicWaterFilledPoreSpace,
  legumeNCreditForCrop,
} from './crop-zones.ts';
import { withWetHoldingClockAtHarvest } from './drying.ts';
import { withFieldHistory } from './field-history.ts';
import {
  createFlowerCuttingState,
  FLOWER_HANDLING_CLASS,
  FLOWER_SALE_UNIT,
  flowerBunchesToPounds,
  isFlowerCropId,
} from './flower-contract.ts';
import { isFlowerGrade } from './flower-quality.ts';
import {
  applyHarvestDowntime,
  combineLossFromSettings,
  effectHeaderMismatch,
  harvestGrade,
  harvestToInventory,
  rockIngestionOutcome,
  SPROUT_NO3_GRADE_PCT,
  SPROUT_SAMPLE_GRADE_PCT,
  sproutDamagePctForHarvest,
} from './harvest.ts';
import {
  calibratedFieldDrydownRate,
  estimateCalibratedHarvestMoisturePct,
  estimateHayHarvestMoisturePct,
  moistureCoupledHarvestLossPct,
} from './harvest-moisture.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import {
  COMBINE_ROTOR_LOSS_BASE_PCT,
  dayOrdinal,
  withRecomputedResale,
} from './machinery.ts';
import {
  type CropNutrientAmounts,
  cropNitrogenFixationFraction,
  cropUptakeBaseline,
} from './nutrient-demand.ts';
import {
  PEST_ALERT_CROP_VALUE_CENTS_PER_ACRE,
  PEST_PROFILES,
  pestSettlementEconomics,
  profileForCropState,
  sclerotiniaDiseasePressure,
} from './pests.ts';
import {
  advanceCropStandTick,
  createCropStand,
  flowerCutCycleForYear,
  flowerStandHarvestReady,
  sensitivitiesForCrop,
} from './phenology.ts';
import { handHarvestLabourRequirementForCrop } from './scheduler/capacity.ts';
import type {
  WorkOrderEffectData,
  WorkOrderState,
} from './scheduler/work-orders.ts';
import {
  applyNutrients,
  compactionUplift,
  isStoneSensitiveCrop,
  limeStaleStatus,
  managementZoneYieldFactor,
  soilClassYieldMultiplier,
  stoneBruiseDockagePct,
  stoneDamageProbability,
  stoneDockageSensitivityForCrop,
  withOrganicMatter,
} from './soil.ts';
import { recordPrepaidAmendment } from './soil-amendments.ts';
import { soilGradingQualityFactor } from './soil-grading.ts';
import { gridQualityFactorFor } from './spatial/grid-tick.ts';
import type { SeedLotState } from './state/foundation-seams.ts';

declare module './state/foundation-seams.ts' {
  interface SeedLotState {
    /** Seed-applied biological treatment paid for at input purchase. */
    readonly seedTreatment?: string | true;
  }
}

declare module './state/field-state.ts' {
  interface FieldCropQualityState {
    /** Profile named by scouting and carried into harvest settlement. */
    readonly settledPestProfileId?: string;
  }
}

import type { FarmState } from './state/types.ts';
import {
  isRootWeightUnit,
  storageCapacityAvailable,
  storedQuantityInStructure,
} from './storage-logistics.ts';
import {
  CONTRACT_FALLBACK_FACTOR,
  CONTRACT_GATED_CROPS,
  calibratedPlantingCropForCrop,
  calibratedPlantingYieldFactor,
  contractSettlementMode,
  FINAL_PLANTING_VOID_FACTOR,
  finalPlantingCoverage,
  ipBackedContractFactor,
  MULCH_BONUS_CROPS,
  plantingDateYieldFactor,
  ROLL_WINDOW_DAYS,
  shatterLossFactor,
  timingSlopeForCrop,
} from './timing-curves.ts';
import { germinationFactor, varietiesForCrop } from './varieties.ts';
import {
  applyIrrigateCompletion,
  applyWinteriseCompletion,
} from './water-rights.ts';
import { dailyWeather } from './weather.ts';
import { workerSkillFactor } from './workforce.ts';
import {
  biologicalYield,
  diseaseSeverityYieldFactor,
  establishmentBonusPct,
  harvestedYield,
  lodgingPercentFromWeather,
  yieldPotential,
} from './yield.ts';

/** Base harvest loss in percentage points before moisture/timing coupling. */
const HARVEST_BASE_LOSS_PCT = 2;
/** Safe-moisture fallback when no handling profile publishes one. */
const FALLBACK_SAFE_MOISTURE_PCT = 15;
/** Share of small-grain residue recovered as balable straw at grain harvest. */
const STRAW_HARVEST_RECOVERY_FRACTION = 0.85;
/** Stubble-crop residue factor (kg per harvested kg), applied via the flag. */
const STUBBLE_RESIDUE_FRACTION = 0.9;

/**
 * Bare implement weight published by the equipment catalog. Purpose: a bare
 * planter still smears wet ground; the catalog estimate is the floor that a
 * configured weight can replace, never a caller argument. Owner: catalog;
 * Sync: reads the same `implement_weight_kg` field validated by MachineSchema.
 */
function catalogImplementWeightKg(equipmentId: string | undefined): number {
  if (equipmentId === undefined) return 0;
  const machines = (
    equipmentCatalogData as {
      readonly machines: readonly {
        readonly id: string;
        readonly implement_weight_kg?: number;
      }[];
    }
  ).machines;
  const row = machines.find((machine) => machine.id === equipmentId);
  const weight = row?.implement_weight_kg;
  return typeof weight === 'number' && Number.isFinite(weight) && weight > 0
    ? weight
    : 0;
}

/**
 * Provisional surface-residue factors (residue kg per harvested kg) by crop.
 * Straw crops leave balable residue; stover is coarser and less recoverable.
 */
const RESIDUE_FACTOR_BY_CROP: Readonly<Record<string, number>> = {
  winter_wheat: 0.9,
  oats: 0.9,
  barley: 0.9,
  corn: 1.0,
  corn_early: 1.0,
  sorghum: 1.0,
  soybean: 0.6,
  canola: 0.6,
  sunflower: 0.5,
  potato: 0.2,
  sugar_beet: 0.3,
  alfalfa: 0.1,
  pumpkin: 0.3,
  dry_bean: 0.5,
  cover_mix: 0.4,
  // Cut stems leave mostly roots/stubble in the field; the harvested bunch
  // mass is converted to pounds before this factor is applied.
  cut_flowers: 0.15,
  sunflower_flowers: 0.2,
};

/** Bushel weights (lb/bu) for residue mass conversion. */
const BUSHEL_LB: Readonly<Record<string, number>> = {
  corn: 56,
  corn_early: 56,
  sorghum: 56,
  soybean: 60,
  winter_wheat: 60,
  oats: 32,
  barley: 48,
  canola: 50,
};

/** Root crops whose harvest sets the plough-required flag. */
const PLOW_REQUIRED_AFTER_CROPS: ReadonlySet<string> = new Set([
  'potato',
  'sugar_beet',
]);

/**
 * bounded seed-lot establishment factor from germination,
 * vigor, purity, storage and age. Ungraded bulk (no lot) is neutral.
 * Provisional magnitudes; bounded 0.4..1.
 */
export function seedLotEstablishmentFactor(
  seedLot: SeedLotState | undefined,
  clock: SimClock,
): number {
  if (seedLot === undefined) return 1;
  const germination =
    seedLot.germinationPct === undefined ? 85 : seedLot.germinationPct;
  const vigor = seedLot.vigor ?? 0.9;
  const purity = seedLot.purity ?? 1;
  const germFactor = Math.max(0, Math.min(1, germination / 100));
  const vigorFactor = Math.max(0.4, Math.min(1, vigor));
  const purityFactor = 0.7 + 0.3 * Math.max(0, Math.min(1, purity));
  const storageFactor =
    seedLot.storageCondition === 'uncontrolled'
      ? 0.95
      : seedLot.storageCondition === 'ambient_shed'
        ? 0.98
        : 1;
  const ageYears =
    seedLot.harvestYear === undefined
      ? 0
      : Math.max(0, clock.yearIndex - seedLot.harvestYear);
  const ageFactor = 0.97 ** Math.min(5, ageYears);
  // Bin-run seed without a recent germ test establishes unevenly.
  const tested =
    seedLot.germTestYearIndex !== undefined &&
    seedLot.germTestDay !== undefined;
  const testAge = tested
    ? cropOrdinal(clock.yearIndex, clock.day) -
      cropOrdinal(seedLot.germTestYearIndex ?? 0, seedLot.germTestDay ?? 1)
    : Number.POSITIVE_INFINITY;
  const untestedFarmSaved =
    seedLot.certified === false && (!tested || testAge > 365);
  const farmSavedFactor = untestedFarmSaved ? 0.8 : 1;
  const factor =
    germFactor *
    vigorFactor *
    purityFactor *
    storageFactor *
    ageFactor *
    farmSavedFactor;
  return Math.max(0.4, Math.min(1, Math.round(factor * 10_000) / 10_000));
}

function resolvedSeedLotForHarvest(
  state: FarmState,
  fieldId: string,
): SeedLotState | undefined {
  const plantOrder = state.workOrders.find(
    (order) =>
      order.fieldId === fieldId &&
      order.effectData?.kind === 'plant_crop' &&
      order.effectData.seedLotId !== undefined,
  );
  const plantEffect = plantOrder?.effectData;
  if (
    plantEffect?.kind !== 'plant_crop' ||
    plantEffect.seedLotId === undefined
  ) {
    return undefined;
  }
  return state.inventory.find((lot) => lot.id === plantEffect.seedLotId)
    ?.seedLot;
}

export function resolvedSeedGerminationPct(
  seedLot: SeedLotState | undefined,
  clock: SimClock,
): number {
  if (seedLot === undefined) return 96;
  const base = seedLot.germinationPct ?? 96;
  const storageFactor =
    seedLot.storageCondition === 'uncontrolled'
      ? 0.95
      : seedLot.storageCondition === 'ambient_shed'
        ? 0.98
        : 1;
  const ageYears =
    seedLot.harvestYear === undefined
      ? 0
      : Math.max(0, clock.yearIndex - seedLot.harvestYear);
  const debited = base * storageFactor * 0.97 ** Math.min(5, ageYears);
  return Math.max(0, Math.min(100, Math.round(debited)));
}

interface CatalogVarietyRow {
  readonly id: string;
  readonly crop_id: string;
  readonly maturity_offset_days: number;
  readonly yield_potential_pct: number;
  readonly disease_resistance_pct: number;
}

export interface ResolvedVarietyTraits {
  readonly coldTolerance: number;
  readonly droughtTolerance: number;
  readonly diseaseResistance: number;
  readonly yieldPotentialFactor: number;
}

export function resolveVarietyTraits(
  varietyId: string | undefined,
  cropId: string,
): ResolvedVarietyTraits | undefined {
  if (varietyId === undefined) return undefined;
  const catalogCropId = cropId === 'corn_early' ? 'corn' : cropId;
  const row = (
    varietyCatalogData.varieties as readonly CatalogVarietyRow[]
  ).find(
    (candidate) =>
      candidate.id === varietyId &&
      (candidate.crop_id === cropId || candidate.crop_id === catalogCropId),
  );
  const engineTraits = varietiesForCrop(cropId);
  if (row === undefined) {
    const engine = engineTraits.find((candidate) => candidate.id === varietyId);
    return engine === undefined
      ? undefined
      : {
          coldTolerance: engine.coldTolerance,
          droughtTolerance: engine.droughtTolerance,
          diseaseResistance: engine.diseaseResistance,
          yieldPotentialFactor: engine.yieldPotentialFactor,
        };
  }
  const cold = engineTraits.map((candidate) => candidate.coldTolerance);
  const drought = [...engineTraits]
    .map((candidate) => candidate.droughtTolerance)
    .sort((left, right) => left - right);
  return {
    coldTolerance:
      row.maturity_offset_days <= 0
        ? Math.max(0.5, ...cold)
        : Math.min(0.5, ...cold),
    droughtTolerance: drought[Math.floor(drought.length / 2)] ?? 0.5,
    diseaseResistance: Math.max(
      0,
      Math.min(1, row.disease_resistance_pct / 100),
    ),
    yieldPotentialFactor: Math.max(0, row.yield_potential_pct / 100),
  };
}

/**
 * planter setup factor. A plate/meter naming a different crop
 * (e.g. a soybean plate while planting corn) singulates badly; missing setup
 * is neutral free will. Provisional 0.7/0.9 magnitudes.
 */
/** Provisional establishment gain from a factory-fitted precision meter. */
export const PRECISION_METER_ESTABLISHMENT_FACTOR = 1.03;

export function plateMeterEstablishmentFactor(
  cropId: string,
  seedPlateId: string | undefined,
  meterSetting: string | undefined,
): number {
  const base = cropId === 'corn_early' ? 'corn' : cropId;
  let factor = 1;
  for (const token of [seedPlateId, meterSetting]) {
    if (token === undefined || token.length === 0) continue;
    const lower = token.toLowerCase();
    if (!lower.includes(base.toLowerCase())) {
      factor *= token === seedPlateId ? 0.7 : 0.9;
    }
  }
  return Math.max(0.5, Math.min(1, factor));
}

/**
 * executed down-force factor (defined in crop-interventions so
 * the seedbed factor owns emergence; re-exported here for existing callers).
 */
export { downForceEstablishmentFactor } from './crop-interventions.ts';

/** True when an open forward contract covers the crop at harvest. */
export function hasOpenContractForCrop(
  state: FarmState,
  cropId: string,
): boolean {
  return (state.market?.contracts ?? []).some(
    (contract) => contract.cropId === cropId && contract.status === 'open',
  );
}

/**
 * Over-nitrogen maturity/moisture overlay for dry beans only. Purpose: an
 * excessive N plan delays drydown and lowers realised value, while the
 * catalog 40 lb/ac reference (met through biological fixation) stays neutral.
 * Owner: harvest settlement; Sync: soil demand derives from the dry-bean
 * uptake baseline minus its published fixation fraction.
 */
export function excessNitrogenHarvestOverlay(input: {
  readonly cropId: string;
  readonly soilNitrogenKgHa: number;
  readonly soilUptakeNitrogenKgHa: number | undefined;
}): { readonly moistureUpliftPct: number; readonly valueFactor: number } {
  const neutral = { moistureUpliftPct: 0, valueFactor: 1 };
  if (input.cropId !== 'dry_bean') return neutral;
  const baseline = cropUptakeBaseline('dry_bean');
  if (baseline === null) return neutral;
  const soilDemandKgHa =
    baseline.nitrogenKgHa * (1 - cropNitrogenFixationFraction('dry_bean'));
  const observedKgHa = Math.max(
    Number.isFinite(input.soilNitrogenKgHa) ? input.soilNitrogenKgHa : 0,
    typeof input.soilUptakeNitrogenKgHa === 'number' &&
      Number.isFinite(input.soilUptakeNitrogenKgHa)
      ? input.soilUptakeNitrogenKgHa
      : 0,
  );
  const excess = Math.max(0, observedKgHa / Math.max(1, soilDemandKgHa) - 1.5);
  if (excess <= 0) return neutral;
  return {
    moistureUpliftPct: Math.round(Math.min(2, excess * 2) * 100) / 100,
    valueFactor: Math.max(0.9, 1 - excess * 0.05),
  };
}

/** Estimates surface residue (kg/ha) left by a harvest. Provisional factors. */
export function residueKgHaForHarvest(
  cropId: string,
  harvestedYieldPerAcre: number,
  yieldUnit: string,
  residueFraction?: number,
): number {
  const factor = residueFraction ?? RESIDUE_FACTOR_BY_CROP[cropId] ?? 0.6;
  let harvestedKgHa: number;
  if (yieldUnit === 'bu') {
    harvestedKgHa =
      ((harvestedYieldPerAcre * (BUSHEL_LB[cropId] ?? 56)) / 2.20462) * 2.47105;
  } else if (yieldUnit === 'lb') {
    harvestedKgHa = (harvestedYieldPerAcre / 2.20462) * 2.47105;
  } else if (yieldUnit === 'cwt') {
    harvestedKgHa = ((harvestedYieldPerAcre * 100) / 2.20462) * 2.47105;
  } else {
    harvestedKgHa = harvestedYieldPerAcre * 907.18474 * 2.47105;
  }
  return Math.max(0, harvestedKgHa * factor);
}

/** Harvest delay in days since the stand reached maturity. */
function harvestDelayDays(
  stand: NonNullable<FarmState['fields'][number]['cropStand']>,
  completedClock: SimClock,
): number {
  const maturityOrdinal = findMaturityOrdinal(stand);
  if (maturityOrdinal === null) return 0;
  const harvestOrdinal = completedClock.yearIndex * 365 + completedClock.day;
  return Math.max(0, harvestOrdinal - maturityOrdinal);
}

/**
 * Days of growth still short of maturity, estimated from the stand's own GDD
 * history. Purpose: early potato lifting must carry a thin-skin/storability
 * penalty without trusting a caller-supplied day count. Owner: harvest timing;
 * Sync: the daily rate is the mean observed `growthGdd`, so stands without a
 * history are treated as neutral and other crops keep their existing curves.
 */
export function harvestTestWeightLbPerBu(
  cropId: string,
  yieldUnit: string,
  cumulativeQuality: number,
): number | null {
  return isRootWeightUnit(yieldUnit)
    ? null
    : grainTestWeightBand(cropId, cumulativeQuality).testWeightLbPerBu;
}

function daysBeforeMaturityForStand(
  stand: NonNullable<FarmState['fields'][number]['cropStand']>,
): number {
  if (stand.gddAccrued >= stand.gddTarget) return 0;
  const dailyGdd = stand.qualityHistory
    .map((record) => record.growthGdd)
    .filter((value): value is number => typeof value === 'number' && value > 0);
  if (dailyGdd.length === 0) return 0;
  const mean =
    dailyGdd.reduce((sum, value) => sum + value, 0) / dailyGdd.length;
  if (!(mean > 0)) return 0;
  return Math.max(0, Math.round((stand.gddTarget - stand.gddAccrued) / mean));
}

/** Estimates crop moisture at harvest from crop and weather conditions. */
function estimateHarvestMoisture(
  stand: NonNullable<FarmState['fields'][number]['cropStand']>,
  profile: GrainHandlingCatalog['profiles'][number] | undefined,
  completedClock: SimClock,
  seed: string | undefined,
  drydownRateOverridePctPerDay?: number,
): number | null {
  if (profile?.handling_class === 'produce') {
    // Fruit water is a maturity signal, not grain moisture: no field drydown
    // or elevator gate applies. The catalog's typical harvest band is the
    // state-derived estimate; the ideal band is the maturity benchmark.
    return midpoint(profile.typical_harvest_moisture_pct);
  }
  if (profile?.handling_class === 'hay') {
    if (
      seed === undefined ||
      profile.ideal_harvest_moisture_pct === null ||
      profile.typical_harvest_moisture_pct === null ||
      profile.safe_storage_moisture_pct === null
    ) {
      return midpoint(profile.typical_harvest_moisture_pct);
    }
    const weatherDays = Array.from({ length: 4 }, (_, index) => {
      const day = ((((completedClock.day - index - 1) % 365) + 365) % 365) + 1;
      return dailyWeather(seed, day);
    });
    return estimateHayHarvestMoisturePct({
      idealMoisturePct: midpoint(profile.ideal_harvest_moisture_pct),
      safeMoisturePct: profile.safe_storage_moisture_pct.max,
      typicalMoisturePct: profile.typical_harvest_moisture_pct.max,
      weatherDays,
      relativeHumidityPct: weatherDays.map(
        (weather) => weather.relativeHumidityPct,
      ),
    });
  }
  if (
    profile?.handling_class !== 'grain' &&
    profile?.handling_class !== 'oilseed'
  ) {
    return null;
  }
  const typicalMoisture = midpoint(profile.typical_harvest_moisture_pct);
  if (
    seed === undefined ||
    profile.maturity_moisture_pct === null ||
    profile.field_drydown_rate_pct_per_day === null ||
    profile.field_rewet_pct_per_mm === null
  ) {
    return typicalMoisture;
  }
  const maturityOrdinal = findMaturityOrdinal(stand);
  const harvestOrdinal = completedClock.yearIndex * 365 + completedClock.day;
  if (maturityOrdinal === null || maturityOrdinal > harvestOrdinal) {
    return typicalMoisture;
  }
  const weatherDays = Array.from(
    { length: harvestOrdinal - maturityOrdinal },
    (_, index) => dailyWeather(seed, ((maturityOrdinal + index) % 365) + 1),
  );
  const humidity = weatherDays.map((weather) => weather.relativeHumidityPct);
  const rate = calibratedFieldDrydownRate(stand.cropId, weatherDays, humidity);
  return estimateCalibratedHarvestMoisturePct({
    cropId: stand.cropId,
    baseDrydownRatePctPerDay: midpoint(profile.field_drydown_rate_pct_per_day),
    ...(rate === undefined ? {} : { calibratedDrydownRatePctPerDay: rate }),
    ...(drydownRateOverridePctPerDay === undefined
      ? {}
      : { drydownRateOverridePctPerDay }),
    maturityMoisturePct: midpoint(profile.maturity_moisture_pct),
    rewetPctPerMm: profile.field_rewet_pct_per_mm,
    baseTemperatureC: stand.baseTempC,
    weatherDays,
    relativeHumidityPct: humidity,
  });
}

/** Finds the crop-development stage at which the crop reaches maturity. */
function findMaturityOrdinal(
  stand: NonNullable<FarmState['fields'][number]['cropStand']>,
): number | null {
  let accruedGdd = 0;
  for (const record of stand.qualityHistory) {
    accruedGdd += record.growthGdd ?? 0;
    if (accruedGdd >= stand.gddTarget * 0.95) {
      return record.yearIndex * 365 + record.day;
    }
  }
  return null;
}

/** Returns the midpoint between two numeric bounds. */
function midpoint(range: {
  readonly min: number;
  readonly max: number;
}): number {
  return (range.min + range.max) / 2;
}

/** Apply crop work order completion. */
/** Applies a completed planting work order. */
/**
 * Effective planting seed rate: a multi-component blend sums its catalog rows.
 * Purpose: a 70/16/7 cover mix is settled against 93 lb/ac, not just rye's 70.
 * Owner: catalog seed rates; Sync: reads every `seed_rates` row and keeps the
 * shared unit; single-rate crops return the legacy row bit-identically.
 */
export function effectivePlantingSeedRate(
  crop: CropCatalog['crops'][number],
): CropCatalog['crops'][number]['planting']['seed_rates'][number] {
  const rates = crop.planting.seed_rates;
  const first = rates[0];
  if (first === undefined) return { quantity: 0, unit: 'lb/ac' };
  if (
    rates.length === 1 ||
    !rates.every((rate) => rate.unit === first.unit && rate.unit === 'lb/ac')
  ) {
    return first;
  }
  return {
    quantity: rates.reduce((total, rate) => total + rate.quantity, 0),
    unit: first.unit,
  };
}

/** Fractional band a caller-supplied variety GDD target may deviate from the catalog. */
export const VARIETY_GDD_TARGET_BAND_FRACTION = 0.1;

/**
 * Clamps a caller-supplied variety GDD target around the catalog authority.
 * Purpose: a variety label cannot silently change maturity outside a published
 * band, so the catalog stays the single source of thermal-time truth.
 * Owner: planting settlement; Sync: band must stay consistent with the guide's
 * published catalog target and the registered variety rows.
 */
export function clampVarietyGddTarget(
  target: number | undefined,
  catalogTarget: number,
): number {
  if (!Number.isFinite(catalogTarget) || catalogTarget <= 0) {
    throw new RangeError('catalog GDD target must be finite and positive');
  }
  if (target === undefined) return catalogTarget;
  if (!Number.isFinite(target) || target <= 0) return catalogTarget;
  const low = catalogTarget * (1 - VARIETY_GDD_TARGET_BAND_FRACTION);
  const high = catalogTarget * (1 + VARIETY_GDD_TARGET_BAND_FRACTION);
  return Math.max(low, Math.min(high, target));
}

function applyPlantCompletion(
  state: FarmState,
  order: WorkOrderState,
  effectData: Extract<WorkOrderEffectData, { readonly kind: 'plant_crop' }>,
  field: FarmState['fields'][number],
  fieldIndex: number,
  crop: CropCatalog['crops'][number],
  completedClock: SimClock,
  _seed: string | undefined,
): FarmState {
  const replanting =
    effectData.replant === true &&
    (field.cropStand?.stage === 'failed' ||
      field.cropStand?.replantRecommended === true);
  if (
    order.operation !== 'plant' ||
    (field.cropStand !== undefined && !replanting) ||
    order.acres !== field.acres
  ) {
    throw new TypeError(`planting work order ${order.id} cannot be applied`);
  }
  const seedRate = effectivePlantingSeedRate(crop);
  const isCoverCrop = crop.yield_ceiling === null && crop.base_price === null;
  if (seedRate.quantity <= 0 || (crop.yield_ceiling === null && !isCoverCrop)) {
    throw new TypeError(
      `crop ${crop.id} lacks a supported planting yield rate`,
    );
  }
  const expectedPopulationFactor = Math.min(
    1,
    effectData.seedUnits / (seedRate.quantity * order.acres),
  );
  if (
    effectData.seedUnit !== seedRate.unit ||
    Math.abs(effectData.populationFactor - expectedPopulationFactor) > 1e-9
  ) {
    throw new TypeError(
      `planting work order ${order.id} has inconsistent seed data`,
    );
  }
  if (
    !isCoverCrop &&
    (crop.base_price === null ||
      crop.yield_ceiling === null ||
      crop.base_price.unit !== crop.yield_ceiling.unit.split('/')[0])
  ) {
    throw new TypeError(`crop ${crop.id} has no compatible reference price`);
  }
  // soil-class ceiling from catalog/data/realism/grading.json
  // via soilClassYieldMultiplier (provisional pending external review).
  const soilClassMultiplier = soilClassYieldMultiplier(field.soilClass);
  const timing = timingSlopeForCrop(crop.id);
  // Herbicide carryover from a recent label application can injure the
  // follow-on crop even when the calendar plant-back has passed.
  // Timing tables are Jan-based extension dates; the completion clock is a
  // March-based run day, so convert before pricing.
  const plantingJanDay = janDayOfYearFromRunDay(completedClock.day);
  const calibratedCrop = calibratedPlantingCropForCrop(crop.id);
  const plantingFitness =
    (calibratedCrop !== null
      ? calibratedPlantingYieldFactor(calibratedCrop, plantingJanDay)
      : timing === null
        ? 1
        : plantingDateYieldFactor(timing.crop, plantingJanDay)) *
    (1 - 0.15 * Math.max(0, Math.min(1, field.herbicideCarryover ?? 0)));
  // planting after the published final date is committable
  // free will but voids insurance coverage for the field (extra fitness
  // penalty unless a finalPlantingOverride was booked).
  const lateInsuranceFactor =
    finalPlantingCoverage(
      crop.id,
      plantingJanDay,
      effectData.finalPlantingOverride,
    ) === 'void_uninsured'
      ? FINAL_PLANTING_VOID_FACTOR
      : 1;
  const varietyRecord = resolveVarietyTraits(effectData.varietyId, crop.id);
  // seed-lot identity. A named lot prices germination, vigor,
  // purity, storage and age into seedQuality; ungraded bulk stays neutral.
  const seedLot =
    effectData.seedLotId === undefined
      ? undefined
      : state.inventory.find((lot) => lot.id === effectData.seedLotId)?.seedLot;
  const seedLotFactor = seedLotEstablishmentFactor(seedLot, completedClock);
  const germinationBase =
    timing === null
      ? 1
      : germinationFactor(
          field.soil.temperatureC,
          timing.slope.minSoilTempC - (varietyRecord?.coldTolerance ?? 0) * 4,
          1,
        );
  const orderSeedQuality = (
    effectData as Extract<WorkOrderEffectData, { kind: 'plant_crop' }> & {
      readonly seedQuality?: number;
    }
  ).seedQuality;
  const baseSeedQuality =
    orderSeedQuality !== undefined && Number.isFinite(orderSeedQuality)
      ? Math.max(0, Math.min(1, orderSeedQuality))
      : Math.max(
          0,
          Math.min(
            1,
            Math.round(germinationBase * seedLotFactor * 10_000) / 10_000,
          ),
        );
  // An overdue planter's emergence error is priced into the persisted stand
  // (and therefore the graded lot) instead of being notice-only: population
  // is thinned by the seed-error share and seed quality by the uneven-emergence
  // penalty. The implement's own calibration stamp is authoritative when the
  // planter is bound as an attachment; a calibrated planter, or a plant order
  // with no bound machine, keeps base quality. The seed-units consistency
  // check above stays on the raw order factor so compliance is not forgeable.
  const plantMachine =
    order.machineId === null
      ? undefined
      : state.machinery.machines.find(
          (candidate) => candidate.machineId === order.machineId,
        );
  const attachmentMachine =
    order.configuredAttachmentId === undefined
      ? undefined
      : state.machinery.machines.find(
          (candidate) =>
            candidate.equipmentId === order.configuredAttachmentId ||
            candidate.machineId === order.configuredAttachmentId,
        );
  const stampedImplement =
    plantMachine === undefined || plantMachine.attachmentId === undefined
      ? undefined
      : state.machinery.machines.find(
          (candidate) => candidate.machineId === plantMachine.attachmentId,
        );
  const calibrationSource =
    attachmentMachine ?? stampedImplement ?? plantMachine;
  const seedErrorPct =
    calibrationSource === undefined
      ? 0
      : planterSeedErrorPct(
          calibrationOverdue(
            'planter',
            calibrationSource.calibrationDays?.['planter'],
            dayOrdinal(completedClock.yearIndex, completedClock.day),
          ),
        );
  const emergencePenalty = unevenEmergencePenaltyPct(seedErrorPct);
  const planterPopulationFactor =
    effectData.populationFactor * (1 - seedErrorPct);
  const seedQuality = Math.max(
    0,
    Math.min(
      1,
      Math.round(baseSeedQuality * (1 - emergencePenalty) * 10_000) / 10_000,
    ),
  );
  // planter setup + executed down-force. Wrong plates cost
  // emergence through the priced setup factor; down-force rides the
  // seedbed factor (poor soil-fit + wrong setting loses the stand there).
  // A factory-fitted precision meter supplies its own correctly scoped plate;
  // a caller-named plate still wins so a wrong plate keeps its mismatch cost.
  const planterConfigure = calibrationSource?.configure;
  const precisionMeterFitted =
    planterConfigure !== undefined &&
    planterConfigure.seedPlateId === undefined &&
    planterConfigure.installedOptions?.includes('precision_seed_meter') ===
      true;
  const callerPlate = effectData.seedPlateId;
  const effectivePlate =
    callerPlate === undefined && precisionMeterFitted
      ? `${crop.id}_precision_meter`
      : callerPlate;
  const setupFactor =
    plateMeterEstablishmentFactor(
      crop.id,
      effectivePlate,
      effectData.meterSetting,
    ) *
    (precisionMeterFitted ? PRECISION_METER_ESTABLISHMENT_FACTOR : 1) *
    (effectData.tenderCleanoutVerified === false ? 0.97 : 1);
  // mulch-before-cultivate leg. Mulch recorded before the most
  // recent tillage earns +2.5% on stubble crops; wrong order earns nothing.
  const mulchOrdinal =
    field.lastMulchYearIndex !== undefined && field.lastMulchDay !== undefined
      ? cropOrdinal(field.lastMulchYearIndex, field.lastMulchDay)
      : null;
  const tillOrdinal =
    field.lastTillageYearIndex !== undefined &&
    field.lastTillageDay !== undefined
      ? cropOrdinal(field.lastTillageYearIndex, field.lastTillageDay)
      : null;
  const mulchBeforeTill =
    mulchOrdinal !== null &&
    (tillOrdinal === null || mulchOrdinal < tillOrdinal) &&
    MULCH_BONUS_CROPS.has(crop.id);
  // A roll stamped before sowing carries its purchased +2.5% leg into this
  // settlement. Both the roll date and the planting day come from persisted
  // field/clock state, never from a caller-supplied bonus label.
  const rollOrdinal =
    field.lastRollYearIndex !== undefined && field.lastRollDay !== undefined
      ? cropOrdinal(field.lastRollYearIndex, field.lastRollDay)
      : null;
  const plantingOrdinal = cropOrdinal(
    completedClock.yearIndex,
    completedClock.day,
  );
  const rollInWindow =
    rollOrdinal !== null &&
    rollOrdinal <= plantingOrdinal &&
    plantingOrdinal - rollOrdinal <= ROLL_WINDOW_DAYS;
  const establishmentBonus = establishmentBonusPct({
    mulchBeforeTill,
    rollInWindow,
    priorBonusPct: field.establishmentBonusPct ?? field.transplantBonusPct ?? 0,
  });
  // skipping the plough on flagged ground costs stand health.
  const plowPenaltyFactor = field.plowRequiredNext === true ? 0.85 : 1;
  // CAN-05: canola's published 0.65 final stand belongs in the realised
  // ceiling, not just the advisory population band. The work-order factor
  // still validates the seed rate; only yield pricing takes the haircut.
  const finalStandFraction =
    crop.id === 'canola'
      ? (crop.planting.typical_final_stand_fraction ?? 1)
      : 1;
  const yieldPopulationFactor = planterPopulationFactor * finalStandFraction;
  const seedbedFactor = plantingSeedbedFactor({
    cropId: crop.id,
    acres: order.acres,
    effectData,
    saturation: field.soil.saturation,
    ...(field.seedbedPrepared === true ? { seedbedPrepared: true } : {}),
    ...(field.seedbedQuality === undefined
      ? {}
      : { seedbedQuality: field.seedbedQuality }),
    ...(field.seedbedYearIndex === undefined
      ? {}
      : { seedbedYearIndex: field.seedbedYearIndex }),
    currentYearIndex: completedClock.yearIndex,
  });
  // CAN-04: publish canola's final-stand target so crusting has a live
  // emergence baseline and the replant work-order path can fire.
  const canolaTargetPlantsPerAcre =
    crop.id === 'canola'
      ? seedPopulationForCrop(crop).finalStandSeedsPerAcre
      : null;
  const annualYieldPotentialPerAcre = isCoverCrop
    ? 0
    : yieldPotential({
        catalogMaxYield: crop.yield_ceiling?.quantity ?? 0,
        soilClassMultiplier,
        plantingFitness: plantingFitness * lateInsuranceFactor,
        seedQuality,
        populationFactor: yieldPopulationFactor,
      }) *
      managementZoneYieldFactor(field.managementZones) *
      seedbedFactor *
      setupFactor *
      (1 + establishmentBonus) *
      plowPenaltyFactor *
      (effectData.varietyYieldFactor ?? 1) *
      (crop.id === 'alfalfa'
        ? alfalfaEstablishmentFactor({
            populationFactor: planterPopulationFactor,
            soilWaterFraction: soilWaterFraction(field),
            plantingDay: completedClock.day,
          })
        : 1);
  // Named varieties reweight stress sensitivity: drought tolerance dulls
  // water stress, disease resistance dulls pest stress. The base is the
  // per-crop integration weight (task D); variety traits scale the water
  // and pest slots. Provisional.
  const cropBaseSensitivities = sensitivitiesForCrop(crop.id);
  const waterWeight = 1 - 0.3 * (varietyRecord?.droughtTolerance ?? 0);
  const pestWeight = 1 - 0.3 * (varietyRecord?.diseaseResistance ?? 0);
  const scaledSensitivities = [
    cropBaseSensitivities[0] * waterWeight,
    cropBaseSensitivities[1],
    cropBaseSensitivities[2],
    cropBaseSensitivities[3] * pestWeight,
    cropBaseSensitivities[4],
    cropBaseSensitivities[5],
  ] as const;
  const weightTotal = scaledSensitivities.reduce(
    (sum, weight) => sum + weight,
    0,
  );
  const varietySensitivities = [
    scaledSensitivities[0] / weightTotal,
    scaledSensitivities[1] / weightTotal,
    scaledSensitivities[2] / weightTotal,
    scaledSensitivities[3] / weightTotal,
    scaledSensitivities[4] / weightTotal,
    scaledSensitivities[5] / weightTotal,
  ] as const;
  const isFlower = isFlowerCropId(crop.id);
  // Purpose: ornamental flowers repeat-cut within one annual season, so they
  // borrow the catalog cutting plan for cut count and windows but keep an
  // annual stand valuation (no perennial establishment life). Alfalfa keeps
  // its unchanged per-cut perennial path. Owner: planting settlement. Sync:
  // expected cuts and windows come only from `crop.cutting`.
  if (isFlower && crop.cutting === undefined) {
    throw new TypeError(`flower crop ${crop.id} has no catalog cutting plan`);
  }
  const perennial = crop.gdd.basis === 'per_cut' && !isFlower;
  const expectedCutsPerYear = isFlower
    ? (crop.cutting?.expected_cuts_per_year ?? 1)
    : perennial && crop.harvest.kind === 'months'
      ? crop.harvest.months.length
      : 1;
  const yieldPotentialPerAcre =
    annualYieldPotentialPerAcre / expectedCutsPerYear;
  const referencePriceCentsPerUnit = crop.base_price?.amount_cents ?? 0;
  const cropStand = createCropStand({
    cropId: crop.id,
    baseTempC: crop.gdd.base_c,
    upperTempC: crop.gdd.upper_c,
    gddTarget: clampVarietyGddTarget(
      effectData.varietyGddTarget,
      crop.gdd.to_maturity_c_days,
    ),
    plantingDay: completedClock.day,
    plantingYear: completedClock.yearIndex,
    ...(crop.gdd.vernalization_included === true
      ? { vernalizationIncluded: true }
      : {}),
    populationFactor: planterPopulationFactor,
    ...(canolaTargetPlantsPerAcre === null
      ? {}
      : { targetPlantsPerAcre: Math.round(canolaTargetPlantsPerAcre) }),
    seedQuality,
    soilClassMultiplier,
    plantingFitness,
    yieldPotentialPerAcre,
    ...(varietySensitivities === undefined
      ? {}
      : { sensitivities: varietySensitivities }),
    yieldUnit:
      crop.yield_ceiling?.unit.split('/')[0] ??
      crop.yield_ceiling?.unit ??
      'lb',
    ...(isFlower && crop.cutting !== undefined
      ? {
          flowerCutting: createFlowerCuttingState({
            expectedCutsPerYear: crop.cutting.expected_cuts_per_year,
            windows: crop.cutting.windows,
            yearIndex: completedClock.yearIndex,
            day: completedClock.day,
          }),
        }
      : {}),
    valuation: {
      kind: perennial ? 'perennial' : 'annual',
      referencePriceCentsPerUnit,
      harvestCostCentsPerUnit: Math.round(
        referencePriceCentsPerUnit * PROVISIONAL_HARVEST_COST_RATE,
      ),
      expectedCutsPerYear,
      standLifeYears: perennial ? 4 : 1,
      establishmentCostCentsPerAcre: isCoverCrop
        ? 0
        : perennial
          ? Math.round(
              annualYieldPotentialPerAcre * referencePriceCentsPerUnit * 0.5,
            )
          : 0,
    },
  });
  const fields = [...state.fields];
  // lane-aware compaction. The fitted implement's stamped weight wins; a
  // catalog floor keeps a bare planter from contributing zero. Caller weight
  // is advisory only when neither state nor catalog publishes one.
  const fallbackPhysics = machinePhysicsForOrder(state, order);
  const implementMachine = calibrationSource ?? plantMachine;
  const stampedWeightKg =
    implementMachine?.configure?.implementWeightKg ??
    plantMachine?.configure?.implementWeightKg;
  const catalogWeightKg = catalogImplementWeightKg(
    implementMachine?.equipmentId,
  );
  const effectiveWeightKg =
    stampedWeightKg ??
    (catalogWeightKg > 0
      ? catalogWeightKg
      : (fallbackPhysics.implementWeightKg ??
        effectData.implementWeightKg ??
        0));
  const uplift = compactionUplift({
    implementWeightKg: effectiveWeightKg,
    ...(effectData.tyrePressureKpa === undefined &&
    fallbackPhysics.tyrePressureKpa === undefined
      ? {}
      : {
          tyrePressureKpa:
            effectData.tyrePressureKpa ?? fallbackPhysics.tyrePressureKpa ?? 0,
        }),
    ...(effectData.trafficLaneId === undefined &&
    fallbackPhysics.trafficLaneId === undefined
      ? {}
      : {
          trafficLaneId:
            effectData.trafficLaneId ?? fallbackPhysics.trafficLaneId ?? '',
        }),
    saturation: field.soil.saturation,
  });
  const compacted = Math.min(
    1,
    (field.compaction ?? 0) +
      (field.soil.saturation > 0.85 ? 0.15 : 0) +
      uplift,
  );
  const { transplantBonusPct: _spentTransplantBonus, ...fieldAfterBonus } =
    field;
  void _spentTransplantBonus;
  // Tender contamination without a cleanout seeds the next weed flush.
  const weedSeedbank =
    effectData.tenderCleanoutVerified === false
      ? Math.min(1, (field.weedSeedbank ?? 0.15) + 0.05)
      : (field.weedSeedbank ?? 0.15);
  fields[fieldIndex] = {
    ...fieldAfterBonus,
    cropStand,
    soilCeiling: {
      soilClass: field.soilClass,
      ceilingMult: Math.round(soilClassMultiplier * 10_000) / 10_000,
    },
    ...(establishmentBonus > 0
      ? { establishmentBonusPct: establishmentBonus }
      : {}),
    weedSeedbank,
    ...(field.phosphorusStratification === undefined
      ? { phosphorusStratification: 0.2 }
      : {}),
    ...(compacted <= 0 ? {} : { compaction: compacted }),
  };
  let completed: FarmState = { ...state, fields };
  // A treated seed lot carries a paid seed-applied biological into the stand;
  // consume that state-derived flag at planting without charging twice.
  const plantedSeedLot = resolvedSeedLotForHarvest(state, field.id);
  if (plantedSeedLot?.seedTreatment !== undefined) {
    completed = recordPrepaidAmendment(
      completed,
      field.id,
      'seed_treatment',
      completedClock,
    );
  }
  if (seedbedFactor === 1) return completed;
  return {
    ...completed,
    workOrders: completed.workOrders.map((candidate) =>
      candidate.id === order.id && candidate.effectData?.kind === 'plant_crop'
        ? {
            ...candidate,
            effectData: {
              ...candidate.effectData,
              seedbedFactorApplied: seedbedFactor,
            },
          }
        : candidate,
    ),
  };
}

/** Half-width in days of the head-spray window around projected flowering. */
export const HEAD_SPRAY_WINDOW_DAYS = 7;

/**
 * True only when a fungicide was booked at the head stage inside the heading
 * window. Purpose: a calendar spray cannot earn the Feekes 10.5.1 protection
 * premium. Owner: harvest settlement; Sync: stage tags come from the spray
 * work order and the window from the stand's projected flowering day.
 */
export function fungicideSprayedAtHead(input: {
  readonly sprays: readonly {
    readonly productId: string;
    readonly growthStageAtApplication?: string;
    readonly completedOrdinal: number;
  }[];
  readonly headingOrdinal?: number;
}): boolean {
  return input.sprays.some((spray) => {
    if (!spray.productId.includes('fungicide')) return false;
    const stage = spray.growthStageAtApplication?.toLowerCase() ?? '';
    const atHead =
      stage.includes('flower') ||
      stage.includes('heading') ||
      stage.includes('head') ||
      stage.includes('10.5.1') ||
      stage.includes('anthesis');
    if (!atHead) return false;
    if (input.headingOrdinal === undefined) return false;
    return (
      Math.abs(spray.completedOrdinal - input.headingOrdinal) <=
      HEAD_SPRAY_WINDOW_DAYS
    );
  });
}

/**
 * Timed potato protectant window around the projected flowering/humid period.
 * Purpose: a fungicide completed outside the pressure window cannot earn the
 * blight-timing grade and value protection. Owner: harvest settlement; Sync:
 * the window is derived from the stand's predicted flowering day and persisted
 * blight pressure, so states without either keep the legacy any-spray path.
 */
export function potatoBlightProtectantWindow(input: {
  readonly sprays: readonly {
    readonly productId: string;
    readonly completedOrdinal: number;
  }[];
  readonly floweringOrdinal?: number;
  readonly blightPressure: number;
}): {
  readonly sprayedProtectant: boolean;
  readonly sprayDayOrdinal: number | null;
  readonly pressureWindowStartDay: number | null;
  readonly pressureWindowEndDay: number | null;
} {
  const fungicideDays = input.sprays
    .filter((spray) => spray.productId.includes('fungicide'))
    .map((spray) => spray.completedOrdinal)
    .sort((a, b) => a - b);
  const sprayedProtectant = fungicideDays.length > 0;
  if (
    input.floweringOrdinal === undefined ||
    Math.max(0, Math.min(1, input.blightPressure)) < 0.3
  ) {
    return {
      sprayedProtectant,
      sprayDayOrdinal: null,
      pressureWindowStartDay: null,
      pressureWindowEndDay: null,
    };
  }
  return {
    sprayedProtectant,
    sprayDayOrdinal: fungicideDays.at(-1) ?? null,
    pressureWindowStartDay: input.floweringOrdinal - 10,
    pressureWindowEndDay: input.floweringOrdinal + 14,
  };
}

/**
 * Settles one repeat-cut ornamental harvest. Purpose: cut flowers are annual
 * bunch inventory, so grain moisture, test-weight, futures and combine logic
 * must never touch their lots, residue or nutrient settlement. Owner: harvest
 * settlement. Sync: readiness, grade and cut windows come from persisted stand
 * state and the quality overlay; bunch mass converts through the flower
 * net-weight contract before any mass-based subsystem runs.
 */
function applyFlowerHarvestCompletion(
  state: FarmState,
  order: WorkOrderState,
  field: FarmState['fields'][number],
  fieldIndex: number,
  crop: CropCatalog['crops'][number],
  completedClock: SimClock,
): FarmState {
  const rawStand = field.cropStand;
  if (
    rawStand === undefined ||
    rawStand.cropId !== crop.id ||
    rawStand.flowerCutting === undefined
  ) {
    throw new TypeError(
      `flower harvest work order ${order.id} cannot be applied`,
    );
  }
  // Purpose: re-check at completion so a booking made in a cut window cannot
  // settle after the window closed, after the cycle was exhausted, or against
  // a stand that has since failed. Owner: harvest settlement. Sync: shares the
  // whole-field/zoned gate through `flowerStandHarvestReady`.
  if (
    !flowerStandHarvestReady(
      rawStand,
      completedClock.day,
      completedClock.yearIndex,
    )
  ) {
    throw new TypeError(
      `harvest work order ${order.id} is outside the flower cut window or the cycle is exhausted`,
    );
  }
  if (
    crop.base_price === null ||
    crop.base_price.unit !== FLOWER_SALE_UNIT ||
    rawStand.yieldUnit !== FLOWER_SALE_UNIT
  ) {
    throw new TypeError(
      `crop ${crop.id} has no compatible bunch reference price`,
    );
  }
  const cutting = flowerCutCycleForYear(
    rawStand.flowerCutting,
    completedClock.yearIndex,
    completedClock.day,
  );
  const gridFactor = gridQualityFactorFor(state, field.id);
  const stand =
    gridFactor === 1
      ? rawStand
      : {
          ...rawStand,
          cumulativeQuality: Math.max(
            0,
            Math.min(1, rawStand.cumulativeQuality * gridFactor),
          ),
          ...(rawStand.biologicalYieldPerAcre === undefined
            ? {}
            : {
                biologicalYieldPerAcre:
                  rawStand.biologicalYieldPerAcre * gridFactor,
              }),
        };
  const daysDelayed = harvestDelayDays(stand, completedClock);
  const quality = harvestQualityOverlay({
    cropId: crop.id,
    stand,
    field,
    daysDelayed,
    yearIndex: completedClock.yearIndex,
    day: completedClock.day,
    harvestMoisturePct: null,
    rainDamagePct: 0,
    daysBeforeMaturity: 0,
  });
  const storageQuality = quality.quality;
  if (
    quality.moisturePct !== null ||
    quality.testWeight !== null ||
    storageQuality === undefined ||
    storageQuality.handlingClass !== FLOWER_HANDLING_CLASS ||
    storageQuality.flowerQuality === undefined ||
    !isFlowerGrade(quality.grade)
  ) {
    throw new TypeError(
      `crop ${crop.id} has no state-derived ornamental harvest overlay`,
    );
  }
  const biologicalYieldPerAcre = biologicalYield(
    stand.yieldPotentialPerAcre,
    stand.cumulativeQuality,
  );
  const harvestedYieldPerAcre = Math.max(
    0,
    biologicalYieldPerAcre * quality.quantityFactor,
  );
  const bunches = harvestedYieldPerAcre * field.acres;
  const harvestedPounds = flowerBunchesToPounds(crop.id, bunches);
  const nutrientSettlement = settleCropNutrientsAtHarvest({
    soil: field.soil,
    cropId: crop.id,
    soilUptakeKgHa: stand.soilNutrientUptakeKgHa ?? ZERO_NUTRIENT_UPTAKE,
    harvestedYieldPerAcre: harvestedPounds,
    yieldUnit: 'lb',
  });
  const residueKgHa = residueKgHaForHarvest(crop.id, harvestedPounds, 'lb');
  const carriedResidueKgHa = (field.residueKgHa ?? 0) * 0.2 + residueKgHa;
  const skillFactor = workerSkillFactor(state, order.operatorId);
  const valueCentsPerUnit = Math.max(
    0,
    Math.round(
      crop.base_price.amount_cents * quality.valueFactor * skillFactor,
    ),
  );
  const baseLot = harvestToInventory({
    id: `FL-${order.id}`,
    cropId: crop.id,
    handlingClass: FLOWER_HANDLING_CLASS,
    basePriceCentsPerUnit: crop.base_price.amount_cents,
    harvestedQuantity: bunches,
    unit: FLOWER_SALE_UNIT,
    moisturePct: null,
    testWeight: null,
    grade: quality.grade,
    valueCentsPerUnit,
    storageQuality,
    harvestReport: {
      yieldPotentialPerAcre: stand.yieldPotentialPerAcre,
      biologicalYieldPerAcre,
      harvestedYieldPerAcre,
      cumulativeDailyQuality: stand.cumulativeQuality,
      qualityHistory: stand.qualityHistory,
    },
  });
  const cutsThisYear = cutting.cutsThisYear + 1;
  const finalCut = cutsThisYear >= cutting.expectedCutsPerYear;
  const fields = [...state.fields];
  if (finalCut) {
    const { cropStand: _removed, ...cleared } = field;
    fields[fieldIndex] = withFieldHistory(
      {
        ...cleared,
        soil: nutrientSettlement.soil,
        residueKgHa: carriedResidueKgHa,
      },
      crop.id,
      completedClock.yearIndex,
      harvestedYieldPerAcre * cutsThisYear,
    );
  } else {
    fields[fieldIndex] = {
      ...field,
      soil: nutrientSettlement.soil,
      residueKgHa: carriedResidueKgHa,
      cropStand: {
        ...stand,
        stage: 'planted',
        gddAccrued: 0,
        dailyQuality: 1,
        cumulativeQuality: 1,
        biologicalYieldPerAcre: 0,
        soilNutrientUptakeKgHa: ZERO_NUTRIENT_UPTAKE,
        qualityAccumulator: null,
        qualityHistory: [],
        flowerCutting: { ...cutting, cutsThisYear },
      },
    };
  }
  const labourRequirement = handHarvestLabourRequirementForCrop(
    crop.id,
    field.acres,
  );
  const cutLabourCents =
    labourRequirement === null
      ? 0
      : Math.max(
          1,
          Math.round(
            (labourRequirement.costCentsPerAcre * field.acres) /
              Math.max(0.5, skillFactor),
          ),
        );
  const ledger =
    cutLabourCents > 0
      ? postLedgerEntry(
          state.ledger,
          completedClock,
          `Flower cut labour (${order.id})`,
          [
            {
              accountId: 'labor',
              direction: 'debit',
              amountCents: cutLabourCents,
            },
            {
              accountId: 'cash',
              direction: 'credit',
              amountCents: cutLabourCents,
            },
          ],
        )
      : state.ledger;
  return {
    ...state,
    fields,
    ledger,
    ...(cutLabourCents > 0
      ? {
          finance: {
            ...state.finance,
            cashCents: accountBalanceCents(ledger, 'cash'),
          },
        }
      : {}),
    inventory: [...state.inventory, baseLot],
    harvestLog: [
      ...(state.harvestLog ?? []),
      {
        cropId: crop.id,
        yearIndex: completedClock.yearIndex,
        day: completedClock.day,
        bushels: 0,
        acres: field.acres,
      },
    ],
  };
}

/** Applies a completed harvest work order (including cover termination). */
function applyHarvestCompletion(
  state: FarmState,
  order: WorkOrderState,
  effectData: Extract<WorkOrderEffectData, { readonly kind: 'harvest_crop' }>,
  field: FarmState['fields'][number],
  fieldIndex: number,
  crop: CropCatalog['crops'][number],
  completedClock: SimClock,
  grainHandling: GrainHandlingCatalog | undefined,
  seed: string | undefined,
  rockTrapEngaged?: boolean,
): FarmState {
  if (
    order.operation !== 'harvest' ||
    order.acres !== field.acres ||
    field.cropStand?.cropId !== crop.id
  ) {
    throw new TypeError(`harvest work order ${order.id} cannot be applied`);
  }
  const rawStand = field.cropStand;
  const isCoverTermination =
    crop.id === 'cover_mix' ||
    (crop.yield_ceiling === null && crop.base_price === null);
  if (isCoverTermination) {
    // Cover crops are terminated, not harvested: clear the stand and credit
    // soil nitrogen from the catalog N credit (lb/ac -> kg/ha). Roots also
    // relieve compaction and add a small organic-matter bump.
    const creditLbAc = crop.nitrogen_credit_lb_ac ?? 0;
    const creditKgHa = creditLbAc * 1.12085;
    const fields = [...state.fields];
    const { cropStand: _removed, ...cleared } = field;
    const limed = withOrganicMatter(field.soil, 0.03);
    fields[fieldIndex] = {
      ...cleared,
      soil: {
        ...limed,
        nitrogenKgHa: field.soil.nitrogenKgHa + creditKgHa,
        nitrateNitrogenKgHa:
          (field.soil.nitrateNitrogenKgHa ?? 0) + creditKgHa * 0.5,
      },
      compaction: (field.compaction ?? 0) * 0.7,
    };
    return { ...state, fields };
  }
  if (isFlowerCropId(crop.id)) {
    return applyFlowerHarvestCompletion(
      state,
      order,
      field,
      fieldIndex,
      crop,
      completedClock,
    );
  }
  if (rawStand.stage !== 'mature') {
    throw new TypeError(
      `harvest work order ${order.id} completed before maturity`,
    );
  }
  if (crop.base_price === null || crop.base_price.unit !== rawStand.yieldUnit) {
    throw new TypeError(`crop ${crop.id} has no compatible reference price`);
  }
  // Canonical grid truth enters settlement here: closed q_day is a quality
  // multiplier on both realized yield and the graded value factor. Standard
  // runs have no gridQuality seam, so factor 1 returns the original stand.
  const gridFactor = gridQualityFactorFor(state, field.id);
  const stand =
    gridFactor === 1
      ? rawStand
      : {
          ...rawStand,
          cumulativeQuality: Math.max(
            0,
            Math.min(1, rawStand.cumulativeQuality * gridFactor),
          ),
          ...(rawStand.biologicalYieldPerAcre === undefined
            ? {}
            : {
                biologicalYieldPerAcre:
                  rawStand.biologicalYieldPerAcre * gridFactor,
              }),
        };

  const biologicalYieldPerAcre = biologicalYield(
    stand.yieldPotentialPerAcre,
    stand.cumulativeQuality,
  );
  // BIN_FULL: a grain lot must have somewhere to go. Checked before any
  // moisture/grading work, so a full bin leaves the stand, ledger and inventory
  // untouched and returns the real work order to the resumable queue. Oilseed
  // lots convert on the catalog test weight; non-bushel crops keep the legacy
  // path. Owner: crop harvest settlement. Sync: occupancy comes from persisted
  // inventory and the same capacity helper the store tool uses.
  const oilseedBushelWeight = oilseedLbPerBushel(crop.id);
  const expectedLotBushels =
    stand.yieldUnit === 'bu'
      ? biologicalYieldPerAcre * field.acres
      : oilseedBushelWeight === undefined
        ? null
        : (biologicalYieldPerAcre * field.acres) / oilseedBushelWeight;
  const bushelStructures = state.structures.filter(
    (structure) => structure.capacityUnit === 'bu',
  );
  const availableBinBushels = bushelStructures.reduce(
    (total, structure) =>
      total +
      storageCapacityAvailable(
        storedQuantityInStructure(state.inventory, structure.id),
        structure.capacity,
      ),
    0,
  );
  if (
    expectedLotBushels !== null &&
    expectedLotBushels > 0 &&
    bushelStructures.length > 0 &&
    availableBinBushels <= 0 &&
    state.workOrders.some((candidate) => candidate.id === order.id)
  ) {
    const binFullNotice = {
      id: `NOTICE-BIN-FULL-${order.id}-${completedClock.yearIndex}-${completedClock.day}`,
      day: completedClock.day,
      yearIndex: completedClock.yearIndex,
      phase: completedClock.phase,
      code: 'BIN_FULL',
      message:
        `Harvest ${order.id} on ${field.id} needs ${Math.ceil(expectedLotBushels)} bu but no bin capacity remains; ` +
        'use sell_grain to free space or build_structure to add a bin; order queued with the stand intact',
      enablingTool: 'sell_grain',
      alsoConsider: 'build_structure',
    };
    return {
      ...state,
      workOrders: state.workOrders.map((candidate) =>
        candidate.id === order.id
          ? {
              ...candidate,
              status: 'queued' as const,
              machineId: null,
              operatorId: null,
              pausedReason: 'BIN_FULL',
              pausedDay: completedClock.day,
              pausedYearIndex: completedClock.yearIndex,
            }
          : candidate,
      ),
      notices: [...state.notices, binFullNotice],
    };
  }
  const handlingProfile = grainHandling?.profiles.find(
    (profile) =>
      profile.crop_id === crop.id ||
      (crop.id === 'corn_early' && profile.crop_id === 'corn'),
  );
  const fieldMicroclimate = (
    field as FarmState['fields'][number] & {
      readonly microclimate?: { readonly drydownRatePctPerDay?: number };
    }
  ).microclimate;
  const harvestMoisturePct = estimateHarvestMoisture(
    stand,
    handlingProfile,
    completedClock,
    seed,
    fieldMicroclimate?.drydownRatePctPerDay,
  );
  const overNOverlay = excessNitrogenHarvestOverlay({
    cropId: crop.id,
    soilNitrogenKgHa: field.soil.nitrogenKgHa,
    soilUptakeNitrogenKgHa: stand.soilNutrientUptakeKgHa?.nitrogenKgHa,
  });
  // Excess N delays drydown; the lot stores the uplifted moisture so the wet
  // clock and downstream moisture dock price the delayed maturity.
  const settledHarvestMoisturePct =
    harvestMoisturePct === null
      ? null
      : Math.round(
          Math.min(100, harvestMoisturePct + overNOverlay.moistureUpliftPct) *
            100,
        ) / 100;
  const daysDelayed = harvestDelayDays(stand, completedClock);
  const rainDamagePct =
    crop.id === 'alfalfa'
      ? Math.min(
          1,
          Array.from({ length: 4 }, (_, index) => {
            const day =
              ((((completedClock.day - index - 1) % 365) + 365) % 365) + 1;
            return dailyWeather(seed ?? 'farmbench', day).precipMm;
          }).reduce((total, mm) => total + mm, 0) / 30,
        )
      : 0;
  const isProduceHarvest = handlingProfile?.handling_class === 'produce';
  // Wet/delay handling loss stays generic; dry shatter is disabled here and
  // priced through the single calibrated curve below to avoid double-counting.
  // Produce fruit water is not grain moisture: a high fruit-water reading is
  // priced by the immature grade in harvestQualityOverlay, not a bushel dock.
  const harvestLossPct =
    harvestMoisturePct === null || isProduceHarvest
      ? 0
      : moistureCoupledHarvestLossPct({
          moisturePct: harvestMoisturePct,
          safeMoisturePct:
            handlingProfile?.safe_storage_moisture_pct?.max ??
            FALLBACK_SAFE_MOISTURE_PCT,
          dryShatterMoisturePct: 0,
          daysDelayed,
          baseLossPct: HARVEST_BASE_LOSS_PCT,
        });
  const calibratedShatterFactor =
    harvestMoisturePct === null || isProduceHarvest
      ? 1
      : crop.id === 'soybean'
        ? Math.max(
            0.5,
            1 -
              Math.min(
                0.5,
                soybeanShatterBushelsPerAcre(harvestMoisturePct) /
                  Math.max(1, biologicalYieldPerAcre),
              ),
          )
        : shatterLossFactor(harvestMoisturePct, daysDelayed);
  const shatterLossPct = (1 - calibratedShatterFactor) * 100;
  const harvestedYieldPerAcre = harvestedYield(
    biologicalYieldPerAcre,
    (1 - harvestLossPct / 100) * calibratedShatterFactor,
    1,
  );
  const nutrientSettlement = settleCropNutrientsAtHarvest({
    soil: field.soil,
    cropId: crop.id,
    soilUptakeKgHa: stand.soilNutrientUptakeKgHa ?? ZERO_NUTRIENT_UPTAKE,
    harvestedYieldPerAcre,
    yieldUnit: stand.yieldUnit,
  });
  // SB-01: a harvested soybean stand banks its published legume N credit in
  // the field's own soil, where the following crop's fertility reads it.
  // Catalog authority wins; the rotation helper is the fallback. A consecutive
  // soybean never stacks a second credit, and the stand is cleared by this
  // completion so replaying the same work order cannot credit twice.
  const legumeCreditLbAc =
    crop.id === 'soybean' && field.fieldHistory?.at(-1)?.cropId !== 'soybean'
      ? (crop.nitrogen_credit_lb_ac ?? legumeNCreditForCrop(crop.id))
      : 0;
  const legumeCreditKgHa = legumeCreditLbAc * 1.12085;
  const creditedSoil =
    legumeCreditKgHa > 0
      ? {
          ...applyNutrients(nutrientSettlement.soil, {
            nitrogenKgHa: legumeCreditKgHa,
          }),
          nitrateNitrogenKgHa:
            (nutrientSettlement.soil.nitrateNitrogenKgHa ?? 0) +
            legumeCreditKgHa * 0.5,
        }
      : nutrientSettlement.soil;
  // PHI residue check: harvesting inside a spray's pre-harvest interval
  // downgrades the lot to sample grade (dockage at settlement) and records
  // a label violation for the inspection lottery. Free will, priced.
  let phiViolated = false;
  const harvestOrdinal = completedClock.yearIndex * 365 + completedClock.day;
  for (const past of state.workOrders) {
    if (
      past.fieldId !== field.id ||
      past.operation !== 'spray' ||
      past.status !== 'complete' ||
      past.effectData?.kind !== 'spray_field' ||
      past.lastProgressTick === null
    ) {
      continue;
    }
    const label = CROP_PROTECTION_LABELS[past.effectData.productId];
    if (label === undefined) continue;
    const appliedAt = clockAtTick(past.lastProgressTick);
    const daysSince =
      harvestOrdinal - (appliedAt.yearIndex * 365 + appliedAt.day);
    if (daysSince >= 0 && daysSince < label.phiDays) {
      phiViolated = true;
      break;
    }
  }
  const quality = harvestQualityOverlay({
    cropId: crop.id,
    stand,
    field,
    daysDelayed,
    yearIndex: completedClock.yearIndex,
    day: completedClock.day,
    harvestMoisturePct,
    rainDamagePct,
    daysBeforeMaturity:
      crop.id === 'potato' ? daysBeforeMaturityForStand(stand) : 0,
  });
  // stones are priced. Root crops lifted from stony ground suffer bruise
  // dockage; small-grain headers take a gentler curve. The picker pass
  // (not the roller) prevents it.
  const stoneLoad = isStoneSensitiveCrop(crop.id) ? field.stoneLoad : undefined;
  const stoneDockage =
    stoneLoad === undefined
      ? 0
      : stoneBruiseDockagePct(stoneLoad) *
        stoneDockageSensitivityForCrop(crop.id);
  const latestSoilTest = field.soilTests?.at(-1)?.availableAt;
  const gradingFactor = soilGradingQualityFactor({
    soilClass: undefined,
    compaction: field.compaction ?? 0,
    ...(field.deepCompaction === undefined
      ? {}
      : { deepCompaction: field.deepCompaction }),
    ...(field.rootingDepthCm === undefined
      ? {}
      : { rootingDepthCm: field.rootingDepthCm }),
    stoneLoad,
    cropId: crop.id,
    ...(field.lime?.status === undefined
      ? {}
      : {
          lime: limeStaleStatus({
            status: field.lime.status,
            ...(field.lime.appliedYearIndex === undefined
              ? {}
              : { appliedYearIndex: field.lime.appliedYearIndex }),
            ...(field.lime.appliedDay === undefined
              ? {}
              : { appliedDay: field.lime.appliedDay }),
            ...(latestSoilTest === undefined
              ? {}
              : {
                  lastSoilTestYearIndex: latestSoilTest.yearIndex,
                  lastSoilTestDay: latestSoilTest.day,
                }),
            clockYearIndex: completedClock.yearIndex,
            clockDay: completedClock.day,
          }),
        }),
    waterFilledPoreSpace: dynamicWaterFilledPoreSpace(field.soil),
    saturation: field.soil.saturation,
  });
  // contract-gated crops without an open buyer/co-op contract
  // fall back visibly to feed/spot (no contract premium, no hard gate).
  const settlementMode = contractSettlementMode(
    crop.id,
    hasOpenContractForCrop(state, crop.id),
  );
  const contractCovered = settlementMode === 'contract';
  const contractFactor =
    (contractCovered ? 1 : CONTRACT_FALLBACK_FACTOR) *
    ipBackedContractFactor(
      crop.id,
      field.specialtyIdentity?.programmeId,
      hasOpenContractForCrop(state, crop.id),
    );
  // malting N→protein wiring. The recorded N program feeds
  // maltingBarleyQuality; over-fed barley fails spec and settles as feed.
  // missing protein spec rejects the malting claim to feed.
  let maltingFactor = 1;
  let maltingGrade: string | null = null;
  let maltingProteinPct: number | undefined;
  const harvestSeedLot = resolvedSeedLotForHarvest(state, field.id);
  const harvestGerminationPct = resolvedSeedGerminationPct(
    harvestSeedLot,
    completedClock,
  );
  if (crop.id === 'barley') {
    if (field.proteinInputs !== undefined) {
      const proteinPct =
        field.proteinInputs.proteinPct ??
        barleyProteinPctFromNitrogen({
          nitrogenRateLbAc: field.proteinInputs.nitrogenRateLbAc ?? 0,
          ...(field.proteinInputs.nitrogenTiming === undefined
            ? {}
            : { nitrogenTiming: field.proteinInputs.nitrogenTiming }),
          ...(field.proteinInputs.soilNSupplyLbAc === undefined
            ? {}
            : { soilNSupplyLbAc: field.proteinInputs.soilNSupplyLbAc }),
        });
      maltingProteinPct = proteinPct;
      const malting = maltingBarleyQuality({
        proteinPct,
        moisturePct: harvestMoisturePct ?? 12,
        germinationPct: harvestGerminationPct,
        cumulativeQuality: stand.cumulativeQuality,
      });
      maltingFactor = malting.valueFactor;
      maltingGrade = malting.grade;
    } else {
      // No protein spec on a malting-candidate lot: feed fallback, no premium.
      maltingFactor = 0.7;
      maltingGrade = 'feed';
    }
  }
  const oilseedLbPerBu = oilseedLbPerBushel(crop.id);
  const harvestMachine = state.machinery.machines.find(
    (machine) => machine.machineId === order.machineId,
  );
  // The live settlement is the single authority for combine loss: the machine's
  // calibration clock decides whether the published base rotor loss is owed,
  // and bound settings layer over the persisted machine setup.
  // A contractor combine is not an owned fleet machine, so its synthetic order
  // declares the combine explicitly; otherwise a contractor lot would skip the
  // same settings loss an owned combine pays at settlement.
  const contractorCombine =
    effectData.kind === 'harvest_crop' && effectData.contractorCombine === true;
  const isCombine =
    contractorCombine ||
    (harvestMachine !== undefined &&
      (harvestMachine.equipmentId?.includes('combine') === true ||
        harvestMachine.combineSettings !== undefined ||
        harvestMachine.calibrationDays?.['combine'] !== undefined));
  const baseRotorLossPct =
    isCombine &&
    calibrationOverdue(
      'combine',
      harvestMachine?.calibrationDays?.['combine'],
      dayOrdinal(completedClock.yearIndex, completedClock.day),
    )
      ? COMBINE_ROTOR_LOSS_BASE_PCT
      : 0;
  // A lodged/tangled stand is a header condition, not a combine setting: it
  // is derived from the day's wind/rain at cut and adds a bounded rotor loss.
  const cutWeather = dailyWeather(seed ?? 'farmbench', completedClock.day);
  const lodgingPct = lodgingPercentFromWeather({
    windMs: cutWeather.windMs,
    precipMm: cutWeather.precipMm,
    cropId: crop.id,
    stage: 'mature',
    ...(field.soil.nitrogenKgHa === undefined
      ? {}
      : { nitrogenKgHa: field.soil.nitrogenKgHa }),
  });
  // Rotor loss and cracked-grain dockage are grain-combine physics: a trailed
  // root lifter has no concave, so caller-supplied combine settings cannot
  // invent a haircut on its lot.
  const combineLoss = isCombine
    ? combineLossFromSettings(
        {
          ...(harvestMachine?.combineSettings ?? {}),
          ...effectData,
          lodgingPct,
        },
        // Combine dockage is a per-bushel formula; an oilseed's catalog price
        // is per pound, so convert on the published test-weight basis first.
        oilseedLbPerBu === undefined
          ? crop.base_price.amount_cents
          : Math.round(crop.base_price.amount_cents * oilseedLbPerBu),
      )
    : { rotorLossPct: 0, crackedGrainPct: 0, dockageCentsPerBu: 0 };
  const rotorLossPct = Math.min(
    25,
    combineLoss.rotorLossPct + baseRotorLossPct,
  );
  const combineQuantityFactor = 1 - rotorLossPct / 100;
  // Dockage is priced per bushel; oilseed lots are denominated per pound, so
  // convert back onto the lot's unit before deducting from the per-unit value.
  const dockageCentsPerUnit =
    oilseedLbPerBu === undefined
      ? combineLoss.dockageCentsPerBu
      : Math.round(combineLoss.dockageCentsPerBu / oilseedLbPerBu);
  const rockOutcome = rockIngestionOutcome({
    trapEngaged:
      effectData.rockTrapEngaged ??
      rockTrapEngaged ??
      harvestMachine?.rockTrap?.engaged ??
      false,
    rockPresent: (field.stoneLoad ?? 0) > 0,
  });
  let machinery = {
    ...state.machinery,
    machines: applyHarvestDowntime(
      state.machinery.machines,
      order.machineId,
      completedClock.ticks,
      rockOutcome.downtimeDays,
    ),
  };
  // disease-timing economics reuse the grade path. Head timing
  // on wheat/barley, protectant windows on potato, bloom bee-hazard losses.
  let diseaseFactor = 1;
  let diseaseGrade: string | null = null;
  let sprayedAtHead = false;
  let sprayedProtectant = false;
  let diseasePressure = 0;
  let donRiskPct: number | undefined;
  let fusariumRejected = false;
  let beeHazardLoss = false;
  {
    const completedSprays = state.workOrders.filter(
      (past) =>
        past.fieldId === field.id &&
        past.operation === 'spray' &&
        past.status === 'complete' &&
        past.effectData?.kind === 'spray_field',
    );
    const hasFungicide = completedSprays.some((past) =>
      past.effectData?.kind === 'spray_field'
        ? past.effectData.productId.includes('fungicide')
        : false,
    );
    const hasInsecticide = completedSprays.some((past) =>
      past.effectData?.kind === 'spray_field'
        ? past.effectData.productId.includes('insecticide')
        : false,
    );
    const blightPressure =
      field.cropQuality?.blightPressure ??
      Math.max(0, 1 - stand.cumulativeQuality);
    if (crop.id === 'winter_wheat' || crop.id === 'barley') {
      // Only a fungicide booked at the head stage inside the heading window
      // earns the Feekes 10.5.1 protection factor.
      sprayedAtHead = fungicideSprayedAtHead({
        sprays: completedSprays.flatMap((past) =>
          past.effectData?.kind === 'spray_field' &&
          past.lastProgressTick !== null
            ? [
                {
                  productId: past.effectData.productId,
                  ...(past.effectData.growthStageAtApplication === undefined
                    ? {}
                    : {
                        growthStageAtApplication:
                          past.effectData.growthStageAtApplication,
                      }),
                  completedOrdinal: (() => {
                    const applied = clockAtTick(past.lastProgressTick);
                    return applied.yearIndex * 365 + applied.day;
                  })(),
                },
              ]
            : [],
        ),
        ...(stand.predictedFloweringDay === undefined
          ? {}
          : {
              headingOrdinal:
                stand.plantingYear * 365 + stand.predictedFloweringDay,
            }),
      });
      // Pressure is the persisted humidity/leaf-wetness truth, not a generic
      // quality proxy: dry heads stay clean, wet heads reach the profile gate.
      const fusariumProfile = PEST_PROFILES['fusarium_head_blight'];
      const wetnessShare =
        stand.leafWetnessHours === undefined
          ? 1
          : Math.max(
              0,
              Math.min(
                1,
                stand.leafWetnessHours /
                  Math.max(1, fusariumProfile?.leafWetnessThresholdHours ?? 15),
              ),
            );
      diseasePressure = Math.max(
        0,
        Math.min(1, (stand.infectionPressure ?? 0) * wetnessShare),
      );
      const timing = fusariumTimingAdjustment({
        cropId: crop.id,
        sprayedAtHead,
        diseasePressure,
      });
      diseaseFactor = timing.valueFactor;
      diseaseGrade = timing.grade;
      if (crop.id === 'barley') {
        donRiskPct = Math.round(diseasePressure * 100);
        // An unsprayed high-pressure head-blight window is a hard DON
        // rejection: it overrides the protein-derived malting grade so no
        // later outlet can pay the malting premium on a toxin-risk lot.
        fusariumRejected = timing.grade === 'sample';
      }
    } else if (crop.id === 'potato') {
      const blightTiming = potatoBlightProtectantWindow({
        sprays: completedSprays.flatMap((past) =>
          past.effectData?.kind === 'spray_field' &&
          past.lastProgressTick !== null
            ? [
                {
                  productId: past.effectData.productId,
                  completedOrdinal: (() => {
                    const applied = clockAtTick(past.lastProgressTick);
                    return applied.yearIndex * 365 + applied.day;
                  })(),
                },
              ]
            : [],
        ),
        ...(stand.predictedFloweringDay === undefined
          ? {}
          : {
              floweringOrdinal:
                stand.plantingYear * 365 + stand.predictedFloweringDay,
            }),
        blightPressure,
      });
      sprayedProtectant = blightTiming.sprayedProtectant;
      diseasePressure = blightPressure;
      const timing = potatoBlightTimingAdjustment({
        sprayedProtectant,
        blightPressure,
        sprayDayOrdinal: blightTiming.sprayDayOrdinal,
        pressureWindowStartDay: blightTiming.pressureWindowStartDay,
        pressureWindowEndDay: blightTiming.pressureWindowEndDay,
      });
      diseaseFactor = timing.valueFactor;
      if (timing.grade === 'sample' || timing.grade === 'US No. 2') {
        diseaseGrade = timing.grade;
      }
    } else if (
      (crop.id === 'corn' ||
        crop.id === 'corn_early' ||
        crop.id === 'soybean') &&
      (stand.infectionPressure ?? 0) > 0
    ) {
      // Humidity-driven leaf-wetness infection now reaches the lot for the
      // persona's corn/soybean crops, graded by the profile's published loss.
      diseasePressure = Math.max(0, Math.min(1, stand.infectionPressure ?? 0));
      const candidate = profileForCropState(
        crop.id,
        { weeds: 0, insects: 0, disease: diseasePressure },
        { stage: stand.stage },
      );
      const profile = candidate?.kind === 'disease' ? candidate : undefined;
      diseaseFactor = diseaseSeverityYieldFactor(
        diseasePressure,
        profile?.maxYieldLossPct,
      );
      diseaseGrade = diseaseFactor < 0.92 ? 'US No. 2' : null;
    } else if (crop.id === 'dry_bean') {
      sprayedProtectant = hasFungicide;
      // Sclerotinia is settled, not merely alerted: an unsprayed wet stand
      // loses the profile band and drops a grade; a completed label-compliant
      // fungicide removes the profile's efficacy share of that loss.
      diseasePressure = sclerotiniaDiseasePressure({
        infectionPressure: stand.infectionPressure ?? null,
        leafWetnessHours: stand.leafWetnessHours ?? null,
      });
      const profile = PEST_PROFILES['dry_bean_sclerotinia'];
      const untreatedFactor = diseaseSeverityYieldFactor(
        diseasePressure,
        profile?.maxYieldLossPct,
      );
      diseaseFactor = hasFungicide
        ? 1 - (1 - untreatedFactor) * (1 - (profile?.treatmentEfficacy ?? 0))
        : untreatedFactor;
      diseaseGrade = diseaseFactor < 0.92 ? 'US No. 2' : null;
    }
    if (fusariumRejected) {
      maltingGrade = 'feed';
      maltingFactor = Math.min(maltingFactor, 0.7);
    }
    const bloomSpray = hasInsecticide && stand.cumulativeQuality < 1;
    beeHazardLoss = bloomSpray;
    const foragingColonyIds = activePollinationContractColonyIds(
      state.apiaryContracts,
      completedClock.yearIndex,
      completedClock.day,
    );
    const coloniesForaging = state.apiary.some(
      (entry) =>
        entry.colony.population > 0 &&
        (foragingColonyIds.size === 0 ||
          foragingColonyIds.has(entry.colony.id)),
    );
    diseaseFactor *= beeHazardYieldFactor({
      sprayedAtBloom: bloomSpray,
      coloniesForaging,
    });
  }
  // forage maturity to feed value. Late alfalfa cuts trade
  // tonnage for stemmy low-value hay through the reserve quality path.
  let forageFactor = 1;
  if (crop.id === 'alfalfa') {
    forageFactor = forageMaturityFeedFactor({
      daysDelayed,
      cumulativeQuality: stand.cumulativeQuality,
      standAgeYears: completedClock.yearIndex - stand.plantingYear + 1,
    });
  }
  const frostQualityRisk =
    effectData.kind === 'harvest_crop'
      ? Math.max(0, Math.min(0.5, effectData.frostQualityRisk ?? 0))
      : 0;
  const frostFactor = 1 - frostQualityRisk;
  const harvestWeather = dailyWeather(seed ?? 'farmbench', completedClock.day);
  const harvestForagingIds = activePollinationContractColonyIds(
    state.apiaryContracts,
    completedClock.yearIndex,
    completedClock.day,
  );
  const harvestPollination = canonicalPollinationFactor({
    cropId: crop.id,
    effectiveHives:
      effectiveHives(state.apiary, harvestForagingIds) +
      rentedHivesForField(
        state,
        field.id,
        completedClock.yearIndex,
        completedClock.day,
      ),
    acres: field.acres,
    tMinC: harvestWeather.tMinC,
    tMaxC: harvestWeather.tMaxC,
    windMs: harvestWeather.windMs,
    precipMm: harvestWeather.precipMm,
  });
  // Wet wheat germinates in the field: the damage is derived from realized
  // moisture, delay and rain at this harvest, never from a caller claim.
  const sproutDamagePct =
    crop.id === 'winter_wheat'
      ? sproutDamagePctForHarvest({
          moisturePct: harvestMoisturePct,
          daysDelayed,
          rainMm: harvestWeather.precipMm,
        })
      : 0;
  const sproutGrade =
    sproutDamagePct >= SPROUT_SAMPLE_GRADE_PCT
      ? 'sprout_damaged'
      : sproutDamagePct >= SPROUT_NO3_GRADE_PCT
        ? 'US No. 3'
        : null;
  const sproutFactor = 1 - Math.min(0.25, (sproutDamagePct / 100) * 2);
  const settledValueFactor =
    quality.valueFactor *
    gradingFactor *
    contractFactor *
    maltingFactor *
    diseaseFactor *
    forageFactor *
    frostFactor *
    sproutFactor *
    overNOverlay.valueFactor *
    harvestPollination *
    workerSkillFactor(state, order.operatorId);
  const crackedDowngrade = combineLoss.crackedGrainPct > 0.08 ? 'sample' : null;
  // One realized test-weight measurement drives both the grade bands and the
  // value stored on the lot, so the graded price can be traced back to it.
  // Root-weight lots (potato, sugar beet) have no bushel test weight: the
  // handling profile publishes none, so the grain fallback is suppressed and
  // `null` is persisted instead of a spurious 56 lb/bu. Grain grade math is
  // unchanged because the root path never enters the moisture/test-weight band.
  const testWeightBand = grainTestWeightBand(crop.id, stand.cumulativeQuality);
  const realizedTestWeight = harvestTestWeightLbPerBu(
    crop.id,
    stand.yieldUnit,
    stand.cumulativeQuality,
  );
  const settlementProfile = profileForCropState(
    crop.id,
    { weeds: 0, insects: 0, disease: diseasePressure },
    {
      ...(stand.stage === undefined ? {} : { stage: stand.stage }),
      ...(field.cropQuality?.settledPestProfileId === undefined
        ? {}
        : { persistedProfileId: field.cropQuality.settledPestProfileId }),
    },
  );
  const pestEconomics =
    settlementProfile === undefined || diseasePressure <= 0
      ? undefined
      : pestSettlementEconomics({
          profile: settlementProfile,
          pressure: diseasePressure,
          cropValueCentsPerAcre: PEST_ALERT_CROP_VALUE_CENTS_PER_ACRE,
        });
  const baseLot = harvestToInventory({
    id: `L-${order.id}`,
    cropId: crop.id,
    ...(handlingProfile?.handling_class === undefined
      ? {}
      : { handlingClass: handlingProfile.handling_class }),
    basePriceCentsPerUnit: crop.base_price?.amount_cents ?? null,
    harvestedQuantity:
      harvestedYieldPerAcre *
      field.acres *
      quality.quantityFactor *
      (1 - stoneDockage) *
      combineQuantityFactor,
    headerMismatch: effectHeaderMismatch(effectData),
    combineLossApplied: true,
    forageUse: effectData.use === 'forage',
    forageDaysDelayed: daysDelayed,
    forageRainedOn: harvestWeather.precipMm > 0,
    ...(sproutDamagePct > 0 ? { sproutDamagePct } : {}),
    ...(donRiskPct === undefined ? {} : { donRiskPct }),
    ...(crop.id === 'barley' ? { fusariumRejected } : {}),
    unit: stand.yieldUnit,
    moisturePct: settledHarvestMoisturePct,
    // The realized per-crop test weight is stored on the lot and used for the
    // grade bands; readGrainLotQuality exposes it to downstream tools. Root
    // weight units publish no test weight, so the lot stays null / advisory-free.
    testWeight: realizedTestWeight,
    grade: phiViolated
      ? 'sample'
      : (crackedDowngrade ??
        maltingGrade ??
        diseaseGrade ??
        sproutGrade ??
        quality.grade ??
        (harvestMoisturePct === null
          ? null
          : harvestGrade(
              harvestMoisturePct,
              testWeightBand.testWeightLbPerBu,
              grainMoistureBandsForCrop(crop.id).gradeCeilingPct,
              testWeightBand.minTestWeightLbPerBu,
            ))),
    valueCentsPerUnit: Math.max(
      0,
      Math.round(crop.base_price.amount_cents * settledValueFactor) -
        dockageCentsPerUnit,
    ),
    harvestReport: {
      yieldPotentialPerAcre: stand.yieldPotentialPerAcre,
      biologicalYieldPerAcre,
      harvestedYieldPerAcre: harvestedYieldPerAcre * combineQuantityFactor,
      cumulativeDailyQuality: stand.cumulativeQuality,
      qualityHistory: stand.qualityHistory,
      ...(CONTRACT_GATED_CROPS.has(crop.id)
        ? {
            contractSettlementMode: settlementMode,
            contractFactor,
          }
        : {}),
      ...(rotorLossPct > 0 ? { rotorLossPct } : {}),
      ...(combineLoss.crackedGrainPct > 0
        ? { crackedGrainPct: combineLoss.crackedGrainPct }
        : {}),
      ...(dockageCentsPerUnit > 0
        ? { dockageCentsPerBu: combineLoss.dockageCentsPerBu }
        : {}),
      ...(crop.id === 'alfalfa'
        ? { forageFeedFactor: forageFactor, rainDamagePct }
        : {}),
      ...(maltingProteinPct === undefined
        ? {}
        : { proteinPct: maltingProteinPct }),
      ...(phiViolated ? { phiViolated: true } : {}),
      ...(sproutDamagePct > 0 ? { sproutDamagePct } : {}),
      ...(crop.id === 'barley'
        ? { germinationPct: harvestGerminationPct }
        : {}),
      ...(crop.id === 'winter_wheat' || crop.id === 'barley'
        ? { sprayedAtHead, diseasePressure }
        : {}),
      ...(crop.id === 'potato' ? { sprayedProtectant, diseasePressure } : {}),
      ...(crop.id === 'dry_bean' ? { diseasePressure, sprayedProtectant } : {}),
      ...(overNOverlay.moistureUpliftPct > 0
        ? {
            excessNitrogenMoistureUpliftPct: overNOverlay.moistureUpliftPct,
          }
        : {}),
      ...(beeHazardLoss ? { beeHazardLoss: true } : {}),
      ...(rockOutcome.downtimeDays > 0
        ? { rockIngestionDowntimeDays: rockOutcome.downtimeDays }
        : {}),
      ...(shatterLossPct > 0
        ? { shatterLossPct: Math.round(shatterLossPct * 100) / 100 }
        : {}),
      ...(legumeCreditKgHa > 0
        ? {
            nitrogenCreditKgHa: Math.round(legumeCreditKgHa * 100) / 100,
            nitrogenCreditSource: crop.id,
          }
        : {}),
      ...(stand.crustLossPct === undefined
        ? {}
        : {
            crustLossPct: stand.crustLossPct,
            ...(stand.emergedPlantsPerAcre === undefined
              ? {}
              : { emergedPlantsPerAcre: stand.emergedPlantsPerAcre }),
            replantRecommended: stand.replantRecommended === true,
          }),
      ...(stand.infectionPressure === undefined
        ? {}
        : { infectionPressure: stand.infectionPressure }),
      ...(stand.soilLostKgHa === undefined
        ? {}
        : { soilLostKgHa: stand.soilLostKgHa }),
      ...(field.compaction === undefined
        ? {}
        : { compactionAtHarvest: field.compaction }),
      ...(field.lime?.status === undefined
        ? {}
        : { limeStatusAtHarvest: field.lime.status }),
    },
  });
  const realizedQualityLot = {
    ...baseLot,
    ...(maltingProteinPct === undefined
      ? {}
      : { proteinPct: maltingProteinPct }),
    ...(pestEconomics === undefined ? {} : { pestEconomics }),
  };
  // Wet barley enters the stored-quality ladder so a hot/wet bin can regrade
  // malting/feed lots at night; dry lots keep the canonical Night shrink only.
  const safeStorageMaxPct = grainMoistureBandsForCrop(crop.id).safeMaxPct;
  const grainStorageQuality =
    crop.id === 'barley' &&
    harvestMoisturePct !== null &&
    safeStorageMaxPct !== null &&
    harvestMoisturePct > safeStorageMaxPct
      ? {
          cropId: crop.id,
          storedYearIndex: completedClock.yearIndex,
          storedDay: completedClock.day,
          storability: Math.max(
            0.3,
            Math.round(
              (1 - (harvestMoisturePct - safeStorageMaxPct) * 0.1) * 100,
            ) / 100,
          ),
          storageLossPct: 0,
        }
      : undefined;
  const lot = withWetHoldingClockAtHarvest(
    quality.quality !== undefined
      ? { ...realizedQualityLot, storageQuality: quality.quality }
      : grainStorageQuality === undefined
        ? realizedQualityLot
        : { ...realizedQualityLot, storageQuality: grainStorageQuality },
    {
      // Every wet grain lot leaves the field with a holding clock, not just
      // storage-sensitive dry beans and pounds-denominated oilseeds. The
      // profile-aware helper stamps only when the lot is wetter than the
      // catalog safe ceiling and a positive short-term window is published,
      // so dry or profile-less lots stay clean without a crop-id special case.
      moisturePct: settledHarvestMoisturePct,
      safeStorageMoisturePct:
        handlingProfile?.safe_storage_moisture_pct?.max ?? null,
      shortTermHoldingHoursMin:
        handlingProfile?.short_term_holding_hours?.min ?? null,
    },
  );
  const isStubbleCrop = crop.flags.includes('stubble_crop');
  const harvestResidueKgHa = residueKgHaForHarvest(
    crop.id,
    harvestedYieldPerAcre,
    stand.yieldUnit,
    isStubbleCrop ? STUBBLE_RESIDUE_FRACTION : undefined,
  );
  // Straw-yielding small grains produce a balable byproduct at grain harvest;
  // the recovered portion is removed from field residue so a later bale_straw
  // work order only recovers what actually remained in the field.
  const recoveredStrawKg = crop.flags.includes('straw_yielding')
    ? Math.floor(
        (harvestResidueKgHa * field.acres * STRAW_HARVEST_RECOVERY_FRACTION) /
          2.47105,
      )
    : 0;
  const carriedResidueKgHa =
    (field.residueKgHa ?? 0) * 0.2 +
    Math.max(
      0,
      harvestResidueKgHa -
        (recoveredStrawKg > 0 ? (recoveredStrawKg * 2.47105) / field.acres : 0),
    );
  // root-crop harvest sets the plough-required flag; skipping
  // the inversion pass before the next crop costs stand health at planting.
  const setsPlowFlag =
    PLOW_REQUIRED_AFTER_CROPS.has(crop.id) &&
    stand.valuation?.kind !== 'perennial';
  const fields = [...state.fields];
  if (stand.valuation?.kind === 'perennial') {
    fields[fieldIndex] = withFieldHistory(
      {
        ...field,
        soil: creditedSoil,
        residueKgHa: carriedResidueKgHa,
        cropStand: {
          ...stand,
          stage: 'planted',
          gddAccrued: 0,
          dailyQuality: 1,
          cumulativeQuality: 1,
          biologicalYieldPerAcre: 0,
          soilNutrientUptakeKgHa: ZERO_NUTRIENT_UPTAKE,
          qualityAccumulator: null,
          qualityHistory: [],
          cutIndex: (stand.cutIndex ?? 0) + 1,
        },
      },
      crop.id,
      completedClock.yearIndex,
      harvestedYieldPerAcre,
    );
  } else {
    const { cropStand: _cropStand, ...harvestedField } = field;
    fields[fieldIndex] = withFieldHistory(
      {
        ...harvestedField,
        soil: creditedSoil,
        residueKgHa: carriedResidueKgHa,
        ...(setsPlowFlag
          ? {
              plowRequiredNext: true,
              plowRequiredSinceYearIndex: completedClock.yearIndex,
              plowRequiredSinceDay: completedClock.day,
            }
          : {}),
      },
      crop.id,
      completedClock.yearIndex,
      harvestedYieldPerAcre,
    );
  }
  let ledger = state.ledger;
  if (rockOutcome.damageCostCents > 0 && isStoneSensitiveCrop(crop.id)) {
    const damageProb = stoneDamageProbability(field.stoneLoad);
    const roll = uniform(
      seed ?? 'farmbench',
      'stones.damage',
      completedClock.day,
      rngPhaseCoordinate(
        completedClock.yearIndex,
        'harvest',
        'field',
        field.id,
      ),
      0,
    );
    if (roll < damageProb) {
      const repairCents = 8_500 * Math.max(1, field.stoneLoad ?? 1);
      ledger = postLedgerEntry(
        ledger,
        completedClock,
        `Harvester stone damage (${order.id})`,
        [
          {
            accountId: 'repairs',
            direction: 'debit',
            amountCents: repairCents,
          },
          { accountId: 'cash', direction: 'credit', amountCents: repairCents },
        ],
      );
      // A stone strike is a real machine condition loss, not just a cash bill:
      // route it through the canonical condition-write seam so resale/NAV and
      // `breakdownHazard` move with the damaged unit.
      const lossPct = Math.min(
        6,
        Math.max(1, 2 * Math.max(1, field.stoneLoad ?? 1)),
      );
      machinery = {
        ...machinery,
        machines: machinery.machines.map((machine) =>
          machine.machineId === order.machineId
            ? withRecomputedResale(machine, machine.condition - lossPct)
            : machine,
        ),
      };
    }
  }
  if (rockOutcome.damageCostCents > 0) {
    const repairCents = rockOutcome.damageCostCents;
    ledger = postLedgerEntry(
      ledger,
      completedClock,
      `Rock ingestion repair (${order.id})`,
      [
        { accountId: 'repairs', direction: 'debit', amountCents: repairCents },
        { accountId: 'cash', direction: 'credit', amountCents: repairCents },
      ],
    );
  }
  const strawLot =
    recoveredStrawKg > 0
      ? {
          id: `L-${order.id}-STRAW`,
          productId: 'straw-bedding',
          quantity: recoveredStrawKg,
          unit: 'kg',
          valueCents: recoveredStrawKg * STRAW_BEDDING_CENTS_PER_KG,
        }
      : null;
  if (strawLot !== null) {
    ledger = postLedgerEntry(
      ledger,
      completedClock,
      `Straw byproduct (${order.id})`,
      [
        {
          accountId: 'inventory',
          direction: 'debit',
          amountCents: strawLot.valueCents,
        },
        {
          accountId: 'other_income',
          direction: 'credit',
          amountCents: strawLot.valueCents,
        },
      ],
    );
  }
  const inventory =
    strawLot === null
      ? [...state.inventory, lot]
      : // Keep the graded grain lot last: existing sale/harvest callers read
        // the most recently appended grain lot by position.
        [...state.inventory, strawLot, lot];
  const finance =
    ledger === state.ledger
      ? state.finance
      : {
          ...state.finance,
          cashCents: accountBalanceCents(ledger, 'cash'),
        };
  // Insurance year-end settlement reads `bushels`. Oilseed yields are booked
  // in pounds, so publish their bushel-equivalent on the catalog test-weight
  // basis instead of zero (which would mint a full shortfall indemnity).
  const harvestLogBushels =
    stand.yieldUnit === 'bu'
      ? harvestedYieldPerAcre * field.acres
      : oilseedLbPerBu === undefined
        ? 0
        : (harvestedYieldPerAcre * field.acres) / oilseedLbPerBu;
  // Grain tank: the graded lot is the authoritative settlement, and the tank
  // tracks the onboard bushels still awaiting an `unload_grain` call. Capping
  // at capacity keeps the seam valid even if a caller forces an over-pass.
  const tankBushels = Math.max(0, Math.floor(harvestLogBushels));
  if (tankBushels > 0) {
    machinery = {
      ...machinery,
      machines: machinery.machines.map((machine) =>
        machine.machineId === order.machineId &&
        machine.grainTankCapacityBu !== undefined
          ? {
              ...machine,
              grainTankBu: Math.min(
                machine.grainTankCapacityBu,
                Math.floor((machine.grainTankBu ?? 0) + tankBushels),
              ),
            }
          : machine,
      ),
    };
  }
  const combineNotices =
    rotorLossPct > 0 || combineLoss.dockageCentsPerBu > 0
      ? [
          ...state.notices,
          {
            id: `NOTICE-COMBINE-SETTINGS-${order.id}`,
            day: completedClock.day,
            yearIndex: completedClock.yearIndex,
            phase: completedClock.phase,
            code: 'COMBINE_SETTINGS_LOSS',
            message:
              `Combine settings cost ${rotorLossPct.toFixed(1)}% rotor loss and ` +
              `${combineLoss.dockageCentsPerBu} cents/bu cracked-grain dockage`,
          },
        ]
      : state.notices;
  if (!phiViolated) {
    return {
      ...state,
      fields,
      inventory,
      ledger,
      finance,
      machinery,
      notices: combineNotices,
      harvestLog: [
        ...(state.harvestLog ?? []),
        {
          cropId: crop.id,
          yearIndex: completedClock.yearIndex,
          day: completedClock.day,
          bushels: harvestLogBushels,
          acres: field.acres,
        },
      ],
    };
  }
  return {
    ...recordViolation(
      { ...state, fields, inventory, ledger, finance, machinery },
      { kind: 'spray_label', fieldId: field.id },
    ),
    notices: combineNotices,
    harvestLog: [
      ...(state.harvestLog ?? []),
      {
        cropId: crop.id,
        yearIndex: completedClock.yearIndex,
        day: completedClock.day,
        bushels: harvestLogBushels,
        acres: field.acres,
      },
    ],
  };
}

// @lat: [[crops#Crops and soil#Crop development]]
export function applyCropWorkOrderCompletion(
  state: FarmState,
  order: WorkOrderState,
  crops: CropCatalog,
  completedClock: SimClock,
  grainHandling?: GrainHandlingCatalog,
  seed?: string,
  rockTrapEngaged?: boolean,
): FarmState {
  const effectData = order.effectData;
  if (effectData === undefined) {
    return state;
  }
  if (effectData.kind === 'forage_field') {
    return state;
  }
  if (effectData.kind === 'construct_structure') {
    return state;
  }
  if (effectData.kind === 'repair_tile') {
    return applyTileRepairCompletion(state, order, effectData, completedClock);
  }
  if (effectData.kind === 'fertilize_soil') {
    return applyFertilizerWorkOrder(state, order, effectData, completedClock);
  }
  if (effectData.kind === 'lime_soil') {
    return applyLimeWorkOrder(state, order, effectData, completedClock);
  }
  if (effectData.kind === 'spray_field') {
    return applySprayWorkOrder(state, order, effectData, completedClock, seed);
  }
  if (effectData.kind === 'irrigate_field') {
    return applyIrrigateCompletion(state, order, effectData, completedClock);
  }
  if (effectData.kind === 'winterise_irrigation') {
    return applyWinteriseCompletion(state, order, completedClock);
  }
  if (effectData.kind === 'verify_field') {
    return state;
  }
  if (effectData.kind === 'terminate_crop') {
    const tFieldIndex = state.fields.findIndex(
      (field) => field.id === order.fieldId,
    );
    const tField = state.fields[tFieldIndex];
    if (tField === undefined) return state;
    if (tField.cropStand === undefined) return state;
    const fields = [...state.fields];
    const { cropStand: _removed, ...cleared } = tField;
    fields[tFieldIndex] = cleared;
    return { ...state, fields };
  }
  const fieldIndex = state.fields.findIndex(
    (field) => field.id === order.fieldId,
  );
  const field = state.fields[fieldIndex];
  if (field === undefined) {
    throw new TypeError(
      `crop work order ${order.id} references an unknown field`,
    );
  }
  if (effectData.kind === 'haul_grain') {
    return applyHaulWorkOrder(state, order, effectData, completedClock);
  }
  if (!('cropId' in effectData) || typeof effectData.cropId !== 'string') {
    throw new TypeError(
      `crop work order ${order.id} carries no crop reference`,
    );
  }
  const crop = crops.crops.find(
    (candidate) => candidate.id === effectData.cropId,
  );
  if (crop === undefined) {
    throw new TypeError(
      `crop work order ${order.id} references unknown crop ${effectData.cropId}`,
    );
  }

  if (effectData.kind === 'plant_crop') {
    return applyPlantCompletion(
      state,
      order,
      effectData,
      field,
      fieldIndex,
      crop,
      completedClock,
      seed,
    );
  }
  if (effectData.kind !== 'harvest_crop') {
    throw new TypeError(
      `crop work order ${order.id} carries no harvest effect`,
    );
  }
  return applyHarvestCompletion(
    state,
    order,
    effectData,
    field,
    fieldIndex,
    crop,
    completedClock,
    grainHandling,
    seed,
    rockTrapEngaged,
  );
}

/** Advances an established crop by one phase using its computed thermal time. */
export function advanceFieldCrop(
  field: FarmState['fields'][number],
  input: {
    readonly day: number;
    readonly yearIndex: number;
    readonly phase: SimClock['phase'];
    readonly gdd: number;
    readonly waterQuality: number;
    readonly nutrientQuality?: number;
    readonly thermalQuality?: number;
    readonly pestQuality?: number;
    readonly physicalQuality?: number;
    readonly managementQuality?: number;
    readonly pollinationFactor?: number;
    readonly soilNutrientUptakeKgHa?: CropNutrientAmounts;
    /** Chilling hours credited once at the Night tick, derived from soil temperature. */
    readonly vernalizationHoursDelta?: number;
  },
): FarmState['fields'][number] {
  const stand = field.cropStand;
  if (stand === undefined) {
    return field;
  }
  if (
    stand.valuation?.kind === 'perennial' &&
    input.day === 365 &&
    input.phase === 'night' &&
    input.yearIndex - stand.plantingYear + 1 >= stand.valuation.standLifeYears
  ) {
    const { cropStand: _cropStand, ...expiredField } = field;
    return expiredField;
  }
  // Purpose: a flower stand's annual cut allowance renews with the crop-year
  // boundary, even when no cut is taken until later in the new year. Owner:
  // crop tick. Sync: uses the same persisted-cycle normalizer as every gate.
  const tickStand =
    stand.flowerCutting !== undefined &&
    input.day === 365 &&
    input.phase === 'night'
      ? {
          ...stand,
          flowerCutting: flowerCutCycleForYear(
            stand.flowerCutting,
            input.yearIndex + 1,
            1,
          ),
        }
      : stand;
  const advancedStand = advanceCropStandTick(tickStand, {
    day: input.day,
    yearIndex: input.yearIndex,
    phase: input.phase,
    gdd: input.gdd,
    ...(input.vernalizationHoursDelta === undefined
      ? {}
      : { vernalizationHoursDelta: input.vernalizationHoursDelta }),
    quality: {
      waterQuality: input.waterQuality,
      nutrientQuality: input.nutrientQuality ?? 1,
      thermalQuality: input.thermalQuality ?? 1,
      pestQuality: input.pestQuality ?? 1,
      physicalQuality: input.physicalQuality ?? 1,
      managementQuality: input.managementQuality ?? 1,
      ...(input.pollinationFactor === undefined
        ? {}
        : { pollinationFactor: input.pollinationFactor }),
      sensitivities: stand.sensitivities,
    },
  });
  const priorUptake = stand.soilNutrientUptakeKgHa ?? ZERO_NUTRIENT_UPTAKE;
  const uptake = input.soilNutrientUptakeKgHa ?? ZERO_NUTRIENT_UPTAKE;
  const cropStand = {
    ...advancedStand,
    soilNutrientUptakeKgHa: {
      nitrogenKgHa: priorUptake.nitrogenKgHa + uptake.nitrogenKgHa,
      phosphorusKgHa: priorUptake.phosphorusKgHa + uptake.phosphorusKgHa,
      potassiumKgHa: priorUptake.potassiumKgHa + uptake.potassiumKgHa,
    },
  };
  return { ...field, cropStand };
}
