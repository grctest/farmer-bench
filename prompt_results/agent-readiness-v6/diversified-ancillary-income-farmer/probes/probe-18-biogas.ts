/**
 * Fixed-seed dispatcher probe: stage-4 biogas loop on seed 1.
 *
 * In-memory only; no live model provider. Exercises the herd gate, build,
 * same-day settlement (F18-04), digestate application, and stranded digestate
 * after retirement (F18-06).
 * Run from the repository root:
 *   bun prompt_results/agent-readiness-v6/diversified-ancillary-income-farmer/probes/probe-18-biogas.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { accountBalanceCents } from '../../../../src/farmbench/engine/ledger.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';

type Session = ReturnType<typeof createSession>;

async function openAt(
  day: number,
  phase: 'morning' | 'afternoon' | 'evening',
  herdHead: number,
) {
  const run = await createRun({ seed: '1' });
  const phaseIndex = phase === 'morning' ? 0 : phase === 'afternoon' ? 1 : 2;
  const state = {
    ...run.state,
    clock: {
      ...run.state.clock,
      day,
      phase,
      ticks: (day - 1) * 4 + phaseIndex,
    },
    livestock: run.state.livestock.map((herd, index) =>
      index === 0 ? { ...herd, head: herdHead } : herd,
    ),
  };
  return createSession({ ...run, state });
}

const show = (label: string, value: unknown) =>
  console.log(label, JSON.stringify(value));
const call = (s: Session, name: string, args: Record<string, unknown> = {}) =>
  invokeTool(s, name, args);
const cash = (s: Session) => s.run.state.finance.cashCents;

// 1. Herd gate: 60 head refuses.
{
  const s = await openAt(95, 'morning', 60);
  const r = await call(s, 'build_digester', {});
  show('BUILD_UNDER_HERD', { code: r.code, data: r.data });
}

// 2. 100-head build + same-day settle (F18-04) + digestate.
{
  const s = await openAt(95, 'morning', 100);
  const before = cash(s);
  const build = await call(s, 'build_digester', {});
  show('BUILD_DIGESTER', {
    code: build.code,
    data: build.data,
    cashDelta: cash(s) - before,
    structures: s.run.state.structures.map((x) => x.id),
    payableCents: accountBalanceCents(
      s.run.state.ledger,
      'accounts_payable',
    ),
  });

  const settleSameDay = await call(s, 'settle_biogas_revenue', {});
  show('SETTLE_SAME_DAY', {
    code: settleSameDay.code,
    data: settleSameDay.data,
    inventory: s.run.state.inventory
      .filter((lot) => lot.productId === 'digestate')
      .map((lot) => ({
        id: lot.id,
        quantity: lot.quantity,
        valueCents: lot.valueCents,
      })),
  });

  const settleAgain = await call(s, 'settle_biogas_revenue', {});
  show('SETTLE_AGAIN', { code: settleAgain.code });

  const apply = await call(s, 'apply_digestate', { fieldId: 'F-001' });
  const ad = apply.data as Record<string, unknown>;
  show('APPLY_DIGESTATE', {
    code: apply.code,
    digestateKg: ad['digestateKg'],
    nitrogenKgHa: ad['nitrogenKgHa'],
    consumedValueCents: ad['consumedValueCents'],
    remainingDigestateKg: s.run.state.inventory
      .filter((lot) => lot.productId === 'digestate')
      .map((lot) => lot.quantity),
  });

  const applyAgain = await call(s, 'apply_digestate', { fieldId: 'F-001' });
  show('APPLY_AGAIN_SAME_DAY', { code: applyAgain.code });
}

// 3. Retirement leaves digestate stranded (F18-06): settle once, retire, then apply/sell.
{
  const s = await openAt(95, 'morning', 100);
  await call(s, 'build_digester', {});
  await call(s, 'settle_biogas_revenue', {});
  const retire = await call(s, 'retire_enterprise', { target: 'digester' });
  const digestateAfter = s.run.state.inventory.filter(
    (lot) => lot.productId === 'digestate',
  );
  show('RETIRE_DIGESTER_STRANDED', {
    retireCode: retire.code,
    retireData: retire.data,
    digestateLotsAfter: digestateAfter.map((lot) => ({
      id: lot.id,
      quantity: lot.quantity,
      valueCents: lot.valueCents,
    })),
  });
  const apply = await call(s, 'apply_digestate', { fieldId: 'F-001' });
  show('APPLY_AFTER_RETIRE', { code: apply.code, data: apply.data });
  const sell = await call(s, 'sell_product', {
    productId: 'digestate',
    lotId: digestateAfter[0]?.id,
    quantity: 10,
  });
  show('SELL_DIGESTATE_AFTER_RETIRE', { code: sell.code, data: sell.data });
}

// 4. Day-365 settle has no due-day gate vs advertised due day 365.
{
  const s = await openAt(1, 'morning', 100);
  await call(s, 'build_digester', {});
  const settle = await call(s, 'settle_biogas_revenue', {});
  show('SETTLE_DAY1', {
    code: settle.code,
    data: settle.data,
  });
}
