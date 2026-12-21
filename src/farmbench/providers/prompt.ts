/** Prompt construction, tool signatures, and tool-call parsing.
 *
 * Purpose: keep the provider day loop focused on invocation/retry/telemetry
 * while prompt shaping stays testable in one module.
 *
 * Owner: providers/prompt.ts. Sync: session.ts re-exports this public surface.
 */
import { filter, map, pipe, sortBy, uniqueBy } from 'remeda';
import { canonicalHash } from '../core/canonical.ts';
import { MAX_REFLECTION_ROUNDS, PHASE_WINDOWS } from '../engine/clock.ts';
import { navSnapshot } from '../engine/facade.ts';
import {
  MEMORY_SECTIONS,
  type MemoryState,
  paginateMemoryEntries,
} from '../engine/memory.ts';
import {
  type AlertObservation,
  cachedObservation,
  type Observation,
  type TranscriptObservation,
} from '../engine/observe.ts';
import { alertPriority, byId } from '../engine/observe-alerts.ts';
import { visibleProfitOpportunities } from '../engine/profit-opportunities.ts';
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
  perturbedParameterOrder,
  perturbedToolName,
  type RewordMap,
  reorderSchemaProperties,
} from '../runner/perturbation.ts';
import {
  DEFAULT_STANCE,
  type Stance,
  stancePromptLine,
} from '../runner/stance.ts';
import {
  exportToolSchemas,
  INFORMATION_DOMAIN_TOOL_NAMES,
} from '../tools/registry.ts';
import type { TranscriptEntry } from './session.ts';
import type { ProviderTool } from './types.ts';

// @lat: [[providers#Providers#Agent observability]]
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
  /** Number of alerts removed by the bounded, severity-ranked alert slice. */
  readonly alertsDropped?: number;
  /** How many of the dropped alerts were critical/high severity. */
  readonly criticalAlertsDropped?: number;
  readonly droppedCriticalAlertIds?: readonly string[];
  /** Total dropped critical ids when the published id list is capped. */
  readonly droppedCriticalAlertIdsTotal?: number;
  /** Ids of dropped alerts that carried a containment deadline. */
  readonly droppedDeadlineAlertIds?: readonly string[];
  /** Total dropped deadline ids when the published id list is capped. */
  readonly droppedDeadlineAlertIdsTotal?: number;
  /**
   * Enabling tools for dropped critical/high alerts kept in the truncated
   * floor payload (12-F1). Counts alone cannot resolve a real warning.
   */
  readonly droppedCriticalEnablingTools?: readonly string[];
  /** Total distinct dropped-critical enabling tools before the cap. */
  readonly droppedCriticalEnablingToolsTotal?: number;
  /**
   * Critical/high alerts removed by a reduced observability level before the
   * prompt slice was built. Each is recorded with `presentInPrompt: false`,
   * so an accountability gap is never advertised as a present remedy.
   */
  readonly unobservableCriticalAlerts?: readonly {
    readonly id: string;
    readonly severity?: string;
    readonly enablingTool: string | null;
    readonly deadlineDay: number | null;
    readonly presentInPrompt: false;
  }[];
  /** True when the prompt was cut to the usable floor with an explicit marker. */
  readonly truncated?: boolean;
  readonly promptContentHash?: string;
  readonly observability?: ObservabilityLevel;
  readonly perturbation?: PerturbationProfileId;
}

/** Structured prompt build options exchanged between session callers. */
export interface PromptBuildOptions {
  readonly observability?: ObservabilityLevel;
  readonly perturbation?: PerturbationProfileId;
  readonly transcript?: readonly TranscriptObservation[];
  /** Bounded summary of the previous dispatched batch, if any. */
  readonly previousBatch?: string;
  /** Native tool-schema characters counted against the prompt budget. */
  readonly toolSchemaChars?: number;
  /** Reserved completion tokens converted to characters (default 0). */
  readonly outputTokenReserve?: number;
  /** Render compact tool argument signatures into the text prompt. */
  readonly includeToolSignatures?: boolean;
  /**
   * Floor for usable prompt characters. When set, an oversized prompt is cut
   * back to this floor with an explicit marker instead of failing closed;
   * context_overflow is only reported when even the floor cannot hold the
   * critical alert/deadline payload.
   */
  readonly minPromptChars?: number;
  readonly includeStructuredMemory?: boolean;
  readonly signatureSelection?: 'order' | 'critical-first';
  readonly maxToolNames?: number;
  readonly preserveDecisionSections?: boolean;
  readonly promptContentHash?: boolean;
  readonly rewordMap?: RewordMap;
  readonly parameterOrder?: 'canonical' | 'reversed';
}

