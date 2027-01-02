/** Regression coverage for the land-auction readiness findings (F-01..F-14). */
import { describe, expect, test } from 'bun:test';
import { clockAtTick } from '../../src/farmbench/engine/clock.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import { leaseRentNight } from '../../src/farmbench/engine/finance/obligations-night.ts';
import { advanceFinancialLifecycles } from '../../src/farmbench/engine/financial-lifecycle.ts';
import { accountBalanceCents } from '../../src/farmbench/engine/ledger.ts';
import { computeNav } from '../../src/farmbench/engine/scoring.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';

interface LotRow {
  readonly id: string;
  readonly parcelId: string;
  readonly kind: string;
  readonly acres: number;
  readonly reserveCentsPerAcre: number;
  readonly reserveSource?: string;
  readonly engineReserveCentsPerAcre?: number;
  readonly bookCents?: number;
  readonly topNeighbourBidCentsPerAcre?: number;
}

interface BidResult {
  readonly bidUnit: string;
  readonly bidCents: number;
  readonly reserveCentsPerAcre: number;
  readonly reserveCents: number;
  readonly rejectionCode?: string;
  readonly reason?: string;
  readonly gateReserveSource?: string;
  readonly suggestedBidCents?: number;
  readonly marketValueCents?: number;
  readonly ignoredArgs?: readonly string[];
  readonly clearingBidCents?: number;
  readonly clearingBidCentsPerAcre?: number;
  readonly topNeighbourBidCents?: number;
}

async function sessionAtDay(seed: string, day: number) {
  const run = await createRun({ seed });
  return createSession({
    ...run,
    state: { ...run.state, clock: clockAtTick((day - 1) * 4) },
  });
}

async function lotsAt(
  session: ReturnType<typeof createSession>,
): Promise<readonly LotRow[]> {
  const res = await invokeTool(session, 'get_land_auctions', {});
  expect(res.code).toBe('OK');
  return (res.data as unknown as { landAuctions: { lots: readonly LotRow[] } })
    .landAuctions.lots;
}

function ledgerRent(state: FarmState): number {
  return accountBalanceCents(state.ledger, 'rent');
}

function mustLot(lots: readonly LotRow[], id: string): LotRow {
  const lot = lots.find((candidate) => candidate.id === id);
  if (lot === undefined) throw new Error(`missing lot ${id}`);
  return lot;
}

describe('F-01 observation surfaces land auctions', () => {
  test('opening observation carries a land-auction row and enabling opportunity', async () => {
    const session = await sessionAtDay('f01-obs', 1);
    const obs = await invokeTool(session, 'get_observation', {});
    const data = obs.data as unknown as {
      sales: {
        landAuctions?: readonly { enablingTool?: string }[];
      };
      opportunities: readonly { tool: string; enablingTool?: string }[];
    };
    expect(data.sales.landAuctions?.length ?? 0).toBeGreaterThan(0);
    expect(
      (data.sales.landAuctions ?? []).every(
        (row) => row.enablingTool === 'bid_on_land_auction',
      ),
    ).toBe(true);
    const opportunity = data.opportunities.find(
      (entry) => entry.tool === 'bid_on_land_auction',
    );
    expect(opportunity?.enablingTool).toBe('bid_on_land_auction');
  });

  test('auction_close deadline appears from the catalog within the horizon', async () => {
    const session = await sessionAtDay('f01-deadline', 100);
    const obs = await invokeTool(session, 'get_observation', {});
    const deadlines = (
      (
        obs.data as unknown as {
          deadlines: readonly {
            kind?: string;
            enablingTool?: string;
          }[];
        }
      ).deadlines ?? []
    ).filter((d) => d.kind === 'auction_close');
    expect(deadlines.length).toBeGreaterThan(0);
    expect(deadlines[0]?.enablingTool).toBe('bid_on_land_auction');
  });
});

describe('F-02/F-03 reserve derivation', () => {
  test('rent reserves differ by soil class at the same cycle', async () => {
    const lots = await lotsAt(await sessionAtDay('f02-reserve', 255));
    const byId = new Map(lots.map((lot) => [lot.id, lot] as const));
    const hill = byId.get('auction_hill_quarter_rent');
    const river = byId.get('auction_river_bottom_rent');
    const irrigated = byId.get('auction_irrigated_rent');
    expect(hill?.reserveCentsPerAcre).toBe(8_922);
    expect(river?.reserveCentsPerAcre).toBe(17_805);
    expect(irrigated?.reserveCentsPerAcre).toBe(24_371);
    expect(hill?.reserveSource).toBe('engine_soil_cycle');
  });

  test('sale lots gate on the catalog land value and publish no rent quote', async () => {
    const lots = await lotsAt(await sessionAtDay('f03-sale', 125));
    const strip = lots.find((lot) => lot.id === 'auction_crp_ready_sale');
    expect(strip?.reserveCentsPerAcre).toBe(180_000);
    expect(strip?.reserveSource).toBe('catalog_land_value');
    expect(strip?.engineReserveCentsPerAcre).toBeUndefined();
    expect(strip?.bookCents).toBe(6_426_000);
  });
});

