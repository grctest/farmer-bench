import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { TurnContext } from '../src/api/types.ts';
import {
  GridTelemetryBoard,
  gridFieldRows,
  layerGroups,
  layerLabel,
  layerUnit,
  worldIdentityRows,
  zoneQualityLookup,
} from '../src/components/game/grid-telemetry.tsx';

// @lat: [[unit-dashboard-web#Web dashboard tests#grid-telemetry]]
function context(overrides: Record<string, unknown> = {}): TurnContext {
  return {
    spatial: {
      worldScope: 'world-7',
      cacheVersion: 4,
      cacheEntries: 3,
      cacheBumps: 2,
      lastBumpReason: 'zone-commits:2',
      fields: [
        {
          fieldId: 'F-001',
          cellM: 5,
          cells: 1200,
          chunks: 20,
          lodDegraded: true,
          lodWarning: 'LOD guard: cellM 1m -> 5m',
          lodPhase: 'night',
          qDay: 0.66,
          qDayByZone: { 'Z-1': 0.82, 'Z-2': 0.41 },
          checksum: 'abcdef0123456789',
          lastNightClosed: { yearIndex: 0, day: 9 },
        },
        {
          fieldId: 'F-002',
          requestedCellM: 1,
          widthCells: 100,
          heightCells: 200,
          chunkCells: 32,
        },
      ],
    },
    ...overrides,
  } as unknown as TurnContext;
}

