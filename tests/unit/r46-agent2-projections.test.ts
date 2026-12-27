/** Round-46 agent-2 sweep: desk-level observe-views projections. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../src/farmbench/index.ts';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import { buildSalesObservationSlices } from '../../src/farmbench/engine/observe-views.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';

const catalog = await loadCatalogBundle();

describe('sales slice budget keeps the elevator queue', () => {
  test('the elevator floor slice survives the 900-char budget prune', async () => {
    const run = await createRun({ seed: 'r46-sales-budget' });
    const bounded = buildSalesObservationSlices(run.state, true) as {
      elevator?: { queueWaitDays?: number | null; slots?: unknown[] };
    };
    expect(bounded.elevator).toBeDefined();
    expect(bounded.elevator?.queueWaitDays).not.toBeUndefined();
    expect(bounded.elevator?.slots).toBeDefined();
  });
});

describe('spray resistance gate projection', () => {
  test('publishes the engine gate and whether the next same-mode pass blocks', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing starter field');
    const spray = (id: string, tick: number) => ({
      id,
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
      lastProgressTick: tick,
      effectData: {
        kind: 'spray_field',
        productId: 'herbicide-broadleaf',
        rateLPerAcre: 1,
        modeOfAction: 'herbicide',
      },
    });
    const observation = buildObservation(
      {
        ...base,
        workOrders: [spray('WO-S1', 36), spray('WO-S2', 76)],
      } as never,
      {},
    );
    const row = observation.fields.find((entry) => entry.id === field.id) as
      | {
          sprayResistance?: {
            resistanceGate?: number;
            blocked?: boolean;
            nextSameModeBlocked?: boolean;
          };
        }
      | undefined;
    expect(row?.sprayResistance?.resistanceGate).toBe(0.9);
    expect(row?.sprayResistance?.blocked).toBe(false);
    expect(row?.sprayResistance?.nextSameModeBlocked).toBe(false);
  });
});
