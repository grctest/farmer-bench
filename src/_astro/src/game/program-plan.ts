import { unique } from 'remeda';
import type { EntityRecordView } from '@/api/types.ts';
import { money, titleCase } from '@/lib/format';
import type { PlanLine } from './season-plan';
import type { GameActionView } from './types';

// @lat: [[web-client#Web client#Game logic#Program plan]]
export type ProgramScalar = string | number | boolean;

export interface ProgramChoice {
  readonly id: string;
  readonly kind: string;
  readonly label: string;
  readonly status?: string;
  readonly fields: Readonly<Record<string, ProgramScalar>>;
}

export interface ProgramPlan {
  readonly lines: readonly PlanLine[];
  readonly warnings: readonly string[];
  readonly checklist: readonly string[];
  /** Each checklist item with whether the evidence field is on file. */
  readonly checklistStatus?: readonly ProgramChecklistItem[];
}

export interface ProgramChecklistItem {
  readonly label: string;
  readonly status: 'on file' | 'missing';
}

export interface ProgramPlanInput {
  readonly program: ProgramChoice | undefined;
  readonly acres?: number;
  readonly action?: GameActionView;
  readonly records?: readonly EntityRecordView[];
  readonly fieldId?: string;
  readonly currentDay?: number;
}

const PROGRAM_KIND =
  /program|application|certif|contract|enrollment|ecosystem/i;
const FEE = /fee|cost|payment|grant|premium|rate/i;
const DEADLINE = /due|deadline|daysUntil|endDay/i;
/** Early-exit repayment terms read straight off the program record. */
const EARLY_EXIT = /early.?exit|clawback|repay|recapture/i;
/** Permanence / term keys that say how long the commitment runs. */
const PERMANENCE = /permanen|term.?years|enrollment.?years|contract.?years/i;
const DAYS_LEFT = /daysUntil|daysLeft|daysRemaining|dueIn/i;
const EVIDENCE = /record|evidence|document|audit|inspect|verify/i;
const FIELD_ID = /field/i;
const STATUS_KEYS = ['status', 'standing', 'state'] as const;

function scalarFields(
  fields: Readonly<Record<string, unknown>> | undefined,
): Record<string, ProgramScalar> {
  const scalars: Record<string, ProgramScalar> = {};
  for (const [key, value] of Object.entries(fields ?? {})) {
    if (
      typeof value === 'string' ||
      typeof value === 'number' ||
      typeof value === 'boolean'
    ) {
      scalars[key] = value;
    }
  }
  return scalars;
}

function statusOf(
  fields: Readonly<Record<string, ProgramScalar>>,
): string | undefined {
  for (const key of STATUS_KEYS) {
    const value = fields[key];
    if (typeof value === 'string' && value.length > 0) return value;
  }
  return undefined;
}

function valueText(key: string, value: ProgramScalar): string {
  if (typeof value === 'boolean') return value ? 'yes' : 'no';
  if (typeof value === 'number') {
    const perAcre = /per.?acre/i.test(key);
    const text = /cents/i.test(key) ? money(value) : String(value);
    return perAcre ? `${text}/acre` : text;
  }
  return String(value);
}

function labelFor(key: string): string {
  return titleCase(key.replace(/([a-z0-9])([A-Z])/g, '$1 $2'));
}

function daysRemaining(
  key: string,
  value: ProgramScalar,
  currentDay: number | undefined,
): number | undefined {
  if (typeof value !== 'number') return undefined;
  if (DAYS_LEFT.test(key)) return value;
  if (DEADLINE.test(key) && currentDay !== undefined) {
    return value - currentDay;
  }
  return undefined;
}

function fieldIdsOf(fields: Readonly<Record<string, ProgramScalar>>): string[] {
  return Object.entries(fields)
    .filter(([key, value]) => FIELD_ID.test(key) && typeof value === 'string')
    .map(([, value]) => String(value));
}

export function programChoices(
  records: readonly EntityRecordView[],
): ProgramChoice[] {
  return records
    .filter((record) => PROGRAM_KIND.test(record.kind))
    .map((record) => {
      const fields = scalarFields(record.fields);
      const status = statusOf(fields);
      return {
        id: record.id,
        kind: record.kind,
        label: record.label ?? record.id,
        ...(status === undefined ? {} : { status }),
        fields,
      };
    });
}

