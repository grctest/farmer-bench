/** OpenRouter adapter contract. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { MockProvider } from '../../../src/farmbench/providers/mock.ts';
import {
  type OllamaClient,
  OllamaProvider,
} from '../../../src/farmbench/providers/ollama.ts';
import {
  type OpenRouterClient,
  OpenRouterProvider,
} from '../../../src/farmbench/providers/openrouter.ts';
import { preflightProvider } from '../../../src/farmbench/providers/preflight.ts';
import { ScriptedProvider } from '../../../src/farmbench/providers/scripted.ts';
import {
  buildDayPrompt,
  comparePromptParity,
  type ProviderAttemptEvent,
  runProviderDay,
} from '../../../src/farmbench/providers/session.ts';
import {
  type ProviderAdapter,
  ProviderError,
  type ProviderRequest,
  type ProviderResponse,
  promptFingerprint,
  requestFingerprint,
} from '../../../src/farmbench/providers/types.ts';
import { createSession } from '../../../src/farmbench/runner/dispatcher.ts';

/** Open router client. */
function openRouterClient(
  response: unknown,
  models: unknown = { data: [{ id: 'm', context_length: 8192 }] },
): OpenRouterClient {
  return {
    chat: { send: async () => response },
    models: { list: async () => models },
  };
}

// @lat: [[unit-providers#Provider unit tests#OpenRouter adapter contract]]
describe('OpenRouter adapter contract', () => {
  test('normalizes text, nested tool calls, usage, context and preflight', async () => {
    const provider = new OpenRouterProvider('test-key', {
      client: openRouterClient({
        model: 'openrouter/model',
        choices: [
          {
            message: {
              content: [{ type: 'text', text: 'hello ' }, { text: 'world' }],
              toolCalls: [
                { function: { name: 'get_fields', arguments: '{"x":1}' } },
              ],
            },
            finishReason: 'tool_calls',
          },
        ],
        usage: { promptTokens: 3, completionTokens: 4, totalTokens: 7 },
      }),
    });
    const response = await provider.invoke({
      model: 'm',
      prompt: 'hello',
    });
    expect(response).toMatchObject({
      text: 'hello world',
      model: 'openrouter/model',
      tokensUsed: 7,
      finishReason: 'tool_calls',
      usage: { promptTokens: 3, completionTokens: 4, totalTokens: 7 },
    });
    expect(response.toolCalls).toEqual([
      { name: 'get_fields', args: { x: 1 } },
    ]);
    expect(response.promptFingerprint).toBe(promptFingerprint('hello'));

    expect(await provider.listModels()).toEqual([
      { id: 'm', contextTokens: 8192, supportsTools: true },
    ]);
    expect(await provider.preflight()).toEqual({
      ok: true,
      provider: 'openrouter',
      message: 'credentials present',
    });
  });

  test('classifies errors and fails closed without credentials', async () => {
    const failing = new OpenRouterProvider('test-key', {
      client: {
        chat: {
          send: async () => {
            throw Object.assign(new Error('rate limited'), { status: 429 });
          },
        },
        models: { list: async () => ({ data: [] }) },
      },
    });
    await expect(
      failing.invoke({ model: 'm', prompt: 'hi' }),
    ).rejects.toMatchObject({ code: 'RATE_LIMIT', retryable: true });

    const unconfigured = new OpenRouterProvider(undefined);
    await expect(
      unconfigured.invoke({ model: 'm', prompt: 'hi' }),
    ).rejects.toBeInstanceOf(ProviderError);
    expect(await unconfigured.listModels()).toEqual([]);
    expect((await unconfigured.preflight()).ok).toBe(false);
  });
});

