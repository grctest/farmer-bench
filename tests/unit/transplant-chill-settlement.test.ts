import { describe, expect, test } from 'bun:test';
import { applyCropWorkOrderCompletion } from '../../src/farmbench/engine/crop-completion.ts';
import { applyZoneDECommit } from '../../src/farmbench/engine/crop-zone-commit.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import {
  restoreTransplantBatchAfterAbandonedPlanting,
  transplantEstablishmentPreview,
  transplantWeatherContextForField,
  useTransplantBatch,
} from '../../src/farmbench/engine/transplants.ts';
import { weatherForField } from '../../src/farmbench/engine/weather.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';

const SEED = '1';

function makeBatchReady(session: ReturnType<typeof createSession>): void {
  const state = session.run.state;
  const store = state.extendedSystems?.transplants;
  const batch = store?.batches[0];
  if (store === undefined || batch === undefined) return;
  session.run = {
    ...session.run,
    state: {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        transplants: {
          ...store,
          batches: [
            {
              ...batch,
              readyYearIndex: 0,
              readyDay: state.clock.day,
              readyThroughYearIndex: 0,
              readyThroughDay: state.clock.day + 10,
            },
          ],
        },
      },
    },
  };
}

async function preparedSession() {
  const run = await createRun({ seed: SEED });
  const session = createSession(run);
  await invokeTool(session, 'build_protected_structure', {
    fieldId: 'F-001',
    structureKind: 'greenhouse',
  });
  await invokeTool(session, 'configure_machine', {
    machineId: 'row_crop_tractor_150',
    attachmentId: 'planter_8row',
  });
  const raise = await invokeTool(session, 'raise_transplants', {
    fieldId: 'F-001',
    cropId: 'dry_bean',
    cells: 20000,
  });
  makeBatchReady(session);
  const batchId = (raise.data as Record<string, unknown>)['batchId'] as string;
  const planted = await invokeTool(session, 'plant_transplants', {
    fieldId: 'F-001',
    batchId,
    frostOverride: true,
  });
  return { session, planted };
}

