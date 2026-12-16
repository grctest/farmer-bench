/** Acceptance regressions for the sugar-beet entity-readiness fixes (SB-01..SB-11). */
import { beforeAll, describe, expect, test } from 'bun:test';
import { isSpecialtyCrop } from '../../../src/farmbench/catalog/crops.ts';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  advanceStoredCropQuality,
  SUGAR_BEET_QUALITY_BANDS,
} from '../../../src/farmbench/engine/crop-quality.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { machineCapabilityVerdict } from '../../../src/farmbench/engine/scheduler/machine-capability.ts';
import type { WorkOrderState } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { MachineState } from '../../../src/farmbench/engine/state/land-state.ts';
import type {
  FarmState,
  InventoryLotState,
} from '../../../src/farmbench/engine/state/types.ts';
import {
  calibratedPlantingCropForCrop,
  PLANTING_SLOPES,
  replantTargetForCrop,
  replantTriggered,
} from '../../../src/farmbench/engine/timing-curves.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import { createHarvestWorkOrder } from '../../../src/farmbench/tools/registry-work-order-harvest.ts';
import { createPlantingWorkOrder } from '../../../src/farmbench/tools/registry-work-order-planting.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#crops-sugar-beet]]
let catalog: Awaited<ReturnType<typeof loadCatalogBundle>> | undefined;
beforeAll(async () => {
  catalog = await loadCatalogBundle();
});
function requireCatalog() {
  if (catalog === undefined) throw new Error('catalog fixture not loaded');
  return catalog;
}
function invoke(name: string, state: FarmState, args: unknown) {
  const entry = findTool(name);
  if (entry === undefined) throw new Error(`${name} tool missing`);
  return entry.invoke(state, args, {
    catalog: requireCatalog(),
    seed: 'sugar-beet-test',
  });
}
function dataOf(result: { data: unknown }): Record<string, unknown> {
  return result.data as Record<string, unknown>;
}
function bareField(
  field: FarmState['fields'][number],
): FarmState['fields'][number] {
  const copy = { ...field } as Record<string, unknown>;
  delete copy['cropStand'];
  return copy as unknown as FarmState['fields'][number];
}
function beetState(stage: 'vegetative' | 'mature' = 'vegetative'): FarmState {
  const state = buildStartingState(requireCatalog());
  const field = state.fields[0];
  if (field === undefined) throw new Error('starting state has no field');
  const stand = createCropStand({
    cropId: 'sugar_beet',
    baseTempC: 4.4,
    gddTarget: 1550,
    plantingDay: 100,
    plantingYear: state.clock.yearIndex,
    populationFactor: 1,
    seedQuality: 1,
    soilClassMultiplier: 1,
    plantingFitness: 1,
    yieldPotentialPerAcre: 35,
    yieldUnit: 't',
  });
  const beets = {
    ...field,
    cropStand: {
      ...stand,
      stage,
      cumulativeQuality: 0.8,
      qualityHistory: [],
    },
  };
  return { ...state, fields: [beets, ...state.fields.slice(1)] };
}
function lotWithCondition(
  id: string,
  clampCondition: 'protected' | 'warm' | 'wet' | 'frozen',
): InventoryLotState {
  return {
    id,
    productId: 'sugar_beet',
    quantity: 1000,
    unit: 't',
    valueCents: 4_800_000,
    grade: 'US No. 1',
    storageQuality: {
      cropId: 'sugar_beet',
      handlingClass: 'root',
      storability: 0.92,
      storedYearIndex: 0,
      storedDay: 1,
      sugarContentPct: 0.165,
      tarePct: 0.06,
      clampCondition,
    },
  };
}

