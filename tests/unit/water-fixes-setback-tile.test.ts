/** WF-02/03/12/14: setback visibility, tile design bounds and nightly drainage. */
import { describe, expect, test } from 'bun:test';
import { settleFieldWeatherAndSoil } from '../../src/farmbench/engine/agronomy-field-weather.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import type {
  FarmState,
  NoticeState,
} from '../../src/farmbench/engine/state/types.ts';
import {
  applyTileBlowout,
  DEFAULT_TILE_SYSTEM,
  drainageNightEffects,
  type FieldDrainage,
  TILE_DESIGN_BOUNDS,
  tileReopensField,
  validateTileSystem,
} from '../../src/farmbench/engine/tile-drainage.ts';
import { weatherForRunDay } from '../../src/farmbench/engine/weather.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';

// @lat: [[unit#Unit test suite#water-fixes-setback-tile]]
const NIGHT_INPUT = {
  waterMm: 210,
  fieldCapacityMm: 200,
  runoffMm: 0,
  infiltrationMmPerDay: 10,
  rainMm: 0,
  yardRunoffTowardDitch: false,
  contained: true,
};

function tiledField(): FieldDrainage {
  return {
    acres: 20,
    tileInstalled: true,
    tile: { ...DEFAULT_TILE_SYSTEM },
    wetSpotFraction: 0.1,
    waterwayFraction: 0.05,
    tileCondition: 1,
    waterwayCondition: 1,
  };
}

function withRight(
  state: FarmState,
  distances: Partial<FarmState['fields'][number]> = {},
) {
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing field');
  return {
    ...state,
    fields: [{ ...field, ...distances }],
    water: {
      rights: [
        {
          id: `WR-${field.id}`,
          sourceType: 'well' as const,
          acres: field.acres,
          annualLimitMl: 25,
          usedMl: 0,
        },
      ],
      wells: [
        {
          id: `WELL-${field.id}`,
          capacityLpm: 3_000,
          condition: 100,
        },
      ],
      irrigationEvents: [],
    },
  };
}

describe('WF-02 setback visibility', () => {
  test('missing distances surface a setback_unknown warning', async () => {
    const run = await createRun({ seed: 'water-fixes-wf02' });
    const session = createSession({ ...run, state: withRight(run.state) });
    const result = await invokeTool(session, 'irrigate_field', {
      fieldId: run.state.fields[0]?.id,
      mm: 25,
    });
    expect(result.code).toBe('OK');
    const data = result.data as {
      warnings?: readonly string[];
      setbackUnknown?: boolean;
    };
    expect(
      data.warnings?.some((warning) => warning.startsWith('setback_unknown:')),
    ).toBe(true);
    expect(data.setbackUnknown).toBe(true);
  });

  test('a measured ditch distance still breaches and routes the warning', async () => {
    const run = await createRun({ seed: 'water-fixes-wf02-breach' });
    const session = createSession({
      ...run,
      state: withRight(run.state, { distanceToWaterM: 8 }),
    });
    const result = await invokeTool(session, 'irrigate_field', {
      fieldId: run.state.fields[0]?.id,
      mm: 25,
    });
    expect(result.code).toBe('OK');
    const data = result.data as {
      warnings?: readonly string[];
      setbackBreach?: boolean;
    };
    expect(data.setbackBreach).toBe(true);
    expect(data.warnings).toContain('runoff_routing:irrigation_water_to_ditch');
  });
});

