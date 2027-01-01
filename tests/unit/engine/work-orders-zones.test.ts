/** Work-order zones & coverage (Agent C). */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import {
  planMultiZoneOperation,
  planOperation,
  planZoneOperation,
} from '../../../src/farmbench/engine/physics.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { createSchedulerSystem } from '../../../src/farmbench/engine/scheduler/index.ts';
import {
  activateWorkOrder,
  advanceWorkOrder,
  assertCoverageInvariants,
  commitZone,
  coverageColumnSlices,
  coverageGridForOrder,
  createWorkOrder,
  defaultCoverageCellM,
  derivedProgressPct,
  doneAcresOf,
  encodeMaskRuns,
  isZoneComplete,
  newlyCompletedZones,
  pauseWorkOrder,
  permilleBandsForProgress,
  rasterizeOrderCoverage,
  reserveWorkOrder,
  resumeWorkOrder,
  WORK_ORDER_MASK_CELL_CAP,
  WORK_ORDER_MASK_FALLBACK_NOTE,
  WORK_ORDER_MASK_RUN_CAP,
  workOrderCoverageNote,
  workOrderCoverageView,
} from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import {
  applyZoneCompletion,
  zoneFactor,
} from '../../../src/farmbench/engine/scheduler/zone-commit.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { runTick } from '../../../src/farmbench/engine/tick.ts';
import { soilMemoryYieldFactor } from '../../../src/farmbench/engine/yield.ts';
import { planForZoneRequest } from '../../../src/farmbench/tools/registry-work-order-zones.ts';
import { createOperationWorkOrder } from '../../../src/farmbench/tools/registry-work-orders.ts';

const field = { acres: 40, widthM: 200, lengthM: 809 };
const implement = { implementWidthM: 6, speedKmh: 6, baseEfficiency: 0.8 };
const legacyPlan = planOperation(field, implement);

/** Zoned order. */
function zonedOrder(id: string, zoneAcres: readonly number[]) {
  const multi = planMultiZoneOperation(field, zoneAcres, implement);
  const plan = {
    ...legacyPlan,
    distanceKm: multi.distanceKm,
    timeHours: multi.timeHours,
  };
  const zones = zoneAcres.map((acres, index) => ({
    id: `Z-${index + 1}`,
    acres,
  }));
  const totalAcres = zoneAcres.reduce((sum, acres) => sum + acres, 0);
  return activateWorkOrder(
    reserveWorkOrder(
      createWorkOrder({
        id,
        operation: 'till',
        fieldId: 'F-001',
        acres: totalAcres,
        plan,
        createdTick: 0,
        zones,
        cellM: 10,
      }),
      'M-001',
      'W-001',
    ),
    0,
  );
}

