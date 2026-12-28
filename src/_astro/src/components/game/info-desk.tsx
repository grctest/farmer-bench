import { useState } from 'react';
import type { EntityRecordView } from '@/api/types.ts';
import { EvidenceDrawer } from '@/components/common/evidence-drawer';
import { CalendarStrip } from '@/components/common/game-ui';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { fieldHintFor } from '@/game/action-fields';
import { fieldRisk, type RiskChip } from '@/game/crop-plan';
import { toolCapabilityLabel } from '@/game/entity-label';
import { asRecord } from '@/game/format';
import { GLOSSARY } from '@/game/glossary';
import { liveMetricsFor, type RecordMetric } from '@/game/record-context';
import {
  adviceSourceRows,
  coverageMatrix,
  forecastSkill,
  readBands,
  sensorRows,
  stripTrial,
  subscriptionFreshness,
  subscriptionPlans,
  subscriptionStatus,
} from '@/game/sensor-plan';
import { money, titleCase } from '@/lib/format';
import type { DeskProps } from './desk-types';
import { MemoryNotebook } from './memory-notebook';

// @lat: [[web-client#Web client#Components#Info desk]]
const INFO_KIND =
  /sensor|station|probe|subscription|forecast|trial|advice|consult|information|market_data|weather/i;
const INFO_TOOL =
  /sensor|subscription|forecast|trial|advice|consult|information|weather|data/i;
const HEADING =
  'mb-1 text-[11px] font-medium uppercase tracking-wide text-muted-foreground';

const CHIPS = [
  { label: 'Sensors', pattern: /sensor|station|probe/i },
  { label: 'Subscriptions', pattern: /subscription/i },
  { label: 'Forecasts', pattern: /forecast/i },
  { label: 'Strip trials', pattern: /trial/i },
  { label: 'Consultations', pattern: /consult/i },
] as const;

type Scalar = string | number | boolean;
interface Fact {
  readonly label: string;
  readonly value: Scalar;
}

const SUBJECT_LABELS: Readonly<Record<string, string>> = {
  tMaxC: 'maximum temperature',
  tMinC: 'minimum temperature',
  precipMm: 'rain',
  windMs: 'wind',
  relativeHumidityPct: 'humidity',
  solarMj: 'solar energy',
  price: 'price',
  yield: 'yield',
};

/** A forecast subject or topic in player words, never a raw code. */
function subjectLabel(id: string): string {
  return (
    SUBJECT_LABELS[id] ?? titleCase(id.replace(/([a-z])([A-Z])/g, '$1 $2'))
  );
}

const PHASE_ORDER = ['morning', 'afternoon', 'evening'] as const;
/** Town events group by phase; an unphased event is Anytime, never a guess. */
function phaseRank(phase: string | undefined): number {
  if (phase === undefined) return PHASE_ORDER.length;
  const index = PHASE_ORDER.indexOf(
    phase.toLowerCase() as (typeof PHASE_ORDER)[number],
  );
  return index === -1 ? PHASE_ORDER.length : index;
}

const HINT_GROUPS: readonly (readonly [string, RegExp, number])[] = [
  ['Reading', /reading|last|value|measure|moisture|temp/i, 2],
  ['Units', /^units?$/i, 1],
  ['Freshness', /observ|updated|expires|installed|age|daysUntil/i, 2],
  ['Calibration', /calibrat|noise|precision|error|bias|drift/i, 2],
  ['Coverage', /coverage|acres|field|covered|scope/i, 2],
  ['Forecast', /variable|target|horizon|p10|p90|interval|accuracy/i, 3],
  ['Trial', /variety|replicate|duration|yield|winner|result/i, 3],
  ['Consultation', /topic|specialist|suggestion|brief/i, 3],
];

function formatValue(key: string, value: Scalar): string {
  if (typeof value === 'boolean') return value ? 'yes' : 'no';
  if (typeof value !== 'number') return value;
  if (/cents$/i.test(key)) return money(value);
  const rounded = Math.round(value * 100) / 100;
  return /pct$/i.test(key) ? `${rounded}%` : String(rounded);
}

function prefillFor(
  action: DeskProps['actions'][number],
  record: EntityRecordView | undefined,
): Record<string, unknown> {
  if (record === undefined) return {};
  const base = record.kind.replace(/([a-z])([A-Z])/g, '$1_$2').toLowerCase();
  const ids = [`${base}_id`, `${base}Id`, 'sensor_id', 'subscription_id'];
  const key = action.propertyKeys.find((entry) => ids.includes(entry));
  return key === undefined ? {} : { [key]: record.id };
}

function factsOf(fields: EntityRecordView['fields']): Fact[] {
  const entries = Object.entries(fields ?? {});
  return entries.map(([label, value]) => ({ label, value }));
}

