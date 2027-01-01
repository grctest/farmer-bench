import { match } from 'ts-pattern';
import type {
  ProviderError,
  ProviderErrorAttribution,
  ProviderErrorCode,
} from '../providers/types.ts';
import {
  attributionLabelFor,
  PROVIDER_ATTRIBUTION_LABELS,
} from '../providers/types.ts';

/** Classifies incomplete or failed inference attempts from observable evidence. */
export type FailureClass =
  | 'no_action_response'
  | 'provider_failure'
  | 'interrupted'
  | 'agent_failure'
  | 'round_budget'
  | 'harness_error'
  | 'context_overflow';

// @lat: [[runner-internals#Runner internals#Failure classification]]
/** Observable response facts used to classify a day without guessing. */
export interface ResponseEvidence {
  readonly channel: 'native' | 'text' | 'none';
  readonly empty: boolean;
  readonly malformed: boolean;
  readonly promptMismatch: boolean;
  readonly toolCallCount: number;
}

/** Explicit policy: an empty-but-well-formed response is passive, not failure. */
export const NO_ACTION_POLICY = 'passive_completed' as const;

/** Structured failure classification input exchanged between failure classification callers. */
export interface FailureClassificationInput {
  readonly hasProviderError?: boolean;
  readonly interrupted?: boolean;
  readonly harnessError?: boolean;
  readonly agentFailure?: boolean;
  readonly responseText?: string;
  readonly toolCallCount?: number;
  readonly phaseClosedWithRoundsRemaining?: boolean;
  readonly response?: ResponseEvidence;
}

/** Classifies a failed inference attempt without guessing unobservable causes. */
export function classifyFailure(
  input: FailureClassificationInput,
): FailureClass {
  if (input.harnessError === true) return 'harness_error';
  if (input.interrupted === true) return 'interrupted';
  if (input.hasProviderError === true) return 'provider_failure';
  if (input.agentFailure === true) return 'agent_failure';
  if (input.response?.promptMismatch === true) return 'no_action_response';
  if (input.response?.malformed === true && input.response.empty) {
    return 'no_action_response';
  }
  if (isNoActionResponse(input.responseText, input.toolCallCount)) {
    return 'no_action_response';
  }
  if (input.phaseClosedWithRoundsRemaining === true) {
    return 'no_action_response';
  }
  return 'agent_failure';
}

export interface ProviderAttributionResult extends ProviderErrorAttribution {
  readonly failureClass: FailureClass;
}

export function providerAttribution(
  input: ProviderError | ProviderErrorCode,
): ProviderAttributionResult {
  const code = typeof input === 'string' ? input : input.code;
  const message = typeof input === 'string' ? '' : input.message;
  const attributed = (
    failureClass: FailureClass,
    attributableTo: ProviderAttributionResult['attributableTo'],
    rationale: string,
  ): ProviderAttributionResult => ({ failureClass, attributableTo, rationale });
  const fromCode = match(code)
    .with('RATE_LIMIT', () =>
      attributed(
        'provider_failure',
        'provider',
        `${PROVIDER_ATTRIBUTION_LABELS.provider}: rate limit reported by provider (${attributionLabelFor(code)})`,
      ),
    )
    .with('TIMEOUT', () =>
      attributed(
        'provider_failure',
        'provider',
        `${PROVIDER_ATTRIBUTION_LABELS.provider}: provider request timed out (${attributionLabelFor(code)})`,
      ),
    )
    .with('AUTH', () =>
      attributed(
        'provider_failure',
        'provider',
        `${PROVIDER_ATTRIBUTION_LABELS.provider}: provider rejected credentials (${attributionLabelFor(code)})`,
      ),
    )
    .with('MODEL_NOT_FOUND', () =>
      attributed(
        'provider_failure',
        'provider',
        `${PROVIDER_ATTRIBUTION_LABELS.provider}: requested model is unavailable (${attributionLabelFor(code)})`,
      ),
    )
    .with('CONTEXT_OVERFLOW', () =>
      attributed(
        'context_overflow',
        'agent',
        `${PROVIDER_ATTRIBUTION_LABELS.agent}: prompt exceeded the model context window (${attributionLabelFor(code)})`,
      ),
    )
    .with('NOT_CONFIGURED', () =>
      attributed(
        'harness_error',
        'harness',
        `${PROVIDER_ATTRIBUTION_LABELS.harness}: provider credentials or client are not configured (${attributionLabelFor(code)})`,
      ),
    )
    .with('UNKNOWN', () => undefined)
    .exhaustive();
  if (fromCode !== undefined) return fromCode;
  if (/malform|invalid json|unparseable|bad payload/i.test(message)) {
    return {
      failureClass: 'provider_failure',
      attributableTo: 'provider',
      rationale: `${PROVIDER_ATTRIBUTION_LABELS.provider}: malformed response inferred from provider message`,
    };
  }
  if (/context|too long|maximum context|token limit/i.test(message)) {
    return {
      failureClass: 'context_overflow',
      attributableTo: 'agent',
      rationale: `${PROVIDER_ATTRIBUTION_LABELS.agent}: context overflow inferred from provider message`,
    };
  }
  if (/401|403|unauthorized|forbidden|api key|api_key/i.test(message)) {
    return {
      failureClass: 'provider_failure',
      attributableTo: 'provider',
      rationale: `${PROVIDER_ATTRIBUTION_LABELS.provider}: rejected credentials inferred from provider message`,
    };
  }
  if (/404|not.?found|no such model|unknown model/i.test(message)) {
    return {
      failureClass: 'provider_failure',
      attributableTo: 'provider',
      rationale: `${PROVIDER_ATTRIBUTION_LABELS.provider}: unavailable model inferred from provider message`,
    };
  }
  if (/429|rate.?limit|quota|too many requests/i.test(message)) {
    return {
      failureClass: 'provider_failure',
      attributableTo: 'provider',
      rationale: `${PROVIDER_ATTRIBUTION_LABELS.provider}: rate limit inferred from provider message`,
    };
  }
  if (/timeout|timed out|ETIMEDOUT|abort/i.test(message)) {
    return {
      failureClass: 'provider_failure',
      attributableTo: 'provider',
      rationale: `${PROVIDER_ATTRIBUTION_LABELS.provider}: provider timeout inferred from provider message`,
    };
  }
  return {
    failureClass: 'provider_failure',
    attributableTo: 'provider',
    rationale: `${PROVIDER_ATTRIBUTION_LABELS.provider}: unclassified provider failure (${attributionLabelFor(code)})`,
  };
}

/** Reports whether a model response contained no usable tool action. */
export function isNoActionResponse(
  responseText: string | undefined,
  toolCallCount: number | undefined,
): boolean {
  const calls = toolCallCount ?? 0;
  if (calls > 0) return false;
  return responseText === undefined || responseText.trim().length === 0;
}

/**
 * Shared classify provider failure constant used across failure classification calculations.
 *
 * @intentional-unwired published alias of `classifyFailure` for provider-path
 * callers; the live provider loop classifies through `classifyProviderError`
 * and `providerAttribution` instead. Kept on the public surface for API
 * compatibility and pinned by `failure-classification-aliases.test.ts`.
 */
export const classifyProviderFailure = classifyFailure;
/** Shared failure class for attempt constant used across failure classification calculations. */
export const failureClassForAttempt = classifyFailure;
