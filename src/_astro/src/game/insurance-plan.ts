import type { EntityRecordView } from '@/api/types.ts';
import { money, titleCase } from '@/lib/format';
import type { GameActionView } from './types';

// @lat: [[operator-dashboard#Web client#Game logic#Insurance claim plan]]
type Scalar = string | number | boolean;

export interface PolicyChoice {
  readonly id: string;
  readonly kind: string;
  readonly label?: string;
  readonly status?: string;
  readonly fields: Readonly<Record<string, Scalar>>;
}

export interface ClaimCause {
  readonly id: string;
  readonly label: string;
}

export type ClaimTone = 'info' | 'success' | 'warning' | 'danger' | 'muted';

export interface ClaimLine {
  readonly label: string;
  readonly value: string;
  readonly tone?: ClaimTone;
}

export interface InsurancePlan {
  readonly lines: readonly ClaimLine[];
  readonly warnings: readonly string[];
}

export interface InsurancePlanInput {
  readonly policy: PolicyChoice | undefined;
  readonly acres: number;
  readonly cause: ClaimCause | undefined;
  readonly action?: GameActionView;
}

const POLICY_KIND = /insurance|policy|certif|coverage/i;
const BAD_STATUS = /lapsed|expired|cancelled/i;
const DEADLINE_KEY = /due|deadline|daysUntil|appeal/i;
const EVIDENCE_KEY = /document|evidence|photo|inspect|adjust/i;
const SETTLED_KEY = /settled|paid|approved|final/i;
const DAY_MS = 86_400_000;

export const claimCauses: readonly ClaimCause[] = [
  { id: 'hail', label: 'Hail' },
  { id: 'frost', label: 'Frost' },
  { id: 'drought', label: 'Drought' },
  { id: 'flood', label: 'Flood' },
  { id: 'disease', label: 'Disease' },
  { id: 'fire', label: 'Fire' },
  { id: 'wind', label: 'Wind' },
  { id: 'other', label: 'Other' },
];

function statusOf(
  fields: Readonly<Record<string, Scalar>>,
): string | undefined {
  for (const [key, value] of Object.entries(fields)) {
    if (/status|state/i.test(key) && typeof value === 'string') return value;
  }
  return undefined;
}

export function policyChoices(
  records: readonly EntityRecordView[],
): PolicyChoice[] {
  return records
    .filter((record) => POLICY_KIND.test(record.kind))
    .map((record) => {
      const fields = record.fields ?? {};
      const status = statusOf(fields);
      return {
        id: record.id,
        kind: record.kind,
        ...(record.label === undefined ? {} : { label: record.label }),
        ...(status === undefined ? {} : { status }),
        fields,
      };
    });
}

function entriesMatching(
  fields: Readonly<Record<string, Scalar>>,
  pattern: RegExp,
): [string, Scalar][] {
  return Object.entries(fields).filter(([key]) => pattern.test(key));
}

function formatValue(key: string, value: Scalar): string {
  if (typeof value === 'boolean') return value ? 'yes' : 'no';
  if (typeof value === 'number' && /cents$/i.test(key)) return money(value);
  return String(value);
}

function categoryLine(
  label: string,
  fields: Readonly<Record<string, Scalar>>,
  pattern: RegExp,
): ClaimLine | undefined {
  const entries = entriesMatching(fields, pattern);
  if (entries.length === 0) return undefined;
  return {
    label,
    value: entries.map(([key, value]) => formatValue(key, value)).join(' · '),
  };
}

function daysUntil(value: Scalar): number | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string') {
    const at = Date.parse(value);
    if (!Number.isNaN(at)) return Math.ceil((at - Date.now()) / DAY_MS);
  }
  return undefined;
}

function isEmpty(value: Scalar): boolean {
  if (typeof value === 'string') {
    const text = value.trim();
    return text.length === 0 || /^(none|missing|pending|n\/a)$/i.test(text);
  }
  if (typeof value === 'number') return value === 0;
  return value === false;
}

function numberValue(value: Scalar | undefined): number | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim().length > 0) {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return undefined;
}

function indemnityEntry(
  fields: Readonly<Record<string, Scalar>>,
): [string, Scalar] | undefined {
  const entries = Object.entries(fields).filter(
    ([key]) => !SETTLED_KEY.test(key),
  );
  return (
    entries.find(([key]) => /indemnity|payout/i.test(key)) ??
    entries.find(
      ([key]) =>
        /estimate/i.test(key) &&
        !/premium|deductible|coverage|limit|acre/i.test(key),
    )
  );
}

export function insurancePlan(input: InsurancePlanInput): InsurancePlan {
  const { policy, acres, cause } = input;
  const lines: ClaimLine[] = [];
  const warnings: string[] = [];

  if (policy !== undefined) {
    lines.push({ label: 'Policy', value: policy.id });
    lines.push({
      label: 'Status',
      value: policy.status ?? 'not reported',
      tone:
        policy.status === undefined
          ? 'muted'
          : BAD_STATUS.test(policy.status)
            ? 'danger'
            : 'success',
    });
    for (const [label, pattern] of [
      ['Coverage', /coverage|insured|limit/i],
      ['Deductible', /deductible/i],
      ['Premium', /premium/i],
    ] as const) {
      const line = categoryLine(label, policy.fields, pattern);
      if (line !== undefined) lines.push(line);
    }
    lines.push({ label: 'Acres', value: String(acres) });
    if (cause !== undefined) lines.push({ label: 'Cause', value: cause.label });

    if (policy.status !== undefined && BAD_STATUS.test(policy.status)) {
      warnings.push(
        `Policy status is ${policy.status}; the claim may be denied.`,
      );
    }
    for (const [key, value] of entriesMatching(policy.fields, DEADLINE_KEY)) {
      const days = daysUntil(value);
      if (days === undefined || days > 14) continue;
      warnings.push(
        days < 0
          ? `${titleCase(key)}: deadline passed ${Math.abs(days)} days ago.`
          : `${titleCase(key)}: deadline in ${days} days.`,
      );
    }
    const insuredAcres = numberValue(
      entriesMatching(policy.fields, /insured.*acre|acre.*insured/i)[0]?.[1],
    );
    if (insuredAcres !== undefined && acres > insuredAcres) {
      warnings.push(
        `Claimed acres (${acres}) exceed insured acres (${insuredAcres}).`,
      );
    }
    const evidence = entriesMatching(policy.fields, EVIDENCE_KEY);
    if (evidence.some(([, value]) => isEmpty(value))) {
      warnings.push('Collect evidence documents');
    }
    const estimate = indemnityEntry(policy.fields);
    lines.push(
      estimate === undefined
        ? {
            label: 'Indemnity',
            value: 'estimate at adjuster review',
            tone: 'muted',
          }
        : {
            label: 'Indemnity',
            value: `${formatValue(estimate[0], estimate[1])} · estimate`,
            tone: 'muted',
          },
    );
  }

  if (input.action !== undefined) {
    lines.push({
      label: 'Claim form',
      value: input.action.label,
      tone: input.action.available ? 'info' : 'warning',
    });
  }

  return { lines, warnings };
}
