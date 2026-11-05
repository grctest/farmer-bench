import type { CropCatalog } from '../catalog/schemas.ts';
import type { SimClock } from './clock.ts';
import { PROVISIONAL_HARVEST_COST_RATE } from './crop-valuation.ts';
import { harvestToInventory } from './harvest.ts';
import { advanceCropStandTick, createCropStand } from './phenology.ts';
import type { WorkOrderState } from './scheduler/work-orders.ts';
import type { FarmState } from './state/types.ts';
import { biologicalYield, harvestedYield, yieldPotential } from './yield.ts';

/** Applies crop-specific consequences when a planting or harvest order completes. */
export function applyCropWorkOrderCompletion(
  state: FarmState,
  order: WorkOrderState,
  crops: CropCatalog,
  completedClock: SimClock,
): FarmState {
  const effectData = order.effectData;
  if (effectData === undefined) {
    return state;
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
    if (seedRate === undefined || crop.yield_ceiling === null) {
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
      crop.base_price === null ||
      crop.base_price.unit !== crop.yield_ceiling.unit.split('/')[0]
    ) {
      throw new TypeError(`crop ${crop.id} has no compatible reference price`);
    }
    const soilClassMultiplier = 1;
    const plantingFitness = 1;
    const seedQuality = 1;
    const annualYieldPotentialPerAcre = yieldPotential({
      catalogMaxYield: crop.yield_ceiling.quantity,
      soilClassMultiplier,
      plantingFitness,
      seedQuality,
      populationFactor: effectData.populationFactor,
    });
    const perennial = crop.gdd.basis === 'per_cut';
    const expectedCutsPerYear =
      perennial && crop.harvest.kind === 'months'
        ? crop.harvest.months.length
        : 1;
    const yieldPotentialPerAcre =
      annualYieldPotentialPerAcre / expectedCutsPerYear;
    const referencePriceCentsPerUnit = crop.base_price.amount_cents;
    const cropStand = createCropStand({
      cropId: crop.id,
      baseTempC: crop.gdd.base_c,
      gddTarget: crop.gdd.to_maturity_c_days,
      plantingDay: completedClock.day,
      plantingYear: completedClock.yearIndex,
      populationFactor: effectData.populationFactor,
      seedQuality,
      soilClassMultiplier,
      plantingFitness,
      yieldPotentialPerAcre,
      yieldUnit:
        crop.yield_ceiling.unit.split('/')[0] ?? crop.yield_ceiling.unit,
      valuation: {
        kind: perennial ? 'perennial' : 'annual',
        referencePriceCentsPerUnit,
        harvestCostCentsPerUnit: Math.round(
          referencePriceCentsPerUnit * PROVISIONAL_HARVEST_COST_RATE,
        ),
        expectedCutsPerYear,
        standLifeYears: perennial ? 4 : 1,
        establishmentCostCentsPerAcre: perennial
          ? Math.round(
              annualYieldPotentialPerAcre * referencePriceCentsPerUnit * 0.5,
            )
          : 0,
      },
    });
    const fields = [...state.fields];
    fields[fieldIndex] = { ...field, cropStand };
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
  if (stand.stage !== 'mature') {
    throw new TypeError(
      `harvest work order ${order.id} completed before maturity`,
    );
  }
  if (crop.base_price === null || crop.base_price.unit !== stand.yieldUnit) {
    throw new TypeError(`crop ${crop.id} has no compatible reference price`);
  }

  const biologicalYieldPerAcre = biologicalYield(
    stand.yieldPotentialPerAcre,
    stand.cumulativeQuality,
  );
  const harvestedYieldPerAcre = harvestedYield(biologicalYieldPerAcre, 1, 1);
  const lot = harvestToInventory({
    id: `L-${order.id}`,
    cropId: crop.id,
    harvestedQuantity: harvestedYieldPerAcre * field.acres,
    unit: stand.yieldUnit,
    valueCentsPerUnit: crop.base_price.amount_cents,
    harvestReport: {
      yieldPotentialPerAcre: stand.yieldPotentialPerAcre,
      biologicalYieldPerAcre,
      harvestedYieldPerAcre,
      cumulativeDailyQuality: stand.cumulativeQuality,
      qualityHistory: stand.qualityHistory,
    },
  });
  const fields = [...state.fields];
  if (stand.valuation?.kind === 'perennial') {
    fields[fieldIndex] = {
      ...field,
      cropStand: {
        ...stand,
        stage: 'planted',
        gddAccrued: 0,
        dailyQuality: 1,
        cumulativeQuality: 1,
        qualityAccumulator: null,
        qualityHistory: [],
      },
    };
  } else {
    const { cropStand: _cropStand, ...harvestedField } = field;
    fields[fieldIndex] = harvestedField;
  }
  const inventory = [...state.inventory, lot];
  return { ...state, fields, inventory };
}

/** Advances an established crop by one phase using the current field conditions. */
export function advanceFieldCrop(
  field: FarmState['fields'][number],
  input: {
    readonly day: number;
    readonly yearIndex: number;
    readonly phase: SimClock['phase'];
    readonly airTempC: number;
    readonly waterQuality: number;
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
  const gdd = Math.max(0, input.airTempC - stand.baseTempC) / 4;
  const cropStand = advanceCropStandTick(stand, {
    day: input.day,
    yearIndex: input.yearIndex,
    phase: input.phase,
    gdd,
    quality: {
      waterQuality: input.waterQuality,
      nutrientQuality: 1,
      thermalQuality: 1,
      pestQuality: 1,
      physicalQuality: 1,
      managementQuality: 1,
      sensitivities: stand.sensitivities,
    },
  });
  return { ...field, cropStand };
}
