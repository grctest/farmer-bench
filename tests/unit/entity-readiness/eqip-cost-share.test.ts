/** Entity-readiness regressions for the EQIP cost-share programme (EQ-01..EQ-12). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  eqipCoverCropRateCentsPerAcre,
  eqipReimbursementLagDays,
} from '../../../src/farmbench/engine/calibrated-finance.ts';
import { statusNoticesNight } from '../../../src/farmbench/engine/finance/compliance-night.ts';
import type { FinanceNightContext } from '../../../src/farmbench/engine/finance/night-context.ts';
import { postLedgerEntry } from '../../../src/farmbench/engine/ledger.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  createWorkOrder,
  type WorkOrderState,
} from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#eqip-cost-share]]
const catalog = await loadCatalogBundle();
const PRACTICE = 'cover_crop';

interface ToolResult {
  readonly state: FarmState;
  readonly code: string;
  readonly data: unknown;
}

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
): ToolResult {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`${name} is not registered`);
  return tool.invoke(state, args, {
    seed: 'eqip-cost-share-regression',
    catalog,
  }) as ToolResult;
}

function dataOf(result: ToolResult): Record<string, unknown> {
  return typeof result.data === 'object' && result.data !== null
    ? (result.data as Record<string, unknown>)
    : {};
}

function base(): FarmState {
  const state = buildStartingState(catalog);
  return {
    ...state,
    workOrders: [],
    programsState: { applications: [], funds: {} },
  };
}

function firstField(state: FarmState) {
  const field = state.fields[0];
  if (field === undefined) throw new Error('starting state has no field');
  return field;
}

function completedOrder(
  id: string,
  fieldId: string,
  operation: 'plant' | 'fertilize' | 'till' | 'terminate_cover',
  practice?: string,
  createdDay = 1,
): WorkOrderState {
  const order = createWorkOrder({
    id,
    operation,
    fieldId,
    acres: 1,
    ...(practice === undefined ? {} : { practice }),
    plan: {
      passes: 1,
      distanceKm: 1,
      fieldEfficiency: 1,
      areaRateHaH: 1,
      areaRateAcH: 1,
      timeHours: 1,
    },
    createdTick: (createdDay - 1) * 4,
  });
  return { ...order, status: 'complete', progressPct: 100 };
}

function preapprovedEqip(
  state: FarmState,
  practice: string,
  day = 1,
): FarmState {
  const field = firstField(state);
  const clock = { ...state.clock, day, ticks: (day - 1) * 4 };
  const result = invoke(
    'apply_eqip_preapproval',
    { ...state, clock, workOrders: [] },
    { fieldId: field.id, practice },
  );
  expect(result.code).toBe('OK');
  return { ...result.state, workOrders: state.workOrders };
}

describe('EQIP entity readiness', () => {
  test('EQ-01: the live lag is the published band midpoint, not the band minimum', () => {
    const state = preapprovedEqip(base(), PRACTICE, 5);
    const field = firstField(state);
    const worked: FarmState = {
      ...state,
      clock: { ...state.clock, day: 10, ticks: 36 },
      workOrders: [completedOrder('WO-LAG', field.id, 'plant', undefined, 10)],
    };
    const claim = invoke('apply_grant', worked, {
      programId: 'eqip',
      fieldId: field.id,
      practice: PRACTICE,
      acres: field.acres,
    });
    expect(claim.code).toBe('OK');
    const data = dataOf(claim);
    expect(data['reimbursementLagDays']).toBe(eqipReimbursementLagDays());
    expect(data['reimbursementLagDays']).toBe(90);
    expect(data['dueDay']).toBe(10 + eqipReimbursementLagDays());
  });

  test('EQ-02: only practice-matching work orders and eligible accounts price the share', () => {
    const field = firstField({ ...base() });
    const seedState = base();
    const withSeedExpense = postLedgerEntry(
      seedState.ledger,
      seedState.clock,
      'Crop seed use cover_mix (work order WO-PRACTICE)',
      [
        { accountId: 'seed', direction: 'debit', amountCents: 40_000 },
        { accountId: 'cash', direction: 'credit', amountCents: 40_000 },
      ],
    );
    const positive = preapprovedEqip(
      {
        ...seedState,
        ledger: withSeedExpense,
        workOrders: [
          completedOrder('WO-PRACTICE', field.id, 'plant', PRACTICE),
        ],
      },
      PRACTICE,
    );
    const paid = invoke('apply_grant', positive, {
      programId: 'eqip',
      fieldId: field.id,
      practice: PRACTICE,
      acres: field.acres,
    });
    expect(paid.code).toBe('OK');
    expect(dataOf(paid)['paymentCents']).toBe(
      Math.min(
        Math.round(40_000 * 0.5),
        field.acres * eqipCoverCropRateCentsPerAcre(),
      ),
    );

    // An unrelated work order (wrong practice) must not evidence the claim.
    const unrelated = preapprovedEqip(
      {
        ...seedState,
        workOrders: [
          completedOrder(
            'WO-UNRELATED',
            field.id,
            'fertilize',
            'nutrient_management',
          ),
        ],
      },
      PRACTICE,
    );
    const rejected = invoke('apply_grant', unrelated, {
      programId: 'eqip',
      fieldId: field.id,
      practice: PRACTICE,
      acres: field.acres,
    });
    expect(rejected.code).toBe('VALIDATION_ERROR');
    expect(dataOf(rejected)['enablingTool']).toBe('start_work_order');
  });

  test('EQ-03: preapproval refused after work; claim rejects work before the approval day', () => {
    const baseState = base();
    const field = firstField(baseState);
    const worked: FarmState = {
      ...baseState,
      clock: { ...baseState.clock, day: 21, ticks: 80 },
      workOrders: [
        { ...completedOrder('WO-LATE', field.id, 'plant'), createdTick: 76 },
      ],
    };
    const retro = invoke('apply_eqip_preapproval', worked, {
      fieldId: field.id,
      practice: PRACTICE,
    });
    expect(retro.code).toBe('PRACTICE_BEFORE_APPROVAL');

    const preapproval = preapprovedEqip(baseState, PRACTICE, 10);
    const sameState: FarmState = {
      ...preapproval,
      clock: { ...preapproval.clock, day: 21, ticks: 80 },
      workOrders: [
        { ...completedOrder('WO-ON-TIME', field.id, 'plant'), createdTick: 76 },
      ],
    };
    const paid = invoke('apply_grant', sameState, {
      programId: 'eqip',
      fieldId: field.id,
      practice: PRACTICE,
      acres: field.acres,
    });
    expect(paid.code).toBe('OK');

    // A legacy marker that records a later approval day cannot underwrite
    // work that began earlier.
    const fabricated: FarmState = {
      ...baseState,
      clock: { ...baseState.clock, day: 30, ticks: 116 },
      workOrders: [
        { ...completedOrder('WO-EARLY', field.id, 'plant'), createdTick: 40 },
      ],
      programsState: {
        applications: [`eqip_preapproval:0:${field.id}:${PRACTICE}:30`],
        funds: {},
      },
    };
    const outOfOrder = invoke('apply_grant', fabricated, {
      programId: 'eqip',
      fieldId: field.id,
      practice: PRACTICE,
      acres: field.acres,
    });
    expect(outOfOrder.code).toBe('PRACTICE_BEFORE_APPROVAL');
  });

  test('EQ-06: conservation gate is year-scoped and covers multiple violation kinds', () => {
    const withViolation = (
      state: FarmState,
      violationYearIndex: number,
      kind: 'manure_runoff' | 'crp_planting',
    ): FarmState =>
      ({
        ...state,
        extendedSystems: {
          ...(state.extendedSystems ?? {}),
          compliance: {
            ...(state.extendedSystems?.compliance ?? { filings: 0 }),
            violations: [
              {
                id: `V-${kind}`,
                kind,
                yearIndex: violationYearIndex,
                day: 5,
                inspected: false,
              },
            ],
          },
        },
      }) as unknown as FarmState;

    const currentClean = preapprovedEqip(base(), PRACTICE);
    const field = firstField(currentClean);
    const currentManure = withViolation(currentClean, 0, 'manure_runoff');
    const blocked = invoke(
      'apply_grant',
      {
        ...currentManure,
        workOrders: [
          completedOrder('WO-CONS', field.id, 'plant', undefined, 1),
        ],
      },
      {
        programId: 'eqip',
        fieldId: field.id,
        practice: PRACTICE,
        acres: field.acres,
      },
    );
    expect(blocked.code).toBe('CONSERVATION_NONCOMPLIANCE');

    const yearOne = base();
    const oldBase: FarmState = {
      ...yearOne,
      clock: { ...yearOne.clock, yearIndex: 1, day: 1, ticks: 1460 },
    };
    const oldClean = preapprovedEqip(oldBase, PRACTICE);
    const oldField = firstField(oldClean);
    const oldCrp = withViolation(oldClean, 0, 'crp_planting');
    const allowed = invoke(
      'apply_grant',
      {
        ...oldCrp,
        workOrders: [
          {
            ...completedOrder('WO-OLD', oldField.id, 'plant', undefined, 1),
            createdTick: 1460,
          },
        ],
      },
      {
        programId: 'eqip',
        fieldId: oldField.id,
        practice: PRACTICE,
        acres: oldField.acres,
      },
    );
    expect(allowed.code).toBe('OK');
  });

  test('EQ-07: unknown practices are refused with the allowlist', () => {
    const state = base();
    const field = firstField(state);
    const approval = invoke('apply_eqip_preapproval', state, {
      fieldId: field.id,
      practice: 'anything',
    });
    expect(approval.code).toBe('VALIDATION_ERROR');
    expect(dataOf(approval)['allowedPractices']).toContain('cover_crop');
  });

  test('EQ-08: paid EQIP claims emit no pending-application notice', () => {
    const state = base();
    const withClaim: FarmState = {
      ...state,
      programsState: {
        applications: ['eqip:F-001:cover_crop:0'],
        funds: { eqip_paid: { eqip_paid: 1 } as unknown as number },
      },
    };
    const ctx = {
      clock: state.clock,
      seed: 'eqip-cost-share-regression',
      inspectionProbability: 0,
    } as FinanceNightContext;
    const after = statusNoticesNight(withClaim, ctx);
    expect(
      after.notices.some(
        (notice) => notice.code === 'PROGRAM_APPLICATION_PENDING',
      ),
    ).toBe(false);
    const pending: FarmState = {
      ...state,
      programsState: {
        applications: ['arc_plc:PLC:corn'],
        funds: {},
      },
    };
    const withPending = statusNoticesNight(pending, ctx);
    expect(
      withPending.notices.some(
        (notice) => notice.code === 'PROGRAM_APPLICATION_PENDING',
      ),
    ).toBe(true);
  });

  test('EQ-09: caller-declared cost and missing preapproval use specific engine codes', () => {
    const state = preapprovedEqip(base(), PRACTICE);
    const field = firstField(state);
    const worked: FarmState = {
      ...state,
      workOrders: [completedOrder('WO-COST', field.id, 'plant')],
    };
    const declared = invoke('apply_grant', worked, {
      programId: 'eqip',
      fieldId: field.id,
      practice: PRACTICE,
      acres: field.acres,
      declaredCostCents: 12_345,
    });
    expect(declared.code).toBe('CALLER_COST_REJECTED');
    expect(dataOf(declared)['ignoredArgs']).toContain('declaredCostCents');

    const unapproved = invoke('apply_grant', base(), {
      programId: 'eqip',
      fieldId: field.id,
      practice: PRACTICE,
      acres: field.acres,
    });
    expect(unapproved.code).toBe('PREAPPROVAL_REQUIRED');
    expect(dataOf(unapproved)['enablingTool']).toBe('apply_eqip_preapproval');
  });

  test('EQ-10: CRP conflict is scoped to the claimed field parcel', () => {
    const state = preapprovedEqip(base(), PRACTICE);
    const field = firstField(state);
    const worked: FarmState = {
      ...state,
      workOrders: [completedOrder('WO-PARCEL', field.id, 'plant')],
    };
    const otherParcel: FarmState = {
      ...worked,
      programsState: {
        applications: [
          ...(worked.programsState?.applications ?? []),
          'crp:crp_ready_strip_35',
        ],
        funds: worked.programsState?.funds ?? {},
      },
    };
    const allowed = invoke('apply_grant', otherParcel, {
      programId: 'eqip',
      fieldId: field.id,
      practice: PRACTICE,
      acres: field.acres,
    });
    expect(allowed.code).toBe('OK');

    const sameParcel: FarmState = {
      ...worked,
      programsState: {
        applications: [
          ...(worked.programsState?.applications ?? []),
          `crp:${field.parcelId}`,
        ],
        funds: worked.programsState?.funds ?? {},
      },
    };
    const blocked = invoke('apply_grant', sameParcel, {
      programId: 'eqip',
      fieldId: field.id,
      practice: PRACTICE,
      acres: field.acres,
    });
    expect(blocked.code).toBe('PROGRAM_CONFLICT');
  });

  test('EQ-11: cumulative acreage caps a second practice claim on the same field', () => {
    const seed = base();
    const field = firstField(seed);
    const first = preapprovedEqip(seed, PRACTICE);
    const second = preapprovedEqip(first, 'nutrient_management');
    const worked: FarmState = {
      ...second,
      workOrders: [
        completedOrder('WO-CC', field.id, 'plant'),
        completedOrder('WO-NM', field.id, 'fertilize'),
      ],
    };
    const paid = invoke('apply_grant', worked, {
      programId: 'eqip',
      fieldId: field.id,
      practice: PRACTICE,
      acres: 30,
    });
    expect(paid.code).toBe('OK');
    const over = invoke('apply_grant', paid.state, {
      programId: 'eqip',
      fieldId: field.id,
      practice: 'nutrient_management',
      acres: 20,
    });
    expect(over.code).toBe('VALIDATION_ERROR');
    expect(dataOf(over)['remainingAcres']).toBe(10);
  });

  test('EQ-12/EQ-04: get_programs decodes EQIP state and marks allocation advisory', () => {
    const state = base();
    const field = firstField(state);
    const readout = invoke('get_programs', state, {});
    const data = dataOf(readout);
    const eqip = data['eqip'] as {
      fields: { fieldId: string; enablingTool: string | null }[];
    };
    expect(
      eqip.fields.find((entry) => entry.fieldId === field.id)?.enablingTool,
    ).toBe('apply_eqip_preapproval');
    expect((data['allocation'] as { advisoryOnly: boolean }).advisoryOnly).toBe(
      true,
    );
  });

  test('EQ-05: degraded infrastructure scales the EQIP eligible cost', () => {
    const seed = base();
    const field = firstField(seed);
    const degraded: FarmState = {
      ...preapprovedEqip(seed, PRACTICE),
      workOrders: [completedOrder('WO-INFRA', field.id, 'plant')],
      extendedSystems: {
        ...(seed.extendedSystems ?? {}),
        infrastructure: {
          assets: [
            {
              id: 'ASSET-DITCH',
              kind: 'ditch',
              fieldId: field.id,
              conditionPct: 0,
              dueDay: 100,
              repairCostCents: 1000,
              failed: true,
            },
          ],
        },
      },
    } as unknown as FarmState;
    const claim = invoke('apply_grant', degraded, {
      programId: 'eqip',
      fieldId: field.id,
      practice: PRACTICE,
      acres: field.acres,
    });
    expect(claim.code).toBe('OK');
    const data = dataOf(claim);
    const factor = data['infrastructureServiceFactor'] as number;
    expect(factor).toBeLessThan(1);
    const fullFallback = Math.round(
      field.acres * eqipCoverCropRateCentsPerAcre(),
    );
    expect(data['paymentCents']).toBeLessThan(Math.round(fullFallback * 0.5));
  });
});
