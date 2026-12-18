/**
 * Fixed-seed dispatcher probe: settle a specialty lot with NO signed contract.
 *
 * Seed '1', morning, no ticks, one injected harvested corn lot. Proves the IP
 * premium path does not consult a contract at all. In-memory only.
 *
 * Run from the repository root:
 *   bun prompt_results/agent-sales-readiness-v2/25-identity-preserved-settlement-farmer/probes/probe-no-contract.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';

const run = await createRun({ seed: '1' });
const session = createSession(run);
const state = session.run.state;
const probeLot = {
  id: 'L-PROBE-CORN-2',
  productId: 'corn',
  quantity: 1000,
  unit: 'bu',
  valueCents: 500000,
  grade: 'US No. 1',
  moisturePct: 14,
  testWeight: 56,
};
session.run = {
  ...session.run,
  state: { ...state, inventory: [...state.inventory, probeLot] },
} as typeof session.run;
console.log(
  'CONTRACT SEAM BEFORE:',
  JSON.stringify(session.run.state.extendedSystems?.signedSpecialtyContracts ?? null),
);
const sample = await invokeTool(session, 'sample_lot', {
  lotId: probeLot.id,
  contractKind: 'ethanol_processor',
});
const before = session.run.state.finance.cashCents;
const settle = await invokeTool(session, 'settle_specialty_contract', {
  lotId: probeLot.id,
  quantity: 100,
});
const after = session.run.state.finance.cashCents;
const data = settle.data as Record<string, unknown>;
console.log(
  'NO-CONTRACT SETTLE:',
  settle.code,
  JSON.stringify({
    sampleCode: sample.code,
    cashDelta: after - before,
    payableCents: data['payableCents'],
    ipPremiumCentsPerBu: data['ipPremiumCentsPerBu'],
    contractId: data['contractId'] ?? null,
    settlementUnit: data['settlementUnit'],
  }),
);
console.log(
  'CONTRACT SEAM AFTER:',
  JSON.stringify(session.run.state.extendedSystems?.signedSpecialtyContracts ?? null),
);
