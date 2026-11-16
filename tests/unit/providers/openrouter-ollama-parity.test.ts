/** OpenRouter/Ollama SDK-behavior parity: same request, same normalized contract. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import {
  type OllamaClient,
  OllamaProvider,
} from '../../../src/farmbench/providers/ollama.ts';
import {
  type OpenRouterClient,
  OpenRouterProvider,
} from '../../../src/farmbench/providers/openrouter.ts';
import type { ProviderRequest } from '../../../src/farmbench/providers/types.ts';

const REQUEST: ProviderRequest = {
  model: 'parity-model',
  prompt: 'parity prompt',
  maxTokens: 64,
  temperature: 0,
  tools: [
    {
      name: 'get_observation',
      description: 'Observe the farm.',
      inputSchema: { title: 'get_observationInput', type: 'object' },
    },
  ],
  timeoutMs: 5_000,
};

/** Equivalent SDK payloads: same logical content in each SDK's native shape. */
// @lat: [[unit-providers#Provider unit tests#OpenRouter/Ollama SDK-behavior parity]]
describe('OpenRouter/Ollama SDK-behavior parity', () => {
  test('same request normalizes to the same contract', async () => {
    const openRouter = new OpenRouterProvider('test-key', {
      client: {
        chat: {
          send: async () => ({
            model: 'openrouter/parity-model',
            choices: [
              {
                message: {
                  content: 'parity answer',
                  tool_calls: [
                    {
                      function: {
                        name: 'get_observation',
                        arguments: '{"phase":"morning"}',
                      },
                    },
                  ],
                },
                finish_reason: 'tool_calls',
              },
            ],
            usage: {
              prompt_tokens: 11,
              completion_tokens: 5,
              total_tokens: 16,
            },
          }),
        },
        models: { list: async () => ({ data: [] }) },
      } satisfies OpenRouterClient,
    });
    const ollama = new OllamaProvider('http://localhost:11434', {
      client: {
        chat: async () => ({
          model: 'parity-model',
          message: {
            content: 'parity answer',
            tool_calls: [
              {
                function: {
                  name: 'get_observation',
                  arguments: { phase: 'morning' },
                },
              },
            ],
          },
          done_reason: 'tool_calls',
          prompt_eval_count: 11,
          eval_count: 5,
        }),
        list: async () => ({ models: [] }),
      } satisfies OllamaClient,
    });
    const fromOpenRouter = await openRouter.invoke(REQUEST);
    const fromOllama = await ollama.invoke(REQUEST);
    for (const response of [fromOpenRouter, fromOllama]) {
      expect(response.text).toBe('parity answer');
      expect(response.tokensUsed).toBe(16);
      expect(response.usage).toEqual({
        promptTokens: 11,
        completionTokens: 5,
        totalTokens: 16,
      });
      expect(response.toolCalls).toEqual([
        { name: 'get_observation', args: { phase: 'morning' } },
      ]);
      expect(response.finishReason).toBe('tool_calls');
    }
    // Same prompt through either SDK reports the same fingerprint.
    expect(fromOpenRouter.promptFingerprint).toBe(fromOllama.promptFingerprint);
    expect(fromOpenRouter.model).toBe('openrouter/parity-model');
    expect(fromOllama.model).toBe('parity-model');
  });

  test('equivalent failures classify into the same error taxonomy', async () => {
    const unauthorized: OpenRouterClient = {
      chat: {
        send: async () => {
          throw Object.assign(new Error('unauthorized'), { status: 401 });
        },
      },
      models: { list: async () => ({ data: [] }) },
    };
    const openRouter = new OpenRouterProvider('test-key', {
      client: unauthorized,
    });
    const ollama = new OllamaProvider('http://localhost:11434', {
      client: {
        chat: async () => {
          throw Object.assign(new Error('unauthorized'), { status: 401 });
        },
        list: async () => ({ models: [] }),
      } satisfies OllamaClient,
    });
    await expect(openRouter.invoke(REQUEST)).rejects.toMatchObject({
      code: 'AUTH',
      retryable: false,
    });
    await expect(ollama.invoke(REQUEST)).rejects.toMatchObject({
      code: 'AUTH',
      retryable: false,
    });
  });

  test('both adapters time out with TIMEOUT instead of hanging', async () => {
    const hanging: OpenRouterClient = {
      chat: { send: () => new Promise(() => {}) },
      models: { list: async () => ({ data: [] }) },
    };
    const openRouter = new OpenRouterProvider('test-key', {
      client: hanging,
    });
    const ollama = new OllamaProvider('http://localhost:11434', {
      client: {
        chat: () => new Promise(() => {}),
        list: async () => ({ models: [] }),
      } satisfies OllamaClient,
    });
    const quick = { ...REQUEST, timeoutMs: 20 };
    await expect(openRouter.invoke(quick)).rejects.toMatchObject({
      code: 'TIMEOUT',
      retryable: true,
    });
    await expect(ollama.invoke(quick)).rejects.toMatchObject({
      code: 'TIMEOUT',
      retryable: true,
    });
  });

  test('model listings normalize to id, context, and tool support', async () => {
    const openRouter = new OpenRouterProvider('test-key', {
      client: {
        chat: { send: async () => ({}) },
        models: {
          list: async () => ({
            data: [
              {
                id: 'or-model',
                context_length: 32_768,
                supported_parameters: ['tools'],
              },
            ],
          }),
        },
      } satisfies OpenRouterClient,
    });
    const ollama = new OllamaProvider('http://localhost:11434', {
      effectiveContextTokens: 4_096,
      client: {
        chat: async () => ({}),
        list: async () => ({ models: [{ name: 'ollama-model' }] }),
      } satisfies OllamaClient,
    });
    expect(await openRouter.listModels()).toEqual([
      { id: 'or-model', contextTokens: 32768, supportsTools: true },
    ]);
    expect(await ollama.listModels()).toEqual([
      { id: 'ollama-model', contextTokens: 4096, supportsTools: true },
    ]);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(OllamaProvider).not.toBeAny();
expectTypeOf(OpenRouterProvider).not.toBeAny();
