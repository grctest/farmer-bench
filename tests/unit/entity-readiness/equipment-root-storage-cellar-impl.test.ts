/** Regression checks for the root-storage-cellar implementation (RC-01..RC-12). */
import { describe, expect, test } from 'bun:test';
import { validateToolArgs } from '../../../src/farmbench/runner/tool-validation.ts';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  advanceStoredCropQuality,
  deriveRootCellarClimate,
  potatoCureBand,
  rootCellarConditionMultiplier,
  rootHoldingWindowStatus,
} from '../../../src/farmbench/engine/crop-quality.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type {
  FarmState,
  InventoryLotState,
  StructureState,
} from '../../../src/farmbench/engine/state/types.ts';
import {
  rootQuantityCwt,
  rootStorageHandlingCostCents,
} from '../../../src/farmbench/engine/storage-logistics.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

void validateToolArgs;
const catalog = await loadCatalogBundle();
const SEED = 'equipment-root-storage-cellar-impl';

type ToolResult = {
  readonly state: FarmState;
  readonly code: string;
  readonly data: unknown;
};

function base(): FarmState {
  return buildStartingState(catalog);
}

function invoke(name: string, state: FarmState, args: unknown): ToolResult {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`${name} tool missing`);
  return tool.invoke(state, args, { catalog, seed: SEED }) as ToolResult;
}

function dataOf(result: ToolResult): Record<string, unknown> {
  return result.data as Record<string, unknown>;
}

function rootLot(
  overrides: Partial<InventoryLotState> = {},
): InventoryLotState {
  return {
    id: 'L-ROOT',
    productId: 'potato',
    quantity: 100,
    unit: 'cwt',
    valueCents: 100_000,
    grade: 'US No. 1',
    storageQuality: {
      cropId: 'potato',
      handlingClass: 'root',
      storability: 0.8,
      storageLossPct: 0,
      curingDays: 12,
      storedYearIndex: 0,
      storedDay: 1,
      ventilationOn: true,
    },
    ...overrides,
  } as InventoryLotState;
}

function withLot(state: FarmState, lot: InventoryLotState): FarmState {
  return { ...state, inventory: [...state.inventory, lot] };
}

function cellar(id: string, condition = 100): StructureState {
  return {
    id,
    name: 'Test cellar',
    capacity: 1_000,
    capacityUnit: 'cwt',
    condition,
    resaleValueCents: 250_000,
  };
}

function withStructure(
  state: FarmState,
  structure: StructureState,
): FarmState {
  return { ...state, structures: [...state.structures, structure] };
}

