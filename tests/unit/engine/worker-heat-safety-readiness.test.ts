/** Worker heat-safety readiness: incident plumbing, exposure parity, calibration. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { absoluteRunDay } from '../../../src/farmbench/core/calendar.ts';
import {
  rngPhaseCoordinate,
  uniform,
} from '../../../src/farmbench/core/rng.ts';
import { createLaborSystem } from '../../../src/farmbench/engine/labor-system.ts';
import { namedDeadlines } from '../../../src/farmbench/engine/observe-alerts.ts';
import { certifiedRateMultiplier } from '../../../src/farmbench/engine/safety.ts';
import {
  ergonomicInjuryRate,
  heatInjuryFactor,
  workerStrainExposure,
} from '../../../src/farmbench/engine/safety-system.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import type { TickSystemContext } from '../../../src/farmbench/engine/tick.ts';
import { weatherForStateRead } from '../../../src/farmbench/engine/weather.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();

function workerState(workerId: string, fatigue: number): FarmState {
  const base = buildStartingState(catalog);
  return {
    ...base,
    labour: {
      workers: [
        {
          id: workerId,
          role: 'operator',
          skill: 1,
          hourlyWageCents: 2000,
          shiftHours: 10,
          fatigue,
          payAccruedCents: 0,
          employed: true,
        },
      ],
      wagesPayableCents: 0,
    },
  };
}

function findInjuryNight(
  workerId: string,
  rate: number,
): { seed: string; day: number } {
  for (let seedIndex = 0; seedIndex < 64; seedIndex += 1) {
    const seed = `hot-safety-${seedIndex}`;
    for (let day = 1; day <= 365; day += 1) {
      const draw = uniform(
        seed,
        'labor',
        day,
        rngPhaseCoordinate(0, 'night', 'injury', workerId),
        0,
      );
      if (draw < rate) return { seed, day };
    }
  }
  throw new Error('no injury night found');
}

function nightTick(state: FarmState, day: number, seed: string): FarmState {
  const labor = createLaborSystem();
  return labor.run(state, {
    completedClock: { ...state.clock, yearIndex: 0, day, phase: 'night' },
    seed,
  } as TickSystemContext);
}

describe('worker heat-safety readiness', () => {
  test('certified operators halve the ergonomic strain rate', () => {
    const bare = ergonomicInjuryRate(10, 20, 0.5, false);
    const certified = ergonomicInjuryRate(10, 20, 0.5, true);
    expect(bare).toBeGreaterThan(0);
    expect(certified / bare).toBeCloseTo(certifiedRateMultiplier(true), 6);
  });

  test('workerStrainExposure uses worked hours instead of scheduled shift', () => {
    const state = workerState('W-H', 0);
    const before = workerStrainExposure(state, 'W-H', 34, 1, undefined, 0);
    const after = workerStrainExposure(state, 'W-H', 34, 1, undefined, 10);
    expect(before.strainRate).toBe(0);
    expect(after.strainRate).toBeGreaterThan(0);
  });

  test('get_worker_exposure heat factor matches the regime-aware safety read', () => {
    const base = buildStartingState(catalog);
    const state = {
      ...base,
      clock: { ...base.clock, day: 96 },
      labour: {
        workers: [
          {
            id: 'W-H',
            role: 'operator',
            skill: 1,
            hourlyWageCents: 2000,
            shiftHours: 8,
            fatigue: 0,
            payAccruedCents: 0,
            employed: true,
          },
        ],
        wagesPayableCents: 0,
      },
    };
    const weather = weatherForStateRead({
      seed: '1',
      climate: state.climate,
      yearIndex: 0,
      day: 96,
    });
    const expected = heatInjuryFactor(
      weather.tMaxC,
      weather.relativeHumidityPct,
    );
    const exposure = findTool('get_worker_exposure')?.invoke(
      state,
      { workerId: 'W-H' },
      { seed: '1' },
    );
    expect(exposure?.code).toBe('OK');
    if (exposure === undefined) throw new Error('get_worker_exposure missing');
    expect(
      (exposure.data as { exposure: { heatFactor: number } }).exposure
        .heatFactor,
    ).toBe(expected);
  });

  test('get_safety_status publishes incidents, coverage and enabling tools', () => {
    const state = workerState('W-H', 0);
    const status = findTool('get_safety_status')?.invoke(state, {});
    expect(status?.code).toBe('OK');
    const data = status?.data as {
      hazards: number;
      incidents: number;
      enablingTools: Record<string, string>;
      certificationCoverage: readonly {
        certification: string;
        certified: number;
        employed: number;
      }[];
    };
    expect(data.incidents).toBe(data.hazards);
    expect(data.enablingTools).toEqual({
      ppe: 'buy_ppe',
      certify: 'manage_workforce',
      inspection: 'schedule_safety_inspection',
      exposure: 'get_worker_exposure',
    });
    expect(data.certificationCoverage).toHaveLength(4);
    expect(
      data.certificationCoverage.find(
        (entry) => entry.certification === 'equipment_training',
      ),
    ).toMatchObject({ certified: 0, employed: 1 });
  });

  test('Night injury roll records an incident and files safety notices', () => {
    const workerId = 'W-H';
    const rate = 0.01 * 2 * 1;
    const night = findInjuryNight(workerId, rate);
    let state = workerState(workerId, 100);
    state = {
      ...state,
      clock: { ...state.clock, day: night.day },
      workerSeams: [
        {
          workerId,
          hoursWorkedToday: 10,
          hoursWorkedTodayDay: absoluteRunDay(0, night.day),
        },
      ],
    };
    const next = nightTick(state, night.day, night.seed);
    expect(next.notices.some((notice) => notice.code === 'WORKER_INJURY')).toBe(
      true,
    );
    expect(
      next.notices.some((notice) => notice.code === 'SAFETY_INCIDENT'),
    ).toBe(true);
    expect(next.safety?.incidents).toBe(1);
    const status = findTool('get_safety_status')?.invoke(next, {});
    if (status === undefined) throw new Error('get_safety_status missing');
    const recent = (
      status.data as { recentNotices: readonly { code: string }[] }
    ).recentNotices;
    expect(recent.some((notice) => notice.code === 'WORKER_INJURY')).toBe(true);
  });

  test('chore hours feed the Night injury roll', () => {
    const workerId = 'W-CHORE';
    const rate = 0.01 * 2 * 1;
    const night = findInjuryNight(workerId, rate);
    let state = workerState(workerId, 100);
    state = {
      ...state,
      clock: { ...state.clock, day: night.day },
      workerSeams: [
        {
          workerId,
          choreHoursToday: 10,
          choreHoursTodayDay: absoluteRunDay(0, night.day),
        },
      ],
    };
    const next = nightTick(state, night.day, night.seed);
    expect(next.notices.some((notice) => notice.code === 'WORKER_INJURY')).toBe(
      true,
    );
  });

  test('inspection deadline uses safetyInspectionDue cadence', () => {
    const base = buildStartingState(catalog);
    const early = namedDeadlines(base, 0, base.clock.day);
    expect(early.some((entry) => entry.kind === 'safety_inspection')).toBe(
      false,
    );
    const dueSoon = {
      ...base,
      clock: { ...base.clock, day: 35 },
    };
    const alerts = namedDeadlines(dueSoon, 0, 35);
    expect(alerts.some((entry) => entry.kind === 'safety_inspection')).toBe(
      true,
    );
    const done = {
      ...base,
      clock: { ...base.clock, day: 80 },
      programsState: {
        applications: ['safety_inspection_done:0'],
        funds: {},
      },
      notices: [
        {
          id: 'NOTICE-SAFETY-INSPECT-0',
          day: 10,
          yearIndex: 0,
          phase: 'night' as const,
          code: 'SAFETY_INSPECTION_DONE',
          message: 'done',
        },
      ],
    };
    const after = namedDeadlines(done, 0, 80);
    expect(after.some((entry) => entry.kind === 'safety_inspection')).toBe(
      false,
    );
  });
});