// @lat: [[unit-providers#Provider unit tests#Ollama adapter contract]]
describe('Ollama adapter contract', () => {
  test('normalizes chat, tool calls, effective context, and preflight', async () => {
    let chatInput: Record<string, unknown> | undefined;
    const client: OllamaClient = {
      chat: async (input) => {
        chatInput = input;
        return {
          model: 'llama',
          message: {
            content: 'local',
            tool_calls: [
              { function: { name: 'get_fields', arguments: { x: 2 } } },
            ],
          },
          prompt_eval_count: 5,
          eval_count: 6,
          done_reason: 'stop',
        };
      },
      list: async () => ({ models: [{ name: 'llama' }] }),
    };
    const provider = new OllamaProvider('http://localhost:11434', {
      client,
      effectiveContextTokens: 4096,
    });
    const response = await provider.invoke({
      model: 'llama',
      prompt: 'hi',
      maxTokens: 12,
    });
    expect(response).toMatchObject({
      text: 'local',
      tokensUsed: 11,
      finishReason: 'stop',
      usage: { promptTokens: 5, completionTokens: 6, totalTokens: 11 },
    });
    expect(response.toolCalls).toEqual([
      { name: 'get_fields', args: { x: 2 } },
    ]);
    expect(chatInput).toMatchObject({
      model: 'llama',
      stream: false,
      options: { num_predict: 12, num_ctx: 4096 },
    });
    expect(await provider.listModels()).toEqual([
      { id: 'llama', contextTokens: 4096, supportsTools: true },
    ]);
    expect((await provider.preflight()).ok).toBe(true);
  });

  test('reads context and tool support from show without overstating a pin', async () => {
    const provider = new OllamaProvider('http://127.0.0.1:11434', {
      effectiveContextTokens: 8192,
      client: {
        chat: async () => ({}),
        list: async () => ({
          models: [{ name: 'pinned' }, { name: 'plain' }],
        }),
        show: async ({ model }) =>
          model === 'pinned'
            ? {
                capabilities: ['completion', 'tools'],
                serving_context_length: 65_536,
                model_info: { 'llama.context_length': 4_096 },
              }
            : {
                capabilities: ['completion'],
                parameters: 'temperature 0.7\nnum_ctx 2048',
              },
      },
    });
    expect(await provider.listModels()).toEqual([
      { id: 'pinned', contextTokens: 4096, supportsTools: true },
      { id: 'plain', contextTokens: 8192, supportsTools: false },
    ]);
  });

  test('falls back to the serving context when no pin is set', async () => {
    const provider = new OllamaProvider('http://127.0.0.1:11434', {
      client: {
        chat: async () => ({}),
        list: async () => ({ models: [{ name: 'served' }] }),
        show: async () => ({
          capabilities: ['completion', 'tools'],
          serving_context_length: 32_768,
        }),
      },
    });
    expect(await provider.listModels()).toEqual([
      { id: 'served', contextTokens: 32768, supportsTools: true },
    ]);
  });

  test('reports unreachable servers with classified listing errors', async () => {
    const provider = new OllamaProvider('http://localhost:11434', {
      client: {
        chat: async () => {
          throw new Error('connection refused');
        },
        list: async () => {
          throw new Error('connection refused');
        },
      },
    });
    const preflight = await provider.preflight();
    expect(preflight.ok).toBe(false);
    expect(preflight.message).toContain('unreachable');
    // Listing failures throw a classified error (never a silent empty list)
    // so callers can tell "unreachable" apart from "no models".
    await expect(provider.listModels()).rejects.toMatchObject({
      code: 'UNKNOWN',
    });
    await expect(
      provider.invoke({ model: 'llama', prompt: 'hi' }),
    ).rejects.toMatchObject({ code: 'UNKNOWN' });
  });
});

