/**
 * Fixed-seed (seed 1) public-tool-surface probe: create a 1 m zoned till order
 * on F-001 through `start_work_order`, activate it, let the scheduler run and
 * observe the cell-cap fallback notice + coverage note + sealed order state.
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';

const run = await createRun({ seed: '1' });
const session = createSession(run);
const report: Record<string, unknown> = {};
const advance = async () => {
  const ep: any = await invokeTool(session, 'end_phase');
  if (ep.code === 'PHASE_NOT_ALLOWED') await invokeTool(session, 'end_day');
};
const machineOf = (id: string) =>
  session.run.state.machinery.machines.find((m: any) => m.machineId === id) as any;
const orderOf = (id: string) =>
  session.run.state.workOrders.find((o: any) => o.id === id) as any;

const obs0: any = await invokeTool(session, 'get_observation');
const field0 = (obs0.data as any).fields.find((f: any) => f.id === 'F-001');
report.orientation = {
  fieldZones: field0.zones?.map((z: any) => ({ id: z.id, acres: z.acres })),
  coverageKeysInField: Object.keys(field0).filter((k) => /coverage|mask|cell/i.test(k)),
  workOrdersBefore: session.run.state.workOrders.length,
};

for (const m of session.run.state.machinery.machines) {
  if ((m as any).laidUp) await invokeTool(session, 'draw_machine_from_layup', { machineId: (m as any).machineId });
}
await invokeTool(session, 'repair_machine', { machineId: 'row_crop_tractor_150', conditionGain: 45, express: true });
for (let i = 0; i < 12 && machineOf('row_crop_tractor_150').outOfService === true; i += 1) await advance();

let booked: any = null;
for (let i = 0; i < 40 && !booked; i += 1) {
  const obs: any = await invokeTool(session, 'get_observation');
  const field = (obs.data as any).fields.find((x: any) => x.id === 'F-001');
  if (field.sprayStop?.workWindowCode === 'OK' && session.run.state.clock.phase === 'morning') {
    const res: any = await invokeTool(session, 'start_work_order', {
      operation: 'till', fieldId: 'F-001', zones: ['Z-01', 'Z-02'], cellM: 1,
    });
    if (res.code === 'OK') booked = res;
  }
  if (!booked) await advance();
}
report.booking = booked === null ? null : {
  code: booked.code, id: booked.data.id, coverage: booked.data.coverage, zones: booked.data.zones,
};
if (booked !== null) {
  const wid = booked.data.id;
  for (const mid of ['row_crop_tractor_150', 'chisel_plow_12ft']) {
    if (machineOf(mid)?.laidUp) await invokeTool(session, 'draw_machine_from_layup', { machineId: mid });
  }
  const act: any = await invokeTool(session, 'activate_work_order', {
    workOrderId: wid, machineId: 'row_crop_tractor_150', attachmentId: 'chisel_plow_12ft', operatorId: 'W-owner',
  });
  report.activation = act.code;
  for (let i = 0; i < 40; i += 1) {
    if (orderOf(wid).status === 'complete') break;
    await advance();
  }
  const order = orderOf(wid);
  const notices: any = await invokeTool(session, 'get_notices');
  const capNotices = (notices.data as any[]).filter((n: any) => n.code === 'WORK_ORDER_MASK_FALLBACK');
  const raw: any = await invokeTool(session, 'get_work_orders');
  const rawOrder = (raw.data as any[]).find((x: any) => x.id === wid);
  report.final = {
    status: order.status,
    progressPct: order.progressPct,
    doneAcres: order.coverage?.doneAcres,
    doneRuns: order.coverage?.doneRuns?.length ?? null,
    maskDetail: order.coverage?.maskDetail ?? null,
    committedZones: order.committedZones ?? null,
    capNoticeCount: capNotices.length,
    capNoticeMessages: capNotices.map((n: any) => n.message),
    rawMaskDetail: rawOrder?.coverage?.maskDetail ?? null,
  };
}
console.log(JSON.stringify(report, null, 2));
