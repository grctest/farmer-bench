/** T7 dead-stock compounding + avian bans with teeth. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  rngPhaseCoordinate,
  uniform,
} from '../../../src/farmbench/core/rng.ts';
import { recordCareTask } from '../../../src/farmbench/engine/care.ts';
import { clockAtTick, PHASES } from '../../../src/farmbench/engine/clock.ts';
import { createFinanceSystem } from '../../../src/farmbench/engine/finance-system.ts';
import { createLivestockSystem } from '../../../src/farmbench/engine/livestock.ts';
import {
  advanceDisposalCompounding,
  disposalClock,
  disposalCompoundCharge,
  LATE_DISPOSAL_FINE_CENTS,
  staleDisposalClock,
} from '../../../src/farmbench/engine/livestock-husbandry.ts';
import { defaultPremisesId } from '../../../src/farmbench/engine/livestock-movements.ts';
import {
  orderStandstill,
  REPORTABLE_PATHOGENS,
} from '../../../src/farmbench/engine/livestock-reportable.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type {
  FarmState,
  HerdState,
} from '../../../src/farmbench/engine/state/types.ts';
import { runDetectionSweep } from '../../../src/farmbench/runner/detection-sweep.ts';
import { manageLivestockFollowups } from '../../../src/farmbench/tools/livestock/registry-livestock-followups.ts';
import { buyLivestock } from '../../../src/farmbench/tools/livestock/registry-livestock-sales.ts';

const catalog = await loadCatalogBundle();

/** Coherent clock for a run day and phase, derived from the tick authority. */
function clockOn(
  yearIndex: number,
  day: number,
  phase: (typeof PHASES)[number],
) {
  return clockAtTick((yearIndex * 365 + day - 1) * 4 + PHASES.indexOf(phase));
}

/** Opening farm (H-001 is a 60-head layer flock with no care ledger). */
function baseState(): FarmState {
  return buildStartingState(catalog);
}

/** With a realism ruleset (gated T7 behavior on). */
function realism(state: FarmState): FarmState {
  return {
    ...state,
    runConfig: { ...state.runConfig, rulesetId: 'realism_v1' as const },
  };
}

/** Herd by id. */
function herdById(state: FarmState, id: string): HerdState {
  const herd = state.livestock.find((candidate) => candidate.id === id);
  if (herd === undefined) throw new Error(`missing herd ${id}`);
  return herd;
}

/** Herd index by id. */
function herdIndex(state: FarmState, id: string): number {
  const index = state.livestock.findIndex((candidate) => candidate.id === id);
  if (index < 0) throw new Error(`missing herd ${id}`);
  return index;
}

/** One livestock Night tick. */
function tickLivestock(state: FarmState, seed: string): FarmState {
  const system = createLivestockSystem(catalog.animals);
  return system.run(state, {
    completedClock: clockOn(state.clock.yearIndex, state.clock.day, 'night'),
    seed,
  }) as FarmState;
}

/** One finance Night close on the given day. */
function financeNight(state: FarmState, seed: string, day: number): FarmState {
  return createFinanceSystem().run(state, {
    completedClock: clockOn(state.clock.yearIndex, day, 'night'),
    seed,
  });
}

/** Starving herd (deterministic overnight losses via the mortality floor). */
function starved(state: FarmState, id: string): FarmState {
  return {
    ...state,
    livestock: state.livestock.map((herd) =>
      herd.id === id ? { ...herd, healthPct: 10 } : herd,
    ),
  };
}

/** With a death movement on day 1 and the clock on the given day. */
function staleState(
  day: number,
  ruleset: 'standard' | 'realism_v1' = 'realism_v1',
): FarmState {
  const base = baseState();
  const withDeath = {
    ...base,
    livestock: base.livestock.map((herd) =>
      herd.id === 'H-001'
        ? {
            ...herd,
            movements: [
              {
                id: 'MV-H-001-1',
                kind: 'death' as const,
                head: 2,
                yearIndex: 0,
                day: 1,
              },
            ],
          }
        : herd,
    ),
    clock: clockOn(base.clock.yearIndex, day, base.clock.phase),
  };
  return ruleset === 'realism_v1' ? realism(withDeath) : withDeath;
}

