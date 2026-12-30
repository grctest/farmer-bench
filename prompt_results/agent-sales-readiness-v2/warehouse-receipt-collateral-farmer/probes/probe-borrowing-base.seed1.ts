/**
 * Fixed-seed probe (stage 3): a pledge must expand available credit once and a
 * duplicated pledge must not stack. Run:
 *   bun prompt_results/agent-sales-readiness-v2/warehouse-receipt-collateral-farmer/probes/probe-borrowing-base.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import type { FarmState } from '../../../../src/farmbench/engine/state/types.ts';

const seed = '1';
const run = await createRun({ seed });
const line = run.state.finance.operatingLineCents;
const lot = (): FarmState['inventory'][number] => ({
  id: 'L-CORN-BASE',
  productId: 'corn',
  quantity: 1_000,
  unit: 'bu',
  valueCents: 460_000,
  grade: 'US No. 1',
  moisturePct: 14,
  storageStructureId: 'elevator',
});
const base: FarmState = {
  ...run.state,
  clock: { ...run.state.clock, ticks: 2, phase: 'evening' },
  inventory: [...run.state.inventory, lot()],
};
const out: Record<string, unknown> = { seed, operatingLineCents: line };

const session = createSession({ ...run, state: base });
await invokeTool(session, 'record_warehouse_receipt', { lotId: 'L-CORN-BASE' });

// Before pledge: one cent over the line is refused (no headroom).
const overNoPledge = await invokeTool(session, 'borrow_operating_line', {
  amountCents: line + 1,
});
out.overWithoutPledge = { code: overNoPledge.code, data: overNoPledge.data };

// Pledge once, then draw the full line plus the published 60% advance on the lot.
await invokeTool(session, 'pledge_collateral', { collateralId: 'L-CORN-BASE' });
const drawAtHeadroom = await invokeTool(session, 'borrow_operating_line', {
  amountCents: line + Math.round(460_000 * 0.6),
});
out.drawWithHeadroom = { code: drawAtHeadroom.code, data: drawAtHeadroom.data };

// Duplicate pledge must not double the headroom: another cent over is refused.
await invokeTool(session, 'pledge_collateral', { collateralId: 'L-CORN-BASE' });
const overAfterDuplicate = await invokeTool(session, 'borrow_operating_line', {
  amountCents: 1,
});
out.overAfterDuplicate = {
  code: overAfterDuplicate.code,
  data: overAfterDuplicate.data,
};
console.log(JSON.stringify(out, null, 2));
