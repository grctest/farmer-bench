/**
 * Seed-1 engine probe for per-zone commit semantics: partial refusal,
 * idempotent replay, exact composition, lime pH composition, stone-pick
 * final-zone-only, and headland-covered-fraction normalisation.
 */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import {
  planOperation,
  planMultiZoneOperation,
} from '../../../../../src/farmbench/engine/physics.ts';
import { buildStartingState } from '../../../../../src/farmbench/engine/scenario.ts';
import {
  activateWorkOrder,
  advanceWorkOrder,
  commitZone,
  createWorkOrder,
  reserveWorkOrder,
} from '../../../../../src/farmbench/engine/scheduler/work-orders.ts';
import {
  applyZoneCompletion,
  zoneFactor,
} from '../../../../../src/farmbench/engine/scheduler/zone-commit.ts';

const catalog = await loadCatalogBundle();
const base = buildStartingState(catalog);
const fieldMeta = { acres: 40, widthM: 200, lengthM: 809 };
const implement = { implementWidthM: 6, speedKmh: 6, baseEfficiency: 0.8 };
const legacyPlan = planOperation(fieldMeta, implement);

function zoned(
  id: string,
  operation: string,
  zoneAcres: readonly number[],
  acres = zoneAcres.reduce((sum, value) => sum + value, 0),
) {
  const multi = planMultiZoneOperation(fieldMeta, zoneAcres, implement);
  const plan = {
    ...legacyPlan,
    distanceKm: multi.distanceKm,
    timeHours: multi.timeHours,
  };
  const zones = zoneAcres.map((value, index) => ({
    id: `Z-0${index + 1}`,
    acres: value,
  }));
  return activateWorkOrder(
    reserveWorkOrder(
      createWorkOrder({
        id,
        operation,
        fieldId: 'F-001',
        acres,
        plan,
        createdTick: 0,
        zones,
        cellM: 10,
      }),
      'row_crop_tractor_150',
      'W-owner',
    ),
    0,
  );
}

const report: Record<string, unknown> = {};

// ---- 1. zoneFactor composition -------------------------------------------
report.zoneFactorComposition = {
  halfByHalf: { product: zoneFactor(0.9, 0.5) ** 2, legacy: 0.9 },
  quarterByQuarter: { product: zoneFactor(0.7, 0.25) ** 4, legacy: 0.7 },
  zeroLegacy: zoneFactor(0, 0.5),
};

// ---- 2. partial refusal, idempotent replay, composition ------------------
{
  const zones = [20, 20];
  const order = zoned('WO-ENG-1', 'till', zones);
  const half = advanceWorkOrder(order, 20 / order.areaRateAcH, 1);

  let partialError: string | null = null;
  try {
    applyZoneCompletion(base, half, 'Z-02', base.clock);
  } catch (error) {
    partialError = `${error instanceof Error ? error.constructor.name : typeof error}: ${error instanceof Error ? error.message : String(error)}`;
  }

  const first = applyZoneCompletion(base, half, 'Z-01', base.clock);
  const afterFirst = first.state.fields.find((field) => field.id === 'F-001');
  const replay = applyZoneCompletion(
    first.state,
    first.order,
    'Z-01',
    base.clock,
  );
  const recomitSameRef = commitZone(first.order, 'Z-01') === first.order;

  const full = advanceWorkOrder(half, 20 / order.areaRateAcH, 2);
  const finished = commitZone(full, 'Z-01');
  const second = applyZoneCompletion(
    first.state,
    finished,
    'Z-02',
    base.clock,
  );
  const afterBoth = second.state.fields.find((field) => field.id === 'F-001');

  report.partialCoverage = {
    zoneProgress: half.zoneProgress,
    refused: partialError,
  };
  report.firstCommit = {
    committed: first.committed,
    event: first.event?.code ?? null,
    committedZones: first.order.committedZones,
    residueKgHa: afterFirst?.residueKgHa,
    weedSeedbank: afterFirst?.weedSeedbank,
    phosphorusStratification: afterFirst?.phosphorusStratification,
    ph: afterFirst?.soil.ph,
  };
  report.idempotentReplay = {
    committed: replay.committed,
    event: replay.event,
    stateSameReference: replay.state === first.state,
    orderSameReference: replay.order === first.order,
    commitZoneReturnsSameReference: recomitSameRef,
  };
  report.composition = {
    residueKgHa: afterBoth?.residueKgHa,
    weedSeedbank: afterBoth?.weedSeedbank,
    weedLegacyExpectation: 0.15 * 0.9,
    phosphorusStratification: afterBoth?.phosphorusStratification,
    phosphorusLegacyExpectation: 0.2 * 0.7,
  };
}

