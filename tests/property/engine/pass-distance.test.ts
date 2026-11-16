/** Pass-distance physics reference tables. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import fc from 'fast-check';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  planOperation,
  progressAcres,
} from '../../../src/farmbench/engine/physics.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { runScheduler } from '../../../src/farmbench/engine/scheduler/index.ts';
import {
  activateWorkOrder,
  createWorkOrder,
  reserveWorkOrder,
} from '../../../src/farmbench/engine/scheduler/work-orders.ts';

const catalog = await loadCatalogBundle();
const field160 = { acres: 160, widthM: 400, lengthM: 1618.742 };

// @lat: [[property-engine#Engine property tests#pass-distance physics reference tables]]
describe('pass-distance physics reference tables', () => {
  test('reference examples match area rate and time within 2%', () => {
    const examples = [
      {
        operation: { implementWidthM: 6, speedKmh: 6, baseEfficiency: 0.8 },
        areaRateHaH: 2.88,
        areaRateAcH: 7.12,
        timeHours: 22.5,
      },
      {
        operation: { implementWidthM: 12, speedKmh: 6, baseEfficiency: 0.8 },
        areaRateHaH: 5.76,
        areaRateAcH: 14.2,
        timeHours: 11.2,
      },
      {
        operation: { implementWidthM: 12, speedKmh: 8, baseEfficiency: 0.75 },
        areaRateHaH: 7.2,
        areaRateAcH: 17.8,
        timeHours: 9.0,
      },
    ] as const;
    for (const example of examples) {
      const plan = planOperation(field160, example.operation);
      expect(plan.areaRateHaH).toBeCloseTo(example.areaRateHaH, 6);
      expect(plan.areaRateAcH).toBeCloseTo(example.areaRateAcH, 1);
      expect(plan.timeHours).toBeCloseTo(example.timeHours, 1);
      expect(Math.abs(plan.areaRateHaH / example.areaRateHaH - 1)).toBeLessThan(
        0.02,
      );
      expect(Math.abs(plan.timeHours / example.timeHours - 1)).toBeLessThan(
        0.02,
      );
    }
  });

  test('passes are one-way and headland turns are added once per turn', () => {
    const plan = planOperation(
      { acres: 40, widthM: 24, lengthM: 1_000 },
      {
        implementWidthM: 6,
        speedKmh: 8,
        baseEfficiency: 0.8,
        headlandTurnLengthKm: 0.02,
      },
    );
    expect(plan.passes).toBe(4);
    expect(plan.distanceKm).toBeCloseTo(4 * 1 + 3 * 0.02, 12);
    expect(plan.distanceKm).toBeLessThan(2 * 4 * 1);
    expect(plan.fieldEfficiency).toBeCloseTo(0.8, 12);
  });

  test('night, width, speed and efficiency move the rate monotonically', () => {
    const base = { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.8 };
    const day = planOperation(field160, base);
    const night = planOperation(field160, { ...base, night: true });
    const wide = planOperation(field160, { ...base, implementWidthM: 12 });
    const fast = planOperation(field160, { ...base, speedKmh: 10 });
    expect(night.areaRateHaH).toBeCloseTo(day.areaRateHaH * 0.85, 12);
    expect(wide.areaRateHaH).toBeCloseTo(day.areaRateHaH * 2, 12);
    expect(fast.areaRateHaH).toBeCloseTo(day.areaRateHaH * 1.25, 12);
    expect(progressAcres(day, 0, 160)).toBe(0);
    expect(progressAcres(day, 1, 160)).toBeCloseTo(day.areaRateAcH, 12);
    expect(progressAcres(day, 1000, 160)).toBe(160);
  });
});

// @lat: [[property-engine#Engine property tests#trafficability integration]]
describe('trafficability integration', () => {
  test('a non-trafficable field pauses work without progress and keeps the machine', () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 10 }), (fieldHours) => {
        const state = buildStartingState(catalog);
        const field = state.fields[0];
        const machine = state.machinery.machines[0];
        if (field === undefined || machine === undefined) {
          throw new Error('missing scheduler fixture');
        }
        const plan = planOperation(
          { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
          { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.75 },
        );
        const active = activateWorkOrder(
          reserveWorkOrder(
            createWorkOrder({
              id: 'WO-TRAFFIC',
              operation: 'till',
              fieldId: field.id,
              acres: field.acres,
              plan,
              createdTick: 0,
            }),
            machine.machineId,
            'W-owner',
          ),
          0,
        );
        const result = runScheduler(
          {
            ...state,
            fields: [{ ...field, trafficable: false }],
            workOrders: [active],
          },
          fieldHours,
          state.clock,
          { crew: 1, machines: 1, trucks: 0 },
        );
        expect(result.progressed).toHaveLength(0);
        expect(result.state.workOrders[0]).toMatchObject({
          status: 'paused_weather',
          progressPct: 0,
          machineId: machine.machineId,
        });
      }),
      { numRuns: 20 },
    );
  });

  test('the same order resumes and progresses once the field drains', () => {
    const state = buildStartingState(catalog);
    const field = state.fields[0];
    const machine = state.machinery.machines[0];
    if (field === undefined || machine === undefined) {
      throw new Error('missing scheduler fixture');
    }
    const plan = planOperation(
      { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
      { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.75 },
    );
    const active = activateWorkOrder(
      reserveWorkOrder(
        createWorkOrder({
          id: 'WO-DRAIN',
          operation: 'till',
          fieldId: field.id,
          acres: field.acres,
          plan,
          createdTick: 0,
        }),
        machine.machineId,
        'W-owner',
      ),
      0,
    );
    const wet = runScheduler(
      {
        ...state,
        fields: [{ ...field, trafficable: false }],
        workOrders: [active],
      },
      2,
      state.clock,
      { crew: 1, machines: 1, trucks: 0 },
    );
    const dry = runScheduler(
      {
        ...wet.state,
        fields: wet.state.fields.map((entry) => ({
          ...entry,
          trafficable: true,
        })),
      },
      2,
      state.clock,
      {
        crew: 1,
        machines: 1,
        trucks: 0,
      },
    );
    expect(dry.progressed.map((entry) => entry.order.id)).toEqual(['WO-DRAIN']);
    expect(dry.state.workOrders[0]?.progressPct ?? 0).toBeGreaterThan(0);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(activateWorkOrder).not.toBeAny();
expectTypeOf(buildStartingState).not.toBeAny();
expectTypeOf(createWorkOrder).not.toBeAny();
expectTypeOf(loadCatalogBundle).not.toBeAny();
expectTypeOf(planOperation).not.toBeAny();
expectTypeOf(progressAcres).not.toBeAny();
expectTypeOf(reserveWorkOrder).not.toBeAny();
expectTypeOf(runScheduler).not.toBeAny();
