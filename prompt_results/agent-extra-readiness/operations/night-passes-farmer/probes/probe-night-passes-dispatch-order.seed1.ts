/**
 * Seed-1 dispatch-order probe (fixture for the operator switch):
 * with autoActivateIrrigationEnabled and a free pivot machine installed, a
 * standing irrigation_timer rule creates its work order in runNightAutomations
 * and the Night scheduler dispatch (which runs afterwards) advances it in the
 * same Night tick.
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';
import { assertStateInvariants } from '../../../../../src/farmbench/engine/state/invariants.ts';

const run = await createRun({ seed: '1' });
const session = createSession(run);
await invokeTool(session, 'set_automation', {
  ruleId: 'R-auto-irrigate',
  ruleType: 'irrigation_timer',
  fieldId: 'F-001',
  triggerPct: 100,
  amount: 6,
});

session.run = {
  ...session.run,
  state: {
    ...session.run.state,
    runConfig: { ...(session.run.state.runConfig ?? { profileIds: [] }), autoActivateIrrigationEnabled: true },
    machinery: {
      ...session.run.state.machinery,
      machines: [
        ...session.run.state.machinery.machines,
        {
          machineId: 'probe-pivot',
          equipmentId: 'irrigation_pivot',
          condition: 100,
          engineHours: 0,
          lastServiceEngineHours: 0,
          maintenanceScheduled: false,
          winterExposureEligible: false,
          resaleValueCents: 0,
          fullConditionValueCents: 0,
          fuelTankL: 0,
          fuelCapacityL: 0,
          fuelGrade: 'summer',
          installedFieldId: 'F-001',
        } as any,
      ],
    },
  },
};
assertStateInvariants(session.run.state);

await invokeTool(session, 'end_phase');
await invokeTool(session, 'end_phase');
const end = await invokeTool(session, 'end_phase');
const state = session.run.state;
const order = state.workOrders.find((o) => o.id.startsWith('WO-AUTO-R-auto-irrigate'));
console.log('end_phase:', end.code, 'clock:', JSON.stringify(state.clock));
console.log('lastAutomationNight execution:', JSON.stringify(state.extendedSystems?.lastAutomationNight?.executions?.map((e) => `${e.ruleId}:${e.applied}:${e.reason}`)));
console.log('work order:', JSON.stringify(order && { id: order.id, status: order.status, createdTick: order.createdTick, machineId: order.machineId, operatorId: order.operatorId, progressPct: order.progressPct, lastProgressTick: order.lastProgressTick }));
