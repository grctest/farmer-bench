/**
 * LOD-delta farmer regression tests.
 *
 * Covers the extra-readiness findings for prompt 09-lod-delta-farmer:
 * bounded/warned/observable LOD coarsening reachable through the public tool
 * surface, priority notice retention, self-describing grid deltas and the
 * read-only delta/preview reads.
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import {
  attachRealismZonesForAcquiredField,
  attachRealismZonesToField,
  buildOpeningStripZonesForField,
} from '../../../src/farmbench/engine/scenario.ts';
import {
  applyGridTickToState,
  createGridWorld,
  decodeFieldDelta,
  encodeFieldDelta,
  GRID_LOD_NOTICE_CODE,
} from '../../../src/farmbench/engine/spatial/grid-tick.ts';
import {
  decideLOD,
  enforceLOD,
  lodBriefingWarning,
} from '../../../src/farmbench/engine/spatial/parallel/lod.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

const catalog = await loadCatalogBundle();

function bigFieldState(base: Awaited<ReturnType<typeof createRun>>['state']) {
  const bigAcres = 633;
  const bigZones = buildOpeningStripZonesForField({
    fieldId: 'F-BIG',
    acres: bigAcres,
    widthM: 1600,
  });
  const bigField = attachRealismZonesToField(
    {
      ...base.fields[0]!,
      id: 'F-BIG',
      acres: bigAcres,
      widthM: 1600,
      lengthM: 1600,
    },
    bigZones,
  );
  return { ...base, fields: [bigField] };
}

// @lat: [[unit-engine#Engine unit tests#§B/B1 alloc: determinism + LOD guard]]
describe('LOD ladder invariants', () => {
  test('enforceLOD mustWarn is true for an over-budget 10m decision', () => {
    const enforced = enforceLOD({
      base1mCells: 100_000,
      layers: 30,
      requestedCellM: 10,
      maxGridMB: 0.001,
    });
    expect(enforced.decision.cellM).toBe(10);
    expect(enforced.decision.degraded).toBe(false);
    expect(enforced.decision.warning).not.toBeNull();
    expect(enforced.mustWarn).toBe(true);
    expect(enforced.briefingWarning).toBe(enforced.decision.warning);
  });

  test('decideLOD never steps past the 1 -> 5 -> 10 ladder', () => {
    const decision = decideLOD({
      base1mCells: 1_000_000_000,
      layers: 29,
      requestedCellM: 1,
      maxGridMB: 256,
    });
    expect(decision.cellM).toBe(10);
    expect(decision.degraded).toBe(true);
    expect(decision.warning).not.toBeNull();
  });
});

describe('LOD warning reach', () => {
  test('lodBriefingWarning is the notice text authority', async () => {
    const run = await createRun({ seed: 'lod-delta-1' });
    const state = bigFieldState(run.state);
    const ticked = applyGridTickToState(state, 'lod-delta-1', state.clock, {
      world: createGridWorld(),
    });
    const notice = ticked.notices.find(
      (candidate) => candidate.code === GRID_LOD_NOTICE_CODE,
    );
    expect(notice).toBeDefined();
    const expected = lodBriefingWarning(
      decideLOD({
        base1mCells: 1600 * 1600,
        layers: 29,
        requestedCellM: 1,
        maxGridMB: 256,
        widthM: 1600,
        heightM: 1600,
      }),
    );
    expect(notice?.message).toBe(expected);
  });

  test('LOD downgrade notice survives the 100-notice cap', async () => {
    const run = await createRun({ seed: 'lod-delta-2' });
    const state = bigFieldState(run.state);
    const ticked = applyGridTickToState(state, 'lod-delta-2', state.clock, {
      world: createGridWorld(),
    });
    expect(ticked.notices.some((n) => n.code === GRID_LOD_NOTICE_CODE)).toBe(
      true,
    );
    const padded = {
      ...ticked,
      notices: [
        ...ticked.notices,
        ...Array.from({ length: 120 }, (_, index) => ({
          id: `ZZ-DUMMY-${String(index).padStart(3, '0')}`,
          code: 'DUMMY',
          message: `dummy ${index}`,
          day: ticked.clock.day,
          yearIndex: ticked.clock.yearIndex,
          phase: ticked.clock.phase,
        })),
      ],
    };
    const observation = buildObservation(padded, {
      catalog,
      seed: 'lod-delta-2',
    });
    expect(observation.notices.length).toBeLessThanOrEqual(100);
    expect(
      observation.notices.some((n) => n.code === GRID_LOD_NOTICE_CODE),
    ).toBe(true);
  });

  test('morning observation exposes grid cellM and LOD downgrade state', async () => {
    const run = await createRun({ seed: 'lod-delta-3' });
    const state = bigFieldState(run.state);
    const ticked = applyGridTickToState(state, 'lod-delta-3', state.clock, {
      world: createGridWorld(),
    });
    const observation = buildObservation(ticked, {
      catalog,
      seed: 'lod-delta-3',
    });
    const field = (observation.fields as readonly Record<string, unknown>[])[0];
    const grid = field?.['grid'] as Record<string, unknown> | undefined;
    expect(grid?.['cellM']).toBe(1);
    expect(grid?.['lodDegraded']).toBe(true);
    expect(String(grid?.['lodWarning'] ?? '')).toContain('LOD guard');
  });
});

describe('public grid sizing surface', () => {
  test('configure_field_grid coarsens the field and warns through observation', async () => {
    const run = await createRun({ seed: 'lod-delta-4' });
    const session = createSession(run);
    const configured = await invokeTool(session, 'configure_field_grid', {
      fieldId: 'F-001',
      maxGridMB: 10,
    });
    expect(configured.code).toBe('OK');
    const decision = (
      configured.data as {
        decision?: { cellM: number; degraded: boolean; warning: string | null };
      }
    ).decision;
    expect(decision?.cellM).toBe(5);
    expect(decision?.degraded).toBe(true);
    expect(decision?.warning).not.toBeNull();

    const phase = await invokeTool(session, 'end_phase', {});
    expect(phase.ok).toBe(true);
    const status = await invokeTool(session, 'get_grid_status', {});
    const row = ((status.data as { grids?: unknown[] }).grids ?? [])[0] as
      | { liveGrid?: { lod?: { degraded: boolean; warning: string | null } } }
      | undefined;
    expect(row?.liveGrid?.lod?.degraded).toBe(true);
    expect(row?.liveGrid?.lod?.warning).not.toBeNull();
    const observation = buildObservation(session.run.state, {
      catalog,
      seed: 'lod-delta-4',
    });
    expect(
      observation.notices.some((n) => n.code === GRID_LOD_NOTICE_CODE),
    ).toBe(true);
  });

  test('get_grid_status publishes an LOD preview before the first tick', async () => {
    const run = await createRun({ seed: 'lod-delta-5' });
    const session = createSession(run);
    const status = await invokeTool(session, 'get_grid_status', {});
    const row = ((status.data as { grids?: unknown[] }).grids ?? [])[0] as
      | { liveGrid?: { lod?: { preview?: boolean; estMB?: number } } }
      | undefined;
    expect(row?.liveGrid?.lod?.preview).toBe(true);
    expect(typeof row?.liveGrid?.lod?.estMB).toBe('number');
  });
});

describe('self-describing deltas and delta read tool', () => {
  test('grid-chunk delta records cellM and rejects a mismatched replay fidelity', async () => {
    const run = await createRun({ seed: 'lod-delta-6' });
    const world = createGridWorld();
    await invokeTool(createSession(run), 'end_phase', {});
    // Use the engine tick directly so the world handle is ours.
    const ticked = applyGridTickToState(
      run.state,
      'lod-delta-6',
      run.state.clock,
      {
        world,
      },
    );
    void ticked;
    const entry = [...world.store.values()][0];
    expect(entry).toBeDefined();
    if (entry === undefined) return;
    const record = encodeFieldDelta(
      'lod-delta-6',
      entry.field.grid.fieldId,
      'moistureMm',
      world,
    );
    expect(record.cellM).toBe(entry.field.grid.cellM);
    expect(record.delta.cellM).toBe(entry.field.grid.cellM);
    expect(record.delta.checksumV2).toBeDefined();
    const base = new Float32Array(entry.field.grid.cells);
    const wrongGrid = {
      ...entry.field.grid,
      cellM: entry.field.grid.cellM === 1 ? (5 as const) : (1 as const),
    };
    expect(() => decodeFieldDelta(base, wrongGrid, record)).toThrow(/cellM/);
  });

  test('get_grid_delta returns the live delta checksums and chunk geometry', async () => {
    const run = await createRun({ seed: 'lod-delta-7' });
    const session = createSession(run);
    const phase = await invokeTool(session, 'end_phase', {});
    expect(phase.ok).toBe(true);
    const delta = await invokeTool(session, 'get_grid_delta', {
      fieldId: 'F-001',
      layer: 'moistureMm',
    });
    expect(delta.code).toBe('OK');
    const rows =
      (delta.data as { fields?: Record<string, unknown>[] }).fields ?? [];
    expect(rows.length).toBe(1);
    expect(typeof rows[0]?.['deltaChecksum']).toBe('string');
    expect(typeof rows[0]?.['deltaChecksumV2']).toBe('string');
    expect(Array.isArray(rows[0]?.['gridChunks'])).toBe(true);
    expect(rows[0]?.['cellM']).toBe(1);
  });
});

describe('acquired fields join the grid tick', () => {
  test('attachRealismZonesForAcquiredField materializes zones and gridRef', async () => {
    const run = await createRun({ seed: 'lod-delta-8' });
    const base = run.state.fields[0]!;
    const acquired = attachRealismZonesForAcquiredField({
      ...base,
      id: 'F-ACQ',
      parcelId: 'P-ACQ',
      acres: 80,
      widthM: 569,
      lengthM: 569,
      zones: undefined,
      gridRef: undefined,
    });
    expect(acquired.zones?.length).toBeGreaterThan(0);
    expect(acquired.gridRef?.cellM).toBe(1);
    expect(acquired.zoneSoils).toBeDefined();
  });

  test('a field acquired through buy_land carries zones and enters the grid tick', async () => {
    const run = await createRun({ seed: 'lod-delta-9' });
    const session = createSession(run);
    const bought = await invokeTool(session, 'buy_land', {
      parcelId: 'crp_ready_strip_35',
    });
    expect(bought.code).toBe('OK');
    const acquired = session.run.state.fields.find(
      (field) => field.id === 'F-002',
    );
    expect(acquired?.zones?.length).toBeGreaterThan(0);
    expect(acquired?.gridRef?.cellM).toBe(1);
    await invokeTool(session, 'end_phase', {});
    const status = await invokeTool(session, 'get_grid_status', {
      fieldId: 'F-002',
    });
    const row = ((status.data as { grids?: unknown[] }).grids ?? [])[0] as
      | { liveGrid?: { cellM?: number } }
      | undefined;
    expect(row?.liveGrid?.cellM).toBe(1);
  });
});

describe('reference-year LOD evidence', () => {
  test('gridEvidenceSummary records lodDegraded and lodWarning per field', async () => {
    const run = await createRun({ seed: 'lod-delta-10' });
    const { gridEvidenceSummary } = await import(
      '../../../scripts/reference-year-common.ts'
    );
    const state = {
      ...run.state,
      notices: [
        {
          id: 'NOTICE-GRID-LOD-F-001',
          code: 'GRID_LOD_DOWNGRADE',
          message: 'LOD guard: downgraded',
          day: 0,
          yearIndex: 0,
          phase: 'morning' as const,
        },
      ],
      gridQuality: {
        fields: {
          'F-001': {
            qDay: 0.9,
            qDayByZone: { 'Z-01': 0.9 },
            yearIndex: 0,
            day: 0,
            checksum: 'deadbeef',
          },
        },
      },
    };
    const summary = gridEvidenceSummary(state);
    const row = summary?.fields['F-001'];
    expect(row?.cellM).toBe(1);
    expect(row?.lodDegraded).toBe(true);
    expect(row?.lodWarning).toBe('LOD guard: downgraded');
  });
});
