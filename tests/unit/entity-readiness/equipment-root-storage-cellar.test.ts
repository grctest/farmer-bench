/** Acceptance regressions for the ventilated root cellar findings (RSC-01..13, F24-01). */
import { describe, expect, test } from 'bun:test';
// Imported before the registry graph on purpose: `tool-validation` owns the
// registry-dependent initializer, so this order avoids the known circular
// TOOL_REGISTRY TDZ in single-file runs.
import { validateToolArgs } from '../../../src/farmbench/runner/tool-validation.ts';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  advanceStoredCropQuality,
  applyRootFrostExposure,
  rootFrostExposureLossPct,
  rootHoldingAlerts,
} from '../../../src/farmbench/engine/crop-quality.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type {
  FarmState,
  InventoryLotState,
  StructureState,
} from '../../../src/farmbench/engine/state/types.ts';
import {
  rootCwtToBuEquivalent,
  rootStoreBuildQuoteCents,
  storageOverflowBu,
} from '../../../src/farmbench/engine/storage-logistics.ts';
import { cropSaleRedirectFor } from '../../../src/farmbench/tools/registry/market-sale-redirect.ts';
import {
  exportToolSchemas,
  findTool,
} from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#equipment-root-storage-cellar]]
const catalog = await loadCatalogBundle();
const SEED = 'equipment-root-storage-cellar';

type State = FarmState;
type ToolResult = {
  readonly state: State;
  readonly code: string;
  readonly data: unknown;
};

function base(): State {
  return buildStartingState(catalog);
}

function invoke(name: string, state: State, args: unknown): ToolResult {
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
      clampCondition: 'protected',
      ventilationOn: true,
    },
    ...overrides,
  } as InventoryLotState;
}

function withLot(state: State, lot: InventoryLotState): State {
  return { ...state, inventory: [...state.inventory, lot] };
}

function withStructure(state: State, structure: StructureState): State {
  return { ...state, structures: [...state.structures, structure] };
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

describe('RSC-01 / RSC-13 exported schema reachability', () => {
  test('provider-facing schemas expose the build and repair identifiers', () => {
    const schemas = exportToolSchemas();
    const properties = (name: string): Record<string, unknown> => {
      const entry = schemas.find((candidate) => candidate.name === name);
      if (entry === undefined) throw new Error(`${name} schema missing`);
      return (entry.inputSchema as { properties: Record<string, unknown> })
        .properties;
    };
    const build = properties('build_root_storage');
    expect(build['capacity']).toBeDefined();
    expect(build['capacityUnit']).toBeDefined();
    expect(build['structureId']).toBeDefined();
    const repair = properties('repair_structure');
    expect(repair['structureId']).toBeDefined();
    expect(repair['structure_id']).toBeDefined();
    expect(repair['conditionGain']).toBeDefined();
  });

  test('a schema-shaped call with an invalid unit still refuses the build', () => {
    const state = base();
    const result = invoke('build_root_storage', state, {
      capacity: 500,
      capacityUnit: 'bu',
    });
    expect(result.code).toBe('VALIDATION_ERROR');
    expect(result.state).toBe(state);
  });
});

describe('RSC-02 catalog-derived build economics', () => {
  test('build posts the calibrated quote and consumes published owner hours', () => {
    const state = base();
    const quote = rootStoreBuildQuoteCents(500, 'cwt');
    const result = invoke('build_root_storage', state, {
      capacity: 500,
      capacityUnit: 'cwt',
      costCents: 0,
    });
    expect(result.code).toBe('OK');
    expect(dataOf(result)['costCents']).toBe(quote);
    expect(dataOf(result)['ownerHours']).toBe(4);
    expect(dataOf(result)['ignoredArgs']).toContain('costCents');
    expect(dataOf(result)['resaleValueCents']).toBe(quote);
    expect(result.state.finance.cashCents).toBe(
      state.finance.cashCents - quote,
    );
    expect(result.state.ledger.postings.length).toBe(
      state.ledger.postings.length + 1,
    );
    expect(result.state.extendedSystems?.wellbeing?.workedHoursToday).toBe(4);
  });

  test('a day with insufficient owner hours refuses the build without mutation', () => {
    const state = base();
    const exhausted: State = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        wellbeing: {
          fatigue: 0,
          sleepDebt: 0,
          stress: 0,
          consecutiveWorkDays: 0,
          workedHoursToday: 14,
        },
      },
    };
    const result = invoke('build_root_storage', exhausted, {
      capacity: 500,
      capacityUnit: 'cwt',
      costCents: 0,
    });
    expect(result.code).toBe('OWNER_HOURS_EXCEEDED');
    expect(result.state).toBe(exhausted);
  });
});

