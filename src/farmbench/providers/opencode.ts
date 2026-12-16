/** Adapts the opencode OpenAI-compatible inference API to the benchmark's agent-provider contract. */

import type { UnknownRecord } from 'type-fest';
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
  redactProviderText,
  requestFingerprint,
  splitUsage,
} from './types.ts';

/** Default opencode inference endpoint (OpenAI-compatible chat completions). */
export const OPENCODE_DEFAULT_BASE_URL =
  'https://opencode.ai/inference/openai/v1';

/** Minimal structural response facade returned by the HTTP transport. */
export interface OpencodeHttpResponse {
  readonly ok: boolean;
  readonly status: number;
  readonly headers?: { get(name: string): string | null };
  json(): Promise<unknown>;
  text(): Promise<string>;
}

/** Minimal structural request facade accepted by the HTTP transport. */
export interface OpencodeHttpRequest {
  readonly method: 'GET' | 'POST';
  readonly headers: Readonly<Record<string, string>>;
  readonly body?: string;
  readonly signal?: AbortSignal;
}

/** Pluggable HTTP transport so tests can run without network access. */
export type OpencodeHttp = (
  url: string,
  request: OpencodeHttpRequest,
) => Promise<OpencodeHttpResponse>;

/** Optional transport overrides for opencode runs (API key comes from settings). */
export interface OpencodeProviderOptions {
  readonly baseUrl?: string;
  readonly http?: OpencodeHttp;
}

/** Default transport backed by the global fetch implementation. */
const defaultHttp: OpencodeHttp = async (url, request) => {
  const response = await fetch(url, {
    method: request.method,
    headers: request.headers,
    ...(request.body === undefined ? {} : { body: request.body }),
    ...(request.signal === undefined ? {} : { signal: request.signal }),
  });
  return response;
};

// @lat: [[providers#Providers#Adapters#Live model adapters]]
/** Hosted opencode LLM provider adapter implementing the shared provider contract. */
export class OpencodeProvider implements ProviderAdapter {
  readonly name = 'opencode';
  private readonly apiKey: string | undefined;
  private readonly baseUrl: string;
  private readonly http: OpencodeHttp;

  constructor(
    apiKey: string | undefined,
    options: OpencodeProviderOptions = {},
  ) {
    this.apiKey = apiKey;
    this.baseUrl = (options.baseUrl ?? OPENCODE_DEFAULT_BASE_URL).replace(
      /\/+$/,
      '',
    );
    this.http = options.http ?? defaultHttp;
  }

