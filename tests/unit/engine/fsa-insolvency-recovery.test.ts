/** FSA insolvency recovery: agent-operable settlement, full asset recovery and schema contract. */
import { describe, expect, test } from 'bun:test';
import { absoluteRunDay } from '../../../src/farmbench/core/calendar.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  accountBalanceCents,
  assertLedgerBalanced,
  postLedgerEntry,
} from '../../../src/farmbench/engine/ledger.ts';
import {
  forcedLiquidationBreakdown,
  navAssetTotalCents,
  navLiabilityTotalCents,
  settleInsolvency,
  terminalSettlementPayout,
} from '../../../src/farmbench/engine/scoring.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  availableTools,
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { validateToolArgs } from '../../../src/farmbench/runner/tool-validation.ts';
import {
  attemptTerminalSettlementConfig,
  terminalSettlementPosting,
} from '../../../src/farmbench/season/attempt.ts';
import {
  exportToolSchemas,
  findTool,
} from '../../../src/farmbench/tools/registry.ts';

function requireTool(name: string) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`${name} is not registered`);
  return tool;
}

async function terminalState(seed: string): Promise<FarmState> {
  const run = await createRun({ seed });
  return { ...run.state, finance: { ...run.state.finance, insolventDays: 3 } };
}

async function indebtedTerminalState(
  seed: string,
  debtCents: number,
): Promise<FarmState> {
  const run = await createRun({ seed });
  let ledger = postLedgerEntry(
    run.state.ledger,
    run.state.clock,
    'probe loan',
    [
      { accountId: 'cash', direction: 'debit', amountCents: debtCents },
      {
        accountId: 'operating_loan',
        direction: 'credit',
        amountCents: debtCents,
      },
    ],
  );
  ledger = postLedgerEntry(ledger, run.state.clock, 'probe loss', [
    { accountId: 'seed', direction: 'debit', amountCents: debtCents },
    { accountId: 'cash', direction: 'credit', amountCents: debtCents },
  ]);
  return {
    ...run.state,
    ledger,
    finance: {
      ...run.state.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
      debtCents,
      insolventDays: 3,
    },
  };
}