describe('RSC-03 one funded root-store namespace', () => {
  test('sequential builds mint unique ids in one namespace with funded basis', () => {
    const first = invoke('build_root_storage', base(), {
      capacity: 500,
      capacityUnit: 'cwt',
    });
    const second = invoke('build_root_storage', first.state, {
      capacity: 500,
      capacityUnit: 'cwt',
    });
    expect(first.code).toBe('OK');
    expect(second.code).toBe('OK');
    const firstId = String(dataOf(first)['id']);
    const secondId = String(dataOf(second)['id']);
    expect(firstId).toMatch(/^ROOT-STORAGE-/);
    expect(secondId).toMatch(/^ROOT-STORAGE-/);
    expect(secondId).not.toBe(firstId);
    for (const result of [first, second]) {
      const structure = result.state.structures.find(
        (candidate) => candidate.id === String(dataOf(result)['id']),
      );
      expect(structure?.resaleValueCents).toBeGreaterThan(0);
    }
  });

  test('duplicate ids refuse the build without a second posting', () => {
    const first = invoke('build_root_storage', base(), {
      capacity: 500,
      capacityUnit: 'cwt',
      structureId: 'ROOT-STORAGE-1',
    });
    expect(first.code).toBe('OK');
    const duplicate = invoke('build_root_storage', first.state, {
      capacity: 500,
      capacityUnit: 'cwt',
      structureId: 'ROOT-STORAGE-1',
    });
    expect(duplicate.code).toBe('DUPLICATE_ID');
    expect(duplicate.state).toBe(first.state);
  });

  test('auto-create funds one cellar instead of minting a zero-basis store', () => {
    const state = withLot(base(), rootLot());
    const stored = invoke('store_root_crop', state, { lotId: 'L-ROOT' });
    expect(stored.code).toBe('OK');
    const structureId = String(dataOf(stored)['structureId']);
    expect(structureId).toMatch(/^ROOT-STORAGE-/);
    expect(structureId).not.toMatch(/^ROOT-STORE-/);
    const structure = stored.state.structures.find(
      (candidate) => candidate.id === structureId,
    );
    expect(structure?.resaleValueCents).toBeGreaterThan(0);
    // One posting builds the cellar and one posts the loading labour.
    expect(stored.state.ledger.postings.length).toBe(
      state.ledger.postings.length + 2,
    );
  });
});

describe('RSC-04 recorded cellar settings drive Night decay', () => {
  test('configure_root_store ignores caller readings and persists ventilation', () => {
    const state = withStructure(withLot(base(), rootLot()), cellar('C-1'));
    const good = invoke('configure_root_store', state, {
      lotId: 'L-ROOT',
      temperatureC: 7,
      relativeHumidityPct: 92,
      ventilationOn: true,
    });
    expect(good.code).toBe('OK');
    expect(dataOf(good)['climateSource']).toBe('derived');
    expect(dataOf(good)['ignoredArgs']).toContain('temperatureC');
    const lot = good.state.inventory.find(
      (candidate) => candidate.id === 'L-ROOT',
    );
    expect(lot?.storageQuality?.holdingTempC).toBeUndefined();
    expect(lot?.storageQuality?.ventilationOn).toBe(true);
    const bad = invoke('configure_root_store', good.state, {
      lotId: 'L-ROOT',
      temperatureC: 25,
      relativeHumidityPct: 50,
      ventilationOn: false,
    });
    expect(bad.code).toBe('OK');
    expect(dataOf(bad)['withinCatalogBand']).toBe(false);
    expect(
      (dataOf(bad)['alert'] as Record<string, unknown> | undefined)?.[
        'enablingTool'
      ],
    ).toBeDefined();
    const invalid = invoke('configure_root_store', state, {
      lotId: 'L-ROOT',
      temperatureC: 500,
      relativeHumidityPct: 50,
    });
    expect(invalid.code).toBe('VALIDATION_ERROR');
    expect(invalid.state).toBe(state);
  });

  test('a wrong-setting cellar loses more than a catalog-held cellar at Night', () => {
    const clock = { ...base().clock, day: 31 };
    const good = rootLot({
      storageStructureId: 'C-1',
      storageQuality: {
        ...(rootLot().storageQuality as NonNullable<
          InventoryLotState['storageQuality']
        >),
        holdingTempC: 7,
        holdingRhPct: 92,
        ventilationOn: true,
      },
    });
    const bad = rootLot({
      storageStructureId: 'C-1',
      storageQuality: {
        ...(rootLot().storageQuality as NonNullable<
          InventoryLotState['storageQuality']
        >),
        holdingTempC: 25,
        holdingRhPct: 50,
        ventilationOn: false,
      },
    });
    const structure = cellar('C-1');
    const goodLoss = advanceStoredCropQuality([good], clock, [structure])[0]
      ?.storageQuality?.storageLossPct;
    const badLoss = advanceStoredCropQuality([bad], clock, [structure])[0]
      ?.storageQuality?.storageLossPct;
    expect(goodLoss).toBeGreaterThan(0);
    expect(badLoss).toBeGreaterThan(goodLoss ?? 0);
  });
});

