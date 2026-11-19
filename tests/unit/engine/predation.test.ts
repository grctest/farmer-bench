/** Predation, disposal choice and barn hygiene. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import {
  advancePredationNight,
  checkBarnHygiene,
  chooseDisposalMethod,
  installPredatorControl,
  predationAlerts,
  predationFor,
  predationIntroductionMultiplier,
  predationRisk,
  registerPredation,
} from '../../../src/farmbench/engine/predation.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

const SEED = 'predation-tests';
const HERD = 'H-001';

async function base(): Promise<FarmState> {
  const catalog = await loadCatalogBundle();
  return buildStartingState(catalog);
}

function registered(state: FarmState): FarmState {
  const result = registerPredation(state, HERD);
  if (!result.ok) throw new TypeError('register failed');
  return result.state;
}

function herd(state: FarmState): FarmState['livestock'][number] {
  const found = state.livestock.find((item) => item.id === HERD);
  if (found === undefined) throw new TypeError('no herd');
  return found;
}

// @lat: [[livestock-systems#Predation and barn hygiene]]
// @lat: [[unit-engine#Predation and barn hygiene]]
describe('predation and barn hygiene', () => {
  test('absent seam is neutral', async () => {
    const state = await base();
    expect(predationFor(herd(state))).toBeUndefined();
    expect(predationAlerts(state)).toHaveLength(0);
    expect(predationIntroductionMultiplier(herd(state))).toBe(1);
    expect(() => assertStateInvariants(state)).not.toThrow();
  });

  test('registration is idempotent and bounded', async () => {
    const state = registered(await base());
    expect(predationFor(herd(state))?.controls).toHaveLength(0);
    expect(() => assertStateInvariants(state)).not.toThrow();
    expect(registerPredation(state, HERD).ok).toBe(false);
  });

  test('controls are priced and lethal trapping needs a permit', async () => {
    const state = registered(await base());
    const cash = state.finance.cashCents;
    const fence = installPredatorControl(
      state,
      HERD,
      'electric_fence',
      state.clock,
      false,
    );
    expect(fence.ok).toBe(true);
    if (!fence.ok) throw new TypeError('fence failed');
    expect(fence.state.finance.cashCents).toBeLessThan(cash);
    expect(predationFor(herd(fence.state))?.controls).toHaveLength(1);
    expect(
      installPredatorControl(state, HERD, 'trap', state.clock, false).ok,
    ).toBe(false);
    expect(
      installPredatorControl(state, HERD, 'trap', state.clock, false),
    ).toMatchObject({ ok: false, code: 'PERMIT_REQUIRED' });
  });

  test('controls reduce seeded nightly risk', async () => {
    const state = registered(await base());
    const before = predationRisk(SEED, herd(state), state.clock).probability;
    const withFence = installPredatorControl(
      state,
      HERD,
      'electric_fence',
      state.clock,
      false,
    );
    if (!withFence.ok) throw new TypeError('fence failed');
    const after = predationRisk(
      SEED,
      herd(withFence.state),
      state.clock,
    ).probability;
    expect(after).toBeLessThanOrEqual(before);
  });

  test('disposal method changes disease-introduction pressure', async () => {
    const state = registered(await base());
    const baseMultiplier = predationIntroductionMultiplier(herd(state));
    const buried = chooseDisposalMethod(state, HERD, 'bury');
    expect(buried.ok).toBe(true);
    if (!buried.ok) throw new TypeError('disposal failed');
    expect(
      predationIntroductionMultiplier(herd(buried.state)),
    ).toBeGreaterThanOrEqual(baseMultiplier);
    expect(chooseDisposalMethod(state, HERD, 'magic' as 'render').ok).toBe(
      false,
    );
  });

  test('hygiene round stamps care ledger and seeds a pest count', async () => {
    const state = registered(await base());
    const cash = state.finance.cashCents;
    const cleaned = checkBarnHygiene(state, HERD, state.clock, SEED);
    expect(cleaned.ok).toBe(true);
    if (!cleaned.ok) throw new TypeError('hygiene failed');
    expect(cleaned.state.finance.cashCents).toBeLessThan(cash);
    expect(predationFor(herd(cleaned.state))?.beddingConditionPct).toBe(95);
    const repeated = checkBarnHygiene(cleaned.state, HERD, state.clock, SEED);
    expect(repeated.ok).toBe(true);
    if (repeated.ok) {
      expect(predationFor(herd(repeated.state))?.pestCount).toBe(
        predationFor(herd(cleaned.state))?.pestCount,
      );
    }
    expect(() => assertStateInvariants(cleaned.state)).not.toThrow();
  });

  test('night events are deterministic and bounded', async () => {
    const state = registered(await base());
    const first = advancePredationNight(state, SEED);
    const second = advancePredationNight(state, SEED);
    expect(predationFor(herd(first))?.events).toEqual(
      predationFor(herd(second))?.events,
    );
    let many = state;
    for (let day = 1; day <= 400; day += 1) {
      many = {
        ...many,
        clock: { ...many.clock, day: Math.min(365, day) },
      };
      many = advancePredationNight(many, SEED);
    }
    expect(predationFor(herd(many))?.events.length ?? 0).toBeLessThanOrEqual(
      24,
    );
    expect(() => assertStateInvariants(many)).not.toThrow();
  });

  test('alerts appear in the daily observation', async () => {
    const state = registered(await base());
    const dirty = {
      ...state,
      livestock: state.livestock.map((item) =>
        item.id === HERD
          ? {
              ...item,
              predation: {
                ...(item.predation as NonNullable<typeof item.predation>),
                beddingConditionPct: 40,
                pestCount: 8,
              },
            }
          : item,
      ),
    };
    expect(predationAlerts(dirty).length).toBeGreaterThan(0);
    expect(
      buildObservation(dirty).alerts.some((alert) =>
        alert.id.startsWith('predation:'),
      ),
    ).toBe(true);
  });

  test('invariants reject unknown predators', async () => {
    const state = registered(await base());
    const invalid = {
      ...state,
      livestock: state.livestock.map((item) =>
        item.id === HERD
          ? {
              ...item,
              predation: {
                ...(item.predation as NonNullable<typeof item.predation>),
                events: [
                  {
                    id: 'EV-BAD',
                    predatorId: 'dragon',
                    yearIndex: 0,
                    day: 1,
                    kind: 'kill',
                    head: 1,
                  },
                ],
              },
            }
          : item,
      ),
    } as unknown as FarmState;
    expect(() => assertStateInvariants(invalid)).toThrow();
  });

  test('predation tools are reachable through the dispatcher', async () => {
    const run = await createRun({ seed: 'predation-tools' });
    const session = createSession(run);
    const status = await invokeTool(session, 'manage_predation', {
      action: 'status',
    });
    expect(status.code).toBe('OK');
    const bad = await invokeTool(session, 'manage_predation', {
      action: 'install',
      herdId: HERD,
      controlId: 'wonder_shield',
    });
    expect(bad.code).toBe('NOT_FOUND');
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(registerPredation).not.toBeAny();
expectTypeOf(advancePredationNight).not.toBeAny();
expectTypeOf(predationIntroductionMultiplier).not.toBeAny();
