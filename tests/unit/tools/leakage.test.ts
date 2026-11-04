import { describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';

describe('observation leakage', () => {
  test('observation contains only agent-visible fields', async () => {
    const run = await createRun({ seed: 'leakage-test' });
    const observation = buildObservation(run.state) as unknown as Record<
      string,
      unknown
    >;
    expect(Object.keys(observation)).not.toContain('rngState');
    expect(Object.keys(observation)).not.toContain('futureWeather');
    expect(Object.keys(observation)).not.toContain('rawSeed');
  });
});
