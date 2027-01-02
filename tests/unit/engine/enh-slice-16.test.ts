/**
 * Batch slice 16: land-auction window/status/unit/audit honesty, acquired-field
 * stone endowment, grazing ignoredArgs, and renewal standing from rent conduct.
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  createLeaseAgreement,
  LEASE_RENT_PER_ACRE_BAND_CENTS,
  renewLeasesOnNoticeDay,
} from '../../../src/farmbench/engine/lease-engine.ts';
import { landlordReputationKey } from '../../../src/farmbench/engine/reputation.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

// @lat: [[unit-engine#Engine unit tests#enh-slice-16]]
const catalog = await loadCatalogBundle();

async function sessionAtDay(seed: string, day: number) {
  const run = await createRun({ seed });
  return createSession({
    ...run,
    state: {
      ...run.state,
      clock: clockAtTick((day - 1) * 4),
      neighbours: [],
    },
  });
}

interface ListedLot {
  readonly id: string;
  readonly status: string;
  readonly windowCode?: string;
  readonly isOpen?: boolean;
  readonly engineReserveCentsPerAcre?: number;
  readonly reserveCentsPerAcre?: number;
  readonly reserveSource?: string;
}

async function listedLots(
  session: ReturnType<typeof createSession>,
): Promise<readonly ListedLot[]> {
  const listed = await invokeTool(session, 'get_land_auctions', {});
  expect(listed.code).toBe('OK');
  return (listed.data as { landAuctions: { lots: readonly ListedLot[] } })
    .landAuctions.lots;
}

describe('acquired-field stone endowment', () => {
  test('an auction-won field carries a bounded, deterministic stone load', async () => {
    const first = await sessionAtDay('slice16-stone-a', 255);
    const openingStone = first.run.state.fields[0]?.stoneLoad;
    const won = await invokeTool(first, 'bid_on_land_auction', {
      auctionId: 'auction_hill_quarter_rent',
      bidCents: 27_000,
    });
    expect(won.code).toBe('OK');
    const acquired = first.run.state.fields.find(
      (field) => field.parcelId === 'hill_quarter_160',
    );
    expect(acquired).toBeDefined();
    expect(typeof acquired?.stoneLoad).toBe('number');
    expect(acquired?.stoneLoad).toBeGreaterThanOrEqual(0);
    expect(acquired?.stoneLoad).toBeLessThanOrEqual(3);
    expect(first.run.state.fields[0]?.stoneLoad).toBe(openingStone);

    const second = await sessionAtDay('slice16-stone-a', 255);
    await invokeTool(second, 'bid_on_land_auction', {
      auctionId: 'auction_hill_quarter_rent',
      bidCents: 27_000,
    });
    const repeated = second.run.state.fields.find(
      (field) => field.parcelId === 'hill_quarter_160',
    );
    expect(repeated?.stoneLoad).toBe(acquired?.stoneLoad);
  });
});

describe('land-auction honesty', () => {
  test('a rejected bid leaves the last-auction audit stamp untouched', async () => {
    const session = await sessionAtDay('slice16-audit', 125);
    const below = await invokeTool(session, 'bid_on_land_auction', {
      auctionId: 'auction_dads_place_sale',
      bidCents: 1,
    });
    expect(below.code).toBe('AUCTION_BELOW_RESERVE');
    expect(session.run.state.landAuctions?.lastAuctionDay).toBeUndefined();
    expect(
      session.run.state.landAuctions?.lastAuctionYearIndex,
    ).toBeUndefined();

    const won = await invokeTool(session, 'bid_on_land_auction', {
      auctionId: 'auction_crp_ready_sale',
      bidCents: 6_300_000,
    });
    expect(won.code).toBe('OK');
    expect(session.run.state.landAuctions?.lastAuctionDay).toBe(
      session.run.state.clock.day,
    );
  });

  test('a lot before its opening window is not advertised as open', async () => {
    const early = await listedLots(await sessionAtDay('slice16-window', 1));
    const earlyRent = early.find(
      (lot) => lot.id === 'auction_hill_quarter_rent',
    );
    expect(earlyRent?.windowCode).toBe('AUCTION_NOT_OPEN');
    expect(earlyRent?.isOpen).toBe(false);
    expect(earlyRent?.status).not.toBe('open');

    const inWindow = await listedLots(
      await sessionAtDay('slice16-window', 255),
    );
    const openRent = inWindow.find(
      (lot) => lot.id === 'auction_hill_quarter_rent',
    );
    expect(openRent?.windowCode).toBe('OK');
    expect(openRent?.isOpen).toBe(true);
    expect(openRent?.status).toBe('open');
  });

  test('a per-acre bid on a sale lot is priced as the total it represents', async () => {
    const session = await sessionAtDay('slice16-bid-unit', 125);
    const result = await invokeTool(session, 'bid_on_land_auction', {
      auctionId: 'auction_crp_ready_sale',
      bidCentsPerAcre: 180_000,
    });
    expect(result.code).toBe('OK');
    const data = result.data as {
      bidCents: number;
      bidUnit: string;
      priceCents: number;
    };
    expect(data.bidUnit).toBe('total_cents');
    expect(data.bidCents).toBe(6_300_000);
    expect(data.priceCents).toBe(6_300_000);
  });

  test('the engine quote and the gating reserve are reported consistently', async () => {
    const session = await sessionAtDay('slice16-reserve', 125);
    const listed = (await listedLots(session)).find(
      (lot) => lot.id === 'auction_crp_ready_sale',
    );
    expect(listed?.reserveCentsPerAcre).toBe(180_000);
    // The sale gate is the catalog land value, not the rent cap-rate quote.
    expect(listed?.reserveSource).toBe('catalog_land_value');
    expect(listed?.engineReserveCentsPerAcre).toBeUndefined();

    const bid = await invokeTool(session, 'bid_on_land_auction', {
      auctionId: 'auction_crp_ready_sale',
      bidCentsPerAcre: 180_000,
    });
    expect(bid.code).toBe('OK');
    const data = bid.data as {
      engineQuoteCentsPerAcre?: number;
      reserveCentsPerAcre: number;
      gateReserveSource: string;
    };
    expect(data.reserveCentsPerAcre).toBe(180_000);
    expect(data.gateReserveSource).toBe('catalog_reserve');
    expect(data.engineQuoteCentsPerAcre).toBeUndefined();
  });

  test('a per-acre bid on a rent lot stays per-acre and reports its unit', async () => {
    const session = await sessionAtDay('slice16-rent-unit', 255);
    const perAcre = 27_000;
    const result = await invokeTool(session, 'bid_on_land_auction', {
      auctionId: 'auction_hill_quarter_rent',
      bidCentsPerAcre: perAcre,
    });
    expect(result.code).toBe('OK');
    const data = result.data as {
      bidUnit: string;
      annualRentCents: number;
      annualRentCentsPerAcre: number;
    };
    expect(data.bidUnit).toBe('cents_per_acre');
    expect(data.annualRentCentsPerAcre).toBe(perAcre);
    expect(data.annualRentCents).toBe(perAcre * 160);
  });
});

describe('lease tool honesty', () => {
  test('lease_pasture reports its pricing inputs as used, not ignored', async () => {
    const session = await sessionAtDay('slice16-pasture', 1);
    const rate = LEASE_RENT_PER_ACRE_BAND_CENTS.min;
    const result = await invokeTool(session, 'lease_pasture', {
      acres: 10,
      rateCentsPerAcre: rate,
    });
    expect(result.code).toBe('OK');
    const data = result.data as {
      ignoredArgs: readonly string[];
      annualRentCents: number;
    };
    expect(data.ignoredArgs).toEqual([]);
    expect(data.annualRentCents).toBe(10 * rate);
  });

  test('lease_pasture still rejects a mixed per-acre and per-AUM basis', async () => {
    const session = await sessionAtDay('slice16-pasture-mixed', 1);
    const result = await invokeTool(session, 'lease_pasture', {
      acres: 10,
      rateCentsPerAcre: LEASE_RENT_PER_ACRE_BAND_CENTS.min,
      animalUnitMonths: 5,
      rateCentsPerAum: 5_000,
    });
    expect(result.code).toBe('VALIDATION_ERROR');
  });

  test('lease status ignores a notice filed for an earlier term', async () => {
    const run = await createRun({ seed: 'slice16-notice-year' });
    const lease = createLeaseAgreement({
      leaseId: 'LEASE-NOTICE',
      acres: 40,
      annualRentCentsPerAcre: 1_000,
      parcelId: 'home_place_40',
    });
    const withNotice = (year: number) =>
      createSession({
        ...run,
        state: {
          ...run.state,
          // Year 1, day 200: the day-185 notice deadline has passed, so an
          // unfiled notice reads as missed for that term.
          clock: clockAtTick(2256),
          leases: { agreements: [lease] },
          programsState: {
            applications: [`lease_notice:LEASE-NOTICE:100:${year}`],
            funds: run.state.programsState?.funds ?? {},
          },
        },
      });
    const stale = await invokeTool(withNotice(0), 'get_lease_status', {});
    expect(stale.code).toBe('OK');
    const staleRow = (
      stale.data as { leases: readonly Record<string, unknown>[] }
    ).leases[0];
    expect(staleRow?.['noticeMissed']).toBe(true);

    const current = await invokeTool(withNotice(1), 'get_lease_status', {});
    const currentRow = (
      current.data as { leases: readonly Record<string, unknown>[] }
    ).leases[0];
    expect(currentRow?.['noticeMissed']).toBe(false);
  });
});

describe('renewal standing follows rent conduct', () => {
  function baseState(): FarmState {
    const state = buildStartingState(catalog);
    const lease = createLeaseAgreement({
      leaseId: 'LEASE-RENEW',
      acres: 40,
      annualRentCentsPerAcre: 1_000,
      parcelId: 'home_place_40',
    });
    return {
      ...state,
      clock: clockAtTick(184 * 4),
      leases: { agreements: [lease] },
    };
  }

  function withMarkers(
    state: FarmState,
    markers: readonly string[],
  ): FarmState {
    return {
      ...state,
      programsState: {
        applications: [...markers],
        funds: state.programsState?.funds ?? {},
      },
    };
  }

  test('a clean rent record earns the renewal credit', () => {
    const state = baseState();
    const key = landlordReputationKey(state, 'LEASE-RENEW');
    const renewed = renewLeasesOnNoticeDay(state, state.clock);
    expect(renewed.reputation?.counterparties?.[key]?.score).toBe(51);
  });

  test('an unpaid installment suppresses the credit even with positive cash', () => {
    const state = baseState();
    expect(state.finance.cashCents).toBeGreaterThan(0);
    const key = landlordReputationKey(state, 'LEASE-RENEW');
    const shortPaid = withMarkers(state, [
      'uncovered_obligation:lease_rent:LEASE-RENEW:1:0',
    ]);
    const renewed = renewLeasesOnNoticeDay(shortPaid, shortPaid.clock);
    expect(renewed.reputation?.counterparties?.[key]?.score ?? 50).toBe(50);
  });

  test('a stale shortfall from an older term no longer suppresses the credit', () => {
    const state = baseState();
    const key = landlordReputationKey(state, 'LEASE-RENEW');
    const stale = withMarkers(state, [
      'uncovered_obligation:lease_rent:LEASE-RENEW:215:0',
    ]);
    const clock = clockAtTick(2 * 1460 + 184 * 4);
    const renewed = renewLeasesOnNoticeDay({ ...stale, clock }, clock);
    expect(renewed.reputation?.counterparties?.[key]?.score).toBe(51);
  });

  test('a notice from an earlier term neither terminates nor blocks renewal', () => {
    const state = baseState();
    const stale = withMarkers(state, [
      'lease_notice:LEASE-RENEW:100:0',
      'lease_notice:LEASE-RENEW:100',
    ]);
    const clock = clockAtTick(1460 + 184 * 4);
    const renewed = renewLeasesOnNoticeDay({ ...stale, clock }, clock);
    const agreement = renewed.leases?.agreements[0];
    expect(agreement?.terminated).toBe(false);
    expect(agreement?.noticeYearIndex).toBe(2);
    expect(
      (renewed.programsState?.applications ?? []).some((entry) =>
        entry.startsWith('lease_notice:LEASE-RENEW:'),
      ),
    ).toBe(false);
  });

  test('a timely notice refuses renewal but keeps the current-term rent', () => {
    const state = baseState();
    const noticed = withMarkers(state, ['lease_notice:LEASE-RENEW:100:1']);
    const clock = clockAtTick(1460 + 184 * 4);
    const renewed = renewLeasesOnNoticeDay({ ...noticed, clock }, clock);
    expect(renewed.leases?.agreements[0]?.terminated).toBe(false);
    expect(renewed.leases?.agreements[0]?.renewalRefusedYearIndex).toBe(1);
  });
});
