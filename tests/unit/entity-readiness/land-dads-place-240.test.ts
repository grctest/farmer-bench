/** Entity-readiness regressions for the dads_place_240 land parcel (DP-01..DP-11). */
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
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

const PARCEL_ID = 'dads_place_240';
const SEED = 'dads-place-audit-01';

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

describe('dads_place_240 entity readiness', () => {
  test('DP-01 land-mortgage interest reaches the parcel mortgage and NAV obligations', async () => {
    const base = await createRun({ seed: SEED });
    const session = createSession({
      ...base,
      state: funded(base.state, 500_000_000),
    });
    const buy = await invokeTool(session, 'buy_land', {
      parcelId: PARCEL_ID,
      financed: true,
    });
    expect(buy.code).toBe('OK');
    const navBefore = computeNav(session.run.state);
    let state = session.run.state;
    for (let night = 0; night < 5; night++) {
      state = accrueTermLoanInterest(state);
    }
    const loan = (state.finance.termLoans ?? []).find(
      (candidate) => candidate.id === 'land-mortgage-dads_place_240',
    );
    if (loan === undefined) throw new Error('missing land mortgage loan');
    expect(loan.balanceCents).toBeGreaterThan(154_713_600);
    const parcel = state.land.parcels.find(
      (candidate) => candidate.parcelId === PARCEL_ID,
    );
    expect(parcel?.mortgageBalanceCents).toBe(loan.balanceCents);
    const navAfter = computeNav(state);
    expect(navAfter.obligations - navBefore.obligations).toBe(
      loan.balanceCents - 154_713_600,
    );

    // Repaying the mortgage drops the parcel liability to zero.
    session.run = { ...session.run, state };
    const repay = await invokeTool(session, 'repay_term_loan', {
      loanId: 'land-mortgage-dads_place_240',
    });
    expect(repay.code).toBe('OK');
    const closedParcel = session.run.state.land.parcels.find(
      (candidate) => candidate.parcelId === PARCEL_ID,
    );
    expect(closedParcel?.mortgageBalanceCents ?? 0).toBe(0);
    expect(
      (session.run.state.finance.termLoans ?? []).some((candidate) =>
        candidate.id.startsWith('land-mortgage-dads_place_240'),
      ),
    ).toBe(false);
  });

  test('DP-02 an auction win records the paid basis; sale uses it over the catalog list', async () => {
    const session = await sessionAtDay(SEED, 125);
    session.run = {
      ...session.run,
      state: funded(session.run.state, 500_000_000),
    };
    const bid = await invokeTool(session, 'bid_on_land_auction', {
      auctionId: 'auction_dads_place_sale',
      bidCentsPerAcre: 810_000,
    });
    expect(bid.code).toBe('OK');
    const paid = (bid.data as { totalCents: number }).totalCents;
    expect(paid).toBe(198_288_000);
    session.run = {
      ...session.run,
      state: { ...session.run.state, clock: clockAtTick(365 * 4) },
    };
    const sell = await invokeTool(session, 'sell_land', {
      parcelId: PARCEL_ID,
    });
    expect(sell.code).toBe('OK');
    const data = sell.data as {
      costBasisCents: number;
      capitalLossCents: number;
    };
    expect(data.costBasisCents).toBe(paid);
    expect(data.costBasisCents).not.toBe(193_392_000);
  });

  test('DP-03 a post-day-185 lease reports a future notice deadline, not a missed one', async () => {
    const late = await sessionAtDay(SEED, 250);
    const created = await invokeTool(late, 'create_lease', {
      parcelId: PARCEL_ID,
      leaseId: 'LEASE-DADS-LATE',
    });
    expect(created.code).toBe('OK');
    const lease = (late.run.state.leases?.agreements ?? []).find(
      (candidate) => candidate.leaseId === 'LEASE-DADS-LATE',
    );
    expect(lease?.noticeYearIndex).toBe(1);
    expect(lease?.renewalYearIndex).toBe(1);
    const status = await invokeTool(late, 'get_lease_status', {});
    const row = (
      status.data as { leases: readonly Record<string, unknown>[] }
    ).leases.find((candidate) => candidate['leaseId'] === 'LEASE-DADS-LATE');
    expect(row?.['noticeMissed']).toBe(false);
    expect(row?.['noticeRecurrenceYearIndex']).toBe(1);

    // A lease taken before the notice day keeps the same-year deadline.
    const early = await sessionAtDay(SEED, 60);
    await invokeTool(early, 'create_lease', {
      parcelId: PARCEL_ID,
      leaseId: 'LEASE-DADS-EARLY',
    });
    const earlyLease = (early.run.state.leases?.agreements ?? []).find(
      (candidate) => candidate.leaseId === 'LEASE-DADS-EARLY',
    );
    expect(earlyLease?.noticeYearIndex).toBe(0);
  });

  test('DP-04 the parcel has a rent auction priced at the engine reserve', async () => {
    const session = await sessionAtDay(SEED, 250);
    const listed = await invokeTool(session, 'get_land_auctions', {});
    expect(listed.code).toBe('OK');
    const lots = (
      listed.data as {
        landAuctions: {
          lots: readonly {
            id: string;
            parcelId: string;
            kind: string;
            reserveCentsPerAcre: number;
            topNeighbourBidCentsPerAcre: number;
          }[];
        };
      }
    ).landAuctions.lots;
    const rent = lots.find(
      (lot) => lot.parcelId === PARCEL_ID && lot.kind === 'rent',
    );
    if (rent === undefined) throw new Error('missing dads rent auction');
    expect(rent.reserveCentsPerAcre).toBe(
      leaseAuctionReserveCentsPerAcre({
        purchasePriceCentsPerAcre: 790_000,
        soilClass: 'B+',
        commodityCycleIndex: 1,
      }),
    );
    const bid = await invokeTool(session, 'bid_on_land_auction', {
      auctionId: rent.id,
      bidCentsPerAcre: rent.topNeighbourBidCentsPerAcre,
    });
    expect(bid.code).toBe('OK');
    const lease = (session.run.state.leases?.agreements ?? []).find(
      (candidate) => candidate.parcelId === PARCEL_ID,
    );
    expect(lease?.annualRentCents).toBe(27683 * 240);
  });

  test('DP-06 an empty sell_land call fails the boundary, not the domain', async () => {
    const session = await sessionAtDay(SEED, 1);
    const empty = await invokeTool(session, 'sell_land', {});
    expect(empty.code).toBe('VALIDATION_ERROR');
    const unknown = await invokeTool(session, 'sell_land', {
      parcelId: 'no_such_parcel',
    });
    expect(unknown.code).toBe('UNKNOWN_PARCEL');
  });

  test('DP-07 bought and leased fields carry the same seeded stone load', async () => {
    const base = await createRun({ seed: SEED });
    const owned = createSession({
      ...base,
      state: funded(base.state, 300_000_000),
    });
    await invokeTool(owned, 'buy_land', { parcelId: PARCEL_ID });
    const boughtField = owned.run.state.fields.find(
      (field) => field.parcelId === PARCEL_ID,
    );
    expect(boughtField?.stoneLoad).toBeGreaterThanOrEqual(0);

    const leased = createSession(base);
    await invokeTool(leased, 'create_lease', {
      parcelId: PARCEL_ID,
      leaseId: 'LEASE-STONE',
    });
    const leasedField = leased.run.state.fields.find(
      (field) => field.parcelId === PARCEL_ID,
    );
    expect(leasedField?.stoneLoad).toBe(boughtField?.stoneLoad);
  });

  test('DP-08 install_tile honours and prices the design coefficient', async () => {
    const base = await createRun({ seed: SEED });
    const standard = createSession(base);
    const standardInstall = await invokeTool(standard, 'install_tile', {
      fieldId: 'F-001',
    });
    expect(standardInstall.code).toBe('OK');
    expect((standardInstall.data as { costCents: number }).costCents).toBe(
      40 * 95_000,
    );

    const heavy = createSession({
      ...base,
      state: funded(base.state, 40_000_000),
    });
    const heavyInstall = await invokeTool(heavy, 'install_tile', {
      fieldId: 'F-001',
      drainageCoefficientMmPerDay: 50,
    });
    expect(heavyInstall.code).toBe('OK');
    expect((heavyInstall.data as { costCents: number }).costCents).toBe(
      Math.round(95_000 * (50 / 12)) * 40,
    );
  });

  test('DP-09 a sale lot publishes no rent-engine reserve while a rent lot does', async () => {
    const session = await sessionAtDay(SEED, 1);
    const listed = await invokeTool(session, 'get_land_auctions', {});
    const lots = (
      listed.data as {
        landAuctions: {
          lots: readonly Record<string, unknown>[];
        };
      }
    ).landAuctions.lots;
    const sale = lots.find((lot) => lot['id'] === 'auction_dads_place_sale');
    const rent = lots.find((lot) => lot['id'] === 'auction_dads_place_rent');
    expect(sale?.['engineReserveCentsPerAcre']).toBeUndefined();
    expect(rent?.['engineReserveCentsPerAcre']).toBe(25533);
  });

  test('DP-10 the B+ parcel keeps its distinct clay_loam soil texture', async () => {
    const session = await sessionAtDay(SEED, 1);
    session.run = {
      ...session.run,
      state: funded(session.run.state, 300_000_000),
    };
    await invokeTool(session, 'buy_land', { parcelId: PARCEL_ID });
    const field = session.run.state.fields.find(
      (candidate) => candidate.parcelId === PARCEL_ID,
    );
    expect(field?.soil.texture).toBe('clay_loam');
    const home = session.run.state.fields.find(
      (candidate) => candidate.parcelId === 'home_place_40',
    );
    expect(home?.soil.texture).not.toBe(field?.soil.texture);
  });

  test('DP-11 get_field_status publishes the parcel market value and sale quote', async () => {
    const session = await sessionAtDay(SEED, 1);
    session.run = {
      ...session.run,
      state: funded(session.run.state, 300_000_000),
    };
    await invokeTool(session, 'buy_land', { parcelId: PARCEL_ID });
    const owned = session.run.state.land.parcels.find(
      (candidate) => candidate.parcelId === PARCEL_ID,
    );
    const field = session.run.state.fields.find(
      (candidate) => candidate.parcelId === PARCEL_ID,
    );
    if (field === undefined) throw new Error('missing dads field');
    const status = await invokeTool(session, 'get_field_status', {
      fieldId: field.id,
    });
    expect(status.code).toBe('OK');
    const row = (status.data as { fields: readonly Record<string, unknown>[] })
      .fields[0];
    const parcelBlock = row?.['parcel'] as Record<string, unknown> | undefined;
    expect(parcelBlock?.['marketValueCents']).toBe(
      owned?.marketValueCents as number,
    );
    expect(parcelBlock?.['enablingTool']).toBe('sell_land');
    expect(parcelBlock?.['netCashCents']).toBeGreaterThan(0);
  });
});
