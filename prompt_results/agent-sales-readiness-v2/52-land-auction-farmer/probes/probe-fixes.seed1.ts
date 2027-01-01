/**
 * Fixed-seed (seed 1) verification probe for the land-auction fixes:
 * F-01 observation/opportunity/deadline, F-02 soil/cycle rent gate,
 * F-04/F-05 below-reserve rejection, F-06 held-parcel exclusion,
 * F-07 catalog close notice, F-08 sale neighbour cap, F-09 unit fields,
 * F-10 fractional rejection, F-11 landlord standing, F-12 lease liability,
 * F-13 ignored caller price args, F-14 one-year tick loop (opt-in).
 *
 * Run: bun prompt_results/agent-sales-readiness-v2/52-land-auction-farmer/probes/probe-fixes.seed1.ts
 */
import { clockAtTick } from '../../../../src/farmbench/engine/clock.ts';
import { createRun, endPhase } from '../../../../src/farmbench/engine/facade.ts';
import { advanceFinancialLifecycles } from '../../../../src/farmbench/engine/financial-lifecycle.ts';
import { leaseRentNight } from '../../../../src/farmbench/engine/finance/obligations-night.ts';
import { accountBalanceCents } from '../../../../src/farmbench/engine/ledger.ts';
import { commodityCycleIndex } from '../../../../src/farmbench/engine/lease-engine.ts';
import { computeNav } from '../../../../src/farmbench/engine/scoring.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';

const seed = '1';
const out: Record<string, unknown> = { seed };

async function sessionAtDay(day: number) {
  const run = await createRun({ seed });
  return createSession({
    ...run,
    state: { ...run.state, clock: clockAtTick((day - 1) * 4) },
  });
}

// F-01: opening observation surfaces a land-auction row, opportunity and deadline.
{
  const opening = await sessionAtDay(1);
  const obs = await invokeTool(opening, 'get_observation', {});
  const data = obs.data as any;
  const near = await sessionAtDay(100);
  const nearObs = await invokeTool(near, 'get_observation', {});
  const deadlines = ((nearObs.data as any).deadlines ?? []).filter(
    (d: any) => d.kind === 'auction_close',
  );
  out.F01 = {
    salesKeys: Object.keys(data.sales ?? {}),
    landAuctions: data.sales?.landAuctions ?? null,
    opportunity: (data.opportunities ?? []).find(
      (o: any) => o.tool === 'bid_on_land_auction',
    ),
    auctionCloseDeadlinesAtDay100: deadlines.map((d: any) => ({
      id: d.id,
      daysUntil: d.daysUntil,
      enablingTool: d.enablingTool,
    })),
  };
}

// F-02 / F-03: rent gate follows soil/cycle; sale gate is the catalog value.
{
  const session = await sessionAtDay(255);
  const listing = await invokeTool(session, 'get_land_auctions', {});
  const lots = (listing.data as any).landAuctions.lots;
  out.F02 = {
    cycle: commodityCycleIndex(session.run.state.market),
    rentReserves: lots
      .filter((l: any) => l.kind === 'rent')
      .map((l: any) => ({
        id: l.id,
        soil: l.soilClass,
        reserveCentsPerAcre: l.reserveCentsPerAcre,
        engineReserveCentsPerAcre: l.engineReserveCentsPerAcre,
        reserveSource: l.reserveSource,
        winAtCentsPerAcre: l.winAtCentsPerAcre,
      })),
  };
  out.F03 = lots
    .filter((l: any) => l.kind === 'sale')
    .map((l: any) => ({
      id: l.id,
      reserveCentsPerAcre: l.reserveCentsPerAcre,
      reserveSource: l.reserveSource,
      engineReserveCentsPerAcre: l.engineReserveCentsPerAcre,
      bookCents: l.bookCents,
    }));
  out.F06 = {
    lotIds: lots.map((l: any) => l.id),
    homePlaceListed: lots.some((l: any) => l.parcelId === 'home_place_40'),
  };
}

// F-04: a rent bid below the engine reserve reports AUCTION_BELOW_RESERVE.
{
  const session = await sessionAtDay(255);
  const listing = await invokeTool(session, 'get_land_auctions', {});
  const hill = (listing.data as any).landAuctions.lots.find(
    (l: any) => l.id === 'auction_hill_quarter_rent',
  );
  const below = await invokeTool(session, 'bid_on_land_auction', {
    auctionId: 'auction_hill_quarter_rent',
    bidCentsPerAcre: hill.reserveCentsPerAcre - 1,
  });
  out.F04 = {
    code: below.code,
    rejectionCode: (below.data as any)?.rejectionCode,
    suggestedBidCents: (below.data as any)?.suggestedBidCents,
    reserveCentsPerAcre: (below.data as any)?.reserveCentsPerAcre,
  };
}

// F-05: a sale bid below the catalog reserve names the catalog authority.
{
  const session = await sessionAtDay(125);
  const below = await invokeTool(session, 'bid_on_land_auction', {
    auctionId: 'auction_crp_ready_sale',
    bidCents: 6_299_999,
  });
  out.F05 = {
    code: below.code,
    rejectionCode: (below.data as any)?.rejectionCode,
    reason: (below.data as any)?.reason,
    gateReserveSource: (below.data as any)?.gateReserveSource,
  };
}

