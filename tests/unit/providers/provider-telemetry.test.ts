/** Durable provider telemetry. */
import { describe, expect, test } from 'bun:test';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expectTypeOf } from 'expect-type';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { openRunStore } from '../../../src/farmbench/persistence/run-store.ts';
import { runProviderDay } from '../../../src/farmbench/providers/session.ts';
import type { ProviderAdapter } from '../../../src/farmbench/providers/types.ts';
import { createSession } from '../../../src/farmbench/runner/dispatcher.ts';

// @lat: [[unit-providers#Provider unit tests#durable provider telemetry]]
describe('durable provider telemetry', () => {
  test('records request start and failed completion for stop-point analysis', async () => {
    const dataDir = mkdtempSync(join(tmpdir(), 'farmbench-telemetry-'));
    try {
      const run = await createRun({ seed: 'telemetry-failure' });
      const store = openRunStore(join(dataDir, 'run.sqlite'));
      try {
        store.createRun(
          {
            runId: 'telemetry-run',
            seed: 'telemetry-failure',
            catalogHash: 'catalog',
            createdAt: '2026-01-01T00:00:00.000Z',
            status: 'running',
          },
          run.state,
        );
        const session = createSession(run);
        const failing: ProviderAdapter = {
          name: 'failing',
          async invoke() {
            throw new Error('timed out');
          },
        };
        const result = await runProviderDay(session, failing, {
          model: 'm',
          telemetry: {
            runId: 'telemetry-run',
            store,
            now: () => new Date('2026-01-01T00:00:01.000Z'),
          },
        });
        expect(result.outcome).toBe('provider_failure');
        expect(store.listIncompleteInferenceRequests('telemetry-run')).toEqual(
          [],
        );
        const rows = store.db
          .prepare(
            'SELECT request_id, status FROM inference_request WHERE run_id = ?',
          )
          .all('telemetry-run') as { request_id: string; status: string }[];
        expect(rows).toHaveLength(1);
        expect(rows[0]?.status).toBe('failed');
        expect(rows[0]?.request_id).toContain(':0-1-morning-0');
      } finally {
        store.close();
      }
    } finally {
      rmSync(dataDir, { recursive: true, force: true });
    }
  });

  test('records completed requests for successful provider calls', async () => {
    const dataDir = mkdtempSync(join(tmpdir(), 'farmbench-telemetry-ok-'));
    try {
      const run = await createRun({ seed: 'telemetry-ok' });
      const store = openRunStore(join(dataDir, 'run.sqlite'));
      try {
        store.createRun(
          {
            runId: 'telemetry-ok',
            seed: 'telemetry-ok',
            catalogHash: 'catalog',
            createdAt: '2026-01-01T00:00:00.000Z',
            status: 'running',
          },
          run.state,
        );
        const session = createSession(run);
        const adapter: ProviderAdapter = {
          name: 'ok',
          async invoke(request) {
            return {
              text: '{"calls":[]}',
              model: request.model,
              tokensUsed: 1,
              usage: { promptTokens: 1, completionTokens: 0, totalTokens: 1 },
              latencyMs: 1,
              finishReason: 'stop',
              toolCalls: [],
            };
          },
        };
        await runProviderDay(session, adapter, {
          model: 'm',
          maxRoundsPerPhase: 1,
          telemetry: { runId: 'telemetry-ok', store },
        });
        expect(store.listIncompleteInferenceRequests('telemetry-ok')).toEqual(
          [],
        );
        const statuses = store.db
          .prepare(
            'SELECT DISTINCT status FROM inference_request WHERE run_id = ?',
          )
          .all('telemetry-ok') as { status: string }[];
        expect(statuses).toEqual([{ status: 'completed' }]);
      } finally {
        store.close();
      }
    } finally {
      rmSync(dataDir, { recursive: true, force: true });
    }
  }, 120_000);
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(createSession).not.toBeAny();
expectTypeOf(openRunStore).not.toBeAny();
expectTypeOf(runProviderDay).not.toBeAny();
