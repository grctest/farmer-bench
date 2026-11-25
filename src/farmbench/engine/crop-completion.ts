/** Crop work-order completion, harvest settlement and establishment factors (split from crop-operations.ts). */
import varietyCatalogData from '../catalog/data/varieties/varieties.json' with {
  type: 'json',
};
import type { GrainHandlingCatalog } from '../catalog/grain-handling.ts';
import type { CropCatalog } from '../catalog/schemas.ts';
import { janDayOfYearFromRunDay } from '../core/calendar.ts';
import { rngPhaseCoordinate, uniform } from '../core/rng.ts';
import { CROP_PROTECTION_LABELS } from './application-constraints.ts';
import { canonicalPollinationFactor } from './agronomy-field-weather.ts';
import {
  activePollinationContractColonyIds,
  effectiveHives,
} from './bees.ts';
import { soybeanShatterBushelsPerAcre } from './calibrated-weather.ts';
import { clockAtTick, type SimClock } from './clock.ts';
import { recordViolation } from './compliance.ts';
import { applyHaulWorkOrder } from './crop-haul.ts';
import { plantingSeedbedFactor } from './crop-interventions.ts';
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
  ZERO_NUTRIENT_UPTAKE,
} from './crop-operations.ts';
import {
  alfalfaEstablishmentFactor,
  beeHazardYieldFactor,
  forageMaturityFeedFactor,
  fusariumTimingAdjustment,
  grainTestWeightBand,
  harvestQualityOverlay,
  maltingBarleyQuality,
  potatoBlightTimingAdjustment,
  soilWaterFraction,
} from './crop-quality.ts';
import { PROVISIONAL_HARVEST_COST_RATE } from './crop-valuation.ts';
import { dynamicWaterFilledPoreSpace } from './crop-zones.ts';
import { withFieldHistory } from './field-history.ts';
import {
  applyHarvestDowntime,
  combineLossFromSettings,
  effectHeaderMismatch,
  harvestGrade,
  harvestToInventory,
  rockIngestionOutcome,
} from './harvest.ts';
import {
  calibratedFieldDrydownRate,
  estimateCalibratedHarvestMoisturePct,
  moistureCoupledHarvestLossPct,
} from './harvest-moisture.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import type { CropNutrientAmounts } from './nutrient-demand.ts';
import { PEST_PROFILES } from './pests.ts';
import {
  advanceCropStandTick,
  createCropStand,
  sensitivitiesForCrop,
} from './phenology.ts';
import type {
  WorkOrderEffectData,
  WorkOrderState,
} from './scheduler/work-orders.ts';
import {
  compactionUplift,
  limeStaleStatus,
  managementZoneYieldFactor,
  STONE_SENSITIVE_CROPS,
  soilClassYieldMultiplier,
  stoneBruiseDockagePct,
  stoneDamageProbability,
  withOrganicMatter,
} from './soil.ts';
import { soilGradingQualityFactor } from './soil-grading.ts';
import { gridQualityFactorFor } from './spatial/grid-tick.ts';
import type { SeedLotState } from './state/foundation-seams.ts';
import type { FarmState } from './state/types.ts';
import {
  CONTRACT_FALLBACK_FACTOR,
  calibratedPlantingCropForCrop,
  calibratedPlantingYieldFactor,
  contractSettlementMode,
  FINAL_PLANTING_VOID_FACTOR,
  finalPlantingCoverage,
  MULCH_BONUS_CROPS,
  plantingDateYieldFactor,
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
  yieldPotential,
} from './yield.ts';

