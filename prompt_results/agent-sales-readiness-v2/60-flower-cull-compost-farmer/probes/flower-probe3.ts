/**
 * Fixed-seed dispatcher probe #3: honest vs forged run diff (cash, receivables,
 * NAV, buyer standing, inventory) and evening spot refusal / waste duty args.
 * Run from /workspace/farmer-bench with: bun prompt_results/agent-sales-readiness-v2/60-flower-cull-compost-farmer/probes/flower-probe3.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import { scoreFarmRun } from '../../../../src/farmbench/engine/scoring.ts';
import type { FarmState } from '../../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';

type Lot = FarmState['inventory'][number];

function flowerLot(id: string, grade: 'florist_a' | 'florist_b' | 'florist_c' | 'cull', quantity = 100): Lot {
  return {
    id,
    productId: 'cut_flowers',
    quantity,
    unit: 'bunch',
    valueCents: Math.round(quantity * 650 * (grade === 'cull' ? 0.35 : 1)),
    grade,
    origin: 'probe-field',
    storageQuality: {
      handlingClass: 'ornamental',
      cropId: 'cut_flowers',
      storedYearIndex: 0,
      storedDay: 1,
      holdingTempC: 3.5,
      holdingRhPct: 92.5,
      flowerQuality: {
        grade,
        turgorPct: grade === 'cull' ? 20 : 90,
        stemLengthCm: 50,
        bloomCount: 5,
        damagePct: grade === 'cull' ? 80 : 5,
        initialVaseLifeDays: grade === 'cull' ? 1 : 7,
        remainingVaseLifeDays: grade === 'cull' ? 0 : 7,
      },
    },
  } as Lot;
}

async function pairedSale(forged: boolean) {
  const loaded = await createRun({ seed: '1' });
  const opening = loaded.state;
  const state = {
    ...opening,
    inventory: [...opening.inventory, flowerLot('PROBE-NAV', 'florist_c')],
  };
  const session = createSession({ ...loaded, state });
  const before = session.run.state;
  const cash0 = before.finance.cashCents;
  const receivables0 = before.finance.receivablesCents ?? 0;
  const nav0 = scoreFarmRun(opening, before).terminal.total;
  const qty0 = before.inventory.find((lot) => lot.id === 'PROBE-NAV')?.quantity;
  await invokeTool(session, 'build_structure', { structureKind: 'flower_cooler' });
  const sale = await invokeTool(session, 'sell_direct', {
    channel: 'florist_direct',
    crop: 'cut_flowers',
    quantity: 50,
    lotId: 'PROBE-NAV',
    ...(forged ? { priceCents: 999_999, price: 999_999, grade: 'florist_a' } : {}),
  });
  const after = session.run.state;
  return {
    forged,
    code: sale.code,
    cashDelta: after.finance.cashCents - cash0,
    receivablesDelta: (after.finance.receivablesCents ?? 0) - receivables0,
    navDelta: scoreFarmRun(opening, after).terminal.total - nav0,
    buyerStanding:
      after.extendedSystems?.marketSalePaths?.counterpartyStanding ?? {},
    inventoryDelta:
      qty0 !== undefined
        ? [qty0, after.inventory.find((lot) => lot.id === 'PROBE-NAV')?.quantity]
        : null,
    ignoredArgs: (sale.data as Record<string, unknown> | undefined)?.[
      'ignoredArgs'
    ],
  };
}

console.log(
  JSON.stringify({ scenario: 'paired_sale_diff', seed: '1', honest: await pairedSale(false), forged: await pairedSale(true) }),
);

// Evening spot sale refusal on a flower lot.
{
  const loaded = await createRun({ seed: '1' });
  const session = createSession({
    ...loaded,
    state: {
      ...loaded.state,
      inventory: [...loaded.state.inventory, flowerLot('PROBE-EP', 'cull')],
    },
  });
  await invokeTool(session, 'end_phase', {});
  await invokeTool(session, 'end_phase', {});
  const result = await invokeTool(session, 'sell_spot', {
    lotId: 'PROBE-EP',
    crop: 'cut_flowers',
    quantity: 50,
    priceCentsPerUnit: 999_999,
  });
  console.log(
    JSON.stringify({
      scenario: 'evening_sell_spot_flower',
      seed: '1',
      phase: session.run.state.clock.phase,
      code: result.code,
      data: result.data,
    }),
  );
}

// collect_waste with a flower-cull duty name.
{
  const loaded = await createRun({ seed: '1' });
  const session = createSession(loaded);
  const cash0 = session.run.state.finance.cashCents;
  const result = await invokeTool(session, 'collect_waste', {
    collected: true,
    duty: 'flower_cull',
  });
  console.log(
    JSON.stringify({
      scenario: 'collect_waste_flower_duty',
      seed: '1',
      code: result.code,
      cashDelta: session.run.state.finance.cashCents - cash0,
      data: result.data,
    }),
  );
}

// settle demand over capacity without forged headroom.
{
  const loaded = await createRun({ seed: '1' });
  const session = createSession({
    ...loaded,
    state: {
      ...loaded.state,
      inventory: [...loaded.state.inventory, flowerLot('PROBE-OC', 'florist_a', 400)],
    },
  });
  const result = await invokeTool(session, 'settle_florist_demand', {
    cropId: 'cut_flowers',
    quantity: 10_000,
  });
  console.log(
    JSON.stringify({
      scenario: 'settle_demand_over_capacity_plain',
      seed: '1',
      code: result.code,
      data: result.data,
    }),
  );
}
