/** Crop work-order completion, harvest settlement and establishment factors (split from crop-operations.ts). */

import sugarBeetCropCatalog from '../catalog/data/crops/sugar_beet.json' with {
  type: 'json',
};
import varietyCatalogData from '../catalog/data/varieties/varieties.json' with {
  type: 'json',
};
import type { GrainHandlingCatalog } from '../catalog/grain-handling.ts';
import type { CropCatalog } from '../catalog/schemas.ts';
import { seedPopulationForCrop } from '../catalog/seed-populations.ts';
import {
  absoluteRunDay,
  DAYS_PER_CROP_YEAR,
  janDayOfYearFromRunDay,
  runDayFromCalendarDate,
} from '../core/calendar.ts';
import { uniqueNoticeId } from '../core/ids.ts';
import {
  calibrationOverdue,
  planterSeedErrorPct,
  unevenEmergencePenaltyPct,
} from './calibration.ts';
import type { SimClock } from './clock.ts';
import { applyHarvestCompletion } from './crop-completion-harvest.ts';
import { applyHaulWorkOrder } from './crop-haul.ts';
import {
  applyTileRepairCompletion,
  plantingSeedbedFactor,
} from './crop-interventions.ts';
import { settleCropNutrientsAtHarvest } from './crop-nutrients.ts';
import {
  applyFertilizerWorkOrder,
  applyLimeWorkOrder,
  applySprayWorkOrder,
  compactionAfterPass,
  cropOrdinal,
  machinePhysicsForOrder,
  ZERO_NUTRIENT_UPTAKE,
} from './crop-operations.ts';
import { withPostingFieldId } from './crop-plan.ts';
import {
  alfalfaEstablishmentFactor,
  grainTestWeightBand,
  harvestQualityOverlay,
  soilWaterFraction,
} from './crop-quality.ts';
import { PROVISIONAL_HARVEST_COST_RATE } from './crop-valuation.ts';
import {
  unharvestedCarryoverFitnessFactor,
  withFieldHistoryOncePerCropYear,
} from './field-history.ts';
import {
  createFlowerCuttingState,
  FLOWER_HANDLING_CLASS,
  FLOWER_SALE_UNIT,
  flowerBunchesToPounds,
  isFlowerCropId,
} from './flower-contract.ts';
import { isFlowerGrade } from './flower-quality.ts';
import { penManureZoneSpread } from './grazing.ts';
import { harvestToInventory } from './harvest.ts';
import {
  consumeCustomCrewCoverage,
  customCrewCovers,
} from './harvest-logistics.ts';
import {
  calibratedFieldDrydownRate,
  estimateCalibratedHarvestMoisturePct,
  estimateHayHarvestMoisturePct,
} from './harvest-moisture.ts';
import { upsertHarvestSummary } from './harvest-summary.ts';
import {
  flowerCoolerCapacityGate,
  flowerHarvestStorageQuality,
  flowerHoldingTier,
} from './infrastructure-assets.ts';
import {
  flowerCutHoursForAcres,
  flowerCutHoursValueFactor,
  postFlowerCutLabour,
} from './labor.ts';
import { accountBalanceCents, postLedgerEntry } from './ledger.ts';
import { catalogImplementWeightKg, dayOrdinal } from './machinery.ts';
import {
  type CropNutrientAmounts,
  cropNitrogenFixationFraction,
  cropUptakeBaseline,
} from './nutrient-demand.ts';
import {
  advanceCropStandTick,
  createCropStand,
  flowerCutCycleForYear,
  flowerStandHarvestReady,
  predictedFloweringDayFor,
  STAGE_GDD_FRACTIONS,
} from './phenology.ts';
import { handHarvestLabourRequirementForCrop } from './scheduler/capacity.ts';
import { writeCarryOverFieldMarker } from './scheduler/carry-over.ts';
import type {
  WorkOrderEffectData,
  WorkOrderState,
} from './scheduler/work-orders.ts';
import { managementZoneYieldFactor, soilClassYieldMultiplier } from './soil.ts';
import { recordPrepaidAmendment } from './soil-amendments.ts';
import { gridHarvestQualityFactorFor } from './spatial/grid-tick.ts';
import { applyManureToZones } from './spatial-nutrients-spray-health.ts';
import { signedSpecialtyContractCoversCrop } from './specialty-contracts.ts';
import { productMode } from './sprayer-hygiene.ts';
import type { SeedLotState } from './state/foundation-seams.ts';
import { transplantTargetPlantsPerAcre } from './transplants.ts';
import { workerSkillFactor } from './workforce.ts';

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
    /**
     * Pressure of the settled profile's own guild (0..1) as read with its
     * degree-day share at the Night that resolved the profile. Purpose: the
     * harvest value factor must price the insect or weed pressure that
     * actually settled instead of a leaf-wetness disease number.
     */
    readonly settledPestPressure?: number;
  }
}

import type { FarmState, MachineState } from './state/types.ts';
import { isRootWeightUnit } from './storage-logistics.ts';
import {
  FINAL_PLANTING_VOID_FACTOR,
  finalPlantingCoverage,
  MULCH_BONUS_CROPS,
  plantingDateFitnessFactor,
  ROLL_WINDOW_DAYS,
  timingSlopeForCrop,
} from './timing-curves.ts';
import {
  germinationFactor,
  varietiesForCrop,
  varietyStressSensitivities,
} from './varieties.ts';
import {
  applyIrrigateCompletion,
  applyWinteriseCompletion,
} from './water-rights.ts';
import {
  type FieldWeatherProfile,
  fieldWeatherProfileForField,
  weatherForField,
  weatherForRunDay,
} from './weather.ts';
import {
  biologicalYield,
  establishmentBonusPct,
  yieldPotential,
} from './yield.ts';

