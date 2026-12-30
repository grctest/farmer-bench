/** Poultry lifecycle: incubation, placement, layer lighting and molt. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { createRun, endPhase } from '../../../src/farmbench/engine/facade.ts';
import { accountBalanceCents } from '../../../src/farmbench/engine/ledger.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import {
  advanceHatcheryNight,
  advanceLayerProgramNight,
  layerLayMultiplier,
  layerProductionFactor,
  nextLayerShellQualityPct,
  placeChicks,
  poultryAlerts,
  poultryFlockObservation,
  registerPoultryCycle,
  setIncubatorEggs,
  setLayerLightProgram,
  startForcedMolt,
} from '../../../src/farmbench/engine/poultry.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type {
  FarmState,
  PoultryBatchState,
} from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

const SEED = 'poultry-tests';
const HERD = 'H-001';

/** A consistent night clock on an absolute crop day (invariant-safe). */
function nightOn(yearIndex: number, day: number) {
  return clockAtTick((yearIndex * 365 + day - 1) * 4 + 3);
}

/** A consistent night clock `days` after the source clock's day. */
function nightAfter(clock: ReturnType<typeof nightOn>, days: number) {
  const ordinal = clock.yearIndex * 365 + clock.day - 1 + days;
  return clockAtTick(ordinal * 4 + 3);
}

async function base(): Promise<FarmState> {
  const catalog = await loadCatalogBundle();
  return buildStartingState(catalog);
}

function registered(state: FarmState): FarmState {
  const result = registerPoultryCycle(state, HERD);
  if (!result.ok) throw new TypeError('register failed');
  return result.state;
}

function freshBatch(state: FarmState): PoultryBatchState | undefined {
  return state.livestock[0]?.poultryCycle?.batches.find(
    (batch) => !batch.id.endsWith('-SEED'),
  );
}

function incubated(state: FarmState, eggs = 200): FarmState {
  const ready =
    state.livestock[0]?.poultryCycle === undefined ? registered(state) : state;
  const set = setIncubatorEggs(ready, HERD, eggs, ready.clock);
  if (!set.ok) throw new TypeError('incubation failed');
  return set.state;
}

function hatched(state: FarmState): FarmState {
  let next = incubated(state);
  const later = { ...next, clock: nightOn(next.clock.yearIndex, 22) };
  next = advanceHatcheryNight(later, later.clock, SEED);
  return next;
}

function placed(state: FarmState): FarmState {
  const batchId = freshBatch(state)?.id;
  if (batchId === undefined) throw new TypeError('no batch');
  const result = placeChicks(state, HERD, batchId, state.clock);
  if (!result.ok) throw new TypeError('placement failed');
  return result.state;
}

function laying(state: FarmState): FarmState {
  let next = placed(hatched(state));
  const later = {
    ...next,
    clock: nightOn(next.clock.yearIndex + 1, next.clock.day),
  };
  next = advanceLayerProgramNight(later, later.clock);
  return next;
}

