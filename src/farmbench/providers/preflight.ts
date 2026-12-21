/** Performs cheap provider checks before a scored run starts. */
import {
  classifyProviderError,
  type ProviderAdapter,
  type ProviderModel,
  type ProviderRequest,
  type ProviderTool,
  redactProviderText,
} from './types.ts';

/** Structured provider preflight result exchanged between preflight callers. */
export interface ProviderPreflightResult {
  readonly ok: boolean;
  readonly errors: readonly string[];
  readonly warnings: readonly string[];
  readonly metadata: {
    readonly provider: string;
    readonly model: string;
    readonly checkedAt: string;
    readonly contextTokens: number | null;
    readonly contextSource: 'model-list' | 'explicit' | 'unknown';
    readonly supportsTools: boolean | null;
    readonly toolSchemaCompatible: boolean | null;
    readonly latencyMs: number | null;
  };
}

/** Structured provider preflight options exchanged between preflight callers. */
export interface ProviderPreflightOptions {
  /** Overrides the probe request while keeping model verification. */
  readonly request?: ProviderRequest;
  /** Tool schemas to send during the compatibility probe. */
  readonly tools?: readonly ProviderTool[];
  /** Advertised context window when the adapter cannot list it. */
  readonly advertisedContextTokens?: number;
  /** Required context window for the planned session. */
  readonly expectedContextTokens?: number;
  /** Fail when model discovery works but does not list the requested model. */
  readonly requireModelListed?: boolean;
  /** Fail when the model is known not to support native tool calls. */
  readonly requireToolSupport?: boolean;
  /** Credential values that must never appear in preflight diagnostics. */
  readonly secrets?: readonly string[];
  readonly now?: () => Date;
  /** Abort discovery/preflight requests when the season is cancelled. */
  readonly signal?: AbortSignal;
  /** Bound each provider discovery call (default 30s). */
  readonly timeoutMs?: number;
  /** Set false for a lightweight preflight that does not send a probe prompt. */
  readonly probe?: boolean;
}

const DEFAULT_PROMPT = 'FarmBench provider preflight.';

