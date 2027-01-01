/** W4 work-order regressions: planting windows, frost, tillage, lime, plans and activation. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { runDayFromJanDayOfYear } from '../../src/farmbench/core/calendar.ts';
import { applyCropWorkOrderCompletion } from '../../src/farmbench/engine/crop-completion.ts';
import {
  cropPlanVarianceReadout,
  latestCropPlan,
  recordCropPlan,
} from '../../src/farmbench/engine/crop-plan.ts';
import { createCropStand } from '../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type { WorkOrderState } from '../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { tillageSystemForbids } from '../../src/farmbench/engine/tillage-policy.ts';
import {
  FINAL_PLANTING_DAYS,
  PLANTING_SLOPES,
} from '../../src/farmbench/engine/timing-curves.ts';
import { variableRateApply } from '../../src/farmbench/tools/registry/observability-variable-rate.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';
import { createHarvestWorkOrder } from '../../src/farmbench/tools/registry-work-order-harvest.ts';
import { createPlantingWorkOrder } from '../../src/farmbench/tools/registry-work-order-planting.ts';
import {
  createFertilizerWorkOrder,
  createOperationWorkOrder,
  createWinteriseIrrigationWorkOrder,
} from '../../src/farmbench/tools/registry-work-orders.ts';
import {
  fallNitrogenOrderCheck,
  plantingFrostStandFails,
  plantingWindowDeadlines,
  plantingWindowsForCrop,
  sprayLegalContextWithBuffer,
} from '../../src/farmbench/tools/work-order-planning.ts';

// @lat: [[unit#Unit test suite#w4-workorders]]
const catalog = await loadCatalogBundle();
const context = { catalog, seed: 'w4-workorders' };

function freshState(): FarmState {
  return buildStartingState(catalog);
}

describe('W4 work-order planning seams', () => {
  test('planting windows expose canonical run days and actionable deadlines', () => {
    const corn = plantingWindowsForCrop('corn');
    expect(corn).not.toBeNull();
    if (corn === null) throw new TypeError('corn window missing');
    const calibrated = catalog.crops.crops.find((crop) => crop.id === 'corn');
    expect(corn.minSoilTempC).toBe(10);
    expect(corn.finalPlantingRunDay).toBe(
      runDayFromJanDayOfYear(FINAL_PLANTING_DAYS['corn'] ?? 151),
    );
    expect(corn.lateTiers.length).toBeGreaterThan(0);
    expect(calibrated).toBeDefined();

    const sorghum = plantingWindowsForCrop('sorghum');
    expect(sorghum?.minSoilTempC).toBe(PLANTING_SLOPES.sorghum.minSoilTempC);
    expect(plantingWindowsForCrop('bogus')).toBeNull();

    const base = freshState();
    const withZones: FarmState = {
      ...base,
      fields: base.fields.map((field) => ({
        ...field,
        zones: [{ id: 'Z-W4', acres: field.acres, cropId: 'corn' }],
      })),
    };
    const deadlines = plantingWindowDeadlines(withZones);
    expect(deadlines.length).toBeGreaterThan(0);
    expect(deadlines[0]?.kind).toBe('planting_window');
    expect(deadlines[0]?.enablingTool).toBe('plant_field');
    expect(deadlines[0]?.amountCents).toBeNull();
  });

  test('plant orders stamp quality and intended day, and block zero quality for any crop', () => {
    const base = freshState();
    const field = base.fields[0];
    if (field === undefined) throw new TypeError('no field');
    const seedRate = catalog.crops.crops.find((crop) => crop.id === 'corn')
      ?.planting.seed_rates[0];
    if (seedRate === undefined) throw new TypeError('no corn seed rate');
    const seeded: FarmState = {
      ...base,
      inventory: [
        ...base.inventory,
        {
          id: 'W4-CORN-SEED',
          productId: 'seed-corn',
          quantity: seedRate.quantity * field.acres,
          unit: 'seeds',
          valueCents: 1_000_000,
        },
      ],
    };
    const result = createPlantingWorkOrder(
      seeded,
      {
        fieldId: field.id,
        cropId: 'corn',
        seedUnits: seedRate.quantity * field.acres,
      },
      context,
    );
    expect(['OK', 'QUEUED']).toContain(result.code);
    const order = result.state.workOrders.at(-1);
    expect(order?.effectData?.kind).toBe('plant_crop');
    const effect = order?.effectData as
      | { seedQuality?: number; intendedPlantingDay?: number }
      | undefined;
    expect(effect?.seedQuality).toBeGreaterThan(0);
    expect(effect?.intendedPlantingDay).toBe(base.clock.day);
    expect(
      plantingWindowsForCrop(
        'corn',
        catalog.crops.crops.find((crop) => crop.id === 'corn'),
      )?.finalPlantingRunDay,
    ).toBe(cornFinalRunDay());

    const frozen: FarmState = {
      ...base,
      fields: base.fields.map((candidate) =>
        candidate.id === field.id
          ? {
              ...candidate,
              soil: { ...candidate.soil, temperatureC: -20 },
            }
          : candidate,
      ),
    };
    const cold = createPlantingWorkOrder(
      frozen,
      {
        fieldId: field.id,
        cropId: 'oats',
        seedUnits: 25 * field.acres,
      },
      context,
    );
    expect(cold.code).toBe('COLD_SEEDBED_ZERO_YIELD');
    expect((cold.data as { enablingTool?: string }).enablingTool).toBe(
      'plant_field',
    );
  });

  test('settlement consumes the booked seed quality instead of completion-day soil', () => {
    const base = freshState();
    const field = base.fields[0];
    if (field === undefined) throw new TypeError('no field');
    const seedRate = catalog.crops.crops.find((crop) => crop.id === 'corn')
      ?.planting.seed_rates[0];
    if (seedRate === undefined) throw new TypeError('no corn seed rate');
    const order = {
      id: 'WO-W4-PLANT',
      operation: 'plant',
      fieldId: field.id,
      acres: field.acres,
      machineId: null,
      operatorId: null,
      priority: 0,
      createdTick: 0,
      dueDay: null,
      status: 'complete',
      progressPct: 100,
      effectData: {
        kind: 'plant_crop',
        cropId: 'corn',
        seedUnits: seedRate.quantity * field.acres,
        seedUnit: seedRate.unit,
        populationFactor: 1,
        seedQuality: 0.42,
        intendedPlantingDay: 110,
      },
    } as unknown as WorkOrderState;
    const frozen: FarmState = {
      ...base,
      fields: base.fields.map((candidate) =>
        candidate.id === field.id
          ? {
              ...candidate,
              soil: { ...candidate.soil, temperatureC: -10 },
            }
          : candidate,
      ),
    };
    const settled = applyCropWorkOrderCompletion(frozen, order, catalog.crops, {
      ...frozen.clock,
      day: 300,
    });
    expect(
      settled.fields.find((candidate) => candidate.id === field.id)?.cropStand
        ?.seedQuality,
    ).toBeCloseTo(0.42);
  });

  test('frost override draws stand failure on its own stream', () => {
    expect(
      plantingFrostStandFails({
        seed: 'w4-frost',
        yearIndex: 0,
        day: 120,
        fieldId: 'F-001',
        failedStandRisk: 0,
      }),
    ).toBe(false);
    const draw = plantingFrostStandFails({
      seed: 'w4-frost',
      yearIndex: 0,
      day: 120,
      fieldId: 'F-001',
      failedStandRisk: 1,
    });
    expect(draw).toBe(true);
    expect(
      plantingFrostStandFails({
        seed: 'w4-frost',
        yearIndex: 0,
        day: 120,
        fieldId: 'F-001',
        failedStandRisk: 1,
      }),
    ).toBe(draw);
  });

  test('RN-7 tillage predicate covers strip till with a reason', () => {
    const base = freshState();
    const field = base.fields[0];
    if (field === undefined) throw new TypeError('no field');
    const stripTilled: FarmState = {
      ...base,
      fields: base.fields.map((candidate) =>
        candidate.id === field.id
          ? { ...candidate, tillageSystem: 'strip_till' as const }
          : candidate,
      ),
    };
    const stripped = stripTilled.fields.find(
      (candidate) => candidate.id === field.id,
    );
    if (stripped === undefined) throw new TypeError('no stripped field');
    expect(tillageSystemForbids(stripped, 'till')).toBe(true);
    const denied = createOperationWorkOrder(stripTilled, 'till', {
      fieldId: field.id,
    });
    expect(denied.code).toBe('TILLAGE_SYSTEM_CONFLICT');
    expect((denied.data as { reason?: string }).reason).toContain('STRIP_TILL');
  });

  test('LIME-3 variable-rate lime gives exact lime a zoned work order and redirects lime:*', () => {
    const base = freshState();
    const field = base.fields[0];
    if (field === undefined) throw new TypeError('no field');
    const zoned: FarmState = {
      ...base,
      finance: { ...base.finance, cashCents: 50_000_000 },
      fields: base.fields.map((candidate) =>
        candidate.id === field.id
          ? {
              ...candidate,
              soil: { ...candidate.soil, ph: 5.8 },
              zones: [{ id: 'Z-LIME', acres: candidate.acres }],
              managementZones: [{ id: 'Z-LIME', acres: candidate.acres }],
            }
          : candidate,
      ),
      inventory: [
        ...base.inventory,
        {
          id: 'L-LIME-TEST',
          productId: 'lime',
          quantity: 1000,
          unit: 't',
          valueCents: 3_500_000,
        },
      ],
      machinery: {
        ...base.machinery,
        machines: [
          ...base.machinery.machines,
          {
            machineId: 'M-LIME-TEST',
            equipmentId: 'lime_capable_spreader',
            condition: 100,
            engineHours: 0,
            lastServiceEngineHours: 0,
            fullConditionValueCents: 2_400_000,
            resaleValueCents: 2_400_000,
            winterDiesel: true,
            configure: { installedOptions: ['lime_spreader_kit'] },
          } as never,
        ],
      },
    };
    // Without a lime-capable spreader exact lime is refused with the enabling
    // tool instead of booking a free application.
    const withoutSpreader: FarmState = {
      ...zoned,
      machinery: base.machinery,
    };
    const refused = variableRateApply.tool.invoke(
      withoutSpreader,
      { zoneRates: [{ zoneId: 'Z-LIME', productId: 'lime', ratePerAcre: 2 }] },
      context,
    );
    const refusedRow = (
      refused.data as {
        results: { code?: string; enablingTool?: string }[];
      }
    ).results[0];
    expect(refusedRow?.code).toBe('LIME_SPREADER_REQUIRED');
    expect(refusedRow?.enablingTool).toBe('buy_machine');

    const result = variableRateApply.tool.invoke(
      zoned,
      { zoneRates: [{ zoneId: 'Z-LIME', productId: 'lime', ratePerAcre: 2 }] },
      context,
    );
    const row = (result.data as { results: { ok?: boolean; code?: string }[] })
      .results[0];
    expect(row?.ok).toBe(true);
    expect(['OK', 'QUEUED']).toContain(row?.code);
    const limeOrders = result.state.workOrders.filter(
      (order) => order.effectData?.kind === 'lime_soil',
    );
    expect(limeOrders).toHaveLength(1);
    expect(limeOrders[0]?.fieldId).toBe(field.id);

    const prefixed = variableRateApply.tool.invoke(
      zoned,
      {
        zoneRates: [
          { zoneId: 'Z-LIME', productId: 'lime:pelletized', ratePerAcre: 2 },
        ],
      },
      context,
    );
    const redirectRow = (
      prefixed.data as {
        results: { code?: string; redirect?: readonly string[] }[];
      }
    ).results[0];
    expect(redirectRow?.code).toBe('UNSUPPORTED_PRODUCT');
    expect(redirectRow?.redirect).toContain('apply_lime');
    expect(prefixed.state).toBe(zoned);
  });

  test('crop plans carry revision/supersedes and a variance readout', () => {
    const base = freshState();
    const field = base.fields[0];
    if (field === undefined) throw new TypeError('no field');
    const plan = {
      fieldId: field.id,
      cropId: 'corn',
      plannedAcres: field.acres,
      targetYieldBuPerAcre: 180,
      seedCostCentsPerAcre: 3000,
      fertilizerCostCentsPerAcre: 4000,
      chemicalCostCentsPerAcre: 2000,
      expectedPriceCentsPerBu: 600,
    };
    const first = recordCropPlan(base, plan, base.clock);
    expect(first.ok).toBe(true);
    if (!first.ok) throw new TypeError('plan failed');
    const second = recordCropPlan(
      first.state,
      {
        ...plan,
        amend: true,
        seedCostCentsPerAcre: 3500,
      },
      base.clock,
    );
    expect(second.ok).toBe(true);
    if (!second.ok) throw new TypeError('amend failed');
    expect(second.plan.revision).toBe(1);
    expect(second.plan.supersedes).toBe(first.plan.id);
    expect(latestCropPlan(second.state, field.id)?.id).toBe(second.plan.id);
    const readout = cropPlanVarianceReadout(second.plan, {
      priceCentsPerBu: 500,
      yieldBuPerAcre: 200,
    });
    expect(readout.priceVsReferencePct).toBe(20);
    expect(readout.yieldVsReferencePct).toBe(-10);
    expect(readout.revision).toBe(1);
  });

  test('harvest orders are bound or queued, never left proposed', () => {
    const base = freshState();
    const field = base.fields[0];
    const crop = catalog.crops.crops.find(
      (candidate) => candidate.id === 'corn',
    );
    if (field === undefined || crop === undefined || crop.base_price === null) {
      throw new TypeError('missing harvest fixtures');
    }
    const stand = {
      ...createCropStand({
        cropId: 'corn',
        baseTempC: 8,
        gddTarget: 1400,
        plantingDay: 110,
        plantingYear: 0,
        populationFactor: 1,
        seedQuality: 1,
        soilClassMultiplier: 1,
        plantingFitness: 1,
        yieldPotentialPerAcre: 900,
        yieldUnit: crop.base_price.unit,
        valuation: {
          kind: 'annual' as const,
          referencePriceCentsPerUnit: crop.base_price.amount_cents,
          harvestCostCentsPerUnit: 10,
          expectedCutsPerYear: 1,
          standLifeYears: 1,
          establishmentCostCentsPerAcre: 0,
        },
      }),
      stage: 'mature' as const,
      cumulativeQuality: 0.9,
      biologicalYieldPerAcre: 810,
    };
    const state: FarmState = {
      ...base,
      fields: base.fields.map((candidate) =>
        candidate.id === field.id
          ? { ...candidate, cropStand: stand }
          : candidate,
      ),
    };
    const result = createHarvestWorkOrder(
      state,
      { fieldId: field.id },
      context,
    );
    expect(['OK', 'QUEUED']).toContain(result.code);
    expect(result.state.workOrders.at(-1)?.status).not.toBe('proposed');
  });

  test('NM-8 rate alias works and NM-2 gates fall anhydrous', () => {
    const base = freshState();
    const field = base.fields[0];
    if (field === undefined) throw new TypeError('no field');
    const state: FarmState = {
      ...base,
      fields: base.fields.map((candidate) =>
        candidate.id === field.id
          ? { ...candidate, soil: { ...candidate.soil, temperatureC: 15 } }
          : candidate,
      ),
      inventory: [
        {
          id: 'N-LOT-W4',
          productId: 'fertilizer-n',
          quantity: 100_000,
          unit: 'lb',
          valueCents: 1_000_000,
        },
      ] as FarmState['inventory'],
    };
    const gated = createFertilizerWorkOrder(
      state,
      {
        fieldId: field.id,
        productId: 'fertilizer-n',
        rateLbPerAc: 100,
        nitrogenForm: 'anhydrous',
        springPrecipMm: 200,
      },
      context,
    );
    expect(gated.code).toBe('FALL_N_GATED');
    const allowed = createFertilizerWorkOrder(
      state,
      {
        fieldId: field.id,
        productId: 'fertilizer-n',
        rateLbPerAc: 100,
        nitrogenForm: 'urea',
        springPrecipMm: 0,
      },
      context,
    );
    expect(['OK', 'QUEUED']).toContain(allowed.code);
    expect((allowed.data as { rateSource?: string }).rateSource).toBe('manual');
    expect(
      fallNitrogenOrderCheck({
        productId: 'fertilizer-p2o5',
        rateLbPerAcre: 100,
        applicationDay: 280,
        soilTempC: 15,
        form: 'anhydrous',
      }),
    ).toBeNull();
  });

  test('WF-09 a ticket bufferM is never a sensitive-target distance', () => {
    expect(sprayLegalContextWithBuffer({ bufferM: 12 })).toEqual({});
    expect(
      sprayLegalContextWithBuffer({ distance_to_sensitive_m: 30, bufferM: 12 }),
    ).toEqual({ distanceToSensitiveM: 30 });
  });

  test('the water-ops winterise action uses one work-order authority', () => {
    const base = freshState();
    const field = base.fields[0];
    if (field === undefined) throw new TypeError('no field');
    const irrigated: FarmState = {
      ...base,
      fields: base.fields.map((candidate) =>
        candidate.id === field.id
          ? { ...candidate, pivotUniformityPct: 95 }
          : candidate,
      ),
    };
    const tool = findTool('manage_water_ops');
    if (tool === undefined) throw new TypeError('missing manage_water_ops');
    const viaTool = tool.invoke(irrigated, {
      action: 'winterise',
      fieldId: field.id,
    });
    const direct = createWinteriseIrrigationWorkOrder(irrigated, {
      fieldId: field.id,
    });
    expect(viaTool.code).toBe(direct.code);
    expect(viaTool.code).toBe('OK');
    expect(viaTool.state.workOrders.at(-1)?.operation).toBe(
      'winterise_irrigation',
    );
    expect(viaTool.state.ledger.postings.length).toBe(
      direct.state.ledger.postings.length,
    );
    expect(
      (viaTool.data as { winterisationCostCents?: number })
        .winterisationCostCents,
    ).toBe(
      (direct.data as { winterisationCostCents?: number })
        .winterisationCostCents,
    );
  });

  test('crew and outdoor orders pass through the work-window gate at creation', () => {
    const base = freshState();
    const field = base.fields[0];
    if (field === undefined) throw new TypeError('no field');
    const lightning: FarmState = {
      ...base,
      extendedSystems: {
        ...base.extendedSystems,
        workWindow: {
          today: {
            yearIndex: base.clock.yearIndex,
            day: base.clock.day,
            smokeIndex: 0,
            lightningWindow: true,
            restartDelayHours: 2,
          },
        },
      },
    };
    const smoke: FarmState = {
      ...base,
      extendedSystems: {
        ...base.extendedSystems,
        workWindow: {
          today: {
            yearIndex: base.clock.yearIndex,
            day: base.clock.day,
            smokeIndex: 60,
            lightningWindow: false,
            restartDelayHours: 0,
          },
        },
      },
    };
    const refused = createOperationWorkOrder(lightning, 'till', {
      fieldId: field.id,
    });
    expect(refused.code).toBe('LIGHTNING_WINDOW');
    expect(refused.data).toMatchObject({
      fieldId: field.id,
      restartDelayHours: 2,
      enablingTool: 'manage_work_windows',
    });
    expect(
      createOperationWorkOrder(smoke, 'weed', { fieldId: field.id }).code,
    ).toBe('SMOKE_RESTRICTED');
    expect(
      createOperationWorkOrder(base, 'till', { fieldId: field.id }).code,
    ).toBe('OK');
  });

  test('a traffic override clears trafficability at creation but not smoke or lightning', () => {
    const base = freshState();
    const field = base.fields[0];
    if (field === undefined) throw new TypeError('no field');
    const wet: FarmState = {
      ...base,
      fields: base.fields.map((candidate) =>
        candidate.id === field.id
          ? { ...candidate, trafficable: false }
          : candidate,
      ),
    };
    const args = { fieldId: field.id, trafficOverride: true };
    expect(createOperationWorkOrder(wet, 'till', args).code).toBe('OK');
    const closed = (
      smokeIndex: number,
      lightningWindow: boolean,
    ): FarmState => ({
      ...wet,
      extendedSystems: {
        ...wet.extendedSystems,
        workWindow: {
          today: {
            yearIndex: wet.clock.yearIndex,
            day: wet.clock.day,
            smokeIndex,
            lightningWindow,
            restartDelayHours: lightningWindow ? 2 : 0,
          },
        },
      },
    });
    expect(createOperationWorkOrder(closed(0, true), 'till', args).code).toBe(
      'LIGHTNING_WINDOW',
    );
    expect(createOperationWorkOrder(closed(60, false), 'till', args).code).toBe(
      'SMOKE_RESTRICTED',
    );
  });
});

function cornFinalRunDay(): number | null {
  const day = FINAL_PLANTING_DAYS['corn'];
  return day === undefined ? null : runDayFromJanDayOfYear(day);
}
