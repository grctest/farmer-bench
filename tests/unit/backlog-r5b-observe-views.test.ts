/** Round-5b observe-view projections: RMA day, neighbours, grade ladder, culls. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import { buildObservation } from '../../src/farmbench/engine/observe.ts';
import { buildSalesObservationSlices } from '../../src/farmbench/engine/observe-views.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';

// @lat: [[unit#Unit test suite#backlog-r5b-observe-views]]
const base = await createRun({ seed: 'r5b-observe-views' });

const asRecord = (value: unknown): Record<string, unknown> =>
  typeof value === 'object' && value !== null
    ? (value as Record<string, unknown>)
    : {};

describe('round-5b observe-view projections', () => {
  test('field publishes the RMA final planting day for the standing crop', () => {
    const field = {
      ...base.state.fields[0]!,
      cropStand: {
        ...(base.state.fields[0]?.cropStand ?? {}),
        cropId: 'corn',
        stage: 'vegetative',
        qualityHistory: [],
        plantingYear: base.state.clock.yearIndex,
        plantingDay: Math.max(1, base.state.clock.day - 20),
      },
    } as unknown as FarmState['fields'][number];
    const state = {
      ...base.state,
      fields: [field],
      livestock: [],
      apiary: [],
    } as unknown as FarmState;
    const row = buildObservation(state, { navCents: 0 }).fields[0]!;
    expect(row.finalPlantingDay).toBe(151);
  });

  test('community slice publishes neighbour acres and crop', () => {
    const observation = buildObservation(base.state, { navCents: 0 });
    const neighbour = observation.externalities?.neighbours?.[0];
    expect(neighbour?.acres).toBe(160);
    expect(neighbour?.cropId).toBe('corn');
  });

  test('grain lot publishes an unlisted grade and the discount ladder', () => {
    const lot = {
      id: 'R5B-LOT',
      productId: 'corn',
      quantity: 1000,
      unit: 'bu',
      valueCents: 100_000,
      grade: 'mystery-grade',
      moisturePct: 15,
    } as unknown as FarmState['inventory'][number];
    const state = {
      ...base.state,
      inventory: [lot],
    } as unknown as FarmState;
    const sales = buildSalesObservationSlices(state);
    const row = sales?.saleableLots?.find((entry) => entry.lotId === 'R5B-LOT');
    expect(row?.unknownGrade).toBe(true);
    expect(row?.gradeDiscountRate).toBeGreaterThan(0);
    expect(sales?.gradeDiscountLadder?.length ?? 0).toBeGreaterThan(0);
  });

  test('cull quote publishes the curve multiplier and note', () => {
    const herd = {
      ...base.state.livestock[0]!,
      id: 'R5B-SPENT',
      speciesId: 'layer',
      head: 50,
      daysSinceBirth: 520,
      conditionScore: 2,
      healthPct: 65,
    } as unknown as FarmState['livestock'][number];
    const state = {
      ...base.state,
      livestock: [herd],
      inventory: [],
    } as unknown as FarmState;
    const sales = buildSalesObservationSlices(state, false);
    const row = sales?.culls?.find((entry) => entry.herdId === 'R5B-SPENT');
    expect(row).toBeDefined();
    expect(row?.priceMultiplier).toBeLessThan(1);
    expect(row?.priceNote).toContain('spent_hen');
  });

  test('advice signal publishes the price cap and standing effect', () => {
    const signal = {
      id: 'sig-1',
      sourceId: 'wire',
      topic: 'price',
      signalRef: 'sig-1',
      observation: {
        kind: 'price',
        accuracy: 0.8,
        bias: 0.05,
        conflictOfInterest: false,
        value: 12,
        errorBand: 2,
      },
      observedAt: { yearIndex: base.state.clock.yearIndex, day: 10 },
      dueAt: { yearIndex: base.state.clock.yearIndex, day: 10 },
      expiresYearIndex: base.state.clock.yearIndex,
      expiresDay: base.state.clock.day + 2,
      costCents: 0,
      ownerHours: 1,
    };
    const state = {
      ...base.state,
      extendedSystems: {
        ...(base.state.extendedSystems ?? {}),
        infoNetwork: {
          ...(base.state.extendedSystems?.infoNetwork ?? {}),
          lastPriceSignal: signal,
        },
      },
    } as unknown as FarmState;
    const sales = buildSalesObservationSlices(state, false);
    const advice = sales?.marketing?.adviceSignal;
    expect(advice?.capBps).toBe(100);
    expect(advice?.standingEffect).toBe('advice-error-band');
  });

  test('certification slice publishes the transition clock', () => {
    const application = {
      id: 'R5B-ORG',
      certificationId: 'organic',
      status: 'applying',
      startedAt: {
        yearIndex: 0,
        day: 10,
        phase: 'morning',
        ticks: 10,
      },
      acres: 100,
      feeCents: 1000,
      recordCount: 0,
    };
    const state = {
      ...base.state,
      extendedSystems: {
        ...(base.state.extendedSystems ?? {}),
        certifications: { applications: [application] },
      },
    } as unknown as FarmState;
    const sales = buildSalesObservationSlices(state, false);
    const row = asRecord(sales?.credentials)['certifications'];
    const first = Array.isArray(row)
      ? (row[0] as Record<string, unknown>)
      : undefined;
    expect(first?.['transitionStartedDay']).toBe(10);
    expect(first?.['transitionDaysRemaining']).toBeGreaterThan(0);
  });

  test('capacity publishes the overhead reserve hours', () => {
    const observation = buildObservation(base.state, { navCents: 0 });
    expect(observation.capacity.overheadReserveHours).toBeGreaterThanOrEqual(0);
    expect(
      observation.capacity.overheadReserveHoursPerDay,
    ).toBeGreaterThanOrEqual(0);
  });
});
