/** Transcript and read-projection helpers shared by dispatcher paths. */

import { canonicalHash, sha256HexUtf8 } from '../core/canonical.ts';
import { PHASES } from '../engine/clock.ts';
import {
  withdrawalDaysRemaining,
  withdrawalTicksRemaining,
} from '../engine/livestock-health.ts';
import {
  carryObservationAllNotices,
  type Observation,
  type ObservationDelta,
  observationDelta,
  type TranscriptDeltaObservation,
  type TranscriptObservation,
} from '../engine/observe.ts';
import type { FarmState } from '../engine/state/types.ts';
import { findTool } from '../tools/registry.ts';
import { isReadOnlyTool } from '../tools/registry-types.ts';
import type { ToolSession } from './dispatcher.ts';
import {
  DAYS_PER_CROP_YEAR,
  MAX_CRITICAL_RESULT_PREVIEW_CHARS,
  MAX_TOOL_RESULT_BYTES,
  MAX_TOOL_RESULT_PREVIEW_CHARS,
  MAX_TRANSCRIPT_ENTRIES,
} from './limits.ts';
import {
  applyAgentObservability,
  applyObservability,
  observabilityKnobsFor,
} from './observability.ts';

/** Structured before/after reading for one state scalar the call touched. */
interface DeltaProbe {
  readonly key: string;
  readonly label: string;
  readonly unit?: string;
  readonly read: (state: FarmState) => number | undefined;
}

const round2 = (value: number): number => Math.round(value * 100) / 100;

function average(values: readonly number[]): number | undefined {
  if (values.length === 0) return undefined;
  const total = values.reduce((sum, value) => sum + value, 0);
  return round2(total / values.length);
}

