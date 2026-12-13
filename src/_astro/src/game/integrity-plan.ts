import type { EntityRecordView } from '@/api/types.ts';
import { asRecord } from './format.ts';

type Scalar = string | number | boolean;
type Fields = Readonly<Record<string, Scalar>>;

/** NAV identity check: assets - liabilities should equal the reported NAV. */
export interface NavResidual {
  readonly assetsCents: number;
  readonly liabilitiesCents: number;
  readonly navCents: number;
  readonly residualCents: number;
  readonly ok: boolean;
}

/** One collateral asset with its stated value and active lien. */
export interface CollateralRow {
  readonly id: string;
  readonly kind: string;
  readonly valueCents?: number;
  readonly lienCents?: number;
  /** Lien divided by value; only present when both numbers are reported. */
  readonly ratio?: number;
}

/** Crop-insurance policy APH, coverage and indemnity figures. */
export interface InsuranceAphRow {
  readonly id: string;
  readonly aph?: number;
  readonly coverageCents?: number;
  readonly indemnityCents?: number;
  readonly status?: string;
}

/** Futures position marks, maintenance floor and margin balance. */
export interface FuturesMarkRow {
  readonly id: string;
  readonly markCents?: number;
  readonly floorCents?: number;
  readonly marginCents?: number;
  readonly liquidationRisk?: boolean;
}

/** One delivery booking with its queue state. */
export interface DeliveryBookingRow {
  readonly id: string;
  readonly status: string;
  readonly dueDay?: number;
  readonly remainingUnits?: number;
  readonly nextAction?: string;
}

/** Lowercase and strip separators so engine, wire and label keys all match. */
function normalize(key: string): string {
  return key.toLowerCase().replace(/[^a-z0-9]/g, '');
}

/** Scalar fields of a record, ignoring nested or malformed values. */
function fieldsOf(record: EntityRecordView): Fields {
  const fields: Record<string, Scalar> = {};
  for (const [key, value] of Object.entries(asRecord(record.fields))) {
    if (
      typeof value === 'string' ||
      typeof value === 'number' ||
      typeof value === 'boolean'
    ) {
      fields[key] = value;
    }
  }
  return fields;
}

function numberValue(value: Scalar | undefined): number | undefined {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : undefined;
  }
  if (typeof value === 'string' && value.trim().length > 0) {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : undefined;
  }
  return undefined;
}

/** First finite number whose key matches, preferring cents keys then short keys. */
function pickNumber(
  fields: Fields,
  include: RegExp,
  exclude?: RegExp,
): number | undefined {
  const candidates: { key: string; value: number }[] = [];
  for (const [rawKey, rawValue] of Object.entries(fields)) {
    const key = normalize(rawKey);
    if (!include.test(key) || (exclude?.test(key) ?? false)) continue;
    const value = numberValue(rawValue);
    if (value !== undefined) candidates.push({ key, value });
  }
  candidates.sort(
    (left, right) =>
      Number(!left.key.includes('cents')) -
        Number(!right.key.includes('cents')) ||
      left.key.length - right.key.length,
  );
  return candidates[0]?.value;
}

function pickString(fields: Fields, include: RegExp): string | undefined {
  let best: { key: string; value: string } | undefined;
  for (const [rawKey, rawValue] of Object.entries(fields)) {
    const key = normalize(rawKey);
    if (!include.test(key) || typeof rawValue !== 'string') continue;
    const value = rawValue.trim();
    if (value.length === 0) continue;
    if (best === undefined || key.length < best.key.length) {
      best = { key, value };
    }
  }
  return best?.value;
}

function booleanValue(value: Scalar): boolean | undefined {
  if (typeof value === 'boolean') return value;
  if (typeof value === 'number') {
    return value === 0 ? false : value === 1 ? true : undefined;
  }
  const text = value.trim().toLowerCase();
  if (text === 'true' || text === 'yes' || text === 'y' || text === '1') {
    return true;
  }
  if (text === 'false' || text === 'no' || text === 'n' || text === '0') {
    return false;
  }
  return undefined;
}

function pickBoolean(fields: Fields, include: RegExp): boolean | undefined {
  let best: { key: string; value: boolean } | undefined;
  for (const [rawKey, rawValue] of Object.entries(fields)) {
    const key = normalize(rawKey);
    if (!include.test(key)) continue;
    const value = booleanValue(rawValue);
    if (value === undefined) continue;
    if (best === undefined || key.length < best.key.length) {
      best = { key, value };
    }
  }
  return best?.value;
}

