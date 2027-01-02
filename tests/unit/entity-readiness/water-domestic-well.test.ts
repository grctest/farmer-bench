/** Regression coverage for the domestic_well entity-readiness findings (DW-01..DW-07). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { computeNav } from '../../../src/farmbench/engine/scoring.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { recordWateringRound } from '../../../src/farmbench/engine/water-operations.ts';
import {
  checkIrrigationFeasibility,
  ensureFieldWater,
  fieldWaterSetbackCheck,
  wellCapacityMm,
} from '../../../src/farmbench/engine/water-rights.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';
import type { ToolInvocationResult } from '../../../src/farmbench/tools/registry-types.ts';

const catalog = await loadCatalogBundle();
const SEED = 'domestic-well-regression';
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

describe('DW-01 implicit farmstead well never mints NAV', () => {
  test('the lazily created right is implicit and carries no waterRights NAV', () => {
    const state = base();
    const resolved = ensureFieldWater(
      undefined,
      fieldOf(state),
      state.clock.yearIndex,
      ['home_yard'],
      state.clock.day,
    );
    if (resolved === undefined) throw new Error('missing implicit right');
    expect(resolved.right.implicit).toBe(true);
    const withImplicit: FarmState = { ...state, water: resolved.water };
    expect(computeNav(withImplicit).waterRights).toBe(0);
  });

  test('a purchased domestic_well right does carry NAV and replaces the implicit flag', () => {
    const state: FarmState = {
      ...base(),
      finance: { ...base().finance, cashCents: 1_000_000 },
    };
    const bought = invoke('buy_water_right', state, {
      fieldId: FIELD_ID,
      sourceId: 'domestic_well',
    });
    expect(bought.code).toBe('OK');
    const right = bought.state.water?.rights?.find(
      (candidate) => candidate.id === `WR-${FIELD_ID}`,
    );
    expect(right?.implicit).toBeUndefined();
    expect(right?.sourceId).toBe('domestic_well');
    expect(computeNav(bought.state).waterRights).toBe(40_000);
  });
});

describe('DW-02 capacity downgrade refuses by default', () => {
  test('a surface-to-well downgrade refuses without the opt-in arg and keeps state', () => {
    const state = base();
    const well = {
      id: `WELL-${FIELD_ID}`,
      waterRightId: `WR-${FIELD_ID}`,
      capacityLpm: 315,
      pumpEfficiency: 0.65,
      energyKwhPerMl: 1.8,
      condition: 100,
    };
    const withWell: FarmState = {
      ...state,
      finance: { ...state.finance, cashCents: 1_000_000 },
      water: { rights: [], wells: [well], irrigationEvents: [] },
    };
    const refused = invoke('buy_water_right', withWell, {
      fieldId: FIELD_ID,
      sourceId: 'domestic_well',
    });
    expect(refused.code).toBe('VALIDATION_ERROR');
    const data = refused.data as {
      enablingArg?: string;
      priorCapacityLpm?: number;
      capacityLpm?: number;
    };
    expect(data.enablingArg).toBe('allowCapacityRegression');
    expect(data.priorCapacityLpm).toBe(315);
    expect(data.capacityLpm).toBe(138);
    expect(refused.state.finance.cashCents).toBe(withWell.finance.cashCents);
    const accepted = invoke('buy_water_right', withWell, {
      fieldId: FIELD_ID,
      sourceId: 'domestic_well',
      allowCapacityRegression: true,
    });
    expect(accepted.code).toBe('OK');
    const acceptedData = accepted.data as {
      capacityLpm?: number;
      parityBasisLpm?: number;
      warnings?: readonly string[];
    };
    expect(acceptedData.capacityLpm).toBe(138);
    expect(acceptedData.parityBasisLpm).toBe(315);
    expect(
      acceptedData.warnings?.some((warning) =>
        warning.includes('capacity_regression'),
      ),
    ).toBe(true);
    expect(accepted.state.finance.cashCents).toBe(
      withWell.finance.cashCents - 117_500,
    );
  });
});

describe('DW-03 watering round leaves the annual reset marker alone', () => {
  test('after a used 25 ML season, a labour water round still lets the next year reset', () => {
    const state = base();
    const usedYear: FarmState = {
      ...state,
      water: {
        rights: [
          {
            id: `WR-${FIELD_ID}`,
            sourceType: 'well',
            acres: 40,
            annualLimitMl: 25,
            usedMl: 25,
            priorityYear: 0,
            lastIrrigationYearIndex: 0,
            lastIrrigationDay: 100,
          } as never,
        ],
        wells: [],
        irrigationEvents: [],
        lastIrrigationYearIndex: 0,
        lastIrrigationDay: 100,
      },
    };
    const nextYearClock = { ...state.clock, yearIndex: 1, day: 1 };
    const watered = recordWateringRound(usedYear, FIELD_ID, nextYearClock);
    expect(watered.ok).toBe(true);
    expect(watered.state.water?.lastIrrigationYearIndex).toBe(0);
    const resolved = ensureFieldWater(
      watered.state.water,
      fieldOf(watered.state),
      1,
      ['home_yard'],
      1,
    );
    expect(resolved?.right.usedMl).toBe(0);
  });
});

describe('DW-04 caller setbacks can reach the breach band', () => {
  test('set_field_setbacks records a bounded wellhead distance inside 30 m', () => {
    const state = base();
    const set = invoke('set_field_setbacks', state, {
      fieldId: FIELD_ID,
      distanceToWellM: 20,
    });
    expect(set.code).toBe('OK');
    expect(fieldOf(set.state).distanceToWellM).toBe(20);
    const breach = fieldWaterSetbackCheck({ distanceToWellM: 20, mm: 20 });
    expect(breach.breach).toBe(true);
    expect(breach.efficacyFactor).toBe(0.7);
    expect(breach.warnings).toContain(
      'setback_breach:irrigation_inside_wellhead_exclusion',
    );
    const belowBand = fieldWaterSetbackCheck({ distanceToWellM: 20, mm: 15 });
    expect(belowBand.breach).toBe(false);
    expect(belowBand.efficacyFactor).toBe(1);
  });
});

describe('DW-05 feasibility refusals name an actionable next move', () => {
  test('NO_WATER_RIGHT on a parcel with no irrigation features points at buy_water_right', () => {
    const state = base();
    const verdict = checkIrrigationFeasibility({
      field: { ...fieldOf(state), parcelFeatures: [] },
      mm: 1,
      acres: fieldOf(state).acres,
      yearIndex: state.clock.yearIndex,
      day: state.clock.day,
      parcelFeatures: [],
    });
    expect(verdict.ok).toBe(false);
    if (verdict.ok) return;
    expect(verdict.code).toBe('NO_WATER_RIGHT');
    expect(verdict.data['enablingTool']).toBe('buy_water_right');
  });

  test('every refusal payload carries a next step or an explicit remedy list', () => {
    const state = base();
    const saturatedField = {
      ...fieldOf(state),
      soil: {
        ...fieldOf(state).soil,
        waterMm: fieldOf(state).soil.fieldCapacityMm,
      },
    };
    const saturated = checkIrrigationFeasibility({
      field: saturatedField,
      mm: 1,
      acres: fieldOf(state).acres,
      yearIndex: state.clock.yearIndex,
      day: state.clock.day,
      parcelFeatures: ['home_yard'],
    });
    expect(saturated.ok).toBe(false);
    if (saturated.ok) return;
    expect(saturated.code).toBe('SOIL_SATURATED');
    expect(Array.isArray(saturated.data['remedies'])).toBe(true);
  });
});

describe('DW-06 drought curve resolves by the purchased source', () => {
  test('a reclaimed right gets the 10% cut and a domestic_well right the 25% cut', () => {
    const well = { id: 'WELL-X', capacityLpm: 150, condition: 100 };
    const neutral = wellCapacityMm(well, 40, 0);
    expect(wellCapacityMm(well, 40, 1, 'reclaimed')).toBeCloseTo(
      neutral * 0.9,
      10,
    );
    expect(wellCapacityMm(well, 40, 1, 'well', 'domestic_well')).toBeCloseTo(
      neutral * 0.75,
      10,
    );
  });
});

describe('DW-07 observation remainingMl honours curtailment', () => {
  function stateWithRight(right: Record<string, unknown>): FarmState {
    const state = base();
    return {
      ...state,
      water: {
        rights: [
          {
            id: `WR-${FIELD_ID}`,
            sourceType: 'well',
            sourceId: 'domestic_well',
            acres: 40,
            annualLimitMl: 25,
            usedMl: 1,
            priorityYear: 0,
            lastIrrigationYearIndex: state.clock.yearIndex,
            lastIrrigationDay: state.clock.day,
            ...right,
          } as never,
        ],
        wells: [],
        irrigationEvents: [],
        lastIrrigationYearIndex: state.clock.yearIndex,
        lastIrrigationDay: state.clock.day,
      },
    };
  }

  test('a 20% curtailment on 25 ML used 1 ML shows 19 ML remaining', () => {
    const state = stateWithRight({ curtailmentPct: 20 });
    const observation = buildObservation(state, { seed: SEED });
    const row = observation.fields.find(
      (candidate) => candidate.id === FIELD_ID,
    );
    expect(row?.waterService?.remainingMl).toBe(19);
  });

  test('without curtailment the same right shows 24 ML remaining', () => {
    const state = stateWithRight({});
    const observation = buildObservation(state, { seed: SEED });
    const row = observation.fields.find(
      (candidate) => candidate.id === FIELD_ID,
    );
    expect(row?.waterService?.remainingMl).toBe(24);
  });
});
