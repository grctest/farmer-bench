/** Ledger-cash reconciliation surface: observation fields, summary tier, credit response. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  accountBalanceCents,
  postLedgerEntry,
} from '../../../src/farmbench/engine/ledger.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { assertSummaryInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { financeToolEntries } from '../../../src/farmbench/tools/registry/finance.ts';
import { observeToolEntries } from '../../../src/farmbench/tools/registry/observe.ts';
import type { OrderedToolDefinition } from '../../../src/farmbench/tools/registry-types.ts';

// @lat: [[unit-engine#Engine unit tests#ledger-cash-observation-surface]]
function invokeToolFrom(
  entries: readonly OrderedToolDefinition[],
  state: FarmState,
  name: string,
  args: unknown,
): { code: string; data: unknown; state: FarmState } {
  const entry = entries.find((candidate) => candidate.tool.name === name);
  if (entry === undefined) throw new Error(`missing tool ${name}`);
  return entry.tool.invoke(state, args, undefined) as {
    code: string;
    data: unknown;
    state: FarmState;
  };
}

describe('ledger-cash observation surface', () => {
  test('buildObservation publishes ledger cash and reconciliation flag', async () => {
    const run = await createRun({ seed: 'ledger-cash-obs' });
    const observation = buildObservation(run.state);
    expect(observation.finance.ledgerCashCents).toBe(
      accountBalanceCents(run.state.ledger, 'cash'),
    );
    expect(observation.finance.cashReconciled).toBe(true);
    expect(observation.finance.receivablesCents).toBe(
      accountBalanceCents(run.state.ledger, 'receivables'),
    );
    expect(observation.finance.accountsPayableCents).toBe(
      accountBalanceCents(run.state.ledger, 'accounts_payable'),
    );
  });

  test('get_finance exposes the same reconciliation fields', async () => {
    const run = await createRun({ seed: 'ledger-cash-finance' });
    const result = invokeToolFrom(
      observeToolEntries,
      run.state,
      'get_finance',
      {},
    );
    expect(result.code).toBe('OK');
    const data = result.data as Record<string, unknown>;
    expect(data['ledgerCashCents']).toBe(
      accountBalanceCents(run.state.ledger, 'cash'),
    );
    expect(data['cashReconciled']).toBe(true);
    expect(data['receivablesCents']).toBe(
      accountBalanceCents(run.state.ledger, 'receivables'),
    );
    expect(data['accountsPayableCents']).toBe(
      accountBalanceCents(run.state.ledger, 'accounts_payable'),
    );
  });

  test('observation publishes an open receivable without moving cash', async () => {
    const run = await createRun({ seed: 'ledger-cash-receivable' });
    const ledger = postLedgerEntry(
      run.state.ledger,
      run.state.clock,
      'Probe receivable',
      [
        { accountId: 'receivables', direction: 'debit', amountCents: 42_000 },
        { accountId: 'crop_sales', direction: 'credit', amountCents: 42_000 },
      ],
    );
    const state: FarmState = { ...run.state, ledger };
    const observation = buildObservation(state);
    expect(observation.finance.receivablesCents).toBe(42_000);
    expect(observation.finance.ledgerCashCents).toBe(state.finance.cashCents);
    expect(observation.finance.cashReconciled).toBe(true);
  });

  test('request_credit reports the post-down-payment cash balance', async () => {
    const run = await createRun({ seed: 'ledger-cash-credit' });
    const machineId = run.state.machinery?.machines?.[0]?.machineId;
    if (machineId === undefined) throw new Error('no starting machine');
    const result = invokeToolFrom(
      financeToolEntries,
      run.state,
      'request_credit',
      {
        product: 'equipment_term',
        amountCents: 1_000_000,
        collateralId: machineId,
      },
    );
    expect(result.code).toBe('OK');
    const data = result.data as Record<string, unknown>;
    expect(data['cashCents']).toBe(
      accountBalanceCents(result.state.ledger, 'cash'),
    );
    expect(data['cashCents']).toBe(result.state.finance.cashCents);
    expect(data['downPaymentPostedCents']).toBeGreaterThan(0);
  });

  test('summary tier rejects a balanced forged account row', async () => {
    const run = await createRun({ seed: 'ledger-cash-forge' });
    const forgedLedger = {
      ...run.state.ledger,
      accounts: run.state.ledger.accounts.map((account) =>
        account.accountId === 'cash'
          ? {
              ...account,
              debitsCents: account.debitsCents + 1,
              creditsCents: account.creditsCents + 1,
            }
          : account,
      ),
    };
    const state: FarmState = { ...run.state, ledger: forgedLedger };
    expect(() => assertSummaryInvariants(state)).toThrow(
      /does not match its journal/,
    );
  });
});
