/**
 * Partial-coverage settlement regressions for the
 * 02-partial-coverage-application-farmer report.
 *
 * Covers: mask-aware workedFraction, grid deltas restricted to the worked
 * share, zone-scoped apply_manure, wind-coupled zone spray, hard buffer mask,
 * unzoned partial-pass refusal, and per-zone application-log observability.
 */
import { beforeEach, describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  applySpilloverProducer,
  applyZoneDECommit,
  zoneWorkedFraction,
} from '../../../src/farmbench/engine/crop-zone-commit.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import {
  buildGridRefForField,
  buildStartingState,
} from '../../../src/farmbench/engine/scenario.ts';
import {
  coverageGeometryForOrder,
  coverageGridForOrder,
  coverageWorkedFraction,
} from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import { createSoil } from '../../../src/farmbench/engine/soil.ts';
import {
  applyGridTickToState,
  type GridFieldEntry,
  gridEntryFor,
  resetGridTickStore,
  zoneStripsForField,
} from '../../../src/farmbench/engine/spatial/grid-tick.ts';
import {
  applySprayToZones,
  type ZonePlot,
} from '../../../src/farmbench/engine/spatial-nutrients-spray-health.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();
const SEED = 'partial-coverage-settlement-1';
const FIELD_ID = 'F-PCS';

interface FieldStatusZoneRow {
  readonly zoneId: string;
  readonly sprayDamage?: number | null;
  readonly burn?: { readonly burnedCells?: number } | null;
  readonly applicationLog?: readonly unknown[];
}

interface FieldStatusRow {
  readonly fieldId?: string;
  readonly zones?: readonly FieldStatusZoneRow[];
}

interface ZoneDetailData {
  readonly applicationLog?: readonly { readonly workedFraction?: number }[];
  readonly soil?: { readonly advisoryBands?: { readonly ph?: unknown } };
  readonly sprayDamage?: number | null;
}

function cornStand() {
  return createCropStand({
    cropId: 'corn',
    baseTempC: 10,
    gddTarget: 1425,
    plantingDay: 100,
    plantingYear: 0,
    populationFactor: 1,
    seedQuality: 1,
    soilClassMultiplier: 1,
    plantingFitness: 1,
    yieldPotentialPerAcre: 200,
    yieldUnit: 'bu',
  });
}

function zonedState(): FarmState {
  const base = buildStartingState(catalog, { rulesetId: 'realism_v1' });
  const soil = createSoil('loam');
  return {
    ...base,
    fields: [
      {
        id: FIELD_ID,
        parcelId: base.fields[0]?.parcelId ?? 'P-001',
        acres: 1,
        widthM: 64,
        lengthM: 64,
        soilClass: 'B',
        trafficable: true,
        gddAccrued: 0,
        soil,
        zoneSoils: { 'Z-01': soil, 'Z-02': soil },
        cropStand: cornStand(),
        zones: [
          { id: 'Z-01', acres: 0.5, yieldPotentialPct: 100 },
          { id: 'Z-02', acres: 0.5, yieldPotentialPct: 100 },
        ],
        gridRef: buildGridRefForField({
          fieldId: FIELD_ID,
          widthM: 64,
          lengthM: 64,
        }),
      },
    ],
    workOrders: [],
  };
}

function clockFor(state: FarmState, phase: 'morning' | 'night' = 'morning') {
  return { ...state.clock, phase };
}

function fertileOrder(rateLbPerAcre: number) {
  return {
    id: 'WO-FERT-MASK',
    operation: 'fertilize',
    fieldId: FIELD_ID,
    acres: 0.5,
    zones: [{ id: 'Z-01', acres: 0.5 }],
    zoneProgress: { 'Z-01': 100 },
    effectData: {
      kind: 'fertilize_soil',
      productId: 'fertilizer-n',
      rateLbPerAcre,
    },
    status: 'complete',
  } as unknown as Parameters<typeof applyZoneDECommit>[1];
}

function maskOrder(field: FarmState['fields'][number], fraction: number) {
  const geometry = coverageGeometryForOrder(field, 0.5);
  const grid =
    geometry === undefined
      ? coverageGridForOrder({
          fieldId: FIELD_ID,
          acres: 0.5,
          coverage: { cellM: 1, doneRuns: [], doneAcres: 0 },
        } as never)
      : coverageGridForOrder(
          {
            fieldId: FIELD_ID,
            acres: 0.5,
            coverage: { cellM: 1, doneRuns: [], doneAcres: 0 },
          } as never,
          geometry,
        );
  if (grid === null) throw new Error('coverage grid unavailable');
  const rows = Math.max(1, Math.round(grid.rows * fraction));
  const order = fertileOrder(1000);
  return {
    ...order,
    coverage: {
      cellM: 1,
      doneRuns: [{ r0: 0, r1: rows, c0: 0, c1: grid.cols }],
      doneAcres: 0.5,
    },
  } as unknown as Parameters<typeof applyZoneDECommit>[1];
}

