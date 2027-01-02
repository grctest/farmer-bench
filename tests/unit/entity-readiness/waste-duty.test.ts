/** Entity-readiness implementation regressions for the waste duty (WD-01..WD-10). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { accountBalanceCents } from '../../../src/farmbench/engine/ledger.ts';
import { isFertilizerProductExpired } from '../../../src/farmbench/engine/nutrient-timing.ts';
import { advancePredationNight } from '../../../src/farmbench/engine/predation.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type {
  FarmState,
  HerdState,
} from '../../../src/farmbench/engine/state/types.ts';
import {
  activatePollutionRider,
  advanceWasteNightTick,
  NOTICE_TO_COMPLY_DAILY_FINE_CENTS,
  pollutionRiderFor,
  WASTE_DUTY_KINDS,
  wasteDutySummary,
  wasteLiabilityCoverKey,
} from '../../../src/farmbench/engine/waste-system.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

const catalog = await loadCatalogBundle();

function nightClock(yearIndex: number, day: number) {
  return clockAtTick((yearIndex * 365 + day - 1) * 4 + 3);
}

function morningClock(yearIndex: number, day: number) {
  return clockAtTick((yearIndex * 365 + day - 1) * 4);
}

function atNight(state: FarmState, yearIndex: number, day: number): FarmState {
  return { ...state, clock: nightClock(yearIndex, day) };
}

function atMorning(
  state: FarmState,
  yearIndex: number,
  day: number,
): FarmState {
  return { ...state, clock: morningClock(yearIndex, day) };
}

function withSpills(
  state: FarmState,
  spills: readonly { readonly id: string; readonly quantity: number }[],
): FarmState {
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      waste: {
        ...state.extendedSystems?.waste,
        spills: spills.map((spill) => ({
          id: spill.id,
          material: 'diesel',
          quantity: spill.quantity,
          unit: 'L',
          recordedAt: { ...state.clock },
          reportingThresholdStatus: 'unconfigured' as const,
        })),
      },
    },
  };
}

async function sessionWithState(state: FarmState, seed: string) {
  const session = createSession(await createRun({ seed }));
  session.run = { ...session.run, state };
  return session;
}

// @lat: [[unit#Unit test suite#waste-duty]]
describe('waste duty entity readiness', () => {
  test('WD-01 a spill penalty posts once and never repeats on later nights', () => {
    const start = atNight(
      withSpills(buildStartingState(catalog), [
        { id: 'SP-WD-01', quantity: 10 },
      ]),
      0,
      1,
    );
    const finesBefore = accountBalanceCents(start.ledger, 'fines');

    const day1 = advanceWasteNightTick(start, start.clock);
    expect(accountBalanceCents(day1.ledger, 'fines') - finesBefore).toBe(5_000);

    const day2 = advanceWasteNightTick(atNight(day1, 0, 2), nightClock(0, 2));
    expect(accountBalanceCents(day2.ledger, 'fines') - finesBefore).toBe(5_000);
    expect(
      day2.notices.filter((notice) => notice.code === 'SPILL_PENALTY'),
    ).toHaveLength(1);
  });

  test('WD-02 an overdue notice-to-comply fines once and file_report stops it', async () => {
    const initial = atNight(
      withSpills(buildStartingState(catalog), [
        { id: 'SP-WD-02', quantity: 5 },
      ]),
      0,
      1,
    );
    const issued = advanceWasteNightTick(initial, initial.clock);
    expect(
      issued.notices.some((notice) => notice.code === 'NOTICE_TO_COMPLY'),
    ).toBe(true);

    const atDeadline = atNight(issued, 0, 16);
    const fined = advanceWasteNightTick(atDeadline, atDeadline.clock);
    const fineNotices = fined.notices.filter(
      (notice) => notice.code === 'NOTICE_FINE',
    );
    expect(fineNotices).toHaveLength(1);
    expect(fineNotices[0]?.enablingTool).toBe('file_report');
    expect(
      accountBalanceCents(fined.ledger, 'fines') -
        accountBalanceCents(atDeadline.ledger, 'fines'),
    ).toBe(NOTICE_TO_COMPLY_DAILY_FINE_CENTS);

    const session = await sessionWithState(
      atMorning(fined, 0, 16),
      'wd-02-file-report',
    );
    const filed = await invokeTool(session, 'file_report', {
      report_type: 'notice_to_comply',
    });
    expect(filed.code).toBe('OK');

    const day17 = atNight(session.run.state, 0, 17);
    const afterFiling = advanceWasteNightTick(day17, day17.clock);
    expect(
      afterFiling.notices.filter(
        (notice) => notice.code === 'NOTICE_FINE' && notice.day === 17,
      ),
    ).toHaveLength(0);
  });

  test('WD-03 one rider cap is consumed once across spills', () => {
    const withRider = activatePollutionRider(
      buildStartingState(catalog),
      10_000,
    );
    const state = atNight(
      withSpills(withRider, [
        { id: 'SP-WD-03-A', quantity: 20 },
        { id: 'SP-WD-03-B', quantity: 20 },
      ]),
      0,
      1,
    );
    const finesBefore = accountBalanceCents(state.ledger, 'fines');
    const next = advanceWasteNightTick(state, state.clock);
    // First 10,000c spill is absorbed by the rider; the second spill is charged.
    expect(accountBalanceCents(next.ledger, 'fines') - finesBefore).toBe(
      10_000,
    );
    expect(pollutionRiderFor(next).remainingCapCents).toBe(0);
    expect(
      next.programsState?.funds[wasteLiabilityCoverKey('SP-WD-03-A')],
    ).toBe(10_000);
    expect(
      next.programsState?.funds[wasteLiabilityCoverKey('SP-WD-03-B')],
    ).toBe(0);
  });

  test('WD-04 every read surface exposes the waste duty identity from state', async () => {
    const session = await sessionWithState(
      atMorning(buildStartingState(catalog), 0, 2),
      'wd-04-identity',
    );
    const status = await invokeTool(session, 'get_waste_status', {});
    expect(status.code).toBe('OK');
    const statusData = status.data as {
      wasteDuty?: { identity?: string; dutyCount?: number };
    };
    expect(statusData.wasteDuty?.identity).toBe('waste_duty');
    expect(statusData.wasteDuty?.dutyCount).toBe(WASTE_DUTY_KINDS.length);

    const manure = await invokeTool(session, 'manage_manure', {
      action: 'status',
    });
    expect(manure.code).toBe('OK');
    expect(
      (manure.data as { wasteDuty?: { identity?: string } }).wasteDuty
        ?.identity,
    ).toBe('waste_duty');

    const mmp = await invokeTool(session, 'get_mmp_status');
    expect(mmp.code).toBe('OK');
    expect(
      (mmp.data as { wasteDuty?: { identity?: string } }).wasteDuty?.identity,
    ).toBe('waste_duty');

    const observation = await invokeTool(session, 'get_observation');
    expect(observation.code).toBe('OK');
    const waste = (
      observation.data as {
        waste?: {
          duties?: readonly unknown[];
          enablingTool?: string;
        };
      }
    ).waste;
    expect(waste?.duties).toHaveLength(WASTE_DUTY_KINDS.length);
    expect(waste?.enablingTool).toBe('get_waste_status');
  });

  test('WD-05 waste tool schemas admit duty selectors', async () => {
    const session = await sessionWithState(
      atMorning(buildStartingState(catalog), 0, 2),
      'wd-05-schema',
    );
    const collected = await invokeTool(session, 'collect_waste', {
      collected: true,
      duty: 'manure_storage',
    });
    expect(collected.code).toBe('OK');
    expect((collected.data as { duty?: string }).duty).toBe('manure_storage');

    const recorded = await invokeTool(session, 'record_spill', {
      material: 'used_oil',
      quantity: 2,
      unit: 'L',
    });
    expect(recorded.code).toBe('OK');
    const spillId = (recorded.data as { id?: string }).id;
    if (spillId === undefined) throw new TypeError('missing spill id');
    const contained = await invokeTool(session, 'contain_spill', {
      spillId,
      dutyKind: 'used_oil',
    });
    expect(contained.code).toBe('OK');
    expect((contained.data as { dutyKind?: string }).dutyKind).toBe('used_oil');

    const forgedDay = await invokeTool(session, 'get_waste_status', {
      day: 3,
    });
    expect(forgedDay.code).toBe('VALIDATION_ERROR');
  });

  test('WD-07 a herd without predation state still raises DEAD_STOCK_OVERDUE', () => {
    const base = buildStartingState(catalog);
    const herd = base.livestock[0];
    if (herd === undefined) throw new TypeError('missing herd');
    const clock = nightClock(0, 10);
    const state: FarmState = {
      ...base,
      clock,
      livestock: base.livestock.map((candidate) =>
        candidate.id === herd.id
          ? ({
              ...candidate,
              healthPct: 100,
              predation: undefined,
              movements: [
                {
                  id: 'DEATH-WD-07',
                  kind: 'death',
                  head: 1,
                  yearIndex: 0,
                  day: 1,
                },
              ],
            } as unknown as HerdState)
          : candidate,
      ),
    };
    const next = advancePredationNight(state, 'wd-07-predation', clock);
    const notice = next.notices.find(
      (candidate) => candidate.code === 'DEAD_STOCK_OVERDUE',
    );
    expect(notice).toBeDefined();
    expect(notice?.enablingTool).toBeDefined();
  });

  test('WD-08 one Night emits a single WASTE_INSPECTION notice', () => {
    const state = atNight(
      withSpills(buildStartingState(catalog), [
        { id: 'SP-WD-08', quantity: 5 },
      ]),
      0,
      1,
    );
    const next = advanceWasteNightTick(state, state.clock);
    expect(
      next.notices.filter((notice) => notice.code === 'WASTE_INSPECTION'),
    ).toHaveLength(1);
  });

  test('WD-09 collection and expiry helpers are wired to live reads', async () => {
    const session = await sessionWithState(
      atNight(buildStartingState(catalog), 0, 3),
      'wd-09-helpers',
    );
    const status = await invokeTool(session, 'get_waste_status', {});
    expect(status.code).toBe('OK');
    const data = status.data as {
      nextCollectionDay?: number | null;
      dutyCatalogueTotalCents?: number;
    };
    expect(data.nextCollectionDay).toBe(7);
    expect(data.dutyCatalogueTotalCents).toBeGreaterThan(0);

    // expiredProductApplied is the live blocked decision for an expired lot.
    expect(
      isFertilizerProductExpired({ expiredStock: true, currentDay: 5 }).blocked,
    ).toBe(true);
    expect(
      isFertilizerProductExpired({ expiredStock: false, currentDay: 5 })
        .blocked,
    ).toBe(false);
  });

  test('WD-10 a fresh run has a seeded waste seam', () => {
    const state = buildStartingState(catalog);
    expect(state.extendedSystems?.waste).toBeDefined();
    expect(state.extendedSystems?.waste?.spills).toEqual([]);
    expect(wasteDutySummary(state).identity).toBe('waste_duty');
  });
});
