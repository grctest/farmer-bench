/**
 * Fixed-seed (seed 1) probe: after a rent-auction win, does the settlement
 * persist across ticks, does the first installment post once, and what happens
 * when cash cannot cover it?
 *
 * Run: bun prompt_results/agent-sales-readiness-v2/52-land-auction-farmer/probes/probe-postwin.seed1.ts
 */
import { clockAtTick } from '../../../../src/farmbench/engine/clock.ts';
import { createRun, endPhase } from '../../../../src/farmbench/engine/facade.ts';
import { accountBalanceCents, postLedgerEntry } from '../../../../src/farmbench/engine/ledger.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';

const seed = '1';
const out: Record<string, unknown> = { seed };

function atDay(run: any, day: number) {
  return createSession({
    ...run,
    state: { ...run.state, clock: clockAtTick((day - 1) * 4) },
  });
}

// ---------- normal win, then advance 3 days --------------------------------
const run = await createRun({ seed });
const session = atDay(run, 255);
const win = await invokeTool(session, 'bid_on_land_auction', {
  auctionId: 'auction_hill_quarter_rent',
  bidCentsPerAcre: 27000,
});
const cashAtWin = session.run.state.finance.cashCents;
let advanced = session.run;
for (let i = 0; i < 12; i += 1) advanced = endPhase(advanced);
out.afterAdvance = {
  winCode: win.code,
  cashAtWin,
  cashAfterAdvance: advanced.state.finance.cashCents,
  day: advanced.state.clock.day,
  yearIndex: advanced.state.clock.yearIndex,
  leaseStillPresent: advanced.state.leases?.agreements?.some(
    (a: any) => a.leaseId === 'LEASE-1',
  ),
  fieldStillPresent: advanced.state.fields.some((f: any) => f.parcelId === 'hill_quarter_160'),
  firstInstallmentChargedOnce: accountBalanceCents(advanced.state.ledger, 'rent') === 2_160_000,
  rentBalance: accountBalanceCents(advanced.state.ledger, 'rent'),
  landAuctionLot: advanced.state.landAuctions?.lots?.find(
    (l: any) => l.id === 'auction_hill_quarter_rent',
  ),
};

const postSession = createSession(advanced);
const leaseStatus = await invokeTool(postSession, 'get_lease_status', {});
out.leaseStatusAfterWin = {
  code: leaseStatus.code,
  data: JSON.stringify(leaseStatus.data).slice(0, 1200),
};

// ---------- cash cannot cover the first installment -------------------------
const poor = await createRun({ seed });
const drainedLedger = postLedgerEntry(poor.state.ledger, poor.state.clock, 'probe cash drain', [
  { accountId: 'cash', direction: 'credit', amountCents: 9_000_000 },
  { accountId: 'prepaid_expenses', direction: 'debit', amountCents: 9_000_000 },
]);
const poorState = {
  ...poor.state,
  ledger: drainedLedger,
  finance: {
    ...poor.state.finance,
    cashCents: accountBalanceCents(drainedLedger, 'cash'),
  },
};
const poorSession = atDay({ ...poor, state: poorState }, 255);
const poorWin = await invokeTool(poorSession, 'bid_on_land_auction', {
  auctionId: 'auction_hill_quarter_rent',
  bidCentsPerAcre: 27000,
});
out.poorCashWin = {
  code: poorWin.code,
  cashPortionCents: (poorWin.data as any)?.cashPortionCents,
  payablePortionCents: (poorWin.data as any)?.payablePortionCents,
  cashBefore: 1_000_000,
  cashAfter: poorSession.run.state.finance.cashCents,
  ledgerCashAfter: accountBalanceCents(poorSession.run.state.ledger, 'cash'),
  accountsPayable: accountBalanceCents(poorSession.run.state.ledger, 'accounts_payable'),
};

console.log(JSON.stringify(out, null, 2));
