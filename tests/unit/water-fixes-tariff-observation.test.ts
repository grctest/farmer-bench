/** WF-06/08/15/16: catalog tariff, drought-aware feasibility and status readouts. */
import { describe, expect, test } from 'bun:test';
import { createRun, endPhase } from '../../src/farmbench/engine/facade.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { FROST_PROTECTION_COST_CENTS } from '../../src/farmbench/engine/water-operations.ts';
import {
  applyIrrigateCompletion,
  checkIrrigationFeasibility,
  DROUGHT_ENERGY_UPLIFT_PCT,
  frostProtectionOutcome,
  irrigationEnergyCostCents,
  irrigationEnergyKwh,
} from '../../src/farmbench/engine/water-rights.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';

// @lat: [[unit#Unit test suite#water-fixes-tariff-observation]]
function droughtState(state: FarmState): FarmState {
  return {
    ...state,
    events: [
      ...state.events,
      {
        id: 'EV-DROUGHT-HIGH',
        eventId: 'drought',
        name: 'Drought',
        yearIndex: state.clock.yearIndex,
        day: state.clock.day,
        phase: state.clock.phase,
        startTick: Math.max(0, state.clock.ticks - 1),
        expiresAtTick: state.clock.ticks + 100,
        severity: 'high',
        affectedSystems: ['agronomy'],
      },
    ],
  };
}

function wateredField(
  state: FarmState,
  tariff?: number,
  sourceType: 'well' | 'surface' | 'reclaimed' = 'surface',
): FarmState {
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing field');
  return {
    ...state,
    water: {
      rights: [
        {
          id: `WR-${field.id}`,
          sourceType,
          acres: field.acres,
          annualLimitMl: 80,
          usedMl: 0,
          ...(tariff === undefined ? {} : { energyCostCentsPerKwh: tariff }),
        },
      ],
      wells: [
        {
          id: `WELL-${field.id}`,
          capacityLpm: 3_000,
          condition: 100,
          pumpEfficiency: 0.65,
          energyKwhPerMl: 0.9,
        },
      ],
      irrigationEvents: [],
    },
  };
}

function irrigateOrder(state: FarmState, mm: number) {
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing field');
  return {
    id: 'WO-WF-06',
    operation: 'irrigate_run',
    fieldId: field.id,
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
    effectData: { kind: 'irrigate_field' as const, mm },
  };
}

describe('WF-06 one tariff authority', () => {
  test('the purchase persists the catalog tariff and settlement posts it', async () => {
    const run = await createRun({ seed: 'water-fixes-wf06' });
    const fieldId = run.state.fields[0]?.id ?? '';
    const session = createSession(run);
    const bought = await invokeTool(session, 'buy_water_right', {
      fieldId,
      sourceId: 'river_surface_right',
    });
    expect(bought.code).toBe('OK');
    const boughtData = bought.data as { energyCostCentsPerKwh?: number };
    expect(boughtData.energyCostCentsPerKwh).toBe(11);
    const right = session.run.state.water?.rights?.[0];
    expect(right?.energyCostCentsPerKwh).toBe(11);

    const state = wateredField(session.run.state, 14);
    const order = irrigateOrder(state, 10);
    const settled = applyIrrigateCompletion(
      state,
      order as never,
      order.effectData,
      state.clock,
    );
    const expected = irrigationEnergyCostCents({
      mm: 10,
      acres: order.acres,
      ...(state.water?.wells?.[0] === undefined
        ? {}
        : { well: state.water.wells[0] }),
      electricityCentsPerKwh: 14,
    });
    expect(settled.water?.irrigationEvents?.[0]?.costCents).toBe(expected);
    expect(
      settled.ledger.postings
        .at(-1)
        ?.entries.find((entry) => entry.accountId === 'utilities')?.amountCents,
    ).toBe(expected);
  });
});

