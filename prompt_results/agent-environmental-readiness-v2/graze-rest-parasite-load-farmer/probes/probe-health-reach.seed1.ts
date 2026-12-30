/**
 * Fixed-seed dispatcher + night-tick probe (seed 1), stage 4 (health reach):
 * does the persisted paddock parasite load reach the herd tick (intake,
 * health, realized loss, mortality), or is it stored and never consumed?
 *
 * Run: bun prompt_results/agent-environmental-readiness-v2/graze-rest-parasite-load-farmer/probes/probe-health-reach.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';
import { createLivestockSystem } from '../../../../src/farmbench/engine/livestock.ts';
import { parasiteLoadForHerd } from '../../../../src/farmbench/engine/livestock-husbandry.ts';

const seed = '1';
const out: Record<string, unknown> = { seed };
const run = await createRun({ seed });
const session = createSession(run);
const call = (name: string, args: Record<string, unknown> = {}) =>
  invokeTool(session, name, args);

await call('assign_pasture', { fieldId: 'F-001', acres: 40 });
await call('establish_paddock', { fieldId: 'F-001', acres: 20, paddockId: 'P-1' });
await call('establish_paddock', { fieldId: 'F-001', acres: 20, paddockId: 'P-2' });
await call('buy_livestock', { speciesId: 'sheep', head: 20, housing: 'range' });
await call('create_housing', { kind: 'pasture', capacityHead: 80, name: 'Sheep paddock' });
await call('move_herd', { herdId: 'H-002', housingId: 'HSG-1', paddockId: 'P-1' });
await call('graze_paddock', { paddockId: 'P-1', herdId: 'H-002', days: 7 });

const reachableLoad = (session.run.state.paddocks ?? []).find(
  (p: any) => p.id === 'P-1',
)?.parasiteLoad as number;
const herdBefore = session.run.state.livestock.find((h: any) => h.id === 'H-002') as any;
out.reachable = {
  paddockLoad: reachableLoad,
  herdHealthPctBefore: herdBefore?.healthPct,
  readout: parasiteLoadForHerd(session.run.state, herdBefore),
};

const system = createLivestockSystem(run.catalog.animals);
const nightTick = (state: any, day: number) => {
  const clock = { yearIndex: 0, day, phase: 'night' as const, ticks: day * 4 - 1 };
  return system.run({ ...state, clock }, { completedClock: clock, seed }) as any;
};

const afterReachable = nightTick(session.run.state, 1);
const herdAfterReachable = afterReachable.livestock.find(
  (h: any) => h.id === 'H-002',
) as any;
out.reachableAfterNightTick = {
  healthPct: herdAfterReachable?.healthPct,
  conditionScore: herdAfterReachable?.conditionScore,
  realizedLossCents: herdAfterReachable?.realizedLossCents ?? 0,
  parasiteNotice: (afterReachable.notices ?? []).find(
    (n: any) => n.code === 'PADDOCK_PARASITE_LOAD',
  )?.message ?? null,
  attritionNotice: (afterReachable.notices ?? []).find(
    (n: any) => n.code === 'HERD_ATTRITION',
  )?.message ?? null,
};

// Isolated stress: same state, paddock load forced to 0.8 vs 0.0, one real
// night tick each.
const withLoad = (load: number) => ({
  ...session.run.state,
  paddocks: (session.run.state.paddocks ?? []).map((p: any) =>
    p.id === 'P-1' ? { ...p, parasiteLoad: load } : p,
  ),
});
const clean = nightTick(withLoad(0), 1);
const loaded = nightTick(withLoad(0.8), 1);
const cleanHerd = clean.livestock.find((h: any) => h.id === 'H-002') as any;
const loadedHerd = loaded.livestock.find((h: any) => h.id === 'H-002') as any;
out.stress = {
  clean: {
    healthPct: cleanHerd?.healthPct,
    realizedLossCents: cleanHerd?.realizedLossCents ?? 0,
    conditionScore: cleanHerd?.conditionScore,
    loadReadout: parasiteLoadForHerd(withLoad(0), cleanHerd),
  },
  loaded: {
    healthPct: loadedHerd?.healthPct,
    realizedLossCents: loadedHerd?.realizedLossCents ?? 0,
    conditionScore: loadedHerd?.conditionScore,
    loadReadout: parasiteLoadForHerd(withLoad(0.8), loadedHerd),
    parasiteNotice: (loaded.notices ?? []).find(
      (n: any) => n.code === 'PADDOCK_PARASITE_LOAD',
    )?.message ?? null,
    attritionNotice: (loaded.notices ?? []).find(
      (n: any) => n.code === 'HERD_ATTRITION',
    )?.message ?? null,
  },
  healthDebitPerNight: Number(
    ((cleanHerd?.healthPct ?? 100) - (loadedHerd?.healthPct ?? 100)).toFixed(4),
  ),
  loadReachesHealth: (loadedHerd?.healthPct ?? 100) < (cleanHerd?.healthPct ?? 100),
  loadReachesRealizedLoss:
    (loadedHerd?.realizedLossCents ?? 0) > (cleanHerd?.realizedLossCents ?? 0),
};

// Herd not standing on a paddock: load never reaches it (no paddockId link).
const detached = {
  ...withLoad(0.8),
  livestock: session.run.state.livestock.map((h: any) =>
    h.id === 'H-002' ? { ...h, paddockId: undefined } : h,
  ),
};
const detachedState = nightTick(detached, 1);
const detachedHerd = detachedState.livestock.find((h: any) => h.id === 'H-002') as any;
out.detachedHerdLoadReadout = parasiteLoadForHerd(detached, detachedHerd);

console.log(JSON.stringify(out, null, 2));
