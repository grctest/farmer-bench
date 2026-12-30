/** Zero-acre harvest probe: constructs a mature zero-acre field and applies harvest completion. */
import { loadCatalogBundle } from '/workspace/farmer-bench/src/farmbench/catalog/loader.ts';
import { applyHarvestCompletion } from '/workspace/farmer-bench/src/farmbench/engine/crop-completion-harvest.ts';
import { createCropStand } from '/workspace/farmer-bench/src/farmbench/engine/phenology.ts';
import { buildStartingState } from '/workspace/farmer-bench/src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '/workspace/farmer-bench/src/farmbench/engine/state/invariants.ts';
import { computeNav } from '/workspace/farmer-bench/src/farmbench/engine/scoring.ts';
import { createHarvestWorkOrder } from '/workspace/farmer-bench/src/farmbench/tools/registry-work-order-harvest.ts';
import { canonicalHash } from '/workspace/farmer-bench/src/farmbench/core/canonical.ts';

const bundle = await loadCatalogBundle();
const base = buildStartingState(bundle);
const field = base.fields[0];
if (field === undefined) throw new Error('missing field');

const stand = createCropStand({
  cropId: 'winter_wheat',
  baseTempC: 10,
  gddTarget: 1000,
  plantingDay: 250,
  plantingYear: 0,
  populationFactor: 1,
  seedQuality: 1,
  soilClassMultiplier: 1,
  plantingFitness: 1,
  yieldPotentialPerAcre: 80,
  yieldUnit: 'bu',
  valuation: {
    kind: 'annual' as const,
    referencePriceCentsPerUnit: 600,
    harvestCostCentsPerUnit: 92,
    expectedCutsPerYear: 1,
    standLifeYears: 1,
    establishmentCostCentsPerAcre: 0,
  },
});

const { zones: _ignoredZones, ...fieldWithoutZones } = field;
const zeroField = {
  ...fieldWithoutZones,
  acres: 0,
  trafficable: true,
  cropStand: {
    ...stand,
    stage: 'mature' as const,
    gddAccrued: 1000,
    cumulativeQuality: 0.8,
    dailyQuality: 0.8,
    biologicalYieldPerAcre: 80,
  },
};
const order = {
  id: 'WO-ZERO-1',
  operation: 'harvest' as const,
  fieldId: field.id,
  acres: 0,
  machineId: null,
  operatorId: 'W-owner',
  priority: 0,
  createdTick: 0,
  dueDay: null,
  status: 'complete' as const,
  progressPct: 100,
  totalDistanceKm: 0,
  remainingDistanceKm: 0,
  areaRateAcH: 1,
  startedTick: 0,
  lastProgressTick: 0,
  pausedReason: null,
  pausedDay: null,
  pausedYearIndex: null,
  effectData: { kind: 'harvest_crop' as const },
} as never;
const state = {
  ...base,
  fields: [zeroField, ...base.fields.slice(1)],
  workOrders: [order],
};
const zeroFieldOnlyState = {
  ...base,
  fields: [zeroField, ...base.fields.slice(1)],
};
const crop = bundle.crops.crops.find((candidate) => candidate.id === 'winter_wheat');
if (crop === undefined) throw new Error('missing winter_wheat crop');

function finiteNumbers(value: unknown, path = '$'): string[] {
  const bad: string[] = [];
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) bad.push(`${path}=${String(value)}`);
    return bad;
  }
  if (value === null || typeof value !== 'object') return bad;
  for (const [key, child] of Object.entries(value as Record<string, unknown>)) {
    bad.push(...finiteNumbers(child, `${path}.${key}`));
  }
  return bad;
}

const out: Record<string, unknown> = {};
try {
  assertStateInvariants(zeroFieldOnlyState);
  out.zeroFieldOnlyInvariants = { ok: true };
} catch (error) {
  out.zeroFieldOnlyInvariants = {
    ok: false,
    errorType: error instanceof Error ? error.name : typeof error,
    message: error instanceof Error ? error.message : String(error),
  };
}
try {
  assertStateInvariants(state);
  out.zeroAreaStateInvariants = { ok: true };
} catch (error) {
  out.zeroAreaStateInvariants = {
    ok: false,
    errorType: error instanceof Error ? error.name : typeof error,
    message: error instanceof Error ? error.message : String(error),
  };
}
try {
  out.hash = { ok: true, value: canonicalHash(state) };
} catch (error) {
  out.hash = { ok: false, message: error instanceof Error ? error.message : String(error) };
}
try {
  out.nav = { ok: true, value: computeNav(state) };
  out.navFinite = finiteNumbers((out.nav as { value: unknown }).value);
} catch (error) {
  out.nav = { ok: false, message: error instanceof Error ? error.message : String(error) };
}
try {
  const created = createHarvestWorkOrder(state, { fieldId: field.id }, { catalog: bundle });
  out.workOrder = { code: created.code, data: created.data, acres: created.state.workOrders.at(-1)?.acres };
} catch (error) {
  out.workOrder = { threw: true, errorType: error instanceof Error ? error.name : typeof error, message: error instanceof Error ? error.message : String(error) };
}
try {
  const harvested = applyHarvestCompletion(
    state,
    order,
    { kind: 'harvest_crop' },
    zeroField,
    0,
    crop,
    base.clock,
    undefined,
    '1',
  );
  out.applyHarvest = {
    ok: true,
    nonFinite: finiteNumbers(harvested),
    residueKgHa: harvested.fields[0]?.residueKgHa,
    fieldAcres: harvested.fields[0]?.acres,
    inventory: harvested.inventory.map((lot) => ({
      id: lot.id,
      quantity: lot.quantity,
      valueCents: lot.valueCents,
      unit: lot.unit,
    })),
    workOrders: harvested.workOrders.map((o) => ({ id: o.id, status: o.status, acres: o.acres })),
  };
  try {
    assertStateInvariants(harvested);
    (out.applyHarvest as Record<string, unknown>).invariants = { ok: true };
  } catch (error) {
    (out.applyHarvest as Record<string, unknown>).invariants = {
      ok: false,
      errorType: error instanceof Error ? error.name : typeof error,
      message: error instanceof Error ? error.message : String(error),
    };
  }
} catch (error) {
  out.applyHarvest = {
    ok: false,
    errorType: error instanceof Error ? error.name : typeof error,
    message: error instanceof Error ? error.message : String(error),
  };
}
// Independent arithmetic reproduction of the straw-residue denominator.
out.arithmetic = {
  strawOverZeroAcres: (1000 * 2.47105) / 0,
  yieldPerAcreTimesZeroAcres: 80 * 0,
};
console.log(JSON.stringify(out, null, 2));
