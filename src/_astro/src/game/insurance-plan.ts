import type { EntityRecordView } from '@/api/types.ts';
import { money, titleCase } from '@/lib/format';
import type { GameActionView } from './types';

// @lat: [[web-client#Web client#Game logic#Insurance claim plan]]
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

export interface DuplicateClaim {
  readonly key: string;
  readonly value: string;
}

export interface InsurancePlan {
  readonly lines: readonly ClaimLine[];
  readonly warnings: readonly string[];
  /** Set when the policy already carries a filed claim. */
  readonly duplicateClaim?: DuplicateClaim;
  /** Set when a claim would be refused: cancelled policy or a claim on file. */
  readonly claimBlock?: {
    readonly reason: 'policy-inactive' | 'claim-filed';
    readonly message: string;
  };
}

export interface InsurancePlanInput {
  readonly policy: PolicyChoice | undefined;
  readonly acres: number;
  readonly cause: ClaimCause | undefined;
  readonly action?: GameActionView;
  /** Engine claim-notice window after the loss, in days. */
  readonly claimNoticeDays?: number;
  /** Engine claim-notice window after the loss, in hours. */
  readonly claimNoticeHours?: number;
  /** Hours left in the notice window for an already reported loss. */
  readonly claimNoticeHoursLeft?: number;
  /** Engine verdict on a reported claim's notice window. */
  readonly claimNoticeMet?: boolean;
  /** Engine verdict on the claim's required documents. */
  readonly claimDocumentsComplete?: boolean;
  readonly claimTimelinessReason?: string;
}

const POLICY_KIND = /insurance|policy|certif|coverage/i;
const BAD_STATUS = /lapsed|expired|cancelled/i;
const DEADLINE_KEY = /due|deadline|daysUntil|appeal/i;
const EVIDENCE_KEY = /document|evidence|photo|inspect|adjust/i;
const SETTLED_KEY = /settled|paid|approved|final/i;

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

/**
 * Day countdown for a policy field. Only an engine day count is trusted: a
 * date string is shown as filed, because mixing wall-clock time with the
 * farm's day clock would print a countdown the game never agreed with.
 */
