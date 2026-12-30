/** Diagnostic: why a canola plant order queues on seed 1 (probe setup only). */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';

const run = await createRun({ seed: '1' });
const seeded = {
  ...run.state,
  clock: { ...run.state.clock, phase: 'morning', day: 101, ticks: 400 },
  fields: run.state.fields.map((field) => ({
    ...field,
    soil: { ...field.soil, temperatureC: 12 },
    trafficable: true,
  })),
};
const session = createSession({ ...run, state: seeded });
const state = () => session.run.state;
const show = (label: string, value: unknown) =>
  console.log(label, JSON.stringify(value));
const call = (name: string, args: Record<string, unknown> = {}) =>
  invokeTool(session, name, args) as unknown as Promise<Record<string, unknown>>;

await call('manage_bees', { action: 'establish' });
const colonyId = String(state().apiary[0]?.colony.id ?? '');
const place = await call('manage_bees', {
  action: 'place',
  colonyId,
  site: 'near_bloom',
  siteKind: 'near_bloom',
  fieldId: 'F-001',
});
show('PLACE', { code: place['code'] });

const order = await call('order_input', {
  product: 'seed-canola',
  quantity: 220,
});
show('ORDER', { code: order['code'], data: order['data'] });
// Deliver the seed on the next morning through the public dispatcher.
await call('advance_one_day');
show('INVENTORY_SEED', state().inventory.filter((l) => l.productId === 'seed-canola'));

const planter = state().machinery.machines.find(
  (m) => m.equipmentId === 'planter_8row',
);
show('MACHINES', state().machinery.machines.map((m) => ({
  machineId: m.machineId,
  equipmentId: m.equipmentId,
  condition: m.condition,
  attachments: m.attachments,
  availableDay: m.availableDay,
  deliveredDay: m.deliveredDay,
  status: m.status,
})));
const cap = await call('get_action_capacity');
show('CAPACITY', cap['data']);

const tractor = state().machinery.machines.find(
  (m) => m.equipmentId === 'row_crop_tractor_150',
);
const plant = await call('plant_field', {
  fieldId: 'F-001',
  cropId: 'canola',
  seed_units: 198,
  machine_id: tractor?.machineId,
  attachmentId: 'planter_8row',
  operator: 'W-owner',
});
show('PLANT', { code: plant['code'], data: plant['data'] });
show('ORDERS', state().workOrders.map((o) => ({
  id: o.id,
  status: o.status,
  operation: o.operation,
  machineId: o.machineId,
  operatorId: o.operatorId,
})));

const plantOrder = state().workOrders.at(-1);
if (plantOrder !== undefined) {
  const act = await call('activate_work_order', {
    orderId: plantOrder.id,
    machine_id: tractor?.machineId,
    attachmentId: 'planter_8row',
    operator: 'W-owner',
  });
  show('ACTIVATE', { code: act['code'], data: act['data'] });
}
