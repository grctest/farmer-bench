/** Result-size estimator and bounding behavior. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import {
  boundToolResultData,
  estimateJsonBytes,
} from '../../../src/farmbench/runner/dispatcher-transcript.ts';
import { MAX_TOOL_RESULT_BYTES } from '../../../src/farmbench/runner/limits.ts';

// @lat: [[unit-runner#Runner unit tests#dispatcher-transcript]]
describe('tool result bounding', () => {
  test('leaves small results untouched', () => {
    const small = { ok: true, items: [1, 2, 3] };
    expect(estimateJsonBytes(small)).toBeLessThan(MAX_TOOL_RESULT_BYTES);
    expect(boundToolResultData(small)).toBe(small);
  });

  test('truncates oversized payloads with a digest and bounded preview', () => {
    const large = { text: 'x'.repeat(MAX_TOOL_RESULT_BYTES + 64) };
    const bounded = boundToolResultData(large) as {
      truncated: boolean;
      bytes: number;
      digest: string;
      preview: string;
    };
    expect(bounded.truncated).toBe(true);
    expect(bounded.bytes).toBeGreaterThan(MAX_TOOL_RESULT_BYTES);
    expect(bounded.digest).toMatch(/^[0-9a-f]{64}$/);
    expect(bounded.preview.length).toBeLessThanOrEqual(2_000);
  });

  test('estimates multibyte strings conservatively', () => {
    const value = { text: '🌾'.repeat(10) };
    expect(estimateJsonBytes(value)).toBeGreaterThanOrEqual(
      Buffer.byteLength(JSON.stringify(value), 'utf8') - 32,
    );
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(MAX_TOOL_RESULT_BYTES).not.toBeAny();
expectTypeOf(boundToolResultData).not.toBeAny();
expectTypeOf(estimateJsonBytes).not.toBeAny();
