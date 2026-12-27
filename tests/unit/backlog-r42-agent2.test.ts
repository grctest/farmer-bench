/** Round-42 sweep: work-order seed fields are published from the plant effect. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { buildObservationContext } from '../../src/farmbench/engine/observe-views.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';

const catalog = await loadCatalogBundle();

describe('work order seed fields', () => {
  test('publishes crop, seed units and cost from the plant effect', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing starter field');
    const state = {
      ...base,
      workOrders: [
        {
          id: 'WO-1',
          operation: 'plant',
          fieldId: field.id,
          acres: field.acres,
          machineId: null,
          operatorId: null,
          priority: 0,
          createdTick: 0,
          dueDay: null,
          status: 'queued',
          progressPct: 0,
          effectData: {
            kind: 'plant_crop',
            cropId: 'corn',
            seedUnits: 100,
            seedUnit: 'lb',
            populationFactor: 1,
            seedExpenseCents: 4321,
          },
        },
      ],
    };
    const context = buildObservationContext(state as never, {});
    const order = context.workOrders.find((row) => row.id === 'WO-1');
    expect(order?.cropId).toBe('corn');
    expect(order?.seedUnits).toBe(100);
    expect(order?.seedUnit).toBe('lb');
    expect(order?.seedExpenseCents).toBe(4321);
  });
});
