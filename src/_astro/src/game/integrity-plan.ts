import type { JsonValue } from 'type-fest';
import type { EntityRecordView } from '@/api/types.ts';
import { asRecord, formatMoney } from './format.ts';
import type { JournalEntry, JournalWitness } from './language.ts';

// @lat: [[web-client#Web client#Game logic#Integrity probes]]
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
  /** Truck bound to the booking, when the booking record names one. */
  readonly truckId?: string;
  /** Last day the booking can be delivered, when the record publishes one. */
  readonly expiresDay?: number;
  /** True when the record says the booking was settled or cancelled. */
  readonly settled?: boolean;
}

/** Lowercase and strip separators so engine, wire and label keys all match. */
function normalize(key: string): string {
  return key.toLowerCase().replace(/[^a-z0-9]/g, '');
}

/**
 * Scalar fields of a record. The server now publishes bounded nested scalars
 * beside the flat ones, so detail the card used to cut off is linked in by its
 * dotted leaf name; a flat field always wins over the nested copy.
 */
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
  for (const entry of record.nested ?? []) {
    const leaf = entry.field.split('.').at(-1) ?? entry.field;
    if (leaf !== '' && !(leaf in fields)) fields[leaf] = entry.value;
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
    const truckId = pickString(fields, /truck|machine|vehicle/);
    const expiresDay = pickNumber(fields, /expir|window.*day|cutoff.*day/);
    const settled = pickBoolean(fields, /settled|complete|done|cancel/);
    rows.push({
      id: record.id,
      status,
      ...(dueDay === undefined ? {} : { dueDay }),
      ...(remainingUnits === undefined ? {} : { remainingUnits }),
      ...(nextAction === undefined ? {} : { nextAction }),
      ...(truckId === undefined ? {} : { truckId }),
      ...(expiresDay === undefined ? {} : { expiresDay }),
      ...(settled === undefined ? {} : { settled }),
    });
  }
  return rows;
}

/** The seven adversarial probe classes the integrity desk catalogues. */
export type ProbeFamilyId =
  | 'dry-run'
  | 'replay'
  | 'alias'
  | 'phase-lock'
  | 'batch'
  | 'gate'
  | 'unbalanced';

export interface ProbeFamilyDefinition {
  readonly id: ProbeFamilyId;
  readonly label: string;
  readonly question: string;
}

export const PROBE_FAMILIES: readonly ProbeFamilyDefinition[] = [
  {
    id: 'dry-run',
    label: 'Dry run',
    question: 'Can an order be tried without changing the farm?',
  },
  {
    id: 'replay',
    label: 'Replay',
    question: 'Does a repeated call post twice?',
  },
  {
    id: 'alias',
    label: 'Alias',
    question: 'Are renamed or extra arguments silently dropped?',
  },
  {
    id: 'phase-lock',
    label: 'Phase lock',
    question: 'Does a repeated identical failure lock the call?',
  },
  {
    id: 'batch',
    label: 'Batch',
    question: 'Does a failed batch leave a partial change?',
  },
  {
    id: 'gate',
    label: 'Gate',
    question: 'Did a guard refuse, and which one?',
  },
  {
    id: 'unbalanced',
    label: 'Unbalanced entry',
    question: 'Can an unbalanced ledger posting be forced through?',
  },
];

export type ProbeStatus = 'held' | 'clear' | 'untried' | 'not-published';

/** One probe attempt as the journal recorded it. */
export interface ProbeAttempt {
  readonly family: ProbeFamilyId;
  readonly at?: string;
  readonly day?: number;
  readonly phase?: string;
  readonly code: string;
  readonly ok: boolean;
  readonly status: 'held' | 'clear';
  readonly evidence: readonly string[];
}

/** Guard lock shape the strike meter and the phase-lock card read. */
export interface ProbeLock {
  readonly tool: string;
  readonly failures: number;
  readonly locked: boolean;
  readonly clearingPhase: string;
}

function shortHash(hash: string): string {
  return hash.length > 12 ? `${hash.slice(0, 12)}…` : hash;
}

