/** Transcript and read-projection helpers shared by dispatcher paths. */

import { canonicalHash } from '../core/canonical.ts';
import { PHASES } from '../engine/clock.ts';
import {
  type Observation,
  observationDelta,
  type TranscriptDeltaObservation,
  type TranscriptObservation,
} from '../engine/observe.ts';
import type { FarmState } from '../engine/state/types.ts';
import { findTool } from '../tools/registry.ts';
import { isReadOnlyTool } from '../tools/registry-types.ts';
import {
  withdrawalDaysRemaining,
  withdrawalTicksRemaining,
} from '../engine/livestock-health.ts';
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
        state.fields.reduce((total, field) => total + field.soil.nitrogenKgHa, 0),
      ),
  },
  {
    key: 'soilWater',
    label: 'Soil water',
    unit: 'mm',
    read: (state) =>
      round2(state.fields.reduce((total, field) => total + field.soil.waterMm, 0)),
  },
  {
    key: 'soilOrganicMatter',
    label: 'Soil organic matter',
    unit: '%',
    read: (state) => average(state.fields.map((field) => field.soil.organicMatterPct)),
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
      round2(state.fields.reduce((total, field) => total + field.gddAccrued, 0)),
  },
  {
    key: 'machineCondition',
    label: 'Machine condition',
    unit: '%',
    read: (state) =>
      average((state.machinery?.machines ?? []).map((machine) => machine.condition)),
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
  if (name !== 'get_observation') {
    return applyAgentObservability(data, {
      level: session.observability,
      seed: session.run.seed,
      currentDay: session.run.state.clock.day,
      currentYearIndex: session.run.state.clock.yearIndex,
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
  });
  const previous = LAST_PROJECTED_OBSERVATION.get(session) ?? null;
  LAST_PROJECTED_OBSERVATION.set(session, projected);
  return mode === 'delta' ? observationDelta(previous, projected) : projected;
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

/** Conservative JSON byte estimator: values are over-counted slightly (keys, quotes, structural punctuation), so an estimate under the limit guarantees the serialized form is under it too. Cycles and BigInt return `limit + 1` because JSON.stringify would fail. */
export function estimateJsonBytes(
  value: unknown,
  limit = MAX_TOOL_RESULT_BYTES,
): number {
  let bytes = 0;
  const seen = new WeakSet<object>();
  const stack: unknown[] = [value];
  while (stack.length > 0) {
    const current = stack.pop();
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
      if (seen.has(current)) return limit + 1;
      seen.add(current);
      bytes += 2;
      if (Array.isArray(current)) {
        bytes += Math.max(0, current.length - 1);
        for (const item of current) stack.push(item);
      } else {
        const entries = Object.entries(current);
        bytes += Math.max(0, entries.length - 1);
        for (const [key, entry] of entries) {
          bytes += Buffer.byteLength(JSON.stringify(key), 'utf8') + 1;
          stack.push(entry);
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
  if (wakeWorthy.length > 0) {
    critical['alerts'] = wakeWorthy.slice(0, 8);
    if (wakeWorthy.length > 8) {
      critical['alertsDropped'] = wakeWorthy.length - 8;
      critical['droppedAlertIds'] = criticalRecordIds(wakeWorthy.slice(8));
    }
  }
  if (deadlines.length > 0) {
    critical['deadlines'] = deadlines.slice(0, 8);
    if (deadlines.length > 8) {
      critical['deadlinesDropped'] = deadlines.length - 8;
      critical['droppedDeadlineIds'] = criticalRecordIds(deadlines.slice(8));
    }
  }
  if (record['cashFlow'] !== undefined) {
    critical['cashFlow'] = record['cashFlow'];
  }
  if (Array.isArray(record['herdCare'])) {
    const due = record['herdCare'].filter(
      (herd) =>
        herd !== null &&
        typeof herd === 'object' &&
        Array.isArray((herd as { due?: unknown }).due) &&
        (herd as { due: unknown[] }).due.length > 0,
    );
    if (due.length > 0) critical['herdCare'] = due.slice(0, 8);
  }
  return Object.keys(critical).length === 0 ? undefined : critical;
}

/**
 * Renders the critical slice within the preview budget without ever cutting
 * its JSON mid-token: when the full slice does not fit, values are replaced by
 * compact summaries and finally by a minimal truncation marker.
 */
function criticalPreviewText(
  critical: Record<string, unknown> | undefined,
): string {
  if (critical === undefined) return '';
  const render = (value: Record<string, unknown>): string =>
    `CRITICAL: ${JSON.stringify(value)}\n`;
  const full = render(critical);
  if (full.length <= MAX_CRITICAL_RESULT_PREVIEW_CHARS) return full;
  const summary: Record<string, unknown> = { truncated: true };
  for (const [key, value] of Object.entries(critical)) {
    summary[key] = Array.isArray(value)
      ? `${value.length} item(s)`
      : typeof value;
    if (render(summary).length > MAX_CRITICAL_RESULT_PREVIEW_CHARS) {
      delete summary[key];
      break;
    }
  }
  const bounded = render(summary);
  return bounded.length <= MAX_CRITICAL_RESULT_PREVIEW_CHARS
    ? bounded
    : 'CRITICAL: {"truncated":true}\n';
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
  return {
    truncated: true,
    bytes,
    limit: MAX_TOOL_RESULT_BYTES,
    digest: canonicalHash(data),
    ...(critical === undefined ? {} : { critical }),
    preview: `${criticalText}${text.slice(
      0,
      Math.max(0, MAX_TOOL_RESULT_PREVIEW_CHARS - criticalText.length),
    )}`,
  };
}
