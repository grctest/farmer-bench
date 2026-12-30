/**
 * Fixed-seed dispatcher + night-tick probe (seed 1), stage 3 (decay): does
 * PARASITE_DECAY_PER_REST_DAY lower the load on rest days, does a long rest
 * reach the published floor, and does a rotation gift rest days?
 *
 * Run: bun prompt_results/agent-environmental-readiness-v2/graze-rest-parasite-load-farmer/probes/probe-decay.seed1.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';
import { createLivestockSystem } from '../../../../src/farmbench/engine/livestock.ts';
import {
  PARASITE_DECAY_PER_REST_DAY,
  PARASITE_LOAD_FLOOR,
} from '../../../../src/farmbench/engine/grazing.ts';

const seed = '1';
const out: Record<string, unknown> = {
  seed,
  PARASITE_DECAY_PER_REST_DAY,
  PARASITE_LOAD_FLOOR,
};
const run = await createRun({ seed });
const session = createSession(run);
const call = (name: string, args: Record<string, unknown> = {}) =>
  invokeTool(session, name, args);
const paddock = (s: any, id: string) =>
  (s.run.state.paddocks ?? []).find((p: any) => p.id === id);

await call('assign_pasture', { fieldId: 'F-001', acres: 40 });
await call('establish_paddock', { fieldId: 'F-001', acres: 20, paddockId: 'P-1' });
await call('establish_paddock', { fieldId: 'F-001', acres: 20, paddockId: 'P-2' });
await call('buy_livestock', { speciesId: 'sheep', head: 20, housing: 'range' });
await call('create_housing', { kind: 'pasture', capacityHead: 80, name: 'Sheep paddock' });
await call('move_herd', { herdId: 'H-002', housingId: 'HSG-1', paddockId: 'P-1' });
await call('graze_paddock', { paddockId: 'P-1', herdId: 'H-002', days: 7 });
out.afterGraze = {
  P1Load: paddock(session, 'P-1')?.parasiteLoad,
  P1Rest: paddock(session, 'P-1')?.restDays,
};

// Occupied paddock: nightly ticks must not decay the load or raise the rest clock.
const system = createLivestockSystem(run.catalog.animals);
let occupiedState: any = session.run.state;
const occupiedTrace: number[] = [];
for (let day = 1; day <= 10; day += 1) {
  occupiedState = {
    ...occupiedState,
    clock: { yearIndex: 0, day, phase: 'night', ticks: day * 4 - 1 },
  };
  occupiedState = system.run(occupiedState, {
    completedClock: occupiedState.clock,
    seed,
  });
  occupiedTrace.push(
    (occupiedState.paddocks ?? []).find((p: any) => p.id === 'P-1')?.parasiteLoad,
  );
}
out.occupiedTenNights = {
  loadAfter: occupiedTrace[occupiedTrace.length - 1],
  restDaysAfter: (occupiedState.paddocks ?? []).find((p: any) => p.id === 'P-1')?.restDays,
  trace: occupiedTrace,
};

// Advance one day (herd still occupying P-1, so no decay), then vacate P-1 with
// the public rotate_pasture and inspect the instant rest gift.
const next = await call('advance_one_day', {});
out.advanceOneDay = { code: next.code, data: next.data };
const rotate = await call('rotate_pasture', { herdId: 'H-002', toPaddockId: 'P-2' });
out.rotate = { code: rotate.code, data: rotate.data };
out.vacatedInstantly = {
  P1Load: paddock(session, 'P-1')?.parasiteLoad,
  P1Rest: paddock(session, 'P-1')?.restDays,
  expectedSevenDayDecay: Number(
    (0.35 * PARASITE_DECAY_PER_REST_DAY ** 7).toFixed(6),
  ),
};

// Nightly rest from the rotated state: step 90 nights through the real
// livestock system and record the decay trace and the floor.
let restingState: any = session.run.state;
const trace: { day: number; load: number; restDays: number }[] = [];
let floorDay: number | null = null;
for (let day = 2; day <= 90; day += 1) {
  restingState = {
    ...restingState,
    clock: { yearIndex: 0, day, phase: 'night', ticks: day * 4 - 1 },
  };
  restingState = system.run(restingState, {
    completedClock: restingState.clock,
    seed,
  });
  const p1 = (restingState.paddocks ?? []).find((p: any) => p.id === 'P-1') as any;
  trace.push({ day, load: p1?.parasiteLoad, restDays: p1?.restDays });
  if (floorDay === null && p1?.parasiteLoad === PARASITE_LOAD_FLOOR) floorDay = day;
}
out.floorReachedDay = floorDay;
out.finalP1 = {
  load: trace[trace.length - 1]?.load,
  restDays: trace[trace.length - 1]?.restDays,
};
out.decayTraceSample = [
  trace[0],
  trace[1],
  trace[6],
  trace[13],
  trace[20],
  trace[40],
  trace[60],
  trace[80],
  trace[trace.length - 1],
];
out.instantGiftDays = 7;
out.geometricMatches =
  Math.abs((trace[0]?.load ?? 0) - 0.244 * PARASITE_DECAY_PER_REST_DAY) < 1e-6;
out.neverBelowFloor = trace.every((point) => (point.load ?? 0) >= PARASITE_LOAD_FLOOR);

console.log(JSON.stringify(out, null, 2));
