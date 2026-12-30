/**
 * Fixed-seed dispatcher probe for settlement of moisture and heat damage
 * (prompt 52): do wet-grain drying fees/shrink and heat-damage grade dockage
 * actually reach delivered bushels and revenue?
 * Run: bun prompt_results/agent-environmental-readiness-v2/ambient-humidity-aeration-farmer/probes/probe-settlement.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import type { FarmState } from '../../../../src/farmbench/engine/state/types.ts';

const seed = '1';
const out: Record<string, unknown> = { seed };
const run = await createRun({ seed });

function lotState(
  state: FarmState,
  lot: Record<string, unknown>,
): FarmState {
  return {
    ...state,
    clock: { ...state.clock, day: 300, phase: 'evening', ticks: 1198 },
    inventory: [lot],
  };
}

function cornLot(overrides: Record<string, unknown>) {
  return {
    id: 'LOT-CORN',
    productId: 'corn',
    quantity: 1_000,
    unit: 'bu',
    valueCents: 500_000,
    moisturePct: 15,
    grade: 'grade_2',
    ...overrides,
  };
}

async function sell(field: string, lot: Record<string, unknown>) {
  const session = createSession({
    ...run,
    state: lotState(run.state, lot),
  });
  const quote = await invokeTool(session, 'get_inventory', { lotId: 'LOT-CORN' });
  const cashBefore = session.run.state.finance.cashCents;
  const result = await invokeTool(session, 'sell_spot', {
    crop: 'corn',
    lotId: 'LOT-CORN',
    quantity: 1000,
  });
  const data = result.data as Record<string, any>;
  return {
    label: field,
    code: result.code,
    cashDeltaCents: session.run.state.finance.cashCents - cashBefore,
    lotBefore: (quote.data as any)?.lots?.[0] ?? (quote.data as any)?.inventory?.[0] ?? null,
    data,
  };
}

out.wet22 = await sell('wet 22% corn', cornLot({ moisturePct: 22 }));
out.dry15 = await sell('dry 15% corn', cornLot({ moisturePct: 15 }));
out.dry12 = await sell('dry 12% corn', cornLot({ moisturePct: 12 }));
out.heatDamaged = await sell(
  'heat damaged corn at 15%',
  cornLot({
    moisturePct: 15,
    grade: 'heat_damaged',
    heatDamageShare: 0.15,
    heatDamageApplied: { tempC: 75, share: 0.15, moisturePct: 22 },
  }),
);
out.grade1 = await sell('grade 1 corn at 15%', cornLot({ moisturePct: 15, grade: 'grade_1' }));

console.log(JSON.stringify(out, null, 2));
