/** Round-58 agent-2 sweep: plant-back refusal wait-until projection. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../src/farmbench/index.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();

describe('plant-back refusal', () => {
  test('publishes the remaining days and wait-until day', async () => {
    const run = await createRun({ seed: 'r58-plant-back' });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing starter field');
    const state = {
      ...run.state,
      fields: run.state.fields.map((candidate) =>
        candidate.id === field.id
          ? {
              ...candidate,
              herbicideCarryover: 1,
              soil: { ...candidate.soil, temperatureC: 20 },
            }
          : candidate,
      ),
      workOrders: [
        ...run.state.workOrders,
        {
          id: 'WO-SPRAY-OLD',
          operation: 'spray',
          fieldId: field.id,
          acres: field.acres,
          machineId: null,
          operatorId: null,
          priority: 0,
          createdTick: run.state.clock.ticks,
          dueDay: null,
          status: 'complete',
          progressPct: 100,
          lastProgressTick: run.state.clock.ticks,
          effectData: {
            kind: 'spray_field',
            productId: 'herbicide-broadleaf',
            rateLPerAcre: 2.5,
          },
        },
      ],
    };
    const plantField = findTool('plant_field');
    if (plantField === undefined) throw new Error('missing plant_field');
    const result = plantField.invoke(
      state as never,
      {
        fieldId: field.id,
        cropId: 'corn',
        seedUnits: 32_000 * field.acres,
        seedRateUnit: 'seeds/ac',
      },
      { catalog, seed: 'r58-plant-back' } as never,
    );
    expect(result.code).toBe('PRECONDITION_FAILED');
    const data = result.data as {
      code?: string;
      requiredDays?: number;
      elapsedDays?: number;
      remainingDays?: number;
      waitUntilDay?: number;
      waitUntilYearIndex?: number;
    };
    expect(data.code).toBe('PLANT_BACK_RESIDUE');
    expect(data.remainingDays).toBe(data.requiredDays);
    expect(data.waitUntilDay).toBeGreaterThan(0);
    expect(data.waitUntilYearIndex).toBe(0);
    void catalog;
  });
});
