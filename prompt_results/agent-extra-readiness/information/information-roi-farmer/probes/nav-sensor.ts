/** NAV bucket check after a paid sensor on seed 1. */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import { computeNav } from '../../../../src/farmbench/engine/scoring.ts';

const run = await createRun({ seed: '1' });
const session = createSession(run);
const before = computeNav(session.run.state);
const r = await invokeTool(session, 'buy_sensor', { sensor_id: 'rain_gauge', field_id: 'F-001' });
const after = computeNav(session.run.state);
console.log(JSON.stringify({
  ok: r.ok,
  costCents: 18000,
  cashBefore: before.cash,
  cashAfter: after.cash,
  navBefore: before.total,
  navAfter: after.total,
  navDelta: after.total - before.total,
  sensorsBucketBefore: before.sensors,
  sensorsBucketAfter: after.sensors,
  bucketKeys: Object.keys(after),
}, null, 2));