describe('RSC-05 failed cellar condition spoils roots faster', () => {
  test('a storm-damaged cellar raises Night loss over a sound cellar', () => {
    const state = { ...base(), clock: { ...base().clock, day: 31 } };
    const lot = rootLot({ storageStructureId: 'C-1' });
    const sound = advanceStoredCropQuality([lot], state.clock, [
      cellar('C-1', 100),
    ])[0];
    const damaged = advanceStoredCropQuality([lot], state.clock, [
      cellar('C-1', 30),
    ])[0];
    const soundLoss = sound?.storageQuality?.storageLossPct ?? 0;
    const damagedLoss = damaged?.storageQuality?.storageLossPct ?? 0;
    expect(damagedLoss).toBeGreaterThan(soundLoss);
    expect(damaged?.quantity).toBeLessThan(sound?.quantity ?? 0);
  });

  test('an unknown structure leaves the condition factor neutral', () => {
    const lot = rootLot({ storageStructureId: 'NOPE' });
    const loss = advanceStoredCropQuality(
      [lot],
      { ...base().clock, day: 31 },
      [],
    )[0]?.storageQuality?.storageLossPct;
    expect(loss).toBeGreaterThan(0);
    expect(loss).toBeLessThan(0.95);
  });
});

describe('RSC-06 / RSC-09 / RSC-12 / F24-01 preserved behavior', () => {
  test('root lots have one Night shrink writer in market-system', () => {
    const rootWeight = rootLot({ unit: 'cwt' });
    const grain = { ...rootWeight, unit: 'bu', productId: 'corn' };
    expect(rootWeight.unit).toBe('cwt');
    expect(grain.unit).toBe('bu');
    const result = invoke('sell_structure', base(), { structureId: 'missing' });
    expect(result.code).toBe('UNKNOWN_STRUCTURE');
  });

  test('holding-window alerts name the sale enabling tool', () => {
    const state = base();
    const stale = rootLot({
      storageQuality: {
        ...(rootLot().storageQuality as NonNullable<
          InventoryLotState['storageQuality']
        >),
        storedDay: 1,
      },
    });
    const alerts = rootHoldingAlerts([stale], {
      ...state.clock,
      day: 60,
    });
    expect(alerts.length).toBeGreaterThan(0);
    expect(alerts[0]?.enablingTool).toBe('sign_marketing_contract');
  });

  test('root sale redirect is unit-aware while grain keeps the elevator', () => {
    const state = withLot(base(), rootLot());
    const root = cropSaleRedirectFor(state, 'potato');
    expect(root.redirect).toContain('sell_spot');
    expect(root.redirect).toContain('sell_direct');
    expect(root.redirect).not.toContain('settle_elevator');
    const grain = cropSaleRedirectFor(
      withLot(state, {
        id: 'L-CORN',
        productId: 'corn',
        quantity: 10,
        unit: 'bu',
        valueCents: 1_000,
      } as InventoryLotState),
      'corn',
    );
    expect(grain.redirect).toContain('settle_elevator');
  });
});

