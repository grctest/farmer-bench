import { sumBy } from 'remeda';
import type { EntityRecordView } from '@/api/types.ts';
import { asRecord } from './format.ts';

// @lat: [[web-client#Web client#Game logic#Finance plan]]
type Scalar = string | number | boolean;
type Facts = Readonly<Record<string, Scalar>>;

/** Covenant health shown as a badge on the finance desk. */
export type CovenantStatus = 'ok' | 'watch' | 'breach' | 'unknown';

/** One loan-like record with the terms it actually reports. */
export interface LoanRow {
  readonly id: string;
  readonly kind: string;
  /** Player-facing record name when the record publishes one. */
  readonly label?: string;
  readonly principalCents?: number;
  readonly ratePct?: number;
  readonly paymentCents?: number;
  readonly dueDay?: number;
  readonly remainingCents?: number;
}

/** Operating-line position; each figure is omitted when not reported. */
export interface CreditLine {
  readonly limitCents?: number;
  readonly drawnCents?: number;
  readonly availableCents?: number;
  /** Drawn divided by limit, in percent, only when both are reported. */
  readonly usedPct?: number;
}

/** A collateral-like asset with value, lien and a derived lien ratio. */
export interface CollateralRow {
  readonly id: string;
  /** Player-facing record name when the record publishes one. */
  readonly label?: string;
  readonly valueCents?: number;
  readonly lienCents?: number;
  /** Lien divided by value; only present when both numbers are reported. */
  readonly ratio?: number;
}

/** One lender covenant with its reported test inputs and derived status. */
export interface CovenantRow {
  readonly id: string;
  readonly metric?: string;
  readonly threshold?: number;
  readonly actual?: number;
  readonly status: CovenantStatus;
  readonly daysLeft?: number;
}

/** One insurance policy or claim record with its reported terms. */
export interface PolicyRow {
  readonly id: string;
  readonly kind: string;
  readonly label?: string;
  readonly coverageCents?: number;
  readonly premiumCents?: number;
  readonly deductibleCents?: number;
  readonly expiresDay?: number;
  readonly claimStatus?: string;
}

const LOAN_KIND = /loan|mortgage|note|borrow|debt|lend|credit/i;
const CREDIT_LINE_KIND = /line|revolving|draw/i;
const COLLATERAL_KIND = /collateral|lien|pledge|mortgage|security/i;
const COVENANT_KIND = /covenant|compliance|condition/i;
const POLICY_KIND = /insurance|policy|coverage|claim|indemnity/i;

const DECLARED_KIND = /^(kind|type|product)$/i;
const DECLARED_LOAN = /loan|mortgage|note|borrow|debt/i;

const PRINCIPAL_KEY =
  /principal|loan.?amount|original.?amount|amount.?borrowed|borrowed.?amount/i;
const AMOUNT_KEY = /^amount(cents)?$|loan.*amount|amount.*loan/i;
const RATE_KEY = /rate|apr|apy|interest.*(bps|pct|percent)|(bps|pct|percent)$/i;
const RATE_EXCLUDE = /charged|paid|accrued|fee|penalt/i;
const PAYMENT_KEY =
  /payment|installment|instalment|scheduled.*amount|due.*amount/i;
const MONEY_EXCLUDE = /day|date|pct|percent|rate|year|count/i;
const DUE_DAY_KEY = /due.*day|payment.*day|next.*due|maturity.*day/i;
const REMAINING_KEY = /remaining|balance|outstanding|payoff|owed/i;
const LIMIT_KEY = /limit|ceiling|max.*draw|authori[sz]ed/i;
const DRAWN_KEY = /drawn|used|outstanding|balance|borrowed/i;
const DRAWN_EXCLUDE = /available|limit|remaining|pct|percent/i;
const AVAILABLE_KEY =
  /available|headroom|remaining.*credit|credit.*remaining|undrawn/i;
const USED_PCT_KEY = /used.*(pct|percent)|utiliz/i;

const VALUE_KEY = /value|apprais|worth|market/i;
const LIEN_KEY = /lien|pledge|owed|outstanding|debt|balance|encumb|principal/i;

const THRESHOLD_KEY =
  /threshold|limit|target|requirement|maximum|minimum|max|min|cap/i;
const ACTUAL_KEY = /actual|current|observed|value/i;
const METRIC_KEY = /metric|covenant|test|measure|name/i;
const CHECK_DAY_KEY = /check.*day|next.*check|due.*day|review.*day|deadline/i;
const DAYS_LEFT_KEY = /days?.*(left|until|remaining)|remaining.*days/i;

const COVERAGE_KEY = /coverage|insured|sum.?insured|limit/i;
const COVERAGE_EXCLUDE =
  /level|pct|percent|acre|rate|premium|deductible|day|date|year/i;
const PREMIUM_KEY = /premium/i;
const DEDUCTIBLE_KEY = /deductible/i;
const EXPIRES_KEY = /expir|term.*end|end.?day|policy.*end|renewal.*day/i;
const CLAIM_STATUS_KEY =
  /claim.*(status|state|outcome)|(status|state|outcome).*claim/i;

const PASS_STATUS =
  /^(ok|okay|pass|passed|met|satisfied|compliant|good|green|clear)$/i;
const WATCH_STATUS = /watch|warn|near|amber|pending|review/i;
const BREACH_STATUS = /breach|fail|failed|violat|miss|default|red|exceed|over/i;

