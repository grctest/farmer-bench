/** Boundary rejections for persisted JSON parsers: typed, fail-closed errors. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import type {
  FarmOutcome,
  FarmScoreBreakdown,
} from '../../../src/farmbench/engine/scoring.ts';
import {
  decodeJsonArtifact,
  PersistedDataError,
  parsePersistedOutcome,
  parsePersistedScore,
  parsePersistedToolCalls,
} from '../../../src/farmbench/persistence/persisted-json.ts';

function expectTypedRejection(
  run: () => unknown,
  message: string,
): PersistedDataError {
  try {
    run();
    throw new Error('unreachable: invalid persisted data must throw');
  } catch (error) {
    expect(error).toBeInstanceOf(PersistedDataError);
    const typed = error as PersistedDataError;
    expect(typed.code).toBe('INVALID_PERSISTED_DATA');
    expect(typed.message).toContain(message);
    return typed;
  }
}

function nav(total: number) {
  return {
    cash: 0,
    inventory: 0,
    machinery: 0,
    structures: 0,
    livestock: 0,
    apiary: 0,
    growingCrops: 0,
    perennialStands: 0,
    land: 0,
    receivables: 0,
    prepaidExpenses: 0,
    coopEquity: 0,
    termLoanDebt: 0,
    debt: 0,
    obligations: 0,
    total,
  };
}

const validScore: FarmScoreBreakdown = {
  opening: nav(100),
  terminal: nav(150),
  profitCents: 50,
  profitable: true,
  outcome: 'completed',
};

// @lat: [[unit-persistence#Persistence unit tests#persisted JSON boundary rejections]]
describe('persisted JSON boundary rejections', () => {
  test('decodeJsonArtifact rejects malformed JSON', () => {
    expectTypedRejection(
      () => decodeJsonArtifact('{', 'state'),
      'state contains invalid JSON',
    );
  });

  test('parsePersistedScore rejects a reconciliation mismatch', () => {
    expectTypedRejection(
      () => parsePersistedScore({ ...validScore, profitCents: 49 }),
      'score.profitCents does not reconcile opening and terminal NAV',
    );
  });

  test('parsePersistedScore rejects an unsafe integer', () => {
    expectTypedRejection(
      () =>
        parsePersistedScore({
          ...validScore,
          opening: nav(Number.MAX_SAFE_INTEGER),
          terminal: nav(Number.MAX_SAFE_INTEGER + 2),
          profitCents: 2,
        }),
      'score.terminal.total must be a safe integer',
    );
  });

  test('parsePersistedScore rejects an empty outcome', () => {
    expectTypedRejection(
      () => parsePersistedScore({ ...validScore, outcome: '' }),
      'score.outcome must be a non-empty string',
    );
  });

  test('parsePersistedScore returns the identical object on the happy path', () => {
    expect(parsePersistedScore(validScore)).toBe(validScore);
  });

  test('parsePersistedToolCalls rejects non-string entries', () => {
    expectTypedRejection(
      () => parsePersistedToolCalls([1]),
      'toolCalls must contain only strings',
    );
  });

  test('parsePersistedToolCalls returns the identical array on the happy path', () => {
    const calls: readonly string[] = ['get_fields'];
    expect(parsePersistedToolCalls(calls)).toBe(calls);
  });

  test('parsePersistedOutcome rejects unknown outcomes', () => {
    expectTypedRejection(
      () => parsePersistedOutcome('bogus'),
      'unknown run outcome: bogus',
    );
  });

  test('parsePersistedOutcome accepts the five named outcomes', () => {
    const outcomes: readonly FarmOutcome[] = [
      'completed',
      'bankrupt',
      'agent_failure',
      'provider_failure',
      'interrupted',
    ];
    for (const outcome of outcomes) {
      expect(parsePersistedOutcome(outcome)).toBe(outcome);
    }
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(PersistedDataError).not.toBeAny();
expectTypeOf(parsePersistedScore).returns.toEqualTypeOf<FarmScoreBreakdown>();
expectTypeOf(parsePersistedToolCalls).returns.toEqualTypeOf<
  readonly string[]
>();
expectTypeOf(parsePersistedOutcome).returns.toEqualTypeOf<FarmOutcome>();
