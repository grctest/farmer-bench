/**
 * Fixed-seed (seed 1) dispatcher probe: sealed-bid clearing and settlement for
 * a rent lot (day 255) and a sale lot (day 125), including below-reserve
 * rejection, caller-price rejection, ledger posts and NAV effect.
 *
 * Run: bun prompt_results/agent-sales-readiness-v2/52-land-auction-farmer/probes/probe-clearing-settlement.seed1.ts
 */
import { clockAtTick } from '../../../../src/farmbench/engine/clock.ts';
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import {
  computeNav,
} from '../../../../src/farmbench/engine/scoring.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';

const seed = '1';

async function sessionAtDay(day: number) {
  const run = await createRun({ seed });
  return createSession({
    ...run,
    state: { ...run.state, clock: clockAtTick((day - 1) * 4) },
  });
}

const out: Record<string, unknown> = { seed };

// ---------- rent lot: below reserve, then win -------------------------------
const rent = await sessionAtDay(255);
const before = {
  cashCents: rent.run.state.finance.cashCents,
  parcelCount: rent.run.state.land.parcels.length,
  fieldCount: rent.run.state.fields.length,
  leaseCount: rent.run.state.leases?.agreements?.length ?? 0,
  nav: computeNav(rent.run.state),
};

// A bid inside the published cash-rent band but below the reserve of a
// rent lot that is not clamped (home_place is already held, so use a sale lot
// below its catalog reserve instead).
const saleBelow = await invokeTool(rent, 'bid_on_land_auction', {
  auctionId: 'auction_crp_ready_sale',
  bidCents: 6_299_999,
});
out.saleBelowReserve = {
  code: saleBelow.code,
  data: saleBelow.data,
  stateUnchanged:
    rent.run.state.finance.cashCents === before.cashCents &&
    rent.run.state.fields.length === before.fieldCount,
};

const rentWin = await invokeTool(rent, 'bid_on_land_auction', {
  auctionId: 'auction_hill_quarter_rent',
  bidCentsPerAcre: 27000,
});
const afterRent = rent.run.state;
const lease = afterRent.leases?.agreements?.find(
  (a: any) => a.parcelId === 'hill_quarter_160',
);
out.rentWin = {
  code: rentWin.code,
  data: rentWin.data,
  before: {
    cashCents: before.cashCents,
    parcelCount: before.parcelCount,
    fieldCount: before.fieldCount,
    leaseCount: before.leaseCount,
    nav: before.nav,
  },
  after: {
    cashCents: afterRent.finance.cashCents,
    parcelCount: afterRent.land.parcels.length,
    fieldCount: afterRent.fields.length,
    leaseCount: afterRent.leases?.agreements?.length ?? 0,
    nav: computeNav(afterRent),
  },
  lease: lease ?? null,
  parcel: afterRent.land.parcels.find((p: any) => p.parcelId === 'hill_quarter_160') ?? null,
  ledgerRent: afterRent.ledger.accounts.rent,
  ledgerCash: afterRent.ledger.accounts.cash,
  accountsPayable: afterRent.ledger.accounts.accounts_payable,
  marker: afterRent.programsState?.applications?.filter((m: string) => m.startsWith('lease_auction')),
};

// ---------- sale lot: win ---------------------------------------------------
const sale = await sessionAtDay(125);
const saleBefore = {
  cashCents: sale.run.state.finance.cashCents,
  parcelCount: sale.run.state.land.parcels.length,
  fieldCount: sale.run.state.fields.length,
  nav: computeNav(sale.run.state),
};
const saleList = ((await invokeTool(sale, 'get_land_auctions', {})).data as any)
  .landAuctions.lots.find((l: any) => l.id === 'auction_crp_ready_sale');
const topNeighbour = saleList.topNeighbourBidCentsPerAcre * saleList.acres;
const winningBid = Math.max(saleList.reserveCentsPerAcre * saleList.acres, topNeighbour, 6_300_000);
const saleWin = await invokeTool(sale, 'bid_on_land_auction', {
  auctionId: 'auction_crp_ready_sale',
  bidCents: winningBid,
});
const afterSale = sale.run.state;
out.saleWin = {
  code: saleWin.code,
  winningBid,
  topNeighbourBidTotal: topNeighbour,
  data: saleWin.data,
  before: saleBefore,
  after: {
    cashCents: afterSale.finance.cashCents,
    parcelCount: afterSale.land.parcels.length,
    fieldCount: afterSale.fields.length,
    nav: computeNav(afterSale),
  },
  parcel: afterSale.land.parcels.find((p: any) => p.parcelId === 'crp_ready_strip_35') ?? null,
  ledgerLand: afterSale.ledger.accounts.land,
};

// ---------- observation after a win ----------------------------------------
const obsAfter = await invokeTool(sale, 'get_observation', {});
const obsData = obsAfter.data as any;
out.observationAfterWin = {
  landAuctions: obsData?.sales?.auctions?.land ?? null,
  auctionsDropped: obsData?.sales?.auctions?.auctionsDropped ?? null,
  assetSalesParcels: obsData?.sales?.assetSales?.parcels ?? null,
};

// ---------- determinism: repeat the rent win in a fresh session -------------
const rent2 = await sessionAtDay(255);
const repeat = await invokeTool(rent2, 'bid_on_land_auction', {
  auctionId: 'auction_hill_quarter_rent',
  bidCentsPerAcre: 27000,
});
out.repeatDeterminism = {
  sameCode: repeat.code === rentWin.code,
  sameData: JSON.stringify(repeat.data) === JSON.stringify(rentWin.data),
  sameCash: rent2.run.state.finance.cashCents === afterRent.finance.cashCents,
};

// ---------- second bid on the same lot is blocked ---------------------------
const again = await invokeTool(rent, 'bid_on_land_auction', {
  auctionId: 'auction_hill_quarter_rent',
  bidCentsPerAcre: 30000,
});
out.repeatBid = { code: again.code, data: again.data };

console.log(JSON.stringify(out, null, 2));
