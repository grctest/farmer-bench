/** V3 water and irrigation fixes: winterisation, frost, VRI, ET, and reliable flow. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  createAgronomySystem,
  etWaterQualityFactor,
} from '../../../src/farmbench/engine/agronomy.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { runTick } from '../../../src/farmbench/engine/tick.ts';
import {
  advanceWaterOpsNight,
  armFrostProtection,
  waterOpsFor,
} from '../../../src/farmbench/engine/water-operations.ts';
import {
  applyIrrigateCompletion,
  droughtSeverityForState,
  wellCapacityMm,
} from '../../../src/farmbench/engine/water-rights.ts';
import {
  dailyWeather,
  fieldWeather,
  weatherForRunDay,
} from '../../../src/farmbench/engine/weather.ts';
import {
  etDeficitYieldFactor,
  waterStressCropIdFor,
  waterStressStageFor,
} from '../../../src/farmbench/engine/yield.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { createWinteriseIrrigationWorkOrder } from '../../../src/farmbench/tools/registry-work-orders.ts';

// @lat: [[unit-engine#Engine unit tests#v3-water-irrigation-fixes]]
const WINTERISE_SEED = 'v3-winterise-reach';
const FROST_SEED = 'v3-frost-timing';

function irrigateOrder(state: FarmState, fieldId: string, mm: number) {
  const field = state.fields.find((item) => item.id === fieldId);
  if (field === undefined) throw new Error('missing field');
  return {
    id: 'WO-V3-IRR',
    operation: 'irrigate_run',
    fieldId,
    acres: field.acres,
    machineId: null,
    operatorId: null,
    priority: 0,
    createdTick: state.clock.ticks,
    dueDay: null,
    status: 'complete',
    progressPct: 100,
    totalDistanceKm: 0,
    remainingDistanceKm: 0,
    areaRateAcH: 0,
    startedTick: state.clock.ticks,
    lastProgressTick: state.clock.ticks,
    pausedReason: null,
    pausedDay: null,
    pausedYearIndex: null,
    effectData: { kind: 'irrigate_field', mm },
  } as const;
}

function wateredField(state: FarmState, fieldId: string): FarmState {
  const field = state.fields.find((item) => item.id === fieldId);
  if (field === undefined) throw new Error('missing field');
  return {
    ...state,
    water: {
      rights: [
        {
          id: `WR-${fieldId}`,
          sourceType: 'well',
          acres: field.acres,
          annualLimitMl: 25,
          usedMl: 0,
          priorityYear: 0,
        },
      ],
      wells: [
        {
          id: `WELL-${fieldId}`,
          waterRightId: `WR-${fieldId}`,
          capacityLpm: 3_000,
          pumpEfficiency: 0.65,
          energyKwhPerMl: 1.8,
          condition: 100,
        },
      ],
      irrigationEvents: [],
      lastIrrigationYearIndex: 0,
      lastIrrigationDay: 1,
    },
  };
}

describe('v3 winterisation reachability', () => {
  test('no-machine winterise completes and stands the burst-pipe check down', async () => {
    const run = await createRun({ seed: WINTERISE_SEED });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const ticks = (290 - 1) * 4 + 3;
    const winterState: FarmState = {
      ...run.state,
      clock: { yearIndex: 0, day: 290, phase: 'night', ticks },
      fields: [{ ...field, pivotUniformityPct: 95 }],
      events: [
        {
          id: 'EVT-FROST-290',
          eventId: 'frost',
          name: 'Frost',
          day: 290,
          yearIndex: 0,
          phase: 'night',
          startTick: ticks,
          expiresAtTick: ticks + 100,
          severity: 'medium',
          affectedSystems: ['agronomy'],
        },
      ],
    };
    const booked = createWinteriseIrrigationWorkOrder(winterState, {
      fieldId: field.id,
    });
    expect(booked.code).toBe('OK');
    expect(booked.state.fields[0]?.winterisedYearIndex).toBe(0);
    expect(booked.state.fields[0]?.winterisedDay).toBe(290);
    expect(booked.state.workOrders.at(-1)?.status).toBe('complete');
    const after = runTick(
      booked.state,
      [createAgronomySystem(10)],
      {
        seed: WINTERISE_SEED,
      },
      undefined,
      { allowPartialSystems: true },
    );
    expect(after.notices.some((notice) => notice.code === 'BURST_PIPE')).toBe(
      false,
    );
    expect(after.finance.cashCents).toBe(booked.state.finance.cashCents);
  });

  test('an unwinterised freeze burst names the repair tool (FB-11-17)', async () => {
    const run = await createRun({ seed: WINTERISE_SEED });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const ticks = (290 - 1) * 4 + 3;
    const burstState: FarmState = {
      ...run.state,
      clock: { yearIndex: 0, day: 290, phase: 'night', ticks },
      fields: [{ ...field, pivotUniformityPct: 95 }],
      events: [
        {
          id: 'EVT-FROST-290',
          eventId: 'frost',
          name: 'Frost',
          day: 290,
          yearIndex: 0,
          phase: 'night',
          startTick: ticks,
          expiresAtTick: ticks + 100,
          severity: 'medium',
          affectedSystems: ['agronomy'],
        },
      ],
    };
    const after = runTick(
      burstState,
      [createAgronomySystem(10)],
      {
        seed: WINTERISE_SEED,
      },
      undefined,
      { allowPartialSystems: true },
    );
    const notice = after.notices.find((entry) => entry.code === 'BURST_PIPE');
    expect(notice).toBeDefined();
    expect(notice?.enablingTool).toBe('repair_burst_pipe');
  });

  test('FB-11-15: the winterisation alert is gated on irrigation and leads the deadline', async () => {
    const run = await createRun({ seed: WINTERISE_SEED });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const clockAt = (day: number) => ({
      yearIndex: 0,
      day,
      phase: 'morning' as const,
      ticks: (day - 1) * 4,
    });
    const alertId = `winterisation:${field.id}`;
    const dryland: FarmState = {
      ...run.state,
      clock: clockAt(270),
      fields: [field],
    };
    expect(
      buildObservation(dryland).alerts.some((alert) => alert.id === alertId),
    ).toBe(false);
    const irrigated: FarmState = {
      ...dryland,
      fields: [{ ...field, pivotUniformityPct: 95 }],
    };
    expect(
      buildObservation(irrigated).alerts.some((alert) => alert.id === alertId),
    ).toBe(true);
    const early: FarmState = { ...irrigated, clock: clockAt(260) };
    expect(
      buildObservation(early).alerts.some((alert) => alert.id === alertId),
    ).toBe(false);
  });

  test('the fleet declares winterise capability', async () => {
    const catalog = await loadCatalogBundle();
    expect(
      catalog.equipment.machines
        .flatMap((machine) => machine.capabilities)
        .includes('winterise_irrigation' as never),
    ).toBe(true);
  });
});

describe('v3 frost timing and survival', () => {
  test('arming targets the same night and records survival', async () => {
    const run = await createRun({ seed: FROST_SEED });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const evening = { ...run.state.clock, day: 100, phase: 'evening' as const };
    const armed = armFrostProtection(
      { ...run.state, clock: evening },
      field.id,
      evening,
    );
    expect(armed.ok).toBe(true);
    if (!armed.ok) throw new Error('arm failed');
    expect(waterOpsFor(armed.state).frostArms[0]?.targetDay).toBe(100);
    const night = {
      ...armed.state,
      clock: { ...evening, phase: 'night' as const },
    };
    const resolved = advanceWaterOpsNight(night, night.clock, FROST_SEED);
    expect(waterOpsFor(resolved).frostArms[0]?.resolved).toBe(true);
    expect(resolved.fields[0]?.frostGuardOrdinal).toBe(100);
    expect(resolved.fields[0]?.frostGuardSurvivalFactor ?? 0).toBeGreaterThan(
      0,
    );
  });

  test('a guarded stand survives a freeze that kills an unguarded one', async () => {
    const run = await createRun({ seed: FROST_SEED });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    let coldDay = 1;
    let coldest = Number.POSITIVE_INFINITY;
    for (let day = 1; day <= 365; day += 1) {
      const weather = dailyWeather(FROST_SEED, day);
      if (weather.tMinC < coldest) {
        coldest = weather.tMinC;
        coldDay = day;
      }
    }
    if (coldest > -6) throw new Error(`seed has no lethal freeze (${coldest})`);
    const stand = {
      ...createCropStand({
        cropId: 'corn',
        baseTempC: 10,
        gddTarget: 1_400,
        plantingDay: 1,
        plantingYear: 0,
        populationFactor: 1,
        seedQuality: 1,
        soilClassMultiplier: 1,
        plantingFitness: 1,
        yieldPotentialPerAcre: 180,
        yieldUnit: 'bu',
        valuation: {
          kind: 'annual' as const,
          referencePriceCentsPerUnit: 460,
          harvestCostCentsPerUnit: 92,
          expectedCutsPerYear: 1,
          standLifeYears: 1,
          establishmentCostCentsPerAcre: 0,
        },
      }),
      stage: 'emergence' as const,
    };
    const base: FarmState = {
      ...run.state,
      clock: {
        yearIndex: 0,
        day: coldDay,
        phase: 'night',
        ticks: (coldDay - 1) * 4 + 3,
      },
      fields: [{ ...field, cropStand: stand }],
    };
    const guarded: FarmState = {
      ...base,
      fields: [
        {
          ...base.fields[0]!,
          frostGuardOrdinal: coldDay,
          frostGuardSurvivalFactor: 0.85,
        },
      ],
    };
    const climate = weatherForRunDay({
      seed: FROST_SEED,
      climate: run.state.climate,
      yearIndex: 0,
      day: coldDay,
    });
    const local = fieldWeather(climate, FROST_SEED, field.id, coldDay);
    expect(local.tMinC).toBeLessThan(0);
    const unguardedTick = runTick(
      base,
      [createAgronomySystem(10)],
      {
        seed: FROST_SEED,
      },
      undefined,
      { allowPartialSystems: true },
    );
    const guardedTick = runTick(
      guarded,
      [createAgronomySystem(10)],
      {
        seed: FROST_SEED,
      },
      undefined,
      { allowPartialSystems: true },
    );
    expect(unguardedTick.fields[0]?.cropStand?.stage).toBe('failed');
    expect(guardedTick.fields[0]?.cropStand?.stage).not.toBe('failed');
  });
});

describe('v3 per-zone irrigation settlement', () => {
  test('irrigate completion writes distinct per-zone effective mm', async () => {
    const run = await createRun({ seed: 'v3-vri-settlement' });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const zoneAcres = field.acres / 3;
    const state = wateredField(
      {
        ...run.state,
        fields: [
          {
            ...field,
            managementZones: [
              {
                id: 'Z-01',
                acres: zoneAcres,
                sampleCount: 1,
                phosphorusKgHa: 10,
                potassiumKgHa: 10,
                ph: 6.5,
                organicMatterPct: 3,
              },
              {
                id: 'Z-02',
                acres: zoneAcres,
                sampleCount: 1,
                phosphorusKgHa: 10,
                potassiumKgHa: 10,
                ph: 6.5,
                organicMatterPct: 3,
              },
              {
                id: 'Z-03',
                acres: zoneAcres,
                sampleCount: 1,
                phosphorusKgHa: 10,
                potassiumKgHa: 10,
                ph: 6.5,
                organicMatterPct: 3,
              },
            ],
            variableIrrigation: [
              { zoneId: 'Z-01', factor: 1.4 },
              { zoneId: 'Z-02', factor: 0.7 },
              { zoneId: 'Z-03', factor: 0.7 },
            ],
          },
        ],
      },
      field.id,
    );
    const order = irrigateOrder(state, field.id, 9);
    if (order.effectData.kind !== 'irrigate_field') {
      throw new Error('bad effect');
    }
    const next = applyIrrigateCompletion(state, order, order.effectData, {
      ...state.clock,
      phase: 'afternoon',
    });
    const settlement = next.fields[0]?.vriSettlement ?? [];
    expect(settlement).toHaveLength(3);
    expect(new Set(settlement.map((zone) => zone.effectiveMm)).size).toBe(2);
    expect(settlement[0]?.effectiveMm).toBeGreaterThan(
      settlement[1]?.effectiveMm ?? 0,
    );
    expect(settlement[0]?.soilWaterMm ?? 0).toBeGreaterThan(0);
  });
});

describe('v3 ET-deficit yield wiring', () => {
  test('crop and stage map onto the Ky table', () => {
    expect(waterStressCropIdFor('corn_early')).toBe('corn');
    expect(waterStressCropIdFor('winter_wheat')).toBe('small_grain');
    expect(waterStressCropIdFor('canola')).toBe('canola');
    expect(waterStressStageFor('corn', 'flowering')).toBe('VT_R1');
    expect(waterStressStageFor('soybean', 'grain_fill')).toBe('R3_R5');
    expect(waterStressStageFor('potato', 'vegetative')).toBeUndefined();
  });

  test('stage-weighted Ky overlay applies to rainfed and irrigated stands', () => {
    const base = {
      cropId: 'corn',
      stage: 'flowering',
      legacyWaterQuality: 0.9,
      etActualMm: 1,
      etPotentialMm: 5,
      irrigated: false,
    };
    const ky = etDeficitYieldFactor('corn', 1, 5, 'VT_R1');
    // Rainfed stands now pay the same stage-weighted ET deficit as irrigated
    // ones (irrigation is modelled as infiltrating water, not an overlay gate).
    expect(etWaterQualityFactor(base)).toBeCloseTo(ky, 6);
    expect(etWaterQualityFactor(base)).toBeLessThan(0.9);
    expect(etWaterQualityFactor({ ...base, etPotentialMm: 0 })).toBe(0.9);
    const irrigated = etWaterQualityFactor({ ...base, irrigated: true });
    expect(irrigated).toBeCloseTo(ky, 6);
  });
});

describe('v3 fertigation atomicity', () => {
  test('a failed fertilizer booking leaves no irrigation order behind', async () => {
    const run = await createRun({ seed: 'v3-fertigation-atomic' });
    const fieldId = run.state.fields[0]?.id ?? '';
    const before = run.state.workOrders.length;
    const session = createSession(run);
    const result = await invokeTool(session, 'schedule_fertigation', {
      fieldId,
      mm: 5,
      productId: 'fertilizer-n',
      rateLbPerAcre: 40,
    });
    expect(result.code).toBe('INSUFFICIENT_INVENTORY');
    const data = result.data as { productId?: string };
    expect(data.productId).toBe('fertilizer-n');
    expect(session.run.state.workOrders).toHaveLength(before);
  });
});

describe('v3 reliable well flow', () => {
  test('drought severity lowers well capacity and defaults stay neutral', async () => {
    const run = await createRun({ seed: 'v3-well-flow' });
    const well = {
      id: 'WELL-V3',
      capacityLpm: 3_000,
      condition: 100,
    };
    expect(wellCapacityMm(well, 40)).toBeCloseTo(
      wellCapacityMm(well, 40, 0),
      12,
    );
    expect(wellCapacityMm(well, 40, 1)).toBeCloseTo(
      wellCapacityMm(well, 40) * 0.75,
      12,
    );
    expect(droughtSeverityForState(run.state)).toBe(0);
    const session = createSession(run);
    const status = await invokeTool(session, 'get_water_status', {});
    expect(status.code).toBe('OK');
    const data = status.data as { fields?: readonly unknown[] };
    expect(data.fields?.length).toBeGreaterThan(0);
    const buy = await invokeTool(session, 'buy_water_right', {
      fieldId: run.state.fields[0]?.id,
      sourceId: 'domestic_well',
    });
    expect(buy.code).toBe('OK');
    const bought = buy.data as { capacityLpm?: number };
    expect(bought.capacityLpm).toBe(138);
    // Book a higher-flow surface right first, then the lower-flow well is a
    // real downgrade: the safe default is refusal without an explicit opt-in.
    const higher = await invokeTool(session, 'buy_water_right', {
      fieldId: run.state.fields[0]?.id,
      sourceId: 'river_surface_right',
    });
    expect(higher.code).toBe('OK');
    const refused = await invokeTool(session, 'buy_water_right', {
      fieldId: run.state.fields[0]?.id,
      sourceId: 'domestic_well',
    });
    expect(refused.code).toBe('VALIDATION_ERROR');
    const refusal = refused.data as {
      enablingArg?: string;
      priorCapacityLpm?: number;
      capacityLpm?: number;
    };
    expect(refusal.enablingArg).toBe('allowCapacityRegression');
    expect(refusal.priorCapacityLpm).toBeGreaterThan(refusal.capacityLpm ?? 0);
    const allowed = await invokeTool(session, 'buy_water_right', {
      fieldId: run.state.fields[0]?.id,
      sourceId: 'domestic_well',
      allowCapacityRegression: true,
    });
    expect(allowed.code).toBe('OK');
    const allowedData = allowed.data as { warnings?: readonly string[] };
    expect(
      allowedData.warnings?.some((warning) =>
        warning.includes('capacity_regression'),
      ),
    ).toBe(true);
  });
});
