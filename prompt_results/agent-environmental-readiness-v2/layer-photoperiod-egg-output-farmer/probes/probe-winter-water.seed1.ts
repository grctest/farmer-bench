/**
 * Fixed-seed winter water probe: on the opening state (day 1, seed 1) the
 * troughs freeze. Evidence for the finding that the published heater remedy
 * stamps `waterQuality` while the reserve is empty and deadlocks the water
 * gate (`stockWaterOutage`) for both `manage_livestock action=water` and
 * `husbandry_task task=water`.
 *
 * Run: bun prompt_results/agent-environmental-readiness-v2/layer-photoperiod-egg-output-farmer/probes/probe-winter-water.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';

const seed = '1';
const herdId = 'H-001';

// Fresh run without a heater: plain water fill works while waterQuality is absent.
const plainRun = await createRun({ seed });
const plainSession = createSession(plainRun);
const plainWater = await invokeTool(plainSession, 'manage_livestock', {
  action: 'water',
  herdId,
  quantityL: 15,
});
const waterQualityBefore = plainSession.run.state.livestock[0]?.waterQuality ?? null;

// Install the publishable winter remedy, then try to water.
const run = await createRun({ seed });
const session = createSession(run);
const heater = await invokeTool(session, 'manage_water_ops', {
  action: 'heater',
  herdId,
});
const afterHeater = session.run.state.livestock[0];
const trough = await invokeTool(session, 'manage_water_ops', {
  action: 'trough',
  herdId,
});
const water = await invokeTool(session, 'manage_livestock', {
  action: 'water',
  herdId,
  quantityL: 15,
});
const husbandryWater = await invokeTool(session, 'husbandry_task', {
  herdId,
  task: 'water',
});

const out = {
  seed,
  clock: run.state.clock,
  baselineWithoutHeater: {
    waterQualityBefore,
    waterCode: plainWater.code,
    waterData: plainWater.data,
  },
  afterHeater: {
    heaterCode: heater.code,
    heaterData: heater.data,
    waterQuality: afterHeater?.waterQuality ?? null,
    waterReserveL: afterHeater?.waterReserveL ?? null,
    troughCode: trough.code,
    troughData: trough.data,
    waterCode: water.code,
    waterData: water.data,
    husbandryWaterCode: husbandryWater.code,
    husbandryWaterData: husbandryWater.data,
  },
};

console.log(JSON.stringify(out, null, 2));