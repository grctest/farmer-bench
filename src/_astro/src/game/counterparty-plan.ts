import { groupBy } from 'remeda';
import type { UnknownRecord } from 'type-fest';
import type { EntityRecordView } from '@/api/types.ts';
import { money, titleCase } from '@/lib/format';
import type { PlanLine, PlanTone } from './season-plan';

// @lat: [[web-client#Web client#Game logic#Counterparty directory]]
type Scalar = string | number | boolean;
type Facts = Readonly<Record<string, Scalar>>;

const COUNTERPARTY_KIND =
  /landlord|coop|processor|regulator|buyer|supplier|community|neighbour|organization|food.?bank|town|broker|elevator/i;
const COMMUNITY_KEYS = [
  'reputation',
  'regulatorStanding',
  'coop',
  'neighbours',
] as const;
const ROW_LIMIT = 40;
const HISTORY_LIMIT = 12;
const LOW_STANDING = 35;

function isScalar(value: unknown): value is Scalar {
  return (
    typeof value === 'string' ||
    typeof value === 'number' ||
    typeof value === 'boolean'
  );
}

function toNumber(value: unknown): number | undefined {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : undefined;
  }
  if (typeof value === 'string' && value.trim().length > 0) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : undefined;
  }
  return undefined;
}

function firstString(facts: Facts, pattern: RegExp): string | undefined {
  for (const [key, value] of Object.entries(facts)) {
    if (!pattern.test(key)) continue;
    if (typeof value === 'string' && value.length > 0) return value;
  }
  return undefined;
}

function firstNumber(facts: Facts, pattern: RegExp): number | undefined {
  for (const [key, value] of Object.entries(facts)) {
    if (!pattern.test(key)) continue;
    const parsed = toNumber(value);
    if (parsed !== undefined) return parsed;
  }
  return undefined;
}

function firstBoolean(facts: Facts, pattern: RegExp): boolean | undefined {
  for (const [key, value] of Object.entries(facts)) {
    if (!pattern.test(key)) continue;
    if (typeof value === 'boolean') return value;
    if (typeof value === 'number') return value !== 0;
    if (typeof value === 'string') {
      if (/^(true|yes|1)$/i.test(value)) return true;
      if (/^(false|no|0)$/i.test(value)) return false;
    }
  }
  return undefined;
}

function flattenScalars(
  value: unknown,
  prefix: string,
  out: Record<string, Scalar>,
  depth = 0,
): void {
  if (depth > 3) return;
  if (isScalar(value)) {
    if (prefix.length > 0) out[prefix] = value;
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((entry, index) => {
      flattenScalars(
        entry,
        prefix.length === 0 ? String(index) : `${prefix}.${index}`,
        out,
        depth + 1,
      );
    });
    return;
  }
  if (typeof value !== 'object' || value === null) return;
  for (const [key, entry] of Object.entries(value)) {
    flattenScalars(
      entry,
      prefix.length === 0 ? key : `${prefix}.${key}`,
      out,
      depth + 1,
    );
  }
}

function rowFromFacts(
  id: string,
  kind: string,
  role: string | undefined,
  facts: Facts,
): CounterpartyRow {
  const name = firstString(facts, /(^|\.)(name|displayName)$/i);
  const standing = firstNumber(facts, /standing|trust|relationship/i);
  const band = firstString(facts, /band|rating|tier/i);
  const reputationScore = firstNumber(facts, /reputation|score/i);
  const blacklisted = firstBoolean(facts, /blacklist|blocked|banned/i);
  const lastCause = firstString(facts, /lastReason/i);
  const lastCauseDay = firstNumber(facts, /lastUpdateDay/i);
  const defaults = firstNumber(facts, /(^|\.)defaults$/i);
  const violations = firstNumber(facts, /(^|\.)violations$/i);
  const distanceKm =
    firstNumber(facts, /(^|\.)distanceKm$/i) ??
    firstNumber(facts, /(^|\.)distance$/i);
  const bearing = firstNumber(facts, /(^|\.)bearing/i);
  return {
    id,
    kind,
    ...(name === undefined ? {} : { name }),
    ...(role === undefined ? {} : { role }),
    ...(standing === undefined ? {} : { standing }),
    ...(band === undefined ? {} : { band }),
    ...(reputationScore === undefined ? {} : { reputationScore }),
    ...(blacklisted === undefined ? {} : { blacklisted }),
    ...(lastCause === undefined ? {} : { lastCause }),
    ...(lastCauseDay === undefined ? {} : { lastCauseDay }),
    ...(defaults === undefined ? {} : { defaults }),
    ...(violations === undefined ? {} : { violations }),
    ...(distanceKm === undefined ? {} : { distanceKm }),
    ...(bearing === undefined ? {} : { bearing }),
  };
}

