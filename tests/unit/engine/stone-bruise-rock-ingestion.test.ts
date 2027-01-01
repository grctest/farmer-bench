/** Regression tests for the stone-bruise / rock-ingestion farmer lens (F1..F12). */
import '../../../src/farmbench/runner/tool-validation.ts';
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { applyCropWorkOrderCompletion } from '../../../src/farmbench/engine/crop-completion.ts';
import { applyZoneDECommit } from '../../../src/farmbench/engine/crop-zone-commit.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import type { CropStand } from '../../../src/farmbench/engine/phenology.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-engine#Engine unit tests#stone-bruise-rock-ingestion]]
const catalog = await loadCatalogBundle();

function standFor(
  cropId: string,
  overrides: Partial<CropStand> = {},
): CropStand {
  const crop = catalog.crops.crops.find((candidate) => candidate.id === cropId);
  const gddTarget = crop?.gdd.to_maturity_c_days ?? 1_000;
  const yieldUnit = crop?.yield_ceiling?.unit.split('/')[0] ?? 'bu';
  return {
    ...createCropStand({
      cropId,
      baseTempC: crop?.gdd.base_c ?? 0,
      gddTarget,
      plantingDay: 100,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: crop?.yield_ceiling?.quantity ?? 50,
      yieldUnit,
      valuation: {
        kind: 'annual',
        referencePriceCentsPerUnit: crop?.base_price?.amount_cents ?? 500,
        harvestCostCentsPerUnit: 0,
        expectedCutsPerYear: 1,
        standLifeYears: 1,
        establishmentCostCentsPerAcre: 0,
      },
    }),
    stage: 'mature',
    gddAccrued: gddTarget,
    biologicalYieldPerAcre: crop?.yield_ceiling?.quantity ?? 50,
    ...overrides,
  };
}

function combineMachine(
  engagedTrap?: boolean,
): FarmState['machinery']['machines'][number] {
  return {
    machineId: 'M-COMBINE',
    equipmentId: 'combine_class7',
    condition: 100,
    engineHours: 0,
    resaleValueCents: 1_000_000,
    ...(engagedTrap === undefined
      ? {}
      : { rockTrap: { engaged: engagedTrap } }),
  };
}

function wholeFieldState(
  cropId: string,
  stoneLoad: number,
  options: {
    readonly machines?: FarmState['machinery']['machines'];
  } = {},
): FarmState {
  const base = buildStartingState(catalog);
  const field = base.fields[0];
  if (field === undefined) throw new Error('missing starting field');
  return {
    ...base,
    fields: [
      {
        ...field,
        cropStand: standFor(cropId),
        stoneLoad,
      },
    ],
    ...(options.machines === undefined
      ? {}
      : { machinery: { ...base.machinery, machines: options.machines } }),
  };
}

function zonedState(
  cropId: string,
  stoneLoad: number,
  options: {
    readonly machines?: FarmState['machinery']['machines'];
  } = {},
): FarmState {
  const base = buildStartingState(catalog);
  const field = base.fields[0];
  if (field === undefined) throw new Error('missing starting field');
  const stand = standFor(cropId);
  return {
    ...base,
    fields: [
      {
        ...field,
        stoneLoad,
        zones: [
          {
            id: 'Z-01',
            acres: 20,
            standStatus: 'active' as const,
            cropStand: stand,
          },
          {
            id: 'Z-02',
            acres: 20,
            standStatus: 'active' as const,
            cropStand: stand,
          },
        ],
        fieldHistory: [],
      },
    ],
    ...(options.machines === undefined
      ? {}
      : { machinery: { ...base.machinery, machines: options.machines } }),
  };
}

function harvestOrder(
  fieldId: string,
  cropId: string,
  acres: number,
  options: {
    readonly machineId?: string | null;
    readonly lastMachineId?: string | null;
    readonly id?: string;
    readonly zones?: readonly { readonly id: string; readonly acres: number }[];
  } = {},
): Parameters<typeof applyCropWorkOrderCompletion>[1] {
  return {
    id: options.id ?? 'WO-STONE-HARVEST',
    operation: 'harvest',
    fieldId,
    acres,
    ...(options.zones === undefined ? {} : { zones: options.zones }),
    machineId: options.machineId ?? null,
    ...(options.lastMachineId === undefined
      ? {}
      : { lastMachineId: options.lastMachineId }),
    operatorId: null,
    priority: 0,
    createdTick: 0,
    dueDay: null,
    status: 'complete',
    progressPct: 100,
    totalDistanceKm: 0,
    remainingDistanceKm: 0,
    areaRateAcH: 0,
    startedTick: 0,
    lastProgressTick: 0,
    pausedReason: null,
    pausedDay: null,
    pausedYearIndex: null,
    effectData: { kind: 'harvest_crop', cropId },
  } as unknown as Parameters<typeof applyCropWorkOrderCompletion>[1];
}