function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

function round3(value: number): number {
  return Math.round(value * 1000) / 1000;
}

function factsOf(record: EntityRecordView): Facts {
  const facts: Record<string, Scalar> = {};
  for (const [key, value] of Object.entries(record.fields ?? {})) {
    if (typeof value === 'string' || typeof value === 'boolean') {
      facts[key] = value;
    } else if (typeof value === 'number' && Number.isFinite(value)) {
      facts[key] = value;
    }
  }
  return facts;
}

function numberEntry(
  fields: Facts,
  include: RegExp,
  exclude?: RegExp,
): readonly [string, number] | undefined {
  for (const [key, value] of Object.entries(fields)) {
    if (typeof value !== 'number' || !Number.isFinite(value)) continue;
    if (exclude?.test(key) ?? false) continue;
    if (include.test(key)) return [key, value];
  }
  return undefined;
}

function pickNumber(
  fields: Facts,
  include: RegExp,
  exclude?: RegExp,
): number | undefined {
  return numberEntry(fields, include, exclude)?.[1];
}

function pickString(fields: Facts, include: RegExp): string | undefined {
  for (const [key, value] of Object.entries(fields)) {
    if (
      typeof value === 'string' &&
      value.trim().length > 0 &&
      include.test(key)
    ) {
      return value;
    }
  }
  return undefined;
}

function hasNumber(fields: Facts, include: RegExp): boolean {
  return pickNumber(fields, include) !== undefined;
}

/** Fraction-or-percent rates: bps becomes percent, sub-1 values are fractions. */
function ratePctFor(key: string, value: number): number {
  if (/bps/i.test(key)) return round1(value / 100);
  if (/pct|percent/i.test(key) || value > 1) return round1(value);
  return round1(value * 100);
}

/** Loans and mortgages with the principal, rate, payment, due day and balance they report. */
export function loanRows(records: readonly EntityRecordView[]): LoanRow[] {
  const rows: LoanRow[] = [];
  for (const record of records) {
    const fields = factsOf(record);
    const kindMatch =
      LOAN_KIND.test(record.kind) && !CREDIT_LINE_KIND.test(record.kind);
    const declared = pickString(fields, DECLARED_KIND);
    const declaredMatch =
      declared !== undefined && DECLARED_LOAN.test(declared);
    const fieldMatch =
      hasNumber(fields, PRINCIPAL_KEY) ||
      hasNumber(fields, REMAINING_KEY) ||
      hasNumber(fields, RATE_KEY);
    if (!kindMatch && !(declaredMatch && fieldMatch)) continue;
    const principalCents =
      pickNumber(fields, PRINCIPAL_KEY) ?? pickNumber(fields, AMOUNT_KEY);
    const rateEntry = numberEntry(fields, RATE_KEY, RATE_EXCLUDE);
    const paymentCents = pickNumber(fields, PAYMENT_KEY, MONEY_EXCLUDE);
    const dueDay = pickNumber(fields, DUE_DAY_KEY);
    const remainingCents = pickNumber(fields, REMAINING_KEY);
    rows.push({
      id: record.id,
      kind: record.kind,
      ...(record.label === undefined ? {} : { label: record.label }),
      ...(principalCents === undefined ? {} : { principalCents }),
      ...(rateEntry === undefined
        ? {}
        : { ratePct: ratePctFor(rateEntry[0], rateEntry[1]) }),
      ...(paymentCents === undefined ? {} : { paymentCents }),
      ...(dueDay === undefined ? {} : { dueDay }),
      ...(remainingCents === undefined ? {} : { remainingCents }),
    });
  }
  return rows;
}

/** Operating-line limit, drawn balance, available credit and utilisation. */
export function creditLine(records: readonly EntityRecordView[]): CreditLine {
  for (const record of records) {
    const fields = factsOf(record);
    const limitCents = pickNumber(fields, LIMIT_KEY);
    const lineKind =
      /credit|line|revolving/i.test(record.kind) ||
      Object.keys(fields).some((key) => /line|credit/i.test(key));
    if (limitCents === undefined || !lineKind) continue;
    const drawnCents = pickNumber(fields, DRAWN_KEY, DRAWN_EXCLUDE);
    const availableCents = pickNumber(fields, AVAILABLE_KEY);
    const explicitPct = pickNumber(fields, USED_PCT_KEY);
    const usedPct =
      explicitPct ??
      (drawnCents !== undefined && limitCents > 0
        ? round1((drawnCents / limitCents) * 100)
        : undefined);
    return {
      limitCents,
      ...(drawnCents === undefined ? {} : { drawnCents }),
      ...(availableCents === undefined ? {} : { availableCents }),
      ...(usedPct === undefined ? {} : { usedPct }),
    };
  }
  return {};
}

/** Collateral-like records with value, lien and a derived lien ratio. */
export function collateralRows(
  records: readonly EntityRecordView[],
): CollateralRow[] {
  const rows: CollateralRow[] = [];
  for (const record of records) {
    const fields = factsOf(record);
    const kindMatch = COLLATERAL_KIND.test(record.kind);
    const fieldMatch = Object.keys(fields).some((key) =>
      /lien|pledge|collateral/i.test(key),
    );
    if (!kindMatch && !fieldMatch) continue;
    const valueCents = pickNumber(fields, VALUE_KEY);
    const lienCents = pickNumber(fields, LIEN_KEY);
    if (!kindMatch && valueCents === undefined && lienCents === undefined) {
      continue;
    }
    const ratio =
      valueCents !== undefined && lienCents !== undefined && valueCents > 0
        ? round3(lienCents / valueCents)
        : undefined;
    rows.push({
      id: record.id,
      ...(record.label === undefined ? {} : { label: record.label }),
      ...(valueCents === undefined ? {} : { valueCents }),
      ...(lienCents === undefined ? {} : { lienCents }),
      ...(ratio === undefined ? {} : { ratio }),
    });
  }
  return rows;
}

