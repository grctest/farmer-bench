/**
 * Fixed-seed (seed 1) probe: below-reserve, below-band, outbid, window and
 * already-held rejection paths for `bid_on_land_auction`.
 *
 * Run: bun prompt_results/agent-sales-readiness-v2/52-land-auction-farmer/probes/probe-rejections.seed1.ts
 */
import { clockAtTick } from '../../../../src/farmbench/engine/clock.ts';
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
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

const beforeDay1 = await createRun({ seed });
const day1 = await sessionAtDay(1);
const notOpen = await invokeTool(day1, 'bid_on_land_auction', {
  auctionId: 'auction_crp_ready_sale',
  bidCents: 6_300_000,
});
out.notOpen = { code: notOpen.code, data: notOpen.data };

const unknown = await invokeTool(day1, 'bid_on_land_auction', {
  auctionId: 'auction_nope',
  bidCents: 1,
});
out.unknown = { code: unknown.code, data: unknown.data };

const day125 = await sessionAtDay(125);
const belowReserve = await invokeTool(day125, 'bid_on_land_auction', {
  auctionId: 'auction_crp_ready_sale',
  bidCents: 6_299_999,
});
out.saleBelowReserve = {
  code: belowReserve.code,
  data: belowReserve.data,
  stateUnchanged:
    day125.run.state.finance.cashCents === 10_000_000 &&
    day125.run.state.land.parcels.length === 1 &&
    (day125.run.state.landAuctions?.lots ?? []).length === 0,
};

const day255 = await sessionAtDay(255);
const belowBand = await invokeTool(day255, 'bid_on_land_auction', {
  auctionId: 'auction_hill_quarter_rent',
  bidCentsPerAcre: 24_400,
});
out.rentBelowReserveBandBlocked = {
  code: belowBand.code,
  data: belowBand.data,
};

const outbid = await invokeTool(day255, 'bid_on_land_auction', {
  auctionId: 'auction_hill_quarter_rent',
  bidCentsPerAcre: 25_000,
});
out.rentOutbid = {
  code: outbid.code,
  bidOutbid: (outbid.data as any)?.rejectionCode,
  suggested: (outbid.data as any)?.suggestedBidCents,
  stateUnchanged:
    day255.run.state.finance.cashCents === 10_000_000 &&
    (day255.run.state.landAuctions?.lots ?? []).length === 0,
};

const alreadyHeld = await invokeTool(day255, 'bid_on_land_auction', {
  auctionId: 'auction_home_place_rent',
  bidCentsPerAcre: 30_000,
});
out.homePlaceAlreadyHeld = { code: alreadyHeld.code, data: alreadyHeld.data };

const fractional = await invokeTool(day255, 'bid_on_land_auction', {
  auctionId: 'auction_hill_quarter_rent',
  bidCentsPerAcre: 27_000.5,
});
out.fractional = { code: fractional.code, data: fractional.data };

void beforeDay1;
console.log(JSON.stringify(out, null, 2));