describe('RC-01 derived cellar climate', () => {
  test('a hot outdoor day with a sound cellar still produces a warm multiplier', () => {
    const climate = deriveRootCellarClimate({
      outdoorTemperatureC: 30,
      outdoorRelativeHumidityPct: 60,
      structureConditionPct: 100,
      ventilationOn: true,
    });
    expect(climate.temperatureC).toBeGreaterThan(10);
    expect(
      rootCellarConditionMultiplier(
        climate.temperatureC,
        climate.relativeHumidityPct,
      ),
    ).toBeGreaterThan(1);
  });

  test('caller temperature cannot override the derived Night climate', () => {
    const state = { ...base(), clock: { ...base().clock, day: 150 } };
    const coolClaim = rootLot({
      storageStructureId: 'C-1',
      storageQuality: {
        ...(rootLot().storageQuality as NonNullable<
          InventoryLotState['storageQuality']
        >),
        holdingTempC: 4,
      },
    });
    const warmClaim = rootLot({
      storageStructureId: 'C-1',
      storageQuality: {
        ...(rootLot().storageQuality as NonNullable<
          InventoryLotState['storageQuality']
        >),
        holdingTempC: 35,
      },
    });
    const structures = [cellar('C-1')];
    const coolLoss = advanceStoredCropQuality(
      [coolClaim],
      state.clock,
      structures,
      state,
    )[0]?.storageQuality?.storageLossPct;
    const warmLoss = advanceStoredCropQuality(
      [warmClaim],
      state.clock,
      structures,
      state,
    )[0]?.storageQuality?.storageLossPct;
    expect(coolLoss).toBeGreaterThan(0);
    expect(coolLoss).toBeCloseTo(warmLoss ?? 0, 10);
  });

  test('store_root_crop ignores caller readings and observation reports derived', () => {
    const state = withStructure(withLot(base(), rootLot()), cellar('C-1'));
    const stored = invoke('store_root_crop', state, {
      lotId: 'L-ROOT',
      structureId: 'C-1',
      temperatureC: 7,
      relativeHumidityPct: 92,
    });
    expect(stored.code).toBe('OK');
    expect(dataOf(stored)['climateSource']).toBe('derived');
    expect(dataOf(stored)['ignoredArgs']).toContain('temperatureC');
    const lot = stored.state.inventory.find((x) => x.id === 'L-ROOT');
    expect(lot?.storageQuality?.holdingTempC).toBeUndefined();
    const observed = invoke('get_observation', stored.state, {});
    const v6 = (dataOf(observed)['v6'] ?? {}) as Record<string, unknown>;
    const rows = (v6['rootLotQuality'] ?? []) as Record<string, unknown>[];
    const row = rows[0];
    expect(row).toBeDefined();
    expect(row?.['climateSource']).toBe('derived');
    expect(typeof row?.['holdingTempC']).toBe('number');
  });
});

describe('RC-02 cure phase has its own band', () => {
  test('the 13-16 C cure band is not penalised until the cure ends', () => {
    const band = potatoCureBand();
    expect(band.temperatureC.min).toBe(13);
    expect(band.temperatureC.max).toBe(16);
    const curing = rootCellarConditionMultiplier(14, 92, 0, 0, true);
    const cured = rootCellarConditionMultiplier(14, 92, 0, 0, false);
    expect(curing).toBe(1);
    expect(cured).toBeGreaterThan(1);
  });
});

describe('RC-03 failed cellar intake gate', () => {
  test('a condition-15 cellar refuses intake with a repair pointer', () => {
    const state = withStructure(withLot(base(), rootLot()), cellar('C-1', 15));
    const result = invoke('store_root_crop', state, {
      lotId: 'L-ROOT',
      structureId: 'C-1',
    });
    expect(result.code).toBe('STRUCTURE_FAILED');
    expect(dataOf(result)['enablingTool']).toBe('repair_structure');
    expect(result.state).toBe(state);
    const obs = buildObservation(state, { seed: SEED }).storage;
    const row = obs?.structures.find((s) => s.id === 'C-1');
    expect(row?.status).toBe('failed');
  });

  test('a condition-100 cellar accepts intake and reads healthy', () => {
    const state = withStructure(withLot(base(), rootLot()), cellar('C-1'));
    const result = invoke('store_root_crop', state, {
      lotId: 'L-ROOT',
      structureId: 'C-1',
    });
    expect(result.code).toBe('OK');
    const obs = buildObservation(result.state, { seed: SEED }).storage;
    expect(obs?.structures.find((s) => s.id === 'C-1')?.status).toBe('healthy');
  });
});

describe('RC-04 published holding band is max-bounded', () => {
  test('a 13-day potato hold is inside the 14-day maximum', () => {
    const clock = { ...base().clock, day: 14 };
    const status = rootHoldingWindowStatus(rootLot(), clock);
    expect(status.windowMaxDays).toBe(14);
    expect(status.elapsedDays).toBe(13);
    expect(status.exceeded).toBe(false);
    const late = rootHoldingWindowStatus(rootLot(), {
      ...base().clock,
      day: 17,
    });
    expect(late.exceeded).toBe(true);
  });
});

