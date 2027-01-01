/** P0 land-integrity guards: engine-quoted land sales and reserve-gated auctions. */
import { describe, expect, test } from 'bun:test';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  commodityCycleIndex,
  leaseAuctionReserveCentsPerAcre,
} from '../../../src/farmbench/engine/lease-engine.ts';
import { accountBalanceCents } from '../../../src/farmbench/engine/ledger.ts';
import { createSoil } from '../../../src/farmbench/engine/soil.ts';
import type {
  FarmState,
  FieldState,
} from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { landAuctionsToolEntries } from '../../../src/farmbench/tools/registry/land-auctions.ts';

const SALE_PARCEL_ID = 'crp_ready_strip_35';
const CATALOG_BASIS_CENTS = 6_426_000;
const MARKET_VALUE_CENTS = 9_000_000;
const SALE_QUOTE_CENTS = MARKET_VALUE_CENTS;
const SALE_CLOSING_CENTS = 180_000;
const SALE_GAIN_CENTS = SALE_QUOTE_CENTS - CATALOG_BASIS_CENTS;

function cropStand(
  stage: string,
  kind: 'annual' | 'perennial' = 'annual',
): NonNullable<FieldState['cropStand']> {
  return {
    cropId: 'corn',
    stage,
    valuation: { kind },
  } as unknown as NonNullable<FieldState['cropStand']>;
}

async function landSaleSession(
  seed: string,
  stand?: NonNullable<FieldState['cropStand']>,
) {
  const run = await createRun({ seed });
  return createSession({
    ...run,
    state: {
      ...run.state,
      land: {
        parcels: [
          ...run.state.land.parcels.filter(
            (parcel) => parcel.parcelId !== SALE_PARCEL_ID,
          ),
          {
            parcelId: SALE_PARCEL_ID,
            acres: 35,
            soilClass: 'C',
            tenure: 'owned' as const,
            annualRentCents: null,
            marketValueCents: MARKET_VALUE_CENTS,
          },
        ],
      },
      fields: [
        ...run.state.fields,
        {
          id: 'F-901',
          parcelId: SALE_PARCEL_ID,
          acres: 35,
          widthM: 100,
          lengthM: 100,
          soilClass: 'C',
          trafficable: true,
          gddAccrued: 0,
          soil: run.state.fields[0]?.soil ?? createSoil('loam'),
          ...(stand === undefined ? {} : { cropStand: stand }),
        },
      ],
    },
  });
}

async function auctionSession(seed: string, day: number) {
  const run = await createRun({ seed });
  const session = createSession(run);
  session.run = {
    ...session.run,
    state: {
      ...session.run.state,
      clock: clockAtTick((day - 1) * 4),
    },
  };
  return session;
}

function invokeAuctionHandler(
  state: FarmState,
  catalog: unknown,
  args: unknown,
) {
  const entry = landAuctionsToolEntries.find(
    (candidate) => candidate.tool.name === 'bid_on_land_auction',
  );
  if (entry === undefined) throw new Error('missing bid_on_land_auction');
  return entry.tool.invoke(state, args, { catalog } as never);
}

