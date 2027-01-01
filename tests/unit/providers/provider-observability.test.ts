/** Provider-day observability and perturbation. */
import { describe, expect, test } from 'bun:test';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expectTypeOf } from 'expect-type';
import { createRun, snapshot } from '../../../src/farmbench/engine/facade.ts';
import { openRunStore } from '../../../src/farmbench/persistence/run-store.ts';
import {
  buildDayPrompt,
  type ProviderAttemptEvent,
  runProviderDay,
} from '../../../src/farmbench/providers/session.ts';
import type {
  ProviderAdapter,
  ProviderRequest,
  ProviderResponse,
} from '../../../src/farmbench/providers/types.ts';
import { createSession } from '../../../src/farmbench/runner/dispatcher.ts';

/** Responding adapter. */
function respondingAdapter(
  text: (request: ProviderRequest) => string,
): ProviderAdapter {
  return {
    name: 'scripted-test',
    async invoke(request): Promise<ProviderResponse> {
      return {
        text: text(request),
        model: request.model,
        tokensUsed: 1,
        usage: { promptTokens: 1, completionTokens: 1, totalTokens: 2 },
        latencyMs: 1,
        finishReason: 'stop',
        toolCalls: [],
      };
    },
  };
}

// @lat: [[unit-providers#Provider unit tests#provider-day observability and perturbation]]
describe('provider-day observability and perturbation', () => {
  test('renamed tool aliases translate back without changing state parity', async () => {
    const seed = 'provider-perturbation-parity';
    const baselineRun = await createRun({ seed });
    const renamedRun = await createRun({ seed });
    const baseline = createSession(baselineRun);
    const renamed = createSession(renamedRun);
    const response = () =>
      '```json\n{"calls":[{"name":"get_observation_v2","args":{}}]}\n```';

    const baselineResult = await runProviderDay(
      baseline,
      respondingAdapter(response),
      { model: 'test-model', maxRoundsPerPhase: 1 },
    );
    const renamedResult = await runProviderDay(
      renamed,
      respondingAdapter(response),
      {
        model: 'test-model',
        maxRoundsPerPhase: 1,
        perturbation: 'renamed',
      },
    );

    expect(baselineResult.outcome).toBe('completed');
    expect(renamedResult.outcome).toBe('completed');
    expect(renamedResult.transcript[0]?.toolCalls).toEqual(['get_observation']);
    expect(renamedResult.transcript[0]?.toolCallTranslations).toEqual([
      { requested: 'get_observation_v2', canonical: 'get_observation' },
    ]);
    expect(baselineResult.transcript[0]?.toolCallTranslations).toBeUndefined();
    expect(snapshot(renamed.run).stateHash).toBe(
      snapshot(baseline.run).stateHash,
    );
  });

  test('prompt observation carries the selected fidelity level but no seed or secrets', async () => {
    const seed = 'provider-secret-seed-do-not-leak';
    const run = await createRun({ seed });
    const session = createSession(run);
    const { prompt, window } = buildDayPrompt(session, 0, 12_000, 'none', [], {
      observability: 'noisy',
      perturbation: 'renamed',
    });
    expect(window.observability).toBe('noisy');
    expect(window.perturbation).toBe('renamed');
    expect(prompt).toContain('"observability":{"level":"noisy"');
    expect(prompt).toContain('_v2');
    expect(prompt).toMatch(/\(\+\d+ more in native schemas\)/);
    expect(prompt).not.toContain('more in native schemas)_v2');
    expect(prompt).not.toMatch(/\bget_observation\b(?!_v2)/);
    expect(prompt).not.toMatch(/\bplant_field\b(?!_v2)/);
    expect(prompt).not.toContain(seed);
    expect(prompt).not.toMatch(/sk-or-[A-Za-z0-9]+/);
  });

  test('provider failures are classified, recorded and observable by event', async () => {
    const run = await createRun({ seed: 'provider-failure-observable' });
    const session = createSession(run);
    const events: ProviderAttemptEvent[] = [];
    const failing: ProviderAdapter = {
      name: 'failing-test',
      async invoke() {
        throw new Error('429 rate limit exceeded');
      },
    };
    const result = await runProviderDay(session, failing, {
      model: 'test-model',
      observer: (event) => events.push(event),
    });

    expect(result.outcome).toBe('provider_failure');
    expect(result.transcript).toHaveLength(1);
    expect(result.transcript[0]?.requestId).toContain(':0-1-morning-0');
    expect(result.transcript[0]).toMatchObject({
      errorCode: 'RATE_LIMIT',
      failureClass: 'provider_failure',
    });
    expect(events.map((event) => event.status)).toEqual(['started', 'failed']);
    expect(events[1]).toMatchObject({
      errorCode: 'RATE_LIMIT',
      failureClass: 'provider_failure',
    });
  });

  test('provider failure is durably finished and not reported as incomplete', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'farmbench-provider-failure-'));
    const run = await createRun({ seed: 'provider-failure-durable' });
    const store = openRunStore(join(dir, 'run.sqlite'));
    try {
      store.createRun(
        {
          runId: 'provider-run',
          seed: run.seed,
          catalogHash: run.catalogHash,
          createdAt: '2026-01-01T00:00:00.000Z',
          status: 'running',
        },
        run.state,
      );
      const session = createSession(run);
      const failing: ProviderAdapter = {
        name: 'failing-test',
        async invoke() {
          throw new Error('timeout');
        },
      };
      await runProviderDay(session, failing, {
        model: 'test-model',
        telemetry: {
          runId: 'provider-run',
          store,
          now: () => new Date('2026-01-01T00:00:00.000Z'),
        },
      });
      expect(store.listIncompleteInferenceRequests('provider-run')).toEqual([]);
      expect(store.listInferenceRequests('provider-run')).toMatchObject([
        {
          runId: 'provider-run',
          status: 'failed',
          completedAt: '2026-01-01T00:00:00.000Z',
        },
      ]);
    } finally {
      store.close();
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(buildDayPrompt).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(createSession).not.toBeAny();
expectTypeOf(openRunStore).not.toBeAny();
expectTypeOf(runProviderDay).not.toBeAny();
expectTypeOf(snapshot).not.toBeAny();
