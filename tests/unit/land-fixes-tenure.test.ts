/** Acceptance: starting-lease buyout flips tenure and land finance posts a mortgage. */
import { describe, expect, test } from 'bun:test';
import { clockAtTick } from '../../src/farmbench/engine/clock.ts';
import { createRun, navSnapshot } from '../../src/farmbench/engine/facade.ts';
import { accountBalanceCents } from '../../src/farmbench/engine/ledger.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';

interface BuyResult {
  readonly buyout: boolean;
  readonly financed: boolean;
  readonly totalCents: number;
  readonly downPaymentCents: number;
  readonly mortgageCents: number;
  readonly retiredLeaseIds: readonly string[];
}

/** Reads the first matching parcel from the session state. */
function heldParcel(session: ReturnType<typeof createSession>, id: string) {
  return session.run.state.land.parcels.find(
    (parcel) => parcel.parcelId === id,
  );
}

// @lat: [[land-water#Land, leases, and water#Parcels and ownership]]
describe('land fixes: tenure and finance', () => {
  test('starting parcel buyout flips tenure once, retires rent and permits a sale', async () => {
    const session = createSession(await createRun({ seed: 'land-fix-buyout' }));
    const first = await invokeTool(session, 'buy_land', {
      parcelId: 'home_place_40',
    });
    expect(first.code).toBe('OK');
    const data = first.data as BuyResult;
    expect(data.buyout).toBe(true);
    expect(data.retiredLeaseIds).toContain('home_place_40');

    const owned = heldParcel(session, 'home_place_40');
    expect(owned?.tenure).toBe('owned');
    expect(owned?.marketValueCents).toBe(data.totalCents);
    expect(owned?.annualRentCents).toBeNull();
    expect(
      (session.run.state.leases?.agreements ?? []).some(
        (agreement) =>
          agreement.leaseId === 'home_place_40' && !agreement.terminated,
      ),
    ).toBe(false);
    expect(
      session.run.state.scheduled.some(
        (item) => item.productId === 'home_place_40',
      ),
    ).toBe(false);

    const repeated = await invokeTool(session, 'buy_land', {
      parcelId: 'home_place_40',
    });
    expect(repeated.code).toBe('ALREADY_HELD');
    const sold = await invokeTool(session, 'sell_land', {
      parcelId: 'home_place_40',
    });
    expect(sold.code).toBe('OK');
    expect(heldParcel(session, 'home_place_40')).toBeUndefined();
  });

  test('a starting buyout with financed=false posts cash only', async () => {
    const session = createSession(
      await createRun({ seed: 'land-fix-cash-buyout' }),
    );
    const result = await invokeTool(session, 'buy_land', {
      parcelId: 'home_place_40',
    });
    const data = result.data as BuyResult;
    expect(data.financed).toBe(false);
    expect(data.mortgageCents).toBe(0);
    expect(
      heldParcel(session, 'home_place_40')?.mortgageBalanceCents,
    ).toBeUndefined();
  });

  test('financed buy posts a land mortgage that NAV subtracts', async () => {
    const session = createSession(
      await createRun({ seed: 'land-fix-mortgage' }),
    );
    const result = await invokeTool(session, 'buy_land', {
      parcelId: 'crp_ready_strip_35',
      financed: true,
      amountCents: 2_000_000,
    });
    expect(result.code).toBe('OK');
    const data = result.data as BuyResult;
    expect(data.mortgageCents).toBe(data.totalCents - data.downPaymentCents);
    expect(
      heldParcel(session, 'crp_ready_strip_35')?.mortgageBalanceCents,
    ).toBe(data.mortgageCents);
    expect(accountBalanceCents(session.run.state.ledger, 'term_loan')).toBe(
      data.mortgageCents,
    );
    const cleared = {
      ...session.run,
      state: {
        ...session.run.state,
        land: {
          parcels: session.run.state.land.parcels.map((parcel) =>
            parcel.parcelId === 'crp_ready_strip_35'
              ? { ...parcel, mortgageBalanceCents: 0 }
              : parcel,
          ),
        },
      },
    };
    expect(navSnapshot(session.run).navCents).toBeLessThan(
      navSnapshot(cleared).navCents,
    );
  });

  test('financed buy with an impossible down payment leaves state unchanged', async () => {
    const session = createSession(
      await createRun({ seed: 'land-fix-bad-down' }),
    );
    const before = session.run.state;
    const result = await invokeTool(session, 'buy_land', {
      parcelId: 'crp_ready_strip_35',
      financed: true,
      amountCents: 99_999_999,
    });
    expect(result.code).toBe('VALIDATION_ERROR');
    expect(session.run.state.land.parcels).toBe(before.land.parcels);
    expect(session.run.state.finance.cashCents).toBe(before.finance.cashCents);
  });

  test('a completed year produces an engine capital gain on sale', async () => {
    const run = await createRun({ seed: 'land-fix-capital-gain' });
    const owned = {
      parcelId: 'crp_ready_strip_35',
      acres: 35,
      soilClass: 'C',
      tenure: 'owned' as const,
      annualRentCents: null,
      marketValueCents: 6_426_000,
    };
    const session = createSession({
      ...run,
      state: {
        ...run.state,
        clock: clockAtTick(365 * 4),
        land: { parcels: [...run.state.land.parcels, owned] },
      },
    });
    const before = accountBalanceCents(
      session.run.state.ledger,
      'other_income',
    );
    const result = await invokeTool(session, 'sell_land', {
      parcelId: 'crp_ready_strip_35',
    });
    expect(result.code).toBe('OK');
    const data = result.data as {
      capitalGainCents: number;
      revaluationApplied: boolean;
      bookQuoteCents: number;
    };
    expect(data.bookQuoteCents).toBe(owned.marketValueCents);
    expect(data.revaluationApplied).toBe(true);
    expect(data.capitalGainCents).toBeGreaterThan(0);
    expect(
      accountBalanceCents(session.run.state.ledger, 'other_income') - before,
    ).toBe(data.capitalGainCents);
  });
});
