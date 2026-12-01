/** Task 04 — realism materialization: failing-first contract tests.
 *
 * A declared ruleset must be simulated truth: realism_v1 runs carry zones and
 * grid truth, grid rasters are scoped to their run (never shared across runs
 * by seed alone), snapshots restore exactly, and weather has one explicit
 * policy with no silent mild-default fallbacks.
 */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { createRun, endPhase } from '../../../src/farmbench/engine/facade.ts';
import { thermalBandsForDay } from '../../../src/farmbench/engine/livestock-ration.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  gridEntryFor,
  lastGridTickStats,
  resetGridTickStore,
  restoreFieldGrid,
  snapshotFieldGrid,
} from '../../../src/farmbench/engine/spatial/grid-tick.ts';
import {
  dailyWeather,
  weatherForRunDay,
} from '../../../src/farmbench/engine/weather.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

/** A realism_v1 run carries zones, grid refs, and an allocating grid tick. */
// @lat: [[unit-engine#Engine unit tests#realism config materializes spatial truth]]
describe('realism config materializes spatial truth', () => {
  test('single mode always attaches zones and gridRef', async () => {
    resetGridTickStore();
    const run = await createRun({
      seed: 'realism-material',
      spatial: { cellM: 1 },
    });
    expect(run.state.runConfig?.rulesetId).toBe('realism_v1');
    const field = run.state.fields[0];
    if (field === undefined) throw new TypeError('missing field');
    expect(field.zones).toBeDefined();
    expect(field.zones?.length).toBeGreaterThan(0);
    expect(field.gridRef).toBeDefined();
    expect(field.gridRef?.cellM).toBe(1);
    const plain = await createRun({ seed: 'realism-material-plain' });
    const plainField = plain.state.fields[0];
    if (plainField === undefined) throw new TypeError('missing field');
    expect(plainField.zones?.length).toBeGreaterThan(0);
    expect(plainField.gridRef?.cellM).toBe(1);
    const session = createSession(run);
    await invokeTool(session, 'end_phase');
    const entry = gridEntryFor(run.seed, field.id, session.gridWorld);
    expect(entry).toBeDefined();
    expect(entry?.field.grid.cells).toBeGreaterThan(0);
    expect(lastGridTickStats().length).toBeGreaterThan(0);
  }, 120_000);
});

/** Grid rasters belong to their run, not to the process. */
// @lat: [[unit-engine#Engine unit tests#grid truth is run-scoped]]
describe('grid truth is run-scoped', () => {
  test('same seed in two sessions allocates independent rasters', async () => {
    resetGridTickStore();
    const base = await createRun({ seed: 'grid-isolation' });
    const state = buildStartingState(base.catalog);
    const first = createSession({ ...base, state });
    const second = createSession({
      ...base,
      state: buildStartingState(base.catalog),
    });
    const fieldId = first.run.state.fields[0]?.id;
    if (fieldId === undefined) throw new TypeError('missing field');
    await invokeTool(first, 'end_phase');
    expect(gridEntryFor(base.seed, fieldId, first.gridWorld)).toBeDefined();
    expect(gridEntryFor(base.seed, fieldId, second.gridWorld)).toBeUndefined();
  }, 120_000);

  test('snapshot and restore round-trip grid checksums exactly', async () => {
    resetGridTickStore();
    const base = await createRun({ seed: 'grid-restore' });
    const state = buildStartingState(base.catalog);
    const live = createSession({ ...base, state });
    const fieldId = live.run.state.fields[0]?.id;
    if (fieldId === undefined) throw new TypeError('missing field');
    // Advance via endPhase directly: dispatcher end_phase opens reflection
    // windows (session-level, not farm state), which would freeze one side
    // and confound the raster comparison.
    for (let i = 0; i < 4; i += 1) {
      live.run = endPhase(live.run, live.systems, live.expectedSystems);
    }
    const snap = snapshotFieldGrid(base.seed, fieldId, live.gridWorld);
    // Same farm state, fresh world: the snapshot must carry everything the
    // continuation needs, so both evolutions stay bit-identical.
    const restored = createSession({
      ...base,
      state: structuredClone(live.run.state),
    });
    restoreFieldGrid(snap, base.seed, restored.gridWorld);
    // Compare freshly computed hashes: entry.checksum is intentionally the
    // last Night-close value and goes stale on uncropped M/A/E ticks.
    const leftHash = snapshotFieldGrid(
      base.seed,
      fieldId,
      live.gridWorld,
    ).checksum;
    const rightHash = snapshotFieldGrid(
      base.seed,
      fieldId,
      restored.gridWorld,
    ).checksum;
    expect(leftHash).toBe(rightHash);
    for (let i = 0; i < 2; i += 1) {
      live.run = endPhase(live.run, live.systems, live.expectedSystems);
      restored.run = endPhase(
        restored.run,
        restored.systems,
        restored.expectedSystems,
      );
    }
    expect(
      snapshotFieldGrid(base.seed, fieldId, restored.gridWorld).checksum,
    ).toBe(snapshotFieldGrid(base.seed, fieldId, live.gridWorld).checksum);
  }, 180_000);
});

/** Weather has one explicit policy: no silent mild-default fallbacks. */
// @lat: [[unit-engine#Engine unit tests#weather failures are loud, not mild]]
describe('weather failures are loud, not mild', () => {
  test('thermal bands propagate caller weather errors', () => {
    expect(() =>
      thermalBandsForDay(() => {
        throw new RangeError('no seed in unit test');
      }),
    ).toThrow(RangeError);
  });

  test('year-zero regime weather equals the raw daily path', () => {
    const seed = 'regime-neutral';
    for (const day of [1, 100, 200, 365]) {
      const raw = dailyWeather(seed, day);
      const regime = weatherForRunDay({
        seed,
        climate: undefined,
        yearIndex: 0,
        day,
      });
      const { relativeHumidityPct: rawHumidity, ...rawRest } = raw;
      const { relativeHumidityPct: regimeHumidity, ...regimeRest } = regime;
      expect(regimeRest).toEqual(rawRest);
      expect(
        Math.round(Math.abs(regimeHumidity - rawHumidity) * 100) / 100,
      ).toBeLessThanOrEqual(0.1);
    }
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(buildStartingState).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(createSession).not.toBeAny();
expectTypeOf(dailyWeather).not.toBeAny();
expectTypeOf(endPhase).not.toBeAny();
expectTypeOf(gridEntryFor).not.toBeAny();
expectTypeOf(invokeTool).not.toBeAny();
expectTypeOf(lastGridTickStats).not.toBeAny();
expectTypeOf(resetGridTickStore).not.toBeAny();
expectTypeOf(restoreFieldGrid).not.toBeAny();
expectTypeOf(snapshotFieldGrid).not.toBeAny();
expectTypeOf(thermalBandsForDay).not.toBeAny();
expectTypeOf(weatherForRunDay).not.toBeAny();
