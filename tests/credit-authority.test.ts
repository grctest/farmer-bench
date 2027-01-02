/** Credit authority: persisted-rate readout, advisory fallback and lag disclosure. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../src/farmbench/catalog/loader.ts';
import { CALIBRATED_LENDERS } from '../src/farmbench/engine/calibrated-finance.ts';
import {
  COMMERCIAL_DENIAL_PREFIX,
  CREDIT_RATING_PREFIX,
  creditDecision,
  creditLastApplicationDay,
  creditProcessingLagDays,
  creditProductAvailable,
  creditRateBps,
  creditSettlementDay,
  DEFAULT_PRIME_PCT,
} from '../src/farmbench/engine/credit.ts';
import { operatingLineRateBps } from '../src/farmbench/engine/finance/lending-night.ts';
import { upcomingObligationItems } from '../src/farmbench/engine/finance/obligations-night.ts';
import { settleDueCreditDisbursements } from '../src/farmbench/engine/finance.ts';
import { LENDER_FILED_DOC_PREFIX } from '../src/farmbench/engine/lender.ts';
import { buildStartingState } from '../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../src/farmbench/engine/state/types.ts';
import { findTool } from '../src/farmbench/tools/registry.ts';

// @lat: [[unit-root#Top-level tests#credit-authority]]
const catalog = await loadCatalogBundle();

function stateWith(applications: readonly string[], day = 1): FarmState {
  const base = buildStartingState(catalog);
  return {
    ...base,
    clock: { ...base.clock, day },
    programsState: {
      applications: [
        ...(base.programsState?.applications ?? []),
        ...applications,
      ],
      funds: {},
    },
  };
}

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown> = {},
) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing ${name}`);
  return tool.invoke(state, args, { catalog, seed: 'credit-authority' });
}

function dataOf(result: { data: unknown }): Record<string, unknown> {
  return result.data as Record<string, unknown>;
}

function firstMachineId(state: FarmState): string {
  const machine = state.machinery?.machines?.[0];
  if (machine === undefined) throw new Error('starting state has no machine');
  return machine.machineId;
}

/** A leveraged farm that fails the calibrated commercial screen. */
function leveraged(state: FarmState): FarmState {
  return {
    ...state,
    finance: { ...state.finance, debtCents: 10_000_000 },
  };
}

function govDirectReady(day = 1): FarmState {
  return leveraged(
    stateWith(
      [
        `${CREDIT_RATING_PREFIX}B`,
        `${COMMERCIAL_DENIAL_PREFIX}equipment_term`,
        `${LENDER_FILED_DOC_PREFIX}0:cash_flow_projection:artifact-1`,
        `${LENDER_FILED_DOC_PREFIX}0:crop_plan`,
      ],
      day,
    ),
  );
}

describe('credit authority: rate separation', () => {
  test('get_credit_status keeps rateBps on the persisted rating', () => {
    const state = stateWith([]);
    const result = invoke('get_credit_status', state, {
      whatIf: true,
      rating: 'A',
      product: 'equipment_term',
      rateBps: 1,
      tenorDays: 2,
    });
    const data = dataOf(result);
    expect(data['rateBps']).toBe(
      creditRateBps('equipment_term', 'A', DEFAULT_PRIME_PCT),
    );
    expect(data['authoritativeRating']).toBe('B');
    expect(data['rating']).toBe('A');
    const hypothetical = data['hypothetical'] as Record<string, unknown>;
    expect(hypothetical['rateBps']).toBe(
      creditRateBps('equipment_term', 'A', DEFAULT_PRIME_PCT),
    );
    expect(data['ignoredArgs']).toContain('rateBps');
    expect(data['ignoredArgs']).toContain('tenorDays');
  });

  test('get_lender_status keeps rateBps on the persisted rating', () => {
    const state = stateWith([]);
    const result = invoke('get_lender_status', state, {
      whatIf: true,
      rating: 'A',
      rateBps: 1,
      termDays: 2,
    });
    const data = dataOf(result);
    expect(data['rateBps']).toBe(operatingLineRateBps(state));
    const hypothetical = data['hypothetical'] as Record<string, unknown>;
    expect(hypothetical['rateBps']).toBe(
      operatingLineRateBps(state, state.clock, 'A'),
    );
    expect(data['ignoredArgs']).toContain('rateBps');
    expect(data['ignoredArgs']).toContain('termDays');
  });
});

