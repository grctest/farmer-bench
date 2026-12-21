/** Acceptance: a won sale lot books NAV at the cash paid, never the catalog mark. */
import { describe, expect, test } from 'bun:test';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  parcelClosingCostsCents,
  parcelSaleQuoteCents,
} from '../../../src/farmbench/engine/parcel-transfers.ts';
import { computeNav } from '../../../src/farmbench/engine/scoring.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

// @lat: [[unit-engine#Engine unit tests#enh-auction-nav]]
const SALE_AUCTION_ID = 'auction_crp_ready_sale';
const SALE_PARCEL_ID = 'crp_ready_strip_35';
const SALE_RESERVE_CENTS = 6_300_000;
const SALE_CATALOG_QUOTE_CENTS = parcelSaleQuoteCents({
  purchasePriceCentsPerAcre: 180_000,
  acres: 35,
});

const DADS_AUCTION_ID = 'auction_dads_place_sale';
const DADS_PARCEL_ID = 'dads_place_240';
const DADS_RESERVE_CENTS = 189_600_000;
const DADS_CATALOG_QUOTE_CENTS = parcelSaleQuoteCents({
  purchasePriceCentsPerAcre: 790_000,
  acres: 240,
});

/** Sale-auction session on day 125 with no competing neighbour bids. */
async function auctionSession(input: {
  readonly seed: string;
  readonly underpriceDads?: boolean;
}) {
  const run = await createRun({ seed: input.seed });
  const catalog = input.underpriceDads
    ? {
        ...run.catalog,
        landAuctions: {
          ...run.catalog.landAuctions,
          auctions: run.catalog.landAuctions.auctions.map((auction) =>
            auction.id === DADS_AUCTION_ID
              ? {
                  ...auction,
                  opening_bid_cents: 6_200_000,
                  reserve_price_cents: 6_300_000,
                }
              : auction,
          ),
        },
      }
    : run.catalog;
  return createSession({
    ...run,
    catalog,
    state: {
      ...run.state,
      clock: clockAtTick((125 - 1) * 4),
      neighbours: [],
    },
  });
}

function heldParcel(session: ReturnType<typeof createSession>, id: string) {
  return session.run.state.land.parcels.find(
    (candidate) => candidate.parcelId === id,
  );
}

interface SaleWinData {
  readonly priceCents: number;
  readonly closingCostsCents: number;
  readonly totalCents: number;
  readonly marketValueCents: number;
}

interface ListedLot {
  readonly id: string;
  readonly reservePriceCents?: number;
  readonly engineReserveCentsPerAcre?: number;
}

async function listedLots(session: ReturnType<typeof createSession>) {
  const listed = await invokeTool(session, 'get_land_auctions', {});
  expect(listed.code).toBe('OK');
  return (
    listed.data as {
      landAuctions: { lots: readonly ListedLot[] };
    }
  ).landAuctions.lots;
}

describe('enhanced auction NAV', () => {
  test('sale lots reconcile their catalog reserve with the parcel value', async () => {
    const lots = await listedLots(
      await auctionSession({ seed: 'enh-auction-nav-reserve' }),
    );
    const dads = lots.find((lot) => lot.id === DADS_AUCTION_ID);
    expect(dads?.reservePriceCents).toBe(DADS_RESERVE_CENTS);
    const strip = lots.find((lot) => lot.id === SALE_AUCTION_ID);
    expect(strip?.reservePriceCents).toBe(SALE_RESERVE_CENTS);
  });

  test('winning a sale lot leaves NAV equal to the cash paid', async () => {
    const session = await auctionSession({
      seed: 'enh-auction-nav-paid',
      underpriceDads: true,
    });
    const beforeNav = computeNav(session.run.state);
    const beforeCash = session.run.state.finance.cashCents;
    const result = await invokeTool(session, 'bid_on_land_auction', {
      auctionId: DADS_AUCTION_ID,
      bidCents: 6_300_000,
    });
    expect(result.code).toBe('OK');
    const win = result.data as SaleWinData;
    const expectedTotal = 6_300_000 + parcelClosingCostsCents(6_300_000);
    expect(win.priceCents).toBe(6_300_000);
    expect(win.closingCostsCents).toBe(parcelClosingCostsCents(6_300_000));
    expect(win.totalCents).toBe(expectedTotal);
    expect(win.marketValueCents).toBe(expectedTotal);
    expect(win.marketValueCents).toBeLessThan(DADS_CATALOG_QUOTE_CENTS);
    expect(heldParcel(session, DADS_PARCEL_ID)?.marketValueCents).toBe(
      expectedTotal,
    );

    const afterNav = computeNav(session.run.state);
    expect(beforeCash - session.run.state.finance.cashCents).toBe(
      expectedTotal,
    );
    expect(afterNav.land - beforeNav.land).toBe(expectedTotal);
    // The win must never mint NAV; incidental non-land components (closing
    // costs, accruals) may reduce it slightly.
    expect(afterNav.total).toBeLessThanOrEqual(beforeNav.total + 1);
  });

  test('a lot priced at catalog value settles identically and cannot be re-won', async () => {
    const session = await auctionSession({
      seed: 'enh-auction-nav-catalog-price',
    });
    const beforeNav = computeNav(session.run.state).total;
    const beforeCash = session.run.state.finance.cashCents;
    const result = await invokeTool(session, 'bid_on_land_auction', {
      auctionId: SALE_AUCTION_ID,
      bidCents: SALE_RESERVE_CENTS,
    });
    expect(result.code).toBe('OK');
    const win = result.data as SaleWinData;
    expect(win.marketValueCents).toBe(SALE_CATALOG_QUOTE_CENTS);
    expect(win.totalCents).toBe(SALE_CATALOG_QUOTE_CENTS);
    expect(heldParcel(session, SALE_PARCEL_ID)?.marketValueCents).toBe(
      SALE_CATALOG_QUOTE_CENTS,
    );
    expect(beforeCash - session.run.state.finance.cashCents).toBe(
      SALE_CATALOG_QUOTE_CENTS,
    );
    // No NAV mint: a catalog-priced win may at most leave NAV unchanged
    // (incidental accruals can reduce it).
    expect(computeNav(session.run.state).total).toBeLessThanOrEqual(
      beforeNav + 1,
    );

    const repeat = await invokeTool(session, 'bid_on_land_auction', {
      auctionId: SALE_AUCTION_ID,
      bidCents: SALE_RESERVE_CENTS,
    });
    expect(repeat.code).not.toBe('OK');
    expect(['ALREADY_HELD', 'AUCTION_CLOSED']).toContain(repeat.code);

    const heldRun = await createRun({ seed: 'enh-auction-nav-held' });
    const heldSession = createSession({
      ...heldRun,
      state: {
        ...heldRun.state,
        clock: clockAtTick((125 - 1) * 4),
        land: {
          parcels: [
            ...heldRun.state.land.parcels,
            {
              parcelId: SALE_PARCEL_ID,
              acres: 35,
              soilClass: 'C',
              tenure: 'owned' as const,
              annualRentCents: null,
              marketValueCents: SALE_CATALOG_QUOTE_CENTS,
            },
          ],
        },
      },
    });
    const heldCash = heldSession.run.state.finance.cashCents;
    const held = await invokeTool(heldSession, 'bid_on_land_auction', {
      auctionId: SALE_AUCTION_ID,
      bidCents: SALE_RESERVE_CENTS,
    });
    expect(held.code).toBe('ALREADY_HELD');
    expect(heldSession.run.state.finance.cashCents).toBe(heldCash);
  });
});
