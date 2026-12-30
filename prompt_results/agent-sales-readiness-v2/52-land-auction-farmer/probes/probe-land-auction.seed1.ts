/**
 * Fixed-seed (seed 1) dispatcher probe for the land-auction farmer:
 * orientation, listing, reserve derivation, neighbour bids, sealed-bid
 * clearing, caller-price rejection, below-reserve failure and settlement.
 *
 * Run: bun prompt_results/agent-sales-readiness-v2/52-land-auction-farmer/probes/probe-land-auction.seed1.ts
 */
import { clockAtTick } from '../../../../src/farmbench/engine/clock.ts';
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import {
  commodityCycleIndex,
  leaseAuctionReserveCentsPerAcre,
  neighbourAuctionBids,
} from '../../../../src/farmbench/engine/lease-engine.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';

const seed = '1';

async function sessionAtDay(day: number) {
  const run = await createRun({ seed });
  return createSession({
    ...run,
    state: {
      ...run.state,
      clock: clockAtTick((day - 1) * 4),
    },
  });
}

const out: Record<string, unknown> = { seed };

// ---- stage 1: opening orientation ------------------------------------------
const opening = await sessionAtDay(1);
const obs = await invokeTool(opening, 'get_observation', {});
const obsData = obs.data as any;
out.openingObservation = {
  hasSales: obsData?.sales !== undefined,
  salesKeys: Object.keys(obsData?.sales ?? {}),
  landAuctionCount: obsData?.sales?.auctions?.land?.length ?? null,
  auctionsSlice: obsData?.sales?.auctions?.land ?? null,
  opportunityTools: (Array.isArray(obsData?.opportunities) ? obsData.opportunities : [])
    .map((entry: any) => entry?.toolName ?? entry?.enablingTool ?? entry?.tool)
    .filter((name: unknown) => typeof name === 'string' && name.toLowerCase().includes('auction')),
  assetSalesParcels: obsData?.sales?.assetSales?.parcels ?? null,
  landAuctionStatePresent: opening.run.state.landAuctions !== undefined,
};

// ---- stage 2: listing tool ------------------------------------------------
const listing = await invokeTool(opening, 'get_land_auctions', {});
const lots = (listing.data as any)?.landAuctions?.lots ?? [];
out.listing = {
  code: listing.code,
  lotCount: lots.length,
  lots: lots.map((lot: any) => ({
    id: lot.id,
    kind: lot.kind,
    soilClass: lot.soilClass,
    acres: lot.acres,
    opensDay: lot.opensDay,
    closesDay: lot.closesDay,
    windowCode: lot.windowCode,
    isOpen: lot.isOpen,
    reserveCentsPerAcre: lot.reserveCentsPerAcre,
    engineReserveCentsPerAcre: lot.engineReserveCentsPerAcre,
    topNeighbourId: lot.topNeighbourId,
    topNeighbourBidCentsPerAcre: lot.topNeighbourBidCentsPerAcre,
    neighbourBidCount: lot.neighbourBidCount,
  })),
};

// ---- stage 3: reserve derivation vs soil and cycle -------------------------
const market = opening.run.state.market;
const cycle = commodityCycleIndex(market);
out.cycle = {
  index: cycle,
  derivedForHillQuarter: leaseAuctionReserveCentsPerAcre({
    purchasePriceCentsPerAcre: 340000,
    soilClass: 'C',
    commodityCycleIndex: cycle,
  }),
  derivedForIrrigated: leaseAuctionReserveCentsPerAcre({
    purchasePriceCentsPerAcre: 680000,
    soilClass: 'A+',
    commodityCycleIndex: cycle,
  }),
  derivedHillLowCycle: leaseAuctionReserveCentsPerAcre({
    purchasePriceCentsPerAcre: 340000,
    soilClass: 'C',
    commodityCycleIndex: 0.6,
  }),
  derivedHillHighCycle: leaseAuctionReserveCentsPerAcre({
    purchasePriceCentsPerAcre: 340000,
    soilClass: 'C',
    commodityCycleIndex: 1.4,
  }),
};

// ---- stage 4: neighbour bids are deterministic -----------------------------
const neighbours = (opening.run.state.neighbours ?? []).map((n: any) => ({
  id: n.id,
  standing: n.standing,
  distanceKm: n.distanceKm,
  kind: n.kind,
}));
const firstBids = neighbourAuctionBids({
  reserveCentsPerAcre: 24500,
  commodityCycleIndex: cycle,
  neighbours,
  neighbourBidIncrementPct: 3,
});
const secondBids = neighbourAuctionBids({
  reserveCentsPerAcre: 24500,
  commodityCycleIndex: cycle,
  neighbours,
  neighbourBidIncrementPct: 3,
});
out.neighbourBids = {
  determinismIdentical: JSON.stringify(firstBids) === JSON.stringify(secondBids),
  bids: firstBids,
};