/**
 * Checks the reported NAV identity. Returns undefined unless assets,
 * liabilities and NAV are all present, because a partial sum would be a
 * made-up number rather than a reconciliation.
 */
export function navResidual(finance: unknown): NavResidual | undefined {
  const fields: Record<string, Scalar> = {};
  for (const [key, value] of Object.entries(asRecord(finance))) {
    if (
      typeof value === 'string' ||
      typeof value === 'number' ||
      typeof value === 'boolean'
    ) {
      fields[key] = value;
    }
  }
  const assetsCents = pickNumber(fields, /assets/);
  const liabilitiesCents = pickNumber(fields, /liabilit/);
  const navCents = pickNumber(fields, /nav|networth/);
  if (
    assetsCents === undefined ||
    liabilitiesCents === undefined ||
    navCents === undefined
  ) {
    return undefined;
  }
  const residualCents = assetsCents - liabilitiesCents - navCents;
  return {
    assetsCents,
    liabilitiesCents,
    navCents,
    residualCents,
    ok: Math.abs(residualCents) <= 1,
  };
}

const COLLATERAL_KIND = /collateral|lien|pledge|loan|credit|mortgage|borrow/;
const COLLATERAL_FIELD = /lien|pledge|collateral/;
const COLLATERAL_VALUE = /value|apprais|worth|market/;
const COLLATERAL_LIEN =
  /lien|pledge|owed|outstanding|debt|balance|encumb|principal/;

/** Collateral-like records with value, lien and a derived lien ratio. */
export function collateralRows(
  records: readonly EntityRecordView[],
): CollateralRow[] {
  const rows: CollateralRow[] = [];
  for (const record of records) {
    const fields = fieldsOf(record);
    const kindMatch = COLLATERAL_KIND.test(record.kind);
    const fieldMatch = Object.keys(fields)
      .map(normalize)
      .some((key) => COLLATERAL_FIELD.test(key));
    if (!kindMatch && !fieldMatch) continue;
    const valueCents = pickNumber(fields, COLLATERAL_VALUE);
    const lienCents = pickNumber(fields, COLLATERAL_LIEN);
    if (!kindMatch && valueCents === undefined && lienCents === undefined) {
      continue;
    }
    const ratio =
      valueCents !== undefined && lienCents !== undefined && valueCents > 0
        ? lienCents / valueCents
        : undefined;
    rows.push({
      id: record.id,
      kind: record.kind,
      ...(valueCents === undefined ? {} : { valueCents }),
      ...(lienCents === undefined ? {} : { lienCents }),
      ...(ratio === undefined ? {} : { ratio }),
    });
  }
  return rows;
}

const INSURANCE_KIND = /insurance|policy|coverage|certif|claim/;
const INSURANCE_FIELD = /aph|indemnity/;
const APH_KEY = /aph|approvedyield/;
const COVERAGE_KEY = /coverage|insured/;
const COVERAGE_EXCLUDE = /level|pct|percent|acre|rate/;
const INDEMNITY_KEY = /indemnity|payout|settled.*cents/;
const INSURANCE_STATUS = /status|state/;

/** Insurance policies with APH, coverage, indemnity and status when reported. */
export function insuranceAph(
  records: readonly EntityRecordView[],
): InsuranceAphRow[] {
  const rows: InsuranceAphRow[] = [];
  for (const record of records) {
    const fields = fieldsOf(record);
    const kindMatch = INSURANCE_KIND.test(record.kind);
    const fieldMatch = Object.keys(fields)
      .map(normalize)
      .some((key) => INSURANCE_FIELD.test(key));
    if (!kindMatch && !fieldMatch) continue;
    const aph = pickNumber(fields, APH_KEY);
    const coverageCents = pickNumber(fields, COVERAGE_KEY, COVERAGE_EXCLUDE);
    const indemnityCents = pickNumber(fields, INDEMNITY_KEY);
    const status = pickString(fields, INSURANCE_STATUS);
    rows.push({
      id: record.id,
      ...(aph === undefined ? {} : { aph }),
      ...(coverageCents === undefined ? {} : { coverageCents }),
      ...(indemnityCents === undefined ? {} : { indemnityCents }),
      ...(status === undefined ? {} : { status }),
    });
  }
  return rows;
}