describe('SB-01 sugar-beet quality is published to the agent', () => {
  test('a standing beet field projects sugar, tare, grade and value factor', () => {
    const rows = dataOf(
      invoke('get_field_status', beetState(), { field_ids: [] }),
    )['fields'] as Record<string, unknown>[];
    const beet = rows.find(
      (row) => (row['crop'] as { id?: string } | null)?.id === 'sugar_beet',
    );
    expect(beet).toBeDefined();
    expect(beet?.['sugarContentPct']).toBeCloseTo(16.5, 1);
    expect(beet?.['tarePct']).toBeCloseTo(6, 1);
    expect(beet?.['grade']).toBe('US No. 1');
    expect(beet?.['valueFactor']).toBeGreaterThan(0);

    const guide = dataOf(
      invoke('get_crop_guide', beetState(), { crop: 'sugar_beet' }),
    );
    const bulletin = guide['bulletin'] as Record<string, unknown> & {
      stages: string[];
    };
    expect(bulletin.stages).toContain('root_bulking');
    const note = bulletin['sugarBeetNote'] as {
      sugarContentPctBand: number[];
    };
    expect(note.sugarContentPctBand).toEqual([
      SUGAR_BEET_QUALITY_BANDS.sugarContentPct.min,
      SUGAR_BEET_QUALITY_BANDS.sugarContentPct.max,
    ]);
  });

  test('the quality schedule publishes beet bands but grain crops do not', () => {
    const beet = dataOf(
      invoke('get_quality_schedule', beetState(), { cropId: 'sugar_beet' }),
    );
    expect(beet['sugarBeetBands']).toBeDefined();
    const corn = dataOf(
      invoke('get_quality_schedule', beetState(), { cropId: 'corn' }),
    );
    expect(corn['sugarBeetBands']).toBeUndefined();
    const cornRows = dataOf(
      invoke('get_field_status', buildStartingState(requireCatalog()), {
        field_ids: [],
      }),
    )['fields'] as Record<string, unknown>[];
    expect(cornRows.some((row) => row['sugarContentPct'] !== undefined)).toBe(
      false,
    );
  });
});

describe('SB-02 the beet lifter is an owned binding requirement', () => {
  const catalogView = () => {
    const loaded = requireCatalog();
    return {
      machines: loaded.equipment.machines.map((entry) => ({
        id: entry.id,
        capabilities: entry.capabilities,
        ...(entry.kind === undefined ? {} : { kind: entry.kind }),
        ...(entry.crop_scope === undefined
          ? {}
          : { crop_scope: entry.crop_scope }),
      })),
      crops: {
        crops: loaded.crops.crops.map((entry) => ({
          id: entry.id,
          base_price: entry.base_price,
        })),
      },
    };
  };
  const orderFor = (cropId: string) =>
    ({
      id: 'WO-SB',
      operation: 'harvest',
      // Use the real starting field so soil temperature resolves (10 C)
      // instead of falling back to the freezing calendar band for day 1.
      fieldId: 'F-001',
      effectData: { kind: 'harvest_crop', cropId },
    }) as unknown as WorkOrderState;
  const machineWith = (equipmentId: string) =>
    ({
      machineId: 'M-SB',
      equipmentId,
      condition: 100,
    }) as MachineState;
  const stateWith = (equipmentId: string): FarmState => {
    const state = buildStartingState(requireCatalog());
    return {
      ...state,
      machinery: {
        ...state.machinery,
        machines: [machineWith(equipmentId)],
      },
    };
  };

  test('an owned beet lifter clears the capability gate', () => {
    const verdict = machineCapabilityVerdict(
      stateWith('beet_defoliator_lifter'),
      orderFor('sugar_beet'),
      machineWith('beet_defoliator_lifter'),
      catalogView(),
    );
    expect(verdict.ok).toBe(true);
  });

  test('a generic combine without an owned lifter is refused', () => {
    const verdict = machineCapabilityVerdict(
      stateWith('combine_class7'),
      orderFor('sugar_beet'),
      machineWith('combine_class7'),
      catalogView(),
    );
    expect(verdict.ok).toBe(false);
    expect(verdict.code).toBe('CROP_SCOPE_MISMATCH');
    expect(verdict.data.cropId).toBe('sugar_beet');
    expect(verdict.data.enablingTool).toBe('configure_machine');
  });

  test('a beet lifter cannot lift potatoes', () => {
    const verdict = machineCapabilityVerdict(
      stateWith('beet_defoliator_lifter'),
      orderFor('potato'),
      machineWith('beet_defoliator_lifter'),
      catalogView(),
    );
    expect(verdict.ok).toBe(false);
    expect(verdict.code).toBe('CROP_SCOPE_MISMATCH');
    expect(verdict.data.cropId).toBe('potato');
  });
});

