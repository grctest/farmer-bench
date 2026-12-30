/**
 * Seed-1 multi-day dispatcher probe: call `get_action_capacity` each phase,
 * deliberately over-order (two till orders per phase on a one-owner farm) and
 * record who wins: the reported capacity or the scheduler's real bound.
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';

const run = await createRun({ seed: '1' });
const session = createSession(run);
const DAYS = 5;
const PHASES = ['morning', 'afternoon', 'evening', 'night'] as const;

await invokeTool(session, 'configure_machine', {
  machineId: 'row_crop_tractor_150',
  attachmentId: 'chisel_plow_12ft',
});

const phaseLog: Record<string, unknown>[] = [];
for (let day = 0; day < DAYS; day += 1) {
  for (const expectedPhase of PHASES) {
    const capResult = await invokeTool(session, 'get_action_capacity', {});
    const cap = capResult.data as Record<string, unknown>;
    const attempts: Record<string, unknown>[] = [];
    for (let index = 0; index < 2; index += 1) {
      const created = await invokeTool(session, 'start_work_order', {
        operation: 'till',
        fieldId: 'F-001',
        acres: 5,
      });
      const id = String((created.data as Record<string, unknown>)['id']);
      const activated = await invokeTool(session, 'activate_work_order', {
        workOrderId: id,
        machineId: 'row_crop_tractor_150',
        operatorId: 'W-owner',
      });
      attempts.push({
        id,
        ok: activated.ok,
        code: activated.code,
        status: (activated.data as Record<string, unknown>)['status'],
      });
    }
    phaseLog.push({
      day: day + 1,
      phase: cap['phase'],
      expectedPhase,
      windowHours: cap['windowHours'],
      crewHours: cap['crewHours'],
      availableCrewHours: cap['availableCrewHours'],
      overheadReserveHours: cap['overheadReserveHours'],
      schedulableCrew: cap['schedulableCrew'],
      active: cap['active'],
      queued: cap['queued'],
      attempts,
    });
    await invokeTool(session, 'end_phase', {});
  }
  await invokeTool(session, 'end_day', {});
}

const finalState = session.run.state;
const settledActive = finalState.workOrders.filter((order) => order.status === 'active');
const completed = finalState.workOrders.filter((order) => order.status === 'complete');

console.log(
  JSON.stringify(
    {
      seed: '1',
      daysSimulated: DAYS,
      finalClock: finalState.clock,
      totalOrders: finalState.workOrders.length,
      completedOrders: completed.length,
      stillActive: settledActive.length,
      phaseLog,
    },
    null,
    1,
  ),
);
