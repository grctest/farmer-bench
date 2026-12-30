/** Controlled-drainage remediation: retention, threshold, gates, NAV, install price. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { computeNav } from '../../../src/farmbench/engine/scoring.ts';
import {
  createSoil,
  preDrainPlantAvailableWaterFraction,
} from '../../../src/farmbench/engine/soil.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  blockedOutletFactor,
  DEFAULT_TILE_SYSTEM,
  drainageTrafficabilityGain,
  drainedWaterloggingFactor,
  effectiveDrainageCoefficientMmPerDay,
  type FieldDrainage,
  fieldTrafficableForWork,
  tileDrainageForSoilWater,
  tileReopensField,
} from '../../../src/farmbench/engine/tile-drainage.ts';
import {
  CONTROLLED_RETENTION_FLOOR,
  CONTROLLED_RETENTION_MAX,
  controlledDrainageRetention,
  setDrainageBlocked,
  setDrainageOutlet,
} from '../../../src/farmbench/engine/water-operations.ts';
import {
  WATERLOGGING_PRE_DRAIN_FULL_FRACTION,
  WATERLOGGING_PRE_DRAIN_ONSET_FRACTION,
  waterloggingStressFactor,
} from '../../../src/farmbench/engine/yield.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { createOperationWorkOrder } from '../../../src/farmbench/tools/registry-work-orders.ts';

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

describe('controlled drainage retention bounds and wetness release', () => {
  test('the published floor and cap bound the growing curve', () => {
    const field = drainage({ outletControl: 'controlled', outletSetDay: 1 });
    expect(controlledDrainageRetention(field, 1)).toBe(
      CONTROLLED_RETENTION_FLOOR,
    );
    expect(controlledDrainageRetention(field, 60)).toBe(
      CONTROLLED_RETENTION_MAX,
    );
  });

  test('a wet period releases gradually instead of zeroing at field capacity', () => {
    const field = drainage({ outletControl: 'controlled', outletSetDay: 1 });
    const atCapacity = controlledDrainageRetention(field, 60, {
      waterMm: 200,
      fieldCapacityMm: 200,
    });
    const justAbove = controlledDrainageRetention(field, 60, {
      waterMm: 210,
      fieldCapacityMm: 200,
    });
    const saturated = controlledDrainageRetention(field, 60, {
      waterMm: 240,
      fieldCapacityMm: 200,
    });
    expect(atCapacity).toBe(CONTROLLED_RETENTION_MAX);
    expect(justAbove).toBeGreaterThan(0);
    expect(justAbove).toBeLessThan(atCapacity);
    expect(saturated).toBe(0);
  });
});

describe('controlled drainage physics direction', () => {
  test('drainage never starts below field capacity', () => {
    const controlled = drainage({ outletControl: 'controlled' });
    expect(
      tileDrainageForSoilWater({
        field: controlled,
        waterMm: 190,
        fieldCapacityMm: 200,
        hours: 6,
        currentDay: 60,
        drainageRetentionFactor: controlledDrainageRetention(controlled, 60),
      }),
    ).toBe(0);
  });

  test('a controlled outlet drains less than an open outlet above capacity', () => {
    const free = drainage({ outletControl: 'free' });
    const controlled = drainage({ outletControl: 'controlled' });
    const freeMm = tileDrainageForSoilWater({
      field: free,
      waterMm: 210,
      fieldCapacityMm: 200,
      hours: 6,
      currentDay: 60,
    });
    const controlledMm = tileDrainageForSoilWater({
      field: controlled,
      waterMm: 210,
      fieldCapacityMm: 200,
      hours: 6,
      currentDay: 60,
      drainageRetentionFactor: controlledDrainageRetention(controlled, 60, {
        waterMm: 210,
        fieldCapacityMm: 200,
      }),
    });
    expect(freeMm).toBeGreaterThan(0);
    expect(controlledMm).toBeGreaterThan(0);
    expect(controlledMm).toBeLessThan(freeMm);
  });

  test('shipped-seed storm wetness reaches the waterlogging band and retention costs yield', () => {
    const loam = createSoil('loam');
    // Seed-2 wet spell day 83: 156.3 mm stored water after 29.9 mm rain.
    const wetness = preDrainPlantAvailableWaterFraction(
      { ...loam, waterMm: 156.3 },
      29.9,
    );
    expect(wetness).toBeGreaterThan(WATERLOGGING_PRE_DRAIN_ONSET_FRACTION);
    expect(
      waterloggingStressFactor(
        wetness,
        WATERLOGGING_PRE_DRAIN_ONSET_FRACTION,
        WATERLOGGING_PRE_DRAIN_FULL_FRACTION,
      ),
    ).toBeLessThan(1);
    const free = drainedWaterloggingFactor(
      wetness,
      drainage({ outletControl: 'free' }),
      WATERLOGGING_PRE_DRAIN_ONSET_FRACTION,
      WATERLOGGING_PRE_DRAIN_FULL_FRACTION,
      83,
    );
    const controlled = drainedWaterloggingFactor(
      wetness,
      drainage({ outletControl: 'controlled', outletSetDay: 1 }),
      WATERLOGGING_PRE_DRAIN_ONSET_FRACTION,
      WATERLOGGING_PRE_DRAIN_FULL_FRACTION,
      83,
    );
    expect(free).toBe(1);
    expect(controlled).toBeLessThan(free);
  });

  test('a controlled outlet has less waterlogging relief than an open one', () => {
    const free = drainage({ outletControl: 'free' });
    const controlled = drainage({ outletControl: 'controlled' });
    const freeFactor = drainedWaterloggingFactor(0.65, free, 0.55, 0.8, 60);
    const controlledFactor = drainedWaterloggingFactor(
      0.65,
      controlled,
      0.55,
      0.8,
      60,
    );
    expect(controlledFactor).toBeLessThan(freeFactor);
  });

  test('the effective coefficient follows the age curve and blocked throttle', () => {
    const controlled = drainage({
      outletControl: 'controlled',
      outletSetDay: 1,
    });
    expect(effectiveDrainageCoefficientMmPerDay(controlled, 60)).toBeCloseTo(
      12 * (1 - CONTROLLED_RETENTION_MAX),
      10,
    );
    expect(effectiveDrainageCoefficientMmPerDay(controlled, 1)).toBeCloseTo(
      12 * (1 - CONTROLLED_RETENTION_FLOOR),
      10,
    );
    const blocked = drainage({
      outletBlocked: true,
      outletBlockedSinceDay: 1,
    });
    expect(blockedOutletFactor(blocked, 1)).toBe(0.25);
    expect(blockedOutletFactor(blocked, 31)).toBeLessThan(
      blockedOutletFactor(blocked, 1),
    );
    expect(drainageTrafficabilityGain(blocked, 60)).toBeLessThan(
      drainageTrafficabilityGain(blocked, 1),
    );
  });

  test('blocking and unblocking persist and clear the blocked day', () => {
    const run = buildStartingState(catalog);
    const field = run.fields[0];
    if (field === undefined) throw new Error('missing field');
    const tiled = {
      ...run,
      fields: [
        { ...field, drainage: drainage({ acres: field.acres }) },
        ...run.fields.slice(1),
      ],
    } as FarmState;
    const controlled = setDrainageOutlet(tiled, field.id, 'controlled');
    expect(controlled.ok).toBe(true);
    const blocked = setDrainageBlocked(
      controlled.ok ? controlled.state : tiled,
      field.id,
      true,
    );
    expect(blocked.ok).toBe(true);
    if (blocked.ok) {
      const d = blocked.state.fields[0]?.drainage;
      expect(d?.outletBlocked).toBe(true);
      expect(d?.outletBlockedSinceDay).toBe(blocked.state.clock.day);
    }
    const unblocked = setDrainageBlocked(
      blocked.ok ? blocked.state : tiled,
      field.id,
      false,
    );
    expect(unblocked.ok).toBe(true);
    if (unblocked.ok) {
      expect(unblocked.state.fields[0]?.drainage?.outletBlocked).toBe(false);
      expect(
        unblocked.state.fields[0]?.drainage?.outletBlockedSinceDay,
      ).toBeUndefined();
    }
  });
});

describe('trafficability gates follow the tile reopen authority', () => {
  test('a tiled saturated profile reopens and the work-order gate agrees', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing field');
    const soil = {
      ...field.soil,
      temperatureC: 15,
      waterMm:
        field.soil.wiltingPointMm +
        0.97 * (field.soil.fieldCapacityMm - field.soil.wiltingPointMm),
    };
    const state = {
      ...base,
      fields: [
        {
          ...field,
          trafficable: true,
          tillageSystem: 'conventional' as const,
          soil,
          drainage: drainage({ acres: field.acres, outletControl: 'free' }),
        },
        ...base.fields.slice(1),
      ],
    } as FarmState;
    expect(
      tileReopensField(
        soil.waterMm,
        soil.wiltingPointMm,
        soil.fieldCapacityMm,
        soil.temperatureC,
        drainage({ acres: field.acres, outletControl: 'free' }),
      ),
    ).toBe(true);
    expect(fieldTrafficableForWork(state.fields[0] as never, 1)).toBe(true);
    const result = createOperationWorkOrder(
      state,
      'till',
      { fieldId: field.id, acres: field.acres },
      { kind: 'till_soil', depthCm: 10, passes: 1 } as const,
    );
    expect(result.code).not.toBe('TRAFFICABILITY');
  });
});

describe('outlet management and tile pricing', () => {
  test('switching the outlet does not reprice the installed tile asset', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing field');
    const tiled = {
      ...base,
      fields: [
        { ...field, drainage: drainage({ acres: field.acres }) },
        ...base.fields.slice(1),
      ],
    } as FarmState;
    const freeNav = computeNav(tiled);
    const controlled = setDrainageOutlet(tiled, field.id, 'controlled');
    const controlledNav = computeNav(controlled.ok ? controlled.state : tiled);
    const blocked = setDrainageBlocked(tiled, field.id, true);
    const blockedNav = computeNav(blocked.ok ? blocked.state : tiled);
    expect(controlledNav.fieldTileNavCents).toBe(freeNav.fieldTileNavCents);
    expect(blockedNav.fieldTileNavCents).toBe(freeNav.fieldTileNavCents);
  });
});

describe('public outlet surface and alerts', () => {
  test('install_tile prices a higher design coefficient at a higher rate', async () => {
    const run = await createRun({ seed: 'drainage-price' });
    const session = createSession(run);
    const fieldId = session.run.state.fields[0]?.id ?? '';
    const acres = session.run.state.fields[0]?.acres ?? 40;
    const baseCost = Math.round(
      acres * DEFAULT_TILE_SYSTEM.installCostCentsPerAcre,
    );
    const result = await invokeTool(session, 'install_tile', {
      fieldId,
      spacingM: 15,
      depthM: 1.1,
      drainageCoefficientMmPerDay: 18,
    });
    expect(result.code).toBe('OK');
    const paid = (result.data as { costCents?: number }).costCents ?? 0;
    expect(paid).toBeGreaterThan(baseCost * 1.4);
    expect(paid).toBeLessThan(baseCost * 1.6);
  });

  test('status exposes a blocked-only outlet with the blocked flag and coefficient', async () => {
    const run = await createRun({ seed: 'drainage-status' });
    const session = createSession(run);
    const fieldId = session.run.state.fields[0]?.id ?? '';
    await invokeTool(session, 'install_tile', { fieldId });
    await invokeTool(session, 'manage_water_ops', { action: 'block', fieldId });
    const status = await invokeTool(session, 'manage_water_ops', {
      action: 'status',
    });
    const outlets =
      (status.data as { outlets?: Array<Record<string, unknown>> }).outlets ??
      [];
    const row = outlets.find((entry) => entry['fieldId'] === fieldId);
    expect(row).toBeDefined();
    expect(row?.['outletBlocked']).toBe(true);
    expect(row?.['blockedSinceDay']).toBe(session.run.state.clock.day);
    expect(typeof row?.['effectiveDrainageMmPerDay']).toBe('number');
  });

  test('the observation raises a blocked-outlet alert with the unblock tool', async () => {
    const run = await createRun({ seed: 'drainage-alert' });
    const session = createSession(run);
    const fieldId = session.run.state.fields[0]?.id ?? '';
    await invokeTool(session, 'install_tile', { fieldId });
    await invokeTool(session, 'manage_water_ops', { action: 'block', fieldId });
    const observation = buildObservation(session.run.state, { navCents: 0 });
    const alert = observation.alerts?.find(
      (entry) => entry.id === `drainage:outlet_blocked:${fieldId}`,
    );
    expect(alert).toBeDefined();
    expect(alert?.enablingTool).toBe('manage_water_ops');
  });
});
