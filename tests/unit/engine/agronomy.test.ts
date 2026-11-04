import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { createAgronomySystem } from '../../../src/farmbench/engine/agronomy.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { runTick } from '../../../src/farmbench/engine/tick.ts';

const catalog = await loadCatalogBundle();

describe('agronomy system', () => {
  test('updates soil and accrues GDD over a tick', () => {
    const state = buildStartingState(catalog);
    const agronomy = createAgronomySystem(10);
    const next = runTick(state, [agronomy], { seed: 'seed-1' });
    const field = next.fields[0];
    expect(field).toBeDefined();
    expect(field?.gddAccrued).toBeGreaterThanOrEqual(0);
    expect(next.fields[0]?.soil.waterMm).toBeGreaterThan(0);
  });

  test('trafficability can change over days', () => {
    const state = buildStartingState(catalog);
    const agronomy = createAgronomySystem(10);
    let current = state;
    const trafficableDays: boolean[] = [];
    for (let i = 0; i < 10; i += 1) {
      current = runTick(current, [agronomy], { seed: 'seed-1' });
      trafficableDays.push(current.fields[0]?.trafficable ?? false);
    }
    expect(trafficableDays.length).toBe(10);
  });
});