const DELTA_PROBES: readonly DeltaProbe[] = [
  {
    key: 'cash',
    label: 'Cash',
    unit: 'USD',
    read: (state) => state.finance.cashCents,
  },
  {
    key: 'debt',
    label: 'Debt',
    unit: 'USD',
    read: (state) => state.finance.debtCents,
  },
  {
    key: 'operatingLine',
    label: 'Operating line',
    unit: 'USD',
    read: (state) => state.finance.operatingLineCents,
  },
  {
    key: 'herdHead',
    label: 'Herd head',
    unit: 'head',
    read: (state) =>
      state.livestock.reduce((total, herd) => total + herd.head, 0),
  },
  {
    key: 'inventoryLots',
    label: 'Inventory lots',
    unit: 'lots',
    read: (state) => state.inventory.length,
  },
  {
    key: 'workOrders',
    label: 'Work orders',
    unit: 'orders',
    read: (state) => state.workOrders.length,
  },
  {
    key: 'colonies',
    label: 'Colonies',
    unit: 'colonies',
    read: (state) => state.apiary.length,
  },
  {
    key: 'fields',
    label: 'Fields',
    unit: 'fields',
    read: (state) => state.fields.length,
  },
  {
    key: 'parcels',
    label: 'Land parcels',
    unit: 'parcels',
    read: (state) => state.land.parcels.length,
  },
  {
    key: 'soilNitrogen',
    label: 'Soil nitrogen',
    unit: 'kg/ha',
    read: (state) =>
      round2(
        state.fields.reduce(
          (total, field) => total + field.soil.nitrogenKgHa,
          0,
        ),
      ),
  },
  {
    key: 'soilWater',
    label: 'Soil water',
    unit: 'mm',
    read: (state) =>
      round2(
        state.fields.reduce((total, field) => total + field.soil.waterMm, 0),
      ),
  },
  {
    key: 'soilOrganicMatter',
    label: 'Soil organic matter',
    unit: '%',
    read: (state) =>
      average(state.fields.map((field) => field.soil.organicMatterPct)),
  },
  {
    key: 'soilPh',
    label: 'Soil pH',
    read: (state) => average(state.fields.map((field) => field.soil.ph)),
  },
  {
    key: 'gdd',
    label: 'Growing degree days',
    unit: 'GDD',
    read: (state) =>
      round2(
        state.fields.reduce((total, field) => total + field.gddAccrued, 0),
      ),
  },
  {
    key: 'machineCondition',
    label: 'Machine condition',
    unit: '%',
    read: (state) =>
      average(
        (state.machinery?.machines ?? []).map((machine) => machine.condition),
      ),
  },
  {
    key: 'contracts',
    label: 'Open contracts',
    unit: 'contracts',
    read: (state) => state.market?.contracts?.length,
  },
  {
    key: 'withdrawalDays',
    label: 'Withdrawal days left',
    unit: 'days',
    read: (state) => {
      const tick = state.clock?.ticks;
      if (typeof tick !== 'number') return undefined;
      let longest = 0;
      for (const herd of state.livestock) {
        for (const record of herd.treatments ?? []) {
          longest = Math.max(longest, withdrawalTicksRemaining(record, tick));
        }
      }
      return withdrawalDaysRemaining(longest);
    },
  },
  {
    key: 'plantBackDays',
    label: 'Plant-back days left',
    unit: 'days',
    read: (state) => {
      const clock = state.clock;
      if (
        clock === undefined ||
        typeof clock.yearIndex !== 'number' ||
        typeof clock.day !== 'number'
      ) {
        return undefined;
      }
      let longest: number | undefined;
      for (const field of state.fields) {
        if (
          field.plantBackUntilDay === undefined ||
          field.plantBackUntilYear === undefined
        ) {
          continue;
        }
        const left =
          (field.plantBackUntilYear - clock.yearIndex) * 365 +
          field.plantBackUntilDay -
          clock.day;
        if (left <= 0) continue;
        longest = longest === undefined ? left : Math.max(longest, left);
      }
      return longest ?? 0;
    },
  },
  {
    key: 'counterpartyStanding',
    label: 'Counterparty standing',
    read: (state) => {
      const records = Object.values(state.reputation?.counterparties ?? {});
      if (records.length === 0) return undefined;
      return round2(
        records.reduce((total, entry) => total + entry.score, 0) /
          records.length,
      );
    },
  },
  {
    key: 'milkFat',
    label: 'Milk fat',
    unit: '%',
    read: (state) =>
      average(
        state.livestock.flatMap((herd) =>
          herd.milkFatPct === undefined ? [] : [herd.milkFatPct],
        ),
      ),
  },
  {
    key: 'milkProtein',
    label: 'Milk protein',
    unit: '%',
    read: (state) =>
      average(
        state.livestock.flatMap((herd) =>
          herd.milkProteinPct === undefined ? [] : [herd.milkProteinPct],
        ),
      ),
  },
  {
    key: 'mastitis',
    label: 'Mastitis cases',
    unit: 'cases',
    read: (state) =>
      state.livestock.reduce((total, herd) => total + (herd.mastitis ?? 0), 0),
  },
  {
    key: 'antibioticPositive',
    label: 'Antibiotic-positive herds',
    unit: 'herds',
    read: (state) =>
      state.livestock.filter((herd) => herd.antibioticScreenPositive === true)
        .length,
  },
  {
    key: 'pickupMisses',
    label: 'Processor pickup misses',
    unit: 'misses',
    read: (state) =>
      state.livestock.reduce(
        (total, herd) => total + (herd.pickupMisses ?? 0),
        0,
      ),
  },
  {
    key: 'forecastBand',
    label: 'Forecast band width',
    read: (state) =>
      average(
        (state.forecasts ?? []).flatMap((record) =>
          record.p10 !== undefined && record.p90 !== undefined
            ? [record.p90 - record.p10]
            : [],
        ),
      ),
  },
];

/**
 * Computes the bounded state-delta payload for one transcript entry: the
 * readings that actually moved between the before and after state, never
 * zero-filled for values a state does not carry.
 */
export function transcriptDeltas(
  before: FarmState,
  after: FarmState,
): readonly TranscriptDeltaObservation[] {
  if (before === after) return [];
  const deltas: TranscriptDeltaObservation[] = [];
  for (const probe of DELTA_PROBES) {
    const previous = probe.read(before);
    const next = probe.read(after);
    if (previous === undefined || next === undefined) continue;
    if (previous === next) continue;
    deltas.push({
      key: probe.key,
      label: probe.label,
      before: previous,
      after: next,
      delta: round2(next - previous),
      ...(probe.unit === undefined ? {} : { unit: probe.unit }),
    });
  }
  return deltas;
}

