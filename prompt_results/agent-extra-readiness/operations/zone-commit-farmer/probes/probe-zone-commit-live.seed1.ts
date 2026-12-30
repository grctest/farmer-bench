/**
 * Seed-1 dispatcher probe of the live per-zone commit loop: orientation,
 * one-zone commit, observation before/after, both-zone composition, and an
 * engine retry of the final commit to prove idempotency.
 *
 * Winter repair/lay-up/refusal steps are real agent steps: the starting
 * row-crop tractor is at condition 55 and breaks down mid-order on day 1, so
 * the probe repairs it, waits for the repair tick, un-lays both tractor and
 * chisel plow, and books when the work window is open.
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../../src/farmbench/runner/dispatcher.ts';
import { applyZoneCompletion } from '../../../../../src/farmbench/engine/scheduler/zone-commit.ts';

type Session = ReturnType<typeof createSession>;

const run = await createRun({ seed: '1' });
const session = createSession(run);
const report: Record<string, unknown> = {};

const fieldOf = (s: Session) =>
  s.run.state.fields.find((field) => field.id === 'F-001')!;
const orderOf = (s: Session, id: string) =>
  s.run.state.workOrders.find((order) => order.id === id)!;

const obsField = async (s: Session) => {
  const obs: any = await invokeTool(s, 'get_observation');
  return (obs.data as any).fields.find((f: any) => f.id === 'F-001');
};

for (const machine of session.run.state.machinery.machines) {
  if ((machine as any).laidUp) {
    await invokeTool(session, 'draw_machine_from_layup', {
      machineId: (machine as any).machineId,
    });
  }
}

// ---- Orientation before any order ---------------------------------------
{
  const obs = await obsField(session);
  const orders: any = await invokeTool(session, 'get_work_orders');
  const obsText = JSON.stringify(obs);
  report.orientation = {
    zones: (obs.zones ?? []).map((zone: any) => ({
      id: zone.id,
      acres: zone.acres,
      weightSharePct: zone.weightSharePct,
    })),
    observationExposes: {
      weedRiskSeedbank: obs.weedRisk?.seedbank,
      ph: obs.ph,
      lime: obs.lime ?? null,
      stoneLoad: obs.stoneLoad,
      residueKgHaPresent: obsText.includes('residueKgHa'),
      phosphorusStratificationPresent: obsText.includes('phosphorusStratification'),
      fieldMultiplierPresent: obsText.includes('multiplier'),
      zonesPresent: Array.isArray(obs.zones),
    },
    workOrdersBefore: orders.data,
  };
}

const advance = async () => {
  const response: any = await invokeTool(session, 'end_phase');
  if (response.code === 'PHASE_NOT_ALLOWED') {
    await invokeTool(session, 'end_day');
    return 'reflection-end-day';
  }
  return response.code;
};

// Repair the row-crop tractor before booking (condition 55 breaks mid-order).
await invokeTool(session, 'repair_machine', {
  machineId: 'row_crop_tractor_150',
  conditionGain: 45,
  express: true,
});

let booked = false;
let workOrderId = '';
for (let step = 0; step < 40 && !booked; step += 1) {
  const machine: any = session.run.state.machinery.machines.find(
    (candidate) => candidate.machineId === 'row_crop_tractor_150',
  );
  if (
    machine.outOfService !== true &&
    session.run.state.clock.phase === 'morning'
  ) {
    const obs: any = await obsField(session);
    if (obs.sprayStop?.workWindowCode === 'OK') {
      const book: any = await invokeTool(session, 'start_work_order', {
        operation: 'till',
        fieldId: 'F-001',
        zones: ['Z-01', 'Z-02'],
      });
      if (book.code === 'OK') {
        booked = true;
        workOrderId = book.data.id;
        report.booking = {
          day: session.run.state.clock.day,
          tick: session.run.state.clock.ticks,
          code: book.code,
          zones: book.data.zones,
          zoneProgress: book.data.zoneProgress,
        };
        for (const machineId of ['row_crop_tractor_150', 'chisel_plow_12ft']) {
          const target: any = session.run.state.machinery.machines.find(
            (candidate) => candidate.machineId === machineId,
          );
          if (target.laidUp) {
            await invokeTool(session, 'draw_machine_from_layup', { machineId });
          }
        }
        const activated: any = await invokeTool(session, 'activate_work_order', {
          workOrderId,
          machineId: 'row_crop_tractor_150',
          attachmentId: 'chisel_plow_12ft',
          operatorId: 'W-owner',
        });
        report.activation = activated.code;
      }
    }
  }
  if (!booked) await advance();
}

report.booked = booked;

if (booked) {
  const steps: Record<string, unknown>[] = [];
  for (let index = 0; index < 30; index += 1) {
    const order: any = orderOf(session, workOrderId);
    const field: any = fieldOf(session);
    const obs = await obsField(session);
    const rawOrders: any = await invokeTool(session, 'get_work_orders');
    const rawOrder = (rawOrders.data as any[]).find(
      (entry) => entry.id === workOrderId,
    );
    steps.push({
      step: index,
      tick: session.run.state.clock.ticks,
      day: session.run.state.clock.day,
      phase: session.run.state.clock.phase,
      status: order.status,
      pausedReason: order.pausedReason ?? null,
      progressPct: Number(order.progressPct.toFixed(2)),
      zoneProgress: order.zoneProgress,
      committedZones: order.committedZones ?? null,
      rawWorkOrderCommittedZones: rawOrder?.committedZones ?? null,
      observationWeedSeedbank: obs.weedRisk?.seedbank,
      observationPh: obs.ph,
      stateWeedSeedbank: field.weedSeedbank,
      statePhosphorusStratification: field.phosphorusStratification,
      stateResidueKgHa: field.residueKgHa,
    });
    if (order.status === 'complete') break;
    await advance();
  }

  const notices: any = await invokeTool(session, 'get_notices');
  const zoneCompleteNotices = (notices.data as any[])
    .filter((notice) => notice.code === 'ZONE_COMPLETE')
    .map((notice) => notice.message);

  const order: any = orderOf(session, workOrderId);
  const finalState = session.run.state;
  const retry = applyZoneCompletion(
    finalState,
    order,
    'Z-01',
    finalState.clock,
  );

  report.liveLoop = {
    steps,
    zoneCompleteNotices,
    finalCommittedZones: order.committedZones ?? null,
    finalStatus: order.status,
    retryAfterCompletion: {
      committed: retry.committed,
      event: retry.event,
      stateSameReference: retry.state === finalState,
      orderSameReference: retry.order === order,
    },
  };
}

console.log(JSON.stringify(report, null, 2));