function rockMemos(state: FarmState): string[] {
  return state.ledger.postings
    .map((posting) => posting.memo)
    .filter(
      (memo) => typeof memo === 'string' && memo.includes('Rock ingestion'),
    );
}

function bootClock(state: FarmState) {
  return { ...state.clock, day: 280, phase: 'afternoon' as const };
}

describe('stone-bruise rock ingestion regressions', () => {
  test('F1 rock-ingestion downtime binds to the retained machine after completion', () => {
    const state = wholeFieldState('corn', 2, {
      machines: [combineMachine()],
    });
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const completed = applyCropWorkOrderCompletion(
      state,
      harvestOrder(field.id, 'corn', field.acres, {
        machineId: null,
        lastMachineId: 'M-COMBINE',
      }),
      catalog.crops,
      bootClock(state),
      catalog.grainHandling,
      'stone-f1',
    );
    const machine = completed.machinery.machines.find(
      (candidate) => candidate.machineId === 'M-COMBINE',
    );
    expect(machine?.outOfService).toBe(true);
    expect(machine?.readyTick).toBe(bootClock(state).ticks + 8);
  });

  test('F2 zoned harvest posts the rock repair once per work order (not per zone)', () => {
    const state = zonedState('corn', 2, { machines: [combineMachine()] });
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const order = harvestOrder(field.id, 'corn', field.acres, {
      id: 'WO-STONE-ZONED',
      machineId: null,
      lastMachineId: 'M-COMBINE',
      zones: [
        { id: 'Z-01', acres: 20 },
        { id: 'Z-02', acres: 20 },
      ],
    });
    const clock = bootClock(state);
    const afterZone1 = applyZoneDECommit(
      state,
      order,
      'Z-01',
      clock,
      catalog.crops,
      'stone-f2',
    );
    const afterZone2 = applyZoneDECommit(
      afterZone1,
      order,
      'Z-02',
      clock,
      catalog.crops,
      'stone-f2',
    );
    expect(rockMemos(afterZone2)).toHaveLength(1);
    const machine = afterZone2.machinery.machines.find(
      (candidate) => candidate.machineId === 'M-COMBINE',
    );
    expect(machine?.outOfService).toBe(true);
    expect(machine?.readyTick).toBe(clock.ticks + 8);
  });

  test('F8 zoned lots carry stoneLoad and rockIngestionDowntimeDays', () => {
    const state = zonedState('dry_bean', 2, { machines: [combineMachine()] });
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const order = harvestOrder(field.id, 'dry_bean', field.acres, {
      id: 'WO-STONE-ZONED-LOT',
      lastMachineId: 'M-COMBINE',
      zones: [{ id: 'Z-01', acres: 20 }],
    });
    const clock = bootClock(state);
    const after = applyZoneDECommit(
      state,
      order,
      'Z-01',
      clock,
      catalog.crops,
      'stone-f8',
    );
    const lot = after.inventory.find(
      (candidate) => candidate.productId === 'dry_bean',
    );
    expect(lot?.harvestReport?.stoneLoad).toBe(2);
    expect(lot?.harvestReport?.rockIngestionDowntimeDays).toBe(2);
  });

  test('F5 configure_machine engages the rock trap and the trap shrugs the rock bill', () => {
    const base = buildStartingState(catalog);
    const configure = findTool('configure_machine');
    if (configure === undefined) throw new Error('configure_machine missing');
    const result = configure.invoke(
      base,
      { machineId: 'row_crop_tractor_150', rockTrapEngaged: true },
      { catalog },
    );
    expect(result.code).toBe('OK');
    const machine = result.state.machinery.machines.find(
      (candidate) => candidate.machineId === 'row_crop_tractor_150',
    );
    expect(machine?.rockTrap?.engaged).toBe(true);

    const trappedState = wholeFieldState('corn', 2, {
      machines: [combineMachine(true)],
    });
    const trappedField = trappedState.fields[0];
    if (trappedField === undefined) throw new Error('missing field');
    const trapped = applyCropWorkOrderCompletion(
      trappedState,
      harvestOrder(trappedField.id, 'corn', trappedField.acres, {
        lastMachineId: 'M-COMBINE',
      }),
      catalog.crops,
      bootClock(trappedState),
      catalog.grainHandling,
      'stone-f5',
    );
    expect(rockMemos(trapped)).toHaveLength(0);
  });

  test('F4 zoned potato observation uses the crop stone ceiling and risk', () => {
    const state = zonedState('potato', 2);
    const observation = buildObservation(state, { seed: '1' });
    const field = observation.fields?.find(
      (candidate) => candidate.id === state.fields[0]?.id,
    );
    expect(field?.stoneLoad).toBe(2);
    expect(field?.stoneCeiling).toBe(0);
    expect(field?.stoneBruiseRiskPct).toBe(12);
  });

  test('F9 get_field_status publishes the stone decision block', () => {
    const state = zonedState('potato', 2);
    const tool = findTool('get_field_status');
    if (tool === undefined) throw new Error('get_field_status missing');
    const result = tool.invoke(
      state,
      { fieldId: state.fields[0]?.id },
      { catalog },
    );
    expect(result.code).toBe('OK');
    const row = (result.data as { fields: Record<string, unknown>[] })
      .fields[0];
    expect(row?.['stoneLoad']).toBe(2);
    expect(row?.['stoneCeiling']).toBe(0);
    expect(row?.['stoneBruiseRiskPct']).toBe(12);
    expect(row?.['stoneAfterPick']).toBe(1);
    expect(row?.['stonePick']).toBeDefined();
  });

  test('F10 TIER_NOT_QUALIFIED names the worker certification path', () => {
    const base = buildStartingState(catalog);
    const buy = findTool('buy_machine');
    if (buy === undefined) throw new Error('buy_machine missing');
    const result = buy.invoke(
      base,
      { equipmentId: 'potato_harvester_2row' },
      { catalog },
    );
    expect(result.code).toBe('TIER_NOT_QUALIFIED');
    const data = result.data as {
      enablingTool?: string;
      enablingSteps?: readonly { tool: string }[];
    };
    expect(data.enablingTool).toBe('manage_workforce');
    expect(
      data.enablingSteps?.some((step) => step.tool === 'hire_worker'),
    ).toBe(true);
    expect(
      data.enablingSteps?.some((step) => step.tool === 'manage_workforce'),
    ).toBe(true);
  });

  test('F11 a root lifter is not billed the combine rock-ingestion repair', () => {
    const state = wholeFieldState('potato', 2, {
      machines: [
        {
          machineId: 'M-POTATO-LIFTER',
          equipmentId: 'potato_harvester_2row',
          condition: 100,
          engineHours: 0,
          resaleValueCents: 100_000,
        },
      ],
    });
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const completed = applyCropWorkOrderCompletion(
      state,
      harvestOrder(field.id, 'potato', field.acres, {
        lastMachineId: 'M-POTATO-LIFTER',
      }),
      catalog.crops,
      bootClock(state),
      catalog.grainHandling,
      'stone-f11',
    );
    expect(rockMemos(completed)).toHaveLength(0);
  });

  test('F12 stone bruise sample scales with the crop stone risk and downgrades', () => {
    const clean = wholeFieldState('potato', 0);
    const stony = wholeFieldState('potato', 2);
    const cleanField = clean.fields[0];
    const stonyField = stony.fields[0];
    if (cleanField === undefined || stonyField === undefined) {
      throw new Error('missing fields');
    }
    const cleanResult = applyCropWorkOrderCompletion(
      clean,
      harvestOrder(cleanField.id, 'potato', cleanField.acres, {
        lastMachineId: 'M-COMBINE',
      }),
      catalog.crops,
      bootClock(clean),
      catalog.grainHandling,
      'stone-f12',
    );
    const stonyResult = applyCropWorkOrderCompletion(
      stony,
      harvestOrder(stonyField.id, 'potato', stonyField.acres, {
        lastMachineId: 'M-COMBINE',
      }),
      catalog.crops,
      bootClock(stony),
      catalog.grainHandling,
      'stone-f12',
    );
    const cleanLot = cleanResult.inventory.find(
      (candidate) => candidate.productId === 'potato',
    );
    const stonyLot = stonyResult.inventory.find(
      (candidate) => candidate.productId === 'potato',
    );
    expect(cleanLot?.bruisePct).toBe(2);
    expect(stonyLot?.bruisePct).toBe(14);
    expect(stonyLot?.bruisePct).toBeGreaterThan(cleanLot?.bruisePct ?? 0);
    expect(stonyLot?.grade).not.toBe(cleanLot?.grade);
  });
});
