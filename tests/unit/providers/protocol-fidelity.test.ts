/** Task 02 — provider protocol fidelity: failing-first contract tests.
 *
 * Native tool calls must execute (text is the fallback), round-budget
 * exhaustion must classify as round_budget end to end, observation budgets
 * must convert chars to tokens correctly, cancellation must reach the
 * transport, observer events must bracket real outcomes, and model-listing
 * failures must fail preflight instead of silently shrinking the window.
 */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { preflightProvider } from '../../../src/farmbench/providers/preflight.ts';
import { ScriptedProvider } from '../../../src/farmbench/providers/scripted.ts';
import {
  buildDayPrompt,
  comparePromptParity,
  discoverObservationChars,
  runProviderDay,
} from '../../../src/farmbench/providers/session.ts';
import {
  type ProviderAdapter,
  type ProviderRequest,
  type ProviderResponse,
  promptFingerprint,
} from '../../../src/farmbench/providers/types.ts';
import { createSession } from '../../../src/farmbench/runner/dispatcher.ts';
import { seasonFailureClass } from '../../../src/farmbench/season/orchestration.ts';

function okResponse(
  request: ProviderRequest,
  text: string,
  toolCalls: readonly { name: string; args: unknown }[] = [],
): ProviderResponse {
  return {
    text,
    model: request.model,
    tokensUsed: 1,
    usage: { promptTokens: 1, completionTokens: 0, totalTokens: 1 },
    latencyMs: 0,
    finishReason: 'stop',
    toolCalls,
    promptFingerprint: promptFingerprint(request.prompt),
  };
}

/** Native tool calls execute even when the text parses to nothing. */
// @lat: [[unit-providers#Provider unit tests#native provider tool calls are preferred over text]]
describe('native provider tool calls are preferred over text', () => {
  test('native get_observation executes with a native channel label', async () => {
    const run = await createRun({ seed: 'proto-native' });
    const session = createSession(run);
    const stub: ProviderAdapter = {
      name: 'native-stub',
      // Empty text with native calls: acting, not silent (old code read this
      // as NO_ACTION_RESPONSE and dropped the calls).
      invoke: (request: ProviderRequest) =>
        Promise.resolve(
          okResponse(request, '', [{ name: 'get_observation', args: {} }]),
        ),
    };
    const result = await runProviderDay(session, stub, {
      model: 'native-stub-model',
    });
    expect(result.outcome).toBe('completed');
    const first = result.transcript[0];
    expect(first?.toolCalls).toEqual(['get_observation']);
    expect(first?.channel).toBe('native');
    expect(first?.errorCode).toBeNull();
    expect(first?.finishReason).toBe('stop');
    expect(first?.actualModel).toBe('native-stub-model');
    expect(first?.provider).toBe('native-stub');
  }, 120_000);
});

/** Core mutation argument names reach text-protocol models. */
// @lat: [[unit-providers#Provider unit tests#core tool argument cheat-sheet]]
describe('core tool argument cheat-sheet', () => {
  test('text prompts name the core mutation arguments', async () => {
    const run = await createRun({ seed: 'proto-core-args' });
    const built = buildDayPrompt(createSession(run), 0, 12_000, undefined, [], {
      includeToolSignatures: true,
    });
    expect(built.prompt).toContain(
      'plant_field(field_id,crop,seed_units,machine_id,operator)',
    );
    expect(built.prompt).toContain(
      'harvest_field(field_id,machine_id,operator)',
    );
    expect(built.prompt).toContain('store_grain(lotId,structureId)');
    expect(built.prompt).toContain('Night: non-interactive');
    expect(built.prompt).toContain('Evening-only tools: sell_spot');
    expect(built.prompt).toContain('without both they stay proposed');
    expect(built.prompt).toContain('freeze forecast needs frostOverride');
    expect(built.prompt).toContain('Reflection blocks end_phase');
    expect(built.window.overflow).toBe(true);
  });
});