const GENERIC_KIND =
  /^(neighbour|neighbor|community|organization|counterparty|record)$/i;

function mergeRows(
  base: CounterpartyRow,
  extra: CounterpartyRow,
): CounterpartyRow {
  const name = base.name ?? extra.name;
  const role = base.role ?? extra.role;
  const standing = base.standing ?? extra.standing;
  const band = base.band ?? extra.band;
  const reputationScore = base.reputationScore ?? extra.reputationScore;
  const blacklisted = base.blacklisted ?? extra.blacklisted;
  const lastCause = base.lastCause ?? extra.lastCause;
  const lastCauseDay = base.lastCauseDay ?? extra.lastCauseDay;
  const defaults = base.defaults ?? extra.defaults;
  const violations = base.violations ?? extra.violations;
  const distanceKm = base.distanceKm ?? extra.distanceKm;
  const bearing = base.bearing ?? extra.bearing;
  const kind =
    GENERIC_KIND.test(base.kind) && !GENERIC_KIND.test(extra.kind)
      ? extra.kind
      : base.kind;
  return {
    id: base.id,
    kind,
    ...(name === undefined ? {} : { name }),
    ...(role === undefined ? {} : { role }),
    ...(standing === undefined ? {} : { standing }),
    ...(band === undefined ? {} : { band }),
    ...(reputationScore === undefined ? {} : { reputationScore }),
    ...(blacklisted === undefined ? {} : { blacklisted }),
    ...(lastCause === undefined ? {} : { lastCause }),
    ...(lastCauseDay === undefined ? {} : { lastCauseDay }),
    ...(defaults === undefined ? {} : { defaults }),
    ...(violations === undefined ? {} : { violations }),
    ...(distanceKm === undefined ? {} : { distanceKm }),
    ...(bearing === undefined ? {} : { bearing }),
  };
}

function scalarFacts(value: Scalar): Record<string, Scalar> {
  if (typeof value === 'number') return { score: value };
  if (typeof value === 'boolean') return { blacklisted: value };
  return { band: value };
}

function communityRow(key: string, facts: Facts): CounterpartyRow {
  const id =
    firstString(
      facts,
      /(^|\.)(id|counterpartyId|organizationId|coopId|regulatorId|landlordId|buyerId|supplierId)$/i,
    ) ?? `community:${key}`;
  const kind = firstString(facts, /(^|\.)(kind|type)$/i) ?? 'community';
  const role =
    firstString(facts, /(^|\.)(role|relationship)$/i) ??
    (key === 'neighbours' ? kind : key);
  const row = rowFromFacts(id, kind, role, facts);
  const acres = firstNumber(facts, /(^|\.)acres$/i);
  const withAcres =
    acres === undefined ? row : { ...row, acres };
  const score = firstNumber(facts, /score/i);
  if (key === 'regulatorStanding' && withAcres.standing === undefined) {
    return score === undefined ? withAcres : { ...withAcres, standing: score };
  }
  if (key === 'reputation' && withAcres.reputationScore === undefined) {
    return score === undefined
      ? withAcres
      : { ...withAcres, reputationScore: score };
  }
  return withAcres;
}

