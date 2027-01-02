/** Regression coverage for the river-surface-right entity-readiness findings (RS-02..RS-12). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  selectWaterSource,
  waterSourceDroughtAvailability,
} from '../../../src/farmbench/catalog/water.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { WorkOrderState } from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import { computeNav } from '../../../src/farmbench/engine/scoring.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  applyIrrigateCompletion,
  checkIrrigationFeasibility,
  ensureFieldWater,
  fieldSetbackDistancesFromFeatures,
  fieldWaterSetbackCheck,
  remainingMlForRight,
} from '../../../src/farmbench/engine/water-rights.ts';
import { validateToolArgs } from '../../../src/farmbench/runner/tool-validation.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import type { ToolInvocationResult } from '../../../src/farmbench/tools/registry-types.ts';

const catalog = await loadCatalogBundle();
const SEED = 'river-surface-regression';
const FIELD_ID = 'F-001';

function base(): FarmState {
  return buildStartingState(catalog);
}

function fieldOf(state: FarmState) {
  const field = state.fields.find((candidate) => candidate.id === FIELD_ID);
  if (field === undefined) throw new Error('missing field');
  return field;
}

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
): ToolInvocationResult {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { seed: SEED, catalog });
}

function withDroughtEvent(
  state: FarmState,
  severity: 'low' | 'medium' | 'high',
): FarmState {
  return {
    ...state,
    events: [
      ...state.events,
      {
        id: `EV-RIVER-DROUGHT-${severity}`,
        eventId: 'drought',
        name: 'Drought',
        yearIndex: state.clock.yearIndex,
        day: state.clock.day,
        phase: state.clock.phase,
        startTick: Math.max(0, state.clock.ticks - 1),
        expiresAtTick: state.clock.ticks + 100,
        severity,
        affectedSystems: ['agronomy'],
      },
    ],
  };
}

/** State holding a purchased-equivalent river surface right on F-001. */
function surfaceState(
  options: {
    capacityLpm?: number;
    parcelId?: string;
    parcelFeatures?: readonly string[];
    rightOverrides?: Record<string, unknown>;
  } = {},
): FarmState {
  const state = base();
  const field = {
    ...fieldOf(state),
    ...(options.parcelId === undefined ? {} : { parcelId: options.parcelId }),
    ...(options.parcelFeatures === undefined
      ? {}
      : { parcelFeatures: options.parcelFeatures }),
  };
  const yearIndex = state.clock.yearIndex;
  return {
    ...state,
    fields: [field, ...state.fields.slice(1)],
    water: {
      rights: [
        {
          id: `WR-${FIELD_ID}`,
          sourceType: 'surface',
          sourceId: 'river_surface_right',
          acres: field.acres,
          annualLimitMl: 80,
          usedMl: 0,
          priorityYear: 0,
          expiresYearIndex: yearIndex + 1,
          energyCostCentsPerKwh: 11,
          ...options.rightOverrides,
        },
      ],
      wells: [
        {
          id: `WELL-${FIELD_ID}`,
          waterRightId: `WR-${FIELD_ID}`,
          capacityLpm: options.capacityLpm ?? 315,
          pumpEfficiency: 0.65,
          energyKwhPerMl: 9,
          condition: 100,
        },
      ],
      irrigationEvents: [],
      lastIrrigationYearIndex: yearIndex,
      lastIrrigationDay: state.clock.day,
    } as never,
  };
}

function serviceOf(state: FarmState) {
  const observation = buildObservation(state, { seed: SEED });
  return observation.fields.find((candidate) => candidate.id === FIELD_ID)
    ?.waterService;
}

