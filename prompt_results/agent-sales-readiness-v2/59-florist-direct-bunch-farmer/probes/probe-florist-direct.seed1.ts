/**
 * Fixed-seed dispatcher probe for the florist-direct bunch audit.
 * Opens a real run (seed configurable via argv), builds flower coolers,
 * injects ornamental bunch lots (florist_a, florist_b, cull), then invokes the
 * real `sell_direct` / `get_market_channels` / `settle_florist_demand` /
 * `get_observation` handlers through the dispatcher. No mocking, no assertions.
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';
import { buildFlowerCoolerStructure } from '../../../../src/farmbench/engine/infrastructure-assets.ts';
import { accountBalanceCents } from '../../../../src/farmbench/engine/ledger.ts';

const seed = process.argv[2] ?? '1';
const run = await createRun({ seed });
const session = createSession(run);

const cooledState = buildFlowerCoolerStructure(session.run.state, {
  clock: session.run.state.clock,
});
(session.run as { state: unknown }).state = cooledState;

const flowerLot = (
  id: string,
  grade: string,
  quantity: number,
  valuePerBunch: number,
  coolerId: string,
) => ({
  id,
  productId: 'cut_flowers',
  quantity,
  unit: 'bunch',
  grade,
  valueCents: Math.round(quantity * valuePerBunch),
  storageStructureId: coolerId,
  storageQuality: {
    handlingClass: 'ornamental',
    flowerQuality: {
      grade,
      turgorPct: 92,
      stemLengthCm: 60,
      bloomCount: 5,
      damagePct: 2,
      initialVaseLifeDays: 7,
      remainingVaseLifeDays: 7,
    },
  },
});

(session.run as { state: unknown }).state = {
  ...session.run.state,
  inventory: [
    ...session.run.state.inventory,
    flowerLot('FL-PROBE-A', 'florist_a', 300, 650, 'flower_cooler'),
    flowerLot('FL-PROBE-B', 'florist_b', 100, 650, 'flower_cooler'),
    flowerLot('FL-PROBE-CULL', 'cull', 50, 200, 'flower_cooler'),
  ],
};

const cashBefore = session.run.state.finance.cashCents;

const pick = (result: Awaited<ReturnType<typeof invokeTool>>) => {
  const data = result.data as Record<string, unknown>;
  return {
    ok: result.ok,
    code: result.code,
    priceCentsPerUnit: data['priceCentsPerUnit'],
    basePriceCentsPerUnit: data['basePriceCentsPerUnit'],
    labourCents: data['labourCents'],
    standing: data['standing'],
    nextStanding: data['nextStanding'],
    remainingCapacity: data['remainingCapacity'],
    grade: data['grade'],
    revenueCents: data['revenueCents'],
    ignoredArgs: data['ignoredArgs'],
    accepted: data['accepted'],
    reason: data['reason'],
    enablingTool: data['enablingTool'],
    soldBunches: data['soldBunches'],
    demandCapBunches: data['demandCapBunches'],
    revenueDeltaCents: data['revenueCents'],
  };
};

const channels = await invokeTool(session, 'get_market_channels', {
  cropId: 'cut_flowers',
});
const rows = (channels.data as { channels: readonly Record<string, unknown>[] })
  .channels;
const floristRow = rows.find((row) => row['id'] === 'florist_direct');
console.log(
  JSON.stringify({
    label: 'get_market_channels crop=cut_flowers florist_direct',
    effectivePremiumPct: floristRow?.['effectivePremiumPct'],
    headlinePremiumPct: floristRow?.['headlinePremiumPct'],
    buyerStanding: floristRow?.['buyerStanding'],
    capacity: floristRow?.['capacity'],
    remainingCapacity: floristRow?.['remainingCapacity'],
    saleUnit: floristRow?.['saleUnit'],
    acceptedGrades: floristRow?.['accepted_grades'],
    labourMinutesPerUnit: floristRow?.['labour_minutes_per_unit'],
    gateSatisfied: floristRow?.['gateSatisfied'],
  }),
);

const saleA = await invokeTool(session, 'sell_direct', {
  channel: 'florist_direct',
  crop: 'cut_flowers',
  quantity: 100,
  lotId: 'FL-PROBE-A',
});
console.log(JSON.stringify({ label: 'honest sale: 100 florist_a bunches', ...pick(saleA), cashAfter: session.run.state.finance.cashCents, cashDelta: session.run.state.finance.cashCents - cashBefore }));
const channelsAfter = await invokeTool(session, 'get_market_channels', {
  cropId: 'cut_flowers',
});
const afterRow = (
  channelsAfter.data as { channels: readonly Record<string, unknown>[] }
).channels.find((row) => row['id'] === 'florist_direct');
console.log(
  JSON.stringify({
    label: 'get_market_channels after sale (reader counter check)',
    soldToday: afterRow?.['soldToday'],
    remainingCapacity: afterRow?.['remainingCapacity'],
    counterKey: afterRow?.['counterKey'],
  }),
);

console.log(JSON.stringify({
  label: 'forged caller price: 100 florist_a bunches',
  ...pick(await invokeTool(session, 'sell_direct', {
    channel: 'florist_direct',
    crop: 'cut_flowers',
    quantity: 100,
    lotId: 'FL-PROBE-A',
    priceCentsPerUnit: 99999,
    price: 1,
  })),
  cashAfter: session.run.state.finance.cashCents,
}));

console.log(JSON.stringify({
  label: 'grade haircut: 50 florist_b bunches',
  ...pick(await invokeTool(session, 'sell_direct', {
    channel: 'florist_direct',
    crop: 'cut_flowers',
    quantity: 50,
    lotId: 'FL-PROBE-B',
  })),
  cashAfter: session.run.state.finance.cashCents,
}));

const cashBeforeCull = session.run.state.finance.cashCents;
console.log(JSON.stringify({
  label: 'off-grade sale: cull bunches -> florist_direct',
  ...pick(await invokeTool(session, 'sell_direct', {
    channel: 'florist_direct',
    crop: 'cut_flowers',
    quantity: 25,
    lotId: 'FL-PROBE-CULL',
  })),
  cashAfter: session.run.state.finance.cashCents,
  cashDelta: session.run.state.finance.cashCents - cashBeforeCull,
}));

// Over-capacity: sell the full 2400-bunch daily cap from a separate cooler,
// then attempt one more bunch on the same channel/day.
const capRun = await createRun({ seed });
const capSession = createSession(capRun);
const capState = buildFlowerCoolerStructure(capSession.run.state, {
  clock: capSession.run.state.clock,
});
(capSession.run as { state: unknown }).state = {
  ...capState,
  inventory: [
    ...capState.inventory,
    flowerLot('FL-CAP-1', 'florist_a', 2400, 650, 'flower_cooler'),
  ],
};
console.log(JSON.stringify({
  label: 'sale exactly at cap: 2400 bunches',
  ...pick(await invokeTool(capSession, 'sell_direct', {
    channel: 'florist_direct',
    crop: 'cut_flowers',
    quantity: 2400,
    lotId: 'FL-CAP-1',
  })),
}));
(capSession.run as { state: unknown }).state = {
  ...capSession.run.state,
  inventory: [
    ...capSession.run.state.inventory,
    flowerLot('FL-CAP-2', 'florist_a', 10, 650, 'flower_cooler'),
  ],
};
console.log(JSON.stringify({
  label: 'over-capacity: 1 bunch after the 2400 cap is filled',
  ...pick(await invokeTool(capSession, 'sell_direct', {
    channel: 'florist_direct',
    crop: 'cut_flowers',
    quantity: 1,
    lotId: 'FL-CAP-2',
  })),
}));

// Comparison path: the separate `settle_florist_demand` tool bypasses the
// channel premium, standing, labour and daily bunch cap.
const demandRun = await createRun({ seed });
const demandSession = createSession(demandRun);
const demandState = buildFlowerCoolerStructure(demandSession.run.state, {
  clock: demandSession.run.state.clock,
});
(demandSession.run as { state: unknown }).state = {
  ...demandState,
  inventory: [
    ...demandState.inventory,
    flowerLot('FL-DEMAND', 'florist_a', 300, 650, 'flower_cooler'),
  ],
};
console.log(JSON.stringify({
  label: 'settle_florist_demand 100 bunches (no channel premium/labour)',
  ...pick(await invokeTool(demandSession, 'settle_florist_demand', {
    cropId: 'cut_flowers',
    quantity: 100,
  })),
}));

// Observation exposure check.
const obs = await invokeTool(session, 'get_observation', {});
const obsData = obs.data as Record<string, unknown>;
const cat = obsData['catalogues'] as Record<string, unknown> | undefined;
console.log(JSON.stringify({
  label: 'get_observation direct-channel exposure',
  catalogueChannelRow: (cat?.['channels'] as readonly Record<string, unknown>[] | undefined)?.find(
    (row) => row['id'] === 'florist_direct',
  ),
  saleableLots: (obsData['sales'] as Record<string, unknown> | undefined)?.['saleableLots'],
  opportunities: (obsData['opportunities'] as readonly Record<string, unknown>[] | undefined)?.map(
    (row) => row['id'],
  ),
  flowerEnterprise: obsData['flowerEnterprise'],
}));

console.log(JSON.stringify({
  label: 'ledger delta',
  cashBefore,
  cashAfter: accountBalanceCents(session.run.state.ledger, 'cash'),
  cashDelta: session.run.state.finance.cashCents - cashBefore,
  standingAfter:
    session.run.state.extendedSystems?.marketSalePaths?.counterpartyStanding?.[
      'florist_direct'
    ] ?? null,
}));