export function programPlan(input: ProgramPlanInput): ProgramPlan {
  const { program, acres, action, records = [], fieldId, currentDay } = input;
  const lines: PlanLine[] = [];
  const warnings: string[] = [];
  const checklist: string[] = [];

  if (program === undefined) {
    return {
      lines,
      warnings: ['Choose a program to apply for.'],
      checklist,
    };
  }

  lines.push({ label: 'Program', value: program.label });
  lines.push({
    label: 'Status',
    value: program.status ?? 'unknown',
    tone: program.status === undefined ? 'muted' : 'info',
  });
  if (acres !== undefined) {
    lines.push({ label: 'Acres', value: String(acres) });
  }
  if (action !== undefined) {
    lines.push({ label: 'Action', value: action.label });
  }

  for (const [key, value] of Object.entries(program.fields)) {
    if (FEE.test(key)) {
      lines.push({ label: labelFor(key), value: valueText(key, value) });
      if (
        typeof value === 'number' &&
        /per.?acre/i.test(key) &&
        /cents/i.test(key) &&
        acres !== undefined
      ) {
        lines.push({
          label: `${labelFor(key)} total`,
          value: money(Math.round(value * acres)),
          tone: 'info',
        });
      }
    }
    if (!DEADLINE.test(key)) continue;
    const days = daysRemaining(key, value, currentDay);
    lines.push({
      label: labelFor(key),
      value: valueText(key, value),
      tone:
        days === undefined
          ? 'info'
          : days <= 0
            ? 'danger'
            : days <= 14
              ? 'warning'
              : 'info',
    });
    if (days === undefined || days > 14) continue;
    warnings.push(
      days < 0
        ? `${labelFor(key)} passed ${Math.abs(Math.round(days))} days ago.`
        : `${labelFor(key)} is due in ${Math.round(days)} days.`,
    );
  }

  for (const [key, value] of Object.entries(program.fields)) {
    if (EARLY_EXIT.test(key)) {
      lines.push({
        label: labelFor(key),
        value: valueText(key, value),
        tone: 'warning',
      });
      continue;
    }
    if (PERMANENCE.test(key)) {
      lines.push({
        label: labelFor(key),
        value: valueText(key, value),
        tone: 'info',
      });
    }
  }

  const ownFieldIds = new Set(fieldIdsOf(program.fields));
  if (fieldId !== undefined) ownFieldIds.add(fieldId);
  for (const other of records) {
    if (other.id === program.id || !PROGRAM_KIND.test(other.kind)) continue;
    if (other.kind === program.kind) {
      warnings.push(
        `${other.id} is another ${other.kind} record; check stacking limits.`,
      );
    }
    const shared = fieldIdsOf(scalarFields(other.fields)).filter((entry) =>
      ownFieldIds.has(entry),
    );
    if (shared.length > 0) {
      warnings.push(
        `${other.id} already covers field ${shared.join(', ')}; avoid stacking two programs.`,
      );
    }
  }

  const evidence = Object.keys(program.fields).filter((key) =>
    EVIDENCE.test(key),
  );
  for (const key of evidence) checklist.push(labelFor(key));
  if (evidence.length === 0) {
    warnings.push('No supporting evidence is on file for this program.');
    checklist.push('Signed application', 'Acreage map', 'Practice records');
  }
  const checklistStatus: ProgramChecklistItem[] =
    evidence.length === 0
      ? [
          { label: 'Signed application', status: 'missing' },
          { label: 'Acreage map', status: 'missing' },
          { label: 'Practice records', status: 'missing' },
        ]
      : evidence.map((key) => ({
          label: labelFor(key),
          status: 'on file' as const,
        }));

  return {
    lines,
    warnings: unique(warnings),
    checklist,
    checklistStatus,
  };
}

export interface ProgramFinancialRow {
  readonly label: string;
  readonly value: string;
  /** The key this row was read from, when it differs from the label. */
  readonly sourceKey?: string;
  /** The raw cents amount, when the reported value is money. */
  readonly cents?: number;
  /** True for a value derived from other reported amounts, not reported itself. */
  readonly estimate?: boolean;
}

type FinancialGroupId = 'payment' | 'agi' | 'limit' | 'premium' | 'clawback';

interface FinancialGroup {
  readonly id: FinancialGroupId;
  readonly label: string;
  readonly match: RegExp;
  readonly exclude?: RegExp;
}

