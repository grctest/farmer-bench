/**
 * Fixed-seed probe (seed 1): market terminal ownership tightens price advice
 * on the public dispatcher (control for the weather-advice path).
 *
 * Run: bun prompt_results/agent-extra-readiness/information/owned-sensor-noise-farmer/probes/probe-sensor-price-advice.seed1.ts
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../../src/farmbench/runner/dispatcher.ts';

const seed = '1';
const out: Record<string, unknown> = { seed };

const read = async (buyTerminal: boolean) => {
  const run = await createRun({ seed });
  const session = createSession(run);
  if (buyTerminal) {
    await invokeTool(session, 'buy_sensor', { sensorId: 'market_terminal' });
  }
  const advice: any = await invokeTool(session, 'get_advice', {
    source: 'market_analyst',
    topic: 'price',
  });
  return {
    code: advice.code,
    observationFidelity: advice.data?.observationFidelity,
    marketSensorMultiplier: advice.data?.marketSensorMultiplier,
    errorBandBeforeSensor: advice.data?.errorBandBeforeSensor,
    errorBandAfterSensor: advice.data?.errorBandAfterSensor,
    observation: advice.data?.observation,
  };
};

out.withoutTerminal = await read(false);
out.withTerminal = await read(true);
console.log(JSON.stringify(out, null, 2));
