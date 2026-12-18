import { expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { absoluteRunDay } from '../../../src/farmbench/core/calendar.ts';
import {
  rngPhaseCoordinate,
  uniform,
} from '../../../src/farmbench/core/rng.ts';
import {
  applyCropWorkOrderCompletion,
  clockFromAbsoluteRunDay,
  findMaturityOrdinal,
} from '../../../src/farmbench/engine/crop-completion.ts';
import { applyHarvestCompletion } from '../../../src/farmbench/engine/crop-completion-harvest.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import type { WorkOrderState } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import {
  isStoneSensitiveCrop,
  stoneDamageProbability,
} from '../../../src/farmbench/engine/soil-grading.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';

test('absolute run day round-trips through the weather-clock inverse', () => {
  for (const yearIndex of [0, 1, 2, 7]) {
    for (const day of [1, 2, 90, 121, 365]) {
      expect(clockFromAbsoluteRunDay(absoluteRunDay(yearIndex, day))).toEqual({
        yearIndex,
        day,
      });
    }
  }
  const stand = {
    ...standFor('corn'),
    qualityHistory: [
      {
        day: 200,
        yearIndex: 1,
        tickCount: 4,
        waterQuality: 1,
        nutrientQuality: 1,
        thermalQuality: 1,
        pestQuality: 1,
        physicalQuality: 1,
        managementQuality: 1,
        dailyQuality: 1,
        growthGdd: 1_444,
      },
    ],
  };
  const ordinal = findMaturityOrdinal(stand);
  expect(ordinal).not.toBeNull();
  expect(clockFromAbsoluteRunDay(ordinal ?? 0)).toEqual({
    yearIndex: 1,
    day: 200,
  });
});

async function fixture() {
  const catalog = await loadCatalogBundle();
  const run = await createRun({ seed: '1', catalog });
  const field = run.state.fields[0];
  if (field === undefined) throw new Error('missing starting field');
  return { catalog, state: run.state, field };
}

function standFor(
  cropId: string,
  yieldUnit = 'bu',
  yieldPotentialPerAcre = 180,
) {
  return {
    ...createCropStand({
      cropId,
      baseTempC: 10,
      gddTarget: 1_444,
      plantingDay: 90,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre,
      yieldUnit,
    }),
    stage: 'mature' as const,
    gddAccrued: 1_444,
  };
}

function orderFor(
  state: FarmState,
  fieldId: string,
  cropId: string,
): WorkOrderState {
  return {
    id: `WO-${cropId}-HARVEST`,
    operation: 'harvest',
    fieldId,
    acres: state.fields.find((field) => field.id === fieldId)?.acres ?? 0,
    machineId: null,
    operatorId: null,
    priority: 0,
    createdTick: state.clock.ticks,
    dueDay: null,
    status: 'complete',
    progressPct: 100,
    totalDistanceKm: 0,
    remainingDistanceKm: 0,
    areaRateAcH: 0,
    startedTick: state.clock.ticks,
    lastProgressTick: state.clock.ticks,
    pausedReason: null,
    pausedDay: null,
    pausedYearIndex: null,
    effectData: { kind: 'harvest_crop', cropId },
  };
}

// @lat: [[unit-engine#Engine unit tests#direct harvest completion precondition]]
test('applyHarvestCompletion rejects a mismatched work order', async () => {
  const { catalog, state, field } = await fixture();
  const crop = catalog.crops.crops.find((entry) => entry.id === 'corn');
  if (crop === undefined) throw new Error('missing corn crop');
  const withStand: FarmState = {
    ...state,
    fields: [{ ...field, cropStand: standFor('corn') }],
  };
  const completedField = withStand.fields[0] ?? field;
  expect(() =>
    applyHarvestCompletion(
      withStand,
      { ...orderFor(state, field.id, 'corn'), acres: field.acres + 1 },
      { kind: 'harvest_crop', cropId: 'corn' },
      completedField,
      0,
      crop,
      { ...state.clock, phase: 'afternoon' },
      catalog.grainHandling,
      '1',
    ),
  ).toThrow(TypeError);
});

// @lat: [[unit-engine#Engine unit tests#direct harvest completion paths]]
test('applyHarvestCompletion terminates cover stands and settles mature grain', async () => {
  const { catalog, state, field } = await fixture();
  const clock = { ...state.clock, phase: 'afternoon' as const };
  const corn = catalog.crops.crops.find((entry) => entry.id === 'corn');
  const coverCrop = catalog.crops.crops.find(
    (entry) => entry.id === 'cover_mix',
  );
  if (corn === undefined || coverCrop === undefined) {
    throw new Error('missing catalog crops');
  }

  const coverField = { ...field, cropStand: standFor('cover_mix') };
  const coverResult = applyHarvestCompletion(
    { ...state, fields: [coverField] },
    orderFor(state, field.id, 'cover_mix'),
    { kind: 'harvest_crop', cropId: 'cover_mix' },
    coverField,
    0,
    coverCrop,
    clock,
    catalog.grainHandling,
    '1',
  );
  expect(coverResult.fields[0]?.cropStand).toBeUndefined();
  expect(coverResult.inventory).toHaveLength(state.inventory.length);

  const grainField = { ...field, cropStand: standFor('corn') };
  const grain = applyHarvestCompletion(
    { ...state, fields: [grainField] },
    orderFor(state, field.id, 'corn'),
    { kind: 'harvest_crop', cropId: 'corn' },
    grainField,
    0,
    corn,
    clock,
    catalog.grainHandling,
    '1',
  );
  expect(grain.fields[0]?.cropStand).toBeUndefined();
  expect(grain.inventory.length).toBe(state.inventory.length + 1);
  expect(grain.inventory.at(-1)).toMatchObject({ productId: 'corn' });
  expect(grain.ledger.postings.length).toBeGreaterThan(
    state.ledger.postings.length,
  );
});

