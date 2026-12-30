/** WF-01/09/10/11/20: drought-safe acquisition, graded severity and safe pricing. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import {
  waterSourceDroughtAvailability,
  waterSourceReliableFlowLpm,
} from '../../src/farmbench/catalog/water.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import { assertStateInvariants } from '../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  acquireWaterRight,
  droughtSeverityForState,
  wellCapacityMm,
} from '../../src/farmbench/engine/water-rights.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';

// @lat: [[unit#Unit test suite#water-fixes-drought-acquisition]]
function withDrought(state: FarmState, severity: 'low' | 'medium' | 'high') {
  return {
    ...state,
    events: [
      ...state.events,
      {
        id: `EV-DROUGHT-${severity}`,
        eventId: 'drought',
        name: 'Drought',
        yearIndex: state.clock.yearIndex,
        day: state.clock.day,
        phase: state.clock.phase,
        startTick: Math.max(0, state.clock.ticks - 1),
        expiresAtTick: state.clock.ticks + 100,
        severity,
        affectedSystems: ['agronomy'],
      },
    ],
  };
}

describe('WF-01 drought acquisition', () => {
  test('a high-severity drought rejects the surface right without touching state', async () => {
    const run = await createRun({ seed: 'water-fixes-wf01' });
    const fieldId = run.state.fields[0]?.id ?? '';
    const droughtRun = { ...run, state: withDrought(run.state, 'high') };
    const cash = droughtRun.state.finance.cashCents;
    const water = droughtRun.state.water;
    const session = createSession(droughtRun);
    const result = await invokeTool(session, 'buy_water_right', {
      fieldId,
      sourceId: 'river_surface_right',
    });
    expect(result.code).toBe('VALIDATION_ERROR');
    expect((result.data as { rejectionCode?: string }).rejectionCode).toBe(
      'SOURCE_UNAVAILABLE_DROUGHT',
    );
    expect(session.run.state.finance.cashCents).toBe(cash);
    expect(session.run.state.water).toBe(water);
    expect(() => assertStateInvariants(session.run.state)).not.toThrow();
  });

  test('with no drought the surface right buys at catalog capacity 315 LPM', async () => {
    const run = await createRun({ seed: 'water-fixes-wf01-ok' });
    const fieldId = run.state.fields[0]?.id ?? '';
    const session = createSession(run);
    const result = await invokeTool(session, 'buy_water_right', {
      fieldId,
      sourceId: 'river_surface_right',
    });
    expect(result.code).toBe('OK');
    const data = result.data as { capacityLpm?: number };
    expect(data.capacityLpm).toBe(315);
    expect(() => assertStateInvariants(session.run.state)).not.toThrow();
  });

  test('the engine refuses to persist a zero-capacity well', () => {
    const field = { id: 'F-X', acres: 10 } as FarmState['fields'][number];
    expect(() =>
      acquireWaterRight(
        undefined,
        field,
        {
          id: 'river_surface_right',
          sourceType: 'surface',
          maxFlowLpm: 420,
          annualLimitMl: 80,
          energyKwhPerMl: 0.9,
          energyCostCentsPerKwh: 11,
        },
        0,
        1,
        1,
        0,
      ),
    ).toThrow(RangeError);
    expect(() => wellCapacityMm({ id: 'WELL-X', capacityLpm: 0 }, 10)).toThrow(
      RangeError,
    );
  });
});

describe('WF-09 graded drought severity', () => {
  test('event severity bands drive continuous availability cuts', async () => {
    const run = await createRun({ seed: 'water-fixes-wf09' });
    expect(droughtSeverityForState(run.state)).toBe(0);
    const low = withDrought(run.state, 'low');
    const medium = withDrought(run.state, 'medium');
    const high = withDrought(run.state, 'high');
    expect(droughtSeverityForState(low)).toBe(0.4);
    expect(droughtSeverityForState(medium)).toBe(0.7);
    expect(droughtSeverityForState(high)).toBe(1);
    const well = { id: 'WELL-1', capacityLpm: 3000, condition: 100 };
    expect(wellCapacityMm(well, 40, 0.7)).toBeCloseTo(
      wellCapacityMm(well, 40) * 0.825,
      12,
    );
    const bundle = await loadCatalogBundle();
    const surface = bundle.water.sources.find(
      (source) => source.source_type === 'surface',
    );
    if (surface === undefined) throw new Error('missing surface source');
    expect(waterSourceDroughtAvailability(surface, 0.4)).toBeCloseTo(
      1 - 0.4 / 0.475,
      12,
    );
    expect(waterSourceDroughtAvailability(surface, 0.7)).toBe(0);
  });

  test('a multi-year drought climate regime raises supply severity without an event', async () => {
    const run = await createRun({ seed: 'water-fixes-wf09-regime' });
    expect(droughtSeverityForState(run.state)).toBe(0);
    const regimeState: FarmState = {
      ...run.state,
      climate: {
        ...(run.state.climate ?? {}),
        regime: {
          id: 'climate-drought',
          regimeId: 'drought',
          kind: 'drought',
          startedYearIndex: 0,
          startedDay: 1,
          endsYearIndex: 3,
          endsDay: 365,
          severity: 1,
        },
      },
    };
    expect(droughtSeverityForState(regimeState)).toBeCloseTo(1, 9);
    const half = {
      ...regimeState,
      climate: {
        ...(regimeState.climate ?? {}),
        regime: { ...regimeState.climate!.regime!, severity: 0.5 },
      },
    };
    expect(droughtSeverityForState(half)).toBeCloseTo(0.7, 9);
    const neutral: FarmState = {
      ...run.state,
      climate: {
        ...(run.state.climate ?? {}),
        regime: {
          id: 'climate-neutral',
          regimeId: 'neutral',
          kind: 'neutral',
          startedYearIndex: 0,
          startedDay: 1,
          endsYearIndex: 3,
          endsDay: 365,
          severity: 0,
        },
      },
    };
    expect(droughtSeverityForState(neutral)).toBe(0);
  });
});

describe('WF-10 single drought discount', () => {
  test('a well bought in drought keeps its design flow and is discounted once', async () => {
    const run = await createRun({ seed: 'water-fixes-wf10' });
    const fieldId = run.state.fields[0]?.id ?? '';
    const droughtRun = { ...run, state: withDrought(run.state, 'low') };
    const session = createSession(droughtRun);
    const result = await invokeTool(session, 'buy_water_right', {
      fieldId,
      sourceId: 'domestic_well',
    });
    expect(result.code).toBe('OK');
    const data = result.data as { capacityLpm?: number };
    const well = (session.run.state.water?.wells ?? []).find(
      (entry) => entry.id === `WELL-${fieldId}`,
    );
    expect(well?.capacityLpm).toBe(
      Math.round(
        waterSourceReliableFlowLpm({ max_flow_lpm: 150 } as never, 92 / 100),
      ),
    );
    expect(data.capacityLpm).toBe(well?.capacityLpm);
    expect(
      wellCapacityMm({ id: 'W', capacityLpm: 150, condition: 100 }, 40, 1),
    ).toBeCloseTo(
      wellCapacityMm({ id: 'W', capacityLpm: 150, condition: 100 }, 40) * 0.75,
      12,
    );
  });
});

describe('WF-20 bounded right years', () => {
  test('huge years are rejected before the ledger and three years price exactly', async () => {
    const run = await createRun({ seed: 'water-fixes-wf20' });
    const fieldId = run.state.fields[0]?.id ?? '';
    const acres = run.state.fields[0]?.acres ?? 40;
    const cash = run.state.finance.cashCents;
    const session = createSession(run);
    const huge = await invokeTool(session, 'buy_water_right', {
      fieldId,
      sourceId: 'domestic_well',
      years: 1e9,
    });
    expect(huge.code).toBe('VALIDATION_ERROR');
    expect(session.run.state.finance.cashCents).toBe(cash);
    const priced = await invokeTool(
      createSession(await createRun({ seed: 'water-fixes-wf20-price' })),
      'buy_water_right',
      { fieldId, sourceId: 'domestic_well', years: 3 },
    );
    expect(priced.code).toBe('OK');
    const data = priced.data as { costCents?: number };
    expect(data.costCents).toBe(25 * 2500 * 3 + 150 * 100 * 3 + acres * 1000);
  });
});
