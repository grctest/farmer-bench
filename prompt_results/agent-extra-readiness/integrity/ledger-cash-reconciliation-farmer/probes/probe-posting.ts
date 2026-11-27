/** Fixed-seed --seed 1 posting probe: borrow/repay move finance.cashCents == ledger cash. */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import { accountBalanceCents } from '../../../../src/farmbench/engine/ledger.ts';

const run = await createRun({ seed: '1' });
const session = createSession(run);

function snapshot() {
  const s: any = session.run.state;
  return {
    financeCashCents: s.finance.cashCents,
    ledgerCashCents: accountBalanceCents(s.ledger, 'cash'),
    postingCount: s.ledger.postings.length,
    reconciled: s.finance.cashCents === accountBalanceCents(s.ledger, 'cash'),
    phase: s.clock.phase,
  };
}

const steps: any[] = [{ step: 'opening', ...snapshot() }];

const borrow = await invokeTool(session, 'borrow_operating_line', {
  amountCents: 100000,
});
steps.push({
  step: 'borrow_operating_line(100000)',
  ok: borrow.ok,
  code: (borrow.data as any)?.code ?? null,
  ...snapshot(),
});

const repay = await invokeTool(session, 'repay_operating_line', {
  amountCents: 40000,
});
steps.push({
  step: 'repay_operating_line(40000)',
  ok: repay.ok,
  code: (repay.data as any)?.code ?? null,
  ...snapshot(),
});

const micro = await invokeTool(session, 'request_emergency_micro', {
  amountCents: 250000,
});
steps.push({
  step: 'request_emergency_micro(250000)',
  ok: micro.ok,
  code: (micro.data as any)?.code ?? null,
  termLoans: (session.run.state.finance.termLoans ?? []).length,
  ...snapshot(),
});

console.log(JSON.stringify({ seed: '1', steps }, null, 2));
