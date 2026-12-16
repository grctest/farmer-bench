/** Maintains the farm's accounting ledger and validates balanced financial postings. */
import { sumBy } from 'remeda';
import { assertSafeInteger } from '../core/money.ts';
import type { Phase, SimClock } from './clock.ts';

/** Balance-sheet category deciding how an account's debits and credits behave. */
export type AccountType =
  | 'asset'
  | 'liability'
  | 'equity'
  | 'income'
  | 'expense';

/** Chart-of-accounts row: stable id, display name, and account category. */
export interface AccountDefinition {
  readonly id: string;
  readonly name: string;
  readonly type: AccountType;
}

/** Posting side of a ledger entry: debit increases assets/expenses. */
export type EntryDirection = 'debit' | 'credit';

/** Single-sided ledger entry; postings must balance debits against credits. */
export interface LedgerEntry {
  readonly accountId: string;
  readonly direction: EntryDirection;
  readonly amountCents: number;
}

/** Balanced double-entry posting with clock metadata and a human-readable memo. */
export interface LedgerPosting {
  readonly id: string;
  readonly day: number;
  readonly phase: Phase;
  readonly tick: number;
  readonly memo: string;
  readonly entries: readonly LedgerEntry[];
  readonly onceKey?: string;
}

/** Running debit/credit totals for one chart-of-accounts account. */
export interface LedgerAccountState {
  readonly accountId: string;
  readonly debitsCents: number;
  readonly creditsCents: number;
}

/** Immutable accounting state: per-account totals plus the posting journal. */
export interface LedgerState {
  readonly accounts: readonly LedgerAccountState[];
  readonly postings: readonly LedgerPosting[];
  /** Monotonic next posting sequence; prevents rollback from reusing a posting id. */
  readonly nextPostingSequence?: number;
  /** Set by closePeriod; a closed ledger rejects further postings. */
  readonly closed?: boolean;
  /** Tick at which the period was closed (period watermark). */
  readonly closedAtTick?: number;
}

// @lat: [[finance#Finance and capital#Ledger]]
// @lat: [[community-welfare#Community and welfare#Community standing#Food-bank donation outlet]]
/** Canonical chart of accounts; ids are referenced by every ledger posting. */
export const CHART_OF_ACCOUNTS: readonly AccountDefinition[] = [
  { id: 'cash', name: 'Cash', type: 'asset' },
  { id: 'margin', name: 'Futures margin', type: 'asset' },
  { id: 'receivables', name: 'Receivables', type: 'asset' },
  { id: 'inventory', name: 'Inventory', type: 'asset' },
  { id: 'prepaid_expenses', name: 'Prepaid expenses', type: 'asset' },
  { id: 'equipment', name: 'Equipment', type: 'asset' },
  { id: 'structures', name: 'Structures', type: 'asset' },
  { id: 'livestock', name: 'Livestock', type: 'asset' },
  { id: 'apiary', name: 'Apiary', type: 'asset' },
  { id: 'land', name: 'Land', type: 'asset' },
  { id: 'accounts_payable', name: 'Accounts payable', type: 'liability' },
  { id: 'operating_loan', name: 'Operating loan', type: 'liability' },
  { id: 'term_loan', name: 'Term loan', type: 'liability' },
  { id: 'accrued_interest', name: 'Accrued interest', type: 'liability' },
  { id: 'taxes_payable', name: 'Taxes payable', type: 'liability' },
  { id: 'prepaid_taxes', name: 'Prepaid taxes', type: 'asset' },
  { id: 'coop_equity', name: 'Cooperative equity', type: 'asset' },
  { id: 'owner_equity', name: 'Owner equity', type: 'equity' },
  { id: 'retained_earnings', name: 'Retained earnings', type: 'equity' },
  { id: 'crop_sales', name: 'Crop sales', type: 'income' },
  { id: 'livestock_sales', name: 'Livestock sales', type: 'income' },
  { id: 'custom_work', name: 'Custom work', type: 'income' },
  { id: 'gov_payments', name: 'Government payments', type: 'income' },
  { id: 'coop_patronage', name: 'Cooperative patronage', type: 'income' },
  { id: 'other_income', name: 'Other income', type: 'income' },
  { id: 'capital_gains', name: 'Capital gains', type: 'income' },
  { id: 'seed', name: 'Seed', type: 'expense' },
  { id: 'fertilizer', name: 'Fertilizer', type: 'expense' },
  { id: 'chemical', name: 'Chemical', type: 'expense' },
  { id: 'crop_protection', name: 'Crop protection', type: 'expense' },
  { id: 'contractor_expense', name: 'Contractor expense', type: 'expense' },
  { id: 'fuel', name: 'Fuel', type: 'expense' },
  { id: 'fuel_expense', name: 'Fuel expense', type: 'expense' },
  { id: 'repairs', name: 'Repairs', type: 'expense' },
  {
    id: 'equipment_disposal_loss',
    name: 'Equipment disposal loss',
    type: 'expense',
  },
  { id: 'labor', name: 'Labor', type: 'expense' },
  { id: 'rent', name: 'Rent', type: 'expense' },
  { id: 'interest', name: 'Interest', type: 'expense' },
  { id: 'insurance', name: 'Insurance', type: 'expense' },
  { id: 'taxes', name: 'Taxes', type: 'expense' },
  { id: 'fines', name: 'Regulatory fines', type: 'expense' },
  { id: 'losses', name: 'Uninsured losses', type: 'expense' },
  { id: 'utilities', name: 'Utilities', type: 'expense' },
  { id: 'veterinary', name: 'Veterinary', type: 'expense' },
  { id: 'feed', name: 'Feed', type: 'expense' },
  { id: 'bedding', name: 'Bedding', type: 'expense' },
  { id: 'marketing', name: 'Marketing', type: 'expense' },
  { id: 'storage', name: 'Storage', type: 'expense' },
  { id: 'professional_fees', name: 'Professional fees', type: 'expense' },
  { id: 'charity', name: 'Charitable donations', type: 'expense' },
];

