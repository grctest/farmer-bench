/**
 * Probe 4 — Daylight gate. Fixed --seed 1.
 * Observes daylight-driven phase capacity through the public tool surface and
 * the direct qualification contract at the night phase.
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import { capacityResourcesForState, phaseCapacity } from '../../../../src/farmbench/engine/scheduler/capacity.ts';
import { daylightHoursForRunDay } from '../../../../src/farmbench/core/calendar.ts';
import { operatorQualifiedForOperation } from '../../../../src/farmbench/engine/scheduler/index.ts';
import { clockAtTick } from '../../../../src/farmbench/engine/clock.ts';

const out: Record<string, unknown> = {};
const run = await createRun({ seed: '1' });
const session = createSession(run);
const st = () => session.run.state;
const res = capacityResourcesForState(st());
out.resources = res;

out.daylightByDay = [1, 90, 172, 266, 355].map((day) => ({
  day,
  daylightHoursForRunDay: Math.round(daylightHoursForRunDay(day) * 100) / 100,
}));

out.phaseCapacitySamples = [1, 172, 355].flatMap((day) =>
  (['morning', 'afternoon', 'evening', 'night'] as const).map((phase) => {
    const clock = clockAtTick((day - 1) * 4 + ['morning', 'afternoon', 'evening', 'night'].indexOf(phase));
    const pc = phaseCapacity(clock, res);
    return {
      day, phase,
      windowHours: pc.windowHours,
      daylightHours: Math.round(pc.daylightHours * 100) / 100,
      fieldHours: Math.round(pc.fieldHours * 100) / 100,
    };
  }),
);

// Direct contract: daylight is NOT part of operatorQualifiedForOperation at any phase
const hired = await invokeTool(session, 'hire_worker', {
  role: 'field', skill: 1, shiftHours: 8, certifications: [], hourlyWageCents: 1600,
});
const workerId = (st().labour?.workers ?? []).find((x: any) => x.employed)?.id ?? 'W-1';
out.hire = { ok: hired.ok, workerId };
out.qualificationAtNight = {
  nightClock: clockAtTick(3),
  tillAtNight: operatorQualifiedForOperation(st(), workerId, 'till'),
  harvestAtNight: operatorQualifiedForOperation(st(), workerId, 'harvest'),
};

// Tool-surface behaviour near the daylight edge: evening binding is allowed;
// the night tick carries fieldHours=0, so no progress occurs there.
const proposed = {
  ...createProposed('WO-DL', st(), 'F-001'),
};
const s2 = createSession({ ...run, state: { ...st(), workOrders: [...st().workOrders, proposed] } });
const machine = s2.run.state.machinery.machines.find((m: any) => m.condition > 0 && !m.outOfService);
const eveningActivate = await invokeTool(s2, 'activate_work_order', {
  id: 'WO-DL', machine_id: machine?.machineId, operator: workerId,
});
out.eveningBinding = { ok: eveningActivate.ok, code: eveningActivate.code, status: s2.run.state.workOrders.find((o: any) => o.id === 'WO-DL')?.status ?? null };

function createProposed(id: string, state: any, fieldId: string) {
  return {
    id, operation: 'till', fieldId, acres: 1, createdTick: state.clock.ticks,
    enterpriseId: fieldId, domain: 'crop', machineId: null, operatorId: null,
    priority: 0, dueDay: null, status: 'proposed', progressPct: 0,
    totalDistanceKm: 0, remainingDistanceKm: 0, areaRateAcH: 1,
    startedTick: null, lastProgressTick: null, lastProgressHours: 0,
    pausedReason: null, pausedDay: null, pausedYearIndex: null,
  };
}

console.log(JSON.stringify(out, null, 2));
