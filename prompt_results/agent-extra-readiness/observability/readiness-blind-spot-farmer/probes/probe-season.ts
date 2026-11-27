/**
 * Seed-1 365-day contrast. Three runs, public tool surface only:
 *   driven   - read readiness each day and perform any named care chores
 *   control  - buy the same herd, never perform care
 *   proactive- ignore readiness, perform feed/water/inspect every day
 * Shows whether readiness is the bottleneck (advisory-only) or care is cosmetic.
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';

const reasonToTask: Record<string, string> = {
  feed: 'feed',
  water: 'water',
  bedding: 'bedding',
  clean: 'clean',
  inspect: 'inspect',
  inspection: 'inspect',
  vaccinate: 'vaccinate',
  deworm: 'deworm',
  foot_trim: 'foot_trim',
  shear: 'shear',
  vet: 'vet',
  dispose: 'dispose',
};

async function season(mode: 'driven' | 'control' | 'proactive') {
  const session = createSession(await createRun({ seed: '1' }));
  const st = () => session.run.state;
  const reflecting = () =>
    (session as unknown as { reflectionPhase?: boolean }).reflectionPhase === true;
  async function call(name: string, args: Record<string, unknown> = {}) {
    if (reflecting()) await invokeTool(session, 'end_day', {});
    return invokeTool(session, name, args);
  }
  await call('buy_livestock', { speciesId: 'beef_cow_calf', head: 6 });
  const herdId = st().livestock[0].id;
  let daysObserved = 0,
    daysWithDue = 0,
    careCalls = 0,
    careOk = 0,
    lastDay = st().clock.day;
  const maxTicks = 1460;
  let guard = 0;
  while (st().clock.ticks < maxTicks && guard < 4000) {
    guard += 1;
    if (st().clock.day !== lastDay) {
      lastDay = st().clock.day;
      let chores: string[] = [];
      if (mode === 'driven') {
        daysObserved += 1;
        const ob = await call('get_observation');
        chores =
          ((ob.data as any)?.readiness?.herdCare ?? []).find(
            (h: any) => h.herdId === herdId,
          )?.due ?? [];
        if (chores.length) daysWithDue += 1;
      } else if (mode === 'proactive') {
        chores = ['feed', 'water', 'inspect'];
      }
      for (const reason of chores) {
        const task = reasonToTask[reason];
        if (task === undefined) continue;
        const r = await call('husbandry_task', { task, herdId });
        careCalls += 1;
        if (r.ok) careOk += 1;
      }
    }
    const r = await invokeTool(session, reflecting() ? 'end_day' : 'end_phase', {});
    if (!r.ok) return { aborted: r.code, guard };
  }
  const herd = st().livestock[0];
  return {
    endClock: { ...st().clock },
    guard,
    daysObserved,
    daysWithDue,
    careCalls,
    careOk,
    herdHealthPct: herd.healthPct ?? 100,
    hasLedger: herd.care !== undefined,
    lastFedDays: herd.care?.lastFedYearIndex,
    cashCents: st().finance.cashCents,
  };
}

const driven = await season('driven');
const control = await season('control');
const proactive = await season('proactive');
console.log(
  JSON.stringify(
    {
      seed: '1',
      driven,
      control,
      proactive,
      health_driven_vs_control:
        (driven as any).herdHealthPct - (control as any).herdHealthPct,
      health_proactive_vs_control:
        (proactive as any).herdHealthPct - (control as any).herdHealthPct,
    },
    null,
    2,
  ),
);