describe('WF-08 feasibility sees the drought cut', () => {
  test('an over-limit pass is refused at order time under drought', async () => {
    const run = await createRun({ seed: 'water-fixes-wf08' });
    const plain = wateredField(run.state, undefined, 'well');
    const field = plain.fields[0] as FarmState['fields'][number];
    const input = {
      ...(plain.water === undefined ? {} : { water: plain.water }),
      field,
      mm: 25,
      acres: field.acres,
      yearIndex: plain.clock.yearIndex,
      day: plain.clock.day,
    };
    const clear = checkIrrigationFeasibility(input);
    const dry = checkIrrigationFeasibility({
      ...input,
      droughtSeverity: 1,
    });
    if (!clear.ok) throw new Error('clear feasibility failed');
    expect(dry.ok).toBe(false);
    if (dry.ok) throw new Error('drought feasibility should reject');
    expect(dry.code).toBe('WELL_CAPACITY_EXCEEDED');
    expect(dry.data['remainingCapacityMm']).toBeCloseTo(
      clear.capacityMm * 0.75,
      9,
    );

    // The surface cut is source-graded: at severity 1 it takes availability
    // to zero, so a surface right has no remaining capacity at all.
    const surface = wateredField(run.state, undefined, 'surface');
    const surfaceField = surface.fields[0] as FarmState['fields'][number];
    const surfaceDry = checkIrrigationFeasibility({
      ...(surface.water === undefined ? {} : { water: surface.water }),
      field: surfaceField,
      mm: 1,
      acres: surfaceField.acres,
      yearIndex: surface.clock.yearIndex,
      day: surface.clock.day,
      droughtSeverity: 1,
    });
    expect(surfaceDry.ok).toBe(false);
    if (surfaceDry.ok) throw new Error('surface drought should reject');
    // A drought-closed source is a distinct refusal from an exhausted annual
    // allocation: the drought cutoff names the source status tool and a
    // drought remedy instead of telling the agent to buy more volume.
    expect(surfaceDry.code).toBe('SOURCE_UNAVAILABLE_DROUGHT');
    expect(surfaceDry.data['enablingTool']).toBe('get_water_status');
    expect(surfaceDry.data['remedies']).toContain('wait_for_drought_end');

    const session = createSession({
      ...run,
      state: droughtState(wateredField(run.state, undefined, 'well')),
    });
    const result = await invokeTool(session, 'irrigate_field', {
      fieldId: field.id,
      mm: 25,
    });
    expect(result.code).toBe('WELL_CAPACITY_EXCEEDED');
  });

  test('a completion clamp is disclosed with a named notice', async () => {
    const run = await createRun({ seed: 'water-fixes-wf08-clamp' });
    const state = wateredField(run.state, 11);
    const order = irrigateOrder(state, 25);
    const settled = applyIrrigateCompletion(
      droughtState(state),
      order as never,
      order.effectData,
      state.clock,
    );
    expect(
      settled.notices.some(
        (notice) => notice.code === 'IRRIGATION_CAPACITY_CLAMPED',
      ),
    ).toBe(true);
  });
});

describe('WF-15 status observation', () => {
  test('sources expose severity, availability, capacity and tariff', async () => {
    const run = await createRun({ seed: 'water-fixes-wf15' });
    const session = createSession({
      ...run,
      state: droughtState(wateredField(run.state)),
    });
    const result = await invokeTool(session, 'get_water_status', {});
    expect(result.code).toBe('OK');
    const data = result.data as {
      sources?: readonly {
        id: string;
        droughtSeverity: number;
        availabilityFactor: number;
        capacityLpm: number;
        costCentsPerMl: number;
      }[];
      rights?: readonly { remainingLitres: number }[];
    };
    const surface = data.sources?.find(
      (source) => source.id === 'river_surface_right',
    );
    expect(surface?.droughtSeverity).toBe(1);
    expect(surface?.availabilityFactor).toBe(0);
    expect(surface?.capacityLpm).toBe(0);
    expect(surface?.costCentsPerMl).toBe(
      Math.round(9 * 11),
    );
    // The annual allocation follows the same drought cut as the daily capacity.
    expect(data.rights?.[0]?.remainingLitres).toBe(0);
  });
});

describe('WF-16 frost cost authority', () => {
  test('arming price and advisory outcome share one constant', () => {
    expect(
      frostProtectionOutcome({ forecastMinC: -2, protectedCrop: true })
        .costCents,
    ).toBe(FROST_PROTECTION_COST_CENTS);
  });
});

