import { describe, expect, test } from 'bun:test';
import type { EntityRecordView } from '../src/api/types.ts';
import {
  absenceHints,
  certificationLedger,
  contractorCapacityDays,
  contractorQuoteTable,
  coverageGaps,
  crewHierarchy,
  FATIGUE_GAP_THRESHOLD,
  LOW_MORALE_GAP_THRESHOLD,
  onboardingNote,
  payrollBoard,
  taskQueue,
  trainingProgress,
  workerRoster,
} from '../src/game/crew-plan.ts';
import type {
  ContractorDeskView,
  ContractorServiceQuoteView,
} from '../src/game/desk-views.ts';

function quote(
  weeks: ContractorServiceQuoteView['weeks'],
  overrides: Partial<ContractorServiceQuoteView> = {},
): ContractorServiceQuoteView {
  return {
    firstWeek: 2,
    weeks,
    nextAction: 'get_contractor_market',
    ...overrides,
  };
}

describe('contractor quote table', () => {
  test('maps each quoted service and finds the cheapest week', () => {
    const view: ContractorDeskView = {
      bookings: [],
      npcContractorCapacityPct: 50,
      quotes: {
        spraying: quote(
          [
            {
              weekIndex: 2,
              remainingCapacityPct: 40,
              quotedRateCents: 5_000,
              availableCrewDays: 4,
            },
            {
              weekIndex: 3,
              remainingCapacityPct: 80,
              quotedRateCents: 4_200,
            },
            {
              weekIndex: 4,
              remainingCapacityPct: 10,
              quotedRateCents: 4_200,
            },
          ],
          { nextWeekWithCapacity: 3 },
        ),
        combineHarvest: quote([
          {
            weekIndex: 2,
            remainingCapacityPct: 20,
            quotedRateCents: 8_000,
          },
        ]),
      },
    };
    const rows = contractorQuoteTable(view);
    expect(rows.map((row) => row.service)).toEqual([
      'spraying',
      'combineHarvest',
    ]);
    expect(rows[0]?.weeks[0]).toEqual({
      weekIndex: 2,
      startDay: 15,
      rateCentsPerAcre: 5_000,
      remainingCapacityPct: 40,
      crewDays: 4,
    });
    expect(rows[0]?.cheapestWeek).toBe(3);
    expect(rows[0]?.nextWeekWithCapacity).toBe(3);
    expect(rows[1]?.cheapestWeek).toBe(2);
    expect(rows[1]?.nextWeekWithCapacity).toBeUndefined();
    expect(contractorQuoteTable(undefined)).toEqual([]);
  });
});

describe('contractor capacity days', () => {
  test('marks booked days and open capacity days', () => {
    const view: ContractorDeskView = {
      bookings: [
        {
          id: 'B-1',
          kind: 'contractorBooking',
          dueDay: 16,
          dueYearIndex: 0,
          amountCents: 1_000,
          weekIndex: 2,
          status: 'booked',
        },
        {
          id: 'B-2',
          kind: 'contractorBooking',
          dueDay: 23,
          dueYearIndex: 0,
          amountCents: 0,
          weekIndex: 3,
          status: 'cancelled',
        },
      ],
      npcContractorCapacityPct: 0,
      bookingsRemainingCapacityPct: 0,
      quotes: {
        spraying: quote([
          { weekIndex: 0, remainingCapacityPct: 50, quotedRateCents: 1_000 },
        ]),
      },
    };
    const days = contractorCapacityDays(view, 1, 28);
    expect(days).toHaveLength(28);
    expect(days[0]?.marker).toBe('open');
    expect(days[0]?.tone).toBe('success');
    expect(days[6]?.marker).toBe('open');
    expect(days[7]?.marker).toBeUndefined();
    expect(days[14]?.marker).toBe('booked');
    expect(days[14]?.tone).toBe('danger');
    expect(days[20]?.marker).toBe('booked');
    expect(days[21]?.marker).toBeUndefined();
    expect(contractorCapacityDays(undefined, 1)).toEqual([]);
  });
});

