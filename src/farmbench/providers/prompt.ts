/** Prompt construction, tool signatures, and tool-call parsing.
 *
 * Purpose: keep the provider day loop focused on invocation/retry/telemetry
 * while prompt shaping stays testable in one module.
 *
 * Owner: providers/prompt.ts. Sync: session.ts re-exports this public surface.
 */
import { canonicalHash } from '../core/canonical.ts';
import { navSnapshot } from '../engine/facade.ts';
import {
  cachedObservation,
  type Observation,
  type TranscriptObservation,
} from '../engine/observe.ts';
import {
  availableTools,
  type BatchCall,
  type ToolSession,
} from '../runner/dispatcher.ts';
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
import type { TranscriptEntry } from './session.ts';
import type { ProviderTool } from './types.ts';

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

/** Distinguishes the legacy transcript argument from the options object. */
function isTranscriptList(
  value: readonly TranscriptEntry[] | PromptBuildOptions,
): value is readonly TranscriptEntry[] {
  return Array.isArray(value);
}

/** Rough characters-per-token rate used to fit prompts into context. */
export const CHARS_PER_TOKEN = 4;

/** Stable prompt-template identity recorded on every transcript entry. */
export const PROMPT_TEMPLATE_VERSION = 'farmbench-agent-v1';

const PROMPT_TEMPLATE_LINES = [
  'FarmBench agent protocol {version} ({hash}).',
  'Reply with fenced JSON {"calls":[{"name":...,"args":{}}]}.',
  'Night: non-interactive; pre-commit at evening.',
  'Evening-only tools: sell_spot, schedule_maintenance.',
] as const;

/** Compact argument cheat-sheet for the core farming mutations. */
const CORE_TOOL_ARGUMENTS: Readonly<Record<string, readonly string[]>> = {
  plant_field: ['field_id', 'crop', 'seed_units', 'machine_id', 'operator'],
  spray_field: [
    'field_id',
    'product_id',
    'rate_l_ac',
    'machine_id',
    'operator',
  ],
  fertilise_field: [
    'field_id',
    'product_id',
    'rate_lb_ac',
    'machine_id',
    'operator',
  ],
  harvest_field: ['field_id', 'machine_id', 'operator'],
  irrigate_field: ['field_id', 'mm', 'machine_id', 'operator'],
  terminate_crop: ['field_id', 'machine_id', 'operator'],
  start_work_order: ['operation', 'field_id'],
  activate_work_order: ['id'],
  sell_spot: ['crop', 'qty'],
  order_input: ['product', 'qty'],
  manage_livestock: ['action', 'herd_id'],
  assign_task: ['kind', 'worker_id', 'hours', 'instructionText'],
  delegate_work_order: ['work_order_id', 'worker_id'],
  hire_worker: ['role'],
  borrow_operating_line: ['amountCents'],
  get_upcoming_obligations: ['horizonDays'],
};

/** Serialized observation bodies keyed by state identity + view version. */
const OBSERVATION_BODY_CACHE = new WeakMap<object, Map<string, string>>();

// @lat: [[providers#Providers#Session loop]]
/** Canonical hash of the fixed prompt scaffold, excluding dynamic context. */
export const PROMPT_TEMPLATE_HASH = canonicalHash({
  version: PROMPT_TEMPLATE_VERSION,
  lines: PROMPT_TEMPLATE_LINES,
});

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
    cachedObservation(session.run.state, {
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
      ...(session.reflectionPhase === true
        ? [
            'Reflection pending: call `reflect` or `end_day`; farming tools unlock after reflection.',
          ]
        : []),
      ...(clock.phase === 'evening' && session.reflectionPhase !== true
        ? [
            'Night is passive (no tool calls): `manage_water_ops` frost arms, `set_automation` irrigation timers and standing drying/manure rules resolve on the Night tick. Commit them before end_phase.',
          ]
        : []),
      `Available tools: ${availableTools(session)
        .filter((name) => !PLACEHOLDER_TOOL_NAMES.has(name))
        .join(', ')}.`,
      ...(options.includeToolSignatures === true
        ? (() => {
            const core = renderCoreToolSignatures(availableTools(session));
            return core.length === 0 ? [] : [`Core tool args: ${core}`];
          })()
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

/** Renders the core mutation argument cheat-sheet for currently available tools. */
function renderCoreToolSignatures(available: readonly string[]): string {
  const present = new Set(available);
  return Object.entries(CORE_TOOL_ARGUMENTS)
    .filter(([name]) => present.has(name))
    .map(([name, args]) => `${name}(${args.join(',')})`)
    .join('; ');
}

/** Renders compact, budgeted text signatures for native tool schemas. */
export function renderToolSignatures(
  tools: readonly ProviderTool[],
  maxChars = 24_000,
): string {
  const lines: string[] = [];
  let used = 0;
  for (const tool of tools) {
    const properties = asRecordRecord(tool.inputSchema['properties']);
    const required = new Set(
      Array.isArray(tool.inputSchema['required'])
        ? tool.inputSchema['required'].filter(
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
      ? (parsed as { calls: unknown[] }).calls
      : [parsed];
  const calls: BatchCall[] = [];
  for (const entry of callsValue) {
    if (entry === null || typeof entry !== 'object') {
      return { calls: [], parseError: 'tool call entries must be objects' };
    }
    const record = entry as Record<string, unknown>;
    if (typeof record['name'] !== 'string' || record['name'].length === 0) {
      return { calls: [], parseError: 'tool call entries need a name' };
    }
    const args =
      record['args'] === undefined
        ? {}
        : record['args'] !== null && typeof record['args'] === 'object'
          ? record['args']
          : null;
    if (args === null) {
      return { calls: [], parseError: 'tool call args must be an object' };
    }
    calls.push({
      name: record['name'],
      args,
      ...(typeof record['callId'] === 'string'
        ? { callId: record['callId'] }
        : {}),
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