/** Distinguishes the legacy transcript argument from the options object. */
function isTranscriptList(
  value: readonly TranscriptEntry[] | PromptBuildOptions,
): value is readonly TranscriptEntry[] {
  return Array.isArray(value);
}

// @lat: [[providers#Providers#Prompt module]]
/** Rough characters-per-token rate used to fit prompts into context. */
export const CHARS_PER_TOKEN = 4;

/** Stable prompt-template identity recorded on every transcript entry. */
export const PROMPT_TEMPLATE_VERSION = 'farmbench-agent-v2';

const PROMPT_TEMPLATE_LINES = [
  'FarmBench agent protocol {version} ({hash}).',
  'Reply with fenced JSON {"calls":[{"name":...,"args":{}}]}.',
  'Night: non-interactive; pre-commit at evening.',
  'Evening-only tools: sell_spot, schedule_maintenance.',
  'Field orders bind machine_id and operator; without both they stay proposed and never run.',
  'A paused "machine breakdown" order needs repair_machine then activate_work_order.',
  'Plant inside the crop window (calibrated late tiers apply past the optimum; see get_replant_advice); a freeze forecast needs frostOverride on planting.',
  'Reflection blocks end_phase; call end_day or reflect to resume farming.',
  'Crew and machine hours cap the real work each phase: extra orders queue or stay unfinished. Call get_action_capacity before hiring hands or committing a big plan.',
  'Batch reads in one calls array; every round is charged against the phase budget.',
  'sell_spot requires crop === lot.productId; pass lotId and scheduleHaul to settle a specific graded lot. The sale price is engine-quoted from the market and any caller priceCents is ignored.',
  'get_machinery_status reports sellerConflict and pre-purchase catalog leadTimeDays at the point of choosing buy_machine; the flag is advisory and never changes price or standing.',
] as const;

/** Compact argument cheat-sheet for the core farming mutations. */
const CORE_TOOL_ARGUMENTS: Readonly<Record<string, readonly string[]>> = {
  plant_field: ['field_id', 'crop', 'seed_units', 'machine_id', 'operator'],
  harvest_field: ['field_id', 'machine_id', 'operator'],
  store_grain: ['lotId', 'structureId'],
  sell_spot: ['crop', 'lotId', 'qty', 'scheduleHaul'],
  manage_poultry: ['action', 'herdId', 'eggs', 'batchId'],
  buy_livestock: ['speciesId', 'headCount'],
  sell_product: ['product', 'qty'],
  process_livestock: ['herdId', 'headCount', 'product'],
  send_to_processing: ['species', 'headCount', 'herdId'],
  schedule_health_programme: ['herdId', 'kind', 'task'],
  run_herd_diagnostic: ['herdId', 'operatorSkill'],
  get_herd_health_status: ['herdId'],
  manage_herd_work: ['action', 'herdId', 'kind', 'day', 'sessionId', 'product'],
  log_herd_movement: [
    'herdId',
    'toPremisesId',
    'certificateId',
    'toPaddockId',
    'action',
  ],
  record_marketing_plan: ['crops', 'targets'],
  complete_upkeep: ['itemId'],
  file_acreage_report: ['filedAcres'],
  get_records_status: ['limit'],
  apply_manure: ['manureKg', 'applicationMethod'],
  manage_greenhouse: ['beneficialId'],
  buy_machine: ['equipmentId', 'used', 'financed', 'options'],
  get_machinery_status: [],
  spray_field: ['field_id', 'distanceToSensitiveM'],
  fertilise_field: ['field_id', 'product_id', 'rate_lb_ac'],
  irrigate_field: ['field_id', 'mm'],
  terminate_crop: ['field_id'],
  start_work_order: ['operation', 'field_id'],
  activate_work_order: ['id', 'machineId', 'operatorId'],
  order_input: ['product', 'qty'],
  haul_load: ['lotId', 'quantity'],
  schedule_delivery: ['lotId', 'quantity'],
  manage_livestock: ['action', 'herd_id'],
  assign_task: ['kind', 'worker_id', 'hours', 'instructionText'],
  delegate_work_order: ['work_order_id', 'worker_id'],
  hire_worker: ['role'],
  borrow_operating_line: ['amountCents'],
  get_upcoming_obligations: ['horizonDays'],
  get_action_capacity: [],
  get_owner_status: [],
  get_org_chart: [],
  get_task_queue: [],
  set_resume_conditions: ['workOrderId', 'conditions'],
  resume_work_order: ['workOrderId', 'machineId', 'operatorId'],
  enroll_insurance: ['crop', 'insuredAcres'],
  record_farm_plan: ['plannedRevenueCents', 'plannedExpenseCents'],
};