describe('worker roster', () => {
  test('flags injuries, illness and leave', () => {
    const roster = workerRoster([
      {
        workerId: 'W-1',
        name: 'Alex',
        role: 'operator',
        skill: 3.5,
        wageCentsPerHour: 1_800,
        fatigue: 20,
        injured: true,
      },
      { id: 'W-2', ill: true, timeOffDays: 2, fatigue: 80 },
    ]);
    expect(roster[0]?.id).toBe('W-1');
    expect(roster[0]?.role).toBe('operator');
    expect(roster[0]?.skill).toBe(3.5);
    expect(roster[0]?.flags).toEqual(['injured']);
    expect(roster[1]?.name).toBe('W-2');
    expect(roster[1]?.flags).toEqual(['ill', 'leave 2d']);
    expect(roster[1]?.wageCentsPerHour).toBe(0);
  });
});

describe('onboarding note', () => {
  test('is absent without an employment or start day', () => {
    expect(onboardingNote({ name: 'Alex' })).toBeUndefined();
  });

  test('counts down the 14-day ramp from a start day', () => {
    expect(onboardingNote({ hiredDay: 5 }, 5)).toBe(
      'ramping up for 14 more days',
    );
    expect(onboardingNote({ hiredDay: 5 }, 8)).toBe(
      'ramping up for 11 more days',
    );
    expect(onboardingNote({ hiredDay: 5 }, 19)).toBeUndefined();
    expect(onboardingNote({ onboardingDaysLeft: 3 })).toBe(
      'ramping up for 3 more days',
    );
  });
});

describe('task queue', () => {
  test('keeps task and duty records and maps queue fields', () => {
    const records: EntityRecordView[] = [
      {
        kind: 'taskAssignment',
        id: 'T-1',
        fields: {
          status: 'accepted',
          workerId: 'W-1',
          dueDay: 12,
          daysLeft: 2,
          priority: 'high',
        },
      },
      { kind: 'standingDuty', id: 'D-1', fields: { status: 'open' } },
      { kind: 'worker', id: 'W-1', fields: { role: 'hand' } },
      { kind: 'delegation', id: 'G-1' },
    ];
    const queue = taskQueue(records);
    expect(queue.map((row) => row.id)).toEqual(['T-1', 'D-1', 'G-1']);
    expect(queue[0]).toEqual({
      id: 'T-1',
      kind: 'taskAssignment',
      status: 'accepted',
      workerId: 'W-1',
      dueDay: 12,
      daysLeft: 2,
      priority: 'high',
    });
    expect(queue[1]?.workerId).toBeUndefined();
  });
});

describe('absence hints', () => {
  test('lists open tasks of absent workers as reassignable', () => {
    const roster = workerRoster([
      { workerId: 'W-1', name: 'Alex', injured: true },
      { workerId: 'W-2', name: 'Blake' },
      { workerId: 'W-3', name: 'Casey', timeOffDays: 2 },
    ]);
    const tasks = taskQueue([
      {
        kind: 'taskAssignment',
        id: 'T-1',
        fields: { workerId: 'W-1', status: 'accepted', dueDay: 9 },
      },
      {
        kind: 'taskAssignment',
        id: 'T-2',
        fields: { workerId: 'W-1', status: 'verified' },
      },
      {
        kind: 'taskAssignment',
        id: 'T-3',
        fields: { workerId: 'W-2', status: 'accepted' },
      },
      {
        kind: 'taskAssignment',
        id: 'T-4',
        fields: { workerId: 'W-3', status: 'accepted' },
      },
    ]);
    const hints = absenceHints(roster, tasks);
    expect(hints).toHaveLength(2);
    expect(hints[0]).toMatchObject({
      workerId: 'W-1',
      workerName: 'Alex',
      reason: 'injured',
      taskId: 'T-1',
      dueDay: 9,
      reassignable: true,
    });
    expect(hints[1]?.reason).toBe('leave 2d');
    expect(absenceHints(roster, taskQueue([]))).toEqual([]);
  });
});