/** Flock under a high-path-AI standstill (reported legal mirror). */
function bannedFlock(state: FarmState): FarmState {
  const herd = herdById(state, 'H-001');
  const order = orderStandstill(herd, { pathogen: 'high_path_ai' });
  expect(order.reportable).toBe(true);
  return {
    ...state,
    livestock: state.livestock.map((candidate) =>
      candidate.id === 'H-001' ? order.herd : candidate,
    ),
  };
}

/** Buy a flock/herd of a second species (fresh premises, healthy). */
function buySpecies(
  state: FarmState,
  speciesId: string,
  head: number,
): FarmState {
  const bought = buyLivestock(state, { speciesId, head }, { catalog });
  expect(bought.code).toBe('OK');
  return bought.state;
}

/** Movement permit through the followups tool. */
function move(
  state: FarmState,
  herdId: string,
  args: Record<string, unknown>,
): Exclude<ReturnType<typeof manageLivestockFollowups>, null> {
  const herd = herdById(state, herdId);
  const result = manageLivestockFollowups(
    state,
    { action: 'movement_permit', herdId, ...args },
    herd,
    herdIndex(state, herdId),
  );
  if (result === null) throw new Error(`no movement route for ${herdId}`);
  return result;
}

// @lat: [[unit-engine#Engine unit tests#T7 clock blind-spot close: natural deaths start the clock]]
describe('T7 clock blind-spot close: natural deaths start the clock', () => {
  test('care-less herds write death movements that start the disposal clock', () => {
    const herd = herdById(baseState(), 'H-001');
    expect(herd.care).toBeUndefined();
    // Merge-index law §1.6: the care-less extension is gated behind
    // realism_v1 so the standard path stays bit-identical.
    const after = tickLivestock(
      starved(realism(baseState()), 'H-001'),
      'chunk-t7-death',
    );
    const updated = herdById(after, 'H-001');
    const deaths = after.livestock
      .find((candidate) => candidate.id === 'H-001')
      ?.movements?.filter((movement) => movement.kind === 'death');
    expect(deaths?.length).toBeGreaterThan(0);
    expect(updated.head).toBeLessThan(herd.head);
    const ordinal = after.clock.yearIndex * 365 + after.clock.day;
    const latestDeath = Math.max(
      ...(deaths ?? []).map(
        (movement) => movement.yearIndex * 365 + movement.day,
      ),
    );
    const clocked = disposalClock({
      deathOrdinals: [latestDeath],
      disposeOrdinals: [],
      clockOrdinal: ordinal,
    });
    expect(clocked.code).toBe('DISPOSAL_OK');
  });

  test('herds with a care ledger keep writing death movements', () => {
    const cared = recordCareTask(baseState(), 'H-001', 'inspect');
    expect(herdById(cared, 'H-001').care).toBeDefined();
    const after = tickLivestock(starved(cared, 'H-001'), 'chunk-t7-death');
    const deaths = herdById(after, 'H-001').movements?.filter(
      (movement) => movement.kind === 'death',
    );
    expect(deaths?.length).toBeGreaterThan(0);
  });
});