function statusOfText(text: string): CovenantStatus {
  if (BREACH_STATUS.test(text)) return 'breach';
  if (WATCH_STATUS.test(text)) return 'watch';
  if (PASS_STATUS.test(text)) return 'ok';
  return 'unknown';
}

function covenantStatus(
  fields: Facts,
  metric: string | undefined,
  record: EntityRecordView,
  thresholdEntry: readonly [string, number] | undefined,
  actual: number | undefined,
): CovenantStatus {
  for (const [key, value] of Object.entries(fields)) {
    if (typeof value === 'boolean' && /breach|violat|exceed/i.test(key)) {
      return value ? 'breach' : 'ok';
    }
    if (typeof value === 'boolean' && /pass|met|compli/i.test(key)) {
      return value ? 'ok' : 'breach';
    }
    if (
      typeof value === 'string' &&
      /status|state|result/i.test(key) &&
      value.trim().length > 0
    ) {
      return statusOfText(value);
    }
  }
  if (thresholdEntry === undefined || actual === undefined) return 'unknown';
  const hay = `${record.kind} ${record.id} ${metric ?? ''} ${thresholdEntry[0]}`;
  const floor = /min|minimum|floor|at.?least|working.?capital|coverage/i.test(
    hay,
  );
  const ceiling =
    /max|maximum|ceiling|at.?most|debt.?to|leverage|capex|(^|[_\s])cap([_\s]|$)/i.test(
      hay,
    );
  const threshold = thresholdEntry[1];
  if (floor && !ceiling) {
    if (actual < threshold) return 'breach';
    return actual < threshold * 1.1 ? 'watch' : 'ok';
  }
  if (ceiling && !floor) {
    if (actual > threshold) return 'breach';
    return actual > threshold * 0.9 ? 'watch' : 'ok';
  }
  return 'unknown';
}

/** Lender covenants with threshold, actual, status and days to the next check. */
export function covenantRows(
  records: readonly EntityRecordView[],
  currentDay?: number,
): CovenantRow[] {
  const rows: CovenantRow[] = [];
  for (const record of records) {
    const fields = factsOf(record);
    const kindMatch = COVENANT_KIND.test(record.kind);
    const thresholdEntry = numberEntry(fields, THRESHOLD_KEY);
    const actualEntry = numberEntry(fields, ACTUAL_KEY, THRESHOLD_KEY);
    const fieldMatch =
      thresholdEntry !== undefined && actualEntry !== undefined;
    if (!kindMatch && !fieldMatch) continue;
    const metric =
      pickString(fields, METRIC_KEY) ??
      (record.label === undefined ? undefined : record.label);
    const threshold = thresholdEntry?.[1];
    const actual = actualEntry?.[1];
    const explicitDays = pickNumber(fields, DAYS_LEFT_KEY);
    const checkDay = pickNumber(fields, CHECK_DAY_KEY);
    const daysLeft =
      explicitDays ??
      (checkDay !== undefined && currentDay !== undefined
        ? Math.round(checkDay - currentDay)
        : undefined);
    rows.push({
      id: record.id,
      ...(metric === undefined ? {} : { metric }),
      ...(threshold === undefined ? {} : { threshold }),
      ...(actual === undefined ? {} : { actual }),
      status: covenantStatus(fields, metric, record, thresholdEntry, actual),
      ...(daysLeft === undefined ? {} : { daysLeft }),
    });
  }
  return rows;
}

/** One NAV bucket line: the reported key and its cents value. */
export interface NavBucket {
  readonly label: string;
  readonly cents: number;
}

/** Asset and liability buckets with a NAV identity check when computable. */
export interface AssetLiabilityBuckets {
  readonly assets: readonly NavBucket[];
  readonly liabilities: readonly NavBucket[];
  readonly navCents?: number;
  /** Assets minus liabilities minus NAV; only when all three are present. */
  readonly residualCents?: number;
}

const BUCKET_KEY =
  /asset|liabilit|debt|equity|collateral|receivable|inventory|land|machine|loan|credit/i;
const BUCKET_NAV_KEY =
  /^(nav|networth|equity|ownerequity|totalequity)(cents|value|amount)?$/;
const STRONG_NAV_KEY = /^(nav|networth)/;
const ASSET_KEY = /asset|collateral|receivable|inventory|land|machine|equity/i;
const LIABILITY_KEY =
  /liabilit|debt|loan|borrow|owed|owe|payable|mortgage|lien|credit/i;
const BUCKET_EXCLUDE =
  /limit|available|headroom|undrawn|pct|percent|rate|count|acre|day|days|year|years/i;

function navKey(label: string): boolean {
  return BUCKET_NAV_KEY.test(label.toLowerCase().replace(/[^a-z0-9]/g, ''));
}

function sumCents(rows: readonly NavBucket[]): number {
  return sumBy(rows, (row) => row.cents);
}