const ACCOUNT_BY_ID = new Map(
  CHART_OF_ACCOUNTS.map((account) => [account.id, account]),
);

/** Creates a zeroed ledger with the full chart of accounts. */
export function createLedgerState(): LedgerState {
  return {
    accounts: CHART_OF_ACCOUNTS.map((account) => ({
      accountId: account.id,
      debitsCents: 0,
      creditsCents: 0,
    })),
    postings: [],
    nextPostingSequence: 1,
  };
}

/**
 * Memo prefix for the one-time cover-mix soil-service posting.
 * Purpose: lets scoring read the credit from the ledger instead of a caller
 * label. Owner: engine ledger. Sync: termination posts `${prefix}: ...` and
 * scoring sums postings with this prefix; changing it changes both.
 */
export const SOIL_SERVICE_CREDIT_MEMO = 'cover_mix soil service credit';

export const FLOWER_COOLER_OPERATING_MEMO_PREFIX = 'Flower cooler ';

// @lat: [[crop-operations#Crop operations#Agronomy charge settlement]]
/** Appends one balanced double-entry posting to the ledger journal. */
export function postLedgerEntry(
  ledger: LedgerState,
  clock: { day: number; phase: Phase; ticks: number },
  memo: string,
  entries: readonly LedgerEntry[],
  onceKey?: string,
): LedgerState {
  // The close is a watermark, not a permanent lock: postings at or before the
  // closed tick are rejected, later ticks belong to the next period. A legacy
  // closed ledger without a watermark stays sealed. Checked before the once-key
  // short-circuit so a replay at the closed tick cannot silently pass.
  if (
    ledger.closed === true &&
    (ledger.closedAtTick === undefined || clock.ticks <= ledger.closedAtTick)
  ) {
    throw new TypeError(
      `ledger period closed at tick ${String(ledger.closedAtTick ?? 0)} rejects further postings`,
    );
  }
  if (
    onceKey !== undefined &&
    ledger.postings.some((entry) => entry.onceKey === onceKey)
  ) {
    return ledger;
  }
  validatePostingEntries(entries);
  const totals = entries.reduce(
    (result, entry) => {
      if (entry.direction === 'debit') {
        result.debits += entry.amountCents;
      } else {
        result.credits += entry.amountCents;
      }
      return result;
    },
    { debits: 0, credits: 0 },
  );
  if (totals.debits !== totals.credits) {
    throw new TypeError(
      `ledger posting is not balanced: debits ${totals.debits} != credits ${totals.credits}`,
    );
  }

  const accounts = ledger.accounts.map((account) => {
    const posted = entries.filter(
      (entry) => entry.accountId === account.accountId,
    );
    if (posted.length === 0) {
      return account;
    }
    const debits = sumBy(
      posted.filter((entry) => entry.direction === 'debit'),
      (entry) => entry.amountCents,
    );
    const credits = sumBy(
      posted.filter((entry) => entry.direction === 'credit'),
      (entry) => entry.amountCents,
    );
    return {
      accountId: account.accountId,
      debitsCents: assertSafeInteger(account.debitsCents + debits),
      creditsCents: assertSafeInteger(account.creditsCents + credits),
    };
  });

  let currentSequence =
    typeof ledger.nextPostingSequence === 'number' &&
    Number.isSafeInteger(ledger.nextPostingSequence) &&
    ledger.nextPostingSequence > 0
      ? ledger.nextPostingSequence
      : Math.max(
          ledger.postings.length + 1,
          ledger.postings.reduce((highest, posting) => {
            const match = /^POST-(\d{6,})$/.exec(posting.id);
            if (match === null) return highest;
            const sequence = Number(match[1]);
            return Number.isSafeInteger(sequence)
              ? Math.max(highest, sequence)
              : highest;
          }, 0) + 1,
        );
  const highestExistingSequence = ledger.postings.reduce((highest, posting) => {
    const match = /^POST-(\d{6,})$/.exec(posting.id);
    if (match === null) return highest;
    const sequence = Number(match[1]);
    return Number.isSafeInteger(sequence)
      ? Math.max(highest, sequence)
      : highest;
  }, 0);
  if (currentSequence <= highestExistingSequence) {
    currentSequence = highestExistingSequence + 1;
  }
  if (
    !Number.isSafeInteger(currentSequence) ||
    currentSequence <= 0 ||
    currentSequence >= Number.MAX_SAFE_INTEGER
  ) {
    throw new RangeError('ledger posting sequence exceeds safe integer range');
  }
  const posting: LedgerPosting = {
    id: `POST-${String(currentSequence).padStart(6, '0')}`,
    day: clock.day,
    phase: clock.phase,
    tick: clock.ticks,
    memo,
    entries: entries.map((entry) => ({ ...entry })),
    ...(onceKey === undefined ? {} : { onceKey }),
  };

  const next: LedgerState = {
    accounts,
    postings: [...ledger.postings, posting],
    nextPostingSequence: currentSequence + 1,
  };
  assertLedgerBalanced(next);
  return next;
}

