/**
 * Fixed-seed dispatcher probe for the flower-cull / compost audit.
 * Run from /workspace/farmer-bench with:
 *   bun prompt_results/agent-sales-readiness-v2/60-flower-cull-compost-farmer/probes/flower-probe.ts
 * Uses the public tool dispatcher (invokeTool) on seed '1'; no test runner.
 */
import { createRun } from '../../../../src/farmbench/engine/facade.ts';
import {
  gradeMultiplier,
  qualityAdjustedPriceCents,
  settledLotPriceCents,
} from '../../../../src/farmbench/engine/market-sale-paths.ts';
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

function lotQty(state: FarmState, id: string): number | null {
  const lot = state.inventory.find((entry) => entry.id === id);
  return lot === undefined ? null : lot.quantity;
}

function pick(
  data: unknown,
  keys: readonly string[],
): Record<string, unknown> | undefined {
  if (data === null || typeof data !== 'object') return undefined;
  const source = data as Record<string, unknown>;
  const out: Record<string, unknown> = {};
  for (const key of keys) {
    if (source[key] !== undefined) out[key] = source[key];
  }
  return out;
}

async function scenario(
  name: string,
  setup: (state: FarmState) => FarmState,
  steps: readonly (readonly [
    string,
    Record<string, unknown> | ((state: FarmState) => Record<string, unknown>),
    readonly string[]?,
  ])[],
): Promise<void> {
  const loaded = await createRun({ seed: '1' });
  const run = { ...loaded, state: setup(loaded.state) };
  const session = createSession(run);
  const rows: unknown[] = [];
  for (const [tool, args, keys] of steps) {
    const before = session.run.state;
    const cashBefore = before.finance.cashCents;
    const qtyIds = before.inventory.map((lot) => lot.id);
    const standingBefore = JSON.stringify(
      before.extendedSystems?.foodBank?.donationStandingPoints ?? {},
    );
    const result = await invokeTool(
      session,
      tool,
      typeof args === 'function' ? args(session.run.state) : args,
    );
    const after = session.run.state;
    const standingAfter = JSON.stringify(
      after.extendedSystems?.foodBank?.donationStandingPoints ?? {},
    );
    rows.push({
      tool,
      code: result.code,
      cashDelta: after.finance.cashCents - cashBefore,
      inventory: qtyIds
        .filter((id) => /PROBE/.test(id))
        .map((id) => [id, lotQty(before, id), lotQty(after, id)]),
      ...(standingBefore === standingAfter
        ? {}
        : { donationStanding: [standingBefore, standingAfter] }),
      data:
        result.code === 'OK' && keys !== undefined
          ? pick(result.data, keys)
          : result.code === 'OK'
            ? undefined
            : result.data,
    });
  }
  console.log(JSON.stringify({ scenario: name, seed: '1', rows }));
}

const SELL_KEYS = [
  'channel',
  'crop',
  'quantity',
  'revenueCents',
  'channelPremiumPct',
  'saleUnit',
  'ignoredArgs',
  'payableCents',
  'settlementCents',
  'disposal',
];
const DONATE_KEYS = [
  'neighbourId',
  'productId',
  'quantity',
  'transferId',
  'standingGain',
  'disposal',
  'outlet',
  'lotId',
  'costCents',
];
const DEMAND_KEYS = [
  'cropId',
  'requestedBunches',
  'soldBunches',
  'culledBunches',
  'revenueCents',
  'demandCapBunches',
  'settledBunches',
  'headroomBunches',
  'ignoredArgs',
  'enablingTool',
];

await scenario(
  'sell_honest_florist_a',
  (state) => withLots(state, [flowerLot('PROBE-A', 'florist_a')]),
  [
    ['build_structure', { structureKind: 'flower_cooler' }, ['structureId']],
    [
      'sell_direct',
      {
        channel: 'florist_direct',
        crop: 'cut_flowers',
        quantity: 50,
        lotId: 'PROBE-A',
      },
      SELL_KEYS,
    ],
  ],
);

for (const forged of [false, true]) {
  await scenario(
    `sell_florist_c_${forged ? 'forged' : 'honest'}`,
    (state) => withLots(state, [flowerLot('PROBE-C', 'florist_c')]),
    [
      ['build_structure', { structureKind: 'flower_cooler' }, ['structureId']],
      [
        'sell_direct',
        {
          channel: 'florist_direct',
          crop: 'cut_flowers',
          quantity: 50,
          lotId: 'PROBE-C',
          ...(forged
            ? { priceCents: 999_999, price: 999_999, grade: 'florist_a' }
            : {}),
        },
        SELL_KEYS,
      ],
    ],
  );
}

await scenario(
  'cull_into_cull_channel',
  (state) => withLots(state, [flowerLot('PROBE-U', 'cull')]),
  [
    ['build_structure', { structureKind: 'flower_cooler' }, ['structureId']],
    [
      'sell_direct',
      {
        channel: 'flower_cull',
        crop: 'cut_flowers',
        quantity: 50,
        lotId: 'PROBE-U',
      },
      SELL_KEYS,
    ],
  ],
);