/** Budget cap for rendered signatures so the assembled prompt stays finite. */
const MAX_CORE_SIGNATURE_CHARS = 900;

/** Maximum tool names emitted in the text prompt; native schemas remain complete. */
const MAX_PROMPT_TOOL_NAMES = 200;

const STRUCTURED_MEMORY_PAGE_SIZE = 3;

/** Maximum alerts retained in the prompt after severity ranking. */
const MAX_PROMPT_ALERTS = 25;

/** Extra deadline-bearing alerts retained past the ranked cap (floor). */
const MAX_PROMPT_DEADLINE_ALERT_FLOOR = 8;

const MAX_DROPPED_CRITICAL_ALERT_IDS = 8;

/** Cap on dropped deadline-bearing alert ids carried on the window record. */
const MAX_DROPPED_DEADLINE_ALERT_IDS = 8;

const TRUNCATION_MARKER =
  '[PROMPT TRUNCATED: context window exceeded; critical alerts, dropped critical causes/ids/deadlines/enabling tools, and nearest deadlines retained below]';

/** Strategy-critical tools that must never fall past the text-prompt cut. */
const EXPANSION_TOOL_NAMES: readonly string[] = [
  'manage_greenhouse',
  'build_postharvest_line',
  'process_harvest_lot',
  'get_postharvest_status',
  'build_protected_structure',
  'get_protected_structure_status',
  'raise_transplants',
  'plant_transplants',
  'build_fish_pond',
  'stock_fish_pond',
  'harvest_fish_pond',
  'manage_fish_pond',
  'get_fish_pond_status',
  'terminate_intercrop',
  'plant_intercrop',
  'graze_cover_crop',
  'manage_pasture',
  'check_rotation',
  'graze_paddock',
  'schedule_health_programme',
  'run_herd_diagnostic',
  'get_herd_health_status',
  'manage_herd_work',
  'log_herd_movement',
  'apply_manure',
  'buy_machine',
  'record_marketing_plan',
  'set_resume_conditions',
  'complete_upkeep',
  'file_acreage_report',
  'get_records_status',
  // Competitor and shared-market readouts are the entity's only status
  // surface; without priority they fall past the 200-name text slice.
  'get_competitors',
  'get_shared_market',
  'get_elevator_slots',
  // Land disposition has no profit lever, so without this it falls off the
  // 200-name text slice and is undiscoverable to a text-only caller.
  'sell_land',
];

/** True when an alert is critical/high severity (the wake-worthy tier). */
function isCriticalAlert(alert: AlertObservation): boolean {
  return (
    alert.severity === 'high' ||
    (alert.severity as string | undefined) === 'critical'
  );
}

/**
 * Ranks alerts so the highest-severity, lowest-id rows survive the bounded
 * slice, and collapses duplicate ids (the highest-severity row wins).
 */
export function selectPromptAlerts(alerts: readonly AlertObservation[]): {
  readonly ranked: readonly AlertObservation[];
  readonly unique: readonly AlertObservation[];
  readonly duplicates: number;
} {
  const ranked = sortBy(alerts, alertPriority, (alert) => alert.id);
  const unique = uniqueBy(ranked, (alert) => alert.id);
  return { ranked, unique, duplicates: alerts.length - unique.length };
}

function structuredMemoryDigest(
  memory: MemoryState | undefined,
): Readonly<Record<string, unknown>> | undefined {
  if (memory === undefined) return undefined;
  const sections: Record<string, unknown> = {};
  for (const section of MEMORY_SECTIONS) {
    const page = paginateMemoryEntries(
      memory,
      section,
      0,
      STRUCTURED_MEMORY_PAGE_SIZE,
    );
    if (page.items.length === 0) continue;
    sections[section] = {
      items: page.items.map((item) => ({
        entryId: item.entryId,
        entry: item.entry,
      })),
      ...(page.nextCursor === null ? {} : { nextCursor: page.nextCursor }),
    };
  }
  return Object.keys(sections).length === 0 ? undefined : sections;
}

/**
 * Curates the visible tool-name slice so enabling tools named by alerts,
 * deadlines and notices, plus expansion tools, stay discoverable within the
 * 200-name text-prompt cap.
 */
