/** Entity-readiness regressions for hill_quarter_160 (F1..F8). */
import { describe, expect, test } from 'bun:test';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { leaseRentNight } from '../../../src/farmbench/engine/finance/obligations-night.ts';
import {
  leaseAuctionReserveCentsPerAcre,
  renewLeasesOnNoticeDay,
} from '../../../src/farmbench/engine/lease-engine.ts';
import {
  accountBalanceCents,
  postLedgerEntry,
} from '../../../src/farmbench/engine/ledger.ts';
import { computeNav } from '../../../src/farmbench/engine/scoring.ts';
import { runoffForField } from '../../../src/farmbench/engine/soil.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

const PARCEL_ID = 'hill_quarter_160';
const SEED = 'hill-quarter-audit';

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

// @lat: [[land-water#Land, leases, and water#Parcels and ownership]]
describe('hill_quarter_160 entity readiness', () => {
  test('F1 a mortgage principal repayment lowers the parcel liability and NAV obligations', async () => {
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
    const navBefore = computeNav(session.run.state);
    const parcelBefore = session.run.state.land.parcels.find(
      (parcel) => parcel.parcelId === PARCEL_ID,
    );
    const mortgageBefore = parcelBefore?.mortgageBalanceCents ?? 0;
    expect(mortgageBefore).toBeGreaterThan(0);

    const repay = await invokeTool(session, 'repay_term_loan', {
      loanId: `land-mortgage-${PARCEL_ID}`,
      amountCents: 10_000_000,
    });
    expect(repay.code).toBe('OK');
    const after = session.run.state;
    const loanAfter = (after.finance.termLoans ?? []).find(
      (loan) => loan.id === `land-mortgage-${PARCEL_ID}`,
    );
    const parcelAfter = after.land.parcels.find(
      (parcel) => parcel.parcelId === PARCEL_ID,
    );
    expect(parcelAfter?.mortgageBalanceCents).toBe(loanAfter?.balanceCents);
    expect(parcelAfter?.mortgageBalanceCents).toBe(mortgageBefore - 10_000_000);
    const navAfter = computeNav(after);
    expect(navBefore.obligations - navAfter.obligations).toBe(10_000_000);

    // A refinance rolls the fee into the live loan and the parcel mirrors it.
    const refinance = await invokeTool(session, 'refinance_loan', {
      loanId: `land-mortgage-${PARCEL_ID}`,
    });
    expect(refinance.code).toBe('OK');
    const refinancedState = session.run.state;
    const refinancedLoan = (refinancedState.finance.termLoans ?? []).find(
      (loan) => loan.id.startsWith(`land-mortgage-${PARCEL_ID}-refi-`),
    );
    const refinancedParcel = refinancedState.land.parcels.find(
      (parcel) => parcel.parcelId === PARCEL_ID,
    );
    expect(refinancedParcel?.mortgageBalanceCents).toBe(
      refinancedLoan?.balanceCents,
    );
  });

  test('F2 a refused renewal releases the parcel and field once the term closes', async () => {
    const session = await sessionAtDay(SEED, 60);
    const created = await invokeTool(session, 'create_lease', {
      parcelId: PARCEL_ID,
      leaseId: 'LEASE-HILL',
    });
    expect(created.code).toBe('OK');
    const notice = await invokeTool(session, 'give_lease_notice', {
      leaseId: 'LEASE-HILL',
    });
    expect(notice.code).toBe('OK');

    // Day-185 sweep refuses the renewal but possession runs to term end.
    const refusedClock = clockAtTick((185 - 1) * 4);
    const refused = renewLeasesOnNoticeDay(
      { ...session.run.state, clock: refusedClock },
      refusedClock,
    );
    const refusedLease = refused.leases?.agreements.find(
      (agreement) => agreement.leaseId === 'LEASE-HILL',
    );
    expect(refusedLease?.renewalRefusedYearIndex).toBe(0);
    expect(
      refused.land.parcels.some((parcel) => parcel.parcelId === PARCEL_ID),
    ).toBe(true);

    // The next term's first Night gives the ground back.
    const nextClock = clockAtTick(365 * 4);
    const released = leaseRentNight(
      { ...refused, clock: nextClock },
      { clock: nextClock, seed: SEED, inspectionProbability: 0 },
    );
    expect(
      released.leases?.agreements.find(
        (agreement) => agreement.leaseId === 'LEASE-HILL',
      )?.terminated,
    ).toBe(true);
    expect(
      released.land.parcels.some((parcel) => parcel.parcelId === PARCEL_ID),
    ).toBe(false);
    expect(fieldFor(released, PARCEL_ID)).toBeUndefined();

    // The ground is re-leasable immediately.
    const releasable = createSession({
      ...session.run,
      state: { ...released, clock: clockAtTick(365 * 4) },
    });
    const again = await invokeTool(releasable, 'create_lease', {
      parcelId: PARCEL_ID,
      leaseId: 'LEASE-HILL-2',
    });
    expect(again.code).toBe('OK');
  });

  test('F2b a missed notice still renews and keeps the parcel', async () => {
    const session = await sessionAtDay(SEED, 60);
    const created = await invokeTool(session, 'create_lease', {
      parcelId: PARCEL_ID,
      leaseId: 'LEASE-HILL-RENEW',
    });
    expect(created.code).toBe('OK');
    const clock = clockAtTick((185 - 1) * 4);
    const renewed = renewLeasesOnNoticeDay(
      { ...session.run.state, clock },
      clock,
    );
    const agreement = renewed.leases?.agreements.find(
      (candidate) => candidate.leaseId === 'LEASE-HILL-RENEW',
    );
    expect(agreement?.terminated).toBe(false);
    expect(agreement?.pendingRenewalAnnualRentCents).toBeGreaterThan(0);
    expect(
      renewed.land.parcels.some((parcel) => parcel.parcelId === PARCEL_ID),
    ).toBe(true);
  });

  test('F3 the soil-class reserve stays visible and is what create_lease charges', async () => {
    const session = await createSession(await createRun({ seed: SEED }));
    const hillReserve = leaseAuctionReserveCentsPerAcre({
      purchasePriceCentsPerAcre: 340_000,
      soilClass: 'C',
      commodityCycleIndex: 1,
    });
    const irrigatedReserve = leaseAuctionReserveCentsPerAcre({
      purchasePriceCentsPerAcre: 680_000,
      soilClass: 'A+',
      commodityCycleIndex: 1,
    });
    expect(hillReserve).toBeLessThan(irrigatedReserve);

    const listed = await invokeTool(session, 'get_land_auctions', {});
    const lots = (
      listed.data as {
        landAuctions: {
          lots: readonly {
            parcelId: string;
            kind: string;
            reserveCentsPerAcre?: number;
            winAtCentsPerAcre?: number;
          }[];
        };
      }
    ).landAuctions.lots;
    const hillRent = lots.find(
      (lot) => lot.parcelId === PARCEL_ID && lot.kind === 'rent',
    );
    expect(hillRent?.reserveCentsPerAcre).toBe(hillReserve);
    expect(hillRent?.winAtCentsPerAcre ?? 0).toBeGreaterThanOrEqual(
      hillReserve,
    );

    const leased = await invokeTool(session, 'create_lease', {
      parcelId: PARCEL_ID,
      leaseId: 'LEASE-HILL-RENT',
    });
    expect(leased.code).toBe('OK');
    // Direct leasing clears at the auction price (reserve beaten by the top
    // neighbour bid), so the bypass no longer undercuts the rent auction.
    expect(
      (leased.data as { annualRentCentsPerAcre?: number })
        .annualRentCentsPerAcre,
    ).toBe(hillRent?.winAtCentsPerAcre);

    const lowCycle = leaseAuctionReserveCentsPerAcre({
      purchasePriceCentsPerAcre: 340_000,
      soilClass: 'C',
      commodityCycleIndex: 0.6,
    });
    expect(lowCycle).toBeLessThan(hillReserve);
  });

  test('F4 an owned parcel can be pledged and the sale guard names the lien tool', async () => {
    const base = await createRun({ seed: SEED });
    const session = createSession({
      ...base,
      state: funded(base.state, 300_000_000),
    });
    const buy = await invokeTool(session, 'buy_land', { parcelId: PARCEL_ID });
    expect(buy.code).toBe('OK');
    const pledge = await invokeTool(session, 'pledge_collateral', {
      collateralId: PARCEL_ID,
    });
    expect(pledge.code).toBe('OK');
    expect(
      (pledge.data as { collateralValueCents: number }).collateralValueCents,
    ).toBeGreaterThan(0);

    const blocked = await invokeTool(session, 'sell_land', {
      parcelId: PARCEL_ID,
    });
    expect(blocked.code).toBe('SALE_REQUIRES_LIEN_RELEASE');
    expect((blocked.data as { enablingTool?: string }).enablingTool).toBe(
      'pay_off_lien',
    );
  });

  test('F5 a freshly acquired C quarter discloses non-zero erosion exposure', async () => {
    const base = await createRun({ seed: SEED });
    const session = createSession({
      ...base,
      state: funded(base.state, 300_000_000),
    });
    expect(
      (await invokeTool(session, 'buy_land', { parcelId: PARCEL_ID })).code,
    ).toBe('OK');
    const field = fieldFor(session.run.state, PARCEL_ID);
    if (field === undefined) throw new Error('missing hill field');
    const erosion = await invokeTool(session, 'get_erosion_status', {
      fieldId: field.id,
    });
    expect(erosion.code).toBe('OK');
    const data = erosion.data as {
      erosionLossKgHa: number;
      erosionBasis: string;
      slopePct: number;
    };
    expect(data.slopePct).toBe(6);
    expect(data.erosionLossKgHa).toBeGreaterThan(0);
    expect(data.erosionBasis).toBe('estimated');

    const status = await invokeTool(session, 'get_field_status', {
      fieldId: field.id,
    });
    const rows = (status.data as { fields: readonly Record<string, unknown>[] })
      .fields;
    expect(rows[0]?.['erosionLossKgHa']).toBeGreaterThan(0);

    const wet = runoffForField({ field, precipMm: 20 });
    expect(wet.phosphorusKgHa + wet.potassiumKgHa).toBeGreaterThan(0);
  });

  test('F6 the invariant hub rejects a corrupted zone acreage', async () => {
    const run = await createRun({ seed: SEED });
    expect(() => assertStateInvariants(run.state)).not.toThrow();
    const field = run.state.fields[0];
    if (field === undefined || (field.zones ?? []).length === 0) {
      throw new Error('opening field has no zones');
    }
    const corrupted: FarmState = {
      ...run.state,
      fields: run.state.fields.map((candidate) =>
        candidate.id === field.id
          ? {
              ...candidate,
              zones: (candidate.zones ?? []).map((zone, index) =>
                index === 0 ? { ...zone, acres: candidate.acres + 1 } : zone,
              ),
            }
          : candidate,
      ),
    };
    expect(() => assertStateInvariants(corrupted)).toThrow();
  });

  test('F7 the parcel catalog advertises erodibility on auction and field reads', async () => {
    const session = await createSession(await createRun({ seed: SEED }));
    const listed = await invokeTool(session, 'get_land_auctions', {});
    const lots = (
      listed.data as {
        landAuctions: {
          lots: readonly Record<string, unknown>[];
        };
      }
    ).landAuctions.lots;
    const hill = lots.find((lot) => lot['parcelId'] === PARCEL_ID);
    expect(hill?.['parcelFeatures']).toContain('erodible');
    expect(typeof hill?.['erosionRiskNote']).toBe('string');

    const ownedBase = await createRun({ seed: SEED });
    const owned = createSession({
      ...ownedBase,
      state: funded(ownedBase.state, 300_000_000),
    });
    expect(
      (await invokeTool(owned, 'buy_land', { parcelId: PARCEL_ID })).code,
    ).toBe('OK');
    const field = fieldFor(owned.run.state, PARCEL_ID);
    if (field === undefined) throw new Error('missing hill field');
    const status = await invokeTool(owned, 'get_field_status', {
      fieldId: field.id,
    });
    const row = (status.data as { fields: readonly Record<string, unknown>[] })
      .fields[0];
    expect(row?.['parcelFeatures']).toContain('erodible');
    expect(typeof row?.['erosionRiskNote']).toBe('string');
  });

  test('F8 bought and auction-won fields carry the same seeded stone load', async () => {
    const base = await createRun({ seed: SEED });
    const owned = createSession({
      ...base,
      state: funded(base.state, 300_000_000),
    });
    expect(
      (await invokeTool(owned, 'buy_land', { parcelId: PARCEL_ID })).code,
    ).toBe('OK');
    const boughtStone = fieldFor(owned.run.state, PARCEL_ID)?.stoneLoad;
    expect(typeof boughtStone).toBe('number');

    const auctionRun = await sessionAtDay(SEED, 255);
    const listed = await invokeTool(auctionRun, 'get_land_auctions', {});
    const lots = (
      listed.data as {
        landAuctions: {
          lots: readonly {
            id: string;
            parcelId: string;
            kind: string;
            topNeighbourBidCentsPerAcre?: number;
          }[];
        };
      }
    ).landAuctions.lots;
    const hillRent = lots.find(
      (lot) => lot.parcelId === PARCEL_ID && lot.kind === 'rent',
    );
    if (hillRent === undefined) throw new Error('missing hill rent lot');
    let bid = hillRent.topNeighbourBidCentsPerAcre ?? 0;
    let result = await invokeTool(auctionRun, 'bid_on_land_auction', {
      auctionId: hillRent.id,
      bidCentsPerAcre: bid,
    });
    for (
      let attempt = 0;
      result.code === 'AUCTION_OUTBID' && attempt < 3;
      attempt++
    ) {
      bid =
        (result.data as { suggestedBidCents?: number }).suggestedBidCents ??
        bid;
      result = await invokeTool(auctionRun, 'bid_on_land_auction', {
        auctionId: hillRent.id,
        bidCentsPerAcre: bid,
      });
    }
    expect(result.code).toBe('OK');
    expect(fieldFor(auctionRun.run.state, PARCEL_ID)?.stoneLoad).toBe(
      boughtStone,
    );
  });
});