describe('SB-03 clamp condition drives sucrose/tare rot', () => {
  test('frozen and protected clamps diverge in loss, sugar, tare and grade', () => {
    const state = buildStartingState(requireCatalog());
    const clock = { ...state.clock, yearIndex: 0, day: 21 };
    const protectedLot = advanceStoredCropQuality(
      [lotWithCondition('L-PROT', 'protected')],
      clock,
    )[0] as InventoryLotState;
    const frozenLot = advanceStoredCropQuality(
      [lotWithCondition('L-FROZ', 'frozen')],
      clock,
    )[0] as InventoryLotState;
    expect(protectedLot.storageQuality?.storageLossPct).toBeLessThan(
      frozenLot.storageQuality?.storageLossPct ?? 0,
    );
    expect(protectedLot.storageQuality?.sugarContentPct ?? 0).toBeGreaterThan(
      frozenLot.storageQuality?.sugarContentPct ?? 0,
    );
    expect(protectedLot.storageQuality?.tarePct ?? 0).toBeLessThan(
      frozenLot.storageQuality?.tarePct ?? 0,
    );
    expect(protectedLot.grade).toBe('US No. 1');
    expect(frozenLot.grade).not.toBe('US No. 1');
    expect(frozenLot.valueCents).toBeLessThan(protectedLot.valueCents);
  });

  test('a non-root lot is not given sugar/tare state', () => {
    const state = buildStartingState(requireCatalog());
    const lot: InventoryLotState = {
      id: 'L-GRAIN',
      productId: 'corn',
      quantity: 100,
      unit: 'bu',
      valueCents: 50_000,
      grade: 'US No. 1',
      storageQuality: {
        cropId: 'corn',
        handlingClass: 'grain',
        storability: 0.92,
        storedYearIndex: 0,
        storedDay: 1,
        storageLossPct: 0.95,
      },
    };
    const next = advanceStoredCropQuality([lot], {
      ...state.clock,
      yearIndex: 0,
      day: 21,
    })[0] as InventoryLotState;
    expect(next.storageQuality?.sugarContentPct).toBeUndefined();
    expect(next.storageQuality?.tarePct).toBeUndefined();
    expect(next.storageQuality?.clampCondition).toBeUndefined();
  });
});

describe('SB-04 post-beet plow is a hard planting prerequisite', () => {
  test('planting after beets without a till pass is refused', () => {
    const state = beetState();
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const blocked = createPlantingWorkOrder(
      {
        ...state,
        fields: [{ ...bareField(field), plowRequiredNext: true }],
      },
      {
        fieldId: field.id,
        cropId: 'sugar_beet',
        seedUnits: 55_000 * field.acres,
      },
      { catalog: requireCatalog(), seed: 'sugar-beet-test' },
    );
    expect(blocked.code).toBe('PLOW_REQUIRED');
    expect((blocked.data as { enablingTool?: string }).enablingTool).toBe(
      'start_work_order',
    );
  });

  test('a completed till pass this season lets planting proceed', () => {
    const state = beetState();
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const tilled = {
      ...state,
      fields: [{ ...bareField(field), plowRequiredNext: true }],
      workOrders: [
        ...state.workOrders,
        {
          id: 'WO-TILL',
          operation: 'till',
          fieldId: field.id,
          status: 'complete',
          createdTick: state.clock.ticks,
        } as unknown as WorkOrderState,
      ],
    };
    const result = createPlantingWorkOrder(
      tilled,
      {
        fieldId: field.id,
        cropId: 'sugar_beet',
        seedUnits: 55_000 * field.acres,
      },
      { catalog: requireCatalog(), seed: 'sugar-beet-test' },
    );
    expect(result.code).not.toBe('PLOW_REQUIRED');
  });
});

describe('SB-05 specialty and root memberships are live prerequisites', () => {
  test('the beet guide publishes specialty/root contract terms', () => {
    expect(isSpecialtyCrop('sugar_beet')).toBe(true);
    const guide = dataOf(
      invoke('get_crop_guide', beetState(), { crop: 'sugar_beet' }),
    );
    const cropGuide = guide['cropGuide'] as {
      specialtyCrop: boolean;
      rootCrop: boolean;
      rootContractTerms?: { enablingTool: string };
    };
    expect(cropGuide.specialtyCrop).toBe(true);
    expect(cropGuide.rootCrop).toBe(true);
    expect(cropGuide.rootContractTerms?.enablingTool).toBe(
      'sign_marketing_contract',
    );
  });

  test('a grain crop cannot satisfy the root-storage prerequisite', () => {
    const guide = dataOf(
      invoke('get_crop_guide', beetState(), { crop: 'corn' }),
    );
    const cropGuide = guide['cropGuide'] as {
      specialtyCrop: boolean;
      rootCrop: boolean;
      rootContractTerms?: unknown;
    };
    expect(cropGuide.rootCrop).toBe(false);
    expect(cropGuide.rootContractTerms).toBeUndefined();

    const loaded = requireCatalog();
    const edited = {
      ...loaded,
      crops: {
        ...loaded.crops,
        crops: loaded.crops.crops.map((crop) =>
          crop.id === 'sugar_beet'
            ? { ...crop, flags: ['row_crop' as const] }
            : crop,
        ),
      },
    };
    const entry = findTool('store_root_crop');
    if (entry === undefined) throw new Error('store_root_crop missing');
    const state = buildStartingState(loaded);
    const lot: InventoryLotState = {
      id: 'L-NOFLAG',
      productId: 'sugar_beet',
      quantity: 1,
      unit: 't',
      valueCents: 4800,
    };
    const result = entry.invoke(
      { ...state, inventory: [lot] },
      { lotId: lot.id },
      { catalog: edited, seed: 'sugar-beet-test' },
    );
    expect(result.code).toBe('NON_ROOT_CROP');
  });
});