describe('crew hierarchy', () => {
  test('orders owner, manager, foreman, specialist and crew', () => {
    const hierarchy = crewHierarchy([
      { workerId: 'W-1', name: 'Avery', role: 'Owner' },
      { workerId: 'W-2', name: 'Blake', role: 'farm manager' },
      { workerId: 'W-3', name: 'Casey', role: 'Foreman' },
      { workerId: 'W-4', name: 'Drew', role: 'equipment specialist' },
      { workerId: 'W-5', name: 'Emery', role: 'operator' },
      { workerId: 'W-6', name: 'Fin', role: 'mystery hand' },
    ]);
    expect(hierarchy.map((level) => level.level)).toEqual([
      'owner',
      'manager',
      'foreman',
      'specialist',
      'crew',
    ]);
    expect(hierarchy[0]?.workers.map((worker) => worker.workerId)).toEqual([
      'W-1',
    ]);
    expect(hierarchy[1]?.workers.map((worker) => worker.workerId)).toEqual([
      'W-2',
    ]);
    expect(hierarchy[2]?.workers.map((worker) => worker.workerId)).toEqual([
      'W-3',
    ]);
    expect(hierarchy[3]?.workers.map((worker) => worker.workerId)).toEqual([
      'W-4',
    ]);
    expect(hierarchy[4]?.workers.map((worker) => worker.workerId)).toEqual([
      'W-5',
      'W-6',
    ]);
  });

  test('returns every level empty for no workers', () => {
    const hierarchy = crewHierarchy([]);
    expect(hierarchy).toHaveLength(5);
    expect(hierarchy.every((level) => level.workers.length === 0)).toBe(true);
  });

  test('falls back to crew for malformed workers', () => {
    const hierarchy = crewHierarchy([null, 7, 'nope', {}, { role: 9 }]);
    expect(hierarchy[4]?.workers.map((worker) => worker.workerId)).toEqual([
      'worker-1',
      'worker-2',
      'worker-3',
      'worker-4',
      'worker-5',
    ]);
    expect(hierarchy[4]?.workers[0]).toEqual({
      workerId: 'worker-1',
      name: 'worker-1',
      role: 'worker',
    });
  });
});

describe('coverage gaps', () => {
  test('reports injury, illness, time off, fatigue and morale with thresholds', () => {
    const gaps = coverageGaps([
      {
        workerId: 'W-1',
        name: 'Alex',
        injured: true,
        ill: true,
        timeOffDays: 2,
        fatigue: 85,
        morale: 25,
      },
      {
        workerId: 'W-2',
        name: 'Blake',
        fatigue: FATIGUE_GAP_THRESHOLD,
        morale: LOW_MORALE_GAP_THRESHOLD,
      },
    ]);
    expect(gaps.map((gap) => `${gap.workerId}:${gap.reason}`)).toEqual([
      'W-1:injured',
      'W-1:ill',
      'W-1:time-off',
      'W-1:fatigued',
      'W-1:low-morale',
    ]);
    expect(gaps[2]?.detail).toBe('2 days off');
    expect(gaps[3]?.detail).toContain(String(FATIGUE_GAP_THRESHOLD));
    expect(gaps[4]?.detail).toContain(String(LOW_MORALE_GAP_THRESHOLD));
  });

  test('is empty for no workers or healthy workers', () => {
    expect(coverageGaps([])).toEqual([]);
    expect(
      coverageGaps([
        { workerId: 'W-1', fatigue: 10, morale: 80, timeOffDays: 0 },
      ]),
    ).toEqual([]);
  });

  test('ignores malformed values', () => {
    const gaps = coverageGaps([
      null,
      { fatigue: Number.NaN, morale: 'low', timeOffDays: -2 },
      { injury: { kind: 'sprain', severity: 'serious', daysRemaining: 3 } },
    ]);
    expect(gaps).toHaveLength(1);
    expect(gaps[0]).toMatchObject({ workerId: 'worker-3', reason: 'injured' });
    expect(gaps[0]?.detail).toContain('sprain');
  });
});

