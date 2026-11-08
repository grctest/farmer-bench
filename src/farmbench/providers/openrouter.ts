/** Adapts OpenRouter chat completions to the benchmark's agent-provider contract. */
import { OpenRouter } from '@openrouter/sdk';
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

export class OpenRouterProvider implements ProviderAdapter {
  readonly name = 'openrouter';
  private readonly apiKey: string | undefined;
  private readonly client: OpenRouter | undefined;

  constructor(apiKey: string | undefined) {
    this.apiKey = apiKey;
    this.client = apiKey === undefined ? undefined : new OpenRouter({ apiKey });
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
        messages: [{ role: 'user', content: request.prompt }],
        maxTokens: request.maxTokens,
        ...(request.temperature !== undefined
          ? { temperature: request.temperature }
          : {}),
        ...(request.tools !== undefined && request.tools.length > 0
          ? { tools: request.tools }
          : {}),
      };
      const pending = this.client.chat.send({
        chatRequest: chatRequest as never,
      });
      const response =
        request.timeoutMs === undefined
          ? await pending
          : await withTimeout(pending, request.timeoutMs, this.name);
      const choice = (
        response as {
          choices?: readonly {
            message?: { content?: unknown; toolCalls?: unknown };
            finishReason?: unknown;
          }[];
          model?: unknown;
          usage?: {
            promptTokens?: unknown;
            completionTokens?: unknown;
            totalTokens?: unknown;
          };
        }
      ).choices?.[0];
      const text =
        typeof choice?.message?.content === 'string'
          ? choice.message.content
          : '';
      const usage = response as {
        usage?: {
          promptTokens?: number;
          completionTokens?: number;
          totalTokens?: number;
        };
      };
      const normalized = splitUsage(
        toFiniteOrUndefined(usage.usage?.promptTokens),
        toFiniteOrUndefined(usage.usage?.completionTokens),
        toFiniteOrUndefined(usage.usage?.totalTokens),
      );
      return {
        text,
        model:
          typeof (response as { model?: unknown }).model === 'string'
            ? (response as { model: string }).model
            : request.model,
        tokensUsed: normalized.totalTokens,
        usage: normalized,
        latencyMs: Date.now() - started,
        finishReason:
          typeof choice?.finishReason === 'string'
            ? choice.finishReason
            : 'stop',
        toolCalls: normalizeToolCalls(choice?.message?.toolCalls),
      };
    } catch (error) {
      if (error instanceof ProviderError) throw error;
      throw classifyProviderError(this.name, error);
    }
  }

  /** Reports configured models; empty when no API key is configured. */
  async listModels(): Promise<readonly ProviderModel[]> {
    if (this.apiKey === undefined || this.client === undefined) return [];
    try {
      const models = (await (
        this.client as unknown as {
          models: { list: () => Promise<{ data?: unknown }> };
        }
      ).models.list()) as { data?: readonly { id?: unknown }[] };
      const data = Array.isArray(models.data) ? models.data : [];
      return data
        .filter((model) => typeof model.id === 'string')
        .map((model) => ({
          id: model.id as string,
          contextTokens: 0,
          supportsTools: true,
        }));
    } catch {
      return [];
    }
  }

  /** Checks credentials without sending a prompt. */
  async preflight(): Promise<ProviderPreflight> {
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

/** Normalizes tool calls from provider-specific message shapes. */
function normalizeToolCalls(
  value: unknown,
): readonly { name: string; args: unknown }[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter(
      (call): call is Record<string, unknown> =>
        call !== null && typeof call === 'object',
    )
    .filter((call) => typeof call.name === 'string')
    .map((call) => ({
      name: call.name as string,
      args: (call.args ?? call.arguments ?? {}) as unknown,
    }));
}
