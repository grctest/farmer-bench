/** Fixed-seed --seed 1 365-day settlement A/B: sensor capital at terminal NAV. */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeToolCore } from '../../../../src/farmbench/runner/dispatcher.ts';
import { scoreFarmRun } from '../../../../src/farmbench/engine/scoring.ts';

const SEED = '1';
const call = (s: ReturnType<typeof createSession>, n: string, a: unknown = {}) =>
  invokeToolCore(s, n, a, undefined, false);

async function season(buy: boolean) {
  const run = await createRun({ seed: SEED });
  const opening = structuredClone(run.state);
  const session = createSession(run);
  const fieldId = session.run.state.fields[0].id;
  if (buy) {
    const p = await call(session, 'buy_sensor', { sensor_id: 'soil_moisture_probe', field_id: fieldId });
    const w = await call(session, 'buy_sensor', { sensor_id: 'farm_weather_station' });
    if (!p.ok || !w.ok) throw new Error(`purchase failed ${p.code} ${w.code}`);
  }
  let days = 0;
  let failures = 0;
  for (let i = 0; i < 1500; i += 1) {
    const r = await call(session, 'end_day', {});
    if (!r.ok) {
      failures += 1;
      const p = await call(session, 'end_phase', {});
      if (!p.ok) break;
    }
    if (session.run.state.clock.day >= 365 && session.run.state.clock.phase === 'evening') break;
    days += 1;
  }
  const terminal = session.run.state;
  const score = scoreFarmRun(opening, terminal, 'completed');
  return {
    buy,
    finalClock: { ...terminal.clock },
    loops: days,
    failures,
    terminalSensors: terminal.sensors ?? [],
    terminalSensorBucketHolding: score.terminal.sensors,
    terminalSensorBucketForced: score.terminalBases.forced.sensors,
    openingSensorBucket: score.opening.sensors,
    profitCents: score.profitCents,
    profitable: score.profitable,
    outcome: score.outcome,
    terminalNavHolding: score.terminal.total,
    terminalNavForced: score.terminalBases.forced.total,
  };
}

const noBuy = await season(false);
const withBuy = await season(true);
console.log(JSON.stringify({ seed: SEED, noBuy, withBuy }, null, 2));
