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
  /** Model metadata endpoint; older clients and fakes may omit it. */
  show?(input: UnknownRecord): Promise<unknown>;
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
  /**
   * Explicit `num_ctx` sent with every request and used as the observation
   * budget. Omitted leaves the choice to the Ollama server.
   */
  readonly effectiveContextTokens?: number;
}

/** Longest a single model metadata lookup may take during discovery. */
const SHOW_TIMEOUT_MS = 5_000;

// @lat: [[providers#Providers#Adapters#Live model adapters]]
/** Local Ollama LLM provider adapter implementing the shared provider contract. */
export class OllamaProvider implements ProviderAdapter {
  readonly name = 'ollama';
  private readonly clientOverride: OllamaClient | undefined;
  private readonly baseUrl: string;
  private readonly effectiveContextTokens: number;

  constructor(
    baseUrl = 'http://127.0.0.1:11434',
    options: OllamaProviderOptions = {},
  ) {
    this.baseUrl = baseUrl;
    if (options.client !== undefined) {
      assertOllamaClient(options.client);
      this.clientOverride = options.client;
    }
    this.effectiveContextTokens =
      options.effectiveContextTokens !== undefined &&
      Number.isFinite(options.effectiveContextTokens) &&
      options.effectiveContextTokens > 0
        ? Math.floor(options.effectiveContextTokens)
        : 0;
  }

  /**
   * Builds a client bound to one request signal.
   *
   * ollama-js does not forward a signal on non-streaming chat or on list, so
   * the signal is injected through the client's fetch instead.
   */
  private clientFor(signal: AbortSignal | undefined): OllamaClient {
    if (this.clientOverride !== undefined) return this.clientOverride;
    const client = new Ollama({
      host: this.baseUrl,
      fetch: fetchWithSignal(signal),
    });
    assertOllamaClient(client);
    return client;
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
      const pending = this.clientFor(signal).chat({
        model: request.model,
        messages: toOllamaMessages(requestMessages(request)),
        stream: false,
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
    const controller = new AbortController();
    const signal =
      options?.signal === undefined
        ? controller.signal
        : AbortSignal.any([options.signal, controller.signal]);
    try {
      const listing = asRecord(
        await withProviderTimeout(this.clientFor(signal).list(), {
          timeoutMs: options?.timeoutMs ?? 30_000,
          provider: this.name,
          signal: options?.signal,
          onTimeout: () => controller.abort(),
        }),
      );
      const models = Array.isArray(listing['models']) ? listing['models'] : [];
      const ids = models
        .map((entry) => asRecord(entry))
        .map((model) =>
          typeof model['name'] === 'string'
            ? model['name']
            : typeof model['model'] === 'string'
              ? model['model']
              : null,
        )
        .filter((id): id is string => id !== null);
      return await Promise.all(
        ids.map((id) => this.describeModel(id, options?.signal)),
      );
    } catch (error) {
      if (error instanceof ProviderError) throw error;
      throw classifyProviderError(this.name, error);
    }
  }

  /**
   * Reads one model's advertised capabilities and context.
   *
   * `/api/tags` carries neither, so `/api/show` fills them in when available:
   * `capabilities` decides tool support and the effective context is the
   * explicit pin (capped by the model maximum), else the server's serving
   * context, else a Modelfile `num_ctx`. Unknown stays 0 rather than guessing
   * a window the request would not actually get.
   */
  private async describeModel(
    id: string,
    signal: AbortSignal | undefined,
  ): Promise<ProviderModel> {
    const fallback: ProviderModel = {
      id,
      contextTokens: this.effectiveContextTokens,
      supportsTools: true,
    };
    const controller = new AbortController();
    const showSignal =
      signal === undefined
        ? controller.signal
        : AbortSignal.any([signal, controller.signal]);
    const client = this.clientFor(showSignal);
    if (client.show === undefined) return fallback;
    try {
      const shown = asRecord(
        await withProviderTimeout(client.show({ model: id }), {
          timeoutMs: SHOW_TIMEOUT_MS,
          provider: this.name,
          signal,
          onTimeout: () => controller.abort(),
        }),
      );
      const capabilities = Array.isArray(shown['capabilities'])
        ? shown['capabilities'].filter(
            (entry): entry is string => typeof entry === 'string',
          )
        : undefined;
      const modelMax = contextLengthFromInfo(shown['model_info']);
      const pinned = this.effectiveContextTokens;
      const contextTokens =
        pinned > 0
          ? modelMax === undefined
            ? pinned
            : Math.min(pinned, modelMax)
          : (positiveInteger(shown['serving_context_length']) ??
            numCtxFromParameters(shown['parameters']) ??
            0);
      return {
        id,
        contextTokens,
        supportsTools:
          capabilities === undefined ? true : capabilities.includes('tools'),
      };
    } catch {
      return fallback;
    }
  }

  /** Checks that the Ollama server answers a model listing. */
  async preflight(
    options?: ProviderDiscoveryOptions,
  ): Promise<ProviderPreflight> {
    const controller = new AbortController();
    const signal =
      options?.signal === undefined
        ? controller.signal
        : AbortSignal.any([options.signal, controller.signal]);
    try {
      await withProviderTimeout(this.clientFor(signal).list(), {
        timeoutMs: options?.timeoutMs ?? 30_000,
        provider: this.name,
        signal: options?.signal,
        onTimeout: () => controller.abort(),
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

/** fetch typed for ollama-js with one request signal applied. */
function fetchWithSignal(signal: AbortSignal | undefined): typeof fetch {
  const wrapped = (input: string, init?: RequestInit): Promise<Response> =>
    fetch(input, { ...init, signal: signal ?? null });
  return Object.assign(wrapped, {
    preconnect: fetch.preconnect,
  }) as typeof fetch;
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

/** Returns a positive whole number or undefined. */
function positiveInteger(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) && value > 0
    ? Math.floor(value)
    : undefined;
}

/** Finds the architecture's maximum context in a show model_info payload. */
function contextLengthFromInfo(value: unknown): number | undefined {
  const entries: readonly (readonly [unknown, unknown])[] =
    value instanceof Map
      ? [...value.entries()]
      : Object.entries(asRecord(value));
  let found: number | undefined;
  for (const [key, entry] of entries) {
    if (typeof key !== 'string' || !key.endsWith('.context_length')) continue;
    const parsed = positiveInteger(entry);
    if (parsed === undefined) continue;
    found = found === undefined ? parsed : Math.max(found, parsed);
  }
  return found;
}

/** Reads the last Modelfile `num_ctx` line from a show parameters string. */
function numCtxFromParameters(value: unknown): number | undefined {
  if (typeof value !== 'string') return undefined;
  let found: number | undefined;
  for (const line of value.split(/\r?\n/)) {
    const match = /^\s*num_ctx\s+([0-9]+)\s*$/.exec(line);
    const digits = match?.[1];
    if (digits === undefined) continue;
    const parsed = positiveInteger(Number(digits));
    if (parsed !== undefined) found = parsed;
  }
  return found;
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
