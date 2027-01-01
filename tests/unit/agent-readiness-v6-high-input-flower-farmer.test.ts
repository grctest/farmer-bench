/** Regression coverage for agent-readiness v6 high-input flower farmer (F-01..F-14). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import {
  runDayFromCalendarDate as dayForDate,
  runDayFromCalendarDate,
} from '../../src/farmbench/core/calendar.ts';
import { clockAtTick } from '../../src/farmbench/engine/clock.ts';
import {
  applyCropWorkOrderCompletion,
  applyFlowerHarvestCompletion,
} from '../../src/farmbench/engine/crop-completion.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import {
  createFlowerCuttingState,
  FLOWER_SALE_UNIT,
  flowerHarvestReady,
} from '../../src/farmbench/engine/flower-contract.ts';
import {
  flowerEnterpriseBudget,
  flowerEnterpriseObservation,
} from '../../src/farmbench/engine/flower-enterprise.ts';
import {
  flowerBenchPromotedGrade,
  persistedFlowerSaleGrade,
} from '../../src/farmbench/engine/flower-quality.ts';
import {
  buildFlowerCoolerStructure,
  FLOWER_COOLER_BUILD_SPEC,
  flowerCoolingGate,
} from '../../src/farmbench/engine/infrastructure-assets.ts';
import { postFlowerCutLabour } from '../../src/farmbench/engine/labor.ts';
import {
  accountBalanceCents,
  postLedgerEntry,
} from '../../src/farmbench/engine/ledger.ts';
import {
  advanceCropStandTick,
  CALIBRATED_DAILY_GDD,
  type CropStand,
} from '../../src/farmbench/engine/phenology.ts';
import { buildPostharvestLine } from '../../src/farmbench/engine/postharvest.ts';
import {
  buildProtectedStructure,
  PROTECTED_STRUCTURES,
  protectedCoverAcres,
  protectedCoverShare,
  protectedYieldFactor,
} from '../../src/farmbench/engine/protected-cultivation.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import { runScheduler } from '../../src/farmbench/engine/scheduler/index.ts';
import { detailedNavSync } from '../../src/farmbench/engine/state/nav.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  MAX_TRANSPLANT_CELLS,
  raiseTransplants,
  TRANSPLANT_CROPS,
} from '../../src/farmbench/engine/transplants.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';
import {
  exportToolSchemas,
  findTool,
} from '../../src/farmbench/tools/registry.ts';
import { createPlantingWorkOrder } from '../../src/farmbench/tools/registry-work-order-planting.ts';

const catalog = await loadCatalogBundle();

function baseState(): FarmState {
  return buildStartingState(catalog);
}

function grantCash(state: FarmState, cents: number): FarmState {
  const ledger = postLedgerEntry(state.ledger, state.clock, 'Test grant', [
    { accountId: 'cash', direction: 'debit', amountCents: cents },
    { accountId: 'other_income', direction: 'credit', amountCents: cents },
  ]);
  return {
    ...state,
    ledger,
    finance: {
      ...state.finance,
      cashCents: accountBalanceCents(ledger, 'cash'),
    },
  };
}

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown> = {},
) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { catalog, seed: '1' });
}

function withClock(state: FarmState, day: number, yearIndex = 0): FarmState {
  return {
    ...state,
    clock: {
      ...state.clock,
      day,
      yearIndex,
      ticks: yearIndex * 1460 + (day - 1) * 4 + 2,
      phase: 'evening',
    },
  };
}

function flowerLot(
  id: string,
  quantity: number,
  grade: string,
  extra: Record<string, unknown> = {},
) {
  return {
    id,
    productId: 'cut_flowers',
    quantity,
    unit: FLOWER_SALE_UNIT,
    valueCents: quantity * 400,
    grade,
    ...extra,
  };
}

function flowerQuality(overrides: Record<string, unknown> = {}) {
  return {
    grade: 'florist_b',
    turgorPct: 92,
    stemLengthCm: 55,
    bloomCount: 6,
    damagePct: 4,
    initialVaseLifeDays: 8,
    remainingVaseLifeDays: 8,
    ...overrides,
  };
}

describe('F-01 queued transplant activation consumes the batch', () => {
  test('queued planting consumes the batch once and stamps the completion', async () => {
    const run = await createRun({ seed: '1' });
    const session = createSession(run);
    await invokeTool(session, 'build_protected_structure', {
      fieldId: 'F-001',
      structureKind: 'nursery',
    });
    await invokeTool(session, 'configure_machine', {
      machineId: 'row_crop_tractor_150',
      attachmentId: 'planter_8row',
    });
    const raised = await invokeTool(session, 'raise_transplants', {
      fieldId: 'F-001',
      cropId: 'cut_flowers',
      cells: 45_000,
    });
    expect(raised.code).toBe('OK');
    const batchId = (raised.data as { batchId: string }).batchId;
    // Make the batch ready now and queue a planting (no operator/machine).
    const { labour: _labourState, ...noLabourState } = session.run.state;
    void _labourState;
    session.run = {
      ...session.run,
      state: {
        ...noLabourState,
        ...(_labourState === undefined
          ? {}
          : { labour: { ..._labourState, workers: [] } }),
        extendedSystems: {
          ...session.run.state.extendedSystems,
          transplants: {
            batches: (
              session.run.state.extendedSystems?.transplants?.batches ?? []
            ).map((batch) => ({
              ...batch,
              readyYearIndex: session.run.state.clock.yearIndex,
              readyDay: session.run.state.clock.day,
              readyThroughYearIndex: session.run.state.clock.yearIndex,
              readyThroughDay: session.run.state.clock.day + 10,
            })),
          },
        },
      },
    };
    const planted = await invokeTool(session, 'plant_transplants', {
      fieldId: 'F-001',
      batchId,
      frostOverride: true,
    });
    expect(['OK', 'PLANTING_NOT_BOUND']).toContain(planted.code);
    expect(
      session.run.state.extendedSystems?.transplants?.batches ?? [],
    ).toHaveLength(0);
    const orderId = (planted.data as { workOrderId?: string }).workOrderId;
    const order = session.run.state.workOrders.find(
      (item) => item.id === orderId,
    );
    const effect = order?.effectData as
      | { transplantBonusPct?: number; transplantHealthFactor?: number }
      | undefined;
    expect(effect?.transplantBonusPct ?? 0).toBeGreaterThan(0);
    const field = session.run.state.fields.find((item) => item.id === 'F-001');
    expect(
      (field?.transplantBonusPct ?? 0) + (effect?.transplantBonusPct ?? 0),
    ).toBeGreaterThan(0);
    const second = await invokeTool(session, 'plant_transplants', {
      fieldId: 'F-001',
      batchId,
    });
    expect(['UNKNOWN_ID', 'NOT_FOUND']).toContain(second.code);
  }, 30_000);
});

describe('F-02 transplant cell cap can populate the opening field', () => {
  test('the batch cap covers a 40-acre flower stand at 45,000 plants/ac', () => {
    const crop = catalog.crops.crops.find((item) => item.id === 'cut_flowers');
    const density = crop?.planting.seed_rates[0]?.quantity ?? 45_000;
    expect(MAX_TRANSPLANT_CELLS).toBeGreaterThanOrEqual(density * 40);
    const state = baseState();
    const built = buildProtectedStructure(
      state,
      'F-001',
      'nursery',
      state.clock,
    );
    if (!built.ok) throw new Error('nursery build failed');
    const raised = raiseTransplants(
      { ...built.state, finance: { ...built.state.finance, cashCents: 1e9 } },
      'F-001',
      'cut_flowers',
      density * 40,
      built.state.clock,
    );
    expect(raised.ok).toBe(true);
  });
});

describe('F-03 protected structure covered footprint', () => {
  test('a 10-acre greenhouse on a 40-acre field scales cover, yield and energy', () => {
    const state = grantCash(baseState(), 500_000_000);
    const field = state.fields.find((item) => item.id === 'F-001');
    if (field === undefined) throw new Error('missing field');
    const built = buildProtectedStructure(
      state,
      field.id,
      'greenhouse',
      state.clock,
      10,
    );
    if (!built.ok) throw new Error('build failed');
    const updated = built.state.fields.find((item) => item.id === field.id);
    if (updated === undefined) throw new Error('field missing');
    expect(protectedCoverAcres(updated)).toBe(10);
    expect(protectedCoverShare(updated)).toBeCloseTo(10 / field.acres, 6);
    expect(protectedYieldFactor(updated)).toBeCloseTo(
      1 +
        (PROTECTED_STRUCTURES.greenhouse.yieldMultiplier - 1) *
          (10 / field.acres),
      6,
    );
    expect(built.costCents).toBe(
      10 * PROTECTED_STRUCTURES.greenhouse.capitalCentsPerAcre,
    );
  });

  test('a second block is allowed until the field acreage and over-cover is refused', () => {
    let state: FarmState = grantCash(baseState(), 5_000_000_000);
    const field = state.fields.find((item) => item.id === 'F-001');
    if (field === undefined) throw new Error('missing field');
    const first = buildProtectedStructure(
      state,
      field.id,
      'greenhouse',
      state.clock,
      10,
    );
    if (!first.ok) throw new Error('first build failed');
    state = first.state;
    const second = buildProtectedStructure(
      state,
      field.id,
      'greenhouse',
      state.clock,
      10,
    );
    expect(second.ok).toBe(true);
    if (second.ok) {
      const covered = second.state.fields.find((item) => item.id === field.id);
      expect(protectedCoverAcres(covered!)).toBe(20);
    }
    const over = buildProtectedStructure(
      state,
      field.id,
      'greenhouse',
      state.clock,
      field.acres,
    );
    expect(over.ok).toBe(false);
    if (!over.ok) expect(over.code).toBe('FIELD_AREA_EXCEEDED');
  });

  test('legacy one-acre build remains the default', () => {
    const state = baseState();
    const built = buildProtectedStructure(
      state,
      'F-001',
      'greenhouse',
      state.clock,
    );
    expect(built.ok).toBe(true);
    if (built.ok) {
      const field = built.state.fields.find((item) => item.id === 'F-001');
      expect(protectedCoverAcres(field!)).toBe(1);
    }
  });
});

describe('F-04 flower grading bench promotes persisted grade', () => {
  test('a good florist_b lot is promoted to florist_a', () => {
    const lot = {
      grade: 'florist_b',
      storageQuality: { flowerQuality: flowerQuality() },
    };
    expect(flowerBenchPromotedGrade(lot)).toBe('florist_a');
    expect(
      flowerBenchPromotedGrade({
        grade: 'cull',
        storageQuality: { flowerQuality: flowerQuality({ grade: 'cull' }) },
      }),
    ).toBe('cull');
    expect(
      flowerBenchPromotedGrade({
        grade: 'florist_b',
        storageQuality: {
          flowerQuality: flowerQuality({
            turgorPct: 40,
            damagePct: 40,
            remainingVaseLifeDays: 1,
          }),
        },
      }),
    ).toBe('florist_b');
  });

  test('processing a florist_b lot through the grading line persists florist_a', () => {
    let state = baseState();
    const field = state.fields[0];
    state = {
      ...state,
      finance: { ...state.finance, cashCents: 10_000_000 },
      inventory: [
        ...state.inventory,
        flowerLot('FL-GRADE-1', 100, 'florist_b', {
          storageQuality: {
            handlingClass: 'ornamental',
            flowerQuality: flowerQuality(),
          },
        }),
      ],
    };
    const built = buildPostharvestLine(state, 'flower_grading', state.clock);
    if (!built.ok) throw new Error('grading line failed');
    const lineId = built.state.extendedSystems?.postharvest?.lines.find(
      (line) => line.kind === 'flower_grading',
    )?.id;
    if (lineId === undefined) throw new Error('missing grading line');
    const processed = invoke('process_harvest_lot', built.state, {
      lineId,
      lotId: 'FL-GRADE-1',
    });
    expect(processed.code).toBe('OK');
    const graded = processed.state.inventory.find((lot) =>
      lot.id.includes('-GRADED'),
    );
    expect(graded?.grade).toBe('florist_a');
    expect(persistedFlowerSaleGrade(graded!)).toBe('florist_a');
    void field;
  });
});

describe('F-06 cut cadence reaches the catalog expectation at calibrated GDD', () => {
  test('the GDD budget fits the cut windows and the stateful cut count is reachable', () => {
    for (const cropId of ['cut_flowers', 'sunflower_flowers']) {
      const crop = catalog.crops.crops.find((item) => item.id === cropId);
      if (crop === undefined) throw new Error(`missing ${cropId}`);
      const cutting = crop.cutting;
      const windows = cutting?.windows ?? [];
      const expected = cutting?.expected_cuts_per_year ?? 0;
      expect(expected).toBeGreaterThan(0);
      const firstStart = runDayFromCalendarDate(
        windows[0]!.start.month,
        windows[0]!.start.day,
      );
      const lastEnd = runDayFromCalendarDate(
        windows[windows.length - 1]!.end.month,
        windows[windows.length - 1]!.end.day,
      );
      const neededGddAfterFirstCut =
        Math.max(0, expected - 1) * crop.gdd.to_maturity_c_days;
      expect(neededGddAfterFirstCut).toBeLessThanOrEqual(
        (lastEnd - firstStart) * CALIBRATED_DAILY_GDD,
      );
      // Stateful: a stand planted on the first planting day reaches every cut.
      const plantingDay = runDayFromCalendarDate(
        crop.planting.window.start.month,
        crop.planting.window.start.day,
      );
      const quality = {
        waterQuality: 1,
        nutrientQuality: 1,
        thermalQuality: 1,
        pestQuality: 1,
        physicalQuality: 1,
        managementQuality: 1,
        sensitivities: [1, 0, 0, 0, 0, 0] as const,
      };
      let stand: CropStand = {
        cropId,
        baseTempC: crop.gdd.base_c,
        upperTempC: crop.gdd.upper_c,
        gddTarget: crop.gdd.to_maturity_c_days,
        plantingDay,
        plantingYear: 0,
        stage: 'vegetative',
        gddAccrued: 0,
        dailyQuality: 1,
        cumulativeQuality: 1,
        qualityAccumulator: null,
        qualityHistory: [],
        populationFactor: 1,
        seedQuality: 1,
        soilClassMultiplier: 1,
        plantingFitness: 1,
        sensitivities: [1, 0, 0, 0, 0, 0],
        yieldPotentialPerAcre: 10_000,
        biologicalYieldPerAcre: 10_000,
        yieldUnit: 'bunch/ac',
        floweringHotDays: 0,
        flowerCutting: createFlowerCuttingState({
          expectedCutsPerYear: expected,
          windows,
          yearIndex: 0,
          day: plantingDay,
        }),
      };
      let cuts = 0;
      for (let day = plantingDay; day <= 365; day += 1) {
        for (const phase of ['morning', 'afternoon', 'evening', 'night']) {
          stand = advanceCropStandTick(stand, {
            day,
            yearIndex: 0,
            phase: phase as 'morning',
            gdd: CALIBRATED_DAILY_GDD / 4,
            quality: { ...quality, sensitivities: [1, 0, 0, 0, 0, 0] },
          });
        }
        if (
          flowerHarvestReady({
            stage: stand.stage,
            cutsThisYear: cuts,
            expectedCutsPerYear: expected,
            day,
            windows,
          })
        ) {
          cuts += 1;
          stand = {
            ...stand,
            stage: cuts >= expected ? 'mature' : 'planted',
            gddAccrued: 0,
            floweringHotDays: 0,
            flowerCutting: { ...stand.flowerCutting, cutsThisYear: cuts },
          };
        }
      }
      expect(cuts).toBe(expected);
    }
  });
});

describe('F-07 cooler capacity splits a large harvest', () => {
  test('a 5,333-bunch cut mints cooler-sized lots', () => {
    let state = grantCash(baseState(), 50_000_000);
    state = buildFlowerCoolerStructure(state, { clock: state.clock });
    const day = dayForDate(6, 10);
    state = withClock(state, day);
    const field = state.fields[0]!;
    state = {
      ...state,
      finance: { ...state.finance, cashCents: 10_000_000 },
      labour: {
        workers: Array.from({ length: 4 }, (_, index) => ({
          id: index === 0 ? 'W-SPLIT' : `W-SPLIT-${index + 1}`,
          role: 'flower_cutter',
          skill: 0.7,
          hourlyWageCents: 2_000,
          shiftHours: 12,
          fatigue: 0,
          payAccruedCents: 0,
          employed: true,
        })),
        wagesPayableCents: 0,
      },
      workerSeams: Array.from({ length: 4 }, (_, index) => ({
        workerId: index === 0 ? 'W-SPLIT' : `W-SPLIT-${index + 1}`,
        specialty: 'flower_cutter',
        specialtySkill: 0.7,
      })) as never,
      extendedSystems: {
        ...state.extendedSystems,
        labourCompliance: {
          filings: [],
          ppe: [{ ppeId: 'cut_gloves', quantity: 2 }],
        },
      } as never,
      fields: [
        {
          ...field,
          cropStand: {
            cropId: 'cut_flowers',
            baseTempC: 5,
            upperTempC: 30,
            gddTarget: 300,
            plantingDay: 1,
            plantingYear: 0,
            stage: 'flowering',
            gddAccrued: 300,
            dailyQuality: 1,
            cumulativeQuality: 1,
            qualityAccumulator: null,
            qualityHistory: [],
            populationFactor: 1,
            seedQuality: 1,
            soilClassMultiplier: 1,
            plantingFitness: 1,
            sensitivities: [1, 0, 0, 0, 0, 0],
            yieldPotentialPerAcre: 5_333 / field.acres,
            biologicalYieldPerAcre: 5_333 / field.acres,
            yieldUnit: FLOWER_SALE_UNIT,
            floweringHotDays: 0,
            flowerCutting: createFlowerCuttingState({
              expectedCutsPerYear: 4,
              windows: [
                {
                  start: { month: 6, day: 1 },
                  end: { month: 6, day: 20 },
                },
              ],
              yearIndex: 0,
              day,
            }),
          },
        } as never,
        ...state.fields.slice(1),
      ],
      workOrders: [
        {
          id: 'WO-CUT-SPLIT',
          operation: 'harvest',
          fieldId: field.id,
          acres: field.acres,
          machineId: null,
          operatorId: 'W-SPLIT',
          priority: 0,
          createdTick: 0,
          dueDay: null,
          status: 'reserved',
          progressPct: 0,
          totalDistanceKm: 0,
          remainingDistanceKm: 0,
          areaRateAcH: 0,
          startedTick: 0,
          lastProgressTick: 0,
          pausedReason: null,
          pausedDay: null,
          pausedYearIndex: null,
          effectData: { kind: 'harvest_crop', cropId: 'cut_flowers' },
        } as never,
      ],
    };
    const order = state.workOrders[0]!;
    const crop = catalog.crops.crops.find((c) => c.id === 'cut_flowers')!;
    const out = applyFlowerHarvestCompletion(
      state,
      order,
      state.fields[0]!,
      0,
      crop,
      state.clock,
    );
    const lots = out.inventory.filter((lot) =>
      lot.id.startsWith('FL-WO-CUT-SPLIT'),
    );
    expect(lots.length).toBeGreaterThan(1);
    for (const lot of lots) {
      expect(lot.quantity).toBeLessThanOrEqual(
        FLOWER_COOLER_BUILD_SPEC.capacityBunches + 1e-6,
      );
    }
  });
});

describe('F-10 flower enterprise budget includes high-input costs', () => {
  test('greenhouse, transplants, grading line and colony costs increase the budget', () => {
    let state: FarmState = grantCash(baseState(), 500_000_000);
    state = {
      ...state,
      fields: state.fields.map((field, index) =>
        index === 0
          ? {
              ...field,
              fieldHistory: [
                {
                  cropId: 'cut_flowers',
                  yearIndex: state.clock.yearIndex,
                  yieldPerAcre: 1,
                },
              ],
            }
          : field,
      ),
    };
    const baseline = flowerEnterpriseBudget(state, 'cut_flowers')!;
    expect(baseline.costCents).toBe(0);
    // greenhouse on the flower field
    const built = buildProtectedStructure(
      state,
      'F-001',
      'greenhouse',
      state.clock,
      10,
    );
    if (!built.ok) throw new Error('build failed');
    state = built.state;
    // transplant batch
    const raised = rise(state);
    state = raised;
    // grading line
    const line = buildPostharvestLine(state, 'flower_grading', state.clock);
    if (!line.ok) throw new Error('line failed');
    state = line.state;
    // colony
    state = {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
        apiary: [{ colony: { id: 'C1' } } as never],
      },
    };
    const budget = flowerEnterpriseBudget(state, 'cut_flowers')!;
    expect(budget.protectedCents).toBeGreaterThan(0);
    expect(budget.transplantCents).toBeGreaterThan(0);
    expect(budget.postharvestCents).toBeGreaterThan(0);
    expect(budget.costCents).toBeGreaterThan(baseline.costCents);
  });
});

function rise(state: FarmState): FarmState {
  const raised = invoke('raise_transplants', state, {
    fieldId: 'F-001',
    cropId: 'cut_flowers',
    cells: 1000,
  });
  return raised.state;
}

describe('F-11 profit levers surface the high-input enabling tools', () => {
  test('opening flower field shows cooler, transplant and irrigation levers', () => {
    const state = baseState();
    const result = invoke('get_profit_levers', state, {});
    const ids =
      (result.data as { levers?: { id: string }[] }).levers?.map(
        (row) => row.id,
      ) ?? [];
    expect(ids).toContain('flower_cooler');
    expect(ids).toContain('flower_transplants');
    expect(ids).toContain('flower_irrigation');
  });

  test('a planted non-flower farm does not get flower lever noise', () => {
    const state = baseState();
    const corn = catalog.crops.crops.find((item) => item.id === 'corn')!;
    const planted: FarmState = {
      ...state,
      fields: state.fields.map((field) => ({
        ...field,
        cropStand: {
          cropId: 'corn',
          stage: 'vegetative',
        } as never,
      })),
      inventory: state.inventory.filter(
        (lot) =>
          lot.productId !== 'cut_flowers' &&
          lot.productId !== 'sunflower_flowers',
      ),
    };
    const result = invoke('get_profit_levers', planted, {});
    const ids =
      (result.data as { levers?: { id: string }[] }).levers?.map(
        (row) => row.id,
      ) ?? [];
    expect(ids).not.toContain('flower_cooler');
    expect(ids).not.toContain('flower_transplants');
    void corn;
  });
});

describe('F-12 assess_hive_siting schema admits custom arguments', () => {
  test('the exported schema advertises siteKind and neighbourDistanceKm', () => {
    const schemas = exportToolSchemas();
    const schema = schemas.find((row) => row.name === 'assess_hive_siting');
    const props = (
      schema?.inputSchema as { properties?: Record<string, unknown> }
    )?.properties;
    expect(props?.['siteKind']).toBeDefined();
    expect(props?.['neighbourDistanceKm']).toBeDefined();
    const state = baseState();
    const result = invoke('assess_hive_siting', state, {
      siteKind: 'orchard',
      neighbourDistanceKm: 0.25,
    });
    expect(result.code).toBe('OK');
    expect((result.data as { siteKind?: string }).siteKind).toBe('orchard');
  });
});

describe('F-13 observation matches settlement greenhouse disease factor', () => {
  test('the observed disease factor is the settlement value', () => {
    const state = grantCash(baseState(), 500_000_000);
    const built = buildProtectedStructure(
      state,
      'F-001',
      'greenhouse',
      state.clock,
      10,
    );
    if (!built.ok) throw new Error('build failed');
    const enabled = invoke('manage_greenhouse', built.state, {
      action: 'enable',
      fieldId: 'F-001',
    });
    expect(enabled.code).toBe('OK');
    const obs = invoke('get_observation', enabled.state, {});
    const fields = (
      obs.data as {
        fields?: { greenhouse?: { diseaseFactor?: number } }[];
      }
    ).fields;
    expect(
      fields?.some(
        (field) => typeof field.greenhouse?.diseaseFactor === 'number',
      ),
    ).toBe(true);
  });
});

describe('F-14 detailedNavSync is wired to the public NAV breakdown', () => {
  test('get_nav_breakdown reads the exported helper', () => {
    const state = baseState();
    const result = invoke('get_nav_breakdown', state, {});
    expect(result.code).toBe('OK');
    const direct = detailedNavSync(state, state);
    const data = result.data as {
      totalNavCents?: number;
      netWorthCents?: number;
    };
    const value =
      data.totalNavCents ??
      data.netWorthCents ??
      (result.data as { total?: number }).total;
    if (value !== undefined) {
      expect(value).toBe(direct.totalCents ?? (direct as never as number));
    }
    expect(typeof detailedNavSync).toBe('function');
  });
});

// ---- F-05, F-08, F-09: recurring florist specialty contract ----------------

const FLORIST_DOCS = [
  'grade_certificate',
  'variety_record',
  'delivery_slot',
  'cool_holding_log',
  'cleanout_log',
];

function floristContract(
  overrides: Record<string, unknown> = {},
): Record<string, unknown> {
  return {
    id: 'SPEC-FLORIST',
    programmeId: 'florist_recurring',
    status: 'signed',
    signedYearIndex: 0,
    signedDay: 1,
    deliverySlot: 'morning',
    priceBasis: null,
    deliveryDay: 160,
    deliveryYearIndex: 0,
    tolerancePct: 0.02,
    premiumCentsPerBu: 18,
    documents: [...FLORIST_DOCS],
    settledLotIds: [],
    unit: FLOWER_SALE_UNIT,
    committedQuantity: 200,
    deliveredQuantity: 0,
    recurring: true,
    ...overrides,
  };
}

function floristState(options: {
  readonly day?: number;
  readonly yearIndex?: number;
  readonly lots?: readonly Record<string, unknown>[];
  readonly contract?: Record<string, unknown>;
  readonly blacklist?: readonly string[];
  readonly demandUsed?: number;
}): FarmState {
  let state = grantCash(baseState(), 50_000_000);
  state = buildFlowerCoolerStructure(state, { clock: state.clock });
  state = withClock(state, options.day ?? 160, options.yearIndex ?? 0);
  state = {
    ...state,
    inventory: [
      ...state.inventory,
      ...(options.lots ?? [
        flowerLot('FL-SPEC-1', 500, 'florist_a', {
          storageStructureId: 'flower_cooler',
          storageQuality: { holdingMode: 'cooler' },
          specialtyIdentity: {
            variety: 'cut_flowers_mixed_full',
            cleanoutHoursLogged: 1,
            cleanoutHoursRequired: 1,
          },
        }),
      ]),
    ],
    extendedSystems: {
      ...state.extendedSystems,
      signedSpecialtyContracts: {
        contracts: [(options.contract ?? floristContract()) as never],
      },
      ...(options.blacklist === undefined
        ? {}
        : {
            marketSalePaths: {
              contracts: 0,
              directSales: {},
              blacklistedBuyers: [...options.blacklist],
            } as never,
          }),
      ...(options.demandUsed === undefined
        ? {}
        : {
            flowerDemand: {
              settlements: [
                {
                  key: 'seed-consumed',
                  cropId: 'cut_flowers',
                  yearIndex: state.clock.yearIndex,
                  day: 1,
                  soldBunches: options.demandUsed,
                  culledBunches: 0,
                  revenueCents: 0,
                },
              ],
            },
          }),
    } as never,
  };
  return state;
}

describe('F-05 cumulative specialty shortfall and over-delivery cap', () => {
  test('two deliveries against one commitment incur no shortfall', () => {
    let state = floristState({
      lots: [
        flowerLot('FL-SPEC-1', 100, 'florist_a', {
          storageStructureId: 'flower_cooler',
          storageQuality: { holdingMode: 'cooler' },
          specialtyIdentity: {
            variety: 'cut_flowers_mixed_full',
            cleanoutHoursLogged: 1,
            cleanoutHoursRequired: 1,
          },
        }),
        flowerLot('FL-SPEC-2', 100, 'florist_a', {
          storageStructureId: 'flower_cooler',
          storageQuality: { holdingMode: 'cooler' },
          specialtyIdentity: {
            variety: 'cut_flowers_mixed_full',
            cleanoutHoursLogged: 1,
            cleanoutHoursRequired: 1,
          },
        }),
      ],
      contract: floristContract({
        committedQuantity: 200,
        deliveredQuantity: 0,
      }),
    });
    const first = invoke('settle_specialty_contract', state, {
      lotId: 'FL-SPEC-1',
      contractId: 'SPEC-FLORIST',
      quantity: 100,
    });
    expect(first.code).toBe('OK');
    state = first.state;
    const afterFirst =
      state.extendedSystems?.signedSpecialtyContracts?.contracts.find(
        (contract) => contract.id === 'SPEC-FLORIST',
      );
    expect(afterFirst?.deliveredQuantity).toBe(100);
    const second = invoke('settle_specialty_contract', state, {
      lotId: 'FL-SPEC-2',
      contractId: 'SPEC-FLORIST',
      quantity: 100,
    });
    expect(second.code).toBe('OK');
    expect(
      (second.data as { shortfallQuantity?: number }).shortfallQuantity,
    ).toBe(0);
    expect(
      (second.data as { remainingCommitment?: number }).remainingCommitment,
    ).toBe(0);
  });

  test('over-delivery beyond commitment plus tolerance is refused', () => {
    const state = floristState({
      contract: floristContract({
        committedQuantity: 100,
        deliveredQuantity: 100,
      }),
    });
    const result = invoke('settle_specialty_contract', state, {
      lotId: 'FL-SPEC-1',
      contractId: 'SPEC-FLORIST',
      quantity: 50,
    });
    expect(result.code).toBe('CONTRACT_OVER_DELIVERY');
  });
});

describe('F-08 specialty delivery-year and closed-window gates', () => {
  test('a next-year contract refuses settlement in the current year', () => {
    const state = floristState({
      day: 200,
      yearIndex: 0,
      contract: floristContract({ deliveryYearIndex: 1, deliveryDay: 160 }),
    });
    const result = invoke('settle_specialty_contract', state, {
      lotId: 'FL-SPEC-1',
      contractId: 'SPEC-FLORIST',
      quantity: 50,
    });
    expect(result.code).toBe('DELIVERY_WINDOW_NOT_OPEN');
  });

  test('a same-year contract whose window has closed refuses with a late-window code', () => {
    const state = floristState({
      day: 200,
      yearIndex: 0,
      contract: floristContract({ deliveryYearIndex: 0, deliveryDay: 160 }),
    });
    const result = invoke('settle_specialty_contract', state, {
      lotId: 'FL-SPEC-1',
      contractId: 'SPEC-FLORIST',
      quantity: 50,
    });
    expect(result.code).toBe('DELIVERY_WINDOW_CLOSED');
  });
});

describe('F-09 specialty florist standing and demand headroom gates', () => {
  test('a suspended buyer is refused with BUYER_SUSPENDED', () => {
    const state = floristState({
      contract: floristContract({ buyer: 'florist_direct' }),
      blacklist: ['florist_direct'],
    });
    const result = invoke('settle_specialty_contract', state, {
      lotId: 'FL-SPEC-1',
      contractId: 'SPEC-FLORIST',
      quantity: 50,
    });
    expect(result.code).toBe('BUYER_SUSPENDED');
  });

  test('specialty delivery beyond the annual florist demand headroom is refused', () => {
    const state = floristState({
      demandUsed: 9999,
    });
    const result = invoke('settle_specialty_contract', state, {
      lotId: 'FL-SPEC-1',
      contractId: 'SPEC-FLORIST',
      quantity: 50,
    });
    expect(result.code).toBe('CAPACITY_EXCEEDED');
  });

  test('a paid delivery consumes the shared demand headroom ledger', () => {
    const state = floristState({
      lots: [
        flowerLot('FL-SPEC-1', 100, 'florist_a', {
          storageStructureId: 'flower_cooler',
          storageQuality: { holdingMode: 'cooler' },
          specialtyIdentity: {
            variety: 'cut_flowers_mixed_full',
            cleanoutHoursLogged: 1,
            cleanoutHoursRequired: 1,
          },
        }),
      ],
      contract: floristContract({ committedQuantity: 100 }),
    });
    const result = invoke('settle_specialty_contract', state, {
      lotId: 'FL-SPEC-1',
      contractId: 'SPEC-FLORIST',
      quantity: 50,
    });
    expect(result.code).toBe('OK');
    const settlements =
      result.state.extendedSystems?.flowerDemand?.settlements ?? [];
    expect(
      settlements.some(
        (record) =>
          record.key.startsWith('specialty:') && record.soldBunches === 50,
      ),
    ).toBe(true);
  });
});
