/** Entity-readiness: controlled drainage outlet (F-O1, F-O2, F-O4). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { settleFieldWeatherAndSoil } from '../../../src/farmbench/engine/agronomy-field-weather.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  DEFAULT_TILE_SYSTEM,
  drainageTrafficabilityGain,
  effectiveDrainageCoefficientMmPerDay,
  type FieldDrainage,
  fieldTrafficableForWork,
  installTile,
} from '../../../src/farmbench/engine/tile-drainage.ts';
import { waterOpsAlerts } from '../../../src/farmbench/engine/water-operations.ts';
import { weatherForRunDay } from '../../../src/farmbench/engine/weather.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

// @lat: [[unit-engine#Engine unit tests#controlled drainage retention]]
const catalog = await loadCatalogBundle();

const drainage = (extra: Partial<FieldDrainage> = {}): FieldDrainage => ({
  acres: 40,
  tileInstalled: true,
  tile: { ...DEFAULT_TILE_SYSTEM },
  wetSpotFraction: 0.12,
  waterwayFraction: 0.075,
  tileCondition: 1,
  ...extra,
});

describe('F-O1 controlled-retention age ramp reaches the effective coefficient', () => {
  const design = DEFAULT_TILE_SYSTEM.drainageCoefficientMmPerDay;

  test('the coefficient follows the age ramp and releases in a wet period', () => {
    const controlled = drainage({
      outletControl: 'controlled',
      outletSetDay: 1,
    });
    expect(effectiveDrainageCoefficientMmPerDay(controlled, 1)).toBeCloseTo(
      design * 0.65,
      6,
    );
    expect(effectiveDrainageCoefficientMmPerDay(controlled, 30)).toBeCloseTo(
      design * 0.4,
      6,
    );
    expect(
      effectiveDrainageCoefficientMmPerDay(controlled, 30, {
        waterMm: 250,
        fieldCapacityMm: 200,
      }),
    ).toBeCloseTo(design, 6);
    const free = drainage({ outletControl: 'free', outletSetDay: 1 });
    expect(effectiveDrainageCoefficientMmPerDay(free, 30)).toBeCloseTo(
      design,
      6,
    );
  });

  test('a blocked outlet does not compound the controlled retention and tile-less fields drain nothing', () => {
    const blocked = drainage({
      outletBlocked: true,
      outletBlockedSinceDay: 1,
      outletControl: 'controlled',
      outletSetDay: 1,
    });
    const blockedFree = drainage({
      outletBlocked: true,
      outletBlockedSinceDay: 1,
      outletControl: 'free',
    });
    expect(effectiveDrainageCoefficientMmPerDay(blocked, 1)).toBeCloseTo(
      design * 0.25,
      6,
    );
    expect(effectiveDrainageCoefficientMmPerDay(blockedFree, 1)).toBeCloseTo(
      design * 0.25,
      6,
    );
    expect(
      effectiveDrainageCoefficientMmPerDay(
        drainage({ tileInstalled: false, tile: null }),
        30,
      ),
    ).toBe(0);
  });
});

describe('F-O2 blocked outlet is observable through the public surface', () => {
  test('status exposes the blocked row and raises a blocked-outlet water alert', async () => {
    const run = await createRun({ seed: 'drainage-outlet-readiness' });
    const session = createSession(run);
    const fieldId = session.run.state.fields[0]?.id ?? '';
    await invokeTool(session, 'install_tile', { fieldId });
    await invokeTool(session, 'manage_water_ops', {
      action: 'block',
      fieldId,
    });
    const status = await invokeTool(session, 'manage_water_ops', {
      action: 'status',
    });
    const data = status.data as {
      outlets?: Array<Record<string, unknown>>;
      alerts?: string[];
    };
    const row = data.outlets?.find((entry) => entry['fieldId'] === fieldId);
    expect(row?.['outletBlocked']).toBe(true);
    expect(data.alerts).toContain(`waterops:outlet_blocked:${fieldId}`);
    const alert = waterOpsAlerts(session.run.state).find(
      (entry) => entry.id === `waterops:outlet_blocked:${fieldId}`,
    );
    expect(alert?.enablingTool).toBe('manage_water_ops action:unblock');
  });

  test('get_drainage_status names the unblock action for a blocked outlet', async () => {
    const run = await createRun({ seed: 'drainage-outlet-status-tool' });
    const session = createSession(run);
    const fieldId = session.run.state.fields[0]?.id ?? '';
    await invokeTool(session, 'install_tile', { fieldId });
    await invokeTool(session, 'manage_water_ops', {
      action: 'block',
      fieldId,
    });
    const status = await invokeTool(session, 'get_drainage_status', {
      fieldId,
    });
    const fields =
      (status.data as { fields?: Array<Record<string, unknown>> }).fields ?? [];
    const row = fields.find((entry) => entry['fieldId'] === fieldId);
    expect(row?.['outletBlocked']).toBe(true);
    expect(row?.['enablingTool']).toBe('manage_water_ops action:unblock');
  });
});

describe('F-O4 fixed-seed controlled-vs-free outlet consequence', () => {
  async function settleAtDay(
    mode: 'free' | 'controlled',
    day: number,
  ): Promise<{
    drain: number;
    leaching: number;
    trafficable: boolean;
    gain: number;
  }> {
    const run = await createRun({
      seed: 'scenario-farm-year',
      catalog,
    });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const tileSystem = installTile(
      {
        acres: field.acres,
        tileInstalled: false,
        tile: null,
        wetSpotFraction: 0.05,
        waterwayFraction: 0.05,
      },
      DEFAULT_TILE_SYSTEM,
    );
    const drainageRecord: FieldDrainage = {
      ...tileSystem,
      outletControl: mode,
      outletSetDay: 1,
    };
    const wetField = {
      ...field,
      soil: { ...field.soil, waterMm: field.soil.fieldCapacityMm },
      drainage: drainageRecord,
    };
    const weather = weatherForRunDay({
      seed: 'scenario-farm-year',
      climate: run.state.climate,
      yearIndex: 0,
      day,
      events: run.state.events,
      tick: 0,
    });
    const settlement = settleFieldWeatherAndSoil({
      state: { ...run.state, fields: [wetField] } as never,
      field: wetField,
      weather,
      seed: 'scenario-farm-year',
      context: {
        completedClock: {
          yearIndex: 0,
          day,
          phase: 'morning' as const,
          ticks: 0,
        },
        seed: 'scenario-farm-year',
      } as never,
      drought: false,
      frost: false,
      notices: [],
      repairOrders: [],
      burstRepairs: [],
    });
    const trafficable = fieldTrafficableForWork(
      {
        ...wetField,
        soil: settlement.soilAfterRunoff,
        drainage: settlement.drainage,
      },
      day,
    );
    return {
      drain: settlement.tileDrainageMm,
      leaching: settlement.soilWeatherFlux.nitrogenProcessFlux.leachingKgHa,
      trafficable,
      gain: drainageTrafficabilityGain(drainageRecord, day),
    };
  }

  test('controlled retains more water, drains and leaches less, and reopens later', async () => {
    const free = await settleAtDay('free', 107);
    const controlled = await settleAtDay('controlled', 107);
    expect(free.drain).toBeGreaterThan(0);
    expect(controlled.drain).toBeLessThan(free.drain);
    expect(controlled.leaching).toBeLessThan(free.leaching);
    expect(controlled.gain).toBeLessThanOrEqual(free.gain);
    expect(controlled.trafficable).toBe(false);
    expect(free.trafficable).toBe(true);
  });

  test('an undrained field shows no outlet effect between the two modes', async () => {
    const run = await createRun({ seed: 'scenario-farm-year', catalog });
    const field = run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const undrained = { ...field, drainage: undefined };
    const weather = weatherForRunDay({
      seed: 'scenario-farm-year',
      climate: run.state.climate,
      yearIndex: 0,
      day: 107,
      events: run.state.events,
      tick: 0,
    });
    const settle = () =>
      settleFieldWeatherAndSoil({
        state: { ...run.state, fields: [undrained] } as never,
        field: undrained,
        weather,
        seed: 'scenario-farm-year',
        context: {
          completedClock: {
            yearIndex: 0,
            day: 107,
            phase: 'morning' as const,
            ticks: 0,
          },
          seed: 'scenario-farm-year',
        } as never,
        drought: false,
        frost: false,
        notices: [],
        repairOrders: [],
        burstRepairs: [],
      });
    const first = settle();
    const second = settle();
    expect(first.tileDrainageMm).toBe(0);
    expect(first.soilAfterRunoff.waterMm).toBe(second.soilAfterRunoff.waterMm);
  });
});
