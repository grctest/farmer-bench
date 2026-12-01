import type {
  ProviderAttribution,
  ProviderError,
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

export interface ProviderAttributionResult {
  readonly failureClass: FailureClass;
  readonly attributableTo: ProviderAttribution;
  readonly rationale: string;
}

export function providerAttribution(
  input: ProviderError | ProviderErrorCode,
): ProviderAttributionResult {
  const code = typeof input === 'string' ? input : input.code;
  const message = typeof input === 'string' ? '' : input.message;
  const label = attributionLabelFor(code);

  if (/malform|invalid json|unparseable|bad payload/i.test(message)) {
    return {
      failureClass: 'no_action_response',
      attributableTo: 'provider',
      rationale: `${PROVIDER_ATTRIBUTION_LABELS.provider}: malformed response reported by provider (${label})`,
    };
  }

  switch (code) {
    case 'RATE_LIMIT':
      return {
        failureClass: 'provider_failure',
        attributableTo: 'provider',
        rationale: `${PROVIDER_ATTRIBUTION_LABELS.provider}: rate limit reported by provider (${label})`,
      };
    case 'TIMEOUT':
      return {
        failureClass: 'provider_failure',
        attributableTo: 'provider',
        rationale: `${PROVIDER_ATTRIBUTION_LABELS.provider}: provider request timed out (${label})`,
      };
    case 'AUTH':
      return {
        failureClass: 'provider_failure',
        attributableTo: 'agent',
        rationale: `${PROVIDER_ATTRIBUTION_LABELS.agent}: provider rejected credentials (${label})`,
      };
    case 'MODEL_NOT_FOUND':
      return {
        failureClass: 'agent_failure',
        attributableTo: 'agent',
        rationale: `${PROVIDER_ATTRIBUTION_LABELS.agent}: requested model is unavailable (${label})`,
      };
    case 'CONTEXT_OVERFLOW':
      return {
        failureClass: 'context_overflow',
        attributableTo: 'harness',
        rationale: `${PROVIDER_ATTRIBUTION_LABELS.harness}: prompt exceeded the model context window (${label})`,
      };
    case 'NOT_CONFIGURED':
      return {
        failureClass: 'harness_error',
        attributableTo: 'harness',
        rationale: `${PROVIDER_ATTRIBUTION_LABELS.harness}: provider credentials or client are not configured (${label})`,
      };
    case 'UNKNOWN':
      return {
        failureClass: 'provider_failure',
        attributableTo: 'provider',
        rationale: `${PROVIDER_ATTRIBUTION_LABELS.provider}: unclassified provider failure (${label})`,
      };
  }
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

/** Shared classify provider failure constant used across failure classification calculations. */
export const classifyProviderFailure = classifyFailure;
/** Shared failure class for attempt constant used across failure classification calculations. */
export const failureClassForAttempt = classifyFailure;