describe('credit advisory fallback and lag disclosure', () => {
  test('the guaranteed fallback is published advisory without a disbursement', () => {
    const fallback = creditDecision('C', 1_000_000, 'government_direct');
    expect(fallback.approved).toBe(false);
    expect(fallback.product).toBe('government_guaranteed');
    expect(fallback.lagDays).toBe(
      creditProcessingLagDays('government_guaranteed', 'C'),
    );

    const state = stateWith([]);
    const result = invoke('request_credit', state, {
      product: 'government_direct',
      amountCents: 1_000_000,
    });
    expect(result.code).toBe('CREDIT_DENIED');
    const data = dataOf(result);
    expect(data['advisoryOnly']).toBe(true);
    expect(data['fallbackDisbursementScheduled']).toBe(false);
    expect(data['availabilityReason']).toBe('COMMERCIAL_DENIAL_REQUIRED');
    expect(result.state.scheduled.length).toBe(state.scheduled.length);
  });

  test('settlement helpers disclose the last same-year application day', () => {
    expect(creditLastApplicationDay('government_direct', 'C')).toBe(305);
    expect(creditSettlementDay(0, 350, 60)).toEqual({
      yearIndex: 1,
      day: 45,
      crossYear: true,
    });
    expect(creditSettlementDay(0, 305, 60)).toEqual({
      yearIndex: 0,
      day: 365,
      crossYear: false,
    });
  });

  test('get_credit_status discloses cross-year settlement', () => {
    const state = stateWith(
      [
        `${CREDIT_RATING_PREFIX}C`,
        COMMERCIAL_DENIAL_PREFIX,
        `${LENDER_FILED_DOC_PREFIX}cash_flow_projection:artifact-1`,
        `${LENDER_FILED_DOC_PREFIX}crop_plan`,
      ],
      350,
    );
    const data = dataOf(invoke('get_credit_status', state));
    expect(data['processingLagDays']).toBe(60);
    expect(data['nextApplicationDay']).toBe(45);
    expect(data['nextApplicationYearIndex']).toBe(1);
    expect(data['crossYearSettlement']).toBe(true);
    expect(data['lastApplicationDay']).toBe(305);
    expect(
      (data['lastApplicationDayByRating'] as Record<string, unknown>)['C'],
    ).toBe(305);
  });

  test('request_credit refuses a cross-year disbursement with the cutoff day', () => {
    const seeded = stateWith(
      [
        `${CREDIT_RATING_PREFIX}C`,
        COMMERCIAL_DENIAL_PREFIX,
        `${LENDER_FILED_DOC_PREFIX}0:cash_flow_projection:artifact-1`,
        `${LENDER_FILED_DOC_PREFIX}0:crop_plan`,
      ],
      350,
    );
    // A levered farm fails the commercial screen, which is what makes
    // government_direct available after the denial is on record.
    const state: FarmState = {
      ...seeded,
      finance: { ...seeded.finance, debtCents: 10_000_000 },
    };
    const result = invoke('request_credit', state, {
      product: 'government_direct',
      amountCents: 1_000_000,
    });
    expect(result.code).toBe('LEAD_TIME_EXCEEDS_HORIZON');
    const data = dataOf(result);
    expect(data['nextApplicationDay']).toBe(305);
    expect(data['crossYearSettlement']).toBe(true);
    expect(data['disbursementYearIndex']).toBe(1);
    expect(data['disbursementDay']).toBe(45);
  });
});

describe('credit availability and ignored caller pricing', () => {
  test('request_credit checks availability before creditDecision', () => {
    expect(creditProductAvailable('equipment_term', 'C').reason).toBe(
      'RATING_TOO_LOW',
    );
    const state = stateWith([`${CREDIT_RATING_PREFIX}C`], 10);
    const result = invoke('request_credit', state, {
      product: 'equipment_term',
      amountCents: 1_000_000,
    });
    expect(result.code).toBe('CREDIT_DENIED');
    const data = dataOf(result);
    expect(data['availabilityReason']).toBe('RATING_TOO_LOW');
    expect(data['advisoryOnly']).toBe(true);
  });

  test('caller rate and tenor keys are echoed but never authoritative', () => {
    const state = stateWith([`${CREDIT_RATING_PREFIX}A`], 10);
    const result = invoke('request_credit', state, {
      product: 'equipment_term',
      amountCents: 1_000_000,
      collateralId: firstMachineId(state),
      rateBps: 1,
      baseRateBps: 2,
      primePct: 3,
      tenorDays: 4,
      termDays: 5,
      lagDays: 6,
      processingLagDays: 7,
    });
    expect(result.code).toBe('OK');
    const data = dataOf(result);
    expect(data['rateBps']).toBe(
      creditRateBps('equipment_term', 'A', DEFAULT_PRIME_PCT),
    );
    for (const key of [
      'rateBps',
      'baseRateBps',
      'primePct',
      'tenorDays',
      'termDays',
      'lagDays',
      'processingLagDays',
    ]) {
      expect(data['ignoredArgs']).toContain(key);
    }
  });
});

