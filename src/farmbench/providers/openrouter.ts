/** Adapts OpenRouter chat completions to the benchmark's agent-provider contract. */
import { OpenRouter } from '@openrouter/sdk';
import { requestMessages, toOpenAiMessages } from './messages.ts';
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

/** Minimal structural facade over the OpenRouter chat client used by the provider. */
export interface OpenRouterClient {
  readonly chat: {
    send(
      input: { readonly chatRequest: unknown },
      options?: { readonly signal?: AbortSignal; readonly timeoutMs?: number },
    ): Promise<unknown>;
  };
  readonly models: {
    list(): Promise<unknown>;
  };
}

/** Optional client override for OpenRouter runs (API key comes from settings). */
export interface OpenRouterProviderOptions {
  readonly client?: OpenRouterClient;
}

/** Asserts an unknown value exposes the OpenRouter chat/models surface. */
function assertOpenRouterClient(
  value: unknown,
): asserts value is OpenRouterClient {
  const record =
    typeof value === 'object' && value !== null
      ? (value as Record<string, unknown>)
      : undefined;
  const chat = record === undefined ? undefined : record['chat'];
  const models = record === undefined ? undefined : record['models'];
  const chatSend =
    typeof chat === 'object' && chat !== null
      ? (chat as Record<string, unknown>)['send']
      : undefined;
  const modelsList =
    typeof models === 'object' && models !== null
      ? (models as Record<string, unknown>)['list']
      : undefined;
  if (typeof chatSend !== 'function' || typeof modelsList !== 'function') {
    throw new TypeError(
      'OpenRouter client does not expose chat.send() and models.list()',
    );
  }
}

// @lat: [[providers#Providers#Adapters]]
/** Hosted OpenRouter LLM provider adapter implementing the shared provider contract. */
export class OpenRouterProvider implements ProviderAdapter {
  readonly name = 'openrouter';
  private readonly apiKey: string | undefined;
  private readonly client: OpenRouterClient | undefined;

  constructor(
    apiKey: string | undefined,
    options: OpenRouterProviderOptions = {},
  ) {
    this.apiKey = apiKey;
    if (options.client !== undefined) {
      assertOpenRouterClient(options.client);
      this.client = options.client;
    } else if (apiKey !== undefined) {
      const raw: unknown = new OpenRouter({ apiKey });
      assertOpenRouterClient(raw);
      this.client = raw;
    } else {
      this.client = undefined;
    }
  }

  /** Sends a chat request through OpenRouter and normalizes its response. */
  async invoke(request: ProviderRequest): Promise<ProviderResponse> {
    if (this.apiKey === undefined || this.apiKey.length === 0) {
      throw new ProviderError(
        'NOT_CONFIGURED',
        this.name,
        'OpenRouter API key is not configured',
      );
    }
    if (this.client === undefined) {
      throw new ProviderError(
        'NOT_CONFIGURED',
        this.name,
        'OpenRouter client is not configured',
      );
    }
    const started = Date.now();
    try {
      const chatRequest = {
        model: request.model,
        messages: toOpenAiMessages(requestMessages(request)),
        maxTokens: request.maxTokens,
        ...(request.temperature !== undefined
          ? { temperature: request.temperature }
          : {}),
        ...(request.tools !== undefined && request.tools.length > 0
          ? { tools: request.tools }
          : {}),
      };
      const controller = new AbortController();
      const signal =
        request.signal === undefined
          ? controller.signal
          : AbortSignal.any([request.signal, controller.signal]);
      const pending = this.client.chat.send(
        { chatRequest: chatRequest as never },
        {
          signal,
          ...(request.timeoutMs === undefined
            ? {}
            : { timeoutMs: request.timeoutMs }),
        },
      );
      const response = await withProviderTimeout(pending, {
        timeoutMs: request.timeoutMs,
        provider: this.name,
        signal: request.signal,
        onTimeout: () => controller.abort(),
      });
      const record = asRecord(response);
      const choices = Array.isArray(record['choices']) ? record['choices'] : [];
      const choice = asRecord(choices[0]);
      const message = asRecord(choice['message']);
      const content = extractContent(message['content']);
      const usageRecord = asRecord(record['usage']);
      const normalized = splitUsage(
        numeric(usageRecord['promptTokens'] ?? usageRecord['prompt_tokens']),
        numeric(
          usageRecord['completionTokens'] ?? usageRecord['completion_tokens'],
        ),
        numeric(usageRecord['totalTokens'] ?? usageRecord['total_tokens']),
      );
      return {
        text: content,
        model:
          typeof record['model'] === 'string' ? record['model'] : request.model,
        tokensUsed: normalized.totalTokens,
        usage: normalized,
        latencyMs: Date.now() - started,
        finishReason:
          typeof choice['finishReason'] === 'string'
            ? choice['finishReason']
            : typeof choice['finish_reason'] === 'string'
              ? choice['finish_reason']
              : 'stop',
        toolCalls: normalizeToolCalls(
          message['toolCalls'] ?? message['tool_calls'],
        ),
        promptFingerprint: requestFingerprint(request),
      };
    } catch (error) {
      if (error instanceof ProviderError) throw error;
      throw classifyProviderError(this.name, error);
    }
  }

