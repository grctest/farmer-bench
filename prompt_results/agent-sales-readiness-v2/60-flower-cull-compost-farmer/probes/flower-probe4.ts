/**
 * Fixed-seed dispatcher probe #4: second seed (2) repeat of the core outcomes.
 * Run from /workspace/farmer-bench with: bun prompt_results/agent-sales-readiness-v2/60-flower-cull-compost-farmer/probes/flower-probe4.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import type { FarmState } from '../../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';

type Lot = FarmState['inventory'][number];

function flowerLot(id: string, grade: 'florist_a' | 'cull', quantity = 100): Lot {
  return {
    id,
    productId: 'cut_flowers',
    quantity,
    unit: 'bunch',
    valueCents: Math.round(quantity * 650 * (grade === 'cull' ? 0.35 : 1)),
    grade,
    origin: 'probe-field',
    storageQuality: {
      handlingClass: 'ornamental',
      cropId: 'cut_flowers',
      storedYearIndex: 0,
      storedDay: 1,
      holdingTempC: 3.5,
      holdingRhPct: 92.5,
      flowerQuality: {
        grade,
        turgorPct: grade === 'cull' ? 20 : 90,
        stemLengthCm: 50,
        bloomCount: 5,
        damagePct: grade === 'cull' ? 80 : 5,
        initialVaseLifeDays: grade === 'cull' ? 1 : 7,
        remainingVaseLifeDays: grade === 'cull' ? 0 : 7,
      },
    },
  } as Lot;
}

async function run(extra: Lot, steps: readonly (readonly [string, Record<string, unknown>])[]) {
  const loaded = await createRun({ seed: '2' });
  const session = createSession({
    ...loaded,
    state: { ...loaded.state, inventory: [...loaded.state.inventory, extra] },
  });
  const rows = [];
  for (const [tool, args] of steps) {
    const cash0 = session.run.state.finance.cashCents;
    const result = await invokeTool(session, tool, args);
    rows.push({
      tool,
      code: result.code,
      cashDelta: session.run.state.finance.cashCents - cash0,
      data: result.data,
    });
  }
  return rows;
}

console.log(
  JSON.stringify({
    scenario: 'seed2_sound_sale',
    seed: '2',
    rows: await run(flowerLot('S2-A', 'florist_a'), [
      ['build_structure', { structureKind: 'flower_cooler' }],
      ['sell_direct', { channel: 'florist_direct', crop: 'cut_flowers', quantity: 50, lotId: 'S2-A' }],
    ]),
  }),
);
console.log(
  JSON.stringify({
    scenario: 'seed2_cull_channel',
    seed: '2',
    rows: await run(flowerLot('S2-U', 'cull'), [
      ['build_structure', { structureKind: 'flower_cooler' }],
      ['sell_direct', { channel: 'flower_cull', crop: 'cut_flowers', quantity: 50, lotId: 'S2-U' }],
    ]),
  }),
);
console.log(
  JSON.stringify({
    scenario: 'seed2_florist_demand_cull_only',
    seed: '2',
    rows: await run(flowerLot('S2-D', 'cull'), [
      ['settle_florist_demand', { cropId: 'cut_flowers', quantity: 100 }],
    ]),
  }),
);