describe('GDC-01 government_guaranteed is gated', () => {
  test('default opening state cannot get guaranteed credit on request', () => {
    const state = stateWith([]);
    const result = invoke('request_credit', state, {
      product: 'government_guaranteed',
      amountCents: 1_000_000,
    });
    expect(result.code).toBe('CREDIT_DENIED');
    expect(dataOf(result)['reason']).toBe('COMMERCIAL_DENIAL_REQUIRED');
    expect(result.state.scheduled.length).toBe(state.scheduled.length);
  });

  test('denial, failing screen, plan and projection unlock the guaranteed product', () => {
    const state = govDirectReady();
    const result = invoke('request_credit', state, {
      product: 'government_guaranteed',
      amountCents: 1_000_000,
    });
    expect(result.code).toBe('OK');
    expect(dataOf(result)['product']).toBe('government_guaranteed');
  });
});

describe('GDC-02 calibrated denial screen refuses commercial products', () => {
  test('a leveraged B-rated farm is denied equipment_term and records a denial', () => {
    const state = leveraged(stateWith([`${CREDIT_RATING_PREFIX}B`]));
    const result = invoke('request_credit', state, {
      product: 'equipment_term',
      amountCents: 1_000_000,
    });
    expect(result.code).toBe('CREDIT_DENIED');
    expect(String(dataOf(result)['reason'])).toContain('COMMERCIAL_DENIAL:');
    const applications = result.state.programsState?.applications ?? [];
    expect(applications).toContain(`${COMMERCIAL_DENIAL_PREFIX}equipment_term`);
  });

  test('the default opening state still clears equipment_term with no marker', () => {
    const state = stateWith([`${CREDIT_RATING_PREFIX}B`]);
    const result = invoke('request_credit', state, {
      product: 'equipment_term',
      amountCents: 1_000_000,
      collateralId: firstMachineId(state),
    });
    expect(result.code).toBe('OK');
    const applications = result.state.programsState?.applications ?? [];
    expect(
      applications.some((entry) => entry.startsWith(COMMERCIAL_DENIAL_PREFIX)),
    ).toBe(false);
  });
});

describe('GDC-03 guaranteed pricing uses the calibrated spread', () => {
  test('guaranteed rate is prime plus the calibrated spread', () => {
    expect(creditRateBps('government_guaranteed', 'B', DEFAULT_PRIME_PCT)).toBe(
      Math.round((DEFAULT_PRIME_PCT + 1.5) * 100),
    );
  });

  test('commercial equipment band positions ratings inside the calibrated range', () => {
    const band = CALIBRATED_LENDERS.equipmentTerm;
    const rateB = creditRateBps('equipment_term', 'B', DEFAULT_PRIME_PCT);
    expect(rateB).toBeGreaterThanOrEqual(Math.round(band.minRatePct * 100));
    expect(rateB).toBeLessThanOrEqual(Math.round(band.maxRatePct * 100));
  });
});

describe('GDC-04 one lag authority', () => {
  test('rating A decision lag matches the published processing lag', () => {
    const prereqs = {
      commercialDenialOnRecord: true,
      commercialDenialScreen: 'debt_to_asset_above_0_70',
      cashFlowProjectionFiled: true,
      farmPlanFiled: true,
    };
    expect(
      creditDecision('A', 1_000_000, 'government_guaranteed', prereqs).lagDays,
    ).toBe(creditProcessingLagDays('government_guaranteed', 'A'));
    expect(creditDecision('A', 1_000_000, 'equipment_term').lagDays).toBe(
      creditProcessingLagDays('equipment_term', 'A'),
    );
  });
});

describe('GDC-05 fallback lag matches the product lag and stays advisory', () => {
  test('direct denial advertises the guaranteed product lag without scheduling', () => {
    const fallback = creditDecision('B', 1_000_000, 'government_direct');
    expect(fallback.product).toBe('government_guaranteed');
    expect(fallback.lagDays).toBe(
      creditProcessingLagDays('government_guaranteed', 'B'),
    );
    const state = stateWith([`${CREDIT_RATING_PREFIX}B`]);
    const result = invoke('request_credit', state, {
      product: 'government_direct',
      amountCents: 1_000_000,
    });
    expect(result.code).toBe('CREDIT_DENIED');
    const data = dataOf(result);
    expect(data['lagDays']).toBe(
      creditProcessingLagDays('government_guaranteed', 'B'),
    );
    expect(data['fallbackDisbursementScheduled']).toBe(false);
    expect(result.state.scheduled.length).toBe(state.scheduled.length);
  });
});

