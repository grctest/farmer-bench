/** Same-tick seam ordering: the field-conditions producer runs before the scheduler consumer. */
import { describe, expect, test } from 'bun:test';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { createFieldConditionsSystem } from '../../../src/farmbench/engine/field-conditions.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  CANONICAL_SYSTEM_ORDER,
  runTick,
  type TickSystem,
} from '../../../src/farmbench/engine/tick.ts';
import { workWindowForDay } from '../../../src/farmbench/engine/work-windows.ts';

// @lat: [[unit-engine#Engine unit tests#tick orchestrator]]
const baseRun = await createRun({ seed: '1' });
const fieldId = baseRun.state.fields[0]!.id;

function withFirstField(
  state: FarmState,
  patch: (field: FarmState['fields'][number]) => FarmState['fields'][number],
): FarmState {
  return {
    ...state,
    fields: state.fields.map((field) =>
      field.id === fieldId ? patch(field) : field,
    ),
  };
}

describe('same-tick seam ordering', () => {
  test('fieldConditions producer precedes the scheduler consumer', () => {
    const producerIndex = CANONICAL_SYSTEM_ORDER.indexOf('fieldConditions');
    const consumerIndex = CANONICAL_SYSTEM_ORDER.indexOf('scheduler');
    const cropIndex = CANONICAL_SYSTEM_ORDER.indexOf('agronomy');
    expect(producerIndex).toBeGreaterThan(-1);
    expect(producerIndex).toBeLessThan(consumerIndex);
    expect(consumerIndex).toBeLessThan(cropIndex);
  });

  test('scheduler reads the trafficability fieldConditions wrote in the same tick', () => {
    const frozen = withFirstField(baseRun.state, (field) => ({
      ...field,
      trafficable: true,
      trafficabilityWrittenTick: undefined,
      soil: { ...field.soil, temperatureC: -5 },
    }));
    const seen: { trafficable?: boolean; soilTemperatureC?: number } = {};
    const recorder: TickSystem = {
      name: 'scheduler',
      run: (state) => {
        const field = state.fields.find((item) => item.id === fieldId);
        seen.trafficable = field?.trafficable;
        seen.soilTemperatureC = field?.soil.temperatureC;
        return state;
      },
    };
    const next = runTick(
      frozen,
      [createFieldConditionsSystem(), recorder],
      { seed: '1' },
      undefined,
      { allowPartialSystems: true, validate: false },
    );
    const after = next.fields.find((item) => item.id === fieldId);
    expect(after?.trafficable).toBe(false);
    expect(seen.trafficable).toBe(after?.trafficable);
    expect(seen.soilTemperatureC).toBe(after?.soil.temperatureC);
    expect(after?.trafficabilityWrittenTick).toBe(next.clock.ticks);
  });

  test('observation stamps the tick that wrote trafficability', () => {
    const frozen = withFirstField(baseRun.state, (field) => ({
      ...field,
      trafficable: true,
      trafficabilityWrittenTick: undefined,
      soil: { ...field.soil, temperatureC: -5 },
    }));
    const next = runTick(
      frozen,
      [createFieldConditionsSystem()],
      { seed: '1' },
      undefined,
      { allowPartialSystems: true, validate: false },
    );
    const observation = buildObservation(next, { seed: '1' });
    const view = observation.fields.find((item) => item.id === fieldId);
    expect(view?.trafficable).toBe(false);
    expect(view?.trafficableSourceTick).toBe(next.clock.ticks);
    expect(view?.trafficableAsOf).toBeDefined();
  });

  test('trafficability is written for field classes agronomy skips', () => {
    const energyField = withFirstField(baseRun.state, (field) => ({
      ...field,
      trafficable: true,
      trafficabilityWrittenTick: undefined,
      energyUse: {
        technology: 'solar',
        installedYearIndex: 0,
        installedDay: 1,
      },
      soil: { ...field.soil, temperatureC: -5 },
    }));
    const next = runTick(
      energyField,
      [createFieldConditionsSystem()],
      { seed: '1' },
      undefined,
      { allowPartialSystems: true, validate: false },
    );
    const after = next.fields.find((item) => item.id === fieldId);
    expect(after?.trafficabilityWrittenTick).toBe(next.clock.ticks);
    expect(after?.trafficable).toBe(false);
  });

  test('fieldConditions refreshes the upcoming work-window cache at night', () => {
    const nightClock = clockAtTick(3);
    const state: FarmState = { ...baseRun.state, clock: nightClock };
    const next = runTick(
      state,
      [createFieldConditionsSystem()],
      { seed: '1' },
      undefined,
      { allowPartialSystems: true, validate: false },
    );
    const upcoming = workWindowForDay(
      '1',
      nightClock.yearIndex,
      nightClock.day + 1,
    );
    expect(next.extendedSystems?.workWindow?.today).toEqual(upcoming);
  });
});
