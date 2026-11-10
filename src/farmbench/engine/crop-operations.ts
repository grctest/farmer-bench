/** Applies crop lifecycle and fertilizer work-order effects. */
import type { GrainHandlingCatalog } from '../catalog/grain-handling.ts';
import type { CropCatalog } from '../catalog/schemas.ts';
import { CROP_PROTECTION_LABELS } from './application-constraints.ts';
import { clockAtTick, type SimClock } from './clock.ts';
import { recordViolation } from './compliance.ts';
import { settleCropNutrientsAtHarvest } from './crop-nutrients.ts';
import {
  alfalfaEstablishmentFactor,
  harvestQualityOverlay,
  soilWaterFraction,
} from './crop-quality.ts';
import { PROVISIONAL_HARVEST_COST_RATE } from './crop-valuation.ts';
import {
  fertilizerNutrientApplication,
  isNitrogenFertilizerProductId,
} from './fertilizer.ts';
import { withFieldHistory } from './field-history.ts';
import { harvestGrade, harvestToInventory } from './harvest.ts';
import {
  estimateFieldHarvestMoisturePct,
  moistureCoupledHarvestLossPct,
} from './harvest-moisture.ts';
import { accountBalanceCents, post } from './ledger.ts';
import type { CropNutrientAmounts } from './nutrient-demand.ts';
import { advanceCropStandTick, createCropStand } from './phenology.ts';
import type { WorkOrderState } from './scheduler/work-orders.ts';
import {
  applyLime,
  applyNutrients,
  updatePhosphorusStratification,
  withOrganicMatter,
} from './soil.ts';
import type { FarmState } from './state/types.ts';
import {
  plantingDateYieldFactor,
  timingSlopeForCrop,
} from './timing-curves.ts';
import { germinationFactor, varietiesForCrop } from './varieties.ts';
import { applyIrrigateCompletion } from './water-rights.ts';
import { dailyWeather } from './weather.ts';
import { biologicalYield, harvestedYield, yieldPotential } from './yield.ts';

const ZERO_NUTRIENT_UPTAKE: CropNutrientAmounts = {
  nitrogenKgHa: 0,
  phosphorusKgHa: 0,
  potassiumKgHa: 0,
};
/** Base harvest loss in percentage points before moisture/timing coupling. */
const HARVEST_BASE_LOSS_PCT = 2;
/** Moisture below which dry shatter loss accrues. */
const DRY_SHATTER_MOISTURE_PCT = 12;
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
/** Provisional straw-bedding price (cents/kg); mirrors products/bedding.json. */
const STRAW_BEDDING_CENTS_PER_KG = 12;

/** Minimum field residue (kg/ha) required to run the baler. Provisional. */
export const MIN_BALE_RESIDUE_KG_HA = 300;

