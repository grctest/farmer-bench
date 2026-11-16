/** Runs one recorded provider day: fresh context per phase, explicit failures. */
import { absoluteRunDay } from '../core/calendar.ts';
import { canonicalHash } from '../core/canonical.ts';
import type { HarnessFault } from '../core/errors.ts';
import { PHASE_WINDOWS, type Phase } from '../engine/clock.ts';
import { navSnapshot } from '../engine/facade.ts';
import {
  buildObservation,
  type Observation,
  type TranscriptObservation,
} from '../engine/observe.ts';
import {
  availableTools,
  type BatchCall,
  invokeBatch,
  invokeTool,
  type ToolSession,
} from '../runner/dispatcher.ts';
import type {
  FailureClass,
  ResponseEvidence,
} from '../runner/failure-classification.ts';
import {
  applyObservability,
  type ObservabilityLevel,
} from '../runner/observability.ts';
import {
  applyPromptPerturbation,
  displayAreaFields,
  type PerturbationProfileId,
  perturbedToolName,
  reorderSchemaProperties,
  translatePerturbedCall,
} from '../runner/perturbation.ts';
import {
  DEFAULT_STANCE,
  type Stance,
  stancePromptLine,
} from '../runner/stance.ts';
import {
  exportToolSchemas,
  PLACEHOLDER_TOOL_NAMES,
} from '../tools/registry.ts';
import { withProviderTimeout } from './transport.ts';
import {
  classifyProviderError,
  type ProviderAdapter,
  type ProviderTool,
  type ProviderUsage,
  redactProviderText,
} from './types.ts';

/** Named day outcome variant used across session. */
export type DayOutcome =
  | 'completed'
  | 'provider_failure'
  | 'bankrupt'
  | 'round_budget'
  | 'agent_failure'
  | 'context_overflow'
  | 'interrupted';

/** Call channel that produced a transcript entry's tool calls. */
export type ToolCallChannel = 'native' | 'text' | 'none';

/** Structured prompt window exchanged between session callers. */
export interface PromptWindow {
  readonly day: number;
  readonly phase: string;
  readonly round: number;
  readonly maxObservationChars: number;
  /** Prompt-only budget after schemas and output reserve are accounted for. */
  readonly maxPromptChars: number;
  readonly overflow: boolean;
  readonly estimatedChars: number;
  readonly toolSchemaChars?: number;
  readonly outputReserveChars?: number;
  readonly trimmedSections?: readonly string[];
  readonly observability?: ObservabilityLevel;
  readonly perturbation?: PerturbationProfileId;
}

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
  /** Which channel produced toolCalls: native tool calls, fenced text, or none. */
  readonly channel: ToolCallChannel;
  readonly contextSource?: string;
  readonly contextTokens?: number | null;
  readonly responseChars: number;
  /** Bounded, redacted response text retained for post-run diagnosis. */
  readonly responsePreview?: string;
  readonly finishReason?: string;
  readonly actualModel?: string;
  readonly provider?: string;
  readonly toolCalls: readonly string[];
  /** Canonical argument digests aligned with `toolCalls`. */
  readonly toolCallArgHashes?: readonly string[];
  readonly usage: ProviderUsage;
  readonly latencyMs: number;
  readonly errorCode: string | null;
  readonly promptMismatch?: boolean;
  readonly failureClass?: FailureClass;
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
}

