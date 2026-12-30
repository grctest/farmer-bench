/**
 * Fixed-seed probe (prompt 65): quality + profit.
 *
 * Settles one whole-field potato harvest through `applyHarvestCompletion` on
 * seed 1, then sells the lot through the public `sell_spot` dispatcher.
 * Compares three arms at the same weather/cumulative quality:
 *   - blight_unprotected:  persisted blight pressure 0.8, no fungicide
 *   - blight_protected:    persisted blight pressure 0.8, in-window fungicide
 *   - low_blight:          persisted blight pressure 0.1, no fungicide
 *
 * Run: bun prompt_results/agent-environmental-readiness-v2/potato-late-blight-wet-canopy-farmer/probes/probe-quality-profit.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { loadCatalogBundle } from '../../../../src/farmbench/catalog/loader.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';
import { applyHarvestCompletion } from '../../../../src/farmbench/engine/crop-completion-harvest.ts';
import { createCropStand } from '../../../../src/farmbench/engine/phenology.ts';
import type { FarmState } from '../../../../src/farmbench/engine/state/types.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const run0 = await createRun({ seed, catalog });
const crop = catalog.crops.crops.find((entry) => entry.id === 'potato');
if (crop === undefined) throw new Error('missing potato crop');

const FIELD_ID = 'F-001';
const HARVEST_DAY = 240;

function unzonedBase(): FarmState {
  return {
    ...run0.state,
    fields: run0.state.fields.map((field) => {
      const { zones: _zones, zoneSoils: _zoneSoils, ...rest } = field;
      void _zones;
      void _zoneSoils;
      return rest as FarmState['fields'][number];
    }),
  };
}

function maturePotatoField(
  base: FarmState,
  blightPressure: number,
): FarmState {
  return {
    ...base,
    clock: {
      ...base.clock,
      yearIndex: 0,
      day: HARVEST_DAY,
      phase: 'afternoon',
      ticks: (HARVEST_DAY - 1) * 4 + 1,
    },
    fields: base.fields.map((field) => {
      if (field.id !== FIELD_ID) return field;
      const stand = {
        ...createCropStand({
          cropId: 'potato',
          baseTempC: 7.2,
          gddTarget: 1350,
          plantingDay: 110,
          plantingYear: 0,
          populationFactor: 1,
          seedQuality: 1,
          soilClassMultiplier: 1,
          plantingFitness: 1,
          yieldPotentialPerAcre: 500,
          yieldUnit: 'cwt',
        }),
        stage: 'mature' as const,
        gddAccrued: 1350,
        cumulativeQuality: 0.6,
        dailyQuality: 0.6,
        predictedFloweringDay: 150,
      };
      return {
        ...field,
        soil: { ...field.soil, temperatureC: 12 },
        fieldHistory: [
          { cropId: 'potato', yearIndex: 0, yieldPerAcre: 190 },
          { cropId: 'potato', yearIndex: 1, yieldPerAcre: 210 },
        ],
        cropQuality: { cropId: 'potato', blightPressure },
        cropStand: stand as never,
      };
    }),
  };
}

function withInWindowSpray(base: FarmState): FarmState {
  const sprayOrdinal = 150;
  return {
    ...base,
    workOrders: [
      ...base.workOrders,
      {
        id: 'WO-PROBE-POTATO-PROTECTANT',
        operation: 'spray',
        fieldId: FIELD_ID,
        acres: 40,
        machineId: 'row_crop_tractor_150',
        lastMachineId: 'row_crop_tractor_150',
        operatorId: 'W-owner',
        priority: 1,
        createdTick: 0,
        dueDay: null,
        status: 'complete',
        progressPct: 100,
        totalDistanceKm: 0,
        remainingDistanceKm: 0,
        areaRateAcH: 10,
        startedTick: sprayOrdinal * 4 - 1,
        lastProgressTick: sprayOrdinal * 4 + 1,
        lastProgressHours: 1,
        pausedReason: null,
        pausedDay: null,
        pausedYearIndex: null,
        effectData: {
          kind: 'spray_field',
          productId: 'fungicide-blight',
          rateLPerAcre: 1,
          tankMixIds: [],
        },
      } as never,
    ],
  };
}

function harvestOrder(field: FarmState['fields'][number]) {
  return {
    id: 'WO-PROBE-POTATO-HARVEST',
    operation: 'harvest',
    fieldId: field.id,
    acres: field.acres,
    machineId: 'potato_harvester_2row',
    lastMachineId: 'potato_harvester_2row',
    operatorId: 'W-owner',
    priority: 1,
    createdTick: 0,
    dueDay: null,
    status: 'complete',
    progressPct: 100,
    totalDistanceKm: 0,
    remainingDistanceKm: 0,
    areaRateAcH: 2,
    startedTick: 0,
    lastProgressTick: 2,
    lastProgressHours: 2,
    pausedReason: null,
    pausedDay: null,
    pausedYearIndex: null,
    effectData: { kind: 'harvest_crop' as const, cropId: 'potato' },
  } as never;
}

async function settleArm(label: string, state: FarmState) {
  const field = state.fields.find((candidate) => candidate.id === FIELD_ID)!;
  const harvested = applyHarvestCompletion(
    state,
    harvestOrder(field),
    { kind: 'harvest_crop', cropId: 'potato' } as never,
    field,
    state.fields.indexOf(field),
    crop,
    { ...state.clock, phase: 'afternoon' },
    catalog.grainHandling,
    seed,
  );
  const lot = harvested.inventory.find(
    (candidate) =>
      candidate.productId === 'potato' &&
      !state.inventory.some((prior) => prior.id === candidate.id),
  );
  if (lot === undefined) {
    throw new Error(`no potato lot minted for ${label}`);
  }
  const sellState: FarmState = {
    ...harvested,
    clock: {
      ...harvested.clock,
      phase: 'evening',
      ticks: (HARVEST_DAY - 1) * 4 + 2,
    },
  };
  const session = createSession({ ...run0, state: sellState });
  const contract = await invokeTool(session, 'sign_marketing_contract', {
    crop: 'potato',
    buyer: 'spot_elevator',
    type: 'forward',
    quantity: Math.max(1, Math.round(lot.quantity)),
    deliveryDay: HARVEST_DAY + 5,
  });
  const cashBefore = session.run.state.finance.cashCents;
  const sale = await invokeTool(session, 'sell_direct', {
    channel: 'direct_local',
    crop: 'potato',
    lotId: lot.id,
    quantity: Math.max(1, Math.round(lot.quantity)),
  });
  const cashDeltaCents = session.run.state.finance.cashCents - cashBefore;
  return {
    label,
    lot: {
      id: lot.id,
      quantity: lot.quantity,
      unit: lot.unit,
      grade: lot.grade,
      valueCents: lot.valueCents,
      valueCentsPerUnit:
        lot.quantity > 0 ? Math.round((lot.valueCents / lot.quantity) * 100) / 100 : null,
      moisturePct: lot.moisturePct ?? null,
    },
    harvestReport: (lot as { harvestReport?: unknown }).harvestReport ?? null,
    contract: { code: contract.code, data: contract.data },
    sale: {
      code: sale.code,
      data: sale.data,
      cashDeltaCents,
    },
  };
}

const base = maturePotatoField(unzonedBase(), 0.8);
const lowBase = maturePotatoField(unzonedBase(), 0.1);

const unprotected = await settleArm('blight_unprotected', base);
const protectedArm = await settleArm(
  'blight_protected',
  withInWindowSpray(base),
);
const lowBlight = await settleArm('low_blight', lowBase);

const out = {
  seed,
  harvestDay: HARVEST_DAY,
  arms: [unprotected, protectedArm, lowBlight],
  delta: {
    protectedMinusUnprotectedCashCents:
      protectedArm.sale.cashDeltaCents - unprotected.sale.cashDeltaCents,
    lowBlightMinusUnprotectedCashCents:
      lowBlight.sale.cashDeltaCents - unprotected.sale.cashDeltaCents,
    protectedMinusUnprotectedValuePerUnit:
      (protectedArm.lot.valueCentsPerUnit ?? 0) -
      (unprotected.lot.valueCentsPerUnit ?? 0),
  },
};
console.log(JSON.stringify(out, null, 2));
