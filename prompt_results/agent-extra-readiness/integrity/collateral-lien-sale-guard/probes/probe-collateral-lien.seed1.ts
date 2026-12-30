/**
 * Fixed-seed probe for the collateral lien sale guard farmer (prompt 14).
 * Drives the public dispatcher with seed "1" through:
 *   - filing a warehouse receipt and pledging a lot as collateral,
 *   - attempting to sell the pledged lot (expected: SALE_REQUIRES_LIEN_RELEASE),
 *   - attempting release_lien before a payoff (expected: refused),
 *   - paying off the lien and releasing it, then retrying the sale,
 *   - get_lender_status pledge/lien view,
 *   - an engine-harness covenant check (`checkLenderCovenants`) at the published
 *     COVENANT_CHECK_DAY (306) on dispatcher-produced state, measuring the
 *     cash and ledger effect, a second in-window check, and the past-cure default.
 * Finance and ledger state are never patched by hand.
 * Run: bun prompt_results/agent-extra-readiness/integrity/collateral-lien-sale-guard/probes/probe-collateral-lien.seed1.ts
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';
import {
  checkLenderCovenants,
  covenantInputsFromState,
  covenantResults,
  COVENANT_CHECK_DAY,
  CURE_WINDOW_DAYS,
} from '../../../../../src/farmbench/engine/lender.ts';
import { computeNav } from '../../../../../src/farmbench/engine/scoring.ts';
import { operatingLineRateBps } from '../../../../../src/farmbench/engine/finance/lending-night.ts';
import {
  accountBalanceCents,
  assertLedgerBalanced,
} from '../../../../../src/farmbench/engine/ledger.ts';
import type { FarmState } from '../../../../../src/farmbench/engine/state/types.ts';

const SEED = '1';
const out: Record<string, unknown> = { seed: SEED };

const run = await createRun({ seed: SEED });
const session = createSession(run);
const call = async (name: string, args: Record<string, unknown> = {}) =>
  invokeTool(session, name, args);

const snapshot = (state: FarmState = session.run.state) => ({
  day: state.clock.day,
  cashCents: state.finance.cashCents,
  ledgerCashCents: accountBalanceCents(state.ledger, 'cash'),
  postings: state.ledger.postings.length,
});

out.initial = snapshot();

const receipt: any = await call('record_warehouse_receipt', { lotId: 'L-001' });
out.warehouseReceipt = { code: receipt.code, data: receipt.data };

const pledge: any = await call('pledge_collateral', { collateralId: 'L-001' });
out.pledge = { code: pledge.code, data: pledge.data };

const lenderPledged: any = await call('get_lender_status', {});
out.lenderAfterPledge = {
  code: lenderPledged.code,
  pledgedCollateral: lenderPledged.data.pledgedCollateral,
  pledgedCollateralIds: lenderPledged.data.pledgedCollateralIds,
  nextCovenantCheckDay: lenderPledged.data.nextCovenantCheckDay,
};

const blockedSale: any = await call('sell_product', {
  product: 'diesel',
  quantity: 10,
});
out.pledgedSaleAttempt = {
  code: blockedSale.code,
  data: blockedSale.data,
  cashUnchanged: snapshot().cashCents,
};

const earlyRelease: any = await call('release_lien', { collateralId: 'L-001' });
out.releaseBeforePayoff = { code: earlyRelease.code, data: earlyRelease.data };

const payoff: any = await call('pay_off_lien', { collateralId: 'L-001' });
out.payoff = { code: payoff.code, data: payoff.data };

const lenderPayoff: any = await call('get_lender_status', {});
out.lenderAfterPayoff = {
  code: lenderPayoff.code,
  pledgedCollateral: lenderPayoff.data.pledgedCollateral,
  payoffReadyIds: lenderPayoff.data.payoffReadyIds,
};

const release: any = await call('release_lien', { collateralId: 'L-001' });
out.releaseAfterPayoff = { code: release.code, data: release.data };

const lenderReleased: any = await call('get_lender_status', {});
out.lenderAfterRelease = {
  code: lenderReleased.code,
  pledgedCollateral: lenderReleased.data.pledgedCollateral,
  releasedLienIds: lenderReleased.data.releasedLienIds,
};

const retriedSale: any = await call('sell_product', {
  product: 'diesel',
  quantity: 10,
});
out.releasedSaleAttempt = {
  code: retriedSale.code,
  lienBlocked: retriedSale.code === 'SALE_REQUIRES_LIEN_RELEASE',
  data: retriedSale.data,
};

// --- Engine-harness covenant probe on dispatcher-produced state ---
const covenantRun = await createRun({ seed: SEED });
const covenantSession = createSession(covenantRun);
const covenantCall = async (name: string, args: Record<string, unknown> = {}) =>
  invokeTool(covenantSession, name, args);
const cReceipt: any = await covenantCall('record_warehouse_receipt', {
  lotId: 'L-001',
});
const cPledge: any = await covenantCall('pledge_collateral', {
  collateralId: 'L-001',
});
const covenantState = covenantSession.run.state;
const navCents = computeNav(covenantState).total;
const covenantInputs = covenantInputsFromState(covenantState, navCents);
out.covenant = {
  day: covenantState.clock.day,
  navCents,
  receiptCode: cReceipt.code,
  pledgeCode: cPledge.code,
  breachesAtDay: covenantResults(covenantInputs)
    .filter((result) => result.breached)
    .map((result) => result.covenant),
  // A zero-cash waiver fee is the only remedy on a cash-rich farm; use a
  // state-derived filing to bind the package and keep exposure explicit.
  cashBefore: covenantState.finance.cashCents,
  rateBpsBefore: operatingLineRateBps(covenantState),
};

const clock306 = { ...covenantState.clock, day: COVENANT_CHECK_DAY };
const after306 = checkLenderCovenants(covenantState, clock306, navCents);
assertLedgerBalanced(after306.ledger);
out.covenant.afterDay306 = {
  cashCents: after306.finance.cashCents,
  cashDeltaCents: after306.finance.cashCents - covenantState.finance.cashCents,
  ledgerCashCents: accountBalanceCents(after306.ledger, 'cash'),
  professionalFeesCents: accountBalanceCents(after306.ledger, 'professional_fees'),
  newPostings: after306.ledger.postings
    .slice(covenantState.ledger.postings.length)
    .map((posting: any) => ({
      id: posting.id,
      memo: posting.memo,
      entries: posting.entries,
    })),
  spreadStepUpPts: after306.programsState?.funds?.[
    'lender_spread_step_up_pts'
  ],
  rateBpsAfter: operatingLineRateBps(after306),
  cureByMarkers: (after306.programsState?.applications ?? []).filter((entry) =>
    entry.startsWith('lender_cure_by:'),
  ),
  waiverMarkers: (after306.programsState?.applications ?? []).filter((entry) =>
    entry.startsWith('covenant_waiver:'),
  ),
  notices: after306.notices
    .slice(covenantState.notices.length)
    .map((notice: any) => ({ code: notice.code, message: notice.message })),
};

const clock307 = { ...after306.clock, day: COVENANT_CHECK_DAY + 1 };
const after307 = checkLenderCovenants(after306, clock307, navCents);
out.covenant.afterDay307 = {
  cashDeltaCents: after307.finance.cashCents - after306.finance.cashCents,
  postingsDelta: after307.ledger.postings.length - after306.ledger.postings.length,
};

const clockPastCure = {
  ...after307.clock,
  day: COVENANT_CHECK_DAY + CURE_WINDOW_DAYS + 1,
};
const afterPastCure = checkLenderCovenants(after307, clockPastCure, navCents);
out.covenant.afterPastCure = {
  day: clockPastCure.day,
  cashDeltaCents: afterPastCure.finance.cashCents - after307.finance.cashCents,
  defaultMarkers: (
    afterPastCure.programsState?.applications ?? []
  ).filter((entry) => entry.startsWith('covenant_default:')),
  notices: afterPastCure.notices
    .slice(after307.notices.length)
    .map((notice: any) => ({ code: notice.code, message: notice.message })),
  ledgerBalanced: (() => {
    try {
      assertLedgerBalanced(afterPastCure.ledger);
      return true;
    } catch {
      return false;
    }
  })(),
};

console.log(JSON.stringify(out, null, 2));
