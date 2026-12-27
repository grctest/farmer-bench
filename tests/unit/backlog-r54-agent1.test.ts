/** Round-54: field observations publish the latest imagery reading. */
import { describe, expect, test } from 'bun:test';
import { orderImagery } from '../../src/farmbench/engine/imagery.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';

// @lat: [[unit#Unit test suite#backlog-r54-agent1]]
const base = await createRun({ seed: 'r54-imagery' });

describe('field imagery observation', () => {
  test('publishes confidence, expiry and advice for the latest reading', () => {
    const state = base.state;
    const field = state.fields[0];
    if (field === undefined) throw new TypeError('missing field');
    const ordered = orderImagery(
      state,
      field.id,
      'satellite_ndvi',
      state.clock,
      'r54-imagery',
    );
    if (!ordered.ok) throw new Error('order failed');
    const observation = buildObservation(ordered.state, {
      navCents: 0,
      seed: 'r54-imagery',
    });
    const imagery = observation.fields[0]?.imagery;
    expect(imagery).toBeDefined();
    expect(imagery?.productId).toBe('satellite_ndvi');
    expect(imagery?.confidence).toBeGreaterThan(0);
    expect(imagery?.fresh).toBe(true);
    expect(imagery?.daysToExpiry).toBeGreaterThan(0);
    expect(imagery?.nitrogenFactor).toBeGreaterThan(0);
    expect(imagery?.irrigationFactor).toBeGreaterThan(0);
    expect(imagery?.enablingTool).toBe('apply_imagery_prescription');
  });

  test('omits the imagery block when no reading was ordered', () => {
    const observation = buildObservation(base.state, {
      navCents: 0,
      seed: 'r54-imagery',
    });
    expect(observation.fields[0]?.imagery).toBeUndefined();
  });
});
