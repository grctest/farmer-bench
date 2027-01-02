/** Credit refusals carry a code, a plain reason and the tool that unblocks them. */
import { describe, expect, test } from 'bun:test';
import { CREDIT_RATING_PREFIX } from '../../../src/farmbench/engine/credit.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { postLedgerEntry } from '../../../src/farmbench/engine/ledger.ts';
import { lienSaleGuard } from '../../../src/farmbench/engine/lender.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { financeCreditToolEntries } from '../../../src/farmbench/tools/registry/finance-credit.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-engine#Engine unit tests#enh-credit-refusal-reasons]]
const CONTEXT = { seed: 'enh-credit-refusal-reasons' } as const;

/** Invokes a registered tool by name. */
function invoke(
  state: FarmState,
  name: string,
  args: Record<string, unknown> = {},
) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing ${name}`);
  return tool.invoke(state, args, CONTEXT);
}

/** Invokes the unguarded credit entry so inner refusals stay covered. */
function invokeCreditEntry(
  state: FarmState,
  name: string,
  args: Record<string, unknown> = {},
) {
  const entry = financeCreditToolEntries.find(
    (candidate) => candidate.tool.name === name,
  );
  if (entry === undefined) throw new Error(`missing credit entry ${name}`);
  return entry.tool.invoke(state, args, CONTEXT);
}

/** Reads a refusal body as a plain record. */
function dataOf(result: { data: unknown }): Record<string, unknown> {
  return result.data as Record<string, unknown>;
}

/** State with the given application markers on top of a starting run. */
function stateWith(state: FarmState, applications: string[]): FarmState {
  return {
    ...state,
    programsState: {
      applications: [
        ...(state.programsState?.applications ?? []),
        ...applications,
      ],
      funds: state.programsState?.funds ?? {},
    },
  };
}

function firstMachineId(state: FarmState): string {
  const machineId = state.machinery?.machines?.[0]?.machineId;
  if (machineId === undefined) throw new Error('state has no machine');
  return machineId;
}

describe('credit refusal reasons name the next tool', () => {
  test('credit eligibility: CREDIT_DENIED carries a reason and enabling tool', async () => {
    const run = await createRun({ seed: 'enh-credit-denied' });
    const state = stateWith(run.state, [`${CREDIT_RATING_PREFIX}C`]);
    const result = invoke(state, 'request_credit', {
      product: 'equipment_term',
      amountCents: 1_000_000,
    });
    expect(result.code).toBe('CREDIT_DENIED');
    const data = dataOf(result);
    expect(data['code']).toBe('CREDIT_DENIED');
    expect(data['reason']).toBe('RATING_TOO_LOW');
    expect(data['enablingTool']).toBe('get_credit_status');
  });

  test('insufficient funds: the payoff refusal publishes the shortfall', async () => {
    const run = await createRun({ seed: 'enh-credit-shortfall' });
    let ledger = postLedgerEntry(
      run.state.ledger,
      run.state.clock,
      'Test operating loan draw',
      [
        { accountId: 'cash', direction: 'debit', amountCents: 500_000 },
        {
          accountId: 'operating_loan',
          direction: 'credit',
          amountCents: 500_000,
        },
      ],
    );
    ledger = postLedgerEntry(ledger, run.state.clock, 'Test cash spend', [
      { accountId: 'utilities', direction: 'debit', amountCents: 10_400_000 },
      { accountId: 'cash', direction: 'credit', amountCents: 10_400_000 },
    ]);
    const state: FarmState = {
      ...stateWith(run.state, ['collateral_pledge:COLL-1']),
      ledger,
      finance: {
        ...run.state.finance,
        cashCents: 100_000,
        debtCents: 500_000,
      },
    };
    const result = invoke(state, 'pay_off_lien', { collateralId: 'COLL-1' });
    expect(result.code).toBe('INSUFFICIENT_FUNDS');
    const data = dataOf(result);
    expect(data['code']).toBe('INSUFFICIENT_FUNDS');
    expect(data['reason']).toBe(
      'cash is below the operating-line payoff amount',
    );
    expect(data['enablingTool']).toBe('borrow_operating_line');
    expect(data['shortfallCents']).toBe(400_000);
  });

  test('duplicate year: a second request names the existing disbursement', async () => {
    const run = await createRun({ seed: 'enh-credit-duplicate' });
    const state = stateWith(run.state, [`${CREDIT_RATING_PREFIX}A`]);
    const first = invoke(state, 'request_credit', {
      product: 'equipment_term',
      amountCents: 500_000,
      collateralId: firstMachineId(state),
    });
    expect(first.code).toBe('OK');
    const second = invoke(first.state, 'request_credit', {
      product: 'equipment_term',
      amountCents: 500_000,
      collateralId: firstMachineId(state),
    });
    expect(second.code).toBe('DUPLICATE_FINANCING');
    const data = dataOf(second);
    expect(data['code']).toBe('DUPLICATE_FINANCING');
    expect(data['reason']).toBe('a credit disbursement is already pending');
    expect(data['enablingTool']).toBe('get_credit_status');

    const inner = invokeCreditEntry(first.state, 'request_credit', {
      product: 'equipment_term',
      amountCents: 500_000,
      collateralId: firstMachineId(state),
    });
    expect(inner.code).toBe('DUPLICATE_CREDIT_REQUEST');
    expect(dataOf(inner)['enablingTool']).toBe('get_credit_status');
  });

  test('lien release: release before payoff names the payoff tool', async () => {
    const run = await createRun({ seed: 'enh-credit-lien' });
    const state = stateWith(run.state, ['collateral_pledge:COLL-2']);
    const result = invoke(state, 'release_lien', { collateralId: 'COLL-2' });
    expect(result.code).toBe('PAYOFF_REQUIRED');
    const data = dataOf(result);
    expect(data['reason']).toBe(
      'the secured debt must be paid off before lien release',
    );
    expect(data['enablingTool']).toBe('pay_off_lien');
  });

  test('blocked sale: the lien guard names the release path', () => {
    const guard = lienSaleGuard(['collateral_pledge:LOT-1'], 'LOT-1');
    expect(guard.allowed).toBe(false);
    expect(guard.code).toBe('SALE_REQUIRES_LIEN_RELEASE');
    expect(guard.reason).toBeDefined();
    expect(guard.enablingTool).toBe('pay_off_lien');
    expect(lienSaleGuard([], 'LOT-1').allowed).toBe(true);
  });

  test('not eligible: the emergency draw names the distress readout', async () => {
    const run = await createRun({ seed: 'enh-credit-not-eligible' });
    const result = invoke(run.state, 'request_emergency_micro', {
      amountCents: 100_000,
    });
    expect(result.code).toBe('NOT_ELIGIBLE');
    const data = dataOf(result);
    expect(data['code']).toBe('NOT_ELIGIBLE');
    expect(data['reason']).toBe('NO_DISTRESS');
    expect(data['enablingTool']).toBe('get_insolvency_status');
  });
});