const FUTURES_KIND = /position|futures|margin|hedge|option/;
const FUTURES_FIELD = /mark|margin|floor|liquidat/;
const MARK_KEY = /mark(?!et)/;
const FLOOR_KEY = /floor|maintenance/;
const MARGIN_KEY = /margin/;
const MARGIN_EXCLUDE = /call|risk|level|pct|rate|deadline|asset/;
const RISK_KEY = /liquidat|callrisk|marginrisk|risk|margin.*call/;

/** Futures positions with marks, maintenance floor, margin and call risk. */
export function futuresMarks(
  records: readonly EntityRecordView[],
): FuturesMarkRow[] {
  const rows: FuturesMarkRow[] = [];
  for (const record of records) {
    const fields = fieldsOf(record);
    const kindMatch = FUTURES_KIND.test(record.kind);
    const fieldMatch = Object.keys(fields)
      .map(normalize)
      .some((key) => FUTURES_FIELD.test(key));
    if (!kindMatch && !fieldMatch) continue;
    const markCents = pickNumber(fields, MARK_KEY);
    const floorCents = pickNumber(fields, FLOOR_KEY);
    const marginCents = pickNumber(fields, MARGIN_KEY, MARGIN_EXCLUDE);
    const liquidationRisk = pickBoolean(fields, RISK_KEY);
    rows.push({
      id: record.id,
      ...(markCents === undefined ? {} : { markCents }),
      ...(floorCents === undefined ? {} : { floorCents }),
      ...(marginCents === undefined ? {} : { marginCents }),
      ...(liquidationRisk === undefined ? {} : { liquidationRisk }),
    });
  }
  return rows;
}

const DELIVERY_KIND =
  /delivery|booking|ticket|contract|elevator|slot|queue|haul|settlement|obligation/;
const DELIVERY_FIELD = /delivery|booking|remaining|shortfall|nextaction/;
const DELIVERY_STATUS = /status|state/;
const DELIVERY_DUE = /due.*day|delivery.*day|pickup.*day|ship.*day|slot.*day/;
const DELIVERY_REMAINING =
  /remaining|outstanding|shortfall|left|open.*(quantity|unit|bu)/;
const DELIVERY_NEXT = /nextaction|nextstep|recommendedaction|^action$|action$/;

/** Delivery-like records with status, due day, remaining units and next step. */
export function deliveryBookings(
  records: readonly EntityRecordView[],
): DeliveryBookingRow[] {
  const rows: DeliveryBookingRow[] = [];
  for (const record of records) {
    const fields = fieldsOf(record);
    const keys = Object.keys(fields).map(normalize);
    const kindMatch = DELIVERY_KIND.test(record.kind);
    const fieldMatch = keys.some((key) => DELIVERY_FIELD.test(key));
    if (!kindMatch && !fieldMatch) continue;
    const status = pickString(fields, DELIVERY_STATUS) ?? 'not reported';
    const dueDay =
      pickNumber(fields, DELIVERY_DUE) ?? pickNumber(fields, /^day$/);
    const remainingUnits = pickNumber(fields, DELIVERY_REMAINING);
    const nextAction = pickString(fields, DELIVERY_NEXT);
    rows.push({
      id: record.id,
      status,
      ...(dueDay === undefined ? {} : { dueDay }),
      ...(remainingUnits === undefined ? {} : { remainingUnits }),
      ...(nextAction === undefined ? {} : { nextAction }),
    });
  }
  return rows;
}

/** One warning per id that appears under more than one record kind. */
export function dedupeWarnings(records: readonly EntityRecordView[]): string[] {
  const kindsById = new Map<string, Set<string>>();
  for (const record of records) {
    const kinds = kindsById.get(record.id) ?? new Set<string>();
    kinds.add(record.kind);
    kindsById.set(record.id, kinds);
  }
  return [...kindsById.entries()]
    .filter(([, kinds]) => kinds.size > 1)
    .sort(([left], [right]) => left.localeCompare(right))
    .map(
      ([id, kinds]) =>
        `Duplicate id ${id} appears as ${[...kinds].sort().join(', ')}.`,
    );
}