describe('FSA-01 terminal insolvency settlement', () => {
  test('settling a terminal state posts once, discharges debt and stamps a marker', async () => {
    const terminal = await terminalState('fsa-settle-1');
    const outcome = settleInsolvency(terminal);
    expect(outcome.code).toBe('OK');
    expect(outcome.alreadySettled).toBe(false);
    expect(outcome.settlement).not.toBeNull();
    const settled = outcome.state;
    expect(settled).not.toBe(terminal);
    expect(settled.ledger.postings.length).toBe(
      terminal.ledger.postings.length + 1,
    );
    expect(() => assertLedgerBalanced(settled.ledger)).not.toThrow();
    expect(settled.finance.insolvencySettlement?.payoutCents).toBe(
      outcome.settlement?.payoutCents,
    );
    // A replay returns the persisted outcome with no further postings.
    const replay = settleInsolvency(settled);
    expect(replay.state).toBe(settled);
    expect(replay.alreadySettled).toBe(true);
    expect(replay.settlement).toEqual(outcome.settlement);
    expect(settled.finance.cashCents).toBe(
      terminal.finance.cashCents + (outcome.settlement?.payoutCents ?? 0),
    );
  });

  test('settling clears the discharged operating debt and keeps the ledger balanced', async () => {
    const terminal = await indebtedTerminalState('fsa-settle-debt', 5_000_000);
    const outcome = settleInsolvency(terminal);
    expect(outcome.code).toBe('OK');
    const settled = outcome.state;
    expect(settled.finance.debtCents).toBe(0);
    expect(accountBalanceCents(settled.ledger, 'operating_loan')).toBe(0);
    expect(() => assertLedgerBalanced(settled.ledger)).not.toThrow();
  });

  test('the tool rejects a solvent state and is idempotent through the dispatcher', async () => {
    const run = await createRun({ seed: 'fsa-settle-tool' });
    const solvent = createSession(run);
    const solventBefore = solvent.run.state;
    const rejected = await invokeTool(solvent, 'settle_insolvency', {});
    expect(rejected.ok).toBe(false);
    expect(rejected.code).toBe('PRECONDITION_FAILED');
    expect(solvent.run.state).toBe(solventBefore);

    const terminal = await terminalState('fsa-settle-tool-terminal');
    const session = createSession({ ...run, state: terminal });
    const first = await invokeTool(session, 'settle_insolvency', {});
    expect(first.ok).toBe(true);
    expect((first.data as Record<string, unknown>)['settled']).toBe(true);
    const afterFirst = session.run.state;
    const second = await invokeTool(session, 'settle_insolvency', {});
    expect(second.ok).toBe(true);
    expect((second.data as Record<string, unknown>)['alreadySettled']).toBe(
      true,
    );
    expect(session.run.state).toBe(afterFirst);
    expect(afterFirst.ledger.postings.length).toBe(
      terminal.ledger.postings.length + 1,
    );

    // Terminal freeze still blocks ordinary mutations after settlement.
    const plant = await invokeTool(session, 'plant_field', {});
    expect(plant.ok).toBe(false);
    if (plant.ok) throw new Error('expected BANKRUPT');
    expect(plant.code).toBe('BANKRUPT');
    expect(session.run.state).toBe(afterFirst);
    expect(availableTools(session)).toContain('settle_insolvency');
  });

  test('attempt terminal posting defers to the engine settlement', async () => {
    const terminal = await terminalState('fsa-settle-attempt');
    const settled = settleInsolvency(terminal).state;
    const posting = terminalSettlementPosting(
      settled,
      'forced',
      attemptTerminalSettlementConfig(settled),
    );
    expect(posting).toBeDefined();
    expect(posting?.ledgerEntries).toEqual([]);
    expect(posting?.settlement.payoutCents).toBe(
      settled.finance.insolvencySettlement?.payoutCents,
    );
  });
});

describe('FSA-02 liquidation recovery covers every NAV asset bucket', () => {
  test('structures are offered to creditors and no payout escapes unpaid debt', async () => {
    const terminal = await indebtedTerminalState('fsa-recover-all', 60_000_000);
    const forced = forcedLiquidationBreakdown(terminal);
    const legacFiveClassTotal =
      forced.cash +
      (forced.margin ?? 0) +
      forced.machinery +
      (forced.automationAssets ?? 0) +
      (forced.sensors ?? 0) +
      forced.land +
      (forced.waterRights ?? 0) +
      forced.livestock +
      forced.inventory +
      forced.growingCrops +
      forced.perennialStands +
      forced.receivables +
      forced.prepaidExpenses +
      forced.coopEquity +
      (forced.ecosystemCredits ?? 0);
    const settlement = terminalSettlementPayout(
      terminal,
      absoluteRunDay(terminal.clock.yearIndex, terminal.clock.day),
      absoluteRunDay(terminal.clock.yearIndex, terminal.clock.day),
    );
    expect(forced.structures).toBeGreaterThan(0);
    expect(settlement.insolvency.recoveredCents).toBeGreaterThan(
      legacFiveClassTotal,
    );
    expect(settlement.insolvency.remainingDebtCents).toBeGreaterThan(0);
    expect(settlement.payoutCents).toBe(0);
    expect(navAssetTotalCents(forced)).toBeGreaterThan(0);
  });

  test('recovery never double counts when debt is smaller than the asset base', async () => {
    const terminal = await terminalState('fsa-recover-small-debt');
    const settlement = terminalSettlementPayout(terminal, 1, 1);
    const debtCents = navLiabilityTotalCents(
      forcedLiquidationBreakdown(terminal),
    );
    expect(settlement.insolvency.remainingDebtCents).toBe(0);
    expect(settlement.insolvency.dischargedCents).toBe(
      settlement.insolvency.recoveredCents,
    );
    expect(settlement.insolvency.recoveredCents).toBe(debtCents);
    // No double counting: the residual payout is assets minus what creditors took.
    expect(settlement.payoutCents).toBeGreaterThan(0);
  });
});