// @lat: [[unit-engine#Engine unit tests#work-order zones & coverage (Agent C)]]
describe('work-order zones & coverage (Agent C)', () => {
  test('create stores zones, coverage, and zeroed zoneProgress', () => {
    const order = zonedOrder('WO-Z-001', [20, 20]);
    expect(order.zones?.map((zone) => zone.id)).toEqual(['Z-1', 'Z-2']);
    // Multi-zone orders carry zones[]; zoneId is the single-zone fast path.
    expect(order.zoneId).toBeUndefined();
    expect(workOrderCoverageView(order).zoneId).toBe('Z-1');
    expect(order.coverage?.doneAcres).toBe(0);
    expect(order.coverage?.doneRuns).toEqual([]);
    expect(order.zoneProgress).toEqual({ 'Z-1': 0, 'Z-2': 0 });
    expect(order.progressPct).toBe(0);
  });

  test('planZoneOperation: whole-field single zone matches legacy plan', () => {
    const zonePlan = planZoneOperation(field, field.acres, implement);
    expect(zonePlan).toEqual(legacyPlan);
    const multi = planMultiZoneOperation(field, [20, 20], implement);
    expect(multi.zonePlans).toHaveLength(2);
    expect(multi.distanceKm).toBeCloseTo(
      (multi.zonePlans[0]?.distanceKm ?? 0) +
        (multi.zonePlans[1]?.distanceKm ?? 0),
      9,
    );
    expect(multi.areaRateAcH).toBeCloseTo(legacyPlan.areaRateAcH, 9);
  });

  test('progress is derived: progressPct = doneAcres/orderAcres*100', () => {
    let order = zonedOrder('WO-Z-002', [20, 20]);
    const halfHours = 20 / order.areaRateAcH;
    order = advanceWorkOrder(order, halfHours, 1);
    expect(doneAcresOf(order)).toBeCloseTo(20, 9);
    expect(derivedProgressPct(order)).toBeCloseTo(50, 9);
    expect(order.progressPct).toBeCloseTo(50, 9);
    expect(order.remainingDistanceKm).toBeCloseTo(
      order.totalDistanceKm * 0.5,
      9,
    );
    expect(order.zoneProgress).toEqual({ 'Z-1': 100, 'Z-2': 0 });
    expect(() => assertCoverageInvariants(order)).not.toThrow();
  });

  test('multi-zone order completes zone-by-zone in plan order', () => {
    const order = zonedOrder('WO-Z-003', [20, 20]);
    const active = { ...order };
    const quarterHours = 10 / order.areaRateAcH;
    const part = advanceWorkOrder(active, quarterHours, 1);
    expect(part.zoneProgress).toEqual({ 'Z-1': 50, 'Z-2': 0 });
    expect(newlyCompletedZones(active, part)).toEqual([]);
    const halfHours = 10 / order.areaRateAcH;
    const half = advanceWorkOrder(part, halfHours, 2);
    expect(half.zoneProgress?.['Z-1']).toBeCloseTo(100, 9);
    expect(half.zoneProgress?.['Z-2']).toBeCloseTo(0, 9);
    expect(newlyCompletedZones(part, half)).toEqual(['Z-1']);
    expect(isZoneComplete(half, 'Z-1')).toBe(true);
    expect(isZoneComplete(half, 'Z-2')).toBe(false);
  });

  test('a zoned order with headland completes once every zone is worked', () => {
    const rate = legacyPlan.areaRateAcH;
    const headland = activateWorkOrder(
      reserveWorkOrder(
        createWorkOrder({
          id: 'WO-Z-HEADLAND',
          operation: 'till',
          fieldId: 'F-001',
          acres: 40,
          plan: legacyPlan,
          createdTick: 0,
          zones: [
            { id: 'Z-1', acres: 18 },
            { id: 'Z-2', acres: 18 },
          ],
          cellM: 10,
        }),
        'M-001',
        'W-001',
      ),
      0,
    );
    const part = advanceWorkOrder(headland, 18 / rate, 1);
    expect(part.status).toBe('active');
    expect(doneAcresOf(part)).toBeCloseTo(18, 9);
    const done = advanceWorkOrder(part, 18 / rate, 2);
    expect(done.status).toBe('complete');
    expect(done.progressPct).toBe(100);
    expect(doneAcresOf(done)).toBeCloseTo(40, 9);
    expect(done.zoneProgress).toEqual({ 'Z-1': 100, 'Z-2': 100 });
    expect(() => assertCoverageInvariants(done)).not.toThrow();
  });

  test('50%-kill resume finishes without redoing done cells', () => {
    const rate = legacyPlan.areaRateAcH;
    let order = zonedOrder('WO-Z-004', [20, 20]);
    order = advanceWorkOrder(order, 20 / rate, 1);
    const killedRuns = order.coverage?.doneRuns;
    const killedAcres = doneAcresOf(order);
    expect(killedAcres).toBeCloseTo(20, 9);
    // Kill at 50%: pause (weather) then resume on the same order object.
    const paused = pauseWorkOrder(order, 'weather', 'rain', 3, 0);
    expect(doneAcresOf(paused)).toBeCloseTo(killedAcres, 9);
    expect(paused.coverage?.doneRuns).toEqual(killedRuns);
    const resumed = resumeWorkOrder(paused, 'W-002', 4);
    expect(doneAcresOf(resumed)).toBeCloseTo(killedAcres, 9);
    const done = advanceWorkOrder(resumed, 1_000, 5);
    expect(done.status).toBe('complete');
    expect(done.progressPct).toBe(100);
    expect(doneAcresOf(done)).toBeCloseTo(done.acres, 9);
    expect(() => assertCoverageInvariants(done)).not.toThrow();
  });

  test('rain pause keeps done zones; zone commit is idempotent', () => {
    const rate = legacyPlan.areaRateAcH;
    let order = zonedOrder('WO-Z-005', [20, 20]);
    order = advanceWorkOrder(order, 20 / rate, 1);
    const committed = commitZone(order, 'Z-1');
    expect(committed.committedZones).toEqual(['Z-1']);
    // Re-commit returns the identical reference: replay can never double-apply.
    expect(commitZone(committed, 'Z-1')).toBe(committed);
    const paused = pauseWorkOrder(committed, 'weather', 'rain', 3, 0);
    expect(paused.zoneProgress).toEqual(committed.zoneProgress);
    expect(paused.coverage).toEqual(committed.coverage);
    expect(paused.committedZones).toEqual(['Z-1']);
    const resumed = resumeWorkOrder(paused, 'W-002', 4);
    expect(resumed.zoneProgress?.['Z-1']).toBe(100);
    expect(resumed.committedZones).toEqual(['Z-1']);
    const done = advanceWorkOrder(resumed, 1_000, 5);
    expect(newlyCompletedZones(resumed, done)).toEqual(['Z-2']);
    expect(commitZone(done, 'Z-2').committedZones).toEqual(['Z-1', 'Z-2']);
  });

  test('paused_zone_blocked keeps the machine and all done coverage', () => {
    const rate = legacyPlan.areaRateAcH;
    let order = zonedOrder('WO-Z-006', [20, 20]);
    order = advanceWorkOrder(order, 10 / rate, 1);
    const blocked = pauseWorkOrder(order, 'zone_blocked', 'wet spot', 3, 0);
    expect(blocked.status).toBe('paused_zone_blocked');
    expect(blocked.machineId).toBe('M-001');
    expect(blocked.operatorId).toBeNull();
    expect(doneAcresOf(blocked)).toBeCloseTo(10, 9);
    const resumed = resumeWorkOrder(blocked, 'W-002', 4);
    expect(resumed.status).toBe('active');
    expect(doneAcresOf(resumed)).toBeCloseTo(10, 9);
  });

  test('1-zone order advances identically to legacy', () => {
    const legacy = activateWorkOrder(
      reserveWorkOrder(
        createWorkOrder({
          id: 'WO-LEG',
          operation: 'till',
          fieldId: 'F-001',
          acres: 40,
          plan: legacyPlan,
          createdTick: 0,
        }),
        'M-001',
        'W-001',
      ),
      0,
    );
    const single = activateWorkOrder(
      reserveWorkOrder(
        createWorkOrder({
          id: 'WO-ONE',
          operation: 'till',
          fieldId: 'F-001',
          acres: 40,
          plan: legacyPlan,
          createdTick: 0,
          zones: [{ id: 'Z-ONLY', acres: 40 }],
          cellM: 10,
        }),
        'M-001',
        'W-001',
      ),
      0,
    );
    let left = legacy;
    let right = single;
    for (const [hours, tick] of [
      [1.5, 1],
      [2.25, 2],
      [10_000, 3],
    ] as const) {
      left = advanceWorkOrder(left, hours, tick);
      right = advanceWorkOrder(right, hours, tick);
      expect(right.progressPct).toBeCloseTo(left.progressPct, 9);
      expect(right.remainingDistanceKm).toBeCloseTo(
        left.remainingDistanceKm,
        9,
      );
      expect(right.status).toBe(left.status);
    }
    // Stripping C-added keys leaves the legacy-identical core.
    const {
      zones,
      coverage,
      zoneProgress,
      zoneId,
      zoneAcres,
      committedZones,
      ...rest
    } = right;
    void zones;
    void coverage;
    void zoneProgress;
    void zoneId;
    void zoneAcres;
    void committedZones;
    const { lastProgressHours: _l, id: _lid, ...leftRest } = left;
    void _l;
    void _lid;
    const { lastProgressHours: _r, id: _rid, ...rightRest } = rest;
    void _r;
    void _rid;
    expect(rightRest).toEqual(leftRest);
  });

  test('zoneFactor composes to the legacy whole-field multiplier', () => {
    expect(zoneFactor(0.5, 0.5) * zoneFactor(0.5, 0.5)).toBeCloseTo(0.5, 12);
    expect(zoneFactor(0.9, 0.25) ** 4).toBeCloseTo(0.9, 12);
  });

  test('per-zone till commits compose to the legacy 0.5 residue factor', () => {
    const catalog = { crops: { crops: [] } };
    void catalog;
    const base = buildStartingStateForZones();
    const target = base.fields[0];
    if (target === undefined) throw new Error('missing field');
    const seeded = {
      ...base,
      fields: base.fields.map((entry) =>
        entry.id === target.id ? { ...entry, residueKgHa: 1000 } : entry,
      ),
    };
    let order = zonedOrder('WO-Z-007', [20, 20]);
    const rate = legacyPlan.areaRateAcH;
    order = advanceWorkOrder(order, 20 / rate, 1);
    const first = applyZoneCompletion(seeded, order, 'Z-1', seeded.clock);
    expect(first.committed).toBe(true);
    expect(first.event?.code).toBe('ZONE_COMPLETE');
    const afterFirst = first.state.fields.find(
      (entry) => entry.id === target.id,
    );
    // Re-applying the same zone is a no-op (no event, identical state).
    const replay = applyZoneCompletion(
      first.state,
      commitZone({ ...order, committedZones: ['Z-1'] }, 'Z-1'),
      'Z-1',
      seeded.clock,
    );
    expect(replay.committed).toBe(false);
    expect(replay.event).toBeNull();
    expect(replay.state).toBe(first.state);
    const finished = advanceWorkOrder(order, 20 / rate, 2);
    const withFirst = commitZone(finished, 'Z-1');
    const second = applyZoneCompletion(
      first.state,
      withFirst,
      'Z-2',
      seeded.clock,
    );
    const afterBoth = second.state.fields.find(
      (entry) => entry.id === target.id,
    );
    expect(afterBoth?.residueKgHa).toBeCloseTo(
      (afterFirst?.residueKgHa ?? 0) * zoneFactor(0.5, 0.5),
      9,
    );
    // Two half-zone commits equal one legacy full-field till.
    expect(afterBoth?.residueKgHa).toBeCloseTo(1000 * 0.5, 9);
  });

  test('D/E-gated ops record coverage truth without field effects', () => {
    const base = buildStartingStateForZones();
    const plant = activateWorkOrder(
      reserveWorkOrder(
        createWorkOrder({
          id: 'WO-PLANT-Z',
          operation: 'plant',
          fieldId: 'F-001',
          acres: 40,
          plan: legacyPlan,
          createdTick: 0,
          zones: [
            { id: 'Z-1', acres: 20 },
            { id: 'Z-2', acres: 20 },
          ],
        }),
        'M-001',
        'W-001',
      ),
      0,
    );
    const half = advanceWorkOrder(plant, 20 / plant.areaRateAcH, 1);
    const before = JSON.stringify(base.fields);
    const result = applyZoneCompletion(base, half, 'Z-1', base.clock);
    expect(result.committed).toBe(true);
    expect(result.event?.code).toBe('ZONE_COMPLETE');
    expect(JSON.stringify(result.state.fields)).toBe(before);
    const view = workOrderCoverageView(half);
    expect(view.zoneProgress).toEqual({ 'Z-1': 100, 'Z-2': 0 });
    expect(view.doneAcres).toBeCloseTo(20, 9);
  });

  test('coverage runs stay sorted and non-overlapping', () => {
    const order = zonedOrder('WO-Z-008', [20, 20]);
    const tampered = {
      ...order,
      coverage: {
        cellM: 10,
        doneAcres: 10,
        doneRuns: [
          { r0: 1, r1: 2, c0: 0, c1: 50 },
          { r0: 0, r1: 1, c0: 0, c1: 50 },
        ],
      },
      progressPct: 25,
    };
    expect(() => assertCoverageInvariants(tampered)).toThrow(/sorted/);
  });

  test('coverage cellM and maskDetail must be published values', () => {
    const order = zonedOrder('WO-Z-009', [20, 20]);
    expect(() =>
      assertCoverageInvariants({
        ...order,
        coverage: { cellM: 2, doneRuns: [], doneAcres: 0 },
      }),
    ).toThrow(/coverage cellM/);
    expect(() =>
      assertCoverageInvariants({
        ...order,
        coverage: {
          cellM: 10,
          doneRuns: [],
          doneAcres: 0,
          maskDetail: 'bogus' as never,
        },
      }),
    ).toThrow(/coverage maskDetail/);
  });
});