/**
 * Splits scalar money entries into asset and liability buckets. Only keys that
 * name a bucket and carry a finite number are read; a NAV key is reported
 * separately, and the residual is left undefined unless assets, liabilities and
 * NAV are all present, because a partial identity would be a made-up number.
 */
export function assetLiabilityBuckets(fields: unknown): AssetLiabilityBuckets {
  const assets: NavBucket[] = [];
  const liabilities: NavBucket[] = [];
  let navCents: number | undefined;
  let weakNavCents: number | undefined;
  for (const [label, value] of Object.entries(asRecord(fields))) {
    if (typeof value !== 'number' || !Number.isFinite(value)) continue;
    if (navKey(label)) {
      if (STRONG_NAV_KEY.test(label.toLowerCase().replace(/[^a-z0-9]/g, ''))) {
        navCents ??= value;
      } else {
        weakNavCents ??= value;
      }
      continue;
    }
    if (!BUCKET_KEY.test(label) || BUCKET_EXCLUDE.test(label)) continue;
    if (ASSET_KEY.test(label)) {
      assets.push({ label, cents: value });
    } else if (LIABILITY_KEY.test(label)) {
      liabilities.push({ label, cents: value });
    }
  }
  navCents ??= weakNavCents;
  const residualCents =
    assets.length > 0 && liabilities.length > 0 && navCents !== undefined
      ? sumCents(assets) - sumCents(liabilities) - navCents
      : undefined;
  return {
    assets,
    liabilities,
    ...(navCents === undefined ? {} : { navCents }),
    ...(residualCents === undefined ? {} : { residualCents }),
  };
}

const NAV_RECORD_KIND = /nav|balance|ledger|asset|liabilit/i;
const MAX_NAV_BUCKETS = 20;

/**
 * Merges NAV buckets from the finance slice and from NAV-like records. Labels
 * are deduped so a bucket reported twice is counted once, each list is bounded
 * to 20 rows, and the residual is computed from the full deduped set before the
 * bound is applied.
 */
export function navBreakdown(
  records: readonly EntityRecordView[],
  finance: unknown,
): AssetLiabilityBuckets {
  const assets = new Map<string, number>();
  const liabilities = new Map<string, number>();
  let navCents: number | undefined;
  const sources: unknown[] = [finance];
  for (const record of records) {
    if (NAV_RECORD_KIND.test(record.kind)) sources.push(record.fields);
  }
  for (const source of sources) {
    const buckets = assetLiabilityBuckets(source);
    for (const row of buckets.assets) {
      if (!assets.has(row.label)) assets.set(row.label, row.cents);
    }
    for (const row of buckets.liabilities) {
      if (!liabilities.has(row.label)) liabilities.set(row.label, row.cents);
    }
    navCents ??= buckets.navCents;
  }
  const assetRows = [...assets].map(([label, cents]) => ({ label, cents }));
  const liabilityRows = [...liabilities].map(([label, cents]) => ({
    label,
    cents,
  }));
  const residualCents =
    assetRows.length > 0 && liabilityRows.length > 0 && navCents !== undefined
      ? sumCents(assetRows) - sumCents(liabilityRows) - navCents
      : undefined;
  return {
    assets: assetRows.slice(0, MAX_NAV_BUCKETS),
    liabilities: liabilityRows.slice(0, MAX_NAV_BUCKETS),
    ...(navCents === undefined ? {} : { navCents }),
    ...(residualCents === undefined ? {} : { residualCents }),
  };
}

/** Insurance policies and claims with coverage, premium, deductible, expiry and claim status. */
export function policyRows(records: readonly EntityRecordView[]): PolicyRow[] {
  const rows: PolicyRow[] = [];
  for (const record of records) {
    if (!POLICY_KIND.test(record.kind)) continue;
    const fields = factsOf(record);
    const coverageCents = pickNumber(fields, COVERAGE_KEY, COVERAGE_EXCLUDE);
    const premiumCents = pickNumber(fields, PREMIUM_KEY, MONEY_EXCLUDE);
    const deductibleCents = pickNumber(
      fields,
      DEDUCTIBLE_KEY,
      /pct|percent|rate|level/i,
    );
    const expiresDay = pickNumber(fields, EXPIRES_KEY, /year/i);
    const claimStatus =
      pickString(fields, CLAIM_STATUS_KEY) ??
      (/claim/i.test(record.kind)
        ? pickString(fields, /status|state|outcome/i)
        : undefined);
    rows.push({
      id: record.id,
      kind: record.kind,
      ...(record.label === undefined ? {} : { label: record.label }),
      ...(coverageCents === undefined ? {} : { coverageCents }),
      ...(premiumCents === undefined ? {} : { premiumCents }),
      ...(deductibleCents === undefined ? {} : { deductibleCents }),
      ...(expiresDay === undefined ? {} : { expiresDay }),
      ...(claimStatus === undefined ? {} : { claimStatus }),
    });
  }
  return rows;
}

const APH_KEY = /^aph|(^|_)aph($|_)|approved.?yield/i;
const INDEMNITY_KEY = /indemnity|payout/i;
const APPEAL_DAYS_KEY = /appeal.*days|days.*appeal/i;