describe('F-04/F-05 below-reserve rejection', () => {
  test('a rent bid below the engine reserve reports AUCTION_BELOW_RESERVE', async () => {
    const session = await sessionAtDay('f04-rent', 255);
    const lots = await lotsAt(session);
    const hill = mustLot(lots, 'auction_hill_quarter_rent');
    const result = await invokeTool(session, 'bid_on_land_auction', {
      auctionId: 'auction_hill_quarter_rent',
      bidCentsPerAcre: hill.reserveCentsPerAcre - 1,
    });
    expect(result.code).toBe('AUCTION_BELOW_RESERVE');
    const data = result.data as unknown as BidResult;
    expect(data.rejectionCode).toBe('BID_BELOW_ENGINE_RESERVE');
    expect(data.suggestedBidCents).toBe(hill.reserveCentsPerAcre);
  });

  test('a sale bid below reserve names the catalog land-value authority', async () => {
    const session = await sessionAtDay('f05-sale', 125);
    const result = await invokeTool(session, 'bid_on_land_auction', {
      auctionId: 'auction_crp_ready_sale',
      bidCents: 6_299_999,
    });
    expect(result.code).toBe('AUCTION_BELOW_RESERVE');
    const data = result.data as unknown as BidResult;
    expect(data.rejectionCode).toBe('BID_BELOW_CATALOG_RESERVE');
    expect(data.reason).toContain('catalog land-value');
    expect(data.gateReserveSource).toBe('catalog_reserve');
  });
});

describe('F-06 already-held parcels are not advertised', () => {
  test('get_land_auctions omits the starting-lease parcel', async () => {
    const lots = await lotsAt(await sessionAtDay('f06-held', 255));
    expect(lots.some((lot) => lot.parcelId === 'home_place_40')).toBe(false);
    // Every other catalog parcel now has its own rent lot, so the held
    // starting parcel is the only one missing from the six advertised lots.
    expect(lots.length).toBe(6);
  });
});

describe('F-07 unbid catalog lots close with a notice', () => {
  test('advanceFinancialLifecycles closes unbid lots after their window', async () => {
    const run = await createRun({ seed: 'f07-close' });
    const state = { ...run.state, clock: clockAtTick((136 - 1) * 4) };
    const sweep = advanceFinancialLifecycles(state, state.clock, {
      landAuctions: run.catalog.landAuctions,
    });
    expect(sweep.closedAuctionIds).toEqual(
      expect.arrayContaining([
        'auction_crp_ready_sale',
        'auction_dads_place_sale',
      ]),
    );
    expect(
      sweep.state.notices
        .map((notice) => notice.code)
        .filter((code) => code === 'LAND_AUCTION_CLOSED').length,
    ).toBeGreaterThanOrEqual(2);
  });

  test('a closed catalog lot cannot be bid on in a later year', async () => {
    const session = await sessionAtDay('f07-year2', 125);
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        clock: clockAtTick(365 * 4 + (125 - 1) * 4),
      },
    };
    const result = await invokeTool(session, 'bid_on_land_auction', {
      auctionId: 'auction_crp_ready_sale',
      bidCents: 7_000_000,
    });
    expect(result.code).toBe('AUCTION_CLOSED');
  });
});

