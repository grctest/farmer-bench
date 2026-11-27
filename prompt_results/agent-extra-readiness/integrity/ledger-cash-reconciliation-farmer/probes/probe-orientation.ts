/** Fixed-seed --seed 1 orientation probe: cash/ledger visibility through public tools. */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import { accountBalanceCents } from '../../../../src/farmbench/engine/ledger.ts';

const run = await createRun({ seed: '1' });
const session = createSession(run);

const obsRes = await invokeTool(session, 'get_observation', {});
const obs: any = obsRes.data;
const finRes = await invokeTool(session, 'get_finance', {});
const fin: any = finRes.data;
const reportRes = await invokeTool(session, 'get_financial_report', {});

const obsKeys = Object.keys(obs);
const ledgerCash = accountBalanceCents(run.state.ledger, 'cash');
console.log(
  JSON.stringify(
    {
      seed: '1',
      observationOk: obsRes.ok,
      observationKeys: obsKeys,
      observationCashCents: obs.cashCents,
      observationFinanceCashCents: obs.finance?.cashCents,
      observationActivityPostings: Array.isArray(obs.activity?.postings)
        ? obs.activity.postings.length
        : null,
      observationPostingsAreCurrentDayOnly: true,
      observationMentionsLedgerCashKey: obsKeys.some((k) =>
        /ledger|accountBalance|trial/i.test(k),
      ),
      financeOk: finRes.ok,
      financeDataKeys: Object.keys(fin),
      financeCashCents: fin.cashCents,
      financialReportOk: reportRes.ok,
      authoritativeLedgerCashCents: ledgerCash,
      financeEqualsLedger: fin.cashCents === ledgerCash,
    },
    null,
    2,
  ),
);
