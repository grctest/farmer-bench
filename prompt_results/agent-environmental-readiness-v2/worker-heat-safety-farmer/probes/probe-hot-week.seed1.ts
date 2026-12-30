/**
 * Fixed-seed probe for the worker-heat-safety farmer lens (prompt 58):
 * stage 5 outcome over a fixed-seed hot week (days 145-151, seed "1").
 * The clock is fast-forwarded to day 145 morning (state carried on the same
 * seeded run) so the probe runs the real dispatcher loop for seven days.
 * Run: bun prompt_results/agent-environmental-readiness-v2/worker-heat-safety-farmer/probes/probe-hot-week.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import { uniform, rngPhaseCoordinate } from '../../../../src/farmbench/core/rng.ts';
import { weatherForRunDay } from '../../../../src/farmbench/engine/weather.ts';
import { heatInjuryFactor, safetyIncidentRate, ergonomicInjuryRate } from '../../../../src/farmbench/engine/safety-system.ts';
import type { FarmState } from '../../../../src/farmbench/engine/state/types.ts';

const seed = '1';
const run = await createRun({ seed });

function stateAt(day: number, base: FarmState = run.state): FarmState {
  return {
    ...base,
    clock: { ...base.clock, day, phase: 'morning', ticks: (day - 1) * 4 },
  };
}

// ---------- prepared hot-week farm ----------
const prep = createSession(run);
await invokeTool(prep, 'hire_worker', { role: 'operator', workerId: 'W-1', skill: 0.9 });
await invokeTool(prep, 'set_worker_schedule', { workerId: 'W-1', shiftHours: 12 });
for (let attempt = 0; attempt < 3; attempt++) {
  const worker = (prep.run.state.labour?.workers ?? []).find((w) => w.id === 'W-1');
  if (worker?.certifications?.includes('equipment_training')) break;
  await invokeTool(prep, 'manage_workforce', {
    action: 'certify',
    workerId: 'W-1',
    certification: 'equipment_training',
  });
}
await invokeTool(prep, 'manage_workforce', {
  action: 'specialty',
  workerId: 'W-1',
  specialty: 'machine_operator',
});
await invokeTool(prep, 'buy_ppe', { ppeId: 'gloves', quantity: 1 });
await invokeTool(prep, 'configure_machine', {
  machineId: 'row_crop_tractor_150',
  attachmentId: 'chisel_plow_12ft',
});

const hotSession = createSession({ ...run, state: stateAt(145, prep.run.state) });
const startCashCents = hotSession.run.state.finance.cashCents;

const week: Record<string, unknown>[] = [];
for (let day = 145; day <= 151; day++) {
  const state = hotSession.run.state;
  const tMax = weatherForRunDay({ seed, climate: state.climate, yearIndex: 0, day }).tMaxC;
  const safetyBefore = await invokeTool(hotSession, 'get_safety_status', {});
  const exposureBefore = await invokeTool(hotSession, 'get_worker_exposure', { workerId: 'W-1' });

  const started = await invokeTool(hotSession, 'start_work_order', {
    operation: 'till',
    fieldId: 'F-001',
  });
  const orderId = (started.data as any)?.id;
  const activated =
    orderId === undefined
      ? { code: 'NO_ORDER', data: null }
      : await invokeTool(hotSession, 'activate_work_order', {
          workOrderId: orderId,
          operatorId: 'W-1',
          machineId: 'row_crop_tractor_150',
        });

  const advanced = await invokeTool(hotSession, 'advance_one_day', {});
  const after = hotSession.run.state;
  const worker = after.labour?.workers?.find((w) => w.id === 'W-1');
  week.push({
    day,
    tMaxC: tMax,
    heatFactor: heatInjuryFactor(tMax),
    safetyHeatFactor: (safetyBefore.data as any)?.heatFactor,
    exposureHeatFactor: (exposureBefore.data as any)?.exposure?.heatFactor,
    activation: { code: activated.code, data: activated.data },
    startOrder: { code: started.code, data: started.data },
    advanceCode: advanced.code,
    clockAfter: after.clock,
    workerFatigue: worker?.fatigue,
    workerInjury: worker?.injury ?? null,
    workerIllness: worker?.illness ?? null,
    cashCents: after.finance.cashCents,
    incidents: after.safety?.incidents ?? 0,
    safetyNotices: after.notices
      .filter((notice) =>
        ['WORKER_INJURY', 'WORKER_COMP_CLAIM', 'SAFETY_INCIDENT', 'WORKER_ILLNESS'].includes(
          notice.code,
        ),
      )
      .map((notice) => ({ code: notice.code, day: notice.day, message: notice.message })),
    orders: after.workOrders.map((order) => ({
      id: order.id,
      status: order.status,
      progressPct: order.progressPct,
      pausedReason: order.pausedReason ?? null,
    })),
  });
}

// ---------- seeded-draw reachability on this seed ----------
const drawReachability = ['W-1', 'W-2', 'W-3', 'W-4'].map((workerId) => {
  let minInjuryDraw = 2;
  let minInjuryDay = 0;
  let minErgonomicDraw = 2;
  let minErgonomicDay = 0;
  let injuryHits = 0;
  let ergonomicHits = 0;
  for (let day = 1; day <= 365; day++) {
    const injuryDraw = uniform(
      seed,
      'labor',
      day,
      rngPhaseCoordinate(0, 'night', 'injury', workerId),
      0,
    );
    const ergonomicDraw = uniform(
      seed,
      'labor',
      day,
      rngPhaseCoordinate(0, 'night', 'ergonomic', workerId),
      0,
    );
    if (injuryDraw < minInjuryDraw) {
      minInjuryDraw = injuryDraw;
      minInjuryDay = day;
    }
    if (ergonomicDraw < minErgonomicDraw) {
      minErgonomicDraw = ergonomicDraw;
      minErgonomicDay = day;
    }
    const tMax = weatherForRunDay({ seed, climate: run.state.climate, yearIndex: 0, day }).tMaxC;
    const maxIncident = safetyIncidentRate(false, 0.0002, 100, 0.35) * heatInjuryFactor(tMax);
    const maxErgonomic = ergonomicInjuryRate(18, 100, 0.2, false);
    if (injuryDraw < maxIncident) injuryHits += 1;
    if (ergonomicDraw < maxErgonomic) ergonomicHits += 1;
  }
  return {
    workerId,
    minInjuryDraw,
    minInjuryDay,
    minErgonomicDraw,
    minErgonomicDay,
    maxHazardInjuryHits: injuryHits,
    maxHazardErgonomicHits: ergonomicHits,
  };
});

// ---------- owner-workload comparison on the same hot day ----------
const ownerSession = createSession({ ...run, state: stateAt(145, prep.run.state) });
const ownerBefore = await invokeTool(ownerSession, 'get_worker_exposure', { workerId: 'W-owner' });
const ownerOrder = await invokeTool(ownerSession, 'start_work_order', {
  operation: 'till',
  fieldId: 'F-001',
});
const ownerOrderId = (ownerOrder.data as any)?.id;
const ownerActivate = await invokeTool(ownerSession, 'activate_work_order', {
  workOrderId: ownerOrderId,
  operatorId: 'W-owner',
  machineId: 'row_crop_tractor_150',
});
await invokeTool(ownerSession, 'advance_one_day', {});
const ownerAfter = await invokeTool(ownerSession, 'get_worker_exposure', { workerId: 'W-1' });

const out = {
  seed,
  hotWeekStartDay: 145,
  startCashCents,
  endCashCents: hotSession.run.state.finance.cashCents,
  cashDeltaCents: hotSession.run.state.finance.cashCents - startCashCents,
  totalIncidents: hotSession.run.state.safety?.incidents ?? 0,
  workerInjuries: hotSession.run.state.notices
    .filter((notice) => notice.code === 'WORKER_INJURY')
    .map((notice) => notice.message),
  week,
  ownerWorkload: {
    ownerActivate: { code: ownerActivate.code, data: ownerActivate.data },
    before: (ownerBefore.data as any)?.capacity?.ownerHours,
    after: (ownerAfter.data as any)?.capacity?.ownerHours,
    orders: ownerSession.run.state.workOrders.map((order) => ({
      id: order.id,
      status: order.status,
      operatorId: order.operatorId,
      progressPct: order.progressPct,
    })),
  },
  drawReachability,
  maxHazardRates: {
    incidentAt41C: safetyIncidentRate(false, 0.0002, 100, 0.35) * heatInjuryFactor(41),
    ergonomicAt18h: ergonomicInjuryRate(18, 100, 0.2, false),
  },
};

console.log(JSON.stringify(out, null, 2));