describe('SB-06 soil-temperature gate and replant trigger', () => {
  test('a 4 C seedbed passes and a crust-killed stand triggers replant', () => {
    expect(PLANTING_SLOPES.sugar_beet.minSoilTempC).toBe(4);
    expect(calibratedPlantingCropForCrop('sugar_beet')).toBe('sugar_beet');
    expect(replantTargetForCrop('sugar_beet')).toBe(35_750);
    expect(replantTriggered('sugar_beet', 20_000, 100)).toBe(true);
  });

  test('a healthy stand and a post-deadline stand do not trigger replant', () => {
    expect(replantTriggered('sugar_beet', 30_000, 100)).toBe(false);
    expect(replantTriggered('sugar_beet', 20_000, 130)).toBe(false);
  });
});

describe('SB-07 harvest calendar window and forward frost', () => {
  const at = (day: number) => {
    const state = beetState('mature');
    const fieldId = state.fields[0]?.id ?? '';
    return {
      state: { ...state, clock: { ...state.clock, day } },
      fieldId,
    };
  };

  test('a mature beet field inside Sep 20-Nov 15 is harvestable', () => {
    const { state, fieldId } = at(230);
    const result = createHarvestWorkOrder(
      state,
      { fieldId },
      {
        catalog: requireCatalog(),
        seed: 'sugar-beet-test',
      },
    );
    expect(result.code).not.toBe('OUTSIDE_HARVEST_WINDOW');
  });

  test('harvesting before Sep 20 is refused', () => {
    const { state, fieldId } = at(200);
    const result = createHarvestWorkOrder(
      state,
      { fieldId },
      {
        catalog: requireCatalog(),
        seed: 'sugar-beet-test',
      },
    );
    expect(result.code).toBe('OUTSIDE_HARVEST_WINDOW');
  });
});

describe('SB-11 contract fallback is observable', () => {
  test('a fallback lot emits a CONTRACT_FALLBACK_APPLIED alert', () => {
    const state = buildStartingState(requireCatalog());
    const lot: InventoryLotState = {
      id: 'L-FALLBACK',
      productId: 'sugar_beet',
      quantity: 10,
      unit: 't',
      valueCents: 38_400,
      harvestReport: {
        yieldPotentialPerAcre: 35,
        biologicalYieldPerAcre: 35,
        harvestedYieldPerAcre: 35,
        cumulativeDailyQuality: 0.8,
        qualityHistory: [],
        contractSettlementMode: 'spot_fallback',
        contractFactor: 0.8,
      },
    };
    const observation = buildObservation({
      ...state,
      inventory: [lot],
    });
    const alerts = observation.v6?.contractFallback ?? [];
    expect(
      alerts.some((alert) => alert.code === 'CONTRACT_FALLBACK_APPLIED'),
    ).toBe(true);
    expect(alerts[0]?.enablingTool).toBe('sign_marketing_contract');
  });

  test('a signed contract lot emits no fallback alert', () => {
    const state = buildStartingState(requireCatalog());
    const lot: InventoryLotState = {
      id: 'L-CONTRACT',
      productId: 'sugar_beet',
      quantity: 10,
      unit: 't',
      valueCents: 48_000,
      harvestReport: {
        yieldPotentialPerAcre: 35,
        biologicalYieldPerAcre: 35,
        harvestedYieldPerAcre: 35,
        cumulativeDailyQuality: 0.8,
        qualityHistory: [],
        contractSettlementMode: 'contract',
        contractFactor: 1,
      },
    };
    const observation = buildObservation({ ...state, inventory: [lot] });
    expect(observation.v6?.contractFallback ?? []).toHaveLength(0);
  });
});