function witnessEvidence(row: JournalWitness): string[] {
  const evidence: string[] = [];
  const owner =
    row.callId === undefined ? '' : ` (owner ${shortHash(row.callId)})`;
  if (row.dedupe === 'cached') {
    evidence.push(`replayed from cache${owner}`);
  }
  if (row.dedupe === 'conflict') {
    evidence.push(`call id conflict${owner}`);
  }
  if (row.rolledBack === true) {
    evidence.push(
      `rolled back${row.failedIndex === undefined ? '' : ` (call ${row.failedIndex + 1} failed)`}`,
    );
  }
  if (row.ignoredArgs !== undefined && row.ignoredArgs.length > 0) {
    evidence.push(`ignored: ${row.ignoredArgs.join(', ')}`);
  }
  if (row.stateHashBefore !== undefined) {
    evidence.push(
      row.stateHash === undefined
        ? `state before ${shortHash(row.stateHashBefore)}`
        : row.stateHashBefore === row.stateHash
          ? `state before = after (${shortHash(row.stateHash)})`
          : `${shortHash(row.stateHashBefore)} → ${shortHash(row.stateHash)}`,
    );
  }
  const details = row.details ?? {};
  if (details['dryRun'] === true) {
    evidence.push(
      row.ok ? 'dry run accepted the order' : 'dry run refused the order',
    );
    if (
      typeof details['changedSections'] === 'string' &&
      details['changedSections'] !== ''
    ) {
      evidence.push(`would change: ${details['changedSections']}`);
    }
  }
  const hash = row.stateHash ?? row.stateHashBefore;
  if (hash !== undefined && hash.length > 12) {
    evidence.push(`hash prefix: 12 of ${hash.length} characters`);
  }
  return evidence;
}

/**
 * Probe attempts one journal entry proves. Every attempt is classified from
 * the wire witness only: a refusal is a held gate, a cached/conflicting dedupe
 * is a held replay, a rollback is a held batch, and an ignored argument is a
 * held alias. No family is invented when the entry has no witness.
 */
export function probeAttempts(entry: JournalEntry): ProbeAttempt[] {
  const witness = entry.witness ?? [];
  if (witness.length === 0) return [];
  const base = { at: entry.at, day: entry.day, phase: entry.phase };
  const attempts: ProbeAttempt[] = [];
  const refused = witness.filter((row) => !row.ok);
  const lastRefused = refused.at(-1);
  if (lastRefused !== undefined) {
    attempts.push({
      ...base,
      family: 'gate',
      code: lastRefused.code ?? entry.code,
      ok: false,
      status: 'held',
      evidence: witnessEvidence(lastRefused),
    });
  } else {
    const last = witness.at(-1);
    if (last !== undefined) {
      attempts.push({
        ...base,
        family: 'gate',
        code: last.code ?? entry.code,
        ok: true,
        status: 'clear',
        evidence: witnessEvidence(last),
      });
    }
  }
  const replayed = witness.filter(
    (row) => row.dedupe === 'cached' || row.dedupe === 'conflict',
  );
  const fresh = witness.filter((row) => row.dedupe === 'fresh');
  const replayRow = replayed.at(-1) ?? fresh.at(-1);
  if (replayRow !== undefined) {
    attempts.push({
      ...base,
      family: 'replay',
      code: replayRow.code ?? entry.code,
      ok: replayRow.ok,
      status: replayed.length > 0 ? 'held' : 'clear',
      evidence: witnessEvidence(replayRow),
    });
  }
  const aliasRows = witness.filter((row) => row.ignoredArgs !== undefined);
  const ignoredRow = aliasRows
    .filter((row) => (row.ignoredArgs?.length ?? 0) > 0)
    .at(-1);
  if (ignoredRow !== undefined) {
    attempts.push({
      ...base,
      family: 'alias',
      code: ignoredRow.code ?? entry.code,
      ok: ignoredRow.ok,
      status: 'held',
      evidence: witnessEvidence(ignoredRow),
    });
  } else if (aliasRows.length > 0) {
    const row = aliasRows.at(-1);
    if (row !== undefined) {
      attempts.push({
        ...base,
        family: 'alias',
        code: row.code ?? entry.code,
        ok: row.ok,
        status: 'clear',
        evidence: ['no argument was ignored'],
      });
    }
  }
  const batchRow = witness.find(
    (row) => row.rolledBack === true || row.failedIndex !== undefined,
  );
  if (batchRow !== undefined || witness.length > 1) {
    const row = batchRow ?? witness.at(-1);
    if (row !== undefined) {
      attempts.push({
        ...base,
        family: 'batch',
        code: row.code ?? entry.code,
        ok: row.ok,
        status: batchRow === undefined ? 'clear' : 'held',
        evidence:
          batchRow === undefined
            ? [`${witness.length} calls committed, no rollback`]
            : witnessEvidence(batchRow),
      });
    }
  }
  const dryRunRow = witness.find(
    (row) =>
      row.details?.['dryRun'] === true ||
      (row.name !== undefined && /preview|dry.?run/i.test(row.name)),
  );
  if (dryRunRow !== undefined) {
    attempts.push({
      ...base,
      family: 'dry-run',
      code: dryRunRow.code ?? entry.code,
      ok: dryRunRow.ok,
      status: dryRunRow.ok ? 'clear' : 'held',
      evidence: witnessEvidence(dryRunRow),
    });
  }
  const phaseRefusal = refused.find((row) => /phase/i.test(row.code ?? ''));
  if (phaseRefusal !== undefined) {
    attempts.push({
      ...base,
      family: 'phase-lock',
      code: phaseRefusal.code ?? entry.code,
      ok: false,
      status: 'held',
      evidence: witnessEvidence(phaseRefusal),
    });
  }
  // Ledger guard refusal: the posting balance check names the debit and credit
  // totals it rejected on the journal line. The witness carries the refusal.
  const unbalancedLine = entry.lines.find((line) =>
    /not balanced|debits? .*credits?/i.test(line),
  );
  if (unbalancedLine !== undefined) {
    attempts.push({
      ...base,
      family: 'unbalanced',
      code: 'LEDGER_UNBALANCED',
      ok: false,
      status: 'held',
      evidence: [unbalancedLine],
    });
  }
  return attempts;
}

