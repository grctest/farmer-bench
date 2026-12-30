/**
 * Fixed-seed draw probe (seed 1) for the hive-water-stress lens.
 * Verifies that the apiary tick debits COLONY_WATER_L_PER_TICK from the
 * persisted colony reserve and that the reserve floor is zero.
 *
 * Run: bun prompt_results/agent-environmental-readiness-v2/hive-water-stress-forage-dearth-farmer/probes/probe-draw.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { loadCatalogBundle } from '../../../../src/farmbench/catalog/loader.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';
import {
  COLONY_WATER_DEFAULT_L,
  COLONY_WATER_L_PER_TICK,
  consumeColonyWater,
} from '../../../../src/farmbench/engine/bees.ts';

const pure = [4, 1, 0].map((reserve) => ({
  reserve,
  ...consumeColonyWater({
    id: 'B-pure',
    healthPct: 80,
    population: 20000,
    honeyKg: 0,
    miteLevel: 0.1,
    waterL: reserve,
  }),
}));

const catalog = await loadCatalogBundle();
const run = await createRun({ seed: '1', catalog });
const session = createSession(run);
await invokeTool(session, 'manage_bees', { action: 'establish' });

const trace: unknown[] = [];
const record = (label: string) => {
  const state = session.run.state;
  const entry = state.apiary[0];
  trace.push({
    label,
    tick: state.clock.ticks,
    day: state.clock.day,
    phase: state.clock.phase,
    persistedWaterL: entry?.colony.waterL ?? null,
    healthPct: entry?.colony.healthPct ?? null,
    honeyKg: entry?.colony.honeyKg ?? null,
  });
};

record('established');
for (let i = 0; i < 6; i++) {
  await invokeTool(session, 'end_phase', {});
  record(`end_phase_${i + 1}`);
}

console.log(
  JSON.stringify(
    {
      seed: '1',
      constants: {
        COLONY_WATER_DEFAULT_L,
        COLONY_WATER_L_PER_TICK,
      },
      pureConsume: pure,
      trace,
    },
    null,
    2,
  ),
);
