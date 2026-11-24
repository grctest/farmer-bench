/** Physical mail: seeded arrival, light triage, routing-only, no inbox. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  flagLetter,
  isLetterTemplateId,
  lettersAlerts,
  lettersFor,
  openLetter,
  receiveLetters,
  routeLetter,
} from '../../../src/farmbench/engine/letters.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

const catalog = await loadCatalogBundle();
const SEED = 'letters-tests';

function base(): FarmState {
  return buildStartingState(catalog);
}

function withMail(): FarmState {
  const state = base();
  const result = receiveLetters(state, SEED, 3);
  if (!result.ok) throw new TypeError('receive failed');
  return result.state;
}

function atPostalDay(): FarmState {
  const state = withMail();
  const earliest = Math.min(
    ...lettersFor(state).map((letter) => letter.arrivalDay),
  );
  return {
    ...state,
    clock: { ...state.clock, day: Math.max(state.clock.day, earliest) },
  };
}

function firstArrived(): FarmState {
  const state = atPostalDay();
  const letter = lettersFor(state).find(
    (candidate) => candidate.arrivalDay <= state.clock.day,
  );
  if (letter === undefined) throw new TypeError('no letter');
  const opened = openLetter(state, letter.id);
  if (!opened.ok) throw new TypeError('open failed');
  return opened.state;
}

// @lat: [[unit-engine#Physical letters and light triage]]
describe('physical letters and light triage', () => {
  test('templates are a closed vocabulary', () => {
    expect(isLetterTemplateId('lab_report')).toBe(true);
    expect(isLetterTemplateId('magic_invoice')).toBe(false);
  });

  test('absent seam yields empty reads and unchanged hashes', () => {
    const state = base();
    expect(lettersFor(state)).toHaveLength(0);
    expect(lettersAlerts(state)).toHaveLength(0);
    expect(() => assertStateInvariants(state)).not.toThrow();
  });

  test('arrival days are deterministic by seed and bounded per batch', () => {
    const first = withMail();
    const second = withMail();
    expect(lettersFor(first).map((letter) => letter.arrivalDay)).toEqual(
      lettersFor(second).map((letter) => letter.arrivalDay),
    );
    expect(lettersFor(first)).toHaveLength(3);
    for (const letter of lettersFor(first)) {
      expect(letter.arrivalDay).toBeGreaterThanOrEqual(1);
      expect(letter.dueDay).toBeGreaterThanOrEqual(letter.arrivalDay);
    }
  });

  test('batches stay unique and bounded even late in the year', () => {
    const state = base();
    const late = {
      ...state,
      clock: { ...state.clock, day: 363 },
    };
    const first = receiveLetters(late, SEED, 3);
    expect(first.ok).toBe(true);
    if (!first.ok) throw new TypeError('batch failed');
    const second = receiveLetters(first.state, SEED, 2);
    expect(second.ok).toBe(true);
    if (!second.ok) throw new TypeError('second batch failed');
    const letters = lettersFor(second.state);
    expect(letters).toHaveLength(5);
    expect(new Set(letters.map((letter) => letter.id)).size).toBe(5);
    for (const letter of letters) {
      expect(letter.arrivalDay).toBeLessThanOrEqual(365);
      expect(letter.dueDay).toBeGreaterThanOrEqual(letter.arrivalDay);
      expect(letter.dueDay).toBeLessThanOrEqual(365);
    }
    expect(() => assertStateInvariants(second.state)).not.toThrow();
  });

  test('a non-positive batch count is rejected', () => {
    expect(receiveLetters(base(), SEED, 0)).toMatchObject({
      ok: false,
      code: 'VALIDATION_ERROR',
    });
  });

  test('an unarrived letter cannot be opened before its postal day', () => {
    const state = withMail();
    const future = lettersFor(state).find(
      (letter) => letter.arrivalDay > state.clock.day,
    );
    if (future === undefined) return;
    expect(openLetter(state, future.id)).toEqual({
      ok: false,
      code: 'PREREQUISITE',
    });
  });

  test('flag, open and route leave bounded triage state and alerts', () => {
    const opened = firstArrived();
    const letter = lettersFor(opened).find((candidate) => candidate.opened);
    if (letter === undefined) throw new TypeError('no letter');
    expect(letter.opened).toBe(true);
    expect(
      lettersAlerts(opened).some(
        (alert) => alert.id === `letters:${letter.id}`,
      ),
    ).toBe(true);
    expect(
      buildObservation(opened).alerts.some((alert) =>
        alert.id.startsWith('letters:'),
      ),
    ).toBe(true);
    const flagged = flagLetter(opened, letter.id, true);
    expect(flagged.ok).toBe(true);
    if (!flagged.ok) throw new TypeError('flag failed');
    expect(
      lettersFor(flagged.state).find((item) => item.id === letter.id)?.flagged,
    ).toBe(true);
    const routed = routeLetter(flagged.state, letter.id, 'test_forage');
    expect(routed.ok).toBe(true);
    if (!routed.ok) throw new TypeError('route failed');
    expect(
      lettersAlerts(routed.state).some(
        (alert) => alert.id === `letters:${letter.id}`,
      ),
    ).toBe(false);
    expect(() => assertStateInvariants(routed.state)).not.toThrow();
  });

  test('routing requires an opened letter and a non-empty tool', () => {
    const state = atPostalDay();
    const letter = lettersFor(state).find(
      (candidate) => candidate.arrivalDay <= state.clock.day,
    );
    if (letter === undefined) throw new TypeError('no letter');
    expect(routeLetter(state, letter.id, 'test_forage')).toEqual({
      ok: false,
      code: 'PREREQUISITE',
    });
    const opened = openLetter(state, letter.id);
    if (!opened.ok) throw new TypeError('open failed');
    expect(routeLetter(opened.state, letter.id, '')).toEqual({
      ok: false,
      code: 'VALIDATION_ERROR',
    });
  });

  test('invariants reject malformed mail records', () => {
    const state = withMail();
    const invalid = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        letters: {
          letters: [{ ...lettersFor(state)[0], templateId: 'magic_invoice' }],
        },
      },
    } as unknown as FarmState;
    expect(() => assertStateInvariants(invalid)).toThrow();
  });

  test('a lab report carries its tested value and lot id', () => {
    const state = base();
    const generated = receiveLetters(state, SEED, 12);
    if (!generated.ok) throw new TypeError('receive failed');
    const lab = lettersFor(generated.state).find(
      (letter) => letter.templateId === 'lab_report',
    );
    if (lab === undefined) return;
    expect(lab.lotId).toBeTypeOf('string');
    expect(lab.lotId?.length).toBeGreaterThan(0);
    expect(lab.testedValueRfv).toBeGreaterThan(0);
    expect(lab.expiresYearIndex).toBe(lab.arrivalYearIndex);
    expect(lab.expiresDay).toBe(lab.dueDay);
  });

  test('manage_mail route dispatches the required engine action', async () => {
    const run = await createRun({ seed: 'letters-dispatch' });
    const session = createSession(run);
    const received = await invokeTool(session, 'manage_mail', {
      action: 'receive',
      count: 5,
    });
    expect(received.code).toBe('OK');
    const letters = lettersFor(session.run.state);
    const union = letters.find(
      (letter) => letter.templateId === 'union_notice',
    );
    if (union === undefined) return;
    const opened = await invokeTool(session, 'manage_mail', {
      action: 'open',
      letterId: union.id,
    });
    expect(opened.code).toBe('OK');
    const routed = await invokeTool(session, 'manage_mail', {
      action: 'route',
      letterId: union.id,
      toolName: 'consult_union_rep',
    });
    expect(routed.code).toBe('OK');
    expect((routed.data as { dispatched: boolean }).dispatched).toBe(true);
    expect(
      session.run.state.extendedSystems?.consultations?.requests?.some(
        (request) => request.specialistId === 'union_rep',
      ),
    ).toBe(true);
  });

  test('mail tools are reachable through the dispatcher', async () => {
    const run = await createRun({ seed: 'letters-tools' });
    const session = createSession(run);
    const empty = await invokeTool(session, 'manage_mail', { action: 'list' });
    expect(empty.code).toBe('OK');
    const received = await invokeTool(session, 'manage_mail', {
      action: 'receive',
      count: 2,
    });
    expect(received.code).toBe('OK');
    const listed = await invokeTool(session, 'manage_mail', { action: 'list' });
    expect(listed.code).toBe('OK');
    const unknown = await invokeTool(session, 'manage_mail', {
      action: 'open',
      letterId: 'LETTER-MISSING',
    });
    expect(unknown.code).toBe('NOT_FOUND');
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(receiveLetters).not.toBeAny();
expectTypeOf(openLetter).not.toBeAny();
expectTypeOf(routeLetter).not.toBeAny();
expectTypeOf(lettersAlerts).not.toBeAny();