describe('drought pumping energy uplift', () => {
  test('the same pass costs more under a high drought and posts once', async () => {
    const run = await createRun({ seed: 'water-fixes-drought-energy' });
    const state = wateredField(run.state, 11, 'well');
    const field = state.fields[0]!;
    const well = state.water?.wells?.[0];
    const baseInput = {
      mm: 5,
      acres: field.acres,
      ...(well === undefined ? {} : { well }),
      electricityCentsPerKwh: 11,
    };
    const clearKwh = irrigationEnergyKwh(baseInput);
    const dryKwh = irrigationEnergyKwh({ ...baseInput, droughtSeverity: 1 });
    const uplift = 1 + DROUGHT_ENERGY_UPLIFT_PCT / 100;
    expect(dryKwh / clearKwh).toBeCloseTo(uplift, 9);
    expect(
      irrigationEnergyCostCents({ ...baseInput, droughtSeverity: 1 }),
    ).toBeGreaterThan(irrigationEnergyCostCents(baseInput));

    const order = irrigateOrder(state, 5);
    const clearSettled = applyIrrigateCompletion(
      state,
      order as never,
      order.effectData,
      state.clock,
    );
    const drought = droughtState(state);
    const drySettled = applyIrrigateCompletion(
      drought,
      order as never,
      order.effectData,
      drought.clock,
    );
    const clearEvent = clearSettled.water?.irrigationEvents?.at(-1);
    const dryEvent = drySettled.water?.irrigationEvents?.at(-1);
    expect(clearEvent).toBeDefined();
    expect(dryEvent).toBeDefined();
    expect(dryEvent!.energyKwh / clearEvent!.energyKwh).toBeCloseTo(uplift, 9);
    expect(dryEvent!.costCents).toBeGreaterThan(clearEvent!.costCents);
    const utilities = (settled: FarmState) =>
      settled.ledger.postings
        .flatMap((posting) => posting.entries)
        .filter((entry) => entry.accountId === 'utilities');
    expect(utilities(clearSettled).length).toBe(1);
    expect(utilities(drySettled).length).toBe(1);
  });
});

describe('get_water_status planned pass projection', () => {
  test('plannedMm and plannedAcres return a projected energy cost', async () => {
    const run = await createRun({ seed: 'water-fixes-planned' });
    const state = wateredField(run.state, undefined, 'well');
    const session = createSession({ ...run, state });
    const fieldId = state.fields[0]!.id;
    const ok = await invokeTool(session, 'get_water_status', {
      plannedMm: 1,
      plannedAcres: state.fields[0]!.acres,
    });
    expect(ok.code).toBe('OK');
    const fields =
      (ok.data as { fields?: readonly Record<string, unknown>[] }).fields ?? [];
    const row = fields.find((entry) => entry['fieldId'] === fieldId);
    expect(typeof row?.['projectedEnergyCostCents']).toBe('number');
    expect(Number(row?.['projectedEnergyCostCents'])).toBeGreaterThan(0);

    const malformed = await invokeTool(session, 'get_water_status', {
      plannedMm: 'not-a-number',
    });
    expect(malformed.code).toBe('VALIDATION_ERROR');
  });
});

describe('observation water budget parity', () => {
  test('publishes discounted well capacity and the settled per-ML tariff', async () => {
    const run = await createRun({ seed: 'water-fixes-observation' });
    const state = droughtState(wateredField(run.state, undefined, 'well'));
    const session = createSession({ ...run, state });
    const result = await invokeTool(session, 'get_observation', {});
    expect(result.code).toBe('OK');
    const fields =
      (result.data as { fields?: readonly Record<string, unknown>[] }).fields ??
      [];
    const field = fields[0] as
      | {
          waterBudget?: {
            wellCapacityLpm?: number;
            droughtAdjustedWellCapacityLpm?: number;
            sources?: readonly {
              id: string;
              costCentsPerMl: number;
              settledCostCentsPerMl: number;
            }[];
          };
          waterService?: {
            droughtEnergyUpliftPct?: number;
            droughtEnergyUpliftFactor?: number;
          };
        }
      | undefined;
    expect(field?.waterBudget?.droughtAdjustedWellCapacityLpm).toBeLessThan(
      field?.waterBudget?.wellCapacityLpm ?? 0,
    );
    const source = field?.waterBudget?.sources?.find(
      (entry) => entry.id === 'domestic_well',
    );
    expect(source?.settledCostCentsPerMl).toBeGreaterThan(
      source?.costCentsPerMl ?? 0,
    );
    expect(field?.waterService?.droughtEnergyUpliftPct).toBe(
      DROUGHT_ENERGY_UPLIFT_PCT,
    );
    expect(field?.waterService?.droughtEnergyUpliftFactor).toBeCloseTo(
      1 + DROUGHT_ENERGY_UPLIFT_PCT / 100,
      9,
    );
  });
});