function communityRows(community: unknown): CounterpartyRow[] {
  const slice =
    typeof community === 'object' && community !== null
      ? (community as Record<string, unknown>)
      : {};
  const rows: CounterpartyRow[] = [];
  for (const key of COMMUNITY_KEYS) {
    const value = slice[key];
    if (value === undefined) continue;
    if (Array.isArray(value)) {
      value.forEach((entry, index) => {
        const facts: Record<string, Scalar> = isScalar(entry)
          ? scalarFacts(entry)
          : {};
        if (!isScalar(entry)) flattenScalars(entry, '', facts);
        if (Object.keys(facts).length === 0) return;
        const row = communityRow(key, facts);
        rows.push({
          ...row,
          id:
            row.id === `community:${key}`
              ? `community:${key}:${index + 1}`
              : row.id,
        });
      });
      continue;
    }
    if (isScalar(value)) {
      rows.push(communityRow(key, scalarFacts(value)));
      continue;
    }
    const facts: Record<string, Scalar> = {};
    flattenScalars(value, '', facts);
    if (Object.keys(facts).length > 0) rows.push(communityRow(key, facts));
  }
  return rows;
}

export interface CounterpartyRow {
  readonly id: string;
  readonly kind: string;
  readonly name?: string;
  readonly role?: string;
  readonly standing?: number;
  readonly band?: string;
  readonly reputationScore?: number;
  readonly blacklisted?: boolean;
  /** Latest reputation cause the engine kept, with its day. */
  readonly lastCause?: string;
  readonly lastCauseDay?: number;
  readonly defaults?: number;
  readonly violations?: number;
  /** Published neighbour distance and bearing, when the community slice carries them. */
  readonly distanceKm?: number;
  readonly bearing?: number;
  /** Acreage the counterparty publishes (e.g. a landlord's parcel), when known. */
  readonly acres?: number;
}

/**
 * Counterparty directory from entity records plus the community slice.
 * Rows are deduped by id (records first) and bounded to 40.
 */
export function counterparties(
  records: readonly EntityRecordView[],
  community: unknown = {},
): CounterpartyRow[] {
  const rows: CounterpartyRow[] = records
    .filter((record) => COUNTERPARTY_KIND.test(record.kind))
    .map((record) => {
      const facts: Record<string, Scalar> = {};
      for (const [key, value] of Object.entries(record.fields ?? {})) {
        if (isScalar(value)) facts[key] = value;
      }
      const role = firstString(facts, /role|type|category/i);
      return rowFromFacts(record.id, record.kind, role, facts);
    });
  rows.push(...communityRows(community));
  const byId = new Map<string, CounterpartyRow>();
  for (const row of rows) {
    const existing = byId.get(row.id);
    byId.set(row.id, existing === undefined ? row : mergeRows(existing, row));
  }
  return [...byId.values()].slice(0, ROW_LIMIT);
}

export interface CounterpartyHistoryRow {
  readonly day?: number;
  readonly text: string;
}

function dayOf(record: EntityRecordView): number | undefined {
  const fields = record.fields ?? {};
  const direct =
    firstNumber(fields, /^day$/i) ??
    firstNumber(fields, /dayNumber|atDay|eventDay|^date$/i) ??
    firstNumber(fields, /day$/i);
  if (direct !== undefined) return direct;
  const match = /day\s*(\d+)/i.exec(
    `${record.detail ?? ''} ${record.label ?? ''}`,
  );
  return match === null ? undefined : Number(match[1]);
}

function recordText(record: EntityRecordView): string {
  if (typeof record.detail === 'string' && record.detail.length > 0) {
    return record.detail;
  }
  if (typeof record.label === 'string' && record.label.length > 0) {
    return record.label;
  }
  const fields = Object.entries(record.fields ?? {})
    .filter(([, value]) => isScalar(value))
    .map(([key, value]) => `${key}=${String(value)}`);
  return fields.length > 0
    ? `${record.kind}: ${fields.join(', ')}`
    : `${record.kind} ${record.id}`;
}