// @lat: [[machinery-labor#Machinery, labor, and stores#Fuel and logistics]]
/** True when a completion key is already stamped in the posting journal. */
export function hasLedgerOnceKey(
  ledger: LedgerState,
  onceKey: string,
): boolean {
  return ledger.postings.some((posting) => posting.onceKey === onceKey);
}

/**
 * Posts a balanced entry behind a completion marker and reports whether it
 * posted. Purpose: repair, spill and leak callers share one guard before any
 * cash or condition write, so a retry across hooks cannot double-post.
 * Owner: engine ledger. Sync: delegates idempotency to `postLedgerEntry`.
 */
export function postOnceKeyedLedgerEntry(
  ledger: LedgerState,
  clock: { day: number; phase: Phase; ticks: number },
  memo: string,
  entries: readonly LedgerEntry[],
  onceKey: string,
): { readonly ledger: LedgerState; readonly posted: boolean } {
  if (hasLedgerOnceKey(ledger, onceKey)) {
    return { ledger, posted: false };
  }
  return {
    ledger: postLedgerEntry(ledger, clock, memo, entries, onceKey),
    posted: true,
  };
}

// @lat: [[finance#Finance and capital#Final finance parity pass#Idempotent settlement and observation parity#Once-only settlement keys]]
/** Stable ledger marker binding one paid repair to its machine and job. */
export function repairLedgerOnceKey(machineId: string, jobId: string): string {
  if (machineId.length === 0 || jobId.length === 0) {
    throw new RangeError('repair machine id and job id must not be empty');
  }
  return `repair:${machineId}:${jobId}`;
}

