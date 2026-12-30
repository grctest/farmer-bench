/**
 * Fixed-seed probe for stage 2 of the postharvest DON mycotoxin sample-grade
 * farmer lens (prompt 63): does a head-blight-timing adjustment from the
 * growing season persist onto the harvested lot, on both whole-field and
 * zoned settlement paths?
 *
 * Run: bun prompt_results/agent-environmental-readiness-v2/postharvest-don-mycotoxin-sample-grade-farmer/probes/probe-field-risk.seed1.ts
 */
import { loadCatalogBundle } from '../../../../src/farmbench/catalog/loader.ts';
import { applyHarvestCompletion } from '../../../../src/farmbench/engine/crop-completion-harvest.ts';
import {
  effectiveGradeForLot,
  mycotoxinRiskIndex,
} from '../../../../src/farmbench/engine/drying.ts';
import { settleZonedHarvest } from '../../../../src/farmbench/engine/crop-zone-commit.ts';
import { createCropStand } from '../../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../../src/farmbench/engine/state/types.ts';

const catalog = await loadCatalogBundle();
const CLOCK = { yearIndex: 0, day: 280, phase: 'afternoon', ticks: 0 } as const;

function cropOf(id: string) {
  const crop = catalog.crops.crops.find((candidate) => candidate.id === id);
  if (crop === undefined) throw new Error(`missing catalog crop ${id}`);
  return crop;
}

function standFor(cropId: string, overrides: Record<string, unknown> = {}) {
  const crop = cropOf(cropId);
  const gddTarget = crop.gdd.to_maturity_c_days;
  return {
    ...createCropStand({
      cropId,
      baseTempC: crop.gdd.base_c,
      gddTarget,
      plantingDay: 100,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: crop.yield_ceiling?.quantity ?? 50,
      yieldUnit: crop.yield_ceiling?.unit.split('/')[0] ?? 'bu',
      valuation: {
        kind: 'annual',
        referencePriceCentsPerUnit: crop.base_price?.amount_cents ?? 500,
        harvestCostCentsPerUnit: 0,
        expectedCutsPerYear: 1,
        standLifeYears: 1,
        establishmentCostCentsPerAcre: 0,
      },
    }),
    stage: 'mature',
    gddAccrued: gddTarget,
    biologicalYieldPerAcre: crop.yield_ceiling?.quantity ?? 50,
    ...overrides,
  };
}

function stateFor(cropId: string, stand: unknown, zoned: boolean): FarmState {
  const base = buildStartingState(catalog);
  const field = base.fields[0];
  if (field === undefined) throw new Error('missing starting field');
  const withStand = {
    ...field,
    stoneLoad: 0,
    compaction: 0,
    rootingDepthCm: 60,
    fieldHistory: [],
    ...(zoned
      ? {
          zones: [
            {
              id: 'Z-01',
              acres: field.acres,
              standStatus: 'active' as const,
              cropStand: stand,
            },
          ],
          zoneSoils: { 'Z-01': field.soil },
          zoneHistories: {},
        }
      : { cropStand: stand }),
  };
  return {
    ...base,
    workOrders: [],
    fields: [withStand],
    machinery: { ...base.machinery, machines: [] },
  } as FarmState;
}

function wholeFieldHarvest(cropId: string, stand: unknown, seed: string) {
  const state = stateFor(cropId, stand, false);
  const field = state.fields[0]!;
  const order = {
    id: 'WO-H',
    operation: 'harvest',
    fieldId: field.id,
    acres: field.acres,
    machineId: null,
    operatorId: null,
    priority: 0,
    createdTick: 0,
    dueDay: null,
    status: 'complete',
    progressPct: 100,
    totalDistanceKm: 0,
    remainingDistanceKm: 0,
    areaRateAcH: 0,
    startedTick: 0,
    lastProgressTick: 0,
    pausedReason: null,
    pausedDay: null,
    pausedYearIndex: null,
    effectData: { kind: 'harvest_crop', cropId },
  } as never;
  const next = applyHarvestCompletion(
    state,
    order,
    { kind: 'harvest_crop', cropId } as never,
    field,
    0,
    cropOf(cropId),
    CLOCK as never,
    catalog.grainHandling,
    seed,
  );
  return next.inventory.at(-1);
}