  /** Sends a chat request through opencode and normalizes its response. */
  async invoke(request: ProviderRequest): Promise<ProviderResponse> {
    if (this.apiKey === undefined || this.apiKey.length === 0) {
      throw new ProviderError(
        'NOT_CONFIGURED',
        this.name,
        'opencode API key is not configured',
      );
    }
    const started = Date.now();
    const controller = new AbortController();
    const signal =
      request.signal === undefined
        ? controller.signal
        : AbortSignal.any([request.signal, controller.signal]);
    try {
      const pending = this.http(`${this.baseUrl}/chat/completions`, {
        method: 'POST',
        headers: this.headers(),
        body: JSON.stringify(chatRequestBody(request)),
        signal,
      });
      const response = await withProviderTimeout(pending, {
        timeoutMs: request.timeoutMs,
        provider: this.name,
        signal: request.signal,
        onTimeout: () => controller.abort(),
      });
      if (!response.ok) {
        const detail = await response.text().catch(() => '');
        throw providerHttpError(
          response,
          `opencode API error ${response.status}${
            detail === '' ? '' : `: ${detail.slice(0, 500)}`
          }`,
          this.apiKey,
        );
      }
      const record = asRecord(await response.json());
      const choices = Array.isArray(record['choices']) ? record['choices'] : [];
      const choice = asRecord(choices[0]);
      const message = asRecord(choice['message']);
      const usageRecord = asRecord(record['usage']);
      const normalized = splitUsage(
        numeric(usageRecord['prompt_tokens'] ?? usageRecord['promptTokens']),
        numeric(
          usageRecord['completion_tokens'] ?? usageRecord['completionTokens'],
        ),
        numeric(usageRecord['total_tokens'] ?? usageRecord['totalTokens']),
      );
      return {
        text: extractContent(message['content']),
        model:
          typeof record['model'] === 'string' ? record['model'] : request.model,
        tokensUsed: normalized.totalTokens,
        usage: normalized,
        latencyMs: Date.now() - started,
        finishReason:
          typeof choice['finish_reason'] === 'string'
            ? choice['finish_reason']
            : typeof choice['finishReason'] === 'string'
              ? choice['finishReason']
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

  /** Lists models advertised by the opencode inference endpoint.
   *
   * Listing failures throw a classified ProviderError (never an empty list)
   * so preflight and context discovery can tell "no models" apart from
   * "could not ask".
   */
  async listModels(
    options?: ProviderDiscoveryOptions,
  ): Promise<readonly ProviderModel[]> {
    if (this.apiKey === undefined || this.apiKey.length === 0) return [];
    try {
      const response = await withProviderTimeout(
        this.http(`${this.baseUrl}/models`, {
          method: 'GET',
          headers: this.headers(),
          ...(options?.signal === undefined ? {} : { signal: options.signal }),
        }),
        {
          timeoutMs: options?.timeoutMs ?? 30_000,
          provider: this.name,
          signal: options?.signal,
        },
      );
      if (!response.ok) {
        const detail = await response.text().catch(() => '');
        throw providerHttpError(
          response,
          `opencode model listing failed ${response.status}${
            detail === '' ? '' : `: ${detail.slice(0, 500)}`
          }`,
          this.apiKey,
        );
      }
      const listing = asRecord(await response.json());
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
        message: 'opencode API key is not configured',
      };
    }
    return { ok: true, provider: this.name, message: 'credentials present' };
  }

  /** Request headers shared by inference and discovery calls. */
  private headers(): Record<string, string> {
    return {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${this.apiKey ?? ''}`,
    };
  }
}

/** Projects one provider request onto the OpenAI-compatible chat body. */
function chatRequestBody(request: ProviderRequest): Record<string, unknown> {
  return {
    model: request.model,
    messages: toOpenAiMessages(requestMessages(request)),
    ...(request.maxTokens === undefined
      ? {}
      : { max_tokens: request.maxTokens }),
    ...(request.temperature === undefined
      ? {}
      : { temperature: request.temperature }),
    ...(request.tools === undefined || request.tools.length === 0
      ? {}
      : {
          tools: request.tools.map((tool) => ({
            type: 'function',
            function: {
              name: tool.name,
              description: tool.description,
              parameters: tool.inputSchema,
            },
          })),
        }),
  };
}

/** Coerces an unknown value to a record for defensive response parsing. */
function asRecord(value: unknown): UnknownRecord {
  return value !== null && typeof value === 'object'
    ? (value as UnknownRecord)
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

/** Builds an HTTP error that keeps the status and any Retry-After hint. */
function providerHttpError(
  response: OpencodeHttpResponse,
  message: string,
  secret: string | undefined,
): Error {
  const retryAfter = response.headers?.get('retry-after');
  const redacted = redactProviderText(
    message,
    secret === undefined ? [] : [secret],
  );
  return Object.assign(new Error(redacted), {
    status: response.status,
    ...(retryAfter === null || retryAfter === undefined ? {} : { retryAfter }),
  });
}

/** Reads advertised context length from common model-list shapes. */
function readContextTokens(model: Record<string, unknown>): number {
  const topProvider = asRecord(model['top_provider']);
  const limit = asRecord(model['limit']);
  return Math.max(
    numeric(model['context_length']) ?? 0,
    numeric(model['contextTokens']) ?? 0,
    numeric(topProvider['context_length']) ?? 0,
    numeric(limit['context']) ?? 0,
  );
}

/** Reads native tool support from model metadata when advertised. */
function readSupportsTools(model: Record<string, unknown>): boolean {
  if (model['tool_call'] === false) return false;
  const capabilities = asRecord(model['capabilities']);
  const tools = asRecord(capabilities['tools']);
  if (typeof tools['supported'] === 'boolean') return tools['supported'];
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