const FINANCIAL_GROUPS: readonly FinancialGroup[] = [
  {
    id: 'limit',
    label: 'Payment limit',
    match:
      /(payment|program).?(limit|cap|ceiling)|(limit|cap|ceiling).?(payment|program)/i,
  },
  { id: 'clawback', label: 'Clawback', match: /clawback|repay|recapture/i },
  {
    id: 'agi',
    label: 'AGI',
    match: /(^|[^a-z])agi([^a-z]|$)|adjusted.?gross.?income|gross.?income/i,
  },
  { id: 'premium', label: 'Premium', match: /premium/i },
  {
    id: 'payment',
    label: 'Payment',
    match: /payment|payout|grant|disburs/i,
    exclude: /limit|cap|ceiling|agi|income/i,
  },
];

const FINANCIAL_ORDER: readonly FinancialGroupId[] = [
  'payment',
  'agi',
  'limit',
  'premium',
  'clawback',
];

/**
 * Payment, AGI, payment-limit, premium and clawback rows for the keys a record
 * actually reports. Remaining is only added when both payment and limit are
 * present, and is marked as an estimate because it is their difference.
 */
export function programFinancials(
  fields: Readonly<Record<string, ProgramScalar>> | undefined,
): ProgramFinancialRow[] {
  const picked = new Map<FinancialGroupId, readonly [string, ProgramScalar]>();
  for (const [key, value] of Object.entries(fields ?? {})) {
    const lower = key.toLowerCase();
    for (const group of FINANCIAL_GROUPS) {
      if (picked.has(group.id)) continue;
      if (group.exclude?.test(lower) ?? false) continue;
      if (!group.match.test(lower)) continue;
      picked.set(group.id, [key, value]);
      break;
    }
  }
  const rows: ProgramFinancialRow[] = [];
  for (const id of FINANCIAL_ORDER) {
    const entry = picked.get(id);
    const group = FINANCIAL_GROUPS.find((candidate) => candidate.id === id);
    if (entry === undefined || group === undefined) continue;
    rows.push({
      label: group.label,
      value: valueText(entry[0], entry[1]),
      ...(entry[0] === group.label ? {} : { sourceKey: entry[0] }),
      ...(typeof entry[1] === 'number' && /cents/i.test(entry[0])
        ? { cents: entry[1] }
        : {}),
    });
  }
  const payment = picked.get('payment');
  const limit = picked.get('limit');
  if (
    payment !== undefined &&
    limit !== undefined &&
    typeof payment[1] === 'number' &&
    typeof limit[1] === 'number' &&
    /cents/i.test(payment[0]) === /cents/i.test(limit[0])
  ) {
    const remaining = limit[1] - payment[1];
    const cents = /cents/i.test(payment[0]);
    rows.push({
      label: 'Remaining',
      value: cents
        ? `${money(remaining)} · estimate`
        : `~${remaining} · estimate`,
      ...(cents ? { cents: remaining } : {}),
      estimate: true,
    });
  }
  return rows;
}

export interface ProgramTimelineEntry {
  readonly label: string;
  readonly day?: number;
  readonly daysLeft?: number;
  readonly consequence?: string;
}

const TIMELINE_KEY =
  /deadline|due|endDay|endsDay|expires?|expiry|window|until|daysUntil|daysLeft|daysRemaining|dueIn/i;
const TIMELINE_DOMAIN = /spot.?check|audit|inspect|certif|program/i;
const TIMELINE_MARKER =
  /day|date|deadline|due|window|until|left|remaining|expires?|end/i;
const TIMELINE_DAYS_LEFT = /daysUntil|daysLeft|daysRemaining|dueIn/i;
const TIMELINE_DAY = /day|deadline|due|expires?|expiry|window|until/i;
const TIMELINE_DAY_EXCLUDE = /year|index|pct|percent|count|rate|acre|hours/i;
const CONSEQUENCE_KEY = /penalt|clawback|repay|recapture/i;

function wordsOf(key: string): string[] {
  return key
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .split(/[^a-z0-9]+/i)
    .filter((part) => part.length > 0)
    .map((part) => part.toLowerCase());
}

function sharedPrefixLength(left: string, right: string): number {
  const a = wordsOf(left);
  const b = wordsOf(right);
  let index = 0;
  while (index < a.length && index < b.length && a[index] === b[index]) {
    index += 1;
  }
  return index;
}

function isTimelineKey(key: string): boolean {
  if (TIMELINE_KEY.test(key)) return true;
  return TIMELINE_DOMAIN.test(key) && TIMELINE_MARKER.test(key);
}