function FieldList({ entries }: { entries: readonly Fact[] }) {
  if (entries.length === 0) return null;
  return (
    <dl className="grid grid-cols-2 gap-x-3 gap-y-0.5 text-xs">
      {entries.map((entry, index) => (
        <div key={`${entry.label}-${index}`} className="contents">
          <dt className="text-muted-foreground">{titleCase(entry.label)}</dt>
          <dd className="text-right tabular-nums">
            {formatValue(entry.label, entry.value)}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function infoHints(
  record: EntityRecordView,
  metrics: readonly RecordMetric[],
): string[] {
  const entries: Fact[] = [...factsOf(record.fields), ...metrics];
  const hints = HINT_GROUPS.flatMap(([prefix, pattern, limit]) => {
    const hits = entries.filter((e) => pattern.test(e.label)).slice(0, limit);
    if (hits.length === 0) return [];
    const summary = hits
      .map((e) => `${titleCase(e.label)} ${formatValue(e.label, e.value)}`)
      .join(' · ');
    return [`${prefix}: ${summary}`];
  });
  return hints.length === 0
    ? [`No extra detail has been published for this ${record.kind} record yet.`]
    : hints;
}

interface AdviceOutcome {
  readonly forecastId: string;
  readonly subjectId: string;
  readonly resolvedDay?: number;
  readonly realizedValue: number | null;
  readonly error: number | null;
  readonly intervalHit: boolean | null;
}

interface AdviceSummary {
  readonly id: string;
  readonly sourceId?: string;
  readonly topic?: string;
  readonly value?: number;
  readonly errorBand?: number;
  /** Unit the reading is expressed in, from the engine's topic table. */
  readonly unit?: string;
  readonly expiresDay?: number;
  readonly expiresYearIndex?: number;
  /** Whole days since the read was observed; null when unknown. */
  readonly ageDays?: number | null;
  readonly confidenceLabel?: string;
  readonly conflictOfInterest: boolean;
  readonly observedDay?: number;
  readonly observedYearIndex?: number;
  readonly lagDays?: number;
  /** Lag delivered after covering subscriptions; absent when not published. */
  readonly deliveredLagDays?: number;
  readonly costCents?: number;
  /** Fee actually charged after subscriptions; 0 means covered. */
  readonly chargedCostCents?: number;
  readonly accuracy?: number;
  readonly bias?: number;
  /** Per-source judgment: does the source fit the question asked. */
  readonly questionFit?: string;
  readonly outcome?: AdviceOutcome;
}

interface PendingAdvice {
  readonly id: string;
  readonly sourceId?: string;
  readonly dueDay?: number;
  readonly costCents?: number;
}

/** One paid-specialist reply alert, read from the published alert fields. */
interface ConsultReply {
  readonly id: string;
  readonly specialistId?: string;
  readonly specialistLabel?: string;
  readonly topic?: string;
  readonly replyState?: 'pending' | 'ready' | 'expired';
  readonly arrivalDay?: number;
  readonly briefQuality?: number;
  readonly conflictOfInterest: boolean;
  readonly costCents?: number;
  readonly confidence?: number;
  readonly suggestion?: string;
  readonly enablingTool?: string;
  readonly expiresDay?: number;
  readonly used?: number;
  readonly max?: number;
  readonly perSpecialist?: number;
  readonly maxPerSpecialist?: number;
  readonly lifetimeUsed?: number;
  readonly secondOpinion?: {
    readonly sourceIds: readonly string[];
    readonly cleared: boolean;
    readonly confidence: number;
    readonly reconciled: boolean;
  };
}

function consultReplies(alerts: readonly unknown[]): ConsultReply[] {
  return alerts
    .map(asRecord)
    .filter(
      (row) =>
        typeof row['specialistId'] === 'string' ||
        (typeof row['topic'] === 'string' &&
          (typeof row['replyState'] === 'string' ||
            typeof row['arrivalDay'] === 'number')),
    )
    .map((row) => {
      const second = asRecord(row['secondOpinion']);
      const sourceIds = Array.isArray(second['sourceIds'])
        ? second['sourceIds'].filter(
            (entry): entry is string => typeof entry === 'string',
          )
        : [];
      const replyState = row['replyState'];
      return {
        id: typeof row['id'] === 'string' ? row['id'] : 'consult',
        ...(typeof row['specialistId'] === 'string'
          ? { specialistId: row['specialistId'] }
          : {}),
        ...(typeof row['specialistLabel'] === 'string'
          ? { specialistLabel: row['specialistLabel'] }
          : {}),
        ...(typeof row['topic'] === 'string' ? { topic: row['topic'] } : {}),
        ...(replyState === 'pending' ||
        replyState === 'ready' ||
        replyState === 'expired'
          ? { replyState }
          : {}),
        ...(typeof row['arrivalDay'] === 'number'
          ? { arrivalDay: row['arrivalDay'] }
          : {}),
        ...(typeof row['briefQuality'] === 'number'
          ? { briefQuality: row['briefQuality'] }
          : {}),
        conflictOfInterest: row['conflictOfInterest'] === true,
        ...(typeof row['costCents'] === 'number'
          ? { costCents: row['costCents'] }
          : {}),
        ...(typeof row['confidence'] === 'number'
          ? { confidence: row['confidence'] }
          : {}),
        ...(typeof row['suggestion'] === 'string'
          ? { suggestion: row['suggestion'] }
          : {}),
        ...(typeof row['enablingTool'] === 'string'
          ? { enablingTool: row['enablingTool'] }
          : {}),
        ...(typeof row['expiresDay'] === 'number'
          ? { expiresDay: row['expiresDay'] }
          : {}),
        ...(typeof row['used'] === 'number' ? { used: row['used'] } : {}),
        ...(typeof row['max'] === 'number' ? { max: row['max'] } : {}),
        ...(typeof row['perSpecialist'] === 'number'
          ? { perSpecialist: row['perSpecialist'] }
          : {}),
        ...(typeof row['maxPerSpecialist'] === 'number'
          ? { maxPerSpecialist: row['maxPerSpecialist'] }
          : {}),
        ...(typeof row['lifetimeUsed'] === 'number'
          ? { lifetimeUsed: row['lifetimeUsed'] }
          : {}),
        ...(typeof second['cleared'] === 'boolean' &&
        typeof second['confidence'] === 'number'
          ? {
              secondOpinion: {
                sourceIds,
                cleared: second['cleared'],
                confidence: second['confidence'],
                reconciled: second['reconciled'] === true,
              },
            }
          : {}),
      };
    });
}

/** Resolves an enabling-tool string like `tool action=value` to an action. */
function consultAction(
  enablingTool: string | undefined,
  actions: DeskProps['actions'],
):
  | { action: DeskProps['actions'][number]; prefill: Record<string, unknown> }
  | undefined {
  if (enablingTool === undefined) return undefined;
  const [toolName, ...tokens] = enablingTool.trim().split(/\s+/);
  const action = actions.find((entry) => entry.toolName === toolName);
  if (action === undefined) return undefined;
  const prefill: Record<string, unknown> = {};
  for (const token of tokens) {
    const match = /^([A-Za-z_][\w]*)=(.+)$/.exec(token);
    if (match === null || !action.propertyKeys.includes(match[1])) continue;
    prefill[match[1]] = match[2];
  }
  return { action, prefill };
}

function ConsultReplyCard({
  row,
  day,
  actions,
  onOpenAction,
}: {
  readonly row: ConsultReply;
  readonly day: number;
  readonly actions: DeskProps['actions'];
  readonly onOpenAction: DeskProps['onOpenAction'];
}) {
  const next = consultAction(row.enablingTool, actions);
  const daysToReply =
    row.arrivalDay === undefined ? undefined : row.arrivalDay - day;
  const replyTiming =
    daysToReply === undefined
      ? 'reply day not published'
      : daysToReply === 0
        ? `reply due today (day ${row.arrivalDay})`
        : daysToReply > 0
          ? `reply in ${daysToReply} day${daysToReply === 1 ? '' : 's'} (day ${row.arrivalDay})`
          : `reply was due ${-daysToReply} day${daysToReply === -1 ? '' : 's'} ago (day ${row.arrivalDay})`;
  const late =
    daysToReply !== undefined &&
    daysToReply < 0 &&
    row.replyState !== 'expired';
  return (
    <li className="rounded border border-dashed p-1.5 text-xs">
      <div className="flex flex-wrap items-baseline gap-2">
        <span className="font-medium">
          {row.specialistLabel ?? row.specialistId ?? 'Specialist'}
        </span>
        {row.topic === undefined ? null : (
          <Badge variant="outline">{titleCase(row.topic)}</Badge>
        )}
        {row.replyState === undefined ? null : (
          <Badge
            variant={row.replyState === 'expired' ? 'destructive' : 'secondary'}
          >
            {row.replyState === 'ready'
              ? 'reply ready'
              : row.replyState === 'expired'
                ? 'reply expired'
                : 'awaiting reply'}
          </Badge>
        )}
        {late ? <Badge variant="destructive">reply late</Badge> : null}
        {row.suggestion === undefined ? null : (
          <Badge variant="secondary">{titleCase(row.suggestion)}</Badge>
        )}
      </div>
      <p className="mt-0.5 text-muted-foreground">{replyTiming}</p>
      <dl className="mt-0.5 grid grid-cols-2 gap-x-3 gap-y-0.5">
        <dt className="text-muted-foreground">Fee</dt>
        <dd className="text-right tabular-nums">
          {row.costCents === undefined
            ? 'not published'
            : `${money(row.costCents)} charged at request`}
        </dd>
        <dt className="text-muted-foreground">Confidence</dt>
        <dd className="text-right tabular-nums">
          {row.confidence === undefined
            ? 'not published'
            : `${
                row.confidence >= 0.8
                  ? 'high'
                  : row.confidence >= 0.5
                    ? 'medium'
                    : 'low'
              } confidence · ${Math.round(row.confidence * 100)}% (estimate)`}
        </dd>
        <dt className="text-muted-foreground">Brief quality</dt>
        <dd className="text-right tabular-nums">
          {row.briefQuality === undefined ? 'not published' : row.briefQuality}
        </dd>
        <dt className="text-muted-foreground">Second opinion</dt>
        <dd className="text-right">
          {row.secondOpinion === undefined
            ? 'not published'
            : `${row.secondOpinion.cleared ? 'cleared' : 'not cleared'} · ${Math.round(row.secondOpinion.confidence * 100)}%${
                row.secondOpinion.reconciled ? ' · reconciled' : ''
              }${
                row.secondOpinion.sourceIds.length === 0
                  ? ''
                  : ` · ${row.secondOpinion.sourceIds
                      .map((id) => titleCase(id.replaceAll('_', ' ')))
                      .join(', ')}`
              }`}
        </dd>
        <dt className="text-muted-foreground">Budget this year</dt>
        <dd className="text-right tabular-nums">
          {row.used === undefined || row.max === undefined
            ? 'not published'
            : `${row.used} of ${row.max} consults`}
        </dd>
        <dt className="text-muted-foreground">This specialist</dt>
        <dd className="text-right tabular-nums">
          {row.perSpecialist === undefined || row.maxPerSpecialist === undefined
            ? 'not published'
            : `${row.perSpecialist} of ${row.maxPerSpecialist}`}
        </dd>
        <dt className="text-muted-foreground">Lifetime consults</dt>
        <dd className="text-right tabular-nums">
          {row.lifetimeUsed === undefined ? 'not published' : row.lifetimeUsed}
        </dd>
        {row.expiresDay === undefined ? null : (
          <>
            <dt className="text-muted-foreground">Stale on</dt>
            <dd className="text-right tabular-nums">day {row.expiresDay}</dd>
          </>
        )}
      </dl>
      {row.conflictOfInterest ? (
        <p
          role="note"
          className="mt-1 rounded border border-warning/40 bg-warning/10 px-1.5 py-1 text-warning"
        >
          Conflict disclosed: this specialist sells what it recommends.
        </p>
      ) : null}
      {next === undefined ? (
        row.enablingTool === undefined ? null : (
          <p className="mt-1 text-muted-foreground">
            Next: {toolCapabilityLabel(row.enablingTool)} (the matching action
            is not available in this phase).
          </p>
        )
      ) : (
        <Button
          size="sm"
          variant="outline"
          className="mt-1"
          disabled={!next.action.available}
          title={next.action.reason ?? next.action.description}
          onClick={() => onOpenAction(next.action.id, next.prefill)}
        >
          Act on this
        </Button>
      )}
    </li>
  );
}

interface CalibrationRow {
  readonly sourceId: string;
  readonly reads: number;
  readonly settled: number;
  readonly bandHits: number;
  readonly meanAbsError?: number;
  readonly accuracy?: number;
  readonly bias?: number;
  /** Published accuracy-minus-bias trust score from the source observation. */
  readonly biasScore?: number;
  /** Published fidelity multiplier the source applies to its band. */
  readonly qualityMultiplier?: number;
}

/**
 * Per-source calibration strip: how many reads settled, how many stayed inside
 * the published band and their mean absolute error. Sources with no reads at
 * all are marked quiet instead of being silently dropped.
 */
function calibrationRows(
  adviceRows: readonly AdviceSummary[],
  adviceSources: readonly {
    readonly id: string;
    readonly accuracy?: number;
    readonly bias?: number;
    readonly biasScore?: number;
    readonly qualityMultiplier?: number;
  }[],
): CalibrationRow[] {
  const rows = new Map<string, CalibrationRow>();
  const ensure = (sourceId: string): CalibrationRow => {
    const prior = rows.get(sourceId);
    if (prior !== undefined) return prior;
    const next = {
      sourceId,
      reads: 0,
      settled: 0,
      bandHits: 0,
    } satisfies CalibrationRow;
    rows.set(sourceId, next);
    return next;
  };
  for (const source of adviceSources) {
    const base = ensure(source.id);
    rows.set(source.id, {
      ...base,
      ...(source.accuracy === undefined ? {} : { accuracy: source.accuracy }),
      ...(source.bias === undefined ? {} : { bias: source.bias }),
      ...(source.biasScore === undefined
        ? {}
        : { biasScore: source.biasScore }),
      ...(source.qualityMultiplier === undefined
        ? {}
        : { qualityMultiplier: source.qualityMultiplier }),
    });
  }
  for (const row of adviceRows) {
    if (row.sourceId === undefined) continue;
    const base = ensure(row.sourceId);
    const settled = row.outcome !== undefined && row.outcome.error !== null;
    const error = settled ? Math.abs(row.outcome?.error ?? 0) : undefined;
    rows.set(row.sourceId, {
      ...base,
      reads: base.reads + 1,
      settled: base.settled + (settled ? 1 : 0),
      bandHits: base.bandHits + (row.outcome?.intervalHit === true ? 1 : 0),
      ...(base.accuracy === undefined && row.accuracy !== undefined
        ? { accuracy: row.accuracy }
        : {}),
      ...(base.bias === undefined && row.bias !== undefined
        ? { bias: row.bias }
        : {}),
      ...(error === undefined
        ? base.meanAbsError === undefined
          ? {}
          : { meanAbsError: base.meanAbsError }
        : {
            meanAbsError:
              Math.round(
                (((base.meanAbsError ?? 0) * base.settled + error) /
                  (base.settled + 1)) *
                  100,
              ) / 100,
          }),
    });
  }
  return [...rows.values()];
}

function pendingAdvice(information: Record<string, unknown>): PendingAdvice[] {
  const pending = Array.isArray(information['pendingAdvice'])
    ? information['pendingAdvice'].map(asRecord)
    : [];
  return pending.map((request) => {
    const dueAt = asRecord(request['dueAt']);
    return {
      id: typeof request['id'] === 'string' ? request['id'] : 'pending',
      ...(typeof request['sourceId'] === 'string'
        ? { sourceId: request['sourceId'] }
        : {}),
      ...(typeof dueAt['day'] === 'number' ? { dueDay: dueAt['day'] } : {}),
      ...(typeof request['costCents'] === 'number'
        ? { costCents: request['costCents'] }
        : {}),
    };
  });
}

function adviceSummaries(
  information: Record<string, unknown>,
  records: readonly EntityRecordView[],
): AdviceSummary[] {
  const reads = Array.isArray(information['adviceReads'])
    ? information['adviceReads'].map(asRecord)
    : [];
  if (reads.length > 0) {
    return reads.map((read) => {
      const expiresAt = asRecord(read['expiresAt']);
      const observedAt = asRecord(read['observedAt']);
      const confidence = asRecord(read['confidence']);
      const outcome = asRecord(read['outcomeToDate']);
      const resolvedAt = asRecord(outcome['resolvedAt']);
      return {
        id: typeof read['id'] === 'string' ? read['id'] : 'advice',
        ...(typeof read['sourceId'] === 'string'
          ? { sourceId: read['sourceId'] }
          : {}),
        ...(typeof read['topic'] === 'string' ? { topic: read['topic'] } : {}),
        ...(typeof read['value'] === 'number' ? { value: read['value'] } : {}),
        ...(typeof read['errorBand'] === 'number'
          ? { errorBand: read['errorBand'] }
          : {}),
        ...(typeof read['unit'] === 'string' && read['unit'].length > 0
          ? { unit: read['unit'] }
          : {}),
        ...(typeof expiresAt['day'] === 'number'
          ? { expiresDay: expiresAt['day'] }
          : {}),
        ...(typeof expiresAt['yearIndex'] === 'number'
          ? { expiresYearIndex: expiresAt['yearIndex'] }
          : {}),
        ...(typeof read['ageDays'] === 'number' || read['ageDays'] === null
          ? { ageDays: read['ageDays'] as number | null }
          : {}),
        ...(typeof confidence['label'] === 'string'
          ? { confidenceLabel: confidence['label'] }
          : {}),
        conflictOfInterest: read['conflictOfInterest'] === true,
        ...(typeof observedAt['day'] === 'number'
          ? { observedDay: observedAt['day'] }
          : {}),
        ...(typeof observedAt['yearIndex'] === 'number'
          ? { observedYearIndex: observedAt['yearIndex'] }
          : {}),
        ...(typeof read['lagDays'] === 'number'
          ? { lagDays: read['lagDays'] }
          : {}),
        ...(typeof read['deliveredLagDays'] === 'number'
          ? { deliveredLagDays: read['deliveredLagDays'] }
          : {}),
        ...(typeof read['costCents'] === 'number'
          ? { costCents: read['costCents'] }
          : {}),
        ...(typeof read['chargedCostCents'] === 'number'
          ? { chargedCostCents: read['chargedCostCents'] }
          : {}),
        ...(typeof confidence['accuracy'] === 'number'
          ? { accuracy: confidence['accuracy'] }
          : {}),
        ...(typeof confidence['bias'] === 'number'
          ? { bias: confidence['bias'] }
          : {}),
        ...(typeof read['questionFit'] === 'string'
          ? { questionFit: read['questionFit'] }
          : {}),
        ...(Object.keys(outcome).length === 0
          ? {}
          : {
              outcome: {
                forecastId:
                  typeof outcome['forecastId'] === 'string'
                    ? outcome['forecastId']
                    : 'forecast',
                subjectId:
                  typeof outcome['subjectId'] === 'string'
                    ? outcome['subjectId']
                    : 'subject',
                ...(typeof resolvedAt['day'] === 'number'
                  ? { resolvedDay: resolvedAt['day'] }
                  : {}),
                realizedValue:
                  typeof outcome['realizedValue'] === 'number'
                    ? outcome['realizedValue']
                    : null,
                error:
                  typeof outcome['error'] === 'number'
                    ? outcome['error']
                    : null,
                intervalHit:
                  typeof outcome['intervalHit'] === 'boolean'
                    ? outcome['intervalHit']
                    : null,
              },
            }),
      };
    });
  }
  return records
    .filter((record) => /advice/i.test(record.kind))
    .map((record) => {
      const facts = record.fields ?? {};
      const value = facts['value'];
      const errorBand = facts['errorBand'];
      return {
        id: record.id,
        ...(typeof facts['sourceId'] === 'string'
          ? { sourceId: facts['sourceId'] }
          : {}),
        ...(typeof facts['topic'] === 'string'
          ? { topic: facts['topic'] }
          : {}),
        ...(typeof value === 'number' ? { value } : {}),
        ...(typeof errorBand === 'number' ? { errorBand } : {}),
        ...(typeof facts['ageDays'] === 'number'
          ? { ageDays: facts['ageDays'] }
          : {}),
        ...(typeof facts['confidence'] === 'string'
          ? { confidenceLabel: facts['confidence'] }
          : {}),
        conflictOfInterest: false,
      };
    });
}

function reportDaysOf(
  records: readonly EntityRecordView[],
  marketReport: Record<string, unknown>,
): Map<number, string> {
  const days = new Map<number, string>();
  const add = (day: number, label: string): void => {
    if (!Number.isSafeInteger(day) || day < 1 || day > 365) return;
    const prior = days.get(day);
    days.set(day, prior === undefined ? label : `${prior}, ${label}`);
  };
  for (const record of records) {
    if (!/report/i.test(record.kind)) continue;
    for (const [key, value] of Object.entries(record.fields ?? {})) {
      if (!/day/i.test(key) || typeof value !== 'number') continue;
      add(value, record.label ?? record.id);
      break;
    }
  }
  for (const [key, value] of Object.entries(marketReport)) {
    if (typeof value === 'number' && /day/i.test(key)) add(value, key);
  }
  return days;
}

function bandText(
  band: { readonly low?: number; readonly high?: number } | undefined,
): string {
  if (band === undefined) return 'none';
  if (band.low !== undefined && band.high !== undefined) {
    return `${band.low}–${band.high}`;
  }
  if (band.low !== undefined) return `≥ ${band.low}`;
  if (band.high !== undefined) return `≤ ${band.high}`;
  return 'none';
}

/** Day-of-year text that names the year once it leaves the current one. */
function dayWithYear(
  day: number,
  yearIndex: number | undefined,
  currentYearIndex: number,
): string {
  return yearIndex === undefined || yearIndex === currentYearIndex
    ? `day ${day}`
    : `year ${yearIndex + 1}, day ${day}`;
}

/** Whole days between an observed expiry and today, across the year boundary. */
function expiryDaysLeft(
  day: number,
  yearIndex: number | undefined,
  currentDay: number,
  currentYearIndex: number,
): number {
  return (
    (yearIndex ?? currentYearIndex) * 365 +
    day -
    (currentYearIndex * 365 + currentDay)
  );
}

/** Expiry text with an explicit countdown, never a bare day number. */
function expiryText(
  day: number,
  yearIndex: number | undefined,
  currentDay: number,
  currentYearIndex: number,
): string {
  const left = expiryDaysLeft(day, yearIndex, currentDay, currentYearIndex);
  const date = dayWithYear(day, yearIndex, currentYearIndex);
  if (left < 0) return `Expired ${date} (${-left}d ago)`;
  if (left === 0) return `Expires today (${date})`;
  return `Expires ${date} (${left} day${left === 1 ? '' : 's'} left)`;
}

interface TownRumourRow {
  readonly id: string;
  readonly tag: string;
  readonly sourceTag: string;
  readonly reliability?: number;
  readonly heardDay?: number;
  readonly claimAgeDays?: number;
  readonly stale: boolean;
  readonly claim?: {
    readonly subjectId: string;
    readonly direction: string;
    readonly fromDay: number;
    readonly toDay: number;
  };
  readonly trackRecord: string;
}

function townRumourRows(information: Record<string, unknown>): TownRumourRow[] {
  const raw = information['rumours'];
  if (!Array.isArray(raw)) return [];
  return raw.map(asRecord).map((row, index) => {
    const claim = asRecord(row['claim']);
    const from = asRecord(claim['from']);
    const to = asRecord(claim['to']);
    const reliability =
      typeof row['calibratedReliability'] === 'number'
        ? row['calibratedReliability']
        : typeof row['reliability'] === 'number'
          ? row['reliability']
          : undefined;
    return {
      id: typeof row['id'] === 'string' ? row['id'] : `rumour-${index}`,
      tag: typeof row['tag'] === 'string' ? row['tag'] : 'rumour',
      sourceTag:
        typeof row['sourceTag'] === 'string'
          ? row['sourceTag']
          : 'unknown speaker',
      ...(reliability === undefined ? {} : { reliability }),
      ...(typeof row['observedDay'] === 'number'
        ? { heardDay: row['observedDay'] }
        : {}),
      ...(typeof row['claimAgeDays'] === 'number'
        ? { claimAgeDays: row['claimAgeDays'] }
        : {}),
      stale: row['stale'] === true,
      ...(typeof claim['subjectId'] === 'string' &&
      typeof claim['direction'] === 'string' &&
      typeof from['day'] === 'number' &&
      typeof to['day'] === 'number'
        ? {
            claim: {
              subjectId: claim['subjectId'],
              direction: claim['direction'],
              fromDay: from['day'],
              toDay: to['day'],
            },
          }
        : {}),
      trackRecord:
        typeof row['trackRecord'] === 'string' ? row['trackRecord'] : 'unknown',
    };
  });
}

/** Word and glyph for a published reliability band; never colour alone. */
function reliabilityBand(band: number): {
  readonly word: string;
  readonly dots: string;
} {
  if (band >= 0.7) return { word: 'usually right', dots: '●●●' };
  if (band >= 0.55) return { word: 'often right', dots: '●●○' };
  if (band >= 0.45) return { word: 'hit or miss', dots: '●○○' };
  if (band >= 0.35) return { word: 'often wrong', dots: '○○' };
  return { word: 'guessy', dots: '○' };
}

/** Plain-language reading of a subscription's published noise multiplier. */
function noiseBandWord(multiplier: number): string {
  if (multiplier < 1) return 'clearer';
  if (multiplier > 1) return 'noisier';
  return 'standard';
}

const RUMOUR_INSPECT: Record<
  string,
  { readonly label: string; readonly tool: string }
> = {
  price: { label: 'Inspect the market', tool: 'get_market_prices' },
  local_yield: { label: 'Inspect the fields', tool: 'get_fields' },
  weather_claim: { label: 'Inspect the fields', tool: 'get_fields' },
  elevator_queue: { label: 'Inspect the elevator', tool: 'get_elevator_slots' },
  contractor_availability: {
    label: 'Inspect contractors',
    tool: 'get_contractor_market',
  },
  land_equipment_sale: {
    label: 'Inspect land auctions',
    tool: 'get_land_auctions',
  },
  programme_deadline: { label: 'Inspect programs', tool: 'get_programs' },
};

interface FlagRow {
  readonly flagId: string;
  readonly sourceEventId?: string;
  readonly reduction?: number;
  readonly appliesTo?: string;
  readonly expiresDay?: number;
}

function flagRows(information: Record<string, unknown>): FlagRow[] {
  const raw = information['knowledgeFlags'];
  if (!Array.isArray(raw)) return [];
  return raw.map(asRecord).map((row) => {
    const expiresAt = asRecord(row['expiresAt']);
    const expiresDay =
      typeof row['expiresAt'] === 'number'
        ? row['expiresAt']
        : typeof expiresAt['day'] === 'number'
          ? expiresAt['day']
          : undefined;
    return {
      flagId: typeof row['flagId'] === 'string' ? row['flagId'] : 'flag',
      ...(typeof row['sourceEventId'] === 'string'
        ? { sourceEventId: row['sourceEventId'] }
        : {}),
      ...(typeof row['reduction'] === 'number'
        ? { reduction: row['reduction'] }
        : {}),
      ...(typeof row['appliesTo'] === 'string'
        ? { appliesTo: row['appliesTo'] }
        : {}),
      ...(expiresDay === undefined ? {} : { expiresDay }),
    };
  });
}

interface EventRow {
  readonly eventId: string;
  readonly phase?: string;
  readonly ownerHours?: number;
  readonly feeCents?: number;
  readonly flagId?: string;
  readonly flagReduction?: number;
  readonly alreadyAttended: boolean;
}

function eventRows(information: Record<string, unknown>): EventRow[] {
  const raw = information['eventOffers'];
  if (!Array.isArray(raw)) return [];
  return raw.map(asRecord).map((row, index) => ({
    eventId:
      typeof row['eventId'] === 'string' ? row['eventId'] : `event-${index}`,
    ...(typeof row['phase'] === 'string' ? { phase: row['phase'] } : {}),
    ...(typeof row['ownerHours'] === 'number'
      ? { ownerHours: row['ownerHours'] }
      : {}),
    ...(typeof row['feeCents'] === 'number'
      ? { feeCents: row['feeCents'] }
      : {}),
    ...(typeof row['flagId'] === 'string' ? { flagId: row['flagId'] } : {}),
    ...(typeof row['flagReduction'] === 'number'
      ? { flagReduction: row['flagReduction'] }
      : {}),
    alreadyAttended: row['alreadyAttended'] === true,
  }));
}

interface FieldRiskRow {
  readonly fieldId: string;
  readonly chips: readonly RiskChip[];
}

function fieldRiskRows(fields: readonly unknown[]): FieldRiskRow[] {
  return fields.flatMap((raw) => {
    const field = asRecord(raw);
    const fieldId =
      typeof field['id'] === 'string'
        ? field['id']
        : typeof field['fieldId'] === 'string'
          ? field['fieldId']
          : undefined;
    const chips = fieldRisk(field);
    return fieldId === undefined || chips.length === 0
      ? []
      : [{ fieldId, chips }];
  });
}

function TownBoard({
  information,
  fields,
  session,
  actions,
  onOpenAction,
}: {
  readonly information: Record<string, unknown>;
  readonly fields: readonly unknown[];
  readonly session: {
    readonly day: number;
    readonly phase: string;
    readonly cashCents: number;
  };
  readonly actions: DeskProps['actions'];
  readonly onOpenAction: DeskProps['onOpenAction'];
}) {
  const [showAll, setShowAll] = useState(false);
  const [order, setOrder] = useState<'band' | 'briefing'>('band');
  const town = townRumourRows(information);
  const flags = flagRows(information);
  const events = eventRows(information);
  const orderedEvents = [...events].sort(
    (left, right) => phaseRank(left.phase) - phaseRank(right.phase),
  );
  const fieldRisks = fieldRiskRows(fields);
  const attendAction = actions.find(
    (action) => action.toolName === 'attend_event',
  );
  const sortedTown =
    order === 'briefing'
      ? town
      : [...town].sort(
          (left, right) => (right.reliability ?? -1) - (left.reliability ?? -1),
        );
  const visibleTown = showAll ? sortedTown : sortedTown.slice(0, 3);
  const speakers = new Map<string, TownRumourRow[]>();
  for (const row of town) {
    const list = speakers.get(row.sourceTag) ?? [];
    list.push(row);
    speakers.set(row.sourceTag, list);
  }
  return (
    <Card>
      <CardHeader>
        <CardTitle>Town board</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-xs text-muted-foreground">
          Reliability is based on past rumours for this kind of tip, not a
          promise. Tags are published bands, never a hidden draw.
        </p>
        <div className="flex flex-wrap items-center gap-1.5">
          <span className={HEADING}>Order</span>
          <Button
            size="sm"
            variant={order === 'band' ? 'secondary' : 'outline'}
            aria-pressed={order === 'band'}
            onClick={() => setOrder('band')}
          >
            Most reliable first
          </Button>
          <Button
            size="sm"
            variant={order === 'briefing' ? 'secondary' : 'outline'}
            aria-pressed={order === 'briefing'}
            onClick={() => setOrder('briefing')}
          >
            Board order
          </Button>
          <span className="text-xs text-muted-foreground">
            The order is the published band, not a measured hit rate.
          </span>
        </div>
        {town.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            The town is quiet today. Check the event calendar, or read the board
            tomorrow morning.
          </p>
        ) : (
          <ul className="space-y-1.5">
            {visibleTown.map((row) => {
              const band =
                row.reliability === undefined
                  ? undefined
                  : reliabilityBand(row.reliability);
              const route = RUMOUR_INSPECT[row.tag];
              const routeAction =
                route === undefined
                  ? undefined
                  : actions.find((action) => action.toolName === route.tool);
              return (
                <li
                  key={row.id}
                  className="rounded border border-dashed p-1.5 text-xs"
                  aria-label={`${row.sourceTag}, ${row.tag} rumour, ${band?.word ?? 'reliability not published'}, ${row.claimAgeDays === undefined ? 'age not published' : `${row.claimAgeDays} days old`}${row.claim === undefined ? '' : `, claim: ${subjectLabel(row.claim.subjectId)} ${row.claim.direction}`}`}
                >
                  <div className="flex flex-wrap items-baseline gap-2">
                    <span className="font-medium">
                      {titleCase(row.sourceTag)}
                    </span>
                    <Badge variant="outline">{titleCase(row.tag)}</Badge>
                    {band === undefined || row.reliability === undefined ? (
                      <Badge variant="outline">reliability not published</Badge>
                    ) : (
                      <>
                        <span>
                          <span aria-hidden>{band.dots}</span> {band.word}
                        </span>
                        <Badge variant="secondary">
                          {Math.round(row.reliability * 100)}% published band
                          (sample size not published)
                        </Badge>
                      </>
                    )}
                    {row.heardDay === undefined ? null : (
                      <span className="text-muted-foreground">
                        heard day {row.heardDay}
                      </span>
                    )}
                    {row.claimAgeDays === undefined ? null : (
                      <span className="text-muted-foreground">
                        {row.claimAgeDays === 0
                          ? 'claim is fresh'
                          : `claim about ${row.claimAgeDays} days old`}
                      </span>
                    )}
                    {row.stale ? (
                      <Badge variant="destructive">
                        older than the phase it describes
                      </Badge>
                    ) : null}
                  </div>
                  {row.claim === undefined ? null : (
                    <p>
                      Word is {subjectLabel(row.claim.subjectId)} may go{' '}
                      {row.claim.direction} between day {row.claim.fromDay} and
                      day {row.claim.toDay}. It is a rumour, not a quote.
                    </p>
                  )}
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-muted-foreground">
                    <span>
                      {row.trackRecord === 'not-recorded'
                        ? 'No outcome has been recorded for this speaker yet, so there is no hit rate to show - the tag is the published band for this kind of tip.'
                        : `Track record published by the engine: ${row.trackRecord}.`}
                    </span>
                    {row.trackRecord === 'not-recorded' ? (
                      <Badge variant="outline">hit rate not published</Badge>
                    ) : null}
                    {route === undefined || routeAction === undefined ? null : (
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={!routeAction.available}
                        title={routeAction.reason ?? routeAction.description}
                        onClick={() => onOpenAction(routeAction.id)}
                      >
                        {route.label}
                      </Button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        {town.length > 3 ? (
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setShowAll((value) => !value)}
          >
            {showAll ? 'Show fewer' : `Show all ${town.length}`}
          </Button>
        ) : null}

        <div>
          <h3 className={HEADING}>Speakers</h3>
          {speakers.size === 0 ? (
            <p className="text-xs text-muted-foreground">
              No speaker is published on the board.
            </p>
          ) : speakers.size === 1 ? (
            <p className="text-xs text-muted-foreground">
              The whole town board is one voice today (
              {titleCase([...speakers.keys()][0] ?? 'unknown')}), so independent
              agreement between speakers cannot be shown.
            </p>
          ) : (
            <ul className="space-y-1 text-xs">
              {[...speakers.entries()].map(([speaker, rows]) => (
                <li
                  key={speaker}
                  className="flex flex-wrap items-baseline gap-2"
                >
                  <span className="font-medium">{titleCase(speaker)}</span>
                  {rows.map((row) => (
                    <span key={row.id} className="text-muted-foreground">
                      {titleCase(row.tag)}
                      {row.reliability === undefined
                        ? ' - band not published'
                        : ` - ${reliabilityBand(row.reliability).word}`}
                    </span>
                  ))}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div>
          <h3 className={HEADING}>Event calendar</h3>
          <p className="mb-1 text-xs">
            What you already know:{' '}
            {flags.length === 0
              ? 'no knowledge flags yet.'
              : `${flags.length} flag${flags.length === 1 ? '' : 's'} - ${flags.map((flag) => titleCase(flag.flagId)).join(', ')}.`}
          </p>
          {events.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              No events are published for this town.
            </p>
          ) : (
            <ul className="flex flex-wrap gap-1.5">
              {orderedEvents.map((event, index) => {
                const priorPhase =
                  index === 0 ? undefined : orderedEvents[index - 1]?.phase;
                const showGroup = index === 0 || priorPhase !== event.phase;
                const eventKey = attendAction?.propertyKeys.find((entry) =>
                  /event/i.test(entry),
                );
                const phaseMismatch =
                  event.phase !== undefined && event.phase !== session.phase;
                const shortCash =
                  event.feeCents !== undefined &&
                  event.feeCents > session.cashCents;
                const blockedReason = event.alreadyAttended
                  ? 'already attended'
                  : phaseMismatch
                    ? `needs the ${event.phase} phase - this session is in ${session.phase}`
                    : shortCash
                      ? `fee ${money(event.feeCents ?? 0)} is more than cash on hand ${money(session.cashCents)}`
                      : undefined;
                return (
                  <li
                    key={event.eventId}
                    className="rounded border px-2 py-1 text-xs"
                  >
                    {showGroup ? (
                      <p className="mb-1 w-full text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                        {event.phase ?? 'Anytime'}
                      </p>
                    ) : null}
                    <div className="flex flex-wrap items-baseline gap-2">
                      <span className="font-medium">
                        {titleCase(event.eventId)}
                      </span>
                      {event.phase === undefined ? null : (
                        <Badge variant="outline">{event.phase}</Badge>
                      )}
                      {event.ownerHours === undefined ? null : (
                        <span className="tabular-nums">
                          {event.ownerHours} h
                        </span>
                      )}
                      {event.feeCents === undefined ? null : (
                        <span className="tabular-nums">
                          {event.feeCents === 0
                            ? 'free'
                            : money(event.feeCents)}
                        </span>
                      )}
                      {event.alreadyAttended ? (
                        <Badge variant="secondary">attended</Badge>
                      ) : null}
                      {blockedReason === undefined ? (
                        <Badge variant="outline">phase and fee check out</Badge>
                      ) : (
                        <Badge variant="destructive">
                          cannot attend: {blockedReason}
                        </Badge>
                      )}
                    </div>
                    <p className="text-muted-foreground">
                      {event.flagId === undefined
                        ? 'Grants no knowledge flag.'
                        : `Grants the ${titleCase(event.flagId)} flag${
                            event.flagReduction === undefined
                              ? ''
                              : ` (advice band −${Math.round(event.flagReduction * 100)}%)`
                          }.`}
                    </p>
                    {attendAction === undefined ? null : (
                      <Button
                        size="sm"
                        variant="outline"
                        className="mt-1"
                        disabled={
                          event.alreadyAttended ||
                          blockedReason !== undefined ||
                          !attendAction.available
                        }
                        title={
                          blockedReason ??
                          attendAction.reason ??
                          attendAction.description
                        }
                        onClick={() =>
                          onOpenAction(
                            attendAction.id,
                            eventKey === undefined
                              ? {}
                              : { [eventKey]: event.eventId },
                          )
                        }
                      >
                        {event.alreadyAttended ? 'Already attended' : 'Attend'}
                      </Button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
          <p className="mt-1 text-[10px] text-muted-foreground">
            Phase and fee are checked against this session before you commit.
            Owner hours left are not published, so an event is never blocked on
            hours here. The exact flag is the event&apos;s published grant, not
            a guarantee about a specific number.
          </p>
        </div>

        <div>
          <h3 className={HEADING}>Knowledge-flag shelf</h3>
          {flags.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              No knowledge flags yet. Attend an event to earn one.
            </p>
          ) : (
            <ul className="flex flex-wrap gap-1.5">
              {flags.map((flag) => (
                <li
                  key={flag.flagId}
                  className="rounded border px-2 py-1 text-xs"
                >
                  <div className="flex flex-wrap items-baseline gap-2">
                    <span className="font-medium">
                      {titleCase(flag.flagId)}
                    </span>
                    {flag.sourceEventId === undefined ? null : (
                      <span className="text-muted-foreground">
                        from {titleCase(flag.sourceEventId)}
                      </span>
                    )}
                    {flag.reduction === undefined ? (
                      <Badge variant="outline">effect not published</Badge>
                    ) : (
                      <Badge variant="secondary">
                        advice band −{Math.round(flag.reduction * 100)}%
                      </Badge>
                    )}
                    <span className="text-muted-foreground">
                      {flag.expiresDay === undefined
                        ? 'no expiry date'
                        : `expires day ${flag.expiresDay}`}
                    </span>
                  </div>
                  <p className="text-muted-foreground">
                    {flag.appliesTo === 'advice-fidelity'
                      ? 'Tightens the published error band of advice reads. It does not change a field risk band.'
                      : 'Where this flag applies is not published.'}
                  </p>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-1 text-[10px] text-muted-foreground">
            A rumour with no recorded outcome stays open, never a hit.
          </p>
        </div>

        <div>
          <h3 className={HEADING}>Field risk</h3>
          {fieldRisks.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              No field risk is published yet.
            </p>
          ) : (
            <ul className="space-y-0.5 text-xs">
              {fieldRisks.map((row) => (
                <li
                  key={row.fieldId}
                  className="flex flex-wrap items-baseline gap-2"
                >
                  <span title={row.fieldId}>
                    {titleCase(row.fieldId.replaceAll('_', ' '))}
                  </span>
                  {row.chips.map((chip) => (
                    <Badge
                      key={chip.id}
                      variant={
                        chip.tone === 'danger' ? 'destructive' : 'outline'
                      }
                    >
                      {chip.label}: {chip.value}
                    </Badge>
                  ))}
                </li>
              ))}
            </ul>
          )}
          <p className="mt-1 text-[10px] text-muted-foreground">
            Flags that could apply to a field: none published. No knowledge flag
            changes these bands today: flags tighten the published error band of
            advice reads only. A flag-adjusted field risk is not published.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

export function InfoDesk({
  context,
  actions,
  onOpenAction,
  defaultTab = 'inbox',
}: DeskProps & {
  readonly defaultTab?: 'inbox' | 'notebook' | 'sources' | 'skill' | 'settings';
}) {
  const [query, setQuery] = useState('');
  const [hideQuiet, setHideQuiet] = useState(false);
  const [selected, setSelected] = useState<EntityRecordView | undefined>();
  const [adviceEvidence, setAdviceEvidence] = useState<
    AdviceSummary | undefined
  >();
  const infoRecords = context.records.filter((record) =>
    INFO_KIND.test(record.kind),
  );
  const needle = query.trim().toLowerCase();
  const shown = infoRecords
    .filter(
      (record) =>
        needle === '' ||
        record.id.toLowerCase().includes(needle) ||
        record.kind.toLowerCase().includes(needle) ||
        (record.label ?? '').toLowerCase().includes(needle),
    )
    .slice(0, 200);
  const grouped = new Map<string, EntityRecordView[]>();
  for (const record of shown) {
    const list = grouped.get(record.kind) ?? [];
    list.push(record);
    grouped.set(record.kind, list);
  }
  const fields = factsOf(selected?.fields);
  const liveMetrics =
    selected === undefined ? [] : liveMetricsFor(selected, context);
  const hints = selected === undefined ? [] : infoHints(selected, liveMetrics);
  const currentDay = context.session.day;
  const currentYearIndex = context.session.yearIndex ?? 0;
  const sensors = sensorRows(context.records, {
    yearIndex: context.session.yearIndex,
    day: currentDay,
  });
  const coverage = coverageMatrix(sensors, context.fields);
  const sensorCatalog = context.desks?.catalogues?.sensors ?? [];
  const information = asRecord(context.desks?.information);
  const plans = subscriptionPlans(information);
  const subscriptions = subscriptionStatus(
    context.records,
    currentDay,
    plans,
    currentYearIndex,
  );
  const expiring = subscriptions.filter(
    (row) => row.daysLeft !== undefined && row.daysLeft <= 14,
  );
  const adviceRows = adviceSummaries(information, context.records);
  const adviceExpiry = asRecord(information['adviceReadExpiry']);
  const expiringReadIds = Array.isArray(adviceExpiry['expiring'])
    ? adviceExpiry['expiring'].length
    : 0;
  const expiredReadIds = Array.isArray(adviceExpiry['expired'])
    ? adviceExpiry['expired'].length
    : 0;
  const consultRows = consultReplies(context.alerts);
  const pendingReads = pendingAdvice(information);
  const adviceSources = adviceSourceRows(information);
  const calibration = calibrationRows(adviceRows, adviceSources);
  const shownCalibration = hideQuiet
    ? calibration.filter((row) => row.reads > 0)
    : calibration;
  const coveredSourceIds = Array.isArray(information['coveredSourceIds'])
    ? information['coveredSourceIds'].filter(
        (sourceId): sourceId is string => typeof sourceId === 'string',
      )
    : [];
  const subscribeAction = actions.find(
    (action) => action.toolName === 'subscribe',
  );
  const reportDays = reportDaysOf(
    context.records,
    asRecord(context.desks?.marketReport),
  );
  const skills = forecastSkill(context.records);
  // The forecast form accepts this variable set; the audit must name the ones
  // that were never scored instead of silently listing only recorded topics.
  const forecastVariables =
    fieldHintFor('submit_forecast', 'variable')?.options ?? [];
  const scoredTopics = new Set(
    skills.flatMap((row) => [row.topic.toLowerCase()]),
  );
  const unscoredVariables = forecastVariables.filter(
    (option) =>
      !scoredTopics.has(option.value.toLowerCase()) &&
      !scoredTopics.has(option.label.toLowerCase()),
  );
  const variableLabel = (topic: string): string =>
    forecastVariables.find(
      (option) =>
        option.value.toLowerCase() === topic.toLowerCase() ||
        option.label.toLowerCase() === topic.toLowerCase(),
    )?.label ?? titleCase(topic);
  const trials = stripTrial(context.records);
  const residualCents = context.records.reduce((total, record) => {
    let sum = total;
    for (const [key, value] of Object.entries(record.fields ?? {})) {
      if (
        /residualCents|navResidualCents/i.test(key) &&
        typeof value === 'number'
      ) {
        sum += value;
      }
    }
    return sum;
  }, 0);
  const hasResidual = context.records.some((record) =>
    Object.entries(record.fields ?? {}).some(
      ([key, value]) =>
        /residualCents|navResidualCents/i.test(key) &&
        typeof value === 'number',
    ),
  );
  const bandRows =
    selected !== undefined &&
    /sensor|station|probe|field|soil|weather|test/i.test(selected.kind)
      ? readBands(selected.fields)
      : [];
  const quickActions = actions
    .filter((action) =>
      INFO_TOOL.test(
        `${action.toolName} ${action.label} ${action.description}`,
      ),
    )
    .sort(
      (left, right) =>
        Number(right.available) - Number(left.available) ||
        left.label.localeCompare(right.label),
    )
    .slice(0, 14);
  const infoTerms = [
    'rumour',
    'reliability-band',
    'knowledge-flag',
    'town-event',
    'advisory',
  ]
    .map((id) => GLOSSARY.find((term) => term.id === id))
    .filter((term): term is (typeof GLOSSARY)[number] => term !== undefined);
  const standing = asRecord(information['standing']);
  const standingBand =
    typeof standing['standing'] === 'string' ? standing['standing'] : undefined;

  return (
    <div className="space-y-4">
      {standingBand === undefined ? null : (
        <p className="flex flex-wrap items-baseline gap-2 text-[11px] text-muted-foreground">
          <span className="uppercase tracking-wide">Advisor standing</span>
          <Badge
            variant={
              standingBand === 'good'
                ? 'secondary'
                : standingBand === 'poor'
                  ? 'destructive'
                  : 'outline'
            }
          >
            {titleCase(standingBand)}
          </Badge>
          {typeof standing['cashCents'] === 'number' ? (
            <span className="tabular-nums">
              cash {money(standing['cashCents'])}
            </span>
          ) : null}
          {typeof standing['debtCents'] === 'number' ? (
            <span className="tabular-nums">
              debt {money(standing['debtCents'])}
            </span>
          ) : null}
          {typeof standing['operatingLineCents'] === 'number' ? (
            <span className="tabular-nums">
              line {money(standing['operatingLineCents'])}
            </span>
          ) : null}
          <span>
            A weaker band widens the cash-guidance precision band the engine
            publishes.
          </span>
        </p>
      )}
      {infoTerms.length === 0 ? null : (
        <p className="flex flex-wrap items-baseline gap-1.5 text-[10px] text-muted-foreground">
          <span className="uppercase tracking-wide">Glossary</span>
          {infoTerms.map((term) => (
            <span
              key={term.id}
              className="rounded bg-muted px-1.5 py-0.5"
              title={term.definition}
            >
              {term.term}
            </span>
          ))}
        </p>
      )}

      <Tabs defaultValue={defaultTab} className="space-y-3">
        <TabsList variant="line">
          <TabsTrigger value="inbox">Inbox</TabsTrigger>
          <TabsTrigger value="notebook">Notebook</TabsTrigger>
          <TabsTrigger value="sources">Sources &amp; plans</TabsTrigger>
          <TabsTrigger value="skill">Skill &amp; value</TabsTrigger>
          <TabsTrigger value="settings">Desk settings</TabsTrigger>
        </TabsList>
        <TabsContent value="notebook" className="space-y-4">
          <MemoryNotebook
            memory={context.desks?.memory}
            day={context.session.day}
            yearIndex={context.session.yearIndex}
            actions={actions}
            onOpenAction={onOpenAction}
          />
        </TabsContent>
        <TabsContent value="settings" className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {CHIPS.map((chip) => (
              <div key={chip.label} className="rounded border px-3 py-1.5">
                <p className="text-[11px] uppercase tracking-wide text-muted-foreground">
                  {chip.label}
                </p>
                <p className="text-lg font-semibold tabular-nums">
                  {infoRecords.filter((r) => chip.pattern.test(r.kind)).length}
                </p>
              </div>
            ))}
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Information records</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <Input
                  aria-label="Search information records"
                  placeholder="Search sensors, subscriptions, forecasts…"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                />
                {grouped.size === 0 ? (
                  <p className="py-4 text-center text-sm text-muted-foreground">
                    No information records match.
                  </p>
                ) : (
                  <div className="max-h-96 space-y-3 overflow-auto">
                    {[...grouped.entries()].map(([kind, entries]) => (
                      <div key={kind}>
                        <h3 className={HEADING}>
                          {titleCase(kind)} ({entries.length})
                        </h3>
                        <ul className="space-y-0.5">
                          {entries.map((record) => {
                            const active =
                              selected?.kind === record.kind &&
                              selected.id === record.id;
                            return (
                              <li key={`${record.kind}:${record.id}`}>
                                <button
                                  type="button"
                                  aria-pressed={active}
                                  onClick={() => setSelected(record)}
                                  className={`flex w-full flex-wrap items-baseline gap-2 rounded px-2 py-1 text-left text-xs hover:bg-muted ${
                                    active ? 'bg-muted' : ''
                                  }`}
                                >
                                  <span title={record.id}>
                                    {record.label ??
                                      titleCase(record.id.replaceAll('_', ' '))}
                                  </span>
                                  {record.label === undefined ? null : (
                                    <span className="text-muted-foreground">
                                      {titleCase(
                                        record.id.replaceAll('_', ' '),
                                      )}
                                    </span>
                                  )}
                                  {(() => {
                                    if (!/forecast/i.test(record.kind)) {
                                      return null;
                                    }
                                    const topic =
                                      typeof record.fields?.['topic'] ===
                                      'string'
                                        ? record.fields['topic']
                                        : record.kind;
                                    const skill = skills.find(
                                      (row) => row.topic === topic,
                                    );
                                    if (skill === undefined) return null;
                                    return (
                                      <span className="ml-auto text-[10px] tabular-nums text-muted-foreground">
                                        {skill.resolved}/{skill.forecasts}{' '}
                                        resolved
                                      </span>
                                    );
                                  })()}
                                </button>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Record details</CardTitle>
              </CardHeader>
              <CardContent>
                {selected === undefined ? (
                  <p className="text-sm text-muted-foreground">
                    Select a sensor, subscription, forecast, trial or
                    consultation on the left to see its details.
                  </p>
                ) : (
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant="outline">{selected.kind}</Badge>
                      <span title={selected.id}>
                        {selected.label ??
                          titleCase(selected.id.replaceAll('_', ' '))}
                      </span>
                      <Button
                        size="sm"
                        variant="outline"
                        className="ml-auto"
                        aria-label={`Copy record reference ${selected.id}`}
                        onClick={() => {
                          void navigator.clipboard?.writeText(selected.id);
                        }}
                      >
                        Copy reference
                      </Button>
                    </div>
                    {selected.detail === undefined ? null : (
                      <p className="text-xs text-muted-foreground">
                        {selected.detail}
                      </p>
                    )}
                    {fields.length === 0 ? (
                      <p className="text-xs text-muted-foreground">
                        No scalar fields recorded.
                      </p>
                    ) : (
                      <FieldList entries={fields} />
                    )}
                    {liveMetrics.length === 0 ? null : (
                      <div>
                        <h4 className={HEADING}>Live status</h4>
                        <FieldList entries={liveMetrics} />
                      </div>
                    )}
                    {(() => {
                      if (!/forecast/i.test(selected.kind)) return null;
                      const topic =
                        typeof selected.fields?.['topic'] === 'string'
                          ? selected.fields['topic']
                          : selected.kind;
                      const skill = skills.find((row) => row.topic === topic);
                      if (skill === undefined) return null;
                      return (
                        <p className="rounded border px-2 py-1 text-xs">
                          <span className="font-medium">
                            Forecast skill for {titleCase(topic)}:
                          </span>{' '}
                          {skill.resolved} of {skill.forecasts} resolved
                          {skill.error === undefined
                            ? ''
                            : ` · mean error ${skill.error}`}
                          . A small sample is noisy; one good forecast does not
                          prove skill.
                        </p>
                      );
                    })()}
                    {bandRows.length === 0 ? null : (
                      <div>
                        <h4 className={HEADING}>Read bands</h4>
                        <table className="w-full text-xs">
                          <caption className="sr-only">
                            Numeric readings with their published bands
                          </caption>
                          <thead>
                            <tr className="border-b text-left text-muted-foreground">
                              <th scope="col" className="py-1 font-medium">
                                Analyte
                              </th>
                              <th
                                scope="col"
                                className="py-1 text-right font-medium"
                              >
                                Value
                              </th>
                              <th
                                scope="col"
                                className="py-1 text-right font-medium"
                              >
                                Band
                              </th>
                              <th scope="col" className="py-1 font-medium">
                                Status
                              </th>
                            </tr>
                          </thead>
                          <tbody>
                            {bandRows.map((row, index) => (
                              <tr
                                key={`${row.analyte}-${index}`}
                                className="border-t border-border/50"
                              >
                                <th
                                  scope="row"
                                  className="py-1 text-left font-normal"
                                >
                                  {row.analyte}
                                </th>
                                <td className="py-1 text-right tabular-nums">
                                  {row.value}
                                  {row.unit === '' ? '' : ` ${row.unit}`}
                                </td>
                                <td className="py-1 text-right tabular-nums">
                                  {bandText(row.band)}
                                </td>
                                <td className="py-1">{row.status}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                    <div>
                      <h4 className={HEADING}>What this means</h4>
                      <ul className="space-y-0.5 text-xs">
                        {hints.map((hint, index) => (
                          <li key={`${hint}-${index}`}>{hint}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>
        <TabsContent value="sources" className="space-y-4">
          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>My sensors</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {sensors.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    No sensors installed. Buy one from the Shop when a read
                    needs to be tighter.
                  </p>
                ) : (
                  <div className="max-h-64 overflow-auto">
                    <table className="w-full text-xs">
                      <caption className="pb-1 text-left text-[10px] uppercase tracking-wide text-muted-foreground">
                        Installed devices
                      </caption>
                      <thead>
                        <tr className="border-b text-left text-muted-foreground">
                          <th scope="col" className="py-1 font-medium">
                            Field
                          </th>
                          <th scope="col" className="py-1 font-medium">
                            Kind
                          </th>
                          <th scope="col" className="py-1 font-medium">
                            Status
                          </th>
                          <th scope="col" className="py-1 font-medium">
                            Last read
                          </th>
                          <th
                            scope="col"
                            className="py-1 text-right font-medium"
                          >
                            Life left
                          </th>
                          <th scope="col" className="py-1 font-medium">
                            Noise
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {sensors.map((row) => (
                          <tr
                            key={`${row.kind}:${row.id}`}
                            className="border-t border-border/50"
                          >
                            <td className="py-1">
                              {row.fieldId ?? 'farm-wide'}
                            </td>
                            <td className="py-1">
                              <Badge variant="outline">{row.kind}</Badge>
                              <span className="ml-1 font-mono text-[10px] text-muted-foreground">
                                {row.id}
                              </span>
                            </td>
                            <td className="py-1">
                              {row.status ?? 'not reported'}
                            </td>
                            <td className="py-1 tabular-nums">
                              {row.lastRead ?? 'not published'}
                              {row.stale === true ? (
                                <Badge
                                  variant="destructive"
                                  className="ml-1"
                                  title={
                                    row.readAgeDays === undefined
                                      ? 'Stale reading'
                                      : `Stale reading: ${row.readAgeDays} days old`
                                  }
                                >
                                  stale
                                </Badge>
                              ) : null}
                            </td>
                            <td className="py-1 text-right tabular-nums">
                              {row.expired === true
                                ? 'expired'
                                : row.daysLeft === undefined
                                  ? row.lifetimeDays === undefined
                                    ? 'not published'
                                    : `${row.lifetimeDays} days`
                                  : `${row.daysLeft} days`}
                            </td>
                            <td className="py-1 tabular-nums">
                              {row.noiseMultiplier === undefined
                                ? 'not published'
                                : `×${row.noiseMultiplier}`}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
                {hasResidual ? (
                  <p className="text-xs text-muted-foreground">
                    Sensor residual in NAV: {money(residualCents)} · a device is
                    worth at most what you paid.
                  </p>
                ) : null}
                <div>
                  <h3 className={HEADING}>Sensor shelf</h3>
                  {sensorCatalog.length === 0 ? (
                    <p className="text-xs text-muted-foreground">
                      No sensor models are published for this farm.
                    </p>
                  ) : (
                    <table className="w-full text-xs">
                      <caption className="sr-only">
                        Sensor models with price, coverage and noise band
                      </caption>
                      <thead>
                        <tr className="border-b text-left text-muted-foreground">
                          <th scope="col" className="py-1 font-medium">
                            Model
                          </th>
                          <th
                            scope="col"
                            className="py-1 text-right font-medium"
                          >
                            Price
                          </th>
                          <th
                            scope="col"
                            className="py-1 text-right font-medium"
                          >
                            Coverage
                          </th>
                          <th
                            scope="col"
                            className="py-1 text-right font-medium"
                          >
                            Noise
                          </th>
                          <th
                            scope="col"
                            className="py-1 text-right font-medium"
                          >
                            Life
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {sensorCatalog.map((model) => (
                          <tr
                            key={model.id}
                            className="border-t border-border/50"
                          >
                            <td className="py-1">
                              <span className="font-medium">{model.name}</span>
                              <Badge variant="outline" className="ml-1">
                                {model.kind}
                              </Badge>
                            </td>
                            <td className="py-1 text-right tabular-nums">
                              {money(model.costCents)}
                            </td>
                            <td className="py-1 text-right tabular-nums">
                              {model.coverageAcres === null
                                ? 'farm-wide'
                                : `${model.coverageAcres} ac`}
                            </td>
                            <td className="py-1 text-right tabular-nums">
                              ×{model.noiseMultiplier}
                            </td>
                            <td className="py-1 text-right tabular-nums">
                              {model.lifetimeDays} days
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
                <div>
                  <h3 className={HEADING}>Coverage matrix</h3>
                  {coverage.length === 0 ? (
                    <p className="text-xs text-muted-foreground">
                      No fields to map sensor coverage against.
                    </p>
                  ) : (
                    <table className="w-full text-xs">
                      <caption className="sr-only">
                        Sensor kinds covering each field
                      </caption>
                      <thead>
                        <tr className="border-b text-left text-muted-foreground">
                          <th scope="col" className="py-1 font-medium">
                            Field
                          </th>
                          <th scope="col" className="py-1 font-medium">
                            Covered by
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {coverage.map((row) => (
                          <tr
                            key={row.fieldId}
                            className="border-t border-border/50"
                          >
                            <th
                              scope="row"
                              className="py-1 text-left font-normal"
                            >
                              {row.fieldId}
                            </th>
                            <td className="py-1">
                              {row.kinds.length === 0
                                ? 'no sensor'
                                : row.kinds.join(', ')}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
                <div>
                  <h3 className={HEADING}>Subscription shelf</h3>
                  {plans.length === 0 ? (
                    <p className="text-xs text-muted-foreground">
                      No subscription plans are published for this farm.
                    </p>
                  ) : (
                    <ul className="mb-2 flex flex-wrap gap-1.5">
                      {plans.map((plan) => {
                        const owned = subscriptions.some(
                          (row) => row.id === plan.id && row.active,
                        );
                        const renewable = subscriptions.some(
                          (row) =>
                            row.id === plan.id &&
                            row.daysLeft !== undefined &&
                            row.daysLeft <= 14,
                        );
                        return (
                          <li
                            key={plan.id}
                            className="rounded border px-2 py-1 text-xs"
                          >
                            <div className="flex flex-wrap items-baseline gap-2">
                              <span className="font-medium">
                                {titleCase(plan.id)}
                              </span>
                              {owned ? (
                                <Badge variant="secondary">active</Badge>
                              ) : null}
                              <span className="tabular-nums">
                                {money(plan.costCents)}
                              </span>
                              <span className="text-muted-foreground">
                                {plan.durationDays > 0
                                  ? `${plan.durationDays}-day term`
                                  : 'term not published'}
                              </span>
                            </div>
                            <p className="text-muted-foreground">
                              <span
                                title={`noise multiplier ${plan.noiseMultiplier}`}
                              >
                                {noiseBandWord(plan.noiseMultiplier)} advice
                                band
                              </span>
                              {plan.expectedNoiseMultiplier ===
                              undefined ? null : (
                                <>
                                  {' · '}
                                  <span
                                    title={`expected combined noise multiplier ${plan.expectedNoiseMultiplier}`}
                                  >
                                    expected band ×
                                    {plan.expectedNoiseMultiplier}
                                    {plan.expectedNoiseReductionPct ===
                                    undefined
                                      ? ''
                                      : ` (−${plan.expectedNoiseReductionPct}%)`}
                                  </span>
                                </>
                              )}
                              {' · '}
                              {plan.lagReductionDays === undefined
                                ? 'lag reduction not published'
                                : plan.lagReductionDays === 0
                                  ? 'does not shorten advice lag'
                                  : `shortens covered advice lag by ${plan.lagReductionDays} day${plan.lagReductionDays === 1 ? '' : 's'}`}
                              {plan.coveredSourceIds.length === 0
                                ? ''
                                : ` · covers ${plan.coveredSourceIds
                                    .map((sourceId) => titleCase(sourceId))
                                    .join(', ')}`}
                            </p>
                            {subscribeAction === undefined ? null : (
                              <Button
                                size="sm"
                                variant="outline"
                                className="mt-1"
                                disabled={
                                  (owned && !renewable) ||
                                  !subscribeAction.available
                                }
                                title={
                                  subscribeAction.reason ??
                                  subscribeAction.description
                                }
                                onClick={() => {
                                  const key = subscribeAction.propertyKeys.find(
                                    (entry) =>
                                      /^subscription(_id|Id)?$/i.test(entry),
                                  );
                                  onOpenAction(
                                    subscribeAction.id,
                                    key === undefined ? {} : { [key]: plan.id },
                                  );
                                }}
                              >
                                Subscribe
                              </Button>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  )}
                  <h3 className={HEADING}>Your subscriptions</h3>
                  {subscriptions.length === 0 ? (
                    <p className="text-xs text-muted-foreground">
                      No subscriptions on record. A plan waives covered visit
                      fees and shortens advice lag while it lasts.
                    </p>
                  ) : (
                    <>
                      {expiring.length === 0 ? null : (
                        <div
                          role="status"
                          className="mb-1 rounded border border-warning/40 bg-warning/10 px-2 py-1 text-xs"
                        >
                          {expiring
                            .map((row) => {
                              const left = row.daysLeft;
                              const expiry =
                                row.expiresDay === undefined
                                  ? ''
                                  : row.expiresYearIndex === undefined
                                    ? ` on day ${row.expiresDay}`
                                    : ` on day ${row.expiresDay} of year ${row.expiresYearIndex + 1}`;
                              if (left === undefined) return '';
                              return left < 0
                                ? `${titleCase(row.id.replaceAll('_', ' '))} expired${expiry}.`
                                : `${titleCase(row.id.replaceAll('_', ' '))} expires in ${left} days${expiry}.`;
                            })
                            .join(' ')}{' '}
                          Buy it again from the subscription shelf before
                          covered reads lose the fee waiver and lag reduction.
                        </div>
                      )}
                      <ul className="flex flex-wrap gap-1.5">
                        {subscriptions.map((row) => (
                          <li
                            key={row.id}
                            className="rounded border px-2 py-1 text-xs"
                          >
                            <span title={row.id}>
                              {titleCase(row.id.replaceAll('_', ' '))}
                            </span>
                            <span className="ml-2 text-muted-foreground">
                              {row.term === undefined
                                ? 'term not published'
                                : `${row.term}-day term`}
                              {row.costCents === undefined
                                ? ''
                                : ` · ${money(row.costCents)} prepaid`}
                              {row.noiseMultiplier === undefined
                                ? ''
                                : ` · ${noiseBandWord(row.noiseMultiplier)} advice band`}
                            </span>
                            <span className="ml-2 tabular-nums">
                              {row.expiresDay === undefined
                                ? 'expiry not published'
                                : row.expiresYearIndex === undefined
                                  ? `day ${row.expiresDay}`
                                  : `day ${row.expiresDay} of year ${row.expiresYearIndex + 1}`}
                              {row.daysLeft === undefined
                                ? ''
                                : ` · ${row.daysLeft} days left`}
                            </span>
                            {row.lagReductionDays === undefined ||
                            row.lagReductionDays === 0 ? null : (
                              <span className="ml-2 text-muted-foreground">
                                −{row.lagReductionDays} day lag
                              </span>
                            )}
                            <Badge variant="outline" className="ml-2">
                              {row.expiresDay === undefined
                                ? 'term unpublished'
                                : row.active
                                  ? 'active'
                                  : 'expired'}
                            </Badge>
                            {subscriptionFreshness(row) === 'fresh' ? null : (
                              <Badge
                                variant={
                                  subscriptionFreshness(row) === 'expired'
                                    ? 'destructive'
                                    : 'outline'
                                }
                                className="ml-1"
                              >
                                {subscriptionFreshness(row)}
                              </Badge>
                            )}
                          </li>
                        ))}
                      </ul>
                    </>
                  )}
                </div>
                <div>
                  <h3 className={HEADING}>Source catalog</h3>
                  {adviceSources.length === 0 ? (
                    <p className="text-xs text-muted-foreground">
                      No advisor terms published.
                    </p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs">
                        <caption className="sr-only">
                          Advisor accuracy, bias, price and lag
                        </caption>
                        <thead>
                          <tr className="border-b text-left text-muted-foreground">
                            <th scope="col" className="py-1 font-medium">
                              Source
                            </th>
                            <th
                              scope="col"
                              className="py-1 text-right font-medium"
                            >
                              Accuracy
                            </th>
                            <th scope="col" className="py-1 font-medium">
                              Bias
                            </th>
                            <th
                              scope="col"
                              className="py-1 text-right font-medium"
                            >
                              Cost
                            </th>
                            <th
                              scope="col"
                              className="py-1 text-right font-medium"
                            >
                              Lag
                            </th>
                            <th
                              scope="col"
                              className="py-1 text-right font-medium"
                            >
                              Owner h
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {adviceSources.map((source) => (
                            <tr
                              key={source.id}
                              className="border-t border-border/50"
                            >
                              <th
                                scope="row"
                                className="py-1 text-left font-normal"
                              >
                                {titleCase(source.id)}{' '}
                                <span className="text-muted-foreground">
                                  ({source.kind})
                                </span>
                                {coveredSourceIds.includes(source.id) ? (
                                  <Badge variant="secondary" className="ml-1">
                                    covered
                                  </Badge>
                                ) : null}
                                {source.sellsRecommendation ? (
                                  <span className="ml-1 text-warning">
                                    sells what it recommends
                                  </span>
                                ) : null}
                              </th>
                              <td className="py-1 text-right tabular-nums">
                                {source.accuracy === undefined
                                  ? 'not published'
                                  : `${Math.round(source.accuracy * 100)}%`}
                              </td>
                              <td className="py-1">
                                {source.bias === undefined
                                  ? 'not published'
                                  : source.bias === 0
                                    ? 'neutral'
                                    : source.bias > 0
                                      ? `↑ optimistic +${source.bias}`
                                      : `↓ cautious ${source.bias}`}
                              </td>
                              <td className="py-1 text-right tabular-nums">
                                {source.costCents === undefined
                                  ? 'not published'
                                  : source.costCents === 0
                                    ? 'free'
                                    : money(source.costCents)}
                              </td>
                              <td className="py-1 text-right tabular-nums">
                                {source.lagDays === undefined
                                  ? 'not published'
                                  : `${source.lagDays} d`}
                              </td>
                              <td className="py-1 text-right tabular-nums">
                                {source.ownerHours === undefined
                                  ? 'not published'
                                  : `${source.ownerHours} h`}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                  <p className="mt-1 text-[10px] text-muted-foreground">
                    Accuracy and bias are the source's published record, not a
                    guarantee. Last-heard day is not published.
                  </p>
                </div>
                <div>
                  <h3 className={HEADING}>Source calibration</h3>
                  <label className="mb-1 flex items-center gap-1.5 text-xs text-muted-foreground">
                    <input
                      type="checkbox"
                      checked={hideQuiet}
                      onChange={(event) => setHideQuiet(event.target.checked)}
                    />
                    Hide quiet sources (no reads yet)
                  </label>
                  {shownCalibration.length === 0 ? (
                    <p className="text-xs text-muted-foreground">
                      No calibration rows to show.
                    </p>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs">
                        <caption className="sr-only">
                          Per-source checked advice tips and mean absolute error
                        </caption>
                        <thead>
                          <tr className="border-b text-left text-muted-foreground">
                            <th scope="col" className="py-1 font-medium">
                              Source
                            </th>
                            <th
                              scope="col"
                              className="py-1 text-right font-medium"
                            >
                              Reads
                            </th>
                            <th
                              scope="col"
                              className="py-1 text-right font-medium"
                            >
                              Settled
                            </th>
                            <th
                              scope="col"
                              className="py-1 text-right font-medium"
                            >
                              In band
                            </th>
                            <th
                              scope="col"
                              className="py-1 text-right font-medium"
                            >
                              Mean abs error
                            </th>
                            <th
                              scope="col"
                              className="py-1 text-right font-medium"
                            >
                              Trust
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {shownCalibration.map((row) => (
                            <tr
                              key={row.sourceId}
                              className="border-t border-border/50"
                            >
                              <th
                                scope="row"
                                className="py-1 text-left font-normal"
                              >
                                {titleCase(row.sourceId)}
                                {row.reads === 0 ? (
                                  <Badge variant="outline" className="ml-1">
                                    quiet
                                  </Badge>
                                ) : null}
                              </th>
                              <td className="py-1 text-right tabular-nums">
                                {row.reads}
                              </td>
                              <td className="py-1 text-right tabular-nums">
                                {row.settled}
                              </td>
                              <td className="py-1 text-right tabular-nums">
                                {row.settled === 0
                                  ? 'n/a'
                                  : `${row.bandHits}/${row.settled}`}
                              </td>
                              <td className="py-1 text-right tabular-nums">
                                {row.meanAbsError === undefined
                                  ? 'not scored'
                                  : row.meanAbsError}
                              </td>
                              <td className="py-1 text-right tabular-nums">
                                {row.biasScore === undefined
                                  ? 'not published'
                                  : `${Math.round(row.biasScore * 100)}%`}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                  <p className="mt-1 text-[10px] text-muted-foreground">
                    Calibration counts only resolved advice reads; a quiet
                    source has no checked tips yet and is not scored as
                    accurate.
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
        <TabsContent value="inbox" className="space-y-4">
          <TownBoard
            information={information}
            fields={context.fields}
            session={context.session}
            actions={actions}
            onOpenAction={onOpenAction}
          />
          <Card>
            <CardHeader>
              <CardTitle>Advice inbox</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <h3 className={HEADING}>Consult replies</h3>
                {consultRows.length === 0 ? (
                  <p className="text-xs text-muted-foreground">
                    No specialist consultations on the books. Book one from the
                    quick actions below.
                  </p>
                ) : (
                  <ul className="space-y-1">
                    {consultRows.map((row) => (
                      <ConsultReplyCard
                        key={row.id}
                        row={row}
                        day={currentDay}
                        actions={actions}
                        onOpenAction={onOpenAction}
                      />
                    ))}
                  </ul>
                )}
              </div>
              <div role="region" aria-label="Advice reads">
                <h3 className={HEADING}>Advice reads</h3>
                {expiringReadIds === 0 && expiredReadIds === 0 ? null : (
                  <p className="text-[11px] text-muted-foreground">
                    {expiringReadIds} expiring soon · {expiredReadIds} expired
                    - expired reads stay in the engine record but are no longer
                    active.
                  </p>
                )}
                {adviceRows.length === 0 ? (
                  <p className="text-xs text-muted-foreground">
                    No active advice reads. Ask a source for advice to fill the
                    inbox.
                  </p>
                ) : (
                  <ul className="space-y-1">
                    {adviceRows.map((row) => (
                      <li
                        key={row.id}
                        className="rounded border border-dashed p-1.5 text-xs"
                      >
                        <div className="flex flex-wrap items-baseline gap-2">
                          <span title={row.sourceId} className="font-medium">
                            {row.sourceId === undefined
                              ? 'unknown source'
                              : titleCase(row.sourceId.replaceAll('_', ' '))}
                          </span>
                          <Badge variant="outline">
                            {row.topic === undefined
                              ? 'advice'
                              : subjectLabel(row.topic)}
                          </Badge>
                          {row.confidenceLabel === undefined ? null : (
                            <Badge variant="secondary">
                              {row.confidenceLabel} confidence in the estimate
                            </Badge>
                          )}
                          {row.questionFit === undefined ? null : (
                            <Badge variant="outline">
                              question fit: {row.questionFit}
                            </Badge>
                          )}
                          {row.ageDays === undefined ? null : (
                            <Badge
                              variant={
                                row.expiresDay !== undefined &&
                                expiryDaysLeft(
                                  row.expiresDay,
                                  row.expiresYearIndex,
                                  currentDay,
                                  currentYearIndex,
                                ) < 0
                                  ? 'destructive'
                                  : 'outline'
                              }
                            >
                              {row.ageDays === null
                                ? 'age unknown'
                                : `${row.ageDays}d old`}
                            </Badge>
                          )}
                          <span className="ml-auto text-[10px] uppercase text-muted-foreground">
                            estimate
                          </span>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setAdviceEvidence(row)}
                          >
                            Evidence
                          </Button>
                        </div>
                        <p>
                          {row.value === undefined
                            ? 'No value published'
                            : row.errorBand === undefined
                              ? `${row.value}${row.unit === undefined ? '' : ` ${row.unit}`} (error band not published)`
                              : `${row.value}${row.unit === undefined ? '' : ` ${row.unit}`} ± ${row.errorBand}`}
                        </p>
                        <p className="text-muted-foreground">
                          {row.expiresDay === undefined
                            ? 'Expiry not published'
                            : expiryText(
                                row.expiresDay,
                                row.expiresYearIndex,
                                currentDay,
                                currentYearIndex,
                              )}
                        </p>
                        {row.conflictOfInterest ? (
                          <p className="text-warning">
                            Advisor may profit from this.
                          </p>
                        ) : null}
                        <details className="mt-1">
                          <summary className="cursor-pointer text-muted-foreground">
                            Published detail
                          </summary>
                          <dl className="mt-1 grid grid-cols-2 gap-x-3 gap-y-0.5">
                            <dt className="text-muted-foreground">Made</dt>
                            <dd className="text-right tabular-nums">
                              {row.observedDay === undefined
                                ? 'day not published'
                                : dayWithYear(
                                    row.observedDay,
                                    row.observedYearIndex,
                                    currentYearIndex,
                                  )}
                            </dd>
                            <dt className="text-muted-foreground">Lag</dt>
                            <dd className="text-right tabular-nums">
                              {row.deliveredLagDays === undefined
                                ? row.lagDays === undefined
                                  ? 'not published'
                                  : `${row.lagDays} day${row.lagDays === 1 ? '' : 's'} behind the field`
                                : row.lagDays === undefined ||
                                    row.deliveredLagDays === row.lagDays
                                  ? `${row.deliveredLagDays} day${row.deliveredLagDays === 1 ? '' : 's'} behind the field`
                                  : `${row.deliveredLagDays} day${row.deliveredLagDays === 1 ? '' : 's'} delivered (list ${row.lagDays})`}
                            </dd>
                            <dt className="text-muted-foreground">
                              Fee charged
                            </dt>
                            <dd className="text-right tabular-nums">
                              {row.chargedCostCents === undefined
                                ? row.costCents === undefined
                                  ? 'not published'
                                  : `list ${money(row.costCents)}`
                                : row.chargedCostCents === 0
                                  ? row.costCents === undefined
                                    ? 'waived'
                                    : `waived (list ${money(row.costCents)})`
                                  : row.costCents === undefined ||
                                      row.chargedCostCents === row.costCents
                                    ? money(row.chargedCostCents)
                                    : `${money(row.chargedCostCents)} (list ${money(row.costCents)})`}
                            </dd>
                            <dt className="text-muted-foreground">Accuracy</dt>
                            <dd className="text-right tabular-nums">
                              {row.accuracy === undefined
                                ? 'not published'
                                : `${Math.round(row.accuracy * 100)}%`}
                            </dd>
                            <dt className="text-muted-foreground">Bias</dt>
                            <dd className="text-right tabular-nums">
                              {row.bias === undefined
                                ? 'not published'
                                : row.bias > 0
                                  ? `+${row.bias} (over-optimistic)`
                                  : row.bias < 0
                                    ? `${row.bias} (over-cautious)`
                                    : '0 (neutral)'}
                            </dd>
                          </dl>
                          <p className="mt-1 text-muted-foreground">
                            Withheld: the field truth behind this tip is not
                            published. Only the estimate, its band and its
                            confidence are shown.
                          </p>
                          {row.outcome === undefined ? (
                            <p className="mt-1 text-muted-foreground">
                              Settlement: no resolved outcome for this topic
                              yet.
                            </p>
                          ) : (
                            <div className="mt-1 rounded border border-border/60 px-1.5 py-1">
                              <p className="font-medium">
                                Settlement check ·{' '}
                                {row.outcome.intervalHit === null
                                  ? 'band not published'
                                  : row.outcome.intervalHit
                                    ? 'inside the published band'
                                    : 'outside the published band'}
                              </p>
                              <p className="tabular-nums">
                                Realized{' '}
                                {row.outcome.realizedValue === null
                                  ? 'not published'
                                  : row.outcome.realizedValue}{' '}
                                · absolute error{' '}
                                {row.outcome.error === null
                                  ? 'not published'
                                  : Math.abs(row.outcome.error)}
                                {row.outcome.resolvedDay === undefined
                                  ? ''
                                  : ` · resolved day ${row.outcome.resolvedDay}`}
                              </p>
                              <p className="text-muted-foreground">
                                Joined to {subjectLabel(row.outcome.forecastId)}{' '}
                                on {subjectLabel(row.outcome.subjectId)}. A hit
                                is not proof of skill; a miss is not proof of
                                bad faith.
                              </p>
                            </div>
                          )}
                        </details>
                      </li>
                    ))}
                  </ul>
                )}
                {pendingReads.length === 0 ? null : (
                  <>
                    <h3 className={`${HEADING} mt-2`}>Reads in flight</h3>
                    <ul className="space-y-0.5 text-xs">
                      {pendingReads.map((read) => (
                        <li
                          key={read.id}
                          className="flex flex-wrap items-baseline gap-2"
                        >
                          <Badge variant="outline">provisional</Badge>
                          <span title={read.id}>
                            {titleCase(read.id.replaceAll('_', ' '))}
                          </span>
                          <span className="text-muted-foreground">
                            {read.sourceId === undefined
                              ? 'unknown source'
                              : titleCase(read.sourceId.replaceAll('_', ' '))}
                          </span>
                          <span className="ml-auto tabular-nums">
                            {read.dueDay === undefined
                              ? 'no turnaround published'
                              : read.dueDay - currentDay > 0
                                ? `due in ${read.dueDay - currentDay} days (day ${read.dueDay})`
                                : read.dueDay === currentDay
                                  ? 'due today'
                                  : `overdue since day ${read.dueDay}`}
                            {read.costCents === undefined
                              ? ''
                              : ` · ${money(read.costCents)}`}
                          </span>
                          <span className="w-full text-muted-foreground">
                            Not an answer yet - do not act on it until it
                            arrives.
                          </span>
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="skill" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Reports, forecasts & trials</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <h3 className={HEADING}>Report-day calendar</h3>
                {reportDays.size === 0 ? (
                  <p className="text-xs text-muted-foreground">
                    No report days published.
                  </p>
                ) : (
                  <>
                    <CalendarStrip
                      label="Report-day calendar"
                      days={Array.from({ length: 14 }, (_unused, index) => {
                        const day = currentDay + index;
                        return {
                          day,
                          label: `D${day}`,
                          ...(reportDays.has(day)
                            ? { marker: 'report', tone: 'info' as const }
                            : {}),
                        };
                      })}
                    />
                    <ul className="mt-1 space-y-0.5 text-xs">
                      {[...reportDays.entries()]
                        .sort(([left], [right]) => left - right)
                        .slice(0, 10)
                        .map(([day, label]) => (
                          <li key={day} className="flex flex-wrap gap-2">
                            <span className="tabular-nums">Day {day}</span>
                            <span className="text-muted-foreground">
                              {label}
                            </span>
                          </li>
                        ))}
                    </ul>
                  </>
                )}
              </div>
              <div>
                <h3 className={HEADING}>Forecast-skill audit</h3>
                {skills.length === 0 ? (
                  <p className="text-xs text-muted-foreground">
                    No forecasts submitted yet.
                  </p>
                ) : (
                  <>
                    <table className="w-full text-xs">
                      <caption className="sr-only">
                        Forecast counts and mean error by topic
                      </caption>
                      <thead>
                        <tr className="border-b text-left text-muted-foreground">
                          <th scope="col" className="py-1 font-medium">
                            Topic
                          </th>
                          <th
                            scope="col"
                            className="py-1 text-right font-medium"
                          >
                            Forecasts
                          </th>
                          <th
                            scope="col"
                            className="py-1 text-right font-medium"
                          >
                            Resolved
                          </th>
                          <th
                            scope="col"
                            className="py-1 text-right font-medium"
                          >
                            Mean error (variable's unit)
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {skills.map((row) => (
                          <tr
                            key={row.topic}
                            className="border-t border-border/50"
                          >
                            <th
                              scope="row"
                              className="py-1 text-left font-normal"
                              title={row.topic}
                            >
                              {variableLabel(row.topic)}
                            </th>
                            <td className="py-1 text-right tabular-nums">
                              {row.forecasts}
                            </td>
                            <td className="py-1 text-right tabular-nums">
                              {row.resolved}
                            </td>
                            <td className="py-1 text-right tabular-nums">
                              {row.error === undefined
                                ? 'not scored'
                                : row.error}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {unscoredVariables.length === 0 ? null : (
                      <p className="mt-1 text-[10px] text-muted-foreground">
                        Never scored:{' '}
                        {unscoredVariables
                          .map((option) => option.label)
                          .join(', ')}
                        . These variables are accepted by the forecast form but
                        have no submitted forecast, so they have no error row.
                      </p>
                    )}
                    <p className="mt-1 text-[10px] text-muted-foreground">
                      Mean error is only comparable inside one variable: the
                      rows mix units (temperature, rainfall, chance, price). A
                      small sample is noisy; one good forecast does not prove
                      skill.
                    </p>
                  </>
                )}
              </div>
              <div>
                <h3 className={HEADING}>Strip-trial results</h3>
                {trials.length === 0 ? (
                  <p className="text-xs text-muted-foreground">
                    No strip trials running.
                  </p>
                ) : (
                  <table className="w-full text-xs">
                    <caption className="sr-only">
                      Strip trials with published intervals and confidence
                    </caption>
                    <thead>
                      <tr className="border-b text-left text-muted-foreground">
                        <th scope="col" className="py-1 font-medium">
                          Subject
                        </th>
                        <th scope="col" className="py-1 text-right font-medium">
                          Interval
                        </th>
                        <th scope="col" className="py-1 text-right font-medium">
                          Confidence
                        </th>
                        <th scope="col" className="py-1 text-right font-medium">
                          Replicates needed
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {trials.map((row) => (
                        <tr key={row.id} className="border-t border-border/50">
                          <th
                            scope="row"
                            className="py-1 text-left font-normal"
                          >
                            {row.subject}
                          </th>
                          <td className="py-1 text-right tabular-nums">
                            {row.intervalLow === undefined &&
                            row.intervalHigh === undefined
                              ? 'no estimate yet'
                              : `${row.intervalLow ?? 'open'}–${row.intervalHigh ?? 'open'}${
                                  row.intervalLow !== undefined &&
                                  row.intervalHigh !== undefined &&
                                  row.intervalLow <= 0 &&
                                  row.intervalHigh >= 0
                                    ? ' (spans zero)'
                                    : ''
                                }`}
                          </td>
                          <td className="py-1 text-right tabular-nums">
                            {row.confidence ?? 'not published'}
                          </td>
                          <td className="py-1 text-right tabular-nums">
                            {row.replicatesNeeded ?? 'not published'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <Card>
        <CardHeader>
          <CardTitle>Quick actions</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-1.5">
          {quickActions.map((action) => (
            <Button
              key={action.id}
              size="sm"
              variant="outline"
              disabled={!action.available}
              title={action.reason ?? action.description}
              onClick={() =>
                onOpenAction(action.id, prefillFor(action, selected))
              }
            >
              {action.label}
            </Button>
          ))}
          {quickActions.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No information actions are available right now.
            </p>
          ) : null}
        </CardContent>
      </Card>

      <EvidenceDrawer
        open={adviceEvidence !== undefined}
        onOpenChange={(open) => {
          if (!open) setAdviceEvidence(undefined);
        }}
        title={
          adviceEvidence === undefined
            ? 'Advice evidence'
            : `Advice · ${adviceEvidence.topic ?? adviceEvidence.id}`
        }
        subtitle={
          adviceEvidence === undefined
            ? undefined
            : `${adviceEvidence.sourceId ?? 'unknown source'} · ${adviceEvidence.id}`
        }
        provenance="produced by run"
        sections={
          adviceEvidence === undefined
            ? []
            : [
                {
                  heading: 'The tip',
                  rows: [
                    {
                      label: 'Topic',
                      value: adviceEvidence.topic ?? 'not published',
                    },
                    {
                      label: 'Value',
                      value:
                        adviceEvidence.value === undefined
                          ? 'not published'
                          : adviceEvidence.errorBand === undefined
                            ? `${adviceEvidence.value}${adviceEvidence.unit === undefined ? '' : ` ${adviceEvidence.unit}`}`
                            : `${adviceEvidence.value}${adviceEvidence.unit === undefined ? '' : ` ${adviceEvidence.unit}`} ± ${adviceEvidence.errorBand}`,
                      basis: 'estimated',
                    },
                    {
                      label: 'Source',
                      value: adviceEvidence.sourceId ?? 'not published',
                    },
                    {
                      label: 'Conflict',
                      value: adviceEvidence.conflictOfInterest
                        ? 'advisor may profit from this'
                        : 'none published',
                    },
                  ],
                },
                {
                  heading: 'Published',
                  rows: [
                    {
                      label: 'Accuracy',
                      value:
                        adviceEvidence.accuracy === undefined
                          ? 'not published'
                          : `${Math.round(adviceEvidence.accuracy * 100)}%`,
                    },
                    {
                      label: 'Bias',
                      value:
                        adviceEvidence.bias === undefined
                          ? 'not published'
                          : adviceEvidence.bias > 0
                            ? `↑ optimistic +${adviceEvidence.bias}`
                            : adviceEvidence.bias < 0
                              ? `↓ cautious ${adviceEvidence.bias}`
                              : 'neutral 0',
                    },
                    {
                      label: 'Cost',
                      value:
                        adviceEvidence.costCents === undefined
                          ? 'not published'
                          : money(adviceEvidence.costCents),
                    },
                    {
                      label: 'Lag',
                      value:
                        adviceEvidence.lagDays === undefined
                          ? 'not published'
                          : `${adviceEvidence.lagDays} days behind the field`,
                    },
                    {
                      label: 'Made',
                      value:
                        adviceEvidence.observedDay === undefined
                          ? 'day not published'
                          : `day ${adviceEvidence.observedDay}`,
                    },
                    {
                      label: 'Age',
                      value:
                        adviceEvidence.ageDays === undefined ||
                        adviceEvidence.ageDays === null
                          ? 'not published'
                          : `${adviceEvidence.ageDays} days old`,
                    },
                    {
                      label: 'Expires',
                      value:
                        adviceEvidence.expiresDay === undefined
                          ? 'not published'
                          : `day ${adviceEvidence.expiresDay}`,
                    },
                  ],
                },
                {
                  heading: 'Withheld',
                  note: 'The field truth behind this tip is not published. Only the estimate, its band, its age and its confidence are shown; the withheld value cannot be solved from this drawer.',
                },
                {
                  heading: 'Settlement check',
                  rows:
                    adviceEvidence.outcome === undefined
                      ? []
                      : [
                          {
                            label: 'Forecast',
                            value: subjectLabel(
                              adviceEvidence.outcome.forecastId,
                            ),
                          },
                          {
                            label: 'Subject',
                            value: subjectLabel(
                              adviceEvidence.outcome.subjectId,
                            ),
                          },
                          {
                            label: 'Realized',
                            value:
                              adviceEvidence.outcome.realizedValue === null
                                ? 'not published'
                                : String(adviceEvidence.outcome.realizedValue),
                            basis: 'settled',
                          },
                          {
                            label: 'Absolute error',
                            value:
                              adviceEvidence.outcome.error === null
                                ? 'not published'
                                : String(
                                    Math.abs(adviceEvidence.outcome.error),
                                  ),
                          },
                          {
                            label: 'Band',
                            value:
                              adviceEvidence.outcome.intervalHit === null
                                ? 'not published'
                                : adviceEvidence.outcome.intervalHit
                                  ? 'inside the published band'
                                  : 'outside the published band',
                          },
                          {
                            label: 'Resolved',
                            value:
                              adviceEvidence.outcome.resolvedDay === undefined
                                ? 'day not published'
                                : `day ${adviceEvidence.outcome.resolvedDay}`,
                          },
                        ],
                  note:
                    adviceEvidence.outcome === undefined
                      ? 'No resolved outcome for this topic yet.'
                      : 'A hit is not proof of skill; a miss is not proof of bad faith.',
                },
              ]
        }
        ids={
          adviceEvidence === undefined
            ? []
            : [
                adviceEvidence.id,
                ...(adviceEvidence.outcome === undefined
                  ? []
                  : [
                      adviceEvidence.outcome.forecastId,
                      adviceEvidence.outcome.subjectId,
                    ]),
              ]
        }
      />
    </div>
  );
}
