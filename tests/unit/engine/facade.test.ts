/** Run facade. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  createRun,
  endPhase,
  navSnapshot,
  restoreRun,
  snapshot,
  stateHash,
} from '../../../src/farmbench/engine/facade.ts';

// @lat: [[unit-engine#Engine unit tests#run facade]]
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

  test('migrates snapshots with legacy aggregate nitrogen pools', async () => {
    const catalog = await loadCatalogBundle();
    const run = await createRun({ seed: 'restore-legacy-soil-test', catalog });
    const legacyState = JSON.parse(JSON.stringify(run.state));
    for (const field of legacyState.fields) {
      delete field.soil.activeOrganicNitrogenKgHa;
      delete field.soil.nitrateNitrogenKgHa;
      delete field.soil.ammoniumNitrogenKgHa;
      delete field.soil.bulkDensityGcm3;
      delete field.soil.saturation;
    }

    const restored = await restoreRun({
      seed: run.seed,
      state: legacyState,
      catalogHash: run.catalogHash,
      catalog,
    });

    for (const field of restored.state.fields) {
      expect(field.soil.activeOrganicNitrogenKgHa).toBe(0);
      expect(field.soil.nitrateNitrogenKgHa).toBe(field.soil.nitrogenKgHa);
      expect(field.soil.ammoniumNitrogenKgHa).toBe(0);
    }
  });

  test('migrates legacy snapshots that omit the runConfig block', async () => {
    const catalog = await loadCatalogBundle();
    const initial = await createRun({
      seed: 'restore-legacy-config',
      catalog,
    });
    const legacyState = structuredClone(initial.state);
    delete (legacyState as { runConfig?: unknown }).runConfig;
    const restored = await restoreRun({
      seed: initial.seed,
      state: legacyState,
      catalogHash: initial.catalogHash,
      catalog,
    });
    expect(restored.state.runConfig).toEqual(initial.state.runConfig);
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

  test('rejects snapshots with inconsistent soil nitrogen pools', async () => {
    const catalog = await loadCatalogBundle();
    const run = await createRun({ seed: 'restore-invalid-soil-test', catalog });
    const firstField = run.state.fields[0];
    if (firstField === undefined) {
      throw new Error('test scenario has no fields');
    }
    const invalidState = {
      ...run.state,
      fields: run.state.fields.map((field) =>
        field.id === firstField.id
          ? {
              ...field,
              soil: {
                ...field.soil,
                nitrateNitrogenKgHa: field.soil.nitrateNitrogenKgHa + 1,
              },
            }
          : field,
      ),
    };

    await expect(
      restoreRun({
        seed: run.seed,
        state: invalidState,
        catalogHash: run.catalogHash,
        catalog,
      }),
    ).rejects.toThrow('soil nitrogen or physical pools are invalid');
  });
  test('nav snapshot matches the full snapshot without changing the hash', async () => {
    const run = await createRun({ seed: 'nav-snapshot-parity' });
    const nav = navSnapshot(run);
    const full = snapshot(run);
    expect(nav.navCents).toBe(full.navCents);
    expect(nav.navBasis).toBe(full.navBasis);
    expect(navSnapshot(run)).toBe(nav);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(endPhase).not.toBeAny();
expectTypeOf(loadCatalogBundle).not.toBeAny();
expectTypeOf(navSnapshot).not.toBeAny();
expectTypeOf(restoreRun).not.toBeAny();
expectTypeOf(snapshot).not.toBeAny();
expectTypeOf(stateHash).not.toBeAny();