describe('RS-02 implicit right is marked implicit and never mints NAV', () => {
  test('the lazily created pivot well is implicit and carries no waterRights NAV', () => {
    const state = base();
    const field = {
      ...fieldOf(state),
      parcelId: 'irrigated_120',
      parcelFeatures: ['irrigation_pivot'] as const,
    };
    const resolved = ensureFieldWater(
      undefined,
      field,
      state.clock.yearIndex,
      field.parcelFeatures,
      state.clock.day,
    );
    if (resolved === undefined) throw new Error('missing implicit right');
    expect(resolved.right.implicit).toBe(true);
    const withImplicit: FarmState = {
      ...state,
      fields: [field, ...state.fields.slice(1)],
      water: resolved.water,
    };
    expect(computeNav(withImplicit).waterRights).toBe(0);
    // The implicit allowance is capped below the catalog domestic_well flow.
    const well = catalog.water.sources.find(
      (source) => source.id === 'domestic_well',
    );
    expect(well).toBeDefined();
    expect(resolved.well.capacityLpm).toBeLessThanOrEqual(
      (well?.max_flow_lpm ?? 0) * ((well?.reliability_pct ?? 0) / 100),
    );
  });

  test('a purchased river surface right carries waterRights NAV and clears implicit', () => {
    const state: FarmState = {
      ...base(),
      finance: { ...base().finance, cashCents: 1_000_000 },
    };
    const bought = invoke('buy_water_right', state, {
      fieldId: FIELD_ID,
      sourceId: 'river_surface_right',
    });
    expect(bought.code).toBe('OK');
    const right = bought.state.water?.rights?.find(
      (candidate) => candidate.id === `WR-${FIELD_ID}`,
    );
    expect(right?.sourceType).toBe('surface');
    expect(right?.sourceId).toBe('river_surface_right');
    expect(right?.implicit).toBeUndefined();
    expect(computeNav(bought.state).waterRights).toBe(40_000);
  });
});

describe('RS-03 observation applies the surface drought curve', () => {
  test('a held surface right at full drought publishes zero flow and capacity', () => {
    const state = withDroughtEvent(surfaceState(), 'high');
    const service = serviceOf(state);
    expect(service?.flowPerHour).toBe(0);
    expect(service?.dailyCapacityMm).toBe(0);
  });

  test('the same right without drought publishes 315 LPM x 60', () => {
    const service = serviceOf(surfaceState());
    expect(service?.flowPerHour).toBe(18_900);
  });
});

describe('RS-04 a one-year purchase expires after one crop year', () => {
  test('buy years=1 in year 0 is refused at yearIndex=1 and carries no NAV', () => {
    const state: FarmState = {
      ...base(),
      finance: { ...base().finance, cashCents: 1_000_000 },
    };
    const bought = invoke('buy_water_right', state, {
      fieldId: FIELD_ID,
      sourceId: 'river_surface_right',
      years: 1,
    });
    expect(bought.code).toBe('OK');
    const right = bought.state.water?.rights?.find(
      (candidate) => candidate.id === `WR-${FIELD_ID}`,
    );
    expect(right?.expiresYearIndex).toBe(state.clock.yearIndex + 1);
    const field = fieldOf(bought.state);
    const year0 = checkIrrigationFeasibility({
      ...(bought.state.water === undefined
        ? {}
        : { water: bought.state.water }),
      field,
      mm: 1,
      acres: field.acres,
      yearIndex: state.clock.yearIndex,
      day: 1,
      ...(field.parcelFeatures === undefined
        ? {}
        : { parcelFeatures: field.parcelFeatures }),
    });
    expect(year0.ok).toBe(true);
    const nextYearIndex = state.clock.yearIndex + 1;
    const year1 = checkIrrigationFeasibility({
      ...(bought.state.water === undefined
        ? {}
        : { water: bought.state.water }),
      field,
      mm: 1,
      acres: field.acres,
      yearIndex: nextYearIndex,
      day: 1,
      ...(field.parcelFeatures === undefined
        ? {}
        : { parcelFeatures: field.parcelFeatures }),
    });
    expect(year1.ok).toBe(false);
    if (year1.ok) throw new Error('expected an expired refusal');
    expect(year1.code).toBe('WATER_RIGHT_EXPIRED');
    expect(
      ensureFieldWater(
        bought.state.water,
        field,
        nextYearIndex,
        field.parcelFeatures,
        1,
      ),
    ).toBeUndefined();
    const year1State: FarmState = {
      ...bought.state,
      clock: { ...bought.state.clock, yearIndex: nextYearIndex, day: 1 },
    };
    expect(computeNav(year1State).waterRights).toBe(0);
  });
});

