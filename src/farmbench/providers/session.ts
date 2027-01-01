/** Runs one recorded provider day: fresh context per phase, explicit failures. */
import { absoluteRunDay } from '../core/calendar.ts';
import { canonicalHash } from '../core/canonical.ts';
import {
  appendHarnessFault,
  type HarnessFault,
  harnessFaultFrom,
} from '../core/errors.ts';
import { PHASE_WINDOWS, type Phase } from '../engine/clock.ts';
import { bankruptcyReason } from '../engine/scoring.ts';
import {
  invokeBatch,
  invokeTool,
  sessionPhase,
  type ToolEnvelope,
  type ToolSession,
} from '../runner/dispatcher.ts';
import {
  type FailureClass,
  providerAttribution,
  type ResponseEvidence,
} from '../runner/failure-classification.ts';
import type { ObservabilityLevel } from '../runner/observability.ts';
import {
  type PerturbationProfileId,
  translatePerturbedCall,
} from '../runner/perturbation.ts';
import type { Stance } from '../runner/stance.ts';
import {
  appendAssistantTurn,
  appendBatchResults,
  conversationEvidence,
  conversationModeFor,
  createProviderConversation,
  type ProviderConversation,
  summarizeBatchResults,
  trimConversation,
} from './conversation.ts';

export type { ProviderConversation } from './conversation.ts';

import {
  buildDayPrompt,
  CHARS_PER_TOKEN,
  estimateToolSchemaReservation,
  PROMPT_TEMPLATE_HASH,
  type PromptWindow,
  parseToolCallsFromText,
  providerToolsForSession,
} from './prompt.ts';
import { withProviderTimeout } from './transport.ts';
import {
  classifyProviderError,
  type ProviderAdapter,
  type ProviderErrorAttribution,
  type ProviderTool,
  type ProviderToolCall,
  type ProviderUsage,
  redactProviderText,
  requestFingerprint,
} from './types.ts';

export {
  buildDayPrompt,
  CHARS_PER_TOKEN,
  PROMPT_TEMPLATE_HASH,
  PROMPT_TEMPLATE_VERSION,
  type PromptBuildOptions,
  type PromptWindow,
  parseToolCallsFromText,
  providerToolsForSession,
} from './prompt.ts';

/** Named day outcome variant used across session. */
export type DayOutcome =
  | 'completed'
  | 'provider_failure'
  | 'bankrupt'
  | 'round_budget'
  | 'agent_failure'
  | 'context_overflow'
  | 'interrupted';

// @lat: [[providers#Providers#Prompt module]]
/** Call channel that produced a transcript entry's tool calls. */
export type ToolCallChannel = 'native' | 'text' | 'none';

// @lat: [[cli-and-operations#CLI and operations#Replay and reporting]]
/** Structured transcript entry exchanged between session callers. */
export interface TranscriptEntry {
  readonly day: number;
  readonly yearIndex: number;
  readonly tick: number;
  readonly phase: string;
  readonly round: number;
  readonly promptFingerprint: string;
  readonly promptTemplateHash?: string;
  readonly promptChars: number;
  readonly trimmedSections?: readonly string[];
  readonly droppedCriticalAlertIds?: readonly string[];
  /** Total dropped critical ids when the published id list is capped. */
  readonly droppedCriticalAlertIdsTotal?: number;
  readonly droppedDeadlineAlertIdsTotal?: number;
  readonly droppedCriticalEnablingToolsTotal?: number;
  /** Critical alerts withheld by a reduced observability level. */
  readonly unobservableCriticalAlerts?: PromptWindow['unobservableCriticalAlerts'];
  /** Usable observation budget the prompt was assembled against. */
  readonly budgetChars?: number;
  /** Prompt-only budget after tool schemas and output reserve. */
  readonly maxPromptChars?: number;
  readonly toolSchemaChars?: number;
  readonly outputReserveChars?: number;
  /** True when the prompt was cut to the usable floor with an explicit marker. */
  readonly truncated?: boolean;
  /** Characters removed by the final floor cut, when one was applied. */
  readonly charsCut?: number;
  /** Prompt length before the final floor cut, when one was applied. */
  readonly preTrimChars?: number;
  /** Hash of the exact prompt text this turn sent. */
  readonly promptContentHash?: string;
  readonly alertsDropped?: number;
  readonly criticalAlertsDropped?: number;
  readonly droppedDeadlineAlertIds?: readonly string[];
  /** Deadline rows dropped by the floor payload when its deadline slice binds. */
  readonly droppedDeadlineIds?: readonly string[];
  readonly droppedDeadlineIdsTotal?: number;
  readonly droppedCriticalEnablingTools?: readonly string[];
  /** Which channel produced toolCalls: native tool calls, fenced text, or none. */
  readonly channel: ToolCallChannel;
  readonly contextSource?: string;
  readonly contextTokens?: number | null;
  readonly contextDegraded?: boolean;
  readonly responseChars: number;
  /** Bounded, redacted response text retained for post-run diagnosis. */
  readonly responsePreview?: string;
  readonly finishReason?: string;
  readonly actualModel?: string;
  readonly provider?: string;
  readonly toolCalls: readonly string[];
  /**
   * Alias → canonical name pairs actually translated this round, retained so a
   * perturbation round-trip is auditable instead of being discarded. Absent
   * when no call name changed.
   */
  readonly toolCallTranslations?: readonly {
    readonly requested: string;
    readonly canonical: string;
  }[];
  /** Canonical argument digests aligned with `toolCalls`. */
  readonly toolCallArgHashes?: readonly string[];
  readonly toolCallIds?: readonly string[];
  readonly usage: ProviderUsage;
  readonly latencyMs: number;
  readonly errorCode: string | null;
  readonly promptMismatch?: boolean;
  readonly failureClass?: FailureClass;
  readonly errorAttribution?: ProviderErrorAttribution;
  readonly requestId?: string;
  /** Timeout/cancellation evidence: whether the underlying request aborted. */
  readonly timeoutMs?: number;
  readonly timedOut?: boolean;
  readonly operatorAborted?: boolean;
  readonly underlyingAborted?: boolean;
  /** Retry evidence: attempt number, delay before this attempt, original code. */
  readonly retryAttempt?: number;
  readonly retryDelayMs?: number;
  readonly originalErrorCode?: string;
  /** Observable response facts feeding the shared failure classifier. */
  readonly responseEvidence?: ResponseEvidence;
  /** Conversation size after context-budget trimming, when messages were sent. */
  readonly conversationMessages?: number;
  readonly conversationHash?: string;
  readonly conversationChars?: number;
  readonly conversationCollapsedRounds?: number;
}

