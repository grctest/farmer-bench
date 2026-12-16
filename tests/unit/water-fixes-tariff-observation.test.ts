/** WF-06/08/15/16: catalog tariff, drought-aware feasibility and status readouts. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { FROST_PROTECTION_COST_CENTS } from '../../src/farmbench/engine/water-operations.ts';
import {
  applyIrrigateCompletion,
  checkIrrigationFeasibility,
  frostProtectionOutcome,
  irrigationEnergyCostCents,
} from '../../src/farmbench/engine/water-rights.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';

// @lat: [[unit#Unit test suite#water-fixes-tariff-observation]]
function droughtState(state: FarmState): FarmState {
  return {
    ...state,
    events: [
      ...state.events,
      {
        id: 'EV-DROUGHT-HIGH',
        eventId: 'drought',
        name: 'Drought',
        yearIndex: state.clock.yearIndex,
        day: state.clock.day,
        phase: state.clock.phase,
        startTick: Math.max(0, state.clock.ticks - 1),
        expiresAtTick: state.clock.ticks + 100,
        severity: 'high',
        affectedSystems: ['agronomy'],
      },
    ],
  };
}

function wateredField(state: FarmState, tariff?: number): FarmState {
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing field');
  return {
    ...state,
    water: {
      rights: [
        {
          id: `WR-${field.id}`,
          sourceType: 'surface',
          acres: field.acres,
          annualLimitMl: 80,
          usedMl: 0,
          ...(tariff === undefined ? {} : { energyCostCentsPerKwh: tariff }),
        },
      ],
      wells: [
        {
          id: `WELL-${field.id}`,
          capacityLpm: 3_000,
          condition: 100,
          pumpEfficiency: 0.65,
          energyKwhPerMl: 0.9,
        },
      ],
      irrigationEvents: [],
    },
  };
}

function irrigateOrder(state: FarmState, mm: number) {
  const field = state.fields[0];
  if (field === undefined) throw new Error('missing field');
  return {
    id: 'WO-WF-06',
    operation: 'irrigate_run',
    fieldId: field.id,
    acres: field.acres,
    machineId: null,
    operatorId: null,
    priority: 0,
    createdTick: state.clock.ticks,
    dueDay: null,
    status: 'complete',
    progressPct: 100,
    totalDistanceKm: 0,
    remainingDistanceKm: 0,
    areaRateAcH: 0,
    startedTick: state.clock.ticks,
    lastProgressTick: state.clock.ticks,
    pausedReason: null,
    pausedDay: null,
    pausedYearIndex: null,
    effectData: { kind: 'irrigate_field' as const, mm },
  };
}

describe('WF-06 one tariff authority', () => {
  test('the purchase persists the catalog tariff and settlement posts it', async () => {
    const run = await createRun({ seed: 'water-fixes-wf06' });
    const fieldId = run.state.fields[0]?.id ?? '';
    const session = createSession(run);
    const bought = await invokeTool(session, 'buy_water_right', {
      fieldId,
      sourceId: 'river_surface_right',
    });
    expect(bought.code).toBe('OK');
    const boughtData = bought.data as { energyCostCentsPerKwh?: number };
    expect(boughtData.energyCostCentsPerKwh).toBe(11);
    const right = session.run.state.water?.rights?.[0];
    expect(right?.energyCostCentsPerKwh).toBe(11);

    const state = wateredField(session.run.state, 14);
    const order = irrigateOrder(state, 10);
    const settled = applyIrrigateCompletion(
      state,
      order as never,
      order.effectData,
      state.clock,
    );
    const expected = irrigationEnergyCostCents({
      mm: 10,
      acres: order.acres,
      ...(state.water?.wells?.[0] === undefined
        ? {}
        : { well: state.water.wells[0] }),
      electricityCentsPerKwh: 14,
    });
    expect(settled.water?.irrigationEvents?.[0]?.costCents).toBe(expected);
    expect(
      settled.ledger.postings
        .at(-1)
        ?.entries.find((entry) => entry.accountId === 'utilities')?.amountCents,
    ).toBe(expected);
  });
});

describe('WF-08 feasibility sees the drought cut', () => {
  test('an over-limit pass is refused at order time under drought', async () => {
    const run = await createRun({ seed: 'water-fixes-wf08' });
    const plain = wateredField(run.state);
    const field = plain.fields[0] as FarmState['fields'][number];
    const input = {
      ...(plain.water === undefined ? {} : { water: plain.water }),
      field,
      mm: 25,
      acres: field.acres,
      yearIndex: plain.clock.yearIndex,
      day: plain.clock.day,
    };
    const clear = checkIrrigationFeasibility(input);
    const dry = checkIrrigationFeasibility({
      ...input,
      droughtSeverity: 1,
    });
    if (!clear.ok) throw new Error('clear feasibility failed');
    expect(dry.ok).toBe(false);
    if (dry.ok) throw new Error('drought feasibility should reject');
    expect(dry.code).toBe('WELL_CAPACITY_EXCEEDED');
    expect(dry.data['remainingCapacityMm']).toBeCloseTo(
      clear.capacityMm * 0.75,
      9,
    );

    const session = createSession({
      ...run,
      state: droughtState(wateredField(run.state)),
    });
    const result = await invokeTool(session, 'irrigate_field', {
      fieldId: field.id,
      mm: 25,
    });
    expect(result.code).toBe('WELL_CAPACITY_EXCEEDED');
  });

  test('a completion clamp is disclosed with a named notice', async () => {
    const run = await createRun({ seed: 'water-fixes-wf08-clamp' });
    const state = wateredField(run.state, 11);
    const order = irrigateOrder(state, 25);
    const settled = applyIrrigateCompletion(
      droughtState(state),
      order as never,
      order.effectData,
      state.clock,
    );
    expect(
      settled.notices.some(
        (notice) => notice.code === 'IRRIGATION_CAPACITY_CLAMPED',
      ),
    ).toBe(true);
  });
});

describe('WF-15 status observation', () => {
  test('sources expose severity, availability, capacity and tariff', async () => {
    const run = await createRun({ seed: 'water-fixes-wf15' });
    const session = createSession({
      ...run,
      state: droughtState(wateredField(run.state)),
    });
    const result = await invokeTool(session, 'get_water_status', {});
    expect(result.code).toBe('OK');
    const data = result.data as {
      sources?: readonly {
        id: string;
        droughtSeverity: number;
        availabilityFactor: number;
        capacityLpm: number;
        costCentsPerMl: number;
      }[];
      rights?: readonly { remainingLitres: number }[];
    };
    const surface = data.sources?.find(
      (source) => source.id === 'river_surface_right',
    );
    expect(surface?.droughtSeverity).toBe(1);
    expect(surface?.availabilityFactor).toBe(0);
    expect(surface?.capacityLpm).toBe(0);
    expect(surface?.costCentsPerMl).toBe(10);
    expect(data.rights?.[0]?.remainingLitres).toBe(80_000_000);
  });
});

describe('WF-16 frost cost authority', () => {
  test('arming price and advisory outcome share one constant', () => {
    expect(
      frostProtectionOutcome({ forecastMinC: -2, protectedCrop: true })
        .costCents,
    ).toBe(FROST_PROTECTION_COST_CENTS);
  });
});
