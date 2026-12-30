/** Regressions for the produce-holding environmental-readiness findings. */
import { beforeAll, describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import {
  advanceStoredCropQuality,
  produceHoldingAlerts,
  produceHoldingLoss,
  produceHoldingProfileForCrop,
} from '../../src/farmbench/engine/crop-quality.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import { lotGradeHoldQuarantineBlock } from '../../src/farmbench/engine/food-safety.ts';
import {
  settledLotPaymentCents,
  settledLotPriceCents,
} from '../../src/farmbench/engine/market-sale-paths.ts';
import { isKnownToolCode } from '../../src/farmbench/tools/tool-codes.ts';
import { grainStorageView } from '../../src/farmbench/engine/observe-views-slices.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type { InventoryLotState } from '../../src/farmbench/engine/state/storage-state.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';

let catalog: Awaited<ReturnType<typeof loadCatalogBundle>> | undefined;

beforeAll(async () => {
  catalog = await loadCatalogBundle();
});

function requireCatalog() {
  if (catalog === undefined) throw new Error('catalog fixture not loaded');
  return catalog;
}

function tool(name: string) {
  const entry = findTool(name);
  if (entry === undefined) throw new Error(`${name} is not registered`);
  return entry;
}

function pumpkinLot(
  overrides: Partial<InventoryLotState> = {},
): InventoryLotState {
  const quantity = overrides.quantity ?? 5000;
  return {
    id: 'L-PRODUCE',
    productId: 'pumpkin',
    quantity,
    unit: 'lb',
    valueCents: quantity * 4,
    grade: null,
    storageQuality: {
      cropId: 'pumpkin',
      handlingClass: 'produce',
      storability: 1,
      storageLossPct: 0,
      storedYearIndex: 0,
      storedDay: 280,
      holdingTempC: 11.5,
      holdingRhPct: 72.5,
    },
    ...overrides,
  };
}

function baseState(): FarmState {
  return buildStartingState(requireCatalog());
}

describe('F2 storage dock survives whole-cent per-unit rounding', () => {
  test('unsigned strict-contract refusal is a registered domain code', () => {
    expect(isKnownToolCode('NO_CONTRACT')).toBe(true);
    const settled = settledLotPriceCents({
      quantity: 5000,
      valueCents: 20000,
      cropId: 'pumpkin',
      lotId: 'L-PRODUCE',
      hasStateSignedBuyer: false,
      basePriceCentsPerUnit: 4,
      grade: 'US No. 1',
      marketPriceCentsPerUnit: 4,
    });
    expect(settled.refusal?.code).toBe('NO_CONTRACT');
    expect(settled.refusal?.enablingTool).toBe('sign_marketing_contract');
  });

  test('0.11 loss on 4 c/lb settles a docked whole-payment total', () => {
    const settled = settledLotPriceCents({
      quantity: 5000,
      valueCents: 17800,
      cropId: 'pumpkin',
      lotId: 'L-PRODUCE',
      hasStateSignedBuyer: true,
      storageQuality: { storageLossPct: 0.11 },
      basePriceCentsPerUnit: 4,
      grade: 'US No. 1',
      marketPriceCentsPerUnit: 4,
    });
    expect(settled.priceCentsPerUnit).toBe(4);
    expect(settled.totalPayableCents).toBe(17800);
    expect(settledLotPaymentCents(settled, 5000, 5000)).toBe(17800);
    expect(settledLotPaymentCents(settled, 500, 5000)).toBe(1780);
  });
});

describe('F3/F4 produce observation readout exposes projection and produceLots', () => {
  test('observation row publishes projected grade and holding hours', () => {
    const state = baseState();
    const view = grainStorageView({
      ...state,
      inventory: [pumpkinLot()],
      clock: { ...state.clock, yearIndex: 0, day: 287 },
    });
    const row = view.lots.find((entry) => entry.lotId === 'L-PRODUCE') as
      | Record<string, unknown>
      | undefined;
    expect(row).toBeDefined();
    expect(row?.['elapsedHoldingHours']).toBe(168);
    expect(row?.['holdingWindowHours']).toEqual({ min: 168, max: 336 });
    expect(row?.['projectedLossPct']).toBeGreaterThan(0.1);
    expect(row?.['projectedGrade']).toBe('B');
  });

  test('get_storage_status reports produceLots and excludes them from grain lots', () => {
    const state = { ...baseState(), inventory: [pumpkinLot()] };
    const result = tool('get_storage_status').invoke(
      state,
      {},
      { catalog: requireCatalog() },
    );
    expect(result.code).toBe('OK');
    const data = result.data as Record<string, unknown>;
    expect((data['lots'] as unknown[]).length).toBe(0);
    const produceLots = data['produceLots'] as Record<string, unknown>[];
    expect(produceLots.length).toBe(1);
    expect(produceLots[0]?.['cropId']).toBe('pumpkin');
    expect(produceLots[0]?.['holdingWindowDays']).toBe(14);
    expect(produceLots[0]?.['projectedLossPct']).toBeDefined();
  });
});

describe('F5 produce holding requires owned cooling for below-ambient reads', () => {
  test('a below-ambient hold is refused without a cooler and accepted with one', async () => {
    const created = await createRun({
      seed: 'produce-hold-cooling',
      catalog: requireCatalog(),
    });
    const lot = pumpkinLot({ id: 'L-PRODUCE' });
    // Mid-summer day: ambient air is well above the 10-13 C pumpkin band.
    const summer: FarmState = {
      ...created.state,
      clock: {
        ...created.state.clock,
        yearIndex: 0,
        day: 200,
        phase: 'morning',
        ticks: 796,
      },
      inventory: [
        ...created.state.inventory.filter((c) => c.id !== lot.id),
        lot,
      ],
    };
    const refused = await invokeTool(
      createSession({ ...created, state: summer }),
      'hold_produce',
      {
        lotId: lot.id,
        temperatureC: 11.5,
        relativeHumidityPct: 72.5,
      },
    );
    expect(refused.code).toBe('COOLING_REQUIRED');

    const withCooler: FarmState = {
      ...summer,
      extendedSystems: {
        ...summer.extendedSystems,
        postharvest: {
          lines: [
            {
              id: 'PH-1',
              kind: 'hydro_cooler',
              installedYearIndex: 0,
              installedDay: 1,
              conditionPct: 100,
            },
          ],
          processedKg: {},
        },
      },
    };
    const accepted = await invokeTool(
      createSession({ ...created, state: withCooler }),
      'hold_produce',
      {
        lotId: lot.id,
        temperatureC: 11.5,
        relativeHumidityPct: 72.5,
      },
    );
    expect(accepted.code).toBe('OK');
  });

  test('zero-hour cold read does not project a chilled grade', () => {
    const profile = produceHoldingProfileForCrop('pumpkin');
    if (profile === undefined) throw new Error('missing produce profile');
    const zero = produceHoldingLoss({
      profile,
      holdingHours: 0,
      temperatureC: 4,
      relativeHumidityPct: 72.5,
    });
    expect(zero.lossPct).toBe(0);
    expect(zero.chilled).toBe(false);
    expect(zero.grade).toBeNull();
  });
});

describe('F6/F8/F9/F10/F11 decay, grades, alerts and disposal', () => {
  test('Night decay shrinks quantity and steps the B grade at 0.11 loss', () => {
    const lot = pumpkinLot();
    const advanced = advanceStoredCropQuality([lot], {
      yearIndex: 0,
      day: 287,
      phase: 'night',
      tick: 0,
    } as never);
    const next = advanced[0];
    expect(next.quantity).toBeLessThan(lot.quantity);
    expect(next.valueCents).toBeLessThan(lot.valueCents);
    expect(next.grade).toBe('B');
  });

  test('holding-window alert fires once the produce window passes', () => {
    const lot = pumpkinLot();
    const clock = { yearIndex: 0, day: 300, phase: 'day', tick: 0 } as never;
    const alerts = produceHoldingAlerts([lot], clock);
    expect(alerts.length).toBe(1);
    expect(alerts[0]?.code).toBe('PRODUCE_HOLDING_WINDOW_EXCEEDED');
    const state = baseState();
    const view = grainStorageView({
      ...state,
      inventory: [lot],
      clock: { ...state.clock, yearIndex: 0, day: 300 },
    });
    expect(
      view.alerts?.some((a) => a.code === 'PRODUCE_HOLDING_WINDOW_EXCEEDED'),
    ).toBe(true);
  });

  test('rotted lot points at the disposal tool and can be disposed', () => {
    const lot = pumpkinLot({ grade: 'rotted' });
    const state = baseState();
    const block = lotGradeHoldQuarantineBlock(lot, state.clock);
    expect(block?.code).toBe('UNSOUND_LOT');
    expect(block?.enablingTool).toBe('dispose_refused_lot');
    const result = tool('dispose_refused_lot').invoke(
      { ...state, inventory: [lot] },
      { lotId: lot.id },
      { catalog: requireCatalog() },
    );
    expect(result.code).toBe('OK');
    expect(result.state.inventory.find((c) => c.id === lot.id)).toBeUndefined();
  });
});

describe('F7 direct channel uses the crop sale unit and sane labour', () => {
  test('sell_direct books pumpkin in lb and does not bill per-pound labour', async () => {
    const created = await createRun({
      seed: 'produce-direct-unit',
      catalog: requireCatalog(),
    });
    const lot = pumpkinLot({
      id: 'L-PRODUCE',
      quantity: 500,
      valueCents: 2000,
    });
    const day = 281;
    const state: FarmState = {
      ...created.state,
      clock: {
        ...created.state.clock,
        yearIndex: 0,
        day,
        phase: 'morning',
        ticks: 1120,
      },
      inventory: [
        ...created.state.inventory.filter((c) => c.id !== lot.id),
        lot,
      ],
    };
    const session = createSession({ ...created, state });
    const signed = await invokeTool(session, 'sign_marketing_contract', {
      crop: 'pumpkin',
      buyer: 'food_hub',
      quantity: 500,
      deliveryDay: 320,
    });
    expect(signed.code).toBe('OK');
    const sold = await invokeTool(session, 'sell_direct', {
      channel: 'direct_csa',
      crop: 'pumpkin',
      lotId: lot.id,
      quantity: 500,
    });
    expect(sold.code).toBe('OK');
    const data = sold.data as Record<string, unknown>;
    expect(data['channelUnit']).toBe('lb');
    expect(data['saleUnit']).toBe('lb');
    const labour = data['labourCents'] as number;
    expect(labour).toBeLessThan(data['revenueCents'] as number);
  });
});