describe('WF-03 tile design bounds', () => {
  test('an unbounded coefficient is rejected before any cash or drainage write', async () => {
    const run = await createRun({ seed: 'water-fixes-wf03' });
    const fieldId = run.state.fields[0]?.id ?? '';
    const cash = run.state.finance.cashCents;
    const ledger = run.state.ledger;
    const session = createSession(run);
    const result = await invokeTool(session, 'install_tile', {
      fieldId,
      drainageCoefficientMmPerDay: 1e6,
    });
    expect(result.code).toBe('VALIDATION_ERROR');
    expect(session.run.state.finance.cashCents).toBe(cash);
    expect(session.run.state.ledger).toBe(ledger);
    expect(session.run.state.fields[0]?.drainage).toBeUndefined();
    expect(TILE_DESIGN_BOUNDS.drainageCoefficientMmPerDay).toEqual([1, 50]);
  });

  test('the published design installs at the catalog price', async () => {
    const run = await createRun({ seed: 'water-fixes-wf03-ok' });
    const fieldId = run.state.fields[0]?.id ?? '';
    const acres = run.state.fields[0]?.acres ?? 40;
    const cash = run.state.finance.cashCents;
    const session = createSession(run);
    const result = await invokeTool(session, 'install_tile', {
      fieldId,
      spacingM: 15,
      depthM: 1.1,
      drainageCoefficientMmPerDay: 12,
    });
    expect(result.code).toBe('OK');
    const data = result.data as { costCents?: number };
    expect(data.costCents).toBe(
      acres * DEFAULT_TILE_SYSTEM.installCostCentsPerAcre,
    );
    expect(session.run.state.finance.cashCents).toBe(
      cash - (data.costCents ?? 0),
    );
    expect(() =>
      validateTileSystem({ ...DEFAULT_TILE_SYSTEM, spacingM: 1e9 }),
    ).toThrow(RangeError);
  });
});

describe('WF-12 nightly trafficability gain', () => {
  test('the Night seam persists a gain that hazards reduce', () => {
    const sound = drainageNightEffects(tiledField(), NIGHT_INPUT);
    expect(sound.decayed.trafficabilityGain).toBe(0.25);
    const blown = applyTileBlowout(tiledField()).field;
    // A blowout both throttles the outlet and cuts tile condition to 0.6.
    expect(
      drainageNightEffects(blown, NIGHT_INPUT).decayed.trafficabilityGain,
    ).toBe(0.0225);
    const blocked = drainageNightEffects(
      { ...tiledField(), outletBlocked: true },
      NIGHT_INPUT,
    );
    expect(blocked.decayed.trafficabilityGain).toBe(0.0625);
    expect(
      tileReopensField(206, 100, 200, 5, {
        ...tiledField(),
        trafficabilityGain: 0.25,
      }),
    ).toBe(true);
  });
});

describe('WF-14 single nightly soil drain', () => {
  test('the flux removes surplus once and posts one DRAINAGE_NIGHT notice', async () => {
    const run = await createRun({ seed: 'water-fixes-wf14' });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const state: FarmState = {
      ...run.state,
      fields: [
        {
          ...field,
          drainage: tiledField(),
          soil: { ...field.soil, waterMm: field.soil.fieldCapacityMm - 1 },
        },
      ],
    };
    const clock = { ...state.clock, phase: 'night' as const };
    const notices: NoticeState[] = [];
    const result = settleFieldWeatherAndSoil({
      state,
      field: state.fields[0] as FarmState['fields'][number],
      weather: {
        ...weatherForRunDay({
          seed: 'water-fixes-wf14',
          yearIndex: clock.yearIndex,
          day: clock.day,
        }),
        precipMm: 24,
        et0Mm: 0,
      },
      seed: 'water-fixes-wf14',
      context: { completedClock: clock } as never,
      drought: false,
      frost: false,
      notices,
      repairOrders: [],
      burstRepairs: [],
      nextWorkOrderNumber: 1,
    });
    expect(result.tileDrainageMm).toBeGreaterThan(0);
    expect(result.tileDrainageMm).toBeLessThanOrEqual(5);
    expect(result.soilWeatherFlux.waterFlux.tileDrainageMm).toBeCloseTo(
      result.tileDrainageMm,
      10,
    );
    expect(result.soilWeatherFlux.soil.nitrogenProcessLedger?.events).toBe(1);
    expect(
      notices.filter((notice) => notice.code === 'DRAINAGE_NIGHT'),
    ).toHaveLength(1);
  });
});