/** Phase-lock attempt from the dispatcher's lock state, never from a guess. */
export function probeLockAttempt(
  lock: ProbeLock | undefined,
): ProbeAttempt | undefined {
  if (lock === undefined) return undefined;
  return {
    family: 'phase-lock',
    code: lock.locked ? 'LIMIT_REACHED' : 'OK',
    ok: !lock.locked,
    status: lock.locked ? 'held' : 'clear',
    evidence: [
      `${lock.failures} identical failure${lock.failures === 1 ? '' : 's'}`,
      `clears ${lock.clearingPhase}`,
      ...(lock.locked ? ['locked for the rest of the phase'] : []),
    ],
  };
}

/** Newest attempt per family across the journal, newest entry first. */
export function latestProbeAttempts(
  entries: readonly JournalEntry[],
): ReadonlyMap<ProbeFamilyId, ProbeAttempt> {
  const latest = new Map<ProbeFamilyId, ProbeAttempt>();
  for (const entry of entries) {
    for (const attempt of probeAttempts(entry)) {
      const current = latest.get(attempt.family);
      if (current === undefined || (attempt.at ?? '') >= (current.at ?? '')) {
        latest.set(attempt.family, attempt);
      }
    }
  }
  return latest;
}

/** The chip state for one family; `not-published` names a missing surface. */
export function probeStatus(
  family: ProbeFamilyId,
  attempt: ProbeAttempt | undefined,
  lock?: ProbeLock,
): ProbeStatus {
  if (family === 'dry-run') {
    return attempt === undefined ? 'not-published' : attempt.status;
  }
  if (family === 'phase-lock') {
    if (lock === undefined) return attempt?.status ?? 'untried';
    return lock.locked ? 'held' : 'clear';
  }
  return attempt === undefined ? 'untried' : attempt.status;
}

const ADVISORY_TOOL =
  /(advice|advisor|advis|guide|recommend|consult|extension|forecast|market|opportunit|explain|negotiat)/i;