// @lat: [[providers#Providers#Retries, telemetry, and evidence]]
// @lat: [[runner-internals#Runner internals#Failure evidence]]
/** Structured provider day result exchanged between session callers. */
export interface ProviderDayResult {
  readonly transcript: readonly TranscriptEntry[];
  readonly phasesCompleted: readonly string[];
  /** Simulated days crossed by this provider day (multi-day sleep can cross many). */
  readonly simulatedDays: number;
  readonly totalUsage: ProviderUsage;
  readonly outcome: DayOutcome;
  readonly failureClass: FailureClass | null;
  readonly errorAttribution?: ProviderErrorAttribution;
  readonly contextSource: string;
  readonly contextTokens: number | null;
  readonly contextDegraded?: boolean;
  readonly contextError?: string;
  /** Present when discovery fell below the usable prompt floor. */
  readonly contextFloorChars?: number;
  readonly promptTemplateHash: string;
  readonly noActionResponses: number;
  readonly malformedResponses: number;
  readonly requestCount: number;
  readonly providerRetries: number;
  readonly interrupted: boolean;
  /** Session boundary label: per-day for span 1, otherwise `span:<days>`. */
  readonly conversationMode: 'per-day' | `span:${number}`;
  /** Conversation carried into the next day of the same span. */
  readonly conversation: ProviderConversation;
  /** Rounds still represented in the conversation after trimming. */
  readonly conversationRounds: number;
  /** Old rounds folded or dropped to stay inside the prompt budget. */
  readonly conversationCollapsedRounds: number;
  /** Canonical hash of the conversation at the end of this day. */
  readonly conversationHash: string;
  /** Non-fatal telemetry/observer failures retained as attempt evidence. */
  readonly telemetryErrors?: readonly string[];
  readonly observerErrors?: readonly string[];
  /** Typed harness faults raised by tool handlers during this day. */
  readonly harnessErrors?: readonly HarnessFault[];
}

/** Structured provider telemetry store exchanged between session callers. */
export interface ProviderTelemetryStore {
  /** Optional durable provider-turn transcript hook. */
  recordProviderTurn?(runId: string, turn: unknown): void;
  /** Optional batched hook used to reduce fsyncs per day. */
  recordProviderTurns?(runId: string, turns: readonly unknown[]): void;
  beginInferenceRequest(
    runId: string,
    requestId: string,
    startedAt: string,
  ): void;
  finishInferenceRequest(
    runId: string,
    requestId: string,
    completedAt: string,
    status: 'completed' | 'failed',
  ): void;
}

/** Structured provider telemetry exchanged between session callers. */
export interface ProviderTelemetry {
  readonly runId: string;
  readonly store: ProviderTelemetryStore;
  readonly now?: () => Date;
}

// @lat: [[providers#Providers#Session loop]]
/** Structured provider day options exchanged between session callers. */
export interface ProviderDayOptions {
  readonly model: string;
  readonly maxTokens?: number;
  readonly temperature?: number;
  readonly timeoutMs?: number;
  readonly maxRoundsPerPhase?: number;
  readonly maxObservationChars?: number;
  readonly modelContextTokens?: number;
  /** Prompt-only conduct label; never read by the engine. */
  readonly stance?: Stance;
  /** Optional native tool schemas sent alongside the text protocol. */
  readonly tools?: readonly ProviderTool[];
  /** Durable request start/completion evidence for post-run reconciliation. */
  readonly telemetry?: ProviderTelemetry;
  /** Operator interruption signal; never retries or resumes the failed day. */
  readonly signal?: AbortSignal;
  /** Information-fidelity level applied only to the prompt observation. */
  readonly observability?: ObservabilityLevel;
  /** Prompt/interface robustness profile; calls are translated back. */
  readonly perturbation?: PerturbationProfileId;
  /** Optional observer for start/completion/failure events. */
  readonly observer?: ProviderAttemptObserver;
  /** Bounded provider retries for retryable provider errors (default 0). */
  readonly maxProviderRetries?: number;
  /** Delay between provider retries in milliseconds (default 0). */
  readonly providerRetryDelayMs?: number;
  /**
   * Floor for usable prompt characters. Tiny or misdiscovered windows are
   * floored to this size and the prompt is truncated with an explicit marker
   * rather than failing before any provider call. Overflow is only reported
   * when even this floor cannot hold the critical alert/deadline payload.
   */
  readonly minPromptChars?: number;
  /**
   * Called immediately before each adapter invocation with the live session,
   * round, phase, and provider tools. AI behavior is unchanged when absent.
   */
  readonly onTurn?: (context: {
    readonly session: ToolSession;
    readonly round: number;
    readonly phase: Phase;
    readonly tools: readonly ProviderTool[];
  }) => void;
  /** Phase to start the day loop from; defaults to the session's current phase. */
  readonly startPhase?: Phase;
  /** Observes one dispatched batch and its envelopes; never alters the run. */
  readonly onBatchResult?: (context: {
    readonly calls: readonly { readonly name: string }[];
    readonly results: readonly ToolEnvelope[];
  }) => void;
  /** Reuse a context discovery result across days/attempts. */
  readonly contextWindow?: {
    readonly maxChars: number;
    readonly source: string;
    readonly contextTokens: number | null;
    readonly degraded?: boolean;
    readonly error?: string;
  };
  /**
   * Conversation to continue within one session span; absent starts fresh.
   * The caller owns span boundaries and resets this when the span changes.
   */
  readonly conversation?: ProviderConversation;
  /** Simulated days that share one conversation (default 1, per-day). */
  readonly sessionSpanDays?: number;
}

/** Structured provider attempt event exchanged between session callers. */
export interface ProviderAttemptEvent {
  readonly requestId: string;
  readonly day: number;
  readonly yearIndex: number;
  readonly tick: number;
  readonly phase: string;
  readonly round: number;
  readonly status: 'started' | 'completed' | 'failed';
  readonly errorCode?: string;
  readonly failureClass?: string;
}

/** Named provider attempt observer variant used across session. */
export type ProviderAttemptObserver = (event: ProviderAttemptEvent) => void;

const DAY_PHASES = ['morning', 'afternoon', 'evening', 'night'] as const;

/** Phases left in the day from `phase` onward; unknown phases start a full day. */
function remainingPhases(phase: Phase): readonly Phase[] {
  const index = DAY_PHASES.indexOf(phase);
  return index < 0 ? DAY_PHASES : DAY_PHASES.slice(index);
}

/** Reads interruption state without narrowing the mutable signal property. */
function isAborted(signal: AbortSignal | undefined): boolean {
  return signal?.aborted === true;
}

// @lat: [[providers#Providers#Agent observability]]
/** Default floor for the usable provider prompt window. */
export const MIN_USABLE_PROMPT_CHARS = 4_000;

/** Output tokens reserved from the prompt budget when the caller sets none. */
export const DEFAULT_OUTPUT_TOKEN_RESERVE = 4_096;

/** Maximum response text retained in a transcript entry/provider turn. */
export const MAX_RESPONSE_PREVIEW_CHARS = 4_096;