describe('grid telemetry', () => {
  test('projects world identity without inventing a world id', () => {
    const withSession = {
      ...context(),
      session: { runRef: 'run-1' },
    } as TurnContext;
    expect(worldIdentityRows(withSession)).toEqual([
      {
        label: 'Grid world id',
        value: 'Not published - GridWorld carries no id',
      },
      { label: 'Run ref', value: 'run-1' },
      { label: 'Roll-up cache scope', value: 'world-7' },
      { label: 'Roll-up cache', value: 'v4' },
      { label: 'Cache entries', value: '3' },
      { label: 'Cache bumps', value: '2' },
      { label: 'Last invalidation', value: 'zone-commits:2' },
    ]);
    expect(worldIdentityRows({} as TurnContext)).toEqual([]);
  });

  test('maps settled zone quality by field and zone, heaviest first', () => {
    const rows = gridFieldRows(context());
    expect(rows.map((row) => row.fieldId)).toEqual(['F-001', 'F-002']);
    expect(rows[0]?.zones.map((zone) => zone.id)).toEqual(['Z-1', 'Z-2']);
    expect(rows[1]?.lodDegraded).toBe(false);
    const lookup = zoneQualityLookup(context());
    expect(lookup.get('F-001:Z-1')).toBe(0.82);
    expect(lookup.get('F-001:Z-2')).toBe(0.41);
    expect(lookup.get('F-002:Z-1')).toBeUndefined();
  });

  test('renders the LOD badge and per-zone gauge from published values', () => {
    const html = renderToStaticMarkup(
      createElement(GridTelemetryBoard, {
        context: context(),
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    expect(html).toContain('Grid telemetry');
    expect(html).toContain('Copy checksum for F-001');
    expect(html).toContain('Field quality · acreage-weighted');
    expect(html).toContain('field quality quality 66%');
    expect(html).toContain('world-7');
    expect(html).toContain('Degraded');
    expect(html).toContain('LOD guard: cellM 1m -&gt; 5m');
    expect(html).toContain('Z-1 quality 82%');
    expect(html).toContain('82%');
    expect(html).toContain('not settled');
    expect(html).toContain('1 m req.');
    expect(html).toContain('100 × 200 cells');
    expect(html).toContain('no raster allocated yet');
    expect(html).toContain('get_grid_status');
  });

  test('renders the day close, zone strips and layer inventory from the projection', () => {
    const enriched = {
      spatial: {
        worldScope: 'world-7',
        liveChecksum: 'deadbeef',
        layers: [
          { name: 'nitrogenKgHa', channel: false },
          { name: 'moistureMm', channel: false },
          { name: 'qWater', channel: true },
        ],
        qualityChannels: [{ id: 'water', layer: 'qWater', weight: 0.25 }],
        estimateLayers: 29,
        namedLayers: 24,
        fields: [
          {
            fieldId: 'F-001',
            cellM: 5,
            cells: 100,
            heightCells: 10,
            qDay: 0.66,
            qualitySource: 'settled',
            lastNightClosed: { yearIndex: 0, day: 9 },
            lastTickPhase: 'night',
            dirtyBefore: 4,
            closedChunks: 4,
            checksum: 'abcdef0123456789',
            nutrientQByZone: { 'Z-1': 0.72 },
            estimateMB: 0.011,
            layerMeans: { nitrogenKgHa: 38.2, moistureMm: 21.5 },
            strips: [
              {
                zoneId: 'Z-1',
                acres: 6,
                sharePct: 60,
                rows: 6,
                cells: 60,
                strips: [{ startRow: 0, startCol: 0, rows: 6, cols: 10 }],
                neutral: false,
              },
              {
                zoneId: 'Z-2',
                acres: 0,
                sharePct: 0,
                rows: 0,
                cells: 0,
                strips: [],
                neutral: true,
              },
            ],
            headlandRows: 2,
            headlandCells: 20,
            fieldCells: 100,
            stripsReconcile: true,
          },
        ],
      },
    } as unknown as TurnContext;
    const html = renderToStaticMarkup(
      createElement(GridTelemetryBoard, {
        context: enriched,
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    expect(html).toContain('Day close');
    expect(html).toContain('closed year 1, day 9');
    expect(html).toContain('quality fair 0.66');
    expect(html).toContain('settled from the live day close');
    expect(html).toContain('4 chunk(s) closed');
    expect(html).toContain('Channel means: no close receipt yet');
    expect(html).toContain('water 25%');
    expect(html).toContain(
      'Zero-GDD fallback: not reported until a Night close',
    );
    expect(html).toContain('Zone strips');
    expect(html).toContain('no cells');
    expect(html).toContain('Zones 6 rows + headland 2 rows = 8 rows of 10');
    expect(html).toContain('no cell counted twice');
    expect(html).toContain('Layers');
    expect(html).toContain('nitrogenKgHa');
    expect(html).toContain('38.2 kg/ha');
    expect(html).toContain('qWater');
    expect(html).toContain('w 25%');
    expect(html).toContain('Live checksum deadbeef');
    expect(html).toContain('title="abcdef0123456789"');
    expect(html).toContain('memory estimate counts 29 arrays');
  });

  test('renders the burn card thresholds, half-versus-whole receipt and honest unavailable state', () => {
    const burnContext = {
      spatial: {
        worldScope: 'world-7',
        burnThresholds: [
          {
            name: 'N burn trigger',
            value: 'soilN/totalN > 1.4',
            scope: 'per cell',
          },
        ],
        fields: [
          {
            fieldId: 'F-001',
            nutrientQByZone: { 'Z-1': 0.72 },
            burn: {
              cells: 4,
              burnedCells: 2,
              floorCells: 1,
              worstFactor: 0.3,
              byZone: [
                {
                  zoneId: 'Z-1',
                  cells: 4,
                  burnedCells: 2,
                  floorCells: 1,
                  worstFactor: 0.3,
                },
              ],
            },
            applications: [
              {
                orderId: 'WO-1',
                zoneId: 'Z-1',
                productId: 'spray-28',
                kind: 'spray',
                rateUnit: 'L/ac',
                requestedRate: 2,
                appliedRate: 1,
                workedFraction: 0.5,
                wholeFieldRate: 1,
                parity: 'match',
                day: 10,
                yearIndex: 0,
              },
              {
                orderId: 'WO-2',
                zoneId: 'Z-2',
                productId: 'urea',
                kind: 'fertilizer',
                rateUnit: 'lb/ac',
                appliedRate: 2,
                wholeFieldRate: 1,
                parity: 'differs',
                day: 11,
                yearIndex: 0,
              },
            ],
          },
        ],
      },
    } as unknown as TurnContext;
    const html = renderToStaticMarkup(
      createElement(GridTelemetryBoard, {
        context: burnContext,
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    expect(html).toContain('Burn');
    expect(html).toContain('Thresholds · 1 engine rule(s), checked per cell');
    expect(html).toContain('N burn trigger');
    expect(html).toContain('2 of 4 zone cells burned (50%)');
    expect(html).toContain('1 at the floor · worst factor 0.30');
    expect(html).toContain('72%');
    expect(html).toContain('Application receipt · half versus whole');
    expect(html).toContain('asked 2 L/ac');
    expect(html).toContain('worked 50%');
    expect(html).toContain('whole field at the same product 1 L/ac');
    expect(html).toContain('>match<');
    expect(html).toContain('>differs<');
    expect(html).toContain('day 10');

    const unavailable = renderToStaticMarkup(
      createElement(GridTelemetryBoard, {
        context: {
          spatial: {
            worldScope: 'world-7',
            burnThresholds: [
              {
                name: 'N burn trigger',
                value: 'soilN/totalN > 1.4',
                scope: 'per cell',
              },
            ],
            fields: [{ fieldId: 'F-001' }],
          },
        } as unknown as TurnContext,
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    expect(unavailable).toContain('Burn layer: unavailable');
  });

  test('groups declared layers and names each unit', () => {
    const groups = layerGroups(
      context({
        spatial: {
          worldScope: 'world-7',
          layers: [
            { name: 'moistureMm', channel: false },
            { name: 'gddAccum', channel: false },
            { name: 'qPest', channel: true },
            { name: 'mysteryLayer', channel: false },
          ],
          fields: [],
        },
      } as never),
    );
    expect(groups.map((group) => group.label)).toEqual([
      'Soil and water',
      'Growth and stress',
      'Quality channels',
      'Other',
    ]);
    expect(layerUnit('moistureMm')).toBe('mm');
    expect(layerUnit('qPest')).toBe('0-1');
    expect(layerUnit('mysteryLayer')).toBe('unit not named');
    expect(layerLabel('moistureMm')).toBe('Moisture');
    expect(layerLabel('gddAccum')).toBe('Growing degree days');
    expect(layerLabel('customLayerThing')).toBe('Custom Layer Thing');
  });

  test('renders the layer registry with units, status, ranges and a display-only toggle', () => {
    const registry = {
      spatial: {
        worldScope: 'world-7',
        liveChecksum: 'deadbeef',
        checksumCovers:
          'all 18 named layers + 6 quality channels, plus both tick weights, the six running-day accumulators and the closed cells',
        layers: [
          {
            name: 'moistureMm',
            channel: false,
            unit: 'mm',
            status: 'advanced',
          },
          {
            name: 'emergence01',
            channel: false,
            unit: '0-1',
            status: 'seed only',
          },
          {
            name: 'qWater',
            channel: false,
            unit: '0-1',
            status: 'advanced',
          },
          {
            name: 'water',
            channel: true,
            channelId: 'water',
            unit: '0-1',
            status: 'advanced',
          },
        ],
        qualityChannels: [{ id: 'water', layer: 'qWater', weight: 0.25 }],
        estimateLayers: 29,
        namedLayers: 24,
        fields: [
          {
            fieldId: 'F-001',
            cellM: 1,
            cells: 100,
            layerMeans: { moistureMm: 21.5 },
            layerRanges: {
              moistureMm: { min: 12.25, mean: 21.5, max: 31.75 },
            },
          },
        ],
      },
    } as unknown as TurnContext;
    const html = renderToStaticMarkup(
      createElement(GridTelemetryBoard, {
        context: registry,
        actions: [],
        onOpenAction: () => undefined,
      }),
    );
    expect(html).toContain('21.5 mm');
    expect(html).toContain('(12.25-31.75)');
    expect(html).toContain('seed only');
    expect(html).toContain('w 25%');
    expect(html).toContain('covers all 18 named layers + 6 quality channels');
    expect(html).toContain('Display only');
    expect(html).toContain('aria-pressed="false"');
  });
});
