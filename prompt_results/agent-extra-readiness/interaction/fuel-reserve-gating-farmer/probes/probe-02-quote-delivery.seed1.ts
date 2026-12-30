/**
 * Fixed-seed (seed=1) probe: yard fuel quote, bulk tiers, delivery posting and
 * next-morning arrival through the public dispatcher.
 *
 * Verifies that refuel prices from dieselQuoteCentsPerL + delivery fee + bulk
 * tier, that the quote equals the ledger debit, and that the prepaid delivery
 * lands as a diesel lot on the next morning.
 *
 * Run: bun prompt_results/agent-extra-readiness/interaction/fuel-reserve-gating-farmer/probes/probe-02-quote-delivery.seed1.ts
 */
import { createRun } from '../../../../../src/farmbench/engine/facade.ts';
import { loadCatalogBundle } from '../../../../../src/farmbench/catalog/loader.ts';
import { createSession, invokeTool } from '../../../../../src/farmbench/runner/dispatcher.ts';

const seed = '1';
const catalog = await loadCatalogBundle();
const base = await createRun({ seed, catalog });

function dieselStock(state: typeof base.state) {
  return state.inventory
    .filter((lot) => lot.productId === 'diesel')
    .map((lot) => ({
      id: lot.id,
      quantity: lot.quantity,
      valueCents: lot.valueCents,
      fuelGrade: lot.fuelGrade,
    }));
}

function ledgerTail(state: typeof base.state, n = 3) {
  return (state.ledger.postings ?? []).slice(-n).map((p) => ({
    id: p.id,
    memo: p.memo,
    entries: p.entries,
  }));
}

function cash(state: typeof base.state) {
  return state.finance.cashCents;
}

// ---- 1. Quote ladder (independent sessions so yard headroom does not collide)
const quotes: Record<string, unknown> = {};
for (const litres of [100, 500, 1000] as const) {
  const session = createSession({ ...base, state: structuredClone(base.state) });
  const res = await invokeTool(session, 'refuel', { litres });
  quotes[String(litres)] = {
    code: res.code,
    costCents: (res.data as Record<string, unknown>)?.['costCents'],
    discountRate: (res.data as Record<string, unknown>)?.['discountRate'],
    discountCents: (res.data as Record<string, unknown>)?.['discountCents'],
    delivery: (res.data as Record<string, unknown>)?.['delivery'],
    cashDelta: cash(session.run.state) - cash(base.state),
    ledgerTail: ledgerTail(session.run.state, 1),
    dieselStock: dieselStock(session.run.state),
  };
}

// ---- 2. Delivery lands next morning
const session = createSession({ ...base, state: structuredClone(base.state) });
const order = await invokeTool(session, 'refuel', { litres: 100 });
const beforeDelivery = {
  code: order.code,
  scheduled: session.run.state.scheduled,
  stock: dieselStock(session.run.state),
};
const phases: string[] = [];
for (let i = 0; i < 4; i += 1) {
  const phase = session.run.state.clock.phase;
  const day = session.run.state.clock.day;
  await invokeTool(session, 'end_phase', {});
  phases.push(`${day}:${phase}->${session.run.state.clock.day}:${session.run.state.clock.phase}`);
}
const afterDelivery = {
  stock: dieselStock(session.run.state),
  scheduled: session.run.state.scheduled,
  notices: (session.run.state.notices ?? [])
    .filter((n) => /FUEL/.test(String(n.code ?? '')))
    .map((n) => ({ code: n.code, message: n.message, day: n.day })),
  deliveryLedger: (session.run.state.ledger.postings ?? [])
    .filter((p) => /Receive fuel delivery/.test(p.memo ?? ''))
    .map((p) => ({ id: p.id, memo: p.memo, entries: p.entries })),
};

// ---- 3. Machine refuel with a yard shortfall schedules a delivery
const shortBase = structuredClone(base.state);
shortBase.inventory = shortBase.inventory.filter((lot) => lot.productId !== 'diesel');
shortBase.machinery = {
  machines: shortBase.machinery.machines.map((m) =>
    m.machineId === 'row_crop_tractor_150' ? { ...m, fuelTankL: 0 } : m,
  ),
};
const shortSession = createSession({ ...base, state: shortBase });
const machineRefuel = await invokeTool(shortSession, 'refuel', {
  machineId: 'row_crop_tractor_150',
  litres: 100,
  source: 'yard',
});
const machineState = shortSession.run.state.machinery.machines.find(
  (m) => m.machineId === 'row_crop_tractor_150',
);
const delivery = (machineRefuel.data as Record<string, unknown>)?.['delivery'];

// ---- 4. Elevator pump path prices at quote + 20c/L and debits fuel_expense/cash
const pumpBase = structuredClone(base.state);
pumpBase.machinery = {
  machines: pumpBase.machinery.machines.map((m) =>
    m.machineId === 'row_crop_tractor_150' ? { ...m, fuelTankL: 0 } : m,
  ),
};
const pumpSession = createSession({ ...base, state: pumpBase });
const pumpRefuel = await invokeTool(pumpSession, 'refuel', {
  machineId: 'row_crop_tractor_150',
  litres: 100,
  source: 'pump',
});

console.log(
  JSON.stringify(
    {
      seed,
      quotes,
      delivery: { beforeDelivery, phases, afterDelivery },
      machineRefuelShortfall: {
        code: machineRefuel.code,
        data: machineRefuel.data,
        tankAfter: machineState?.fuelTankL,
        delivery,
        scheduled: shortSession.run.state.scheduled,
        ledgerTail: ledgerTail(shortSession.run.state, 2),
      },
      pumpRefuel: {
        code: pumpRefuel.code,
        data: pumpRefuel.data,
        ledgerTail: ledgerTail(pumpSession.run.state, 1),
      },
    },
    null,
    2,
  ),
);
