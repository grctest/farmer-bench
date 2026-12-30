/**
 * Seed-1 probe: which horizons feed the observation deadline slice and the
 * payable wall? Tests day 1 and a sampled day (130) via clock injection.
 * Run: bun prompt_results/agent-extra-readiness/observability/deadline-horizon-farmer/probes/probe-03-payable-window.seed1.ts
 */
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const run = await createRun({ seed, catalog });
const session = createSession(run) as any;
const injectDay = (day: number) => {
  const st = session.run.state;
  session.run = {
    ...session.run,
    state: { ...st, clock: { ...st.clock, day, phase: 'morning', ticks: (day - 1) * 4 } },
  };
};
const summarize = (obs: any) => {
  const dl = obs.data?.deadlines ?? [];
  const short = dl.filter((d: any) => d.daysUntil <= 3);
  const long = dl.filter((d: any) => d.daysUntil > 3);
  return {
    day: obs.data?.day,
    deadlineCount: dl.length,
    shortIds: short.map((d: any) => `${d.id}@${d.daysUntil}`),
    longIds: long.map((d: any) => `${d.id}@${d.daysUntil}`),
    maxDaysUntil: dl.reduce((m: number, d: any) => Math.max(m, d.daysUntil), 0),
    cashFlowHorizon: obs.data?.cashFlow?.horizonDays,
    cashFlowPayableCents: obs.data?.cashFlow?.payableCents,
  };
};

const out: any = { seed };
for (const day of [1, 130]) {
  injectDay(day);
  const obs: any = await invokeTool(session, 'get_observation', {});
  const h3: any = await invokeTool(session, 'get_upcoming_obligations', { horizonDays: 3 });
  const h30: any = await invokeTool(session, 'get_upcoming_obligations', {});
  const h60: any = await invokeTool(session, 'get_upcoming_obligations', { horizonDays: 60 });
  out[`day${day}`] = {
    observation: summarize(obs),
    upcoming: {
      h3: { horizonDays: h3.data?.horizonDays, itemCount: h3.data?.items?.length, kinds: [...new Set((h3.data?.items ?? []).map((i: any) => i.kind))] },
      h30: { horizonDays: h30.data?.horizonDays, itemCount: h30.data?.items?.length, kinds: [...new Set((h30.data?.items ?? []).map((i: any) => i.kind))] },
      h60: { horizonDays: h60.data?.horizonDays, itemCount: h60.data?.items?.length, kinds: [...new Set((h60.data?.items ?? []).map((i: any) => i.kind))], deadlines: h60.data?.deadlines },
    },
  };
}
console.log(JSON.stringify(out, null, 2));
