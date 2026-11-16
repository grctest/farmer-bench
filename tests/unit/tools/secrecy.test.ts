/** Model payload secrecy boundary. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { exportToolSchemas } from '../../../src/farmbench/tools/registry.ts';

const FORBIDDEN_KEYS = [
  'rngState',
  'rawSeed',
  'futureWeather',
  'secret',
  'OPENROUTER_API_KEY',
  'apiKey',
];

const FORBIDDEN_PATTERNS = [/sk-or-[A-Za-z0-9]+/, /sk-ant-[A-Za-z0-9]+/];

/** Prompts, schemas and payloads leak no secrets or hidden state. */
// @lat: [[unit-tools#Tool unit tests#model payload secrecy boundary]]
describe('model payload secrecy boundary', () => {
  test('tool schemas contain no secrets or hidden-state keys', () => {
    const encoded = JSON.stringify(exportToolSchemas());
    for (const key of FORBIDDEN_KEYS) {
      expect(encoded).not.toContain(key);
    }
    for (const pattern of FORBIDDEN_PATTERNS) {
      expect(encoded).not.toMatch(pattern);
    }
  });

  test('observations across seeds leak no raw seed, RNG, or future values', async () => {
    for (const seed of ['secrecy-alpha', 'secrecy-beta', 'secrecy-gamma']) {
      const run = await createRun({ seed });
      const observation = buildObservation(run.state);
      const fields = Object.keys(
        observation as unknown as Record<string, unknown>,
      );
      const encoded = JSON.stringify(observation);
      expect(fields).not.toContain('rngState');
      expect(fields).not.toContain('rawSeed');
      expect(fields).not.toContain('futureWeather');
      expect(fields).not.toContain('memory');
      expect(encoded).not.toContain(seed);
      for (const key of FORBIDDEN_KEYS) {
        // Key names themselves must not appear as observation fields.
        expect(fields).not.toContain(key);
      }
    }
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(buildObservation).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(exportToolSchemas).not.toBeAny();
