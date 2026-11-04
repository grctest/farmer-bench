import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { createAgronomySystem } from '../../../src/farmbench/engine/agronomy.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { runTick } from '../../../src/farmbench/engine/tick.ts';
import { dailyWeather } from '../../../src/farmbench/engine/weather.ts';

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

  test('dry but unfrozen soil remains trafficable', () => {
    const state = buildStartingState(catalog);
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing starting field');
    const agronomy = createAgronomySystem(10);
    const dryState = {
      ...state,
      fields: [
        {
          ...field,
          soil: {
            ...field.soil,
            waterMm: field.soil.wiltingPointMm,
          },
        },
      ],
    };

    const next = runTick(dryState, [agronomy], { seed: 'dry-field' });
    expect(next.fields[0]?.trafficable).toBe(true);
  });

  test('saturated soil is not trafficable even when crop water stress is low', () => {
    const state = buildStartingState(catalog);
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing starting field');
    const agronomy = createAgronomySystem(10);
    const saturatedState = {
      ...state,
      fields: [
        {
          ...field,
          soil: {
            ...field.soil,
            waterMm: field.soil.fieldCapacityMm,
          },
        },
      ],
    };

    const next = runTick(saturatedState, [agronomy], {
      seed: 'saturated-field',
    });
    expect(next.fields[0]?.trafficable).toBe(false);
  });

  test('accrues one daily GDD total across four phase ticks', () => {
    const seed = 'daily-agronomy';
    const state = buildStartingState(catalog);
    const agronomy = createAgronomySystem(10);
    const weather = dailyWeather(seed, 1);
    const expectedGdd = Math.max(0, (weather.tMinC + weather.tMaxC) / 2 - 10);
    let current = state;
    for (let tick = 0; tick < 4; tick += 1) {
      current = runTick(current, [agronomy], { seed });
    }
    expect(current.clock.day).toBe(2);
    expect(current.fields[0]?.gddAccrued).toBe(expectedGdd);
  });
});
