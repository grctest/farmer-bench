/** Single mode: 1 m spatial truth, zones/grid on, and individual livestock detail. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import {
  createRun,
  endPhase,
  snapshot,
} from '../../src/farmbench/engine/facade.ts';
import {
  resolveLivestockDetail,
  resolveRunConfig,
  resolveSpatialConfig,
  SPATIAL_DEFAULTS,
} from '../../src/farmbench/engine/run-config.ts';

// @lat: [[unit#Unit test suite#w1-run-config-detail]]
const catalog = await loadCatalogBundle();

describe('single mode run config', () => {
  test('spatial defaults fix cellM at 1 with zones and grid enabled', () => {
    expect(resolveSpatialConfig()).toEqual(SPATIAL_DEFAULTS);
    expect(resolveSpatialConfig()).toEqual({
      cellM: 1,
      zonesEnabled: true,
      gridEnabled: true,
    });
    expect(resolveSpatialConfig({ cellM: 10 })).toEqual({
      cellM: 10,
      zonesEnabled: true,
      gridEnabled: true,
    });
    expect(
      resolveSpatialConfig({ zonesEnabled: false, gridEnabled: false }),
    ).toEqual({ cellM: 1, zonesEnabled: true, gridEnabled: true });
    expect(() => resolveSpatialConfig({ cellM: 3 as never })).toThrow(
      RangeError,
    );
  });

  test('livestock detail defaults to individual and accepts valid overrides', () => {
    expect(resolveLivestockDetail()).toBe('individual');
    expect(resolveLivestockDetail('herd')).toBe('herd');
    expect(resolveLivestockDetail('cohort')).toBe('cohort');
    expect(resolveLivestockDetail('individual')).toBe('individual');
    expect(() => resolveLivestockDetail('bogus' as never)).toThrow(RangeError);
  });

  test('resolveRunConfig always resolves the single realism mode', () => {
    const config = resolveRunConfig(catalog);
    expect(config.rulesetId).toBe('realism_v1');
    expect(config.spatial).toEqual({
      cellM: 1,
      zonesEnabled: true,
      gridEnabled: true,
    });
    expect(config.livestock).toEqual({ detail: 'individual' });
  });

  test('resolveRunConfig fails closed on an unknown difficulty', () => {
    expect(() =>
      resolveRunConfig(catalog, { difficulty: 'not-a-difficulty' as never }),
    ).toThrow(RangeError);
  });

  test('resolveRunConfig honours the livestock detail selection', () => {
    expect(
      resolveRunConfig(catalog, { livestockDetail: 'herd' }).livestock,
    ).toEqual({ detail: 'herd' });
    expect(
      resolveRunConfig(catalog, { livestockDetail: 'cohort' }).livestock,
    ).toEqual({ detail: 'cohort' });
  });

  test('createRun honours livestockDetail and pins zones and grid on', async () => {
    const run = await createRun({
      seed: 'single-mode-selection',
      livestockDetail: 'herd',
      spatial: { zonesEnabled: false, gridEnabled: false },
    });
    expect(run.state.runConfig?.livestock?.detail).toBe('herd');
    expect(run.state.runConfig?.spatial).toEqual({
      cellM: 1,
      zonesEnabled: true,
      gridEnabled: true,
    });
  });

  test('createRun threads spatial.cellM into the field gridRef', async () => {
    const run = await createRun({
      seed: 'single-mode-cellm',
      spatial: { cellM: 5 },
    });
    expect(run.state.runConfig?.spatial.cellM).toBe(5);
    const field = run.state.fields[0];
    if (field === undefined) throw new TypeError('missing field');
    expect(field.gridRef?.cellM).toBe(5);
    expect(field.gridRef?.widthCells).toBe(Math.ceil(200 / 5));
    expect(field.gridRef?.heightCells).toBe(Math.ceil(809 / 5));
  });

  test('createRun carries 1 m spatial truth and individual detail into state', async () => {
    const run = await createRun({ seed: 'single-mode-config' });
    expect(run.state.runConfig).toMatchObject({
      rulesetId: 'realism_v1',
      spatial: { cellM: 1, zonesEnabled: true, gridEnabled: true },
      livestock: { detail: 'individual' },
    });
    const field = run.state.fields[0];
    if (field === undefined) throw new TypeError('missing field');
    expect(field.zones?.length).toBeGreaterThan(0);
    expect(field.gridRef?.cellM).toBe(1);
  });

  test('explicit default spatial selection and disabled flags are opening-hash neutral', async () => {
    const base = await createRun({ seed: 'single-mode-neutrality' });
    const explicit = await createRun({
      seed: 'single-mode-neutrality',
      spatial: SPATIAL_DEFAULTS,
    });
    const flagsOff = await createRun({
      seed: 'single-mode-neutrality',
      spatial: { cellM: 1, zonesEnabled: false, gridEnabled: false },
    });
    expect(snapshot(explicit).stateHash).toBe(snapshot(base).stateHash);
    expect(snapshot(flagsOff).stateHash).toBe(snapshot(base).stateHash);
    expect(explicit.state.runConfig?.spatial).toEqual(SPATIAL_DEFAULTS);
    expect(flagsOff.state.runConfig?.spatial).toEqual(SPATIAL_DEFAULTS);
  });

  test('a default run ticks past day 2 with individual detail intact', async () => {
    let run = await createRun({
      seed: 'single-mode-tick',
      validateAlways: true,
    });
    for (let phase = 0; phase < 8; phase += 1) {
      run = endPhase(run);
    }
    expect(run.state.clock.day).toBeGreaterThan(1);
    expect(run.state.runConfig?.livestock?.detail).toBe('individual');
  });
});