/**
 * True when this repair already posted cash in the finance-visible journal.
 * Purpose: scheduler, shop, tool and replay hooks consult one marker before a
 * ledger post or condition heal, so a retried repair cannot double-post.
 * Owner: engine ledger. Sync: the key is machine + job, never caller-supplied.
 */
export function isRepairSettled(
  ledger: LedgerState,
  machineId: string,
  jobId: string,
): boolean {
  return hasLedgerOnceKey(ledger, repairLedgerOnceKey(machineId, jobId));
}

/**
 * Posts one clamped liability debit exactly once per completion key. Purpose:
 * waste/deadstock/spill accruals book a single integer-cent posting under a
 * caller-published cap (for example `WASTE_NIGHT_LIABILITY_CAP_CENTS`), with the
 * cash contra leg in the same balanced posting. Owner: engine ledger; Sync: no
 * posting is made for a zero or clamped-away amount.
 */
export function postCappedLiabilityOnce(
  ledger: LedgerState,
  clock: { day: number; phase: Phase; ticks: number },
  memo: string,
  onceKey: string,
  debitAccountId: string,
  amountCents: number,
  capCents: number,
): {
  readonly ledger: LedgerState;
  readonly posted: boolean;
  readonly postedCents: number;
} {
  if (!Number.isSafeInteger(amountCents) || amountCents < 0) {
    throw new RangeError('liability amount must be non-negative whole cents');
  }
  if (!Number.isSafeInteger(capCents) || capCents < 0) {
    throw new RangeError('liability cap must be non-negative whole cents');
  }
  const cents = Math.min(amountCents, capCents);
  if (cents === 0 || hasLedgerOnceKey(ledger, onceKey)) {
    return { ledger, posted: false, postedCents: 0 };
  }
  return {
    ...postOnceKeyedLedgerEntry(
      ledger,
      clock,
      memo,
      [
        { accountId: debitAccountId, direction: 'debit', amountCents: cents },
        { accountId: 'cash', direction: 'credit', amountCents: cents },
      ],
      onceKey,
    ),
    postedCents: cents,
  };
}

/**
 * Pays a charge from cash and carries any shortfall to accounts payable: the
 * full liability is booked even when cash runs out, with the remainder as an
 * `accounts_payable` credit in the same balanced posting. Available cash is
 * read from the ledger; a supplied `onceKey` makes a replay a no-op.
 */
export function payOrAccrue(
  ledger: LedgerState,
  clock: SimClock,
  memo: string,
  accountId: string,
  cents: number,
  options?: { readonly onceKey?: string },
): LedgerState {
  if (!Number.isSafeInteger(cents) || cents < 0) {
    throw new RangeError('charge must be non-negative whole cents');
  }
  const onceKey = options?.onceKey;
  if (onceKey !== undefined && hasLedgerOnceKey(ledger, onceKey)) {
    return ledger;
  }
  if (cents === 0) return ledger;
  const cashAvailable = Math.max(0, accountBalanceCents(ledger, 'cash'));
  const cashPaid = Math.min(cashAvailable, cents);
  const unpaidCents = cents - cashPaid;
  const entries: LedgerEntry[] = [
    { accountId, direction: 'debit', amountCents: cents },
    ...(cashPaid > 0
      ? [
          {
            accountId: 'cash',
            direction: 'credit' as const,
            amountCents: cashPaid,
          },
        ]
      : []),
    ...(unpaidCents > 0
      ? [
          {
            accountId: 'accounts_payable',
            direction: 'credit' as const,
            amountCents: unpaidCents,
          },
        ]
      : []),
  ];
  return postLedgerEntry(ledger, clock, memo, entries, onceKey);
}

// @lat: [[scheduler#Work scheduling#Scheduler verification and missing-record pricing#Priced re-filing]]
/** Returns the signed balance in the account's normal direction. */
export function accountBalanceCents(
  ledger: LedgerState,
  accountId: string,
): number {
  const definition = ACCOUNT_BY_ID.get(accountId);
  if (definition === undefined) {
    throw new TypeError(`unknown ledger account: ${accountId}`);
  }
  const account = ledger.accounts.find(
    (candidate) => candidate.accountId === accountId,
  );
  if (account === undefined) {
    throw new TypeError(`ledger is missing account: ${accountId}`);
  }
  return definition.type === 'asset' || definition.type === 'expense'
    ? account.debitsCents - account.creditsCents
    : account.creditsCents - account.debitsCents;
}