/** Redacts secret shapes, then bounds response evidence for durable storage. */
function responsePreview(text: string): string {
  return redactProviderText(text).slice(0, MAX_RESPONSE_PREVIEW_CHARS);
}

/**
 * Discovers the observation window for a model: explicit callers win, then
 * the adapter's listed context budget, then the fixed default.
 */
export async function discoverObservationChars(
  adapter: ProviderAdapter,
  model: string,
  explicitMaxChars?: number,
): Promise<{
  readonly maxChars: number;
  readonly source: string;
  readonly contextTokens: number | null;
  readonly degraded: boolean;
  readonly error?: string;
}> {
  if (explicitMaxChars !== undefined) {
    return {
      maxChars: explicitMaxChars,
      source: 'explicit',
      contextTokens: Math.floor(explicitMaxChars / CHARS_PER_TOKEN),
      degraded: false,
    };
  }
  try {
    const models = await adapter.listModels?.();
    if (models !== undefined) {
      if (models.length === 0) {
        return {
          maxChars: 12_000,
          source: 'fallback:empty-list',
          contextTokens: null,
          degraded: true,
          error: `model listing for ${model} was empty`,
        };
      }
      const match = models.find((candidate) => candidate.id === model);
      if (match === undefined) {
        return {
          maxChars: 12_000,
          source: 'fallback:model-not-found',
          contextTokens: null,
          degraded: true,
          error: `model ${model} is absent from the adapter listing`,
        };
      }
      if (!Number.isFinite(match.contextTokens) || match.contextTokens <= 0) {
        return {
          maxChars: 12_000,
          source: 'fallback:invalid-context',
          contextTokens: null,
          degraded: true,
          error: `model ${model} reported no usable contextTokens`,
        };
      }
      return {
        maxChars: Math.floor(match.contextTokens * CHARS_PER_TOKEN),
        source: `model-context:${match.contextTokens}`,
        contextTokens: match.contextTokens,
        degraded: false,
      };
    }
  } catch (error) {
    // A failed listing is not an empty listing: fall through to the default
    // window but record the degraded source so reports do not mistake a
    // 12_000-char fallback for a discovered budget.
    return {
      maxChars: 12_000,
      source: 'fallback:list-error',
      contextTokens: null,
      degraded: true,
      error: error instanceof Error ? error.message : String(error),
    };
  }
  return {
    maxChars: 12_000,
    source: 'default',
    contextTokens: null,
    degraded: false,
  };
}

// @lat: [[scoring#Scoring and benchmark#Season orchestration]]
/** Bounded non-fatal evidence retained on a provider-day result. */
function dayEvidenceFields(
  session: ToolSession,
  telemetryErrors: readonly string[],
  observerErrors: readonly string[],
): {
  readonly telemetryErrors?: readonly string[];
  readonly observerErrors?: readonly string[];
  readonly harnessErrors?: readonly HarnessFault[];
} {
  return {
    ...(telemetryErrors.length === 0
      ? {}
      : { telemetryErrors: [...telemetryErrors] }),
    ...(observerErrors.length === 0
      ? {}
      : { observerErrors: [...observerErrors] }),
    ...(session.harnessErrors.length === 0
      ? {}
      : { harnessErrors: [...session.harnessErrors] }),
  };
}