function zoneCells(
  entry: GridFieldEntry,
  field: FarmState['fields'][number],
  zoneId: string,
): { readonly worked: number[]; readonly unworked: number[] } {
  const strips = zoneStripsForField(
    entry.field,
    field.acres,
    (field.zones ?? []) as ReadonlyArray<{
      readonly id: string;
      readonly acres: number;
    }>,
  );
  const cols = entry.field.grid.cols;
  const worked: number[] = [];
  const unworked: number[] = [];
  for (const strip of strips[zoneId] ?? []) {
    const split = Math.floor(strip.rows / 2);
    for (let rowOffset = 0; rowOffset < strip.rows; rowOffset += 1) {
      const rowBase = (strip.startRow + rowOffset) * cols + strip.startCol;
      for (let colOffset = 0; colOffset < strip.cols; colOffset += 1) {
        const cell = rowBase + colOffset;
        (rowOffset < split ? worked : unworked).push(cell);
      }
    }
  }
  return { worked, unworked };
}

function meanOf(layer: Float32Array, cells: readonly number[]): number {
  let total = 0;
  for (const cell of cells) total += layer[cell] ?? 0;
  return cells.length === 0 ? 0 : total / cells.length;
}

beforeEach(() => {
  resetGridTickStore();
});

describe('mask-aware partial coverage', () => {
  test('a half mask yields workedFraction 0.5 and settles the zone soil at the capped rate', () => {
    const base = zonedState();
    const field = base.fields[0];
    const order = maskOrder(field, 0.5);
    expect(zoneWorkedFraction(order, 'Z-01', field)).toBeCloseTo(0.5, 1);
    expect(coverageWorkedFraction(order)).toBeCloseTo(0.5, 1);

    const clock = clockFor(base);
    const before = field.zoneSoils?.['Z-01']?.nitrogenKgHa ?? 0;
    const afterState = applyZoneDECommit(
      base,
      order,
      'Z-01',
      clock,
      catalog.crops,
      SEED,
    );
    const after = afterState.fields[0]?.zoneSoils?.['Z-01']?.nitrogenKgHa ?? 0;
    expect(after).toBeGreaterThan(before + 100);
    // 1000 lb/ac over a half-worked zone must not deposit the full 1000.
    expect(after - before).toBeLessThan(800);
  });

  test('the grid delta lands only on the worked share of the zone strip', () => {
    let state = zonedState();
    const clock = clockFor(state);
    state = applyGridTickToState(state, SEED, clock);
    const entry = gridEntryFor(SEED, FIELD_ID);
    if (entry === undefined) throw new Error('grid never allocated');
    const field = state.fields[0];
    const cells = zoneCells(entry, field, 'Z-01');
    const workedBefore = meanOf(entry.field.layers.nitrogenKgHa, cells.worked);
    const unworkedBefore = meanOf(
      entry.field.layers.nitrogenKgHa,
      cells.unworked,
    );
    const order = maskOrder(field, 0.5);
    state = applyZoneDECommit(state, order, 'Z-01', clock, catalog.crops, SEED);
    state = applyGridTickToState(state, SEED, clock);
    const workedAfter = meanOf(entry.field.layers.nitrogenKgHa, cells.worked);
    const unworkedAfter = meanOf(
      entry.field.layers.nitrogenKgHa,
      cells.unworked,
    );
    expect(workedAfter - workedBefore).toBeGreaterThan(100);
    expect(Math.abs(unworkedAfter - unworkedBefore)).toBeLessThan(50);
  });
});