function mentions(record: EntityRecordView, id: string): boolean {
  const escaped = id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, 'i');
  const haystack = [
    record.id,
    record.label ?? '',
    record.detail ?? '',
    ...Object.values(record.fields ?? {}).map((value) => String(value)),
  ].join(' ');
  return pattern.test(haystack);
}

/**
 * Linked or mentioning records for one counterparty, bounded to 12.
 * The counterparty's own record is not part of its history.
 */
export function counterpartyHistory(
  records: readonly EntityRecordView[],
  id: string,
): CounterpartyHistoryRow[] {
  return records
    .filter(
      (record) =>
        record.id !== id &&
        ((record.links?.includes(id) ?? false) || mentions(record, id)),
    )
    .slice(0, HISTORY_LIMIT)
    .map((record) => {
      const day = dayOf(record);
      return {
        ...(day === undefined ? {} : { day }),
        text: recordText(record),
      };
    });
}

export interface CounterpartyCause {
  readonly day?: number;
  readonly kind: string;
  readonly delta?: number;
  readonly source: 'complaint' | 'donation' | 'reputation';
  readonly detail?: string;
}

const CAUSE_LIMIT = 12;

function objectOf(value: unknown): UnknownRecord {
  return typeof value === 'object' && value !== null
    ? (value as UnknownRecord)
    : {};
}

/**
 * Per-event standing causes from the community slice: complaint notices with
 * their signed delta, food-bank donations with their standing gain, and the
 * latest reputation reason the engine kept. A notice the engine did not
 * attribute to this counterparty is left out rather than guessed onto it.
 */
export function counterpartyCauses(
  community: unknown,
  id: string,
): CounterpartyCause[] {
  const slice = objectOf(community);
  const causes: CounterpartyCause[] = [];
  const standing = objectOf(slice['standing']);
  for (const entry of Array.isArray(standing['complaintChain'])
    ? standing['complaintChain']
    : []) {
    const record = objectOf(entry);
    if (record['neighbourId'] !== id) continue;
    const delta = toNumber(record['standingDelta']);
    causes.push({
      ...(typeof record['day'] === 'number' ? { day: record['day'] } : {}),
      kind: typeof record['kind'] === 'string' ? record['kind'] : 'complaint',
      ...(delta === undefined ? {} : { delta }),
      source: 'complaint',
    });
  }
  const neighbours = Array.isArray(slice['neighbours'])
    ? slice['neighbours']
    : [];
  for (const entry of neighbours) {
    const neighbour = objectOf(entry);
    if (neighbour['id'] !== id) continue;
    for (const donationEntry of Array.isArray(neighbour['donationHistory'])
      ? neighbour['donationHistory']
      : []) {
      const donation = objectOf(donationEntry);
      const gain = toNumber(donation['standingGain']);
      const amountCents = toNumber(donation['amountCents']);
      const transferId = donation['transferId'];
      const lotId = donation['lotId'];
      const quantity = toNumber(donation['quantity']);
      const destinationName = donation['destinationName'];
      const facts = [
        `${
          amountCents === undefined
            ? 'amount not published'
            : money(amountCents)
        } · standing only, not added to the score`,
        ...(quantity === undefined ? [] : [`${quantity} units`]),
        ...(typeof lotId === 'string' ? [`lot ${lotId}`] : []),
        ...(typeof destinationName === 'string'
          ? [`to ${destinationName}`]
          : []),
        ...(typeof transferId === 'string' ? [`receipt ${transferId}`] : []),
      ];
      causes.push({
        ...(typeof donation['day'] === 'number'
          ? { day: donation['day'] }
          : {}),
        kind: 'donation',
        ...(gain === undefined ? {} : { delta: gain }),
        source: 'donation',
        detail: facts.join(' · '),
      });
    }
  }
  const reputation = Array.isArray(slice['reputation'])
    ? slice['reputation']
    : [];
  for (const entry of reputation) {
    const record = objectOf(entry);
    if (record['counterpartyId'] !== id) continue;
    const reason =
      typeof record['lastReason'] === 'string' ? record['lastReason'] : '';
    if (reason.length === 0 || reason === 'no history') continue;
    causes.push({
      ...(typeof record['lastUpdateDay'] === 'number'
        ? { day: record['lastUpdateDay'] }
        : {}),
      kind: reason,
      source: 'reputation',
    });
  }
  return causes
    .sort((left, right) => (left.day ?? 0) - (right.day ?? 0))
    .slice(-CAUSE_LIMIT);
}