/** Resolves after `ms` or when the operator aborts; never rejects. */
function sleepAbortable(
  ms: number,
  signal: AbortSignal | undefined,
): Promise<void> {
  if (ms <= 0) return Promise.resolve();
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = (): void => {
      clearTimeout(timer);
      resolve();
    };
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

/** Delivers one attempt event; observer failures stay telemetry-only. */
function notifyAttempt(
  observer: ProviderAttemptObserver | undefined,
  observerErrors: string[],
  event: ProviderAttemptEvent,
): void {
  try {
    observer?.(event);
  } catch (error) {
    observerErrors.push(error instanceof Error ? error.message : String(error));
  }
}

/** Context shared by the per-turn telemetry recorder. */
interface TurnRecorder {
  readonly options: ProviderDayOptions;
  readonly contextSource: string;
  readonly contextTokens: number | null;
  readonly pendingTurns: unknown[];
  readonly telemetryErrors: string[];
  readonly flush: () => void;
}

/** Records one provider turn for telemetry; failures stay telemetry-only. */
function recordProviderTurn(
  recorder: TurnRecorder,
  entry: TranscriptEntry,
  preview?: readonly { readonly name: string; readonly args?: unknown }[],
): void {
  try {
    const turn = {
      ...entry,
      ...(preview === undefined
        ? {}
        : {
            toolCallArgsPreview: preview.map((call) => {
              const text = JSON.stringify(redactPreviewArgs(call.args ?? {}));
              return text.length > 2000
                ? `${text.slice(0, 2000)}…[truncated]`
                : text;
            }),
          }),
      modelSettings: {
        model: recorder.options.model,
        ...(recorder.options.maxTokens === undefined
          ? {}
          : { maxTokens: recorder.options.maxTokens }),
        ...(recorder.options.temperature === undefined
          ? {}
          : { temperature: recorder.options.temperature }),
        ...(recorder.options.timeoutMs === undefined
          ? {}
          : { timeoutMs: recorder.options.timeoutMs }),
        toolMode: recorder.options.tools === undefined ? 'session' : 'explicit',
        contextSource: recorder.contextSource,
        contextTokens: recorder.contextTokens,
      },
    };
    recorder.pendingTurns.push(turn);
    if (recorder.pendingTurns.length >= 32) recorder.flush();
  } catch (error) {
    recorder.telemetryErrors.push(
      error instanceof Error ? error.message : String(error),
    );
    // Evidence persistence is best-effort; never change provider outcome.
  }
}

function promptWindowEvidence(window: PromptWindow, degraded?: boolean) {
  return {
    ...(window.trimmedSections === undefined
      ? {}
      : { trimmedSections: window.trimmedSections }),
    ...(window.droppedCriticalAlertIds === undefined
      ? {}
      : { droppedCriticalAlertIds: window.droppedCriticalAlertIds }),
    ...(window.droppedCriticalAlertIdsTotal === undefined
      ? {}
      : { droppedCriticalAlertIdsTotal: window.droppedCriticalAlertIdsTotal }),
    budgetChars: window.maxObservationChars,
    maxPromptChars: window.maxPromptChars,
    ...(window.toolSchemaChars === undefined
      ? {}
      : { toolSchemaChars: window.toolSchemaChars }),
    ...(window.outputReserveChars === undefined
      ? {}
      : { outputReserveChars: window.outputReserveChars }),
    ...(window.truncated === true ? { truncated: true } : {}),
    ...(window.charsCut === undefined ? {} : { charsCut: window.charsCut }),
    ...(window.preTrimChars === undefined
      ? {}
      : { preTrimChars: window.preTrimChars }),
    ...(window.promptContentHash === undefined
      ? {}
      : { promptContentHash: window.promptContentHash }),
    ...(window.alertsDropped === undefined
      ? {}
      : { alertsDropped: window.alertsDropped }),
    ...(window.criticalAlertsDropped === undefined
      ? {}
      : { criticalAlertsDropped: window.criticalAlertsDropped }),
    ...(window.droppedDeadlineAlertIds === undefined
      ? {}
      : { droppedDeadlineAlertIds: window.droppedDeadlineAlertIds }),
    ...(window.droppedDeadlineAlertIdsTotal === undefined
      ? {}
      : { droppedDeadlineAlertIdsTotal: window.droppedDeadlineAlertIdsTotal }),
    ...(window.droppedDeadlineIds === undefined
      ? {}
      : { droppedDeadlineIds: window.droppedDeadlineIds }),
    ...(window.droppedDeadlineIdsTotal === undefined
      ? {}
      : { droppedDeadlineIdsTotal: window.droppedDeadlineIdsTotal }),
    ...(window.droppedCriticalEnablingTools === undefined
      ? {}
      : {
          droppedCriticalEnablingTools: window.droppedCriticalEnablingTools,
        }),
    ...(window.droppedCriticalEnablingToolsTotal === undefined
      ? {}
      : {
          droppedCriticalEnablingToolsTotal:
            window.droppedCriticalEnablingToolsTotal,
        }),
    ...(window.unobservableCriticalAlerts === undefined
      ? {}
      : { unobservableCriticalAlerts: window.unobservableCriticalAlerts }),
    ...(degraded ? { contextDegraded: true } : {}),
  };
}

function finishInferenceRequest(
  options: ProviderDayOptions,
  telemetryErrors: string[],
  requestId: string,
  telemetryNow: () => Date,
  status: 'completed' | 'failed',
): void {
  if (options.telemetry === undefined) return;
  try {
    options.telemetry.store.finishInferenceRequest(
      options.telemetry.runId,
      requestId,
      telemetryNow().toISOString(),
      status,
    );
  } catch (error) {
    telemetryErrors.push(
      error instanceof Error ? error.message : String(error),
    );
  }
}

// @lat: [[operator-dashboard#Operator dashboard#Human sessions and autonomy]]
/**
 * Drives one full recorded day through the provider: morning to night with
 * per-phase prompts, recorded transcript windows, and explicit failure
 * entries. Never throws on provider errors; they end the day instead.
 */
export async function runProviderDay(
  session: ToolSession,
  adapter: ProviderAdapter,
  options: ProviderDayOptions,
): Promise<ProviderDayResult> {
  // Single budget table: PHASE_WINDOWS owns the default per phase. An explicit
  // operator override applies to every phase; the dispatcher remains
  // authoritative, so an override above the table is still closed (without a
  // double advance) by closePhaseAtRoundLimit.
  const maxRoundsFor = (phase: Phase): number =>
    options.maxRoundsPerPhase ?? PHASE_WINDOWS[phase].maxRounds;
  const discovered =
    options.contextWindow ??
    (await discoverObservationChars(
      adapter,
      options.model,
      options.maxObservationChars ??
        (options.modelContextTokens !== undefined
          ? Math.floor(options.modelContextTokens * CHARS_PER_TOKEN)
          : undefined),
    ));
  const floorChars = Math.max(
    0,
    Math.floor(options.minPromptChars ?? MIN_USABLE_PROMPT_CHARS),
  );
  const maxChars = Math.max(discovered.maxChars, floorChars);
  // Reserve room for the reply even when the caller sets no maxTokens: an
  // eighth of the window, floored at 512 and capped at 4,096 tokens.
  const outputTokenReserve =
    options.maxTokens ??
    Math.min(
      DEFAULT_OUTPUT_TOKEN_RESERVE,
      Math.max(512, Math.floor(discovered.maxChars / CHARS_PER_TOKEN / 8)),
    );
  const outputReserveChars = Math.max(
    0,
    Math.round(outputTokenReserve * CHARS_PER_TOKEN),
  );
  const transcript: TranscriptEntry[] = [];
  const phasesCompleted: string[] = [];
  let promptTokens = 0;
  let completionTokens = 0;
  let totalTokens = 0;
  let noActionResponses = 0;
  let malformedResponses = 0;
  let requestCount = 0;
  let providerRetries = 0;
  let dayErrorAttribution: ProviderErrorAttribution | undefined;
  const telemetryErrors: string[] = [];
  const observerErrors: string[] = [];
  const totalUsage = (): ProviderUsage => ({
    promptTokens,
    completionTokens,
    totalTokens,
  });
  // Absolute days, not day-of-year: a provider day that crosses a year
  // boundary must still count as a new day.
  const currentAbsoluteDay = (): number =>
    absoluteRunDay(
      session.run.state.clock.yearIndex,
      session.run.state.clock.day,
    );
  const startAbsoluteDay = currentAbsoluteDay();
  const pendingTurns: unknown[] = [];
  const flushTurns = (): void => {
    if (pendingTurns.length === 0 || options.telemetry === undefined) return;
    const store = options.telemetry.store;
    const batch = pendingTurns.splice(0);
    try {
      if (store.recordProviderTurns !== undefined) {
        store.recordProviderTurns(options.telemetry.runId, batch);
      } else {
        for (const turn of batch) {
          store.recordProviderTurn?.(options.telemetry.runId, turn);
        }
      }
    } catch (error) {
      telemetryErrors.push(
        error instanceof Error ? error.message : String(error),
      );
    }
  };
  const turnRecorder: TurnRecorder = {
    options,
    contextSource: discovered.source,
    contextTokens: discovered.contextTokens,
    pendingTurns,
    telemetryErrors,
    flush: flushTurns,
  };
  const recordTurn = (
    entry: TranscriptEntry,
    preview?: readonly { readonly name: string; readonly args?: unknown }[],
  ): void => recordProviderTurn(turnRecorder, entry, preview);
  const notify = (event: ProviderAttemptEvent): void =>
    notifyAttempt(options.observer, observerErrors, event);
  const result = (
    outcome: DayOutcome,
    failureClass: FailureClass | null,
  ): ProviderDayResult => {
    flushTurns();
    return {
      transcript,
      phasesCompleted,
      simulatedDays:
        absoluteRunDay(
          session.run.state.clock.yearIndex,
          session.run.state.clock.day,
        ) - startAbsoluteDay,
      totalUsage: totalUsage(),
      outcome,
      failureClass,
      ...(outcome === 'provider_failure' && dayErrorAttribution !== undefined
        ? { errorAttribution: dayErrorAttribution }
        : {}),
      contextSource: discovered.source,
      contextTokens: discovered.contextTokens,
      ...(discovered.degraded ? { contextDegraded: true } : {}),
      ...(discovered.error === undefined
        ? {}
        : { contextError: discovered.error }),
      ...(floorChars > discovered.maxChars
        ? { contextFloorChars: floorChars }
        : {}),
      promptTemplateHash: PROMPT_TEMPLATE_HASH,
      noActionResponses,
      malformedResponses,
      requestCount,
      providerRetries,
      interrupted: isAborted(options.signal),
      conversationMode: conversationModeFor(options.sessionSpanDays ?? 1),
      conversation: conversationState,
      conversationHash: conversationHash(),
      conversationRounds: conversationRounds.length,
      conversationCollapsedRounds: conversationState.collapsedRounds,
      ...dayEvidenceFields(session, telemetryErrors, observerErrors),
    };
  };

  // One conversation per session span: each round appends its prompt, the
  // assistant turn, and the tool results so the model keeps its own history.
  // A caller continuing a span passes the previous day's conversation back in.
  const conversationState =
    options.conversation ??
    createProviderConversation(
      absoluteRunDay(
        session.run.state.clock.yearIndex,
        session.run.state.clock.day,
      ),
    );
  const conversation = conversationState.messages;
  // Index in `conversation` where each round starts; trimming folds whole
  // rounds so assistant calls never separate from their tool results.
  const conversationRounds = conversationState.roundStarts;
  const conversationHash = (): string => canonicalHash(conversation);
  // The reflection window runs inside this call once the day has advanced:
  // it is queued as an extra pass over the same round machinery so the whole
  // simulated day, reflection included, shares one conversation.
  const phaseQueue: { phase: Phase; reflection: boolean }[] = [
    ...remainingPhases(options.startPhase ?? session.run.state.clock.phase).map(
      (phase) => ({ phase, reflection: false }),
    ),
  ];

  while (phaseQueue.length > 0) {
    const queued = phaseQueue.shift();
    if (queued === undefined) break;
    const { phase: expected, reflection } = queued;
    if (!reflection && currentAbsoluteDay() !== startAbsoluteDay) break;
    if (session.run.state.clock.phase !== expected) break;
    if (bankruptcyReason(session.run.state) !== null) {
      return result('bankrupt', null);
    }
    const dayAnchorAbsolute = currentAbsoluteDay();
    const tools =
      options.tools ??
      providerToolsForSession(session, options.perturbation ?? 'baseline');
    const includeToolSchemaChars =
      discovered.source !== 'default' &&
      !discovered.source.startsWith('fallback:');
    const toolSchemaChars = includeToolSchemaChars
      ? estimateToolSchemaReservation(tools, maxChars)
      : 0;
    const conversationBudget = Math.max(
      0,
      maxChars - toolSchemaChars - outputReserveChars,
    );
    let closed = false;
    let previousBatch: string | undefined;
    for (let round = 0; round < maxRoundsFor(expected); round += 1) {
      if (isAborted(options.signal)) {
        return result('interrupted', 'interrupted');
      }
      // Reflection windows share the clock phase of the morning they follow;
      // label their evidence by the session phase so they stay distinct.
      const roundPhase = sessionPhase(session);
      const { prompt, window } = buildDayPrompt(
        session,
        round,
        maxChars,
        options.stance,
        transcript,
        {
          ...(options.observability === undefined
            ? {}
            : { observability: options.observability }),
          ...(options.perturbation === undefined
            ? {}
            : { perturbation: options.perturbation }),
          ...(session.transcript.length === 0
            ? {}
            : { transcript: session.transcript }),
          ...(toolSchemaChars === 0 ? {} : { toolSchemaChars }),
          contextSource: discovered.source,
          contextTokens: discovered.contextTokens,
          contextDegraded: discovered.degraded,
          outputTokenReserve,
          promptContentHash: true,
          minPromptChars: floorChars,
          includeToolSignatures: true,
          ...(previousBatch === undefined ? {} : { previousBatch }),
        },
      );
      previousBatch = undefined;
      conversationRounds.push(conversation.length);
      conversation.push({ role: 'user', content: prompt });
      conversationState.collapsedRounds += trimConversation(
        conversation,
        conversationRounds,
        conversationBudget,
      );
      const fingerprint = requestFingerprint({
        prompt,
        messages: conversation,
      });
      const windowEvidence = promptWindowEvidence(window, discovered.degraded);
      // Identity includes the session token, seed, and model: concurrent
      // attempts (same day/phase/round) never collide in a shared telemetry store.
      const requestId = `${session.telemetryId}:${session.run.seed}:${options.model}:${session.run.state.clock.yearIndex}-${session.run.state.clock.day}-${roundPhase}-${round}`;
      if (window.overflow) {
        notify({
          requestId,
          day: session.run.state.clock.day,
          yearIndex: session.run.state.clock.yearIndex,
          tick: session.run.state.clock.ticks,
          phase: roundPhase,
          round,
          status: 'started',
        });
        transcript.push({
          day: session.run.state.clock.day,
          yearIndex: session.run.state.clock.yearIndex,
          tick: session.run.state.clock.ticks,
          phase: roundPhase,
          round,
          promptFingerprint: fingerprint,
          promptTemplateHash: PROMPT_TEMPLATE_HASH,
          promptChars: prompt.length,
          ...windowEvidence,
          channel: 'none',
          contextSource: discovered.source,
          contextTokens: discovered.contextTokens,
          responseChars: 0,
          toolCalls: [],
          usage: {
            promptTokens: 0,
            completionTokens: 0,
            totalTokens: 0,
          },
          latencyMs: 0,
          errorCode: 'CONTEXT_OVERFLOW',
          promptMismatch: false,
        });
        notify({
          requestId,
          day: session.run.state.clock.day,
          yearIndex: session.run.state.clock.yearIndex,
          tick: session.run.state.clock.ticks,
          phase: roundPhase,
          round,
          status: 'failed',
          errorCode: 'CONTEXT_OVERFLOW',
          failureClass: 'context_overflow',
        });
        recordTurn(transcript[transcript.length - 1] as TranscriptEntry);
        return result('context_overflow', 'context_overflow');
      }
      let text = '';
      let usage: ProviderUsage = {
        promptTokens: 0,
        completionTokens: 0,
        totalTokens: 0,
      };
      let latencyMs = 0;
      let echoedFingerprint: string | undefined;
      let nativeToolCalls: readonly ProviderToolCall[] = [];
      let finishReason = '';
      let actualModel = '';
      const maxProviderRetries = Math.max(
        0,
        Math.floor(options.maxProviderRetries ?? 0),
      );
      const retryDelayMs = Math.max(0, options.providerRetryDelayMs ?? 0);
      const telemetryNow = options.telemetry?.now ?? (() => new Date());
      let currentAttemptController: AbortController | undefined;
      let finalAttemptRequestId = requestId;
      let finalProviderAttempt = 0;
      const onOperatorAbort = (): void => {
        currentAttemptController?.abort();
      };
      if (options.signal !== undefined) {
        options.signal.addEventListener('abort', onOperatorAbort, {
          once: true,
        });
      }
      try {
        for (let providerAttempt = 0; ; providerAttempt += 1) {
          const attemptRequestId =
            providerAttempt === 0
              ? requestId
              : `${requestId}:retry${providerAttempt}`;
          requestCount += 1;
          if (providerAttempt > 0) providerRetries += 1;
          notify({
            requestId: attemptRequestId,
            day: session.run.state.clock.day,
            yearIndex: session.run.state.clock.yearIndex,
            tick: session.run.state.clock.ticks,
            phase: roundPhase,
            round,
            status: 'started',
          });
          if (options.telemetry !== undefined) {
            try {
              options.telemetry.store.beginInferenceRequest(
                options.telemetry.runId,
                attemptRequestId,
                telemetryNow().toISOString(),
              );
            } catch (error) {
              telemetryErrors.push(
                error instanceof Error ? error.message : String(error),
              );
              // Evidence persistence is best-effort; provider outcome is authoritative.
            }
          }
          const attemptController = new AbortController();
          currentAttemptController = attemptController;
          const attemptSignal =
            options.signal === undefined
              ? attemptController.signal
              : AbortSignal.any([options.signal, attemptController.signal]);
          const attemptStartedAt = performance.now();
          try {
            // Timeout ownership: this session wrapper is the scored-inference
            // deadline; the adapter wrapper covers direct (non-session) calls.
            // Consolidation is deferred pending operator sign-off.
            options.onTurn?.({
              session,
              round,
              phase: expected,
              tools,
            });
            const response = await withProviderTimeout(
              adapter.invoke({
                model: options.model,
                prompt,
                messages: [...conversation],
                tools,
                ...(options.maxTokens !== undefined
                  ? { maxTokens: options.maxTokens }
                  : {}),
                ...(options.temperature !== undefined
                  ? { temperature: options.temperature }
                  : {}),
                ...(options.timeoutMs !== undefined
                  ? { timeoutMs: options.timeoutMs }
                  : {}),
                signal: attemptSignal,
              }),
              {
                timeoutMs: options.timeoutMs,
                provider: adapter.name,
                signal: options.signal,
                onTimeout: () => attemptController.abort(),
              },
            );
            text = response.text;
            usage = response.usage;
            latencyMs = response.latencyMs;
            finishReason = response.finishReason;
            actualModel = response.model;
            echoedFingerprint = response.promptFingerprint;
            nativeToolCalls = response.toolCalls;
            finishInferenceRequest(
              options,
              telemetryErrors,
              attemptRequestId,
              telemetryNow,
              'completed',
            );
            finalAttemptRequestId = attemptRequestId;
            finalProviderAttempt = providerAttempt;
            break;
          } catch (error) {
            const classified = classifyProviderError(adapter.name, error);
            const attribution = providerAttribution(classified);
            const errorAttribution: ProviderErrorAttribution = {
              attributableTo: attribution.attributableTo,
              rationale: attribution.rationale,
            };
            dayErrorAttribution = errorAttribution;
            finishInferenceRequest(
              options,
              telemetryErrors,
              attemptRequestId,
              telemetryNow,
              'failed',
            );
            const failedClass: FailureClass = isAborted(options.signal)
              ? 'interrupted'
              : classified.code === 'CONTEXT_OVERFLOW'
                ? 'context_overflow'
                : 'provider_failure';
            const attemptLatencyMs = Math.ceil(
              performance.now() - attemptStartedAt,
            );
            notify({
              requestId: attemptRequestId,
              day: session.run.state.clock.day,
              yearIndex: session.run.state.clock.yearIndex,
              tick: session.run.state.clock.ticks,
              phase: session.run.state.clock.phase,
              round,
              status: 'failed',
              errorCode: classified.code,
              failureClass: failedClass,
            });
            transcript.push({
              day: session.run.state.clock.day,
              yearIndex: session.run.state.clock.yearIndex,
              tick: session.run.state.clock.ticks,
              phase: session.run.state.clock.phase,
              round,
              promptFingerprint: fingerprint,
              promptTemplateHash: PROMPT_TEMPLATE_HASH,
              promptChars: prompt.length,
              ...windowEvidence,
              channel: 'none',
              contextSource: discovered.source,
              contextTokens: discovered.contextTokens,
              responseChars: 0,
              toolCalls: [],
              usage: {
                promptTokens: 0,
                completionTokens: 0,
                totalTokens: 0,
              },
              latencyMs: attemptLatencyMs,
              errorCode: classified.code,
              promptMismatch: false,
              failureClass: failedClass,
              errorAttribution,
              requestId: attemptRequestId,
              retryAttempt: providerAttempt,
              ...(providerAttempt === 0
                ? { originalErrorCode: classified.code }
                : {
                    ...(retryDelayMs === 0 ? {} : { retryDelayMs }),
                  }),
              ...(options.timeoutMs === undefined
                ? {}
                : { timeoutMs: options.timeoutMs }),
              timedOut:
                classified.code === 'TIMEOUT' && !isAborted(options.signal),
              operatorAborted: isAborted(options.signal),
              underlyingAborted:
                classified.code === 'TIMEOUT' || isAborted(options.signal),
            });
            recordTurn(transcript[transcript.length - 1] as TranscriptEntry);
            const retryable =
              classified.retryable &&
              !isAborted(options.signal) &&
              providerAttempt < maxProviderRetries;
            if (isAborted(options.signal)) {
              return result('interrupted', 'interrupted');
            }
            if (!retryable) {
              latencyMs = attemptLatencyMs;
              return classified.code === 'CONTEXT_OVERFLOW'
                ? result('context_overflow', 'context_overflow')
                : result('provider_failure', 'provider_failure');
            }
            const backoffMs = Math.round(retryDelayMs * 2 ** providerAttempt);
            await sleepAbortable(
              Math.max(backoffMs, classified.retryAfterMs ?? 0),
              options.signal,
            );
          }
        }
      } finally {
        currentAttemptController = undefined;
        options.signal?.removeEventListener('abort', onOperatorAbort);
      }
      promptTokens += usage.promptTokens;
      completionTokens += usage.completionTokens;
      totalTokens += usage.totalTokens;
      const assistantCalls = appendAssistantTurn(
        conversation,
        text,
        nativeToolCalls,
        finalAttemptRequestId,
      );
      const parsed = parseToolCallsFromText(text);
      const promptMismatch =
        echoedFingerprint !== undefined && echoedFingerprint !== fingerprint;
      // Native tool calls win when present; fenced-text parsing is the
      // fallback. A model that responds through native calls with empty text
      // is acting, not silent.
      const useNative = nativeToolCalls.length > 0;
      const rawCalls = useNative ? nativeToolCalls : parsed.calls;
      const channel: ToolCallChannel = useNative
        ? 'native'
        : parsed.calls.length > 0
          ? 'text'
          : 'none';
      if (rawCalls.length === 0 && text.trim().length === 0) {
        noActionResponses += 1;
      }
      if (parsed.parseError !== null) malformedResponses += 1;
      let toolNames: readonly string[] = [];
      let errorCode = useNative ? null : parsed.parseError;
      if (promptMismatch) errorCode = 'PROMPT_MISMATCH';
      else if (
        errorCode === null &&
        rawCalls.length === 0 &&
        text.trim().length === 0
      ) {
        // Empty text with no native calls: the model said nothing. An
        // explicit {"calls": []} payload stays a clean no-op round.
        errorCode = 'NO_ACTION_RESPONSE';
      }
      const canonicalCalls = rawCalls.map((call) =>
        translatePerturbedCall(call, options.perturbation),
      );
      // Keep the alias→canonical pairs that actually changed, so the
      // translation is visible to the transcript instead of being dropped.
      const toolCallTranslations = rawCalls.flatMap((call, index) => {
        const canonical = canonicalCalls[index]?.name;
        return canonical !== undefined && canonical !== call.name
          ? [{ requested: call.name, canonical }]
          : [];
      });
      const toolCallArgHashes = canonicalCalls.map((call) =>
        canonicalHash({ name: call.name, args: call.args ?? {} }),
      );
      const extractedCallIds = canonicalCalls.flatMap((call) =>
        typeof call.callId === 'string' ? [call.callId] : [],
      );
      const toolCallIds =
        canonicalCalls.length > 0 &&
        extractedCallIds.length === canonicalCalls.length
          ? extractedCallIds
          : undefined;
      const responseEvidence: ResponseEvidence = {
        channel,
        empty: rawCalls.length === 0 && text.trim().length === 0,
        malformed: parsed.parseError !== null,
        promptMismatch,
        toolCallCount: rawCalls.length,
      };
      let results: Awaited<ReturnType<typeof invokeBatch>> = [];
      const malformedTextOnly =
        parsed.parseError !== null && rawCalls.length === 0 && !useNative;
      if (promptMismatch || malformedTextOnly) {
        noActionResponses += 1;
        const protocolErrorCode = promptMismatch
          ? 'PROMPT_MISMATCH'
          : (parsed.parseError as string);
        notify({
          requestId: finalAttemptRequestId,
          day: session.run.state.clock.day,
          yearIndex: session.run.state.clock.yearIndex,
          tick: session.run.state.clock.ticks,
          phase: session.run.state.clock.phase,
          round,
          status: 'failed',
          errorCode: protocolErrorCode,
          failureClass: 'no_action_response',
        });
        transcript.push({
          day: session.run.state.clock.day,
          yearIndex: session.run.state.clock.yearIndex,
          tick: session.run.state.clock.ticks,
          phase: roundPhase,
          round,
          promptFingerprint: fingerprint,
          promptTemplateHash: PROMPT_TEMPLATE_HASH,
          promptChars: prompt.length,
          ...windowEvidence,
          channel,
          contextSource: discovered.source,
          contextTokens: discovered.contextTokens,
          responseChars: text.length,
          ...(text.length === 0
            ? {}
            : { responsePreview: responsePreview(text) }),
          finishReason,
          actualModel,
          provider: adapter.name,
          toolCalls: [],
          usage,
          latencyMs,
          errorCode: protocolErrorCode,
          promptMismatch: true,
          requestId: finalAttemptRequestId,
          ...(finalProviderAttempt === 0
            ? {}
            : { retryAttempt: finalProviderAttempt }),
          responseEvidence,
          failureClass: 'no_action_response',
        });
        recordTurn(transcript[transcript.length - 1] as TranscriptEntry);
        return result('agent_failure', 'no_action_response');
      }
      if (canonicalCalls.length > 0) {
        try {
          results = await invokeBatch(session, canonicalCalls);
          toolNames = canonicalCalls.map((call) => call.name);
          previousBatch = summarizeBatchResults(canonicalCalls, results);
          appendBatchResults(
            conversation,
            rawCalls,
            results,
            assistantCalls,
            useNative,
          );
          try {
            options.onBatchResult?.({
              calls: canonicalCalls.map((call) => ({ name: call.name })),
              results,
            });
          } catch {
            // observation hooks must never change the run
          }
        } catch (error) {
          appendHarnessFault(
            session.harnessErrors,
            harnessFaultFrom(error, 'provider:invoke-batch'),
          );
          const batchErrorCode =
            error instanceof Error ? error.message : 'INVALID_BATCH';
          notify({
            requestId: finalAttemptRequestId,
            day: session.run.state.clock.day,
            yearIndex: session.run.state.clock.yearIndex,
            tick: session.run.state.clock.ticks,
            phase: session.run.state.clock.phase,
            round,
            status: 'failed',
            errorCode: batchErrorCode,
            failureClass: 'harness_error',
          });
          transcript.push({
            day: session.run.state.clock.day,
            yearIndex: session.run.state.clock.yearIndex,
            tick: session.run.state.clock.ticks,
            phase: roundPhase,
            round,
            promptFingerprint: fingerprint,
            promptTemplateHash: PROMPT_TEMPLATE_HASH,
            promptChars: prompt.length,
            ...windowEvidence,
            channel,
            contextSource: discovered.source,
            contextTokens: discovered.contextTokens,
            responseChars: text.length,
            ...(text.length === 0
              ? {}
              : { responsePreview: responsePreview(text) }),
            finishReason,
            actualModel,
            provider: adapter.name,
            toolCalls: canonicalCalls.map((call) => call.name),
            ...(toolCallTranslations.length === 0
              ? {}
              : { toolCallTranslations }),
            toolCallArgHashes,
            ...(toolCallIds === undefined ? {} : { toolCallIds }),
            usage,
            latencyMs,
            errorCode: batchErrorCode,
            promptMismatch,
            requestId: finalAttemptRequestId,
            ...(finalProviderAttempt === 0
              ? {}
              : { retryAttempt: finalProviderAttempt }),
            responseEvidence,
            failureClass: 'harness_error',
          });
          recordTurn(transcript[transcript.length - 1] as TranscriptEntry);
          return result('agent_failure', 'harness_error');
        }
      }
      // Completed is emitted only after the batch succeeds: a batch throw
      // ends in failed above, never in a premature completed.
      notify({
        requestId: finalAttemptRequestId,
        day: session.run.state.clock.day,
        yearIndex: session.run.state.clock.yearIndex,
        tick: session.run.state.clock.ticks,
        phase: roundPhase,
        round,
        status: 'completed',
        ...(errorCode === null ? {} : { errorCode }),
      });
      transcript.push({
        day: session.run.state.clock.day,
        yearIndex: session.run.state.clock.yearIndex,
        tick: session.run.state.clock.ticks,
        phase: roundPhase,
        round,
        promptFingerprint: fingerprint,
        promptTemplateHash: PROMPT_TEMPLATE_HASH,
        promptChars: prompt.length,
        ...windowEvidence,
        channel,
        contextSource: discovered.source,
        contextTokens: discovered.contextTokens,
        responseChars: text.length,
        ...(text.length === 0
          ? {}
          : { responsePreview: responsePreview(text) }),
        finishReason,
        actualModel,
        provider: adapter.name,
        toolCalls: toolNames,
        ...(toolCallTranslations.length === 0 ? {} : { toolCallTranslations }),
        toolCallArgHashes,
        ...(toolCallIds === undefined ? {} : { toolCallIds }),
        usage,
        latencyMs,
        errorCode,
        promptMismatch,
        requestId: finalAttemptRequestId,
        ...(finalProviderAttempt === 0
          ? {}
          : { retryAttempt: finalProviderAttempt }),
        responseEvidence,
        ...conversationEvidence(
          conversation,
          conversationState.collapsedRounds,
        ),
      });
      recordTurn(
        transcript[transcript.length - 1] as TranscriptEntry,
        canonicalCalls,
      );
      if (errorCode === 'NO_ACTION_RESPONSE') {
        closed = true;
        break;
      }
      if (results.some((toolResult) => toolResult.phaseClosed !== undefined)) {
        closed = true;
        break;
      }
      if (
        session.run.state.clock.phase !== expected ||
        currentAbsoluteDay() !== dayAnchorAbsolute
      ) {
        closed = true;
        break;
      }
      if (reflection && !session.reflectionPhase) {
        closed = true;
        break;
      }
    }
    // Advance only when the round loop left the clock unmoved. A model
    // end_phase or a dispatcher budget closure already advanced exactly once;
    // a backstop here would skip the next phase (or a whole day on evening).
    const phaseMoved =
      session.run.state.clock.phase !== expected ||
      currentAbsoluteDay() !== dayAnchorAbsolute;
    if (!reflection && !phaseMoved) {
      await invokeTool(session, 'end_phase');
    }
    if (!reflection) phasesCompleted.push(expected);
    if (reflection) break;
    if (currentAbsoluteDay() !== startAbsoluteDay) {
      if (session.reflectionPhase) {
        phaseQueue.unshift({
          phase: session.run.state.clock.phase,
          reflection: true,
        });
      } else {
        break;
      }
    }
    if (!closed && bankruptcyReason(session.run.state) !== null) {
      return result('bankrupt', null);
    }
  }

  if (session.harnessErrors.length > 0) {
    return result('agent_failure', 'harness_error');
  }
  if (currentAbsoluteDay() !== startAbsoluteDay) {
    return result('completed', null);
  }
  const tail = await invokeTool(session, 'end_day');
  if (tail.code === 'OK' && currentAbsoluteDay() !== startAbsoluteDay) {
    return result('completed', null);
  }
  // A day that never advanced exhausted its rounds without progress; that is
  // a budget outcome, not model passivity. The literal keeps the provider and
  // season taxonomies aligned (see seasonFailureClass).
  return result('round_budget', 'round_budget');
}

const PREVIEW_SECRET_KEYS = new Set([
  'seed',
  'rawSeed',
  'seasonSeed',
  'apiKey',
  'api_key',
  'OPENROUTER_API_KEY',
  'authorization',
]);

/** Removes secret/operator-only keys from bounded tool-arg previews. */
function redactPreviewArgs(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(redactPreviewArgs);
  if (value === null || typeof value !== 'object') return value;
  const next: Record<string, unknown> = {};
  for (const [key, entry] of Object.entries(value)) {
    if (PREVIEW_SECRET_KEYS.has(key)) continue;
    next[key] = redactPreviewArgs(entry);
  }
  return next;
}

/** Structured tool-schema parity report exchanged between session callers. */
export interface ToolSchemaParityReport {
  readonly compared: number;
  readonly matching: number;
  readonly divergent: readonly string[];
  readonly parityHeld: boolean;
  readonly missingTools: readonly string[];
  readonly extraTools: readonly string[];
}

/**
 * Compares provider tool schemas across two adapters (for example two
 * adapters on the same seed): shared tool names must carry identical
 * input schemas, otherwise adapter-specific schema drift is flagged for
 * review. Mirrors comparePromptParity for the schema surface.
 */
export function compareToolSchemaParity(
  first: readonly ProviderTool[],
  second: readonly ProviderTool[],
): ToolSchemaParityReport {
  const fingerprint = (tool: ProviderTool) =>
    canonicalHash({
      name: tool.name,
      description: tool.description,
      inputSchema: tool.inputSchema,
    });
  const firstByName = new Map<string, string>();
  for (const tool of first) {
    firstByName.set(tool.name, fingerprint(tool));
  }
  const secondByName = new Map<string, string>();
  for (const tool of second) {
    secondByName.set(tool.name, fingerprint(tool));
  }
  let matching = 0;
  const divergent: string[] = [];
  for (const [name, expected] of firstByName) {
    const actual = secondByName.get(name);
    if (actual === undefined) continue;
    if (actual === expected) matching += 1;
    else divergent.push(name);
  }
  const missingTools = [...firstByName.keys()].filter(
    (name) => !secondByName.has(name),
  );
  const extraTools = [...secondByName.keys()].filter(
    (name) => !firstByName.has(name),
  );
  const compared = matching + divergent.length;
  return {
    compared,
    matching,
    divergent,
    parityHeld:
      divergent.length === 0 &&
      missingTools.length === 0 &&
      extraTools.length === 0,
    missingTools,
    extraTools,
  };
}

/** Structured prompt parity report exchanged between session callers. */
export interface PromptParityReport {
  readonly compared: number;
  readonly matching: number;
  readonly divergent: readonly string[];
  readonly parityHeld: boolean;
  readonly mismatchedPrompts: readonly string[];
}

/**
 * Compares recorded prompt windows across two transcripts (for example two
 * adapters on the same seed): shared day/phase/round windows must carry
 * identical prompt fingerprints, otherwise adapter-specific content is
 * flagged for review. Cross-day memory blocking itself is enforced by
 * dispatcher scratchpad clearing at day close.
 */
export function comparePromptParity(
  first: readonly TranscriptEntry[],
  second: readonly TranscriptEntry[],
): PromptParityReport {
  const key = (entry: TranscriptEntry) =>
    `${entry.day}:${entry.phase}:${entry.round}`;
  const fingerprints = new Map<string, string>();
  for (const entry of first) {
    fingerprints.set(key(entry), entry.promptFingerprint);
  }
  let matching = 0;
  const divergent: string[] = [];
  for (const entry of second) {
    const expected = fingerprints.get(key(entry));
    if (expected === undefined) continue;
    if (expected === entry.promptFingerprint) matching += 1;
    else divergent.push(key(entry));
  }
  const compared = matching + divergent.length;
  const mismatchedPrompts = second
    .filter((entry) => entry.promptMismatch)
    .map(key);
  return {
    compared,
    matching,
    divergent,
    parityHeld: divergent.length === 0 && mismatchedPrompts.length === 0,
    mismatchedPrompts,
  };
}
