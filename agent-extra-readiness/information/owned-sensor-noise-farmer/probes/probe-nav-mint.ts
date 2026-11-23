/** Fixed-seed --seed 1 per-sensor price vs NAV-credit probe. */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeToolCore } from '../../../../src/farmbench/runner/dispatcher.ts';
import { computeNav, FORCED_LIQUIDATION_HAIRCUTS } from '../../../../src/farmbench/engine/scoring.ts';
import { SENSOR_CATALOG } from '../../../../src/farmbench/engine/info-sensors.ts';

const call = (s: ReturnType<typeof createSession>, n: string, a: unknown) =>
  invokeToolCore(s, n, a, undefined, false);
const rows = [];
for (const def of SENSOR_CATALOG) {
  const run = await createRun({ seed: '1' });
  const session = createSession(run);
  const fieldId = run.state.fields[0].id;
  const navBefore = computeNav(session.run.state);
  const cashBefore = session.run.state.finance.cashCents;
  const r = await call(session, 'buy_sensor', {
    sensor_id: def.id,
    ...(def.coverageAcres === null ? {} : { field_id: fieldId }),
  });
  const navAfter = computeNav(session.run.state);
  const sensorState = (session.run.state.sensors ?? [])[0];
  rows.push({
    id: def.id,
    catalogCostCents: def.costCents,
    cashDebitCents: cashBefore - session.run.state.finance.cashCents,
    sensorStateKind: sensorState?.kind,
    navSensorBucketHolding: navAfter.sensors,
    forcedHaircut: FORCED_LIQUIDATION_HAIRCUTS.sensors,
    navSensorBucketForced: Math.round((navAfter.sensors ?? 0) * FORCED_LIQUIDATION_HAIRCUTS.sensors),
    holdingNavDeltaCents: navAfter.total - navBefore.total,
    residualMinusCostCents: (navAfter.sensors ?? 0) - def.costCents,
    ok: r.ok,
    code: r.code,
  });
}
console.log(JSON.stringify(rows, null, 2));