// @lat: [[unit-providers#Provider unit tests#scripted provider and preflight matrix]]
describe('scripted provider and preflight matrix', () => {
  test('mock provider reports deterministic model and preflight metadata', async () => {
    const mock = new MockProvider([
      { id: 'm', contextTokens: 1024, supportsTools: true },
    ]);
    expect(await mock.listModels()).toEqual([
      { id: 'm', contextTokens: 1024, supportsTools: true },
    ]);
    expect(await mock.preflight()).toMatchObject({
      ok: true,
      provider: 'mock',
    });
    const response = await mock.invoke({ model: 'm', prompt: 'hello' });
    expect(response.promptFingerprint).toBe(promptFingerprint('hello'));
  });

  test('replays scripted turns and fails explicit provider errors', async () => {
    const provider = new ScriptedProvider([
      { calls: [{ name: 'get_observation' }], usage: { totalTokens: 2 } },
      { error: { code: 'MODEL_NOT_FOUND', message: 'no model' } },
    ]);
    const first = await provider.invoke({ model: 'm', prompt: 'one' });
    expect(first.text).toContain('get_observation');
    expect(first.usage.totalTokens).toBe(2);
    await expect(
      provider.invoke({ model: 'm', prompt: 'two' }),
    ).rejects.toMatchObject({ code: 'MODEL_NOT_FOUND' });
    const exhausted = await provider.invoke({ model: 'm', prompt: 'three' });
    expect(exhausted.text).toBe('{"calls":[]}');
  });

  test('records context, model and tool-schema compatibility', async () => {
    const adapter = new ScriptedProvider(
      [{ calls: [{ name: 'get_observation', args: {} }] }],
      {
        models: [{ id: 'm', contextTokens: 32_000, supportsTools: true }],
      },
    );
    const result = await preflightProvider(adapter, 'm', undefined, {
      tools: [
        {
          name: 'get_observation',
          description: 'observe',
          inputSchema: { type: 'object' },
        },
      ],
    });
    expect(result.ok).toBe(true);
    expect(result.metadata).toMatchObject({
      contextTokens: 32_000,
      contextSource: 'model-list',
      supportsTools: true,
      toolSchemaCompatible: true,
    });
  });

  test('fails before a run for missing models, small context, and bad tools', async () => {
    const missing = new ScriptedProvider([{ calls: [] }], {
      models: [{ id: 'other', contextTokens: 1000, supportsTools: true }],
    });
    expect((await preflightProvider(missing, 'wanted')).errors).toContain(
      'model wanted is not listed by scripted',
    );

    const small = new ScriptedProvider([{ calls: [] }], {
      models: [{ id: 'm', contextTokens: 100, supportsTools: true }],
    });
    expect(
      (
        await preflightProvider(small, 'm', undefined, {
          expectedContextTokens: 200,
        })
      ).errors[0],
    ).toContain('context window 100');

    const malformed: ProviderAdapter = {
      name: 'malformed',
      async invoke(): Promise<ProviderResponse> {
        return {
          text: '',
          model: 'm',
          tokensUsed: 1,
          usage: { promptTokens: 1, completionTokens: 0, totalTokens: 1 },
          latencyMs: 1,
          finishReason: 'stop',
          toolCalls: [{ name: 'get_fields', args: null }],
        };
      },
      async listModels() {
        return [{ id: 'm', contextTokens: 4096, supportsTools: true }];
      },
    };
    const result = await preflightProvider(malformed, 'm', undefined, {
      tools: [
        {
          name: 'get_fields',
          description: 'fields',
          inputSchema: { type: 'object' },
        },
      ],
    });
    expect(result.ok).toBe(false);
    expect(result.metadata.toolSchemaCompatible).toBe(false);
  });

  test('redacts secrets from provider diagnostics', async () => {
    const secret = ['sk-or-v1', 'super', 'secret', 'token', 'value'].join('-');
    const failing: ProviderAdapter = {
      name: 'secret-provider',
      async invoke(): Promise<ProviderResponse> {
        throw new Error(`request failed with ${secret}`);
      },
    };
    const result = await preflightProvider(failing, 'm', undefined, {
      secrets: [secret],
    });
    expect(result.errors.join(' ')).not.toContain(secret);
    expect(result.errors.join(' ')).toContain('[REDACTED]');
  });
});