function daysUntil(value: Scalar): number | undefined {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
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

/** Insured acreage on a policy, when the policy record publishes the bound. */
export function policyInsuredAcres(
  policy: PolicyChoice | undefined,
): number | undefined {
  if (policy === undefined) return undefined;
  return numberValue(
    entriesMatching(policy.fields, /insured.*acre|acre.*insured/i)[0]?.[1],
  );
}

function indemnityEntry(
  fields: Readonly<Record<string, Scalar>>,
): [string, Scalar] | undefined {
  // A settled cheque outranks an estimate: never show the advisory number
  // when the engine has already posted the payment.
  const settled = Object.entries(fields).filter(([key]) =>
    SETTLED_KEY.test(key),
  );
  const posted = settled.find(([key]) =>
    /indemnity|payout|paid|net/i.test(key),
  );
  if (posted !== undefined) return posted;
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
  let duplicateClaim: DuplicateClaim | undefined;
  let claimBlock: InsurancePlan['claimBlock'];

  if (policy !== undefined) {
    // The policy's own name is the label; the record id is technical detail.
    lines.push({
      label: 'Policy',
      value: policy.label ?? titleCase(policy.kind),
    });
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
      ['Coverage', /coverage|insured|limit|guarantee/i],
      ['Deductible', /deductible/i],
      ['Premium', /premium/i],
      ['Subsidy', /subsid/i],
      ['Coinsurance', /coinsur/i],
      ['Cap', /\bcap\b|maximum/i],
    ] as const) {
      const line = categoryLine(label, policy.fields, pattern);
      if (line !== undefined) lines.push(line);
    }
    lines.push({ label: 'Acres', value: String(acres) });
    if (cause !== undefined) lines.push({ label: 'Cause', value: cause.label });
    if (input.claimNoticeDays !== undefined) {
      lines.push({
        label: 'Claim window',
        value: `${input.claimNoticeDays} day${input.claimNoticeDays === 1 ? '' : 's'} after the loss`,
        tone: input.claimNoticeMet === false ? 'danger' : 'info',
      });
      if (input.claimNoticeMet === false) {
        warnings.push(
          input.claimTimelinessReason ??
            'The claim was reported outside the notice window and is refused.',
        );
      }
    }
    if (input.claimNoticeHoursLeft !== undefined) {
      lines.push({
        label: 'Notice clock',
        value:
          input.claimNoticeHoursLeft === 0
            ? '0 h left'
            : `${input.claimNoticeHoursLeft} h left`,
        tone: input.claimNoticeHoursLeft === 0 ? 'danger' : 'warning',
      });
    }
    if (input.claimDocumentsComplete === false) {
      warnings.push(
        'Claim documents are incomplete - attach every required document before filing.',
      );
    }

    if (policy.status !== undefined && BAD_STATUS.test(policy.status)) {
      const message = `Policy status is ${policy.status}; a cancelled or lapsed policy cannot accept a claim. Renew it first.`;
      warnings.push(message);
      claimBlock = { reason: 'policy-inactive', message };
    }
    const claimEntries = Object.entries(policy.fields).filter(([key]) =>
      /claim/i.test(key),
    );
    const recordedClaim = claimEntries.find(
      ([key, value]) =>
        /reported|open|pending|settled|paid/i.test(key) && !isEmpty(value),
    );
    if (recordedClaim !== undefined) {
      duplicateClaim = {
        key: recordedClaim[0],
        value: formatValue(recordedClaim[0], recordedClaim[1]),
      };
      const message = `Already filed - see ${titleCase(recordedClaim[0])}: ${formatValue(recordedClaim[0], recordedClaim[1])}. A second claim is refused until it settles.`;
      warnings.push(message);
      claimBlock = { reason: 'claim-filed', message };
    }
    for (const [key, value] of entriesMatching(policy.fields, DEADLINE_KEY)) {
      const days = daysUntil(value);
      lines.push({
        label: titleCase(key),
        value:
          days === undefined
            ? `${formatValue(key, value)} · no game-clock countdown`
            : days < 0
              ? `${formatValue(key, value)} · ${Math.abs(days)} day(s) past`
              : `${formatValue(key, value)} · ${days} day(s) left`,
        tone:
          days !== undefined && days < 0
            ? 'danger'
            : days !== undefined && days <= 14
              ? 'warning'
              : 'info',
      });
      if (days === undefined || days > 14) continue;
      warnings.push(
        days < 0
          ? `${titleCase(key)}: deadline passed ${Math.abs(days)} days ago.`
          : `${titleCase(key)}: deadline in ${days} days.`,
      );
    }
    const insuredAcres = policyInsuredAcres(policy);
    if (insuredAcres !== undefined && acres > insuredAcres) {
      warnings.push(
        `Claimed acres (${acres}) exceed insured acres (${insuredAcres}); reduce the claim to ${insuredAcres} - the form should refuse more.`,
      );
    }
    const evidence = entriesMatching(policy.fields, EVIDENCE_KEY);
    for (const [key, value] of evidence) {
      const missing = isEmpty(value);
      lines.push({
        label: titleCase(key),
        value: missing ? 'missing' : formatValue(key, value),
        tone: missing ? 'warning' : 'success',
      });
    }
    if (evidence.some(([, value]) => isEmpty(value))) {
      warnings.push('Collect evidence documents');
    }
    const estimate = indemnityEntry(policy.fields);
    const estimateSettled =
      estimate !== undefined && SETTLED_KEY.test(estimate[0]);
    lines.push(
      estimate === undefined
        ? {
            label: 'Indemnity',
            value: 'estimate at adjuster review',
            tone: 'muted',
          }
        : {
            label: 'Indemnity',
            value: `${formatValue(estimate[0], estimate[1])} · ${estimateSettled ? 'settled' : 'estimate'}`,
            tone: estimateSettled ? 'success' : 'muted',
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

  return {
    lines,
    warnings,
    ...(duplicateClaim === undefined ? {} : { duplicateClaim }),
    ...(claimBlock === undefined ? {} : { claimBlock }),
  };
}
