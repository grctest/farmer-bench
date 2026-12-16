/** Adapts the Ollama client to the benchmark's agent-provider request contract. */
import { Ollama } from 'ollama';
import type { UnknownRecord } from 'type-fest';
import { requestMessages, toOllamaMessages } from './messages.ts';
import { withProviderTimeout } from './transport.ts';
import {
  classifyProviderError,
  type ProviderAdapter,
  type ProviderDiscoveryOptions,
  ProviderError,
  type ProviderModel,
  type ProviderPreflight,
  type ProviderRequest,
  type ProviderResponse,
  requestFingerprint,
  splitUsage,
} from './types.ts';

/** Minimal structural facade over the Ollama chat client used by the provider. */
export interface OllamaClient {
  chat(input: UnknownRecord): Promise<unknown>;
  list(): Promise<unknown>;
}

/** Asserts an unknown value exposes the Ollama chat/list surface. */
function assertOllamaClient(value: unknown): asserts value is OllamaClient {
  const record =
    typeof value === 'object' && value !== null
      ? (value as UnknownRecord)
      : undefined;
  if (
    record === undefined ||
    typeof record['chat'] !== 'function' ||
    typeof record['list'] !== 'function'
  ) {
    throw new TypeError('Ollama client does not expose chat() and list()');
  }
}

/** Optional client override and context-length fallback for local Ollama runs. */
export interface OllamaProviderOptions {
  readonly client?: OllamaClient;
  /** Effective `num_ctx` when the server does not advertise a context length. */
  readonly effectiveContextTokens?: number;
}

// @lat: [[providers#Providers#Adapters#Live model adapters]]
/** Local Ollama LLM provider adapter implementing the shared provider contract. */
export class OllamaProvider implements ProviderAdapter {
  readonly name = 'ollama';
  private readonly client: OllamaClient;
  private readonly baseUrl: string;
  private readonly effectiveContextTokens: number;

  constructor(
    baseUrl = 'http://localhost:11434',
    options: OllamaProviderOptions = {},
  ) {
    this.baseUrl = baseUrl;
    const raw: unknown = options.client ?? new Ollama({ host: baseUrl });
    assertOllamaClient(raw);
    this.client = raw;
    this.effectiveContextTokens =
      options.effectiveContextTokens !== undefined &&
      Number.isFinite(options.effectiveContextTokens) &&
      options.effectiveContextTokens > 0
        ? Math.floor(options.effectiveContextTokens)
        : 0;
  }

  /** Sends a non-streaming chat request to the configured local Ollama model. */
  async invoke(request: ProviderRequest): Promise<ProviderResponse> {
    const started = Date.now();
    const controller = new AbortController();
    const signal =
      request.signal === undefined
        ? controller.signal
        : AbortSignal.any([request.signal, controller.signal]);
    try {
      const pending = this.client.chat({
        model: request.model,
        messages: toOllamaMessages(requestMessages(request)),
        stream: false,
        signal,
        ...(request.tools !== undefined && request.tools.length > 0
          ? {
              tools: request.tools.map((tool) => ({
                type: 'function',
                function: {
                  name: tool.name,
                  description: tool.description,
                  parameters: tool.inputSchema,
                },
              })),
            }
          : {}),
        options: {
          ...(request.maxTokens === undefined
            ? {}
            : { num_predict: request.maxTokens }),
          ...(request.temperature === undefined
            ? {}
            : { temperature: request.temperature }),
          ...(this.effectiveContextTokens === 0
            ? {}
            : { num_ctx: this.effectiveContextTokens }),
        },
      });
      const response = await withProviderTimeout(pending, {
        timeoutMs: request.timeoutMs,
        provider: this.name,
        signal: request.signal,
        onTimeout: () => controller.abort(),
      });
      const record = asRecord(response);
      const usage = splitUsage(
        numeric(record['prompt_eval_count']),
        numeric(record['eval_count']),
        undefined,
      );
      const message = asRecord(record['message']);
      return {
        text: typeof message['content'] === 'string' ? message['content'] : '',
        model:
          typeof record['model'] === 'string' ? record['model'] : request.model,
        tokensUsed: usage.totalTokens,
        usage,
        latencyMs: Date.now() - started,
        finishReason:
          typeof record['done_reason'] === 'string'
            ? record['done_reason']
            : 'stop',
        toolCalls: normalizeToolCalls(
          message['tool_calls'] ?? message['toolCalls'],
        ),
        promptFingerprint: requestFingerprint(request),
      };
    } catch (error) {
      if (error instanceof ProviderError) throw error;
      throw classifyProviderError(this.name, error);
    }
  }

  /** Lists models served by the configured Ollama instance.
   *
   * Listing failures throw a classified ProviderError (never an empty list)
   * so preflight and context discovery can tell "no models" apart from
   * "could not ask".
   */
  async listModels(
    options?: ProviderDiscoveryOptions,
  ): Promise<readonly ProviderModel[]> {
    try {
      const listing = asRecord(
        await withProviderTimeout(this.client.list(), {
          timeoutMs: options?.timeoutMs ?? 30_000,
          provider: this.name,
          signal: options?.signal,
        }),
      );
      const models = Array.isArray(listing['models']) ? listing['models'] : [];
      return models
        .map((entry) => asRecord(entry))
        .map((model) =>
          typeof model['name'] === 'string'
            ? model['name']
            : typeof model['model'] === 'string'
              ? model['model']
              : null,
        )
        .filter((id): id is string => id !== null)
        .map((id) => ({
          id,
          contextTokens: this.effectiveContextTokens,
          supportsTools: true,
        }));
    } catch (error) {
      if (error instanceof ProviderError) throw error;
      throw classifyProviderError(this.name, error);
    }
  }

  /** Checks that the Ollama server answers a model listing. */
  async preflight(
    options?: ProviderDiscoveryOptions,
  ): Promise<ProviderPreflight> {
    try {
      await withProviderTimeout(this.client.list(), {
        timeoutMs: options?.timeoutMs ?? 30_000,
        provider: this.name,
        signal: options?.signal,
      });
      return {
        ok: true,
        provider: this.name,
        message: `reachable at ${this.baseUrl}`,
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      return {
        ok: false,
        provider: this.name,
        message: `unreachable at ${this.baseUrl}: ${message}`,
      };
    }
  }
}

/** Coerces an unknown value to a record for defensive response parsing. */
function asRecord(value: unknown): UnknownRecord {
  return value !== null && typeof value === 'object'
    ? (value as UnknownRecord)
    : {};
}

/** Returns a finite number or undefined. */
function numeric(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value)
    ? value
    : undefined;
}

/** Normalizes Ollama tool-call shapes to provider-neutral records. */
function normalizeToolCalls(
  value: unknown,
): readonly { name: string; args: unknown }[] {
  if (!Array.isArray(value)) return [];
  const calls: { name: string; args: unknown }[] = [];
  for (const entry of value) {
    const call = asRecord(entry);
    const fn = asRecord(call['function']);
    const name =
      typeof call['name'] === 'string'
        ? call['name']
        : typeof fn['name'] === 'string'
          ? fn['name']
          : null;
    if (name === null) continue;
    const args = fn['arguments'] ?? call['args'] ?? call['arguments'] ?? {};
    calls.push({
      ...(typeof call['id'] === 'string' ? { id: call['id'] } : {}),
      name,
      args: parseArguments(args),
    });
  }
  return calls;
}

/** Parses JSON-string arguments while preserving object arguments. */
function parseArguments(value: unknown): unknown {
  if (typeof value !== 'string') return value ?? {};
  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
}
