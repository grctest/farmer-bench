/**
 * Fixed-seed dispatcher probe for the identity-preserved specialty loop.
 *
 * Seed '1', morning, no ticks: create a run, open a session, read the
 * observation, sign a specialty contract, sample and settle a harvested corn
 * lot, and check profit-lever discovery. In-memory only; nothing persists.
 *
 * Run from the repository root:
 *   bun prompt_results/agent-sales-readiness-v2/25-identity-preserved-settlement-farmer/probes/probe-specialty-loop.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';
import { availableToolsForState } from '../../../../src/farmbench/tools/registry.ts';

const run = await createRun({ seed: '1' });
const session = createSession(run);
const phase = session.run.state.clock.phase;
const available = availableToolsForState(session.run.state, phase);
console.log(
  'TOOLS:',
  JSON.stringify(
    available
      .map((tool) => tool.name)
      .filter((name) => /specialty|sample_lot|record_isolation/.test(name)),
  ),
);

const observation = async () => {
  const envelope = await invokeTool(session, 'get_observation', {});
  const data = envelope.data as Record<string, unknown>;
  const sales = data['sales'] as Record<string, unknown> | undefined;
  const credentials = sales?.['credentials'] as
    | Record<string, unknown>
    | undefined;
  return {
    credentialsKeys:
      credentials === undefined ? null : Object.keys(credentials),
    identityPreserved: credentials?.['identityPreserved'] ?? null,
    specialtyDeadlines:
      (data['deadlines'] as unknown[] | undefined)?.filter((row) =>
        JSON.stringify(row).includes('specialty'),
      ) ?? null,
  };
};
console.log('OBS BEFORE:', JSON.stringify(await observation()));

const sign = await invokeTool(session, 'sign_specialty_contract', {
  programmeId: 'ethanol_processor',
  quantity: 500,
});
console.log('SIGN:', sign.code);
console.log('OBS AFTER SIGN:', JSON.stringify(await observation()));

// Probe fixture: one well-formed harvested corn lot injected into the opening
// state so the specialty outlet can be exercised without running a season.
const probeLot = {
  id: 'L-PROBE-CORN-1',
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
  state: {
    ...session.run.state,
    inventory: [...session.run.state.inventory, probeLot],
  },
} as typeof session.run;

const leverIds = async () => {
  const lever = await invokeTool(session, 'get_profit_levers', {});
  return (
    (lever.data as Record<string, unknown>)['levers'] as { id: string }[]
  ).map((entry) => entry.id);
};
console.log(
  'LEVERS BEFORE SAMPLE:',
  JSON.stringify((await leverIds()).filter((id) => /specialty|sale/.test(id))),
);

const sample = await invokeTool(session, 'sample_lot', {
  lotId: probeLot.id,
  contractKind: 'ethanol_processor',
});
console.log(
  'SAMPLE:',
  sample.code,
  JSON.stringify((sample.data as Record<string, unknown>)['gates']),
);
console.log(
  'LEVERS AFTER SAMPLE:',
  JSON.stringify((await leverIds()).filter((id) => /specialty|sale/.test(id))),
);
console.log(
  'LOT IDENTITY:',
  JSON.stringify(
    session.run.state.inventory.find((lot) => lot.id === probeLot.id)
      ?.specialtyIdentity,
  ),
);

const before = session.run.state.finance.cashCents;
// Deliberately omit contractId: the premium path must not depend on it.
const settle = await invokeTool(session, 'settle_specialty_contract', {
  lotId: probeLot.id,
  quantity: 100,
});
const after = session.run.state.finance.cashCents;
const data = settle.data as Record<string, unknown>;
console.log(
  'SETTLE:',
  settle.code,
  JSON.stringify({
    cashDelta: after - before,
    payableCents: data['payableCents'],
    priceCentsPerUnit: data['priceCentsPerUnit'],
    ipPremiumCentsPerBu: data['ipPremiumCentsPerBu'],
    settlementUnit: data['settlementUnit'],
    identityGates: data['identityGates'],
    contractId: data['contractId'] ?? null,
  }),
);