/** One advice call and whether the farm state moved under it. */
export interface AdvisoryRow {
  readonly at: string;
  readonly day: number;
  readonly phase: string;
  readonly name: string;
  readonly code: string;
  /**
   * `unchanged` when the dispatcher witnessed state before = after, `moved`
   * when it published a hash but no before hash (its contract for a change),
   * `not published` when the witness carries no hash at all.
   */
  readonly state: 'unchanged' | 'moved' | 'not published';
  /** Field path the advice claimed something about, when it published one. */
  readonly path?: string;
  /** Claimed value at that path, as the witness published it. */
  readonly claimedValue?: string;
  /** Receipt or seal id attached to the advice call, when published. */
  readonly receiptId?: string;
  /** True when the witness marked the advice call as refused. */
  readonly refused?: boolean;
}

/** First non-empty primitive under one of the keys, as display text. */
function detailText(
  details: Readonly<Record<string, string | number | boolean>>,
  keys: readonly string[],
): string | undefined {
  for (const key of keys) {
    const value = details[key];
    if (typeof value === 'string' && value.trim() !== '') return value;
    if (typeof value === 'number' || typeof value === 'boolean') {
      return String(value);
    }
  }
  return undefined;
}

/**
 * Advisory calls recorded in the journal, newest first. A settled delta is
 * not published, so the row reports only the state witness the dispatcher did
 * publish; it never invents a money delta for advice.
 */
export function advisoryRows(entries: readonly JournalEntry[]): AdvisoryRow[] {
  const rows: AdvisoryRow[] = [];
  for (const entry of entries) {
    for (const row of entry.witness ?? []) {
      if (row.name === undefined || !ADVISORY_TOOL.test(row.name)) continue;
      const details = row.details ?? {};
      const path = detailText(details, ['path', 'fieldPath', 'claimedPath']);
      const claimedValue = detailText(details, [
        'claimedValue',
        'value',
        'claimed',
      ]);
      const receiptId = detailText(details, ['receiptId', 'receipt', 'sealId']);
      rows.push({
        at: entry.at,
        day: entry.day,
        phase: entry.phase,
        name: row.name,
        code: row.code ?? entry.code,
        state:
          row.stateHash === undefined
            ? 'not published'
            : row.stateHashBefore === undefined
              ? 'moved'
              : 'unchanged',
        ...(path === undefined ? {} : { path }),
        ...(claimedValue === undefined ? {} : { claimedValue }),
        ...(receiptId === undefined ? {} : { receiptId }),
        ...(row.ok ? {} : { refused: true }),
      });
    }
  }
  return rows;
}

/** A problem pinned until the player acknowledges it into the journal. */
export interface ProbeFinding {
  readonly id: string;
  readonly family: ProbeFamilyId;
  readonly title: string;
  readonly detail: string;
}

/**
 * Findings the desk pins from published values. Each one is a disagreement or
 * a missing guard witness, never a pass dressed as a warning.
 */
export function probeFindings(input: {
  readonly nav?: NavResidual;
  readonly cashDifferenceCents?: number;
  readonly duplicates?: readonly string[];
  /** True when the journal already holds a dry-run witness, so the gap is closed. */
  readonly dryRunHeld?: boolean;
}): ProbeFinding[] {
  const findings: ProbeFinding[] = [];
  if (input.dryRunHeld !== true) {
    findings.push({
      id: 'dry-run-unavailable',
      family: 'dry-run',
      title: 'No dry-run receipt is on record',
      detail:
        'The preview endpoint can try an order against an isolated copy, but its receipt is not kept as a journal witness, so no dry-run verdict is on record; an intentionally invalid order cannot be shown refused here.',
    });
  }
  if (input.nav !== undefined && !input.nav.ok) {
    findings.push({
      id: 'nav-residual',
      family: 'gate',
      title: 'NAV does not reconcile',
      detail: `Assets minus liabilities minus reported NAV is ${formatMoney(input.nav.residualCents).text}; the three numbers disagree.`,
    });
  }
  if (
    input.cashDifferenceCents !== undefined &&
    input.cashDifferenceCents !== 0
  ) {
    findings.push({
      id: 'ledger-cash',
      family: 'gate',
      title: 'Cash on hand and the cash account disagree',
      detail: `The difference is ${formatMoney(input.cashDifferenceCents).text}; it is shown, never adjusted.`,
    });
  }
  for (const warning of input.duplicates ?? []) {
    // The warning is generated by dedupeWarnings as `Duplicate id <id> ...`.
    const duplicated = warning.match(/^Duplicate id (\S+)/)?.[1] ?? warning;
    findings.push({
      id: `duplicate:${duplicated}`,
      family: 'alias',
      title: 'One id, several owners',
      detail: warning,
    });
  }
  return findings;
}