describe('work-order coverage note', () => {
  test('a drawable mask publishes full detail', () => {
    const order = zonedOrder('WO-NOTE-FULL', [20, 20]);
    const advanced = advanceWorkOrder(order, 5 / order.areaRateAcH, 1);
    expect(advanced.coverage?.maskDetail).toBe('full');
    expect(workOrderCoverageNote(advanced)).toEqual({ mapState: 'full' });
  });

  test('run-cap, legacy and absent coverage map to honest bounded notes', () => {
    const order = zonedOrder('WO-NOTE-RUN', [20, 20]);
    const advanced = advanceWorkOrder(order, 5 / order.areaRateAcH, 1);
    const coverage = advanced.coverage as NonNullable<typeof advanced.coverage>;
    expect(
      workOrderCoverageNote({
        ...advanced,
        coverage: { ...coverage, maskDetail: 'run-cap' },
      }),
    ).toEqual({
      mapState: 'simplified',
      reason: 'run-cap',
      capValue: WORK_ORDER_MASK_RUN_CAP,
    });
    expect(
      workOrderCoverageNote({
        ...advanced,
        coverage: { cellM: 10, doneRuns: [], doneAcres: 0 },
      }),
    ).toBeUndefined();
    const legacy = createWorkOrder({
      id: 'WO-NOTE-LEGACY',
      operation: 'till',
      fieldId: 'F-001',
      acres: 40,
      plan: legacyPlan,
      createdTick: 0,
    });
    expect(workOrderCoverageNote(legacy)).toBeUndefined();
  });
});

