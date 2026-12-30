/**
 * Seed-1 probe (stage 3 / state mutation): perform real state-mutating calls
 * that produce a notice, a work-order change and a cash movement, and record
 * the before/after state so the delta read can be reconciled.
 * Run: bun prompt_results/agent-extra-readiness/observability/observation-delta-integrity/probes/probe-03-state-mutation.seed1.ts
 */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
  sessionState,
} from '../../../../../src/farmbench/runner/dispatcher.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const run = await createRun({ seed, catalog });
const session = createSession(run);

const before: any = await invokeTool(session, 'get_observation', {});
const order: any = await invokeTool(session, 'order_input', {
  product: 'seed-corn',
  quantity: 400,
});
const workOrder: any = await invokeTool(session, 'start_work_order', {
  fieldId: 'F-001',
  operation: 'till',
});
const after: any = await invokeTool(session, 'get_observation', {});
const st = sessionState(session);

console.log(JSON.stringify({
  seed,
  before: {
    noticeCount: before.data?.noticeCount,
    workOrderCount: before.data?.workOrderCount,
    cashCents: before.data?.finance?.cashCents,
    navCents: before.data?.finance?.navCents,
  },
  actions: {
    order_input: { ok: order.ok, code: order.code, id: order.data?.id, amountCents: order.data?.amountCents, dueDay: order.data?.dueDay },
    start_work_order: { ok: workOrder.ok, code: workOrder.code, id: workOrder.data?.id, operation: workOrder.data?.operation, status: workOrder.data?.status },
  },
  after: {
    noticeCount: after.data?.noticeCount,
    notices: (after.data?.notices ?? []).map((n: any) => ({ id: n.id, code: n.code, message: n.message, enablingTool: n.enablingTool })),
    workOrderCount: after.data?.workOrderCount,
    workOrders: (after.data?.workOrders ?? []).map((w: any) => ({ id: w.id, operation: w.operation, status: w.status })),
    cashCents: after.data?.finance?.cashCents,
    navCents: after.data?.finance?.navCents,
  },
  state: {
    noticesLength: st.notices.length,
    workOrdersLength: st.workOrders.length,
    cashCents: st.finance.cashCents,
  },
  didMutate: {
    noticeAdded: (after.data?.notices ?? []).length > (before.data?.notices ?? []).length,
    workOrderAdded: (after.data?.workOrders ?? []).length > (before.data?.workOrders ?? []).length,
    cashMoved: after.data?.finance?.cashCents !== before.data?.finance?.cashCents,
  },
}, null, 2));
