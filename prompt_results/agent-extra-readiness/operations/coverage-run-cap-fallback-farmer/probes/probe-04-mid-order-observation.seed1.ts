/**
 * Fixed-seed (seed 1) probe of what the agent can actually see while a
 * cell-capped order is active: coverageNote, doneAcres, fallback notice count,
 * and the terminal filter after completion.
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';

const run = await createRun({ seed: '1' });
const session = createSession(run);
const advance = async () => {
  const ep: any = await invokeTool(session, 'end_phase');
  if (ep.code === 'PHASE_NOT_ALLOWED') await invokeTool(session, 'end_day');
};
const mOf = (id: string) =>
  session.run.state.machinery.machines.find((m: any) => m.machineId === id) as any;

for (const m of session.run.state.machinery.machines) {
  if ((m as any).laidUp) await invokeTool(session, 'draw_machine_from_layup', { machineId: (m as any).machineId });
}
await invokeTool(session, 'repair_machine', { machineId: 'row_crop_tractor_150', conditionGain: 45, express: true });
for (let i = 0; i < 12 && mOf('row_crop_tractor_150').outOfService === true; i += 1) await advance();

let wid = '';
for (let i = 0; i < 40 && wid === ''; i += 1) {
  const obs: any = await invokeTool(session, 'get_observation');
  const field = (obs.data as any).fields.find((x: any) => x.id === 'F-001');
  if (field.sprayStop?.workWindowCode === 'OK' && session.run.state.clock.phase === 'morning') {
    const res: any = await invokeTool(session, 'start_work_order', { operation: 'till', fieldId: 'F-001', zones: ['Z-01', 'Z-02'], cellM: 1 });
    if (res.code === 'OK') wid = res.data.id;
  }
  if (wid === '') await advance();
}
for (const mid of ['row_crop_tractor_150', 'chisel_plow_12ft']) {
  if (mOf(mid)?.laidUp) await invokeTool(session, 'draw_machine_from_layup', { machineId: mid });
}
const act: any = await invokeTool(session, 'activate_work_order', {
  workOrderId: wid, machineId: 'row_crop_tractor_150', attachmentId: 'chisel_plow_12ft', operatorId: 'W-owner',
});
const steps: any[] = [];
if (act.code === 'OK') {
  for (let i = 0; i < 10; i += 1) {
    const order = session.run.state.workOrders.find((o: any) => o.id === wid) as any;
    const obs: any = await invokeTool(session, 'get_observation');
    const view = (obs.data as any).workOrders.find((o: any) => o.id === wid);
    const notices: any = await invokeTool(session, 'get_notices');
    const capCount = (notices.data as any[]).filter((n: any) => n.code === 'WORK_ORDER_MASK_FALLBACK').length;
    steps.push({
      step: i, day: session.run.state.clock.day, phase: session.run.state.clock.phase,
      status: order.status, progressPct: Number(order.progressPct.toFixed(1)),
      maskDetail: order.coverage?.maskDetail ?? null,
      observationHasOrder: view !== undefined,
      observationCoverageNote: view?.coverageNote ?? null,
      observationDoneAcres: view?.doneAcres ?? null,
      capNoticeCount: capCount,
    });
    if (order.status === 'complete') break;
    await advance();
  }
}
console.log(JSON.stringify({ workOrderId: wid, activation: act.code, steps }, null, 2));
