/**
 * Fixed-seed dispatcher probe #2 for the flower-cull / compost audit.
 * Run from /workspace/farmer-bench with:
 *   bun prompt_results/agent-sales-readiness-v2/60-flower-cull-compost-farmer/probes/flower-probe2.ts
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import type { FarmState } from '../../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../../src/farmbench/runner/dispatcher.ts';

type Lot = FarmState['inventory'][number];

function flowerLot(
  id: string,
  grade: 'florist_a' | 'florist_b' | 'florist_c' | 'cull',
  quantity = 100,
): Lot {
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

function withLots(state: FarmState, lots: Lot[]): FarmState {
  return { ...state, inventory: [...state.inventory, ...lots] };
}

async function sessionFor(setup: (state: FarmState) => FarmState) {
  const loaded = await createRun({ seed: '1' });
  return createSession({ ...loaded, state: setup(loaded.state) });
}

async function call(
  session: Awaited<ReturnType<typeof sessionFor>>,
  tool: string,
  args: Record<string, unknown>,
) {
  const before = session.run.state;
  const cashBefore = before.finance.cashCents;
  const result = await invokeTool(session, tool, args);
  const after = session.run.state;
  return {
    tool,
    code: result.code,
    cashDelta: after.finance.cashCents - cashBefore,
    data: result.data,
  };
}

// 1. hold_flowers on a cooler-backed lot, no forged keys.
{
  const session = await sessionFor((state) =>
    withLots(state, [flowerLot('PROBE-H3', 'florist_a')]),
  );
  await call(session, 'build_structure', { structureKind: 'flower_cooler' });
  const held = await call(session, 'manage_storage', {
    action: 'hold_flowers',
    lotId: 'PROBE-H3',
  });
  console.log(
    JSON.stringify({
      scenario: 'hold_flowers_with_cooler',
      seed: '1',
      code: held.code,
      lot: session.run.state.inventory.find((lot) => lot.id === 'PROBE-H3'),
    }),
  );
}

// 2. sell_spot on an ornamental bunch lot.
{
  const session = await sessionFor((state) =>
    withLots(state, [flowerLot('PROBE-SP', 'cull')]),
  );
  const sold = await call(session, 'sell_spot', {
    lotId: 'PROBE-SP',
    crop: 'cut_flowers',
    quantity: 50,
    priceCentsPerUnit: 999_999,
  });
  console.log(
    JSON.stringify({
      scenario: 'sell_spot_flower',
      seed: '1',
      code: sold.code,
      cashDelta: sold.cashDelta,
      data: sold.data,
    }),
  );
}

// 3. settle_florist_demand: forged price, then over-capacity.
{
  const session = await sessionFor((state) =>
    withLots(state, [flowerLot('PROBE-SF', 'florist_a', 400)]),
  );
  const honest = await call(session, 'settle_florist_demand', {
    cropId: 'cut_flowers',
    quantity: 100,
  });
  console.log(
    JSON.stringify({
      scenario: 'settle_demand_honest',
      seed: '1',
      code: honest.code,
      cashDelta: honest.cashDelta,
      data: honest.data,
    }),
  );
  const over = await call(session, 'settle_florist_demand', {
    cropId: 'cut_flowers',
    quantity: 10_000,
    priceCents: 9_999_999,
    headroomBunches: 10_000,
  });
  console.log(
    JSON.stringify({
      scenario: 'settle_demand_over_capacity',
      seed: '1',
      code: over.code,
      cashDelta: over.cashDelta,
      data: over.data,
    }),
  );
}

// 4. One Night with and without a cull flower lot: cash and notices diff.
async function dayRun(extra: boolean) {
  const session = await sessionFor((state) =>
    extra ? withLots(state, [flowerLot('PROBE-W', 'cull')]) : state,
  );
  const cash0 = session.run.state.finance.cashCents;
  for (let index = 0; index < 3; index += 1) {
    await invokeTool(session, 'end_phase', {});
  }
  await invokeTool(session, 'end_day', {});
  return {
    cashDelta: session.run.state.finance.cashCents - cash0,
    codes: session.run.state.notices
      .filter((notice) => notice.day === 1)
      .map((notice) => notice.code)
      .sort(),
    waste: session.run.state.extendedSystems?.waste,
    cullLot: session.run.state.inventory.find((lot) => lot.id === 'PROBE-W'),
  };
}
{
  const without = await dayRun(false);
  const withLot = await dayRun(true);
  console.log(
    JSON.stringify({
      scenario: 'night_flower_duty_diff',
      seed: '1',
      withoutCull: { cashDelta: without.cashDelta, codes: without.codes },
      withCull: { cashDelta: withLot.cashDelta, codes: withLot.codes },
      cashDeltaEqual: without.cashDelta === withLot.cashDelta,
      cullLotSurvives: withLot.cullLot !== undefined,
    }),
  );
}

// 5. Compost windrow built from stored manure, then status.
{
  const session = await sessionFor((state) => state);
  await call(session, 'manage_manure', {
    action: 'register',
    facilityId: 'PROBE-FAC2',
    kind: 'stockpile',
    capacityKg: 2000,
  });
  for (let index = 0; index < 3; index += 1) {
    await invokeTool(session, 'end_phase', {});
  }
  await invokeTool(session, 'end_day', {});
  const pile = await call(session, 'manage_manure', {
    action: 'pile',
    facilityId: 'PROBE-FAC2',
    feedstockKg: 1,
  });
  const status = await call(session, 'manage_manure', { action: 'status' });
  console.log(
    JSON.stringify({
      scenario: 'compost_windrow_from_manure',
      seed: '1',
      pileCode: pile.code,
      windrows: (status.data as Record<string, unknown>)['windrows'],
    }),
  );
}

// 6. Channel readout for flower channels.
{
  const session = await sessionFor((state) => state);
  const channels = await call(session, 'get_market_channels', {});
  const data = channels.data as Record<string, unknown>;
  const rows = Array.isArray(data['channels']) ? data['channels'] : [];
  console.log(
    JSON.stringify({
      scenario: 'market_channels_readout',
      seed: '1',
      code: channels.code,
      flowerChannels: rows.filter((row) =>
        /flower|florist/.test(JSON.stringify(row)),
      ),
    }),
  );
}
