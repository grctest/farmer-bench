/** Observation alerts give a paused work order an explicit recovery path. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

async function plantedState(): Promise<FarmState> {
  const run = await createRun({ seed: 'recovery-alert' });
  const session = createSession({
    ...run,
    state: {
      ...run.state,
      inventory: [
        ...run.state.inventory,
        {
          id: 'L-SEED-CORN-EARLY',
          productId: 'seed-corn_early',
          quantity: 100_000,
          unit: 'seeds',
          valueCents: 100_000,
        },
      ],
    },
  });
  const configured = await invokeTool(session, 'configure_machine', {
    machineId: 'row_crop_tractor_150',
    attachmentId: 'planter_8row',
    operation: 'plant',
  });
  expect(configured.code).toBe('OK');
  const planted = await invokeTool(session, 'plant_field', {
    field_id: 'F-001',
    crop: 'corn_early',
    seed_units: 100,
    machine_id: 'row_crop_tractor_150',
    operator: 'W-owner',
    frost_override: true,
  });
  expect(planted.code).toBe('OK');
  return session.run.state;
}

describe('work order recovery alerts', () => {
  // @lat: [[unit-engine#Work order recovery alerts#Machine breakdown names its recovery tools]]
  test('a machine-breakdown pause names repair and activation tools', async () => {
    const base = await plantedState();
    const state: FarmState = {
      ...base,
      workOrders: base.workOrders.map((order) => ({
        ...order,
        status: 'paused_operator' as const,
        pausedReason: 'machine breakdown',
      })),
    };
    const observation = buildObservation(state);
    const alert = observation.alerts.find(
      (candidate) => candidate.kind === 'work_order',
    );
    expect(alert).toBeDefined();
    expect(alert?.message).toContain('repair_machine');
    expect(alert?.message).toContain('activate_work_order');
  });

  // @lat: [[unit-engine#Work order recovery alerts#Proposed orders name activation]]
  test('a proposed order still names activate_work_order', async () => {
    const base = await plantedState();
    const state: FarmState = {
      ...base,
      workOrders: base.workOrders.map((order) => ({
        ...order,
        status: 'proposed' as const,
        machineId: null,
        operatorId: null,
      })),
    };
    const observation = buildObservation(state);
    const alert = observation.alerts.find(
      (candidate) => candidate.kind === 'work_order',
    );
    expect(alert?.message).toContain('activate_work_order');
  });
});