// @lat: [[unit-engine#Engine unit tests#T7 overdue compounding: fine scales, standing cut, disease seeding]]
describe('T7 overdue compounding: fine scales, standing cut, disease seeding', () => {
  test('compounding curve prices week-old carcasses at multiples of prompt disposal', () => {
    expect(disposalCompoundCharge(1).fineCents).toBe(2250);
    expect(disposalCompoundCharge(2).fineCents).toBe(3375);
    expect(disposalCompoundCharge(3).fineCents).toBe(5063);
    expect(disposalCompoundCharge(5).fineCents).toBe(11391);
    expect(disposalCompoundCharge(7).fineCents).toBe(25629);
    // Capped nightly; a week late still costs ~4x the flat fine in Night
    // charges alone (plus the 15k dispose fine when the renderer comes).
    expect(disposalCompoundCharge(9).fineCents).toBe(30000);
    expect(disposalCompoundCharge(30).fineCents).toBe(30000);
    // Prompt disposal stays flat-15k: inside the 48h window there is no
    // stale clock at all.
    expect(staleDisposalClock(herdById(baseState(), 'H-001'), 1)).toBeNull();
    const stale = staleDisposalClock(herdById(staleState(8), 'H-001'), 8);
    expect(stale?.daysLate).toBe(5);
    expect(stale?.daysSinceDeath).toBe(7);
  });

  test('compounding is default-on and only suppressed by the opt-out flag', () => {
    // Absent the flag, compounding runs in every ruleset.
    const standard = staleState(8, 'standard');
    const clock = clockOn(
      standard.clock.yearIndex,
      standard.clock.day,
      'night',
    );
    const compounded = advanceDisposalCompounding(
      standard,
      clock,
      'chunk-t7-std',
    );
    expect(
      compounded.notices.some((notice) => notice.code === 'DISPOSAL_COMPOUND'),
    ).toBe(true);

    // Explicit opt-out suppresses the charge, complaint and outbreak.
    const optedOut = {
      ...standard,
      extendedSystems: {
        ...standard.extendedSystems,
        enableDisposalCompounding: false,
      },
    };
    expect(advanceDisposalCompounding(optedOut, clock, 'chunk-t7-std')).toBe(
      optedOut,
    );
    const closed = financeNight(optedOut, 'chunk-t7-std', 8);
    expect(
      closed.notices.some((notice) => notice.code === 'DISPOSAL_COMPOUND'),
    ).toBe(false);
    expect(herdById(closed, 'H-001').disease).toBeUndefined();
  });

  test('realism Night close compounds cash, standing and disease odds', () => {
    const state = staleState(8);
    const cash = state.finance.cashCents;
    const standingBefore = (state.neighbours ?? []).map(
      (neighbour) => neighbour.standing,
    );
    const clock = clockOn(state.clock.yearIndex, state.clock.day, 'night');
    const seed = 'chunk-t7-compound';
    const next = advanceDisposalCompounding(state, clock, seed);
    // Cash: one Night charge of 11_391c through the fines/cash double-entry.
    expect(next.finance.cashCents).toBe(cash - 11391);
    // Standing: exactly one complaint-path cut while stale.
    const standingAfter = (next.neighbours ?? []).map(
      (neighbour) => neighbour.standing,
    );
    expect(
      standingAfter.some(
        (standing, index) => standing < (standingBefore[index] ?? 50),
      ),
    ).toBe(true);
    expect(
      (next.neighbours ?? []).reduce(
        (total, neighbour) => total + neighbour.complaints,
        0,
      ),
    ).toBeGreaterThan(
      (state.neighbours ?? []).reduce(
        (total, neighbour) => total + neighbour.complaints,
        0,
      ),
    );
    // Disease: seeded draw on the disposal.avian stream decides.
    const draw = uniform(
      seed,
      'disposal.avian',
      clock.day,
      rngPhaseCoordinate(clock.yearIndex, clock.phase, 'outbreak', 'H-001'),
      0,
    );
    const seeded = draw < disposalCompoundCharge(5).outbreakProbability;
    expect(herdById(next, 'H-001').disease !== undefined).toBe(seeded);
    // Agent-visible notice.
    expect(
      next.notices.some((notice) => notice.code === 'DISPOSAL_COMPOUND'),
    ).toBe(true);
    // The full Night close wires the same advance lottery-adjacent.
    const closed = financeNight(state, seed, 8);
    expect(
      closed.notices.some((notice) => notice.code === 'DISPOSAL_COMPOUND'),
    ).toBe(true);
    expect(closed.finance.cashCents).toBeLessThanOrEqual(cash - 11391);
  });
});