describe('zoned drought yield parity', () => {
  test('a high drought event lowers zoned stand quality', async () => {
    const run0 = await createRun({ seed: 'drought-zoned-parity' });
    let session = createSession(run0);
    await invokeTool(session, 'buy_water_right', {
      fieldId: 'F-001',
      sourceId: 'domestic_well',
      years: 1,
    });
    await invokeTool(session, 'configure_machine', {
      machineId: 'row_crop_tractor_150',
      attachmentId: 'planter_8row',
      operation: 'plant',
    });
    const presetup: FarmState = {
      ...session.run.state,
      clock: { yearIndex: 0, day: 115, phase: 'morning', ticks: 114 * 4 },
      inventory: [
        ...session.run.state.inventory,
        {
          id: 'L-TEST-CORN-SEED',
          productId: 'seed-corn',
          quantity: 1_340_000,
          unit: 'seeds',
          valueCents: 1_340_000,
        },
      ],
    };
    session = createSession({ ...session.run, state: presetup });
    const plant = await invokeTool(session, 'plant_field', {
      fieldId: 'F-001',
      cropId: 'corn',
      seedUnits: 1_340_000,
      machine_id: 'row_crop_tractor_150',
      attachmentId: 'planter_8row',
      operatorId: 'W-owner',
      trafficOverride: true,
    });
    expect(plant.code).toBe('OK');
    let plantedRun = session.run;
    for (
      let i = 0;
      i < 6 &&
      plantedRun.state.fields[0]?.cropStand === undefined &&
      (plantedRun.state.fields[0]?.zones ?? []).every(
        (zone) => zone.cropStand === undefined,
      );
      i += 1
    ) {
      plantedRun = endPhase(plantedRun);
    }
    const zonedBase: FarmState = {
      ...plantedRun.state,
      clock: { yearIndex: 0, day: 200, phase: 'morning', ticks: 199 * 4 },
      fields: plantedRun.state.fields.map((field) =>
        field.id !== 'F-001'
          ? field
          : {
              ...field,
              soil: { ...field.soil, waterMm: 90 },
              zoneSoils: Object.fromEntries(
                Object.entries(field.zoneSoils ?? {}).map(([zoneId, soil]) => [
                  zoneId,
                  { ...soil, waterMm: 90 },
                ]),
              ),
              zones: (field.zones ?? []).map((zone) =>
                zone.cropStand === undefined
                  ? zone
                  : {
                      ...zone,
                      cropStand: {
                        ...zone.cropStand,
                        stage: 'flowering' as const,
                        gddAccrued: 800,
                        dailyQuality: 1,
                        cumulativeQuality: 1,
                        qualityAccumulator: null,
                      },
                    },
              ),
            },
      ),
    };
    const runWindow = (state: FarmState) => {
      let run = { ...plantedRun, state };
      for (let i = 0; i < 8; i += 1) run = endPhase(run);
      return run.state;
    };
    const plain = runWindow(zonedBase);
    const drought = runWindow({
      ...zonedBase,
      events: [
        ...zonedBase.events,
        {
          id: 'EV-TEST-DROUGHT-HIGH',
          eventId: 'drought',
          name: 'Drought',
          yearIndex: 0,
          day: 200,
          phase: 'morning',
          startTick: 199 * 4,
          expiresAtTick: 199 * 4 + 28,
          severity: 'high' as const,
          affectedSystems: ['agronomy', 'livestock'],
        },
      ],
    });
    const avgQuality = (state: FarmState) => {
      const stands = (state.fields[0]?.zones ?? [])
        .map((zone) => zone.cropStand)
        .filter(
          (stand): stand is NonNullable<typeof stand> => stand !== undefined,
        );
      expect(stands.length).toBeGreaterThan(0);
      return (
        stands.reduce((sum, stand) => sum + stand.cumulativeQuality, 0) /
        stands.length
      );
    };
    expect(avgQuality(drought)).toBeLessThan(avgQuality(plain));
  });
});
