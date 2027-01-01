/** Regression coverage for the root-crop storage agent-readiness v6 findings. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import {
  harvestQualityOverlay,
  rootHoldingDays,
} from '../../src/farmbench/engine/crop-quality.ts';
import {
  settleZonedHarvest,
  type ZonedHarvestSettlement,
} from '../../src/farmbench/engine/crop-zone-commit.ts';
import type { ZoneWithCrop } from '../../src/farmbench/engine/crop-zones.ts';
import { harvestZone } from '../../src/farmbench/engine/crop-zones.ts';
import { channelSaleUnit } from '../../src/farmbench/engine/direct-channels.ts';
import { validateRegisteredToolReference } from '../../src/farmbench/engine/enabling-tool-integrity.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import { structuresWearNight } from '../../src/farmbench/engine/finance/structure-wear-night.ts';
import { harvestToInventory } from '../../src/farmbench/engine/harvest.ts';
import {
  contractSaleRefusal,
  lotQualityPricingInputs,
  rootStorageSettlementDock,
  settledLotPriceCents,
} from '../../src/farmbench/engine/market-sale-paths.ts';
import {
  ageStoredGrainGradesNight,
  deliveryEnforcementEnabled,
  marketRealizedLossObservation,
  postRootStorageRealizedLoss,
} from '../../src/farmbench/engine/market-system.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import {
  type CropStand,
  createCropStand,
} from '../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type { WorkOrderState } from '../../src/farmbench/engine/scheduler/work-orders.ts';
import type {
  FarmState,
  InventoryLotState,
  StructureState,
} from '../../src/farmbench/engine/state/types.ts';
import { rootStructureConditionFactor } from '../../src/farmbench/engine/storage-logistics.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';
// Imported before the registry graph on purpose (known circular TDZ).
import { validateToolArgs } from '../../src/farmbench/runner/tool-validation.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();
const SEED = 'root-crop-v6';
const CLOCK = { yearIndex: 0, day: 280, phase: 'afternoon', ticks: 0 } as const;

type ToolResult = {
  readonly state: FarmState;
  readonly code: string;
  readonly data: Record<string, unknown>;
};

function base(): FarmState {
  return buildStartingState(catalog);
}

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
): ToolResult {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`${name} tool missing`);
  return tool.invoke(state, args, { catalog, seed: SEED }) as ToolResult;
}

function dataOf(result: ToolResult): Record<string, unknown> {
  return result.data;
}

function rootLot(
  overrides: Partial<InventoryLotState> = {},
): InventoryLotState {
  return {
    id: 'L-ROOT-V6',
    productId: 'potato',
    quantity: 1_000,
    unit: 'cwt',
    valueCents: 1_200_000,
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

function rootQuality(): NonNullable<InventoryLotState['storageQuality']> {
  const quality = rootLot().storageQuality;
  if (quality === undefined) throw new Error('missing root quality');
  return quality;
}

function withStructure(state: FarmState, structure: StructureState): FarmState {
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

function catalogCrop(cropId: string) {
  const crop = catalog.crops.crops.find((candidate) => candidate.id === cropId);
  if (crop === undefined) throw new Error(`missing catalog crop ${cropId}`);
  return crop;
}

function rootStand(
  cropId: 'potato' | 'sugar_beet',
  overrides: Partial<CropStand> = {},
): CropStand {
  const crop = catalogCrop(cropId);
  return {
    ...createCropStand({
      cropId,
      baseTempC: crop.gdd.base_c,
      gddTarget: crop.gdd.to_maturity_c_days,
      plantingDay: 100,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: crop.yield_ceiling?.quantity ?? 300,
      yieldUnit: cropId === 'potato' ? 'cwt' : 't',
      valuation: {
        kind: 'annual',
        referencePriceCentsPerUnit: crop.base_price?.amount_cents ?? 1200,
        harvestCostCentsPerUnit: 0,
        expectedCutsPerYear: 1,
        standLifeYears: 1,
        establishmentCostCentsPerAcre: 0,
      },
    }),
    stage: 'mature',
    gddAccrued: crop.gdd.to_maturity_c_days,
    cumulativeQuality: 0.9,
    ...overrides,
  };
}

function zonedRootState(
  cropId: 'potato' | 'sugar_beet',
  stand: CropStand,
): FarmState {
  const starting = base();
  const field = starting.fields[0];
  if (field === undefined) throw new Error('missing starting field');
  return {
    ...starting,
    workOrders: [],
    fields: [
      {
        ...field,
        stoneLoad: 0,
        compaction: 0,
        cropQuality: { cropId, blightPressure: 0 },
        zones: [
          {
            id: 'Z-01',
            acres: field.acres,
            standStatus: 'active' as const,
            cropStand: stand,
          },
        ],
        zoneSoils: { 'Z-01': field.soil },
        zoneHistories: {},
        fieldHistory: [],
      },
    ],
    machinery: { ...starting.machinery, machines: [] },
  };
}

function settleRootZone(
  state: FarmState,
  cropId: 'potato' | 'sugar_beet',
  stand: CropStand,
): ZonedHarvestSettlement {
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing starting field');
  const zone = field.zones?.[0] as ZoneWithCrop | undefined;
  if (zone?.cropStand === undefined) throw new Error('missing zone stand');
  return settleZonedHarvest({
    state,
    order: {
      id: 'WO-ROOT-V6-HARVEST',
      operation: 'harvest',
      fieldId: field.id,
      acres: zone.acres,
      zones: [{ id: zone.id, acres: zone.acres }],
      machineId: null,
      effectData: { kind: 'harvest_crop', cropId },
      status: 'complete',
    } as unknown as WorkOrderState,
    field,
    zone,
    stand,
    crop: catalogCrop(cropId),
    acres: zone.acres,
    referencePriceCentsPerUnit:
      catalogCrop(cropId).base_price?.amount_cents ?? 1200,
    clock: CLOCK,
    seed: '1',
  });
}

describe('root storage tool schema admits documented root arguments', () => {
  test('store_root_crop accepts clampCondition and clampHoldDays', () => {
    const tool = findTool('store_root_crop');
    if (tool === undefined) throw new Error('store_root_crop tool missing');
    const validation = validateToolArgs(tool, {
      lotId: 'L-ROOT-V6',
      clampCondition: 'warm',
      clampHoldDays: 14,
    });
    expect(validation.ok).toBe(true);
  });
});

describe('F24-02 root storage dock does not double-charge the shrunk quantity', () => {
  test('settled loss remainder is deducted but clamp/rot docks still charge once', () => {
    expect(
      rootStorageSettlementDock({
        storageLossPct: 0.1,
        settledLossPct: 0.1,
      }),
    ).toBe(0);
    expect(rootStorageSettlementDock({ storageLossPct: 0.1 })).toBeCloseTo(0.1);
    expect(
      rootStorageSettlementDock({
        storageLossPct: 0.1,
        settledLossPct: 0.1,
        clampCondition: 'frozen',
      }),
    ).toBeCloseTo(0.1);
  });
});

describe('F24-03 / F24-04 potato contract guidance and registered recovery tool', () => {
  test('get_crop_guide marks potato as a strict contract crop and names the real tool', () => {
    const result = invoke('get_crop_guide', base(), { crop: 'potato' });
    const guide = dataOf(result)['cropGuide'] as {
      rootContractTerms?: {
        strictContractSale?: boolean;
        enablingTool?: string;
        note?: string;
      };
    };
    expect(guide.rootContractTerms?.strictContractSale).toBe(true);
    expect(guide.rootContractTerms?.note).toContain('NO_CONTRACT');
    expect(guide.rootContractTerms?.enablingTool).toBe(
      'sign_marketing_contract',
    );
    expect(
      validateRegisteredToolReference(
        guide.rootContractTerms?.enablingTool ?? '',
      ).ok,
    ).toBe(true);
  });

  test('potato sale refusal names a registered enabling tool', () => {
    const refusal = contractSaleRefusal({ contracts: [], cropId: 'potato' });
    expect(refusal?.code).toBe('NO_CONTRACT');
    expect(refusal?.enablingTool).toBe('sign_marketing_contract');
    expect(validateRegisteredToolReference('sign_marketing_contract').ok).toBe(
      true,
    );
  });
});

describe('F24-05 sugar-beet quality premium reaches settlement', () => {
  test('a persisted state-derived factor above 1 pays the premium while sample grade keeps its discount', () => {
    const high = settledLotPriceCents({
      cropId: 'sugar_beet',
      quantity: 100,
      valueCents: 576_000,
      settledValueFactor: 1.2,
      stateDerivedValueFactor: true,
      basePriceCentsPerUnit: 4_800,
      marketPriceCentsPerUnit: 4_800,
      grade: 'US No. 1',
      hasStateSignedBuyer: true,
    });
    expect(high.priceCentsPerUnit).toBe(5_760);

    const sample = settledLotPriceCents({
      cropId: 'sugar_beet',
      quantity: 100,
      valueCents: 576_000,
      settledValueFactor: 1.2,
      stateDerivedValueFactor: true,
      basePriceCentsPerUnit: 4_800,
      marketPriceCentsPerUnit: 4_800,
      grade: 'sample',
      hasStateSignedBuyer: true,
    });
    expect(sample.priceCentsPerUnit).toBe(4_896);
  });

  test('lotQualityPricingInputs forwards the persisted factor as state-derived', () => {
    const inputs = lotQualityPricingInputs(
      {
        id: 'L-BEET',
        productId: 'sugar_beet',
        settledValueFactor: 1.2,
      },
      true,
    );
    expect(inputs.settledValueFactor).toBe(1.2);
    expect(inputs.stateDerivedValueFactor).toBe(true);
  });

  test('the zoned root harvest settlement publishes the state-derived factor', () => {
    const stand = rootStand('sugar_beet');
    const settlement = settleRootZone(
      zonedRootState('sugar_beet', stand),
      'sugar_beet',
      stand,
    );
    expect(settlement.settledValueFactor).toBe(settlement.valueFactor);
  });

  test('harvestToInventory persists the state-derived factor on the lot', () => {
    const lot = harvestToInventory({
      id: 'L-BEET-HARVEST',
      cropId: 'sugar_beet',
      unit: 't',
      harvestedQuantity: 100,
      valueCentsPerUnit: 5_760,
      settledValueFactor: 1.2,
      handlingClass: 'root',
    });
    expect(lot.settledValueFactor).toBe(1.2);
    expect(lot.valueCents).toBe(576_000);
  });

  test('harvestZone stamps the factor on the zoned root lot', () => {
    const stand = rootStand('sugar_beet');
    const state = zonedRootState('sugar_beet', stand);
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const zones = field.zones ?? [];
    const result = harvestZone(zones, {
      fieldId: field.id,
      zoneId: 'Z-01',
      day: CLOCK.day,
      yearIndex: CLOCK.yearIndex,
      referencePriceCentsPerUnit: 4_800,
      valueFactor: 1.2,
      settledValueFactor: 1.2,
      storageQuality: {
        cropId: 'sugar_beet',
        handlingClass: 'root',
        storability: 0.9,
        storageLossPct: 0,
        storedYearIndex: 0,
        storedDay: CLOCK.day,
      },
    });
    expect(result.lot.settledValueFactor).toBe(1.2);
  });
});

describe('F24-07 root storage shrink posts a realized ledger loss', () => {
  test('a root-lot night shrink posts storage/inventory in marketRealizedLoss', () => {
    const state = withLot(base(), rootLot());
    const clock = {
      ...state.clock,
      yearIndex: 0,
      day: 20,
      phase: 'night' as const,
    };
    const next = postRootStorageRealizedLoss(state, clock, 12_345);
    expect(next.ledger.postings.length).toBe(state.ledger.postings.length + 1);
    expect(marketRealizedLossObservation(next).storageLossCents).toBe(12_345);
    const posting = next.ledger.postings.at(-1);
    expect(
      posting?.entries.find((entry) => entry.accountId === 'losses'),
    ).toMatchObject({ direction: 'debit', amountCents: 12_345 });
    expect(
      posting?.entries.find((entry) => entry.accountId === 'inventory'),
    ).toMatchObject({ direction: 'credit', amountCents: 12_345 });
  });

  test('agronomy Night posts the root frost/storage shrink through the live tick', async () => {
    const created = await createRun({ seed: '1', catalog });
    const day = 276;
    const clock = {
      ...created.state.clock,
      yearIndex: 0,
      day,
      phase: 'morning' as const,
      ticks: (day - 1) * 4,
    };
    const lot = rootLot({
      quantity: 1_000,
      valueCents: 1_200_000,
      storageQuality: {
        ...rootQuality(),
        storedDay: day,
      },
    });
    const session = createSession({
      ...created,
      state: {
        ...created.state,
        clock,
        inventory: [...created.state.inventory, lot],
      },
    });
    const stored = await invokeTool(session, 'store_root_crop', {
      lotId: lot.id,
      temperatureC: 7,
      relativeHumidityPct: 92,
    });
    expect(stored.ok).toBe(true);
    await invokeTool(session, 'end_phase', {});
    await invokeTool(session, 'end_phase', {});
    await invokeTool(session, 'end_phase', {});
    expect(
      marketRealizedLossObservation(session.run.state).storageLossCents,
    ).toBeGreaterThan(0);
    expect(
      session.run.state.ledger.postings.some((posting) =>
        posting.onceKey?.includes('market-realized-loss:storage:root:'),
      ),
    ).toBe(true);
    expect(session.harnessErrors).toHaveLength(0);
  }, 30_000);
});

describe('F24-08 get_crop_guide omits grain drying fields for roots', () => {
  test('potato and sugar beet report null moisture/drying gates while corn keeps them', () => {
    for (const cropId of ['potato', 'sugar_beet']) {
      const guide = dataOf(invoke('get_crop_guide', base(), { crop: cropId }))[
        'cropGuide'
      ] as {
        safeStorageMoisturePct?: number | null;
        maxDryingAirTempC?: number | null;
      };
      expect(guide.safeStorageMoisturePct).toBeNull();
      expect(guide.maxDryingAirTempC).toBeNull();
    }
    const corn = dataOf(invoke('get_crop_guide', base(), { crop: 'corn' }))[
      'cropGuide'
    ] as {
      safeStorageMoisturePct?: number | null;
      maxDryingAirTempC?: number | null;
    };
    expect(corn.safeStorageMoisturePct).toBe(15);
    expect(corn.maxDryingAirTempC).toBe(60);
  });
});

describe('F24-09 root lots carry handlingClass and handle mismatches fail closed', () => {
  test('both root harvest overlays stamp handlingClass root', () => {
    const field = base().fields[0];
    if (field === undefined) throw new Error('missing starting field');
    for (const cropId of ['potato', 'sugar_beet'] as const) {
      const stand = rootStand(cropId);
      const overlay = harvestQualityOverlay({
        cropId,
        stand,
        field: { ...field, cropStand: stand },
        daysDelayed: 0,
        yearIndex: 0,
        day: 280,
      });
      expect(overlay.quality?.handlingClass).toBe('root');
    }
  });

  test('grain grade aging skips a root handling class regardless of unit', () => {
    const rootClassBuLot = {
      ...rootLot({ unit: 'bu', productId: 'barley' }),
      storageQuality: {
        ...rootQuality(),
        handlingClass: 'root' as const,
      },
    };
    const next = ageStoredGrainGradesNight([rootClassBuLot], {
      ...base().clock,
      yearIndex: 0,
      day: 300,
      phase: 'night',
    });
    expect(next[0]).toBe(rootClassBuLot);
  });

  test('store_root_crop rejects a root lot with a mismatched handling class', () => {
    const state = withStructure(
      withLot(base(), {
        ...rootLot(),
        storageQuality: {
          ...rootQuality(),
          handlingClass: 'produce',
        },
      }),
      cellar('C-1'),
    );
    const result = invoke('store_root_crop', state, {
      lotId: 'L-ROOT-V6',
      structureId: 'C-1',
    });
    expect(result.code).toBe('VALIDATION_ERROR');
    expect(result.data['handlingClass']).toBe('produce');
  });
});

describe('F24-10 / F24-11 / F24-12 / F24-13 / F24-15 preserved root-storage contracts', () => {
  test('direct channel unit and auto-created capacity are tight-fit', () => {
    const channel = catalog.markets.channels.find(
      (candidate) => candidate.id === 'direct_csa',
    );
    expect(channelSaleUnit(channel, 'potato')).toBe('cwt');

    const stored = invoke('store_root_crop', withLot(base(), rootLot()), {
      lotId: 'L-ROOT-V6',
    });
    expect(stored.code).toBe('OK');
    const structureId = String(stored.data['structureId']);
    const structure = stored.state.structures.find(
      (candidate) => candidate.id === structureId,
    );
    expect(structure?.capacity).toBe(1_100);
  });

  test('store_root_crop derives the default clamp hold from the catalog holding window', () => {
    const state = withStructure(withLot(base(), rootLot()), cellar('C-1'));
    const stored = invoke('store_root_crop', state, {
      lotId: 'L-ROOT-V6',
      structureId: 'C-1',
    });
    expect(stored.code).toBe('OK');
    expect(stored.data['clampHoldDays']).toBe(rootHoldingDays('potato').days);
  });

  test('monthly structure wear lowers a root store condition so the Night factor rises', () => {
    const state = withStructure(base(), cellar('C-WEAR', 100));
    const worn = structuresWearNight(
      { ...state, clock: { ...state.clock, yearIndex: 0, day: 30 } },
      {
        clock: { ...state.clock, yearIndex: 0, day: 30, phase: 'night' },
        seed: SEED,
        inspectionProbability: 0,
      },
    );
    const structure = worn.structures.find((s) => s.id === 'C-WEAR');
    expect(structure?.condition).toBeLessThan(100);
    expect(rootStructureConditionFactor(100)).toBe(1);
    expect(
      rootStructureConditionFactor(structure?.condition ?? 100),
    ).toBeGreaterThan(1);
  });

  test('standard delivery enforcement stays state-derived and cannot be disabled by a caller', () => {
    const state = base();
    expect(deliveryEnforcementEnabled(state)).toBe(true);
    expect(deliveryEnforcementEnabled(state, false)).toBe(true);
    const observation = buildObservation(state, { seed: SEED });
    expect(observation.sales?.deliveryEnforcementEnabled).toBe(true);
  });
});
