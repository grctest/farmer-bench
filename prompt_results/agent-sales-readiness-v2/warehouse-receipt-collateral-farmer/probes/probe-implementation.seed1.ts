/**
 * Fixed-seed probe (post-implementation): verifies the F1-F8 fixes.
 * Run:
 *   bun prompt_results/agent-sales-readiness-v2/warehouse-receipt-collateral-farmer/probes/probe-implementation.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../../../src/farmbench/engine/observe.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import type { FarmState } from '../../../../src/farmbench/engine/state/types.ts';

const seed = '1';
const run = await createRun({ seed });
const lot: FarmState['inventory'][number] = {
  id: 'L-CORN-IMPL',
  productId: 'corn',
  quantity: 1_000,
  unit: 'bu',
  valueCents: 460_000,
  grade: 'US No. 1',
  moisturePct: 14,
  storageStructureId: 'elevator',
};
const base: FarmState = {
  ...run.state,
  clock: { ...run.state.clock, ticks: 2, phase: 'evening' },
  inventory: [...run.state.inventory, lot],
};
const out: Record<string, unknown> = { seed };

// F5: observation exposes receipted grain before pledge.
await invokeTool(createSession({ ...run, state: base }), 'record_warehouse_receipt', {
  lotId: lot.id,
});
const receiptedSession = createSession({ ...run, state: base });
const receipt = await invokeTool(receiptedSession, 'record_warehouse_receipt', {
  lotId: lot.id,
});
out.observationBeforePledge = {
  code: receipt.code,
  lenderDefined: buildObservation(receiptedSession.run.state).lender !== undefined,
};

const session = createSession({ ...run, state: base });
await invokeTool(session, 'record_warehouse_receipt', { lotId: lot.id });

// F4: status publishes collateral headroom and includes it in the line limit.
await invokeTool(session, 'pledge_collateral', { collateralId: lot.id });
const status = await invokeTool(session, 'get_lender_status', {});
const statusData = status.data as Record<string, any>;
out.lenderStatusAfterPledge = {
  borrowingBaseCents: statusData['borrowingBaseCents'],
  pledgedCollateralHeadroomCents: statusData['pledgedCollateralHeadroomCents'],
  effectiveBorrowingBaseCents: statusData['effectiveBorrowingBaseCents'],
  lineLimitCents: statusData['lineLimit']?.limitCents,
};

// F8: haul pre-flight refuses a pledged lot without moving inventory.
const haul = await invokeTool(session, 'haul_load', {
  fieldId: run.state.fields[0]?.id,
  lotId: lot.id,
  bushels: 100,
});
out.haulPledgedLot = {
  code: haul.code,
  enablingTool: (haul.data as any)?.enablingTool,
  quantityAfter: session.run.state.inventory.find((l) => l.id === lot.id)?.quantity,
};

// F3: partial payoff of just this lot's advance releases the lien while debt stays.
const borrow = await invokeTool(session, 'borrow_operating_line', {
  amountCents: 1_000_000,
});
const partial = await invokeTool(session, 'pay_off_lien', {
  collateralId: lot.id,
  amountCents: Math.round(460_000 * 0.6),
});
const release = await invokeTool(session, 'release_lien', {
  collateralId: lot.id,
});
const sold = await invokeTool(session, 'sell_spot', {
  crop: 'corn',
  quantity: 100,
  lotId: lot.id,
});
out.partialRelease = {
  borrow: { code: borrow.code },
  partial: { code: partial.code, data: partial.data },
  release: { code: release.code, data: release.data },
  sell: { code: sold.code },
};

console.log(JSON.stringify(out, null, 2));
