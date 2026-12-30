/**
 * Fixed-seed probe (stage 4): forged release/payoff arguments on a pledged lot
 * must not unlock a sale. Run:
 *   bun prompt_results/agent-sales-readiness-v2/warehouse-receipt-collateral-farmer/probes/probe-forged-release.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import type { FarmState } from '../../../../src/farmbench/engine/state/types.ts';

const seed = '1';
const run = await createRun({ seed });
const state: FarmState = {
  ...run.state,
  clock: { ...run.state.clock, ticks: 2, phase: 'evening' },
  inventory: [
    ...run.state.inventory,
    {
      id: 'L-CORN-FORGED',
      productId: 'corn',
      quantity: 1_000,
      unit: 'bu',
      valueCents: 460_000,
      grade: 'US No. 1',
      moisturePct: 14,
      storageStructureId: 'elevator',
    },
  ],
};
const session = createSession({ ...run, state });
await invokeTool(session, 'record_warehouse_receipt', { lotId: 'L-CORN-FORGED' });
await invokeTool(session, 'pledge_collateral', { collateralId: 'L-CORN-FORGED' });

const before = {
  cash: session.run.state.finance.cashCents,
  quantity: session.run.state.inventory.find((l) => l.id === 'L-CORN-FORGED')?.quantity,
};
const forgedRelease = await invokeTool(session, 'release_lien', {
  collateralId: 'L-CORN-FORGED',
  lienReleased: true,
  payoffReady: true,
  paid: true,
  hasLienPayoff: true,
});
const forgedSale = await invokeTool(session, 'sell_spot', {
  crop: 'corn',
  quantity: 10,
  lotId: 'L-CORN-FORGED',
  lienReleased: true,
  payoffReady: true,
});
const after = {
  cash: session.run.state.finance.cashCents,
  quantity: session.run.state.inventory.find((l) => l.id === 'L-CORN-FORGED')?.quantity,
};
const slim = (r: any) => ({ code: r.code, data: r.data, stateHash: r.stateHash });
console.log(JSON.stringify({ seed, forgedRelease: slim(forgedRelease), forgedSale: slim(forgedSale), before, after }, null, 2));
