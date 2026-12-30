/**
 * Fixed-seed probe (stage 2): does eligibility restrict receipts to live grain?
 * Run:
 *   bun prompt_results/agent-sales-readiness-v2/warehouse-receipt-collateral-farmer/probes/probe-eligibility-edges.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import {
  eligibleCollateralFromState,
  borrowingBaseFromState,
} from '../../../../src/farmbench/engine/lender.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import type { FarmState } from '../../../../src/farmbench/engine/state/types.ts';

const seed = '1';
const run = await createRun({ seed });
const clock = { ...run.state.clock, ticks: 2, phase: 'evening' as const };
const out: Record<string, unknown> = { seed };

async function receiptValue(lot: FarmState['inventory'][number]) {
  const state: FarmState = {
    ...run.state,
    clock,
    inventory: [...run.state.inventory, lot],
  };
  const session = createSession({ ...run, state });
  const r = await invokeTool(session, 'record_warehouse_receipt', {
    lotId: lot.id,
  });
  return {
    receiptCode: r.code,
    grainWithReceiptsCents:
      eligibleCollateralFromState(session.run.state).grainWithReceiptsCents,
    borrowingBaseCents: borrowingBaseFromState(session.run.state),
  };
}

out.nonGrainLot = await receiptValue({
  id: 'L-EGGS-WR',
  productId: 'eggs',
  quantity: 240,
  unit: 'egg',
  valueCents: 100_000,
});

out.zeroQuantityLot = await receiptValue({
  id: 'L-EMPTY-WR',
  productId: 'corn',
  quantity: 0,
  unit: 'bu',
  valueCents: 460_000,
  grade: 'US No. 1',
});

console.log(JSON.stringify(out, null, 2));
