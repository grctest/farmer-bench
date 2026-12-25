/** Round-7 field texture hydraulics: saturated flow beside the texture class. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';

// @lat: [[unit#Unit test suite#backlog-r7-agent1]]
const base = await createRun({ seed: 'r7-agent1' });

describe('round-7 field texture hydraulics', () => {
  test('field observation publishes hydraulic conductivity with the texture', () => {
    const observation = buildObservation(base.state, {
      navCents: 0,
      seed: 'r7-agent1',
    });
    const field = observation.fields[0]!;
    expect(field.soilTexture).toBeDefined();
    expect(typeof field.hydraulicConductivityMmPerHour).toBe('number');
    expect(field.hydraulicConductivityMmPerHour ?? 0).toBeGreaterThan(0);
    expect(typeof field.infiltrationCapacityMmPerHour).toBe('number');
  });

  test('flower saleable lots publish their settlement flower grade', () => {
    const flowerLot = {
      id: 'L-000FL',
      productId: 'cut_flowers',
      quantity: 5,
      unit: 'bunch',
      valueCents: 6000,
      grade: 'florist_b',
    } as unknown as FarmState['inventory'][number];
    const state = {
      ...base.state,
      inventory: [flowerLot, ...base.state.inventory],
    } as FarmState;
    const observation = buildObservation(state, {
      navCents: 0,
      seed: 'r7-agent1',
    });
    const row = observation.sales?.saleableLots?.find(
      (lot) => lot.lotId === 'L-000FL',
    );
    expect(row?.flowerGrade).toBe('florist_b');
  });
});