const catalog = await loadCatalogBundle();

/** Build starting state for zones. */
function buildStartingStateForZones() {
  return buildStartingState(catalog);
}

// @lat: [[unit-engine#Engine unit tests#zone tools & scheduler integration (Agent C)]]
describe('zone tools & scheduler integration (Agent C)', () => {
  test('createOperationWorkOrder accepts zones[] and validates sums', () => {
    const state = buildStartingState(catalog);
    const target = state.fields[0];
    if (target === undefined) throw new Error('missing field');
    const half = target.acres / 2;
    const ok = createOperationWorkOrder(state, 'till', {
      fieldId: target.id,
      zones: [
        { id: 'Z-A', acres: half },
        { id: 'Z-B', acres: target.acres - half },
      ],
    });
    expect(ok.code).toBe('OK');
    const created = ok.state.workOrders.at(-1);
    expect(created?.zones).toHaveLength(2);
    expect(created?.zoneProgress).toEqual({ 'Z-A': 0, 'Z-B': 0 });
    expect(created?.coverage?.doneAcres).toBe(0);
    const over = createOperationWorkOrder(state, 'till', {
      fieldId: target.id,
      zones: [
        { id: 'Z-A', acres: target.acres },
        { id: 'Z-B', acres: target.acres },
      ],
    });
    expect(over.code).toBe('CAPACITY_EXCEEDED');
    const unknown = createOperationWorkOrder(state, 'till', {
      fieldId: target.id,
      zoneId: 'NOPE',
    });
    expect(unknown.code).toBe('UNKNOWN_ZONE');
  });

  test('zoned till completes zone-by-zone with ZONE_COMPLETE notices', () => {
    const state = buildStartingState(catalog);
    const target = state.fields[0];
    const machine = state.machinery.machines.find(
      (candidate) => candidate.condition > 0 && candidate.outOfService !== true,
    );
    if (target === undefined || machine === undefined) {
      throw new Error('missing field or machine');
    }
    const half = target.acres / 2;
    const created = createOperationWorkOrder(state, 'till', {
      fieldId: target.id,
      zones: [
        { id: 'Z-A', acres: half },
        { id: 'Z-B', acres: target.acres - half },
      ],
      implementWidthM: 12,
      speedKmh: 8,
    });
    expect(created.code).toBe('OK');
    const proposed = created.state.workOrders.at(-1);
    if (proposed === undefined) throw new Error('missing order');
    const active = activateWorkOrder(
      reserveWorkOrder(proposed, machine.machineId, 'W-owner'),
      0,
    );
    const seeded: FarmState = { ...created.state, workOrders: [active] };
    const scheduler = createSchedulerSystem({
      resources: { crew: 2, machines: 1, trucks: 0 },
    });
    let current = seeded;
    let zoneCompletes = 0;
    let orderCompletes = 0;
    for (let tickIndex = 0; tickIndex < 40; tickIndex += 1) {
      current = runTick(current, [scheduler], undefined, undefined, {
        allowPartialSystems: true,
      });
      const order = current.workOrders[0];
      if (order === undefined) throw new Error('missing order');
      zoneCompletes = current.notices.filter(
        (notice) => notice.code === 'ZONE_COMPLETE',
      ).length;
      orderCompletes = current.notices.filter(
        (notice) => notice.code === 'WORK_ORDER_COMPLETE',
      ).length;
      if (order.status === 'complete') break;
    }
    const order = current.workOrders[0];
    expect(order?.status).toBe('complete');
    expect(order?.committedZones).toEqual(['Z-A', 'Z-B']);
    expect(zoneCompletes).toBe(2);
    expect(orderCompletes).toBe(1);
    expect(order?.progressPct).toBe(100);
  });
});