describe('payroll board', () => {
  test('sorts hourly rates and counts roles', () => {
    const board = payrollBoard([
      {
        workerId: 'W-1',
        name: 'Alex',
        role: 'operator',
        wageCentsPerHour: 2_000,
      },
      {
        workerId: 'W-2',
        name: 'Blake',
        role: 'field',
        wageCentsPerHour: 1_500,
      },
      {
        workerId: 'W-3',
        name: 'Casey',
        role: 'operator',
        wageCentsPerHour: 2_000,
      },
    ]);
    expect(board.rows.map((row) => row.workerId)).toEqual([
      'W-2',
      'W-1',
      'W-3',
    ]);
    expect(board.headcount).toBe(3);
    expect(board.roleCounts).toEqual([
      { role: 'operator', count: 2 },
      { role: 'field', count: 1 },
    ]);
    expect(board).not.toHaveProperty('weeklyCostCents');
  });

  test('is empty with no workers', () => {
    expect(payrollBoard([])).toEqual({
      rows: [],
      headcount: 0,
      roleCounts: [],
    });
  });

  test('defaults malformed wages and identities', () => {
    const board = payrollBoard([
      null,
      { workerId: 'W-9', wageCentsPerHour: 'lots' },
      { id: 'W-8', wageCentsPerHour: 1_000 },
    ]);
    expect(board.rows.map((row) => row.wageCentsPerHour)).toEqual([
      0, 0, 1_000,
    ]);
    expect(board.rows[2]?.workerId).toBe('W-8');
    expect(board.rows.every((row) => row.role === 'worker')).toBe(true);
    expect(board.roleCounts).toEqual([{ role: 'worker', count: 3 }]);
  });
});

describe('certification ledger', () => {
  test('sorts and dedupes certifications per certified worker', () => {
    const ledger = certificationLedger([
      {
        workerId: 'W-1',
        name: 'Alex',
        certifications: ['spray', 'cdl', 'spray'],
      },
      { workerId: 'W-2', name: 'Blake', certifications: [] },
      { workerId: 'W-3', name: 'Casey', certifications: ['first-aid'] },
    ]);
    expect(ledger.map((row) => row.workerId)).toEqual(['W-1', 'W-3']);
    expect(ledger[0]?.certifications).toEqual(['cdl', 'spray']);
  });

  test('is empty without certifications', () => {
    expect(certificationLedger([])).toEqual([]);
    expect(certificationLedger([{ workerId: 'W-1' }])).toEqual([]);
  });

  test('normalizes malformed certification lists', () => {
    const ledger = certificationLedger([
      null,
      { workerId: 'W-2', certifications: ['x', 4, '', 'x'] },
      { workerId: 'W-3', certifications: 'cdl' },
      { workerId: 'W-4', certifications: { nope: true } },
    ]);
    expect(ledger.map((row) => row.workerId)).toEqual(['W-2', 'W-3']);
    expect(ledger[0]?.certifications).toEqual(['x']);
    expect(ledger[1]?.certifications).toEqual(['cdl']);
  });
});

describe('training progress', () => {
  test('publishes certifications and exam fields only when present', () => {
    expect(trainingProgress({})).toBeUndefined();
    expect(
      trainingProgress({
        certifications: ['spray_license', 'cdl'],
        certAttempts: 2,
        nextAttemptDay: 30,
        nextAttemptYearIndex: 1,
        training: { daysCompleted: 4 },
      }),
    ).toEqual({
      certifications: ['spray_license', 'cdl'],
      certAttempts: 2,
      nextAttemptDay: 30,
      nextAttemptYearIndex: 1,
      trainingDays: 4,
    });
    expect(trainingProgress({ certifications: ['cdl'] })).toEqual({
      certifications: ['cdl'],
    });
  });
});
