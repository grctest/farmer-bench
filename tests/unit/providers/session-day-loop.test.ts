/** Session loop depth: scripted parity, recorded-day fixture, prompt assembly. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { openRunStore } from '../../../src/farmbench/persistence/run-store.ts';
import { ScriptedProvider } from '../../../src/farmbench/providers/scripted.ts';
import {
  buildDayPrompt,
  comparePromptParity,
  discoverObservationChars,
  PROMPT_TEMPLATE_HASH,
  runProviderDay,
} from '../../../src/farmbench/providers/session.ts';
import { promptFingerprint } from '../../../src/farmbench/providers/types.ts';
import { createSession } from '../../../src/farmbench/runner/dispatcher.ts';

/**
 * A recorded day: deterministic no-op rounds. Returning valid JSON with zero
 * calls lets each phase run its rounds so the loop's own end_phase advances
 * the clock exactly once per phase (an explicit end_phase call inside a
 * round would advance twice: once by the tool, once by the loop backstop).
 */
function recordedDayScript() {
  return Array.from({ length: 24 }, () => () => ({
    text: '```json {"calls": []}```',
  }));
}

/** Session loop and prompt assembly over full recorded days. */
// @lat: [[unit-providers#Provider unit tests#provider session day loop]]
describe('provider session day loop', () => {
  test('scripted adapters replay the same recorded day identically', async () => {
    const firstRun = await createRun({ seed: 'session-parity-day' });
    const secondRun = await createRun({ seed: 'session-parity-day' });
    const first = await runProviderDay(
      createSession(firstRun),
      new ScriptedProvider(recordedDayScript()),
      { model: 'scripted-day' },
    );
    const second = await runProviderDay(
      createSession(secondRun),
      new ScriptedProvider(recordedDayScript()),
      { model: 'scripted-day' },
    );
    expect(first.outcome).toBe('completed');
    expect(second.outcome).toBe('completed');
    // Night is non-interactive (maxRounds 0): the evening backstop cascades
    // evening -> night -> morning, so night ticks run but record no rounds.
    expect(first.phasesCompleted).toEqual(['morning', 'afternoon', 'evening']);
    expect(second.phasesCompleted).toEqual(first.phasesCompleted);
    expect(first.requestCount).toBe(second.requestCount);
    const parity = comparePromptParity(first.transcript, second.transcript);
    expect(parity.compared).toBeGreaterThan(0);
    expect(parity.parityHeld).toBe(true);
    expect(parity.mismatchedPrompts).toEqual([]);
  });

  test('recorded-day fixture covers every phase with template identity', async () => {
    const run = await createRun({ seed: 'session-recorded-day' });
    const session = createSession(run);
    const result = await runProviderDay(
      session,
      new ScriptedProvider(recordedDayScript()),
      { model: 'scripted-day' },
    );
    expect(result.outcome).toBe('completed');
    expect(result.failureClass).toBeNull();
    // Night ticks execute inside the evening cascade (non-interactive phase).
    expect(result.phasesCompleted).toEqual(['morning', 'afternoon', 'evening']);
    expect(session.run.state.clock.day).toBe(2);
    expect(result.promptTemplateHash).toBe(PROMPT_TEMPLATE_HASH);
    expect(result.transcript.length).toBeGreaterThan(0);
    expect(result.requestCount).toBe(result.transcript.length);
    for (const entry of result.transcript) {
      expect(entry.promptTemplateHash).toBe(PROMPT_TEMPLATE_HASH);
      expect(entry.promptMismatch).toBe(false);
      expect(entry.yearIndex).toBe(0);
      expect(entry.contextSource).toBe(result.contextSource);
      expect(entry.toolCalls).toEqual([]);
      expect(entry.errorCode).toBeNull();
    }
    expect(new Set(result.transcript.map((entry) => entry.phase))).toEqual(
      new Set(['morning', 'afternoon', 'evening']),
    );
  });

  test('scripted provider failure ends the day once with provider_failure', async () => {
    const run = await createRun({ seed: 'session-scripted-failure' });
    const result = await runProviderDay(
      createSession(run),
      new ScriptedProvider([
        {
          error: { code: 'RATE_LIMIT', message: 'slow down', retryable: true },
        },
      ]),
      { model: 'scripted-day' },
    );
    expect(result.outcome).toBe('provider_failure');
    expect(result.failureClass).toBe('provider_failure');
    expect(result.transcript).toHaveLength(1);
    expect(result.transcript[0]?.errorCode).toBe('RATE_LIMIT');
    expect(result.phasesCompleted).toEqual([]);
  });

  test('unexpected batch execution faults are harness failures', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'farmbench-session-harness-'));
    try {
      const run = await createRun({ seed: 'session-harness-fault' });
      const store = openRunStore(join(dir, 'run.sqlite'));
      try {
        store.createRun(
          {
            runId: 'session-harness-fault',
            seed: run.seed,
            catalogHash: run.catalogHash,
            createdAt: '2026-01-01T00:00:00.000Z',
            status: 'running',
          },
          run.state,
        );
        const session = createSession(run, undefined, {
          runId: 'session-harness-fault',
          store,
        });
        store.checkpointRun = () => {
          throw new Error('checkpoint broke');
        };
        session.lastCommitted = null;
        const result = await runProviderDay(
          session,
          new ScriptedProvider([
            { calls: [{ name: 'get_observation', args: {} }] },
          ]),
          { model: 'scripted-harness' },
        );
        expect(result.outcome).toBe('agent_failure');
        expect(result.failureClass).toBe('harness_error');
        expect(result.harnessErrors).toHaveLength(1);
        expect(result.harnessErrors?.[0]?.at).toBe('provider:invoke-batch');
        expect(result.transcript[0]?.failureClass).toBe('harness_error');
      } finally {
        store.close();
      }
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test('prompt assembly covers only the current day, never silent truncation', async () => {
    const run = await createRun({ seed: 'session-prompt-day' });
    const session = createSession(run);
    const { prompt, window } = buildDayPrompt(
      session,
      0,
      12_000,
      'rule-keeper',
      [
        {
          day: 1,
          yearIndex: 0,
          tick: 0,
          phase: 'morning',
          round: 0,
          promptFingerprint: promptFingerprint('yesterday'),
          promptChars: 9,
          channel: 'text',
          responseChars: 0,
          toolCalls: ['get_observation'],
          usage: { promptTokens: 1, completionTokens: 0, totalTokens: 1 },
          latencyMs: 0,
          errorCode: null,
        },
      ],
    );
    // Fresh conversation: no transcript yet on day 1, so nothing leaks in.
    expect(prompt).not.toContain('yesterday');
    expect(window.overflow).toBe(true);
    expect(window.maxObservationChars).toBe(12_000);

    const tiny = buildDayPrompt(session, 0, 10);
    expect(tiny.window.estimatedChars).toBeGreaterThan(10);
    expect(tiny.window.overflow).toBe(true);
    // Overflow is explicit on the window; prompts are never silently cut.
    expect('truncated' in tiny.window).toBe(false);
    expect(tiny.prompt.length).toBe(tiny.window.estimatedChars);
  });

  test('context discovery prefers explicit, then model list, then default', async () => {
    const listed = new ScriptedProvider([], {
      models: [{ id: 'big', contextTokens: 8_000, supportsTools: true }],
    });
    expect(await discoverObservationChars(listed, 'big', 500)).toMatchObject({
      maxChars: 500,
      source: 'explicit',
    });
    expect(await discoverObservationChars(listed, 'big')).toMatchObject({
      maxChars: 32_000,
      source: 'model-context:8000',
      contextTokens: 8_000,
    });
    const silent = new ScriptedProvider([]);
    expect(await discoverObservationChars(silent, 'missing')).toMatchObject({
      maxChars: 12_000,
      source: 'default',
      contextTokens: null,
    });
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(PROMPT_TEMPLATE_HASH).not.toBeAny();
expectTypeOf(ScriptedProvider).not.toBeAny();
expectTypeOf(buildDayPrompt).not.toBeAny();
expectTypeOf(comparePromptParity).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(createSession).not.toBeAny();
expectTypeOf(discoverObservationChars).not.toBeAny();
expectTypeOf(promptFingerprint).not.toBeAny();
expectTypeOf(runProviderDay).not.toBeAny();
