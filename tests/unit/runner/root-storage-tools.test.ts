/** Root storage: build a cellar and place a root lot with curing quality. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

// @lat: [[unit-runner#Runner unit tests#root-storage-tools]]
describe('root storage', () => {
  test('builds a ventilated root cellar and stores a potato lot', async () => {
    const run = await createRun({ seed: 'root-storage' });
    const session = createSession(run);
    const build = await invokeTool(session, 'build_root_storage', {
      capacity: 500,
      capacityUnit: 'cwt',
      costCents: 100_000,
    });
    expect(build.code).toBe('OK');
    const structureId = (build.data as { id: string }).id;
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        inventory: [
          ...session.run.state.inventory,
          {
            id: 'L-POTATO',
            productId: 'potato',
            quantity: 100,
            unit: 'cwt',
            valueCents: 100_000,
            storageQuality: {
              cropId: 'potato',
              curingDays: 12,
              storability: 0.8,
              storageLossPct: 0,
              storedYearIndex: 0,
              storedDay: 100,
            },
          },
        ],
      },
    };
    const stored = await invokeTool(session, 'store_root_crop', {
      lotId: 'L-POTATO',
      structureId,
    });
    expect(stored.code).toBe('OK');
    expect(stored.data).toMatchObject({
      lotId: 'L-POTATO',
      storageTemperatureC: { min: 4, max: 10 },
    });
    expect(
      session.run.state.inventory.find((lot) => lot.id === 'L-POTATO')
        ?.storageStructureId,
    ).toBe(structureId);
  });

  test('rejects non-root lots', async () => {
    const run = await createRun({ seed: 'root-storage-reject' });
    const session = createSession(run);
    const build = await invokeTool(session, 'build_root_storage', {
      capacity: 500,
      capacityUnit: 'cwt',
      costCents: 0,
    });
    const structureId = (build.data as { id: string }).id;
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        inventory: [
          ...session.run.state.inventory,
          {
            id: 'L-CORN',
            productId: 'corn',
            quantity: 100,
            unit: 'bu',
            valueCents: 100_000,
          },
        ],
      },
    };
    const rejected = await invokeTool(session, 'store_root_crop', {
      lotId: 'L-CORN',
      structureId,
    });
    expect(rejected.code).toBe('NON_ROOT_CROP');
  });
});
