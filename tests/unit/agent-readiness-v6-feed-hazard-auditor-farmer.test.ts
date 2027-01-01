/** Feed-hazard auditor v6 remediation regressions (F4-F7). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { accountBalanceCents } from '../../src/farmbench/engine/ledger.ts';
import { createLivestockSystem } from '../../src/farmbench/engine/livestock.ts';
import {
  feedHazard,
  feedHazardTrigger,
} from '../../src/farmbench/engine/livestock-depth.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import {
  noticeEnablingTool,
  noticeSeverity,
} from '../../src/farmbench/engine/observe-alerts.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type {
  FarmState,
  HerdState,
} from '../../src/farmbench/engine/state/types.ts';
import { validateToolArgs } from '../../src/farmbench/runner/tool-validation.ts';
import { manageLivestock } from '../../src/farmbench/tools/livestock/registry-livestock.ts';
import { buyLivestock } from '../../src/farmbench/tools/livestock/registry-livestock-sales.ts';
import {
  exportToolSchemas,
  findTool,
} from '../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();
const context = { catalog, seed: 'feed-hazard-v6' };

function dataOf(result: { readonly data: unknown }): Record<string, unknown> {
  return typeof result.data === 'object' && result.data !== null
    ? (result.data as Record<string, unknown>)
    : {};
}

function withLot(
  state: FarmState,
  id: string,
  productId: string,
  options: {
    readonly quantity?: number;
    readonly valueCents?: number;
    readonly patch?: Record<string, unknown>;
  } = {},
): FarmState {
  const quantity = options.quantity ?? 1000;
  const valueCents = options.valueCents ?? quantity * 30;
  return {
    ...state,
    inventory: [
      ...state.inventory,
      {
        id,
        productId,
        quantity,
        unit: 'kg',
        valueCents,
        ...(options.patch ?? {}),
      } as FarmState['inventory'][number],
    ],
  };
}

function withHerd(
  state: FarmState,
  speciesId: string,
  head: number,
): { state: FarmState; herdId: string } {
  const bought = buyLivestock(state, { speciesId, head }, context);
  if (bought.code !== 'OK') throw new Error(`buy failed: ${bought.code}`);
  const herd = bought.state.livestock.find(
    (candidate) => candidate.speciesId === speciesId,
  );
  if (herd === undefined) throw new Error('missing bought herd');
  return { state: bought.state, herdId: herd.id };
}

function nightTick(state: FarmState): FarmState {
  const system = createLivestockSystem(catalog.animals);
  return system.run(state, {
    completedClock: { ...state.clock, phase: 'night' as const },
    seed: 'feed-hazard-v6',
  }) as FarmState;
}

function activeLotState(
  state: FarmState,
  lot: Record<string, unknown>,
  herdTemplate: Partial<HerdState>,
): FarmState {
  return {
    ...state,
    inventory: [...state.inventory, lot as FarmState['inventory'][number]],
    livestock: [
      ...state.livestock,
      {
        id: 'H-HAZARD',
        speciesId: 'beef_cow_calf',
        head: 10,
        valueCents: 300_000,
        feedReserveKg: 1000,
        feedReserveValueCents: 30_000,
        waterReserveL: 1000,
        healthPct: 100,
        productUnits: 0,
        manureKg: 0,
        housing: 'range',
        feedQuality: { qualityScore: 1, sourceId: String(lot['id']) },
        feedLot: {
          feedLotId: String(lot['id']),
          components: [String(lot['productId'])],
        },
        ...herdTemplate,
      } as HerdState,
    ],
  };
}

function readyMixFarm(state: FarmState): FarmState {
  const bought = findTool('buy_machine')?.invoke(
    state,
    { equipmentId: 'tmr_mixer' },
    { catalog },
  );
  if (bought === undefined || bought.code !== 'OK') {
    throw new Error('tmr_mixer purchase failed');
  }
  const wagonId = String(dataOf(bought)['machineId']);
  const machinery = {
    ...bought.state.machinery,
    machines: bought.state.machinery.machines.map((machine) =>
      machine.machineId === wagonId
        ? { ...machine, availableYearIndex: 0, availableDay: 1 }
        : machine,
    ),
  };
  const lots = [
    {
      id: 'L-HAY',
      productId: 'hay',
      quantity: 1000,
      unit: 'kg',
      valueCents: 18_000,
    },
    {
      id: 'L-SIL',
      productId: 'silage',
      quantity: 1000,
      unit: 'kg',
      valueCents: 6_000,
    },
    {
      id: 'L-GRN',
      productId: 'cattle-grain',
      quantity: 1000,
      unit: 'kg',
      valueCents: 30_000,
    },
    {
      id: 'L-MIN',
      productId: 'mineral-mix',
      quantity: 1000,
      unit: 'kg',
      valueCents: 200_000,
    },
  ];
  return {
    ...bought.state,
    machinery,
    inventory: [...bought.state.inventory, ...(lots as FarmState['inventory'])],
  };
}

const MIX_ARGS = {
  hayLotId: 'L-HAY',
  hayKg: 200,
  silageLotId: 'L-SIL',
  silageKg: 200,
  grainLotId: 'L-GRN',
  grainKg: 550,
  mineralLotId: 'L-MIN',
  mineralKg: 50,
};

function mixTmr(state: FarmState, overrides: Record<string, unknown> = {}) {
  const tool = findTool('mix_tmr');
  if (tool === undefined) throw new Error('mix_tmr missing');
  return tool.invoke(state, { ...MIX_ARGS, ...overrides }, { catalog });
}

describe('F4 — feed-hazard wiring', () => {
  test('FEED_HAZARD_LOT is a high-severity notice projected with an enabling tool', () => {
    expect(noticeSeverity('FEED_HAZARD_LOT')).toBe('high');
    expect(noticeEnablingTool('FEED_HAZARD_LOT')).toBe('manage_livestock');
  });

  test('the feed opt-in arguments are exposed and admitted by validation', () => {
    const schema = exportToolSchemas().find(
      (entry) => entry.name === 'manage_livestock',
    );
    const properties = schema?.inputSchema['properties'] as
      | Record<string, unknown>
      | undefined;
    for (const key of [
      'allowHazard',
      'allowIncompleteRation',
      'rationPolicy',
      'ration_policy',
      'allow_incomplete_ration',
    ]) {
      expect(properties?.[key]).toBeDefined();
    }
    const tool = findTool('manage_livestock');
    if (tool === undefined) throw new Error('manage_livestock missing');
    expect(
      validateToolArgs(tool, {
        action: 'feed',
        allowHazard: true,
        allowIncompleteRation: true,
        rationPolicy: 'strict',
      }).ok,
    ).toBe(true);
  });

  test('a damp active lot raises FEED_HAZARD_LOT and surfaces it in the observation', () => {
    const base = buildStartingState(catalog);
    const state = activeLotState(
      { ...base, clock: { ...base.clock, day: 300 } },
      {
        id: 'LOT-DAMP-HAY',
        productId: 'hay',
        unit: 'kg',
        quantity: 100_000,
        valueCents: 1_800_000,
        moisturePct: 20,
      },
      {},
    );
    const next = nightTick(state);
    const notice = next.notices.find(
      (candidate) => candidate.code === 'FEED_HAZARD_LOT',
    );
    expect(notice).toBeDefined();
    expect(notice?.message).toContain('moisture 20%');
    const observation = buildObservation(next, {
      catalog,
      seed: 'feed-hazard-v6',
    });
    const observed = observation.notices.find(
      (candidate) => candidate.code === 'FEED_HAZARD_LOT',
    );
    expect(observed?.enablingTool).toBe('manage_livestock');
  });

  test('copper-poisoning head loss posts a matching livestock write-off', () => {
    const { state, herdId } = withHerd(
      buildStartingState(catalog),
      'sheep',
      10,
    );
    const stocked = withLot(state, 'T-MIN', 'mineral-mix', 100);
    const herdBefore = stocked.livestock.find(
      (candidate) => candidate.id === herdId,
    );
    if (herdBefore === undefined) throw new Error('missing sheep herd');
    const fed = manageLivestock(
      stocked,
      {
        action: 'feed',
        herdId,
        inventoryLotId: 'T-MIN',
        quantityKg: 10,
        allowHazard: true,
      },
      context,
    );
    expect(fed.code).toBe('OK');
    const herdAfter = fed.state.livestock.find(
      (candidate) => candidate.id === herdId,
    );
    if (herdAfter === undefined) throw new Error('missing dosed herd');
    const delta = (herdBefore.valueCents ?? 0) - (herdAfter.valueCents ?? 0);
    expect(delta).toBeGreaterThan(0);
    expect(accountBalanceCents(fed.state.ledger, 'livestock')).toBe(
      accountBalanceCents(stocked.ledger, 'livestock') - delta,
    );
    expect(
      fed.state.ledger.postings.some((posting) =>
        posting.entries.some(
          (entry) =>
            entry.accountId === 'losses' &&
            entry.direction === 'debit' &&
            entry.amountCents === delta,
        ),
      ),
    ).toBe(true);
    // A repeat dose on the same day must not double-post.
    const repeated = manageLivestock(
      fed.state,
      {
        action: 'feed',
        herdId,
        inventoryLotId: 'T-MIN',
        quantityKg: 10,
        allowHazard: true,
      },
      context,
    );
    expect(dataOf(repeated)['copperAlreadyDosed']).toBe(true);
    expect(accountBalanceCents(repeated.state.ledger, 'livestock')).toBe(
      accountBalanceCents(fed.state.ledger, 'livestock'),
    );
  });
});

describe('F5 — catalog-keyed ingredient hazard probe', () => {
  test('catalog SKUs trigger above their safe dose; clean hay stays calm', () => {
    expect(feedHazard('hay', 2).hazardous).toBe(false);
    expect(feedHazard('silage', 2).hazardous).toBe(false);
    expect(feedHazard('cattle-grain', 9)).toMatchObject({
      hazardous: true,
      risk: 'high',
    });
    expect(feedHazard('tmr-ration', 5.5).hazardous).toBe(false);
    expect(feedHazardTrigger('hay', 10).triggered).toBe(false);
    // Legacy free-text names stay supported for direct callers.
    expect(feedHazardTrigger('whole cottonseed', 1).triggered).toBe(true);
  });

  test('a real catalog lot above the safe dose triggers the night downgrade and notice', () => {
    const base = buildStartingState(catalog);
    const state = activeLotState(
      { ...base, clock: { ...base.clock, day: 300 } },
      {
        id: 'LOT-GRAIN',
        productId: 'cattle-grain',
        unit: 'kg',
        quantity: 100_000,
        valueCents: 3_000_000,
      },
      {},
    );
    const next = nightTick(state);
    expect(
      next.notices.some((notice) => notice.code === 'FEED_HAZARD_LOT'),
    ).toBe(true);
    const herd = next.livestock.find(
      (candidate) => candidate.id === 'H-HAZARD',
    );
    expect(herd?.healthPct ?? 100).toBeLessThan(100);
  });

  test('a clean hay lot at a safe dose leaves the active-lot downgrade quiet', () => {
    const base = buildStartingState(catalog);
    const state = activeLotState(
      { ...base, clock: { ...base.clock, day: 100 } },
      {
        id: 'LOT-CLEAN-HAY',
        productId: 'hay',
        unit: 'kg',
        quantity: 100_000,
        valueCents: 1_800_000,
      },
      {},
    );
    const next = nightTick(state);
    expect(
      next.notices.some((notice) => notice.code === 'FEED_HAZARD_LOT'),
    ).toBe(false);
  });
});

describe('F6 — quarantine laundering', () => {
  test('mix_tmr refuses a quarantined component and propagates a suspect assay', () => {
    const farm = readyMixFarm(buildStartingState(catalog));
    const quarantined = {
      ...farm,
      inventory: farm.inventory.map((lot) =>
        lot.id === 'L-HAY' ? { ...lot, quarantined: true } : lot,
      ),
    };
    const held = mixTmr(quarantined);
    expect(held.code).toBe('FEED_HOLD');
    expect(dataOf(held)['lotId']).toBe('L-HAY');
    expect(dataOf(held)['enablingTool']).toBe('manage_livestock');
    expect(held.state).toBe(quarantined);

    const contaminated = {
      ...farm,
      inventory: farm.inventory.map((lot) =>
        lot.id === 'L-SIL' ? { ...lot, hazardAssay: 'contaminated' } : lot,
      ),
    };
    const unsound = mixTmr(contaminated);
    expect(unsound.code).toBe('UNSOUND_LOT');
    expect(unsound.state).toBe(contaminated);

    const suspect = {
      ...farm,
      inventory: farm.inventory.map((lot) =>
        lot.id === 'L-GRN' ? { ...lot, hazardAssay: 'suspect' } : lot,
      ),
    };
    const mixed = mixTmr(suspect);
    expect(mixed.code).toBe('OK');
    const mixedLot = mixed.state.inventory.find(
      (lot) => lot.id === dataOf(mixed)['lotId'],
    );
    expect(mixedLot?.hazardAssay).toBe('suspect');
  });

  test('feed refuses a quarantined secondary component lot', () => {
    const { state, herdId } = withHerd(
      buildStartingState(catalog),
      'beef_cow_calf',
      10,
    );
    const stocked = {
      ...withLot(
        withLot(state, 'P-HAY', 'hay', { quantity: 1000 }),
        'S-GRAIN',
        'cattle-grain',
        { quantity: 1000 },
      ),
    };
    const held = {
      ...stocked,
      inventory: stocked.inventory.map((lot) =>
        lot.id === 'S-GRAIN' ? { ...lot, quarantined: true } : lot,
      ),
    };
    const fed = manageLivestock(
      held,
      {
        action: 'feed',
        herdId,
        inventoryLotId: 'P-HAY',
        quantityKg: 10,
        components: ['hay', 'cattle-grain'],
      },
      context,
    );
    expect(fed.code).toBe('FEED_HOLD');
    expect(dataOf(fed)['inventoryLotId']).toBe('S-GRAIN');
    expect(fed.state).toBe(held);
  });
});

describe('F7 — feed-safety disposal on a zero-value lot', () => {
  test('a zero-value lot disposes without throwing and leaves the ledger unchanged', () => {
    const base = buildStartingState(catalog);
    const herdId = base.livestock[0]?.id ?? '';
    const state = withLot(base, 'ZERO-LOT', 'hay', {
      quantity: 10,
      valueCents: 0,
    });
    const result = manageLivestock(
      state,
      {
        action: 'manage_feed_safety',
        feedSafetyAction: 'dispose',
        herdId,
        inventoryLotId: 'ZERO-LOT',
      },
      context,
    );
    expect(result.code).toBe('OK');
    expect(dataOf(result)['disposed']).toBe(true);
    expect(dataOf(result)['valueCents']).toBe(0);
    expect(result.state.inventory.some((lot) => lot.id === 'ZERO-LOT')).toBe(
      false,
    );
    expect(result.state.ledger.postings.length).toBe(
      state.ledger.postings.length,
    );
  });

  test('a positive-value lot posts one balanced losses/inventory entry', () => {
    const base = buildStartingState(catalog);
    const herdId = base.livestock[0]?.id ?? '';
    const state = withLot(base, 'DISPOSE-LOT', 'hay', {
      quantity: 10,
      valueCents: 5_000,
    });
    const result = manageLivestock(
      state,
      {
        action: 'manage_feed_safety',
        feedSafetyAction: 'dispose',
        herdId,
        inventoryLotId: 'DISPOSE-LOT',
      },
      context,
    );
    expect(result.code).toBe('OK');
    expect(dataOf(result)['valueCents']).toBe(5_000);
    expect(accountBalanceCents(result.state.ledger, 'inventory')).toBe(
      accountBalanceCents(state.ledger, 'inventory') - 5_000,
    );
    expect(accountBalanceCents(result.state.ledger, 'losses')).toBe(
      accountBalanceCents(state.ledger, 'losses') + 5_000,
    );
  });
});