// ---- stage 5: below-reserve failure at day 255 (rent) ----------------------
const rentSession = await sessionAtDay(255);
const beforeRent = {
  cashCents: rentSession.run.state.finance.cashCents,
  parcelCount: rentSession.run.state.land.parcels.length,
  fieldCount: rentSession.run.state.fields.length,
  leaseCount: rentSession.run.state.leases?.agreements?.length ?? 0,
};
const openRentLots = ((await invokeTool(rentSession, 'get_land_auctions', {})).data as any)
  .landAuctions.lots;
const hill = openRentLots.find((l: any) => l.id === 'auction_hill_quarter_rent');
out.rentLot = hill;
const below = await invokeTool(rentSession, 'bid_on_land_auction', {
  auctionId: 'auction_hill_quarter_rent',
  bidCentsPerAcre: (hill?.reserveCentsPerAcre ?? 24500) - 100,
});
out.belowReserve = {
  code: below.code,
  data: below.data,
  stateUnchanged:
    rentSession.run.state.finance.cashCents === beforeRent.cashCents &&
    rentSession.run.state.land.parcels.length === beforeRent.parcelCount &&
    rentSession.run.state.fields.length === beforeRent.fieldCount &&
    (rentSession.run.state.leases?.agreements?.length ?? 0) === beforeRent.leaseCount,
};

// ---- stage 6: caller price rejected ----------------------------------------
const callerPrice = await invokeTool(rentSession, 'bid_on_land_auction', {
  auctionId: 'auction_hill_quarter_rent',
  bidCentsPerAcre: hill?.reserveCentsPerAcre ?? 24500,
  priceCents: 1,
  purchasePriceCents: 1,
  salePriceCents: 1,
});
out.callerPrice = {
  code: callerPrice.code,
  ignoredArgs: (callerPrice.data as any)?.ignoredArgs,
  gateReserveSource: (callerPrice.data as any)?.gateReserveSource,
  engineQuoteCentsPerAcre: (callerPrice.data as any)?.engineQuoteCentsPerAcre,
};

// ---- stage 5b: rent win settles cash and parcel state ----------------------
const rentWin = await invokeTool(rentSession, 'bid_on_land_auction', {
  auctionId: 'auction_hill_quarter_rent',
  bidCentsPerAcre: callerPrice.code === 'OK' ? 26000 : (hill?.reserveCentsPerAcre ?? 24500) + 500,
});
const afterRent = {
  cashCents: rentSession.run.state.finance.cashCents,
  parcelCount: rentSession.run.state.land.parcels.length,
  fieldCount: rentSession.run.state.fields.length,
  leaseCount: rentSession.run.state.leases?.agreements?.length ?? 0,
  ledgerAccounts: rentSession.run.state.ledger.accounts,
};
out.rentWin = {
  code: rentWin.code,
  data: rentWin.data,
  before: beforeRent,
  after: {
    cashCents: afterRent.cashCents,
    parcelCount: afterRent.parcelCount,
    fieldCount: afterRent.fieldCount,
    leaseCount: afterRent.leaseCount,
  },
  rentAccountBalance: afterRent.ledgerAccounts?.rent,
  accountsPayable: afterRent.ledgerAccounts?.accounts_payable,
  cashDelta: afterRent.cashCents - beforeRent.cashCents,
};

// ---- stage 8: sale lot clears at day 125 -----------------------------------
const saleSession = await sessionAtDay(125);
const saleList = ((await invokeTool(saleSession, 'get_land_auctions', {})).data as any)
  .landAuctions.lots;
const crp = saleList.find((l: any) => l.id === 'auction_crp_ready_sale');
out.saleLot = crp;
const saleWin = await invokeTool(saleSession, 'bid_on_land_auction', {
  auctionId: 'auction_crp_ready_sale',
  bidCents: 6300000,
});
out.saleWin = {
  code: saleWin.code,
  data: saleWin.data,
  cashAfter: saleSession.run.state.finance.cashCents,
  parcelOwned: saleSession.run.state.land.parcels.find(
    (p: any) => p.parcelId === 'crp_ready_strip_35',
  ),
  fieldAdded: saleSession.run.state.fields.some(
    (f: any) => f.parcelId === 'crp_ready_strip_35',
  ),
};

console.log(JSON.stringify(out, null, 2));
