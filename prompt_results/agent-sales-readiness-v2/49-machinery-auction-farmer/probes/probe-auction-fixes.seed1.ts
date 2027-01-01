/**
 * Fixed-seed (seed 1) probe: machinery-auction v2 fixes.
 * - observation surfaces live machine listings (sales.machineAuctions)
 * - observation estimate equals the settlement authority + exposes wear/age
 * - opening-fleet disposal posts equipment credit / disposal loss
 * - undelivered machines are refused on list/settle/relist, then list once delivered
 * - opening-fleet age is live via the hours proxy; calendar year redraws the hammer
 * - same-day relist is a fresh hammer draw
 * - auction input schemas are narrow; list echoes caller priceCents
 * - observation relistCostCents tracks the listing, not a constant
 * - get_machinery_status carries the live auction block
 *
 * Run from the repository root:
 *   bun prompt_results/agent-sales-readiness-v2/49-machinery-auction-farmer/probes/probe-auction-fixes.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { accountBalanceCents } from '../../../../src/farmbench/engine/ledger.ts';
import { machineryAuctionQuoteFor } from '../../../../src/farmbench/engine/machinery.ts';
import { findTool } from '../../../../src/farmbench/tools/registry.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';

type Session = ReturnType<typeof createSession>;
let seq = 0;
async function call(s: Session, name: string, args: any) {
  (s as any).roundsUsed = 0;
  seq += 1;
  return invokeTool(s as any, name, args, `fix-${seq}`);
}
const stateOf = (s: Session) => s.run.state as any;
async function boot() {
  const run = await createRun({
    seed: '1',
    spatial: { cellM: 10, gridEnabled: false, zonesEnabled: false },
  });
  return createSession(run);
}
async function advanceDays(s: Session, days: number) {
  for (let d = 0; d < days; d += 1) {
    for (let p = 0; p < 3; p += 1) await call(s, 'end_phase', {});
    await call(s, 'end_day', {});
  }
}

// 1/2/8/10: observation exposure, authority parity, relist cost, status block.
const session = await boot();
const quote: any = await call(session, 'get_auction_quote', {
  machineId: 'planter_8row',
});
const list: any = await call(session, 'list_machine_auction', {
  machineId: 'planter_8row',
  reservePriceCents: 900000,
});
const listingId = list.data?.listing?.id;
const obsOpen: any = await call(session, 'get_observation', {});
const statusOpen: any = await call(session, 'get_machinery_status', {});
const statusRow = (statusOpen.data?.machines ?? []).find(
  (row: any) => row.machineId === 'planter_8row',
);
const fail: any = await call(session, 'settle_machine_auction', { listingId });
const obsFailed: any = await call(session, 'get_observation', {});
console.log(
  'OBS_AND_AUTHORITY',
  JSON.stringify({
    listingId,
    obsMachineAuctions: obsOpen.data?.sales?.machineAuctions ?? null,
    quoteGrossCents: quote.data?.grossCents,
    quoteFields: {
      cappedByAuthority: quote.data?.cappedByAuthority,
      authorityCeilingCents: quote.data?.authorityCeilingCents,
      wearPct: quote.data?.wearPct,
      agingPct: quote.data?.agingPct,
    },
    statusAuction: statusRow?.auction ?? null,
    failedRelistCost: obsFailed.data?.sales?.machineAuctions?.[0]?.relistCostCents ?? null,
    settleGrossCents: fail.data?.grossCents,
    observationEqualsSettlement: quote.data?.grossCents === fail.data?.grossCents,
  }),
);

// 6: same-day relist is a fresh hammer draw.
const relist: any = await call(session, 'relist_machine_auction', {
  listingId,
  reservePriceCents: 0,
});
const soldAfterRelist: any = await call(session, 'settle_machine_auction', {
  listingId,
});
console.log(
  'RELIST_REDRAW',
  JSON.stringify({
    relistCode: relist.code,
    relistCount: relist.data?.relistCount,
    failedGrossCents: fail.data?.grossCents,
    relistedGrossCents: soldAfterRelist.data?.grossCents,
    freshDraw:
      fail.data?.grossCents !== soldAfterRelist.data?.grossCents,
  }),
);

// 3: opening-fleet disposal accounting.
const session2 = await boot();
const list2: any = await call(session2, 'list_machine_auction', {
  machineId: 'planter_8row',
  reservePriceCents: 0,
});
const sold2: any = await call(session2, 'settle_machine_auction', {
  listingId: list2.data?.listing?.id,
});
console.log(
  'OPENING_DISPOSAL_ACCOUNTING',
  JSON.stringify({
    proceedsCents: sold2.data?.proceedsCents,
    bookCents: sold2.data?.bookCents,
    gainCents: sold2.data?.gainCents,
    lossCents: sold2.data?.lossCents,
    equipmentLedger: accountBalanceCents(stateOf(session2).ledger, 'equipment'),
  }),
);

// 4: delivery gate.
const session3 = await boot();
const buy: any = await call(session3, 'buy_machine', {
  equipmentId: 'subsoiler',
});
const undeliveredId = buy.data?.machineId;
const listUndelivered: any = await call(session3, 'list_machine_auction', {
  machineId: undeliveredId,
});
await advanceDays(session3, 7);
const listDelivered: any = await call(session3, 'list_machine_auction', {
  machineId: undeliveredId,
});
console.log(
  'DELIVERY_GATE',
  JSON.stringify({
    day: stateOf(session3).clock.day,
    availableDay: buy.data?.availableDay,
    undeliveredCode: listUndelivered.code,
    undeliveredEnablingTool: listUndelivered.data?.enablingTool,
    deliveredListCode: listDelivered.code,
  }),
);

// 5: opening-fleet age is stamped and calendar year moves the hammer.
const session4 = await boot();
const s4 = stateOf(session4);
const machineHours = s4.machinery.machines.find(
  (row: any) => row.machineId === 'utility_tractor_75',
);
const quoteH0: any = await call(session4, 'get_auction_quote', {
  machineId: machineHours.machineId,
});
const clockYear4 = { ...s4.clock, yearIndex: 4 };
const quoteH4 = machineryAuctionQuoteFor(
  { ...s4, clock: clockYear4 } as any,
  machineHours,
  '1',
);
console.log(
  'OPENING_AGE_LIVE',
  JSON.stringify({
    machineId: machineHours.machineId,
    engineHours: machineHours.engineHours,
    acquisitionStamp: {
      yearIndex: machineHours.acquisitionYearIndex ?? null,
      day: machineHours.acquisitionDay ?? null,
    },
    wearPct: quoteH0.data?.wearPct,
    agingPctYear0: quoteH0.data?.agingPct,
    agingPctYear4: quoteH4.agingPct,
    grossYear0: quoteH0.data?.grossCents,
    grossYear4: quoteH4.grossCents,
    ageMovesHammer: quoteH0.data?.agingPct !== quoteH4.agingPct,
  }),
);

// 7: narrow schemas and caller price echoed as ignored.
const session5 = await boot();
const listPrice: any = await call(session5, 'list_machine_auction', {
  machineId: 'planter_8row',
  reservePriceCents: 0,
  priceCents: 999999999,
});
const settlePrice: any = await call(session5, 'settle_machine_auction', {
  listingId: listPrice.data?.listing?.id,
  priceCents: 1,
});
console.log(
  'SCHEMA_AND_IGNORED_PRICE',
  JSON.stringify({
    listCode: listPrice.code,
    listIgnoredArgs: listPrice.data?.ignoredArgs,
    listGrossCents: settlePrice.data?.grossCents,
    settleIgnoredArgs: settlePrice.data?.ignoredArgs,
    listProps: Object.keys(
      (findTool('list_machine_auction')?.inputSchema as any)?.properties ?? {},
    ),
    settleProps: Object.keys(
      (findTool('settle_machine_auction')?.inputSchema as any)?.properties ?? {},
    ),
    relistProps: Object.keys(
      (findTool('relist_machine_auction')?.inputSchema as any)?.properties ?? {},
    ),
    quoteProps: Object.keys(
      (findTool('get_auction_quote')?.inputSchema as any)?.properties ?? {},
    ),
  }),
);