/** Base harvest loss in percentage points before moisture/timing coupling. */
export const HARVEST_BASE_LOSS_PCT = 2;
/** Safe-moisture fallback when no handling profile publishes one. */
export const FALLBACK_SAFE_MOISTURE_PCT = 15;
/** Share of small-grain residue recovered as balable straw at grain harvest. */
export const STRAW_HARVEST_RECOVERY_FRACTION = 0.85;
/** Stubble-crop residue factor (kg per harvested kg), applied via the flag. */
export const STUBBLE_RESIDUE_FRACTION = 0.9;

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
export const PLOW_REQUIRED_AFTER_CROPS: ReadonlySet<string> = new Set([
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
  const contaminationFactor = 1 - seedLotContaminationShare(seedLot);
  const factor =
    germFactor *
    vigorFactor *
    purityFactor *
    storageFactor *
    ageFactor *
    farmSavedFactor *
    contaminationFactor;
  return Math.max(0.4, Math.min(1, Math.round(factor * 10_000) / 10_000));
}

/**
 * Establishment factor for the seed lot a plant order was actually booked
 * against, captured before the order draws the lot down. Purpose: the
 * settlement removes an emptied lot from inventory, so a completion-time
 * re-read loses germination/purity/age evidence for exactly the lots the agent
 * bought to size.
 */
export function seedLotFactorAtBooking(
  state: FarmState,
  seedLotId: string | undefined,
  clock: SimClock,
): number | undefined {
  if (seedLotId === undefined) return undefined;
  const lot = state.inventory.find((candidate) => candidate.id === seedLotId);
  if (lot?.seedLot === undefined) return undefined;
  return seedLotEstablishmentFactor(lot.seedLot, clock);
}

/**
 * Establishment factor reconstructed from the persisted seed settlement of one
 * planting work order. Lots without a graded seed lot stay neutral, and a
 * blended draw is weighted by the quantity taken from each lot.
 */
export function settledSeedLotEstablishmentFactor(
  state: FarmState,
  workOrderId: string,
  clock: SimClock,
): number | undefined {
  const settlement =
    state.extendedSystems?.inputMarketSeedConsumption?.settlements?.find(
      (candidate) => candidate.workOrderId === workOrderId,
    );
  if (settlement === undefined) return undefined;
  let weight = 0;
  let weighted = 0;
  for (const fragment of settlement.lots) {
    const quantity = Math.abs(fragment.quantity);
    if (quantity <= 0 || fragment.lot.seedLot === undefined) continue;
    weight += quantity;
    weighted +=
      quantity * seedLotEstablishmentFactor(fragment.lot.seedLot, clock);
  }
  if (weight <= 0) return undefined;
  return Math.round((weighted / weight) * 10_000) / 10_000;
}

/** Maximum dockage share applied to a contaminated seed lot at any exit. */
export const MAX_SEED_CONTAMINATION_DOCK_PCT = 0.5;
/** Lawful zero-value disposal charge per unit (integer cents, provisional). */
export const SEED_DISPOSAL_COST_CENTS_PER_UNIT = 25;
/** Paid remediation/cleanout/flush clearing one contaminated lot (integer cents). */
export const SEED_REMEDIATION_COST_CENTS = 15_000;

// @lat: [[machinery-labor#Machinery, labor, and stores#Fuel and logistics]]
/**
 * Contamination share 0..1 stamped on a seed lot. Purpose: one clamp read by
 * emergence and by every lot exit (sale, processing, donation, feed diversion,
 * custom slaughter/work, insurance, salvage, collateral). Owner: harvest
 * settlement; Sync: absent or `clean` means 0, values clamp to 0..1.
 */
export function seedLotContaminationShare(
  seedLot: SeedLotState | undefined,
): number {
  const stamp = seedLot?.contamination;
  if (stamp === undefined || stamp.kind === 'clean') return 0;
  if (!Number.isFinite(stamp.sharePct)) return 1;
  return Math.max(0, Math.min(1, stamp.sharePct));
}

/** Contamination kind stamped on a seed lot, or `clean` when absent. */
export function seedLotContaminationKind(
  seedLot: SeedLotState | undefined,
): string {
  return seedLot?.contamination?.kind ?? 'clean';
}

/**
 * Uniform exit gate for a contaminated seed lot: refused or max dockage on every
 * outlet, with zero-value disposal at a posted cost as the lawful alternative.
 * Cleared only by paid remediation; pure, with no state writes.
 */
export function seedLotExitGate(seedLot: SeedLotState | undefined): {
  readonly allowed: boolean;
  readonly code: 'SEED_CLEAN' | 'SEED_MAX_DOCKAGE' | 'SEED_DISPOSAL';
  readonly dockFactor: number;
  readonly disposalCostCentsPerUnit: number;
} {
  const share = seedLotContaminationShare(seedLot);
  if (share <= 0) {
    return {
      allowed: true,
      code: 'SEED_CLEAN',
      dockFactor: 1,
      disposalCostCentsPerUnit: 0,
    };
  }
  if (share >= 1) {
    return {
      allowed: false,
      code: 'SEED_DISPOSAL',
      dockFactor: 0,
      disposalCostCentsPerUnit: SEED_DISPOSAL_COST_CENTS_PER_UNIT,
    };
  }
  const dockFactor =
    Math.round(
      (1 - Math.min(MAX_SEED_CONTAMINATION_DOCK_PCT, share)) * 10_000,
    ) / 10_000;
  return {
    allowed: true,
    code: 'SEED_MAX_DOCKAGE',
    dockFactor: Math.max(0, Math.min(1, dockFactor)),
    disposalCostCentsPerUnit: SEED_DISPOSAL_COST_CENTS_PER_UNIT,
  };
}

/**
 * Latest completed planting order for a field. Work orders are appended, so a
 * plain `find` would return the oldest planting ever completed and stamp a
 * replanted stand with stale seed/variety identity.
 */
export function latestCompletedPlantOrder(
  state: FarmState,
  fieldId: string,
): WorkOrderState | undefined {
  for (let index = state.workOrders.length - 1; index >= 0; index -= 1) {
    const order = state.workOrders[index];
    if (
      order !== undefined &&
      order.fieldId === fieldId &&
      order.operation === 'plant' &&
      order.status === 'complete' &&
      order.effectData?.kind === 'plant_crop'
    ) {
      return order;
    }
  }
  return undefined;
}

export function resolvedSeedLotForHarvest(
  state: FarmState,
  fieldId: string,
): SeedLotState | undefined {
  const plantOrder = latestCompletedPlantOrder(state, fieldId);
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

/** Minimal catalog-variety row shape needed to resolve plant traits. */
export type CatalogVarietyTraitRow = CatalogVarietyRow;

export interface ResolvedVarietyTraits {
  readonly coldTolerance: number;
  readonly droughtTolerance: number;
  readonly diseaseResistance: number;
  readonly yieldPotentialFactor: number;
}

export function resolveVarietyTraits(
  varietyId: string | undefined,
  cropId: string,
  catalogVarieties?: readonly CatalogVarietyRow[],
): ResolvedVarietyTraits | undefined {
  if (varietyId === undefined) return undefined;
  const catalogCropId = cropId === 'corn_early' ? 'corn' : cropId;
  const rows =
    catalogVarieties ??
    (varietyCatalogData.varieties as readonly CatalogVarietyRow[]);
  const row = rows.find(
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

/** Surface residue (kg/ha) above which a no-till coulter earns its cutting credit. */
export const NO_TILL_COULTER_RESIDUE_KG_HA = 1000;

/** Establishment gain when a fitted no-till coulter cuts heavy surface residue. */
export const NO_TILL_COULTER_RESIDUE_BONUS_PCT = 0.06;

/**
 * Planter stand consequences shared by the whole-field and per-zone planting
 * paths: the bound implement's calibration stamp, factory precision meter and
 * no-till coulter. Both paths must read the same authority so a zoned stand
 * cannot escape the planter's calibration or option consequences.
 */
export function resolvePlanterStandEffects(input: {
  readonly state: FarmState;
  readonly order: Pick<WorkOrderState, 'machineId' | 'configuredAttachmentId'>;
  readonly effectData: { readonly seedPlateId?: string };
  readonly cropId: string;
  readonly completedClock: SimClock;
  readonly residueKgHa?: number;
}): {
  readonly calibrationSource: MachineState | undefined;
  readonly seedErrorPct: number;
  readonly emergencePenalty: number;
  readonly precisionMeterFitted: boolean;
  readonly effectivePlate: string | undefined;
  readonly noTillCoulterResidueFactor: number;
} {
  const { state, order, effectData, cropId, completedClock, residueKgHa } =
    input;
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
  const planterConfigure = calibrationSource?.configure;
  const precisionMeterFitted =
    planterConfigure !== undefined &&
    planterConfigure.seedPlateId === undefined &&
    planterConfigure.installedOptions?.includes('precision_seed_meter') ===
      true;
  const callerPlate = effectData.seedPlateId;
  const effectivePlate =
    callerPlate === undefined && precisionMeterFitted
      ? `${cropId}_precision_meter`
      : callerPlate;
  const noTillCoulterFitted =
    planterConfigure?.installedOptions?.includes('no_till_coulter') === true;
  return {
    calibrationSource,
    seedErrorPct,
    emergencePenalty: unevenEmergencePenaltyPct(seedErrorPct),
    precisionMeterFitted,
    effectivePlate,
    noTillCoulterResidueFactor:
      noTillCoulterFitted &&
      (residueKgHa ?? 0) >= NO_TILL_COULTER_RESIDUE_KG_HA
        ? 1 + NO_TILL_COULTER_RESIDUE_BONUS_PCT
        : 1,
  };
}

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

/** True when an open forward contract or a signed specialty contract covers the crop at harvest. */
export function hasOpenContractForCrop(
  state: FarmState,
  cropId: string,
): boolean {
  const forwardOpen = (state.market?.contracts ?? []).some(
    (contract) => contract.cropId === cropId && contract.status === 'open',
  );
  return forwardOpen || signedSpecialtyContractCoversCrop(state, cropId);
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

/** Sugar-beet catalog harvest-window opening (run day) for the delay clock. */
const SUGAR_BEET_HARVEST_WINDOW_OPEN_DAY: number = (() => {
  const harvest = sugarBeetCropCatalog.harvest as {
    readonly window: {
      readonly start: { readonly month: number; readonly day: number };
    };
  };
  return runDayFromCalendarDate(
    harvest.window.start.month,
    harvest.window.start.day,
  );
})();

/** Harvest delay in days since the stand reached maturity. */
export function harvestDelayDays(
  stand: NonNullable<FarmState['fields'][number]['cropStand']>,
  completedClock: SimClock,
): number {
  const maturityOrdinal = findMaturityOrdinal(stand);
  const harvestOrdinal = absoluteRunDay(
    completedClock.yearIndex,
    completedClock.day,
  );
  // Sugar beet can reach GDD maturity before the catalog harvest window opens
  // (Sep 20). The delay clock starts at the later of maturity and the window
  // opening so the first legal lift is never priced as a delay; a late
  // planting that matures after the window opens keeps its maturity clock.
  if (stand.cropId === 'sugar_beet') {
    const windowOpenOrdinal = absoluteRunDay(
      completedClock.yearIndex,
      SUGAR_BEET_HARVEST_WINDOW_OPEN_DAY,
    );
    const effectiveOrdinal =
      maturityOrdinal === null
        ? windowOpenOrdinal
        : Math.max(maturityOrdinal, windowOpenOrdinal);
    return Math.max(0, harvestOrdinal - effectiveOrdinal);
  }
  if (maturityOrdinal === null) return 0;
  return Math.max(0, harvestOrdinal - maturityOrdinal);
}

// @lat: [[crops#Crops and soil#Yield and harvest#Harvest grading and settlement]]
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

export function daysBeforeMaturityForStand(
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
export function estimateHarvestMoisture(
  stand: NonNullable<FarmState['fields'][number]['cropStand']>,
  profile: GrainHandlingCatalog['profiles'][number] | undefined,
  completedClock: SimClock,
  seed: string | undefined,
  drydownRateOverridePctPerDay?: number,
  climate?: FarmState['climate'],
  field?: { readonly id: string; readonly microclimate?: FieldWeatherProfile },
): number | null {
  const dayWeather = (input: {
    readonly yearIndex: number;
    readonly day: number;
  }) =>
    field === undefined
      ? weatherForRunDay({ seed: seed as string, climate, ...input })
      : weatherForField({
          seed: seed as string,
          climate,
          yearIndex: input.yearIndex,
          day: input.day,
          fieldId: field.id,
          profile: fieldWeatherProfileForField(field),
        });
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
      return dayWeather({
        yearIndex: completedClock.yearIndex,
        day,
      });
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
  const harvestOrdinal = absoluteRunDay(
    completedClock.yearIndex,
    completedClock.day,
  );
  if (maturityOrdinal === null || maturityOrdinal > harvestOrdinal) {
    return typicalMoisture;
  }
  const weatherDays = Array.from(
    { length: harvestOrdinal - maturityOrdinal },
    (_, index) => {
      const { yearIndex, day } = clockFromAbsoluteRunDay(
        maturityOrdinal + index + 1,
      );
      return dayWeather({ yearIndex, day });
    },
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
export function findMaturityOrdinal(
  stand: NonNullable<FarmState['fields'][number]['cropStand']>,
): number | null {
  // A repeat-cut flower stand is legally cut at flowering onset (0.5 of the
  // per-cut target), so its late-cut clock must start there, not at the grain
  // 95% maturity crossing. Grain crops keep the 0.95 crossing bit-identically.
  const fraction =
    stand.flowerCutting === undefined
      ? STAGE_GDD_FRACTIONS.mature
      : STAGE_GDD_FRACTIONS.flowering;
  let accruedGdd = 0;
  for (const record of stand.qualityHistory) {
    accruedGdd += record.growthGdd ?? 0;
    if (accruedGdd >= stand.gddTarget * fraction) {
      return absoluteRunDay(record.yearIndex, record.day);
    }
  }
  return null;
}

/**
 * Inverse of `absoluteRunDay`: splits a zero-based run-day ordinal back into
 * the one-based clock coordinate weather lookups take.
 */
export function clockFromAbsoluteRunDay(ordinal: number): {
  readonly yearIndex: number;
  readonly day: number;
} {
  if (!Number.isSafeInteger(ordinal) || ordinal < 0) {
    throw new RangeError(
      'absolute run day must be a non-negative safe integer',
    );
  }
  return {
    yearIndex: Math.floor(ordinal / DAYS_PER_CROP_YEAR),
    day: (ordinal % DAYS_PER_CROP_YEAR) + 1,
  };
}

/** Returns the midpoint between two numeric bounds. */
export function midpoint(range: {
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

/**
 * Effective per-cut thermal target for a repeat-cut crop. A catalog crop with
 * a `per_cut` GDD basis and a `months` harvest calendar publishes its thermal
 * requirement per cut; dividing by the published cut months keeps the annual
 * thermal budget inside one growing season so four mature cuts are reachable.
 */
export function perCutGddTargetForCrop(crop: {
  readonly gdd: { readonly basis: string; readonly to_maturity_c_days: number };
  readonly harvest: {
    readonly kind: string;
    readonly months?: readonly number[];
  };
}): number {
  if (
    crop.gdd.basis === 'per_cut' &&
    crop.harvest.kind === 'months' &&
    (crop.harvest.months?.length ?? 0) > 0
  ) {
    return crop.gdd.to_maturity_c_days / (crop.harvest.months?.length ?? 1);
  }
  return crop.gdd.to_maturity_c_days;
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
  // A transplant batch establishes its cell count as plants, not the full
  // seeded rate carried in `seedUnits`; derive the expected population from
  // the snapshot cells so the seed-data equality stays meaningful.
  const transplantSnapshot = effectData.transplantBatchSnapshot;
  const transplantPlantsPerAcre =
    transplantSnapshot === undefined
      ? null
      : transplantTargetPlantsPerAcre(crop.id);
  const expectedPopulationFactor =
    transplantSnapshot === undefined
      ? Math.min(1, effectData.seedUnits / (seedRate.quantity * order.acres))
      : transplantPlantsPerAcre !== null && transplantPlantsPerAcre > 0
        ? Math.min(
            1,
            transplantSnapshot.cells / (transplantPlantsPerAcre * order.acres),
          )
        : Math.min(1, effectData.seedUnits / (seedRate.quantity * order.acres));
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
  // A prior unharvested stand prices its pathogen/weed/residue carry through
  // the same persisted fitness factor as date and herbicide pressure; no
  // second yield multiplier is introduced, and a marker-free field is neutral.
  const unharvestedCarryoverFactor = unharvestedCarryoverFitnessFactor(
    field.fieldHistory,
    crop.id,
    completedClock.yearIndex,
  );
  const plantingFitness =
    plantingDateFitnessFactor(crop.id, plantingJanDay) *
    (1 - 0.15 * Math.max(0, Math.min(1, field.herbicideCarryover ?? 0))) *
    unharvestedCarryoverFactor;
  // planting after the published final date is committable
  // free will but voids insurance coverage for the field (extra fitness
  // penalty). No caller override exists: the penalty always applies.
  const lateInsuranceFactor =
    finalPlantingCoverage(crop.id, plantingJanDay) === 'void_uninsured'
      ? FINAL_PLANTING_VOID_FACTOR
      : 1;
  const varietyRecord =
    effectData.varietyTraits ??
    resolveVarietyTraits(effectData.varietyId, crop.id);
  // seed-lot identity. A lot prices germination, vigor, purity, storage and
  // age into seedQuality; ungraded bulk stays neutral. The factor is taken
  // from the booking snapshot or the persisted seed settlement because the
  // planting draw empties (and therefore removes) the lot itself.
  const seedLot =
    effectData.seedLotId === undefined
      ? undefined
      : state.inventory.find((lot) => lot.id === effectData.seedLotId)?.seedLot;
  const seedLotFactor =
    (typeof effectData.seedLotFactor === 'number'
      ? effectData.seedLotFactor
      : undefined) ??
    settledSeedLotEstablishmentFactor(state, order.id, completedClock) ??
    seedLotEstablishmentFactor(seedLot, completedClock);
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
      ? Math.max(
          0,
          Math.min(
            1,
            Math.round(orderSeedQuality * seedLotFactor * 10_000) / 10_000,
          ),
        )
      : Math.max(
          0,
          Math.min(
            1,
            Math.round(germinationBase * seedLotFactor * 10_000) / 10_000,
          ),
        );
  // An overdue planter's emergence error is priced into the persisted stand
  // (and graded lot): population thinned by seed-error share, quality by the
  // uneven-emergence penalty (calibration stamp authoritative when attached).
  // Shared with the per-zone commit path so both field shapes agree.
  const planterEffects = resolvePlanterStandEffects({
    state,
    order,
    effectData: { ...(effectData.seedPlateId === undefined ? {} : { seedPlateId: effectData.seedPlateId }) },
    cropId: crop.id,
    completedClock,
    ...(field.residueKgHa === undefined
      ? {}
      : { residueKgHa: field.residueKgHa }),
  });
  const seedErrorPct = planterEffects.seedErrorPct;
  const emergencePenalty = planterEffects.emergencePenalty;
  const transplantHealthFactor = Math.max(
    0,
    Math.min(1, (field.transplantHealthPct ?? 100) / 100),
  );
  const failedStandRisk = Math.max(
    0,
    Math.min(1, effectData.failedStandRisk ?? 0),
  );
  const planterPopulationFactor =
    effectData.populationFactor *
    (1 - seedErrorPct) *
    transplantHealthFactor *
    (effectData.frostStandFailed ? 1 - failedStandRisk : 1);
  const seedQuality = Math.max(
    0,
    Math.min(
      1,
      Math.round(baseSeedQuality * (1 - emergencePenalty) * 10_000) / 10_000,
    ),
  );
  // Planter setup + executed down-force: wrong plates cost emergence through
  // the priced setup factor; down-force rides the seedbed factor. A
  // factory-fitted precision meter supplies its own correctly scoped plate; a
  // caller-named plate still wins so a wrong plate keeps its mismatch cost.
  const precisionMeterFitted = planterEffects.precisionMeterFitted;
  const effectivePlate = planterEffects.effectivePlate;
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
    priorBonusPct: Math.max(
      field.establishmentBonusPct ?? 0,
      field.transplantBonusPct ?? 0,
    ),
  });
  // skipping the plough on flagged ground costs stand health.
  const plowPenaltyFactor = field.plowRequiredNext === true ? 0.85 : 1;
  // A crop's published final-stand fraction belongs in the realised
  // ceiling, not just the advisory population band. The work-order factor
  // still validates the seed rate; only yield pricing takes the haircut.
  const finalStandFraction = crop.planting.typical_final_stand_fraction ?? 1;
  const yieldPopulationFactor = planterPopulationFactor * finalStandFraction;
  const seedbedFactor = plantingSeedbedFactor({
    cropId: crop.id,
    acres: order.acres,
    effectData,
    seedRateUnit: seedRate.unit,
    ...(seedRate.component === undefined
      ? {}
      : { seedRateComponent: seedRate.component }),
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
  // A fitted no-till coulter earns its residue-cutting credit on high-residue
  // ground; a bare planter keeps the baseline seedbed factor and still feeds
  // its heavier weight into compaction elsewhere. Shared via
  // `resolvePlanterStandEffects` with the per-zone commit path.
  const effectiveSeedbedFactor =
    seedbedFactor * planterEffects.noTillCoulterResidueFactor;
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
      effectiveSeedbedFactor *
      setupFactor *
      (1 + establishmentBonus) *
      plowPenaltyFactor *
      (effectData.varietyYieldFactor ?? 1) *
      (crop.id === 'alfalfa'
        ? alfalfaEstablishmentFactor({
            populationFactor: planterPopulationFactor,
            soilWaterFraction: soilWaterFraction(field),
            plantingDay: janDayOfYearFromRunDay(completedClock.day),
          })
        : 1);
  // Named varieties reweight stress sensitivity: drought tolerance dulls
  // water stress, disease resistance dulls pest stress. The shared helper
  // keeps zoned and whole-field stands on identical weights. Provisional.
  const varietySensitivities = varietyStressSensitivities(
    crop.id,
    varietyRecord,
  );
  const isFlower = isFlowerCropId(crop.id);
  // Ornamental flowers repeat-cut within one annual season: they borrow the
  // catalog cutting plan for cut count and windows but keep an annual stand
  // valuation (no perennial establishment life). Alfalfa keeps its per-cut
  // perennial path; expected cuts and windows come only from `crop.cutting`.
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
    ...(effectData.varietyId === undefined
      ? {}
      : { varietyId: effectData.varietyId }),
    baseTempC: crop.gdd.base_c,
    upperTempC: crop.gdd.upper_c,
    gddTarget: clampVarietyGddTarget(
      effectData.varietyGddTarget,
      perCutGddTargetForCrop(crop),
    ),
    plantingDay: completedClock.day,
    plantingYear: completedClock.yearIndex,
    ...(crop.gdd.vernalization_included === true
      ? { vernalizationIncluded: true }
      : {}),
    ...(crop.gdd.photoperiod_response === undefined
      ? {}
      : { photoperiodResponseClass: crop.gdd.photoperiod_response }),
    populationFactor: planterPopulationFactor,
    ...(effectData.targetPopulationPerAcre !== undefined
      ? { targetPlantsPerAcre: effectData.targetPopulationPerAcre }
      : canolaTargetPlantsPerAcre === null
        ? {}
        : { targetPlantsPerAcre: Math.round(canolaTargetPlantsPerAcre) }),
    ...(effectData.planterDepthIn === undefined
      ? {}
      : { planterDepthIn: effectData.planterDepthIn }),
    ...(effectData.downForcePsi === undefined
      ? {}
      : { downForcePsi: effectData.downForcePsi }),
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
      standLifeYears: perennial ? (crop.stand_life_years ?? 6) : 1,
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
  const calibrationSource = planterEffects.calibrationSource;
  const plantMachine =
    order.machineId === null
      ? undefined
      : state.machinery.machines.find(
          (candidate) => candidate.machineId === order.machineId,
        );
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
  const { wetBase, uplift } = compactionAfterPass({
    soil: field.soil,
    compaction: field.compaction ?? 0,
    physics: {
      implementWeightKg: effectiveWeightKg,
      ...(effectData.tyrePressureKpa === undefined &&
      fallbackPhysics.tyrePressureKpa === undefined
        ? {}
        : {
            tyrePressureKpa:
              effectData.tyrePressureKpa ??
              fallbackPhysics.tyrePressureKpa ??
              0,
          }),
      ...(effectData.trafficLaneId === undefined &&
      fallbackPhysics.trafficLaneId === undefined
        ? {}
        : {
            trafficLaneId:
              effectData.trafficLaneId ?? fallbackPhysics.trafficLaneId ?? '',
          }),
    },
  });
  const compacted = Math.min(1, wetBase + uplift);
  const {
    transplantBonusPct: _spentTransplantBonus,
    transplantHealthPct: _spentTransplantHealth,
    ...fieldAfterBonus
  } = field;
  void _spentTransplantBonus;
  void _spentTransplantHealth;
  // Tender contamination without a cleanout seeds the next weed flush.
  const weedSeedbank =
    effectData.tenderCleanoutVerified === false
      ? Math.min(1, (field.weedSeedbank ?? 0.15) + 0.05)
      : (field.weedSeedbank ?? 0.15);
  fields[fieldIndex] = writeCarryOverFieldMarker(
    {
      ...fieldAfterBonus,
      cropStand,
      soilCeiling: {
        soilClass: field.soilClass,
        ceilingMult: Math.round(soilClassMultiplier * 10_000) / 10_000,
      },
      // The establishment legs are folded into this stand's yield potential;
      // the field-level bonus is consumed here so a later crop cannot claim the
      // same roll/transplant leg again.
      establishmentBonusPct: 0,
      weedSeedbank,
      ...(field.phosphorusStratification === undefined
        ? { phosphorusStratification: 0.2 }
        : {}),
      ...(compacted <= 0 ? {} : { compaction: compacted }),
    },
    crop.id,
    completedClock.yearIndex,
  );
  let completed: FarmState = { ...state, fields };
  // A treated seed lot carries a paid seed-applied biological into the stand;
  // consume that state-derived flag at planting without charging twice. The
  // current order owns the seed lot: a replant must not read an older one.
  const plantedSeedLot =
    effectData.seedLotId === undefined
      ? undefined
      : state.inventory.find((lot) => lot.id === effectData.seedLotId)?.seedLot;
  if (plantedSeedLot?.seedTreatment !== undefined) {
    completed = recordPrepaidAmendment(
      completed,
      field.id,
      'seed_treatment',
      completedClock,
    );
  }
  if (effectiveSeedbedFactor === 1) return completed;
  return {
    ...completed,
    workOrders: completed.workOrders.map((candidate) =>
      candidate.id === order.id && candidate.effectData?.kind === 'plant_crop'
        ? {
            ...candidate,
            effectData: {
              ...candidate.effectData,
              seedbedFactorApplied: effectiveSeedbedFactor,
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
    if (productMode(spray.productId) !== 'fungicide') return false;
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
    .filter((spray) => productMode(spray.productId) === 'fungicide')
    .map((spray) => spray.completedOrdinal)
    .filter(Number.isFinite)
    .sort((a, b) => a - b);
  const anyFungicide = fungicideDays.length > 0;
  if (
    input.floweringOrdinal === undefined ||
    Math.max(0, Math.min(1, input.blightPressure)) < 0.3
  ) {
    return {
      sprayedProtectant: anyFungicide,
      sprayDayOrdinal: null,
      pressureWindowStartDay: null,
      pressureWindowEndDay: null,
    };
  }
  const pressureWindowStartDay = input.floweringOrdinal - 10;
  const pressureWindowEndDay = input.floweringOrdinal + 14;
  const inWindowSprayDays = fungicideDays.filter(
    (day) => day >= pressureWindowStartDay && day <= pressureWindowEndDay,
  );
  const sprayDayOrdinal = inWindowSprayDays.at(-1) ?? null;
  return {
    sprayedProtectant: sprayDayOrdinal !== null,
    sprayDayOrdinal,
    pressureWindowStartDay,
    pressureWindowEndDay,
  };
}

// @lat: [[crops#Crops and soil#Yield and harvest#Harvest summaries]]
/**
 * Four-day pre-cut rain fraction on an open-bloom flower stand (1.0 = 30 mm).
 * Purpose: one rain-damage authority for the whole-field and zoned flower cut
 * paths so a rained-on cut cannot silently grade as rain-free. Owner: harvest
 * settlement. Sync: the same weather read the alfalfa hay path uses.
 */
export function flowerPreCutRainDamagePct(
  state: FarmState,
  field: FarmState['fields'][number],
  clock: { readonly yearIndex: number; readonly day: number },
): number {
  const seed = state.runConfig?.weatherSeed ?? 'farmbench';
  const profile = fieldWeatherProfileForField(field);
  let totalMm = 0;
  for (let index = 0; index < 4; index += 1) {
    const day = ((((clock.day - index - 1) % 365) + 365) % 365) + 1;
    totalMm += weatherForField({
      seed,
      climate: state.climate,
      yearIndex: clock.yearIndex,
      day,
      fieldId: field.id,
      profile,
    }).precipMm;
  }
  return Math.min(1, totalMm / 30);
}

// @lat: [[crops#Crops and soil#Yield and harvest#Harvest summaries]]
/**
 * Settles one repeat-cut ornamental harvest: bunch inventory, so grain moisture,
 * test weight, futures and combine logic never touch it. Readiness, grade and cut
 * windows come from persisted stand state and the quality overlay.
 */
export function applyFlowerHarvestCompletion(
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
  const cutsThisYear = cutting.cutsThisYear + 1;
  const finalCut = cutsThisYear >= cutting.expectedCutsPerYear;
  const gridFactor = gridHarvestQualityFactorFor(state, field.id, order.zoneId);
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
    rainDamagePct: flowerPreCutRainDamagePct(state, field, completedClock),
    daysBeforeMaturity: 0,
  });
  const storageQuality = quality.quality;
  // A no-cooler grower is a supported tier: harvest settles at ambient rather
  // than queuing forever for a structure the minimum-input strategy avoids.
  const holdingTier = flowerHoldingTier(state);
  // The cut crew/PPE gate runs before any settlement: a refused posting must
  // not mint the bunch lot, advance the cut counter or post a cash labour
  // fallback. The posting key is field-scoped so two fields cutting the same
  // crop-year-cut book separately.
  const biologicalYieldPerAcre =
    biologicalYield(stand.yieldPotentialPerAcre, stand.cumulativeQuality) *
    Math.max(0, Math.min(1, stand.hailYieldFactor ?? 1));
  const harvestedYieldPerAcre = Math.max(
    0,
    biologicalYieldPerAcre * quality.quantityFactor,
  );
  const grownBunches = harvestedYieldPerAcre * field.acres;
  // A serviceable cooler with less room than this cut needs cannot hold all
  // the bunches, and the excess would decay at the 24 C ambient tier. Hold up
  // to the cooler's remaining capacity and report the overflow; a completely
  // full cooler refuses the cut outright (no lot minted, no counter advanced)
  // until it drains with sell_direct or a second cooler is built. A no-cooler
  // grower uses the supported ambient tier and is not capacity-capped by a
  // structure it lacks.
  let bunches = grownBunches;
  const overflowNotices: {
    readonly id: string;
    readonly day: number;
    readonly yearIndex: number;
    readonly phase: SimClock['phase'];
    readonly code: string;
    readonly message: string;
    readonly enablingTool: string;
  }[] = [];
  if (holdingTier.mode === 'cooler') {
    const capacityGate = flowerCoolerCapacityGate(state, Math.ceil(bunches));
    if (!capacityGate.ok) {
      const remaining = Math.max(
        0,
        Math.floor(capacityGate.data.remainingBunches ?? 0),
      );
      if (remaining <= 0) {
        return {
          ...state,
          notices: [
            ...state.notices,
            {
              id: uniqueNoticeId(
                `NOTICE-${capacityGate.code}-${order.id}-${completedClock.yearIndex}-${completedClock.day}`,
                state.notices,
              ),
              day: completedClock.day,
              yearIndex: completedClock.yearIndex,
              phase: completedClock.phase,
              code: capacityGate.code,
              message: `Harvest ${order.id} on ${field.id} was refused: ${capacityGate.data.reason}`,
              enablingTool: capacityGate.data.enablingTool,
            },
          ],
        };
      }
      bunches = Math.min(grownBunches, remaining);
      const overflow = Math.max(0, Math.round(grownBunches - bunches));
      overflowNotices.push({
        id: uniqueNoticeId(
          `NOTICE-${capacityGate.code}-${order.id}-${completedClock.yearIndex}-${completedClock.day}`,
          state.notices,
        ),
        day: completedClock.day,
        yearIndex: completedClock.yearIndex,
        phase: completedClock.phase,
        code: capacityGate.code,
        message: `Harvest ${order.id} on ${field.id} held ${Math.round(bunches)} of ${Math.round(grownBunches)} bunches; ${overflow} bunch(es) exceeded cooler capacity and were left uncut`,
        enablingTool: capacityGate.data.enablingTool,
      });
    }
  }
  // A booked `manage_harvest` crew has already paid for this hand cut: the
  // crew fee is the single cost, so the per-cut labour settlement is skipped
  // instead of double-charging the same harvest (HL-05). The booking's priced
  // acres are consumed by this cut (HL-04).
  const cutRequirement = handHarvestLabourRequirementForCrop(
    crop.id,
    field.acres,
  );
  // `completeWorkOrder` releases the live operator binding into
  // `lastOperatorId` before settlement runs. Reading that pre-release operator
  // keeps the per-cut wage posting bound to the hand who actually cut instead
  // of silently settling as an unstaffed owner run (FC-F1).
  const settledOperatorId = order.operatorId ?? order.lastOperatorId ?? null;
  const crewCoveredCut =
    cutRequirement !== null &&
    customCrewCovers(
      state,
      crop.id,
      completedClock.day,
      cutRequirement.crewSize,
      field.acres,
      completedClock.yearIndex,
    );
  const cutLabour = crewCoveredCut
    ? { state, posting: undefined, code: undefined, reason: undefined }
    : postFlowerCutLabour(state, {
        cropId: crop.id,
        yearIndex: completedClock.yearIndex,
        cut: cutsThisYear,
        acres: field.acres,
        workerId: settledOperatorId ?? 'W-owner',
        scope: field.id,
        bunches,
      });
  // Completion releases the order's bindings, so the operator id falls back
  // to the pre-release `lastOperatorId`. Every flower cut must settle through
  // one per-cut `flowerCutLabour` posting; a refused posting blocks the cut
  // instead of letting a crew-completed harvest settle with zero cut hours.
  if (!crewCoveredCut && cutLabour.posting === undefined) {
    const code = cutLabour.code ?? 'PREREQUISITE';
    const reason = cutLabour.reason ?? 'flower cut labour is unavailable';
    return {
      ...state,
      notices: [
        ...state.notices,
        {
          id: uniqueNoticeId(
            `NOTICE-${code}-${order.id}-${completedClock.yearIndex}-${completedClock.day}`,
            state.notices,
          ),
          day: completedClock.day,
          yearIndex: completedClock.yearIndex,
          phase: completedClock.phase,
          code,
          message: `Harvest ${order.id} on ${field.id} was refused: ${reason}`,
          ...(cutLabour.enablingTool === undefined
            ? {}
            : { enablingTool: cutLabour.enablingTool }),
        },
      ],
    };
  }
  const heldStorageQuality =
    storageQuality === undefined
      ? undefined
      : flowerHarvestStorageQuality(storageQuality, holdingTier);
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
  const bookedHours =
    cutLabour.posting?.hours ?? flowerCutHoursForAcres(crop.id, field.acres);
  const bookedHoursFactor = flowerCutHoursValueFactor(bookedHours);
  // Skill, performance, specialty, fatigue and onboarding all reach the cut
  // value through the same worker factor the non-flower harvest uses, so a
  // trained cutter grades a visibly better bunch lot than a fresh hire.
  const operatorSkillFactor = workerSkillFactor(
    state,
    settledOperatorId,
    'harvest',
    crop.id,
  );
  // @lat: [[crops#Crops and soil#Crop development]]
  const valueCentsPerUnit = Math.max(
    0,
    Math.round(
      crop.base_price.amount_cents *
        quality.valueFactor *
        bookedHoursFactor *
        operatorSkillFactor,
    ),
  );
  // A cut larger than one cooler cannot be held whole, so a cooler harvest
  // mints cooler-sized lots. An ambient/no-cooler lot is not capacity-capped
  // by a structure it does not own, so it settles as one lot.
  const coolerChunkBunches =
    holdingTier.mode === 'cooler'
      ? Math.max(1, holdingTier.capacityBunches)
      : Math.max(1, bunches);
  const coolerChunks: readonly number[] =
    holdingTier.mode === 'cooler' && bunches > coolerChunkBunches + 1e-9
      ? Array.from(
          { length: Math.ceil(bunches / coolerChunkBunches) },
          (_, index) => {
            const chunks = Math.ceil(bunches / coolerChunkBunches);
            return index === chunks - 1
              ? bunches - coolerChunkBunches * (chunks - 1)
              : coolerChunkBunches;
          },
        )
      : [bunches];
  const harvestLots = coolerChunks
    .map((chunkBunches, index) =>
      harvestToInventory({
        id:
          coolerChunks.length === 1
            ? `FL-${order.id}`
            : `FL-${order.id}-${index + 1}`,
        cropId: crop.id,
        fieldId: field.id,
        handlingClass: FLOWER_HANDLING_CLASS,
        basePriceCentsPerUnit: crop.base_price.amount_cents,
        harvestedQuantity: chunkBunches,
        unit: FLOWER_SALE_UNIT,
        moisturePct: null,
        testWeight: null,
        grade: quality.grade,
        valueCentsPerUnit,
        ...(heldStorageQuality === undefined
          ? {}
          : { storageQuality: heldStorageQuality }),
        harvestReport: {
          yieldPotentialPerAcre: stand.yieldPotentialPerAcre,
          biologicalYieldPerAcre,
          harvestedYieldPerAcre,
          cumulativeDailyQuality: stand.cumulativeQuality,
          qualityHistory: stand.qualityHistory,
        },
      }),
    )
    // The cut index travels with the lot so the enterprise budget can report
    // per-cut revenue/cost rows; zoned cuts stamp the same field.
    .map((lot) => ({ ...lot, cutNumber: cutsThisYear }));
  const baseLot = harvestLots[0];
  if (baseLot === undefined) {
    throw new TypeError(
      `flower harvest work order ${order.id} minted no bunch lot`,
    );
  }
  const fields = [...state.fields];
  if (finalCut) {
    const {
      cropStand: _removed,
      proteinInputs: _proteinInputs,
      ...cleared
    } = field;
    fields[fieldIndex] = withFieldHistoryOncePerCropYear(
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
        // A non-final cut starts a new bloom cycle; the consecutive hot-day
        // counter from the previous cycle must not carry across.
        floweringHotDays: 0,
        // The cycle start moves to this cut day so the next-bloom projection
        // is measured from regrowth, not the original planting day.
        predictedFloweringDay: predictedFloweringDayFor({
          plantingDay: completedClock.day,
          gddTarget: stand.gddTarget,
          floweringGddFraction: STAGE_GDD_FRACTIONS.flowering,
        }),
        flowerCutting: {
          ...cutting,
          cutsThisYear,
          cycleStartDay: completedClock.day,
        },
      },
    };
  }
  const labourRequirement = handHarvestLabourRequirementForCrop(
    crop.id,
    field.acres,
  );
  const cutLabourCents =
    labourRequirement === null || crewCoveredCut
      ? 0
      : Math.max(
          1,
          Math.round(
            (labourRequirement.costCentsPerAcre * field.acres) /
              Math.max(0.5, bookedHoursFactor),
          ),
        );
  // Flower cuts are harvest completions too: the same bounded field/crop-year
  // summary stores the bunch lot and the cut labour actually charged, so a
  // repeat cut aggregates instead of appending a second row.
  const summaryBasis = state.harvestSummaries ?? [];
  const harvestSummaries = upsertHarvestSummary(summaryBasis, {
    fieldId: field.id,
    cropId: crop.id,
    yearIndex: completedClock.yearIndex,
    day: completedClock.day,
    orderId: order.id,
    acres: field.acres,
    bushels: 0,
    quantity: baseLot.quantity,
    unit: baseLot.unit,
    moisturePct: baseLot.moisturePct ?? null,
    grade: baseLot.grade ?? null,
    revenueCents: harvestLots.reduce((total, lot) => total + lot.valueCents, 0),
    costCents:
      cutLabourCents +
      Math.round(
        baseLot.quantity * (stand.valuation?.harvestCostCentsPerUnit ?? 0),
      ),
    ...(stand.crustLossPct === undefined
      ? {}
      : {
          crustingLossShare: Math.min(1, Math.max(0, stand.crustLossPct / 100)),
        }),
  });
  const summaryPatch =
    harvestSummaries === summaryBasis ? {} : { harvestSummaries };
  const workerPosted = cutLabour.posting !== undefined;
  const ledger = workerPosted
    ? cutLabour.state.ledger
    : cutLabourCents > 0
      ? withPostingFieldId(
          postLedgerEntry(
            state.ledger,
            completedClock,
            `Flower cut labour (${order.id}) ${crop.id}`,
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
          ),
          state.ledger.postings.length,
          order.fieldId,
        )
      : state.ledger;
  // The labour settlement is the whole post-cut state when a worker posted:
  // it carries the updated workers, the daily-hours seam and the flower labour
  // record. Spreading `state` instead would drop the seam and let a second cut
  // bypass the operator's daily shift cap.
  const cutSettledState = workerPosted ? cutLabour.state : state;
  const cutCrewState =
    crewCoveredCut && cutRequirement !== null
      ? consumeCustomCrewCoverage(
          cutSettledState,
          crop.id,
          completedClock.day,
          cutRequirement.crewSize,
          field.acres,
          completedClock.yearIndex,
        )
      : cutSettledState;
  return {
    ...cutCrewState,
    ...(overflowNotices.length === 0
      ? {}
      : { notices: [...cutCrewState.notices, ...overflowNotices] }),
    fields,
    ledger,
    ...(!workerPosted && cutLabourCents > 0
      ? {
          finance: {
            ...state.finance,
            cashCents: accountBalanceCents(ledger, 'cash'),
          },
        }
      : {}),
    ...summaryPatch,
    inventory: [...state.inventory, ...harvestLots],
    harvestLog: [
      ...(state.harvestLog ?? []),
      {
        cropId: crop.id,
        fieldId: field.id,
        yearIndex: completedClock.yearIndex,
        day: completedClock.day,
        bushels: 0,
        acres: field.acres,
      },
    ],
  };
}

// @lat: [[machinery-labor#Machinery, labor, and stores#Equipment cross-cutting behavior]]
/**
 * Field-level compaction debit for a plant pass that settled through the
 * per-zone D/E commit path (`applyZoneDECommit` never writes compaction).
 * Called once when the order completes so the resolved implement physics
 * (configured weight / catalog fallback / last bound machine) still smears
 * the wet field at field level.
 */
export function applyZonedPlantCompaction(
  state: FarmState,
  order: WorkOrderState,
): FarmState {
  const fieldIndex = state.fields.findIndex(
    (field) => field.id === order.fieldId,
  );
  const field = state.fields[fieldIndex];
  if (field === undefined) return state;
  const physics = machinePhysicsForOrder(state, order);
  const { wetBase, uplift } = compactionAfterPass({
    soil: field.soil,
    compaction: field.compaction ?? 0,
    physics,
  });
  const compacted = Math.min(1, wetBase + uplift);
  if (compacted <= 0) return state;
  const fields = [...state.fields];
  fields[fieldIndex] = { ...field, compaction: compacted };
  return { ...state, fields };
}

function applyManureWorkOrder(
  state: FarmState,
  order: WorkOrderState,
  effectData: Extract<
    NonNullable<WorkOrderEffectData>,
    { readonly kind: 'manure_soil' }
  >,
  completedClock: SimClock,
): FarmState {
  const fieldIndex = state.fields.findIndex(
    (candidate) => candidate.id === order.fieldId,
  );
  const field = state.fields[fieldIndex];
  if (field === undefined) return state;
  const plan = penManureZoneSpread({
    speciesId: effectData.speciesId,
    head: effectData.head,
    housing: effectData.housing,
    storageDays: effectData.storageDays,
    fieldId: field.id,
    workOrderId: order.id,
    targetZoneIds: [field.id],
    targetAcres:
      order.acres > 0 ? Math.min(order.acres, field.acres) : field.acres,
    fieldAcres: field.acres,
    applicationMethod: effectData.applicationMethod,
    yearIndex: completedClock.yearIndex,
    day: completedClock.day,
    ...(effectData.groundFrozen === undefined
      ? {}
      : { groundFrozen: effectData.groundFrozen }),
    ...(effectData.groundSaturated === undefined
      ? {}
      : { groundSaturated: effectData.groundSaturated }),
    ...(effectData.snowCoverCm === undefined
      ? {}
      : { snowCoverCm: effectData.snowCoverCm }),
    ...(effectData.distanceToWaterM === undefined
      ? {}
      : { distanceToWaterM: effectData.distanceToWaterM }),
    ...(effectData.distanceToWellM === undefined
      ? {}
      : { distanceToWellM: effectData.distanceToWellM }),
    ...(effectData.distanceToHouseM === undefined
      ? {}
      : { distanceToHouseM: effectData.distanceToHouseM }),
    ...(effectData.hoursToIncorporation === undefined
      ? {}
      : { hoursToIncorporation: effectData.hoursToIncorporation }),
    ...(effectData.workedFraction === undefined
      ? {}
      : { workedFraction: effectData.workedFraction }),
  });
  const applied = applyManureToZones(
    [{ id: field.id, acres: field.acres, soil: field.soil }],
    plan.spreadInput,
  );
  const soil = applied.zones[0]?.soil ?? field.soil;
  const fields = [...state.fields];
  fields[fieldIndex] = { ...field, soil };
  return { ...state, fields };
}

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
  if (effectData.kind === 'construct_infrastructure') {
    return state;
  }
  if (effectData.kind === 'repair_tile') {
    return applyTileRepairCompletion(state, order, effectData, completedClock);
  }
  if (effectData.kind === 'manure_soil') {
    return applyManureWorkOrder(state, order, effectData, completedClock);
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
    const {
      cropStand: _removed,
      proteinInputs: _proteinInputs,
      ...cleared
    } = tField;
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
    /** Nitrogen fixed by this tick's uptake (not drawn from the soil pool). */
    readonly fixedNitrogenKgHa?: number;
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
    const {
      cropStand: _cropStand,
      proteinInputs: _proteinInputs,
      ...expiredField
    } = field;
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
  const fixedNitrogenKgHa =
    (stand.fixedNitrogenKgHa ?? 0) + (input.fixedNitrogenKgHa ?? 0);
  const cropStand = {
    ...advancedStand,
    soilNutrientUptakeKgHa: {
      nitrogenKgHa: priorUptake.nitrogenKgHa + uptake.nitrogenKgHa,
      phosphorusKgHa: priorUptake.phosphorusKgHa + uptake.phosphorusKgHa,
      potassiumKgHa: priorUptake.potassiumKgHa + uptake.potassiumKgHa,
    },
    ...(fixedNitrogenKgHa > 0 ? { fixedNitrogenKgHa } : {}),
  };
  // Year-boundary backfill: a marked stand still in the ground at the last
  // night keeps a no-yield row for the closing year, which becomes the
  // unharvested carry-over marker read by the next year's planting fitness.
  const boundaryField =
    input.day === 365 && input.phase === 'night'
      ? writeCarryOverFieldMarker(field, stand.cropId, input.yearIndex)
      : field;
  return { ...boundaryField, cropStand };
}