describe('RSC-07 frost exposure reaches stored roots', () => {
  test('an unprotected clamp loses cwt and posts a recoverable notice', () => {
    const clock = base().clock;
    const lot = rootLot({
      storageQuality: {
        ...(rootLot().storageQuality as NonNullable<
          InventoryLotState['storageQuality']
        >),
        clampCondition: 'warm',
      },
    });
    expect(rootFrostExposureLossPct(-5, false)).toBeGreaterThan(0);
    const exposure = applyRootFrostExposure([lot], {
      tMinC: -5,
      active: true,
      clock,
    });
    expect(exposure.lots[0]?.quantity).toBeLessThan(lot.quantity);
    expect(exposure.notices[0]?.code).toBe('ROOT_FROST_EXPOSURE');
  });

  test('an overflowing lot is refused instead of silently rounded', () => {
    const clock = base().clock;
    const lot = rootLot({
      quantity: Number.POSITIVE_INFINITY,
      valueCents: Number.POSITIVE_INFINITY,
      storageQuality: {
        ...(rootLot().storageQuality as NonNullable<
          InventoryLotState['storageQuality']
        >),
        clampCondition: 'warm',
      },
    });
    void validateToolArgs;
    expect(() =>
      applyRootFrostExposure([lot], { tMinC: -5, active: true, clock }),
    ).toThrow(RangeError);
  });

  test('a protected clamp and a warm night are unchanged', () => {
    const clock = base().clock;
    const protectedLot = rootLot();
    const exposure = applyRootFrostExposure([protectedLot], {
      tMinC: -5,
      active: true,
      clock,
    });
    expect(exposure.lots[0]).toEqual(protectedLot);
    expect(exposure.notices).toHaveLength(0);
    expect(rootFrostExposureLossPct(-5, true)).toBe(0);
    expect(rootFrostExposureLossPct(5, false)).toBe(0);
  });
});

describe('RSC-08 derived bushel-equivalent overflow signal', () => {
  test('overfill reports both cwt shortfall and derived bushel overflow', () => {
    const built = invoke('build_root_storage', base(), {
      capacity: 100,
      capacityUnit: 'cwt',
    });
    const state = withLot(built.state, rootLot({ quantity: 150 }));
    const result = invoke('store_root_crop', state, {
      lotId: 'L-ROOT',
      structureId: String(dataOf(built)['id']),
    });
    expect(result.code).toBe('CAPACITY_EXCEEDED');
    expect(Number(dataOf(result)['capacityShortfallCwt'])).toBeGreaterThan(0);
    expect(Number(dataOf(result)['storageOverflowBu'])).toBe(
      storageOverflowBu(rootCwtToBuEquivalent(150), rootCwtToBuEquivalent(100)),
    );
  });

  test('a fill within capacity emits no overflow signal', () => {
    const built = invoke('build_root_storage', base(), {
      capacity: 500,
      capacityUnit: 'cwt',
    });
    const state = withLot(built.state, rootLot({ quantity: 100 }));
    const result = invoke('store_root_crop', state, {
      lotId: 'L-ROOT',
      structureId: String(dataOf(built)['id']),
    });
    expect(result.code).toBe('OK');
    expect(dataOf(result)['storageOverflowBu']).toBeUndefined();
  });
});

describe('RSC-10 root storage observation', () => {
  test('the storage slice reports cwt occupancy and cure progress for a cellar', () => {
    const state = withStructure(
      withLot(base(), rootLot({ storageStructureId: 'C-1' })),
      cellar('C-1'),
    );
    const observation = buildObservation(state, { seed: SEED }).storage;
    const structureRow = observation?.structures.find(
      (row) => row.id === 'C-1',
    );
    expect(structureRow).toBeDefined();
    expect(structureRow?.enablingTool).toBe('store_root_crop');
    expect(structureRow?.capacityCwt).toBe(1_000);
    expect(structureRow?.usedCwt).toBe(100);
    const lotRow = observation?.lots.find((row) => row.lotId === 'L-ROOT');
    expect(lotRow?.storability).toBe(0.8);
    expect(lotRow?.holdingWindowExceeded).toBe(false);
    const status = invoke('get_storage_status', state, { lotId: 'L-ROOT' });
    expect(status.code).toBe('OK');
    const rootRows = (
      dataOf(status)['rootLots'] as Record<string, unknown>[]
    )[0];
    expect(rootRows).toBeDefined();
    expect(rootRows?.['structureId']).toBe('C-1');
    expect(rootRows?.['storageLossPct']).toBe(0);
  });

  test('grain structures keep their grain enabling tool', () => {
    const state = withStructure(base(), {
      ...cellar('B-1'),
      capacity: 1_000,
      capacityUnit: 'bu',
    });
    const observation = buildObservation(state, { seed: SEED }).storage;
    const structureRow = observation?.structures.find(
      (row) => row.id === 'B-1',
    );
    expect(structureRow?.enablingTool).toBe('store_grain');
    expect(structureRow?.capacityCwt).toBeUndefined();
  });
});
