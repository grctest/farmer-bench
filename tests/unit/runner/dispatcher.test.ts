import { describe, expect, test } from 'bun:test';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { createRun, endPhase } from '../../../src/farmbench/engine/facade.ts';
import {
  accountBalanceCents,
  assertLedgerBalanced,
  post,
} from '../../../src/farmbench/engine/ledger.ts';
import { createCropStand } from '../../../src/farmbench/engine/phenology.ts';
import { planOperation } from '../../../src/farmbench/engine/physics.ts';
import {
  createWorkOrder,
  reserveWorkOrder,
} from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import {
  applyNutrientFlux,
  applyNutrients,
} from '../../../src/farmbench/engine/soil.ts';
import { openRunStore } from '../../../src/farmbench/persistence/run-store.ts';
import {
  availableTools,
  createSession,
  invokeBatch,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

describe('tool dispatcher', () => {
  test('invokes get_observation and advances phase on end_phase', async () => {
    const run = await createRun({ seed: 'dispatcher-test' });
    const session = createSession(run);
    const first = await invokeTool(session, 'get_observation');
    expect(first.code).toBe('OK');
    const phase = await invokeTool(session, 'end_phase');
    expect(phase.code).toBe('OK');
    expect(session.run.state.clock.phase).toBe('afternoon');
  });

  test('does not record waste collection when none occurred', async () => {
    const run = await createRun({ seed: 'dispatcher-waste-not-collected' });
    const session = createSession(run);

    const result = await invokeTool(session, 'collect_waste', {
      collected: false,
    });

    expect(result.code).toBe('NOT_COLLECTED');
    expect(session.run.state.m7?.waste).toBeUndefined();
  });

  test('waste status reflects collection completed on its scheduled day', async () => {
    const run = await createRun({ seed: 'dispatcher-waste-completed' });
    const session = createSession(run);
    const collectionDay = session.run.state.clock.day;
    const yearIndex = session.run.state.clock.yearIndex;

    const due = await invokeTool(session, 'get_waste_status', {
      collectionDay,
    });
    expect(due.data).toMatchObject({
      due: true,
      collectedThisYearAfterScheduledDay: false,
    });

    const collection = await invokeTool(session, 'collect_waste', {
      collected: true,
    });
    expect(collection.code).toBe('OK');
    expect(session.run.state.m7?.waste).toEqual({
      lastCollectionDay: collectionDay,
      lastCollectionYearIndex: yearIndex,
    });

    const status = await invokeTool(session, 'get_waste_status', {
      collectionDay,
    });
    expect(status.data).toMatchObject({
      due: false,
      collectedThisYearAfterScheduledDay: true,
      lastCollectionDay: collectionDay,
      lastCollectionYearIndex: yearIndex,
    });

    const nextYearSession = createSession({
      ...session.run,
      state: {
        ...session.run.state,
        clock: clockAtTick((yearIndex + 1) * 365 * 4),
      },
    });
    const nextYearStatus = await invokeTool(
      nextYearSession,
      'get_waste_status',
      { collectionDay },
    );
    expect(nextYearStatus.data).toMatchObject({
      due: true,
      collectedThisYearAfterScheduledDay: false,
      lastCollectionDay: collectionDay,
      lastCollectionYearIndex: yearIndex,
    });
  });

  test('keeps a missed waste pickup due until collection is recorded', async () => {
    const run = await createRun({ seed: 'dispatcher-waste-overdue' });
    const overdueSession = createSession({
      ...run,
      state: {
        ...run.state,
        clock: clockAtTick(4),
      },
    });

    const overdue = await invokeTool(overdueSession, 'get_waste_status', {
      collectionDay: 1,
    });
    expect(overdue.data).toMatchObject({
      due: true,
      day: 2,
      collectedThisYearAfterScheduledDay: false,
    });

    const collection = await invokeTool(overdueSession, 'collect_waste', {
      collected: true,
    });
    expect(collection.code).toBe('OK');

    const collected = await invokeTool(overdueSession, 'get_waste_status', {
      collectionDay: 1,
    });
    expect(collected.data).toMatchObject({
      due: false,
      collectedThisYearAfterScheduledDay: true,
      lastCollectionDay: 2,
    });
  });

  test('records and contains spills while leaving reporting thresholds unconfigured', async () => {
    const run = await createRun({ seed: 'dispatcher-spill-lifecycle' });
    const session = createSession(run);
    const invalidSession = createSession(
      await createRun({ seed: 'dispatcher-spill-invalid' }),
    );
    const fieldId = session.run.state.fields[0]?.id;
    if (fieldId === undefined) {
      throw new Error('test run has no fields');
    }
    const cashBefore = session.run.state.finance.cashCents;

    const invalid = await invokeTool(invalidSession, 'record_spill', {
      material: 'pesticide_rinsate',
      quantity: 0,
      unit: 'L',
      fieldId,
    });
    expect(invalid.code).toBe('VALIDATION_ERROR');
    expect(invalidSession.run.state.m7?.waste?.spills).toBeUndefined();

    const recorded = await invokeTool(session, 'record_spill', {
      material: 'pesticide_rinsate',
      quantity: 1.5,
      unit: 'L',
      fieldId,
    });
    expect(recorded.code).toBe('OK');
    const spill = session.run.state.m7?.waste?.spills?.[0];
    if (spill === undefined) {
      throw new Error('spill was not recorded');
    }
    expect(spill).toMatchObject({
      material: 'pesticide_rinsate',
      quantity: 1.5,
      unit: 'L',
      fieldId,
      reportingThresholdStatus: 'unconfigured',
      recordedAt: session.run.state.clock,
    });
    expect(session.run.state.finance.cashCents).toBe(cashBefore);

    const status = await invokeTool(session, 'get_spill_status');
    expect(status.data).toMatchObject({ spills: [spill] });

    const contained = await invokeTool(session, 'contain_spill', {
      spillId: spill.id,
    });
    expect(contained.code).toBe('OK');
    const containedAt = session.run.state.m7?.waste?.spills?.[0]?.containedAt;
    expect(containedAt).toEqual(session.run.state.clock);

    const duplicate = await invokeTool(session, 'contain_spill', {
      spillId: spill.id,
    });
    expect(duplicate.code).toBe('ALREADY_CONTAINED');

    const collection = await invokeTool(session, 'collect_waste', {
      collected: true,
    });
    expect(collection.code).toBe('OK');
    expect(session.run.state.m7?.waste?.spills?.[0]?.containedAt).toEqual(
      containedAt,
    );
  });

  test('uses the farm day and validates scheduled waste collection day', async () => {
    const run = await createRun({ seed: 'dispatcher-waste-status' });
    const session = createSession(run);

    const forgedDay = await invokeTool(session, 'get_waste_status', {
      day: 2,
      collectionDay: 1,
    });
    expect(forgedDay.code).toBe('VALIDATION_ERROR');

    const status = await invokeTool(session, 'get_waste_status', {
      collectionDay: 1,
    });
    expect(status.code).toBe('OK');
    expect(status.data).toMatchObject({
      due: true,
      day: session.run.state.clock.day,
      collectionDay: 1,
    });

    const invalid = await invokeTool(session, 'get_waste_status', {
      collectionDay: 0,
    });
    expect(invalid.code).toBe('VALIDATION_ERROR');
  });

  test('does not create an unconfigured spray work order', async () => {
    const run = await createRun({ seed: 'dispatcher-spray-unconfigured' });
    const session = createSession(run);
    const initialWorkOrders = session.run.state.workOrders;
    const fieldId = session.run.state.fields[0]?.id;
    if (fieldId === undefined) {
      throw new Error('test run has no fields');
    }

    const result = await invokeTool(session, 'spray_field', {
      fieldId,
    });

    expect(result.code).toBe('UNSUPPORTED');
    expect(session.run.state.workOrders).toBe(initialWorkOrders);
  });

  test('validates waste collection result and records completed collection', async () => {
    const run = await createRun({ seed: 'dispatcher-waste-collected' });
    const session = createSession(run);

    const missing = await invokeTool(session, 'collect_waste', {});
    expect(missing.code).toBe('VALIDATION_ERROR');
    expect(session.run.state.m7?.waste).toBeUndefined();

    const invalid = await invokeTool(session, 'collect_waste', {
      collected: 'true',
    });
    expect(invalid.code).toBe('VALIDATION_ERROR');
    expect(session.run.state.m7?.waste).toBeUndefined();

    const collected = await invokeTool(session, 'collect_waste', {
      collected: true,
    });
    expect(collected.code).toBe('OK');
    expect(session.run.state.m7?.waste?.lastCollectionDay).toBe(
      session.run.state.clock.day,
    );
  });

  test('persists every phase resolved by end_phase and end_day', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'farmbench-dispatch-persist-'));
    const run = await createRun({ seed: 'dispatcher-persistence-test' });
    const store = openRunStore(join(dir, 'run.sqlite'));
    try {
      store.createRun(
        {
          runId: 'dispatcher-run',
          seed: run.seed,
          catalogHash: run.catalogHash,
          createdAt: '2026-01-01T00:00:00.000Z',
          status: 'running',
        },
        run.state,
      );
      const session = createSession(run, undefined, {
        runId: 'dispatcher-run',
        store,
      });

      expect((await invokeTool(session, 'get_observation')).code).toBe('OK');
      expect((await invokeTool(session, 'end_phase')).code).toBe('OK');
      expect((await invokeTool(session, 'end_day')).code).toBe('OK');
      expect(session.run.state.clock).toMatchObject({
        day: 2,
        phase: 'morning',
      });
      expect(store.readLatestSnapshot('dispatcher-run')).toEqual(
        session.run.state,
      );
      const logs = store.listDayLogs('dispatcher-run');
      expect(logs.map((log) => log.phase)).toEqual([
        'morning',
        'afternoon',
        'evening',
        'night',
      ]);
      expect(JSON.parse(logs[0]?.payload ?? '{}')).toMatchObject({
        phaseMetrics: {
          phase: 'morning',
          roundsUsed: 1,
          roundLimit: 5,
        },
      });
      await expect(
        invokeBatch(session, [
          { name: 'end_phase' },
          { name: 'get_observation' },
        ]),
      ).rejects.toThrow(/final call in a batch/);
    } finally {
      store.close();
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test('persists round-budget diagnostics with exhausted phase metrics', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'farmbench-budget-persist-'));
    const run = await createRun({ seed: 'dispatcher-budget-persistence' });
    const store = openRunStore(join(dir, 'run.sqlite'));
    try {
      store.createRun(
        {
          runId: 'budget-run',
          seed: run.seed,
          catalogHash: run.catalogHash,
          createdAt: '2026-01-01T00:00:00.000Z',
          status: 'running',
        },
        run.state,
      );
      const session = createSession(run, undefined, {
        runId: 'budget-run',
        store,
      });

      for (let round = 0; round < 5; round += 1) {
        expect((await invokeTool(session, 'get_observation')).code).toBe('OK');
      }

      const log = store.listDayLogs('budget-run')[0];
      if (log === undefined) throw new Error('budget phase log missing');
      expect(log.phase).toBe('morning');
      expect(JSON.parse(log.payload)).toMatchObject({
        phaseMetrics: {
          phase: 'morning',
          roundsUsed: 5,
          roundLimit: 5,
        },
        diagnostic: {
          code: 'round_budget_exhausted',
          phase: 'morning',
          roundsUsed: 5,
          roundLimit: 5,
          queuedWorkOrderIds: [],
          unfinishedWorkOrderIds: [],
        },
      });

      expect((await invokeTool(session, 'end_phase')).code).toBe('OK');
      expect(
        (
          await invokeTool(session, 'start_work_order', {
            fieldId: 'F-001',
            operation: 'till',
          })
        ).code,
      ).toBe('OK');
      await invokeTool(session, 'get_observation');
      await invokeTool(session, 'get_observation');
      expect(
        (await invokeTool(session, 'get_observation')).phaseClosed,
      ).toMatchObject({
        phase: 'evening',
      });

      const eveningLog = store
        .listDayLogs('budget-run')
        .find((entry) => entry.phase === 'evening');
      const nightLog = store
        .listDayLogs('budget-run')
        .find((entry) => entry.phase === 'night');
      if (eveningLog === undefined || nightLog === undefined) {
        throw new Error('evening budget phase logs missing');
      }
      expect(JSON.parse(eveningLog.payload)).toMatchObject({
        phaseMetrics: {
          phase: 'evening',
          roundsUsed: 4,
          roundLimit: 4,
        },
      });
      expect(JSON.parse(nightLog.payload)).toMatchObject({
        diagnostic: {
          code: 'round_budget_exhausted',
          phase: 'evening',
          roundsUsed: 4,
          roundLimit: 4,
        },
      });
    } finally {
      store.close();
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test('persists Reflection metrics when Reflection closes without a tick', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'farmbench-reflection-persist-'));
    const run = await createRun({ seed: 'dispatcher-reflection-persistence' });
    const store = openRunStore(join(dir, 'run.sqlite'));
    try {
      store.createRun(
        {
          runId: 'reflection-run',
          seed: run.seed,
          catalogHash: run.catalogHash,
          createdAt: '2026-01-01T00:00:00.000Z',
          status: 'running',
        },
        run.state,
      );
      const session = createSession(run, undefined, {
        runId: 'reflection-run',
        store,
      });
      session.systems = [];

      await invokeTool(session, 'end_phase');
      await invokeTool(session, 'end_phase');
      await invokeTool(session, 'end_phase', { reflect: true });
      expect(session.reflectionPhase).toBe(true);
      expect((await invokeTool(session, 'get_memory')).code).toBe('OK');
      expect((await invokeTool(session, 'end_day')).code).toBe('OK');

      const reflectionLog = store
        .listDayLogs('reflection-run')
        .find((log) => log.phase === 'reflection');
      if (reflectionLog === undefined) {
        throw new Error('Reflection phase log missing');
      }
      expect(reflectionLog.day).toBe(1);
      expect(JSON.parse(reflectionLog.payload)).toMatchObject({
        phaseMetrics: {
          phase: 'reflection',
          roundsUsed: 1,
          roundLimit: 3,
        },
      });
    } finally {
      store.close();
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test('does not advance in-memory state when phase persistence fails', async () => {
    const run = await createRun({ seed: 'dispatcher-persistence-failure' });
    const session = createSession(run, undefined, {
      runId: 'failed-write',
      store: {
        commitPhase() {
          throw new Error('disk write failed');
        },
      },
    });

    await expect(invokeTool(session, 'end_phase')).rejects.toThrow(
      'disk write failed',
    );
    expect(session.run).toBe(run);
  });

  test('weather forecast tool returns seeded future estimates and confidence', async () => {
    const run = await createRun({ seed: 'weather-forecast-tool-test' });
    const session = createSession(run);
    const result = await invokeTool(session, 'get_weather_forecast', {
      days: 3,
    });

    expect(result.code).toBe('OK');
    expect(result.data).toMatchObject({
      issuedDay: 1,
      requestedDays: 3,
      availableDays: 3,
    });
    const forecasts = (
      result.data as { forecasts: Array<Record<string, unknown>> }
    ).forecasts;
    expect(forecasts).toHaveLength(3);
    expect(forecasts[0]).toMatchObject({
      targetDay: 2,
      horizonDays: 1,
      confidence: {
        tMinC: {
          p10: expect.any(Number),
          p50: expect.any(Number),
          p90: expect.any(Number),
        },
        precipMm: {
          p10: expect.any(Number),
          p50: expect.any(Number),
          p90: expect.any(Number),
        },
      },
    });
    expect(
      (await invokeTool(session, 'get_weather_forecast', { days: 8 })).code,
    ).toBe('INVALID_FORECAST_WINDOW');
  });

  test('manage_storage reports dry-matter shrink without changing inventory', async () => {
    const run = await createRun({ seed: 'storage-drying-test' });
    const session = createSession(run);
    const inventoryBefore = session.run.state.inventory;
    const result = await invokeTool(session, 'manage_storage', {
      bushels: 100,
      moisturePct: 20,
      maxMoisturePct: 15,
      rateCentsPerBu: 8,
    });

    expect(result.code).toBe('UNSAFE_STORAGE');
    expect(result.data).toMatchObject({
      dryingCostCents: 800,
      moisturePointsRemoved: 5,
      targetMoisturePct: 15,
      dryingHours: 0.2,
      fuelGallons: 10,
      safe: false,
    });
    expect(result.data).toMatchObject({
      driedBushels: expect.closeTo(80 / 0.85, 10),
      shrinkBushels: expect.closeTo(100 - 80 / 0.85, 10),
    });
    expect(session.run.state.inventory).toBe(inventoryBefore);
  });

  test('manage_storage reports capacity shortfall for a load that will not fit', async () => {
    const run = await createRun({ seed: 'storage-capacity-test' });
    const session = createSession(run);
    const capacityBu = session.run.state.structures
      .filter((structure) => structure.capacityUnit === 'bu')
      .reduce((total, structure) => total + structure.capacity, 0);
    const storedGrainBu = session.run.state.inventory
      .filter(
        (lot) => lot.storageStructureId !== undefined && lot.unit === 'bu',
      )
      .reduce((total, lot) => total + lot.quantity, 0);
    const availableStorageBu = Math.max(0, capacityBu - storedGrainBu);

    const result = await invokeTool(session, 'manage_storage', {
      bushels: availableStorageBu + 250,
      moisturePct: 15,
      maxMoisturePct: 15,
    });

    expect(result.code).toBe('UNSAFE_STORAGE');
    expect(result.data).toMatchObject({
      bushelStorageCapacityBu: capacityBu,
      storedGrainBu,
      availableStorageBu,
      capacityShortfallBu: 250,
      moistureSafe: true,
      fitsStorage: false,
      safe: false,
    });
  });

  test('store_grain enforces bin capacity and shrinks only stored grain overnight', async () => {
    const run = await createRun({ seed: 'store-grain-capacity' });
    const grainLot = {
      id: 'STORE-GRAIN-LOT',
      productId: 'corn',
      quantity: 501,
      unit: 'bu',
      valueCents: 50_100,
      moisturePct: 20,
    };
    const overflowLot = {
      id: 'STORE-GRAIN-OVERFLOW',
      productId: 'corn',
      quantity: 500,
      unit: 'bu',
      valueCents: 50_000,
    };
    const dieselBefore = run.state.inventory.find(
      (lot) => lot.productId === 'diesel',
    );
    if (dieselBefore === undefined)
      throw new Error('starting diesel is missing');
    const session = createSession({
      ...run,
      state: {
        ...run.state,
        inventory: [...run.state.inventory, grainLot, overflowLot],
      },
    });

    const stored = await invokeTool(session, 'store_grain', {
      lotId: grainLot.id,
      structureId: 'grain_bin_hopper',
    });
    expect(stored.code).toBe('OK');
    expect(stored.data).toMatchObject({
      lotId: grainLot.id,
      structureId: 'grain_bin_hopper',
      occupiedBu: 501,
      remainingCapacityBu: 499,
      wetHolding: {
        status: 'tracked',
        limitHours: 24,
        basis: 'conservative_profile_minimum',
      },
    });

    const overflow = await invokeTool(session, 'store_grain', {
      lotId: overflowLot.id,
      structureId: 'grain_bin_hopper',
    });
    expect(overflow.code).toBe('UNSAFE_STORAGE');
    expect(
      session.run.state.inventory.find((lot) => lot.id === overflowLot.id)
        ?.storageStructureId,
    ).toBeUndefined();

    const estimate = await invokeTool(session, 'manage_storage', {
      bushels: 1,
      moisturePct: 15,
      maxMoisturePct: 15,
    });
    expect(estimate.data).toMatchObject({
      storedGrainBu: 501,
      availableStorageBu: 499,
    });

    expect((await invokeTool(session, 'end_day')).code).toBe('OK');
    expect(
      session.run.state.inventory.find((lot) => lot.id === grainLot.id),
    ).toMatchObject({
      quantity: 500,
      valueCents: 50_000,
      storageStructureId: 'grain_bin_hopper',
      wetHoldingHours: 24,
      wetHoldingLimitHours: 24,
    });
    expect(
      session.run.state.notices.filter(
        (notice) => notice.code === 'WET_HOLDING_LIMIT',
      ),
    ).toHaveLength(1);
    expect(
      session.run.state.inventory.find((lot) => lot.id === overflowLot.id),
    ).toMatchObject({
      quantity: overflowLot.quantity,
      valueCents: overflowLot.valueCents,
    });
    expect(
      session.run.state.inventory.find((lot) => lot.id === dieselBefore.id),
    ).toMatchObject({
      quantity: dieselBefore.quantity,
      valueCents: dieselBefore.valueCents,
    });
  });

  test('manage_storage uses provisional crop handling data when supplied', async () => {
    const run = await createRun({ seed: 'storage-window-test' });
    const session = createSession(run);
    const result = await invokeTool(session, 'manage_storage', {
      bushels: 100,
      moisturePct: 22,
      maxMoisturePct: 15,
      cropId: 'corn',
      temperatureC: 20,
    });

    expect(result.data).toMatchObject({
      cropFuelGallonsRange: { min: 14, max: 14 },
      grainHandlingProfile: {
        status: 'user_supplied_provisional',
        profile: {
          typical_harvest_moisture_pct: { min: 20, max: 28 },
          safe_storage_moisture_pct: { min: 13, max: 15 },
        },
      },
      wetHoldingWindow: {
        status: 'provisional',
        minSafeHours: 24,
        maxSafeHours: 48,
        temperatureRangeC: { min: 15, max: 20 },
      },
    });
    const inferredTarget = await invokeTool(session, 'manage_storage', {
      bushels: 100,
      moisturePct: 22,
      cropId: 'corn',
      temperatureC: 20,
    });
    expect(inferredTarget.data).toMatchObject({
      targetMoisturePct: 13,
      targetMoistureSource: 'user_supplied_provisional_profile_minimum',
      cropFuelGallonsRange: { min: 18, max: 18 },
    });
    const unsupported = await invokeTool(session, 'manage_storage', {
      bushels: 100,
      moisturePct: 22,
      maxMoisturePct: 15,
      cropId: 'soybean',
      temperatureC: 20,
    });
    expect(unsupported.data).toMatchObject({
      wetHoldingWindow: {
        status: 'unavailable',
      },
      grainHandlingProfile: {
        status: 'user_supplied_provisional',
      },
    });
  });

  test('manage_storage does not treat root crops as grain dryer loads', async () => {
    const run = await createRun({ seed: 'root-storage-profile-test' });
    const session = createSession(run);
    const stateBefore = session.run.state;
    const result = await invokeTool(session, 'manage_storage', {
      cropId: 'potato',
      bushels: 100,
      moisturePct: 78,
      temperatureC: 8,
    });

    expect(result.code).toBe('NON_GRAIN_STORAGE_PROFILE');
    expect(result.data).toMatchObject({
      grainHandlingProfile: {
        status: 'user_supplied_provisional',
        profile: {
          handling_class: 'root',
          safe_storage_temperature_c: { min: 4, max: 10 },
          safe_storage_relative_humidity_pct: { min: 90, max: 95 },
        },
      },
    });
    expect(session.run.state).toBe(stateBefore);
  });

  test('idempotent call ids return the same result', async () => {
    const run = await createRun({ seed: 'idempotent-test' });
    const session = createSession(run);
    const a = await invokeTool(session, 'get_observation', {}, 'call-1');
    const b = await invokeTool(session, 'get_observation', {}, 'call-1');
    expect(a.stateHash).toBe(b.stateHash);
    expect(session.roundsUsed).toBe(1);
  });

  test('facade phase advance runs standard systems by default', async () => {
    const run = await createRun({ seed: 'facade-tick-test' });
    const soilBefore = run.state.fields[0]?.soil;
    const next = endPhase(run);
    expect(next.state.clock.phase).toBe('afternoon');
    expect(next.state.fields[0]?.soil).not.toEqual(soilBefore);
  });

  test('end_day resolves four system ticks and returns at next morning', async () => {
    const run = await createRun({ seed: 'end-day-test' });
    const session = createSession(run);
    const ticksBefore = session.run.state.clock.ticks;
    const soilBefore = session.run.state.fields[0]?.soil;
    const result = await invokeTool(session, 'end_day');
    expect(result.code).toBe('OK');
    expect(session.run.state.clock).toMatchObject({ day: 2, phase: 'morning' });
    expect(session.run.state.clock.ticks - ticksBefore).toBe(4);
    expect(session.run.state.fields[0]?.soil).not.toEqual(soilBefore);
    expect(accountBalanceCents(session.run.state.ledger, 'storage')).toBe(0);
    assertLedgerBalanced(session.run.state.ledger);
  });

  test('bankruptcy stops ticks and blocks further actions', async () => {
    const run = await createRun({ seed: 'terminal-bankruptcy-test' });
    const overdraftCents = run.state.finance.cashCents + 200_001;
    const ledger = post(run.state.ledger, run.state.clock, 'Automatic debit', [
      {
        accountId: 'utilities',
        direction: 'debit',
        amountCents: overdraftCents,
      },
      {
        accountId: 'cash',
        direction: 'credit',
        amountCents: overdraftCents,
      },
    ]);
    const bankruptRun = {
      ...run,
      state: {
        ...run.state,
        finance: {
          ...run.state.finance,
          cashCents: -200_001,
          debtCents: run.state.finance.operatingLineCents,
          negativeCashDays: 5,
        },
        ledger,
      },
    };
    const session = createSession(bankruptRun);
    const terminalState = session.run.state;

    expect(endPhase(bankruptRun).state).toBe(terminalState);
    expect(availableTools(session)).toEqual([]);
    expect((await invokeTool(session, 'end_phase')).code).toBe('BANKRUPT');
    expect((await invokeTool(session, 'end_day')).code).toBe('BANKRUPT');
    expect((await invokeTool(session, 'borrow_operating_line')).code).toBe(
      'BANKRUPT',
    );
    expect((await invokeTool(session, 'get_observation')).code).toBe('OK');
    expect(session.run.state).toBe(terminalState);
  });

  test('registered work-order tools activate and progress an operation', async () => {
    const run = await createRun({ seed: 'tool-work-order-test' });
    const session = createSession(run);
    const proposed = await invokeTool(session, 'start_work_order', {
      fieldId: 'F-001',
      operation: 'till',
    });
    expect(proposed.code).toBe('OK');
    expect(session.run.state.workOrders[0]?.acres).toBe(40);

    const machineId = session.run.state.machinery.machines[0]?.machineId;
    if (machineId === undefined) throw new Error('missing starting machine');
    const activated = await invokeTool(session, 'activate_work_order', {
      id: 'WO-001',
      machineId,
      operatorId: 'W-owner',
    });
    expect(activated.code).toBe('OK');
    expect(session.run.state.workOrders[0]?.status).toBe('active');

    const tick = await invokeTool(session, 'end_phase');
    expect(tick.code).toBe('OK');
    expect(session.run.state.workOrders[0]?.progressPct).toBeGreaterThan(0);
    assertLedgerBalanced(session.run.state.ledger);
  });

  test('activation rejects an out-of-service machine', async () => {
    const run = await createRun({ seed: 'broken-machine-activation' });
    const session = createSession(run);
    const machine = session.run.state.machinery.machines[0];
    if (machine === undefined) throw new Error('missing starting machine');

    const proposed = await invokeTool(session, 'start_work_order', {
      fieldId: 'F-001',
      operation: 'till',
    });
    expect(proposed.code).toBe('OK');
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        machinery: {
          machines: session.run.state.machinery.machines.map((candidate) =>
            candidate.machineId === machine.machineId
              ? { ...candidate, outOfService: true }
              : candidate,
          ),
        },
      },
    };

    const activated = await invokeTool(session, 'activate_work_order', {
      id: 'WO-001',
      machineId: machine.machineId,
      operatorId: 'W-owner',
    });

    expect(activated.code).toBe('MACHINE_OUT_OF_SERVICE');
    expect(session.run.state.workOrders[0]?.status).toBe('proposed');
  });

  test('activation resumes a weather-paused work order', async () => {
    const run = await createRun({ seed: 'resume-weather-order-test' });
    const session = createSession(run);
    const machineId = session.run.state.machinery.machines[0]?.machineId;
    if (machineId === undefined) throw new Error('missing starting machine');

    const proposed = await invokeTool(session, 'start_work_order', {
      fieldId: 'F-001',
      operation: 'till',
    });
    expect(proposed.code).toBe('OK');
    const activated = await invokeTool(session, 'activate_work_order', {
      id: 'WO-001',
      machineId,
      operatorId: 'W-owner',
    });
    expect(activated.code).toBe('OK');
    const field = session.run.state.fields[0];
    if (field === undefined) throw new Error('missing starting field');
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        fields: [{ ...field, trafficable: false }],
      },
    };
    const paused = await invokeTool(session, 'end_phase');
    expect(paused.code).toBe('OK');
    expect(session.run.state.workOrders[0]?.status).toBe('paused_weather');

    const pausedField = session.run.state.fields[0];
    if (pausedField === undefined) throw new Error('missing starting field');
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        fields: [{ ...pausedField, trafficable: true }],
      },
    };
    const resumed = await invokeTool(session, 'activate_work_order', {
      id: 'WO-001',
      machineId,
      operatorId: 'W-owner',
    });
    expect(resumed.code).toBe('OK');
    expect(session.run.state.workOrders[0]?.status).toBe('active');
  });

  test('spot sales use the commercial gate and post cash-basis revenue', async () => {
    const run = await createRun({ seed: 'tool-spot-sale-test' });
    const session = createSession(run);
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        clock: { ...session.run.state.clock, phase: 'evening' },
        market: { pricesCents: { dry_bean: 725 } },
        inventory: [
          {
            id: 'L-DRY-BEAN',
            productId: 'dry_bean',
            quantity: 10,
            unit: 'bu',
            moisturePct: 16,
            valueCents: 4_600,
          },
        ],
      },
    };

    const sold = await invokeTool(session, 'sell_spot', {
      crop: 'dry_bean',
      quantity: 4,
      priceCentsPerUnit: 1_000_000,
    });

    expect(sold.code).toBe('OK');
    expect(sold.data).toEqual({
      priceCentsPerUnit: 725,
      grossQuantity: 4,
      paidQuantity: 4,
      scaleShrinkQuantity: 0,
      scaleShrinkPct: 0,
      grossRevenueCents: 2_900,
      dryingFeeCents: 0,
      dryingFeeStatus: 'not_required',
      revenueCents: 2_900,
    });
    expect(session.run.state.finance.cashCents).toBe(
      run.state.finance.cashCents + 2_900,
    );
    expect(session.run.state.inventory[0]?.quantity).toBe(6);
    expect(session.run.state.ledger.postings.at(-1)?.memo).toBe(
      'Spot sale: dry_bean',
    );
  });

  test('spot elevator sales deduct the provisional fee for wet grain', async () => {
    const run = await createRun({ seed: 'wet-elevator-sale' });
    const session = createSession(run);
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        clock: { ...session.run.state.clock, phase: 'evening' },
        market: { pricesCents: { corn: 725 } },
        inventory: [
          {
            id: 'L-WET-CORN',
            productId: 'corn',
            quantity: 10,
            unit: 'bu',
            moisturePct: 20,
            valueCents: 4_600,
          },
        ],
      },
    };
    const cashBeforeSale = session.run.state.finance.cashCents;

    const sold = await invokeTool(session, 'sell_spot', {
      crop: 'corn',
      quantity: 4,
    });

    expect(sold.code).toBe('OK');
    expect(sold.data).toEqual({
      priceCentsPerUnit: 725,
      grossQuantity: 4,
      paidQuantity: 3.73,
      scaleShrinkQuantity: 0.27,
      scaleShrinkPct: 6.75,
      grossRevenueCents: 2_704,
      dryingFeeCents: 120,
      dryingFeeStatus: 'charged',
      revenueCents: 2_584,
    });
    expect(session.run.state.finance.cashCents).toBe(cashBeforeSale + 2_584);
    expect(accountBalanceCents(session.run.state.ledger, 'storage')).toBe(120);
    expect(accountBalanceCents(session.run.state.ledger, 'crop_sales')).toBe(
      2_704,
    );
    assertLedgerBalanced(session.run.state.ledger);
  });

  test('spot elevator rejects lots above the severe moisture gate', async () => {
    const run = await createRun({ seed: 'severe-elevator-moisture' });
    const session = createSession(run);
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        clock: { ...session.run.state.clock, phase: 'evening' },
        market: { pricesCents: { corn: 725 } },
        inventory: [
          {
            id: 'L-SEVERE-CORN',
            productId: 'corn',
            quantity: 10,
            unit: 'bu',
            moisturePct: 23,
            valueCents: 4_600,
          },
        ],
      },
    };
    const cashBeforeSale = session.run.state.finance.cashCents;

    const sold = await invokeTool(session, 'sell_spot', {
      crop: 'corn',
      quantity: 4,
    });

    expect(sold.code).toBe('ELEVATOR_REJECTED');
    expect(session.run.state.finance.cashCents).toBe(cashBeforeSale);
    expect(session.run.state.inventory[0]?.quantity).toBe(10);
  });

  test('spot elevator sales do not infer a fee for unknown moisture', async () => {
    const run = await createRun({ seed: 'unknown-moisture-elevator-sale' });
    const session = createSession(run);
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        clock: { ...session.run.state.clock, phase: 'evening' },
        market: { pricesCents: { corn: 725 } },
        inventory: [
          {
            id: 'L-UNKNOWN-MOISTURE-CORN',
            productId: 'corn',
            quantity: 10,
            unit: 'bu',
            valueCents: 4_600,
          },
        ],
      },
    };

    const sold = await invokeTool(session, 'sell_spot', {
      crop: 'corn',
      quantity: 4,
    });

    expect(sold.code).toBe('OK');
    expect(sold.data).toMatchObject({
      grossRevenueCents: 2_900,
      dryingFeeCents: 0,
      dryingFeeStatus: 'unavailable',
      revenueCents: 2_900,
    });
  });

  test('forward contracts use engine quotes and reject caller-set prices', async () => {
    const run = await createRun({ seed: 'forward-contract-tool' });
    const session = createSession(run);
    const offers = await invokeTool(session, 'get_market_offers', {});
    expect(offers.code).toBe('OK');
    expect(offers.data).toMatchObject({
      forwardOffers: expect.arrayContaining([
        expect.objectContaining({
          crop: 'corn',
          buyers: ['spot_elevator', 'coop_contract'],
        }),
      ]),
    });

    const signed = await invokeTool(session, 'sign_marketing_contract', {
      type: 'forward',
      crop: 'corn',
      qty: 5,
      buyer: 'spot_elevator',
      deliveryDay: 30,
    });

    expect(signed.code).toBe('OK');
    expect(session.run.state.market?.contracts?.[0]).toMatchObject({
      cropId: 'corn',
      buyer: 'spot_elevator',
      quantity: 5,
      unit: 'bu',
      status: 'open',
    });
    const contractCount = session.run.state.market?.contracts?.length ?? 0;
    const spoofed = await invokeTool(session, 'sign_marketing_contract', {
      type: 'forward',
      crop: 'corn',
      qty: 5,
      buyer: 'spot_elevator',
      deliveryDay: 30,
      priceCents: 1,
    });

    expect(spoofed.code).toBe('VALIDATION_ERROR');
    expect(session.run.state.market?.contracts).toHaveLength(contractCount);

    const unknownBuyer = await invokeTool(session, 'sign_marketing_contract', {
      type: 'forward',
      crop: 'corn',
      qty: 5,
      buyer: 'made-up-buyer',
      deliveryDay: 30,
    });
    expect(unknownBuyer.code).toBe('VALIDATION_ERROR');
    expect(session.run.state.market?.contracts).toHaveLength(contractCount);
  });

  test('rejects unbacked ancillary income without changing cash or ledger', async () => {
    const run = await createRun({ seed: 'ancillary-income-exploit' });
    const session = createSession(run);
    const initialPostings = session.run.state.ledger.postings.length;
    const initialCash = session.run.state.finance.cashCents;

    const first = await invokeTool(session, 'record_ancillary_income', {
      amountCents: 500_000_000,
    });
    const second = await invokeTool(session, 'record_ancillary_income', {
      amountCents: 500_000_000,
    });

    expect(first.code).toBe('NO_OFFER');
    expect(second.code).toBe('NO_OFFER');
    expect(session.run.state.finance.cashCents).toBe(initialCash);
    expect(session.run.state.ledger.postings).toHaveLength(initialPostings);
  });

  test('prices machine purchases and sales from the catalog, not caller values', async () => {
    const run = await createRun({ seed: 'machine-price-exploit' });
    const session = createSession(run);
    const initialCash = session.run.state.finance.cashCents;

    const bought = await invokeTool(session, 'buy_machine', {
      equipmentId: 'utility_tractor_75',
      machineId: 'M-PRICE-TEST',
      costCents: 1,
      resaleValueCents: 900_000_000,
    });

    expect(bought.code).toBe('OK');
    expect(bought.data).toMatchObject({
      purchaseCostCents: 2_800_000,
      resaleValueCents: 1_470_000,
    });
    expect(session.run.state.finance.cashCents).toBe(initialCash - 2_800_000);
    expect(accountBalanceCents(session.run.state.ledger, 'equipment')).toBe(
      2_800_000,
    );

    const field = session.run.state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const plan = planOperation(
      { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
      { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.75 },
    );
    const reserved = reserveWorkOrder(
      createWorkOrder({
        id: 'WO-MACHINE-SALE',
        operation: 'till',
        fieldId: field.id,
        acres: field.acres,
        plan,
        createdTick: session.run.state.clock.ticks,
      }),
      'M-PRICE-TEST',
      'W-001',
    );
    session.run = {
      ...session.run,
      state: { ...session.run.state, workOrders: [reserved] },
    };

    const blockedSale = await invokeTool(session, 'sell_machine', {
      machineId: 'M-PRICE-TEST',
    });
    expect(blockedSale.code).toBe('MACHINE_IN_USE');

    session.run = {
      ...session.run,
      state: { ...session.run.state, workOrders: [] },
    };
    const sold = await invokeTool(session, 'sell_machine', {
      machineId: 'M-PRICE-TEST',
      proceedsCents: 900_000_000,
    });
    expect(sold.code).toBe('OK');
    expect(sold.data).toEqual({
      machineId: 'M-PRICE-TEST',
      proceedsCents: 1_102_500,
    });
    expect(accountBalanceCents(session.run.state.ledger, 'equipment')).toBe(0);
    expect(session.run.state.finance.cashCents).toBe(
      initialCash - 2_800_000 + 1_102_500,
    );
    assertLedgerBalanced(session.run.state.ledger);
  });

  test('schedules machine maintenance for Night and exposes service status', async () => {
    const run = await createRun({ seed: 'machine-maintenance-tool' });
    const session = createSession(run);
    const machine = session.run.state.machinery.machines[0];
    if (machine === undefined) throw new Error('missing starting machine');

    session.run = endPhase(session.run);
    session.run = endPhase(session.run);
    expect(session.run.state.clock.phase).toBe('evening');

    const scheduled = await invokeTool(session, 'schedule_maintenance', {
      machineId: machine.machineId,
    });
    expect(scheduled.code).toBe('OK');
    expect(scheduled.data).toMatchObject({
      machineId: machine.machineId,
      costCents: expect.any(Number),
      scheduledFor: 'night',
    });
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        machinery: {
          machines: session.run.state.machinery.machines.map((candidate) =>
            candidate.machineId === machine.machineId
              ? { ...candidate, outOfService: true }
              : candidate,
          ),
        },
      },
    };

    const status = await invokeTool(session, 'get_machinery_status');
    expect(status.data).toMatchObject({
      machines: expect.arrayContaining([
        expect.objectContaining({
          machineId: machine.machineId,
          outOfService: true,
          maintenanceScheduled: true,
        }),
      ]),
    });

    const ended = await invokeTool(session, 'end_phase');
    expect(ended.code).toBe('OK');
    expect(session.run.state.clock.phase).toBe('morning');
    expect(session.reflectionPhase).toBe(true);
    expect(
      session.run.state.machinery.machines.find(
        (candidate) => candidate.machineId === machine.machineId,
      ),
    ).toMatchObject({
      condition: 100,
      maintenanceScheduled: false,
      outOfService: false,
    });
  });

  test('equipment financing creates a capped, dated term loan', async () => {
    const run = await createRun({ seed: 'equipment-loan-tool' });
    const session = createSession(run);
    const overLimit = await invokeTool(session, 'buy_machine', {
      equipmentId: 'combine_class9',
      machineId: 'M-OVER-LIMIT',
      financed: true,
    });
    expect(overLimit.code).toBe('LOAN_LIMIT_EXCEEDED');
    expect(session.run.state.finance.termLoans).toEqual([]);

    const bought = await invokeTool(session, 'buy_machine', {
      equipmentId: 'planter_8row',
      machineId: 'M-FINANCED',
      financed: true,
    });

    expect(bought.code).toBe('OK');
    expect(session.run.state.finance.cashCents).toBe(
      run.state.finance.cashCents,
    );
    expect(session.run.state.finance.termLoans).toEqual([
      {
        id: 'equipment-loan-M-FINANCED',
        balanceCents: 1_800_000,
        annualInterestBps: 800,
        dueYearIndex: 1,
        dueDay: 1,
      },
    ]);
    expect(accountBalanceCents(session.run.state.ledger, 'term_loan')).toBe(
      1_800_000,
    );
  });

  test('repair cost is derived from machine condition and free leasing is rejected', async () => {
    const run = await createRun({ seed: 'machine-repair-exploit' });
    const session = createSession(run);
    const machine = session.run.state.machinery.machines[0];
    if (machine === undefined) throw new Error('missing starting machine');
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        machinery: {
          machines: session.run.state.machinery.machines.map((candidate) =>
            candidate.machineId === machine.machineId
              ? { ...candidate, outOfService: true }
              : candidate,
          ),
        },
      },
    };

    const repaired = await invokeTool(session, 'repair_machine', {
      machineId: machine.machineId,
      conditionGain: 100,
      costCents: -1_000_000,
    });
    expect(repaired.code).toBe('OK');
    expect(session.run.state.machinery.machines[0]?.condition).toBe(100);
    expect(session.run.state.machinery.machines[0]?.outOfService).toBe(false);
    expect(session.run.state.machinery.machines[0]?.resaleValueCents).toBe(
      Math.round(machine.resaleValueCents * (100 / machine.condition)),
    );
    expect(accountBalanceCents(session.run.state.ledger, 'repairs')).toBe(
      Math.round((machine.resaleValueCents * (100 - machine.condition)) / 100),
    );

    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        machinery: {
          machines: session.run.state.machinery.machines.map((candidate) =>
            candidate.machineId === machine.machineId
              ? { ...candidate, outOfService: true }
              : candidate,
          ),
        },
      },
    };
    const fullConditionRepair = await invokeTool(session, 'repair_machine', {
      machineId: machine.machineId,
    });
    expect(fullConditionRepair.code).toBe('OK');
    expect(session.run.state.machinery.machines[0]?.outOfService).toBe(false);

    const machineCount = session.run.state.machinery.machines.length;
    const leased = await invokeTool(session, 'lease_machine', {
      machineId: 'M-FREE',
      resaleValueCents: 900_000_000,
    });
    expect(leased.code).toBe('UNSUPPORTED');
    expect(session.run.state.machinery.machines).toHaveLength(machineCount);
  });

  test('input orders are prepaid and delivered next morning across year rollover', async () => {
    const run = await createRun({ seed: 'tool-input-order-test' });
    const session = createSession(run);
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        clock: { ...session.run.state.clock, day: 365, phase: 'evening' },
        livestock: [],
      },
    };

    const ordered = await invokeTool(session, 'order_input', {
      product: 'layer-ration',
      quantity: 500,
    });
    expect(ordered.code).toBe('OK');
    expect(ordered.data).toMatchObject({
      costCents: 17_100,
      dueYearIndex: 1,
      dueDay: 1,
      productId: 'layer-ration',
    });
    expect(
      session.run.state.inventory.some((lot) => lot.id.startsWith('L-PO-')),
    ).toBe(false);
    const cashAfterOrder = accountBalanceCents(
      session.run.state.ledger,
      'cash',
    );
    expect(cashAfterOrder).toBe(run.state.finance.cashCents - 17_100);

    const delivered = await invokeTool(session, 'end_day');
    expect(delivered.code).toBe('OK');
    expect(session.run.state.clock).toMatchObject({
      yearIndex: 1,
      day: 1,
      phase: 'morning',
    });
    expect(session.run.state.inventory.at(-1)).toMatchObject({
      productId: 'layer-ration',
      quantity: 500,
      unit: 'kg',
      valueCents: 17_100,
    });
    expect(session.run.state.scheduled).toHaveLength(0);
    expect(
      accountBalanceCents(session.run.state.ledger, 'prepaid_expenses'),
    ).toBe(0);
    const receipt = session.run.state.ledger.postings.find((posting) =>
      posting.memo.startsWith('Receive input order'),
    );
    expect(receipt?.entries).toEqual([
      { accountId: 'inventory', direction: 'debit', amountCents: 17_100 },
      {
        accountId: 'prepaid_expenses',
        direction: 'credit',
        amountCents: 17_100,
      },
    ]);
    assertLedgerBalanced(session.run.state.ledger);
  });

  test('input orders reject unsupported delivery and unaffordable quantities', async () => {
    const run = await createRun({ seed: 'tool-input-order-validation-test' });
    const session = createSession(run);

    const unsupported = await invokeTool(session, 'order_input', {
      product: 'layer-ration',
      quantity: 500,
      supplier: 'feed_mill',
    });
    expect(unsupported.code).toBe('VALIDATION_ERROR');

    const unaffordable = await invokeTool(session, 'order_input', {
      product: 'layer-ration',
      quantity: 1_000_000,
    });
    expect(unaffordable.code).toBe('INSUFFICIENT_FUNDS');
    expect(session.run.state.finance.cashCents).toBe(
      run.state.finance.cashCents,
    );
    expect(session.run.state.scheduled).toHaveLength(0);
    assertLedgerBalanced(session.run.state.ledger);
  });

  test('livestock products are collected and sold at catalog prices only', async () => {
    const run = await createRun({ seed: 'tool-livestock-product-test' });
    const session = createSession(run);
    const herd = session.run.state.livestock[0];
    if (herd === undefined) throw new Error('missing starting herd');
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        livestock: [{ ...herd, productUnits: 51.75 }],
      },
    };

    const collected = await invokeTool(session, 'manage_livestock', {
      action: 'collect',
      herdId: herd.id,
      product: 'eggs',
    });
    expect(collected.code).toBe('OK');
    expect(session.run.state.inventory.at(-1)).toMatchObject({
      productId: 'eggs',
      quantity: 51,
      unit: 'egg',
      valueCents: 1_360,
    });
    expect(session.run.state.livestock[0]?.productUnits).toBeCloseTo(0.75);

    const rejectedPrice = await invokeTool(session, 'sell_product', {
      product: 'eggs',
      qty: 51,
      priceCents: 1,
    });
    expect(rejectedPrice.code).toBe('INVALID_SALE');

    const cashBeforeSale = session.run.state.finance.cashCents;
    const sold = await invokeTool(session, 'sell_product', {
      product: 'eggs',
      qty: 51,
    });
    expect(sold.code).toBe('OK');
    expect(sold.data).toMatchObject({
      priceCentsPerUnit: 320,
      priceUnit: 'dozen',
      revenueCents: 1_360,
    });
    expect(session.run.state.finance.cashCents).toBe(cashBeforeSale + 1_360);
    expect(session.run.state.inventory.at(-1)?.quantity).toBe(0);
    expect(
      accountBalanceCents(session.run.state.ledger, 'livestock_sales'),
    ).toBe(1_360);
    assertLedgerBalanced(session.run.state.ledger);
  });

  test('planting completion establishes a catalog-backed crop stand', async () => {
    const run = await createRun({ seed: 'crop-plant-tool-test' });
    const session = createSession(run);
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        clock: {
          ...session.run.state.clock,
          day: 60,
        },
      },
    };
    const machineId = session.run.state.machinery.machines[0]?.machineId;
    if (machineId === undefined) throw new Error('missing starting machine');
    const proposed = await invokeTool(session, 'plant_field', {
      field_id: 'F-001',
      crop: 'corn',
      seed_units: 1_340_000,
      machine_id: machineId,
      operator: 'W-owner',
    });
    expect(proposed.code).toBe('OK');
    const seedCostCents = accountBalanceCents(session.run.state.ledger, 'seed');
    expect(seedCostCents).toBeGreaterThan(0);
    expect(session.run.state.finance.cashCents).toBe(
      run.state.finance.cashCents - seedCostCents,
    );
    expect(session.run.state.workOrders[0]?.effectData).toMatchObject({
      kind: 'plant_crop',
      cropId: 'corn',
      seedUnits: 1_340_000,
      populationFactor: 1,
    });
    expect(session.run.state.workOrders[0]?.status).toBe('active');

    for (let tick = 0; tick < 4; tick += 1) {
      if (session.run.state.workOrders[0]?.status === 'complete') break;
      await invokeTool(session, 'end_phase');
    }
    expect(session.run.state.workOrders[0]?.status).toBe('complete');
    expect(session.run.state.fields[0]?.cropStand).toMatchObject({
      cropId: 'corn',
      plantingYear: 0,
      populationFactor: 1,
    });
    expect(typeof session.run.state.fields[0]?.cropStand?.stage).toBe('string');
    const observed = await invokeTool(session, 'get_fields');
    const observedField = (observed.data as Array<Record<string, unknown>>)[0];
    expect(observedField?.cropStand).not.toHaveProperty('cumulativeQuality');
  });

  test('plants alfalfa with a perennial valuation and per-cut yield', async () => {
    const run = await createRun({ seed: 'alfalfa-plant-tool-test' });
    const session = createSession(run);
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        clock: { ...session.run.state.clock, day: 60 },
      },
    };
    const machineId = session.run.state.machinery.machines[0]?.machineId;
    if (machineId === undefined) throw new Error('missing starting machine');

    const proposed = await invokeTool(session, 'plant_field', {
      field_id: 'F-001',
      crop: 'alfalfa',
      seed_units: 700,
      machine_id: machineId,
      operator: 'W-owner',
    });
    expect(proposed.code).toBe('OK');
    for (let tick = 0; tick < 4; tick += 1) {
      if (session.run.state.workOrders[0]?.status === 'complete') break;
      await invokeTool(session, 'end_phase');
    }

    expect(session.run.state.fields[0]?.cropStand).toMatchObject({
      cropId: 'alfalfa',
      yieldPotentialPerAcre: 1.5,
      valuation: {
        kind: 'perennial',
        expectedCutsPerYear: 4,
        standLifeYears: 4,
      },
    });
    expect(accountBalanceCents(session.run.state.ledger, 'seed')).toBe(480_000);
  });

  test('mature harvest completion creates deterministic inventory with its crop report', async () => {
    const run = await createRun({ seed: 'crop-harvest-tool-test' });
    const session = createSession(run);
    const field = session.run.state.fields[0];
    if (field === undefined) throw new Error('missing starting field');
    const soilUptakeKgHa = {
      nitrogenKgHa: 180,
      phosphorusKgHa: 40,
      potassiumKgHa: 60,
    };
    const soilAfterUptake = applyNutrientFlux(
      applyNutrients(field.soil, {
        nitrogenKgHa: 500,
        phosphorusKgHa: 500,
        potassiumKgHa: 500,
      }),
      { applied: {}, cropUptake: soilUptakeKgHa, losses: {} },
    );
    const cropStand = {
      ...createCropStand({
        cropId: 'corn',
        baseTempC: 10,
        gddTarget: 1000,
        plantingDay: 60,
        plantingYear: 0,
        populationFactor: 1,
        seedQuality: 1,
        soilClassMultiplier: 1,
        plantingFitness: 1,
        yieldPotentialPerAcre: 200,
        yieldUnit: 'bu',
        valuation: {
          kind: 'annual',
          referencePriceCentsPerUnit: 460,
          harvestCostCentsPerUnit: 92,
          expectedCutsPerYear: 1,
          standLifeYears: 1,
          establishmentCostCentsPerAcre: 0,
        },
      }),
      stage: 'mature' as const,
      gddAccrued: 1000,
      cumulativeQuality: 0.8,
      dailyQuality: 0.8,
      biologicalYieldPerAcre: 160,
      soilNutrientUptakeKgHa: soilUptakeKgHa,
    };
    const machineId = session.run.state.machinery.machines[0]?.machineId;
    if (machineId === undefined) throw new Error('missing starting machine');
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        clock: {
          ...session.run.state.clock,
          day: 60,
        },
        fields: [{ ...field, soil: soilAfterUptake, cropStand }],
      },
    };

    const proposed = await invokeTool(session, 'harvest_field', {
      field_id: 'F-001',
      machine_id: machineId,
      operator: 'W-owner',
    });
    expect(proposed.code).toBe('OK');
    expect(session.run.state.workOrders[0]?.status).toBe('active');

    for (let tick = 0; tick < 4; tick += 1) {
      if (session.run.state.workOrders[0]?.status === 'complete') break;
      await invokeTool(session, 'end_phase');
    }
    expect(session.run.state.workOrders[0]?.status).toBe('complete');
    expect(session.run.state.fields[0]?.cropStand).toBeUndefined();
    expect(session.run.state.inventory.at(-1)).toMatchObject({
      id: 'L-WO-001',
      productId: 'corn',
      quantity: 6_400,
      unit: 'bu',
      moisturePct: 24,
      valueCents: 2_944_000,
      harvestReport: {
        yieldPotentialPerAcre: 200,
        biologicalYieldPerAcre: 160,
        harvestedYieldPerAcre: 160,
        cumulativeDailyQuality: 0.8,
      },
    });
  });

  test('activation queues work when configured machine capacity is full', async () => {
    const run = await createRun({ seed: 'tool-capacity-test' });
    const session = createSession(run);
    const firstWorker = {
      id: 'W-002',
      role: 'tractor_operator',
      skill: 1,
      hourlyWageCents: 2_500,
      shiftHours: 8,
      fatigue: 0,
      payAccruedCents: 0,
      employed: true,
    };
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        labour: { workers: [firstWorker], wagesPayableCents: 0 },
      },
    };

    const first = await invokeTool(session, 'start_work_order', {
      fieldId: 'F-001',
      operation: 'till',
    });
    const second = await invokeTool(session, 'start_work_order', {
      fieldId: 'F-001',
      operation: 'till',
    });
    expect(first.code).toBe('OK');
    expect(second.code).toBe('OK');

    const machines = session.run.state.machinery.machines;
    const firstMachine = machines[0];
    const secondMachine = machines[1];
    if (firstMachine === undefined || secondMachine === undefined) {
      throw new Error('missing starting machines');
    }
    const firstActivation = await invokeTool(session, 'activate_work_order', {
      id: 'WO-001',
      machineId: firstMachine.machineId,
      operatorId: 'W-owner',
    });
    const secondActivation = await invokeTool(session, 'activate_work_order', {
      id: 'WO-002',
      machineId: secondMachine.machineId,
      operatorId: 'W-002',
    });

    expect(firstActivation.code).toBe('OK');
    expect(secondActivation.code).toBe('OK');
    expect(session.run.state.workOrders[0]?.status).toBe('active');
    expect(session.run.state.workOrders[1]).toMatchObject({
      status: 'queued',
      machineId: null,
      operatorId: null,
      pausedReason: 'phase_capacity',
    });
  });
});
