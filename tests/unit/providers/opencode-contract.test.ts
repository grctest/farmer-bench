/** opencode adapter contract. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import {
  type OpencodeHttp,
  type OpencodeHttpRequest,
  type OpencodeHttpResponse,
  OpencodeProvider,
} from '../../../src/farmbench/providers/opencode.ts';
import {
  ProviderError,
  promptFingerprint,
} from '../../../src/farmbench/providers/types.ts';

interface RecordedCall {
  readonly url: string;
  readonly request: OpencodeHttpRequest;
}

function recordingHttp(
  respond: (url: string, request: OpencodeHttpRequest) => OpencodeHttpResponse,
): { readonly http: OpencodeHttp; readonly calls: RecordedCall[] } {
  const calls: RecordedCall[] = [];
  return {
    calls,
    http: async (url, request) => {
      calls.push({ url, request });
      return respond(url, request);
    },
  };
}

function jsonResponse(
  body: unknown,
  status = 200,
  headers: Readonly<Record<string, string>> = {},
): OpencodeHttpResponse {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: {
      get: (name: string) => headers[name.toLowerCase()] ?? null,
    },
    json: async () => body,
    text: async () => JSON.stringify(body),
  };
}

// @lat: [[unit-providers#Provider unit tests#opencode adapter contract]]
describe('opencode adapter contract', () => {
  test('normalizes text, tool calls, usage and preflight', async () => {
    const { http, calls } = recordingHttp(() =>
      jsonResponse({
        model: 'opencode/model',
        choices: [
          {
            message: {
              content: [{ type: 'text', text: 'hello ' }, { text: 'world' }],
              tool_calls: [
                { function: { name: 'get_fields', arguments: '{"x":1}' } },
              ],
            },
            finish_reason: 'tool_calls',
          },
        ],
        usage: { prompt_tokens: 3, completion_tokens: 4, total_tokens: 7 },
      }),
    );
    const provider = new OpencodeProvider('test-key', { http });
    const response = await provider.invoke({
      model: 'm',
      prompt: 'hello',
      maxTokens: 64,
      temperature: 0,
      tools: [
        {
          name: 'get_observation',
          description: 'Observe the farm.',
          inputSchema: { type: 'object' },
        },
      ],
    });
    expect(response).toMatchObject({
      text: 'hello world',
      model: 'opencode/model',
      tokensUsed: 7,
      finishReason: 'tool_calls',
      usage: { promptTokens: 3, completionTokens: 4, totalTokens: 7 },
    });
    expect(response.toolCalls).toEqual([
      { name: 'get_fields', args: { x: 1 } },
    ]);
    expect(response.promptFingerprint).toBe(promptFingerprint('hello'));

    expect(calls[0]?.url).toBe(
      'https://opencode.ai/inference/openai/v1/chat/completions',
    );
    expect(calls[0]?.request.method).toBe('POST');
    expect(calls[0]?.request.headers['Authorization']).toBe('Bearer test-key');
    expect(JSON.parse(calls[0]?.request.body ?? '{}')).toEqual({
      model: 'm',
      messages: [{ role: 'user', content: 'hello' }],
      max_tokens: 64,
      temperature: 0,
      tools: [
        {
          type: 'function',
          function: {
            name: 'get_observation',
            description: 'Observe the farm.',
            parameters: { type: 'object' },
          },
        },
      ],
    });
    expect(await provider.preflight()).toEqual({
      ok: true,
      provider: 'opencode',
      message: 'credentials present',
    });
  });

  test('preserves provider tool-call ids and redacts its key from errors', async () => {
    const secret = 'oc-super-secret-token-value';
    const { http } = recordingHttp(() =>
      jsonResponse({
        choices: [
          {
            message: {
              content: '',
              tool_calls: [
                {
                  id: 'call-9',
                  function: { name: 'get_fields', arguments: '{}' },
                },
              ],
            },
          },
        ],
        usage: {},
      }),
    );
    const provider = new OpencodeProvider(secret, { http });
    expect(
      (await provider.invoke({ model: 'm', prompt: 'hi' })).toolCalls,
    ).toEqual([{ id: 'call-9', name: 'get_fields', args: {} }]);

    const failing = new OpencodeProvider(secret, {
      http: async () => jsonResponse({ error: `bad key ${secret}` }, 401),
    });
    const error = await failing
      .invoke({ model: 'm', prompt: 'hi' })
      .catch((cause: unknown) => cause as Error);
    expect(String(error)).not.toContain(secret);
    expect(String(error)).toContain('[REDACTED]');
  });

  test('lists models and classifies listing failures', async () => {
    const { http } = recordingHttp(() =>
      jsonResponse({
        data: [
          {
            id: 'm1',
            limit: { context: 1_000_000, output: 384_000 },
            capabilities: { tools: { supported: true } },
          },
          {
            id: 'm2',
            limit: { context: 32_768 },
            capabilities: { tools: { supported: false } },
          },
          { id: 'm3', tool_call: false },
        ],
      }),
    );
    const provider = new OpencodeProvider('test-key', { http });
    expect(await provider.listModels()).toEqual([
      { id: 'm1', contextTokens: 1_000_000, supportsTools: true },
      { id: 'm2', contextTokens: 32_768, supportsTools: false },
      { id: 'm3', contextTokens: 0, supportsTools: false },
    ]);

    const limited = new OpencodeProvider('test-key', {
      http: async () => jsonResponse({ error: 'rate limited' }, 429),
    });
    await expect(limited.listModels()).rejects.toMatchObject({
      code: 'RATE_LIMIT',
      retryable: true,
    });
  });

  test('renders a multi-turn conversation into the chat body', async () => {
    const { http, calls } = recordingHttp(() =>
      jsonResponse({
        choices: [{ message: { content: 'ok' } }],
        usage: {},
      }),
    );
    const provider = new OpencodeProvider('test-key', { http });
    await provider.invoke({
      model: 'm',
      prompt: 'next',
      messages: [
        { role: 'user', content: 'first' },
        {
          role: 'assistant',
          content: '',
          toolCalls: [
            {
              id: 'call-1',
              name: 'get_observation',
              args: { phase: 'morning' },
            },
          ],
        },
        {
          role: 'tool',
          content: '{"ok":true}',
          toolCallId: 'call-1',
          toolName: 'get_observation',
        },
        { role: 'user', content: 'next' },
      ],
    });
    expect(JSON.parse(calls[0]?.request.body ?? '{}').messages).toEqual([
      { role: 'user', content: 'first' },
      {
        role: 'assistant',
        content: '',
        tool_calls: [
          {
            id: 'call-1',
            type: 'function',
            function: {
              name: 'get_observation',
              arguments: '{"phase":"morning"}',
            },
          },
        ],
      },
      { role: 'tool', content: '{"ok":true}', tool_call_id: 'call-1' },
      { role: 'user', content: 'next' },
    ]);
  });

  test('preserves Retry-After on classified HTTP errors', async () => {
    const limited = new OpencodeProvider('test-key', {
      http: async () =>
        jsonResponse({ error: 'rate limited' }, 429, { 'retry-after': '2' }),
    });
    await expect(
      limited.invoke({ model: 'm', prompt: 'hi' }),
    ).rejects.toMatchObject({
      code: 'RATE_LIMIT',
      retryable: true,
      retryAfterMs: 2_000,
    });
  });

  test('classifies chat errors and fails closed without credentials', async () => {
    const unauthorized = new OpencodeProvider('test-key', {
      http: async () => jsonResponse({ error: 'unauthorized' }, 401),
    });
    await expect(
      unauthorized.invoke({ model: 'm', prompt: 'hi' }),
    ).rejects.toMatchObject({ code: 'AUTH', retryable: false });

    const unconfigured = new OpencodeProvider(undefined);
    await expect(
      unconfigured.invoke({ model: 'm', prompt: 'hi' }),
    ).rejects.toBeInstanceOf(ProviderError);
    expect(await unconfigured.listModels()).toEqual([]);
    expect((await unconfigured.preflight()).ok).toBe(false);
  });

  test('times out a hanging request instead of waiting forever', async () => {
    const provider = new OpencodeProvider('test-key', {
      http: () => new Promise<OpencodeHttpResponse>(() => {}),
    });
    await expect(
      provider.invoke({ model: 'm', prompt: 'hi', timeoutMs: 20 }),
    ).rejects.toMatchObject({ code: 'TIMEOUT', retryable: true });
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(OpencodeProvider).not.toBeAny();
