/** Provides a deterministic scripted adapter for evaluation-contract tests. */
import {
  type ProviderAdapter,
  type ProviderDiscoveryOptions,
  ProviderError,
  type ProviderErrorCode,
  type ProviderModel,
  type ProviderPreflight,
  type ProviderRequest,
  type ProviderResponse,
  type ProviderUsage,
  requestFingerprint,
  splitUsage,
} from './types.ts';

/** Structured scripted tool call exchanged between scripted callers. */
export interface ScriptedToolCall {
  readonly name: string;
  readonly args?: unknown;
}

/** Structured scripted turn exchanged between scripted callers. */
export interface ScriptedTurn {
  readonly calls?: readonly ScriptedToolCall[];
  readonly text?: string;
  readonly usage?: Partial<ProviderUsage>;
  readonly latencyMs?: number;
  readonly finishReason?: string;
  readonly error?: {
    readonly code: ProviderErrorCode;
    readonly message?: string;
    readonly retryable?: boolean;
  };
}

/** Named scripted step variant used across scripted. */
export type ScriptedStep =
  | ScriptedTurn
  | ((
      request: ProviderRequest,
      index: number,
    ) => ScriptedTurn | Promise<ScriptedTurn>);

/** Structured scripted provider options exchanged between scripted callers. */
export interface ScriptedProviderOptions {
  readonly name?: string;
  readonly models?: readonly ProviderModel[];
}

// @lat: [[providers#Providers#Adapters#Deterministic test adapters]]
/** Replays scripted turns with the same normalized contract as live adapters. */
export class ScriptedProvider implements ProviderAdapter {
  readonly name: string;
  private readonly script: readonly ScriptedStep[];
  private readonly models: readonly ProviderModel[];
  readonly requests: ProviderRequest[] = [];
  invocations = 0;

  constructor(
    script: readonly ScriptedStep[] | ScriptedStep,
    options: ScriptedProviderOptions = {},
  ) {
    this.name = options.name ?? 'scripted';
    this.script = Array.isArray(script) ? script : [script];
    this.models = options.models ?? [];
  }

  /** Returns the next scripted turn, or an empty action once exhausted. */
  async invoke(request: ProviderRequest): Promise<ProviderResponse> {
    const index = this.invocations;
    this.invocations += 1;
    this.requests.push(request);
    const step = this.script[index];
    const turn =
      step === undefined
        ? { calls: [] }
        : typeof step === 'function'
          ? await step(request, index)
          : step;
    if (turn.error !== undefined) {
      throw new ProviderError(
        turn.error.code,
        this.name,
        turn.error.message ?? `scripted ${turn.error.code}`,
        turn.error.retryable ?? false,
      );
    }
    const calls = turn.calls ?? [];
    const text = turn.text ?? JSON.stringify({ calls });
    const usage = splitUsage(
      turn.usage?.promptTokens ?? Math.ceil(request.prompt.length / 4),
      turn.usage?.completionTokens ?? text.length,
      turn.usage?.totalTokens,
    );
    return {
      text,
      model: request.model,
      tokensUsed: usage.totalTokens,
      usage,
      latencyMs: turn.latencyMs ?? 0,
      finishReason: turn.finishReason ?? 'stop',
      toolCalls: calls.map((call) => ({
        name: call.name,
        args: call.args ?? {},
      })),
      promptFingerprint: requestFingerprint(request),
    };
  }

  /** Reports optional scripted model metadata for context discovery tests. */
  async listModels(
    _options?: ProviderDiscoveryOptions,
  ): Promise<readonly ProviderModel[]> {
    return this.models;
  }

  /** Reports that the scripted adapter is always available. */
  async preflight(
    _options?: ProviderDiscoveryOptions,
  ): Promise<ProviderPreflight> {
    return { ok: true, provider: this.name, message: 'scripted adapter' };
  }
}