export interface CounterpartyPlanEntity extends CounterpartyRow {
  readonly label?: string;
  readonly detail?: string;
  readonly fields?: Readonly<Record<string, Scalar>>;
}

export interface CounterpartyPlan {
  readonly lines: readonly PlanLine[];
  readonly warnings: readonly string[];
}

const CONTRACT_FIELD = /contract|agreement|lease|renew|expire|term|endDay/i;
const PAYMENT_FIELD =
  /payment|payable|receivable|invoice|amountDue|balance|rent|owed|due.*cents|cents.*due/i;
const DUE_FIELD = /due|expire|end|renew|overdue/i;
const CONSUMED_FIELD =
  /^(id|kind|role|label|detail|standing|band|reputationScore|blacklisted)$/i;

function labelFor(key: string): string {
  return titleCase(
    key.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/[.]+/g, ' '),
  );
}

function valueText(key: string, value: Scalar): string {
  if (typeof value === 'boolean') return value ? 'yes' : 'no';
  if (typeof value === 'number' && /cents/i.test(key)) return money(value);
  return String(value);
}

/** One band vocabulary for every surface, matching the engine's community bands. */
export function bandFor(score: number): string {
  if (score >= 85) return 'ally';
  if (score >= 65) return 'friendly';
  if (score >= 35) return 'neutral';
  if (score >= 15) return 'strained';
  return 'hostile';
}

export interface NextBandThreshold {
  readonly at: number;
  readonly band: string;
}

/** The next standing threshold that upgrades the band, if one remains. */
export function nextBandThreshold(score: number): NextBandThreshold | undefined {
  if (score < 15) return { at: 15, band: 'strained' };
  if (score < 35) return { at: 35, band: 'neutral' };
  if (score < 65) return { at: 65, band: 'friendly' };
  if (score < 85) return { at: 85, band: 'ally' };
  return undefined;
}

function scoreTone(score: number | undefined): PlanTone {
  if (score === undefined) return 'muted';
  if (score < LOW_STANDING) return 'danger';
  if (score < 65) return 'warning';
  return 'success';
}

function bandTone(band: string): PlanTone {
  if (/trusted|good|ally|friendly|clear/i.test(band)) return 'success';
  if (/watch|strained/i.test(band)) return 'warning';
  if (/blacklist|blocked|banned|hostile/i.test(band)) return 'danger';
  return 'info';
}

function planFields(entity: CounterpartyPlanEntity): Record<string, Scalar> {
  const fields: Record<string, Scalar> = {};
  for (const [key, value] of Object.entries(entity.fields ?? {})) {
    if (isScalar(value)) fields[key] = value;
  }
  for (const [key, value] of Object.entries(entity)) {
    if (key === 'fields' || key === 'detail' || key === 'label') continue;
    if (isScalar(value)) fields[key] = value;
  }
  return fields;
}

/**
 * Standing, blacklist and contract/payment lines for one counterparty.
 * Absent values are labelled, never guessed.
 */
