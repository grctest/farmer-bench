/**
 * Probe 6 — System wiring + fixed-seed 365-day evidence. seed 1.
 * Drives a full season through the public dispatcher with the owner bound to
 * field work (no hired payroll: profitability is out of scope for this lens).
 * Reports settled work and operator/clock evidence.
 */
import { createRun, stateHash } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import { CANONICAL_SYSTEM_ORDER } from '../../../../src/farmbench/engine/tick.ts';
import { standardSystemNames } from '../../../../src/farmbench/engine/systems.ts';
import { daylightHoursForRunDay } from '../../../../src/farmbench/core/calendar.ts';

const out: Record<string, unknown> = {};
out.wiring = {
  canonicalOrderHasScheduler: (CANONICAL_SYSTEM_ORDER as readonly string[]).includes('scheduler'),
  standardSystemNamesHasScheduler: (standardSystemNames() as readonly string[]).includes('scheduler'),
};

const run = await createRun({ seed: '1' });
const session = createSession(run);
const st = () => session.run.state;

const start = await invokeTool(session, 'start_work_order', {
  operation: 'till', field_id: st().fields[0]?.id ?? 'F-001', acres: 4,
});
const created = st().workOrders.at(-1);
const machine = st().machinery.machines.find((m: any) =>
  (m.capabilities ?? []).includes('till') && m.condition > 0 && !m.outOfService,
) ?? st().machinery.machines[0];
const act = await invokeTool(session, 'activate_work_order', {
  id: created?.id, machine_id: machine?.machineId, operator: 'W-owner',
});
out.firstOrder = {
  createCode: start.code, activateCode: act.code,
  id: created?.id, operator: st().workOrders.find((o: any) => o.id === created?.id)?.operatorId ?? null,
};

let days = 0;
let endFail: string | null = null;
for (let day = 0; day < 365; day += 1) {
  const adv = await invokeTool(session, 'advance_one_day', {});
  days += 1;
  if (!adv.ok) { endFail = adv.code ?? 'UNKNOWN'; break; }
}
out.year = {
  daysAdvanced: days,
  endFail,
  finalClock: st().clock,
  finalStateHash: stateHash(st()),
  workOrders: st().workOrders.slice(0, 5).map((o: any) => ({
    id: o.id, operation: o.operation, status: o.status, operatorId: o.operatorId,
  })),
  completedCount: st().workOrders.filter((o: any) => o.status === 'complete').length,
  daylightAtEnd: Math.round(daylightHoursForRunDay(st().clock.day) * 100) / 100,
  gatingNotices: st().notices
    .filter((n: any) => ['OPERATOR_EXHAUSTED', 'WORK_ORDER_PAUSED', 'CROP_SETTLEMENT_FAILED'].includes(n.code))
    .slice(-4)
    .map((n: any) => ({ code: n.code, message: n.message })),
};

console.log(JSON.stringify(out, null, 2));