// @lat: [[unit-engine#Engine unit tests#work-order cell masks (Phase 2 §C)]]
describe('work-order cell masks (Phase 2 §C)', () => {
  test('50%-kill resume exact: done cells equal rasterized coverage, no redo', () => {
    const rate = legacyPlan.areaRateAcH;
    let killed = zonedOrder('WO-C-050', [20, 20]);
    killed = advanceWorkOrder(killed, 20 / rate, 1);
    expect(doneAcresOf(killed)).toBeCloseTo(20, 9);
    // Independent rasterization of the same total progress matches exactly.
    const grid = coverageGridForOrder(killed);
    expect(grid).not.toBeNull();
    if (grid === null) throw new Error('expected mask grid');
    const { mask } = rasterizeOrderCoverage(
      grid,
      killed.zones ?? [],
      killed.zoneProgress ?? {},
      killed.acres,
    );
    const expected = encodeMaskRuns(grid, mask);
    expect(killed.coverage?.doneRuns).toEqual(expected);
    const killedRuns = killed.coverage?.doneRuns;
    const killedAcres = doneAcresOf(killed);
    // Kill at 50% via rain pause; resume must keep cells and finish exactly
    // like an uninterrupted run to the same total.
    const paused = pauseWorkOrder(killed, 'weather', 'rain', 3, 0);
    expect(paused.coverage?.doneRuns).toEqual(killedRuns);
    expect(doneAcresOf(paused)).toBeCloseTo(killedAcres, 12);
    const resumed = resumeWorkOrder(paused, 'W-002', 4);
    const finished = advanceWorkOrder(resumed, 1_000, 5);
    expect(finished.status).toBe('complete');
    expect(doneAcresOf(finished)).toBeCloseTo(finished.acres, 9);
    let direct = zonedOrder('WO-C-051', [20, 20]);
    direct = advanceWorkOrder(direct, 20 / rate, 1);
    direct = advanceWorkOrder(direct, 1_000, 5);
    expect(finished.coverage?.doneRuns).toEqual(direct.coverage?.doneRuns);
    expect(finished.zoneProgress).toEqual(direct.zoneProgress);
    expect(() => assertCoverageInvariants(finished)).not.toThrow();
  });

  test('rain pause keeps mask cells; commit bits stay idempotent', () => {
    const rate = legacyPlan.areaRateAcH;
    let order = zonedOrder('WO-C-RAIN', [20, 20]);
    order = advanceWorkOrder(order, 10 / rate, 1);
    const before = order.coverage?.doneRuns;
    expect(before?.length).toBeGreaterThan(0);
    const committed = commitZone(
      advanceWorkOrder(zonedOrder('WO-C-RAIN2', [20, 20]), 20 / rate, 1),
      'Z-1',
    );
    expect(commitZone(committed, 'Z-1')).toBe(committed);
    const paused = pauseWorkOrder(order, 'weather', 'rain', 3, 0);
    expect(paused.coverage?.doneRuns).toEqual(before);
    expect(doneAcresOf(paused)).toBeCloseTo(doneAcresOf(order), 12);
    expect(paused.committedZones ?? []).toEqual([]);
    const resumed = resumeWorkOrder(paused, 'W-002', 4);
    expect(resumed.coverage?.doneRuns).toEqual(before);
    const grid = coverageGridForOrder(resumed);
    expect(grid).not.toBeNull();
    if (grid === null) throw new Error('expected mask grid');
    const { mask } = rasterizeOrderCoverage(
      grid,
      resumed.zones ?? [],
      resumed.zoneProgress ?? {},
      resumed.acres,
    );
    expect(resumed.coverage?.doneRuns).toEqual(encodeMaskRuns(grid, mask));
  });

  test('1-zone mask ≡ legacy scalar within one cell', () => {
    const single = activateWorkOrder(
      reserveWorkOrder(
        createWorkOrder({
          id: 'WO-C-ONE',
          operation: 'till',
          fieldId: 'F-001',
          acres: 40,
          plan: legacyPlan,
          createdTick: 0,
          zones: [{ id: 'Z-ONLY', acres: 40 }],
          cellM: 10,
        }),
        'M-001',
        'W-001',
      ),
      0,
    );
    const legacy = activateWorkOrder(
      reserveWorkOrder(
        createWorkOrder({
          id: 'WO-C-LEG',
          operation: 'till',
          fieldId: 'F-001',
          acres: 40,
          plan: legacyPlan,
          createdTick: 0,
        }),
        'M-001',
        'W-001',
      ),
      0,
    );
    let masked = single;
    let plain = legacy;
    for (const [hours, tick] of [
      [1.5, 1],
      [2.25, 2],
    ] as const) {
      masked = advanceWorkOrder(masked, hours, tick);
      plain = advanceWorkOrder(plain, hours, tick);
      expect(masked.progressPct).toBeCloseTo(plain.progressPct, 9);
      expect(masked.remainingDistanceKm).toBeCloseTo(
        plain.remainingDistanceKm,
        9,
      );
      expect(masked.status).toBe(plain.status);
    }
    const grid = coverageGridForOrder(masked);
    expect(grid).not.toBeNull();
    if (grid === null) throw new Error('expected mask grid');
    const { mask } = rasterizeOrderCoverage(
      grid,
      masked.zones ?? [],
      masked.zoneProgress ?? {},
      masked.acres,
    );
    let worked = 0;
    for (let cellIndex = 0; cellIndex < mask.length; cellIndex += 1) {
      if (mask[cellIndex] === 1) worked += 1;
    }
    const implied = (worked / mask.length) * masked.acres;
    const cellAcres = masked.acres / mask.length;
    // Raster quantization: one full grid row of cells (progressM snaps to the
    // cell edge). Acres math stays authoritative; the mask tracks within that.
    const rowAcres = grid.cols * cellAcres;
    expect(Math.abs(implied - doneAcresOf(masked))).toBeLessThanOrEqual(
      rowAcres + 1e-9,
    );
    expect(() => assertCoverageInvariants(masked)).not.toThrow();
  });

  test('multi-zone mask completes zone-by-zone with merged cell runs', () => {
    const rate = legacyPlan.areaRateAcH;
    const order = zonedOrder('WO-C-MULTI', [10, 10, 20]);
    const part = advanceWorkOrder(order, 5 / rate, 1);
    expect(part.zoneProgress?.['Z-1']).toBeCloseTo(50, 9);
    expect(newlyCompletedZones(order, part)).toEqual([]);
    const half = advanceWorkOrder(part, 5 / rate, 2);
    expect(half.zoneProgress?.['Z-1']).toBeCloseTo(100, 9);
    expect(newlyCompletedZones(part, half)).toEqual(['Z-1']);
    const grid = coverageGridForOrder(half);
    expect(grid).not.toBeNull();
    if (grid === null) throw new Error('expected mask grid');
    const slices = coverageColumnSlices(grid, half.zones ?? [], half.acres);
    expect(slices).toHaveLength(3);
    // Runs are row-merged, sorted lexicographically, non-overlapping.
    const runs = half.coverage?.doneRuns ?? [];
    expect(runs.length).toBeGreaterThan(0);
    for (let runIndex = 1; runIndex < runs.length; runIndex += 1) {
      const prev = runs[runIndex - 1];
      const cur = runs[runIndex];
      if (prev === undefined || cur === undefined) throw new Error('run');
      const ordered =
        cur.r0 > prev.r0 || (cur.r0 === prev.r0 && cur.c0 > prev.c0);
      expect(ordered).toBe(true);
      if (cur.r0 === prev.r0) expect(cur.c0).toBeGreaterThanOrEqual(prev.c1);
    }
    expect(() => assertCoverageInvariants(half)).not.toThrow();
    const done = advanceWorkOrder(half, 1_000, 3);
    expect(done.status).toBe('complete');
    expect(newlyCompletedZones(half, done)).toEqual(['Z-2', 'Z-3']);
  });

  test('default coverage resolution follows the field grid and coarsens only under the cell cap', () => {
    // The 40-acre opening field at 1 m is ~161k cells, so the default
    // coarsens to 5 m; a smaller zone order keeps the field's 1 m truth.
    expect(defaultCoverageCellM(40, 1)).toBe(5);
    expect(defaultCoverageCellM(20, 1)).toBe(1);
    expect(defaultCoverageCellM(40, 5)).toBe(5);
    expect(defaultCoverageCellM(40, 10)).toBe(10);
    // An explicit 1 m request above the cap still falls back at advance time.
    const gridAtOne = coverageGridForOrder({
      fieldId: 'F-001',
      acres: 40,
      coverage: { cellM: 1, doneRuns: [], doneAcres: 0 },
    });
    expect(gridAtOne).toBeNull();
    // A 20-acre order at the default 1 m fits under the cap.
    const small = coverageGridForOrder({
      fieldId: 'F-001',
      acres: 20,
      coverage: {
        cellM: defaultCoverageCellM(20, 1),
        doneRuns: [],
        doneAcres: 0,
      },
    });
    expect(small).not.toBeNull();
    expect(small?.cellM).toBe(1);
  });

  test('planForZoneRequest defaults coverage to the field grid truth', () => {
    const whole = planForZoneRequest(
      field,
      {
        acres: 40,
        zones: [
          { id: 'Z-1', acres: 20 },
          { id: 'Z-2', acres: 20 },
        ],
      },
      implement,
      {},
      1,
    );
    // The 40-acre order at the field's 1 m truth exceeds the cell cap, so the
    // default coarsens to 5 m instead of silently falling back to the old 10 m.
    expect(whole.cellM).toBe(5);
    const half = planForZoneRequest(
      field,
      {
        acres: 20,
        zoneId: 'Z-1',
        zoneAcres: 20,
        zones: [{ id: 'Z-1', acres: 20 }],
      },
      implement,
      {},
      1,
    );
    expect(half.cellM).toBe(1);
    // An omitted fieldCellM still starts from the 1 m default and coarsens
    // under the same cap logic.
    const legacy = planForZoneRequest(field, { acres: 40 }, implement, {});
    expect(legacy.cellM).toBe(5);
    const explicit = planForZoneRequest(
      field,
      {
        acres: 40,
        zones: [
          { id: 'Z-1', acres: 20 },
          { id: 'Z-2', acres: 20 },
        ],
      },
      implement,
      { cellM: 1 },
      1,
    );
    expect(explicit.cellM).toBe(1);
  });

  test('above the cell cap falls back to permille bands with a note', () => {
    const notes: string[] = [];
    const hugePlan = planOperation(
      { acres: 40, widthM: 200, lengthM: 809 },
      implement,
    );
    const huge = activateWorkOrder(
      reserveWorkOrder(
        createWorkOrder({
          id: 'WO-C-HUGE',
          operation: 'till',
          fieldId: 'F-001',
          acres: 40,
          plan: hugePlan,
          createdTick: 0,
          zones: [
            { id: 'Z-1', acres: 20 },
            { id: 'Z-2', acres: 20 },
          ],
          cellM: 1,
        }),
        'M-001',
        'W-001',
      ),
      0,
    );
    // 40 acres at 1 m is ~161k cells, above the 100k cap.
    expect(coverageGridForOrder(huge)).toBeNull();
    const advanced = advanceWorkOrder(
      huge,
      20 / huge.areaRateAcH,
      1,
      (note) => {
        notes.push(note);
      },
    );
    expect(
      notes.some((note) => note.includes(WORK_ORDER_MASK_FALLBACK_NOTE)),
    ).toBe(true);
    expect(
      notes.some(
        (note) =>
          note.includes('cell-cap 100000 exceeded') &&
          note.includes('162409 cells'),
      ),
    ).toBe(true);
    expect(advanced.coverage?.doneRuns).toEqual(
      permilleBandsForProgress(
        advanced.zones ?? [],
        advanced.zoneProgress ?? {},
      ),
    );
    expect(advanced.coverage?.maskDetail).toBe('cell-cap');
    expect(workOrderCoverageNote(advanced)).toEqual({
      mapState: 'simplified',
      reason: 'cell-cap',
      capValue: WORK_ORDER_MASK_CELL_CAP,
    });
    expect(doneAcresOf(advanced)).toBeCloseTo(20, 9);
    expect(advanced.zoneProgress).toEqual({ 'Z-1': 100, 'Z-2': 0 });
    expect(() => assertCoverageInvariants(advanced)).not.toThrow();
    expect(WORK_ORDER_MASK_CELL_CAP).toBeGreaterThan(0);
  });
});

