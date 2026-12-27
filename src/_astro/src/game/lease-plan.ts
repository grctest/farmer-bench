import { uniqueBy } from 'remeda';
import type { EntityRecordView } from '@/api/types.ts';
import { money, titleCase } from '@/lib/format';
import { asRecord } from './format';
import type { PlanLine } from './season-plan';
import type { GameActionView } from './types';

// @lat: [[web-client#Web client#Game logic#Lease plan]]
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

export interface LeaseNegotiationRow {
  readonly id: string;
  readonly status: string;
  readonly counterpartyId: string;
  readonly counterpartyKind?: string;
  readonly subjectId?: string;
  readonly rounds: number;
  readonly maxRounds?: number;
  readonly latestOfferCents?: number;
  readonly latestBy?: string;
  readonly agreedPriceCents?: number;
  readonly expiresDay?: number;
  readonly markCents?: number;
  readonly bandMinCents?: number;
  readonly bandMaxCents?: number;
  readonly tradeBlockCode?: string;
  readonly enablingTool?: string;
  readonly canOffer: boolean;
  readonly canSettle: boolean;
  readonly canReopen: boolean;
}

const REOPENABLE = new Set(['expired', 'refused', 'withdrawn']);

function str(value: unknown): string | undefined {
  return typeof value === 'string' && value.length > 0 ? value : undefined;
}

/**
 * Lease negotiation sessions from the shared negotiation desk view. Only
 * sessions whose subject is a lease are kept, optionally narrowed to one lease
 * id. Every value is published by the session; nothing is estimated.
 */
export function leaseNegotiations(
  sessions: readonly unknown[],
  leaseId?: string,
): LeaseNegotiationRow[] {
  const rows: LeaseNegotiationRow[] = [];
  for (const raw of sessions) {
    const session = asRecord(raw);
    if (session['subjectKind'] !== 'lease') continue;
    const id = str(session['id']);
    const counterpartyId = str(session['counterpartyId']);
    if (id === undefined || counterpartyId === undefined) continue;
    const subjectId = str(session['subjectId']);
    if (leaseId !== undefined && subjectId !== leaseId) continue;
    const status = str(session['status']) ?? 'unknown';
    const offers = Array.isArray(session['offers'])
      ? session['offers']
          .map(asRecord)
          .filter((offer) => typeof offer['priceCents'] === 'number')
      : [];
    const latest = offers.at(-1);
    const rounds = offers.reduce(
      (max, offer) =>
        Math.max(max, typeof offer['round'] === 'number' ? offer['round'] : 0),
      0,
    );
    const agreed = session['agreedPriceCents'];
    const expiresDay = session['expiresDay'];
    const maxRounds = session['maxRounds'];
    const markCents = session['markCents'];
    const bandMinCents = session['bandMinCents'];
    const bandMaxCents = session['bandMaxCents'];
    const tradeBlockCode = str(asRecord(session['tradeBlock'])['code']);
    const latestBy = str(latest?.['by']);
    const counterpartyKind = str(session['counterpartyKind']);
    const enablingTool = str(session['enablingTool']);
    rows.push({
      id,
      status,
      counterpartyId,
      ...(counterpartyKind === undefined ? {} : { counterpartyKind }),
      ...(subjectId === undefined ? {} : { subjectId }),
      rounds,
      ...(typeof maxRounds === 'number' ? { maxRounds } : {}),
      ...(latest === undefined
        ? {}
        : { latestOfferCents: latest['priceCents'] as number }),
      ...(latestBy === undefined ? {} : { latestBy }),
      ...(typeof agreed === 'number' ? { agreedPriceCents: agreed } : {}),
      ...(typeof expiresDay === 'number' ? { expiresDay } : {}),
      ...(typeof markCents === 'number' ? { markCents } : {}),
      ...(typeof bandMinCents === 'number' ? { bandMinCents } : {}),
      ...(typeof bandMaxCents === 'number' ? { bandMaxCents } : {}),
      ...(tradeBlockCode === undefined ? {} : { tradeBlockCode }),
      ...(enablingTool === undefined ? {} : { enablingTool }),
      canOffer: status === 'open',
      canSettle: status === 'accepted' && typeof agreed === 'number',
      canReopen: REOPENABLE.has(status),
    });
  }
  return rows;
}

export function leaseLandlordLabel(
  lease: LeaseChoice | undefined,
  neighbours: readonly { readonly id: string; readonly name?: string }[] = [],
  records: readonly EntityRecordView[] = [],
): string | undefined {
  const landlordId = lease?.fields['landlordId'];
  if (typeof landlordId !== 'string' || landlordId.length === 0) {
    return undefined;
  }
  return (
    neighbours.find((neighbour) => neighbour.id === landlordId)?.name ??
    records.find((record) => record.id === landlordId)?.label ??
    landlordId
  );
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
  ] as const) {
    const line = categoryLine(label, fields, pattern);
    if (line !== undefined) lines.push(line);
  }
  const shareEntries = Object.entries(fields).filter(([key]) =>
    CROP_SHARE.test(key),
  );
  if (shareEntries.length > 0) {
    lines.push({
      label: 'Crop share',
      value: shareEntries
        .map(([key, value]) =>
          typeof value === 'number'
            ? `${Math.round((value <= 1 ? value * 100 : value) * 10) / 10}%`
            : valueText(key, value),
        )
        .join(' · '),
    });
  }
  const flexEntries = Object.entries(fields).filter(([key]) =>
    /flex|trigger/i.test(key),
  );
  if (flexEntries.length > 0) {
    lines.push({
      label: 'Flex terms',
      value: flexEntries
        .map(([key, value]) => `${labelFor(key)} ${valueText(key, value)}`)
        .join(' · '),
    });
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
  const deadlineWarnings: string[] = [];
  for (const [key, value] of Object.entries(fields)) {
    const days = deadlineDays(key, value, currentDay);
    if (days === undefined || days > 30) continue;
    const rounded = Math.round(days);
    const warning =
      rounded < 0
        ? `${labelFor(key)} passed ${Math.abs(rounded)} days ago; renew or renegotiate now.`
        : `${labelFor(key)} is due in ${rounded} days; renew or give notice.`;
    deadlineWarnings.push(warning);
  }
  warnings.push(...uniqueBy(deadlineWarnings, (warning) => warning));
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