/** One policy's reported terms; every key is omitted when the record lacks it. */
export interface PolicyDetail {
  readonly coverageCents?: number;
  readonly premiumCents?: number;
  readonly deductibleCents?: number;
  readonly expiresDay?: number;
  readonly daysLeft?: number;
  readonly claimStatus?: string;
  readonly aph?: number;
  /** Always an estimate: only the adjuster settles an indemnity. */
  readonly indemnityCents?: number;
  readonly appealDaysLeft?: number;
}

/** Policy terms the record actually reports, with no derived numbers. */
export function policyDetail(record: EntityRecordView): PolicyDetail {
  const fields = factsOf(record);
  const coverageCents = pickNumber(fields, COVERAGE_KEY, COVERAGE_EXCLUDE);
  const premiumCents = pickNumber(fields, PREMIUM_KEY, MONEY_EXCLUDE);
  const deductibleCents = pickNumber(
    fields,
    DEDUCTIBLE_KEY,
    /pct|percent|rate|level/i,
  );
  const expiresDay = pickNumber(fields, EXPIRES_KEY, /year/i);
  const daysLeft = pickNumber(fields, DAYS_LEFT_KEY, /appeal/i);
  const claimStatus =
    pickString(fields, CLAIM_STATUS_KEY) ??
    (/claim/i.test(record.kind)
      ? pickString(fields, /status|state|outcome/i)
      : undefined);
  const aph = pickNumber(fields, APH_KEY, /history|years?/i);
  const indemnityCents = pickNumber(fields, INDEMNITY_KEY, /pct|percent|rate/i);
  const appealDaysLeft = pickNumber(fields, APPEAL_DAYS_KEY);
  return {
    ...(coverageCents === undefined ? {} : { coverageCents }),
    ...(premiumCents === undefined ? {} : { premiumCents }),
    ...(deductibleCents === undefined ? {} : { deductibleCents }),
    ...(expiresDay === undefined ? {} : { expiresDay }),
    ...(daysLeft === undefined ? {} : { daysLeft }),
    ...(claimStatus === undefined ? {} : { claimStatus }),
    ...(aph === undefined ? {} : { aph }),
    ...(indemnityCents === undefined ? {} : { indemnityCents }),
    ...(appealDaysLeft === undefined ? {} : { appealDaysLeft }),
  };
}

const BORROWING_COLLATERAL_KEY =
  /borrowing.?base|collateral.*(cents|value|amount)|(cents|value|amount).*collateral|eligible.*(cents|value)|advance.*cents/i;
const BORROWING_COLLATERAL_EXCLUDE =
  /lien|headroom|available|limit|pct|percent|rate|day|date/i;
const BORROWING_BORROWED_KEY =
  /borrowed|outstanding|drawn|loan.*balance|debt.*(cents|balance)|(cents|balance).*debt/i;
const BORROWING_BORROWED_EXCLUDE =
  /headroom|available|limit|collateral|base|pct|percent|rate|day|date|lien/i;
const BORROWING_HEADROOM_KEY = /headroom|available.*(credit|borrow)|undrawn/i;
const LIEN_RELEASED_KEY = /lien.*releas|releas.*lien/i;
const LIEN_STATUS_KEY = /lien.*(status|state)|(status|state).*lien/i;

/** Borrowing-base position; headroom is only computed from two reported numbers. */
export interface BorrowingBase {
  readonly collateralCents?: number;
  readonly borrowedCents?: number;
  readonly headroomCents?: number;
  readonly lienReleased?: boolean;
  readonly lienStatus?: string;
}

/** Lien and borrowing-base facts as records report them. */
export function borrowingBase(
  records: readonly EntityRecordView[],
): BorrowingBase {
  let collateralCents: number | undefined;
  let borrowedCents: number | undefined;
  let reportedHeadroom: number | undefined;
  let lienReleased: boolean | undefined;
  let lienStatus: string | undefined;
  for (const record of records) {
    const fields = factsOf(record);
    collateralCents ??= pickNumber(
      fields,
      BORROWING_COLLATERAL_KEY,
      BORROWING_COLLATERAL_EXCLUDE,
    );
    borrowedCents ??= pickNumber(
      fields,
      BORROWING_BORROWED_KEY,
      BORROWING_BORROWED_EXCLUDE,
    );
    reportedHeadroom ??= pickNumber(
      fields,
      BORROWING_HEADROOM_KEY,
      /pct|percent|limit|collateral|base/i,
    );
    if (lienReleased === undefined) {
      for (const [key, value] of Object.entries(fields)) {
        if (typeof value === 'boolean' && LIEN_RELEASED_KEY.test(key)) {
          lienReleased = value;
          break;
        }
      }
    }
    lienStatus ??= pickString(fields, LIEN_STATUS_KEY);
  }
  const headroomCents =
    collateralCents !== undefined && borrowedCents !== undefined
      ? (reportedHeadroom ?? collateralCents - borrowedCents)
      : undefined;
  return {
    ...(collateralCents === undefined ? {} : { collateralCents }),
    ...(borrowedCents === undefined ? {} : { borrowedCents }),
    ...(headroomCents === undefined ? {} : { headroomCents }),
    ...(lienReleased === undefined ? {} : { lienReleased }),
    ...(lienStatus === undefined ? {} : { lienStatus }),
  };
}