describe('transplant chill establishment settlement', () => {
  test('zoned transplant order settles a stand below the seed floor', async () => {
    const { session, planted } = await preparedSession();
    expect(planted.code).toBe('OK');
    const state = session.run.state;
    const order = state.workOrders[0];
    if (order === undefined) throw new TypeError('missing order');
    const zoneId = state.fields[0]?.zones?.[0]?.id;
    if (zoneId === undefined) throw new TypeError('missing zone');
    const after = applyZoneDECommit(
      state,
      order,
      zoneId,
      state.clock,
      session.run.catalog.crops,
      SEED,
    );
    const zone = after.fields[0]?.zones?.find((row) => row.id === zoneId);
    expect(zone?.cropStand?.populationFactor ?? 0).toBeGreaterThan(0);
    expect(zone?.cropStand?.populationFactor ?? 1).toBeLessThan(0.2);
    expect(zone?.cropStand?.yieldPotentialPerAcre ?? 0).toBeGreaterThan(0);
  });

  test('whole-field transplant order settles without seed-data rejection', async () => {
    const { session } = await preparedSession();
    const baseState = session.run.state;
    const field = baseState.fields[0];
    if (field === undefined) throw new TypeError('missing field');
    const { zones: _zones, zoneSoils: _zoneSoils, ...unzoned } = field;
    const state = { ...baseState, fields: [unzoned] };
    const order = state.workOrders[0];
    if (order === undefined) throw new TypeError('missing order');
    const completed = applyCropWorkOrderCompletion(
      state,
      order,
      session.run.catalog.crops,
      state.clock,
      session.run.catalog.grainHandling,
      SEED,
    );
    const stand = completed.fields[0]?.cropStand;
    expect(stand).toBeDefined();
    expect(stand?.populationFactor ?? 0).toBeGreaterThan(0);
    expect(stand?.populationFactor ?? 1).toBeLessThan(0.2);
    expect(stand?.yieldPotentialPerAcre ?? 0).toBeGreaterThan(0);
  });

  test('establishment bonus stays in basis points on a cold hand-off', async () => {
    const run = await createRun({ seed: SEED });
    const session = createSession(run);
    await invokeTool(session, 'build_protected_structure', {
      fieldId: 'F-001',
      structureKind: 'greenhouse',
    });
    const raise = await invokeTool(session, 'raise_transplants', {
      fieldId: 'F-001',
      cropId: 'pumpkin',
      cells: 100,
    });
    makeBatchReady(session);
    const batchId = (raise.data as Record<string, unknown>)[
      'batchId'
    ] as string;
    const state = session.run.state;
    const used = useTransplantBatch(
      state,
      'F-001',
      batchId,
      state.clock,
      SEED,
      session.run.catalog.climate,
    );
    if (!used.ok) throw new TypeError('use failed');
    const bonus = used.state.fields[0]?.transplantBonusPct ?? 0;
    expect(bonus).toBeCloseTo(0.018, 6);
  });

  test('preview resolves persisted climate and field microclimate', async () => {
    const run = await createRun({ seed: SEED });
    const session = createSession(run);
    await invokeTool(session, 'end_phase');
    const state = session.run.state;
    const field = state.fields[0];
    if (field === undefined) throw new TypeError('missing field');
    const context = transplantWeatherContextForField(state, field.id);
    for (const day of [1, 15, 32, 120]) {
      const preview = transplantEstablishmentPreview({}, SEED, day, 0, context);
      const live = weatherForField({
        seed: SEED,
        ...(state.climate === undefined ? {} : { climate: state.climate }),
        yearIndex: 0,
        day,
        fieldId: field.id,
        profile: field.microclimate,
      });
      const expected = live.tMinC <= 0 ? 0.9 : live.tMinC <= 5 ? 0.95 : 1;
      expect(preview.weatherFactor).toBe(expected);
    }
  });

  test('cancelling an unplanted transplant order restores the batch and markers', async () => {
    const { session } = await preparedSession();
    const state = session.run.state;
    const order = state.workOrders[0];
    if (order === undefined) throw new TypeError('missing order');
    const restored = restoreTransplantBatchAfterAbandonedPlanting(state, order);
    expect(restored.extendedSystems?.transplants?.batches ?? []).toHaveLength(
      1,
    );
    expect(restored.fields[0]?.transplantHealthPct).toBeUndefined();
    expect(restored.fields[0]?.transplantBonusPct).toBeUndefined();
  });

  test('queued hand-off consumes the batch and survives activation', async () => {
    const run = await createRun({ seed: SEED });
    const session = createSession(run);
    await invokeTool(session, 'build_protected_structure', {
      fieldId: 'F-001',
      structureKind: 'greenhouse',
    });
    const raise = await invokeTool(session, 'raise_transplants', {
      fieldId: 'F-001',
      cropId: 'dry_bean',
      cells: 20000,
    });
    makeBatchReady(session);
    const batchId = (raise.data as Record<string, unknown>)[
      'batchId'
    ] as string;
    const state = session.run.state;
    // Leave only the planter serviceable so no power unit can pair with it.
    session.run = {
      ...session.run,
      state: {
        ...state,
        machinery: {
          ...state.machinery,
          machines: state.machinery.machines.map((machine) =>
            machine.machineId === 'row_crop_tractor_150' ||
            machine.machineId === 'utility_tractor_75'
              ? { ...machine, outOfService: true }
              : machine,
          ),
        },
      },
    };
    const plant = await invokeTool(session, 'plant_transplants', {
      fieldId: 'F-001',
      batchId,
      frostOverride: true,
    });
    expect(plant.code).toBe('PLANTING_NOT_BOUND');
    const queuedState = session.run.state;
    expect(
      queuedState.extendedSystems?.transplants?.batches ?? [],
    ).toHaveLength(0);
    const queuedOrder = queuedState.workOrders[0];
    expect(queuedOrder?.status).toBe('queued');
    expect(
      (queuedOrder?.effectData as Record<string, unknown> | undefined)?.[
        'transplantHealthFactor'
      ],
    ).toBeLessThan(1);
    // Restore the tractor and promote the queued order explicitly.
    session.run = {
      ...session.run,
      state: {
        ...queuedState,
        machinery: {
          ...queuedState.machinery,
          machines: queuedState.machinery.machines.map((machine) =>
            machine.machineId === 'row_crop_tractor_150' ||
            machine.machineId === 'utility_tractor_75'
              ? { ...machine, outOfService: false }
              : machine,
          ),
        },
      },
    };
    const activate = await invokeTool(session, 'activate_work_order', {
      workOrderId: queuedOrder?.id ?? '',
      machineId: 'row_crop_tractor_150',
      operatorId: 'W-owner',
      attachmentId: 'planter_8row',
    });
    expect(activate.code).toBe('OK');
    expect(session.run.state.workOrders[0]?.status).toBe('active');
  });
});
