/** Regression coverage for the agent-readiness v6 flower-zone specialist findings (FZ-01..FZ-15). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import {
  PHASES_PER_DAY,
  runDayFromCalendarDate,
} from '../../src/farmbench/core/calendar.ts';
import { clockAtTick } from '../../src/farmbench/engine/clock.ts';
import {
  applyZoneDECommit,
  recordZoneHarvestSkip,
  zoneHarvestCommitBlock,
} from '../../src/farmbench/engine/crop-zone-commit.ts';
import { createFieldZones } from '../../src/farmbench/engine/field-zones.ts';
import {
  createFlowerCuttingState,
  FLOWER_HANDLING_CLASS,
  FLOWER_SALE_UNIT,
  type FlowerCutWindow,
} from '../../src/farmbench/engine/flower-contract.ts';
import { flowerEnterpriseBudget } from '../../src/farmbench/engine/flower-enterprise.ts';
import { buildFlowerCoolerStructure } from '../../src/farmbench/engine/infrastructure-assets.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import { environmentalReadinessAlerts } from '../../src/farmbench/engine/observe-alerts.ts';
import { createCropStand } from '../../src/farmbench/engine/phenology.ts';
import {
  buildPostharvestLine,
  processHarvestLot,
} from '../../src/farmbench/engine/postharvest.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { buildZoneAlerts } from '../../src/farmbench/engine/zone-observability.ts';
import { advancedSystemsToolEntries } from '../../src/farmbench/tools/registry/advanced-systems.ts';
import { marketChannelsToolEntries } from '../../src/farmbench/tools/registry/market-channels.ts';
import { observabilityToolEntries } from '../../src/farmbench/tools/registry/observability.ts';
import { storageToolEntries } from '../../src/farmbench/tools/registry/storage.ts';
import type { OrderedToolDefinition } from '../../src/farmbench/tools/registry-types.ts';

const catalog = await loadCatalogBundle();
const cutDay = runDayFromCalendarDate(6, 10);
const cutClock = clockAtTick((cutDay - 1) * PHASES_PER_DAY);

function flowerCrop() {
  const found = catalog.crops.crops.find((item) => item.id === 'cut_flowers');
  if (found === undefined) throw new Error('missing cut_flowers catalog row');
  return found;
}

function flowerStand(overrides: Record<string, unknown> = {}) {
  const crop = flowerCrop();
  return {
    ...createCropStand({
      cropId: 'cut_flowers',
      baseTempC: 5,
      upperTempC: 30,
      gddTarget: 650,
      plantingDay: 1,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: 6_000,
      yieldUnit: FLOWER_SALE_UNIT,
      valuation: {
        kind: 'annual' as const,
        referencePriceCentsPerUnit: 650,
        harvestCostCentsPerUnit: 50,
        expectedCutsPerYear: 4,
        standLifeYears: 1,
        establishmentCostCentsPerAcre: 0,
      },
    }),
    stage: 'flowering' as const,
    gddAccrued: 650,
    biologicalYieldPerAcre: 6_000,
    flowerCutting: createFlowerCuttingState({
      expectedCutsPerYear: crop.cutting?.expected_cuts_per_year ?? 4,
      windows: (crop.cutting?.windows ?? []) as readonly FlowerCutWindow[],
      yearIndex: 0,
      day: cutDay,
    }),
    ...overrides,
  };
}

function zonedFlowerState(
  options: {
    readonly cutsThisYear?: [number, number];
    readonly stage?: 'flowering' | 'planted';
  } = {},
): FarmState {
  const base = buildStartingState(catalog);
  const field = base.fields[0];
  if (field === undefined) throw new Error('missing opening field');
  const makeStand = (cutsValue: number) => {
    const stand = flowerStand({
      ...(options.stage === 'planted'
        ? {
            stage: 'planted' as const,
            gddAccrued: 0,
            biologicalYieldPerAcre: 0,
          }
        : {}),
    });
    return {
      ...stand,
      flowerCutting: {
        ...stand.flowerCutting,
        cutsThisYear: cutsValue,
      },
    };
  };
  const zoneCuts = options.cutsThisYear ?? [0, 0];
  const state: FarmState = {
    ...base,
    clock: cutClock,
    fields: [
      {
        ...field,
        acres: 1,
        zones: [
          {
            id: 'Z-01',
            acres: 0.5,
            standStatus: 'active' as const,
            cropId: 'cut_flowers',
            cropStand: makeStand(zoneCuts[0]),
          },
          {
            id: 'Z-02',
            acres: 0.5,
            standStatus: 'active' as const,
            cropId: 'cut_flowers',
            cropStand: makeStand(zoneCuts[1]),
          },
        ],
        zoneSoils: {},
        zoneHistories: {},
        fieldHistory: [],
      },
    ],
  };
  return buildFlowerCoolerStructure(state, { clock: state.clock });
}

function harvestOrder(state: FarmState) {
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing field');
  return {
    id: 'WO-FZ-HARVEST',
    operation: 'harvest',
    fieldId: field.id,
    acres: 1,
    zones: [
      { id: 'Z-01', acres: 0.5 },
      { id: 'Z-02', acres: 0.5 },
    ],
    machineId: null,
    operatorId: null,
    status: 'complete',
    effectData: { kind: 'harvest_crop', cropId: 'cut_flowers' },
  } as unknown as Parameters<typeof applyZoneDECommit>[1];
}

function invoke(
  entries: readonly OrderedToolDefinition[],
  name: string,
  state: FarmState,
  args: unknown,
) {
  const entry = entries.find((candidate) => candidate.tool.name === name);
  if (entry === undefined) throw new Error(`missing ${name}`);
  return entry.tool.invoke(state, args, { catalog });
}

describe('FZ-01 zoned cut hold and sale', () => {
  test('a zoned flower cut can be partially held and sold through florist_direct', () => {
    const state = zonedFlowerState();
    const order = harvestOrder(state);
    const settled = applyZoneDECommit(
      state,
      order,
      'Z-01',
      state.clock,
      catalog.crops,
    );
    const lot = settled.inventory.find(
      (candidate) =>
        candidate.zoneId === 'Z-01' && candidate.productId === 'cut_flowers',
    );
    if (lot === undefined) throw new Error('missing zoned flower lot');
    const partial = Math.min(100, lot.quantity);
    const held = invoke(storageToolEntries, 'manage_storage', settled, {
      action: 'hold_flowers',
      lotId: lot.id,
      quantity: partial,
    });
    expect(held.code).toBe('OK');
    const heldLotId = (held.data as Record<string, unknown>)[
      'heldLotId'
    ] as string;
    expect(heldLotId.length).toBeGreaterThan(0);
    const sale = invoke(marketChannelsToolEntries, 'sell_direct', held.state, {
      channel: 'florist_direct',
      crop: 'cut_flowers',
      quantity: partial,
      lotId: heldLotId,
    });
    expect(sale.code).toBe('OK');
  });
});

describe('FZ-04 zoned harvest cooler stamp and planter parity', () => {
  test('a zoned flower lot does not stamp cooler setpoints before hold_flowers', () => {
    const state = zonedFlowerState();
    const order = harvestOrder(state);
    const settled = applyZoneDECommit(
      state,
      order,
      'Z-01',
      state.clock,
      catalog.crops,
    );
    const lot = settled.inventory.find(
      (candidate) =>
        candidate.zoneId === 'Z-01' && candidate.productId === 'cut_flowers',
    );
    expect(lot?.storageQuality?.holdingTempC).toBeUndefined();
    expect(lot?.storageQuality?.holdingRhPct).toBeUndefined();
  });

  test('the zoned planting commit persists planter population, depth and down-force', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing field');
    const zone = field.zones?.[0];
    if (zone === undefined) throw new Error('missing opening zone');
    const { cropStand: _stand, ...fallowZone } = zone;
    void _stand;
    const state: FarmState = {
      ...base,
      fields: [
        {
          ...field,
          zones: [
            { ...fallowZone, standStatus: 'fallow' as const },
            ...(field.zones ?? [])
              .slice(1)
              .map((row) => ({ ...row, standStatus: 'fallow' as const })),
          ],
        },
      ],
    };
    const order = {
      id: 'WO-FZ-PLANT',
      operation: 'plant',
      fieldId: field.id,
      acres: zone.acres,
      status: 'active',
      zones: [{ id: zone.id, acres: zone.acres }],
      effectData: {
        kind: 'plant_crop',
        cropId: 'corn',
        seedUnits: 25_000 * zone.acres,
        targetPopulationPerAcre: 25_000,
        planterDepthIn: 2,
        downForcePsi: 90,
      },
    } as unknown as Parameters<typeof applyZoneDECommit>[1];
    const next = applyZoneDECommit(
      state,
      order,
      zone.id,
      state.clock,
      catalog.crops,
    );
    const planted = next.fields[0]?.zones?.find(
      (row) => row.id === zone.id,
    )?.cropStand;
    expect(planted?.targetPlantsPerAcre).toBe(25_000);
    expect(planted?.planterDepthIn).toBe(2);
    expect(planted?.downForcePsi).toBe(90);
  });
});

describe('FZ-05 flower enterprise budget cut count', () => {
  test('two zones cut four times each reports cutCount 8', () => {
    const base = buildStartingState(catalog);
    const postings = Array.from({ length: 8 }, (_, index) => {
      const zoneId = index % 2 === 0 ? 'Z-01' : 'Z-02';
      const cut = Math.floor(index / 2) + 1;
      return {
        key: `cut_flowers:0:${cut}:F-001:${zoneId}`,
        cropId: 'cut_flowers',
        yearIndex: 0,
        cut,
        workerId: 'W-1',
        hours: 1,
        payCents: 1_000,
        bunches: 1_000,
      };
    });
    const state: FarmState = {
      ...base,
      extendedSystems: {
        ...base.extendedSystems,
        flowerCutLabour: { postings },
      },
    };
    const budget = flowerEnterpriseBudget(state, 'cut_flowers', 0);
    expect(budget?.cutCount).toBe(8);
    expect(budget?.costPerCutCents).toBe(
      Math.round((budget?.costCents ?? 0) / 8),
    );
  });

  test('a whole-field flower stand with four cuts still reports cutCount 4', () => {
    const base = buildStartingState(catalog);
    const postings = Array.from({ length: 4 }, (_, index) => ({
      key: `cut_flowers:0:${index + 1}:F-001`,
      cropId: 'cut_flowers',
      yearIndex: 0,
      cut: index + 1,
      workerId: 'W-1',
      hours: 1,
      payCents: 1_000,
      bunches: 1_000,
    }));
    const state: FarmState = {
      ...base,
      extendedSystems: {
        ...base.extendedSystems,
        flowerCutLabour: { postings },
      },
    };
    expect(flowerEnterpriseBudget(state, 'cut_flowers', 0)?.cutCount).toBe(4);
  });
});

describe('FZ-06/FZ-07 repeat-cut parity and unready commit', () => {
  test('zones at equal cut counts pass; a trailing zone without a skip record fails', () => {
    const equal = zonedFlowerState({ cutsThisYear: [1, 1] });
    expect(() => assertStateInvariants(equal)).not.toThrow();
    const diverged = zonedFlowerState({ cutsThisYear: [2, 1] });
    expect(() => assertStateInvariants(diverged)).toThrow(/parity mismatch/);
    const skipped = recordZoneHarvestSkip(
      diverged,
      'F-001',
      'Z-02',
      'ZONE_NOT_MATURE',
      'weather',
    );
    expect(() => assertStateInvariants(skipped)).not.toThrow();
  });

  test('a zone that becomes unready at commit produces a coded notice with an enabling tool', () => {
    const state = zonedFlowerState({ stage: 'planted' });
    const order = harvestOrder(state);
    const blocked = zoneHarvestCommitBlock(state, order, 'Z-01', state.clock);
    expect(blocked?.code).toBe('ZONE_NOT_MATURE');
    expect(blocked?.enablingTool).toBe('get_zone_detail');
    const before = state.inventory.filter(
      (lot) => lot.productId === 'cut_flowers',
    ).length;
    const after = applyZoneDECommit(
      state,
      order,
      'Z-01',
      state.clock,
      catalog.crops,
    );
    const notice = after.notices.find(
      (entry) => entry.code === 'ZONE_NOT_MATURE',
    );
    expect(notice?.enablingTool).toBe('get_zone_detail');
    expect(
      after.inventory.filter((lot) => lot.productId === 'cut_flowers').length,
    ).toBe(before);
  });
});

describe('FZ-08 per-zone cut counter and grade in zone reads', () => {
  test('get_zone_detail, get_field_status and the observation publish the cut ledger', () => {
    const state = zonedFlowerState({ cutsThisYear: [1, 0] });
    const detail = invoke(observabilityToolEntries, 'get_zone_detail', state, {
      zoneId: 'Z-01',
      fieldId: 'F-001',
    });
    expect(detail.code).toBe('OK');
    expect(
      (detail.data as Record<string, unknown>)['flowerCutting'],
    ).toMatchObject({
      cutCount: 1,
      expectedCuts: 4,
    });
    const status = invoke(observabilityToolEntries, 'get_field_status', state, {
      fieldId: 'F-001',
    });
    expect(status.code).toBe('OK');
    const statusField = (
      (status.data as Record<string, unknown>)['fields'] as readonly Record<
        string,
        unknown
      >[]
    )[0];
    const zoneRow = (
      statusField?.['zones'] as readonly Record<string, unknown>[] | undefined
    )?.[0];
    expect(zoneRow?.['flowerCutting']).toMatchObject({ cutCount: 1 });
    const observation = buildObservation(state, { catalog });
    const obsField = observation.fields.find((entry) => entry.id === 'F-001');
    const obsZone = obsField?.zones?.find((entry) => entry.id === 'Z-01');
    expect(obsZone?.flowerCutting).toMatchObject({ cutCount: 1 });
  });

  test('FLOWER_CUT_STATUS uses the persisted cut counter even with no lots on hand', () => {
    const state = zonedFlowerState({ cutsThisYear: [2, 0] });
    const alerts = buildZoneAlerts(state);
    const alert = alerts.find(
      (entry) => entry.type === 'FLOWER_CUT_STATUS' && entry.zoneId === 'Z-01',
    );
    expect(alert?.cutCount).toBe(2);
  });
});

describe('FZ-09 zone redefinition guard and lot provenance invariant', () => {
  test('redefining over an active stand is refused', () => {
    const state = zonedFlowerState();
    expect(() =>
      createFieldZones(state, 'F-001', {
        plan: [
          { id: 'Z-01', acres: 0.5 },
          { id: 'Z-02', acres: 0.5 },
        ],
      }),
    ).toThrow(/active cut_flowers stand/);
  });

  test('an inventory lot zoneId must resolve to a zone on its field', () => {
    const state = zonedFlowerState();
    const bad: FarmState = {
      ...state,
      inventory: [
        ...state.inventory,
        {
          id: 'L-BAD-ZONE',
          productId: 'cut_flowers',
          quantity: 1,
          unit: FLOWER_SALE_UNIT,
          valueCents: 100,
          fieldId: 'F-001',
          zoneId: 'Z-99',
        },
      ],
    };
    expect(() => assertStateInvariants(bad)).toThrow(/does not resolve/);
  });
});

describe('FZ-11 define_management_zones carries plan cropId', () => {
  test('a plan cropId persists on the zone and is visible in get_zone_detail', () => {
    const state = buildStartingState(catalog);
    const defined = invoke(
      advancedSystemsToolEntries,
      'define_management_zones',
      state,
      {
        fieldId: 'F-001',
        plan: [
          { id: 'Z-01', acres: 20, cropId: 'cut_flowers' },
          { id: 'Z-02', acres: 20 },
        ],
      },
    );
    expect(defined.code).toBe('OK');
    const zone = defined.state.fields[0]?.zones?.find(
      (entry) => entry.id === 'Z-01',
    );
    expect(zone?.cropId).toBe('cut_flowers');
    const detail = invoke(
      observabilityToolEntries,
      'get_zone_detail',
      defined.state,
      {
        zoneId: 'Z-01',
        fieldId: 'F-001',
      },
    );
    expect((detail.data as Record<string, unknown>)['cropId']).toBe(
      'cut_flowers',
    );
    const unknown = invoke(
      advancedSystemsToolEntries,
      'define_management_zones',
      state,
      {
        fieldId: 'F-001',
        plan: [{ id: 'Z-01', acres: 40, cropId: 'no_such_crop' }],
      },
    );
    expect(unknown.code).toBe('UNKNOWN_CROP');
  });
});

describe('FZ-10 zoned flowering heat alert', () => {
  test('a hot zoned flowering stand raises crop:flowering_heat naming the zone', () => {
    const base = zonedFlowerState();
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing field');
    const hot: FarmState = {
      ...base,
      fields: [
        {
          ...field,
          zones: (field.zones ?? []).map((zone) =>
            zone.id === 'Z-01' && zone.cropStand !== undefined
              ? {
                  ...zone,
                  cropStand: { ...zone.cropStand, floweringHotDays: 2 },
                }
              : zone,
          ),
        },
      ],
    };
    const alerts = environmentalReadinessAlerts(hot).filter((alert) =>
      alert.id.startsWith('crop:flowering_heat:'),
    );
    expect(alerts.some((alert) => alert.id.includes('Z-01'))).toBe(true);
    expect(alerts[0]?.enablingTool).toBe('get_field_status');
  });
});

describe('FZ-14/FZ-15 ornament post-harvest guard and zero-bunch mint', () => {
  test('a flower bunch lot is refused on a non-flower post-harvest line', () => {
    let state = {
      ...buildStartingState(catalog),
      finance: {
        ...buildStartingState(catalog).finance,
        cashCents: 100_000_000,
      },
    };
    const built = buildPostharvestLine(state, 'wash_pack', state.clock);
    if (!built.ok) throw new Error('post-harvest line build failed');
    state = {
      ...built.state,
      inventory: [
        ...built.state.inventory,
        {
          id: 'L-FL-WASH',
          productId: 'cut_flowers',
          quantity: 10,
          unit: FLOWER_SALE_UNIT,
          valueCents: 1_000,
          grade: 'florist_a',
          storageQuality: { handlingClass: FLOWER_HANDLING_CLASS },
        },
      ],
    };
    const line = state.structures.find((entry) => entry.id.startsWith('POST-'));
    if (line === undefined) throw new Error('missing line');
    const result = processHarvestLot(state, 'L-FL-WASH', line.id, state.clock);
    expect(result).toMatchObject({ ok: false, code: 'NON_ORNAMENTAL_LOT' });
  });

  test('a zone cut that rounds to 0 bunches mints no zero-quantity lot', () => {
    const state = zonedFlowerState();
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const lowState: FarmState = {
      ...state,
      fields: [
        {
          ...field,
          zones: (field.zones ?? []).map((zone) =>
            zone.id === 'Z-01' && zone.cropStand !== undefined
              ? {
                  ...zone,
                  cropStand: {
                    ...zone.cropStand,
                    yieldPotentialPerAcre: 0.2,
                    biologicalYieldPerAcre: 0.2,
                  },
                }
              : zone,
          ),
        },
      ],
    };
    const order = harvestOrder(lowState);
    const before = lowState.inventory.filter(
      (lot) => lot.productId === 'cut_flowers',
    ).length;
    const after = applyZoneDECommit(
      lowState,
      order,
      'Z-01',
      lowState.clock,
      catalog.crops,
    );
    expect(
      after.notices.some((entry) => entry.code === 'NO_MARKETABLE_YIELD'),
    ).toBe(true);
    expect(
      after.inventory.filter((lot) => lot.productId === 'cut_flowers').length,
    ).toBe(before);
  });
});