// @lat: [[providers#Providers#Retries, telemetry, and evidence]]
/** Structured provider day result exchanged between session callers. */
export interface ProviderDayResult {
  readonly transcript: readonly TranscriptEntry[];
  readonly phasesCompleted: readonly string[];
  /** Simulated days crossed by this provider day (multi-day sleep can cross many). */
  readonly simulatedDays: number;
  readonly totalUsage: ProviderUsage;
  readonly outcome: DayOutcome;
  readonly failureClass: FailureClass | null;
  readonly contextSource: string;
  readonly contextTokens: number | null;
  readonly contextDegraded?: boolean;
  readonly contextError?: string;
  readonly promptTemplateHash: string;
  readonly noActionResponses: number;
  readonly malformedResponses: number;
  readonly requestCount: number;
  readonly providerRetries: number;
  readonly interrupted: boolean;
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
  /** Reuse a context discovery result across days/attempts. */
  readonly contextWindow?: {
    readonly maxChars: number;
    readonly source: string;
    readonly contextTokens: number | null;
    readonly degraded?: boolean;
    readonly error?: string;
  };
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

/** Structured prompt build options exchanged between session callers. */
export interface PromptBuildOptions {
  readonly observability?: ObservabilityLevel;
  readonly perturbation?: PerturbationProfileId;
  readonly transcript?: readonly TranscriptObservation[];
  /** Native tool-schema characters counted against the prompt budget. */
  readonly toolSchemaChars?: number;
  /** Reserved completion tokens converted to characters (default 0). */
  readonly outputTokenReserve?: number;
  /** Render compact tool argument signatures into the text prompt. */
  readonly includeToolSignatures?: boolean;
}

const DAY_PHASES = ['morning', 'afternoon', 'evening', 'night'] as const;

/** Distinguishes the legacy transcript argument from the options object. */
function isTranscriptList(
  value: readonly TranscriptEntry[] | PromptBuildOptions,
): value is readonly TranscriptEntry[] {
  return Array.isArray(value);
}

/** Reads interruption state without narrowing the mutable signal property. */
function isAborted(signal: AbortSignal | undefined): boolean {
  return signal?.aborted === true;
}

/** Rough characters-per-token rate used to fit prompts into context. */
export const CHARS_PER_TOKEN = 4;

/** Maximum response text retained in a transcript entry/provider turn. */
export const MAX_RESPONSE_PREVIEW_CHARS = 4_096;

/** Redacts secret shapes, then bounds response evidence for durable storage. */
function responsePreview(text: string): string {
  return redactProviderText(text).slice(0, MAX_RESPONSE_PREVIEW_CHARS);
}

/** Stable prompt-template identity recorded on every transcript entry. */
export const PROMPT_TEMPLATE_VERSION = 'farmbench-agent-v1';

const PROMPT_TEMPLATE_LINES = [
  'FarmBench agent protocol {version} ({hash}).',
  'Reply with a JSON fenced block {"calls": [{"name": string, "args": object}]} or {"calls": []}.',
  'Use only the listed tools; older observations remain available through memory and retrieval tools.',
] as const;

/** Serialized observation bodies keyed by state identity + view version. */
const OBSERVATION_BODY_CACHE = new WeakMap<object, Map<string, string>>();

// @lat: [[providers#Providers#Session loop]]
/** Canonical hash of the fixed prompt scaffold, excluding dynamic context. */
export const PROMPT_TEMPLATE_HASH = canonicalHash({
  version: PROMPT_TEMPLATE_VERSION,
  lines: PROMPT_TEMPLATE_LINES,
});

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
    const match = models?.find((candidate) => candidate.id === model);
    if (
      match !== undefined &&
      Number.isFinite(match.contextTokens) &&
      match.contextTokens > 0
    ) {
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

/** Builds fresh daily context for one phase with an explicit window record. */
export function buildDayPrompt(
  session: ToolSession,
  round: number,
  maxObservationChars = 12_000,
  stance: Stance = DEFAULT_STANCE,
  transcriptOrOptions: readonly TranscriptEntry[] | PromptBuildOptions = [],
  maybeOptions: PromptBuildOptions = {},
): { readonly prompt: string; readonly window: PromptWindow } {
  const options: PromptBuildOptions = isTranscriptList(transcriptOrOptions)
    ? maybeOptions
    : transcriptOrOptions;
  const transcript: readonly TranscriptEntry[] = isTranscriptList(
    transcriptOrOptions,
  )
    ? transcriptOrOptions
    : [];
  const observability =
    options.observability ?? session.observability ?? 'full';
  const perturbation = options.perturbation ?? 'baseline';
  const observation = applyObservability(
    buildObservation(session.run.state, {
      ...(options.transcript === undefined
        ? {}
        : { transcript: options.transcript }),
      navCents: navSnapshot(session.run).navCents,
    }),
    {
      level: observability,
      seed: session.run.seed,
    },
  );
  const clock = session.run.state.clock;
  const stanceLine = stancePromptLine(stance);
  const todayTranscript = transcript
    .filter(
      (entry) => entry.yearIndex === clock.yearIndex && entry.day === clock.day,
    )
    .map((entry) => ({
      phase: entry.phase,
      round: entry.round,
      toolCalls: entry.toolCalls,
      errorCode: entry.errorCode,
      promptFingerprint: entry.promptFingerprint,
    }));
  const observationCacheKey = [
    observability,
    perturbation,
    options.transcript?.length ?? -1,
    session.transcript.length,
  ].join(':');
  const render = (
    view: Observation,
    useCache = true,
  ): { readonly prompt: string; readonly body: string } => {
    let cache = useCache
      ? OBSERVATION_BODY_CACHE.get(session.run.state)
      : undefined;
    if (useCache && cache === undefined) {
      cache = new Map();
      OBSERVATION_BODY_CACHE.set(session.run.state, cache);
    }
    const body =
      cache?.get(observationCacheKey) ??
      JSON.stringify(displayAreaFields(view, perturbation));
    cache?.set(observationCacheKey, body);
    const basePrompt = [
      PROMPT_TEMPLATE_LINES[0]
        .replace('{version}', PROMPT_TEMPLATE_VERSION)
        .replace('{hash}', PROMPT_TEMPLATE_HASH),
      `FarmBench day ${clock.day} (${clock.yearIndex}), phase ${clock.phase}, round ${round}.`,
      `Available tools: ${availableTools(session)
        .filter((name) => !PLACEHOLDER_TOOL_NAMES.has(name))
        .join(', ')}.`,
      ...(options.includeToolSignatures === true
        ? [
            `Tool signatures: ${renderToolSignatures(
              providerToolsForSession(session, perturbation),
            )}`,
          ]
        : []),
      PROMPT_TEMPLATE_LINES[1],
      PROMPT_TEMPLATE_LINES[2],
      ...(stanceLine === null ? [] : [stanceLine]),
      `Memory: ${JSON.stringify(session.run.state.memory === undefined ? { sections: {}, scratchpad: '' } : { sections: session.run.state.memory.sections, scratchpad: session.run.state.memory.scratchpad })}`,
      `Today transcript: ${JSON.stringify(todayTranscript)}`,
      `Observation: ${body}`,
    ].join('\n');
    return { prompt: applyPromptPerturbation(basePrompt, perturbation), body };
  };
  const toolSchemaChars = options.toolSchemaChars ?? 0;
  const outputReserveChars = Math.max(
    0,
    Math.round((options.outputTokenReserve ?? 0) * CHARS_PER_TOKEN),
  );
  const maxPromptChars = Math.max(
    0,
    maxObservationChars - toolSchemaChars - outputReserveChars,
  );
  let rendered = render(observation);
  const trimmedSections: string[] = [];
  type TrimStep = {
    readonly name: string;
    readonly apply: (value: Observation) => Observation | null;
  };
  const trimSteps: readonly TrimStep[] = [
    {
      name: 'notices',
      apply: (value) =>
        value.notices.length <= 25
          ? null
          : { ...value, notices: value.notices.slice(-25) },
    },
    {
      name: 'alerts',
      apply: (value) =>
        value.alerts.length <= 25
          ? null
          : { ...value, alerts: value.alerts.slice(-25) },
    },
    {
      name: 'transcript',
      apply: (value) => {
        const tail = value.activity.transcript;
        if (
          options.transcript === undefined ||
          tail === undefined ||
          tail.length <= 10
        ) {
          return null;
        }
        return {
          ...value,
          activity: { ...value.activity, transcript: tail.slice(-10) },
        };
      },
    },
    {
      name: 'postings',
      apply: (value) =>
        value.activity.postings.length <= 25
          ? null
          : {
              ...value,
              activity: {
                ...value.activity,
                postings: value.activity.postings.slice(-25),
              },
            },
    },
    {
      name: 'events',
      apply: (value) =>
        value.activity.events.length <= 25
          ? null
          : {
              ...value,
              activity: {
                ...value.activity,
                events: value.activity.events.slice(-25),
              },
            },
    },
    {
      name: 'yesterday',
      apply: (value) => {
        if (value.yesterday === undefined) return null;
        const { yesterday: _ignored, ...rest } = value;
        void _ignored;
        return rest;
      },
    },
  ];
  let currentObservation = observation;
  for (const step of trimSteps) {
    if (rendered.prompt.length <= maxPromptChars) break;
    const next = step.apply(currentObservation);
    if (next === null) continue;
    trimmedSections.push(step.name);
    currentObservation = next;
    rendered = render(currentObservation, false);
  }
  const prompt = rendered.prompt;
  const estimatedChars = prompt.length;
  return {
    prompt,
    window: {
      day: clock.day,
      phase: clock.phase,
      round,
      maxObservationChars,
      maxPromptChars,
      overflow: estimatedChars > maxPromptChars,
      estimatedChars,
      ...(toolSchemaChars === 0 ? {} : { toolSchemaChars }),
      ...(outputReserveChars === 0 ? {} : { outputReserveChars }),
      ...(trimmedSections.length === 0 ? {} : { trimmedSections }),
      observability,
      perturbation,
    },
  };
}

/** Renders compact, budgeted text signatures for native tool schemas. */
export function renderToolSignatures(
  tools: readonly ProviderTool[],
  maxChars = 24_000,
): string {
  const lines: string[] = [];
  let used = 0;
  for (const tool of tools) {
    const properties = asRecordRecord(tool.inputSchema.properties);
    const required = new Set(
      Array.isArray(tool.inputSchema.required)
        ? tool.inputSchema.required.filter(
            (value): value is string => typeof value === 'string',
          )
        : [],
    );
    const args = Object.entries(properties)
      .map(([name, schema]) => {
        const type =
          schema !== null &&
          typeof schema === 'object' &&
          typeof (schema as { type?: unknown }).type === 'string'
            ? (schema as { type: string }).type
            : 'any';
        return `${name}${required.has(name) ? '!' : ''}:${type}`;
      })
      .join(',');
    const line = `${tool.name}(${args})`;
    if (used + line.length + 2 > maxChars) break;
    lines.push(line);
    used += line.length + 2;
  }
  return lines.join('; ');
}

/** Narrows an unknown schema property map. */
function asRecordRecord(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

/** Parses the provider tool-call contract from free text. */
export function parseToolCallsFromText(text: string): {
  readonly calls: BatchCall[];
  readonly parseError: string | null;
} {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  const candidate = (fenced?.[1] ?? text).trim();
  if (candidate.length === 0) return { calls: [], parseError: null };
  let parsed: unknown;
  try {
    parsed = JSON.parse(candidate);
  } catch {
    return { calls: [], parseError: 'response is not valid JSON' };
  }
  const callsValue =
    parsed !== null &&
    typeof parsed === 'object' &&
    'calls' in parsed &&
    Array.isArray((parsed as { calls?: unknown }).calls)
      ? ((parsed as { calls: unknown[] }).calls as unknown[])
      : [parsed];
  const calls: BatchCall[] = [];
  for (const entry of callsValue) {
    if (entry === null || typeof entry !== 'object') {
      return { calls: [], parseError: 'tool call entries must be objects' };
    }
    const record = entry as Record<string, unknown>;
    if (typeof record.name !== 'string' || record.name.length === 0) {
      return { calls: [], parseError: 'tool call entries need a name' };
    }
    const args =
      record.args === undefined
        ? {}
        : record.args !== null && typeof record.args === 'object'
          ? record.args
          : null;
    if (args === null) {
      return { calls: [], parseError: 'tool call args must be an object' };
    }
    calls.push({
      name: record.name,
      args,
      ...(typeof record.callId === 'string' ? { callId: record.callId } : {}),
    });
  }
  return { calls, parseError: null };
}

/** Exposes the native tool schemas visible in the current session phase. */
export function providerToolsForSession(
  session: ToolSession,
  perturbation: PerturbationProfileId = 'baseline',
): readonly ProviderTool[] {
  const names = new Set(availableTools(session));
  const seen = new Set<string>();
  const tools: ProviderTool[] = [];
  for (const schema of exportToolSchemas()) {
    // Registry order is canonical; the first definition wins so providers
    // never receive two same-named tools (registry uniqueness is enforced
    // by the registry-schema suite; this is provider-facing hardening only).
    if (!names.has(schema.name) || seen.has(schema.name)) continue;
    seen.add(schema.name);
    tools.push({
      name: perturbedToolName(schema.name, perturbation),
      description: schema.description,
      inputSchema: reorderSchemaProperties(schema.inputSchema, perturbation),
    });
  }
  return tools;
}

// @lat: [[navigation#Navigation guide#Persistence and providers]]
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
  const maxChars = discovered.maxChars;
  const transcript: TranscriptEntry[] = [];
  const phasesCompleted: string[] = [];
  let promptTokens = 0;
  let completionTokens = 0;
  let totalTokens = 0;
  let noActionResponses = 0;
  let malformedResponses = 0;
  let requestCount = 0;
  let providerRetries = 0;
  const telemetryErrors: string[] = [];
  const observerErrors: string[] = [];
  const sleepAbortable = async (ms: number): Promise<void> => {
    if (ms <= 0) return;
    await new Promise<void>((resolve) => {
      const timer = setTimeout(() => {
        options.signal?.removeEventListener('abort', onAbort);
        resolve();
      }, ms);
      const onAbort = (): void => {
        clearTimeout(timer);
        resolve();
      };
      options.signal?.addEventListener('abort', onAbort, { once: true });
    });
  };
  const totalUsage = (): ProviderUsage => ({
    promptTokens,
    completionTokens,
    totalTokens,
  });
  const startDay = session.run.state.clock.day;
  const startAbsoluteDay = absoluteRunDay(
    session.run.state.clock.yearIndex,
    session.run.state.clock.day,
  );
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
  const recordTurn = (
    entry: TranscriptEntry,
    preview?: readonly { readonly name: string; readonly args?: unknown }[],
  ): void => {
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
          model: options.model,
          ...(options.maxTokens === undefined
            ? {}
            : { maxTokens: options.maxTokens }),
          ...(options.temperature === undefined
            ? {}
            : { temperature: options.temperature }),
          ...(options.timeoutMs === undefined
            ? {}
            : { timeoutMs: options.timeoutMs }),
          toolMode: options.tools === undefined ? 'session' : 'explicit',
          contextSource: discovered.source,
          contextTokens: discovered.contextTokens,
        },
      };
      pendingTurns.push(turn);
      if (pendingTurns.length >= 32) flushTurns();
    } catch (error) {
      telemetryErrors.push(
        error instanceof Error ? error.message : String(error),
      );
      // Evidence persistence is best-effort; never change provider outcome.
    }
  };
  const notify = (event: ProviderAttemptEvent): void => {
    try {
      options.observer?.(event);
    } catch (error) {
      observerErrors.push(
        error instanceof Error ? error.message : String(error),
      );
      // Observers are telemetry; they must not change a provider outcome.
    }
  };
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
      contextSource: discovered.source,
      contextTokens: discovered.contextTokens,
      ...(discovered.degraded ? { contextDegraded: true } : {}),
      ...(discovered.error === undefined
        ? {}
        : { contextError: discovered.error }),
      promptTemplateHash: PROMPT_TEMPLATE_HASH,
      noActionResponses,
      malformedResponses,
      requestCount,
      providerRetries,
      interrupted: isAborted(options.signal),
      ...dayEvidenceFields(session, telemetryErrors, observerErrors),
    };
  };

  for (const expected of DAY_PHASES) {
    if (session.run.state.clock.day !== startDay) break;
    if (session.run.state.clock.phase !== expected) break;
    if (availableTools(session).length === 0) {
      return result('bankrupt', null);
    }
    const tools =
      options.tools ??
      providerToolsForSession(session, options.perturbation ?? 'baseline');
    const includeToolSchemaChars =
      discovered.source !== 'default' &&
      discovered.source !== 'fallback:list-error';
    const toolSchemaChars = includeToolSchemaChars
      ? JSON.stringify(tools).length
      : 0;
    let closed = false;
    for (let round = 0; round < maxRoundsFor(expected); round += 1) {
      if (isAborted(options.signal)) {
        return result('interrupted', 'interrupted');
      }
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
          ...(options.maxTokens === undefined
            ? {}
            : { outputTokenReserve: options.maxTokens }),
        },
      );
      const fingerprint = canonicalHash({ prompt });
      // Identity includes the session token, seed, and model: concurrent
      // attempts (same day/phase/round) never collide in a shared telemetry store.
      const requestId = `${session.telemetryId}:${session.run.seed}:${options.model}:${session.run.state.clock.yearIndex}-${session.run.state.clock.day}-${expected}-${round}`;
      if (window.overflow) {
        notify({
          requestId,
          day: session.run.state.clock.day,
          yearIndex: session.run.state.clock.yearIndex,
          tick: session.run.state.clock.ticks,
          phase: expected,
          round,
          status: 'started',
        });
        transcript.push({
          day: session.run.state.clock.day,
          yearIndex: session.run.state.clock.yearIndex,
          tick: session.run.state.clock.ticks,
          phase: expected,
          round,
          promptFingerprint: fingerprint,
          promptTemplateHash: PROMPT_TEMPLATE_HASH,
          promptChars: prompt.length,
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
          phase: expected,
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
      let nativeToolCalls: readonly { name: string; args: unknown }[] = [];
      let finishReason = '';
      let actualModel = '';
      const maxProviderRetries = Math.max(
        0,
        Math.floor(options.maxProviderRetries ?? 0),
      );
      const retryDelayMs = Math.max(0, options.providerRetryDelayMs ?? 0);
      const telemetryNow = options.telemetry?.now ?? (() => new Date());
      let currentAttemptController: AbortController | undefined;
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
            phase: expected,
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
            const response = await withProviderTimeout(
              adapter.invoke({
                model: options.model,
                prompt,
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
            if (options.telemetry !== undefined) {
              try {
                options.telemetry.store.finishInferenceRequest(
                  options.telemetry.runId,
                  attemptRequestId,
                  telemetryNow().toISOString(),
                  'completed',
                );
              } catch (error) {
                telemetryErrors.push(
                  error instanceof Error ? error.message : String(error),
                );
                // Best-effort evidence write; never reclassify a success.
              }
            }
            break;
          } catch (error) {
            const classified = classifyProviderError(adapter.name, error);
            if (options.telemetry !== undefined) {
              try {
                options.telemetry.store.finishInferenceRequest(
                  options.telemetry.runId,
                  attemptRequestId,
                  telemetryNow().toISOString(),
                  'failed',
                );
              } catch (error) {
                telemetryErrors.push(
                  error instanceof Error ? error.message : String(error),
                );
                // Best-effort evidence write; preserve the provider failure.
              }
            }
            const failedClass: FailureClass = isAborted(options.signal)
              ? 'interrupted'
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
              return result('provider_failure', 'provider_failure');
            }
            const backoffMs = Math.round(retryDelayMs * 2 ** providerAttempt);
            await sleepAbortable(
              Math.max(backoffMs, classified.retryAfterMs ?? 0),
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
      const toolCallArgHashes = canonicalCalls.map((call) =>
        canonicalHash({ name: call.name, args: call.args ?? {} }),
      );
      const responseEvidence: ResponseEvidence = {
        channel,
        empty: rawCalls.length === 0 && text.trim().length === 0,
        malformed: parsed.parseError !== null,
        promptMismatch,
        toolCallCount: rawCalls.length,
      };
      let results: Awaited<ReturnType<typeof invokeBatch>> = [];
      if (canonicalCalls.length > 0) {
        try {
          results = await invokeBatch(session, canonicalCalls);
          toolNames = canonicalCalls.map((call) => call.name);
        } catch (error) {
          const batchErrorCode =
            error instanceof Error ? error.message : 'INVALID_BATCH';
          notify({
            requestId,
            day: session.run.state.clock.day,
            yearIndex: session.run.state.clock.yearIndex,
            tick: session.run.state.clock.ticks,
            phase: session.run.state.clock.phase,
            round,
            status: 'failed',
            errorCode: batchErrorCode,
            failureClass: 'agent_failure',
          });
          transcript.push({
            day: session.run.state.clock.day,
            yearIndex: session.run.state.clock.yearIndex,
            tick: session.run.state.clock.ticks,
            phase: expected,
            round,
            promptFingerprint: fingerprint,
            promptTemplateHash: PROMPT_TEMPLATE_HASH,
            promptChars: prompt.length,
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
            toolCallArgHashes,
            usage,
            latencyMs,
            errorCode: batchErrorCode,
            promptMismatch,
            requestId,
            responseEvidence,
          });
          recordTurn(transcript[transcript.length - 1] as TranscriptEntry);
          return result('agent_failure', 'agent_failure');
        }
      }
      // Completed is emitted only after the batch succeeds: a batch throw
      // ends in failed above, never in a premature completed.
      notify({
        requestId,
        day: session.run.state.clock.day,
        yearIndex: session.run.state.clock.yearIndex,
        tick: session.run.state.clock.ticks,
        phase: expected,
        round,
        status: 'completed',
        ...(errorCode === null ? {} : { errorCode }),
      });
      transcript.push({
        day: session.run.state.clock.day,
        yearIndex: session.run.state.clock.yearIndex,
        tick: session.run.state.clock.ticks,
        phase: expected,
        round,
        promptFingerprint: fingerprint,
        promptTemplateHash: PROMPT_TEMPLATE_HASH,
        promptChars: prompt.length,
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
        toolCallArgHashes,
        usage,
        latencyMs,
        errorCode,
        promptMismatch,
        requestId,
        responseEvidence,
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
        session.run.state.clock.day !== startDay
      ) {
        closed = true;
        break;
      }
    }
    // Advance only when the round loop left the clock unmoved. A model
    // end_phase or a dispatcher budget closure already advanced exactly once;
    // a backstop here would skip the next phase (or a whole day on evening).
    const phaseMoved =
      session.run.state.clock.phase !== expected ||
      session.run.state.clock.day !== startDay;
    if (!phaseMoved) {
      await invokeTool(session, 'end_phase');
    }
    phasesCompleted.push(expected);
    if (session.run.state.clock.day !== startDay) {
      break;
    }
    if (!closed && availableTools(session).length === 0) {
      return result('bankrupt', null);
    }
  }

  if (session.harnessErrors.length > 0) {
    return result('agent_failure', 'harness_error');
  }
  if (session.run.state.clock.day !== startDay) {
    return result('completed', null);
  }
  const tail = await invokeTool(session, 'end_day');
  if (tail.code === 'OK' && session.run.state.clock.day !== startDay) {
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
  return {
    compared,
    matching,
    divergent,
    parityHeld: divergent.length === 0,
    mismatchedPrompts: second.filter((entry) => entry.promptMismatch).map(key),
  };
}