  /** Reports configured models; empty when no API key is configured.
   *
   * Listing failures throw a classified ProviderError (never an empty list)
   * so preflight and context discovery can tell "no models" apart from
   * "could not ask".
   */
  async listModels(
    options?: ProviderDiscoveryOptions,
  ): Promise<readonly ProviderModel[]> {
    if (this.apiKey === undefined || this.client === undefined) return [];
    try {
      const listing = asRecord(
        await withProviderTimeout(this.client.models.list(), {
          timeoutMs: options?.timeoutMs ?? 30_000,
          provider: this.name,
          signal: options?.signal,
        }),
      );
      const data = Array.isArray(listing['data'])
        ? listing['data']
        : Array.isArray(listing['models'])
          ? listing['models']
          : [];
      return data
        .map((entry) => asRecord(entry))
        .filter((model) => typeof model['id'] === 'string')
        .map((model) => ({
          id: model['id'] as string,
          contextTokens: readContextTokens(model),
          supportsTools: readSupportsTools(model),
        }));
    } catch (error) {
      if (error instanceof ProviderError) throw error;
      throw classifyProviderError(this.name, error);
    }
  }

  /** Checks credentials without sending a prompt. */
  async preflight(
    _options?: ProviderDiscoveryOptions,
  ): Promise<ProviderPreflight> {
    if (this.apiKey === undefined || this.apiKey.length === 0) {
      return {
        ok: false,
        provider: this.name,
        message: 'OpenRouter API key is not configured',
      };
    }
    return { ok: true, provider: this.name, message: 'credentials present' };
  }
}

/** Coerces an unknown value to a record for defensive response parsing. */
function asRecord(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === 'object'
    ? (value as Record<string, unknown>)
    : {};
}

/** Extracts text from string or block-array message content. */
function extractContent(value: unknown): string {
  if (typeof value === 'string') return value;
  if (!Array.isArray(value)) return '';
  return value
    .map((part) => {
      const block = asRecord(part);
      return typeof block['text'] === 'string' ? block['text'] : '';
    })
    .join('');
}

/** Returns a finite number or undefined. */
function numeric(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value)
    ? value
    : undefined;
}

/** Reads advertised context length from common OpenRouter shapes. */
function readContextTokens(model: Record<string, unknown>): number {
  const topProvider = asRecord(model['top_provider']);
  return Math.max(
    numeric(model['context_length']) ?? 0,
    numeric(model['contextTokens']) ?? 0,
    numeric(topProvider['context_length']) ?? 0,
  );
}

/** Reads native tool support from supported_parameters when advertised. */
function readSupportsTools(model: Record<string, unknown>): boolean {
  const supported = model['supported_parameters'];
  if (!Array.isArray(supported)) return true;
  return supported.some(
    (value) => value === 'tools' || value === 'tool_choice',
  );
}

/** Normalizes tool calls from provider-specific message shapes. */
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
    const args =
      call['args'] ?? call['arguments'] ?? fn['arguments'] ?? fn['args'] ?? {};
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