export function counterpartyPlan(
  entity?: CounterpartyPlanEntity,
): CounterpartyPlan {
  if (entity === undefined) {
    return { lines: [], warnings: ['No counterparty selected.'] };
  }
  const fields = planFields(entity);
  const standing =
    entity.standing ?? firstNumber(fields, /standing|trust|relationship/i);
  const band = entity.band ?? firstString(fields, /band|rating|tier/i);
  const reputationScore =
    entity.reputationScore ?? firstNumber(fields, /reputation|score/i);
  const blacklisted =
    entity.blacklisted ?? firstBoolean(fields, /blacklist|blocked|banned/i);
  const shownBand =
    band ?? (standing === undefined ? undefined : bandFor(standing));
  const lines: PlanLine[] = [
    { label: 'Counterparty', value: entity.label ?? entity.id },
    { label: 'Kind', value: entity.kind },
  ];
  if (entity.role !== undefined) {
    lines.push({ label: 'Role', value: entity.role });
  }
  lines.push({
    label: 'Standing',
    value: standing === undefined ? 'not reported' : `${standing}/100`,
    tone: scoreTone(standing),
  });
  if (shownBand !== undefined) {
    lines.push({
      label: 'Band',
      value: shownBand,
      tone: bandTone(shownBand),
    });
  }
  if (reputationScore !== undefined && reputationScore !== standing) {
    lines.push({
      label: 'Reputation',
      value: `${reputationScore}/100`,
      tone: scoreTone(reputationScore),
    });
  }
  if (blacklisted !== undefined) {
    lines.push({
      label: 'Blacklist',
      value: blacklisted ? 'yes' : 'no',
      tone: blacklisted ? 'danger' : 'success',
    });
  }
  if (entity.lastCause !== undefined) {
    lines.push({
      label: 'Last standing cause',
      value: `${entity.lastCause}${
        entity.lastCauseDay === undefined ? '' : ` (day ${entity.lastCauseDay})`
      }`,
      tone: 'info',
    });
  }
  if (entity.defaults !== undefined && entity.defaults > 0) {
    lines.push({
      label: 'Defaults',
      value: String(entity.defaults),
      tone: 'warning',
    });
  }
  if (entity.violations !== undefined && entity.violations > 0) {
    lines.push({
      label: 'Violations',
      value: String(entity.violations),
      tone: 'danger',
    });
  }
  const seen = new Set<string>();
  for (const [key, value] of Object.entries(fields)) {
    if (CONSUMED_FIELD.test(key)) continue;
    if (!CONTRACT_FIELD.test(key) && !PAYMENT_FIELD.test(key)) continue;
    const label = labelFor(key);
    if (seen.has(label)) continue;
    seen.add(label);
    lines.push({
      label,
      value: valueText(key, value),
      tone: DUE_FIELD.test(key) ? 'warning' : 'info',
    });
  }

  const warnings: string[] = [];
  const addWarning = (warning: string): void => {
    if (!warnings.includes(warning)) warnings.push(warning);
  };
  if (standing === undefined) {
    addWarning(
      'No standing is on record for this counterparty; reputation and terms are unknown.',
    );
  } else if (standing < LOW_STANDING) {
    addWarning(
      `Standing is low (${standing}/100); expect worse terms or refused contracts.`,
    );
  }
  if (blacklisted === true) {
    addWarning(
      'Counterparty is blacklisted; contracts may be refused until standing recovers.',
    );
  }
  for (const [key, value] of Object.entries(fields)) {
    if (CONSUMED_FIELD.test(key)) continue;
    if (DUE_FIELD.test(key)) {
      addWarning(`${labelFor(key)} needs attention: ${valueText(key, value)}.`);
    } else if (
      typeof value === 'string' &&
      /overdue|past due|default/i.test(value)
    ) {
      addWarning(
        `${labelFor(key)} is ${value}; settle it to protect standing.`,
      );
    }
  }
  return { lines, warnings };
}

export interface CounterpartyGroup {
  readonly kind: string;
  readonly rows: readonly CounterpartyRow[];
}

/** Groups counterparty rows by role, falling back to kind. */
export function counterpartyGroups(
  rows: readonly CounterpartyRow[],
): CounterpartyGroup[] {
  const buckets = groupBy(rows, (row) => row.role ?? row.kind);
  return Object.entries(buckets)
    .sort(([left], [right]) => left.localeCompare(right))
    .map(([kind, entries]) => ({ kind, rows: entries }));
}