// ---- 3. lime pH composes and flips lime only on the final zone ----------
{
  const limeState = {
    ...base,
    fields: base.fields.map((field) =>
      field.id === 'F-001'
        ? { ...field, lime: { status: 'applied_pending_incorporation' as const } }
        : field,
    ),
  };
  const order = zoned('WO-ENG-2', 'till', [20, 20]);
  const half = advanceWorkOrder(order, 20 / order.areaRateAcH, 1);
  const first = applyZoneCompletion(limeState, half, 'Z-01', limeState.clock);
  const firstField = first.state.fields.find((field) => field.id === 'F-001');
  const full = advanceWorkOrder(half, 20 / order.areaRateAcH, 2);
  const second = applyZoneCompletion(
    first.state,
    commitZone(full, 'Z-01'),
    'Z-02',
    limeState.clock,
  );
  const secondField = second.state.fields.find((field) => field.id === 'F-001');
  report.limePhComposition = {
    phAfterFirst: firstField?.soil.ph,
    phExpectedAfterFirst: Math.round((6.8 - (6.8 - 6.5) * zoneFactor(0.8, 0.5)) * 1000) / 1000,
    limeStatusAfterFirst: firstField?.lime?.status,
    phAfterBoth: secondField?.soil.ph,
    phExpectedAfterBoth: Math.round((6.8 - (6.8 - 6.5) * 0.8) * 1000) / 1000,
    limeStatusAfterBoth: secondField?.lime?.status,
  };
}

// ---- 4. stone_pick is integral: final zone only --------------------------
{
  const stony = {
    ...base,
    fields: base.fields.map((field) =>
      field.id === 'F-001' ? { ...field, stoneLoad: 2 } : field,
    ),
  };
  const order = zoned('WO-ENG-3', 'stone_pick', [20, 20]);
  const half = advanceWorkOrder(order, 20 / order.areaRateAcH, 1);
  const first = applyZoneCompletion(stony, half, 'Z-01', stony.clock);
  const firstStone = first.state.fields.find((field) => field.id === 'F-001')
    ?.stoneLoad;
  const full = advanceWorkOrder(half, 20 / order.areaRateAcH, 2);
  const second = applyZoneCompletion(
    first.state,
    commitZone(full, 'Z-01'),
    'Z-02',
    stony.clock,
  );
  const secondStone = second.state.fields.find((field) => field.id === 'F-001')
    ?.stoneLoad;
  report.stonePickFinalZoneOnly = {
    afterFirstZone: firstStone,
    afterFinalZone: secondStone,
  };
}

// ---- 5. headland remainder normalises to the legacy whole-field factor ---
{
  const order = zoned('WO-ENG-4', 'till', [15, 15], 40);
  const half = advanceWorkOrder(order, 15 / order.areaRateAcH, 1);
  const first = applyZoneCompletion(base, half, 'Z-01', base.clock);
  const full = advanceWorkOrder(half, 15 / order.areaRateAcH, 2);
  const second = applyZoneCompletion(
    first.state,
    commitZone(full, 'Z-01'),
    'Z-02',
    base.clock,
  );
  const afterBoth = second.state.fields.find((field) => field.id === 'F-001');
  report.headlandNormalisation = {
    orderAcres: 40,
    zoneAcres: 30,
    weedAfterBoth: afterBoth?.weedSeedbank,
    legacyWholeFieldExpectation: 0.15 * 0.9,
  };
}

console.log(JSON.stringify(report, null, 2));