/** Rejects a ledger whose accounts do not balance globally. */
export function assertLedgerBalanced(ledger: LedgerState): void {
  const totals = ledger.accounts.reduce(
    (result, account) => {
      result.debits += account.debitsCents;
      result.credits += account.creditsCents;
      return result;
    },
    { debits: 0, credits: 0 },
  );
  if (totals.debits !== totals.credits) {
    throw new TypeError(
      `ledger does not balance: debits ${totals.debits} != credits ${totals.credits}`,
    );
  }
  const onceKeys = new Set<string>();
  const fromJournal = new Map<string, { debits: number; credits: number }>();
  for (const posting of ledger.postings) {
    validatePostingEntries(posting.entries);
    const postingTotals = posting.entries.reduce(
      (result, entry) => {
        if (entry.direction === 'debit') {
          result.debits += entry.amountCents;
        } else {
          result.credits += entry.amountCents;
        }
        return result;
      },
      { debits: 0, credits: 0 },
    );
    if (postingTotals.debits !== postingTotals.credits) {
      throw new TypeError(`ledger posting ${posting.id} is not balanced`);
    }
    if (posting.onceKey !== undefined) {
      if (posting.onceKey.length === 0) {
        throw new TypeError(
          `ledger posting ${posting.id} has an empty once key`,
        );
      }
      if (onceKeys.has(posting.onceKey)) {
        throw new TypeError(`duplicate ledger once key ${posting.onceKey}`);
      }
      onceKeys.add(posting.onceKey);
    }
    for (const entry of posting.entries) {
      const row = fromJournal.get(entry.accountId) ?? {
        debits: 0,
        credits: 0,
      };
      if (entry.direction === 'debit') row.debits += entry.amountCents;
      else row.credits += entry.amountCents;
      fromJournal.set(entry.accountId, row);
    }
  }
  // The stored account rows must be exactly the journal's projection; a forged
  // row or a posting to a row that was never registered is caught here.
  for (const account of ledger.accounts) {
    const expected = fromJournal.get(account.accountId) ?? {
      debits: 0,
      credits: 0,
    };
    if (
      account.debitsCents !== expected.debits ||
      account.creditsCents !== expected.credits
    ) {
      throw new TypeError(
        `ledger account ${account.accountId} does not match its journal`,
      );
    }
    fromJournal.delete(account.accountId);
  }
  const unregistered = fromJournal.keys().next().value;
  if (unregistered !== undefined) {
    throw new TypeError(
      `ledger journal posts to unregistered account ${unregistered}`,
    );
  }
}

/** Computes net income from the income and expense account balances. */
export function profitAndLossCents(ledger: LedgerState): number {
  return CHART_OF_ACCOUNTS.reduce((total, account) => {
    const balance = accountBalanceCents(ledger, account.id);
    if (account.type === 'income') {
      return total + balance;
    }
    if (account.type === 'expense') {
      return total - balance;
    }
    return total;
  }, 0);
}

/** Per-account trial balance used by period-close and report reconciliation. */
export function trialBalanceCents(
  ledger: LedgerState,
): readonly { accountId: string; type: AccountType; balanceCents: number }[] {
  return CHART_OF_ACCOUNTS.map((account) => ({
    accountId: account.id,
    type: account.type,
    balanceCents: accountBalanceCents(ledger, account.id),
  }));
}

/** Structured balance sheet cents exchanged between ledger callers. */
export interface BalanceSheetCents {
  readonly assetsCents: number;
  readonly liabilitiesCents: number;
  readonly equityCents: number;
  readonly retainedProfitCents: number;
  readonly balanced: boolean;
}

