/** Session loop depth: scripted parity, recorded-day fixture, prompt assembly. */
import { describe, expect, test } from 'bun:test';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expectTypeOf } from 'expect-type';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { openRunStore } from '../../../src/farmbench/persistence/run-store.ts';
import { spanBucketFor } from '../../../src/farmbench/providers/conversation.ts';
import { ScriptedProvider } from '../../../src/farmbench/providers/scripted.ts';
import {
  buildDayPrompt,
  comparePromptParity,
  discoverObservationChars,
  PROMPT_TEMPLATE_HASH,
  runProviderDay,
} from '../../../src/farmbench/providers/session.ts';
import {
  promptFingerprint,
  requestFingerprint,
} from '../../../src/farmbench/providers/types.ts';
import { createSession } from '../../../src/farmbench/runner/dispatcher.ts';
import { seasonFailureClass } from '../../../src/farmbench/season/attempt.ts';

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
    const phases = new Set(result.transcript.map((entry) => entry.phase));
    // The reflection window is part of the day when the night's activity
    // makes it eligible; it is not a clock phase but shares the session.
    for (const phase of ['morning', 'afternoon', 'evening']) {
      expect(phases.has(phase)).toBe(true);
    }
    for (const phase of phases) {
      expect(['morning', 'afternoon', 'evening', 'reflection']).toContain(
        phase,
      );
    }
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

  test('retryable errors retry within the bound and tag the successful retry', async () => {
    const run = await createRun({ seed: 'session-scripted-retry' });
    const provider = new ScriptedProvider([
      { error: { code: 'RATE_LIMIT', message: 'slow down', retryable: true } },
      { calls: [{ name: 'end_day', args: {} }] },
    ]);
    const result = await runProviderDay(createSession(run), provider, {
      model: 'scripted-day',
      maxProviderRetries: 2,
      maxRoundsPerPhase: 1,
    });
    expect(result.outcome).toBe('completed');
    expect(result.providerRetries).toBe(1);
    expect(provider.invocations).toBe(result.requestCount);
    const failed = result.transcript[0];
    expect(failed?.errorCode).toBe('RATE_LIMIT');
    expect(failed?.retryAttempt).toBe(0);
    const succeeded = result.transcript[1];
    expect(succeeded?.errorCode).toBeNull();
    expect(succeeded?.requestId.endsWith(':retry1')).toBe(true);
    expect(succeeded?.retryAttempt).toBe(1);
  });

  test('retry bound exhausts to provider_failure and non-retryable errors never retry', async () => {
    const boundRun = await createRun({ seed: 'session-scripted-retry-bound' });
    const boundProvider = new ScriptedProvider([
      { error: { code: 'RATE_LIMIT', message: 'slow down', retryable: true } },
      { error: { code: 'RATE_LIMIT', message: 'slow down', retryable: true } },
      { error: { code: 'RATE_LIMIT', message: 'slow down', retryable: true } },
    ]);
    const bound = await runProviderDay(createSession(boundRun), boundProvider, {
      model: 'scripted-day',
      maxProviderRetries: 2,
    });
    expect(bound.outcome).toBe('provider_failure');
    expect(bound.providerRetries).toBe(2);
    expect(boundProvider.invocations).toBe(3);

    const authRun = await createRun({ seed: 'session-scripted-auth' });
    const authProvider = new ScriptedProvider([
      { error: { code: 'AUTH', message: 'bad key', retryable: false } },
    ]);
    const auth = await runProviderDay(createSession(authRun), authProvider, {
      model: 'scripted-day',
      maxProviderRetries: 3,
    });
    expect(auth.outcome).toBe('provider_failure');
    expect(auth.providerRetries).toBe(0);
    expect(authProvider.invocations).toBe(1);
  });

  test('provider CONTEXT_OVERFLOW keeps its day and season failure class', async () => {
    const run = await createRun({ seed: 'session-scripted-context-overflow' });
    const provider = new ScriptedProvider([
      {
        error: {
          code: 'CONTEXT_OVERFLOW',
          message: 'context too long',
          retryable: false,
        },
      },
    ]);
    const result = await runProviderDay(createSession(run), provider, {
      model: 'scripted-day',
      maxProviderRetries: 2,
    });
    expect(result.outcome).toBe('context_overflow');
    expect(result.failureClass).toBe('context_overflow');
    expect(result.providerRetries).toBe(0);
    expect(result.transcript[0]?.errorCode).toBe('CONTEXT_OVERFLOW');
    expect(result.transcript[0]?.failureClass).toBe('context_overflow');
    expect(seasonFailureClass(result.outcome, result.failureClass)).toBe(
      'context_overflow',
    );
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

  test('keeps one conversation across rounds with assistant and tool turns', async () => {
    const run = await createRun({ seed: 'session-conversation' });
    const provider = new ScriptedProvider([
      { calls: [{ name: 'get_observation', args: {} }] },
    ]);
    const result = await runProviderDay(createSession(run), provider, {
      model: 'scripted-day',
      maxRoundsPerPhase: 1,
      maxObservationChars: 200_000,
      tools: [],
    });
    expect(result.outcome).toBe('completed');
    expect(provider.requests.length).toBeGreaterThan(1);
    const second = provider.requests[1];
    expect(second?.messages?.[0]).toMatchObject({ role: 'user' });
    const assistant = second?.messages?.find(
      (message) => message.role === 'assistant',
    );
    expect(assistant?.toolCalls?.[0]).toMatchObject({
      name: 'get_observation',
    });
    expect(typeof assistant?.toolCalls?.[0]?.id).toBe('string');
    const tool = second?.messages?.find((message) => message.role === 'tool');
    expect(tool?.toolName).toBe('get_observation');
    expect(tool?.toolCallId).toBe(assistant?.toolCalls?.[0]?.id);
    // Later rounds append to the same conversation instead of starting over.
    const third = provider.requests[2];
    expect(third?.messages?.length).toBeGreaterThan(
      second?.messages?.length ?? 0,
    );
  });

  test('resets the conversation on the next provider day', async () => {
    const run = await createRun({ seed: 'session-conversation-reset' });
    const session = createSession(run);
    const provider = new ScriptedProvider(
      Array.from({ length: 24 }, () => ({ calls: [] })),
    );
    await runProviderDay(session, provider, {
      model: 'scripted-day',
      maxRoundsPerPhase: 1,
    });
    const firstDayRequests = provider.requests.length;
    expect(firstDayRequests).toBeGreaterThan(0);
    await runProviderDay(session, provider, {
      model: 'scripted-day',
      maxRoundsPerPhase: 1,
    });
    const nextDayFirst = provider.requests[firstDayRequests];
    expect(nextDayFirst?.messages?.length).toBe(1);
    expect(nextDayFirst?.messages?.[0]?.role).toBe('user');
  });

  test('continues the conversation across days within a session span', async () => {
    const run = await createRun({ seed: 'session-span-continuity' });
    const session = createSession(run);
    const provider = new ScriptedProvider(
      Array.from({ length: 48 }, () => ({ calls: [] })),
    );
    const options = {
      model: 'scripted-day',
      maxRoundsPerPhase: 1,
      maxObservationChars: 200_000,
      tools: [],
      sessionSpanDays: 7,
    } as const;
    const first = await runProviderDay(session, provider, options);
    expect(first.conversationMode).toBe('span:7');
    const firstDayRequests = provider.requests.length;
    const second = await runProviderDay(session, provider, {
      ...options,
      conversation: first.conversation,
    });
    const nextDayFirst = provider.requests[firstDayRequests];
    expect(nextDayFirst?.messages?.length).toBeGreaterThan(1);
    expect(second.conversation).toBe(first.conversation);
    expect(second.conversation.startAbsoluteDay).toBe(0);
  });

  test('fixed span buckets advance every span length', () => {
    expect(spanBucketFor(0, 6, 7)).toBe(0);
    expect(spanBucketFor(0, 7, 7)).toBe(1);
    expect(spanBucketFor(0, 1, 1)).toBe(1);
    expect(spanBucketFor(0, 29, 30)).toBe(0);
    expect(spanBucketFor(0, 30, 30)).toBe(1);
    expect(spanBucketFor(10, 15, 7)).toBe(0);
    expect(spanBucketFor(10, 17, 7)).toBe(1);
  });

  test('appends text-protocol tool results as a user turn', async () => {
    const run = await createRun({ seed: 'session-conversation-text' });
    const provider = new ScriptedProvider([
      { text: '```json {"calls":[{"name":"get_observation","args":{}}]}```' },
    ]);
    await runProviderDay(createSession(run), provider, {
      model: 'scripted-day',
      maxRoundsPerPhase: 1,
      maxObservationChars: 200_000,
      tools: [],
    });
    const second = provider.requests[1];
    expect(
      second?.messages?.some(
        (message) =>
          message.role === 'user' &&
          message.content.startsWith('Tool results:'),
      ),
    ).toBe(true);
    expect(second?.messages?.some((message) => message.role === 'tool')).toBe(
      false,
    );
  });

  test('collapses old rounds when the conversation exceeds the budget', async () => {
    const run = await createRun({ seed: 'session-conversation-trim' });
    const provider = new ScriptedProvider(recordedDayScript());
    const result = await runProviderDay(createSession(run), provider, {
      model: 'scripted-day',
      maxRoundsPerPhase: 2,
      maxObservationChars: 6_000,
      tools: [],
    });
    expect(result.outcome).toBe('completed');
    expect(result.conversationMode).toBe('per-day');
    expect(result.conversationCollapsedRounds).toBeGreaterThan(0);
    expect(
      result.transcript.some(
        (entry) => entry.conversationCollapsedRounds !== undefined,
      ),
    ).toBe(true);
    const last = provider.requests[provider.requests.length - 1];
    expect(last?.messages?.at(-1)?.role).toBe('user');
  });

  test('request fingerprint covers the conversation only when present', () => {
    expect(requestFingerprint({ prompt: 'same' })).toBe(
      promptFingerprint('same'),
    );
    expect(requestFingerprint({ prompt: 'same', messages: [] })).not.toBe(
      promptFingerprint('same'),
    );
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

  test('runs the reflection window inside the same day conversation', async () => {
    const run = await createRun({ seed: 'session-reflection-day' });
    const session = createSession(run);
    const provider = new ScriptedProvider(
      Array.from({ length: 24 }, () => (request: { prompt: string }) => {
        if (request.prompt.includes('Reflection pending')) {
          return { calls: [{ name: 'end_day', args: {} }] };
        }
        if (request.prompt.includes('phase evening')) {
          return { calls: [{ name: 'end_phase', args: { reflect: true } }] };
        }
        return { calls: [] };
      }),
    );
    const first = await runProviderDay(session, provider, {
      model: 'scripted-day',
      maxRoundsPerPhase: 1,
      maxObservationChars: 200_000,
      tools: [],
    });
    expect(first.outcome).toBe('completed');
    // The reflection pass is not a clock phase; it shares the day's session.
    expect(first.phasesCompleted).toEqual(['morning', 'afternoon', 'evening']);
    const reflectionRequests = provider.requests.filter((request) =>
      request.prompt.includes('Reflection pending'),
    );
    expect(reflectionRequests.length).toBe(1);
    expect(reflectionRequests[0]?.messages?.length).toBeGreaterThan(1);
    expect(session.reflectionPhase).toBe(false);

    const secondDayStart = provider.requests.length;
    const second = await runProviderDay(session, provider, {
      model: 'scripted-day',
      maxRoundsPerPhase: 1,
    });
    expect(second.outcome).toBe('completed');
    expect(provider.requests[secondDayStart]?.messages?.length).toBe(1);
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
