import type { EntityRecordView } from '@/api/types.ts';
import { money, titleCase } from '@/lib/format';
import type { PlanLine } from './season-plan';
import type { GameActionView } from './types';

export type LeaseScalar = string | number | boolean;

export interface LeaseChoice {
  readonly id: string;
  readonly kind: string;
  readonly label?: string;
  readonly status?: string;
  readonly fields: Readonly<Record<string, LeaseScalar>>;
}

export interface LeasePlan {
  readonly lines: readonly PlanLine[];
  readonly warnings: readonly string[];
}

export interface LeasePlanInput {
  readonly lease: LeaseChoice | undefined;
  readonly action?: GameActionView;
  readonly currentDay?: number;
}

const LEASE_KIND = /lease|agreement|easement|rental|tenancy/i;
const STATUS_KEY = /status|standing|state/i;
const ACRES = /acre/i;
const RENT = /rent|payment|amount/i;
const TERM_END = /endDay|expires|dueDay|termEnd/i;
const DAYS_LEFT = /daysUntil|remaining/i;
const CROP_SHARE = /share/i;
const DEADLINE = /endDay|expires|dueDay|termEnd/i;
const NOTICE_DEADLINE = /(notice|renew).*(day|date|deadline)/i;
const APPROVAL = /approval|signature|signed/i;
const BAD_STATUS = /expired|notice|holdover|default/i;
const GOOD_STATUS = /active|current|renewed|signed|paid/i;
const CENTS = /cents/i;

function scalarFields(
  fields: Readonly<Record<string, unknown>> | undefined,
): Record<string, LeaseScalar> {
  const scalars: Record<string, LeaseScalar> = {};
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
  fields: Readonly<Record<string, LeaseScalar>>,
): string | undefined {
  for (const [key, value] of Object.entries(fields)) {
    if (STATUS_KEY.test(key) && typeof value === 'string' && value.length > 0) {
      return value;
    }
  }
  return undefined;
}

export function leaseChoices(
  records: readonly EntityRecordView[],
): LeaseChoice[] {
  return records
    .filter((record) => LEASE_KIND.test(record.kind))
    .map((record) => {
      const fields = scalarFields(record.fields);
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

function valueText(key: string, value: LeaseScalar): string {
  if (typeof value === 'boolean') return value ? 'yes' : 'no';
  if (typeof value === 'number' && CENTS.test(key)) return money(value);
  return String(value);
}

function labelFor(key: string): string {
  return titleCase(key.replace(/([a-z0-9])([A-Z])/g, '$1 $2'));
}

function categoryLine(
  label: string,
  fields: Readonly<Record<string, LeaseScalar>>,
  pattern: RegExp,
): PlanLine | undefined {
  const entries = Object.entries(fields).filter(([key]) => pattern.test(key));
  if (entries.length === 0) return undefined;
  return {
    label,
    value: entries.map(([key, value]) => valueText(key, value)).join(' · '),
  };
}

function deadlineDays(
  key: string,
  value: LeaseScalar,
  currentDay: number | undefined,
): number | undefined {
  if (typeof value !== 'number' || !Number.isFinite(value)) return undefined;
  if (DAYS_LEFT.test(key)) return value;
  if (!DEADLINE.test(key) && !NOTICE_DEADLINE.test(key)) return undefined;
  if (currentDay === undefined) return undefined;
  return value - currentDay;
}

export function leasePlan(input: LeasePlanInput): LeasePlan {
  const { lease, currentDay } = input;
  if (lease === undefined) return { lines: [], warnings: [] };

  const fields = lease.fields;
  const status = lease.status ?? statusOf(fields);
  const lines: PlanLine[] = [
    { label: 'Lease', value: lease.label ?? lease.id },
    { label: 'Kind', value: lease.kind },
    {
      label: 'Status',
      value: status ?? 'not reported',
      tone:
        status === undefined
          ? 'muted'
          : BAD_STATUS.test(status)
            ? 'danger'
            : GOOD_STATUS.test(status)
              ? 'success'
              : 'info',
    },
  ];
  for (const [label, pattern] of [
    ['Acres', ACRES],
    ['Rent', RENT],
    ['Term end', TERM_END],
    ['Days left', DAYS_LEFT],
    ['Crop share', CROP_SHARE],
  ] as const) {
    const line = categoryLine(label, fields, pattern);
    if (line !== undefined) lines.push(line);
  }
  if (input.action !== undefined) {
    lines.push({
      label: 'Renewal form',
      value: input.action.label,
      tone: input.action.available ? 'info' : 'warning',
    });
  }

  const warnings: string[] = [];
  if (status !== undefined && BAD_STATUS.test(status)) {
    warnings.push(`Lease status is ${status}; confirm renewal or exit terms.`);
  }
  const seen = new Set<string>();
  for (const [key, value] of Object.entries(fields)) {
    const days = deadlineDays(key, value, currentDay);
    if (days === undefined || days > 30) continue;
    const rounded = Math.round(days);
    const warning =
      rounded < 0
        ? `${labelFor(key)} passed ${Math.abs(rounded)} days ago; renew or renegotiate now.`
        : `${labelFor(key)} is due in ${rounded} days; renew or give notice.`;
    if (seen.has(warning)) continue;
    seen.add(warning);
    warnings.push(warning);
  }
  if (!Object.keys(fields).some((key) => RENT.test(key))) {
    warnings.push('No rent amount is on file.');
  }
  if (!Object.keys(fields).some((key) => ACRES.test(key))) {
    warnings.push('No acreage is on file.');
  }
  for (const [key, value] of Object.entries(fields)) {
    if (APPROVAL.test(key) && value === false) {
      warnings.push(`Approval pending: ${labelFor(key)}.`);
    }
  }
  return { lines, warnings };
}
