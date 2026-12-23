/** Crop care expansion: tillage policy, beneficials, cover termination and crop budgets. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  BENEFICIAL_PROFILES,
  beneficialFieldFactor,
} from '../../../src/farmbench/engine/beneficials.ts';
import {
  applyFieldOperationCompletion,
  applySprayWorkOrder,
} from '../../../src/farmbench/engine/crop-operations.ts';
import {
  cropPlanBudget,
  latestCropPlan,
  recordCropPlan,
} from '../../../src/farmbench/engine/crop-plan.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { accountBalanceCents } from '../../../src/farmbench/engine/ledger.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { WorkOrderState } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import {
  TILLAGE_POLICIES,
  tillagePolicyFor,
} from '../../../src/farmbench/engine/tillage-policy.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

const catalog = await loadCatalogBundle();

// @lat: [[unit-engine#Engine unit tests#crop care expansion]]
describe('crop care expansion', () => {
  test('tillage policy defaults to legacy conventional and changes residue on till', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    expect(field).toBeDefined();
    if (field === undefined) throw new TypeError('no field');
    expect(tillagePolicyFor(field)).toBe(TILLAGE_POLICIES.conventional);

    const residue = 1000;
    const order = {
      id: 'WO-TILL-TEST',
      operation: 'till',
      fieldId: field.id,
      acres: field.acres,
      status: 'complete',
      effectData: undefined,
    } as unknown as WorkOrderState;
    const convention = applyFieldOperationCompletion(
      { ...base, fields: [{ ...field, residueKgHa: residue }] },
      order,
      base.clock,
    );
    const noTill = applyFieldOperationCompletion(
      {
        ...base,
        fields: [
          {
            ...field,
            residueKgHa: residue,
            tillageSystem: 'no_till' as const,
          },
        ],
      },
      order,
      base.clock,
    );
    const conventionalResidue = convention.fields[0]?.residueKgHa ?? 0;
    const noTillResidue = noTill.fields[0]?.residueKgHa ?? 0;
    expect(noTillResidue).toBeGreaterThan(conventionalResidue);
    expect(conventionalResidue).toBe(residue * 0.5);

    // Failed stands keep the legacy 0.3 clearing factor under conventional.
    const failedField = {
      ...field,
      residueKgHa: residue,
      cropStand: {
        ...(field.cropStand as unknown as Record<string, unknown>),
        cropId: 'corn',
        stage: 'failed',
      },
    } as unknown as typeof field;
    const failedOut = applyFieldOperationCompletion(
      { ...base, fields: [failedField] },
      order,
      base.clock,
    );
    expect(failedOut.fields[0]?.residueKgHa).toBeCloseTo(residue * 0.3, 6);
  });

  test('beneficial releases are bounded, costly and suppress pest damage', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new TypeError('no field');
    const clock = { ...base.clock, yearIndex: 1, day: 20 };
    const before = beneficialFieldFactor(field, clock);
    expect(before).toBe(1);
    const withRelease = {
      ...base,
      fields: [
        {
          ...field,
          beneficials: [
            {
              id: 'B-1',
              beneficialId: 'lady_beetle' as const,
              releasedYearIndex: 1,
              releasedDay: 1,
              untilDay: 40,
            },
          ],
        },
      ],
    };
    const factor = beneficialFieldFactor(withRelease.fields[0] ?? field, clock);
    expect(factor).toBeLessThan(1);
    expect(factor).toBeGreaterThanOrEqual(0.4);
    expect(BENEFICIAL_PROFILES.lady_beetle.targetPestIds).toContain(
      'soybean_aphid',
    );
    const expired = beneficialFieldFactor(withRelease.fields[0] ?? field, {
      ...clock,
      day: 41,
    });
    expect(expired).toBe(1);
  });

  test('selective spray preserves beneficials while insecticide removes them', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new TypeError('no field');
    const clock = { ...base.clock, yearIndex: 1, day: 20 };
    const withBeneficials = {
      ...base,
      inventory: [
        {
          id: 'L-SPRAY',
          productId: 'herbicide-broadleaf',
          quantity: 50,
          unit: 'L' as const,
          valueCents: 500,
        },
      ],
      fields: [
        {
          ...field,
          beneficials: [
            {
              id: 'B-1',
              beneficialId: 'lacewing' as const,
              releasedYearIndex: 1,
              releasedDay: 1,
              untilDay: 40,
            },
          ],
        },
      ],
    };
    const order = {
      id: 'WO-SPRAY-TEST',
      operation: 'spray',
      fieldId: field.id,
      acres: field.acres,
      status: 'complete',
    } as unknown as Parameters<typeof applySprayWorkOrder>[1];
    const next = applySprayWorkOrder(
      withBeneficials,
      order,
      {
        kind: 'spray_field',
        productId: 'herbicide-broadleaf',
        rateLPerAcre: 1,
      },
      clock,
    );
    expect((next.fields[0]?.beneficials ?? []).length).toBe(1);
    const insecticideState = {
      ...withBeneficials,
      inventory: [
        {
          ...withBeneficials.inventory[0]!,
          productId: 'insecticide-generic',
        },
      ],
    };
    const insecticide = applySprayWorkOrder(
      insecticideState,
      { ...order, id: 'WO-INSECTICIDE' },
      {
        kind: 'spray_field',
        productId: 'insecticide-generic',
        rateLPerAcre: 0.5,
      },
      clock,
    );
    expect((insecticide.fields[0]?.beneficials ?? []).length).toBe(0);
  });

  test('an over-applied spray posts the uncovered litres as a payable', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new TypeError('no field');
    const state = {
      ...base,
      inventory: [
        {
          id: 'L-SPRAY',
          productId: 'herbicide-broadleaf',
          quantity: 10,
          unit: 'L' as const,
          valueCents: 1_000,
        },
      ],
    };
    const order = {
      id: 'WO-SPRAY-SHORT',
      operation: 'spray',
      fieldId: field.id,
      acres: 10,
      status: 'complete',
    } as unknown as Parameters<typeof applySprayWorkOrder>[1];
    const next = applySprayWorkOrder(
      state,
      order,
      {
        kind: 'spray_field',
        productId: 'herbicide-broadleaf',
        rateLPerAcre: 1,
        overapplyPct: 0.2,
      },
      base.clock,
    );
    // 12 L applied against 10 L on hand: 2 L at 100 c/L become a payable.
    expect(
      accountBalanceCents(next.ledger, 'accounts_payable') -
        accountBalanceCents(state.ledger, 'accounts_payable'),
    ).toBe(200);
    expect(accountBalanceCents(next.ledger, 'inventory')).toBe(
      accountBalanceCents(state.ledger, 'inventory') - 1_000,
    );
    expect(
      next.inventory.filter(
        (lot) => lot.productId === 'herbicide-broadleaf',
      ),
    ).toHaveLength(0);
  });

  test('a never-calibrated sprayer over-applies on a single-tick completion', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new TypeError('no field');
    const sprayer = base.machinery.machines.find(
      (machine) => machine.equipmentId?.includes('sprayer') === true,
    );
    if (sprayer === undefined) throw new TypeError('no sprayer');
    const { calibrationDays: _dropped, ...neverCalibrated } = sprayer;
    const state = {
      ...base,
      machinery: {
        machines: base.machinery.machines.map((machine) =>
          machine.machineId === sprayer.machineId
            ? neverCalibrated
            : machine,
        ),
      },
      inventory: [
        {
          id: 'L-SPRAY',
          productId: 'herbicide-broadleaf',
          quantity: 100,
          unit: 'L' as const,
          valueCents: 10_000,
        },
      ],
    };
    const order = {
      id: 'WO-SPRAY-CAL',
      operation: 'spray',
      fieldId: field.id,
      acres: 10,
      machineId: sprayer.machineId,
      status: 'complete',
    } as unknown as Parameters<typeof applySprayWorkOrder>[1];
    const next = applySprayWorkOrder(
      state,
      order,
      {
        kind: 'spray_field',
        productId: 'herbicide-broadleaf',
        rateLPerAcre: 1,
      },
      base.clock,
    );
    // No stamped overapplyPct and no calibration stamp: the pass still settles
    // at the over-applied rate instead of the nominal 10 L.
    const left =
      next.inventory.find(
        (lot) => lot.productId === 'herbicide-broadleaf',
      )?.quantity ?? 0;
    expect(100 - left).toBeGreaterThan(10);
  });

  test('a no-till field refuses new till work orders', async () => {
    const run = await createRun({ seed: 'tillage-conflict' });
    const session = createSession(run);
    const fieldId = session.run.state.fields[0]?.id ?? 'F-001';
    const set = await invokeTool(session, 'set_tillage_system', {
      fieldId,
      tillageSystem: 'no_till',
    });
    expect(set.code).toBe('OK');
    const start = await invokeTool(session, 'start_work_order', {
      operation: 'till',
      fieldId,
    });
    expect(start.code).toBe('TILLAGE_SYSTEM_CONFLICT');
  });

  test('terminating a cover stand banks nitrogen into the soil', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new TypeError('no field');
    const nitrogenBefore = field.soil.nitrogenKgHa;
    const withCover = {
      ...base,
      fields: [
        {
          ...field,
          forageKgHa: 2000,
          cropStand: {
            ...(field.cropStand as unknown as Record<string, unknown>),
            cropId: 'cover_mix',
            stage: 'vegetative',
          },
        } as unknown as typeof field,
      ],
    };
    const order = {
      id: 'WO-TERMINATE-COVER',
      operation: 'terminate_cover',
      fieldId: field.id,
      acres: field.acres,
      status: 'complete',
      effectData: { kind: 'terminate_crop' },
    } as unknown as WorkOrderState;
    const next = applyFieldOperationCompletion(withCover, order, base.clock);
    expect(next.fields[0]?.cropStand).toBeUndefined();
    expect(next.fields[0]?.soil.nitrogenKgHa ?? 0).toBeGreaterThan(
      nitrogenBefore,
    );
  });

  test('crop plans are agent-authored records with transparent budgets', () => {
    const base = buildStartingState(catalog);
    const fieldId = base.fields[0]?.id ?? 'F-001';
    const result = recordCropPlan(
      base,
      {
        fieldId,
        cropId: 'corn',
        plannedAcres: 100,
        targetYieldBuPerAcre: 180,
        seedCostCentsPerAcre: 3000,
        fertilizerCostCentsPerAcre: 4000,
        chemicalCostCentsPerAcre: 2000,
        expectedPriceCentsPerBu: 600,
      },
      base.clock,
    );
    expect(result.ok).toBe(true);
    if (!result.ok) throw new TypeError('plan failed');
    const budget = cropPlanBudget(result.plan);
    expect(budget.costCentsPerAcre).toBe(9000);
    expect(budget.totalCostCents).toBe(900_000);
    expect(budget.expectedRevenueCents).toBe(10_800_000);
    expect(budget.breakEvenCentsPerBu).toBe(50);
    expect(latestCropPlan(result.state, fieldId)?.id).toBe(result.plan.id);
  });

  test('crop plan and tillage tools are reachable through the dispatcher', async () => {
    const run = await createRun({ seed: 'crop-care-tools' });
    const session = createSession(run);
    const fieldId = session.run.state.fields[0]?.id ?? 'F-001';
    const tillage = await invokeTool(session, 'set_tillage_system', {
      fieldId,
      tillageSystem: 'strip_till',
    });
    expect(tillage.code).toBe('OK');
    const plan = await invokeTool(session, 'record_crop_plan', {
      fieldId,
      cropId: 'soybean',
      plannedAcres: 50,
      targetYieldBuPerAcre: 55,
      seedCostCentsPerAcre: 2000,
      fertilizerCostCentsPerAcre: 500,
      chemicalCostCentsPerAcre: 1500,
      expectedPriceCentsPerBu: 1200,
    });
    expect(plan.code).toBe('OK');
    const budget = await invokeTool(session, 'get_field_budget', { fieldId });
    expect(budget.code).toBe('OK');
    expect(
      (budget.data as { budget?: { breakEvenCentsPerBu: number } }).budget
        ?.breakEvenCentsPerBu,
    ).toBe(73);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(tillagePolicyFor).not.toBeAny();
expectTypeOf(beneficialFieldFactor).not.toBeAny();
expectTypeOf(cropPlanBudget).not.toBeAny();
