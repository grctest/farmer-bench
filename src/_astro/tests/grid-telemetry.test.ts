import { describe, expect, test } from 'bun:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { TurnContext } from '../src/api/types.ts';
import {
  GridTelemetryBoard,
  gridFieldRows,
  worldIdentityRows,
  zoneQualityLookup,
} from '../src/components/game/grid-telemetry.tsx';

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
    expect(worldIdentityRows(context())).toEqual([
      { label: 'Grid world', value: 'world-7' },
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
});