/** Previous batch feedback and tool-schema characters shape the prompt budget. */
describe('prompt feedback and budget', () => {
  test('renders previous batch results and subtracts tool schema characters', async () => {
    const run = await createRun({ seed: 'proto-batch-feedback' });
    const built = buildDayPrompt(createSession(run), 0, 12_000, undefined, [], {
      previousBatch: 'repair_machine: OK',
      toolSchemaChars: 4_000,
    });
    expect(built.prompt).toContain('Last batch results: repair_machine: OK');
    expect(built.window.toolSchemaChars).toBe(4_000);
    expect(built.window.maxPromptChars).toBeLessThan(12_000);
  });
});

/** Round-budget exhaustion classifies as round_budget everywhere. */
// @lat: [[unit-providers#Provider unit tests#round_budget is a distinct failure class]]
describe('round_budget is a distinct failure class', () => {
  test('season mapping preserves round_budget instead of no_action_response', () => {
    expect(seasonFailureClass('round_budget', 'round_budget')).toBe(
      'round_budget',
    );
    expect(seasonFailureClass('completed', 'round_budget')).toBeNull();
    expect(seasonFailureClass('provider_failure', 'provider_failure')).toBe(
      'provider_failure',
    );
    expect(seasonFailureClass('context_overflow', 'context_overflow')).toBe(
      'context_overflow',
    );
  });
});

/** Observation budgets convert chars to tokens, not the reverse. */
// @lat: [[unit-providers#Provider unit tests#explicit observation budgets report tokens correctly]]
describe('explicit observation budgets report tokens correctly', () => {
  test('12_000 chars is ~3_000 tokens, not 48_000', async () => {
    const stub: ProviderAdapter = {
      name: 'chars-stub',
      invoke: (request: ProviderRequest) =>
        Promise.resolve(okResponse(request, '```json {"calls": []}```')),
    };
    const discovered = await discoverObservationChars(stub, 'm', 12_000);
    expect(discovered.maxChars).toBe(12_000);
    expect(discovered.source).toBe('explicit');
    expect(discovered.contextTokens).toBe(3_000);
  });
});

/** Cancellation reaches the transport; timeouts abort in-flight work. */
// @lat: [[unit-providers#Provider unit tests#abort and timeout propagate to provider requests]]
describe('abort and timeout propagate to provider requests', () => {
  test('adapter receives an AbortSignal for every request', async () => {
    const run = await createRun({ seed: 'proto-signal' });
    const session = createSession(run);
    let seen: AbortSignal | undefined;
    const stub: ProviderAdapter = {
      name: 'signal-stub',
      invoke: (request: ProviderRequest) => {
        seen = request.signal;
        return Promise.resolve(okResponse(request, '```json {"calls": []}```'));
      },
    };
    const result = await runProviderDay(session, stub, {
      model: 'signal-stub-model',
    });
    expect(result.outcome).toBe('completed');
    expect(seen).toBeInstanceOf(AbortSignal);
  }, 120_000);

  test('timeout aborts the in-flight request', async () => {
    const run = await createRun({ seed: 'proto-timeout' });
    const session = createSession(run);
    let seen: AbortSignal | undefined;
    const hanging: ProviderAdapter = {
      name: 'hanging-stub',
      invoke: (request: ProviderRequest) => {
        seen = request.signal;
        return new Promise<ProviderResponse>(() => {});
      },
    };
    const result = await runProviderDay(session, hanging, {
      model: 'hanging-stub-model',
      timeoutMs: 30,
    });
    expect(result.outcome).toBe('provider_failure');
    expect(result.failureClass).toBe('provider_failure');
    expect(result.transcript[0]?.errorCode).toBe('TIMEOUT');
    expect(seen?.aborted).toBe(true);
  }, 120_000);
});

/** Observer events bracket real outcomes: no premature completed. */
// @lat: [[unit-providers#Provider unit tests#provider observer events match batch outcomes]]
describe('provider observer events match batch outcomes', () => {
  test('a misplaced phase call is rejected without ending the day', async () => {
    const run = await createRun({ seed: 'proto-observer' });
    const session = createSession(run);
    const events: {
      status: string;
      requestId: string;
      failureClass?: string;
    }[] = [];
    const result = await runProviderDay(
      session,
      new ScriptedProvider([
        {
          calls: [{ name: 'end_phase' }, { name: 'get_observation' }],
        },
      ]),
      {
        model: 'observer-stub-model',
        observer: (event) => {
          events.push({
            status: event.status,
            requestId: event.requestId,
            ...(event.failureClass === undefined
              ? {}
              : { failureClass: event.failureClass }),
          });
        },
      },
    );
    expect(result.outcome).toBe('completed');
    expect(events.some((event) => event.status === 'failed')).toBe(false);
    expect(events.some((event) => event.failureClass === 'agent_failure')).toBe(
      false,
    );
  }, 120_000);
});

