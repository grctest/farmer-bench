/**
 * Fixed-seed probe (seed 1): paid weather advice on the public dispatcher and
 * whether the owned weather station can tighten it.
 *
 * Run: bun prompt_results/agent-extra-readiness/information/owned-sensor-noise-farmer/probes/probe-weather-advice.seed1.ts
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../../src/farmbench/runner/dispatcher.ts';

const seed = '1';
const out: Record<string, unknown> = { seed };
const run = await createRun({ seed });
const session = createSession(run);

const weather: any = await invokeTool(session, 'get_advice', {
  source: 'paid_weather_service',
  topic: 'weather',
});
out.weatherAdvice = {
  code: weather.code,
  data: weather.data,
};
const storm: any = await invokeTool(session, 'get_advice', {
  source: 'paid_weather_service',
  topic: 'storm',
});
out.stormAdvice = {
  code: storm.code,
  data: storm.data,
};
console.log(JSON.stringify(out, null, 2));
