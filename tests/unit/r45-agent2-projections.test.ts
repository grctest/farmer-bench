/** Round-45 agent-2 sweep: engine-state projections rendered on owning desks. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { buildObservationContext } from '../../src/farmbench/engine/observe-views.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';

const catalog = await loadCatalogBundle();

describe('field PHI clock projection', () => {
  test('publishes the open harvest day and days remaining after a completed spray', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing starter field');
    // Day 90 morning spray; herbicide-broadleaf has a 30-day PHI, so harvest
    // opens day 120. The clock sits on day 100, twenty days short.
    const sprayTick = (90 - 1) * 4;
    const state = {
      ...base,
      clock: { yearIndex: 0, day: 100, phase: 'morning' as const, ticks: 396 },
      workOrders: [
        {
          id: 'WO-SPRAY',
          operation: 'spray',
          fieldId: field.id,
          acres: field.acres,
          machineId: null,
          operatorId: null,
          priority: 0,
          createdTick: 0,
          dueDay: null,
          status: 'complete',
          progressPct: 100,
          lastProgressTick: sprayTick,
          effectData: {
            kind: 'spray_field',
            productId: 'herbicide-broadleaf',
            rateLPerAcre: 1,
          },
        },
      ],
    };
    const context = buildObservationContext(state as never, {});
    const row = context.fields.find((entry) => entry.id === field.id) as
      | {
          phiClock?: {
            productId: string;
            phiDays: number;
            opensDay: number;
            opensInDays: number;
          };
        }
      | undefined;
    expect(row?.phiClock).toEqual({
      productId: 'herbicide-broadleaf',
      phiDays: 30,
      opensYearIndex: 0,
      opensDay: 120,
      opensInDays: 20,
    });
  });

  test('omits the clock when no completed spray leaves an open PHI window', () => {
    const base = buildStartingState(catalog);
    const context = buildObservationContext(base, {});
    const row = context.fields[0] as { phiClock?: unknown } | undefined;
    expect(row?.phiClock).toBeUndefined();
  });
});

describe('field irrigation advice projection', () => {
  type AdviceRow = {
    irrigationAdvice?: {
      advisedMm: number;
      confidencePct: number;
      sensorDerived: boolean;
      sensorCount: number;
    };
  };
  test('publishes the modelled advised depth and tags a live sensor', () => {
    const base = buildStartingState(catalog);
    const field = base.fields[0];
    if (field === undefined) throw new Error('missing starter field');
    const modelled = buildObservationContext(
      { ...base, clock: { ...base.clock, day: 10 } } as never,
      { seed: 'advice-seed' },
    );
    const modelledRow = modelled.fields.find(
      (entry) => entry.id === field.id,
    ) as AdviceRow | undefined;
    expect(modelledRow?.irrigationAdvice).toBeDefined();
    expect(modelledRow?.irrigationAdvice?.sensorDerived).toBe(false);
    expect(modelledRow?.irrigationAdvice?.sensorCount).toBe(0);

    const withProbe = {
      ...base,
      clock: { ...base.clock, day: 10 },
      sensors: [
        {
          id: 'S-1',
          sensorId: 'soil_moisture_probe',
          kind: 'soil_probe' as const,
          installedYearIndex: 0,
          installedDay: 1,
          fieldId: field.id,
          accuracy: 0.38,
          drift: 0,
          active: true,
        },
      ],
    };
    const sensed = buildObservationContext(withProbe as never, {
      seed: 'advice-seed',
    });
    const sensedRow = sensed.fields.find(
      (entry) => entry.id === field.id,
    ) as AdviceRow | undefined;
    expect(sensedRow?.irrigationAdvice?.sensorDerived).toBe(true);
    expect(sensedRow?.irrigationAdvice?.sensorCount).toBe(1);
    expect(sensedRow?.irrigationAdvice?.confidencePct).toBeGreaterThan(0);
  });
});