describe('F-08/F-09 sale clearing caps and units', () => {
  test('neighbour bids are capped at the book value and the win does not write down land', async () => {
    const session = await sessionAtDay('f08-cap', 125);
    const strip = mustLot(await lotsAt(session), 'auction_crp_ready_sale');
    const book = strip.bookCents ?? 0;
    expect(
      (strip.topNeighbourBidCentsPerAcre ?? 0) * strip.acres,
    ).toBeLessThanOrEqual(book);
    const before = computeNav(session.run.state);
    const result = await invokeTool(session, 'bid_on_land_auction', {
      auctionId: 'auction_crp_ready_sale',
      bidCents: book,
    });
    expect(result.code).toBe('OK');
    const after = computeNav(session.run.state);
    const data = result.data as unknown as BidResult;
    expect(data.marketValueCents).toBe(book);
    expect(after.land - before.land).toBe(book);
    // No 676k land write-down: the remaining total delta is closing costs and
    // the new field's environmental-quality mark.
    expect(before.total - after.total).toBeLessThan(300_000);
  });

  test('sale clearing response uses total-cents field names, not per-acre', async () => {
    const session = await sessionAtDay('f09-units', 125);
    const strip = mustLot(await lotsAt(session), 'auction_crp_ready_sale');
    const result = await invokeTool(session, 'bid_on_land_auction', {
      auctionId: 'auction_crp_ready_sale',
      bidCents: strip.bookCents ?? 0,
    });
    expect(result.code).toBe('OK');
    const data = result.data as unknown as BidResult;
    expect(data.bidUnit).toBe('total_cents');
    expect(typeof data.clearingBidCents).toBe('number');
    expect(typeof data.topNeighbourBidCents).toBe('number');
    expect(data.clearingBidCentsPerAcre).toBeUndefined();
  });
});

describe('F-10/F-13 bid boundary and ignored price args', () => {
  test('a fractional bid is rejected, not rounded', async () => {
    const session = await sessionAtDay('f10-frac', 255);
    const result = await invokeTool(session, 'bid_on_land_auction', {
      auctionId: 'auction_hill_quarter_rent',
      bidCentsPerAcre: 27_000.5,
    });
    expect(result.code).toBe('VALIDATION_ERROR');
    expect(session.run.state.landAuctions?.lots).toBeUndefined();
  });

  test('caller price keys are echoed in ignoredArgs beside the derived reserve', async () => {
    const session = await sessionAtDay('f13-ignored', 255);
    const result = await invokeTool(session, 'bid_on_land_auction', {
      auctionId: 'auction_hill_quarter_rent',
      bidCentsPerAcre: 27_000,
      priceCents: 1,
      purchasePriceCents: 1,
      salePriceCents: 1,
    });
    expect(result.code).toBe('OK');
    const data = result.data as unknown as BidResult;
    expect(data.ignoredArgs).toEqual([
      'priceCents',
      'purchasePriceCents',
      'salePriceCents',
    ]);
    expect(data.reserveCentsPerAcre).toBe(8_922);
  });
});

describe('F-11/F-12 standing and lease liability', () => {
  test('a rent win sets the landlord and raises its standing', async () => {
    const session = await sessionAtDay('f11-standing', 255);
    const before =
      session.run.state.reputation?.counterparties['landlord-hansen']?.score ??
      50;
    const result = await invokeTool(session, 'bid_on_land_auction', {
      auctionId: 'auction_hill_quarter_rent',
      bidCentsPerAcre: 27_000,
    });
    expect(result.code).toBe('OK');
    const lease = (session.run.state.leases?.agreements ?? []).find(
      (agreement) => agreement.parcelId === 'hill_quarter_160',
    );
    expect(lease?.landlordId).toBe('landlord-hansen');
    const after =
      session.run.state.reputation?.counterparties['landlord-hansen']?.score ??
      50;
    expect(after).toBeGreaterThan(before);
  });

  test('the unpaid installment is accrued in leaseRentLiability', async () => {
    const session = await sessionAtDay('f12-liability', 255);
    const before = computeNav(session.run.state).leaseRentLiability ?? 0;
    await invokeTool(session, 'bid_on_land_auction', {
      auctionId: 'auction_hill_quarter_rent',
      bidCentsPerAcre: 27_000,
    });
    const after = computeNav(session.run.state).leaseRentLiability ?? 0;
    expect(after - before).toBe(2_160_000);
  });
});

describe('F-14 fast headless season', () => {
  test('the season harness posts the second installment once in year one', async () => {
    const session = await sessionAtDay('f14-season', 255);
    await invokeTool(session, 'bid_on_land_auction', {
      auctionId: 'auction_hill_quarter_rent',
      bidCentsPerAcre: 27_000,
    });
    const y1d1 = { ...session.run.state, clock: clockAtTick(365 * 4) };
    const day1 = leaseRentNight(y1d1, {
      clock: y1d1.clock,
      seed: '1',
      inspectionProbability: 0,
    });
    const y1d215 = {
      ...day1,
      clock: clockAtTick(365 * 4 + 214 * 4),
    };
    const day215 = leaseRentNight(y1d215, {
      clock: y1d215.clock,
      seed: '1',
      inspectionProbability: 0,
    });
    // First auction installment prepaid at settlement; second posts on day 215.
    expect(ledgerRent(day1)).toBe(2_214_000);
    expect(ledgerRent(day215)).toBe(4_428_000);
  });
});
