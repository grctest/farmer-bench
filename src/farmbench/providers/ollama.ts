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
  splitUsage,
} from './types.ts';

export class OllamaProvider implements ProviderAdapter {
  readonly name = 'ollama';
  private readonly client: Ollama;
  private readonly baseUrl: string;

  constructor(baseUrl = 'http://localhost:11434') {
    this.baseUrl = baseUrl;
    this.client = new Ollama({ host: baseUrl });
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
        },
      });
      const response =
        request.timeoutMs === undefined
          ? await pending
          : await withTimeout(pending, request.timeoutMs, this.name);
      const usage = splitUsage(
        toFiniteOrUndefined(
          (response as { prompt_eval_count?: unknown }).prompt_eval_count,
        ),
        toFiniteOrUndefined((response as { eval_count?: unknown }).eval_count),
        undefined,
      );
      const message = (
        response as {
          message?: { content?: unknown; tool_calls?: unknown };
        }
      ).message;
      return {
        text:
          typeof message?.content === 'string'
            ? (message.content as string)
            : '',
        model:
          typeof (response as { model?: unknown }).model === 'string'
            ? (response as { model: string }).model
            : request.model,
        tokensUsed: usage.totalTokens,
        usage,
        latencyMs: Date.now() - started,
        finishReason:
          typeof (response as { done_reason?: unknown }).done_reason ===
          'string'
            ? (response as { done_reason: string }).done_reason
            : 'stop',
        toolCalls: normalizeToolCalls(message?.tool_calls),
      };
    } catch (error) {
      if (error instanceof ProviderError) throw error;
      throw classifyProviderError(this.name, error);
    }
  }

  /** Lists models served by the configured Ollama instance. */
  async listModels(): Promise<readonly ProviderModel[]> {
    try {
      const listing = (await this.client.list()) as unknown as {
        models?: readonly { name?: unknown; model?: unknown }[];
      };
      const models = Array.isArray(listing.models) ? listing.models : [];
      return models
        .map((model) => model.name ?? model.model)
        .filter((id): id is string => typeof id === 'string')
        .map((id) => ({ id, contextTokens: 0, supportsTools: true }));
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

/** Returns the value when it is a finite number, otherwise undefined. */
function toFiniteOrUndefined(value: unknown): number | undefined {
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
    if (entry === null || typeof entry !== 'object') continue;
    const call = entry as Record<string, unknown>;
    const fn =
      call.function !== null && typeof call.function === 'object'
        ? (call.function as Record<string, unknown>)
        : undefined;
    const name =
      typeof call.name === 'string'
        ? call.name
        : typeof fn?.name === 'string'
          ? (fn.name as string)
          : null;
    if (name === null) continue;
    calls.push({ name, args: fn?.arguments ?? call.args ?? {} });
  }
  return calls;
}
