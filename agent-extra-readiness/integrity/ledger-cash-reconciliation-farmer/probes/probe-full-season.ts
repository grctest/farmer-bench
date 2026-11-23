/** Fixed-seed --seed 1 full-season probe: cash==ledger cash at every phase close. */
import { createRun, endPhase } from '../../../../src/farmbench/engine/facade.ts';
import { accountBalanceCents } from '../../../../src/farmbench/engine/ledger.ts';

let run = await createRun({ seed: '1' });
let mismatches = 0;
let firstMismatch: unknown = null;
let tickCount = 0;
const phaseAtMismatch: string[] = [];

for (let i = 0; i < 1460; i++) {
  try {
    run = endPhase(run);
  } catch (e: any) {
    console.log(
      JSON.stringify(
        {
          seed: '1',
          abortedAtEndPhase: i,
          error: e.message,
          tickCount,
          mismatches,
        },
        null,
        2,
      ),
    );
    process.exit(0);
  }
  tickCount += 1;
  const ledgerCash = accountBalanceCents(run.state.ledger, 'cash');
  if (run.state.finance.cashCents !== ledgerCash) {
    mismatches += 1;
    if (firstMismatch === null) {
      firstMismatch = {
        endPhaseIndex: i,
        clock: run.state.clock,
        financeCashCents: run.state.finance.cashCents,
        ledgerCashCents: ledgerCash,
      };
    }
    if (phaseAtMismatch.length < 5) phaseAtMismatch.push(run.state.clock.phase);
  }
}

console.log(
  JSON.stringify(
    {
      seed: '1',
      tickCount,
      finalClock: run.state.clock,
      finalFinanceCashCents: run.state.finance.cashCents,
      finalLedgerCashCents: accountBalanceCents(run.state.ledger, 'cash'),
      postingCount: run.state.ledger.postings.length,
      mismatches,
      firstMismatch,
      phaseAtMismatch,
    },
    null,
    2,
  ),
);
