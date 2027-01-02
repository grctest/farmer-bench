/** Regression tests for the irrigation/water-rights farmer v6 findings (IRR-01..IRR-11). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import {
  isZoneDEOp,
  ZONE_DE_OPS,
} from '../../src/farmbench/engine/crop-zone-commit.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import type { CropStand } from '../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { waterOpsAlerts } from '../../src/farmbench/engine/water-operations.ts';
import {
  applyIrrigateCompletion,
  pivotUniformityFactor,
  wellCapacityMm,
} from '../../src/farmbench/engine/water-rights.ts';
import {
  dailyWeather,
  fieldWeatherProfileForField,
  weatherForField,
} from '../../src/farmbench/engine/weather.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';
import {
  exportToolSchemas,
  findTool,
} from '../../src/farmbench/tools/registry.ts';
import { createIrrigateWorkOrder } from '../../src/farmbench/tools/registry-work-orders.ts';

const catalog = await loadCatalogBundle();
const FIELD_ID = 'F-001';
const SEED = 'irr-v6-regressions';

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
  seed = SEED,
) {
  const tool = findTool(name);
  if (tool === undefined) throw new TypeError(`missing tool ${name}`);
  return tool.invoke(state, args, { seed, catalog });
}

function withCornFlowering(state: FarmState): FarmState {
  const stand = {
    cropId: 'corn',
    baseTempC: 10,
    gddTarget: 1400,
    plantingDay: 100,
    plantingYear: state.clock.yearIndex,
    stage: 'flowering',
    gddAccrued: 900,
    dailyQuality: 1,
    cumulativeQuality: 1,
    qualityAccumulator: null,
    qualityHistory: [],
    populationFactor: 1,
    seedQuality: 1,
    soilClassMultiplier: 1,
    plantingFitness: 1,
    sensitivities: [1 / 6, 1 / 6, 1 / 6, 1 / 6, 1 / 6, 1 / 6],
    valuation: {
      kind: 'annual',
      referencePriceCentsPerUnit: 1000,
      harvestCostCentsPerUnit: 100,
      expectedCutsPerYear: 1,
      standLifeYears: 1,
      establishmentCostCentsPerAcre: 1000,
    },
    yieldPotentialPerAcre: 1,
    yieldUnit: 'bu',
  } as unknown as CropStand;
  return {
    ...state,
    fields: state.fields.map((field) =>
      field.id === FIELD_ID ? { ...field, cropStand: stand } : field,
    ),
  };
}

function withRiverRight(state: FarmState): FarmState {
  const bought = invoke('buy_water_right', state, {
    fieldId: FIELD_ID,
    sourceId: 'river_surface_right',
  });
  if (bought.code !== 'OK') throw new TypeError(`buy failed: ${bought.code}`);
  return bought.state;
}

function irrigationOrder(state: FarmState, mm: number) {
  const created = createIrrigateWorkOrder(state, { fieldId: FIELD_ID, mm });
  if (created.code !== 'OK' && created.code !== 'QUEUED') {
    throw new TypeError(`irrigate order failed: ${created.code}`);
  }
  const order = created.state.workOrders.at(-1);
  if (order === undefined || order.effectData?.kind !== 'irrigate_field') {
    throw new TypeError('missing irrigation order');
  }
  return { state: created.state, order };
}

describe('IRR-01 zoned-field irrigation settles through applyIrrigateCompletion', () => {
  test('irrigate_run is not a per-zone DE op and books water once', async () => {
    expect(ZONE_DE_OPS.has('irrigate_run')).toBe(false);
    expect(isZoneDEOp('irrigate_run')).toBe(false);

    const run = await createRun({ seed: 'irr01-zoned' });
    const session = createSession(run);
    const field = session.run.state.fields.find(
      (candidate) => candidate.id === FIELD_ID,
    );
    expect(field?.zones?.length).toBeGreaterThan(0);
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        machinery: {
          ...session.run.state.machinery,
          machines: [
            ...session.run.state.machinery.machines,
            {
              machineId: 'M-PIVOT',
              equipmentId: 'irrigation_pivot',
              condition: 100,
              engineHours: 0,
              lastServiceEngineHours: 0,
              fullConditionValueCents: 1_000_000,
              resaleValueCents: 1_000_000,
              // An irrigation pivot is installed per field: the machine
              // capability gate refuses an irrigation pass until the pivot
              // carries its install stamp (`configure_machine`).
              installedFieldId: FIELD_ID,
            } as never,
          ],
        },
      },
    };
    const bought = await invokeTool(session, 'buy_water_right', {
      fieldId: FIELD_ID,
      sourceId: 'river_surface_right',
    });
    expect(bought.code).toBe('OK');
    const irrigated = await invokeTool(session, 'irrigate_field', {
      fieldId: FIELD_ID,
      mm: 1,
      machine_id: 'M-PIVOT',
      operatorId: 'W-owner',
    });
    expect(irrigated.code).toBe('OK');
    const order = session.run.state.workOrders.find(
      (candidate) =>
        candidate.fieldId === FIELD_ID &&
        candidate.operation === 'irrigate_run',
    );
    expect(order).toBeDefined();
    for (let phase = 0; phase < 3; phase += 1) {
      expect((await invokeTool(session, 'end_phase')).code).toBe('OK');
    }
    const settledOrder = session.run.state.workOrders.find(
      (candidate) => candidate.id === order?.id,
    );
    expect(settledOrder?.status).toBe('complete');
    const after = session.run.state.fields.find(
      (candidate) => candidate.id === FIELD_ID,
    );
    const water = session.run.state.water;
    const usedMl = (water?.rights ?? []).reduce(
      (sum, right) => sum + right.usedMl,
      0,
    );
    expect(usedMl).toBeGreaterThan(0);
    const events = (water?.irrigationEvents ?? []).filter((event) =>
      event.id.startsWith('IRR-'),
    );
    expect(events.length).toBeGreaterThan(0);
    expect(events.at(-1)?.volumeMl ?? 0).toBeCloseTo(usedMl, 6);
    // The zoned settlement wrote per-zone irrigation records (proof that
    // applyIrrigateCompletion ran rather than the old zone-only path).
    expect(after?.vriSettlement?.length ?? 0).toBeGreaterThan(0);
    // `get_water_status.pumpedTodayMm` reads the event on its own crop day.
    const event = events.at(-1);
    const eventDayState: FarmState = {
      ...session.run.state,
      clock: {
        ...session.run.state.clock,
        yearIndex: event?.yearIndex ?? 0,
        day: event?.day ?? 1,
      },
    };
    const status = invoke('get_water_status', eventDayState, {});
    const rows = (status.data as { fields?: { pumpedTodayMm?: number }[] })
      .fields;
    expect(rows?.[0]?.pumpedTodayMm ?? 0).toBeGreaterThan(0);
  }, 60_000);
});

describe('IRR-02 VRI and stage weight never mint soil water', () => {
  test('flowering corn with 1.5 VRI on every zone gains at most the ordered depth', () => {
    const base = withCornFlowering(withRiverRight(buildStartingState(catalog)));
    const setRates = invoke('set_variable_irrigation', base, {
      fieldId: FIELD_ID,
      rates: [
        { zoneId: 'Z-01', factor: 1.5 },
        { zoneId: 'Z-02', factor: 1.5 },
      ],
    });
    expect(setRates.code).toBe('OK');
    const { state: withOrder, order } = irrigationOrder(setRates.state, 1);
    const before = withOrder.fields.find(
      (candidate) => candidate.id === FIELD_ID,
    );
    const settled = applyIrrigateCompletion(
      withOrder,
      order,
      order.effectData as Extract<
        NonNullable<typeof order.effectData>,
        { kind: 'irrigate_field' }
      >,
      withOrder.clock,
    );
    const after = settled.fields.find((candidate) => candidate.id === FIELD_ID);
    const gained = (after?.soil.waterMm ?? 0) - (before?.soil.waterMm ?? 0);
    expect(gained).toBeGreaterThan(0.5);
    expect(gained).toBeLessThanOrEqual(1 + 1e-6);
  });

  test('a VRI mean of 0.5 discloses the reduced delivery', () => {
    const base = withRiverRight(buildStartingState(catalog));
    const setRates = invoke('set_variable_irrigation', base, {
      fieldId: FIELD_ID,
      rates: [
        { zoneId: 'Z-01', factor: 0.5 },
        { zoneId: 'Z-02', factor: 0.5 },
      ],
    });
    expect(setRates.code).toBe('OK');
    const { state: withOrder, order } = irrigationOrder(setRates.state, 2);
    const settled = applyIrrigateCompletion(
      withOrder,
      order,
      order.effectData as Extract<
        NonNullable<typeof order.effectData>,
        { kind: 'irrigate_field' }
      >,
      withOrder.clock,
    );
    expect(
      settled.notices.some(
        (notice) => notice.code === 'IRRIGATION_DELIVERY_REDUCED',
      ),
    ).toBe(true);
  });

  test('seedling stage weight does not amplify a neutral pass', () => {
    const base = withRiverRight(buildStartingState(catalog));
    const stand = {
      cropId: 'corn',
      stage: 'planted',
    } as unknown as CropStand;
    const withStand: FarmState = {
      ...base,
      fields: base.fields.map((field) =>
        field.id === FIELD_ID ? { ...field, cropStand: stand } : field,
      ),
    };
    const { state: withOrder, order } = irrigationOrder(withStand, 1);
    const before = withOrder.fields.find(
      (candidate) => candidate.id === FIELD_ID,
    );
    const settled = applyIrrigateCompletion(
      withOrder,
      order,
      order.effectData as Extract<
        NonNullable<typeof order.effectData>,
        { kind: 'irrigate_field' }
      >,
      withOrder.clock,
    );
    const after = settled.fields.find((candidate) => candidate.id === FIELD_ID);
    const gained = (after?.soil.waterMm ?? 0) - (before?.soil.waterMm ?? 0);
    expect(gained).toBeLessThanOrEqual(1 + 1e-6);
  });
});

describe('IRR-04 pre-freeze alert and seeded frost authority', () => {
  test('a seeded cold forecast emits an alert with a resolvable enabling tool', () => {
    let coldDay = -1;
    let coldSeed = '';
    for (let day = 1; day <= 365 && coldDay < 0; day += 1) {
      for (const candidateSeed of [SEED, 'midfixes-wl-water', 'farmbench']) {
        if (dailyWeather(candidateSeed, day).tMinC <= 5) {
          coldDay = day;
          coldSeed = candidateSeed;
          break;
        }
      }
    }
    expect(coldDay).toBeGreaterThan(0);
    const base = buildStartingState(catalog);
    const state: FarmState = {
      ...base,
      runConfig: { ...(base.runConfig ?? {}), weatherSeed: coldSeed } as never,
      clock: { ...base.clock, day: coldDay },
      fields: base.fields.map((field) =>
        field.id === FIELD_ID
          ? {
              ...field,
              cropStand: {
                cropId: 'pumpkin',
                stage: 'vegetative',
              } as unknown as CropStand,
            }
          : field,
      ),
    };
    const forecast = weatherForField({
      seed: coldSeed,
      yearIndex: state.clock.yearIndex,
      day: coldDay,
      fieldId: FIELD_ID,
      profile: fieldWeatherProfileForField(
        state.fields.find((field) => field.id === FIELD_ID)!,
      ),
    });
    // Only assert when the field microclimate is genuinely below the threshold.
    if (forecast.tMinC <= 5) {
      const alerts = waterOpsAlerts(state);
      const frostAlert = alerts.find((alert) =>
        alert.enablingTool.startsWith('manage_water_ops action:frost'),
      );
      expect(frostAlert).toBeDefined();
      expect(frostAlert?.enablingTool).toContain('frost');
    }
  });

  test('a caller-authored forecast cannot arm protection on a warm seeded night', () => {
    let warmDay = 200;
    for (let day = 1; day <= 365; day += 1) {
      if (dailyWeather(SEED, day).tMinC > 10) {
        warmDay = day;
        break;
      }
    }
    const state = withCornFlowering(buildStartingState(catalog));
    const warm: FarmState = {
      ...state,
      clock: { ...state.clock, day: warmDay },
    };
    const result = invoke(
      'manage_water_ops',
      warm,
      { action: 'frost', fieldId: FIELD_ID, forecastMinC: -50 },
      SEED,
    );
    expect(result.code).toBe('NO_FORECAST_FROST');
    expect(result.state.finance.cashCents).toBe(warm.finance.cashCents);
    expect(
      (result.data as { ignoredArgs?: readonly string[] }).ignoredArgs,
    ).toContain('forecastMinC');
  });
});

describe('IRR-05 well condition wears with pumping and test_well is meaningful', () => {
  test('pumping lowers condition and test_well raises it by 5 for the fee', () => {
    let base = withRiverRight(buildStartingState(catalog));
    // Give the well a large capacity so a 20 mm pass is deliverable.
    base = {
      ...base,
      water: {
        ...(base.water ?? { rights: [], wells: [], irrigationEvents: [] }),
        wells: (base.water?.wells ?? []).map((well) => ({
          ...well,
          capacityLpm: 3000,
          condition: 100,
        })),
      },
    };
    const { state: withOrder, order } = irrigationOrder(base, 20);
    const settled = applyIrrigateCompletion(
      withOrder,
      order,
      order.effectData as Extract<
        NonNullable<typeof order.effectData>,
        { kind: 'irrigate_field' }
      >,
      withOrder.clock,
    );
    const wornWell = settled.water?.wells.find(
      (well) => well.id === `WELL-${FIELD_ID}`,
    );
    expect(wornWell?.condition ?? 100).toBeLessThan(100);
    const beforeCapacity = wellCapacityMm({ ...wornWell!, condition: 100 }, 40);
    const afterCapacity = wellCapacityMm(wornWell!, 40);
    expect(afterCapacity).toBeLessThan(beforeCapacity);
    const tested = invoke('test_well', settled, { fieldId: FIELD_ID });
    expect(tested.code).toBe('OK');
    const testedWell = tested.state.water?.wells.find(
      (well) => well.id === `WELL-${FIELD_ID}`,
    );
    expect(testedWell?.condition).toBeCloseTo(
      Math.min(100, (wornWell?.condition ?? 100) + 5),
      6,
    );
    expect(tested.state.finance.cashCents).toBe(
      settled.finance.cashCents - 25_000,
    );
  });

  test('a fresh 100-condition well is refused without a debit', () => {
    const base = withRiverRight(buildStartingState(catalog));
    const result = invoke('test_well', base, { fieldId: FIELD_ID });
    expect(result.code).toBe('ALREADY_CONTAINED');
    expect(result.state.finance.cashCents).toBe(base.finance.cashCents);
  });
});

describe('IRR-06 pivot uniformity is engine-owned', () => {
  test('inspect_pivot does not overwrite the engine reading', () => {
    const base = buildStartingState(catalog);
    const state: FarmState = {
      ...base,
      fields: base.fields.map((field) =>
        field.id === FIELD_ID ? { ...field, pivotUniformityPct: 60 } : field,
      ),
    };
    const result = invoke('inspect_pivot', state, {
      fieldId: FIELD_ID,
      uniformityPct: 100,
    });
    expect(result.code).toBe('OK');
    const after = result.state.fields.find((field) => field.id === FIELD_ID);
    expect(after?.pivotUniformityPct).toBe(60);
    expect((result.data as { clogged?: boolean }).clogged).toBe(true);
  });

  test('pumping wears a tracked pivot toward service', () => {
    let state = withRiverRight(buildStartingState(catalog));
    state = {
      ...state,
      water: {
        ...(state.water ?? { rights: [], wells: [], irrigationEvents: [] }),
        rights: (state.water?.rights ?? []).map((right) => ({
          ...right,
          annualLimitMl: 1000,
          usedMl: 0,
        })),
        wells: (state.water?.wells ?? []).map((well) => ({
          ...well,
          capacityLpm: 3000,
          condition: 100,
        })),
      },
      fields: state.fields.map((field) =>
        field.id === FIELD_ID ? { ...field, pivotUniformityPct: 100 } : field,
      ),
    };
    for (let pass = 0; pass < 17; pass += 1) {
      const { state: withOrder, order } = irrigationOrder(state, 1);
      state = applyIrrigateCompletion(
        withOrder,
        order,
        order.effectData as Extract<
          NonNullable<typeof order.effectData>,
          { kind: 'irrigate_field' }
        >,
        withOrder.clock,
      );
    }
    const field = state.fields.find((candidate) => candidate.id === FIELD_ID);
    expect(field?.pivotUniformityPct ?? 100).toBeLessThan(85);
    expect(
      pivotUniformityFactor(field?.pivotUniformityPct).factor,
    ).toBeLessThan(1);
  });
});

describe('IRR-07 zoned settlement writes the per-zone water truth', () => {
  test('zoned irrigation raises field.soil.waterMm and each zone soil', () => {
    const base = withRiverRight(buildStartingState(catalog));
    const { state: withOrder, order } = irrigationOrder(base, 2);
    const before = withOrder.fields.find(
      (candidate) => candidate.id === FIELD_ID,
    );
    const settled = applyIrrigateCompletion(
      withOrder,
      order,
      order.effectData as Extract<
        NonNullable<typeof order.effectData>,
        { kind: 'irrigate_field' }
      >,
      withOrder.clock,
    );
    const after = settled.fields.find((candidate) => candidate.id === FIELD_ID);
    expect(after?.soil.waterMm ?? 0).toBeGreaterThan(before?.soil.waterMm ?? 0);
    for (const zoneId of Object.keys(before?.zoneSoils ?? {})) {
      expect(after?.zoneSoils?.[zoneId]?.waterMm ?? 0).toBeGreaterThan(
        before?.zoneSoils?.[zoneId]?.waterMm ?? 0,
      );
    }
  });
});

describe('IRR-08 schedule_irrigation no longer advertises ignored mm', () => {
  test('exported schema omits mm', () => {
    const entry = exportToolSchemas().find(
      (candidate) => candidate.name === 'schedule_irrigation',
    );
    expect(entry).toBeDefined();
    const properties = (entry?.inputSchema['properties'] ?? {}) as Record<
      string,
      unknown
    >;
    expect(Object.hasOwn(properties, 'mm')).toBe(false);
  });
});

describe('IRR-09 orientation reports projected capacity and field well tariff', () => {
  test('opening field reports capacity and a field-priced settled cost', () => {
    const state = buildStartingState(catalog);
    const result = invoke('get_water_status', state, {});
    expect(result.code).toBe('OK');
    const rows = (
      result.data as {
        fields?: {
          wellCapacityMmAtAcres?: number;
          settledCostCentsPerMl?: number;
        }[];
      }
    ).fields;
    expect(rows?.[0]?.wellCapacityMmAtAcres ?? 0).toBeGreaterThan(0);
    expect(rows?.[0]?.settledCostCentsPerMl ?? 0).toBeGreaterThan(0);
    const dry: FarmState = {
      ...state,
      fields: state.fields.map((field) =>
        field.id === FIELD_ID ? { ...field, parcelFeatures: [] } : field,
      ),
    };
    const dryResult = invoke('get_water_status', dry, {});
    const dryRows = (
      dryResult.data as {
        fields?: { wellCapacityMmAtAcres?: number }[];
      }
    ).fields;
    expect(dryRows?.[0]?.wellCapacityMmAtAcres ?? 0).toBe(0);
  });
});

describe('IRR-10 buy_water_right acres handling is honest', () => {
  test('partial acres are refused and acres is never echoed as ignored', () => {
    const base = buildStartingState(catalog);
    const partial = invoke('buy_water_right', base, {
      fieldId: FIELD_ID,
      sourceId: 'river_surface_right',
      acres: 20,
    });
    expect(partial.code).toBe('VALIDATION_ERROR');
    const full = invoke('buy_water_right', base, {
      fieldId: FIELD_ID,
      sourceId: 'river_surface_right',
      acres: 40,
    });
    expect(full.code).toBe('OK');
    expect(
      (full.data as { ignoredArgs?: readonly string[] }).ignoredArgs ?? [],
    ).not.toContain('acres');
  });
});

describe('IRR-11 schedule_fertigation accepts rate_lb_ac', () => {
  test('rate_lb_ac books both orders', () => {
    const base = withRiverRight(buildStartingState(catalog));
    const state = {
      ...base,
      inventory: [
        ...(base.inventory ?? []),
        {
          id: 'L-N',
          productId: 'fertilizer-n',
          quantity: 5000,
          unit: 'lb',
          valueCents: 50000,
        },
      ],
    } as FarmState;
    const result = invoke('schedule_fertigation', state, {
      fieldId: FIELD_ID,
      mm: 0.25,
      productId: 'fertilizer-n',
      rate_lb_ac: 40,
    });
    expect(['OK', 'QUEUED']).toContain(result.code);
    const data = result.data as {
      irrigationId?: string;
      fertilizerId?: string;
    };
    expect(typeof data.irrigationId).toBe('string');
    expect(typeof data.fertilizerId).toBe('string');
  });
});