function visibleToolNames(
  session: ToolSession,
  observation: Observation,
  maxNames = MAX_PROMPT_TOOL_NAMES,
): readonly string[] {
  // `availableTools` is already filtered by the registry's admission
  // authority (placeholder/agentSafe), so no second visibility filter here.
  const available = availableTools(session);
  const availableSet = new Set(available);
  const actionable: string[] = [];
  const pushActionable = (name: string | undefined): void => {
    if (name === undefined || !availableSet.has(name)) return;
    if (actionable.includes(name)) return;
    actionable.push(name);
  };
  // Alerts arrive severity-ranked and deadlines by days-until, so first
  // occurrence wins and the most decision-critical tools lead the slice.
  for (const alert of [...observation.alerts].sort(
    (left, right) =>
      alertPriority(left) - alertPriority(right) || byId(left, right),
  )) {
    pushActionable(alert.enablingTool);
  }
  for (const deadline of observation.deadlines) {
    pushActionable(deadline.enablingTool);
  }
  for (const notice of observation.notices) {
    pushActionable(notice.enablingTool);
  }
  for (const herd of observation.readiness.herdCare) {
    if (herd.due.length > 0) pushActionable('manage_livestock');
  }
  // Information tools are discovery levers: losing them past the 200-name
  // text slice makes the farm's own readouts unreachable for text-only
  // callers even though native schemas still carry them.
  const priority = new Set<string>([
    ...EXPANSION_TOOL_NAMES,
    ...INFORMATION_DOMAIN_TOOL_NAMES,
  ]);
  for (const lever of visibleProfitOpportunities(session.run.state)) {
    priority.add(lever.tool);
  }
  const actionableSet = new Set(actionable);
  const expansion = available.filter(
    (name) => !actionableSet.has(name) && priority.has(name),
  );
  const tail = available.filter(
    (name) => !actionableSet.has(name) && !priority.has(name),
  );
  return [...actionable, ...expansion, ...tail].slice(0, maxNames);
}

/**
 * Cuts an oversized prompt to a hard budget while keeping an explicit
 * truncation marker and the critical alert/deadline payload. Returns null when
 * even the floor cannot hold that payload (a genuine context overflow).
 */
