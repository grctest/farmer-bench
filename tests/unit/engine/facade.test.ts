import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  createRun,
  endPhase,
  restoreRun,
  snapshot,
  stateHash,
} from '../../../src/farmbench/engine/facade.ts';

describe('run facade', () => {
  test('restores a validated snapshot and preserves deterministic continuation', async () => {
    const catalog = await loadCatalogBundle();
    const initial = await createRun({
      seed: 'restore-test',
      catalog,
    });
    const saved = endPhase(endPhase(initial));
    const restored = await restoreRun({
      seed: initial.seed,
      state: saved.state,
      catalogHash: saved.catalogHash,
      catalog,
    });

    expect(snapshot(restored)).toEqual(snapshot(saved));
    expect(stateHash(endPhase(restored).state)).toBe(
      stateHash(endPhase(saved).state),
    );
  });

  test('rejects snapshots from a different catalog', async () => {
    const catalog = await loadCatalogBundle();
    const run = await createRun({ seed: 'restore-catalog-test', catalog });

    await expect(
      restoreRun({
        seed: run.seed,
        state: run.state,
        catalogHash: 'wrong-catalog-hash',
        catalog,
      }),
    ).rejects.toThrow('catalog hash');
  });

  test('rejects invalid snapshots', async () => {
    const catalog = await loadCatalogBundle();
    const run = await createRun({ seed: 'restore-invalid-test', catalog });
    const invalidState = {
      ...run.state,
      clock: { ...run.state.clock, day: 0 },
    };

    await expect(
      restoreRun({
        seed: run.seed,
        state: invalidState,
        catalogHash: run.catalogHash,
        catalog,
      }),
    ).rejects.toThrow('state clock is invalid');
  });
});
