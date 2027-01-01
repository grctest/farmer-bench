/** Paid consultations: fees, latency, noisy replies and usage caps. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { clockAtTick, PHASES } from '../../../src/farmbench/engine/clock.ts';
import {
  advanceConsultationNight,
  consultationAlerts,
  consultationsFor,
  isSpecialistId,
  requestConsultation,
  SPECIALISTS,
} from '../../../src/farmbench/engine/consultation.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

const SEED = 'consultation-tests';

async function base(): Promise<FarmState> {
  const catalog = await loadCatalogBundle();
  return buildStartingState(catalog);
}

function atDay(state: FarmState, yearIndex: number, day: number): FarmState {
  return {
    ...state,
    clock: clockAtTick(
      (yearIndex * 365 + day - 1) * 4 + PHASES.indexOf(state.clock.phase),
    ),
  };
}

function requested(state: FarmState, specialist = 'vet'): FarmState {
  const result = requestConsultation(
    state,
    specialist,
    'health',
    'Several cows are lame and the herd needs a diagnosis plan',
    state.clock,
  );
  if (!result.ok) throw new TypeError('request failed');
  return result.state;
}

// @lat: [[information-programs#Professional consultations]]
// @lat: [[unit-engine#Engine unit tests#Professional consultations]]
describe('professional consultations', () => {
  test('specialist vocabulary is closed', () => {
    expect(isSpecialistId('vet')).toBe(true);
    expect(isSpecialistId('union_rep')).toBe(true);
    expect(isSpecialistId('psychic')).toBe(false);
  });

  test('absent seam is neutral', async () => {
    const state = await base();
    expect(consultationsFor(state)).toHaveLength(0);
    expect(consultationAlerts(state)).toHaveLength(0);
    expect(() => assertStateInvariants(state)).not.toThrow();
  });

  test('request charges the fee and validates the brief', async () => {
    const state = await base();
    const cash = state.finance.cashCents;
    const next = requested(state);
    expect(next.finance.cashCents).toBeLessThan(cash);
    expect(consultationsFor(next)).toHaveLength(1);
    expect(consultationsFor(next)[0]?.costCents).toBe(
      SPECIALISTS.vet.costCents,
    );
    expect(
      requestConsultation(state, 'vet', 'health', 'short', state.clock).ok,
    ).toBe(false);
    expect(
      requestConsultation(
        state,
        'psychic',
        'health',
        'a long enough brief here',
        state.clock,
      ).ok,
    ).toBe(false);
  });

  test('the retained brief is bounded at the published maximum, not silently truncated', async () => {
    const state = await base();
    const longBrief = `Symptom narrative. ${'x'.repeat(5000)}`;
    const rejected = requestConsultation(
      state,
      'vet',
      'health',
      longBrief,
      state.clock,
    );
    expect(rejected.ok).toBe(false);
    if (!rejected.ok) {
      expect(rejected.code).toBe('VALIDATION_ERROR');
      expect(rejected.data).toMatchObject({ field: 'brief', maxLength: 4000 });
    }
    const fullBrief = `Symptom narrative. ${'y'.repeat(3900)}`;
    const accepted = requestConsultation(
      state,
      'vet',
      'health',
      fullBrief,
      state.clock,
    );
    expect(accepted.ok).toBe(true);
    if (!accepted.ok) throw new TypeError('request failed');
    expect(consultationsFor(accepted.state)[0]?.brief).toBe(fullBrief);
  });

  test('per-specialist cap prevents free omniscience', async () => {
    let state = await base();
    state = {
      ...state,
      finance: {
        ...state.finance,
        cashCents: state.finance.cashCents + 10_000_000,
      },
    };
    for (let index = 0; index < 6; index += 1) {
      const next = requestConsultation(
        state,
        'vet',
        'health',
        `A sufficiently detailed brief for the veterinarian, request ${index}`,
        state.clock,
      );
      expect(next.ok).toBe(true);
      if (!next.ok) throw new TypeError('request failed');
      state = next.state;
    }
    expect(
      requestConsultation(
        state,
        'vet',
        'health',
        'A sufficiently detailed brief for the veterinarian',
        state.clock,
      ).ok,
    ).toBe(false);
    expect(() => assertStateInvariants(state)).not.toThrow();
  });

  test('reply resolves only after the response delay', async () => {
    const state = requested(await base());
    const early = advanceConsultationNight(state, state.clock, SEED);
    expect(consultationsFor(early)[0]?.suggestion).toBeUndefined();
    const arrival = consultationsFor(state)[0];
    if (arrival === undefined) throw new TypeError('no consult');
    // The night before arrivalDay resolves the reply for arrivalDay morning;
    // the night of arrivalDay - 2 must still leave it pending.
    const tooEarly = atDay(
      state,
      arrival.arrivalYearIndex,
      arrival.arrivalDay - 2,
    );
    expect(
      consultationsFor(
        advanceConsultationNight(tooEarly, tooEarly.clock, SEED),
      )[0]?.suggestion,
    ).toBeUndefined();
    const due = atDay(state, arrival.arrivalYearIndex, arrival.arrivalDay - 1);
    const resolved = advanceConsultationNight(due, due.clock, SEED);
    const reply = consultationsFor(resolved)[0];
    expect(reply?.suggestion).toBeDefined();
    expect(reply?.confidence).toBeGreaterThan(0);
    expect(reply?.confidence).toBeLessThanOrEqual(1);
    expect(
      resolved.notices.some((notice) => notice.code === 'CONSULT_REPLY_READY'),
    ).toBe(true);
    expect(() => assertStateInvariants(resolved)).not.toThrow();
  });

  test('replies are deterministic and bounded by seed', async () => {
    const state = requested(await base());
    const arrival = consultationsFor(state)[0];
    if (arrival === undefined) throw new TypeError('no consult');
    const due = atDay(state, arrival.arrivalYearIndex, arrival.arrivalDay - 1);
    const first = advanceConsultationNight(due, due.clock, SEED);
    const second = advanceConsultationNight(due, due.clock, SEED);
    expect(consultationsFor(first)[0]).toEqual(consultationsFor(second)[0]);
    expect([
      'investigate',
      'treat',
      'change_plan',
      'seek_second_opinion',
      'no_action',
    ]).toContain(consultationsFor(first)[0]?.suggestion ?? '');
  });

  test('alerts feed the daily observation', async () => {
    const state = requested(await base());
    expect(consultationAlerts(state).length).toBeGreaterThan(0);
    const alert = consultationAlerts(state)[0];
    expect(alert?.specialistId).toBe('vet');
    expect(alert?.specialistLabel).toBe('Veterinarian');
    expect(alert?.topic).toBe('health');
    expect(alert?.replyState).toBe('pending');
    expect(
      buildObservation(state).alerts.some((entry) =>
        entry.id.startsWith('consult:'),
      ),
    ).toBe(true);
  });

  test('invariants reject malformed consults', async () => {
    const state = requested(await base());
    const invalid = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        consultations: {
          requests: [
            { ...consultationsFor(state)[0], specialistId: 'psychic' },
          ],
        },
      },
    } as unknown as FarmState;
    expect(() => assertStateInvariants(invalid)).toThrow();
  });

  test('a specialist rejects topics outside their scope', async () => {
    const state = await base();
    const mismatched = requestConsultation(
      state,
      'vet',
      'finance',
      'A sufficiently detailed brief about the balance sheet',
      state.clock,
    );
    expect(mismatched.ok).toBe(false);
    if (mismatched.ok) throw new TypeError('expected scope rejection');
    expect(mismatched.code).toBe('VALIDATION_ERROR');
    expect(consultationsFor(mismatched.state)).toHaveLength(0);
  });

  test('consultation tools are reachable through the dispatcher', async () => {
    const run = await createRun({ seed: 'consultation-tools' });
    const session = createSession(run);
    const status = await invokeTool(session, 'manage_consultation', {
      action: 'status',
    });
    expect(status.code).toBe('OK');
    const bad = await invokeTool(session, 'manage_consultation', {
      action: 'request',
      specialistId: 'psychic',
      topic: 'health',
      brief: 'A long enough brief for the specialist',
    });
    expect(bad.code).toBe('UNKNOWN_SPECIALIST');
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(requestConsultation).not.toBeAny();
expectTypeOf(advanceConsultationNight).not.toBeAny();
expectTypeOf(consultationAlerts).not.toBeAny();