// @lat: [[unit-providers#Provider unit tests#provider session contracts]]
describe('provider session contracts', () => {
  test('records telemetry, failure class and request identity', async () => {
    const run = await createRun({ seed: 'session-failure-contract' });
    const session = createSession(run);
    const events: ProviderAttemptEvent[] = [];
    const failing: ProviderAdapter = {
      name: 'failing',
      async invoke() {
        throw new Error('429 rate limit exceeded');
      },
    };
    const result = await runProviderDay(session, failing, {
      model: 'm',
      observer: (event) => events.push(event),
    });
    expect(result.outcome).toBe('provider_failure');
    expect(result.failureClass).toBe('provider_failure');
    expect(result.transcript[0]?.requestId).toContain(':0-1-morning-0');
    expect(result.transcript[0]).toMatchObject({
      errorCode: 'RATE_LIMIT',
      failureClass: 'provider_failure',
    });
    expect(events.map((event) => event.status)).toEqual(['started', 'failed']);
  });

  test('honours operator interruption without retrying or resuming', async () => {
    const run = await createRun({ seed: 'session-interrupted' });
    const session = createSession(run);
    const controller = new AbortController();
    controller.abort();
    const provider = new ScriptedProvider([{ calls: [] }]);
    const result = await runProviderDay(session, provider, {
      model: 'm',
      signal: controller.signal,
    });
    expect(result.outcome).toBe('interrupted');
    expect(result.failureClass).toBe('interrupted');
    expect(result.interrupted).toBe(true);
    expect(provider.invocations).toBe(0);
  });

  test('floors a tiny window, truncates explicitly, and only overflows when the floor is off', async () => {
    const flooredRun = await createRun({ seed: 'session-overflow' });
    const flooredProvider = new ScriptedProvider([
      { calls: [{ name: 'end_day', args: {} }] },
    ]);
    const floored = await runProviderDay(
      createSession(flooredRun),
      flooredProvider,
      {
        model: 'm',
        maxObservationChars: 10,
        maxRoundsPerPhase: 1,
      },
    );
    expect(floored.outcome).toBe('completed');
    expect(flooredProvider.invocations).toBeGreaterThan(0);
    expect(floored.contextFloorChars).toBeGreaterThan(10);
    expect(flooredProvider.requests[0]?.prompt).toContain('PROMPT TRUNCATED');
    for (const request of flooredProvider.requests) {
      expect(request.prompt).toContain('"deadlines"');
    }

    const overflowRun = await createRun({ seed: 'session-overflow' });
    const overflowSession = createSession(overflowRun);
    const overflowEvents: ProviderAttemptEvent[] = [];
    const overflowProvider = new ScriptedProvider([{ calls: [] }]);
    const overflow = await runProviderDay(overflowSession, overflowProvider, {
      model: 'm',
      maxObservationChars: 10,
      minPromptChars: 0,
      maxRoundsPerPhase: 1,
      observer: (event) => overflowEvents.push(event),
    });
    expect(overflow.outcome).toBe('context_overflow');
    expect(overflow.failureClass).toBe('context_overflow');
    expect(overflowProvider.invocations).toBe(0);
    expect(overflow.transcript[0]?.errorCode).toBe('CONTEXT_OVERFLOW');
    expect(overflow.transcript[0]?.channel).toBe('none');
    expect(overflowEvents.map((event) => event.status)).toEqual([
      'started',
      'failed',
    ]);

    const runA = await createRun({ seed: 'parity-a' });
    const runB = await createRun({ seed: 'parity-a' });
    const adapter = (mismatch: boolean): ProviderAdapter => ({
      name: 'parity',
      async invoke(request: ProviderRequest): Promise<ProviderResponse> {
        return {
          text: '{"calls":[{"name":"end_day","args":{}}]}',
          model: request.model,
          tokensUsed: 1,
          usage: { promptTokens: 1, completionTokens: 0, totalTokens: 1 },
          latencyMs: 1,
          finishReason: 'stop',
          toolCalls: [],
          promptFingerprint: mismatch
            ? promptFingerprint('planted extra context')
            : requestFingerprint(request),
        };
      },
    });
    const first = await runProviderDay(createSession(runA), adapter(false), {
      model: 'm',
      maxRoundsPerPhase: 1,
    });
    const second = await runProviderDay(createSession(runB), adapter(true), {
      model: 'm',
      maxRoundsPerPhase: 1,
    });
    expect(second.transcript[0]?.promptMismatch).toBe(true);
    const parity = comparePromptParity(first.transcript, second.transcript);
    expect(parity.parityHeld).toBe(false);
    expect(parity.mismatchedPrompts).toContain('1:morning:0');
  }, 120_000);

  test('names perturbed tools back to canonical calls in the prompt', async () => {
    const run = await createRun({ seed: 'session-perturbation-prompt' });
    const session = createSession(run);
    const { prompt, window } = buildDayPrompt(session, 0, 20_000, 'none', {
      observability: 'noisy',
      perturbation: 'renamed',
    });
    expect(window.observability).toBe('noisy');
    expect(window.perturbation).toBe('renamed');
    expect(prompt).toContain('get_observation_v2');
    expect(prompt).toContain('"observability":{"level":"noisy"');
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(MockProvider).not.toBeAny();
expectTypeOf(OllamaProvider).not.toBeAny();
expectTypeOf(OpenRouterProvider).not.toBeAny();
expectTypeOf(ProviderError).not.toBeAny();
expectTypeOf(ScriptedProvider).not.toBeAny();
expectTypeOf(buildDayPrompt).not.toBeAny();
expectTypeOf(comparePromptParity).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(createSession).not.toBeAny();
expectTypeOf(preflightProvider).not.toBeAny();
expectTypeOf(promptFingerprint).not.toBeAny();
expectTypeOf(runProviderDay).not.toBeAny();
