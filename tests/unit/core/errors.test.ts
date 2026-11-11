/** Typed errors. */
import { describe, expect, test } from 'bun:test';
import {
  ERROR_CODES,
  ERROR_MESSAGES,
  FarmBenchError,
  FarmBenchValidationError,
} from '../../../src/farmbench/core/errors.ts';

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
