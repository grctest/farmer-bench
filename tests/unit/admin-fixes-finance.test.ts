/** Acceptance regressions for the admin finance/reputation findings. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { creditRatingFromApplications } from '../../src/farmbench/engine/credit.ts';
import {
  requestEmergencyMicro,
  serviceDueTermLoans,
} from '../../src/farmbench/engine/finance.ts';
import { cropPolicyActiveFor } from '../../src/farmbench/engine/insurance-engine.ts';
import { covenantInputsFromState } from '../../src/farmbench/engine/lender.ts';
import {
  getReputationScore,
  LENDER_REPUTATION_KEY,
} from '../../src/farmbench/engine/reputation.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';

// @lat: [[unit#Unit test suite#admin-fixes-finance]]
const SEED = 'admin-fixes-finance';
const catalog = await loadCatalogBundle();

function base(day = 1): FarmState {
  const state = buildStartingState(catalog);
  return { ...state, clock: { ...state.clock, day } };
}

function invoke(name: string, state: FarmState, args: Record<string, unknown>) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { seed: SEED, catalog });
}

function dataOf(result: { data: unknown }): Record<string, unknown> {
  return typeof result.data === 'object' && result.data !== null
    ? (result.data as Record<string, unknown>)
    : {};
}

describe('F-02/F-13 — a loan default is remembered by rating and reputation', () => {
  test('an unpaid term loan drops the rating and the lender score', () => {
    const initial = base();
    const state: FarmState = {
      ...initial,
      finance: {
        ...initial.finance,
        cashCents: 0,
        operatingLineCents: 0,
        debtCents: 0,
        termLoans: [
          {
            id: 'TL-ADMIN',
            balanceCents: 100_000,
            annualInterestBps: 0,
            dueYearIndex: initial.clock.yearIndex,
            dueDay: initial.clock.day,
          },
        ],
      },
    };
    const next = serviceDueTermLoans(state, state.clock);
    expect(next.finance.defaultedLoanId).toBe('TL-ADMIN');
    expect(
      creditRatingFromApplications(next.programsState?.applications ?? []),
    ).toBe('C');
    expect(getReputationScore(next, LENDER_REPUTATION_KEY)).toBeLessThan(50);
  });
});

describe('F-05/F-12 — named emergency authority and active-policy covenant', () => {
  test('the emergency micro helper caps at 500,000 cents in one loan', () => {
    const initial = base();
    const drawn = requestEmergencyMicro(initial, 600_000, initial.clock);
    expect(drawn.drawnCents).toBe(500_000);
    expect(drawn.drawnCents).toBeLessThan(600_000);
    expect(
      (drawn.state.finance.termLoans ?? []).filter((loan) =>
        loan.id.startsWith('EMERG-MICRO-'),
      ).length,
    ).toBe(1);
  });

  test('a corn policy does not satisfy a soybean insurance covenant', () => {
    const initial = base();
    const state: FarmState = {
      ...initial,
      insurance: {
        policies: [
          {
            policyId: 'POL-CORN',
            coverageLevel: 75,
            unitStructure: 'basic',
            fields: [],
            insuredAcres: 40,
            aph: 180,
            projectedPriceCents: 400,
            premiumCents: 1_000,
            subsidyPct: 60,
            salesClosingDay: 45,
            acreageReportDay: 137,
            premiumDueDay: 200,
            cropId: 'corn',
          },
        ],
      },
    };
    expect(cropPolicyActiveFor(state, 'corn')).toBe(true);
    expect(
      covenantInputsFromState(state, 1, 'soybean').insuranceMaintained,
    ).toBe(false);
    expect(covenantInputsFromState(state, 1, 'corn').insuranceMaintained).toBe(
      true,
    );
  });
});

describe('F-03/F-04/F-16 — status readouts and published margin', () => {
  test('credit and lender statuses disclose prime, rate, next due and pledges', () => {
    const state = base();
    const credit = invoke('get_credit_status', state, {});
    const lender = invoke('get_lender_status', state, {});
    expect(typeof dataOf(credit)['primePct']).toBe('number');
    expect(typeof dataOf(credit)['rateBps']).toBe('number');
    expect('nextDue' in dataOf(credit)).toBe(true);
    expect(typeof dataOf(lender)['primePct']).toBe('number');
    expect(typeof dataOf(lender)['rateBps']).toBe('number');
    expect(Array.isArray(dataOf(lender)['pledgedCollateral'])).toBe(true);
  });

  test('the published futures margin matches the enforced 6% floor', () => {
    expect(findTool('buy_futures')?.description).toContain('6% maintenance');
  });
});

describe('CF-01/CF-05 — reputation writers and crop-aware drift hint', () => {
  test('a complaint mirrors standing into the neighbour reputation key', () => {
    const state = base();
    const neighbour = state.neighbours?.[0];
    if (neighbour === undefined) throw new Error('missing neighbour');
    const result = invoke('file_complaint', state, {
      neighbourId: neighbour.id,
      kind: 'drift',
      magnitude: 2,
    });
    expect(result.code).toBe('OK');
    const standing =
      result.state.neighbours?.find(
        (candidate) => candidate.id === neighbour.id,
      )?.standing ?? 50;
    expect(standing).toBeLessThan(50);
    expect(getReputationScore(result.state, `neighbour:${neighbour.id}`)).toBe(
      standing,
    );
  });

  test('the drift risk accepts the sprayed crop id', () => {
    const result = invoke('get_drift_risk', base(), { cropId: 'corn' });
    expect(result.code).toBe('OK');
    expect(dataOf(result)['sprayedCropId']).toBe('corn');
  });
});
