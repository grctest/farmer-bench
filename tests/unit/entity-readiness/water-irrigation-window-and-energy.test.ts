/** Regression coverage for the irrigation-window-and-energy entity-readiness findings. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  selectWaterSource,
  waterSourceDroughtAvailability,
} from '../../../src/farmbench/catalog/water.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  checkIrrigationFeasibility,
  DEFAULT_PUMP_EFFICIENCY,
  irrigationEnergyCostCents,
  irrigationWindowAdvice,
  pipeBurstIrrigationGate,
  remainingMlForRight,
  wellCapacityMm,
} from '../../../src/farmbench/engine/water-rights.ts';
import { validateToolArgs } from '../../../src/farmbench/runner/tool-validation.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import type { ToolInvocationResult } from '../../../src/farmbench/tools/registry-types.ts';

const catalog = await loadCatalogBundle();
const SEED = 'irrigation-window-energy-regression';
const FIELD_ID = 'F-001';

function base(): FarmState {
  return buildStartingState(catalog);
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

function fieldOf(state: FarmState) {
  const field = state.fields.find((candidate) => candidate.id === FIELD_ID);
  if (field === undefined) throw new Error('missing field');
  return field;
}

function stateWithRight(
  rightOverrides: Record<string, unknown> = {},
  wellOverrides: Record<string, unknown> = {},
): FarmState {
  const state = base();
  const field = fieldOf(state);
  const yearIndex = state.clock.yearIndex;
  return {
    ...state,
    water: {
      rights: [
        {
          id: `WR-${FIELD_ID}`,
          sourceType: 'well',
          sourceId: 'domestic_well',
          acres: field.acres,
          annualLimitMl: 25,
          usedMl: 0,
          priorityYear: 0,
          energyCostCentsPerKwh: 12,
          lastIrrigationYearIndex: yearIndex,
          lastIrrigationDay: state.clock.day,
          ...rightOverrides,
        },
      ],
      wells: [
        {
          id: `WELL-${FIELD_ID}`,
          waterRightId: `WR-${FIELD_ID}`,
          capacityLpm: 150,
          pumpEfficiency: DEFAULT_PUMP_EFFICIENCY,
          energyKwhPerMl: 30,
          condition: 100,
          ...wellOverrides,
        },
      ],
      irrigationEvents: [],
      lastIrrigationYearIndex: yearIndex,
      lastIrrigationDay: state.clock.day,
    } as never,
  };
}

function droughtState(state: FarmState, severity: number): FarmState {
  const clock = state.clock;
  return {
    ...state,
    climate: {
      regime: {
        id: 'REG-DROUGHT-TEST',
        regimeId: 'drought',
        kind: 'drought',
        startedYearIndex: clock.yearIndex,
        startedDay: 1,
        endsYearIndex: clock.yearIndex + 1,
        endsDay: 365,
        severity,
      },
    },
  } as FarmState;
}

describe('IEW-01 drought cuts the annual allocation', () => {
  test('severity 1 exposes 75% of a 25 ML well allocation in remainingMlForRight and status', () => {
    const state = droughtState(stateWithRight(), 1);
    const right = state.water?.rights?.[0];
    if (right === undefined) throw new Error('missing right');
    expect(remainingMlForRight(right, 0)).toBeCloseTo(25, 6);
    expect(remainingMlForRight(right, 1)).toBeCloseTo(18.75, 6);
    const status = invoke('get_water_status', state, {});
    const rights = (
      status.data as { rights: readonly { remainingLitres: number }[] }
    ).rights;
    expect(rights[0]?.remainingLitres).toBe(Math.round(18.75 * 1_000_000));
  });

  test('the annual gate refuses once use exceeds the drought-cut allocation', () => {
    const state = droughtState(stateWithRight(), 1);
    const sourceField = fieldOf(state);
    const field = {
      ...sourceField,
      soil: {
        ...sourceField.soil,
        waterMm:
          ((sourceField.soil.wiltingPointMm ?? 0) +
            sourceField.soil.fieldCapacityMm) /
          2,
      },
    };
    const refused = checkIrrigationFeasibility({
      ...(state.water === undefined ? {} : { water: state.water }),
      field,
      mm: 116,
      acres: field.acres,
      yearIndex: state.clock.yearIndex,
      day: state.clock.day,
      droughtSeverity: 1,
    });
    expect(refused.ok).toBe(false);
    if (refused.ok) throw new Error('expected refusal');
    expect(refused.code).toBe('WATER_RIGHT_EXCEEDED');
    const okState = stateWithRight({}, { capacityLpm: 100_000 });
    const allowed = checkIrrigationFeasibility({
      ...(okState.water === undefined ? {} : { water: okState.water }),
      field,
      mm: 116,
      acres: field.acres,
      yearIndex: okState.clock.yearIndex,
      day: okState.clock.day,
      droughtSeverity: 0,
    });
    expect(allowed.ok).toBe(true);
  });
});

describe('IEW-15 parcelSupportsIrrigation gates a purchased right', () => {
  test('buy_water_right on a dryland parcel refuses and posts no ledger entry', () => {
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
      water: { rights: [], wells: [], irrigationEvents: [] },
    };
    const before = dryland.ledger.length;
    const refused = invoke('buy_water_right', dryland, {
      fieldId: FIELD_ID,
      sourceId: 'domestic_well',
    });
    expect(refused.code).toBe('NO_IRRIGATION_SYSTEM');
    expect(refused.state.ledger.length).toBe(before);
    expect(refused.state.finance.cashCents).toBe(dryland.finance.cashCents);
  });

  test('buy_water_right on a pivot parcel still prices on field acres', () => {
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
      water: { rights: [], wells: [], irrigationEvents: [] },
    };
    const bought = invoke('buy_water_right', pivot, {
      fieldId: FIELD_ID,
      sourceId: 'river_surface_right',
    });
    expect(bought.code).toBe('OK');
    const data = bought.data as { costCents: number };
    expect(data.costCents).toBe(
      Math.round(80 * 2_500 + 420 * 100 + field.acres * 1_000),
    );
  });

  test('irrigate_field refuses a right on a parcel without an irrigation system', () => {
    const state = stateWithRight();
    const field = {
      ...fieldOf(state),
      parcelId: 'hill_quarter_160',
      parcelFeatures: ['erodible'] as const,
    };
    const dryland: FarmState = {
      ...state,
      fields: [field, ...state.fields.slice(1)],
    };
    const refused = invoke('irrigate_field', dryland, {
      fieldId: FIELD_ID,
      mm: 5,
    });
    expect(refused.code).toBe('NO_IRRIGATION_SYSTEM');
  });
});

describe('IEW-05 and IEW-14 observation water service', () => {
  test('a surface right at full drought publishes the surface cutoff flow', () => {
    const state = droughtState(
      stateWithRight(
        { sourceType: 'surface', sourceId: 'river_surface_right' },
        { capacityLpm: 315 },
      ),
      1,
    );
    const observation = buildObservation(state, { seed: SEED });
    const row = observation.fields.find(
      (candidate) => candidate.id === FIELD_ID,
    );
    expect(row?.waterService?.flowPerHour).toBe(0);
    const wellState = droughtState(
      stateWithRight({ sourceId: 'domestic_well' }, { capacityLpm: 150 }),
      1,
    );
    const wellObservation = buildObservation(wellState, { seed: SEED });
    const wellRow = wellObservation.fields.find(
      (candidate) => candidate.id === FIELD_ID,
    );
    expect(wellRow?.waterService?.flowPerHour).toBeCloseTo(150 * 0.75 * 60, 2);
  });

  test('the observation tariff equals the settled cents per megalitre', () => {
    const state = stateWithRight();
    const observation = buildObservation(state, { seed: SEED });
    const row = observation.fields.find(
      (candidate) => candidate.id === FIELD_ID,
    );
    const status = invoke('get_water_status', state, {});
    const sources = (
      status.data as {
        sources: readonly {
          id: string;
          settledCostCentsPerMl: number;
        }[];
      }
    ).sources;
    const settled = sources.find(
      (source) => source.id === 'domestic_well',
    )?.settledCostCentsPerMl;
    expect(settled).toBeDefined();
    expect(row?.waterService?.tariffCentsPerUnit).toBeCloseTo(settled ?? -1, 4);
  });
});

describe('IEW-04 projected energy advisory is reachable through the schema', () => {
  test('get_water_status advertises plannedMm/plannedAcres and returns the projection', () => {
    const tool = findTool('get_water_status');
    if (tool === undefined) throw new Error('missing get_water_status');
    const properties = (
      tool.inputSchema as { properties?: Record<string, unknown> }
    ).properties;
    expect(properties?.plannedMm).toBeDefined();
    expect(properties?.plannedAcres).toBeDefined();
    expect(validateToolArgs(tool, { plannedMm: 10 }).ok).toBe(true);
    expect(validateToolArgs(tool, { plannedMm: 10, unknownKey: 1 }).ok).toBe(
      false,
    );
    const result = invoke('get_water_status', stateWithRight(), {
      plannedMm: 10,
      plannedAcres: 40,
    });
    const fields = (
      result.data as {
        fields: readonly { projectedEnergyCostCents?: number }[];
      }
    ).fields;
    expect(fields[0]?.projectedEnergyCostCents).toBeGreaterThan(0);
  });
});

describe('IEW-02 irrigation energy is material', () => {
  test('a full 25 ML well season is over 10% of the one-year right price', () => {
    const source = catalog.water.sources.find(
      (candidate) => candidate.id === 'domestic_well',
    );
    if (source === undefined) throw new Error('missing domestic_well');
    const seasonCents = irrigationEnergyCostCents({
      mm: (25 * 1_000_000) / (40 * 4_046.8564224),
      acres: 40,
      well: {
        energyKwhPerMl: source.energy_kwh_per_ml,
        pumpEfficiency: DEFAULT_PUMP_EFFICIENCY,
      },
      electricityCentsPerKwh: source.energy_cost_cents_per_kwh,
    });
    const purchaseCents = 25 * 2_500 + 150 * 100 + 40 * 1_000;
    expect(seasonCents / purchaseCents).toBeGreaterThan(0.1);
  });

  test('published per-megalitre tariffs stay strictly ordered', () => {
    const byId = new Map(
      catalog.water.sources.map((source) => [
        source.id,
        source.energy_kwh_per_ml * source.energy_cost_cents_per_kwh,
      ]),
    );
    expect(byId.get('river_surface_right')!).toBeLessThan(
      byId.get('reclaimed_effluent')!,
    );
    expect(byId.get('reclaimed_effluent')!).toBeLessThan(
      byId.get('domestic_well')!,
    );
  });
});

describe('IEW-07 burst gate is the single authority', () => {
  test('feasibility refuses a live burst through pipeBurstIrrigationGate', () => {
    const state = stateWithRight();
    const field = {
      ...fieldOf(state),
      soil: { ...fieldOf(state).soil, waterMm: 0 },
    };
    const absolute = state.clock.yearIndex * 365 + state.clock.day;
    const burstField = { ...field, burstUntilDay: absolute + 5 };
    expect(pipeBurstIrrigationGate(burstField, state.clock).blocked).toBe(true);
    const refused = checkIrrigationFeasibility({
      ...(state.water === undefined ? {} : { water: state.water }),
      field: burstField,
      mm: 1,
      acres: burstField.acres,
      yearIndex: state.clock.yearIndex,
      day: state.clock.day,
      droughtSeverity: 0,
    });
    expect(refused.ok).toBe(false);
    if (refused.ok) throw new Error('expected refusal');
    expect(refused.code).toBe('PIPE_BURST_ACTIVE');
  });
});

describe('IEW-08 expired right reports the expiry code at order time', () => {
  test('checkIrrigationFeasibility returns WATER_RIGHT_EXPIRED for an expired right', () => {
    const state = stateWithRight();
    const field = {
      ...fieldOf(state),
      soil: { ...fieldOf(state).soil, waterMm: 0 },
    };
    const expiredState = stateWithRight({
      expiresYearIndex: state.clock.yearIndex - 1,
    });
    const refused = checkIrrigationFeasibility({
      ...(expiredState.water === undefined
        ? {}
        : { water: expiredState.water }),
      field,
      mm: 1,
      acres: field.acres,
      yearIndex: expiredState.clock.yearIndex,
      day: expiredState.clock.day,
      droughtSeverity: 0,
    });
    expect(refused.ok).toBe(false);
    if (refused.ok) throw new Error('expected refusal');
    expect(refused.code).toBe('WATER_RIGHT_EXPIRED');
  });
});

describe('IEW-12 window advice publishes fallback stage bands', () => {
  test('corn planted exposes the 0.7 fallback band beside the peak weights', () => {
    const advice = irrigationWindowAdvice('corn', 'planted');
    expect(advice.weight).toBe(0.7);
    expect(advice.stageWeights.planted).toBe(0.7);
    expect(advice.stageWeights.mature).toBe(0.5);
    expect(advice.stageWeights.flowering).toBe(1.5);
  });
});

describe('IEW-10 reclaimed source is real and follows its 10% curve', () => {
  test('the catalog has a reclaimed row with a 10% drought cut', () => {
    const reclaimed = catalog.water.sources.find(
      (source) => source.source_type === 'reclaimed',
    );
    if (reclaimed === undefined) throw new Error('missing reclaimed row');
    expect(waterSourceDroughtAvailability(reclaimed, 1)).toBeCloseTo(0.9, 9);
    expect(
      selectWaterSource({
        catalog: catalog.water,
        requiredMl: 1,
        droughtSeverity: 0.9,
      })?.id,
    ).toBe('reclaimed_effluent');
  });
});

describe('WF-01 buy_water_right drops the ignored acres argument', () => {
  test('the provider schema no longer advertises acres and rejects it', () => {
    const tool = findTool('buy_water_right');
    if (tool === undefined) throw new Error('missing buy_water_right');
    const properties = (
      tool.inputSchema as { properties?: Record<string, unknown> }
    ).properties;
    expect(properties?.acres).toBeUndefined();
    expect(
      validateToolArgs(tool, {
        fieldId: FIELD_ID,
        sourceId: 'domestic_well',
        acres: 40,
      }).ok,
    ).toBe(false);
  });
});