/** Model-listing failures fail preflight and degrade discovery honestly. */
// @lat: [[unit-providers#Provider unit tests#model listing failures are errors, not silent defaults]]
describe('model listing failures are errors, not silent defaults', () => {
  function failingListAdapter(): ProviderAdapter {
    return {
      name: 'listing-stub',
      invoke: (request: ProviderRequest) =>
        Promise.resolve(okResponse(request, '```json {"calls": []}```')),
      listModels: () => Promise.reject(new Error('boom')),
    };
  }

  test('preflight fails when listing throws', async () => {
    const report = await preflightProvider(failingListAdapter(), 'any-model');
    expect(report.errors.length).toBeGreaterThan(0);
  });

  test('discovery records the listing-error fallback source', async () => {
    const discovered = await discoverObservationChars(
      failingListAdapter(),
      'any-model',
    );
    expect(discovered.maxChars).toBe(12_000);
    expect(discovered.source).toBe('fallback:list-error');
    expect(discovered.contextTokens).toBeNull();
  });
});

/** Prompt windows never claim truncation that did not happen. */
// @lat: [[unit-providers#Provider unit tests#prompt windows are honest about truncation]]
describe('prompt windows are honest about truncation', () => {
  test('buildDayPrompt carries no always-false truncated flag', async () => {
    const run = await createRun({ seed: 'proto-window' });
    const window = buildDayPrompt(createSession(run), 0, 12_000).window;
    expect('truncated' in window).toBe(false);
    expect(window.overflow).toBe(true);
  });

  test('reflection phases are named in the next prompt', async () => {
    const run = await createRun({ seed: 'proto-reflection-prompt' });
    const session = createSession(run);
    session.reflectionPhase = true;
    const { prompt } = buildDayPrompt(session, 0, 12_000);
    expect(prompt).toContain('Reflection pending');
  });

  test('overflow is explicit on the window without implying truncation', async () => {
    const run = await createRun({ seed: 'proto-window' });
    const tiny = buildDayPrompt(createSession(run), 0, 10);
    expect(tiny.window.overflow).toBe(true);
    expect('truncated' in tiny.window).toBe(false);
  });
});

/** Prompt parity helper stays total over transcripts. */
// @lat: [[unit-providers#Provider unit tests#prompt parity ignores channel-neutral fields]]
describe('prompt parity ignores channel-neutral fields', () => {
  test('parity holds across identical recorded days', async () => {
    const first = await createRun({ seed: 'proto-parity' });
    const second = await createRun({ seed: 'proto-parity' });
    const scripted = () =>
      new ScriptedProvider(
        Array.from({ length: 24 }, () => () => ({
          text: '```json {"calls": []}```',
        })),
      );
    const firstResult = await runProviderDay(createSession(first), scripted(), {
      model: 'parity-model',
    });
    const secondResult = await runProviderDay(
      createSession(second),
      scripted(),
      { model: 'parity-model' },
    );
    const parity = comparePromptParity(
      firstResult.transcript,
      secondResult.transcript,
    );
    expect(parity.parityHeld).toBe(true);
  }, 120_000);
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(ScriptedProvider).not.toBeAny();
expectTypeOf(buildDayPrompt).not.toBeAny();
expectTypeOf(comparePromptParity).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(createSession).not.toBeAny();
expectTypeOf(discoverObservationChars).not.toBeAny();
expectTypeOf(preflightProvider).not.toBeAny();
expectTypeOf(promptFingerprint).not.toBeAny();
expectTypeOf(runProviderDay).not.toBeAny();
expectTypeOf(seasonFailureClass).not.toBeAny();
