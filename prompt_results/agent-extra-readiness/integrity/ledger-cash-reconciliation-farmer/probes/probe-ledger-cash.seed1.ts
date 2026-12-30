/**
 * Fixed-seed probe for the ledger-cash reconciliation farmer (prompt 02).
 * Drives the public dispatcher with seed "1" and records the ledger cash balance
 * (`accountBalanceCents(state.ledger, 'cash')`) against `state.finance.cashCents`
 * after every posting.
 * Run: bun prompt_results/agent-extra-readiness/integrity/ledger-cash-reconciliation-farmer/probes/probe-ledger-cash.seed1.ts
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';
import {
  accountBalanceCents,
  assertLedgerBalanced,
} from '../../../../../src/farmbench/engine/ledger.ts';
import {
  assertStateInvariants,
  stateInvariantVerdicts,
} from '../../../../../src/farmbench/engine/state/invariants.ts';

const SEED = '1';
const out: Record<string, unknown> = { seed: SEED };

const run = await createRun({ seed: SEED });
const session = createSession(run);

const measure = () => {
  const state = session.run.state;
  let balanced = true;
  let balanceError: string | null = null;
  try {
    assertLedgerBalanced(state.ledger);
  } catch (error) {
    balanced = false;
    balanceError = error instanceof Error ? error.message : String(error);
  }
  const ledgerCashCents = accountBalanceCents(state.ledger, 'cash');
  return {
    day: state.clock.day,
    phase: state.clock.phase,
    ticks: state.clock.ticks,
    financeCashCents: state.finance.cashCents,
    ledgerCashCents,
    reconciled: ledgerCashCents === state.finance.cashCents,
    receivablesCents: accountBalanceCents(state.ledger, 'receivables'),
    operatingLoanCents: accountBalanceCents(state.ledger, 'operating_loan'),
    termLoanCents: accountBalanceCents(state.ledger, 'term_loan'),
    debtCents: state.finance.debtCents,
    postingCount: state.ledger.postings.length,
    ledgerBalanced: balanced,
    ...(balanceError === null ? {} : { balanceError }),
  };
};

const hubCheck = () => {
  try {
    assertStateInvariants(session.run.state);
    return { ok: true };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : String(error) };
  }
};

const lastPosting = () => {
  const postings = session.run.state.ledger.postings;
  const posting = postings[postings.length - 1];
  return posting === undefined
    ? null
    : {
        id: posting.id,
        memo: posting.memo,
        entries: posting.entries,
        onceKey: posting.onceKey ?? null,
      };
};

async function advanceTo(day: number, phase: string) {
  for (let guard = 0; guard < 24; guard += 1) {
    const state = session.run.state;
    if (
      state.clock.day === day &&
      state.clock.phase === phase &&
      !session.reflectionPhase
    ) {
      return;
    }
    const tool = session.reflectionPhase ? 'end_day' : 'end_phase';
    const result = await invokeTool(session, tool, {});
    if (result.code !== 'OK') {
      throw new Error(`advanceTo failed at ${state.clock.day}/${state.clock.phase}: ${result.code}`);
    }
  }
  throw new Error(`advanceTo(${day}, ${phase}) did not converge`);
}

let allReconciled = true;
const record = (label: string, value: unknown) => {
  out[label] = value;
  const m = value as { reconciled?: boolean };
  if (m && m.reconciled === false) allReconciled = false;
};

console.error('stage 1 orientation');
// ------------------------------------------------------------------ 1. orientation
{
  const observation = await invokeTool(session, 'get_observation', {});
  const financeTool = await invokeTool(session, 'get_finance', {});
  const balanceSheet = await invokeTool(session, 'get_balance_sheet', {});
  const obsData = observation.data as Record<string, unknown> | null;
  const bs = balanceSheet.data as Record<string, unknown> | null;
  const trialRows = (bs?.['trialBalance'] ?? []) as readonly {
    accountId: string;
    balanceCents: number;
  }[];
  const cashRow = trialRows.find((row) => row.accountId === 'cash');
  out.orientation = {
    beforePosting: measure(),
    observationFinance: obsData?.['finance'] ?? null,
    observationCashCents: obsData?.['cashCents'] ?? null,
    observationHasLedgerField: obsData !== null && 'ledger' in obsData,
    getFinance: financeTool.code === 'OK' ? financeTool.data : financeTool.code,
    getBalanceSheetCashRow: cashRow ?? null,
    getBalanceSheetTopKeys:
      bs === null ? null : Object.keys(bs).slice(0, 20),
  };
}

console.error('stage 2 spot cash');
// ------------------------------------------------------------------ 2. spot cash posting
{
  const before = measure();
  const sale = await invokeTool(session, 'sell_machine', {
    machineId: 'utility_tractor_75',
  });
  const after = measure();
  const data = (sale.data ?? {}) as Record<string, unknown>;
  record('spotCashPosting', {
    tool: 'sell_machine',
    code: sale.code,
    proceedsCents: data['proceedsCents'] ?? null,
    before,
    after,
    cashDeltaCents: after.financeCashCents - before.financeCashCents,
    ledgerDeltaCents: after.ledgerCashCents - before.ledgerCashCents,
    posting: lastPosting(),
  });
}

console.error('stage 3 receivable');
// ------------------------------------------------------------------ 3. receivable posting
{
  // Setup only: add a synthetic grain lot so the deferred-pay contract can deliver.
  // Finance and ledger are untouched by this setup.
  const state = session.run.state;
  session.run = {
    ...session.run,
    state: {
      ...state,
      inventory: [
        ...state.inventory,
        {
          id: 'L-PROBE-CORN',
          productId: 'corn',
          quantity: 5000,
          unit: 'bu',
          valueCents: 100,
          grade: 'US No. 1',
          moisturePct: 15,
        },
      ],
    },
  };
  const beforeSign = measure();
  const signed = await invokeTool(session, 'sign_marketing_contract', {
    type: 'deferred_pay',
    crop: 'corn',
    buyer: 'spot_elevator',
    quantity: 1000,
    deliveryDay: 1,
    deliverySlot: 'afternoon',
    paymentDay: 5,
  });
  const afterSign = measure();
  // Let the afternoon tick run so the contract delivers into receivables.
  console.error('  delivering contract');
  await advanceTo(1, 'evening');
  console.error('  delivered');
  const afterDelivery = measure();
  const deliveryPosting = session.run.state.ledger.postings.find(
    (posting) => /Forward contract delivery/i.test(posting.memo),
  );
  out.receivablePosting = {
    signCode: signed.code,
    signData: (signed.data ?? {}) as Record<string, unknown>,
    beforeSign,
    afterSign,
    afterDelivery,
    cashUnchangedOnDelivery:
      afterDelivery.financeCashCents === afterSign.financeCashCents,
    deliveryPosting:
      deliveryPosting === undefined
        ? null
        : {
            id: deliveryPosting.id,
            memo: deliveryPosting.memo,
            entries: deliveryPosting.entries,
          },
  };
  // Jump the clock to day 5 morning (setup only; finance and ledger untouched),
  // then advance to the evening that settles the deferred payment. The Night is
  // non-interactive and runs automatically on the transition out of evening.
  const afterDeliveryState = session.run.state;
  session.run = {
    ...session.run,
    state: {
      ...afterDeliveryState,
      clock: {
        ...afterDeliveryState.clock,
        day: 5,
        phase: 'morning',
        ticks: 4 * 4,
      },
    },
  };
  console.error('  settling deferred payment');
  await advanceTo(5, 'evening');
  await invokeTool(session, 'end_phase', {});
  if (session.reflectionPhase) {
    await invokeTool(session, 'end_day', {});
  }
  console.error('  settled');
  const afterPayment = measure();
  const paymentPosting = session.run.state.ledger.postings.find(
    (posting) => /Deferred payment received/i.test(posting.memo),
  );
  const contract = (session.run.state.market?.contracts ?? []).find(
    (candidate) => candidate.id === 'FWD-0-1-0001',
  );
  out.receivableSettlement = {
    afterPayment,
    contractStatus: contract?.status ?? null,
    contractReceivableCents: contract?.receivableCents ?? null,
    paymentPosting:
      paymentPosting === undefined
        ? null
        : {
            id: paymentPosting.id,
            memo: paymentPosting.memo,
            entries: paymentPosting.entries,
          },
    receivablesCleared: afterPayment.receivablesCents === 0,
    cashIncreasedByReceivable:
      afterPayment.financeCashCents - afterDelivery.financeCashCents === 460000,
  };
  record('receivableSettlementMeasure', afterPayment);
}

console.error('stage 4 term loans');
// ------------------------------------------------------------------ 4. operating line + term loan
{
  const before = measure();
  const borrow = await invokeTool(session, 'borrow_operating_line', {
    amountCents: 500000,
  });
  const afterBorrow = measure();
  const credit = await invokeTool(session, 'request_credit', {
    product: 'equipment_term',
    amountCents: 1000000,
  });
  const creditData = (credit.data ?? {}) as Record<string, unknown>;
  const afterRequest = measure();
  const disbursementDay = Number(creditData['disbursementDay'] ?? 0);
  // Jump the clock to the scheduled disbursement night so the Night lending pass
  // issues the term loan (setup only; finance/ledger are untouched).
  const state = session.run.state;
  const targetDay = Math.max(1, disbursementDay);
  session.run = {
    ...session.run,
    state: {
      ...state,
      clock: {
        ...state.clock,
        day: targetDay,
        phase: 'morning',
        ticks: (targetDay - 1) * 4,
      },
    },
  };
  await advanceTo(targetDay, 'evening');
  console.error('  disbursing at ' + targetDay + ' night');
  // The transition out of evening runs the evening tick and the automatic Night
  // tick where the lending pass issues the term loan.
  await invokeTool(session, 'end_phase', {});
  console.error('  disbursed');
  const afterDisbursement = measure();
  if (session.reflectionPhase) {
    await invokeTool(session, 'end_day', {});
  }
  const termLoanPosting = session.run.state.ledger.postings.find((posting) =>
    /Term loan/i.test(posting.memo),
  );
  const termLoans = session.run.state.finance.termLoans ?? [];
  out.deferredPayAndTermLoans = {
    borrowCode: borrow.code,
    borrowData: (borrow.data ?? {}) as Record<string, unknown>,
    before,
    afterBorrow,
    operatingLoanLedgerCents: afterBorrow.operatingLoanCents,
    borrowingCashDeltaCents:
      afterBorrow.financeCashCents - before.financeCashCents,
    creditCode: credit.code,
    creditData,
    afterRequest,
    cashUnchangedOnRequest:
      afterRequest.financeCashCents === afterBorrow.financeCashCents,
    disbursementDay: targetDay,
    afterDisbursement,
    termLoanLedgerCents: afterDisbursement.termLoanCents,
    termLoansSumCents: termLoans.reduce(
      (total: number, loan: { balanceCents: number }) => total + loan.balanceCents,
      0,
    ),
    termLoanPosting:
      termLoanPosting === undefined
        ? null
        : {
            id: termLoanPosting.id,
            memo: termLoanPosting.memo,
            entries: termLoanPosting.entries,
          },
  };
  record('deferredPayAndTermLoansMeasure', afterDisbursement);
}

console.error('stage 5 night');
// ------------------------------------------------------------------ 5. night reconciliation
{
  const before = measure();
  const phases: Array<Record<string, unknown>> = [];
  for (let i = 0; i < 4; i += 1) {
    const result = await invokeTool(session, 'end_phase', {});
    phases.push({
      step: i + 1,
      code: result.code,
      nextPhase: session.run.state.clock.phase,
      day: session.run.state.clock.day,
      reflection: session.reflectionPhase,
      ...measure(),
      hub: hubCheck(),
    });
    // The night tick runs when leaving night; close the reflection window.
    if (session.reflectionPhase) {
      await invokeTool(session, 'end_day', {});
    }
  }
  out.nightReconciliation = {
    before,
    phases,
    after: measure(),
    hub: hubCheck(),
  };
}

console.error('stage 6 balance');
// ------------------------------------------------------------------ 6. balance computation
{
  const state = session.run.state;
  const direct = accountBalanceCents(state.ledger, 'cash');
  const cashAccount = state.ledger.accounts.find(
    (account) => account.accountId === 'cash',
  );
  out.balanceComputation = {
    directLedgerCashCents: direct,
    financeCashCents: state.finance.cashCents,
    equal: direct === state.finance.cashCents,
    cashAccountRow: cashAccount ?? null,
    cashAccountNormalDirection:
      cashAccount === undefined
        ? null
        : cashAccount.debitsCents - cashAccount.creditsCents,
    postingCount: state.ledger.postings.length,
  };
}

console.error('stage 7 hub');
// ------------------------------------------------------------------ 7. hub assertion
{
  const state = session.run.state;
  const verdicts = stateInvariantVerdicts(state);
  const ledgerVerdict = verdicts.find((verdict) => verdict.domain === 'ledger');
  let corruptedFinanceError: string | null = null;
  try {
    assertStateInvariants({
      ...state,
      finance: { ...state.finance, cashCents: state.finance.cashCents + 1 },
    });
  } catch (error) {
    corruptedFinanceError = error instanceof Error ? error.message : String(error);
  }
  let corruptedLedgerError: string | null = null;
  try {
    const forgedAccounts = state.ledger.accounts.map((account) =>
      account.accountId === 'cash'
        ? { ...account, debitsCents: account.debitsCents + 1 }
        : account,
    );
    assertLedgerBalanced({ ...state.ledger, accounts: forgedAccounts });
  } catch (error) {
    corruptedLedgerError = error instanceof Error ? error.message : String(error);
  }
  out.hubAssertion = {
    ledgerVerdict,
    corruptedFinanceThrows: corruptedFinanceError,
    corruptedLedgerThrows: corruptedLedgerError,
    liveCallers: {
      dispatcher:
        'src/farmbench/runner/dispatcher.ts:1660 assertStateInvariants(nextState) after every state-changing tool call',
      tick: 'src/farmbench/engine/tick.ts:122 assertStateInvariants(current) when validate is on',
      summaryTick: 'src/farmbench/engine/tick.ts assertSummaryInvariants every tick',
      postLedgerEntry:
        'src/farmbench/engine/ledger.ts postLedgerEntry calls assertLedgerBalanced(next) on every posting',
    },
  };
}

console.error('stage 8 year evidence');
// ------------------------------------------------------------------ 8. committed year-scale evidence
{
  const baselineText = await Bun.file(
    'docs/reference/scripted-year-baseline.json',
  ).text();
  const baseline = JSON.parse(baselineText) as {
    seeds: string[];
    attempts: { seed: string; outcome: string; finalHash: string }[];
    mechanicScenarios: {
      scenario: string;
      seed: string;
      outcome: string;
      ledgerBalanced: boolean;
      targetAccount: string;
      targetValueFlowCents: number;
    }[];
  };
  const seed1Attempt = baseline.attempts.find((attempt) => attempt.seed === '1');
  out.committedYearEvidence = {
    seed1Attempt: seed1Attempt ?? null,
    mechanicScenarioCount: baseline.mechanicScenarios.length,
    allLedgerBalanced: baseline.mechanicScenarios.every(
      (scenario) => scenario.ledgerBalanced === true,
    ),
    seed1MechanicScenarios: baseline.mechanicScenarios.filter(
      (scenario) => scenario.seed === '1',
    ),
  };
}

// ------------------------------------------------------------------ final roll-up
{
  out.final = {
    allReconciled,
    state: measure(),
    hub: hubCheck(),
  };
}

console.log(JSON.stringify(out, null, 2));