/** Current day transcript. */
export function currentDayTranscript(
  session: ToolSession,
): TranscriptObservation[] {
  const clock = session.run.state.clock;
  // Transcript is chronological and time only moves forward, so the current
  // day is a suffix: start at the first tick of today and take the tail.
  const dayStartTick =
    clock.yearIndex * DAYS_PER_CROP_YEAR * PHASES.length +
    (clock.day - 1) * PHASES.length;
  const entries = session.transcript;
  let start = entries.length;
  while (start > 0) {
    const entry = entries[start - 1];
    if (entry === undefined || entry.tick < dayStartTick) break;
    start -= 1;
  }
  return entries.slice(start);
}

/** Last projected observation per session, used as the delta baseline. */
const LAST_PROJECTED_OBSERVATION = new WeakMap<ToolSession, Observation>();

/** Resolves the optional get_observation `mode` argument. */
export function observationModeFromArgs(args: unknown): 'full' | 'delta' {
  return args !== null &&
    typeof args === 'object' &&
    (args as { mode?: unknown }).mode === 'delta'
    ? 'delta'
    : 'full';
}

/** Carries per-call telemetry from the projected full view into a delta. */
function observationTelemetry(
  view: Observation,
): Pick<
  ObservationDelta,
  | 'rounds'
  | 'phaseLocks'
  | 'stateHash'
  | 'stateHashFamily'
  | 'rawStateHash'
  | 'navBasis'
> {
  const source = view as Observation & {
    readonly rounds?: ObservationDelta['rounds'];
    readonly phaseLocks?: ObservationDelta['phaseLocks'];
    readonly stateHash?: string;
    readonly stateHashFamily?: 'canonical';
    readonly rawStateHash?: string;
    readonly navBasis?: 'holding' | 'forced';
  };
  return {
    ...(source.rounds === undefined ? {} : { rounds: source.rounds }),
    ...(source.phaseLocks === undefined
      ? {}
      : { phaseLocks: source.phaseLocks }),
    ...(source.stateHash === undefined ? {} : { stateHash: source.stateHash }),
    ...(source.stateHashFamily === undefined
      ? {}
      : { stateHashFamily: source.stateHashFamily }),
    ...(source.rawStateHash === undefined
      ? {}
      : { rawStateHash: source.rawStateHash }),
    ...(source.navBasis === undefined ? {} : { navBasis: source.navBasis }),
  };
}

// @lat: [[runner-internals#Runner internals#Turn transcripts]]
/**
 * Observation with session context. `mode:'delta'` returns only changes since
 * the last projected get_observation for this session; the default keeps the
 * full-view contract unchanged.
 */
export function observationWithSessionContext(
  session: ToolSession,
  name: string,
  data: unknown,
  mode: 'full' | 'delta' = 'full',
): unknown {
  const tool = findTool(name);
  if (tool === undefined || !isReadOnlyTool(tool)) return data;
  const knobs = observabilityKnobsFor(
    session.run.state.runConfig,
    session.observability,
  );
  if (name !== 'get_observation') {
    return applyAgentObservability(data, {
      level: session.observability,
      seed: session.run.seed,
      currentDay: session.run.state.clock.day,
      currentYearIndex: session.run.state.clock.yearIndex,
      ...(knobs === undefined ? {} : { knobs }),
      ...(tool.domain === 'memory'
        ? { protectedKeys: ['entries', 'sections', 'scratchpad'] as const }
        : {}),
    });
  }
  const observation = data as Observation;
  const transcript = currentDayTranscript(session);
  const withTranscript: Observation = {
    ...observation,
    activity: {
      ...observation.activity,
      ...(transcript.length === 0 ? {} : { transcript }),
    },
  };
  const projected = applyObservability(withTranscript, {
    level: session.observability,
    seed: session.run.seed,
    metadata: false,
    ...(knobs === undefined ? {} : { knobs }),
  });
  const previous = LAST_PROJECTED_OBSERVATION.get(session) ?? null;
  LAST_PROJECTED_OBSERVATION.set(session, projected);
  carryObservationAllNotices(observation, projected);
  if (mode !== 'delta') return projected;
  const delta = observationDelta(previous, projected);
  if ('tick' in delta) return delta;
  return { ...delta, ...observationTelemetry(projected) };
}