// F-08 / F-09 / F-12: sale win stays within book; unit-neutral clearing fields.
{
  const session = await sessionAtDay(125);
  const listing = await invokeTool(session, 'get_land_auctions', {});
  const strip = (listing.data as any).landAuctions.lots.find(
    (l: any) => l.id === 'auction_crp_ready_sale',
  );
  const beforeNav = computeNav(session.run.state);
  const win = await invokeTool(session, 'bid_on_land_auction', {
    auctionId: 'auction_crp_ready_sale',
    bidCents: strip.winAtCentsPerAcre * strip.acres,
  });
  const afterNav = computeNav(session.run.state);
  out.F08 = {
    bookCents: strip.bookCents,
    winAtCentsPerAcre: strip.winAtCentsPerAcre,
    topNeighbourBidCentsPerAcre: strip.topNeighbourBidCentsPerAcre,
    code: win.code,
    priceCents: (win.data as any)?.priceCents,
    marketValueCents: (win.data as any)?.marketValueCents,
    landNavDelta: afterNav.land - beforeNav.land,
    totalNavDelta: afterNav.total - beforeNav.total,
  };
  out.F09 = {
    keys: Object.keys(win.data as any).sort(),
    clearingBidCents: (win.data as any)?.clearingBidCents,
    topNeighbourBidCents: (win.data as any)?.topNeighbourBidCents,
    bidUnit: (win.data as any)?.bidUnit,
  };
}

// F-10: fractional bid rejected; F-13 ignored caller price keys echoed.
{
  const session = await sessionAtDay(255);
  const fractional = await invokeTool(session, 'bid_on_land_auction', {
    auctionId: 'auction_hill_quarter_rent',
    bidCentsPerAcre: 27_000.5,
  });
  out.F10 = { code: fractional.code, data: fractional.data };
  const caller = await invokeTool(session, 'bid_on_land_auction', {
    auctionId: 'auction_hill_quarter_rent',
    bidCentsPerAcre: 27_000,
    priceCents: 1,
    purchasePriceCents: 1,
    salePriceCents: 1,
  });
  out.F13 = {
    code: caller.code,
    ignoredArgs: (caller.data as any)?.ignoredArgs,
    reserveCentsPerAcre: (caller.data as any)?.reserveCentsPerAcre,
  };
  // F-11 / F-12: landlord standing and unpaid installment liability.
  out.F11 = {
    landlordScore: (session.run.state.reputation as any)?.counterparties?.[
      'landlord-hansen'
    ]?.score,
    leaseLandlordId: (
      session.run.state.leases?.agreements ?? []
    ).find((a: any) => a.parcelId === 'hill_quarter_160')?.landlordId,
  };
  out.F12 = {
    leaseRentLiability: computeNav(session.run.state).leaseRentLiability,
  };
}

// F-07: an unbid catalog lot closes with a notice on the night after its window.
{
  const run = await createRun({ seed });
  const state = { ...run.state, clock: clockAtTick((136 - 1) * 4) };
  const sweep = advanceFinancialLifecycles(state, state.clock, {
    landAuctions: run.catalog.landAuctions,
  });
  out.F07 = {
    closedAuctionIds: sweep.closedAuctionIds,
    notices: sweep.state.notices
      .filter((n: any) => n.code === 'LAND_AUCTION_CLOSED')
      .map((n: any) => n.id),
  };
}

// F-14: fast headless season harness for the won lease (year-1 installments).
// The full 1,460-tick endPhase loop runs at ~0.95 s/tick here (≈23 min), so
// the harness drives the lease-rent night directly for the term year.
{
  const session = await sessionAtDay(255);
  const win = await invokeTool(session, 'bid_on_land_auction', {
    auctionId: 'auction_hill_quarter_rent',
    bidCentsPerAcre: 27_000,
  });
  const rentAtWin = accountBalanceCents(session.run.state.ledger, 'rent');
  const y1d1 = { ...session.run.state, clock: clockAtTick(365 * 4) };
  const afterDay1 = leaseRentNight(y1d1, {
    clock: y1d1.clock,
    seed: '1',
    inspectionProbability: 0,
  });
  const y1d215 = {
    ...afterDay1,
    clock: clockAtTick(365 * 4 + 214 * 4),
  };
  const afterDay215 = leaseRentNight(y1d215, {
    clock: y1d215.clock,
    seed: '1',
    inspectionProbability: 0,
  });
  out.F14 = {
    winCode: win.code,
    rentAtWin,
    // Home place's own day-1 rent (54,000) is the only delta: the auction
    // first installment was prepaid at settlement and is not charged twice.
    rentAfterYear1Day1: accountBalanceCents(afterDay1.ledger, 'rent'),
    // The second auction installment (2,160,000) posts once on day 215.
    rentAfterYear1Day215: accountBalanceCents(
      afterDay215.ledger,
      'rent',
    ),
    cashAfterYear1Day215: afterDay215.finance.cashCents,
  };
}

// F-14: optional 365-day headless loop (slow; enabled with FARMBENCH_YEAR=1).
if (process.env['FARMBENCH_YEAR'] === '1') {
  let run = await createRun({ seed });
  const start = Date.now();
  for (let tick = 0; tick < 365 * 4; tick += 1) {
    run = endPhase(run);
  }
  out.F14 = {
    ticks: 1460,
    ms: Date.now() - start,
    finalClock: run.state.clock,
    nav: computeNav(run.state).total,
  };
}

console.log(JSON.stringify(out, null, 2));
