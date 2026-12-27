import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';

const catalog = await loadCatalogBundle();
const base = buildStartingState(catalog);

describe('work-window forecast', () => {
  test('publishes the next three days of window verdicts', () => {
    const observation = buildObservation(base, { seed: 'work-window-test' });
    const forecast = observation.weather?.workWindowForecast;
    expect(forecast?.length).toBe(3);
    expect(forecast?.[0]?.dayOffset).toBe(1);
    expect(forecast?.[2]?.dayOffset).toBe(3);
    expect(forecast?.[0]?.spray.code).toBeDefined();
    expect(forecast?.[0]?.harvest.status).toBeDefined();
    expect(forecast?.[0]?.outdoor.code).toBeDefined();
  });

  test('omits the forecast when no seed is published', () => {
    const observation = buildObservation(base);
    expect(observation.weather?.workWindowForecast).toBeUndefined();
  });
});