/** Record transcript entry. */
export function recordTranscriptEntry(
  session: ToolSession,
  entry: TranscriptObservation,
): void {
  session.transcript.push(entry);
  if (
    session.persistence === undefined &&
    session.transcript.length > MAX_TRANSCRIPT_ENTRIES
  ) {
    session.transcript.splice(
      0,
      session.transcript.length - MAX_TRANSCRIPT_ENTRIES,
    );
  }
}

type EstimateFrame = { readonly node: unknown } | { readonly leave: object };

/**
 * Conservative JSON byte estimator: values are over-counted slightly (keys,
 * quotes, structural punctuation), so an estimate under the limit guarantees
 * the serialized form is under it too. A value on the active recursion path
 * (a true cycle) or a BigInt returns `limit + 1` because `JSON.stringify`
 * would fail; a repeated *reference* that is not a cycle (a DAG) serializes
 * once per occurrence and is counted each time. Values that expose `toJSON`
 * are measured through `JSON.stringify` because their serialized form is not
 * their enumerable shape.
 */
export function estimateJsonBytes(
  value: unknown,
  limit = MAX_TOOL_RESULT_BYTES,
): number {
  let bytes = 0;
  const active = new Set<object>();
  const stack: EstimateFrame[] = [{ node: value }];
  while (stack.length > 0) {
    const frame = stack.pop();
    if (frame === undefined) break;
    if ('leave' in frame) {
      active.delete(frame.leave);
      continue;
    }
    const current = frame.node;
    if (current === null) {
      bytes += 4;
    } else if (typeof current === 'string') {
      bytes += Buffer.byteLength(JSON.stringify(current), 'utf8');
    } else if (typeof current === 'number') {
      bytes += 24;
    } else if (typeof current === 'boolean') {
      bytes += 5;
    } else if (typeof current === 'bigint') {
      return limit + 1;
    } else if (current !== undefined && typeof current === 'object') {
      if (active.has(current)) return limit + 1;
      if (typeof (current as { toJSON?: unknown }).toJSON === 'function') {
        let serialized: string;
        try {
          serialized = JSON.stringify(current) ?? 'null';
        } catch {
          return limit + 1;
        }
        bytes += Buffer.byteLength(serialized, 'utf8');
        if (bytes > limit) return bytes;
        continue;
      }
      active.add(current);
      stack.push({ leave: current });
      bytes += 2;
      if (Array.isArray(current)) {
        bytes += Math.max(0, current.length - 1);
        for (const item of current) stack.push({ node: item });
      } else {
        const entries = Object.entries(current);
        bytes += Math.max(0, entries.length - 1);
        for (const [key, entry] of entries) {
          bytes += Buffer.byteLength(JSON.stringify(key), 'utf8') + 1;
          stack.push({ node: entry });
        }
      }
    } else {
      // undefined/function/symbol are omitted or become null; over-count.
      bytes += 4;
    }
    if (bytes > limit) return bytes;
  }
  return bytes;
}

function changedRecords(value: unknown): readonly unknown[] {
  if (Array.isArray(value)) return value;
  if (value === null || typeof value !== 'object') return [];
  const record = value as Record<string, unknown>;
  const added = Array.isArray(record['added']) ? record['added'] : [];
  const changed = Array.isArray(record['changed']) ? record['changed'] : [];
  return [...added, ...changed];
}

function criticalRecordIds(records: readonly unknown[]): readonly string[] {
  return records
    .map((record) =>
      record !== null && typeof record === 'object'
        ? (record as { id?: unknown }).id
        : undefined,
    )
    .filter((id): id is string => typeof id === 'string')
    .slice(0, 8);
}

/** Most critical records kept in the bounded critical slice. */
const MAX_CRITICAL_RECORDS = 8;

/** Days ahead a work order counts as due when a read is bounded. */
const WORK_ORDER_DUE_HORIZON_DAYS = 3;

/** True when a work order is blocked or due soon, so the agent must see it. */
function isDueWorkOrder(
  order: unknown,
  day: number | undefined,
  yearIndex: number | undefined,
): boolean {
  if (order === null || typeof order !== 'object') return false;
  const record = order as Record<string, unknown>;
  const status = record['status'];
  if (typeof status === 'string' && status.startsWith('paused')) return true;
  if (record['stale'] === true) return true;
  const dueDay = record['dueDay'];
  if (typeof dueDay !== 'number' || typeof day !== 'number') return false;
  const dueYear = record['dueYearIndex'];
  if (
    typeof dueYear === 'number' &&
    typeof yearIndex === 'number' &&
    dueYear !== yearIndex
  ) {
    return false;
  }
  return dueDay - day <= WORK_ORDER_DUE_HORIZON_DAYS;
}

