/** Tool dispatcher. */
import { describe, expect, test } from 'bun:test';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expectTypeOf } from 'expect-type';
import {
  clockAtTick,
  MAX_REFLECTION_ROUNDS,
  PHASE_WINDOWS,
} from '../../../src/farmbench/engine/clock.ts';
import {
  createRun,
  endPhase,
  stateHash,
} from '../../../src/farmbench/engine/facade.ts';
import {
  accountBalanceCents,
  assertLedgerBalanced,
} from '../../../src/farmbench/engine/ledger.ts';
import { openRunStore } from '../../../src/farmbench/persistence/run-store.ts';
import {
  createSession,
  invokeBatch,
  invokeTool,
  invokeToolCore,
} from '../../../src/farmbench/runner/dispatcher.ts';

// @lat: [[unit-runner#Runner unit tests#tool dispatcher]]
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

  test('publishes the pre-call state witness on a fresh unchanged call', async () => {
    const run = await createRun({ seed: 'dispatcher-witness' });
    const session = createSession(run);
    const before = stateHash(session.run.state);

    const read = await invokeTool(session, 'get_observation');
    expect(read.code).toBe('OK');
    expect(read.stateHash).toBe(before);
    expect(read.stateHashBefore).toBe(before);
    expect(read.navCentsBefore).toBe(read.navCents);

    const refusal = await invokeTool(session, 'plant_field', {});
    expect(refusal.code).toBe('VALIDATION_ERROR');
    expect(refusal.stateHash).toBe(before);
    expect(refusal.stateHashBefore).toBe(before);
    expect(refusal.navCentsBefore).toBe(refusal.navCents);
  });

  test('does not record waste collection when none occurred', async () => {
    const run = await createRun({ seed: 'dispatcher-waste-not-collected' });
    const session = createSession(run);

    const result = await invokeTool(session, 'collect_waste', {
      collected: false,
    });

    expect(result.code).toBe('NOT_COLLECTED');
    expect(session.run.state.extendedSystems?.waste).toBeUndefined();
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
    expect(session.run.state.extendedSystems?.waste).toEqual({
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
    expect(
      invalidSession.run.state.extendedSystems?.waste?.spills,
    ).toBeUndefined();

    const recorded = await invokeTool(session, 'record_spill', {
      material: 'pesticide_rinsate',
      quantity: 1.5,
      unit: 'L',
      fieldId,
    });
    expect(recorded.code).toBe('OK');
    const spill = session.run.state.extendedSystems?.waste?.spills?.[0];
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
    const containedAt =
      session.run.state.extendedSystems?.waste?.spills?.[0]?.containedAt;
    expect(containedAt).toEqual(session.run.state.clock);

    const duplicate = await invokeTool(session, 'contain_spill', {
      spillId: spill.id,
    });
    expect(duplicate.code).toBe('ALREADY_CONTAINED');

    const collection = await invokeTool(session, 'collect_waste', {
      collected: true,
    });
    expect(collection.code).toBe('OK');
    expect(
      session.run.state.extendedSystems?.waste?.spills?.[0]?.containedAt,
    ).toEqual(containedAt);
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

    expect(result.code).toBe('VALIDATION_ERROR');
    expect(session.run.state.workOrders).toBe(initialWorkOrders);
  });

  test('validates waste collection result and records completed collection', async () => {
    const run = await createRun({ seed: 'dispatcher-waste-collected' });
    const session = createSession(run);

    const missing = await invokeTool(session, 'collect_waste', {});
    expect(missing.code).toBe('VALIDATION_ERROR');
    expect(session.run.state.extendedSystems?.waste).toBeUndefined();

    const invalid = await invokeTool(session, 'collect_waste', {
      collected: 'true',
    });
    expect(invalid.code).toBe('VALIDATION_ERROR');
    expect(session.run.state.extendedSystems?.waste).toBeUndefined();

    const collected = await invokeTool(session, 'collect_waste', {
      collected: true,
    });
    expect(collected.code).toBe('OK');
    expect(session.run.state.extendedSystems?.waste?.lastCollectionDay).toBe(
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
      expect((await invokeTool(session, 'advance_one_day')).code).toBe('OK');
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
          roundLimit: PHASE_WINDOWS.morning.maxRounds,
        },
      });
      const misplaced = await invokeBatch(session, [
        { name: 'end_phase' },
        { name: 'get_observation' },
      ]);
      expect(misplaced).toHaveLength(2);
      expect(
        misplaced.every(
          (result) => result.code === 'PHASE_ADVANCEMENT_NOT_FINAL',
        ),
      ).toBe(true);
    } finally {
      store.close();
      rmSync(dir, { recursive: true, force: true });
    }
  });

  test('large batches execute every call in one round', async () => {
    const run = await createRun({ seed: 'dispatcher-oversized-batch' });
    const session = createSession(run);
    const calls = Array.from({ length: 13 }, () => ({
      name: 'get_observation',
    }));
    const results = await invokeBatch(session, calls);
    expect(results).toHaveLength(13);
    expect(results.every((result) => result.ok)).toBe(true);
    expect(session.roundsUsed).toBe(1);
    expect(session.run.state.clock.day).toBe(run.state.clock.day);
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

      for (let round = 0; round < PHASE_WINDOWS.morning.maxRounds; round += 1) {
        expect((await invokeTool(session, 'get_observation')).code).toBe('OK');
      }

      const log = store.listDayLogs('budget-run')[0];
      if (log === undefined) throw new Error('budget phase log missing');
      expect(log.phase).toBe('morning');
      expect(JSON.parse(log.payload)).toMatchObject({
        phaseMetrics: {
          phase: 'morning',
          roundsUsed: PHASE_WINDOWS.morning.maxRounds,
          roundLimit: PHASE_WINDOWS.morning.maxRounds,
        },
        diagnostic: {
          code: 'round_budget_exhausted',
          phase: 'morning',
          roundsUsed: PHASE_WINDOWS.morning.maxRounds,
          roundLimit: PHASE_WINDOWS.morning.maxRounds,
          queuedWorkOrderIds: [],
          unfinishedWorkOrderIds: [],
        },
      });

      expect((await invokeTool(session, 'end_phase')).code).toBe('OK');
      // This seed draws a restricting smoke index on day 1; clear the cached
      // work window so the round-budget assertions do not depend on weather.
      const windowDay = session.run.state.extendedSystems?.workWindow?.today;
      if (windowDay === undefined) throw new Error('missing work window');
      session.run = {
        ...session.run,
        state: {
          ...session.run.state,
          extendedSystems: {
            ...session.run.state.extendedSystems,
            workWindow: {
              today: {
                ...windowDay,
                smokeIndex: 0,
                lightningWindow: false,
                restartDelayHours: 0,
              },
            },
          },
        },
      };
      expect(
        (
          await invokeTool(session, 'start_work_order', {
            fieldId: 'F-001',
            operation: 'till',
          })
        ).code,
      ).toBe('OK');
      let lastEvening: Awaited<ReturnType<typeof invokeTool>> | undefined;
      for (let round = 1; round < PHASE_WINDOWS.evening.maxRounds; round += 1) {
        lastEvening = await invokeTool(session, 'get_observation');
      }
      expect(lastEvening?.phaseClosed).toMatchObject({ phase: 'evening' });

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
          roundsUsed: PHASE_WINDOWS.evening.maxRounds,
          roundLimit: PHASE_WINDOWS.evening.maxRounds,
        },
      });
      expect(JSON.parse(nightLog.payload)).toMatchObject({
        diagnostic: {
          code: 'round_budget_exhausted',
          phase: 'evening',
          roundsUsed: PHASE_WINDOWS.evening.maxRounds,
          roundLimit: PHASE_WINDOWS.evening.maxRounds,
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
      session.expectedSystems = [];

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
        kind: 'phase_resolution',
        triggerTool: 'end_day',
        phaseMetrics: {
          phase: 'reflection',
          roundsUsed: 0,
          roundLimit: MAX_REFLECTION_ROUNDS,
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
        checkpointRun() {
          return { dayLogId: 0, snapshotId: 0, transcriptId: 0 };
        },
        truncateRunAfter() {},
        beginPhaseJournal() {},
        discardPhaseJournal() {},
      },
    });

    const sessionRun = session.run;
    await expect(invokeTool(session, 'end_phase')).rejects.toThrow(
      'disk write failed',
    );
    expect(session.run).toBe(sessionRun);
    expect(session.run.state.clock).toEqual(sessionRun.state.clock);
  }, 30_000);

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
      dryingCostCents: 4_000,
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

    expect((await invokeTool(session, 'advance_one_day')).code).toBe('OK');
    expect(
      session.run.state.inventory.find((lot) => lot.id === grainLot.id),
    ).toMatchObject({
      // One Night of wet-bin holding settles 24 h at the published hourly
      // spoilage rate, so 501 bu shrink to 486 bu instead of a flat one hour.
      quantity: 486,
      valueCents: 48_600,
      storageStructureId: 'grain_bin_hopper',
      wetHoldingHours: 24,
      wetHoldingLimitHours: 24,
      storageQuality: {
        storageLossPct: expect.closeTo(15 / 501, 5),
      },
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
    const firstObservation = await invokeTool(
      session,
      'get_observation',
      {},
      'call-1',
    );
    const secondObservation = await invokeTool(
      session,
      'get_observation',
      {},
      'call-1',
    );
    expect(firstObservation.stateHash).toBe(secondObservation.stateHash);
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
    const result = await invokeTool(session, 'advance_one_day');
    expect(result.code).toBe('OK');
    expect(session.run.state.clock).toMatchObject({ day: 2, phase: 'morning' });
    expect(session.run.state.clock.ticks - ticksBefore).toBe(4);
    expect(session.run.state.fields[0]?.soil).not.toEqual(soilBefore);
    expect(accountBalanceCents(session.run.state.ledger, 'storage')).toBe(0);
    assertLedgerBalanced(session.run.state.ledger);
  });
  test('reuses committed watermarks instead of querying per batch', async () => {
    const run = await createRun({ seed: 'dispatcher-watermarks' });
    let checkpoints = 0;
    const session = createSession(run, undefined, {
      runId: 'watermark-run',
      store: {
        commitPhase() {
          return { dayLogId: 1, snapshotId: 1, transcriptId: 1 };
        },
        checkpointRun() {
          checkpoints += 1;
          return { dayLogId: 0, snapshotId: 0, transcriptId: 0 };
        },
        truncateRunAfter() {},
        beginPhaseJournal() {},
        discardPhaseJournal() {},
      },
    });
    expect(checkpoints).toBe(1);
    await invokeTool(session, 'end_phase');
    const results = await invokeBatch(session, [{ name: 'get_observation' }]);
    expect(results[0]?.code).toBe('OK');
    expect(checkpoints).toBe(1);
  });
});

