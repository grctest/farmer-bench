/**
 * Fixed-seed public-dispatcher seam probe: bee + crop pollination loop (seed 1).
 *
 * The harness starts from the seed-1 opening farm and moves the clock to the
 * canola planting window (day 101, morning) with a warm seedbed so the short
 * probe can exercise the shared-input and scheduling seams without a full
 * 365-day play-through. Every tool call below goes through invokeTool.
 *
 * Run from the repository root:
 *   bun prompt_results/agent-readiness-v6/integrated-two-enterprise-farmer/probes/probe-19-beecrop-loop.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';

const run = await createRun({ seed: '1' });
const session = createSession({
  ...run,
  state: {
    ...run.state,
    clock: { ...run.state.clock, phase: 'morning', day: 101, ticks: 400 },
    fields: run.state.fields.map((field) => ({
      ...field,
      soil: { ...field.soil, temperatureC: 12 },
      trafficable: true,
    })),
  },
});
const state = () => session.run.state;
const show = (label: string, value: unknown) =>
  console.log(label, JSON.stringify(value));
const call = async (
  name: string,
  args: Record<string, unknown> = {},
): Promise<Record<string, unknown>> =>
  (await invokeTool(session, name, args)) as unknown as Record<string, unknown>;
const codeOf = (result: Record<string, unknown>) => ({
  ok: result['ok'],
  code: result['code'],
});

// 1. Establish a colony and place it near the crop field, then inspect.
const establish = await call('manage_bees', { action: 'establish' });
const colonyId = String(state().apiary[0]?.colony.id ?? '');
const placed = await call('manage_bees', {
  action: 'place',
  colonyId,
  site: 'near_bloom',
  siteKind: 'near_bloom',
  fieldId: 'F-001',
});
show('BEE_SEAM', {
  establish: codeOf(establish),
  place: codeOf(placed),
  colony: state().apiary[0]
    ? {
        id: state().apiary[0].colony.id,
        population: state().apiary[0].colony.population,
        healthPct: state().apiary[0].colony.healthPct,
        placement: state().apiary[0].placement,
        placementFactor: state().apiary[0].placementFactor,
      }
    : null,
  seam: state().apiarySeams?.[0] ?? null,
  activeDomains: state().livestock.length > 0 ? 'livestock+apiary' : 'apiary',
});

// 2. Order seed (delivered next morning), advance one day through the
//    dispatcher, then plant through the public work-order flow.
const ordered = await call('order_input', {
  product: 'seed-canola',
  quantity: 220,
});
const advanced = await call('advance_one_day');
const seedLot = state().inventory.find(
  (lot) => lot.productId === 'seed-canola' && lot.quantity > 0,
);
show('SEED_DELIVERY', {
  order: codeOf(ordered),
  requestedQuantity: (ordered['data'] as Record<string, unknown>)['requestedQuantity'],
  fulfilledQuantity: (ordered['data'] as Record<string, unknown>)['fulfilledQuantity'],
  advance: codeOf(advanced),
  day: state().clock.day,
  seedLot:
    seedLot === undefined
      ? null
      : { id: seedLot.id, quantity: seedLot.quantity, unit: seedLot.unit },
});

const plantCreated = await call('plant_field', {
  fieldId: 'F-001',
  cropId: 'canola',
  seed_units: 198,
});
show('PLANT_CREATE', {
  ...codeOf(plantCreated),
  data: plantCreated['data'],
});
const plantOrder = state().workOrders.find(
  (order) => order.operation === 'plant',
);
if (plantOrder !== undefined) {
  const activated = await call('activate_work_order', {
    orderId: plantOrder.id,
    machine_id: 'row_crop_tractor_150',
    attachmentId: 'planter_8row',
    operator: 'W-owner',
  });
  show('PLANT_ACTIVATE', {
    ...codeOf(activated),
    data: activated['data'],
  });
}

// Let the active order complete one work tick and verify the planted stand.
await call('advance_one_day');
show('PLANT_RESULT', {
  day: state().clock.day,
  stage: state().fields[0]?.cropStand?.stage ?? null,
  cropStand:
    state().fields[0]?.cropStand === undefined
      ? null
      : {
          cropId: state().fields[0].cropStand.cropId,
          stage: state().fields[0].cropStand.stage,
          acres: state().fields[0].cropStand.acres,
        },
  order: state().workOrders
    .filter((order) => order.operation === 'plant')
    .map((order) => ({
      id: order.id,
      status: order.status,
      machineId: order.machineId,
      operatorId: order.operatorId,
      configuredAttachmentId: order.configuredAttachmentId,
    })),
});

// 3. Observe both enterprises after the shared-input step.
const fieldStatus = await call('get_field_status', { fieldId: 'F-001' });
const apiaryQuality = await call('get_apiary_quality', {});
show('POST_READS', {
  field: codeOf(fieldStatus),
  apiary: codeOf(apiaryQuality),
  apiaryKeys: Object.keys((apiaryQuality['data'] ?? {}) as object),
});
