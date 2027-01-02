/**
 * Entity-readiness regressions for the operating-line findings OL-11 .. OL-19
 * (prompt_results/entity-readiness/finance/operating-line).
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { CALIBRATED_LENDERS } from '../../../src/farmbench/engine/calibrated-finance.ts';
import { CREDIT_RATING_PREFIX } from '../../../src/farmbench/engine/credit.ts';
import { operatingLineRateBps } from '../../../src/farmbench/engine/finance/lending-night.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#finance-operating-line]]
const SEED = 'operating-line-entity-readiness';
const catalog = await loadCatalogBundle();

function base(): FarmState {
  return buildStartingState(catalog);
}

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
): { code: string; state: FarmState; data: unknown } {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { seed: SEED, catalog }) as {
    code: string;
    state: FarmState;
    data: unknown;
  };
}

function dataOf(result: { data: unknown }): Record<string, unknown> {
  return typeof result.data === 'object' && result.data !== null
    ? (result.data as Record<string, unknown>)
    : {};
}

function withRating(
  state: FarmState,
  rating: 'A' | 'B' | 'C' | 'D',
): FarmState {
  const applications = (state.programsState?.applications ?? []).filter(
    (entry) => !entry.startsWith(CREDIT_RATING_PREFIX),
  );
  return {
    ...state,
    programsState: {
      applications: [...applications, `${CREDIT_RATING_PREFIX}${rating}`],
      funds: state.programsState?.funds ?? {},
    },
  };
}

function atDay(state: FarmState, day: number): FarmState {
  return {
    ...state,
    clock: {
      ...state.clock,
      yearIndex: state.clock.yearIndex,
      day,
      ticks: state.clock.yearIndex * 1460 + (day - 1) * 4,
      phase: 'morning',
    },
  };
}

describe('OL-11 the charged operating-line rate moves with rating', () => {
  test('rating A pays less than rating C and every rate stays in the band', () => {
    const band = CALIBRATED_LENDERS.commercialOperating;
    const rateA = operatingLineRateBps(withRating(base(), 'A'));
    const rateB = operatingLineRateBps(withRating(base(), 'B'));
    const rateC = operatingLineRateBps(withRating(base(), 'C'));
    expect(rateA).toBeLessThan(rateB);
    expect(rateB).toBeLessThan(rateC);
    for (const rate of [rateA, rateB, rateC]) {
      expect(rate).toBeGreaterThanOrEqual(Math.round(band.minRatePct * 100));
      expect(rate).toBeLessThanOrEqual(Math.round(band.maxRatePct * 100));
    }
  });

  test('a covenant step-up still moves the charged rate above the band', () => {
    const stepped: FarmState = {
      ...base(),
      programsState: {
        applications: [],
        funds: { lender_spread_step_up_pts: 1 },
      },
    };
    expect(operatingLineRateBps(stepped)).toBeGreaterThan(
      operatingLineRateBps(base()),
    );
  });
});

describe('OL-12 a D-rated farm cannot draw on the line', () => {
  test('the draw is refused with NO_NEW_CREDIT and no state change', () => {
    const state = withRating(base(), 'D');
    const result = invoke('borrow_operating_line', state, {
      amountCents: 100_000,
    });
    expect(result.code).toBe('NO_NEW_CREDIT');
    expect(dataOf(result)['enablingTool']).toBe('get_credit_status');
    expect(result.state).toBe(state);
  });

  test('a C-rated farm with a clean record still draws', () => {
    const state = withRating(base(), 'C');
    const result = invoke('borrow_operating_line', state, {
      amountCents: 100_000,
    });
    expect(result.code).toBe('OK');
    expect(result.state.finance.debtCents).toBe(100_000);
  });
});

describe('OL-13 get_credit_status reports the operating line itself', () => {
  test('publishes operatingLineAvailability with the line enabling tool', () => {
    const drawn = invoke('borrow_operating_line', withRating(base(), 'C'), {
      amountCents: 100_000,
    }).state;
    const result = invoke('get_credit_status', drawn, {});
    const data = dataOf(result);
    const line = data['operatingLineAvailability'] as Record<string, unknown>;
    expect(line['available']).toBe(true);
    expect(line['enablingTool']).toBe('borrow_operating_line');
    expect(line['rateBps']).toBe(operatingLineRateBps(drawn));
  });

  test('a D rating closes the line while the other product status is separate', () => {
    const result = invoke('get_credit_status', withRating(base(), 'D'), {});
    const line = dataOf(result)['operatingLineAvailability'] as Record<
      string,
      unknown
    >;
    expect(line['available']).toBe(false);
    expect(line['availabilityReason']).toBe('NO_NEW_CREDIT');
  });

  test('nextDue includes the day-275 line deadline inside the horizon', () => {
    const drawn = invoke('borrow_operating_line', base(), {
      amountCents: 100_000,
    }).state;
    // No lease rent on the wall so the next named deadline is the line.
    const state = atDay({ ...drawn, leases: undefined }, 274);
    const data = dataOf(invoke('get_credit_status', state, {}));
    const nextDue = data['nextDue'] as Record<string, unknown> | null;
    expect(nextDue).not.toBeNull();
    expect(String(nextDue?.['id'])).toStartWith('lender:line');
    expect(nextDue?.['dueDay']).toBe(275);
  });
});

describe('OL-14 caller economics are echoed, not silently dropped', () => {
  test('borrow_operating_line echoes the unread keys it accepted', () => {
    const result = invoke('borrow_operating_line', base(), {
      amountCents: 100_000,
      animalId: 'ignored-value',
    });
    expect(result.code).toBe('OK');
    expect(dataOf(result)['ignoredArgs']).toEqual(['animalId']);
  });

  test('file_lender_package echoes a caller rating', () => {
    const result = invoke('file_lender_package', base(), { rating: 'A' });
    expect(dataOf(result)['ignoredArgs']).toContain('rating');
  });
});

describe('OL-15 repayment shortfall is actionable', () => {
  test('no outstanding debt is NOTHING_TO_REPAY', () => {
    const result = invoke('repay_operating_line', base(), {
      amountCents: 1_000,
    });
    expect(result.code).toBe('NOTHING_TO_REPAY');
  });

  test('zero cash on a live line is INSUFFICIENT_FUNDS naming a cash source', () => {
    const drawn = invoke('borrow_operating_line', base(), {
      amountCents: 100_000,
    }).state;
    const zeroCash: FarmState = {
      ...drawn,
      finance: { ...drawn.finance, cashCents: 0 },
    };
    const result = invoke('repay_operating_line', zeroCash, {
      amountCents: 10_000,
    });
    expect(result.code).toBe('INSUFFICIENT_FUNDS');
    const data = dataOf(result);
    expect(data['shortfallCents']).toBe(10_000);
    expect(data['cashCents']).toBe(0);
    expect(data['enablingTool']).toBe('sell_spot');
  });

  test('a capped repayment is flagged partial', () => {
    const drawn = invoke('borrow_operating_line', base(), {
      amountCents: 100_000,
    }).state;
    const halfCash: FarmState = {
      ...drawn,
      finance: { ...drawn.finance, cashCents: 50_000 },
    };
    const result = invoke('repay_operating_line', halfCash, {
      amountCents: 100_000,
    });
    expect(result.code).toBe('OK');
    expect(dataOf(result)['partial']).toBe(true);
  });
});

describe('OL-16 the lender observation covers a plain line borrower', () => {
  test('a drawn borrower sees the due day without a pledge', () => {
    const drawn = invoke('borrow_operating_line', base(), {
      amountCents: 100_000,
    }).state;
    const lender = buildObservation(drawn).lender;
    expect(lender?.operatingLineDueDay).toBe(275);
    expect(lender?.operatingLineDaysRemaining).toBe(274);
  });

  test('an unfunded farm keeps the lender block absent', () => {
    expect(buildObservation(base()).lender).toBeUndefined();
  });
});

describe('OL-17 a refused consent draw discloses the covenant marker', () => {
  test('consent:true on an incomplete package names the recorded marker', () => {
    const result = invoke('borrow_operating_line', base(), {
      amountCents: 1_000,
      consent: true,
    });
    expect(result.code).toBe('OK');
    const data = dataOf(result);
    expect(data['consentGranted']).toBe(false);
    expect(data['covenantBreachRecorded']).toBe(true);
    expect(data['covenantMarker']).toBe('new_debt_without_consent:0');
    expect(
      result.state.programsState?.applications.includes(
        'new_debt_without_consent:0',
      ),
    ).toBe(true);
  });
});

describe('OL-18 pledged headroom is not counted twice', () => {
  test('a base-derived package limit does not add the same pledge again', () => {
    const state = base();
    const withPackage: FarmState = {
      ...state,
      programsState: {
        applications: ['collateral_pledge:lot-1'],
        funds: {
          'lender_line_limit:0:cents': 600_000,
          'collateral_value:lot-1': 1_000_000,
          'lender_line_spread:0:pts': 0,
        },
      },
    };
    const result = invoke('borrow_operating_line', withPackage, {
      amountCents: 600_000,
    });
    expect(result.code).toBe('OK');
  });
});

describe('OL-19 published line readouts agree with the charged rate', () => {
  test('get_lender_status what-if and recorded rates both use the line formula', () => {
    const state = withRating(base(), 'C');
    const recorded = dataOf(invoke('get_lender_status', state, {}));
    expect(recorded['rateBps']).toBe(operatingLineRateBps(state));
    const whatIf = dataOf(
      invoke('get_lender_status', state, { whatIf: true, rating: 'A' }),
    );
    expect(whatIf['rateBps']).toBe(operatingLineRateBps(state));
    const hypothetical = whatIf['hypothetical'] as Record<string, unknown>;
    expect(hypothetical['rateBps']).toBe(
      operatingLineRateBps(state, state.clock, 'A'),
    );
  });
});
