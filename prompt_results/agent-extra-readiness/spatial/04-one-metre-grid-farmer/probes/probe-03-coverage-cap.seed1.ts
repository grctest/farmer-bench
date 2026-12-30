/**
 * Fixed-seed probe 3 — 1 m coverage mask cap and visible degradation (seed 1).
 * Creates a zoned till order on the 40-acre F-001 (200 x 809 m = 161,800 1 m
 * cells) at cellM 1, 5 and the default 10, advances each through the live
 * scheduler, and records whether the cap fallback fires and whether the agent
 * can see it.
 * Run: bun prompt_results/agent-extra-readiness/spatial/04-one-metre-grid-farmer/probes/probe-03-coverage-cap.seed1.ts
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import {
  createSession,
  invokeTool,
} from '../../../../../src/farmbench/runner/dispatcher.ts';
import {
  WORK_ORDER_MASK_CELL_CAP,
  coverageGridForOrder,
  workOrderCoverageNote,
} from '../../../../../src/farmbench/engine/scheduler/work-orders.ts';
import { buildObservation } from '../../../../../src/farmbench/engine/observe.ts';

const seed = '1';
const catalog = await loadCatalogBundle();

async function runCase(input: {
  label: string;
  cellM?: number;
  zones?: string[];
  zoneId?: string;
}) {
  const run = await createRun({ seed, catalog });
  const session = createSession(run);
  const state = () => session.run.state;
  const field = state().fields[0]!;

  // Attach the chisel plow to the 150 hp tractor so a till order can activate.
  const configured: any = await invokeTool(session, 'configure_machine', {
    machineId: 'row_crop_tractor_150',
    attachmentId: 'chisel_plow_12ft',
  });

  const started: any = await invokeTool(session, 'start_work_order', {
    operation: 'till',
    fieldId: field.id,
    ...(input.zones === undefined ? {} : { zones: input.zones }),
    ...(input.zoneId === undefined ? {} : { zoneId: input.zoneId }),
    ...(input.cellM === undefined ? {} : { cellM: input.cellM }),
  });
  const orderId =
    started.data?.workOrderId ?? started.data?.work_order_id ?? started.data?.id;
  const afterStart = state().workOrders.find((o) => o.id === orderId);
  const gridAtCreate =
    afterStart === undefined ? null : coverageGridForOrder(afterStart as any);

  const activated: any = await invokeTool(session, 'activate_work_order', {
    workOrderId: orderId,
    machineId: 'row_crop_tractor_150',
    operatorId: 'W-owner',
  });

  const phaseTrace: Array<Record<string, unknown>> = [];
  for (let step = 0; step < 4; step += 1) {
    if (session.reflectionPhase) {
      await invokeTool(session, 'end_day', {});
    }
    const res: any = await invokeTool(session, 'end_phase', {});
    const current = state().workOrders.find((o) => o.id === orderId);
    phaseTrace.push({
      step,
      code: res.code,
      day: state().clock.day,
      phase: state().clock.phase,
      status: current?.status ?? null,
      progressPct: current?.progressPct ?? null,
      maskDetail: current?.coverage?.maskDetail ?? null,
      doneRuns: current?.coverage?.doneRuns?.length ?? null,
    });
  }

  const current = state().workOrders.find((o) => o.id === orderId);
  const notices = state().notices.filter(
    (notice) => notice.code === 'WORK_ORDER_MASK_FALLBACK',
  );
  const observation: any = buildObservation(state(), { catalog });
  const observedOrder = ((observation?.workOrders ?? []) as any[]).find(
    (o) => o.id === orderId,
  );

  return {
    label: input.label,
    cellMArg: input.cellM ?? null,
    zonesArg: input.zones ?? (input.zoneId === undefined ? null : [input.zoneId]),
    configureCode: configured.code,
    startCode: started.code,
    activateCode: activated.code,
    orderId,
    orderCellM: current?.coverage?.cellM ?? null,
    gridAtCreateCells: gridAtCreate?.cells ?? null,
    gridAtCreateIsNull: gridAtCreate === null,
    finalStatus: current?.status ?? null,
    finalProgressPct: current?.progressPct ?? 0,
    finalMaskDetail: current?.coverage?.maskDetail ?? null,
    finalDoneRuns: current?.coverage?.doneRuns?.length ?? null,
    finalDoneAcres: current?.coverage?.doneAcres ?? null,
    coverageNote: current === undefined ? null : workOrderCoverageNote(current),
    observationCoverageNote: observedOrder?.coverageNote ?? null,
    fallbackNoticeCount: notices.length,
    fallbackNoticeSample: notices[0]?.message ?? null,
    observationNoticeHasFallback: JSON.stringify(
      observation?.notices ?? [],
    ).includes('WORK_ORDER_MASK_FALLBACK'),
    phaseTrace,
  };
}

const cases = [
  await runCase({ label: 'whole-field-1m', zones: ['Z-01', 'Z-02'], cellM: 1 }),
  await runCase({ label: 'whole-field-5m', zones: ['Z-01', 'Z-02'], cellM: 5 }),
  await runCase({ label: 'whole-field-default-10m', zones: ['Z-01', 'Z-02'] }),
  await runCase({ label: 'one-zone-1m', zoneId: 'Z-01', cellM: 1 }),
];

console.log(
  JSON.stringify(
    {
      seed,
      WORK_ORDER_MASK_CELL_CAP,
      field: { id: 'F-001', acres: 40, widthM: 200, lengthM: 809, cellsAt1m: 161800 },
      cases,
    },
    null,
    2,
  ),
);
