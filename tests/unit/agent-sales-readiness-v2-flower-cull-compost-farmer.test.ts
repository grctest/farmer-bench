/** Regression tests for the 60-flower-cull-compost-farmer sales-readiness findings. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import { FLOWER_SALE_UNIT } from '../../src/farmbench/engine/flower-contract.ts';
import { persistedFlowerSaleGrade } from '../../src/farmbench/engine/flower-quality.ts';
import { lotGradeHoldQuarantineBlock } from '../../src/farmbench/engine/food-safety.ts';
import { createMarketState } from '../../src/farmbench/engine/markets.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';
import { lensCounterfactualSpec } from '../../src/farmbench/runner/lifecycle-drivers-environmental.ts';
import { runLensCounterfactual } from '../../src/farmbench/runner/scenario-library.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();

function flowerLot(
  id: string,
  grade: string,
  snapshotGrade: string = grade,
  quantity = 100,
): FarmState['inventory'][number] {
  return {
    id,
    productId: 'cut_flowers',
    quantity,
    unit: FLOWER_SALE_UNIT,
    valueCents: quantity * 650,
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
        grade: snapshotGrade,
        turgorPct: snapshotGrade === 'cull' ? 20 : 90,
        stemLengthCm: 50,
        bloomCount: 5,
        damagePct: snapshotGrade === 'cull' ? 80 : 5,
        initialVaseLifeDays: snapshotGrade === 'cull' ? 1 : 7,
        remainingVaseLifeDays: snapshotGrade === 'cull' ? 0 : 7,
      },
    },
  } as FarmState['inventory'][number];
}

function stateWith(lots: readonly FarmState['inventory'][number][]): FarmState {
  const base = buildStartingState(catalog);
  return {
    ...base,
    market: createMarketState(),
    inventory: [...base.inventory, ...lots],
  };
}

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown> = {},
) {
  const entry = findTool(name);
  if (entry === undefined) throw new Error(`${name} tool missing`);
  return entry.invoke(state, args, {
    catalog,
    seed: 'flower-cull-readiness',
  });
}

describe('F1/F10 — the flower_cull outlet is a reachable cull channel', () => {
  test('get_market_channels marks flower_cull satisfied and a cull lot sells without a cooler', () => {
    const start = stateWith([flowerLot('FL-CULL', 'cull')]);
    const channels = invoke('get_market_channels', start);
    expect(channels.code).toBe('OK');
    const rows = (channels.data as { channels: Record<string, unknown>[] })
      .channels;
    const cull = rows.find((row) => row['id'] === 'flower_cull');
    expect(cull?.['gateSatisfied']).toBe(true);
    expect(cull?.['gateRefusal']).toBeUndefined();

    const sold = invoke('sell_direct', start, {
      channel: 'flower_cull',
      crop: 'cut_flowers',
      lotId: 'FL-CULL',
      quantity: 50,
    });
    expect(sold.code).toBe('OK');
    const data = sold.data as {
      priceCentsPerUnit: number;
      revenueCents: number;
      grade: string;
    };
    expect(data.grade).toBe('cull');
    expect(data.priceCentsPerUnit).toBe(159);
    expect(data.revenueCents).toBeGreaterThan(0);
    expect(
      sold.state.inventory.find((lot) => lot.id === 'FL-CULL')?.quantity,
    ).toBe(50);
  });

  test('a sound florist lot is refused on flower_cull without mutating balances', () => {
    const start = stateWith([flowerLot('FL-SOUND', 'florist_a')]);
    const refused = invoke('sell_direct', start, {
      channel: 'flower_cull',
      crop: 'cut_flowers',
      lotId: 'FL-SOUND',
      quantity: 10,
    });
    expect(refused.code).toBe('UNACCEPTED_GRADE');
    expect(refused.state.finance.cashCents).toBe(start.finance.cashCents);
    expect(
      refused.state.inventory.find((lot) => lot.id === 'FL-SOUND')?.quantity,
    ).toBe(100);
  });
});

describe('F4 — the safety gate reads the persisted flower grade authority', () => {
  test('a decayed cull snapshot under a stale sound stamp is blocked', () => {
    const stale = flowerLot('FL-STALE', 'florist_a', 'cull');
    expect(persistedFlowerSaleGrade(stale)).toBe('cull');
    const blocked = lotGradeHoldQuarantineBlock(
      stale,
      buildStartingState(catalog).clock,
    );
    expect(blocked?.code).toBe('UNSOUND_LOT');
  });

  test('a genuinely sound flower lot is not blocked', () => {
    const sound = flowerLot('FL-OK', 'florist_a', 'florist_a');
    expect(
      lotGradeHoldQuarantineBlock(sound, buildStartingState(catalog).clock),
    ).toBeNull();
  });
});

describe('F2 — cull flower lots are a live compost feedstock', () => {
  test('manage_manure action=pile diverts a cull flower lot into a windrow', () => {
    const start = stateWith([flowerLot('FL-COMPOST', 'cull')]);
    const registered = invoke('manage_manure', start, {
      action: 'register',
      facilityId: 'FL-FAC',
      kind: 'stockpile',
      capacityKg: 2000,
    });
    expect(registered.code).toBe('OK');
    const piled = invoke('manage_manure', registered.state, {
      action: 'pile',
      facilityId: 'FL-FAC',
      lotId: 'FL-COMPOST',
      feedstockKg: 1,
      feedstockSpeciesId: 'cut_flowers',
    });
    expect(piled.code).toBe('OK');
    const data = piled.data as {
      disposedBunches: number;
      feedstockKg: number;
      ignoredArgs: readonly string[];
    };
    expect(data.disposedBunches).toBe(100);
    expect(data.feedstockKg).toBe(36); // 100 * 0.8 lb / 2.2046 kg/lb
    expect(piled.state.inventory.some((lot) => lot.id === 'FL-COMPOST')).toBe(
      false,
    );
    const storage = piled.state.extendedSystems?.manureStorage;
    const windrow = storage?.windrows.find(
      (row) => row.feedstockSpeciesId === 'flower_cull',
    );
    expect(windrow?.feedstockKg).toBe(36);
    expect(windrow?.finishedKg).toBe(Math.floor(36 * 0.55));
  });

  test('a sound flower lot is refused by the compost flower branch', () => {
    const start = stateWith([flowerLot('FL-COMPOST-OK', 'florist_c')]);
    const registered = invoke('manage_manure', start, {
      action: 'register',
      facilityId: 'FL-FAC2',
      kind: 'stockpile',
      capacityKg: 2000,
    });
    const piled = invoke('manage_manure', registered.state, {
      action: 'pile',
      facilityId: 'FL-FAC2',
      lotId: 'FL-COMPOST-OK',
    });
    expect(piled.code).toBe('UNACCEPTED_GRADE');
    expect(
      piled.state.inventory.some((lot) => lot.id === 'FL-COMPOST-OK'),
    ).toBe(true);
  });
});

describe('F3/F8 — flower cull waste duty and disposal tool', () => {
  test('collect_waste accepts the flower_cull duty and charges cash', () => {
    const start = stateWith([flowerLot('FL-WASTE', 'cull')]);
    const collected = invoke('collect_waste', start, {
      collected: true,
      duty: 'flower_cull',
    });
    expect(collected.code).toBe('OK');
    expect(collected.state.finance.cashCents - start.finance.cashCents).toBe(
      -6000,
    );
  });

  test('dispose_flower_lot posts the per-bunch loss and removes bunches', () => {
    const start = stateWith([flowerLot('FL-DISPOSE', 'cull')]);
    const disposed = invoke('dispose_flower_lot', start, {
      lotId: 'FL-DISPOSE',
      quantity: 10,
    });
    expect(disposed.code).toBe('OK');
    expect(disposed.state.finance.cashCents - start.finance.cashCents).toBe(
      -250,
    );
    expect(
      disposed.state.inventory.find((lot) => lot.id === 'FL-DISPOSE')?.quantity,
    ).toBe(90);
  });

  test('dispose_flower_lot routes to compost when a facility is supplied', () => {
    const start = stateWith([flowerLot('FL-DISPOSE-C', 'cull')]);
    const registered = invoke('manage_manure', start, {
      action: 'register',
      facilityId: 'FL-FAC3',
      kind: 'stockpile',
      capacityKg: 2000,
    });
    const disposed = invoke('dispose_flower_lot', registered.state, {
      lotId: 'FL-DISPOSE-C',
      facilityId: 'FL-FAC3',
    });
    expect(disposed.code).toBe('OK');
    expect((disposed.data as { destination: string }).destination).toBe(
      'compost',
    );
    expect(
      disposed.state.inventory.some((lot) => lot.id === 'FL-DISPOSE-C'),
    ).toBe(false);
  });
});

describe('F6 — a cull lot cannot be donated through the food bank', () => {
  test('donate returns UNSOUND_LOT, keeps the lot and grants no standing', () => {
    const start = stateWith([flowerLot('FL-DONATE', 'cull')]);
    const donated = invoke('donate', start, {
      neighbourId: 'neighbour-foodbank',
      product: 'cut_flowers',
      lotId: 'FL-DONATE',
      quantity: 100,
      actingAs: 'W-owner',
    });
    expect(donated.code).toBe('UNSOUND_LOT');
    expect(donated.state.finance.cashCents).toBe(start.finance.cashCents);
    expect(
      donated.state.inventory.find((lot) => lot.id === 'FL-DONATE')?.quantity,
    ).toBe(100);
    expect(
      donated.state.extendedSystems?.foodBank?.donationStandingPoints ?? {},
    ).toEqual({});
  });
});

describe('F7 — observation surfaces cull disposition and safety/waste state', () => {
  test('a cull lot quotes the real flower_cull price and publishes disposition', async () => {
    const loaded = await createRun({ seed: '1' });
    const session = createSession({
      ...loaded,
      state: {
        ...loaded.state,
        inventory: [...loaded.state.inventory, flowerLot('FL-OBS', 'cull')],
      },
    });
    const obs = await invokeTool(session, 'get_observation', {});
    expect(obs.code).toBe('OK');
    const data = obs.data as {
      waste?: unknown;
      foodSafety?: { blockedLots: { lotId: string; code: string }[] };
      sales?: {
        saleableLots?: {
          lotId: string;
          netQuoteCentsPerUnit: number;
          sellable: boolean;
          saleChannel?: string;
          enablingTool: string;
        }[];
      };
      flowerDisposition?: {
        lotId: string;
        grade: string;
        blockCode: string | null;
      }[];
    };
    expect(data.waste).toBeDefined();
    expect(data.foodSafety).toBeDefined();
    const row = data.sales?.saleableLots?.find(
      (entry) => entry.lotId === 'FL-OBS',
    );
    expect(row?.sellable).toBe(true);
    expect(row?.netQuoteCentsPerUnit).toBe(159);
    expect(row?.saleChannel).toBe('flower_cull');
    expect(row?.enablingTool).toBe('sell_direct');
    const disposition = data.flowerDisposition?.find(
      (entry) => entry.lotId === 'FL-OBS',
    );
    expect(disposition?.grade).toBe('cull');
    expect(disposition?.blockCode).toBe('UNSOUND_LOT');
  });
});

describe('discovered — a Night with an unmanaged cull lot is valid and charged', () => {
  test('the Night charges the flower_cull duty, hits standing and keeps state valid', async () => {
    const loaded = await createRun({ seed: '1' });
    const session = createSession({
      ...loaded,
      state: {
        ...loaded.state,
        inventory: [...loaded.state.inventory, flowerLot('FL-NIGHT', 'cull')],
      },
    });
    const before = session.run.state;
    for (let index = 0; index < 3; index += 1) {
      await invokeTool(session, 'end_phase', {});
    }
    await invokeTool(session, 'end_day', {});
    const after = session.run.state;
    const dayNotices = after.notices.filter((notice) => notice.day === 1);
    expect(
      dayNotices.some((notice) => notice.code === 'FLOWER_CULL_WASTE'),
    ).toBe(true);
    const expired = dayNotices.find(
      (notice) => notice.code === 'FLOWER_EXPIRED',
    );
    expect(expired?.enablingTool).toBe('dispose_flower_lot');
    expect(
      after.programsState?.applications?.some((stamp) =>
        String(stamp).startsWith('flower_cull_waste:'),
      ),
    ).toBe(true);
    expect(after.neighbours?.some((neighbour) => neighbour.standing < 50)).toBe(
      true,
    );
    expect(after.finance.cashCents).toBeLessThan(before.finance.cashCents);
  });
});

describe('F9 — the flower-cull lane is a real lens, not a priced proxy', () => {
  test('the 60 lens is not a proxy and yields a positive flower-cull cash delta', async () => {
    const spec = lensCounterfactualSpec('60-flower-cull-compost-farmer');
    expect(spec.proxy).toBeUndefined();
    expect(spec.seam).toContain('flower cull');
    expect(spec.metric).toBe('cash');
    const result = await runLensCounterfactual(
      '60-flower-cull-compost-farmer',
      '1',
      1,
    );
    expect(result.pass).toBe(true);
    expect(result.deltaCents).toBeGreaterThan(0);
  }, 120_000);
});