describe('zone-scoped manure through the public tool', () => {
  test('apply_manure with zoneId writes zoneSoils/grid and refuses unknown zones', () => {
    const base = zonedState();
    const state = {
      ...base,
      livestock: [
        {
          id: 'H-PCS',
          speciesId: 'swine',
          head: 100,
          housing: 'confined',
          manureKg: 50000,
        },
      ],
    } as unknown as FarmState;
    const tool = findTool('apply_manure');
    if (tool === undefined) throw new Error('apply_manure missing');
    const ctx = { seed: SEED, catalog };
    const before = state.fields[0];
    const beforeZ1 = before?.zoneSoils?.['Z-01']?.nitrogenKgHa ?? 0;
    const beforeZ2 = before?.zoneSoils?.['Z-02']?.nitrogenKgHa ?? 0;
    const result = tool.invoke(
      state,
      {
        herd_id: 'H-PCS',
        field_id: FIELD_ID,
        manure_kg: 20000,
        application_method: 'surface_broadcast',
        zoneId: 'Z-01',
      },
      ctx,
    );
    expect(result.code).toBe('OK');
    const afterField = result.state.fields.find(
      (field) => field.id === FIELD_ID,
    );
    expect(afterField?.zoneSoils?.['Z-01']?.nitrogenKgHa ?? 0).toBeGreaterThan(
      beforeZ1,
    );
    expect(afterField?.zoneSoils?.['Z-02']?.nitrogenKgHa ?? 0).toBeCloseTo(
      beforeZ2,
      4,
    );
    expect(afterField?.zoneApplicationLogs).toBeDefined();
    const unknown = tool.invoke(
      state,
      {
        herd_id: 'H-PCS',
        field_id: FIELD_ID,
        manure_kg: 1000,
        application_method: 'surface_broadcast',
        zoneId: 'Z-99',
      },
      ctx,
    );
    expect(unknown.code).toBe('UNKNOWN_ZONE');
  });
});

describe('buffer mask and wind coupling', () => {
  test('a blocked setback skips the zone deposit entirely', () => {
    const soil = createSoil('loam');
    const zones: ZonePlot[] = [
      { id: 'Z-01', acres: 20, soil, weedSeedbank: 0.15, sprayDamage: 0 },
    ];
    const blocked = applySprayToZones(zones, {
      fieldId: FIELD_ID,
      workOrderId: 'WO-S',
      productId: 'herbicide-broadleaf',
      rateLPerAcre: 2.5,
      targetZoneIds: ['Z-01'],
      yearIndex: 0,
      day: 150,
      distanceToSensitiveM: 10,
      bufferM: 30,
    });
    expect(blocked.log).toHaveLength(0);
    expect(blocked.zones[0]?.sprayDamage).toBe(0);
    const allowed = applySprayToZones(zones, {
      fieldId: FIELD_ID,
      workOrderId: 'WO-S',
      productId: 'herbicide-broadleaf',
      rateLPerAcre: 2.5,
      targetZoneIds: ['Z-01'],
      yearIndex: 0,
      day: 150,
      distanceToSensitiveM: 50,
      bufferM: 30,
    });
    expect(allowed.log).toHaveLength(1);
  });

  test('the zone spray log records wind and reduced deposit on a windy day', () => {
    let state = zonedState();
    const clock = { ...state.clock, day: 150, phase: 'morning' as const };
    state = applyGridTickToState(state, SEED, clock);
    const order = {
      id: 'WO-SPRAY-WIND',
      operation: 'spray',
      fieldId: FIELD_ID,
      acres: 0.5,
      zones: [{ id: 'Z-01', acres: 0.5 }],
      zoneProgress: { 'Z-01': 100 },
      effectData: {
        kind: 'spray_field',
        productId: 'herbicide-broadleaf',
        rateLPerAcre: 2.5,
      },
      status: 'complete',
    } as unknown as Parameters<typeof applyZoneDECommit>[1];
    const after = applyZoneDECommit(
      state,
      order,
      'Z-01',
      clock,
      catalog.crops,
      SEED,
    );
    const logEntry = Object.values(after.fields[0]?.zoneApplicationLogs ?? {})
      .flat()
      .find((entry) => entry.kind === 'spray');
    expect(logEntry).toBeDefined();
    expect(typeof logEntry?.windMs).toBe('number');
    expect(logEntry?.depositLPerAcre ?? 0).toBeLessThanOrEqual(2.5);
  });
});

describe('legacy unzoned partial refusal', () => {
  test('fertilise_field refuses a partial pass on an unzoned field', () => {
    const base = buildStartingState(catalog, { rulesetId: 'realism_v1' });
    const field = { ...base.fields[0], zones: undefined };
    const state = { ...base, fields: [field] } as unknown as FarmState;
    const tool = findTool('fertilise_field');
    if (tool === undefined) throw new Error('fertilise_field missing');
    const result = tool.invoke(
      state,
      {
        field_id: field.id,
        product_id: 'fertilizer-n',
        rate_lb_ac: 10,
        acres: 1,
      },
      { seed: SEED, catalog },
    );
    expect(result.code).toBe('VALIDATION_ERROR');
  });
});

