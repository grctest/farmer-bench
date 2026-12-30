/**
 * Fixed-seed nightly-storm probe for the storm-tile-blowout farmer lens (prompt 49).
 * Seed "5" has nine qualifying storm nights (>=25 mm rain or >=15 m/s wind).
 * The probe drives the real Agronomy tick on each storm night (the nightly roll
 * path) and uses the public dispatcher for every agent-facing read and repair.
 * Run: bun prompt_results/agent-environmental-readiness-v2/storm-tile-blowout-farmer/probes/probe-nightly-storm.seed5.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createAgronomySystem } from '../../../../src/farmbench/engine/agronomy.ts';
import { runTick } from '../../../../src/farmbench/engine/tick.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import { weatherForRunDay } from '../../../../src/farmbench/engine/weather.ts';
import type { FarmState } from '../../../../src/farmbench/engine/state/types.ts';

const out: Record<string, unknown> = {};
const seed = '5';
let run = await createRun({ seed });
let state: FarmState = run.state;
let session = createSession(run);
const invoke = (name: string, args: Record<string, unknown> = {}) =>
  invokeTool(session, name, args);

const install = await invoke('install_tile', { field_id: 'F-001' });
state = session.run.state;
run = { ...run, state };

const stormDays: number[] = [];
for (let day = 1; day <= 365; day++) {
  const w = weatherForRunDay({ seed, climate: state.climate, yearIndex: 0, day });
  if (w.precipMm >= 25 || w.windMs >= 15) stormDays.push(day);
}
const agronomy = createAgronomySystem(10);
const stormOutcomes: any[] = [];

for (const day of stormDays) {
  // Put the clock at that storm day's night phase; the Agronomy tick then
  // sees completedClock.phase === 'night' and performs the storm roll.
  state = {
    ...state,
    clock: { yearIndex: 0, day, phase: 'night' as const, ticks: (day - 1) * 4 + 3 },
  };
  run = { ...run, state };
  session = createSession(run);
  const statusBefore = await invoke('get_drainage_status', { fieldId: 'F-001' });
  state = runTick(state, [agronomy], { seed }, undefined, { validate: false });
  run = { ...run, state };
  session = createSession(run);
  const field = state.fields[0];
  const blown = field?.drainage?.tileBlowout === true;
  const statusAfter = await invoke('get_drainage_status', { fieldId: 'F-001' });
  const riskAfter = await invoke('get_drainage_risk', { fieldId: 'F-001' });
  const obs = await invoke('get_observation');
  const blowoutAlerts = ((obs.data as any)?.alerts ?? []).filter((a: any) =>
    /drainage:blowout|blowout/i.test(`${a.id} ${a.message}`),
  );
  const outcome: any = {
    day,
    blowout: blown,
    detail: field?.drainage?.tileBlowoutDetail ?? null,
    statusBefore: (statusBefore.data as any)?.fields?.[0] ?? null,
    statusAfter: (statusAfter.data as any)?.fields?.[0] ?? null,
    riskAfter: riskAfter.data,
    blowoutAlerts,
    notices: state.notices
      .filter((n) => n.code === 'TILE_BLOWOUT')
      .map((n) => ({ id: n.id, day: n.day, message: n.message })),
  };
  if (blown) {
    const cashBefore = state.finance.cashCents;
    const repair = await invoke('repair_tile', { field_id: 'F-001' });
    state = session.run.state;
    run = { ...run, state };
    const statusRepaired = await invoke('get_drainage_status', { fieldId: 'F-001' });
    outcome.repair = {
      code: repair.code,
      data: repair.data,
      cashDelta: state.finance.cashCents - cashBefore,
      statusRepaired: (statusRepaired.data as any)?.fields?.[0] ?? null,
    };
  }
  stormOutcomes.push(outcome);
}

out.seed = seed;
out.install = { code: install.code, data: install.data };
out.stormDays = stormDays;
out.stormOutcomes = stormOutcomes;
out.finalClock = state.clock;
out.finalDrainage = state.fields[0]?.drainage;
out.noticeCounts = state.notices.reduce<Record<string, number>>((acc, n) => {
  acc[n.code] = (acc[n.code] ?? 0) + 1;
  return acc;
}, {});
console.log(JSON.stringify(out, null, 2));