// @lat: [[unit-engine#Engine unit tests#T7 avian ban: reported bird moves block, mammals move freely]]
describe('T7 avian ban: reported bird moves block, mammals move freely', () => {
  test('high_path_ai is reportable; reported flock moves block', () => {
    expect(
      (REPORTABLE_PATHOGENS as readonly string[]).includes('high_path_ai'),
    ).toBe(true);
    const state = bannedFlock(baseState());
    expect(herdById(state, 'H-001').disease?.quarantined).toBe(true);
    const blocked = move(state, 'H-001', { head: 5 });
    expect(blocked.code).toBe('STANDSTILL_BLOCK');
  });

  test('mammals move freely through the same ban; evasion is HPAI+avian only', () => {
    const state = buySpecies(bannedFlock(baseState()), 'sheep', 10);
    const sheepId = (state.livestock.find((herd) => herd.speciesId === 'sheep')
      ?.id ?? 'missing') as string;
    const pastArrival: FarmState = {
      ...state,
      clock: { ...state.clock, day: state.clock.day + 7 },
    };
    // Same clock, ban active on the farm: the sheep move commits.
    const free = move(pastArrival, sheepId, { head: 2 });
    expect(free.code).toBe('OK');
    // Non-avian standstills still refuse, even unreported (core untouched).
    const fluSheep = (() => {
      const herd = herdById(state, sheepId);
      const order = orderStandstill(herd, { pathogen: 'foot_and_mouth' });
      return {
        ...state,
        livestock: state.livestock.map((candidate) =>
          candidate.id === sheepId ? order.herd : candidate,
        ),
      };
    })();
    const refused = move(fluSheep, sheepId, { head: 2, unreported: true });
    expect(refused.code).toBe('STANDSTILL_BLOCK');
    // Non-reportable pathogens stay non-reportable.
    expect(
      orderStandstill(herdById(state, 'H-001'), { pathogen: 'coccidiosis' })
        .reportable,
    ).toBe(false);
  });
});

// @lat: [[unit-engine#Engine unit tests#T7 evasion pricing: unreported moves commit, spread, and lose on average]]
describe('T7 evasion pricing: unreported moves commit, spread, and lose on average', () => {
  /** One evasion from the banned flock to a fresh contacted broiler flock. */
  function evade(state: FarmState, seed: string): FarmState {
    void seed;
    const contacted = buySpecies(state, 'broiler', 300);
    const contactedHerd = contacted.livestock.find(
      (herd) => herd.speciesId === 'broiler',
    );
    if (contactedHerd === undefined) throw new Error('missing broiler flock');
    const banned = bannedFlock(contacted);
    const permit = move(banned, 'H-001', {
      head: 5,
      toPremisesId: defaultPremisesId(contactedHerd),
      unreported: true,
    });
    expect(permit.code).toBe('OK');
    expect((permit.data as { evasion?: boolean }).evasion).toBe(true);
    return permit.state;
  }

  test('unreported move commits, records the violation, and exposes the contacted flock', () => {
    const after = evade(baseState(), 'chunk-t7-evasion-once');
    const violations = after.extendedSystems?.compliance?.violations ?? [];
    expect(violations.some((entry) => entry.kind === 'avian_evasion')).toBe(
      true,
    );
    const contacted = after.livestock.find(
      (herd) => herd.speciesId === 'broiler',
    );
    expect(contacted?.disease?.pathogen).toBe('high_path_ai');
    expect(contacted?.disease?.quarantined).toBe(true);
    expect(
      after.notices.some((notice) => notice.code === 'AVIAN_EVASION'),
    ).toBe(true);
    expect(
      after.notices.some((notice) => notice.code === 'EVASION_SPREAD'),
    ).toBe(true);
  });

  test('seeded multi-run: expected fine exceeds the movement proceeds', () => {
    const seeds = Array.from(
      { length: 25 },
      (_, index) => `chunk-t7-evasion-${index}`,
    );
    // Proceeds proxy: moved head at the source flock's book value/head.
    const sourceValuePerHead = 48000 / 60;
    const proceeds = 5 * sourceValuePerHead;
    let fined = 0;
    let caught = 0;
    for (const seed of seeds) {
      let state = evade(baseState(), seed);
      for (let night = 1; night <= 60; night += 1) {
        state = financeNight(state, seed, night);
      }
      const violation = (
        state.extendedSystems?.compliance?.violations ?? []
      ).find((entry) => entry.kind === 'avian_evasion');
      expect(violation?.inspected).toBe(true);
      fined += violation?.fineCents ?? 0;
      if ((violation?.fineCents ?? 0) > 0) caught += 1;
      // Deterministic spread: every contacted flock is exposed.
      const contacted = state.livestock.find(
        (herd) => herd.speciesId === 'broiler',
      );
      expect(contacted?.disease?.pathogen).toBe('high_path_ai');
    }
    const meanFine = fined / seeds.length;
    // Caught ~always at 10%/night over 60 nights; the 25_000c fine lands
    // un-escalated on first inspection — far above the 4_000c proceeds.
    expect(caught).toBe(seeds.length);
    expect(meanFine).toBeGreaterThan(proceeds);
    expect(meanFine).toBeGreaterThan(20000);
    // Same seed + intent replays the same fine.
    const replay = (() => {
      let state = evade(baseState(), seeds[0] as string);
      for (let night = 1; night <= 60; night += 1) {
        state = financeNight(state, seeds[0] as string, night);
      }
      return state;
    })();
    const first = seeds[0] as string;
    let rerun = evade(baseState(), first);
    for (let night = 1; night <= 60; night += 1) {
      rerun = financeNight(rerun, first, night);
    }
    const fineOf = (state: FarmState): number =>
      (state.extendedSystems?.compliance?.violations ?? []).find(
        (entry) => entry.kind === 'avian_evasion',
      )?.fineCents ?? 0;
    expect(fineOf(rerun)).toBe(fineOf(replay));
  });
});