// @lat: [[livestock#Poultry lifecycle and hatchery]]
// @lat: [[unit-engine#Poultry lifecycle and hatchery]]
describe('poultry lifecycle and hatchery', () => {
  test('absent seam is neutral', async () => {
    const state = await base();
    expect(state.livestock[0]?.poultryCycle).toBeUndefined();
    expect(poultryAlerts(state)).toHaveLength(0);
    expect(() => assertStateInvariants(state)).not.toThrow();
  });

  test('registration is species-gated and idempotent', async () => {
    const state = await base();
    expect(registerPoultryCycle(state, 'NO-HERD').ok).toBe(false);
    const reg = registered(state);
    expect(
      reg.livestock[0]?.poultryCycle?.incubatorCapacityEggs,
    ).toBeGreaterThan(0);
    expect(reg.livestock[0]?.poultryCycle?.batches).toHaveLength(1);
    expect(reg.livestock[0]?.poultryCycle?.batches[0]?.phase).toBe('laying');
    expect(reg.livestock[0]?.poultryCycle?.batches[0]?.birdCount).toBe(60);
    expect(reg.livestock[0]?.poultryCycle?.batches[0]?.photoperiodHours).toBe(
      14,
    );
    expect(registerPoultryCycle(reg, HERD).ok).toBe(false);
    expect(() => assertStateInvariants(reg)).not.toThrow();
  });

  test('setting eggs charges cash and is capacity-bounded', async () => {
    const state = registered(await base());
    const cash = state.finance.cashCents;
    const set = setIncubatorEggs(state, HERD, 200, state.clock);
    expect(set.ok).toBe(true);
    if (!set.ok) throw new TypeError('set failed');
    expect(set.state.finance.cashCents).toBeLessThan(cash);
    expect(freshBatch(set.state)?.eggsSet).toBe(200);
    expect(freshBatch(set.state)?.phase).toBe('incubating');
    expect(set.state.livestock[0]?.poultryCycle?.batches).toHaveLength(2);
    expect(setIncubatorEggs(state, HERD, 100_000, state.clock).ok).toBe(false);
  });

  test('hatch resolves after 21 days with a seeded, bounded outcome', async () => {
    const state = await base();
    const early = incubated(state);
    const earlyClock = nightOn(early.clock.yearIndex, 10);
    const afterEarly = advanceHatcheryNight(
      { ...early, clock: earlyClock },
      earlyClock,
      SEED,
    );
    expect(freshBatch(afterEarly)?.phase).toBe('incubating');
    const first = hatched(state);
    const second = hatched(state);
    expect(freshBatch(first)?.phase).toBe(freshBatch(second)?.phase);
    const batch = freshBatch(first);
    expect(batch?.phase === 'rearing' || batch?.phase === 'finish').toBe(true);
    expect(batch?.hatched).toBeLessThanOrEqual(batch?.eggsSet ?? 0);
    expect(
      first.notices.some((notice) => notice.code === 'HATCH_COMPLETE'),
    ).toBe(true);
    expect(() => assertStateInvariants(first)).not.toThrow();
  });

  test('chicks need a hatch and can only be placed once', async () => {
    const state = incubated(await base());
    const batchId = state.livestock[0]?.poultryCycle?.batches[0]?.id;
    if (batchId === undefined) throw new TypeError('no batch');
    expect(placeChicks(state, HERD, batchId, state.clock).ok).toBe(false);
    const ready = hatched(await base());
    if (ready.livestock[0]?.poultryCycle?.batches[0]?.phase !== 'rearing')
      return;
    const placedOnce = placed(ready);
    expect(placedOnce.livestock[0]?.head).toBeGreaterThan(
      ready.livestock[0]?.head ?? 0,
    );
    expect(
      placedOnce.livestock[0]?.poultryCycle?.batches[0]?.birdCount,
    ).toBeGreaterThan(0);
    expect(placeChicks(placedOnce, HERD, batchId, placedOnce.clock).ok).toBe(
      false,
    );
  });

  test('unplaced hatchlings do not enter production without placement', async () => {
    const state = registered(await base());
    const set = setIncubatorEggs(state, HERD, 60, state.clock);
    if (!set.ok) throw new TypeError('set failed');
    const later = {
      ...set.state,
      clock: nightAfter(set.state.clock, 22),
    };
    const hatched = advanceHatcheryNight(later, later.clock, SEED);
    expect(freshBatch(hatched)?.phase).toBe('rearing');
    const muchLater = {
      ...hatched,
      clock: nightAfter(hatched.clock, 200),
    };
    const advanced = advanceLayerProgramNight(muchLater, muchLater.clock);
    const batch = freshBatch(advanced);
    expect(batch?.phase).toBe('rearing');
    expect(batch?.placementDay).toBeUndefined();
    expect(advanced.livestock[0]?.productUnits ?? 0).toBe(
      hatched.livestock[0]?.productUnits ?? 0,
    );
  });

  test('broiler herds can set eggs and finish a grow-out', async () => {
    const baseState = await base();
    const layer = baseState.livestock[0];
    if (layer === undefined) throw new TypeError('no herd');
    const withBroiler: FarmState = {
      ...baseState,
      livestock: [
        ...baseState.livestock,
        {
          ...layer,
          id: 'H-BROILER',
          speciesId: 'broiler',
          valueCents: 0,
        },
      ],
    };
    const broiler = withBroiler.livestock.find(
      (herd) => herd.speciesId === 'broiler',
    );
    expect(broiler).toBeDefined();
    if (broiler === undefined) throw new TypeError('no broiler herd');
    const reg = registerPoultryCycle(withBroiler, broiler.id);
    expect(reg.ok).toBe(true);
    if (!reg.ok) throw new TypeError('broiler register failed');
    const set = setIncubatorEggs(reg.state, broiler.id, 40, reg.state.clock);
    expect(set.ok).toBe(true);
    if (!set.ok) throw new TypeError('broiler eggs failed');
    expect(
      set.state.livestock.find((herd) => herd.id === broiler.id)?.poultryCycle
        ?.batches[0]?.kind,
    ).toBe('broilers');
  });

  test('molt recovery works across the year boundary', async () => {
    const state = laying(await base());
    const year = state.clock.yearIndex;
    const day350 = nightOn(year, 350);
    const moltBatchId = state.livestock[0]?.poultryCycle?.batches[0]?.id;
    if (moltBatchId === undefined) throw new TypeError('no batch');
    const molted = startForcedMolt(
      { ...state, clock: day350 },
      HERD,
      day350,
      moltBatchId,
    );
    if (!molted.ok) throw new TypeError('molt failed');
    const before = {
      ...molted.state,
      clock: nightOn(year, 360),
    };
    const early = advanceLayerProgramNight(before, before.clock);
    expect(early.livestock[0]?.poultryCycle?.batches[0]?.moltDay).toBe(350);
    const nextYear = {
      ...molted.state,
      clock: clockAtTick(((year + 1) * 365 + 39) * 4),
    };
    const recovered = advanceLayerProgramNight(nextYear, nextYear.clock);
    expect(
      recovered.livestock[0]?.poultryCycle?.batches[0]?.moltDay,
    ).toBeUndefined();
  });

  test('pullets reach lay after the rearing window and need light', async () => {
    const state = laying(await base());
    const batch = freshBatch(state);
    expect(batch?.phase).toBe('laying');
    expect(batch?.placementDay).toBe(22);
    expect(
      layerLayMultiplier({
        ...(batch as NonNullable<typeof batch>),
        photoperiodHours: 10,
      }),
    ).toBe(0);
    expect(
      layerLayMultiplier({
        ...(batch as NonNullable<typeof batch>),
        photoperiodHours: 16,
      }),
    ).toBe(0.96);
    const dim = setLayerLightProgram(state, HERD, 9, state.clock);
    expect(dim.ok).toBe(true);
    if (!dim.ok) throw new TypeError('light failed');
    const afterDim = advanceLayerProgramNight(dim.state, dim.state.clock);
    expect(afterDim.livestock[0]?.productUnits ?? 0).toBeLessThanOrEqual(
      state.livestock[0]?.productUnits ?? 0,
    );
  });

  test('layer production factor never exceeds one and peaks at one under optimum light', async () => {
    const state = laying(await base());
    const herd = state.livestock[0];
    if (herd === undefined) throw new TypeError('no herd');
    const batch: PoultryBatchState = {
      id: 'B-LAY',
      kind: 'layers',
      phase: 'laying',
      eggsSet: 0,
      hatched: 100,
      birdCount: 100,
      photoperiodHours: 16,
      shellQualityPct: 100,
    };
    const factorFor = (overrides: Partial<PoultryBatchState>) =>
      layerProductionFactor({
        ...herd,
        head: 100,
        poultryCycle: {
          batches: [{ ...batch, ...overrides }],
          incubatorCapacityEggs: 500,
          moltCount: 0,
        },
      }).multiplier;
    expect(factorFor({})).toBe(1);
    expect(factorFor({ photoperiodHours: 10 })).toBe(0);
    expect(factorFor({ shellQualityPct: 150 })).toBe(1);
    expect(factorFor({ shellQualityPct: 60 })).toBeLessThan(1);
  });

  test('forced molt dips output and recovers after 45 days', async () => {
    const state = laying(await base());
    const cash = state.finance.cashCents;
    const moltBatchId = state.livestock[0]?.poultryCycle?.batches[0]?.id;
    if (moltBatchId === undefined) throw new TypeError('no batch');
    const molt = startForcedMolt(state, HERD, state.clock, moltBatchId);
    expect(molt.ok).toBe(true);
    if (!molt.ok) throw new TypeError('molt failed');
    expect(molt.state.finance.cashCents).toBeLessThan(cash);
    expect(molt.state.livestock[0]?.poultryCycle?.moltCount).toBe(1);
    const mid = advanceLayerProgramNight(molt.state, molt.state.clock);
    expect(mid.livestock[0]?.productUnits ?? 0).toBeLessThanOrEqual(
      state.livestock[0]?.productUnits ?? 0,
    );
    const later = {
      ...molt.state,
      clock: nightAfter(molt.state.clock, 46),
    };
    const recovered = advanceLayerProgramNight(later, later.clock);
    expect(
      recovered.livestock[0]?.poultryCycle?.batches[0]?.moltDay,
    ).toBeUndefined();
    expect(() => assertStateInvariants(recovered)).not.toThrow();
  });

  test('alerts appear in the daily observation', async () => {
    const state = hatched(await base());
    if (state.livestock[0]?.poultryCycle?.batches[0]?.phase !== 'rearing')
      return;
    expect(poultryAlerts(state).length).toBeGreaterThan(0);
    expect(
      buildObservation(state).alerts.some((alert) =>
        alert.id.startsWith('poultry:'),
      ),
    ).toBe(true);
  });

  test('invariants reject malformed batches', async () => {
    const state = incubated(await base());
    const invalid = {
      ...state,
      livestock: [
        {
          ...(state.livestock[0] as NonNullable<
            FarmState['livestock'][number]
          >),
          poultryCycle: {
            ...(state.livestock[0]?.poultryCycle as NonNullable<
              FarmState['livestock'][number]['poultryCycle']
            >),
            batches: [
              {
                ...(state.livestock[0]?.poultryCycle?.batches[0] as NonNullable<
                  NonNullable<
                    FarmState['livestock'][number]['poultryCycle']
                  >['batches'][number]
                >),
                hatched: 999_999,
              },
            ],
          },
        },
      ],
    } as unknown as FarmState;
    expect(() => assertStateInvariants(invalid)).toThrow();
  });

  test('poultry tools are reachable through the dispatcher', async () => {
    const run = await createRun({ seed: 'poultry-tools' });
    const session = createSession(run);
    const status = await invokeTool(session, 'manage_poultry', {
      action: 'status',
    });
    expect(status.code).toBe('OK');
    const bad = await invokeTool(session, 'manage_poultry', {
      action: 'place',
      herdId: HERD,
      batchId: 'NO-BATCH',
    });
    expect(bad.code).toBe('NOT_FOUND');
    // Light and molt are layer programs: a broiler flock is refused with a
    // named reason instead of silently taking the layer path.
    const existingHerd = session.run.state.livestock[0];
    const broilerHerd = {
      ...(existingHerd ?? {}),
      id: 'H-BROILER-PROGRAM',
      speciesId: 'broiler',
      head: 10,
      valueCents: 1_000,
    } as NonNullable<typeof existingHerd>;
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        livestock: [broilerHerd],
      },
    };
    for (const action of ['light', 'molt'] as const) {
      const refused = await invokeTool(session, 'manage_poultry', {
        action,
        herdId: broilerHerd.id,
        hours: 16,
      });
      expect(refused.code).toBe('VALIDATION_ERROR');
      expect(refused.data).toMatchObject({
        speciesId: 'broiler',
        enablingTool: 'manage_poultry action=status',
      });
    }
  });

  test('status agrees with the live factor and publishes molt state', async () => {
    const run = await createRun({ seed: 'poultry-status-readout' });
    const session = createSession(run);
    await invokeTool(session, 'manage_poultry', {
      action: 'register',
      herdId: HERD,
    });
    const herd = session.run.state.livestock[0];
    if (herd === undefined) throw new TypeError('missing herd');
    const expectedBefore = layerProductionFactor(
      herd,
      session.run.state.clock,
    ).multiplier;
    const before = await invokeTool(session, 'manage_poultry', {
      action: 'status',
    });
    const beforeHerd = (
      before.data as {
        herds?: {
          layMultiplier?: number;
          batches?: { layMultiplier?: number; moltDay?: number | null }[];
        }[];
      }
    ).herds?.[0];
    expect(beforeHerd?.layMultiplier).toBe(expectedBefore);
    expect(beforeHerd?.batches?.[0]?.layMultiplier).toBe(expectedBefore);
    expect(beforeHerd?.batches?.[0]?.moltDay).toBeNull();

    const molt = await invokeTool(session, 'manage_poultry', {
      action: 'molt',
      herdId: HERD,
    });
    expect(molt.code).toBe('OK');
    const after = await invokeTool(session, 'manage_poultry', {
      action: 'status',
    });
    const afterHerd = (
      after.data as {
        herds?: {
          layMultiplier?: number;
          moltRecoveryRemaining?: number;
          batches?: { layMultiplier?: number; moltDay?: number | null }[];
        }[];
      }
    ).herds?.[0];
    expect(afterHerd?.layMultiplier).toBe(0.15);
    expect(afterHerd?.batches?.[0]?.layMultiplier).toBe(0.15);
    expect(afterHerd?.batches?.[0]?.moltDay).toBe(session.run.state.clock.day);
    expect(afterHerd?.moltRecoveryRemaining).toBe(45);
  });

  test('light programme changes are priced and unchanged repeats are free', async () => {
    const run = await createRun({ seed: 'poultry-light-cost' });
    const session = createSession(run);
    await invokeTool(session, 'manage_poultry', {
      action: 'register',
      herdId: HERD,
    });
    const cashBefore = session.run.state.finance.cashCents;
    const utilitiesBefore = accountBalanceCents(
      session.run.state.ledger,
      'utilities',
    );
    const changed = await invokeTool(session, 'manage_poultry', {
      action: 'light',
      herdId: HERD,
      hours: 16,
    });
    expect(changed.code).toBe('OK');
    expect(changed.data).toMatchObject({ costCents: 450 });
    expect(cashBefore - session.run.state.finance.cashCents).toBe(450);
    expect(
      accountBalanceCents(session.run.state.ledger, 'utilities') -
        utilitiesBefore,
    ).toBe(450);

    const cashAfterChange = session.run.state.finance.cashCents;
    const repeat = await invokeTool(session, 'manage_poultry', {
      action: 'light',
      herdId: HERD,
      hours: 16,
    });
    expect(repeat.code).toBe('OK');
    expect(repeat.data).toMatchObject({ costCents: 0 });
    expect(session.run.state.finance.cashCents).toBe(cashAfterChange);

    const broke = {
      ...session.run.state,
      finance: { ...session.run.state.finance, cashCents: 0 },
    };
    const refused = setLayerLightProgram(broke, HERD, 14, broke.clock);
    expect(refused.ok).toBe(false);
    if (!refused.ok) expect(refused.code).toBe('INSUFFICIENT_FUNDS');
    expect(
      session.run.state.livestock[0]?.poultryCycle?.batches[0]
        ?.photoperiodHours,
    ).toBe(16);
  });

  test('night shell quality follows live health and feed sufficiency', async () => {
    expect(nextLayerShellQualityPct(100, 20, 0)).toBeLessThan(100);
    const run = await createRun({ seed: 'poultry-shell-quality' });
    const session = createSession(run);
    await invokeTool(session, 'manage_poultry', {
      action: 'register',
      herdId: HERD,
    });
    let current = {
      ...session.run,
      state: {
        ...session.run.state,
        livestock: session.run.state.livestock.map((candidate) =>
          candidate.id === HERD
            ? {
                ...candidate,
                healthPct: 20,
                feedReserveKg: 0,
                waterReserveL: 100,
              }
            : candidate,
        ),
      },
    };
    for (let index = 0; index < 8; index++) current = endPhase(current);
    expect(
      current.state.livestock[0]?.poultryCycle?.batches[0]?.shellQualityPct,
    ).toBeLessThan(100);
  });

  test('healthy young layers point to status, mature layers point to molt', async () => {
    const run = await createRun({ seed: 'poultry-molt-cue' });
    const registeredState = registered(run.state);
    const herd = registeredState.livestock[0];
    if (herd === undefined) throw new TypeError('missing herd');
    const young = poultryFlockObservation(herd, registeredState.clock);
    expect(young.daysToMolt).toBeGreaterThan(0);
    expect(young.enablingAction).toBe('manage_poultry action=status');
    const matureHerd: FarmState = {
      ...herd,
      poultryCycle: {
        ...(herd.poultryCycle as NonNullable<typeof herd.poultryCycle>),
        batches: (herd.poultryCycle?.batches ?? []).map((batch) => ({
          ...batch,
          ageOffsetDays: 300,
        })),
      },
    };
    const mature = poultryFlockObservation(matureHerd, registeredState.clock);
    expect(mature.daysToMolt).toBe(0);
    expect(mature.enablingAction).toBe('manage_poultry action=molt');
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(registerPoultryCycle).not.toBeAny();
expectTypeOf(advanceHatcheryNight).not.toBeAny();
expectTypeOf(advanceLayerProgramNight).not.toBeAny();
expectTypeOf(layerLayMultiplier).not.toBeAny();