/** Picks `records` up to the slice cap and flags the ones that were dropped. */
function sliceCriticalRecords(
  targets: Record<string, unknown>,
  key: string,
  records: readonly unknown[],
  droppedIdsKey: string,
): void {
  if (records.length === 0) return;
  targets[key] = records.slice(0, MAX_CRITICAL_RECORDS);
  if (records.length > MAX_CRITICAL_RECORDS) {
    targets[`${key}Dropped`] = records.length - MAX_CRITICAL_RECORDS;
    targets[droppedIdsKey] = criticalRecordIds(
      records.slice(MAX_CRITICAL_RECORDS),
    );
  }
}

/**
 * Extracts the decision-critical slice of an oversized read result so a
 * bounded preview never silently drops deadlines or wake-worthy alerts.
 */
function decisionCriticalPreview(
  data: unknown,
): Record<string, unknown> | undefined {
  if (data === null || typeof data !== 'object' || Array.isArray(data)) {
    return undefined;
  }
  const record = data as Record<string, unknown>;
  const changesValue = record['changes'];
  const changes =
    changesValue !== null &&
    typeof changesValue === 'object' &&
    !Array.isArray(changesValue)
      ? (changesValue as Record<string, unknown>)
      : {};
  const alerts = [
    ...changedRecords(record['alerts']),
    ...changedRecords(changes['alerts']),
  ];
  const deadlines = [
    ...changedRecords(record['deadlines']),
    ...changedRecords(changes['deadlines']),
  ];
  const critical: Record<string, unknown> = {};
  const wakeWorthy = alerts.filter(
    (alert) =>
      alert !== null &&
      typeof alert === 'object' &&
      ((alert as { severity?: unknown }).severity === 'high' ||
        (alert as { severity?: unknown }).severity === 'critical'),
  );
  sliceCriticalRecords(critical, 'alerts', wakeWorthy, 'droppedAlertIds');
  if (alerts.length > 0 && wakeWorthy.length !== alerts.length) {
    // Counts the alerts that never entered the slice at all (low/medium), so a
    // bounded read reports the loss instead of hiding it.
    critical['alertsOmitted'] = alerts.length - wakeWorthy.length;
    critical['alertsTotal'] = alerts.length;
  }
  sliceCriticalRecords(critical, 'deadlines', deadlines, 'droppedDeadlineIds');
  if (record['cashFlow'] !== undefined) {
    critical['cashFlow'] = record['cashFlow'];
  }
  const herdCareSource =
    record['herdCare'] ??
    (record['readiness'] !== null && typeof record['readiness'] === 'object'
      ? (record['readiness'] as { herdCare?: unknown }).herdCare
      : undefined);
  if (Array.isArray(herdCareSource)) {
    const due = herdCareSource.filter(
      (herd) =>
        herd !== null &&
        typeof herd === 'object' &&
        Array.isArray((herd as { due?: unknown }).due) &&
        (herd as { due: unknown[] }).due.length > 0,
    );
    if (due.length > 0) critical['herdCare'] = due.slice(0, 8);
  }
  const workOrders = [
    ...changedRecords(record['workOrders']),
    ...changedRecords(changes['workOrders']),
  ];
  if (workOrders.length > 0) {
    const day = typeof record['day'] === 'number' ? record['day'] : undefined;
    const yearIndex =
      typeof record['yearIndex'] === 'number' ? record['yearIndex'] : undefined;
    const due = workOrders.filter((order) =>
      isDueWorkOrder(order, day, yearIndex),
    );
    sliceCriticalRecords(critical, 'workOrders', due, 'droppedWorkOrderIds');
    if (due.length !== workOrders.length) {
      critical['workOrdersOmitted'] = workOrders.length - due.length;
      critical['workOrdersTotal'] = workOrders.length;
    }
  }
  const notices = Array.isArray(record['notices'])
    ? record['notices']
    : changedRecords(changes['notices']);
  if (notices.length > 0) {
    // Notices carry no severity, so they are counted rather than sliced: the
    // bounded read states how many were left out instead of dropping them
    // without a trace.
    critical['noticesOmitted'] = notices.length;
  }
  return Object.keys(critical).length === 0 ? undefined : critical;
}