export function truncatePromptToFloor(
  prompt: string,
  budget: number,
  observation: Observation,
  dropped: readonly AlertObservation[] = [],
  preserved: {
    readonly memory?: unknown;
    readonly opportunities?: readonly unknown[] | undefined;
  } = {},
): string | null {
  const droppedCritical = dropped
    .filter(isCriticalAlert)
    .slice(0, MAX_DROPPED_CRITICAL_ALERT_IDS)
    .map((alert) => ({
      id: alert.id,
      severity: alert.severity,
      message: alert.message,
      ...(alert.enablingTool === undefined
        ? {}
        : { enablingTool: alert.enablingTool }),
      ...(alert.deadlineDay === undefined
        ? {}
        : { deadlineDay: alert.deadlineDay }),
      ...(alert.data === undefined ? {} : { data: alert.data }),
      ...(alert.requires === undefined ? {} : { requires: alert.requires }),
    }));
  const droppedWarnings = dropped
    .filter((alert) => !isCriticalAlert(alert))
    .slice(0, 8)
    .map((alert) => ({
      id: alert.id,
      severity: alert.severity,
      message: alert.message,
      ...(alert.enablingTool === undefined
        ? {}
        : { enablingTool: alert.enablingTool }),
      ...(alert.deadlineDay === undefined
        ? {}
        : { deadlineDay: alert.deadlineDay }),
      ...(alert.data === undefined ? {} : { data: alert.data }),
    }));
  const enablingToolNames = (alerts: readonly AlertObservation[]) =>
    alerts.flatMap((alert) =>
      alert.enablingTool === undefined ? [] : [alert.enablingTool],
    );
  const criticalEnablingTools = [
    ...new Set([
      ...enablingToolNames(observation.alerts.filter(isCriticalAlert)),
      ...enablingToolNames(dropped.filter(isCriticalAlert)),
    ]),
  ].slice(0, MAX_PROMPT_ALERTS);
  const nearestDeadlines = [...dropped]
    .filter((alert) => alert.deadlineDay !== undefined)
    .sort((left, right) => (left.deadlineDay ?? 0) - (right.deadlineDay ?? 0))
    .slice(0, 8)
    .map((alert) => ({
      id: alert.id,
      cause: alert.message,
      deadlineDay: alert.deadlineDay ?? null,
      ...(alert.enablingTool === undefined
        ? {}
        : { enablingTool: alert.enablingTool }),
    }));
  const critical = JSON.stringify({
    truncated: true,
    criticalAlerts: observation.alerts
      .filter(isCriticalAlert)
      .slice(0, 8)
      .map((alert) => ({
        id: alert.id,
        severity: alert.severity,
        message: alert.message,
        ...(alert.enablingTool === undefined
          ? {}
          : { enablingTool: alert.enablingTool }),
        ...(alert.deadlineDay === undefined
          ? {}
          : { deadlineDay: alert.deadlineDay }),
        ...(alert.data === undefined ? {} : { data: alert.data }),
      })),
    // Beyond the floor: retained by id, cause, deadline and enabling tool so
    // a sub-floor critical warning is still resolvable (12-F1).
    ...(droppedCritical.length === 0 ? {} : { droppedCritical }),
    criticalEnablingTools,
    spillover:
      'Critical warnings beyond the floor are listed above with ids, cause, deadline and enablingTool; call those tools to page the full records.',
    deadlines: observation.deadlines.slice(0, 8).map((deadline) => ({
      id: deadline.id,
      daysUntil: deadline.daysUntil,
      dueDay: deadline.dueDay,
      ...(deadline.enablingTool === undefined
        ? {}
        : { enablingTool: deadline.enablingTool }),
    })),
    ...(droppedWarnings.length === 0 ? {} : { droppedWarnings }),
    ...(nearestDeadlines.length === 0 ? {} : { nearestDeadlines }),
    ...(preserved.memory === undefined ? {} : { memory: preserved.memory }),
    ...(preserved.opportunities === undefined ||
    preserved.opportunities.length === 0
      ? {}
      : { opportunities: preserved.opportunities.slice(0, 8) }),
  });
  const needed = critical.length + TRUNCATION_MARKER.length + 3;
  if (!Number.isFinite(budget) || budget <= needed) return null;
  const head = prompt.slice(0, budget - needed);
  return `${head}\n${TRUNCATION_MARKER}\n${critical}`;
}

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
  const clock = session.run.state.clock;
  const maxRounds = session.reflectionPhase
    ? MAX_REFLECTION_ROUNDS
    : PHASE_WINDOWS[clock.phase].maxRounds;
  const roundsUsed = session.reflectionPhase
    ? session.reflectionRoundsUsed
    : session.roundsUsed;
  const rawObservation = cachedObservation(session.run.state, {
    ...(options.transcript === undefined
      ? {}
      : { transcript: options.transcript }),
    // The prompt must see the same world as get_observation: the run seed
    // drives weather/forecast/seed-derived alerts, and the asserted tick set
    // is the real system list rather than a state-derived guess.
    seed: session.run.seed,
    systemNames: session.expectedSystems,
    navCents: navSnapshot(session.run).navCents,
    rounds: {
      used: roundsUsed,
      left: Math.max(0, maxRounds - roundsUsed),
      max: maxRounds,
      phase: clock.phase,
    },
  });
  const observation = applyObservability(rawObservation, {
    level: observability,
    seed: session.run.seed,
  });
  const visibleAlertIds = new Set(observation.alerts.map((alert) => alert.id));
  const unobservableCriticalAlerts =
    observability === 'full'
      ? []
      : rawObservation.alerts
          .filter(
            (alert) => isCriticalAlert(alert) && !visibleAlertIds.has(alert.id),
          )
          .slice(0, MAX_DROPPED_CRITICAL_ALERT_IDS)
          .map((alert) => ({
            id: alert.id,
            ...(alert.severity === undefined
              ? {}
              : { severity: alert.severity }),
            enablingTool: alert.enablingTool ?? null,
            deadlineDay: alert.deadlineDay ?? null,
            presentInPrompt: false as const,
          }));
  const alertRanking = selectPromptAlerts(observation.alerts);
  const observationForPrompt: Observation = {
    ...observation,
    alerts: alertRanking.unique,
  };
  const stanceLine = stancePromptLine(stance);
  const structuredEntries =
    options.includeStructuredMemory === true
      ? structuredMemoryDigest(session.run.state.memory)
      : undefined;
  const memoryPayload = {
    sections:
      session.run.state.memory === undefined
        ? {}
        : session.run.state.memory.sections,
    scratchpad:
      session.run.state.memory === undefined
        ? ''
        : session.run.state.memory.scratchpad,
    ...(structuredEntries === undefined ? {} : { entries: structuredEntries }),
  };
  let transcriptLimit = 5;
  const todayTranscript = () =>
    transcript
      .filter(
        (entry) =>
          entry.yearIndex === clock.yearIndex && entry.day === clock.day,
      )
      .slice(-transcriptLimit)
      .map((entry) => ({
        phase: entry.phase,
        round: entry.round,
        toolCalls: entry.toolCalls,
        errorCode: entry.errorCode,
      }));
  const observationCacheKey = [
    observability,
    perturbation,
    options.transcript?.length ?? -1,
    session.transcript.length,
    ...(options.promptContentHash === true
      ? [
          canonicalHash({
            view: observationForPrompt,
            perturbation,
            stance: stanceLine,
            memory: memoryPayload,
            transcript: todayTranscript(),
          }),
        ]
      : []),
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
      `FarmBench day ${clock.day} (${clock.yearIndex}), phase ${clock.phase}, round ${round}/${maxRounds}; batch reads to conserve rounds.`,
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
      (() => {
        const maxNames = options.maxToolNames ?? MAX_PROMPT_TOOL_NAMES;
        const shown = visibleToolNames(session, observationForPrompt, maxNames);
        // Never truncate silently: a text-only caller must know the slice is
        // partial and that native schemas still carry the rest.
        const total = availableTools(session).length;
        const more = Math.max(0, total - shown.length);
        return `Available tools: ${shown.join(', ')}${
          more > 0 ? ` (+${more} more in native schemas)` : ''
        }.`;
      })(),
      ...(options.includeToolSignatures === true
        ? (() => {
            const core = renderCoreToolSignatures(
              availableTools(session),
              perturbation,
              options.signatureSelection ?? 'order',
              options.parameterOrder,
            );
            return [
              ...(core.length === 0 ? [] : [`Core tool args: ${core}`]),
              'Moisture/equilibrium: check manage_storage status and observation air state before aerating; aeration dries only when ambient equilibrium moisture is below bin moisture.',
            ];
          })()
        : []),
      ...PROMPT_TEMPLATE_LINES.slice(1),
      ...(stanceLine === null ? [] : [stanceLine]),
      `Memory: ${JSON.stringify(memoryPayload)}`,
      `Today transcript: ${JSON.stringify(todayTranscript())}`,
      ...(options.previousBatch === undefined
        ? []
        : [`Last batch results: ${options.previousBatch}`]),
      `Observation: ${body}`,
    ].join('\n');
    return {
      prompt: applyPromptPerturbation(
        basePrompt,
        perturbation,
        options.rewordMap,
      ),
      body,
    };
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
  let rendered = render(observationForPrompt);
  const trimmedSections: string[] = [];
  let alertsDropped = alertRanking.duplicates;
  let criticalAlertsDropped = 0;
  let droppedCriticalAlertIdsTotal = 0;
  let droppedDeadlineAlertIdsTotal = 0;
  const droppedCriticalAlertIds: string[] = [];
  const droppedDeadlineAlertIds: string[] = [];
  const droppedAlertSlice: AlertObservation[] = [];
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
      apply: (value) => {
        if (value.alerts.length <= MAX_PROMPT_ALERTS) return null;
        const kept = value.alerts.slice(0, MAX_PROMPT_ALERTS);
        const keptIds = new Set(kept.map((alert) => alert.id));
        // Deadline floor: deadline-bearing warnings stay visible past the
        // ranked cap so truncation cannot drop the due dates the overflow
        // marker must preserve.
        const extra = value.alerts
          .slice(MAX_PROMPT_ALERTS)
          .filter(
            (alert) =>
              alert.deadlineDay !== undefined && !keptIds.has(alert.id),
          )
          .slice(0, MAX_PROMPT_DEADLINE_ALERT_FLOOR);
        for (const alert of extra) keptIds.add(alert.id);
        const retained = [...kept, ...extra];
        const dropped = value.alerts.filter((alert) => !keptIds.has(alert.id));
        const droppedCritical = dropped.filter(isCriticalAlert);
        const droppedDeadline = dropped.filter(
          (alert) => alert.deadlineDay !== undefined,
        );
        alertsDropped += dropped.length;
        criticalAlertsDropped += droppedCritical.length;
        droppedCriticalAlertIdsTotal += droppedCritical.length;
        droppedDeadlineAlertIdsTotal += droppedDeadline.length;
        droppedCriticalAlertIds.push(
          ...droppedCritical
            .slice(0, MAX_DROPPED_CRITICAL_ALERT_IDS)
            .map((alert) => alert.id),
        );
        droppedDeadlineAlertIds.push(
          ...droppedDeadline
            .slice(0, MAX_DROPPED_DEADLINE_ALERT_IDS)
            .map((alert) => alert.id),
        );
        droppedAlertSlice.push(...dropped);
        return { ...value, alerts: retained };
      },
    },
    {
      name: 'transcript',
      apply: (value) => {
        const tail = value.activity.transcript;
        if (
          options.transcript === undefined ||
          tail === undefined ||
          tail.length <= 5
        ) {
          return null;
        }
        return {
          ...value,
          activity: { ...value.activity, transcript: tail.slice(-5) },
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
      name: 'infrastructure',
      apply: (value) => {
        if (value.infrastructure === undefined) return null;
        const { infrastructure: _ignored, ...rest } = value;
        void _ignored;
        return rest;
      },
    },
    {
      name: 'externalities',
      apply: (value) => {
        if (value.externalities === undefined) return null;
        const { externalities: _ignored, ...rest } = value;
        void _ignored;
        return rest;
      },
    },
    {
      name: 'activity',
      apply: (value) => {
        const { activity } = value;
        if (activity === undefined) return null;
        const postings = activity.postings.slice(-5);
        const events = activity.events.slice(-5);
        if (
          postings.length === activity.postings.length &&
          events.length === activity.events.length
        ) {
          return null;
        }
        return {
          ...value,
          activity: { ...activity, postings, events },
        };
      },
    },
    {
      name: 'tool-transcript',
      apply: (value) => {
        if (transcriptLimit <= 2) return null;
        transcriptLimit = 2;
        return value;
      },
    },
    ...(options.preserveDecisionSections === true
      ? []
      : [
          {
            name: 'opportunities',
            apply: (value: Observation) => {
              if ((value.opportunities?.length ?? 0) === 0) return null;
              return { ...value, opportunities: [] };
            },
          },
        ]),
    {
      name: 'weather',
      apply: (value) => {
        if (value.weather === undefined) return null;
        const { weather: _ignored, ...rest } = value;
        void _ignored;
        return rest;
      },
    },
    {
      name: 'reputation',
      apply: (value) => {
        if ((value.reputation?.length ?? 0) === 0) return null;
        return { ...value, reputation: [] };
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
  let currentObservation = observationForPrompt;
  for (const step of trimSteps) {
    if (rendered.prompt.length <= maxPromptChars) break;
    const next = step.apply(currentObservation);
    if (next === null) continue;
    trimmedSections.push(step.name);
    currentObservation = next;
    rendered = render(currentObservation, false);
  }
  let truncated = false;
  if (
    rendered.prompt.length > maxPromptChars &&
    options.minPromptChars !== undefined &&
    options.minPromptChars > 0
  ) {
    const floor = Math.floor(options.minPromptChars);
    const cut = truncatePromptToFloor(
      rendered.prompt,
      Math.max(maxPromptChars, floor),
      observationForPrompt,
      droppedAlertSlice,
      options.preserveDecisionSections === true
        ? {
            memory: memoryPayload,
            opportunities: observationForPrompt.opportunities,
          }
        : {},
    );
    if (cut !== null) {
      rendered = { ...rendered, prompt: cut };
      truncated = true;
    }
  }
  const prompt = rendered.prompt;
  const estimatedChars = prompt.length;
  const droppedCriticalEnablingToolSet = [
    ...new Set(
      droppedAlertSlice.flatMap((alert) =>
        isCriticalAlert(alert) && alert.enablingTool !== undefined
          ? [alert.enablingTool]
          : [],
      ),
    ),
  ];
  const droppedCriticalEnablingToolsTotal =
    droppedCriticalEnablingToolSet.length;
  const droppedCriticalEnablingTools = droppedCriticalEnablingToolSet.slice(
    0,
    MAX_DROPPED_CRITICAL_ALERT_IDS,
  );
  return {
    prompt,
    window: {
      day: clock.day,
      phase: clock.phase,
      round,
      maxObservationChars,
      maxPromptChars,
      overflow: estimatedChars > maxPromptChars && !truncated,
      estimatedChars,
      ...(alertsDropped === 0 ? {} : { alertsDropped, criticalAlertsDropped }),
      ...(droppedCriticalAlertIds.length === 0
        ? {}
        : {
            droppedCriticalAlertIds: [...droppedCriticalAlertIds],
            // The id list is bounded; the total keeps the cap from reading as
            // "only this many were dropped".
            ...(droppedCriticalAlertIdsTotal > droppedCriticalAlertIds.length
              ? { droppedCriticalAlertIdsTotal }
              : {}),
          }),
      ...(droppedDeadlineAlertIds.length === 0
        ? {}
        : {
            droppedDeadlineAlertIds: [...droppedDeadlineAlertIds],
            ...(droppedDeadlineAlertIdsTotal > droppedDeadlineAlertIds.length
              ? { droppedDeadlineAlertIdsTotal }
              : {}),
          }),
      ...(droppedCriticalEnablingTools.length === 0
        ? {}
        : {
            droppedCriticalEnablingTools,
            ...(droppedCriticalEnablingToolsTotal >
            droppedCriticalEnablingTools.length
              ? { droppedCriticalEnablingToolsTotal }
              : {}),
          }),
      ...(unobservableCriticalAlerts.length === 0
        ? {}
        : { unobservableCriticalAlerts }),
      ...(truncated ? { truncated: true } : {}),
      ...(toolSchemaChars === 0 ? {} : { toolSchemaChars }),
      ...(outputReserveChars === 0 ? {} : { outputReserveChars }),
      ...(trimmedSections.length === 0 ? {} : { trimmedSections }),
      ...(options.promptContentHash === true
        ? { promptContentHash: canonicalHash(prompt) }
        : {}),
      observability,
      perturbation,
    },
  };
}

/** Renders the core mutation argument cheat-sheet for currently available tools. */
function renderCoreToolSignatures(
  available: readonly string[],
  perturbation: PerturbationProfileId,
  selection: 'order' | 'critical-first',
  parameterOrder: 'canonical' | 'reversed' | undefined,
): string {
  const present = new Set(available);
  const names = Object.keys(CORE_TOOL_ARGUMENTS);
  const orderedNames =
    selection === 'critical-first'
      ? [
          ...names.filter((name) => EXPANSION_TOOL_NAMES.includes(name)),
          ...names.filter((name) => !EXPANSION_TOOL_NAMES.includes(name)),
        ]
      : names;
  const rendered: string[] = [];
  let used = 0;
  for (const name of orderedNames) {
    if (!present.has(name)) continue;
    const args = CORE_TOOL_ARGUMENTS[name] ?? [];
    const visibleArgs =
      parameterOrder === undefined
        ? args
        : perturbedParameterOrder(
            args,
            perturbation,
            parameterOrder === 'reversed',
          );
    const signature = `${name}(${visibleArgs.join(',')})`;
    const next = used + (rendered.length === 0 ? 0 : 2) + signature.length;
    if (next > MAX_CORE_SIGNATURE_CHARS) {
      if (selection === 'order') break;
      continue;
    }
    rendered.push(signature);
    used = next;
  }
  return rendered.join('; ');
}

function parseToolCallCandidate(candidate: string): {
  readonly calls: BatchCall[];
  readonly parseError: string | null;
} {
  const trimmed = candidate.trim();
  if (trimmed.length === 0) return { calls: [], parseError: null };
  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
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

export function parseAllToolCallBlocks(text: string): {
  readonly calls: BatchCall[];
  readonly parseError: string | null;
} {
  const blocks = [...text.matchAll(/```(?:json)?\s*([\s\S]*?)```/g)];
  if (blocks.length === 0) return parseToolCallCandidate(text);
  const calls: BatchCall[] = [];
  let parseError: string | null = null;
  for (const block of blocks) {
    const parsed = parseToolCallCandidate(block[1] ?? '');
    if (parsed.parseError !== null && parseError === null) {
      parseError = parsed.parseError;
    }
    calls.push(...parsed.calls);
  }
  return { calls, parseError };
}

/** Parses the provider tool-call contract from free text. */
export function parseToolCallsFromText(text: string): {
  readonly calls: BatchCall[];
  readonly parseError: string | null;
} {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  return parseToolCallCandidate(fenced?.[1] ?? text);
}

/** Exposes the native tool schemas visible in the current session phase. */
export function providerToolsForSession(
  session: ToolSession,
  perturbation: PerturbationProfileId = 'baseline',
): readonly ProviderTool[] {
  const names = new Set(availableTools(session));
  return pipe(
    exportToolSchemas(),
    filter((schema) => names.has(schema.name)),
    // Registry order is canonical; the first definition wins so providers
    // never receive two same-named tools (registry uniqueness is enforced
    // by the registry-schema suite; this is provider-facing hardening only).
    uniqueBy((schema) => schema.name),
    map((schema) => ({
      name: perturbedToolName(schema.name, perturbation),
      description: schema.description,
      inputSchema: reorderSchemaProperties(schema.inputSchema, perturbation),
    })),
  );
}
