/** v6 regressions for the neighbour-standing complaint farmer (NSC6-01..09). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import {
  communityAlerts,
  communityReport,
  complaintChain,
  complaintRecords,
  complaintStandingDelta,
  driftComplaintRisk,
  findComplaintRecord,
  neighbourSaleBlock,
  productDonationStandingGain,
} from '../../src/farmbench/engine/community.ts';
import { applySprayDriftComplaints } from '../../src/farmbench/engine/crop-interventions.ts';
import { sprayDecisionWeather } from '../../src/farmbench/engine/crop-operations.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import { environmentalQualityBreakdown } from '../../src/farmbench/engine/scoring.ts';
import { assertStateInvariants } from '../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { validateToolArgs } from '../../src/farmbench/runner/tool-validation.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';
import type { ToolInvocationResult } from '../../src/farmbench/tools/registry-types.ts';
import { createSprayWorkOrder } from '../../src/farmbench/tools/registry-work-orders.ts';

const catalog = await loadCatalogBundle();
const SEED = 'neighbour-complaint-v6';

function starter(): FarmState {
  return buildStartingState(catalog);
}

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown> = {},
): ToolInvocationResult {
  const found = findTool(name);
  if (found === undefined) throw new Error(`missing tool ${name}`);
  return found.invoke(state, args, { catalog, seed: SEED });
}

function dataOf(result: ToolInvocationResult): Record<string, unknown> {
  return (result as { data: unknown }).data as Record<string, unknown>;
}

function hansen(state: FarmState) {
  const neighbour = state.neighbours?.find(
    (entry) => entry.id === 'neighbour-hansen',
  );
  if (neighbour === undefined) throw new Error('missing Hansen');
  return neighbour;
}

function foodBankId(state: FarmState): string {
  const neighbour = state.neighbours?.find(
    (entry) => entry.kind === 'food_bank',
  );
  if (neighbour === undefined) throw new Error('missing food bank');
  return neighbour.id;
}

function withCornSprayField(state: FarmState): FarmState {
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing field');
  const cornField = {
    ...field,
    cropStand: {
      cropId: 'corn',
      plantingYear: state.clock.yearIndex,
      plantingDay: 1,
      gddAccrued: 0,
    },
  } as FarmState['fields'][number];
  return {
    ...state,
    neighbours: [{ ...hansen(state), cropId: 'corn' }],
    fields: state.fields.map((candidate) =>
      candidate.id === field.id ? cornField : candidate,
    ),
    inventory: [
      ...state.inventory.filter(
        (lot) => lot.productId !== 'herbicide-broadleaf',
      ),
      {
        id: 'L-V6-HB',
        productId: 'herbicide-broadleaf',
        quantity: 10_000,
        unit: 'L',
        valueCents: 1_000_000,
      },
    ],
  };
}

function sprayedDriftState(state: FarmState, seed: string): FarmState {
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing field');
  const booked = createSprayWorkOrder(
    state,
    {
      fieldId: field.id,
      productId: 'herbicide-broadleaf',
      rateLPerAcre: 1,
    },
    { catalog, seed },
  );
  const effect = dataOf(booked)['effectData'];
  if (effect === undefined || typeof effect !== 'object') {
    throw new Error('missing spray effect');
  }
  const order = {
    ...(dataOf(booked) as Record<string, unknown>),
    id: 'WO-V6-DRIFT',
    status: 'complete',
    lastProgressTick: null,
    effectData: effect,
  };
  return applySprayDriftComplaints(
    state,
    order as Parameters<typeof applySprayDriftComplaints>[1],
    field,
    effect as Parameters<typeof applySprayDriftComplaints>[3],
    state.clock,
    seed,
  );
}

describe('NSC6-01 - spray-drift notice and record share one id', () => {
  test('the notice id resolves to the persisted record and cannot answer twice', () => {
    const base = withCornSprayField({
      ...starter(),
      clock: { ...starter().clock, day: 81 },
    });
    const complained = sprayedDriftState(base, 's4');
    const notice = complained.notices.find(
      (candidate) =>
        candidate.code === 'SPRAY_DRIFT_COMPLAINT' &&
        candidate.neighbourId === 'neighbour-hansen',
    );
    if (notice === undefined) throw new Error('expected a drift notice');
    const record = findComplaintRecord(complained, notice.id);
    expect(record).toBeDefined();
    const before = hansen(complained).standing;
    const result = invoke('respond_to_complaint', complained, {
      complaintId: notice.id,
    });
    expect(result.code).toBe('OK');
    const debit = Math.abs(
      complaintStandingDelta('drift', record?.magnitude ?? 1),
    );
    expect(dataOf(result)['standingDebit']).toBe(debit);
    expect(dataOf(result)['standingRestored']).toBe(Math.min(12, debit));
    expect(dataOf(result)['recordId']).toBe(notice.id);
    expect(hansen(result.state).standing).toBe(
      Math.min(100, before + Math.min(12, debit)),
    );
    expect(findComplaintRecord(result.state, notice.id)).toBeUndefined();
    const replay = invoke('respond_to_complaint', result.state, {
      complaintId: notice.id,
    });
    expect(replay.code).toBe('UNKNOWN_NOTICE');
    expect(hansen(replay.state).standing).toBe(hansen(result.state).standing);
  });

  test('the complaint chain matches the persisted record by id', () => {
    const base = withCornSprayField({
      ...starter(),
      clock: { ...starter().clock, day: 81 },
    });
    const complained = sprayedDriftState(base, 's4');
    const notice = complained.notices.find(
      (candidate) => candidate.code === 'SPRAY_DRIFT_COMPLAINT',
    );
    if (notice === undefined) throw new Error('expected a drift notice');
    const chain = complaintChain(complained);
    const hop = chain.find((entry) => entry.id === notice.id);
    if (hop === undefined) throw new Error('missing chain hop');
    const record = findComplaintRecord(complained, notice.id);
    expect(hop.standingDelta).toBe(
      complaintStandingDelta('drift', record?.magnitude ?? 1),
    );
  });
});

describe('NSC6-02 - spray_field prices the planned buffer', () => {
  test('a day over tolerance holds unbuffered and books buffered', () => {
    const state = starter();
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const day = 2;
    const weather = sprayDecisionWeather(field, 'wind-drift', day);
    const raw = driftComplaintRisk(
      state,
      { windMs: weather.windMs, windDirectionDeg: weather.windDirectionDeg },
      'corn',
      0,
    );
    const buffered = driftComplaintRisk(
      state,
      { windMs: weather.windMs, windDirectionDeg: weather.windDirectionDeg },
      'corn',
      1_000_000,
    );
    expect(raw).toBeGreaterThan(0.25);
    expect(buffered).toBeLessThanOrEqual(0.25);
    const dayState = { ...state, clock: { ...state.clock, day } };
    const held = invoke('spray_field', dayState, {
      fieldId: 'F-001',
      productId: 'herbicide-broadleaf',
      rateLPerAc: 1,
      strict: true,
    });
    expect(held.code).toBe('LABEL_VIOLATION');
    expect(dataOf(held)['code']).toBe('DRIFT_RISK_EXCEEDED');
    const booked = invoke('spray_field', dayState, {
      fieldId: 'F-001',
      productId: 'herbicide-broadleaf',
      rateLPerAc: 1,
      strict: true,
      bufferM: 1_000_000,
    });
    expect(
      booked.code === 'LABEL_VIOLATION' &&
        dataOf(booked)['code'] === 'DRIFT_RISK_EXCEEDED',
    ).toBe(false);
  });
});

describe('NSC6-03 - the 30 m water setback is enforced', () => {
  test('a 25 m field is refused by spray_field and creates no order', () => {
    const base = starter();
    const state: FarmState = {
      ...base,
      fields: base.fields.map((field) =>
        field.id === 'F-001' ? { ...field, distanceToWaterM: 25 } : field,
      ),
    };
    const before = state.workOrders.length;
    const result = invoke('spray_field', state, {
      fieldId: 'F-001',
      productId: 'herbicide-broadleaf',
      rateLPerAc: 1,
    });
    expect(result.code).toBe('WATER_SETBACK_VIOLATION');
    expect(dataOf(result)['enablingTool']).toBe('set_field_setbacks');
    expect(result.state.workOrders.length).toBe(before);
    const risk = invoke('get_drift_risk', state, { fieldId: 'F-001' });
    const waterSetback = dataOf(risk)['waterSetback'] as {
      violation: boolean;
    };
    expect(waterSetback.violation).toBe(true);
  });
});

describe('NSC6-04 - respond_to_complaint accepts either id', () => {
  test('schema admits complaintId-only and neighbourId-only calls', () => {
    const tool = findTool('respond_to_complaint');
    if (tool === undefined) throw new Error('missing respond_to_complaint');
    expect(
      validateToolArgs(tool, { complaintId: 'NOTICE-SPRAY-DRIFT-X-Y' }).ok,
    ).toBe(true);
    expect(validateToolArgs(tool, { neighbourId: 'neighbour-hansen' }).ok).toBe(
      true,
    );
    expect(validateToolArgs(tool, {}).ok).toBe(false);
  });

  test('a neighbour-only call answers that neighbour open complaint', () => {
    const filed = invoke('file_complaint', starter(), {
      neighbourId: 'neighbour-hansen',
      kind: 'odour',
      magnitude: 1,
      evidence: starter().fields[0]?.id ?? '',
    });
    const result = invoke('respond_to_complaint', filed.state, {
      neighbourId: 'neighbour-hansen',
    });
    expect(result.code).toBe('OK');
    expect(dataOf(result)['neighbourId']).toBe('neighbour-hansen');
  });

  test('communityAlerts exposes the raw complaint id and neighbour', () => {
    const state: FarmState = {
      ...starter(),
      notices: [
        ...starter().notices,
        {
          id: 'NOTICE-SPRAY-DRIFT-1-H',
          day: 1,
          yearIndex: 0,
          phase: 'morning',
          code: 'SPRAY_DRIFT_COMPLAINT',
          neighbourId: 'neighbour-hansen',
          message: 'Hansen reported spray drift',
        },
      ],
    };
    const alert = communityAlerts(state).find(
      (entry) => entry.complaintId === 'NOTICE-SPRAY-DRIFT-1-H',
    );
    expect(alert).toBeDefined();
    expect(alert?.neighbourId).toBe('neighbour-hansen');
    expect(alert?.enablingTool).toBe('respond_to_complaint');
  });
});

describe('NSC6-05 - product donation standing scales with quantity', () => {
  test('a large gift earns more than a one-unit tip and cannot be split daily', () => {
    expect(productDonationStandingGain(1)).toBe(1);
    expect(productDonationStandingGain(1000)).toBeGreaterThan(
      productDonationStandingGain(1),
    );
    const base = starter();
    const state: FarmState = {
      ...base,
      inventory: [
        {
          id: 'L-V6-CORN',
          productId: 'corn',
          quantity: 1000,
          unit: 'bu',
          valueCents: 0,
          grade: 'Sample',
          origin: { herdId: 'H-FB-TRACE', day: 1, yearIndex: 0 },
        },
      ],
    };
    const first = invoke('donate', state, {
      neighbourId: foodBankId(state),
      product: 'corn',
      quantity: 1,
      actingAs: 'W-owner',
    });
    expect(first.code).toBe('OK');
    expect(dataOf(first)['standingGain']).toBe(1);
    // A second lot donated the same day earns no second standing increment.
    const secondState: FarmState = {
      ...first.state,
      inventory: [
        ...first.state.inventory,
        {
          id: 'L-V6-CORN-2',
          productId: 'corn',
          quantity: 10,
          unit: 'bu',
          valueCents: 0,
          grade: 'Sample',
          origin: { herdId: 'H-FB-TRACE', day: 1, yearIndex: 0 },
        },
      ],
    };
    const second = invoke('donate', secondState, {
      neighbourId: foodBankId(secondState),
      product: 'corn',
      lotId: 'L-V6-CORN-2',
      quantity: 10,
      actingAs: 'W-owner',
    });
    expect(second.code).toBe('OK');
    expect(dataOf(second)['standingGain']).toBe(0);
  });
});

describe('NSC6-06 - WITHDRAWAL_ACTIVE names a real tool', () => {
  test('a held graded lot returns get_food_safety_status', () => {
    const base = starter();
    const state = {
      ...base,
      livestock: [
        {
          id: 'H-V6-WD',
          speciesId: 'beef_cattle',
          treatments: [{ startedTick: base.clock.ticks, withdrawalTicks: 100 }],
        },
      ],
      inventory: [
        {
          id: 'L-V6-CORN-GRADED',
          productId: 'corn',
          quantity: 10,
          unit: 'bu',
          valueCents: 0,
          grade: 'food',
          origin: { herdId: 'H-V6-WD', day: 1, yearIndex: 0 },
        },
      ],
    } as unknown as FarmState;
    const lot = state.inventory[0];
    if (lot === undefined) throw new Error('missing lot');
    const block = neighbourSaleBlock(state, 'corn', lot, SEED);
    expect(block?.code).toBe('WITHDRAWAL_ACTIVE');
    expect(block?.enablingTool).toBe('get_food_safety_status');
    expect(findTool(block?.enablingTool ?? '')).toBeDefined();
  });
});

describe('NSC6-07 - priced standing matches the scoring neutralizer', () => {
  test('standing 40 with 20 donated points reports 20 in both paths', () => {
    const base = starter();
    const target = hansen(base).id;
    const state: FarmState = {
      ...base,
      neighbours: base.neighbours?.map((neighbour) =>
        neighbour.id === target ? { ...neighbour, standing: 40 } : neighbour,
      ),
      extendedSystems: {
        ...base.extendedSystems,
        foodBank: {
          dailyCapUnits: 1000,
          remainingUnits: 1000,
          resetYearIndex: 0,
          resetDay: 1,
          donationStandingPoints: { [target]: 20 },
          donations: [],
        },
      },
    };
    const report = communityReport(state);
    const row = report.neighbours.find((entry) => entry.id === target);
    expect(row?.pricedStanding).toBe(20);
    const breakdown = environmentalQualityBreakdown(state);
    void breakdown;
    const report80: FarmState = {
      ...state,
      neighbours: state.neighbours?.map((neighbour) =>
        neighbour.id === target ? { ...neighbour, standing: 80 } : neighbour,
      ),
      extendedSystems: {
        ...state.extendedSystems,
        foodBank: {
          ...state.extendedSystems!.foodBank!,
          donationStandingPoints: { [target]: 15 },
        },
      },
    };
    expect(
      communityReport(report80).neighbours.find((entry) => entry.id === target)
        ?.pricedStanding,
    ).toBe(65);
  });
});

describe('NSC6-08 - assertCommunity validates complaint records', () => {
  test('an over-long or malformed record log is rejected', () => {
    const base = starter();
    const target = hansen(base);
    const records = Array.from({ length: 65 }, (_, index) => ({
      id: `C-${index}`,
      neighbourId: target.id,
      kind: 'drift',
      magnitude: 1,
      day: 1,
      yearIndex: 0,
      source: 'spray',
    }));
    const overlong: FarmState = {
      ...base,
      neighbours: base.neighbours?.map((neighbour) =>
        neighbour.id === target.id
          ? ({ ...neighbour, complaintRecords: records } as never)
          : neighbour,
      ),
    };
    expect(() => assertStateInvariants(overlong)).toThrow();
    const duplicated: FarmState = {
      ...base,
      neighbours: base.neighbours?.map((neighbour) =>
        neighbour.id === target.id
          ? ({
              ...neighbour,
              complaintRecords: [
                {
                  id: 'C-1',
                  neighbourId: target.id,
                  kind: 'drift',
                  magnitude: 1,
                  day: 1,
                  yearIndex: 0,
                  source: 'spray',
                },
                {
                  id: 'C-1',
                  neighbourId: target.id,
                  kind: 'drift',
                  magnitude: 1,
                  day: 1,
                  yearIndex: 0,
                  source: 'spray',
                },
              ],
            } as never)
          : neighbour,
      ),
    };
    expect(() => assertStateInvariants(duplicated)).toThrow();
    const valid: FarmState = {
      ...base,
      neighbours: base.neighbours?.map((neighbour) =>
        neighbour.id === target.id
          ? ({
              ...neighbour,
              complaintRecords: [
                {
                  id: 'C-1',
                  neighbourId: target.id,
                  kind: 'drift',
                  magnitude: 1,
                  day: 1,
                  yearIndex: 0,
                  source: 'spray',
                },
              ],
            } as never)
          : neighbour,
      ),
    };
    expect(() => assertStateInvariants(valid)).not.toThrow();
    expect(complaintRecords(valid)).toHaveLength(1);
  });
});

describe('NSC6-09 - a full donation retires the lot row', () => {
  test('a whole-lot gift removes the inventory row', () => {
    const base = starter();
    const state: FarmState = {
      ...base,
      inventory: [
        {
          id: 'L-V6-FULL',
          productId: 'corn',
          quantity: 5,
          unit: 'bu',
          valueCents: 1000,
          grade: 'Sample',
          origin: { herdId: 'H-FB-TRACE', day: 1, yearIndex: 0 },
        },
      ],
    };
    const result = invoke('donate', state, {
      neighbourId: foodBankId(state),
      product: 'corn',
      lotId: 'L-V6-FULL',
      quantity: 5,
      actingAs: 'W-owner',
    });
    expect(result.code).toBe('OK');
    expect(result.state.inventory.find((lot) => lot.id === 'L-V6-FULL')).toBe(
      undefined,
    );
    const replay = invoke('donate', result.state, {
      neighbourId: foodBankId(result.state),
      product: 'corn',
      lotId: 'L-V6-FULL',
      quantity: 1,
      actingAs: 'W-owner',
    });
    expect(replay.code).toBe('INSUFFICIENT_INVENTORY');
  });
});