const CRITICAL_SUMMARY_FIELDS = [
  'id',
  'herdId',
  'speciesId',
  'kind',
  'severity',
  'daysUntil',
  'dueDay',
  'dueYearIndex',
  'deadlineDay',
  'enablingTool',
  'message',
] as const;

/** The subset of a critical record that identifies it and its enabling tool. */
const CRITICAL_KEY_FIELDS = [
  'id',
  'herdId',
  'speciesId',
  'kind',
  'severity',
  'daysUntil',
  'dueDay',
  'dueYearIndex',
  'deadlineDay',
  'enablingTool',
] as const;

/** Keeps the id-bearing fields of one critical record in a bounded preview. */
function compactCriticalItem(
  item: unknown,
  fields: readonly string[] = CRITICAL_SUMMARY_FIELDS,
): unknown {
  if (item === null || typeof item !== 'object') return item;
  const record = item as Record<string, unknown>;
  const picked: Record<string, unknown> = {};
  for (const key of fields) {
    const value = record[key];
    if (value === undefined) continue;
    picked[key] =
      typeof value === 'string' && value.length > 80
        ? `${value.slice(0, 80)}…`
        : value;
  }
  return Object.keys(picked).length === 0 ? '…' : picked;
}

function compactCriticalSlice(
  critical: Record<string, unknown>,
  limit: number,
  fields: readonly string[] = CRITICAL_SUMMARY_FIELDS,
): Record<string, unknown> {
  const compact: Record<string, unknown> = { truncated: true };
  for (const [key, value] of Object.entries(critical)) {
    if (Array.isArray(value)) {
      compact[key] = value
        .slice(0, limit)
        .map((item) => compactCriticalItem(item, fields));
      if (value.length > limit) {
        compact[`${key}Dropped`] = value.length - limit;
      }
    } else if (value !== null && typeof value === 'object') {
      compact[key] = compactCriticalItem(value, fields);
    } else {
      compact[key] = value;
    }
  }
  return compact;
}

/**
 * Renders the critical slice within the preview budget without ever cutting
 * its JSON mid-token: ids, severities and deadlines stay resolvable when the
 * full slice does not fit, and the remainder shrinks by count before content.
 */
function criticalPreviewText(
  critical: Record<string, unknown> | undefined,
): string {
  if (critical === undefined) return '';
  const render = (value: Record<string, unknown>): string =>
    `CRITICAL: ${JSON.stringify(value)}\n`;
  const full = render(critical);
  if (full.length <= MAX_CRITICAL_RESULT_PREVIEW_CHARS) return full;
  for (const limit of [8, 4, 2, 1]) {
    const compact = render(compactCriticalSlice(critical, limit));
    if (compact.length <= MAX_CRITICAL_RESULT_PREVIEW_CHARS) return compact;
  }
  const ids: Record<string, unknown> = { truncated: true };
  for (const [key, value] of Object.entries(critical)) {
    if (Array.isArray(value)) {
      ids[key] = value.slice(0, 4).map((item) => {
        const id = (item as { id?: unknown } | null)?.id;
        return typeof id === 'string' ? id : '…';
      });
      ids[`${key}Count`] = value.length;
    }
  }
  const minimal = render(ids);
  return minimal.length <= MAX_CRITICAL_RESULT_PREVIEW_CHARS
    ? minimal
    : 'CRITICAL: {"truncated":true}\n';
}

interface PreviewLimits {
  readonly string: number;
  readonly array: number;
  readonly keys: number;
  readonly depth: number;
}

const PREVIEW_LIMITS: readonly PreviewLimits[] = [
  { string: 120, array: 4, keys: 8, depth: 2 },
  { string: 24, array: 1, keys: 4, depth: 1 },
  { string: 6, array: 0, keys: 2, depth: 1 },
];

