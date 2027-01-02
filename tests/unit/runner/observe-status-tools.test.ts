/** Observe status readers must report real farm state, never fabricated zeros. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { createInsurancePolicy } from '../../../src/farmbench/engine/insurance-engine.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { weatherForStateRead } from '../../../src/farmbench/engine/weather.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-runner#Runner unit tests#observe-status-tools]]
const catalog = await loadCatalogBundle();

function requireTool(name: string) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`${name} is not registered`);
  return tool;
}

describe('observe status tools', () => {
  test('get_insurance_status reports policies instead of wellbeing', () => {
    const base = buildStartingState(catalog);
    const policy = createInsurancePolicy({
      policyId: 'POL-TEST',
      coverageLevel: 0.8,
      unitStructure: 'basic',
      fields: ['F-001'],
      insuredAcres: 40,
      aph: 180,
      projectedPriceCents: 475,
      subsidyPct: 0.48,
      premiumRate: 0.078,
      cropId: 'corn',
    });
    const state = { ...base, insurance: { policies: [policy] } };
    const result = requireTool('get_insurance_status').invoke(state, {});
    expect(result.code).toBe('OK');
    expect(result.data).toMatchObject({
      policyCount: 1,
      totalPremiumCents: policy.premiumCents,
      policies: [{ policyId: 'POL-TEST', cropId: 'corn' }],
      nonCropPolicies: [],
      nonCropPolicyCount: 0,
    });
  });

  test('get_wellbeing_status reports owner wellbeing state', () => {
    const base = buildStartingState(catalog);
    const state = {
      ...base,
      extendedSystems: {
        ...base.extendedSystems,
        wellbeing: {
          fatigue: 42,
          sleepDebt: 11,
          stress: 23,
          health: 91,
          consecutiveWorkDays: 5,
          workedHoursToday: 12,
        },
      },
    };
    const result = requireTool('get_wellbeing_status').invoke(state, {});
    expect(result.code).toBe('OK');
    expect(result.data).toMatchObject({
      fatigue: 42,
      stress: 23,
      sleepDebt: 11,
    });
  });

  test('get_coop_status reports equity, haircut and membership state', () => {
    const base = buildStartingState(catalog);
    const state = {
      ...base,
      extendedSystems: {
        ...base.extendedSystems,
        coop: {
          equityCents: 100_000,
          membershipShares: 2,
          cashPatronageCents: 3_000,
          capitalCallCents: 500,
          lastPatronageYearIndex: 1,
        },
      },
    };
    const result = requireTool('get_coop_status').invoke(state, {});
    expect(result.code).toBe('OK');
    expect(result.data).toMatchObject({
      equityCents: 100_000,
      equityValueCents: 85_000,
      haircutPct: 0.15,
      membershipShares: 2,
      cashPatronageCents: 3_000,
      capitalCallCents: 500,
      lastPatronageYearIndex: 1,
    });
  });
});

test('get_insurance_status decodes non-crop policies with status', async () => {
  const { encodeNonCropPolicy } = await import(
    '../../../src/farmbench/engine/non-crop-insurance.ts'
  );
  const base = buildStartingState(catalog);
  const record = {
    policyId: 'NC-1',
    sumInsuredCents: 1_000_000,
    rate: 0.05,
    renewalDay: 200,
    deductibleCents: 10_000,
    carriedCents: 800_000,
    requiredCents: 800_000,
  };
  const state = {
    ...base,
    programsState: {
      applications: [encodeNonCropPolicy(record)],
      funds: { 'noncrop_claims_NC-1': 2 },
    },
  };
  const result = requireTool('get_insurance_status').invoke(state, {});
  expect(result.code).toBe('OK');
  expect(result.data).toMatchObject({
    nonCropPolicyCount: 1,
    nonCropPolicies: [
      {
        policyId: 'NC-1',
        sumInsuredCents: 1_000_000,
        renewalDay: 200,
        claims: 2,
      },
    ],
  });
});

test('get_safety_status reports certifications and worker coverage', async () => {
  const run = await createRun({ seed: 'safety-certifications' });
  const result = requireTool('get_safety_status').invoke(run.state, {});
  expect(result.code).toBe('OK');
  expect(result.data).toMatchObject({
    requiredCertifications: [
      'sprayer_applicator',
      'cdl',
      'equipment_training',
      'wps_handler',
    ],
  });
  expect((result.data as { workers: readonly unknown[] }).workers.length).toBe(
    run.state.labour?.workers.length ?? 0,
  );
});

type DerivedRow = {
  fieldId: string;
  nectarWindow?: { enablingTool: string };
  vernalization?: { enablingTool: string };
  drainageRetention?: { enablingTool: string };
  populationBonusSplit?: { enablingTool: string };
  driftGeometry?: {
    windMs: number;
    windDirectionDeg: number;
    enablingTool: string;
  };
  etDemandMm?: number;
};

test('get_field_status publishes the same derived fields as buildObservation', async () => {
  const seed = 'e04-derived-fields';
  const run = await createRun({ seed });
  const observation = buildObservation(run.state, { seed });
  const result = requireTool('get_field_status').invoke(
    run.state,
    {},
    { seed },
  );
  expect(result.code).toBe('OK');
  const rows = (result.data as { fields: DerivedRow[] }).fields;
  expect(rows.length).toBeGreaterThan(0);
  let compared = 0;
  for (const row of rows) {
    const field = observation.fields.find(
      (candidate) => candidate.id === row.fieldId,
    );
    if (field === undefined) continue;
    expect(row.nectarWindow).toEqual(field.nectarWindow);
    expect(row.vernalization).toEqual(field.vernalization);
    expect(row.drainageRetention).toEqual(field.drainageRetention);
    expect(row.populationBonusSplit).toEqual(field.populationBonusSplit);
    expect(row.driftGeometry).toEqual(field.driftGeometry);
    compared += 1;
  }
  expect(compared).toBeGreaterThan(0);
});

test('get_field_status resolves weather through the shared seeded resolver', async () => {
  const seed = 'e04-seeded-weather';
  const run = await createRun({ seed });
  const expected = weatherForStateRead({
    seed,
    climate: run.state.climate,
    yearIndex: run.state.clock.yearIndex,
    day: run.state.clock.day,
  });
  const seeded = requireTool('get_field_status').invoke(
    run.state,
    {},
    { seed },
  );
  const unseeded = requireTool('get_field_status').invoke(run.state, {});
  const seededRow = (seeded.data as { fields: DerivedRow[] }).fields[0];
  const unseededRow = (unseeded.data as { fields: DerivedRow[] }).fields[0];
  expect(seededRow?.driftGeometry?.windMs).toBe(expected?.windMs ?? 0);
  expect(seededRow?.driftGeometry?.windDirectionDeg).toBe(
    expected?.windDirectionDeg ?? 0,
  );
  expect(unseededRow?.driftGeometry?.windMs).toBe(0);
  for (const row of (seeded.data as { fields: DerivedRow[] }).fields) {
    if (row.etDemandMm === undefined) continue;
    expect(row.etDemandMm).toBe(Math.round((expected?.et0Mm ?? 0) * 10) / 10);
  }
});

test('published enabling hints resolve to registered tools', async () => {
  const seed = 'e04-enabling-tools';
  const run = await createRun({ seed });
  const rows = (
    requireTool('get_field_status').invoke(run.state, {}, { seed }).data as {
      fields: DerivedRow[];
    }
  ).fields;
  for (const row of rows) {
    for (const readout of [
      row.nectarWindow,
      row.vernalization,
      row.drainageRetention,
      row.populationBonusSplit,
      row.driftGeometry,
    ]) {
      if (readout === undefined) continue;
      expect(findTool(readout.enablingTool.split(' ')[0] ?? '')).toBeDefined();
    }
  }
  const nutrient = requireTool('get_nutrient_status').invoke(run.state, {});
  const enablingTool = (nutrient.data as { enablingTool: string }).enablingTool;
  expect(findTool(enablingTool)).toBeDefined();
});

test('get_nutrient_status publishes state-derived sufficiency bands', async () => {
  const run = await createRun({ seed: 'e04-sufficiency' });
  const field = run.state.fields[0];
  if (field === undefined) throw new Error('missing field');
  const result = requireTool('get_nutrient_status').invoke(run.state, {
    fieldId: field.id,
  });
  expect(result.code).toBe('OK');
  const sufficiency = (
    result.data as {
      sufficiency: {
        nitrogen: string;
        phosphorus: string;
        potassium: string;
        profile?: { limitingNutrient: string };
      };
    }
  ).sufficiency;
  for (const band of [
    sufficiency.nitrogen,
    sufficiency.phosphorus,
    sufficiency.potassium,
  ]) {
    expect(['deficient', 'pH limited', 'adequate', 'excessive']).toContain(
      band,
    );
  }
  if (sufficiency.profile !== undefined) {
    expect(sufficiency.profile.limitingNutrient).toBeTruthy();
  }
  // Opening inventory carries no P/K stock: the next useful tool is the order
  // desk, not the spreader.
  expect((result.data as { enablingTool: string }).enablingTool).toBe(
    'order_input',
  );
  const stocked = {
    ...run.state,
    inventory: [
      ...run.state.inventory,
      {
        id: 'LOT-P2O5-TEST',
        productId: 'fertilizer-p2o5',
        quantity: 1_000,
        unit: 'lb',
        valueCents: 60_000,
      },
    ],
  };
  const stockedResult = requireTool('get_nutrient_status').invoke(stocked, {
    fieldId: field.id,
  });
  expect((stockedResult.data as { enablingTool: string }).enablingTool).toBe(
    'fertilise_field',
  );
});

test('night labor and safety status share one resolved weather authority', async () => {
  const { createLaborSystem } = await import(
    '../../../src/farmbench/engine/labor-system.ts'
  );
  const { heatInjuryFactor } = await import(
    '../../../src/farmbench/engine/safety-system.ts'
  );
  const seed = 'farmbench';
  const base = buildStartingState(catalog);
  const night = { ...base, clock: { ...base.clock, phase: 'night' as const } };
  createLaborSystem().run(night, { completedClock: night.clock, seed });
  const resolved = weatherForStateRead({
    seed,
    climate: night.climate,
    yearIndex: night.clock.yearIndex,
    day: night.clock.day,
  });
  const status = requireTool('get_safety_status').invoke(night, {}, { seed });
  expect(status.code).toBe('OK');
  expect((status.data as { heatFactor: number }).heatFactor).toBe(
    heatInjuryFactor(resolved?.tMaxC ?? Number.NaN),
  );
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(buildStartingState).not.toBeAny();
expectTypeOf(createInsurancePolicy).not.toBeAny();
expectTypeOf(findTool).not.toBeAny();
expectTypeOf(loadCatalogBundle).not.toBeAny();
