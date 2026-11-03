import { PHASES } from '../clock.ts';
import { accountBalanceCents, assertLedgerBalanced } from '../ledger.ts';
import type { FarmState } from './types.ts';

/** Rejects state that violates the cheap invariants checked at every phase boundary. */
export function assertStateInvariants(state: FarmState): void {
  if (state.schemaVersion !== 1) {
    throw new TypeError('state schemaVersion must be 1');
  }
  assertClock(state);
  assertUniqueIds(state);
  assertNonNegative(state);
  assertConditions(state);
  assertLedger(state);
}

function assertLedger(state: FarmState): void {
  assertLedgerBalanced(state.ledger);
  if (accountBalanceCents(state.ledger, 'cash') !== state.finance.cashCents) {
    throw new TypeError('ledger cash must equal the finance cash balance');
  }
}

function assertClock(state: FarmState): void {
  const { clock } = state;
  if (
    !Number.isSafeInteger(clock.yearIndex) ||
    clock.yearIndex < 0 ||
    !Number.isSafeInteger(clock.day) ||
    clock.day < 1 ||
    clock.day > 365 ||
    !Number.isSafeInteger(clock.ticks) ||
    clock.ticks < 0 ||
    !PHASES.includes(clock.phase)
  ) {
    throw new TypeError('state clock is invalid');
  }
}

function assertUniqueIds(state: FarmState): void {
  assertUnique(
    state.land.parcels.map((parcel) => parcel.parcelId),
    'parcel',
  );
  assertUnique(
    state.machinery.machines.map((machine) => machine.machineId),
    'machine',
  );
  assertUnique(
    state.structures.map((structure) => structure.id),
    'structure',
  );
  assertUnique(
    state.inventory.map((lot) => lot.id),
    'inventory lot',
  );
  assertUnique(
    state.livestock.map((herd) => herd.id),
    'herd',
  );
  assertUnique(
    state.obligations.map((obligation) => obligation.id),
    'obligation',
  );
  assertUnique(
    state.notices.map((notice) => notice.id),
    'notice',
  );
  assertUnique(
    state.scheduled.map((item) => item.id),
    'scheduled item',
  );
}

function assertUnique(values: string[], label: string): void {
  if (new Set(values).size !== values.length) {
    throw new TypeError(`state contains duplicate ${label} IDs`);
  }
}

function assertNonNegative(state: FarmState): void {
  const values = [
    state.finance.cashCents,
    state.finance.debtCents,
    state.finance.operatingLineCents,
    state.finance.householdDrawCentsPerMonth,
    ...state.inventory.map((lot) => lot.valueCents),
    ...state.inventory.map((lot) => lot.quantity),
    ...state.machinery.machines.map((machine) => machine.resaleValueCents),
    ...state.structures.map((structure) => structure.resaleValueCents),
    ...state.livestock.map((herd) => herd.head),
    ...state.livestock.map((herd) => herd.valueCents),
    ...state.obligations.map((obligation) => obligation.amountCents),
    ...state.ledger.accounts.map((account) => account.debitsCents),
    ...state.ledger.accounts.map((account) => account.creditsCents),
    ...state.scheduled.map((item) => item.dueDay),
  ];
  if (values.some((value) => !Number.isSafeInteger(value) || value < 0)) {
    throw new TypeError('state contains a negative or unsafe quantity');
  }
}

function assertConditions(state: FarmState): void {
  const conditions = [
    ...state.machinery.machines.map((machine) => machine.condition),
    ...state.structures.map((structure) => structure.condition),
  ];
  if (conditions.some((condition) => condition < 0 || condition > 100)) {
    throw new TypeError('state condition must be between 0 and 100');
  }
}