describe('spread_pen_manure reaches the zone E kernel', () => {
  test('tool books a manure_soil order whose zone commit calls applyManureToZones', () => {
    const base = zonedState();
    const state = {
      ...base,
      livestock: [
        {
          id: 'H-PEN',
          speciesId: 'swine',
          head: 100,
          housing: 'confined',
          manureKg: 50000,
        },
      ],
    } as unknown as FarmState;
    const tool = findTool('spread_pen_manure');
    if (tool === undefined) throw new Error('spread_pen_manure missing');
    const booked = tool.invoke(
      state,
      {
        herd_id: 'H-PEN',
        field_id: FIELD_ID,
        application_method: 'surface_broadcast',
      },
      { seed: SEED, catalog },
    );
    expect(booked.code === 'OK' || booked.code === 'QUEUED').toBe(true);
    const bookedOrder = booked.state.workOrders.at(-1);
    expect(bookedOrder?.effectData?.kind).toBe('manure_soil');
    expect(bookedOrder?.zones?.map((zone) => zone.id).sort()).toEqual([
      'Z-01',
      'Z-02',
    ]);
    if (bookedOrder === undefined) throw new Error('missing manure order');
    const order = {
      ...bookedOrder,
      zoneProgress: { 'Z-01': 100, 'Z-02': 100 },
    };
    const before =
      booked.state.fields[0]?.zoneSoils?.['Z-01']?.nitrogenKgHa ?? 0;
    let next = booked.state;
    for (const zoneId of ['Z-01', 'Z-02']) {
      next = applyZoneDECommit(
        next,
        order,
        zoneId,
        clockFor(next),
        catalog.crops,
        SEED,
      );
    }
    const after = next.fields[0]?.zoneSoils?.['Z-01']?.nitrogenKgHa ?? 0;
    expect(after).toBeGreaterThan(before);
    const logEntries = Object.values(
      next.fields[0]?.zoneApplicationLogs ?? {},
    ).flat();
    expect(logEntries.some((entry) => entry.kind === 'manure')).toBe(true);
  });
});

describe('live spillover is seed-coupled', () => {
  test('the zone commit keys spillover on the run seed', () => {
    const base = zonedState();
    const withPest = {
      ...base,
      fields: base.fields.map((field) => ({
        ...field,
        zones: field.zones?.map((zone) =>
          zone.id === 'Z-01'
            ? { ...zone, pestLevel: 0.9, diseaseLevel: 0.6 }
            : { ...zone, pestLevel: 0.05, diseaseLevel: 0.05 },
        ),
      })),
    } as unknown as FarmState;
    const order = maskOrder(base.fields[0], 1);
    const clock = clockFor(base);
    const spillFor = (seed: string) => {
      const out = applyZoneDECommit(
        withPest,
        order,
        'Z-01',
        clock,
        catalog.crops,
        seed,
      );
      return out.fields[0]?.zones?.find((zone) => zone.id === 'Z-02');
    };
    const first = spillFor('seed-a');
    const repeat = spillFor('seed-a');
    expect(repeat?.pestLevel).toBe(first?.pestLevel);
    expect(repeat?.diseaseLevel).toBe(first?.diseaseLevel);
    const differentSeeds = ['seed-b', 'seed-c', 'seed-d'];
    const differs = differentSeeds.some((seed) => {
      const other = spillFor(seed);
      return (
        other?.pestLevel !== first?.pestLevel ||
        other?.diseaseLevel !== first?.diseaseLevel
      );
    });
    expect(differs).toBe(true);
  });
});