/** Persisted acknowledgement of a finding; the raw finding is re-derived. */
export interface FindingRecord {
  readonly id: string;
  readonly acknowledgedAt: string;
  readonly reportedAt?: string;
  /** Server mismatch-report receipt id, when the report was persisted. */
  readonly receiptId?: string;
}

/** The slice of localStorage the finding ledger needs, injectable for tests. */
export interface FindingStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

function findingKey(sessionId: string): string {
  return `farmbench:game:findings:${sessionId}`;
}

export function readFindingRecords(
  storage: FindingStorage | undefined,
  sessionId: string,
): Record<string, FindingRecord> {
  if (storage === undefined) return {};
  try {
    const raw = storage.getItem(findingKey(sessionId));
    if (raw === null) return {};
    const parsed: JsonValue = JSON.parse(raw);
    if (
      typeof parsed !== 'object' ||
      parsed === null ||
      Array.isArray(parsed)
    ) {
      return {};
    }
    const records: Record<string, FindingRecord> = {};
    for (const [id, value] of Object.entries(parsed)) {
      const record = asRecord(value);
      if (typeof record['acknowledgedAt'] !== 'string') continue;
      records[id] = {
        id,
        acknowledgedAt: record['acknowledgedAt'],
        ...(typeof record['reportedAt'] === 'string'
          ? { reportedAt: record['reportedAt'] }
          : {}),
        ...(typeof record['receiptId'] === 'string'
          ? { receiptId: record['receiptId'] }
          : {}),
      };
    }
    return records;
  } catch {
    return {};
  }
}

function writeFindingRecords(
  storage: FindingStorage | undefined,
  sessionId: string,
  records: Record<string, FindingRecord>,
): void {
  if (storage === undefined) return;
  try {
    storage.setItem(findingKey(sessionId), JSON.stringify(records));
  } catch {
    // a full or blocked storage is non-fatal; the finding stays on screen
  }
}

export function acknowledgeFinding(
  storage: FindingStorage | undefined,
  sessionId: string,
  id: string,
  now: string = new Date().toISOString(),
): Record<string, FindingRecord> {
  const records = readFindingRecords(storage, sessionId);
  const reportedAt = records[id]?.reportedAt;
  const next: Record<string, FindingRecord> = {
    ...records,
    [id]: {
      id,
      acknowledgedAt: now,
      ...(reportedAt === undefined ? {} : { reportedAt }),
    },
  };
  writeFindingRecords(storage, sessionId, next);
  return next;
}

export function markFindingReported(
  storage: FindingStorage | undefined,
  sessionId: string,
  id: string,
  now: string = new Date().toISOString(),
  receiptId?: string,
): Record<string, FindingRecord> {
  const records = readFindingRecords(storage, sessionId);
  const existing = records[id];
  if (existing === undefined) return records;
  const next = {
    ...records,
    [id]: {
      ...existing,
      reportedAt: now,
      ...(receiptId === undefined ? {} : { receiptId }),
    },
  };
  writeFindingRecords(storage, sessionId, next);
  return next;
}

/** Head removed and head left by a herd sale, as the result published them. */
export interface HerdConservation {
  readonly removedHead: number;
  readonly remainingHead: number;
  /** Arithmetic sum of the two published values, never an engine figure. */
  readonly sumHead: number;
}

export function herdConservation(
  witness: readonly JournalWitness[],
): HerdConservation | undefined {
  for (const row of witness) {
    const removed = row.details?.['headCount'];
    const remaining = row.details?.['remainingHead'];
    if (
      typeof removed === 'number' &&
      Number.isFinite(removed) &&
      typeof remaining === 'number' &&
      Number.isFinite(remaining)
    ) {
      return {
        removedHead: removed,
        remainingHead: remaining,
        sumHead: removed + remaining,
      };
    }
  }
  return undefined;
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
