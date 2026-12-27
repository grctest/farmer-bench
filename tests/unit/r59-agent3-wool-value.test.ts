/** Round 59: wool clip weight/price/value projection on the herd observation. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../src/farmbench/index.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';

// @lat: [[unit#Unit test suite#r59-agent3-wool-value]]
const base = await createRun({ seed: 'r59-wool-value' });

describe('wool clip value projection', () => {
  test('publishes clip weight, per-lb price and clip value for sheep', () => {
    const source = base.state.livestock[0];
    const sheep = {
      ...source,
      id: 'H-WOOL',
      speciesId: 'sheep',
      head: 10,
      healthPct: 100,
      woolLastShearYearIndex: undefined,
    } as unknown as (typeof base.state.livestock)[number];
    const state = {
      ...base.state,
      livestock: [sheep],
    } as unknown as typeof base.state;
    const observation = buildObservation(state, {
      seed: base.seed,
      catalog: base.catalog,
    });
    const herd = observation.herds.find((row) => row.id === 'H-WOOL');
    const wool = herd?.wool;
    expect(wool).toBeDefined();
    expect(wool?.clipLb).toBe(80);
    expect(wool?.priceCentsPerLb).toBeGreaterThan(0);
    expect(wool?.clipValueCents).toBe(
      Math.round((wool?.clipLb ?? 0) * (wool?.priceCentsPerLb ?? 0)),
    );
  });
});