/** Base harvest loss in percentage points before moisture/timing coupling. */
const HARVEST_BASE_LOSS_PCT = 2;
/** Safe-moisture fallback when no handling profile publishes one. */
const FALLBACK_SAFE_MOISTURE_PCT = 15;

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
  const row = (
    varietyCatalogData.varieties as readonly CatalogVarietyRow[]
  ).find(
    (candidate) => candidate.id === varietyId && candidate.crop_id === cropId,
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
function hasOpenContractForCrop(state: FarmState, cropId: string): boolean {
  return (state.market?.contracts ?? []).some(
    (contract) => contract.cropId === cropId && contract.status === 'open',
  );
}

/** Estimates surface residue (kg/ha) left by a harvest. Provisional factors. */
export function residueKgHaForHarvest(
  cropId: string,
  harvestedYieldPerAcre: number,
  yieldUnit: string,
): number {
  const factor = RESIDUE_FACTOR_BY_CROP[cropId] ?? 0.6;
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

/** Estimates crop moisture at harvest from crop and weather conditions. */
function estimateHarvestMoisture(
  stand: NonNullable<FarmState['fields'][number]['cropStand']>,
  profile: GrainHandlingCatalog['profiles'][number] | undefined,
  completedClock: SimClock,
  seed: string | undefined,
  drydownRateOverridePctPerDay?: number,
): number | null {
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
  const seedRate = crop.planting.seed_rates[0];
  const isCoverCrop = crop.yield_ceiling === null && crop.base_price === null;
  if (seedRate === undefined || (crop.yield_ceiling === null && !isCoverCrop)) {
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
  const seedQuality =
    orderSeedQuality !== undefined && Number.isFinite(orderSeedQuality)
      ? Math.max(0, Math.min(1, orderSeedQuality))
      : Math.max(
          0,
          Math.min(
            1,
            Math.round(germinationBase * seedLotFactor * 10_000) / 10_000,
          ),
        );
  // planter setup + executed down-force. Wrong plates cost
  // emergence through the priced setup factor; down-force rides the
  // seedbed factor (poor soil-fit + wrong setting loses the stand there).
  const setupFactor =
    plateMeterEstablishmentFactor(
      crop.id,
      effectData.seedPlateId,
      effectData.meterSetting,
    ) * (effectData.tenderCleanoutVerified === false ? 0.97 : 1);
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
  const establishmentBonus = establishmentBonusPct({
    mulchBeforeTill,
    rollInWindow: false,
    priorBonusPct: field.transplantBonusPct ?? 0,
  });
  // skipping the plough on flagged ground costs stand health.
  const plowPenaltyFactor = field.plowRequiredNext === true ? 0.85 : 1;
  const annualYieldPotentialPerAcre = isCoverCrop
    ? 0
    : yieldPotential({
        catalogMaxYield: crop.yield_ceiling?.quantity ?? 0,
        soilClassMultiplier,
        plantingFitness: plantingFitness * lateInsuranceFactor,
        seedQuality,
        populationFactor: effectData.populationFactor,
      }) *
      managementZoneYieldFactor(field.managementZones) *
      plantingSeedbedFactor({
        cropId: crop.id,
        acres: order.acres,
        effectData,
        saturation: field.soil.saturation,
      }) *
      setupFactor *
      (1 + establishmentBonus) *
      plowPenaltyFactor *
      (effectData.varietyYieldFactor ?? 1) *
      (crop.id === 'alfalfa'
        ? alfalfaEstablishmentFactor({
            populationFactor: effectData.populationFactor,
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
  const perennial = crop.gdd.basis === 'per_cut';
  const expectedCutsPerYear =
    perennial && crop.harvest.kind === 'months'
      ? crop.harvest.months.length
      : 1;
  const yieldPotentialPerAcre =
    annualYieldPotentialPerAcre / expectedCutsPerYear;
  const referencePriceCentsPerUnit = crop.base_price?.amount_cents ?? 0;
  const soilCredit = crop.soil_service_credit_cents_ac ?? 0;
  const cropStand = createCropStand({
    cropId: crop.id,
    baseTempC: crop.gdd.base_c,
    upperTempC: crop.gdd.upper_c,
    gddTarget: effectData.varietyGddTarget ?? crop.gdd.to_maturity_c_days,
    plantingDay: completedClock.day,
    plantingYear: completedClock.yearIndex,
    ...(crop.gdd.vernalization_included === true
      ? { vernalizationIncluded: true }
      : {}),
    populationFactor: effectData.populationFactor,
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
  void soilCredit;
  const fields = [...state.fields];
  // lane-aware compaction. Effect physics win; machine
  // configure is the fallback; saturated uplift folds into compaction.
  const fallbackPhysics = machinePhysicsForOrder(state, order);
  const uplift = compactionUplift({
    ...(effectData.implementWeightKg === undefined &&
    fallbackPhysics.implementWeightKg === undefined
      ? {}
      : {
          implementWeightKg:
            effectData.implementWeightKg ??
            fallbackPhysics.implementWeightKg ??
            0,
        }),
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
  return { ...state, fields };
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
  const daysDelayed = harvestDelayDays(stand, completedClock);
  // Wet/delay handling loss stays generic; dry shatter is disabled here and
  // priced through the single calibrated curve below to avoid double-counting.
  const harvestLossPct =
    harvestMoisturePct === null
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
    harvestMoisturePct === null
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
  });
  // stones are priced. Root crops lifted from stony ground
  // suffer bruise dockage; the picker pass (not the roller) prevents it.
  const stoneLoad = STONE_SENSITIVE_CROPS.has(crop.id)
    ? field.stoneLoad
    : undefined;
  const stoneDockage =
    stoneLoad === undefined ? 0 : stoneBruiseDockagePct(stoneLoad);
  const latestSoilTest = field.soilTests?.at(-1)?.availableAt;
  const gradingFactor = soilGradingQualityFactor({
    soilClass: undefined,
    compaction: field.compaction ?? 0,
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
  const contractCovered =
    contractSettlementMode(crop.id, hasOpenContractForCrop(state, crop.id)) ===
    'contract';
  const contractFactor = contractCovered ? 1 : CONTRACT_FALLBACK_FACTOR;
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
  const combineLoss = combineLossFromSettings(
    effectData,
    crop.base_price.amount_cents,
  );
  const combineQuantityFactor = 1 - combineLoss.rotorLossPct / 100;
  const harvestMachine = state.machinery.machines.find(
    (machine) => machine.machineId === order.machineId,
  );
  const rockOutcome = rockIngestionOutcome({
    trapEngaged:
      effectData.rockTrapEngaged ??
      rockTrapEngaged ??
      harvestMachine?.rockTrap?.engaged ??
      false,
    rockPresent: (field.stoneLoad ?? 0) > 0,
  });
  const machinery = {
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
      sprayedAtHead = hasFungicide;
      diseasePressure = Math.max(0, Math.min(1, 1 - stand.cumulativeQuality));
      const timing = fusariumTimingAdjustment({
        cropId: crop.id,
        sprayedAtHead,
        diseasePressure,
      });
      diseaseFactor = timing.valueFactor;
      diseaseGrade = timing.grade;
    } else if (crop.id === 'potato') {
      sprayedProtectant = hasFungicide;
      diseasePressure = blightPressure;
      const timing = potatoBlightTimingAdjustment({
        sprayedProtectant,
        blightPressure,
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
      const profile = Object.values(PEST_PROFILES).find(
        (candidate) =>
          candidate.kind === 'disease' &&
          candidate.cropIds?.includes(crop.id) === true,
      );
      diseaseFactor = diseaseSeverityYieldFactor(
        diseasePressure,
        profile?.maxYieldLossPct,
      );
      diseaseGrade = diseaseFactor < 0.92 ? 'US No. 2' : null;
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
    effectiveHives: effectiveHives(state.apiary, harvestForagingIds),
    acres: field.acres,
    tMinC: harvestWeather.tMinC,
    tMaxC: harvestWeather.tMaxC,
    windMs: harvestWeather.windMs,
    precipMm: harvestWeather.precipMm,
  });
  const settledValueFactor =
    quality.valueFactor *
    gradingFactor *
    contractFactor *
    maltingFactor *
    diseaseFactor *
    forageFactor *
    frostFactor *
    harvestPollination *
    workerSkillFactor(state, order.operatorId);
  const crackedDowngrade = combineLoss.crackedGrainPct > 0.08 ? 'sample' : null;
  // One realized test-weight measurement drives both the grade bands and the
  // value stored on the lot, so the graded price can be traced back to it.
  const testWeightBand = grainTestWeightBand(crop.id, stand.cumulativeQuality);
  const baseLot = harvestToInventory({
    id: `L-${order.id}`,
    cropId: crop.id,
    harvestedQuantity:
      harvestedYieldPerAcre *
      field.acres *
      quality.quantityFactor *
      (1 - stoneDockage) *
      combineQuantityFactor,
    headerMismatch: effectHeaderMismatch(effectData),
    combineLossApplied: true,
    unit: stand.yieldUnit,
    moisturePct: harvestMoisturePct,
    // The realized per-crop test weight is stored on the lot and used for the
    // grade bands; readGrainLotQuality exposes it to downstream tools.
    testWeight: testWeightBand.testWeightLbPerBu,
    grade: phiViolated
      ? 'sample'
      : (crackedDowngrade ??
        maltingGrade ??
        diseaseGrade ??
        quality.grade ??
        (harvestMoisturePct === null
          ? null
          : harvestGrade(
              harvestMoisturePct,
              testWeightBand.testWeightLbPerBu,
              15.5,
              testWeightBand.minTestWeightLbPerBu,
            ))),
    valueCentsPerUnit: Math.round(
      crop.base_price.amount_cents * settledValueFactor,
    ),
    harvestReport: {
      yieldPotentialPerAcre: stand.yieldPotentialPerAcre,
      biologicalYieldPerAcre,
      harvestedYieldPerAcre: harvestedYieldPerAcre * combineQuantityFactor,
      cumulativeDailyQuality: stand.cumulativeQuality,
      qualityHistory: stand.qualityHistory,
      ...(combineLoss.rotorLossPct > 0
        ? { rotorLossPct: combineLoss.rotorLossPct }
        : {}),
      ...(combineLoss.crackedGrainPct > 0
        ? { crackedGrainPct: combineLoss.crackedGrainPct }
        : {}),
      ...(crop.id === 'alfalfa' ? { forageFeedFactor: forageFactor } : {}),
      ...(maltingProteinPct === undefined
        ? {}
        : { proteinPct: maltingProteinPct }),
      ...(phiViolated ? { phiViolated: true } : {}),
      ...(crop.id === 'barley'
        ? { germinationPct: harvestGerminationPct }
        : {}),
      ...(crop.id === 'winter_wheat' || crop.id === 'barley'
        ? { sprayedAtHead, diseasePressure }
        : {}),
      ...(crop.id === 'potato' ? { sprayedProtectant, diseasePressure } : {}),
      ...(beeHazardLoss ? { beeHazardLoss: true } : {}),
      ...(rockOutcome.downtimeDays > 0
        ? { rockIngestionDowntimeDays: rockOutcome.downtimeDays }
        : {}),
      ...(shatterLossPct > 0
        ? { shatterLossPct: Math.round(shatterLossPct * 100) / 100 }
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
  };
  const lot =
    quality.quality === undefined
      ? realizedQualityLot
      : { ...realizedQualityLot, storageQuality: quality.quality };
  const harvestResidueKgHa = residueKgHaForHarvest(
    crop.id,
    harvestedYieldPerAcre,
    stand.yieldUnit,
  );
  const carriedResidueKgHa =
    (field.residueKgHa ?? 0) * 0.2 + harvestResidueKgHa;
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
        soil: nutrientSettlement.soil,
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
  if (rockOutcome.damageCostCents > 0 && STONE_SENSITIVE_CROPS.has(crop.id)) {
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
  const inventory = [...state.inventory, lot];
  const finance =
    ledger === state.ledger
      ? state.finance
      : {
          ...state.finance,
          cashCents: accountBalanceCents(ledger, 'cash'),
        };
  if (!phiViolated) {
    return {
      ...state,
      fields,
      inventory,
      ledger,
      finance,
      machinery,
      harvestLog: [
        ...(state.harvestLog ?? []),
        {
          cropId: crop.id,
          yearIndex: completedClock.yearIndex,
          day: completedClock.day,
          bushels:
            stand.yieldUnit === 'bu' ? harvestedYieldPerAcre * field.acres : 0,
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
    harvestLog: [
      ...(state.harvestLog ?? []),
      {
        cropId: crop.id,
        yearIndex: completedClock.yearIndex,
        day: completedClock.day,
        bushels:
          stand.yieldUnit === 'bu' ? harvestedYieldPerAcre * field.acres : 0,
        acres: field.acres,
      },
    ],
  };
}

/**
 * Shared refuge verification for the scheduler's planting gate. A declared
 * refuge is only compliant when the corresponding acres were actually planted,
 * so an order-time attestation alone never earns the trait premium.
 */
export function refugePlantedAcresCheck(input: {
  readonly declaredRefugeAcres: number;
  readonly plantedRefugeAcres: number;
  readonly totalPlantedAcres: number;
  readonly requiredPct?: number;
}): { readonly ok: boolean; readonly code: string; readonly enablingTool: string } {
  const requiredPct = input.requiredPct ?? 20;
  if (
    !Number.isFinite(input.declaredRefugeAcres) ||
    !Number.isFinite(input.plantedRefugeAcres) ||
    !Number.isFinite(input.totalPlantedAcres) ||
    input.totalPlantedAcres <= 0
  ) {
    return { ok: false, code: 'REFUGE_INVALID', enablingTool: 'order_input' };
  }
  const plantedPct = (Math.max(0, input.plantedRefugeAcres) / input.totalPlantedAcres) * 100;
  const meetsDeclared =
    input.plantedRefugeAcres + 1e-9 >= input.declaredRefugeAcres;
  return meetsDeclared && plantedPct + 1e-9 >= requiredPct
    ? { ok: true, code: 'OK', enablingTool: 'plant_field' }
    : { ok: false, code: 'REFUGE_SHORTFALL', enablingTool: 'order_input' };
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
  const advancedStand = advanceCropStandTick(stand, {
    day: input.day,
    yearIndex: input.yearIndex,
    phase: input.phase,
    gdd: input.gdd,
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