describe('invoke tool core guard order', () => {
  // @lat: [[unit-runner#Runner unit tests#invoke core guard precedence]]
  test('round budget, serialization and payload guards outrank unknown tool', async () => {
    const run = await createRun({ seed: 'dispatcher-guard-precedence' });
    const budgeted = createSession(run);
    budgeted.roundsUsed = PHASE_WINDOWS.morning.maxRounds;
    expect(
      invokeToolCore(
        budgeted,
        'no_such_tool',
        { blob: 'x'.repeat(70 * 1024) },
        undefined,
        true,
      ).code,
    ).toBe('ROUND_BUDGET_EXHAUSTED');

    const session = createSession(run);
    expect(
      invokeToolCore(session, 'no_such_tool', { bad: 1n }, undefined, true)
        .code,
    ).toBe('VALIDATION_ERROR');
    expect(
      invokeToolCore(
        session,
        'no_such_tool',
        { blob: 'x'.repeat(70 * 1024) },
        undefined,
        true,
      ).code,
    ).toBe('PAYLOAD_TOO_LARGE');
    expect(
      invokeToolCore(session, 'no_such_tool', {}, undefined, true).code,
    ).toBe('UNKNOWN_TOOL');
  });

  // @lat: [[unit-runner#Runner unit tests#invoke core guard precedence]]
  test('a rejected budget-exhausted dispatcher call leaves the clock unchanged', async () => {
    const run = await createRun({ seed: 'dispatcher-budget-parity' });
    const session = createSession(run);
    session.roundsUsed = PHASE_WINDOWS.morning.maxRounds;
    const before = stateHash(session.run.state);
    const ticksBefore = session.run.state.clock.ticks;
    const result = await invokeTool(session, 'get_observation');
    expect(result.code).toBe('ROUND_BUDGET_EXHAUSTED');
    expect(result.phaseClosed).toBeUndefined();
    expect(stateHash(session.run.state)).toBe(before);
    expect(session.run.state.clock.ticks).toBe(ticksBefore);
    expect(session.run.state.clock.phase).toBe('morning');
    expect(session.roundsUsed).toBe(PHASE_WINDOWS.morning.maxRounds);
  });

  // @lat: [[unit-runner#Runner unit tests#invoke core unknown-tool lock]]
  test('the third identical unknown call is locked for the phase', async () => {
    const run = await createRun({ seed: 'dispatcher-guard-lock' });
    const session = createSession(run);
    expect(
      invokeToolCore(session, 'ghost_tool', {}, undefined, true).code,
    ).toBe('UNKNOWN_TOOL');
    expect(
      invokeToolCore(session, 'ghost_tool', {}, undefined, true).code,
    ).toBe('UNKNOWN_TOOL');
    const third = invokeToolCore(session, 'ghost_tool', {}, undefined, true);
    expect(third.code).toBe('LIMIT_REACHED');
    expect(
      [...session.lockedCalls].some((key) => key.startsWith('ghost_tool:')),
    ).toBe(true);
  });

  // @lat: [[unit-runner#Runner unit tests#invoke core labor and dry-run gates]]
  test('external-labor gate precedes dry_run validation', async () => {
    const run = await createRun({ seed: 'dispatcher-guard-labor' });
    const gated = createSession({
      ...run,
      state: {
        ...run.state,
        runConfig: { ...run.state.runConfig, allowExternalLabor: false },
      },
    });
    expect(
      invokeToolCore(gated, 'hire_worker', { dry_run: true }, undefined, true)
        .code,
    ).toBe('EXTERNAL_LABOR_DISABLED');

    const session = createSession(run);
    const preview = invokeToolCore(
      session,
      'get_observation',
      { dry_run: true },
      undefined,
      true,
    );
    expect(preview.code).toBe('VALIDATION_ERROR');
    expect(JSON.stringify(preview.data)).toContain('/dry_run');
  });

  // @lat: [[unit-runner#Runner unit tests#invoke core idempotency non-recharge]]
  test('a cached guard rejection does not recharge the round budget', async () => {
    const run = await createRun({ seed: 'dispatcher-guard-cache' });
    const session = createSession(run);
    const first = await invokeTool(session, 'ghost_tool', {}, 'guard-call');
    const second = await invokeTool(session, 'ghost_tool', {}, 'guard-call');
    expect(first.code).toBe('UNKNOWN_TOOL');
    expect(second.code).toBe(first.code);
    expect(session.roundsUsed).toBe(1);
  });

  test('read-only calls run the hub and expose the failing domain', async () => {
    const run = await createRun({ seed: 'dispatcher-readonly-hub' });
    const session = createSession(run);
    const corrupted = {
      ...run.state,
      finance: {
        ...run.state.finance,
        cashCents: run.state.finance.cashCents + 1,
      },
    };
    session.run = { ...session.run, state: corrupted };
    const before = session.run.state;

    const result = await invokeTool(session, 'get_observation');

    expect(result.ok).toBe(false);
    expect(result.code).toBe('INVARIANT_VIOLATION');
    const data = result.data as Record<string, unknown>;
    expect(data['reason']).toBe('INVARIANT_VIOLATION');
    expect(data['domain']).toBeTypeOf('string');
    expect(String(data['message'])).toContain('ledger cash');
    expect(session.run.state).toBe(before);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(accountBalanceCents).not.toBeAny();
expectTypeOf(assertLedgerBalanced).not.toBeAny();
expectTypeOf(clockAtTick).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(createSession).not.toBeAny();
expectTypeOf(endPhase).not.toBeAny();
expectTypeOf(invokeBatch).not.toBeAny();
expectTypeOf(invokeTool).not.toBeAny();
expectTypeOf(openRunStore).not.toBeAny();