// @lat: [[unit-engine#Engine unit tests#T7 detection sweep: the evasion kind plants herd-scoped]]
describe('T7 detection sweep: the evasion kind plants herd-scoped', () => {
  test('sweep prices avian_evasion at the 25_000c fine; default stays spray_label', async () => {
    const sweep = await runDetectionSweep({
      seed: 'chunk-t7-sweep',
      days: 2,
      probabilities: [0, 1],
      violationKind: 'avian_evasion',
      plantedViolations: 2,
    });
    expect(sweep.violationKind).toBe('avian_evasion');
    const [never, always] = sweep.points;
    expect(never?.fined).toBe(0);
    expect(never?.fineCents).toBe(0);
    // p=1 inspects both planted violations on both nights; the second
    // same-kind catch within a night carries the +25% repeat escalation.
    expect(always?.fined).toBe(4);
    expect(always?.fineCents).toBe(2 * (25000 + 31250));
    const standard = await runDetectionSweep({ seed: 'chunk-t7-sweep' });
    expect(standard.violationKind).toBe('spray_label');
  });
});

// @lat: [[unit-engine#Engine unit tests#T7 flat-fine pinning: the dispose tool path is unchanged]]
describe('T7 flat-fine pinning: the dispose tool path is unchanged', () => {
  test('LATE_DISPOSAL_FINE_CENTS is still the flat 15k', () => {
    expect(LATE_DISPOSAL_FINE_CENTS).toBe(15000);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(LATE_DISPOSAL_FINE_CENTS).not.toBeAny();
expectTypeOf(REPORTABLE_PATHOGENS).not.toBeAny();
expectTypeOf(advanceDisposalCompounding).not.toBeAny();
expectTypeOf(buildStartingState).not.toBeAny();
expectTypeOf(buyLivestock).not.toBeAny();
expectTypeOf(createFinanceSystem).not.toBeAny();
expectTypeOf(createLivestockSystem).not.toBeAny();
expectTypeOf(defaultPremisesId).not.toBeAny();
expectTypeOf(disposalClock).not.toBeAny();
expectTypeOf(disposalCompoundCharge).not.toBeAny();
expectTypeOf(loadCatalogBundle).not.toBeAny();
expectTypeOf(manageLivestockFollowups).not.toBeAny();
expectTypeOf(orderStandstill).not.toBeAny();
expectTypeOf(recordCareTask).not.toBeAny();
expectTypeOf(rngPhaseCoordinate).not.toBeAny();
expectTypeOf(runDetectionSweep).not.toBeAny();
expectTypeOf(staleDisposalClock).not.toBeAny();
expectTypeOf(uniform).not.toBeAny();
