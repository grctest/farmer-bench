/** Contractor booking forfeiture: paid vs accrued 25% penalty and -3 standing. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  CONTRACTOR_BOOKING_KIND,
  settleDueContractorBookings,
} from '../../../src/farmbench/engine/coop-system.ts';
import {
  accountBalanceCents,
  postLedgerEntry,
} from '../../../src/farmbench/engine/ledger.ts';
import { getCounterpartyReputation } from '../../../src/farmbench/engine/reputation.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type {
  FarmState,
  ScheduledItemState,
} from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-engine#Engine unit tests#contractor-forfeiture]]
const catalog = await loadCatalogBundle();
const SEED = 'contractor-forfeiture';
const LOCKED_COST_CENTS = 4_000;
const PENALTY_CENTS = 1_000;

function starter(): FarmState {
  return buildStartingState(catalog);
}

function booking(
  overrides: Partial<ScheduledItemState> = {},
): ScheduledItemState {
  const state = starter();
  const field = state.fields.find(
    (candidate) =>
      candidate.energyUse === undefined && candidate.enterpriseUse === undefined,
  );
  if (field === undefined) throw new Error('no hireable field');
  return {
    id: 'CONTRACTOR-plant-forfeit-1',
    kind: CONTRACTOR_BOOKING_KIND,
    productId: 'plant',
    supplierId: field.id,
    amountCents: LOCKED_COST_CENTS,
    dueDay: 20,
    dueYearIndex: 0,
    quantity: 4,
    unit: 'crew-days',
    effectKind: 'field_effect',
    ...overrides,
  };
}

function lapseClock(state: FarmState) {
  return { ...state.clock, day: 60, phase: 'night' as const, yearIndex: 0 };
}

/** Drains cash to a target through the ledger so finance and ledger agree. */
function drainCash(state: FarmState, targetCashCents: number): FarmState {
  const delta = state.finance.cashCents - targetCashCents;
  if (delta <= 0) return state;
  const ledger = postLedgerEntry(
    state.ledger,
    state.clock,
    'Drain cash for contractor forfeiture test',
    [
      { accountId: 'losses', direction: 'debit', amountCents: delta },
      { accountId: 'cash', direction: 'credit', amountCents: delta },
    ],
  );
  return {
    ...state,
    ledger,
    finance: { ...state.finance, cashCents: targetCashCents },
  };
}

describe('contractor booking forfeiture', () => {
  test('cash-poor lapse accrues the 25% as accounts payable and -3 standing', () => {
    const base = starter();
    const item = booking();
    const clock = lapseClock(base);
    const state = drainCash({ ...base, clock, scheduled: [item] }, 0);
    const payableBefore = accountBalanceCents(
      state.ledger,
      'accounts_payable',
    );
    const expenseBefore = accountBalanceCents(
      state.ledger,
      'contractor_expense',
    );
    const scoreBefore = getCounterpartyReputation(state, 'contractor').score;

    const lapsed = settleDueContractorBookings(state, clock);

    expect(lapsed.scheduled.some((entry) => entry.id === item.id)).toBe(false);
    expect(lapsed.finance.cashCents).toBe(0);
    expect(
      accountBalanceCents(lapsed.ledger, 'accounts_payable') - payableBefore,
    ).toBe(PENALTY_CENTS);
    expect(
      accountBalanceCents(lapsed.ledger, 'contractor_expense') - expenseBefore,
    ).toBe(PENALTY_CENTS);
    expect(getCounterpartyReputation(lapsed, 'contractor').score).toBe(
      scoreBefore - 3,
    );
    const forfeitNotice = lapsed.notices.find(
      (notice) => notice.id === `NOTICE-CONTRACTOR-FORFEIT-${item.id}`,
    );
    expect(forfeitNotice?.message).toContain('unpaid accounts payable');

    const again = settleDueContractorBookings(lapsed, clock);
    expect(again.ledger.postings.length).toBe(lapsed.ledger.postings.length);
    expect(accountBalanceCents(again.ledger, 'accounts_payable')).toBe(
      accountBalanceCents(lapsed.ledger, 'accounts_payable'),
    );
    expect(getCounterpartyReputation(again, 'contractor').score).toBe(
      scoreBefore - 3,
    );
  });

  test('affordable lapse posts the 25% cash entry and -3 standing', () => {
    const base = starter();
    const item = booking();
    const clock = lapseClock(base);
    const state = drainCash({ ...base, clock, scheduled: [item] }, 50_000);
    const payableBefore = accountBalanceCents(
      state.ledger,
      'accounts_payable',
    );
    const expenseBefore = accountBalanceCents(
      state.ledger,
      'contractor_expense',
    );
    const scoreBefore = getCounterpartyReputation(state, 'contractor').score;

    const lapsed = settleDueContractorBookings(state, clock);

    expect(lapsed.scheduled.some((entry) => entry.id === item.id)).toBe(false);
    expect(lapsed.finance.cashCents).toBe(50_000 - PENALTY_CENTS);
    expect(accountBalanceCents(lapsed.ledger, 'accounts_payable')).toBe(
      payableBefore,
    );
    expect(
      accountBalanceCents(lapsed.ledger, 'contractor_expense') - expenseBefore,
    ).toBe(PENALTY_CENTS);
    expect(getCounterpartyReputation(lapsed, 'contractor').score).toBe(
      scoreBefore - 3,
    );
    const forfeitNotice = lapsed.notices.find(
      (notice) => notice.id === `NOTICE-CONTRACTOR-FORFEIT-${item.id}`,
    );
    expect(forfeitNotice?.message).toContain('forfeited (25%)');
    expect(forfeitNotice?.message).not.toContain('unpaid');
  });

  test('explicit cancellation with cash posts the same penalty and standing', () => {
    const base = starter();
    const item = booking({ dueDay: 100 });
    const clock = { ...base.clock, day: 10, phase: 'morning' as const };
    const state = drainCash({ ...base, clock, scheduled: [item] }, 50_000);
    const tool = findTool('cancel_contractor_booking');
    if (tool === undefined) throw new Error('missing cancel tool');

    const result = tool.invoke(
      state,
      { bookingId: item.id },
      { catalog, seed: SEED },
    );

    expect(result.code).toBe('OK');
    expect(result.state.finance.cashCents).toBe(50_000 - PENALTY_CENTS);
    expect(accountBalanceCents(result.state.ledger, 'accounts_payable')).toBe(
      accountBalanceCents(state.ledger, 'accounts_payable'),
    );
    expect(getCounterpartyReputation(result.state, 'contractor').score).toBe(
      getCounterpartyReputation(state, 'contractor').score - 3,
    );
  });
});