describe('RS-05 buy_water_right refuses a non-irrigable parcel', () => {
  test('hill_quarter_160 cannot buy a river right', () => {
    const state = base();
    const field = {
      ...fieldOf(state),
      parcelId: 'hill_quarter_160',
      parcelFeatures: ['erodible'] as const,
    };
    const dryland: FarmState = {
      ...state,
      fields: [field, ...state.fields.slice(1)],
      finance: { ...state.finance, cashCents: 1_000_000 },
    };
    const refused = invoke('buy_water_right', dryland, {
      fieldId: FIELD_ID,
      sourceId: 'river_surface_right',
    });
    expect(refused.code).toBe('NO_IRRIGATION_SYSTEM');
    expect(refused.state.finance.cashCents).toBe(dryland.finance.cashCents);
  });

  test('irrigated_120 pivot parcel buys the river right', () => {
    const state = base();
    const field = {
      ...fieldOf(state),
      parcelId: 'irrigated_120',
      parcelFeatures: ['irrigation_pivot'] as const,
    };
    const pivot: FarmState = {
      ...state,
      fields: [field, ...state.fields.slice(1)],
      finance: { ...state.finance, cashCents: 1_000_000 },
    };
    const bought = invoke('buy_water_right', pivot, {
      fieldId: FIELD_ID,
      sourceId: 'river_surface_right',
    });
    expect(bought.code).toBe('OK');
    expect((bought.data as { rightId: string }).rightId).toBe(`WR-${FIELD_ID}`);
  });
});

describe('RS-06 observation remaining and status honour the drought cut', () => {
  test('a drought-cut surface right reports curtailed and scaled remainingMl', () => {
    const state = withDroughtEvent(surfaceState({ capacityLpm: 5_000 }), 'low');
    const service = serviceOf(state);
    const availability = waterSourceDroughtAvailability(
      catalog.water.sources.find(
        (source) => source.id === 'river_surface_right',
      ) as never,
      0.4,
    );
    expect(service?.status).toBe('curtailed');
    expect(service?.remainingMl).toBeCloseTo(80 * availability, 1);
  });

  test('no drought and no curtailment reports ok and 80 ML remaining', () => {
    const service = serviceOf(surfaceState());
    expect(service?.status).toBe('ok');
    expect(service?.remainingMl).toBe(80);
  });
});

describe('RS-07 get_water_status accepts plannedMm/plannedAcres', () => {
  test('the schema admits the projection args and the handler prices them', () => {
    const tool = findTool('get_water_status');
    if (tool === undefined) throw new Error('missing get_water_status');
    expect(validateToolArgs(tool, { plannedMm: 10, plannedAcres: 40 }).ok).toBe(
      true,
    );
    expect(validateToolArgs(tool, { plannedMm: 10, bogusKey: 1 }).ok).toBe(
      false,
    );
    const result = invoke('get_water_status', surfaceState(), {
      plannedMm: 10,
      plannedAcres: 40,
    });
    const fields = (
      result.data as {
        fields: readonly { projectedEnergyCostCents?: number }[];
      }
    ).fields;
    expect(fields[0]?.projectedEnergyCostCents ?? 0).toBeGreaterThan(0);
  });
});

describe('RS-08 observation tariff matches the settled tariff', () => {
  test('river_surface_right observation tariff agrees with get_water_status', () => {
    const state = surfaceState();
    const service = serviceOf(state);
    const status = invoke('get_water_status', state, {});
    const sources = (
      status.data as {
        sources: readonly { id: string; settledCostCentsPerMl: number }[];
      }
    ).sources;
    const settled = sources.find(
      (source) => source.id === 'river_surface_right',
    )?.settledCostCentsPerMl;
    expect(settled).toBeDefined();
    expect(service?.tariffCentsPerUnit).toBeCloseTo(settled ?? -1, 4);
  });
});

