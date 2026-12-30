/**
 * Fixed-seed probe (seed 1): following sensor irrigation advice through the
 * public tools when the well-capacity gate replies with a suggested depth.
 *
 * Run: bun prompt_results/agent-extra-readiness/information/owned-sensor-noise-farmer/probes/probe-sensor-irrigation-order.seed1.ts
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../../src/farmbench/runner/dispatcher.ts';

const seed = '1';
const out: Record<string, unknown> = { seed };
const run = await createRun({ seed });
const session = createSession(run);
const spot: any = await invokeTool(session, 'get_observation');
const fieldId = spot.data.fields[0].id;

const buy: any = await invokeTool(session, 'buy_sensor', {
  sensorId: 'soil_moisture_probe',
  fieldId,
});
const schedule: any = await invokeTool(session, 'schedule_irrigation', { fieldId });
const suggested = schedule.data?.suggestedMm;
const irrigate: any =
  typeof suggested === 'number'
    ? await invokeTool(session, 'irrigate_field', { fieldId, mm: suggested })
    : null;
const orders: any = await invokeTool(session, 'get_work_orders');
out.flow = {
  buy: buy.code,
  schedule: {
    code: schedule.code,
    advice: schedule.data?.advice ?? null,
    suggestedMm: suggested ?? null,
  },
  irrigateAtSuggested: irrigate
    ? { code: irrigate.code, data: irrigate.data }
    : null,
  workOrderCount: Array.isArray(orders.data)
    ? orders.data.length
    : Array.isArray(orders.data?.workOrders)
      ? orders.data.workOrders.length
      : null,
  workOrders: orders.data,
};
console.log(JSON.stringify(out, null, 2));