// @lat: [[unit-tools#Tool unit tests#p0 land integrity]]
describe('p0 land integrity', () => {
  test('sell_land ignores caller price and basis and settles from the engine quote', async () => {
    const session = await landSaleSession('p0-land-caller-price');
    const beforeCash = session.run.state.finance.cashCents;
    const result = await invokeTool(session, 'sell_land', {
      parcelId: SALE_PARCEL_ID,
      salePriceCents: 999_999_999,
      costBasisCents: 1,
    });
    expect(result.code).toBe('OK');
    const data = result.data as {
      salePriceCents: number;
      costBasisCents: number;
      capitalGainCents: number;
      ignoredArgs: string[];
      callerPricing: { status: string; reason: string };
    };
    expect(data.salePriceCents).toBe(SALE_QUOTE_CENTS);
    expect(data.costBasisCents).toBe(CATALOG_BASIS_CENTS);
    expect(data.capitalGainCents).toBe(SALE_GAIN_CENTS);
    expect(data.ignoredArgs).toEqual(
      expect.arrayContaining(['salePriceCents', 'costBasisCents']),
    );
    expect(data.callerPricing.status).toBe('ignored');
    expect(session.run.state.finance.cashCents - beforeCash).toBe(
      SALE_QUOTE_CENTS - SALE_CLOSING_CENTS,
    );
    expect(
      session.run.state.land.parcels.some(
        (parcel) => parcel.parcelId === SALE_PARCEL_ID,
      ),
    ).toBe(false);
  });

  test('sell_land posts the helper gain and real sale closing costs', async () => {
    const session = await landSaleSession('p0-land-settlement');
    const beforeIncome = accountBalanceCents(
      session.run.state.ledger,
      'other_income',
    );
    const beforeFees = accountBalanceCents(
      session.run.state.ledger,
      'professional_fees',
    );
    const result = await invokeTool(session, 'sell_land', {
      parcelId: SALE_PARCEL_ID,
    });
    expect(result.code).toBe('OK');
    const data = result.data as {
      capitalGainCents: number;
      closingCostsCents: number;
      netCashCents: number;
    };
    expect(data.closingCostsCents).toBe(SALE_CLOSING_CENTS);
    expect(data.netCashCents).toBe(SALE_QUOTE_CENTS - SALE_CLOSING_CENTS);
    expect(
      accountBalanceCents(session.run.state.ledger, 'other_income') -
        beforeIncome,
    ).toBe(SALE_GAIN_CENTS);
    expect(
      accountBalanceCents(session.run.state.ledger, 'professional_fees') -
        beforeFees,
    ).toBe(SALE_CLOSING_CENTS);
  });

  test('only live growing stands block a land sale', async () => {
    const blocked = await invokeTool(
      await landSaleSession('p0-land-growing', cropStand('vegetative')),
      'sell_land',
      { parcelId: SALE_PARCEL_ID },
    );
    expect(blocked.code).toBe('PRECONDITION_FAILED');
    const blockedData = blocked.data as {
      rejectionCode: string;
      enablingTool: string;
      enablingArgs: { fieldId: string };
    };
    expect(blockedData.rejectionCode).toBe('CROP_STAND_BLOCKS_SALE');
    expect(blockedData.enablingTool).toBe('terminate_crop');
    expect(blockedData.enablingArgs.fieldId).toBe('F-901');

    const failed = await invokeTool(
      await landSaleSession('p0-land-failed', cropStand('failed')),
      'sell_land',
      { parcelId: SALE_PARCEL_ID },
    );
    expect(failed.code).toBe('OK');

    const perennial = await invokeTool(
      await landSaleSession(
        'p0-land-perennial',
        cropStand('planted', 'perennial'),
      ),
      'sell_land',
      { parcelId: SALE_PARCEL_ID },
    );
    expect(perennial.code).toBe('OK');
  });

  test('below-reserve auction bids are rejected with an engine-referenced code', async () => {
    const session = await auctionSession('p0-auction-below-reserve', 120);
    const result = await invokeTool(session, 'bid_on_land_auction', {
      auctionId: 'auction_crp_ready_sale',
      bidCents: 100,
    });
    expect(result.code).toBe('AUCTION_BELOW_RESERVE');
    const data = result.data as {
      rejectionCode: string;
      reserveCents: number;
      suggestedBidCents: number;
      reason: string;
    };
    expect(data.rejectionCode).toBe('BID_BELOW_CATALOG_RESERVE');
    expect(data.reserveCents).toBe(6_300_000);
    expect(data.suggestedBidCents).toBe(6_300_000);
    expect(data.reason).toContain('catalog land-value reserve');
    expect(
      session.run.state.land.parcels.some(
        (parcel) => parcel.parcelId === 'crp_ready_strip_35',
      ),
    ).toBe(false);
  });

  test('rent auction reserve comes from leaseAuctionReserveCentsPerAcre', async () => {
    const session = await auctionSession('p0-auction-reserve-helper', 255);
    const result = await invokeTool(session, 'bid_on_land_auction', {
      auctionId: 'auction_hill_quarter_rent',
      bidCents: 1,
    });
    expect(result.code).toBe('AUCTION_BELOW_RESERVE');
    const expected = leaseAuctionReserveCentsPerAcre({
      purchasePriceCentsPerAcre: 340_000,
      soilClass: 'C',
      commodityCycleIndex: commodityCycleIndex(session.run.state.market),
    });
    const data = result.data as {
      reserveCents: number;
      engineQuoteCentsPerAcre: number;
    };
    expect(data.reserveCents).toBe(expected);
    expect(data.engineQuoteCentsPerAcre).toBe(expected);
    expect(expected).not.toBe(28_000);
  });

  test('auction sale ignores raw caller price keys and applies closing costs', async () => {
    const run = await createRun({ seed: 'p0-auction-caller-price' });
    const state: FarmState = {
      ...run.state,
      clock: clockAtTick((125 - 1) * 4),
    };
    const beforeCash = accountBalanceCents(state.ledger, 'cash');
    const result = invokeAuctionHandler(state, run.catalog, {
      auctionId: 'auction_crp_ready_sale',
      bidCents: 7_000_000,
      priceCents: 999_999_999,
      purchasePriceCents: 999_999_999,
    });
    expect(result.code).toBe('OK');
    const data = result.data as {
      priceCents: number;
      marketValueCents: number;
      closingCostsCents: number;
      ignoredArgs: string[];
    };
    expect(data.priceCents).toBe(7_000_000);
    expect(data.marketValueCents).toBe(CATALOG_BASIS_CENTS);
    expect(data.closingCostsCents).toBe(140_000);
    expect(data.ignoredArgs).toEqual(
      expect.arrayContaining(['priceCents', 'purchasePriceCents']),
    );
    expect(beforeCash - accountBalanceCents(result.state.ledger, 'cash')).toBe(
      7_140_000,
    );
  });
});
