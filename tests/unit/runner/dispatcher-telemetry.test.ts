/** Operator telemetry: tool usage, error codes, queue depth, NAV snapshot. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import {
  createSession,
  invokeTool,
  sessionOperatorTelemetry,
} from '../../../src/farmbench/runner/dispatcher.ts';

/** Dispatcher-side operator telemetry aggregates session activity. */
// @lat: [[unit-runner#Runner unit tests#session operator telemetry]]
describe('session operator telemetry', () => {
  test('aggregates tool calls, error codes, and queue depth', async () => {
    const run = await createRun({ seed: 'operator-telemetry' });
    const session = createSession(run);
    await invokeTool(session, 'get_observation');
    await invokeTool(session, 'get_observation');
    await invokeTool(session, 'definitely_not_a_tool');
    const telemetry = sessionOperatorTelemetry(session);
    expect(telemetry.phase).toBe('morning');
    expect(telemetry.roundsUsed).toBe(3);
    expect(telemetry.toolCallCounts).toMatchObject({ get_observation: 2 });
    expect(telemetry.errorCodeCounts).toMatchObject({ UNKNOWN_TOOL: 1 });
    expect(Array.isArray(telemetry.queuedWorkOrderIds)).toBe(true);
    expect(Array.isArray(telemetry.unfinishedWorkOrderIds)).toBe(true);
    expect(telemetry.capacityResources).toBe(session.capacityResources);
    // Transcript records one entry per dispatched tool call.
    expect(telemetry.transcriptLength).toBe(3);
  });

  test('observation finance block carries a per-run NAV snapshot', async () => {
    const run = await createRun({ seed: 'operator-telemetry-nav' });
    const observation = buildObservation(run.state);
    expect(typeof observation.finance.navCents).toBe('number');
    expect(Number.isSafeInteger(observation.finance.navCents)).toBe(true);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(buildObservation).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(createSession).not.toBeAny();
expectTypeOf(invokeTool).not.toBeAny();
expectTypeOf(sessionOperatorTelemetry).not.toBeAny();