/** Projects an arbitrary payload into a small, valid-JSON preview tree. */
function boundedPreviewProjection(
  value: unknown,
  limits: PreviewLimits,
  depth: number,
): unknown {
  if (typeof value === 'string') {
    return value.length > limits.string
      ? `${value.slice(0, limits.string)}…`
      : value;
  }
  if (typeof value !== 'object' || value === null) return value;
  if (depth >= limits.depth) {
    return Array.isArray(value) ? `[${value.length} items]` : '…';
  }
  if (Array.isArray(value)) {
    const items = value
      .slice(0, limits.array)
      .map((item) => boundedPreviewProjection(item, limits, depth + 1));
    if (value.length > items.length) {
      items.push(`+${value.length - items.length} more`);
    }
    return items;
  }
  const record = value as Record<string, unknown>;
  const keys = Object.keys(record);
  const out: Record<string, unknown> = {};
  for (const key of keys.slice(0, limits.keys)) {
    out[key] = boundedPreviewProjection(record[key], limits, depth + 1);
  }
  if (keys.length > limits.keys) {
    out['…'] = `${keys.length - limits.keys} more keys`;
  }
  return out;
}

/** Emits a bounded, valid-JSON preview body (never a mid-JSON slice). */
function boundedRawPreview(data: unknown, maxChars: number): string {
  if (maxChars <= 0) return '';
  for (const limits of PREVIEW_LIMITS) {
    const text = JSON.stringify({
      previewTruncated: true,
      preview: boundedPreviewProjection(data, limits, 0),
    });
    if (text.length <= maxChars) return text;
  }
  return '{"previewTruncated":true}';
}

/** Strips fence/backtick runs from a preview so untrusted bytes stay data. */
function sanitizeResultPreview(text: string): string {
  return text.replaceAll('`', "'");
}

/** Bounds oversized read payloads without returning the raw state object. */
export function boundToolResultData(data: unknown): unknown {
  const estimate = estimateJsonBytes(data);
  if (estimate <= MAX_TOOL_RESULT_BYTES) return data;
  let text: string;
  try {
    text = JSON.stringify(data);
  } catch {
    return {
      truncated: true,
      bytes: estimate,
      limit: MAX_TOOL_RESULT_BYTES,
      reason: 'unserializable tool result',
    };
  }
  const bytes = Buffer.byteLength(text, 'utf8');
  if (bytes <= MAX_TOOL_RESULT_BYTES) return data;
  const critical = decisionCriticalPreview(data);
  const criticalText = criticalPreviewText(critical);
  const preview = `${criticalText}${boundedRawPreview(
    data,
    Math.max(0, MAX_TOOL_RESULT_PREVIEW_CHARS - criticalText.length),
  )}`;
  let digest: string;
  try {
    digest = canonicalHash(data);
  } catch {
    // JSON text already omitted undefined/functions; hash the serialized
    // payload rather than letting canonicalHash reject the whole result.
    try {
      digest = canonicalHash(JSON.parse(text));
    } catch {
      digest = canonicalHash(text);
    }
  }
  return {
    truncated: true,
    bytes,
    limit: MAX_TOOL_RESULT_BYTES,
    digest,
    ...(critical === undefined ? {} : { critical }),
    // Untrusted serialized bytes: neutralize fence/backtick runs so an echoed
    // preview can never hand the text parser a callable fence. The digest is
    // still computed over the untouched original payload.
    preview: sanitizeResultPreview(preview),
  };
}

/** The parts of an already-bounded tool result, when `data` is one. */
interface BoundedEnvelopeParts {
  readonly bytes: number;
  readonly limit: number;
  readonly digest: string;
  readonly critical: Record<string, unknown> | undefined;
  readonly preview: string;
}

/** Reads a `{truncated, bytes, limit, digest, critical, preview}` envelope. */
function boundedEnvelopeParts(data: unknown): BoundedEnvelopeParts | undefined {
  if (data === null || typeof data !== 'object' || Array.isArray(data)) {
    return undefined;
  }
  const record = data as Record<string, unknown>;
  if (record['truncated'] !== true || typeof record['digest'] !== 'string') {
    return undefined;
  }
  const critical = record['critical'];
  return {
    bytes: typeof record['bytes'] === 'number' ? record['bytes'] : 0,
    limit: typeof record['limit'] === 'number' ? record['limit'] : 0,
    digest: record['digest'],
    critical:
      critical !== null &&
      typeof critical === 'object' &&
      !Array.isArray(critical)
        ? (critical as Record<string, unknown>)
        : undefined,
    preview: typeof record['preview'] === 'string' ? record['preview'] : '',
  };
}