const COOP_KIND = /coop|patronage|capital.?call/i;
const COOP_FIELD = /coop|patronage|capital.?call|retained.*equity/i;
const PATRONAGE_KEY = /patronage/i;
const PATRONAGE_EXCLUDE = /year|index|pct|percent|rate|split/i;
const EQUITY_KEY = /retained.*equity|equity/i;
const EQUITY_EXCLUDE = /year|index|pct|percent|rate|value|haircut|shares/i;
const CAPITAL_CALL_KEY = /capital.?call/i;
const CAPITAL_CALL_EXCLUDE = /year|index|pct|percent|rate|deferr|paid|due/i;
const COOP_DUE_KEY =
  /capital.?call.*due|due.*capital.?call|call.*day|due.*day/i;

/** Co-op capital position; each figure is omitted when not reported. */
export interface CoopCapital {
  readonly patronageCents?: number;
  readonly retainedEquityCents?: number;
  readonly capitalCallCents?: number;
  readonly dueDay?: number;
}

/** Patronage, retained equity, capital call and due day from co-op records. */
export function coopCapital(records: readonly EntityRecordView[]): CoopCapital {
  let patronageCents: number | undefined;
  let retainedEquityCents: number | undefined;
  let capitalCallCents: number | undefined;
  let dueDay: number | undefined;
  for (const record of records) {
    const fields = factsOf(record);
    const coopish =
      COOP_KIND.test(record.kind) ||
      Object.keys(fields).some((key) => COOP_FIELD.test(key));
    if (!coopish) continue;
    patronageCents ??= pickNumber(fields, PATRONAGE_KEY, PATRONAGE_EXCLUDE);
    retainedEquityCents ??= pickNumber(fields, EQUITY_KEY, EQUITY_EXCLUDE);
    capitalCallCents ??= pickNumber(
      fields,
      CAPITAL_CALL_KEY,
      CAPITAL_CALL_EXCLUDE,
    );
    dueDay ??= pickNumber(fields, COOP_DUE_KEY);
  }
  return {
    ...(patronageCents === undefined ? {} : { patronageCents }),
    ...(retainedEquityCents === undefined ? {} : { retainedEquityCents }),
    ...(capitalCallCents === undefined ? {} : { capitalCallCents }),
    ...(dueDay === undefined ? {} : { dueDay }),
  };
}

/** Calendar tone names shared with the CalendarStrip component. */
export type FinanceCalendarTone =
  | 'info'
  | 'success'
  | 'warning'
  | 'danger'
  | 'muted';

/** One marked day for the shared CalendarStrip. */
export interface FinanceCalendarDay {
  readonly day: number;
  readonly label: string;
  readonly marker?: string;
  readonly tone?: FinanceCalendarTone;
}

const CALENDAR_DEADLINE_KEY =
  /loan|payment|interest|premium|insurance|policy|capital|coop|patronage|rent|tax/i;
const TONE_RANK: Readonly<Record<FinanceCalendarTone, number>> = {
  muted: 0,
  info: 1,
  success: 2,
  warning: 3,
  danger: 4,
};

function calendarTone(daysAway: number): FinanceCalendarTone {
  if (daysAway <= 0) return 'danger';
  if (daysAway <= 7) return 'warning';
  return 'info';
}

function calendarMarker(kind: string): string {
  if (/sales.?clos/i.test(kind)) return 'sales closing';
  if (/acreage/i.test(kind)) return 'acreage report';
  if (/premium.?due/i.test(kind)) return 'insurance premium due';
  if (/capital|coop/i.test(kind)) return 'capital call';
  if (/policy|insurance|premium|claim/i.test(kind)) return 'policy expiry';
  if (/contract|receivable|buyer/i.test(kind)) return 'buyer payment';
  if (/loan|payment|interest|debt|credit/i.test(kind)) return 'loan payment';
  return kind.replace(/[_-]+/g, ' ');
}

function numberField(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value)
    ? value
    : undefined;
}

function calendarDayOf(
  deadline: Record<string, unknown>,
  currentDay: number,
): number | undefined {
  const explicit =
    numberField(deadline['day']) ?? numberField(deadline['dueDay']);
  if (explicit !== undefined) return explicit;
  const daysUntil = numberField(deadline['daysUntil']);
  return daysUntil === undefined ? undefined : currentDay + daysUntil;
}

/**
 * Marked days for the finance CalendarStrip: loan payments, policy expiry and
 * capital calls from records, plus finance deadlines. Past days are dropped,
 * events on the same day share one entry, and `daysUntil` deadlines are
 * resolved against `currentDay`.
 */
