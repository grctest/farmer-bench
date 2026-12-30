/**
 * Fixed-seed dispatcher probe for the fixed heat-damage path (prompt 52):
 * does `manage_storage action=set_drying_temp overCeiling=true` make
 * `heatDamageShare` positive and grade the lot heat_damaged at settlement?
 * Run: bun prompt_results/agent-environmental-readiness-v2/ambient-humidity-aeration-farmer/probes/probe-overceiling-heat.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import type { FarmState } from '../../../../src/farmbench/engine/state/types.ts';

const seed = '1';
const run = await createRun({ seed });
const state: FarmState = {
  ...run.state,
  clock: { ...run.state.clock, day: 250, phase: 'afternoon', ticks: 997 },
  structures: [
    ...run.state.structures,
    {
      id: 'BIN-HOT',
      name: 'Dryer bin',
      capacity: 20_000,
      capacityUnit: 'bu',
      condition: 95,
      resaleValueCents: 50_000,
    },
  ],
  inventory: [
    {
      id: 'LOT-HOT',
      productId: 'corn',
      quantity: 1_000,
      unit: 'bu',
      valueCents: 500_000,
      moisturePct: 22,
      grade: 'grade_2',
      storageStructureId: 'BIN-HOT',
      storageQuality: {
        cropId: 'corn',
        handlingClass: 'grain',
        moisturePct: 22,
        storedYearIndex: 0,
        storedDay: 250,
        storageLossPct: 0,
      },
    },
  ],
};
const session = createSession({ ...run, state });

const capped = await invokeTool(session, 'manage_storage', {
  action: 'set_drying_temp',
  cropId: 'corn',
  temperatureC: 90,
});
const over = await invokeTool(session, 'manage_storage', {
  action: 'set_drying_temp',
  cropId: 'corn',
  temperatureC: 90,
  overCeiling: true,
});
const dry = await invokeTool(session, 'manage_storage', {
  action: 'dry',
  lotId: 'LOT-HOT',
  targetMoisturePct: 15,
});
const lot = session.run.state.inventory.find((candidate) => candidate.id === 'LOT-HOT');
console.log(
  JSON.stringify(
    {
      seed,
      capped: capped.data,
      overCeiling: over.data,
      dry: {
        code: dry.code,
        heatDamageShare: (dry.data as Record<string, unknown>)['heatDamageShare'],
        dryingTempC: (dry.data as Record<string, unknown>)['dryingTempC'],
        maxDryingAirTempC: (dry.data as Record<string, unknown>)['maxDryingAirTempC'],
        dryingTempSource: (dry.data as Record<string, unknown>)['dryingTempSource'],
      },
      lotAfter: {
        grade: lot?.grade,
        heatDamageShare: lot?.heatDamageShare,
        heatDamageApplied: lot?.heatDamageApplied,
      },
    },
    null,
    2,
  ),
);