function zonedHarvest(cropId: string, stand: unknown, seed: string) {
  const state = stateFor(cropId, stand, true);
  const field = state.fields[0]!;
  const zone = field.zones![0]! as never;
  return settleZonedHarvest({
    state,
    order: {
      id: 'WO-Z',
      operation: 'harvest',
      fieldId: field.id,
      acres: (zone as { acres: number }).acres,
      zones: [{ id: 'Z-01', acres: (zone as { acres: number }).acres }],
      machineId: null,
      effectData: { kind: 'harvest_crop', cropId },
      status: 'complete',
    } as never,
    field,
    zone,
    stand: (zone as { cropStand: unknown }).cropStand as never,
    crop: cropOf(cropId),
    acres: (zone as { acres: number }).acres,
    referencePriceCentsPerUnit: cropOf(cropId).base_price?.amount_cents ?? 0,
    clock: CLOCK as never,
    seed,
  });
}

const results: Record<string, unknown> = {};
for (const cropId of ['winter_wheat', 'barley'] as const) {
  const heavy = standFor(cropId, {
    infectionPressure: 0.75,
    leafWetnessHours: 30,
    predictedFloweringDay: 180,
  });
  const low = standFor(cropId, {
    infectionPressure: 0.1,
    leafWetnessHours: 5,
    predictedFloweringDay: 180,
  });
  const wholeHeavy = wholeFieldHarvest(cropId, heavy, 'probe-seed1');
  const wholeLow = wholeFieldHarvest(cropId, low, 'probe-seed1');
  const zoneHeavy = zonedHarvest(cropId, heavy, 'probe-seed1');
  const zoneLow = zonedHarvest(cropId, low, 'probe-seed1');
  results[cropId] = {
    wholeField: {
      heavy: {
        donRiskPct: wholeHeavy?.donRiskPct ?? null,
        grade: wholeHeavy?.grade ?? null,
        fusariumRejected: wholeHeavy?.fusariumRejected ?? false,
        quantity: wholeHeavy?.quantity ?? null,
      },
      low: {
        donRiskPct: wholeLow?.donRiskPct ?? null,
        grade: wholeLow?.grade ?? null,
      },
    },
    zoned: {
      heavy: {
        donRiskPct: zoneHeavy.donRiskPct ?? null,
        gradeCeiling: zoneHeavy.gradeCeiling,
        valueFactor: zoneHeavy.valueFactor,
        fusariumRejected: zoneHeavy.fusariumRejected,
      },
      low: {
        donRiskPct: zoneLow.donRiskPct ?? null,
        gradeCeiling: zoneLow.gradeCeiling,
        valueFactor: zoneLow.valueFactor,
      },
    },
    parity: {
      wholeFieldStampsDon: wholeHeavy?.donRiskPct !== undefined,
      zonedStampsDon: zoneHeavy.donRiskPct !== undefined,
    },
  };
}

// Persistence: a cool dry binary lot still carries the field DON floor.
const coolDryBarley = {
  productId: 'barley',
  grade: 'malting',
  moisturePct: 12,
  wetHoldingHours: 0,
  grainTemperatureC: 15,
  donRiskPct: 75,
} as const;
const hotWetBarley = {
  productId: 'barley',
  grade: 'US No. 1',
  moisturePct: 16,
  wetHoldingHours: 60,
  grainTemperatureC: 30,
  donRiskPct: 20,
} as const;

console.log(
  JSON.stringify(
    {
      seed: '1',
      harvest: results,
      persistence: {
        coolDryBarleyWithDon: {
          effectiveGrade: effectiveGradeForLot(coolDryBarley as never),
          storageRiskIndex: mycotoxinRiskIndex(
            12,
            15,
            0,
            { donRiskPct: 75 },
          ),
        },
        hotWetBarleyWithDon: {
          effectiveGrade: effectiveGradeForLot(hotWetBarley as never),
          storageRiskIndex: mycotoxinRiskIndex(
            16,
            30,
            60,
            { donRiskPct: 20 },
          ),
        },
      },
    },
    null,
    2,
  ),
);
