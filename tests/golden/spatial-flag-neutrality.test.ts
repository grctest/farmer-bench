/** Fixed-seed neutrality: explicit default spatial flags replay the implicit default. */
import { describe, expect, test } from 'bun:test';
import {
  createRun,
  endPhase,
  snapshot,
} from '../../src/farmbench/engine/facade.ts';
import { SPATIAL_DEFAULTS } from '../../src/farmbench/engine/run-config.ts';

// @lat: [[golden#Golden test suite#spatial flag neutrality]]
describe('spatial flag neutrality', () => {
  test('explicit default spatial selection and disabled flags replay seed 1 identically', async () => {
    const ticks = 4;
    let base = await createRun({ seed: '1' });
    let explicit = await createRun({ seed: '1', spatial: SPATIAL_DEFAULTS });
    let flags = await createRun({
      seed: '1',
      spatial: {
        ...SPATIAL_DEFAULTS,
        gridEnabled: false,
        zonesEnabled: false,
      },
    });
    expect(snapshot(explicit).stateHash).toBe(snapshot(base).stateHash);
    expect(snapshot(flags).stateHash).toBe(snapshot(base).stateHash);
    for (let index = 0; index < ticks; index += 1) {
      base = endPhase(base);
      explicit = endPhase(explicit);
      flags = endPhase(flags);
      expect(snapshot(explicit).stateHash).toBe(snapshot(base).stateHash);
      expect(snapshot(flags).stateHash).toBe(snapshot(base).stateHash);
    }
  }, 1_200_000);
});
