/** Round-14 spatial chunk detail and zone weight projection. */
import { describe, expect, test } from 'bun:test';
import { spatialView } from '../src/sessions/observation.ts';

// @lat: [[unit-dashboard-server#Server dashboard tests#observation-r14-agent1]]
describe('observation round-14 spatial chunk detail', () => {
  test('publishes sorted dirty/closed chunk ids, zone acre weights and a field total', () => {
    const session = {
      gridWorld: {
        store: new Map([
          [
            'seed::F-001',
            {
              seed: 'seed',
              field: {
                grid: {
                  fieldId: 'F-001',
                  cells: 1200,
                  rows: 20,
                  cols: 60,
                },
              },
              cellM: 5,
              lodWarning: null,
              lastNightClosed: { yearIndex: 0, day: 9 },
              checksum: 'archive-abc',
            },
          ],
        ]),
        rollupCache: {
          scope: 'world-7',
          version: 4,
          bumps: 2,
          lastBumpReason: null,
          entries: new Map(),
        },
        lastStats: [
          {
            fieldId: 'F-001',
            cellM: 5,
            lodDegraded: false,
            phase: 'night',
            dirtyBefore: 3,
            dirtyClosed: 2,
            dirtyChunkIds: [5, 0, 2],
            closedChunkIds: [2, 0, 5],
            chunks: 6,
            cells: 1200,
            qDayByZone: {},
            nutrientQByZone: {},
            fieldQDay: 1,
            checksum: 'tick-checksum',
          },
        ],
      },
      run: {
        state: {
          fields: [
            {
              id: 'F-001',
              acres: 100,
              gridRef: {
                cellM: 5,
                widthCells: 60,
                heightCells: 20,
                chunkCells: 64,
              },
              zones: [
                { id: 'Z-1', acres: 60 },
                { id: 'Z-2', acres: 40 },
              ],
            },
          ],
          workOrders: [],
        },
      },
    } as unknown as Parameters<typeof spatialView>[0];
    const view = spatialView(session);
    const field = view?.fields.find((entry) => entry.fieldId === 'F-001');
    expect(field?.dirtyChunkIds).toEqual([0, 2, 5]);
    expect(field?.closedChunkIds).toEqual([0, 2, 5]);
    expect(field?.zoneAcres).toEqual({ 'Z-1': 60, 'Z-2': 40 });
    expect(field?.zonesTotal).toBe(2);
    expect(view?.fieldsTotal).toBe(1);
    expect(view?.fieldsTruncated).toBe(false);
  });
});
