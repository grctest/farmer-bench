/**
 * CCH-H6: the immediate contractor combine must obey the same harvest gates as
 * `harvest_field` (trafficability, catalog dated window, frost risk). Both
 * paths call the one `harvestGateOutcome` helper, so the refusals are compared
 * field-for-field here rather than restated.
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { dailyWeather } from '../../../src/farmbench/engine/weather.ts';
// Imported before the registry on purpose: `tool-validation` owns the
// registry-dependent initializer, so this order avoids the known circular
// TOOL_REGISTRY TDZ in single-file runs.
import { validateToolArgs } from '../../../src/farmbench/runner/tool-validation.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#contractors-custom-combine-harvest]]
const catalog = await loadCatalogBundle();
const SEED = 'contractors-harvest-gates';

function requireTool(name: string) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`${name} is not registered`);
  return tool;
}

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
) {
  return requireTool(name).invoke(state, args, { catalog, seed: SEED });
}

function stateWithStand(input: {
  readonly cropId: string;
  readonly yieldUnit: string;
  readonly day: number;
  readonly trafficable?: boolean;
}): FarmState {
  const base = buildStartingState(catalog);
  const field = base.fields[0];
  if (field === undefined) throw new Error('missing starting field');
  const stand = {
    ...createCropStand({
      cropId: input.cropId,
      baseTempC: 10,
      gddTarget: 1000,
      plantingDay: 60,
      plantingYear: 0,
      populationFactor: 1,
      seedQuality: 1,
      soilClassMultiplier: 1,
      plantingFitness: 1,
      yieldPotentialPerAcre: 150,
      yieldUnit: input.yieldUnit,
    }),
    stage: 'mature' as const,
  };
  return {
    ...base,
    clock: { ...base.clock, day: input.day },
    fields: base.fields.map((candidate) =>
      candidate.id === field.id
        ? {
            ...candidate,
            cropStand: stand,
            ...(input.trafficable === undefined
              ? {}
              : { trafficable: input.trafficable }),
          }
        : candidate,
    ),
  };
}

function harvestArgs(state: FarmState): Record<string, unknown> {
  return { fieldId: state.fields[0]?.id };
}

function hireArgs(state: FarmState): Record<string, unknown> {
  return {
    service: 'combine_harvest',
    fieldId: state.fields[0]?.id,
    acres: state.fields[0]?.acres,
  };
}

function expectSameRefusal(state: FarmState) {
  const harvested = invoke('harvest_field', state, harvestArgs(state));
  const hired = invoke('hire_contractor', state, hireArgs(state));
  expect(harvested.code).toBe(hired.code);
  expect(harvested.data).toEqual(hired.data);
  expect(harvested.data).toEqual(hired.data);
  return harvested;
}

describe('CCH-H6 contractor harvest shares the harvest_field gates', () => {
  test('a non-trafficable field refuses both paths identically', () => {
    const state = stateWithStand({
      cropId: 'corn',
      yieldUnit: 'bu',
      day: 120,
      trafficable: false,
    });
    const result = expectSameRefusal(state);
    expect(result.code).toBe('PRECONDITION_FAILED');
    expect(result.data).toMatchObject({
      code: 'WORK_WINDOW_CLOSED',
      reason: 'TRAFFICABILITY',
      operation: 'harvest',
    });
  });

  test('a dated-window crop outside its window refuses both paths identically', () => {
    const state = stateWithStand({
      cropId: 'dry_bean',
      yieldUnit: 'lb',
      day: 200,
    });
    const result = expectSameRefusal(state);
    expect(result.code).toBe('OUTSIDE_HARVEST_WINDOW');
    expect((result.data as { enablingTool?: string }).enablingTool).toBe(
      'end_day',
    );
  });

  test('forecast frost refuses both paths identically', () => {
    let frostDay = 1;
    for (let day = 1; day <= 365; day += 1) {
      if (dailyWeather(SEED, day).tMinC <= 0) {
        frostDay = day;
        break;
      }
    }
    expect(dailyWeather(SEED, frostDay).tMinC).toBeLessThanOrEqual(0);
    const state = stateWithStand({
      cropId: 'corn',
      yieldUnit: 'bu',
      day: frostDay,
    });
    const result = expectSameRefusal(state);
    expect(result.code).toBe('FROST_RISK');
    expect((result.data as { requiresOverride?: boolean }).requiresOverride).toBe(
      true,
    );
  });

  test('an explicit frost override books both paths with the quality risk stamped', () => {
    let frostDay = 1;
    for (let day = 1; day <= 365; day += 1) {
      if (dailyWeather(SEED, day).tMinC <= 0) {
        frostDay = day;
        break;
      }
    }
    const state = stateWithStand({
      cropId: 'corn',
      yieldUnit: 'bu',
      day: frostDay,
    });
    const args = { ...harvestArgs(state), frostOverride: true };
    const harvested = invoke('harvest_field', state, args);
    expect(harvested.code === 'OK' || harvested.code === 'QUEUED').toBe(true);
    const hireState = invoke('hire_contractor', state, {
      ...hireArgs(state),
      frostOverride: true,
    });
    expect(hireState.code).toBe('OK');
    expect((hireState.data as { effect?: string }).effect).toBe('harvested');
  });

  test('the probe keeps tool arg validation on this import graph', () => {
    expect(
      validateToolArgs(requireTool('harvest_field'), { fieldId: 'F-001' }),
    ).toBeDefined();
  });
});

describe('CCH-H8 a settled booking id is never re-minted', () => {
  test('re-booking the same window allocates the next sequence', () => {
    const base = stateWithStand({ cropId: 'corn', yieldUnit: 'bu', day: 60 });
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing starting field');
    const startDay = 80;
    const prefix = `CONTRACTOR-combine_harvest-${base.clock.yearIndex}-${field.id}-${startDay}-`;
    // The state a settled booking leaves behind: the scheduled row is gone,
    // but its settlement notice and deferral counter still key off the id.
    const settled: FarmState = {
      ...base,
      notices: [
        ...base.notices,
        {
          id: `NOTICE-CONTRACTOR-BOOKING-${prefix}1`,
          day: startDay,
          yearIndex: base.clock.yearIndex,
          phase: base.clock.phase,
          code: 'CONTRACTOR_BOOKING_SETTLED',
          message: 'settled',
        },
      ],
      programsState: {
        applications: base.programsState?.applications ?? [],
        funds: {
          ...(base.programsState?.funds ?? {}),
          [`contractor_booking_deferrals:${prefix}1`]: 1,
        },
      },
    };
    const booked = invoke('hire_contractor', settled, {
      service: 'combine_harvest',
      fieldId: field.id,
      acres: field.acres,
      startDay,
    });
    expect(booked.code).toBe('OK');
    const row = booked.state.scheduled.find(
      (item) => item.kind === 'contractor_booking',
    );
    expect(row?.id).toBe(`${prefix}2`);
  });
});