export function financeCalendar(
  records: readonly EntityRecordView[],
  deadlines: readonly unknown[],
  currentDay: number,
): FinanceCalendarDay[] {
  const buckets = new Map<
    number,
    { markers: string[]; tone: FinanceCalendarTone }
  >();
  const add = (
    day: number,
    marker: string,
    tone: FinanceCalendarTone,
  ): void => {
    const rounded = Math.round(day);
    const bucket = buckets.get(rounded);
    if (bucket === undefined) {
      buckets.set(rounded, { markers: [marker], tone });
      return;
    }
    if (!bucket.markers.includes(marker)) bucket.markers.push(marker);
    if (TONE_RANK[tone] > TONE_RANK[bucket.tone]) bucket.tone = tone;
  };
  for (const record of records) {
    const fields = factsOf(record);
    if (LOAN_KIND.test(record.kind) && !CREDIT_LINE_KIND.test(record.kind)) {
      const dueDay = pickNumber(fields, DUE_DAY_KEY);
      if (dueDay !== undefined) {
        add(dueDay, 'loan payment', calendarTone(dueDay - currentDay));
      }
    }
    if (POLICY_KIND.test(record.kind)) {
      const expiresDay = pickNumber(fields, EXPIRES_KEY, /year/i);
      if (expiresDay !== undefined) {
        add(expiresDay, 'policy expiry', calendarTone(expiresDay - currentDay));
      }
    }
    const callCents = pickNumber(fields, CAPITAL_CALL_KEY);
    const callDueDay = pickNumber(fields, COOP_DUE_KEY);
    if (callCents !== undefined && callDueDay !== undefined) {
      add(callDueDay, 'capital call', calendarTone(callDueDay - currentDay));
    }
  }
  for (const raw of deadlines) {
    const deadline = asRecord(raw);
    const kind =
      typeof deadline['kind'] === 'string' ? deadline['kind'] : 'deadline';
    if (!CALENDAR_DEADLINE_KEY.test(kind)) continue;
    const day = calendarDayOf(deadline, currentDay);
    if (day === undefined) continue;
    add(day, calendarMarker(kind), calendarTone(day - currentDay));
  }
  return [...buckets.entries()]
    .filter(([day]) => day >= currentDay)
    .sort(([left], [right]) => left - right)
    .map(([day, bucket]) => ({
      day,
      label: `D${day}`,
      marker: bucket.markers.join(' · '),
      tone: bucket.tone,
    }));
}

/** Term-loan id prefix the engine uses for emergency micro draws. */
export const EMERGENCY_MICRO_LOAN_PREFIX = 'EMERG-MICRO-';

/** One outstanding emergency micro-loan with its due and charge dates. */
export interface EmergencyLoanRow {
  readonly id: string;
  readonly principalCents?: number;
  readonly balanceCents?: number;
  readonly accruedChargeCents?: number;
  readonly dueYearIndex?: number;
  readonly dueDay?: number;
  readonly nextChargeYearIndex?: number;
  readonly nextChargeDay?: number;
  /** Interest the next charge period adds, cents. */
  readonly nextChargeCents?: number;
  readonly defaulted: boolean;
}

/** Emergency micro-credit terms and loans from the finance desk slice. */
export interface EmergencyCredit {
  readonly capCents?: number;
  /** Charge for one period, in percent (8 means 8% per period). */
  readonly periodRatePct?: number;
  readonly periodDays?: number;
  /** Annual equivalent published by the engine, never recomputed here. */
  readonly annualEquivalentPct?: number;
  readonly distressReason?: string;
  readonly negativeCashDays?: number;
  readonly distressFeeThresholdDays?: number;
  readonly distressFeeCents?: number;
  readonly distressFeePosted?: boolean;
  readonly loans: readonly EmergencyLoanRow[];
  readonly defaultReceipt?: {
    readonly loanId: string;
    readonly outstandingCents?: number;
    readonly lenderStanding?: number;
    readonly creditRating?: string;
  };
}

const MAX_EMERGENCY_LOANS = 4;

function finiteNumber(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value)
    ? value
    : undefined;
}

function emergencyLoanRow(loan: Record<string, unknown>): EmergencyLoanRow {
  const principalCents = finiteNumber(loan['principalCents']);
  const balanceCents = finiteNumber(loan['balanceCents']);
  const accruedChargeCents = finiteNumber(loan['accruedChargeCents']);
  const dueYearIndex = finiteNumber(loan['dueYearIndex']);
  const dueDay = finiteNumber(loan['dueDay']);
  const nextChargeYearIndex = finiteNumber(loan['nextChargeYearIndex']);
  const nextChargeDay = finiteNumber(loan['nextChargeDay']);
  const nextChargeCents = finiteNumber(loan['nextChargeCents']);
  return {
    id: String(loan['id']),
    ...(principalCents === undefined ? {} : { principalCents }),
    ...(balanceCents === undefined ? {} : { balanceCents }),
    ...(accruedChargeCents === undefined ? {} : { accruedChargeCents }),
    ...(dueYearIndex === undefined ? {} : { dueYearIndex }),
    ...(dueDay === undefined ? {} : { dueDay }),
    ...(nextChargeYearIndex === undefined ? {} : { nextChargeYearIndex }),
    ...(nextChargeDay === undefined ? {} : { nextChargeDay }),
    ...(nextChargeCents === undefined ? {} : { nextChargeCents }),
    defaulted: loan['defaulted'] === true,
  };
}

/**
 * Reads the emergency micro-credit slice the observation publishes. Every
 * figure is passed through as reported; the period rate is only rescaled from
 * its published fraction to percent, and the annual equivalent is never
 * derived because the engine owns that number.
 */