describe('FSA-03 get_insolvency_status schema', () => {
  test('advertises an empty closed schema with no dry_run', () => {
    const schema = exportToolSchemas().find(
      (entry) => entry.name === 'get_insolvency_status',
    );
    if (schema === undefined) throw new Error('missing schema');
    const properties = schema.inputSchema['properties'] as Record<
      string,
      unknown
    >;
    expect(properties).toEqual({});
    expect(properties['dry_run']).toBeUndefined();
    expect(schema.inputSchema['additionalProperties']).toBe(false);

    const tool = requireTool('get_insolvency_status');
    expect(validateToolArgs(tool, { days: 1 }).ok).toBe(false);
    expect(validateToolArgs(tool, {}).ok).toBe(true);
  });

  test('rejects unrelated arguments through the dispatcher', async () => {
    const run = await createRun({ seed: 'fsa-status-schema' });
    const session = createSession(run);
    const rejected = await invokeTool(session, 'get_insolvency_status', {
      days: 1,
    });
    expect(rejected.ok).toBe(false);
    expect(rejected.code).toBe('VALIDATION_ERROR');
    const accepted = await invokeTool(session, 'get_insolvency_status', {});
    expect(accepted.ok).toBe(true);
  });
});

describe('FSA-04 get_fsa_payment calculator schema', () => {
  test('accepts calculator and ARC/PLC keys and rejects unknown keys', async () => {
    const run = await createRun({ seed: 'fsa-payment-schema' });
    const session = createSession(run);
    const tool = requireTool('get_fsa_payment');
    expect(
      validateToolArgs(tool, {
        baseAcres: 100,
        paymentRateCentsPerAcre: 50,
        enrolled: true,
      }).ok,
    ).toBe(true);
    expect(
      validateToolArgs(tool, { program_id: 'arc_plc', crop_id: 'corn' }).ok,
    ).toBe(true);
    expect(validateToolArgs(tool, { baseAcres: 1, bogus: true }).ok).toBe(
      false,
    );

    const calculator = await invokeTool(session, 'get_fsa_payment', {
      baseAcres: 100,
      paymentRateCentsPerAcre: 50,
      enrolled: true,
    });
    expect(calculator.ok).toBe(true);
    const calculatorData = calculator.data as Record<string, unknown>;
    expect(calculatorData['calculatorOnly']).toBe(true);
    expect(calculatorData['paymentCents']).toBe(5000);
    expect(session.run.state.ledger.postings.length).toBe(
      run.state.ledger.postings.length,
    );
  });
});

describe('FSA-05 settlement readout marks projections vs posted settlements', () => {
  test('settled flips from false projection to true after settlement', async () => {
    const terminal = await terminalState('fsa-readout');
    const session = createSession({
      ...(await createRun({ seed: 'fsa-readout' })),
      state: terminal,
    });
    const before = await invokeTool(session, 'get_insolvency_status', {});
    expect(before.ok).toBe(true);
    const beforeData = before.data as Record<string, unknown>;
    expect(beforeData['settled']).toBe(false);
    expect(beforeData['projected']).toBe(true);
    expect(beforeData['payoutCents']).toBe(0);
    expect(beforeData['projectedPayoutCents']).toBeGreaterThan(0);
    expect(beforeData['liquidationWindowOpen']).toBe(true);
    expect(typeof beforeData['liquidationDay']).toBe('number');
    expect(beforeData['settlementReason']).toBe('SETTLED');

    const settled = await invokeTool(session, 'settle_insolvency', {});
    expect(settled.ok).toBe(true);
    const after = await invokeTool(session, 'get_insolvency_status', {});
    const afterData = after.data as Record<string, unknown>;
    expect(afterData['settled']).toBe(true);
    expect(afterData['projected']).toBe(false);
    expect(afterData['payoutCents']).toBe(beforeData['projectedPayoutCents']);
    expect(afterData['settlementReason']).toBe('SETTLED');
    expect(afterData['reason']).toBe('insolvency_settled');
  });
});