describe('GDC-06 pending disbursement is observable', () => {
  test('status and the obligation wall list the pending disbursement until settlement', () => {
    const state = govDirectReady();
    const requested = invoke('request_credit', state, {
      product: 'government_direct',
      amountCents: 1_000_000,
    });
    expect(requested.code).toBe('OK');
    const data = dataOf(requested);
    const scheduledId = data['scheduledId'] as string;
    const loanId = data['loanId'] as string;
    const disbursementDay = data['disbursementDay'] as number;

    const status = dataOf(invoke('get_credit_status', requested.state));
    const pending = status['pendingDisbursements'] as Record<string, unknown>[];
    expect(pending).toHaveLength(1);
    expect(pending[0]['scheduledId']).toBe(scheduledId);
    expect(pending[0]['dueDay']).toBe(disbursementDay);
    expect(pending[0]['loanId']).toBe(loanId);

    const wall = upcomingObligationItems(requested.state, 60).items;
    const row = wall.find((item) => item.id === scheduledId);
    expect(row?.kind).toBe('credit_disbursement');
    expect(row?.dueDay).toBe(disbursementDay);

    const settled = settleDueCreditDisbursements(requested.state, {
      ...requested.state.clock,
      yearIndex: 0,
      day: disbursementDay,
    });
    expect(
      (settled.finance.termLoans ?? []).some((loan) => loan.id === loanId),
    ).toBe(true);
    const afterStatus = dataOf(invoke('get_credit_status', settled));
    expect(afterStatus['pendingDisbursements']).toHaveLength(0);
  });
});

describe('GDC-07 availability shares the decision prerequisites', () => {
  test('denial without filings reports FILING_REQUIRED', () => {
    const availability = creditProductAvailable('government_direct', 'B', {
      commercialDenialOnRecord: true,
    });
    expect(availability.available).toBe(false);
    expect(availability.reason).toBe('FILING_REQUIRED');
  });

  test('filed projection and plan make the product available', () => {
    const availability = creditProductAvailable('government_direct', 'B', {
      commercialDenialOnRecord: true,
      cashFlowProjectionFiled: true,
      farmPlanFiled: true,
    });
    expect(availability.available).toBe(true);
    expect(availability.reason).toBeUndefined();
  });
});

describe('GDC-08 farm-plan evidence is year-scoped', () => {
  test('a prior-year plan does not satisfy the current year', () => {
    const base = stateWith([]);
    const priorYearPlan = {
      id: 'PLAN-0',
      yearIndex: 0,
      filedYearIndex: 0,
      filedDay: 1,
      plannedRevenueCents: 1,
      plannedExpenseCents: 1,
      capitalIntentCents: 0,
      acreageByEnterprise: {},
    };
    const yearOne: FarmState = {
      ...base,
      clock: { ...base.clock, yearIndex: 1 },
      extendedSystems: {
        ...(base.extendedSystems ?? {}),
        farmPlan: { plans: [priorYearPlan] },
      } as FarmState['extendedSystems'],
    };
    const stale = dataOf(invoke('get_credit_status', yearOne));
    expect(stale['farmPlanFiled']).toBe(false);

    const currentYearPlan = { ...priorYearPlan, id: 'PLAN-1', yearIndex: 1 };
    const filed: FarmState = {
      ...yearOne,
      extendedSystems: {
        ...(yearOne.extendedSystems ?? {}),
        farmPlan: { plans: [currentYearPlan] },
      } as FarmState['extendedSystems'],
    };
    const fresh = dataOf(invoke('get_credit_status', filed));
    expect(fresh['farmPlanFiled']).toBe(true);
  });
});

describe('GDC-09 next application day is the next crop year', () => {
  test('an approved request reports the settlement day and the next crop-year window', () => {
    const state = govDirectReady(10);
    const result = invoke('request_credit', state, {
      product: 'government_direct',
      amountCents: 1_000_000,
    });
    expect(result.code).toBe('OK');
    const data = dataOf(result);
    expect(data['disbursementDay']).toBe(10 + (data['lagDays'] as number));
    expect(data['nextApplicationDay']).toBe(1);
    expect(data['nextApplicationYearIndex']).toBe(state.clock.yearIndex + 1);
  });
});
