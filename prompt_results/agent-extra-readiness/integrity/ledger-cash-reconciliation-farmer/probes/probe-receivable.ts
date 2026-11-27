/** Fixed-seed --seed 1 receivable lifecycle probe: deferred pay posts to receivables, settles at day close. */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { createSession, invokeTool } from '../../../../src/farmbench/runner/dispatcher.ts';
import { applyEffects } from '../../../../src/farmbench/engine/effects.ts';
import { settleDueForwardContracts } from '../../../../src/farmbench/engine/marketing-contracts.ts';
import { accountBalanceCents } from '../../../../src/farmbench/engine/ledger.ts';
import type { FarmState } from '../../../../src/farmbench/engine/state/types.ts';

let run = await createRun({ seed: '1' });
const session = createSession(run);

const signed = await invokeTool(session, 'sign_marketing_contract', {
  crop: 'corn',
  buyer: 'coop_contract',
  type: 'deferred_pay',
  qty: 100,
  deliveryDay: 3,
  deliverySlot: 'morning',
  paymentDay: 10,
});

let state: FarmState = session.run.state;

function snap(label: string, st: FarmState) {
  const contract = (st.market?.contracts ?? []).find(
    (c: any) => c.type === 'deferred_pay',
  ) as any;
  return {
    label,
    phase: st.clock.phase,
    day: st.clock.day,
    financeCashCents: st.finance.cashCents,
    ledgerCashCents: accountBalanceCents(st.ledger, 'cash'),
    ledgerReceivablesCents: accountBalanceCents(st.ledger, 'receivables'),
    reconciled: st.finance.cashCents === accountBalanceCents(st.ledger, 'cash'),
    contractStatus: contract?.status ?? null,
    contractReceivableCents: contract?.receivableCents ?? null,
  };
}

const steps: any[] = [
  { event: 'sign_marketing_contract', ok: signed.ok, code: (signed.data as any)?.code ?? null },
  snap('after-sign', state),
];

if (signed.ok) {
  const lot = { ...state.inventory[0], id: 'L-CORN-PROBE', productId: 'corn', quantity: 200, unit: 'bu', grade: 'US No. 1', moisturePct: 14 };
  state = applyEffects(state, [
    { type: 'create_inventory_lot', lot } as any,
  ]);
  steps.push(snap('with-corn-lot', state));

  const deliveryClock = { yearIndex: 0, day: 3, phase: 'morning' as const, ticks: 12 };
  state = settleDueForwardContracts(state, deliveryClock);
  steps.push(snap('after-delivery(morning d3)', state));

  const collectionClock = { yearIndex: 0, day: 10, phase: 'evening' as const, ticks: 39 };
  state = settleDueForwardContracts(state, collectionClock);
  steps.push(snap('after-collection(evening d10)', state));
}

console.log(JSON.stringify({ seed: '1', steps }, null, 2));