// @lat: [[providers#Providers#Adapters#Shared transport and preflight]]
/** Checks credentials, model availability, context metadata, and tool schemas. */
export async function preflightProvider(
  adapter: ProviderAdapter,
  model: string,
  request: ProviderRequest = {
    model,
    prompt: DEFAULT_PROMPT,
    maxTokens: 1,
  },
  options: ProviderPreflightOptions = {},
): Promise<ProviderPreflightResult> {
  const errors: string[] = [];
  const warnings: string[] = [];
  const secrets = options.secrets ?? [];
  let models: readonly ProviderModel[] | null = null;
  let match: ProviderModel | undefined;

  if (adapter.preflight !== undefined) {
    try {
      const result = await adapter.preflight({
        ...(options.signal === undefined ? {} : { signal: options.signal }),
        ...(options.timeoutMs === undefined
          ? {}
          : { timeoutMs: options.timeoutMs }),
      });
      if (!result.ok) {
        errors.push(redactProviderText(result.message, secrets));
      }
    } catch (error) {
      errors.push(diagnostic(adapter.name, error, secrets));
    }
  }

  if (adapter.listModels !== undefined) {
    try {
      models = await adapter.listModels({
        ...(options.signal === undefined ? {} : { signal: options.signal }),
        ...(options.timeoutMs === undefined
          ? {}
          : { timeoutMs: options.timeoutMs }),
      });
      match = models.find((candidate) => candidate.id === model);
      if (
        models.length > 0 &&
        match === undefined &&
        options.requireModelListed !== false
      ) {
        errors.push(`model ${model} is not listed by ${adapter.name}`);
      } else if (models.length === 0) {
        warnings.push(`${adapter.name} did not advertise any models`);
      }
    } catch (error) {
      // A failed listing is an error, not an empty catalog: falling back to a
      // default window on auth/server failures would silently misconfigure
      // the session. "No listModels hook" stays a warning (unsupported).
      errors.push(
        `model listing failed: ${diagnostic(adapter.name, error, secrets)}`,
      );
    }
  } else {
    warnings.push(`${adapter.name} does not support model listing`);
  }

  if (match !== undefined && !match.supportsTools) {
    const message = `model ${model} does not advertise native tool support`;
    if (options.requireToolSupport === true) errors.push(message);
    else warnings.push(message);
  }

  // A listed window of 0 (or negative/NaN) is not a usable advertisement:
  // fall through to the explicit value instead of poisoning the calculation.
  const listed = match?.contextTokens;
  const usableListed =
    typeof listed === 'number' && Number.isFinite(listed) && listed > 0
      ? listed
      : undefined;
  const advertisedContextTokens =
    usableListed ?? options.advertisedContextTokens ?? 0;
  const contextTokens =
    Number.isFinite(advertisedContextTokens) && advertisedContextTokens > 0
      ? Math.floor(advertisedContextTokens)
      : 0;
  const contextSource =
    contextTokens === 0
      ? 'unknown'
      : usableListed !== undefined
        ? 'model-list'
        : 'explicit';
  if (contextTokens === 0) {
    warnings.push(`${adapter.name} did not advertise a context window`);
  }
  if (options.expectedContextTokens !== undefined) {
    if (contextTokens === 0) {
      // Fail closed: a required window that cannot be determined must not be
      // silently skipped by the `contextTokens > 0` guard.
      errors.push(
        `context window could not be determined; ${options.expectedContextTokens} tokens are required`,
      );
    } else if (contextTokens < options.expectedContextTokens) {
      errors.push(
        `context window ${contextTokens} is below the required ${options.expectedContextTokens} tokens`,
      );
    }
  }

  const tools = options.tools ?? options.request?.tools;
  const probeRequest: ProviderRequest = {
    ...request,
    model,
    prompt: request.prompt.length > 0 ? request.prompt : DEFAULT_PROMPT,
    ...(tools === undefined ? {} : { tools }),
  };
  let latencyMs: number | null = null;
  let toolSchemaCompatible: boolean | null = null;
  if (options.probe !== false) {
    try {
      const response = await adapter.invoke(probeRequest);
      latencyMs = response.latencyMs;
      toolSchemaCompatible = tools === undefined ? null : true;
      if (response.model.trim().length === 0) {
        warnings.push('provider did not return a model identifier');
      }
      if (
        !Number.isFinite(response.tokensUsed) ||
        response.tokensUsed < 0 ||
        response.usage.totalTokens < 0 ||
        response.usage.promptTokens < 0 ||
        response.usage.completionTokens < 0
      ) {
        warnings.push('provider returned an invalid token count');
      }
      if (!Number.isFinite(response.latencyMs) || response.latencyMs < 0) {
        warnings.push('provider returned an invalid latency');
      }
      const names = new Set(tools?.map((tool) => tool.name) ?? []);
      for (const call of response.toolCalls) {
        if (
          typeof call.name !== 'string' ||
          call.name.length === 0 ||
          call.args === null ||
          typeof call.args !== 'object'
        ) {
          errors.push('provider returned a malformed tool call');
          toolSchemaCompatible = false;
          break;
        }
        if (tools !== undefined && !names.has(call.name)) {
          errors.push(`provider returned undeclared tool ${call.name}`);
          toolSchemaCompatible = false;
          break;
        }
      }
      if (
        tools !== undefined &&
        response.toolCalls.length === 0 &&
        options.requireToolSupport === true &&
        match?.supportsTools === true
      ) {
        warnings.push(
          'probe returned no tool call; native tool support remains unconfirmed',
        );
      }
    } catch (error) {
      errors.push(diagnostic(adapter.name, error, secrets));
      toolSchemaCompatible = tools === undefined ? null : false;
    }
  }

  return {
    ok: errors.length === 0,
    errors,
    warnings,
    metadata: {
      provider: adapter.name,
      model,
      checkedAt: (options.now ?? (() => new Date()))().toISOString(),
      contextTokens: contextTokens === 0 ? null : contextTokens,
      contextSource,
      supportsTools: match === undefined ? null : match.supportsTools,
      toolSchemaCompatible,
      latencyMs,
    },
  };
}

/** Formats a provider failure without exposing credentials or token shapes. */
function diagnostic(
  provider: string,
  error: unknown,
  secrets: readonly string[],
): string {
  const classified = classifyProviderError(provider, error);
  return `${classified.code}: ${redactProviderText(classified.message, secrets)}`;
}

/** Shared provider preflight constant used across preflight calculations. */
export const providerPreflight = preflightProvider;
/** Shared check provider constant used across preflight calculations. */
export const checkProvider = preflightProvider;
