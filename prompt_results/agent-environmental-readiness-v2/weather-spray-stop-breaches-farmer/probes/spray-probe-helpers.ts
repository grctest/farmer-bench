/**
 * Shared fixed-seed setup helpers for the weather-spray-stop-breaches farmer
 * probes (prompt 53). Plants a stand on F-001 through the public dispatcher so
 * later probes can exercise spray work orders against a real crop stand.
 */
import { createRun, type FarmRun } from '../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
  type ToolSession,
} from '../../../../src/farmbench/runner/dispatcher.ts';

export const SEED = '1';
export const PLANT_DAY = 105;

export function withClock(
  state: FarmRun['state'],
  day: number,
  phase: 'morning' | 'afternoon' | 'evening' | 'night' = 'morning',
): FarmRun['state'] {
  return {
    ...state,
    clock: { ...state.clock, day, phase, ticks: (day - 1) * 4 },
  };
}

export async function buildPlantedSession(): Promise<{
  run: FarmRun;
  session: ToolSession;
  fieldId: string;
}> {
  const run = await createRun({ seed: SEED });
  const base = run.state;
  const seeded = withClock(
    {
      ...base,
      inventory: [
        ...base.inventory,
        {
          id: 'L-SEED',
          productId: 'seed-corn_early',
          quantity: 2_000_000,
          unit: 'seeds',
          valueCents: 2_000_000,
        },
        {
          id: 'L-HERB',
          productId: 'herbicide-broadleaf',
          quantity: 500,
          unit: 'L',
          valueCents: 50_000,
        },
        {
          id: 'L-PPE',
          productId: 'applicator_respirator',
          quantity: 20,
          unit: 'unit',
          valueCents: 20_000,
        },
      ] as FarmRun['state']['inventory'],
    },
    PLANT_DAY,
  );
  let session = createSession({ ...run, state: seeded });
  await invokeTool(session, 'configure_machine', {
    machineId: 'row_crop_tractor_150',
    attachmentId: 'planter_8row',
    operation: 'plant',
  });
  await invokeTool(session, 'plant_field', {
    field_id: 'F-001',
    crop: 'corn_early',
    seed_units: 1_340_000,
    machine_id: 'row_crop_tractor_150',
    attachmentId: 'planter_8row',
    operatorId: 'W-owner',
    trafficOverride: true,
  });
  for (let i = 0; i < 12; i += 1) {
    const state = session.run.state;
    if (
      state.workOrders.every(
        (order) => order.operation !== 'plant' || order.status === 'complete',
      )
    ) {
      break;
    }
    await invokeTool(session, 'end_phase');
  }
  await invokeTool(session, 'configure_machine', {
    machineId: 'row_crop_tractor_150',
    attachmentId: 'sprayer_pull_60ft',
    operation: 'spray',
  });
  return { run, session, fieldId: 'F-001' };
}