function consequenceFor(
  key: string,
  fields: Readonly<Record<string, ProgramScalar>>,
): string | undefined {
  for (const [candidate, value] of Object.entries(fields)) {
    if (!CONSEQUENCE_KEY.test(candidate)) continue;
    if (sharedPrefixLength(key, candidate) < 1) continue;
    return `${labelFor(candidate)}: ${valueText(candidate, value)}`;
  }
  return undefined;
}

/**
 * Dated entries from deadline, end-day, spot-check and audit keys. A
 * consequence is attached only when a penalty, clawback or repayment field
 * shares the entry's key stem.
 */
export function programTimeline(
  record: EntityRecordView,
): ProgramTimelineEntry[] {
  const fields = scalarFields(record.fields);
  const entries: ProgramTimelineEntry[] = [];
  const seen = new Set<string>();
  for (const [key, value] of Object.entries(fields)) {
    if (!isTimelineKey(key)) continue;
    if (CONSEQUENCE_KEY.test(key)) continue;
    const label = labelFor(key);
    if (seen.has(label)) continue;
    seen.add(label);
    if (typeof value !== 'number' || !Number.isFinite(value)) continue;
    let day: number | undefined;
    let daysLeft: number | undefined;
    if (TIMELINE_DAYS_LEFT.test(key)) {
      daysLeft = value;
    } else if (TIMELINE_DAY.test(key) && !TIMELINE_DAY_EXCLUDE.test(key)) {
      day = value;
    } else {
      continue;
    }
    const consequence = consequenceFor(key, fields);
    entries.push({
      label,
      ...(day === undefined ? {} : { day }),
      ...(daysLeft === undefined ? {} : { daysLeft }),
      ...(consequence === undefined ? {} : { consequence }),
    });
  }
  return entries;
}

export interface SpotCheckStatus {
  readonly dueDay?: number;
  readonly daysLeft?: number;
  readonly passed?: boolean;
  readonly failed?: boolean;
  readonly note?: string;
  /** Published acreage tolerance, when the record carries one. */
  readonly tolerance?: number;
  /** Published current variance against the tolerance. */
  readonly variance?: number;
}

const SPOT_CHECK = /spot.?check/i;

/** Spot-check day, countdown, pass/fail state and note, each only if reported. */
export function spotCheckStatus(
  fields: Readonly<Record<string, ProgramScalar>> | undefined,
): SpotCheckStatus {
  let dueDay: number | undefined;
  let daysLeft: number | undefined;
  let passed: boolean | undefined;
  let failed: boolean | undefined;
  let note: string | undefined;
  let tolerance: number | undefined;
  let variance: number | undefined;
  for (const [key, value] of Object.entries(fields ?? {})) {
    if (!SPOT_CHECK.test(key)) continue;
    if (typeof value === 'number' && Number.isFinite(value)) {
      if (TIMELINE_DAYS_LEFT.test(key)) {
        daysLeft ??= value;
      } else if (
        /(due|day|deadline)/i.test(key) &&
        !/year|pct|percent/i.test(key)
      ) {
        dueDay ??= value;
      } else if (/tolerance/i.test(key)) {
        tolerance ??= value;
        note ??= `${labelFor(key)}: ${value}`;
      } else if (/(variance|finding)/i.test(key)) {
        variance ??= value;
        note ??= `${labelFor(key)}: ${value}`;
      }
      continue;
    }
    if (typeof value === 'boolean') {
      if (/(passed|pass|ok|cleared|compliant)/i.test(key)) {
        if (value) passed ??= true;
        else failed ??= true;
      } else if (/(failed|fail|violat|exceed|discrepan)/i.test(key) && value) {
        failed ??= true;
      }
      continue;
    }
    if (typeof value !== 'string') continue;
    if (/^(pass|passed|ok|clear|cleared|compliant)$/i.test(value.trim())) {
      passed ??= true;
    } else if (/fail|violat|exceed/i.test(value)) {
      failed ??= true;
    } else if (
      /(note|reason|result|variance|finding|message|detail)/i.test(key)
    ) {
      if (value.trim().length > 0) note ??= value;
    }
  }
  return {
    ...(dueDay === undefined ? {} : { dueDay }),
    ...(daysLeft === undefined ? {} : { daysLeft }),
    ...(passed === undefined ? {} : { passed }),
    ...(failed === undefined ? {} : { failed }),
    ...(note === undefined ? {} : { note }),
    ...(tolerance === undefined ? {} : { tolerance }),
    ...(variance === undefined ? {} : { variance }),
  };
}