/** Ids-only projection of the critical slice, for the tightest budget. */
function idsOnlyCritical(
  critical: Record<string, unknown>,
): Record<string, unknown> {
  const out: Record<string, unknown> = { truncated: true };
  for (const [key, value] of Object.entries(critical)) {
    if (Array.isArray(value)) {
      out[key] = value.slice(0, 4).map((item) => {
        const id = (item as { id?: unknown } | null)?.id;
        return typeof id === 'string' ? id : '…';
      });
      out[`${key}Count`] = value.length;
    } else if (typeof value === 'number') {
      out[key] = value;
    }
  }
  return out;
}

/** Critical-slice renderings ordered from fullest to smallest. */
function criticalCandidates(
  critical: Record<string, unknown>,
): Record<string, unknown>[] {
  const candidates: Record<string, unknown>[] = [critical];
  for (const limit of [8, 4, 2, 1]) {
    candidates.push(compactCriticalSlice(critical, limit));
    candidates.push(compactCriticalSlice(critical, limit, CRITICAL_KEY_FIELDS));
  }
  candidates.push(idsOnlyCritical(critical));
  return candidates;
}

/**
 * Transcript evidence for a bounded read: the digest, original byte size and
 * cap that produced the bound, so the truncation stays auditable after the
 * session without persisting the raw payload.
 */
export function boundedResultEvidence(
  data: unknown,
):
  | Pick<TranscriptObservation, 'resultDigest' | 'resultBytes' | 'resultLimit'>
  | undefined {
  const parts = boundedEnvelopeParts(data);
  if (parts === undefined) return undefined;
  return {
    resultDigest: parts.digest,
    ...(parts.bytes > 0 ? { resultBytes: parts.bytes } : {}),
    ...(parts.limit > 0 ? { resultLimit: parts.limit } : {}),
  };
}

/** Digest of a serialized envelope; an external auditor can recompute it. */
function envelopeDigest(payload: string): string {
  try {
    return canonicalHash(JSON.parse(payload));
  } catch {
    return sha256HexUtf8(payload);
  }
}

/**
 * Bounds one model-facing tool envelope to the conversation budget. A payload
 * that does not fit is replaced by the same auditable contract the dispatcher
 * uses — `{truncated, bytes, limit, digest, critical, preview}` — instead of a
 * raw mid-JSON slice, so the digest, the critical alert/deadline ids and the
 * loss flag all survive the cut.
 */
export function boundConversationEnvelope(
  meta: Record<string, unknown>,
  data: unknown,
  payload: string,
  limit: number = MAX_TOOL_RESULT_PREVIEW_CHARS,
): string {
  const inner = boundedEnvelopeParts(data);
  const bytes = inner?.bytes ?? Buffer.byteLength(payload, 'utf8');
  const digest = inner?.digest ?? envelopeDigest(payload);
  const critical = inner?.critical ?? decisionCriticalPreview(data);
  const compose = (
    criticalSlice: Record<string, unknown> | undefined,
    preview: string,
  ): string =>
    JSON.stringify({
      ...meta,
      data: {
        truncated: true,
        bytes,
        limit,
        digest,
        ...(criticalSlice === undefined ? {} : { critical: criticalSlice }),
        ...(preview === '' ? {} : { preview }),
      },
    });
  const renderPreview = (budget: number): string =>
    inner === undefined
      ? sanitizeResultPreview(boundedRawPreview(data, budget))
      : inner.preview.slice(0, budget);
  const fit = (
    slice: Record<string, unknown> | undefined,
  ): string | undefined => {
    const head = compose(slice, '');
    if (head.length > limit) return undefined;
    let budget = limit - head.length - 16;
    if (budget <= 24) return head;
    for (let attempt = 0; attempt < 4; attempt += 1) {
      const text = compose(slice, renderPreview(budget));
      if (text.length <= limit) return text;
      budget = Math.floor(budget / 2);
    }
    return head;
  };
  const candidates =
    critical === undefined ? [undefined] : criticalCandidates(critical);
  for (const slice of candidates) {
    const text = fit(slice);
    if (text !== undefined) return text;
  }
  return compose(undefined, '');
}