describe('RC-05 holding clock starts at cellaring', () => {
  test('a lot lifted on day 1 and stored on day 20 starts at day 20', () => {
    const state = {
      ...withStructure(withLot(base(), rootLot()), cellar('C-1')),
      clock: { ...base().clock, day: 20 },
    };
    const result = invoke('store_root_crop', state, {
      lotId: 'L-ROOT',
      structureId: 'C-1',
    });
    expect(result.code).toBe('OK');
    const lot = result.state.inventory.find((x) => x.id === 'L-ROOT');
    expect(lot?.storageQuality?.storedDay).toBe(20);
    expect(lot?.storageQuality?.harvestDay).toBe(1);
    const status = rootHoldingWindowStatus(lot as InventoryLotState, {
      ...state.clock,
      day: 22,
    });
    expect(status.elapsedDays).toBe(2);
  });
});

describe('RC-06 direct structure repair', () => {
  test('a condition-50 root cellar repairs without a construct work order', () => {
    const built = invoke('build_root_storage', base(), {
      capacity: 500,
      capacityUnit: 'cwt',
    });
    const structureId = String(dataOf(built)['id']);
    const damaged: FarmState = {
      ...built.state,
      structures: built.state.structures.map((s) =>
        s.id === structureId ? { ...s, condition: 50 } : s,
      ),
    };
    const repaired = invoke('repair_structure', damaged, {
      structureId,
      conditionGain: 40,
    });
    expect(repaired.code).toBe('OK');
    const after = repaired.state.structures.find((s) => s.id === structureId);
    expect(after?.condition).toBeGreaterThan(50);
  });
});

describe('RC-07 structure cost basis', () => {
  test('build stamps the booked cost basis and a fresh sale books zero gain', () => {
    const built = invoke('build_root_storage', base(), {
      capacity: 500,
      capacityUnit: 'cwt',
    });
    const structureId = String(dataOf(built)['id']);
    const structure = built.state.structures.find((s) => s.id === structureId);
    expect(structure?.costBasisCents).toBe(dataOf(built)['costCents']);
    expect(structure?.fullResaleValueCents).toBe(dataOf(built)['costCents']);
    const sold = invoke('sell_structure', built.state, { structureId });
    expect(sold.code).toBe('OK');
    expect(dataOf(sold)['gainCents']).toBe(0);
  });
});

describe('RC-08 paid root loading', () => {
  test('loading charges owner hours and labour once, idempotently', () => {
    const state = withStructure(withLot(base(), rootLot()), cellar('C-1'));
    const before = state.ledger.postings.length;
    const stored = invoke('store_root_crop', state, {
      lotId: 'L-ROOT',
      structureId: 'C-1',
    });
    expect(stored.code).toBe('OK');
    expect(Number(dataOf(stored)['loadCostCents'])).toBe(
      rootStorageHandlingCostCents(100),
    );
    expect(dataOf(stored)['ownerHours']).toBeGreaterThan(0);
    expect(stored.state.ledger.postings.length).toBe(before + 1);
    const again = invoke('store_root_crop', stored.state, {
      lotId: 'L-ROOT',
      structureId: 'C-1',
    });
    expect(again.code).toBe('OK');
    expect(again.state.ledger.postings.length).toBe(before + 1);
    expect(dataOf(again)['ownerHours']).toBe(0);
  });
});

describe('RC-09 protect_clamp requires a stored lot', () => {
  test('an unstored root lot is refused before any charge', () => {
    const state = withLot(base(), rootLot());
    const result = invoke('manage_storage', state, {
      action: 'protect_clamp',
      lotId: 'L-ROOT',
    });
    expect(result.code).toBe('PRECONDITION_FAILED');
    expect(result.state).toBe(state);
  });
});

describe('RC-10 integer-safe root conversion', () => {
  test('tonne conversion rounds once to whole hundredweight', () => {
    expect(Number.isInteger(rootQuantityCwt(1, 't'))).toBe(true);
    expect(Number.isInteger(rootQuantityCwt(2.5, 't'))).toBe(true);
  });
});