describe('zone commit observation readout', () => {
  test('field observation exposes residue, P stratification and soil-memory multiplier', () => {
    const base = buildStartingState(catalog);
    const seeded: FarmState = {
      ...base,
      fields: base.fields.map((entry) =>
        entry.id === 'F-001'
          ? {
              ...entry,
              residueKgHa: 1000,
              phosphorusStratification: 0.2,
            }
          : entry,
      ),
    };
    const order = {
      ...zonedOrder('WO-OBS-1', [20, 20]),
      zoneProgress: { 'Z-1': 100, 'Z-2': 0 },
    };
    const first = applyZoneCompletion(seeded, order, 'Z-1', seeded.clock);
    const state: FarmState = { ...first.state, workOrders: [first.order] };
    const observation = buildObservation(state, { catalog, seed: '1' });
    const observedField = observation.fields.find(
      (entry) => entry.id === 'F-001',
    );
    const persisted = first.state.fields.find((entry) => entry.id === 'F-001');
    expect(observedField?.residueKgHa).toBeCloseTo(1000 * Math.sqrt(0.5), 2);
    expect(observedField?.phosphorusStratification).toBeCloseTo(
      0.2 * Math.sqrt(0.7),
      6,
    );
    expect(typeof observedField?.soilMemoryMultiplier).toBe('number');
    const expected = soilMemoryYieldFactor({
      ...(persisted?.weedSeedbank === undefined
        ? {}
        : { weedSeedbank: persisted.weedSeedbank }),
      ...(persisted?.herbicideCarryover === undefined
        ? {}
        : { herbicideCarryover: persisted.herbicideCarryover }),
      phosphorusStratification: persisted?.phosphorusStratification ?? 0.2,
      ...(persisted?.erosionLossKgHa === undefined
        ? {}
        : { erosionLossKgHa: persisted.erosionLossKgHa }),
    });
    expect(observedField?.soilMemoryMultiplier).toBeCloseTo(
      Math.round(expected * 10000) / 10000,
      4,
    );
  });

  test('observation work orders expose committedZones after a zone commit', () => {
    const base = buildStartingState(catalog);
    const order = {
      ...zonedOrder('WO-OBS-2', [20, 20]),
      zoneProgress: { 'Z-1': 100, 'Z-2': 100 },
      committedZones: ['Z-1', 'Z-2'],
    };
    const observation = buildObservation(
      { ...base, workOrders: [order] },
      { catalog, seed: '1' },
    );
    const observed = observation.workOrders.find(
      (entry) => entry.id === 'WO-OBS-2',
    );
    expect(observed?.committedZones).toEqual(['Z-1', 'Z-2']);
  });

  test('applyZoneCompletion returns the committed order without a second stamp', () => {
    const base = buildStartingState(catalog);
    const order = {
      ...zonedOrder('WO-OBS-3', [20, 20]),
      zoneProgress: { 'Z-1': 100, 'Z-2': 0 },
    };
    const first = applyZoneCompletion(base, order, 'Z-1', base.clock);
    expect(first.committed).toBe(true);
    expect(first.order.committedZones).toEqual(['Z-1']);
    expect(commitZone(first.order, 'Z-1')).toBe(first.order);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(WORK_ORDER_MASK_CELL_CAP).not.toBeAny();
expectTypeOf(WORK_ORDER_MASK_FALLBACK_NOTE).not.toBeAny();
expectTypeOf(activateWorkOrder).not.toBeAny();
expectTypeOf(advanceWorkOrder).not.toBeAny();
expectTypeOf(applyZoneCompletion).not.toBeAny();
expectTypeOf(assertCoverageInvariants).not.toBeAny();
expectTypeOf(buildStartingState).not.toBeAny();
expectTypeOf(commitZone).not.toBeAny();
expectTypeOf(coverageColumnSlices).not.toBeAny();
expectTypeOf(coverageGridForOrder).not.toBeAny();
expectTypeOf(createOperationWorkOrder).not.toBeAny();
expectTypeOf(createSchedulerSystem).not.toBeAny();
expectTypeOf(createWorkOrder).not.toBeAny();
expectTypeOf(derivedProgressPct).not.toBeAny();
expectTypeOf(doneAcresOf).not.toBeAny();
expectTypeOf(encodeMaskRuns).not.toBeAny();
expectTypeOf(isZoneComplete).not.toBeAny();
expectTypeOf(loadCatalogBundle).not.toBeAny();
expectTypeOf(newlyCompletedZones).not.toBeAny();
expectTypeOf(pauseWorkOrder).not.toBeAny();
expectTypeOf(permilleBandsForProgress).not.toBeAny();
expectTypeOf(planMultiZoneOperation).not.toBeAny();
expectTypeOf(planOperation).not.toBeAny();
expectTypeOf(planZoneOperation).not.toBeAny();
expectTypeOf(rasterizeOrderCoverage).not.toBeAny();
expectTypeOf(reserveWorkOrder).not.toBeAny();
expectTypeOf(resumeWorkOrder).not.toBeAny();
expectTypeOf(runTick).not.toBeAny();
expectTypeOf(workOrderCoverageView).not.toBeAny();
expectTypeOf(zoneFactor).not.toBeAny();
