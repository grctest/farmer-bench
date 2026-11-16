/** Observe status readers must report real farm state, never fabricated zeros. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { createInsurancePolicy } from '../../../src/farmbench/engine/insurance-engine.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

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
  const { createRun } = await import('../../../src/farmbench/engine/facade.ts');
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

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(buildStartingState).not.toBeAny();
expectTypeOf(createInsurancePolicy).not.toBeAny();
expectTypeOf(findTool).not.toBeAny();
expectTypeOf(loadCatalogBundle).not.toBeAny();
