/** Entity-readiness regressions for the irrigated_120 parcel (IR-01..IR-07). */
import { describe, expect, test } from 'bun:test';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { accrueTermLoanInterest } from '../../../src/farmbench/engine/finance.ts';
import { leaseAuctionReserveCentsPerAcre } from '../../../src/farmbench/engine/lease-engine.ts';
import {
  accountBalanceCents,
  postLedgerEntry,
} from '../../../src/farmbench/engine/ledger.ts';
import { computeNav } from '../../../src/farmbench/engine/scoring.ts';
import {
  assertStateInvariants,
  parcelFeatureContext,
} from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

const PARCEL_ID = 'irrigated_120';
const SEED = 'irrigated-120-audit';

/** Adds cash through the ledger so the state invariant stays satisfied. */
function funded(state: FarmState, cents: number): FarmState {
  const ledger = postLedgerEntry(state.ledger, state.clock, 'test funding', [
    { accountId: 'cash', direction: 'debit', amountCents: cents },
    { accountId: 'owner_equity', direction: 'credit', amountCents: cents },
  ]);
  return {
    ...state,
    ledger,
    finance: {
      ...state.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
  };
}

async function sessionAtDay(seed: string, day: number) {
  const run = await createRun({ seed });
  return createSession({
    ...run,
    state: { ...run.state, clock: clockAtTick((day - 1) * 4) },
  });
}

function fieldFor(state: FarmState, parcelId: string) {
  return state.fields.find((field) => field.parcelId === parcelId);
}

/** The `irrigated_120` rent lot as published by `get_land_auctions`. */
async function irrigatedLot(
  session: ReturnType<typeof createSession>,
): Promise<Record<string, unknown>> {
  const listed = await invokeTool(session, 'get_land_auctions', {});
  expect(listed.code).toBe('OK');
  const lots = (
    listed.data as {
      landAuctions: { lots: readonly Record<string, unknown>[] };
    }
  ).landAuctions.lots;
  const lot = lots.find(
    (candidate) =>
      candidate['parcelId'] === PARCEL_ID && candidate['kind'] === 'rent',
  );
  if (lot === undefined) throw new Error('missing irrigated rent lot');
  return lot;
}

// @lat: [[land-water#Land, leases, and water#Parcels and ownership]]
describe('irrigated_120 entity readiness', () => {
  test('IR-01/IR-06 an acquired pivot field keeps its features, climate and stone', async () => {
    const session = await sessionAtDay(SEED, 2);
    const created = await invokeTool(session, 'create_lease', {
      parcelId: PARCEL_ID,
      leaseId: 'LEASE-IRR-1',
    });
    expect(created.code).toBe('OK');
    const fieldId = (created.data as { fieldId: string }).fieldId;
    const state = session.run.state;
    const field = state.fields.find((candidate) => candidate.id === fieldId);
    if (field === undefined) throw new Error('missing materialized field');
    expect(field.parcelFeatures).toEqual(['irrigation_pivot']);
    expect(field.microclimate).toBeDefined();
    expect(field.stoneLoad ?? 0).toBeGreaterThanOrEqual(0);

    // The pivot identity makes the field winterisable before any right exists.
    const winter = await invokeTool(session, 'get_winterisation_status', {});
    expect(winter.code).toBe('OK');
    const rows = (
      winter.data as {
        fields: readonly { fieldId: string; enablingTool: string | null }[];
      }
    ).fields;
    const row = rows.find((candidate) => candidate.fieldId === fieldId);
    expect(row?.enablingTool).toBe('winterise_irrigation');

    // Servicing the pivot works on the freshly acquired field.
    const serviced = await invokeTool(session, 'manage_water_ops', {
      action: 'pivot',
      fieldId,
    });
    expect(serviced.code).toBe('OK');
    const after = session.run.state.fields.find(
      (candidate) => candidate.id === fieldId,
    );
    expect(after?.pivotUniformityPct ?? 0).toBeGreaterThanOrEqual(85);
  });

  test('IR-01 a dryland parcel never gains a pivot identity', async () => {
    const session = await sessionAtDay(SEED, 2);
    const created = await invokeTool(session, 'create_lease', {
      parcelId: 'dads_place_240',
      leaseId: 'LEASE-DADS-1',
    });
    expect(created.code).toBe('OK');
    const fieldId = (created.data as { fieldId: string }).fieldId;
    const field = session.run.state.fields.find(
      (candidate) => candidate.id === fieldId,
    );
    expect(field?.parcelFeatures ?? []).not.toContain('irrigation_pivot');
    const winter = await invokeTool(session, 'get_winterisation_status', {});
    const rows = (winter.data as { fields: readonly { fieldId: string }[] })
      .fields;
    expect(rows.some((candidate) => candidate.fieldId === fieldId)).toBe(false);
    const serviced = await invokeTool(session, 'manage_water_ops', {
      action: 'pivot',
      fieldId,
    });
    expect(serviced.code).toBe('NO_IRRIGATION_SYSTEM');
  });

  test('IR-02 the parcel mortgage mirrors the land term loan and clears at payoff', async () => {
    const base = await createRun({ seed: SEED });
    const session = createSession({
      ...base,
      state: funded(base.state, 300_000_000),
    });
    const buy = await invokeTool(session, 'buy_land', {
      parcelId: PARCEL_ID,
      financed: true,
    });
    expect(buy.code).toBe('OK');
    const loanId = `land-mortgage-${PARCEL_ID}`;
    const before = session.run.state.land.parcels.find(
      (parcel) => parcel.parcelId === PARCEL_ID,
    );
    expect(before?.mortgageBalanceCents ?? 0).toBeGreaterThan(0);

    // A Night interest accrual capitalizes into the loan and into the parcel.
    const accrued = accrueTermLoanInterest(session.run.state);
    const loan = (accrued.finance.termLoans ?? []).find(
      (candidate) => candidate.id === loanId,
    );
    const accruedParcel = accrued.land.parcels.find(
      (parcel) => parcel.parcelId === PARCEL_ID,
    );
    expect(accruedParcel?.mortgageBalanceCents).toBe(loan?.balanceCents ?? -1);
    expect(accruedParcel?.mortgageBalanceCents ?? 0).toBeGreaterThan(
      before?.mortgageBalanceCents ?? 0,
    );

    // Paying the loan off drops the parcel's contribution from holding NAV.
    const navBefore = computeNav(session.run.state);
    const payoff = await invokeTool(session, 'repay_term_loan', {
      loanId,
      amountCents: loan?.balanceCents ?? 0,
    });
    expect(payoff.code).toBe('OK');
    const after = session.run.state;
    expect(
      (after.finance.termLoans ?? []).some(
        (candidate) => candidate.id === loanId,
      ),
    ).toBe(false);
    const paidParcel = after.land.parcels.find(
      (parcel) => parcel.parcelId === PARCEL_ID,
    );
    expect(paidParcel?.mortgageBalanceCents ?? 0).toBe(0);
    expect(computeNav(after).obligations).toBeLessThan(navBefore.obligations);
  });

  test('IR-03 the rent auction opens before the planting window and awards this crop year', async () => {
    const session = await sessionAtDay(SEED, 50);
    const lot = await irrigatedLot(session);
    expect(lot['isOpen']).toBe(true);
    const winAt = Number(lot['winAtCentsPerAcre']);
    expect(Number.isSafeInteger(winAt)).toBe(true);
    const bid = await invokeTool(session, 'bid_on_land_auction', {
      auctionId: 'auction_irrigated_rent',
      bidCentsPerAcre: winAt,
    });
    expect(bid.code).toBe('OK');
    const state = session.run.state;
    const lease = state.leases?.agreements.find(
      (agreement) => agreement.parcelId === PARCEL_ID,
    );
    if (lease === undefined) throw new Error('missing auction lease');
    // A pre-season win takes possession now, so the 365-day run can plant it.
    expect(lease.termStartYearIndex ?? 0).toBe(0);
    expect(fieldFor(state, PARCEL_ID)).toBeDefined();
    // The auction is closed outside its window.
    const early = await sessionAtDay(SEED, 20);
    const notOpen = await invokeTool(early, 'bid_on_land_auction', {
      auctionId: 'auction_irrigated_rent',
      bidCentsPerAcre: winAt,
    });
    expect(notOpen.code).toBe('AUCTION_NOT_OPEN');
  });

  test('IR-04 a direct lease clears at the auction price instead of undercutting it', async () => {
    const session = await sessionAtDay(SEED, 2);
    const lot = await irrigatedLot(session);
    const reserve = leaseAuctionReserveCentsPerAcre({
      purchasePriceCentsPerAcre: 680_000,
      soilClass: 'A+',
      commodityCycleIndex: 1,
    });
    expect(lot['reserveCentsPerAcre']).toBe(reserve);
    const created = await invokeTool(session, 'create_lease', {
      parcelId: PARCEL_ID,
      leaseId: 'LEASE-IRR-DIRECT',
    });
    expect(created.code).toBe('OK');
    const charged = (created.data as { annualRentCentsPerAcre?: number })
      .annualRentCentsPerAcre;
    expect(charged).toBe(Number(lot['winAtCentsPerAcre']));
    expect(charged ?? 0).toBeGreaterThan(reserve);
  });

  test('L-07 a rent lot publishes one reserve: the gate value', async () => {
    const session = await sessionAtDay(SEED, 50);
    const lot = await irrigatedLot(session);
    expect(lot['reservePriceCents']).toBe(lot['reserveCentsPerAcre']);
  });

  test('IR-05 sale-lot neighbour bids are priced per acre, not off the total', async () => {
    const base = await createRun({ seed: SEED });
    const session = createSession({
      ...base,
      state: funded(base.state, 20_000_000),
    });
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        clock: clockAtTick((125 - 1) * 4),
      },
    };
    const listed = await invokeTool(session, 'get_land_auctions', {});
    const lots = (
      listed.data as {
        landAuctions: { lots: readonly Record<string, unknown>[] };
      }
    ).landAuctions.lots;
    const strip = lots.find(
      (candidate) => candidate['id'] === 'auction_crp_ready_sale',
    );
    if (strip === undefined) throw new Error('missing sale lot');
    const acres = Number(strip['acres']);
    const reserve = Number(strip['reservePriceCents']);
    const winAtPerAcre = Number(strip['winAtCentsPerAcre']);

    const tooLow = await invokeTool(session, 'bid_on_land_auction', {
      auctionId: 'auction_crp_ready_sale',
      bidCents: reserve + 1,
    });
    expect(tooLow.code).toBe('AUCTION_OUTBID');

    const winning = await invokeTool(session, 'bid_on_land_auction', {
      auctionId: 'auction_crp_ready_sale',
      bidCents: winAtPerAcre * acres,
    });
    expect(winning.code).toBe('OK');
  });

  test('L-06 the invariant hub rejects a stripped parcel feature', async () => {
    const session = await sessionAtDay(SEED, 2);
    const created = await invokeTool(session, 'create_lease', {
      parcelId: PARCEL_ID,
      leaseId: 'LEASE-IRR-2',
    });
    expect(created.code).toBe('OK');
    const state = session.run.state;
    const catalog = session.run.catalog.parcels.parcels;
    const context = { parcelFeatures: parcelFeatureContext(catalog) };
    expect(() => assertStateInvariants(state, context)).not.toThrow();
    const stripped: FarmState = {
      ...state,
      fields: state.fields.map((field) =>
        field.parcelId === PARCEL_ID ? { ...field, parcelFeatures: [] } : field,
      ),
    };
    expect(() => assertStateInvariants(stripped, context)).toThrow();
  });
});