export function emergencyCredit(finance: unknown): EmergencyCredit {
  const slice = asRecord(asRecord(finance)['emergencyLoan']);
  const rawPeriod = finiteNumber(slice['periodRatePct']);
  const periodRatePct =
    rawPeriod === undefined
      ? undefined
      : round1(rawPeriod <= 1 ? rawPeriod * 100 : rawPeriod);
  const loans = (Array.isArray(slice['openLoans']) ? slice['openLoans'] : [])
    .map(asRecord)
    .filter((loan) => typeof loan['id'] === 'string')
    .slice(0, MAX_EMERGENCY_LOANS)
    .map(emergencyLoanRow);
  const distressReason = slice['distressReason'];
  const negativeCashDays = finiteNumber(slice['negativeCashDays']);
  const distressFeeThresholdDays = finiteNumber(
    slice['distressFeeThresholdDays'],
  );
  const distressFeeCents = finiteNumber(slice['distressFeeCents']);
  const receipt = asRecord(slice['defaultReceipt']);
  const loanId = receipt['loanId'];
  const capCents = finiteNumber(slice['capCents']);
  const periodDays = finiteNumber(slice['periodDays']);
  const annualEquivalentPct = finiteNumber(slice['annualEquivalentPct']);
  return {
    ...(capCents === undefined ? {} : { capCents }),
    ...(periodRatePct === undefined ? {} : { periodRatePct }),
    ...(periodDays === undefined ? {} : { periodDays }),
    ...(annualEquivalentPct === undefined ? {} : { annualEquivalentPct }),
    ...(typeof distressReason === 'string' ? { distressReason } : {}),
    ...(negativeCashDays === undefined ? {} : { negativeCashDays }),
    ...(distressFeeThresholdDays === undefined
      ? {}
      : { distressFeeThresholdDays }),
    ...(distressFeeCents === undefined ? {} : { distressFeeCents }),
    ...(slice['distressFeePosted'] === true
      ? { distressFeePosted: true }
      : slice['distressFeePosted'] === false
        ? { distressFeePosted: false }
        : {}),
    loans,
    ...(typeof loanId !== 'string'
      ? {}
      : {
          defaultReceipt: {
            loanId,
            ...(finiteNumber(receipt['outstandingCents']) === undefined
              ? {}
              : {
                  outstandingCents: finiteNumber(receipt['outstandingCents']),
                }),
            ...(finiteNumber(receipt['lenderStanding']) === undefined
              ? {}
              : { lenderStanding: finiteNumber(receipt['lenderStanding']) }),
            ...(typeof receipt['creditRating'] === 'string'
              ? { creditRating: receipt['creditRating'] }
              : {}),
          },
        }),
  };
}

/** How urgent an obligation row is, from its published days-until. */
export type ObligationSeverity =
  | 'overdue'
  | 'critical'
  | 'soon'
  | 'later'
  | 'undated';

/** One deadline row with its inline verb resolved from the action board. */
export interface ObligationRow {
  readonly id: string;
  readonly kind: string;
  readonly daysUntil?: number;
  readonly dueDay?: number;
  readonly dueYearIndex?: number;
  readonly amountCents?: number;
  readonly enablingTool?: string;
  readonly actionId?: string;
  readonly actionLabel?: string;
  readonly actionAvailable: boolean;
  readonly severity: ObligationSeverity;
}

const OBLIGATION_ORDER: Readonly<Record<ObligationSeverity, number>> = {
  overdue: 0,
  critical: 1,
  soon: 2,
  later: 3,
  undated: 4,
};

function obligationSeverity(days: number | undefined): ObligationSeverity {
  if (days === undefined) return 'undated';
  if (days < 0) return 'overdue';
  if (days <= 3) return 'critical';
  if (days <= 7) return 'soon';
  return 'later';
}

/**
 * Turns the shared deadline projection into obligation rows: severity from
 * the engine's own days-until, and the inline verb matched by tool name so a
 * row can open the action that clears it. Nothing is reconstructed when a
 * field is absent; an undated row sorts last rather than pretending to be due.
 */
export function obligationRows(
  deadlines: readonly unknown[],
  actions: readonly {
    readonly id: string;
    readonly label: string;
    readonly toolName: string;
    readonly available: boolean;
  }[] = [],
): ObligationRow[] {
  const rows = deadlines.map((raw, index): ObligationRow => {
    const deadline = asRecord(raw);
    const days = finiteNumber(deadline['daysUntil']);
    const tool =
      typeof deadline['enablingTool'] === 'string'
        ? deadline['enablingTool']
        : undefined;
    const action =
      tool === undefined
        ? undefined
        : (actions.find(
            (entry) => entry.toolName === tool && entry.available,
          ) ?? actions.find((entry) => entry.toolName === tool));
    return {
      id:
        typeof deadline['id'] === 'string'
          ? deadline['id']
          : `deadline-${index}`,
      kind:
        typeof deadline['kind'] === 'string' ? deadline['kind'] : 'deadline',
      ...(days === undefined ? {} : { daysUntil: days }),
      ...(finiteNumber(deadline['dueDay']) === undefined
        ? {}
        : { dueDay: finiteNumber(deadline['dueDay']) }),
      ...(finiteNumber(deadline['dueYearIndex']) === undefined
        ? {}
        : { dueYearIndex: finiteNumber(deadline['dueYearIndex']) }),
      ...(finiteNumber(deadline['amountCents']) === undefined
        ? {}
        : { amountCents: finiteNumber(deadline['amountCents']) }),
      ...(tool === undefined ? {} : { enablingTool: tool }),
      ...(action === undefined
        ? {}
        : { actionId: action.id, actionLabel: action.label }),
      actionAvailable: action?.available === true,
      severity: obligationSeverity(days),
    };
  });
  return rows.sort(
    (left, right) =>
      OBLIGATION_ORDER[left.severity] - OBLIGATION_ORDER[right.severity] ||
      (left.daysUntil ?? Number.MAX_SAFE_INTEGER) -
        (right.daysUntil ?? Number.MAX_SAFE_INTEGER) ||
      left.id.localeCompare(right.id),
  );
}