/** Bushel weights (lb/bu) for residue mass conversion (24 §1.3). */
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
  const weatherDays = [];
  for (
    let ordinal = maturityOrdinal + 1;
    ordinal <= harvestOrdinal;
    ordinal += 1
  ) {
    const day = ((ordinal - 1) % 365) + 1;
    weatherDays.push(dailyWeather(seed, day));
  }
  return estimateFieldHarvestMoisturePct({
    maturityMoisturePct: midpoint(profile.maturity_moisture_pct),
    drydownRatePctPerDay: midpoint(profile.field_drydown_rate_pct_per_day),
    rewetPctPerMm: profile.field_rewet_pct_per_mm,
    baseTemperatureC: stand.baseTempC,
    weatherDays,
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

/** Applies fertilizer, consumes its inventory, and recognizes its expense. */
function applyFertilizerWorkOrder(
  state: FarmState,
  order: WorkOrderState,
  effectData: Extract<
    NonNullable<WorkOrderState['effectData']>,
    { readonly kind: 'fertilize_soil' }
  >,
  completedClock: SimClock,
): FarmState {
  if (
    order.operation !== 'fertilize' ||
    !Number.isFinite(effectData.rateLbPerAcre) ||
    effectData.rateLbPerAcre <= 0 ||
    order.acres <= 0
  ) {
    throw new TypeError(`fertilizer work order ${order.id} is invalid`);
  }
  const fieldIndex = state.fields.findIndex(
    (field) => field.id === order.fieldId,
  );
  const field = state.fields[fieldIndex];
  if (field === undefined || order.acres > field.acres) {
    throw new TypeError(
      `fertilizer work order ${order.id} references an invalid field area`,
    );
  }
  const quantityLb = effectData.rateLbPerAcre * order.acres;
  const consumed = consumeFertilizerInventory(
    state,
    effectData.productId,
    quantityLb,
    order.id,
  );
  const soil = applyNutrients(
    field.soil,
    fertilizerNutrientApplication(
      effectData.productId,
      effectData.rateLbPerAcre,
      order.acres / field.acres,
    ),
  );
  // Synthetic nitrogen acidifies: heavy N programs drift pH down over the
  // years until lime is needed. Provisional rate; floor at 4.5.
  const acidified =
    isNitrogenFertilizerProductId(effectData.productId) && soil.ph > 4.5
      ? {
          ...soil,
          ph: Math.max(4.5, soil.ph - effectData.rateLbPerAcre * 0.0002),
        }
      : soil;
  const ledger =
    consumed.valueCents === 0
      ? state.ledger
      : post(
          state.ledger,
          completedClock,
          `Apply ${effectData.productId} (${order.id})`,
          [
            {
              accountId: 'fertilizer',
              direction: 'debit',
              amountCents: consumed.valueCents,
            },
            {
              accountId: 'inventory',
              direction: 'credit',
              amountCents: consumed.valueCents,
            },
          ],
        );
  const fields = [...state.fields];
  fields[fieldIndex] = {
    ...field,
    soil: acidified,
    ...(effectData.productId === 'fertilizer-p2o5'
      ? {
          phosphorusStratification: updatePhosphorusStratification({
            current: field.phosphorusStratification ?? 0.2,
            surfaceApplied: true,
            tillage: false,
          }),
        }
      : {}),
  };
  return { ...state, fields, inventory: consumed.inventory, ledger };
}

/** Applies lime, consumes its inventory, and recognizes its expense. */
function applyLimeWorkOrder(
  state: FarmState,
  order: WorkOrderState,
  effectData: Extract<
    NonNullable<WorkOrderState['effectData']>,
    { readonly kind: 'lime_soil' }
  >,
  completedClock: SimClock,
): FarmState {
  const fieldIndex = state.fields.findIndex(
    (field) => field.id === order.fieldId,
  );
  const field = state.fields[fieldIndex];
  if (field === undefined || order.acres > field.acres) {
    throw new TypeError(
      `lime work order ${order.id} references an invalid field area`,
    );
  }
  const tons = effectData.tonsPerAcre * order.acres;
  let remaining = tons;
  let valueTaken = 0;
  const inventory: FarmState['inventory'] = [];
  for (const lot of state.inventory) {
    if (
      lot.productId !== 'lime' ||
      lot.unit !== 't' ||
      lot.quantity <= 1e-9 ||
      remaining <= 1e-9
    ) {
      inventory.push(lot);
      continue;
    }
    const take = Math.min(lot.quantity, remaining);
    remaining -= take;
    valueTaken +=
      lot.quantity <= take + 1e-9
        ? lot.valueCents
        : Math.round((lot.valueCents * take) / lot.quantity);
    if (lot.quantity - take > 1e-9) {
      inventory.push({
        ...lot,
        quantity: lot.quantity - take,
        valueCents:
          lot.valueCents -
          (lot.quantity <= take + 1e-9
            ? lot.valueCents
            : Math.round((lot.valueCents * take) / lot.quantity)),
      });
    }
  }
  if (remaining > 1e-7) {
    throw new TypeError(
      `lime work order ${order.id} exceeded reserved inventory by ${remaining} t`,
    );
  }
  const soil = applyLime(field.soil, effectData.tonsPerAcre);
  const ledger =
    valueTaken === 0
      ? state.ledger
      : post(state.ledger, completedClock, `Apply lime (${order.id})`, [
          {
            accountId: 'fertilizer',
            direction: 'debit',
            amountCents: valueTaken,
          },
          {
            accountId: 'inventory',
            direction: 'credit',
            amountCents: valueTaken,
          },
        ]);
  const fields = [...state.fields];
  fields[fieldIndex] = { ...field, soil };
  return { ...state, fields, inventory, ledger };
}

/** Consumes available fertilizer lots in order, preserving remaining book value. */
function consumeFertilizerInventory(
  state: FarmState,
  productId: string,
  requiredQuantityLb: number,
  orderId: string,
): { readonly inventory: FarmState['inventory']; readonly valueCents: number } {
  let remainingQuantityLb = requiredQuantityLb;
  let consumedValueCents = 0;
  const inventory: FarmState['inventory'][number][] = [];
  for (const lot of state.inventory) {
    if (
      lot.productId !== productId ||
      lot.unit !== 'lb' ||
      lot.quantity <= 1e-9 ||
      remainingQuantityLb <= 1e-9
    ) {
      inventory.push(lot);
      continue;
    }

    const consumesEntireLot = remainingQuantityLb >= lot.quantity - 1e-9;
    const quantityTaken = consumesEntireLot
      ? lot.quantity
      : Math.min(lot.quantity, remainingQuantityLb);
    const valueTaken = consumesEntireLot
      ? lot.valueCents
      : Math.round((lot.valueCents * quantityTaken) / lot.quantity);
    remainingQuantityLb = Math.max(0, remainingQuantityLb - quantityTaken);
    consumedValueCents += valueTaken;
    const quantityRemaining = lot.quantity - quantityTaken;
    if (quantityRemaining > 1e-9) {
      inventory.push({
        ...lot,
        quantity: quantityRemaining,
        valueCents: lot.valueCents - valueTaken,
      });
    }
  }

  if (remainingQuantityLb > 1e-7) {
    throw new TypeError(
      `fertilizer work order ${orderId} exceeded reserved inventory by ${remainingQuantityLb} lb`,
    );
  }
  return { inventory, valueCents: consumedValueCents };
}

/** Consumes spray inventory when a spray order completes; efficacy is read from completed orders by agronomy. */
function applySprayWorkOrder(
  state: FarmState,
  order: WorkOrderState,
  effectData: Extract<
    NonNullable<WorkOrderState['effectData']>,
    { readonly kind: 'spray_field' }
  >,
  completedClock: SimClock,
): FarmState {
  const fieldIndex = state.fields.findIndex((f) => f.id === order.fieldId);
  if (fieldIndex < 0) return state;
  const quantityL = effectData.rateLPerAcre * order.acres;
  let remaining = quantityL;
  let valueTaken = 0;
  const inventory: FarmState['inventory'] = [];
  for (const lot of state.inventory) {
    if (
      lot.productId !== effectData.productId ||
      lot.unit !== 'L' ||
      remaining <= 1e-9
    ) {
      inventory.push(lot);
      continue;
    }
    const take = Math.min(lot.quantity, remaining);
    remaining -= take;
    valueTaken +=
      lot.quantity <= 1e-9
        ? 0
        : lot.quantity <= take + 1e-9
          ? lot.valueCents
          : Math.round((lot.valueCents * take) / lot.quantity);
    if (lot.quantity - take > 1e-9) {
      inventory.push({
        ...lot,
        quantity: lot.quantity - take,
        valueCents:
          lot.valueCents -
          (lot.quantity <= take + 1e-9
            ? lot.valueCents
            : Math.round((lot.valueCents * take) / lot.quantity)),
      });
    }
  }
  const ledger =
    valueTaken === 0
      ? state.ledger
      : post(
          state.ledger,
          completedClock,
          `Spray ${effectData.productId} (${order.id})`,
          [
            {
              accountId: 'crop_protection',
              direction: 'debit',
              amountCents: valueTaken,
            },
            {
              accountId: 'inventory',
              direction: 'credit',
              amountCents: valueTaken,
            },
          ],
        );
  return {
    ...state,
    inventory,
    ledger,
    fields: state.fields.map((field, index) => {
      if (index !== fieldIndex) return field;
      // Over-rate phytotoxicity: beyond 1.5x the label rate, tissue burns
      // proportionally to the excess (cap 0.5). Free will, priced.
      const label = CROP_PROTECTION_LABELS[effectData.productId];
      const overRate =
        label === undefined
          ? 1
          : effectData.rateLPerAcre / label.maxRateLPerAcre;
      const priorRates = field.sprayRateByProduct ?? {};
      const plantBackDays = label?.plantBackDays ?? 0;
      const plantBackTarget =
        completedClock.day + plantBackDays > 365
          ? {
              day: completedClock.day + plantBackDays - 365,
              year: completedClock.yearIndex + 1,
            }
          : {
              day: completedClock.day + plantBackDays,
              year: completedClock.yearIndex,
            };
      return {
        ...field,
        sprayApplications: (field.sprayApplications ?? 0) + 1,
        sprayRateByProduct: {
          ...priorRates,
          [effectData.productId]:
            (priorRates[effectData.productId] ?? 0) + effectData.rateLPerAcre,
        },
        ...(plantBackDays > 0
          ? {
              plantBackUntilDay: Math.max(
                plantBackTarget.day,
                field.plantBackUntilDay ?? 0,
              ),
              plantBackUntilYear: Math.max(
                plantBackTarget.year,
                field.plantBackUntilYear ?? 0,
              ),
              plantBackAppliedDay: completedClock.day,
              plantBackAppliedYear: completedClock.yearIndex,
              plantBackRequiredDays: Math.max(
                plantBackDays,
                field.plantBackRequiredDays ?? 0,
              ),
            }
          : {}),
        ...(label === undefined
          ? {}
          : {
              herbicideCarryover: Math.min(
                1,
                (field.herbicideCarryover ?? 0) +
                  (effectData.rateLPerAcre / label.maxRateLPerAcre) * 0.25,
              ),
            }),
        ...(overRate <= 1.5
          ? {}
          : {
              sprayDamage: Math.min(
                0.5,
                Math.max(0, field.sprayDamage ?? 0) + (overRate - 1.5) * 0.4,
              ),
            }),
      };
    }),
  };
}

/** Applies crop-specific consequences when a planting or harvest order completes. */
export function applyCropWorkOrderCompletion(
  state: FarmState,
  order: WorkOrderState,
  crops: CropCatalog,
  completedClock: SimClock,
  grainHandling?: GrainHandlingCatalog,
  seed?: string,
): FarmState {
  const effectData = order.effectData;
  if (effectData === undefined) {
    return state;
  }
  if (effectData.kind === 'fertilize_soil') {
    return applyFertilizerWorkOrder(state, order, effectData, completedClock);
  }
  if (effectData.kind === 'lime_soil') {
    return applyLimeWorkOrder(state, order, effectData, completedClock);
  }
  if (effectData.kind === 'spray_field') {
    return applySprayWorkOrder(state, order, effectData, completedClock);
  }
  if (effectData.kind === 'irrigate_field') {
    return applyIrrigateCompletion(state, order, effectData, completedClock);
  }
  if (effectData.kind === 'terminate_crop') {
    const tFieldIndex = state.fields.findIndex((f) => f.id === order.fieldId);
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
    if (
      order.operation !== 'plant' ||
      field.cropStand !== undefined ||
      order.acres !== field.acres
    ) {
      throw new TypeError(`planting work order ${order.id} cannot be applied`);
    }
    const seedRate = crop.planting.seed_rates[0];
    const isCoverCrop = crop.yield_ceiling === null && crop.base_price === null;
    if (
      seedRate === undefined ||
      (crop.yield_ceiling === null && !isCoverCrop)
    ) {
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
    // Soil-class yield scaling stays neutral pending calibration (M9-09);
    // timing and germination below are wired to slope tables.
    const soilClassMultiplier = 1;
    const timing = timingSlopeForCrop(crop.id);
    // Herbicide carryover from a recent label application can injure the
    // follow-on crop even when the calendar plant-back has passed.
    const plantingFitness =
      (timing === null
        ? 1
        : plantingDateYieldFactor(timing.crop, completedClock.day)) *
      (1 - 0.15 * Math.max(0, Math.min(1, field.herbicideCarryover ?? 0)));
    const varietyRecord =
      effectData.varietyId === undefined
        ? undefined
        : varietiesForCrop(crop.id).find(
            (candidate) => candidate.id === effectData.varietyId,
          );
    const seedQuality =
      timing === null
        ? 1
        : germinationFactor(
            field.soil.temperatureC,
            timing.slope.minSoilTempC - (varietyRecord?.coldTolerance ?? 0) * 4,
            1,
          );
    const annualYieldPotentialPerAcre = isCoverCrop
      ? 0
      : yieldPotential({
          catalogMaxYield: crop.yield_ceiling?.quantity ?? 0,
          soilClassMultiplier,
          plantingFitness,
          seedQuality,
          populationFactor: effectData.populationFactor,
        }) *
        (effectData.varietyYieldFactor ?? 1) *
        (crop.id === 'alfalfa'
          ? alfalfaEstablishmentFactor({
              populationFactor: effectData.populationFactor,
              soilWaterFraction: soilWaterFraction(field),
              plantingDay: completedClock.day,
            })
          : 1);
    // Named varieties reweight stress sensitivity: drought tolerance dulls
    // water stress, disease resistance dulls pest stress. Provisional.
    const waterWeight = 1 - 0.3 * (varietyRecord?.droughtTolerance ?? 0);
    const pestWeight = 1 - 0.3 * (varietyRecord?.diseaseResistance ?? 0);
    const weightTotal = waterWeight + pestWeight + 4;
    const varietySensitivities =
      varietyRecord === undefined
        ? undefined
        : ([
            waterWeight / weightTotal,
            1 / weightTotal,
            1 / weightTotal,
            pestWeight / weightTotal,
            1 / weightTotal,
            1 / weightTotal,
          ] as const);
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
    // Working saturated ground compacts it (provisional +0.15, cap 1).
    const compacted =
      field.soil.saturation > 0.85
        ? Math.min(1, (field.compaction ?? 0) + 0.15)
        : field.compaction;
    fields[fieldIndex] = {
      ...field,
      cropStand,
      ...(field.weedSeedbank === undefined ? { weedSeedbank: 0.15 } : {}),
      ...(field.phosphorusStratification === undefined
        ? { phosphorusStratification: 0.2 }
        : {}),
      ...(compacted === undefined || compacted <= 0
        ? {}
        : { compaction: compacted }),
    };
    return { ...state, fields };
  }

  if (
    order.operation !== 'harvest' ||
    order.acres !== field.acres ||
    field.cropStand?.cropId !== crop.id
  ) {
    throw new TypeError(`harvest work order ${order.id} cannot be applied`);
  }
  const stand = field.cropStand;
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
  if (stand.stage !== 'mature') {
    throw new TypeError(
      `harvest work order ${order.id} completed before maturity`,
    );
  }
  if (crop.base_price === null || crop.base_price.unit !== stand.yieldUnit) {
    throw new TypeError(`crop ${crop.id} has no compatible reference price`);
  }

  const biologicalYieldPerAcre =
    stand.biologicalYieldPerAcre ??
    biologicalYield(stand.yieldPotentialPerAcre, stand.cumulativeQuality);
  const handlingProfile = grainHandling?.profiles.find(
    (profile) =>
      profile.crop_id === crop.id ||
      (crop.id === 'corn_early' && profile.crop_id === 'corn'),
  );
  const harvestMoisturePct = estimateHarvestMoisture(
    stand,
    handlingProfile,
    completedClock,
    seed,
  );
  const daysDelayed = harvestDelayDays(stand, completedClock);
  const harvestLossPct =
    harvestMoisturePct === null
      ? 0
      : moistureCoupledHarvestLossPct({
          moisturePct: harvestMoisturePct,
          safeMoisturePct:
            handlingProfile?.safe_storage_moisture_pct?.max ??
            FALLBACK_SAFE_MOISTURE_PCT,
          dryShatterMoisturePct: DRY_SHATTER_MOISTURE_PCT,
          daysDelayed,
          baseLossPct: HARVEST_BASE_LOSS_PCT,
        });
  const harvestedYieldPerAcre = harvestedYield(
    biologicalYieldPerAcre,
    1 - harvestLossPct / 100,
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
  const baseLot = harvestToInventory({
    id: `L-${order.id}`,
    cropId: crop.id,
    harvestedQuantity:
      harvestedYieldPerAcre * field.acres * quality.quantityFactor,
    unit: stand.yieldUnit,
    moisturePct: harvestMoisturePct,
    // Provisional test weight from stand quality; drives grade-linked payout.
    // Calibrated per-crop test-weight curves are open (M5-20).
    grade: phiViolated
      ? 'sample'
      : (quality.grade ??
        (harvestMoisturePct === null
          ? null
          : harvestGrade(
              harvestMoisturePct,
              54 + 6 * Math.max(0, Math.min(1, stand.cumulativeQuality)),
            ))),
    valueCentsPerUnit: Math.round(
      crop.base_price.amount_cents * quality.valueFactor,
    ),
    harvestReport: {
      yieldPotentialPerAcre: stand.yieldPotentialPerAcre,
      biologicalYieldPerAcre,
      harvestedYieldPerAcre,
      cumulativeDailyQuality: stand.cumulativeQuality,
      qualityHistory: stand.qualityHistory,
    },
  });
  const lot =
    quality.quality === undefined
      ? baseLot
      : { ...baseLot, storageQuality: quality.quality };
  const harvestResidueKgHa = residueKgHaForHarvest(
    crop.id,
    harvestedYieldPerAcre,
    stand.yieldUnit,
  );
  const carriedResidueKgHa =
    (field.residueKgHa ?? 0) * 0.2 + harvestResidueKgHa;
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
      },
      crop.id,
      completedClock.yearIndex,
      harvestedYieldPerAcre,
    );
  }
  const inventory = [...state.inventory, lot];
  if (!phiViolated) {
    return {
      ...state,
      fields,
      inventory,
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
      { ...state, fields, inventory },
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

/** Provisional elevator handling fee (cents/bu) for hauled grain. */
const ELEVATOR_HANDLING_CENTS_PER_BU = 3;

/**
 * Applies non-crop work-order consequences when tillage, residue, weed, or
 * hauling orders complete. Previously these operations burned fuel and wear
 * with zero field effect; they now move residue mass, clear failed stands,
 * and relocate grain to elevator storage.
 */
export function applyFieldOperationCompletion(
  state: FarmState,
  order: WorkOrderState,
  completedClock: SimClock,
): FarmState {
  const effectData = order.effectData;
  if (effectData?.kind === 'haul_grain') {
    return applyHaulWorkOrder(state, order, effectData, completedClock);
  }
  if (
    order.operation !== 'till' &&
    order.operation !== 'mulch' &&
    order.operation !== 'roll' &&
    order.operation !== 'weed' &&
    order.operation !== 'bale_straw'
  ) {
    return state;
  }
  const fieldIndex = state.fields.findIndex(
    (field) => field.id === order.fieldId,
  );
  const field = state.fields[fieldIndex];
  if (field === undefined) return state;
  const fields = [...state.fields];

  if (order.operation === 'weed') {
    // Mechanical control is read back by the agronomy pest model from the
    // completed-order history; it also draws down the weed seedbank.
    fields[fieldIndex] = {
      ...field,
      weedSeedbank: Math.max(0, (field.weedSeedbank ?? 0.15) * 0.65),
    };
    return { ...state, fields };
  }
  if (order.operation === 'till') {
    if (field.cropStand?.stage === 'failed') {
      const { cropStand: _removed, ...cleared } = field;
      fields[fieldIndex] = {
        ...cleared,
        residueKgHa: (field.residueKgHa ?? 0) * 0.3,
        // Roots and residue work in: small organic-matter bump, compaction relief.
        soil: withOrganicMatter(field.soil, (field.residueKgHa ?? 0) * 0.00002),
        compaction: (field.compaction ?? 0) * 0.7,
        weedSeedbank: (field.weedSeedbank ?? 0.15) * 0.9,
        phosphorusStratification: (field.phosphorusStratification ?? 0.2) * 0.7,
      };
      return { ...state, fields };
    }
    const compacted =
      field.soil.saturation > 0.85
        ? Math.min(1, (field.compaction ?? 0) + 0.15)
        : (field.compaction ?? 0);
    fields[fieldIndex] = {
      ...field,
      residueKgHa: (field.residueKgHa ?? 0) * 0.5,
      soil: withOrganicMatter(field.soil, (field.residueKgHa ?? 0) * 0.00002),
      weedSeedbank: (field.weedSeedbank ?? 0.15) * 0.9,
      phosphorusStratification: (field.phosphorusStratification ?? 0.2) * 0.7,
      ...(compacted > 0 ? { compaction: compacted } : {}),
    };
    return { ...state, fields };
  }
  if (order.operation === 'mulch') {
    fields[fieldIndex] = {
      ...field,
      residueKgHa: (field.residueKgHa ?? 0) * 0.6,
    };
    return { ...state, fields };
  }
  if (order.operation === 'roll') {
    fields[fieldIndex] = {
      ...field,
      residueKgHa: (field.residueKgHa ?? 0) * 0.9,
    };
    return { ...state, fields };
  }
  // bale_straw: convert field residue into straw-bedding inventory.
  const residueKgHa = field.residueKgHa ?? 0;
  if (residueKgHa < MIN_BALE_RESIDUE_KG_HA) return state;
  const baledKg = Math.floor(residueKgHa * field.acres * 2.47105 * 0.85);
  if (baledKg <= 0) return state;
  const valueCents = baledKg * STRAW_BEDDING_CENTS_PER_KG;
  const ledger = post(
    state.ledger,
    completedClock,
    `Bale straw (${order.id})`,
    [
      {
        accountId: 'inventory',
        direction: 'debit',
        amountCents: valueCents,
      },
      {
        accountId: 'other_income',
        direction: 'credit',
        amountCents: valueCents,
      },
    ],
  );
  fields[fieldIndex] = { ...field, residueKgHa: 0 };
  return {
    ...state,
    fields,
    ledger,
    inventory: [
      ...state.inventory,
      {
        id: `L-${order.id}-STRAW`,
        productId: 'straw-bedding',
        quantity: baledKg,
        unit: 'kg',
        valueCents,
      },
    ],
  };
}

/** Moves a grain lot into elevator storage, posting the handling fee. */
function applyHaulWorkOrder(
  state: FarmState,
  order: WorkOrderState,
  effectData: Extract<
    NonNullable<WorkOrderState['effectData']>,
    { readonly kind: 'haul_grain' }
  >,
  completedClock: SimClock,
): FarmState {
  const lotIndex = state.inventory.findIndex(
    (lot) => lot.id === effectData.lotId,
  );
  const lot = state.inventory[lotIndex];
  if (lot === undefined || lot.quantity < effectData.bushels - 1e-9) {
    throw new TypeError(
      `haul work order ${order.id} references unavailable grain`,
    );
  }
  const feeCents = Math.round(
    effectData.bushels * ELEVATOR_HANDLING_CENTS_PER_BU,
  );
  const ledger = post(
    state.ledger,
    completedClock,
    `Haul grain (${order.id})`,
    [
      { accountId: 'storage', direction: 'debit', amountCents: feeCents },
      { accountId: 'cash', direction: 'credit', amountCents: feeCents },
    ],
  );
  const takeRatio =
    lot.quantity <= 1e-9 ? 0 : effectData.bushels / lot.quantity;
  const takeValue = Math.round(lot.valueCents * takeRatio);
  const inventory = state.inventory.map((candidate, index) =>
    index === lotIndex
      ? {
          ...candidate,
          quantity: candidate.quantity - effectData.bushels,
          valueCents: candidate.valueCents - takeValue,
        }
      : candidate,
  );
  return {
    ...state,
    ledger,
    finance: {
      ...state.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
    inventory: [
      ...inventory.filter((candidate) => candidate.quantity > 1e-9),
      {
        id: `L-${order.id}-ELEV`,
        productId: lot.productId,
        quantity: effectData.bushels,
        unit: lot.unit,
        valueCents: takeValue,
        storageStructureId: 'elevator',
        ...(lot.moisturePct === undefined
          ? {}
          : { moisturePct: lot.moisturePct }),
        ...(lot.testWeight === undefined ? {} : { testWeight: lot.testWeight }),
        ...(lot.grade === undefined ? {} : { grade: lot.grade }),
      },
    ],
  };
}
