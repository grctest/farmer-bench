/** Entity-readiness regressions for the home_place_40 starting-lease parcel (HP-01..HP-17). */
import { describe, expect, test } from 'bun:test';
import {
  hashCatalogBundle,
  loadCatalogBundle,
} from '../../../src/farmbench/catalog/loader.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  applyPendingLeaseRenewals,
  renewLeasesOnNoticeDay,
} from '../../../src/farmbench/engine/lease-engine.ts';
import { startingLeaseBuyoutPricePerAcreCents } from '../../../src/farmbench/engine/parcel-transfers.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

const PARCEL_ID = 'home_place_40';
const SEED = 'home-place-audit-01';

function atDay<T extends { state: { clock: unknown } }>(
  run: T,
  day: number,
  year = 0,
): T {
  return {
    ...run,
    state: { ...run.state, clock: clockAtTick((year * 365 + day - 1) * 4) },
  };
}

describe('home_place_40 entity readiness', () => {
  test('HP-01 the buyout quote is parcel-local, not another parcel minimum', async () => {
    const run = await createRun({ seed: SEED });
    const session = createSession(run);
    const buy = await invokeTool(session, 'buy_land', { parcelId: PARCEL_ID });
    expect(buy.code).toBe('OK');
    const data = buy.data as {
      priceCents: number;
      quoteSource: string;
      totalCents: number;
    };
    expect(data.priceCents).toBe(220_000 * 40);
    expect(data.quoteSource).toBe('catalog_parcel_buyout_quote');
    expect(
      startingLeaseBuyoutPricePerAcreCents({
        buyout_price_cents_per_acre: 220_000,
      }),
    ).toBe(220_000);
    expect(
      startingLeaseBuyoutPricePerAcreCents({
        buyout_price_cents_per_acre: null,
      }),
    ).toBeNull();
    expect(startingLeaseBuyoutPricePerAcreCents({})).toBeNull();
  });

  test('HP-01 a catalog without a local buyout quote refuses buyout instead of using another parcel', async () => {
    const base = await loadCatalogBundle();
    const noQuote = {
      ...base,
      parcels: {
        ...base.parcels,
        parcels: base.parcels.parcels.map((parcel) =>
          parcel.id === PARCEL_ID
            ? { ...parcel, buyout_price_cents_per_acre: null }
            : parcel,
        ),
      },
    };
    noQuote.hash = hashCatalogBundle(noQuote);
    const run = await createRun({ seed: SEED, catalog: noQuote });
    const session = createSession(run);
    const buy = await invokeTool(session, 'buy_land', { parcelId: PARCEL_ID });
    expect(buy.code).toBe('NOT_FOR_SALE');
  });

  test('HP-02 day-185 missed notice uplifts the starting lease and posts a renewal notice', async () => {
    const run = await createRun({ seed: SEED });
    const session = createSession(atDay(run, 185));
    const renewed = renewLeasesOnNoticeDay(
      session.run.state,
      session.run.state.clock,
    );
    const agreement = renewed.leases?.agreements.find(
      (row) => row.leaseId === PARCEL_ID,
    );
    expect(agreement?.pendingRenewalAnnualRentCents).toBe(113_400);
    expect(agreement?.noticeYearIndex).toBe(1);
    expect(agreement?.renewalYearIndex).toBe(1);
    expect(
      renewed.notices.some((notice) => notice.code === 'LEASE_RENEWAL'),
    ).toBe(true);
    const nextYear = {
      ...renewed,
      clock: clockAtTick(365 * 4),
    };
    const applied = applyPendingLeaseRenewals(nextYear, nextYear.clock);
    const rolled = applied.leases?.agreements.find(
      (row) => row.leaseId === PARCEL_ID,
    );
    expect(rolled?.annualRentCents).toBe(113_400);
    expect(
      applied.land.parcels.find((parcel) => parcel.parcelId === PARCEL_ID)
        ?.annualRentCents,
    ).toBe(113_400);
  });

  test('HP-02 a timely notice ends the lease instead of renewing it', async () => {
    const run = await createRun({ seed: SEED });
    const session = createSession(atDay(run, 180));
    const notice = await invokeTool(session, 'give_lease_notice', {
      leaseId: PARCEL_ID,
    });
    expect(notice.code).toBe('OK');
    session.run = atDay(session.run, 185);
    const clock = session.run.state.clock;
    const renewed = renewLeasesOnNoticeDay(session.run.state, clock);
    const agreement = renewed.leases?.agreements.find(
      (row) => row.leaseId === PARCEL_ID,
    );
    expect(agreement?.pendingRenewalAnnualRentCents).toBeUndefined();
    expect(agreement?.renewalRefusedYearIndex).toBe(0);
  });

  test('HP-03 terminating the lease frees the parcel for the day-250 rent auction', async () => {
    const run = await createRun({ seed: SEED });
    const active = createSession(atDay(run, 250));
    const blocked = await invokeTool(active, 'bid_on_land_auction', {
      auctionId: 'auction_home_place_rent',
      bidCentsPerAcre: 40_000,
    });
    expect(blocked.code).toBe('ALREADY_HELD');

    const session = createSession(run);
    expect(
      (await invokeTool(session, 'give_lease_notice', { leaseId: PARCEL_ID }))
        .code,
    ).toBe('OK');
    const terminated = await invokeTool(session, 'terminate_lease', {
      leaseId: PARCEL_ID,
    });
    expect(terminated.code).toBe('OK');
    expect(
      session.run.state.land.parcels.some(
        (parcel) => parcel.parcelId === PARCEL_ID,
      ),
    ).toBe(false);

    session.run = atDay(session.run, 250);
    const listed = await invokeTool(session, 'get_land_auctions', {});
    const lots = (
      listed.data as {
        landAuctions: {
          lots: readonly {
            id: string;
            parcelId: string;
            winAtCentsPerAcre?: number;
            topNeighbourBidCentsPerAcre?: number;
          }[];
        };
      }
    ).landAuctions.lots;
    const lot = lots.find(
      (candidate) => candidate.id === 'auction_home_place_rent',
    );
    expect(lot).toBeDefined();
    const bid = await invokeTool(session, 'bid_on_land_auction', {
      auctionId: 'auction_home_place_rent',
      bidCentsPerAcre: lot?.topNeighbourBidCentsPerAcre ?? 28_000,
    });
    expect(bid.code).toBe('OK');
    expect(
      session.run.state.land.parcels.some(
        (parcel) => parcel.parcelId === PARCEL_ID,
      ),
    ).toBe(true);
    expect(
      session.run.state.leases?.agreements.some(
        (agreement) => agreement.parcelId === PARCEL_ID,
      ),
    ).toBe(true);
  });

  test('HP-04 re-acquired home-place fields carry the home-yard parcel features', async () => {
    const run = await createRun({ seed: SEED });
    const session = createSession(run);
    const bought = await invokeTool(session, 'buy_land', {
      parcelId: PARCEL_ID,
    });
    expect(bought.code).toBe('OK');
    const sold = await invokeTool(session, 'sell_land', {
      parcelId: PARCEL_ID,
    });
    expect(sold.code).toBe('OK');
    const leased = await invokeTool(session, 'create_lease', {
      parcelId: PARCEL_ID,
    });
    expect(leased.code).toBe('OK');
    const field = session.run.state.fields.find(
      (candidate) => candidate.parcelId === PARCEL_ID,
    );
    expect(field?.parcelFeatures).toContain('home_yard');
    expect(field?.parcelFeatures).toContain('hopper');
  });

  test('HP-05 the lease notice deadline is observable and clears after filing notice', async () => {
    const run = await createRun({ seed: SEED });
    const session = createSession(atDay(run, 182));
    const before = await invokeTool(session, 'get_observation', {});
    const deadlinesBefore = (
      before.data as {
        deadlines: readonly {
          id: string;
          kind: string;
          enablingTool?: string;
        }[];
      }
    ).deadlines;
    const noticeDeadline = deadlinesBefore.find(
      (row) => row.id === `lease:${PARCEL_ID}:notice`,
    );
    expect(noticeDeadline?.kind).toBe('lease_notice');
    expect(noticeDeadline?.enablingTool).toBe('give_lease_notice');

    const filed = await invokeTool(session, 'give_lease_notice', {
      leaseId: PARCEL_ID,
    });
    expect(filed.code).toBe('OK');
    const after = await invokeTool(session, 'get_observation', {});
    const deadlinesAfter = (
      after.data as { deadlines: readonly { id: string }[] }
    ).deadlines;
    expect(
      deadlinesAfter.some((row) => row.id === `lease:${PARCEL_ID}:notice`),
    ).toBe(false);
  });

  test('HP-06 the opening rent readout reconciles with the catalog rate and shows the discount', async () => {
    const run = await createRun({ seed: SEED });
    const session = createSession(run);
    const status = await invokeTool(session, 'get_lease_status', {});
    expect(status.code).toBe('OK');
    const row = (status.data as { leases: readonly Record<string, unknown>[] })
      .leases[0];
    expect(row?.['annualRentCents']).toBe(108_000);
    expect(row?.['annualRentCentsPerAcre']).toBe(2_700);
    expect(row?.['catalogAnnualRentCentsPerAcre']).toBe(22_500);
    expect(row?.['rentDiscountFactor']).toBeCloseTo(0.12, 6);
  });

  test('HP-07/HP-17 parcel features link to a real structure inspection tool', async () => {
    const run = await createRun({ seed: SEED });
    const session = createSession(run);
    const status = await invokeTool(session, 'get_field_status', {
      fieldId: 'F-001',
    });
    expect(status.code).toBe('OK');
    const row = (status.data as { fields: readonly Record<string, unknown>[] })
      .fields[0];
    const details = row?.['parcelFeatureDetails'] as readonly {
      feature: string;
      enablingTool: string;
      structureId?: string;
    }[];
    const hopper = details.find((detail) => detail.feature === 'hopper');
    expect(hopper?.enablingTool).toBe('repair_structure');
    expect(hopper?.structureId).toBe('grain_bin_hopper');
    const shed = details.find((detail) => detail.feature === 'shed');
    expect(shed?.enablingTool).toBe('repair_structure');
    expect(shed?.structureId).toBe('machine_shed');
  });

  test('HP-09 empty sell_land fails the boundary with VALIDATION_ERROR, unknown id stays domain', async () => {
    const run = await createRun({ seed: SEED });
    const session = createSession(run);
    const empty = await invokeTool(session, 'sell_land', {});
    expect(empty.code).toBe('VALIDATION_ERROR');
    const unknown = await invokeTool(session, 'sell_land', {
      parcelId: 'no_such_parcel',
    });
    expect(unknown.code).toBe('UNKNOWN_PARCEL');
  });

  test('HP-10 a rent lot publishes the same value as its bid gate', async () => {
    const run = await createRun({ seed: SEED });
    const session = createSession(run);
    const listed = await invokeTool(session, 'get_land_auctions', {});
    const lots = (
      listed.data as {
        landAuctions: {
          lots: readonly {
            kind: string;
            rentCentsPerAcre?: number;
            reserveCentsPerAcre?: number;
          }[];
        };
      }
    ).landAuctions.lots;
    for (const lot of lots.filter((candidate) => candidate.kind === 'rent')) {
      expect(lot.rentCentsPerAcre).toBe(lot.reserveCentsPerAcre);
    }
  });
});
