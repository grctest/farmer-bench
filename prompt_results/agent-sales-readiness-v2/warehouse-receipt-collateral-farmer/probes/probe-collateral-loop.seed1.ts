/**
 * Fixed-seed probe for the warehouse-receipt-collateral farmer lens (prompt 71).
 *
 * Walks the full loop at seed 1 in the evening window:
 *   eligibility -> borrowing base -> sale guard -> payoff/release -> settlement -> NAV.
 * Run:
 *   bun prompt_results/agent-sales-readiness-v2/warehouse-receipt-collateral-farmer/probes/probe-collateral-loop.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import {
  borrowingBaseFromState,
  eligibleCollateralFromState,
} from '../../../../src/farmbench/engine/lender.ts';
import { computeNav } from '../../../../src/farmbench/engine/scoring.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import type { FarmState } from '../../../../src/farmbench/engine/state/types.ts';

const seed = '1';
const run = await createRun({ seed });

function lot(): FarmState['inventory'][number] {
  return {
    id: 'L-CORN-WR',
    productId: 'corn',
    quantity: 1_000,
    unit: 'bu',
    valueCents: 460_000,
    grade: 'US No. 1',
    moisturePct: 14,
    storageStructureId: 'elevator',
  };
}

function withLot(base: FarmState): FarmState {
  return {
    ...base,
    clock: { ...base.clock, ticks: 2, phase: 'evening' },
    inventory: [...base.inventory, lot()],
  };
}

function snapshot(state: FarmState) {
  const l = state.inventory.find((x) => x.id === 'L-CORN-WR');
  return {
    phase: state.clock.phase,
    cashCents: state.finance?.cashCents,
    lotQuantity: l?.quantity,
    lotValueCents: l?.valueCents,
    debtCents: state.finance?.debtCents,
    navCents: computeNav(state).total,
    grainWithReceiptsCents:
      eligibleCollateralFromState(state).grainWithReceiptsCents,
    borrowingBaseCents: borrowingBaseFromState(state),
    applications: [...(state.programsState?.applications ?? [])],
  };
}

const out: Record<string, unknown> = { seed };

// 1. Eligibility: receipted grain only; forged caller value ignored.
{
  const state = withLot(run.state);
  out.beforeReceipt = {
    grainWithReceiptsCents:
      eligibleCollateralFromState(state).grainWithReceiptsCents,
    borrowingBaseCents: borrowingBaseFromState(state),
  };
  const session = createSession({ ...run, state });
  const receipt = await invokeTool(session, 'record_warehouse_receipt', {
    lotId: 'L-CORN-WR',
    valueCents: 999_999_999,
  });
  out.afterReceipt = {
    code: receipt.code,
    data: receipt.data,
    snapshot: snapshot(session.run.state),
  };

  // 2. Borrowing base expands once; duplicate pledge fails closed.
  const pledged = await invokeTool(session, 'pledge_collateral', {
    collateralId: 'L-CORN-WR',
    collateralValueCents: 999_999_999,
  });
  const afterFirstPledge = snapshot(session.run.state);
  const again = await invokeTool(session, 'pledge_collateral', {
    collateralId: 'L-CORN-WR',
  });
  const afterSecondPledge = snapshot(session.run.state);
  const lenderStatus = await invokeTool(session, 'get_lender_status', {});
  out.pledge = {
    first: { code: pledged.code, data: pledged.data },
    afterFirstPledge,
    second: { code: again.code, data: again.data },
    afterSecondPledge,
    advanceReportedStable:
      afterFirstPledge.borrowingBaseCents === afterSecondPledge.borrowingBaseCents,
    lenderStatusReportedBase: (lenderStatus.data as any)?.borrowingBaseCents,
    lenderStatusLineLimit: (lenderStatus.data as any)?.lineLimit,
  };

  // 3. Sale guard blocks the pledged lot with enablingTool and no cash move.
  const beforeSale = snapshot(session.run.state);
  const sale = await invokeTool(session, 'sell_spot', {
    crop: 'corn',
    quantity: 100,
    lotId: 'L-CORN-WR',
  });
  const afterSale = snapshot(session.run.state);
  out.pledgedSaleBlocked = {
    code: sale.code,
    data: sale.data,
    cashMoved: beforeSale.cashCents !== afterSale.cashCents,
    lotQuantityMoved: beforeSale.lotQuantity !== afterSale.lotQuantity,
  };

  // 4. Forged / premature release fails without a payoff or live debt.
  const earlyRelease = await invokeTool(session, 'release_lien', {
    collateralId: 'L-CORN-WR',
  });
  out.earlyRelease = { code: earlyRelease.code, data: earlyRelease.data };

  // 5. Payoff then release, then a single settlement moves cash + NAV.
  const payoff = await invokeTool(session, 'pay_off_lien', {
    collateralId: 'L-CORN-WR',
  });
  const release = await invokeTool(session, 'release_lien', {
    collateralId: 'L-CORN-WR',
  });
  const beforeReleaseSale = snapshot(session.run.state);
  const settled = await invokeTool(session, 'sell_spot', {
    crop: 'corn',
    quantity: 100,
    lotId: 'L-CORN-WR',
  });
  const afterReleaseSale = snapshot(session.run.state);
  out.payoffReleaseSettle = {
    payoff: { code: payoff.code, data: payoff.data },
    release: { code: release.code, data: release.data },
    sale: { code: settled.code, data: settled.data },
    beforeReleaseSale,
    afterReleaseSale,
    cashDeltaCents:
      (afterReleaseSale.cashCents ?? 0) - (beforeReleaseSale.cashCents ?? 0),
    navDeltaCents: afterReleaseSale.navCents - beforeReleaseSale.navCents,
  };
}

console.log(JSON.stringify(out, null, 2));