/** Balance-sheet totals with an accounting-equation reconciliation flag. */
export function balanceSheetCents(ledger: LedgerState): BalanceSheetCents {
  let assets = 0;
  let liabilities = 0;
  let equity = 0;
  for (const account of CHART_OF_ACCOUNTS) {
    const balance = accountBalanceCents(ledger, account.id);
    if (account.type === 'asset') assets += balance;
    else if (account.type === 'liability') liabilities += balance;
    else if (account.type === 'equity') equity += balance;
  }
  const retainedProfit = profitAndLossCents(ledger);
  return {
    assetsCents: assets,
    liabilitiesCents: liabilities,
    equityCents: equity,
    retainedProfitCents: retainedProfit,
    balanced: assets === liabilities + equity + retainedProfit,
  };
}

/** Structured cash flow cents exchanged between ledger callers. */
export interface CashFlowCents {
  readonly cashInCents: number;
  readonly cashOutCents: number;
  readonly netCents: number;
  readonly postingCount: number;
}

/** Cash-flow totals over an optional tick window for report reconciliation. */
export function cashFlowCents(
  ledger: LedgerState,
  fromTick?: number,
  toTick?: number,
): CashFlowCents {
  let cashIn = 0;
  let cashOut = 0;
  let count = 0;
  for (const posting of ledger.postings) {
    if (fromTick !== undefined && posting.tick < fromTick) continue;
    if (toTick !== undefined && posting.tick > toTick) continue;
    const cash = posting.entries.find((entry) => entry.accountId === 'cash');
    if (cash === undefined) continue;
    count += 1;
    if (cash.direction === 'debit') cashIn += cash.amountCents;
    else cashOut += cash.amountCents;
  }
  return {
    cashInCents: cashIn,
    cashOutCents: cashOut,
    netCents: cashIn - cashOut,
    postingCount: count,
  };
}

/**
 * Closes income and expense balances into retained earnings with one balanced
 * posting, returning the next ledger for period-close reconciliation.
 */
export function closePeriod(
  ledger: LedgerState,
  clock: { day: number; phase: Phase; ticks: number },
  memo: string,
): LedgerState {
  assertLedgerBalanced(ledger);
  const entries: LedgerEntry[] = [];
  let closeTotal = 0;
  for (const account of CHART_OF_ACCOUNTS) {
    const balance = accountBalanceCents(ledger, account.id);
    if (balance === 0) continue;
    if (account.type === 'income') {
      entries.push({
        accountId: account.id,
        direction: balance > 0 ? 'debit' : 'credit',
        amountCents: Math.abs(balance),
      });
      closeTotal += balance;
    } else if (account.type === 'expense') {
      entries.push({
        accountId: account.id,
        direction: balance > 0 ? 'credit' : 'debit',
        amountCents: Math.abs(balance),
      });
      closeTotal -= balance;
    }
  }
  if (entries.length === 0) {
    return { ...ledger, closed: true, closedAtTick: clock.ticks };
  }
  if (closeTotal > 0) {
    entries.push({
      accountId: 'retained_earnings',
      direction: 'credit',
      amountCents: closeTotal,
    });
  } else if (closeTotal < 0) {
    entries.push({
      accountId: 'retained_earnings',
      direction: 'debit',
      amountCents: -closeTotal,
    });
  }
  return {
    ...postLedgerEntry(ledger, clock, memo, entries),
    closed: true,
    closedAtTick: clock.ticks,
  };
}

/** Checks ledger entries for valid amounts, references, and accounting consistency.
 *
 * Exported so the invariant hub can re-apply exactly the writer's rules to
 * every persisted posting instead of trusting the stored totals.
 */
export function validatePostingEntries(entries: readonly LedgerEntry[]): void {
  if (entries.length < 2) {
    throw new TypeError('ledger posting requires at least two entries');
  }
  const seen = new Set<string>();
  for (const entry of entries) {
    if (!ACCOUNT_BY_ID.has(entry.accountId)) {
      throw new TypeError(`unknown ledger account: ${entry.accountId}`);
    }
    if (seen.has(entry.accountId)) {
      throw new TypeError(`ledger posting repeats account: ${entry.accountId}`);
    }
    seen.add(entry.accountId);
    if (!Number.isSafeInteger(entry.amountCents) || entry.amountCents <= 0) {
      throw new TypeError(
        'ledger entry amount must be a positive safe integer',
      );
    }
  }
}