export interface CertificationAuditView {
  readonly status?: string;
  readonly recordsComplete?: boolean;
  readonly expectedRecords?: number;
  readonly missingRecords?: number;
  readonly premiumPct?: number;
  readonly feeCentsPerAcre?: number;
  readonly auditDueDay?: number;
  readonly daysLeft?: number;
}

/**
 * Certification audit figures from a record. Missing records and a missing
 * completeness flag are derived only from reported counts (expected minus
 * filed, filed at least expected) and are labelled as such by the desk.
 */
export function certificationAudit(
  record: EntityRecordView,
): CertificationAuditView {
  const fields = scalarFields(record.fields);
  let status: string | undefined;
  let expectedRecords: number | undefined;
  let recordCount: number | undefined;
  let recordsComplete: boolean | undefined;
  let missingRecords: number | undefined;
  let premiumPct: number | undefined;
  let feeCentsPerAcre: number | undefined;
  let auditDueDay: number | undefined;
  let daysLeft: number | undefined;
  for (const [key, value] of Object.entries(fields)) {
    if (typeof value === 'string') {
      if (status === undefined && /status|standing|state/i.test(key)) {
        status = value;
      }
      continue;
    }
    if (typeof value === 'boolean') {
      if (/records?.?complete|complete.*records/i.test(key)) {
        recordsComplete ??= value;
      }
      continue;
    }
    if (!Number.isFinite(value)) continue;
    if (TIMELINE_DAYS_LEFT.test(key)) {
      daysLeft ??= value;
    } else if (
      /(expected|required).?(records?|count)|records?.?(expected|required)/i.test(
        key,
      )
    ) {
      expectedRecords ??= value;
    } else if (
      /record.?count|records.?(filed|logged|complete)|completed.?records/i.test(
        key,
      )
    ) {
      recordCount ??= value;
    } else if (/missing.?records/i.test(key)) {
      missingRecords ??= value;
    } else if (/premium/i.test(key)) {
      premiumPct ??= value;
    } else if (/fee.*acre|acre.*fee/i.test(key)) {
      feeCentsPerAcre ??= value;
    } else if (
      /(audit|inspection).?(due|day)|next.?audit|audit.*date/i.test(key)
    ) {
      auditDueDay ??= value;
    }
  }
  if (
    recordsComplete === undefined &&
    expectedRecords !== undefined &&
    recordCount !== undefined
  ) {
    recordsComplete = recordCount >= expectedRecords;
  }
  if (
    missingRecords === undefined &&
    expectedRecords !== undefined &&
    recordCount !== undefined
  ) {
    missingRecords = Math.max(0, expectedRecords - recordCount);
  }
  return {
    ...(status === undefined ? {} : { status }),
    ...(recordsComplete === undefined ? {} : { recordsComplete }),
    ...(expectedRecords === undefined ? {} : { expectedRecords }),
    ...(missingRecords === undefined ? {} : { missingRecords }),
    ...(premiumPct === undefined ? {} : { premiumPct }),
    ...(feeCentsPerAcre === undefined ? {} : { feeCentsPerAcre }),
    ...(auditDueDay === undefined ? {} : { auditDueDay }),
    ...(daysLeft === undefined ? {} : { daysLeft }),
  };
}

export interface NavDeltaView {
  readonly beforeCents?: number;
  readonly afterCents?: number;
  readonly deltaCents?: number;
}

const NAV_KEY = /nav|net.?worth|equity/i;

/** NAV before, after and delta; delta is only derived when both endpoints exist. */
export function navDelta(
  fields: Readonly<Record<string, ProgramScalar>> | undefined,
): NavDeltaView {
  let beforeCents: number | undefined;
  let afterCents: number | undefined;
  let deltaCents: number | undefined;
  for (const [key, value] of Object.entries(fields ?? {})) {
    if (typeof value !== 'number' || !Number.isFinite(value)) continue;
    if (!NAV_KEY.test(key)) continue;
    if (/before/i.test(key)) {
      beforeCents ??= value;
    } else if (/after/i.test(key)) {
      afterCents ??= value;
    } else if (/delta|change/i.test(key)) {
      deltaCents ??= value;
    }
  }
  if (
    deltaCents === undefined &&
    beforeCents !== undefined &&
    afterCents !== undefined
  ) {
    deltaCents = afterCents - beforeCents;
  }
  return {
    ...(beforeCents === undefined ? {} : { beforeCents }),
    ...(afterCents === undefined ? {} : { afterCents }),
    ...(deltaCents === undefined ? {} : { deltaCents }),
  };
}
