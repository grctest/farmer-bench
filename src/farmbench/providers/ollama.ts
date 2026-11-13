/** Adapts the Ollama client to the benchmark's agent-provider request contract. */
import { Ollama } from 'ollama';
import {
  classifyProviderError,
  type ProviderAdapter,
  ProviderError,
  type ProviderModel,
  type ProviderPreflight,
  type ProviderRequest,
  type ProviderResponse,
  promptFingerprint,
  splitUsage,
} from './types.ts';

/** Minimal structural facade over the Ollama chat client used by the provider. */
export interface OllamaClient {
  chat(input: Record<string, unknown>): Promise<unknown>;
  list(): Promise<unknown>;
}

/** Asserts an unknown value exposes the Ollama chat/list surface. */
function assertOllamaClient(value: unknown): asserts value is OllamaClient {
  const record =
    typeof value === 'object' && value !== null
      ? (value as Record<string, unknown>)
      : undefined;
  if (
    record === undefined ||
    typeof record.chat !== 'function' ||
    typeof record.list !== 'function'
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
    try {
      const pending = this.client.chat({
        model: request.model,
        messages: [{ role: 'user', content: request.prompt }],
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
      const response =
        request.timeoutMs === undefined
          ? await pending
          : await withTimeout(pending, request.timeoutMs, this.name);
      const record = asRecord(response);
      const usage = splitUsage(
        numeric(record.prompt_eval_count),
        numeric(record.eval_count),
        undefined,
      );
      const message = asRecord(record.message);
      return {
        text: typeof message.content === 'string' ? message.content : '',
        model: typeof record.model === 'string' ? record.model : request.model,
        tokensUsed: usage.totalTokens,
        usage,
        latencyMs: Date.now() - started,
        finishReason:
          typeof record.done_reason === 'string' ? record.done_reason : 'stop',
        toolCalls: normalizeToolCalls(message.tool_calls ?? message.toolCalls),
        promptFingerprint: promptFingerprint(request.prompt),
      };
    } catch (error) {
      if (error instanceof ProviderError) throw error;
      throw classifyProviderError(this.name, error);
    }
  }

  /** Lists models served by the configured Ollama instance. */
  async listModels(): Promise<readonly ProviderModel[]> {
    try {
      const listing = asRecord(await this.client.list());
      const models = Array.isArray(listing.models) ? listing.models : [];
      return models
        .map((entry) => asRecord(entry))
        .map((model) =>
          typeof model.name === 'string'
            ? model.name
            : typeof model.model === 'string'
              ? model.model
              : null,
        )
        .filter((id): id is string => id !== null)
        .map((id) => ({
          id,
          contextTokens: this.effectiveContextTokens,
          supportsTools: true,
        }));
    } catch {
      return [];
    }
  }

  /** Checks that the Ollama server answers a model listing. */
  async preflight(): Promise<ProviderPreflight> {
    try {
      await this.client.list();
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

/** Races a provider promise against a timeout that classifies as TIMEOUT. */
async function withTimeout<T>(
  pending: Promise<T>,
  timeoutMs: number,
  provider: string,
): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      pending,
      new Promise<never>((_, reject) => {
        timer = setTimeout(
          () =>
            reject(
              new ProviderError(
                'TIMEOUT',
                provider,
                `provider request timed out after ${timeoutMs}ms`,
                true,
              ),
            ),
          timeoutMs,
        );
      }),
    ]);
  } finally {
    if (timer !== undefined) clearTimeout(timer);
  }
}

/** Coerces an unknown value to a record for defensive response parsing. */
function asRecord(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === 'object'
    ? (value as Record<string, unknown>)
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
    const fn = asRecord(call.function);
    const name =
      typeof call.name === 'string'
        ? call.name
        : typeof fn.name === 'string'
          ? fn.name
          : null;
    if (name === null) continue;
    const args = fn.arguments ?? call.args ?? call.arguments ?? {};
    calls.push({ name, args: parseArguments(args) });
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
