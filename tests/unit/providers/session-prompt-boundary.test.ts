/** Model-boundary prompt checks: no secrets or seeds in provider prompts. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  buildDayPrompt,
  providerToolsForSession,
} from '../../../src/farmbench/providers/session.ts';
import { createSession } from '../../../src/farmbench/runner/dispatcher.ts';

const SECRET_PATTERNS = [
  /sk-or-[A-Za-z0-9_-]{8,}/,
  /sk-ant-[A-Za-z0-9_-]{8,}/,
  /Bearer\s+[A-Za-z0-9._-]+/i,
  /OPENROUTER_API_KEY/,
  /rawSeed/,
  /rngState/,
  /futureWeather/,
];

/** Prompts and native tool schemas sent to models carry no credentials. */
// @lat: [[unit-providers#Provider unit tests#session prompt model boundary]]
describe('session prompt model boundary', () => {
  test('day prompts contain no seed, secret, or hidden-state markers', async () => {
    const run = await createRun({ seed: 'boundary-seed-marker' });
    const session = createSession(run);
    for (const round of [0, 1]) {
      const { prompt } = buildDayPrompt(session, round);
      expect(prompt).not.toContain(run.seed);
      for (const pattern of SECRET_PATTERNS) {
        expect(prompt).not.toMatch(pattern);
      }
    }
  });

  test('native tool schemas contain no seed, secret, or hidden-state keys', async () => {
    const run = await createRun({ seed: 'boundary-schema-marker' });
    const session = createSession(run);
    const encoded = JSON.stringify(providerToolsForSession(session));
    expect(encoded).not.toContain(run.seed);
    for (const pattern of SECRET_PATTERNS) {
      expect(encoded).not.toMatch(pattern);
    }
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(buildDayPrompt).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(createSession).not.toBeAny();
expectTypeOf(providerToolsForSession).not.toBeAny();
