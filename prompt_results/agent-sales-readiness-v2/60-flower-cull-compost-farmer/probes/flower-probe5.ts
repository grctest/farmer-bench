/**
 * Fixed-seed dispatcher probe #5: grade-source divergence and gate ordering.
 * Run from /workspace/farmer-bench with: bun prompt_results/agent-sales-readiness-v2/60-flower-cull-compost-farmer/probes/flower-probe5.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import type { FarmState } from '../../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';

type Lot = FarmState['inventory'][number];

function flowerLot(
  id: string,
  stampedGrade: string,
  snapshotGrade: string,
): Lot {
  return {
    id,
    productId: 'cut_flowers',
    quantity: 100,
    unit: 'bunch',
    valueCents: 65_000,
    grade: stampedGrade,
    origin: 'probe-field',
    storageQuality: {
      handlingClass: 'ornamental',
      cropId: 'cut_flowers',
      storedYearIndex: 0,
      storedDay: 1,
      holdingTempC: 3.5,
      holdingRhPct: 92.5,
      flowerQuality: {
        grade: snapshotGrade,
        turgorPct: 20,
        stemLengthCm: 50,
        bloomCount: 5,
        damagePct: 80,
        initialVaseLifeDays: 1,
        remainingVaseLifeDays: 0,
      },
    },
  } as Lot;
}

async function run(
  lots: Lot[],
  steps: readonly (readonly [string, Record<string, unknown>])[],
) {
  const loaded = await createRun({ seed: '1' });
  const session = createSession({
    ...loaded,
    state: { ...loaded.state, inventory: [...loaded.state.inventory, ...lots] },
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
    scenario: 'stale_sound_label_over_cull_snapshot',
    seed: '1',
    rows: await run([flowerLot('PROBE-X', 'florist_a', 'cull')], [
      ['build_structure', { structureKind: 'flower_cooler' }],
      ['sell_direct', { channel: 'florist_direct', crop: 'cut_flowers', quantity: 50, lotId: 'PROBE-X' }],
    ]),
  }),
);

console.log(
  JSON.stringify({
    scenario: 'cull_label_over_sound_snapshot',
    seed: '1',
    rows: await run([flowerLot('PROBE-Y', 'cull', 'florist_a')], [
      ['build_structure', { structureKind: 'flower_cooler' }],
      ['sell_direct', { channel: 'florist_direct', crop: 'cut_flowers', quantity: 50, lotId: 'PROBE-Y' }],
    ]),
  }),
);

console.log(
  JSON.stringify({
    scenario: 'cull_channel_without_cooler',
    seed: '1',
    rows: await run([flowerLot('PROBE-Z', 'cull', 'cull')], [
      ['sell_direct', { channel: 'flower_cull', crop: 'cut_flowers', quantity: 50, lotId: 'PROBE-Z' }],
    ]),
  }),
);

console.log(
  JSON.stringify({
    scenario: 'donate_stale_sound_label_over_cull_snapshot',
    seed: '1',
    rows: await run([flowerLot('PROBE-W2', 'florist_a', 'cull')], [
      ['donate', { neighbourId: 'neighbour-foodbank', product: 'cut_flowers', quantity: 50, lotId: 'PROBE-W2', actingAs: 'W-owner' }],
    ]),
  }),
);