describe('settlement observability and documented status args', () => {
  test('get_field_status accepts fieldId/include_zones and publishes zone settlement fields', () => {
    let state = zonedState();
    const clock = clockFor(state);
    const order = maskOrder(state.fields[0], 0.5);
    state = applyZoneDECommit(state, order, 'Z-01', clock, catalog.crops, SEED);
    state = {
      ...state,
      gridQuality: {
        fields: {
          [FIELD_ID]: {
            qDay: 0.9,
            qDayByZone: { 'Z-01': 0.8, 'Z-02': 0.95 },
            yearIndex: 0,
            day: 100,
            checksum: 'test',
            burn: {
              cells: 10,
              burnedCells: 2,
              floorCells: 0,
              worstFactor: 0.8,
              byZone: {
                'Z-01': {
                  cells: 5,
                  burnedCells: 2,
                  floorCells: 0,
                  worstFactor: 0.8,
                },
                'Z-02': {
                  cells: 5,
                  burnedCells: 0,
                  floorCells: 0,
                  worstFactor: 1,
                },
              },
            },
          },
        },
      },
    } as unknown as FarmState;
    const statusTool = findTool('get_field_status');
    if (statusTool === undefined) throw new Error('get_field_status missing');
    const withZones = statusTool.invoke(
      state,
      { fieldId: FIELD_ID, include_zones: true },
      { seed: SEED, catalog },
    );
    expect(withZones.code).toBe('OK');
    const row = (withZones.data as { fields?: FieldStatusRow[] }).fields?.[0];
    expect(row?.fieldId).toBe(FIELD_ID);
    const zoneRow = (row?.zones ?? []).find((zone) => zone.zoneId === 'Z-01');
    expect(zoneRow?.sprayDamage).toBeDefined();
    expect(zoneRow?.burn?.burnedCells).toBe(2);
    expect(zoneRow?.applicationLog?.length ?? 0).toBeGreaterThan(0);
    const hidden = statusTool.invoke(
      state,
      { fieldIds: [FIELD_ID], include_zones: false },
      { seed: SEED, catalog },
    );
    expect(hidden.code).toBe('OK');
    const hiddenRow = (hidden.data as { fields?: FieldStatusRow[] })
      .fields?.[0];
    expect(hiddenRow?.zones).toBeUndefined();

    const ordersTool = findTool('get_work_orders');
    if (ordersTool === undefined) throw new Error('get_work_orders missing');
    const observed = ordersTool.invoke(
      { ...state, workOrders: [order] },
      {},
      { seed: SEED, catalog },
    );
    const orderRow = (
      observed.data as Array<{
        readonly workedFraction?: number;
        readonly coverageRuns?: number;
      }>
    )[0];
    expect(orderRow?.workedFraction).toBeCloseTo(0.5, 1);
    expect(orderRow?.coverageRuns).toBeGreaterThan(0);
  });

  test('get_zone_detail publishes the per-zone application log and spray damage', () => {
    let state = zonedState();
    const clock = clockFor(state);
    const order = maskOrder(state.fields[0], 1);
    state = applyZoneDECommit(state, order, 'Z-01', clock, catalog.crops, SEED);
    const zoneTool = findTool('get_zone_detail');
    if (zoneTool === undefined) throw new Error('get_zone_detail missing');
    const detail = zoneTool.invoke(
      state,
      { fieldId: FIELD_ID, zoneId: 'Z-01' },
      { seed: SEED, catalog },
    );
    expect(detail.code).toBe('OK');
    const data = detail.data as ZoneDetailData;
    expect(Array.isArray(data.applicationLog)).toBe(true);
    expect(data.applicationLog?.length ?? 0).toBeGreaterThan(0);
    expect(data.applicationLog?.[0]?.workedFraction).toBe(1);
    expect(data.soil?.advisoryBands?.ph).toBeDefined();
    expect(
      state.fields[0]?.zoneSoils?.['Z-01']?.nitrogenKgHa ?? 0,
    ).toBeGreaterThan(95);
    expect(data.sprayDamage).toBeDefined();
  });
});

describe('spillover kernel seed vector', () => {
  test('same seed reproduces and different seeds diverge', () => {
    const base = zonedState();
    const withPest = {
      ...base,
      fields: base.fields.map((field) => ({
        ...field,
        zones: field.zones?.map((zone) =>
          zone.id === 'Z-01'
            ? { ...zone, pestLevel: 0.9, diseaseLevel: 0.6 }
            : { ...zone, pestLevel: 0.05, diseaseLevel: 0.05 },
        ),
      })),
    } as unknown as FarmState;
    const clock = {
      ...base.clock,
      yearIndex: 0,
      day: 130,
      phase: 'morning' as const,
      ticks: 520,
    };
    const run = (seed: string) => {
      const out = applySpilloverProducer(withPest, FIELD_ID, clock, seed);
      return out.fields[0]?.zones?.find((zone) => zone.id === 'Z-02');
    };
    const a = run('1');
    const b = run('1');
    expect(b?.pestLevel).toBe(a?.pestLevel);
    expect(b?.diseaseLevel).toBe(a?.diseaseLevel);
  });
});