await scenario(
  'cull_into_florist_channel',
  (state) => withLots(state, [flowerLot('PROBE-U2', 'cull')]),
  [
    ['build_structure', { structureKind: 'flower_cooler' }, ['structureId']],
    [
      'sell_direct',
      {
        channel: 'florist_direct',
        crop: 'cut_flowers',
        quantity: 50,
        lotId: 'PROBE-U2',
      },
      SELL_KEYS,
    ],
  ],
);

await scenario(
  'donate_cull',
  (state) => withLots(state, [flowerLot('PROBE-DU', 'cull')]),
  [
    [
      'donate',
      {
        neighbourId: 'neighbour-foodbank',
        product: 'cut_flowers',
        quantity: 50,
        lotId: 'PROBE-DU',
        actingAs: 'W-owner',
      },
      DONATE_KEYS,
    ],
  ],
);

await scenario(
  'donate_sound_florist_c',
  (state) => withLots(state, [flowerLot('PROBE-DC', 'florist_c')]),
  [
    [
      'donate',
      {
        neighbourId: 'neighbour-foodbank',
        product: 'cut_flowers',
        quantity: 50,
        lotId: 'PROBE-DC',
        actingAs: 'W-owner',
      },
      DONATE_KEYS,
    ],
  ],
);

await scenario(
  'settle_florist_demand_sound',
  (state) => withLots(state, [flowerLot('PROBE-SA', 'florist_a')]),
  [
    [
      'settle_florist_demand',
      { cropId: 'cut_flowers', quantity: 100 },
      DEMAND_KEYS,
    ],
  ],
);

await scenario(
  'settle_florist_demand_cull_only',
  (state) => withLots(state, [flowerLot('PROBE-SU', 'cull')]),
  [
    [
      'settle_florist_demand',
      { cropId: 'cut_flowers', quantity: 100, priceCents: 9_999_999 },
      DEMAND_KEYS,
    ],
  ],
);

await scenario(
  'hold_flowers_without_cooler',
  (state) => withLots(state, [flowerLot('PROBE-H', 'florist_a')]),
  [
    [
      'manage_storage',
      { action: 'hold_flowers', lotId: 'PROBE-H', priceCents: 123 },
      ['lotId', 'ignoredArgs', 'enablingTool', 'reason'],
    ],
  ],
);

await scenario(
  'hold_flowers_with_cooler',
  (state) => withLots(state, [flowerLot('PROBE-H2', 'florist_a')]),
  [
    ['build_structure', { structureKind: 'flower_cooler' }, ['structureId']],
    [
      'manage_storage',
      {
        action: 'hold_flowers',
        lotId: 'PROBE-H2',
        holdingTempC: -40,
        priceCents: 123,
      },
      ['lotId', 'ignoredArgs', 'enablingTool', 'reason'],
    ],
  ],
);

await scenario(
  'compost_from_manure_not_flowers',
  (state) => withLots(state, [flowerLot('PROBE-CU', 'cull')]),
  [
    [
      'manage_manure',
      {
        action: 'register',
        facilityId: 'PROBE-FAC',
        kind: 'stockpile',
        capacityKg: 2000,
      },
      ['facilityId'],
    ],
    ['end_phase', {}],
    ['end_phase', {}],
    ['end_phase', {}],
    ['end_day', {}],
    [
      'manage_manure',
      {
        action: 'pile',
        facilityId: 'PROBE-FAC',
        feedstockKg: 10,
        lotId: 'PROBE-CU',
        feedstockSpeciesId: 'cut_flowers',
      },
      ['id', 'ownerHoursCharged'],
    ],
    [
      'manage_manure',
      { action: 'status' },
      ['windrows', 'facilities', 'dailyGenerationKg', 'nightFillKg', 'alerts'],
    ],
  ],
);

const helperCases = [
  { label: 'florist_a@650', grade: 'florist_a', quote: 650, value: 65_000 },
  { label: 'florist_b@650', grade: 'florist_b', quote: 650, value: 65_000 },
  { label: 'florist_c@650', grade: 'florist_c', quote: 650, value: 65_000 },
  { label: 'cull@650', grade: 'cull', quote: 650, value: 65_000 },
  { label: 'cull@0+booked', grade: 'cull', quote: 0, value: 65_000 },
  { label: 'unknown_florist_d@650', grade: 'florist_d', quote: 650, value: 65_000 },
];
for (const entry of helperCases) {
  const settled = settledLotPriceCents({
    quantity: 100,
    grade: entry.grade,
    marketPriceCentsPerUnit: entry.quote,
    valueCents: entry.value,
  });
  console.log(
    JSON.stringify({
      helper: entry.label,
      priceCentsPerUnit: settled.priceCentsPerUnit,
      gradeAdjustedMarketPriceCents: settled.gradeAdjustedMarketPriceCents,
      grade: settled.grade,
      source: settled.source,
      refusal: settled.refusal?.code,
      gradeMultiplier: gradeMultiplier(entry.grade),
      qualityAdjusted: qualityAdjustedPriceCents(entry.quote, entry.grade),
    }),
  );
}
console.log(
  JSON.stringify({
    helper: 'gradeMultiplier(undefined)',
    value: gradeMultiplier(undefined),
  }),
);
