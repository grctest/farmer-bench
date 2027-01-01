/** Burn-threshold observability surface: table, gap and settled grid quality. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { listTools } from '../../../src/farmbench/tools/registry.ts';

describe('burn threshold and grid quality visibility', () => {
  test('get_burn_thresholds publishes the locked table and per-crop demand', async () => {
    const session = createSession(await createRun({ seed: '1' }));
    const result = await invokeTool(session, 'get_burn_thresholds', {
      crop: 'corn',
    });
    expect(result.code).toBe('OK');
    const data = result.data as {
      table: unknown[];
      crops: { cropId: string; demandKgHa: { nitrogen: number } }[];
      fields: { gridEnabled: boolean; perCellBurn: boolean }[];
    };
    expect(data.table.length).toBeGreaterThanOrEqual(12);
    expect(data.crops[0]?.cropId).toBe('corn');
    expect(data.crops[0]?.demandKgHa.nitrogen ?? 0).toBeGreaterThan(0);
    expect(data.fields[0]?.gridEnabled).toBe(true);
    expect(data.fields[0]?.perCellBurn).toBe(true);
  });

  test('field and grid status expose the settled quality seam', async () => {
    const session = createSession(await createRun({ seed: '1' }));
    const fieldStatus = await invokeTool(session, 'get_field_status', {
      field_ids: ['F-001'],
      include_zones: true,
    });
    const fieldRow = (
      fieldStatus.data as {
        fields: {
          spatial: {
            gridEnabled: boolean;
            perCellBurn: boolean;
            cellM: number | null;
            qDay: number | null;
          };
          zones: { qDay: number | null; burn: unknown }[];
        }[];
      }
    ).fields[0];
    expect(fieldRow?.spatial.gridEnabled).toBe(true);
    expect(fieldRow?.spatial.perCellBurn).toBe(true);
    expect(fieldRow?.spatial.cellM).toBe(1);
    expect(fieldRow).toHaveProperty('spatial.qDay');
    expect(fieldRow?.zones[0]).toHaveProperty('qDay');
    expect(fieldRow?.zones[0]).toHaveProperty('burn');
    const gridStatus = await invokeTool(session, 'get_grid_status', {
      fieldId: 'F-001',
    });
    const gridRow = (gridStatus.data as { grids: { quality: unknown }[] })
      .grids[0];
    expect(gridRow).toHaveProperty('quality');
  });

  test('tool surface lists get_burn_thresholds', () => {
    const names = listTools().map((tool) => tool.name);
    expect(names).toContain('get_burn_thresholds');
  });

  test('field observation names the 1 m grid geometry', async () => {
    const run = await createRun({ seed: '1' });
    const observation = buildObservation(run.state);
    const field = observation.fields.find((row) => row.id === 'F-001');
    expect(field?.grid?.cellM).toBe(1);
    expect(field?.grid?.widthCells).toBe(200);
    expect(field?.grid?.heightCells).toBe(809);
    expect(field?.grid?.chunkCells).toBe(64);
    expect(field?.grid?.chunks).toBe(52);
    expect(field?.grid?.enabled).toBe(true);
  });
});
