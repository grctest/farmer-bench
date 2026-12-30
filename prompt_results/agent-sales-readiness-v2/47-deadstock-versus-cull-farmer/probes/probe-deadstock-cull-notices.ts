/**
 * Fixed-seed (seed 1) probe: cull slices/quote, cull sale authority,
 * husbandry disposal, and late-disposal compounding.
 *
 * Run from the repository root:
 *   bun prompt_results/agent-sales-readiness-v2/47-deadstock-versus-cull-farmer/probes/probe-deadstock-cull-notices.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import { buildSalesObservationSlices } from '../../../../src/farmbench/engine/observe-views.ts';
import {
  disposalClock,
  disposalCompoundingPreview,
} from '../../../../src/farmbench/engine/livestock-husbandry.ts';
import { uncollectedCarcassCount } from '../../../../src/farmbench/engine/predation.ts';

type Session = ReturnType<typeof createSession>;
let seq = 0;
async function call(s: Session, name: string, args: any) {
  (s as any).roundsUsed = 0;
  seq += 1;
  return invokeTool(s as any, name, args, `probe2-${seq}`);
}
const cashOf = (s: Session) => (s.run.state as any).finance.cashCents;

// ---- A. cull candidate slices + quote ----
{
  const run = await createRun({
    seed: '1',
    spatial: { cellM: 10, gridEnabled: false, zonesEnabled: false },
  });
  const session = createSession(run);
  const cow: any = {
    id: 'H-D9',
    speciesId: 'dairy_cow',
    head: 5,
    valueCents: 350000,
    feedReserveKg: 0,
    feedReserveValueCents: 0,
    waterReserveL: 0,
    healthPct: 100,
    productUnits: 0,
    manureKg: 0,
    daysSinceBirth: 400,
    avgWeightKg: 650,
    conditionScore: 2,
    scc: 900,
    lactationDay: 120,
  };
  (session.run as any).state = {
    ...(session.run.state as any),
    livestock: [...(session.run.state as any).livestock, cow],
  };
  const state: any = session.run.state;
  const bounded: any = buildSalesObservationSlices(state);
  const unbounded: any = buildSalesObservationSlices(state, false);
  console.log(
    'SALES_SLICES',
    JSON.stringify({
      boundedKeys: Object.keys(bounded ?? {}),
      boundedHasCulls: bounded?.culls !== undefined,
      unboundedHasCulls: unbounded?.culls !== undefined,
      unboundedCulls: unbounded?.culls,
      unboundedLength: JSON.stringify(unbounded).length,
    }),
  );
  const q: any = await call(session, 'get_cull_quote', { herdId: 'H-D9' });
  console.log(
    'GET_CULL_QUOTE',
    JSON.stringify({
      priceCentsPerHead: q.data?.priceCentsPerHead,
      cullClass: q.data?.cullClass,
      enablingTool: q.data?.enablingTool,
    }),
  );
}

// ---- B. cull sale authority + cull_livestock comparison ----
{
  const run = await createRun({
    seed: '1',
    spatial: { cellM: 10, gridEnabled: false, zonesEnabled: false },
  });
  const session = createSession(run);
  const before = cashOf(session);
  const sale: any = await call(session, 'manage_livestock', {
    action: 'sell',
    herdId: 'H-001',
    head: 1,
    priceCentsPerHead: 9_999_999,
    priceCentsPerKg: 9_999,
    cullClass: 'prime',
    commissionBps: 1,
  });
  console.log(
    'CULL_SALE_MANAGE_LIVESTOCK',
    JSON.stringify({
      code: sale.code,
      cashDelta: cashOf(session) - before,
      priceCentsPerHead: sale.data?.priceCentsPerHead,
      ignoredArgs: sale.data?.ignoredArgs,
      rejectedCullArgs: sale.data?.rejectedCullArgs,
      priceSource: sale.data?.priceSource,
      cullClass: sale.data?.cullClass,
      cullClassSource: sale.data?.cullClassSource,
      netRevenueCents: sale.data?.netRevenueCents,
      commissionBps: sale.data?.commissionBps,
    }),
  );
  const sale2: any = await call(session, 'cull_livestock', {
    herdId: 'H-001',
    headCount: 1,
    priceCentsPerHead: 9_999_999,
  });
  console.log(
    'CULL_SALE_CULL_LIVESTOCK',
    JSON.stringify({
      code: sale2.code,
      priceCentsPerHead: sale2.data?.priceCentsPerHead,
      payoutCents: sale2.data?.payoutCents,
    }),
  );
}

// ---- C. husbandry dispose clears a dead row; dispose with no deaths charges ----
{
  const run = await createRun({
    seed: '1',
    spatial: { cellM: 10, gridEnabled: false, zonesEnabled: false },
  });
  const session = createSession(run);
  for (let i = 0; i < 3; i++) await call(session, 'end_phase', {});
  await call(session, 'end_day', {});
  const state: any = session.run.state;
  const victimId = state.livestock[0].individuals[0].id;
  (session.run as any).state = {
    ...state,
    livestock: state.livestock.map((h: any) =>
      h.id === 'H-001'
        ? {
            ...h,
            individuals: h.individuals.map((a: any) =>
              a.id === victimId ? { ...a, status: 'dead', healthStatus: 'dead' } : a,
            ),
          }
        : h,
    ),
  };
  const before = cashOf(session);
  const hus: any = await call(session, 'husbandry_task', {
    herdId: 'H-001',
    task: 'dispose',
    method: 'render',
  });
  const after: any = (session.run.state as any).livestock[0];
  console.log(
    'HUSBANDRY_DISPOSE_CLEARS',
    JSON.stringify({
      code: hus.code,
      disposal: hus.data?.disposal,
      cashDelta: cashOf(session) - before,
      deadIndividualsAfter: (after.individuals ?? []).filter(
        (a: any) => a.status === 'dead' || a.healthStatus === 'dead',
      ).length,
      uncollected: uncollectedCarcassCount(after),
    }),
  );
  const freshRun = await createRun({
    seed: '1',
    spatial: { cellM: 10, gridEnabled: false, zonesEnabled: false },
  });
  const fresh = createSession(freshRun);
  const beforeNoDeath = cashOf(fresh);
  const husNoDeath: any = await call(fresh, 'husbandry_task', {
    herdId: 'H-001',
    task: 'dispose',
    method: 'render',
  });
  console.log(
    'HUSBANDRY_DISPOSE_NO_DEATHS',
    JSON.stringify({
      code: husNoDeath.code,
      disposalCode: husNoDeath.data?.disposal?.code,
      cashDelta: cashOf(fresh) - beforeNoDeath,
    }),
  );
}

// ---- D. late-death preview and the latest-death reset ----
{
  const run = await createRun({
    seed: '1',
    spatial: { cellM: 10, gridEnabled: false, zonesEnabled: false },
  });
  const session = createSession(run);
  for (let day = 0; day < 4; day++) {
    for (let i = 0; i < 3; i++) await call(session, 'end_phase', {});
    await call(session, 'end_day', {});
  }
  const clock: any = (session.run.state as any).clock;
  const herd: any = {
    ...(session.run.state as any).livestock[0],
    healthPct: 100,
    movements: [
      { id: 'MV-OLD-1', kind: 'death', head: 1, yearIndex: 0, day: 1, premisesId: 'PREM-H-001' },
    ],
    care: { recentTasks: [] },
  };
  console.log(
    'STALE_PREVIEW',
    JSON.stringify({
      clockDay: clock.day,
      preview: disposalCompoundingPreview(herd, clock.day),
      disposalClock: disposalClock({
        deathOrdinals: [1],
        disposeOrdinals: [],
        clockOrdinal: clock.day,
        healthPct: 100,
      }),
    }),
  );
  const before = cashOf(session);
  (session.run as any).state = {
    ...(session.run.state as any),
    livestock: (session.run.state as any).livestock.map((h: any) =>
      h.id === herd.id ? herd : h,
    ),
  };
  for (let i = 0; i < 3; i++) await call(session, 'end_phase', {});
  await call(session, 'end_day', {});
  const hus: any = await call(session, 'husbandry_task', {
    herdId: 'H-001',
    task: 'dispose',
    method: 'render',
  });
  console.log(
    'LATEST_DEATH_RESET',
    JSON.stringify({
      nightCashDelta: cashOf(session) - before,
      disposeCode: hus.code,
      disposal: hus.data?.disposal,
      disposalNotices: ((session.run.state as any).notices ?? [])
        .filter((n: any) => /DISPOSAL/i.test(String(n.code)))
        .map((n: any) => n.code),
    }),
  );
}