test('rejects a harvest order that does not match its field', async () => {
  const { catalog, state, field } = await fixture();
  const withStand: FarmState = {
    ...state,
    fields: [{ ...field, cropStand: standFor('corn') }],
  };
  expect(() =>
    applyCropWorkOrderCompletion(
      withStand,
      { ...orderFor(state, field.id, 'corn'), acres: field.acres + 1 },
      catalog.crops,
      { ...state.clock, phase: 'afternoon' },
      catalog.grainHandling,
      '1',
    ),
  ).toThrow(TypeError);
});

test('terminates a cover crop instead of harvesting a grain lot', async () => {
  const { catalog, state, field } = await fixture();
  const withStand: FarmState = {
    ...state,
    fields: [{ ...field, cropStand: standFor('cover_mix') }],
  };
  const nitrogenBefore = field.soil.nitrogenKgHa;
  const completed = applyCropWorkOrderCompletion(
    withStand,
    orderFor(state, field.id, 'cover_mix'),
    catalog.crops,
    { ...state.clock, phase: 'afternoon' },
    catalog.grainHandling,
    '1',
  );
  expect(completed.fields[0]?.cropStand).toBeUndefined();
  expect(completed.fields[0]?.soil.nitrogenKgHa).toBeGreaterThan(
    nitrogenBefore,
  );
  expect(completed.inventory).toHaveLength(state.inventory.length);
  expect(completed.ledger.postings).toHaveLength(state.ledger.postings.length);
});

test('settles a mature corn harvest into one graded lot', async () => {
  const { catalog, state, field } = await fixture();
  const withStand: FarmState = {
    ...state,
    fields: [{ ...field, cropStand: standFor('corn') }],
  };
  const completed = applyCropWorkOrderCompletion(
    withStand,
    orderFor(state, field.id, 'corn'),
    catalog.crops,
    { ...state.clock, phase: 'afternoon' },
    catalog.grainHandling,
    '1',
  );
  expect(completed.fields[0]?.cropStand).toBeUndefined();
  expect(completed.inventory.length).toBe(state.inventory.length + 1);
  expect(completed.inventory.at(-1)).toMatchObject({ productId: 'corn' });
  expect(completed.ledger.postings.length).toBeGreaterThan(
    state.ledger.postings.length,
  );
});

test('posts stone damage before rock repair on the seeded damage branch', async () => {
  const { catalog, state, field } = await fixture();
  if (!isStoneSensitiveCrop('dry_bean')) {
    throw new Error('dry_bean must be stone-sensitive');
  }
  const machine = state.machinery.machines[0];
  if (machine === undefined) throw new Error('missing harvest machine');
  const clock = { ...state.clock, phase: 'afternoon' as const };
  const withStand: FarmState = {
    ...state,
    fields: [
      { ...field, cropStand: standFor('dry_bean', 'lb', 2_000), stoneLoad: 3 },
    ],
  };
  const order = {
    ...orderFor(state, field.id, 'dry_bean'),
    machineId: machine.machineId,
  };
  const roll = uniform(
    '1',
    'stones.damage',
    clock.day,
    rngPhaseCoordinate(clock.yearIndex, 'harvest', 'field', field.id),
    0,
  );
  const damageExpected = roll < stoneDamageProbability(3);
  const completed = applyCropWorkOrderCompletion(
    withStand,
    order,
    catalog.crops,
    clock,
    catalog.grainHandling,
    '1',
  );
  const memos = completed.ledger.postings.map((posting) => posting.memo);
  const damageIndex = memos.findIndex((memo) =>
    memo.startsWith('Harvester stone damage'),
  );
  const repairIndex = memos.findIndex((memo) =>
    memo.startsWith('Rock ingestion repair'),
  );
  expect(repairIndex).toBeGreaterThanOrEqual(0);
  if (damageExpected) {
    expect(damageIndex).toBeGreaterThanOrEqual(0);
    expect(damageIndex).toBeLessThan(repairIndex);
    const after = completed.machinery.machines.find(
      (candidate) => candidate.machineId === machine.machineId,
    );
    expect(after?.condition ?? 0).toBeLessThan(machine.condition);
  } else {
    expect(damageIndex).toBe(-1);
  }
});
