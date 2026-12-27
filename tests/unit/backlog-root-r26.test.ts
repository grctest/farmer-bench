/** Round-26 root observation regressions. */
import { describe, expect, test } from 'bun:test';
import type { SalesSliceDraft } from '../../src/farmbench/engine/observe-views-slices.ts';
import {
  SALES_SLICE_CHAR_BUDGET,
  boundSalesSlices,
} from '../../src/farmbench/engine/observe-views-slices.ts';

describe('auction slice pruning names dropped rows', () => {
  test('budget pruning records auction rows instead of silent deletion', () => {
    const pad = 'x'.repeat(SALES_SLICE_CHAR_BUDGET);
    const draft: SalesSliceDraft = {
      auctions: {
        machines: [
          {
            listingId: `L-${pad}`,
            machineId: 'M-1',
            status: 'open',
            reserveCents: 100,
            bookCents: 200,
            grossEstimateCents: 150,
            reserveMet: false,
            enablingTool: 'settle_machine_auction',
          },
        ],
        land: [
          {
            lotId: `A-${pad}`,
            parcelId: 'P-1',
            kind: 'sale',
            status: 'open',
            openingBidCents: 100,
            reserveCents: 200,
            bookCents: 150,
            enablingTool: 'bid_on_land_auction',
          },
        ],
      },
      buyerTerms: {
        standingBand: null,
        blacklisted: [],
        priceMultiplier: 1,
        enablingTool: 'get_market_channels',
      },
      saleableLots: [],
    };
    const bounded = boundSalesSlices(draft);
    expect(bounded).toBeDefined();
    expect(bounded?.auctions).toBeUndefined();
    expect(bounded?.machineListingsDropped).toBeGreaterThanOrEqual(1);
    expect(bounded?.auctionsDropped).toBeGreaterThanOrEqual(1);
  });
});
