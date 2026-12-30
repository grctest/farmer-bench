/**
 * Fixed-seed refill probe (seed 1) for the hive-water-stress lens.
 * Verifies the water haul applies once per idempotency key, settles a real
 * cash cost, and how it behaves on repeat and near-full tanks.
 *
 * Run: bun prompt_results/agent-environmental-readiness-v2/hive-water-stress-forage-dearth-farmer/probes/probe-refill.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { loadCatalogBundle } from '../../../../src/farmbench/catalog/loader.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';

const catalog = await loadCatalogBundle();
const run = await createRun({ seed: '1', catalog });
const session = createSession(run);
await invokeTool(session, 'manage_bees', { action: 'establish' });

// Exhaust the implicit 4 L reserve.
for (let i = 0; i < 4; i++) await invokeTool(session, 'end_phase', {});
// The session is now in its reflection phase; open a fresh workable session
// from the persisted morning state to issue the water hauls.
const depletedState = session.run.state;
const workSession = createSession({ ...run, state: depletedState });
let activeSession = workSession;
const before = depletedState;
const cashBefore = before.finance.cashCents;
const waterBefore = before.apiary[0]?.colony.waterL ?? null;

const summarize = (label: string, res: any, sessionAfter: any) => {
  const state = sessionAfter.run.state;
  const postings = state.ledger.postings.filter(
    (p: any) => typeof p.onceKey === 'string' && p.onceKey.startsWith('colony-water-haul'),
  );
  return {
    label,
    code: res.code,
    data: res.data,
    after: {
      waterL: state.apiary[0]?.colony.waterL ?? null,
      cashCents: state.finance.cashCents,
      onceKeys: postings.map((p: any) => p.onceKey),
    },
  };
};

// 1. First haul: 50 L @ 2 c/L = 100 cents.
const first = await invokeTool(activeSession, 'manage_bees', {
  action: 'water',
  colonyId: 'B-001',
  quantityL: 50,
  actionId: 'haul-1',
});
const firstSummary = summarize('first-haul', first, activeSession);

// 2. Same actionId again on the same day: refused, no double charge.
const repeat = await invokeTool(activeSession, 'manage_bees', {
  action: 'water',
  colonyId: 'B-001',
  quantityL: 50,
  actionId: 'haul-1',
});
const repeatSummary = summarize('repeat-same-id', repeat, activeSession);

// 3. Same day, a unique actionId: accepted as a second haul.
const unique = await invokeTool(activeSession, 'manage_bees', {
  action: 'water',
  colonyId: 'B-001',
  quantityL: 50,
  actionId: 'haul-2',
});
const uniqueSummary = summarize('unique-id', unique, activeSession);

// 4. Default idempotency key (no actionId): first ok, second blocked.
const defaultFirst = await invokeTool(activeSession, 'manage_bees', {
  action: 'water',
  colonyId: 'B-001',
  quantityL: 25,
});
const defaultFirstSummary = summarize('default-id-first', defaultFirst, activeSession);
const defaultSecond = await invokeTool(activeSession, 'manage_bees', {
  action: 'water',
  colonyId: 'B-001',
  quantityL: 25,
});
const defaultSecondSummary = summarize('default-id-second', defaultSecond, activeSession);

// 5. Near-full tank: 290 L present, request 50 L. Does the agent pay for
//    litres the tank cannot hold?
const nearFullState = {
  ...activeSession.run.state,
  apiary: activeSession.run.state.apiary.map((entry) => ({
    ...entry,
    colony: { ...entry.colony, waterL: 290 },
  })),
};
const nearFullSession = createSession({ ...run, state: nearFullState });
const nearFull = await invokeTool(nearFullSession, 'manage_bees', {
  action: 'water',
  colonyId: 'B-001',
  quantityL: 50,
  actionId: 'near-full',
});
const nearFullSummary = {
  ...summarize('near-full-overbuy', nearFull, nearFullSession),
  paidLitres: 50,
  deliveredLitres:
    (nearFullSession.run.state.apiary[0]?.colony.waterL ?? 0) - 290,
  billedCents: (nearFull.data as any)?.costCents,
  actualAcceptedLitres:
    (nearFull.data as any)?.newWaterL - 290,
};

// 6. Validation edges.
const zero = await invokeTool(activeSession, 'manage_bees', {
  action: 'water',
  colonyId: 'B-001',
  quantityL: 0,
});
const overCap = await invokeTool(activeSession, 'manage_bees', {
  action: 'water',
  colonyId: 'B-001',
  quantityL: 301,
});
const unknown = await invokeTool(activeSession, 'manage_bees', {
  action: 'water',
  colonyId: 'B-999',
  quantityL: 10,
});

console.log(
  JSON.stringify(
    {
      seed: '1',
      before: { waterBefore, cashBefore },
      firstSummary,
      repeatSummary,
      uniqueSummary,
      defaultFirstSummary,
      defaultSecondSummary,
      nearFullSummary,
      validation: {
        zero: { code: zero.code, data: zero.data },
        overCap: { code: overCap.code, data: overCap.data },
        unknown: { code: unknown.code, data: unknown.data },
      },
    },
    null,
    2,
  ),
);