describe('RS-09 drought curve resolves by purchased source id', () => {
  test('a surface-typed right with a domestic_well sourceId uses the well curve', () => {
    const state = base();
    const field = fieldOf(state);
    const wellRight = {
      id: `WR-${FIELD_ID}`,
      sourceType: 'surface' as const,
      sourceId: 'domestic_well',
      acres: field.acres,
      annualLimitMl: 25,
      usedMl: 0,
    };
    expect(remainingMlForRight(wellRight, 1)).toBeCloseTo(18.75, 6);
    const riverRight = {
      ...wellRight,
      sourceId: 'river_surface_right',
      annualLimitMl: 80,
    };
    expect(remainingMlForRight(riverRight, 1)).toBe(0);
  });
});

describe('RS-10 setback breach is reachable on an irrigable parcel', () => {
  test('set_field_setbacks narrows the well distance and settlement applies 0.7', () => {
    const state = surfaceState({ capacityLpm: 5_000 });
    const afterSetbacks = invoke('set_field_setbacks', state, {
      fieldId: FIELD_ID,
      distanceToWellM: 20,
    });
    expect(afterSetbacks.code).toBe('OK');
    expect(fieldOf(afterSetbacks.state).distanceToWellM).toBe(20);
    const clean = invoke('irrigate_field', afterSetbacks.state, {
      fieldId: FIELD_ID,
      mm: 20,
    });
    expect(clean.code).toBe('OK');
    const order = clean.data as WorkOrderState;
    if (order.effectData?.kind !== 'irrigate_field') {
      throw new Error('missing irrigate effect');
    }
    const before = fieldOf(clean.state).soil.waterMm;
    const settled = applyIrrigateCompletion(
      clean.state,
      order,
      order.effectData,
      { ...state.clock, phase: 'afternoon' },
    );
    expect(fieldOf(settled).soil.waterMm).toBeCloseTo(before + 20 * 0.7, 4);
  });

  test('a flood_risk feature yields the 8 m water setback band', () => {
    const distances = fieldSetbackDistancesFromFeatures(['flood_risk']);
    expect(distances.distanceToWaterM).toBe(8);
    const breach = fieldWaterSetbackCheck({ ...distances, mm: 30 });
    expect(breach.breach).toBe(true);
    expect(breach.efficacyFactor).toBe(0.7);
    expect(breach.warnings).toContain(
      'runoff_routing:irrigation_water_to_ditch',
    );
    const safe = fieldWaterSetbackCheck({ ...distances, mm: 20 });
    expect(safe.breach).toBe(false);
    expect(safe.efficacyFactor).toBe(1);
  });
});

describe('RS-11 selectWaterSource filters on the drought-adjusted limit', () => {
  test('a drought-cut river right cannot cover a 20 ML requirement', () => {
    const picked = selectWaterSource({
      catalog: catalog.water,
      requiredMl: 20,
      droughtSeverity: 0.4,
    });
    expect(picked?.id).not.toBe('river_surface_right');
    const full = selectWaterSource({
      catalog: catalog.water,
      requiredMl: 80,
      droughtSeverity: 0,
    });
    expect(full?.id).toBe('river_surface_right');
  });
});

describe('RS-12 metered volume and usedMl stay whole litres', () => {
  test('a 20 mm pass records integer-litre volume and clamps usedMl', () => {
    const state = surfaceState({ capacityLpm: 5_000 });
    const clean = invoke('irrigate_field', state, {
      fieldId: FIELD_ID,
      mm: 20,
    });
    expect(clean.code).toBe('OK');
    const order = clean.data as WorkOrderState;
    if (order.effectData?.kind !== 'irrigate_field') {
      throw new Error('missing irrigate effect');
    }
    const settled = applyIrrigateCompletion(
      clean.state,
      order,
      order.effectData,
      { ...state.clock, phase: 'afternoon' },
    );
    const event = settled.water?.irrigationEvents?.at(-1);
    expect(event).toBeDefined();
    if (event === undefined) throw new Error('missing event');
    expect(
      Math.abs(
        event.volumeMl * 1_000_000 - Math.round(event.volumeMl * 1_000_000),
      ),
    ).toBeLessThan(1e-9);
    const right = settled.water?.rights?.find(
      (candidate) => candidate.id === `WR-${FIELD_ID}`,
    );
    expect(right?.usedMl).toBeLessThanOrEqual(
      (right?.annualLimitMl ?? 0) + 1e-9,
    );
  });
});
