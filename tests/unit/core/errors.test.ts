/** Typed errors. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import {
  appendHarnessFault,
  ERROR_CODES,
  ERROR_MESSAGES,
  errorMessage,
  FarmBenchError,
  FarmBenchValidationError,
  HarnessError,
  type HarnessFault,
  harnessFaultFrom,
  MAX_HARNESS_FAULT_MESSAGE_CHARS,
  MAX_HARNESS_FAULTS,
} from '../../../src/farmbench/core/errors.ts';

// @lat: [[unit-core#Core unit tests#typed errors]]
describe('typed errors', () => {
  test('keeps protocol codes, hints, and causes available as fields', () => {
    const cause = new Error('underlying failure');
    const error = new FarmBenchError('UNKNOWN_ID', 'Field was not found', {
      hint: 'Use an ID from the current farm.',
      cause,
    });
    expect(error).toBeInstanceOf(Error);
    expect(error.code).toBe('UNKNOWN_ID');
    expect(error.hint).toBe('Use an ID from the current farm.');
    expect(error.cause).toBe(cause);
    expect(new FarmBenchError('UNKNOWN_ID').message).toBe(
      ERROR_MESSAGES.UNKNOWN_ID,
    );

    const validationError = new FarmBenchValidationError('Bad request');
    expect(validationError.code).toBe('VALIDATION_ERROR');
    expect(validationError.name).toBe('FarmBenchValidationError');
    expect(Object.keys(ERROR_MESSAGES).sort()).toEqual([...ERROR_CODES].sort());
  });

  test('matches the complete initial error-code set in the protocol plan', async () => {
    const document = await Bun.file('plans/03-agent-protocol.md').text();
    const codeLine = document.match(
      /### Error codes \(initial set\)\s+([^\r\n]+)/,
    )?.[1];
    if (codeLine === undefined) {
      throw new Error('Protocol error-code list could not be found');
    }
    const codeList: string[] = [];
    for (const match of codeLine.matchAll(/`([^`]+)`/g)) {
      const code = match[1];
      if (code === undefined) {
        throw new Error('Protocol error-code list contains an invalid entry');
      }
      codeList.push(code);
    }
    expect(ERROR_CODES.map((code) => String(code))).toEqual(codeList);
  });
});

// @lat: [[unit-core#Core unit tests#harness fault evidence]]
describe('harness fault evidence', () => {
  test('normalizes thrown values and bounds the retained list', () => {
    const fault = harnessFaultFrom(new Error('boom'), 'tool:test');
    expect(fault.at).toBe('tool:test');
    expect(fault.message).toBe('boom');
    expect(typeof fault.stack).toBe('string');
    expect(harnessFaultFrom('plain', 'tool:test').message).toBe('plain');

    const longMessage = 'x'.repeat(MAX_HARNESS_FAULT_MESSAGE_CHARS + 100);
    expect(harnessFaultFrom(longMessage, 'tool:long').message).toBe(
      longMessage.slice(0, MAX_HARNESS_FAULT_MESSAGE_CHARS),
    );

    const faults: HarnessFault[] = [];
    for (let index = 0; index < MAX_HARNESS_FAULTS + 5; index += 1) {
      appendHarnessFault(faults, { at: `a${index}`, message: `m${index}` });
    }
    expect(faults).toHaveLength(MAX_HARNESS_FAULTS);
    expect(faults[0]?.at).toBe('a5');
    expect(faults[faults.length - 1]?.at).toBe(`a${MAX_HARNESS_FAULTS + 4}`);
  });

  test('normalizes non-Error throws instead of casting caught values', () => {
    expect(errorMessage(new Error('boom'))).toBe('boom');
    expect(errorMessage('plain')).toBe('plain');
    expect(errorMessage(null)).toBe('null');
    expect(errorMessage(undefined)).toBe('undefined');
    expect(errorMessage(42)).toBe('42');
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(ERROR_CODES).not.toBeAny();
expectTypeOf(ERROR_MESSAGES).not.toBeAny();
expectTypeOf(FarmBenchError).not.toBeAny();
expectTypeOf(FarmBenchValidationError).not.toBeAny();
expectTypeOf(HarnessError).not.toBeAny();
expectTypeOf(new HarnessError('x').code).toEqualTypeOf<'HARNESS_ERROR'>();
expectTypeOf(MAX_HARNESS_FAULTS).not.toBeAny();
expectTypeOf(MAX_HARNESS_FAULT_MESSAGE_CHARS).toBeNumber();
expectTypeOf(appendHarnessFault).not.toBeAny();
expectTypeOf(harnessFaultFrom).not.toBeAny();
expectTypeOf(errorMessage).not.toBeAny();
expectTypeOf(errorMessage).returns.toBeString();
