/** Round-77 agent-2 sweep: spray log projection on field rows. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';

const catalog = await loadCatalogBundle();

describe('field spray log', () => {
  test('publishes completed sprays by product with mode and day', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing starter field');
    const state = {
      ...base,
      workOrders: [
        ...base.workOrders,
        {
          id: 'WO-SPRAY-1',
          operation: 'spray',
          fieldId: field.id,
          acres: field.acres,
          machineId: null,
          operatorId: null,
          priority: 0,
          createdTick: 0,
          dueDay: null,
          status: 'complete',
          progressPct: 100,
          lastProgressTick: 8,
          effectData: {
            kind: 'spray_field',
            productId: 'herbicide-broadleaf',
            rateLPerAcre: 1.5,
            modeOfAction: 'herbicide_a',
            tankMixIds: ['tank-a', 'tank-b'],
            nozzleId: 'nozzle-01',
          },
        },
      ],
    };
    const observation = buildObservation(state as never, {});
    const row = observation.fields.find((entry) => entry.id === field.id) as
      | {
          sprayLog?: readonly {
            orderId: string;
            productId: string;
            rateLPerAcre: number;
            modeOfAction: string;
            tankMixCount?: number;
            nozzleId?: string;
          }[];
        }
      | undefined;
    const entry = row?.sprayLog?.find((item) => item.orderId === 'WO-SPRAY-1');
    expect(entry?.productId).toBe('herbicide-broadleaf');
    expect(entry?.rateLPerAcre).toBe(1.5);
    expect(entry?.modeOfAction).toBe('herbicide_a');
    expect(entry?.tankMixCount).toBe(2);
    expect(entry?.nozzleId).toBe('nozzle-01');
  });
});
