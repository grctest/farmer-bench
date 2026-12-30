/**
 * Fixed-seed (seed=1) probe: agent-facing capacity surface gaps.
 *
 * 1. activate_work_order rejects the handler-supported attachmentId argument.
 * 2. get_action_capacity publishes no binding-constraint / governing-constraint
 *    readout (crew vs machine vs implement is left to the agent to infer).
 * 3. start_work_order creates a `proposed` order that no phase tick dispatches;
 *    the agent must call activate_work_order explicitly.
 *
 * Run: bun prompt_results/agent-extra-readiness/interaction/capacity-rebind-farmer/probes/probe-04-surface-gaps.seed1.ts
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const base = await createRun({ seed, catalog });
const session = createSession({ ...base, state: structuredClone(base.state) });

const capacity = await invokeTool(session, 'get_action_capacity', {});
const capacityKeys = Object.keys((capacity.data ?? {}) as Record<string, unknown>);

await invokeTool(session, 'configure_machine', {
  machineId: 'row_crop_tractor_150',
  attachmentId: 'chisel_plow_12ft',
});
const created = await invokeTool(session, 'start_work_order', {
  operation: 'till',
  fieldId: 'F-001',
});
const orderId = (created.data as Record<string, unknown>)['id'] as string;
const createdStatus = (created.data as Record<string, unknown>)['status'];

const withAttachment = await invokeTool(session, 'activate_work_order', {
  workOrderId: orderId,
  machineId: 'row_crop_tractor_150',
  operator: 'W-owner',
  attachment_id: 'chisel_plow_12ft',
});

// Create a fresh proposed order and let one phase tick run with no activation.
const proposed = await invokeTool(session, 'start_work_order', {
  operation: 'till',
  fieldId: 'F-001',
});
const proposedId = (proposed.data as Record<string, unknown>)['id'] as string;
const beforeTick = session.run.state.workOrders.find(
  (order) => order.id === proposedId,
)?.status;
await invokeTool(session, 'end_phase', {});
const afterTick = session.run.state.workOrders.find(
  (order) => order.id === proposedId,
)?.status;

const output = {
  seed,
  capacityKeys,
  hasGoverningConstraint: capacityKeys.includes('governingConstraint'),
  hasBindingConstraint: capacityKeys.includes('bindingConstraint'),
  createdOrder: { id: orderId, status: createdStatus },
  activateWithAttachmentArg: {
    code: withAttachment.code,
    data: withAttachment.data,
  },
  proposedOrderAfterPhaseTick: {
    id: proposedId,
    beforeTick,
    afterTick,
  },
};

console.log(JSON.stringify(output, null, 2));
