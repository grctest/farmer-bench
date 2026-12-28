import { describe, expect, test } from 'bun:test';
import type { EntityRecordView } from '../src/api/types.ts';
import {
  absenceHints,
  certificationLedger,
  contractorCapacityDays,
  contractorQuoteTable,
  coverageGaps,
  crewHierarchy,
  DAY_RING_TICK_HOURS,
  dayRing,
  delegationLane,
  delegationLanes,
  FATIGUE_GAP_THRESHOLD,
  fatigueBand,
  LOW_MORALE_GAP_THRESHOLD,
  onboardingNote,
  payrollBoard,
  payrollDeadline,
  payrollHold,
  taskQueue,
  trainingProgress,
  workerReadiness,
  workerRoster,
} from '../src/game/crew-plan.ts';
import type {
  ContractorDeskView,
  ContractorServiceQuoteView,
} from '../src/game/desk-views.ts';

// @lat: [[unit-dashboard-web#Web dashboard tests#crew-plan]]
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
          { nextWeekWithCapacity: 3, peakWeek: 4 },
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
      availableCrewDays: 4,
    });
    expect(rows[0]?.cheapestWeek).toBe(3);
    expect(rows[0]?.nextWeekWithCapacity).toBe(3);
    expect(rows[0]?.peakWeek).toBe(4);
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

  test('groups tasks into the four delegation lanes', () => {
    const rows = taskQueue([
      { kind: 'taskAssignment', id: 'T-legacy', fields: {} },
      {
        kind: 'taskAssignment',
        id: 'T-assigned',
        fields: { status: 'accepted', workerId: 'W-1' },
      },
      {
        kind: 'taskAssignment',
        id: 'T-review',
        fields: {
          status: 'done',
          reviewState: 'unreviewed',
          progressHours: 3,
          requiredHours: 4,
        },
      },
      {
        kind: 'taskAssignment',
        id: 'T-verified',
        fields: { status: 'verified' },
      },
      { kind: 'taskAssignment', id: 'T-failed', fields: { status: 'failed' } },
    ]);
    const laneOf = (index: number) => {
      const row = rows[index];
      if (row === undefined) throw new TypeError(`missing row ${index}`);
      return delegationLane(row);
    };
    expect(laneOf(0)).toBe('queued');
    expect(laneOf(1)).toBe('assigned');
    expect(laneOf(2)).toBe('in-review');
    expect(laneOf(3)).toBe('done');
    expect(laneOf(4)).toBe('done');
    const lanes = delegationLanes(rows);
    expect(lanes.queued.map((row) => row.id)).toEqual(['T-legacy']);
    expect(lanes.assigned.map((row) => row.id)).toEqual(['T-assigned']);
    expect(lanes['in-review'].map((row) => row.id)).toEqual(['T-review']);
    expect(lanes.done.map((row) => row.id)).toEqual(['T-verified', 'T-failed']);
    expect(lanes['in-review'][0]?.reviewState).toBe('unreviewed');
    expect(lanes['in-review'][0]?.progressHours).toBe(3);
    expect(lanes['in-review'][0]?.requiredHours).toBe(4);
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

describe('day ring', () => {
  test('reads published hours and marks the long-day tick', () => {
    const ring = dayRing({
      hoursUsedToday: 6,
      shiftHours: 12,
      hoursBudget: 10,
      overtimeHours: 0,
    });
    expect(ring).toEqual({
      usedHours: 6,
      limitHours: 12,
      usedFraction: 0.5,
      tickFraction: DAY_RING_TICK_HOURS / 12,
      budgetHours: 10,
      overtimeHours: 0,
    });
  });

  test('clamps the fraction and drops the tick at a ten-hour cap', () => {
    expect(dayRing({ hoursUsedToday: 12, shiftHours: 10 })).toEqual({
      usedHours: 12,
      limitHours: 10,
      usedFraction: 1,
    });
  });

  test('returns nothing without published hours', () => {
    expect(dayRing({ shiftHours: 12 })).toBeUndefined();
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

  test('leaves an unpublished wage undefined instead of defaulting to zero', () => {
    const board = payrollBoard([
      null,
      { workerId: 'W-9', wageCentsPerHour: 'lots' },
      { id: 'W-8', wageCentsPerHour: 1_000 },
    ]);
    expect(board.rows.map((row) => row.wageCentsPerHour)).toEqual([
      1_000,
      undefined,
      undefined,
    ]);
    expect(board.rows[0]?.workerId).toBe('W-8');
    expect(board.rows.every((row) => row.role === 'worker')).toBe(true);
    expect(board.roleCounts).toEqual([{ role: 'worker', count: 3 }]);
  });

  test('carries published hours, overtime, accrued and withheld pay', () => {
    const board = payrollBoard([
      {
        workerId: 'W-1',
        name: 'Alex',
        role: 'operator',
        wageCentsPerHour: 2_000,
        hoursUsedToday: 7,
        payAccruedCents: 14_000,
        withheldPayCents: 500,
        payrollOverdueDays: 1,
      },
      {
        workerId: 'W-owner',
        name: 'Owner (you)',
        role: 'owner',
        wageCentsPerHour: 0,
        owner: true,
        hoursUsedToday: 9,
        hoursBudget: 10,
        overtimeHours: 1,
      },
    ]);
    expect(board.rows.map((row) => row.workerId)).toEqual(['W-owner', 'W-1']);
    expect(board.rows[0]).toMatchObject({
      owner: true,
      wageCentsPerHour: 0,
      hoursToday: 9,
      overtimeHours: 1,
    });
    expect(board.rows[1]).toMatchObject({
      owner: false,
      hoursToday: 7,
      payAccruedCents: 14_000,
      withheldPayCents: 500,
      payrollOverdueDays: 1,
    });
    expect(board.rows[1]).not.toHaveProperty('overtimeHours');
  });
});

describe('payroll deadline and withheld pay', () => {
  test('picks the earliest dated payroll deadline and ignores undated rows', () => {
    expect(
      payrollDeadline([
        { kind: 'tax', daysUntil: 2, amountCents: 1 },
        { kind: 'payroll', daysUntil: 5, amountCents: 90_000 },
        {
          kind: 'payroll',
          daysUntil: -1,
          amountCents: 120_000,
          severity: 'critical',
          enablingTool: 'pay_payroll',
        },
        { kind: 'payroll', amountCents: 50_000 },
      ]),
    ).toEqual({
      dueInDays: -1,
      amountCents: 120_000,
      severity: 'critical',
      enablingTool: 'pay_payroll',
    });
  });

  test('has no deadline when the projection publishes none', () => {
    expect(payrollDeadline([])).toBeUndefined();
    expect(payrollDeadline([{ kind: 'payroll' }])).toBeUndefined();
  });

  test('carries the published union-rep hold', () => {
    const row = payrollDeadline([
      {
        kind: 'payroll',
        daysUntil: 3,
        amountCents: 90_000,
        unionHold: {
          code: 'ADVICE_EXPIRED',
          reason: 'union-rep advice is stale; rebook',
          enablingTool: 'manage_consultation',
        },
      },
    ]);
    expect(row?.unionHold).toEqual({
      code: 'ADVICE_EXPIRED',
      reason: 'union-rep advice is stale; rebook',
      enablingTool: 'manage_consultation',
    });
  });

  test('sums withheld and accrued pay and keeps the worst overdue days', () => {
    expect(
      payrollHold([
        {
          withheldPayCents: 1_200,
          payAccruedCents: 8_000,
          payrollOverdueDays: 0,
        },
        {
          withheldPayCents: 300,
          payAccruedCents: 4_000,
          payrollOverdueDays: 2,
        },
        { withheldPayCents: 'nope', payAccruedCents: null },
      ]),
    ).toEqual({ withheldCents: 1_500, accruedCents: 12_000, overdueDays: 2 });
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

describe('worker readiness', () => {
  test('reads published hours, specialty and qualifications', () => {
    const readiness = workerReadiness({
      workerId: 'W-1',
      fatigue: 62,
      specialty: 'stockperson',
      qualifiedOperations: ['harvest', 'haul', 7],
      hoursUsedToday: 6.5,
      shiftHours: 10,
      hoursBudget: 8,
      overtimeHours: 0,
      spanUsed: 3,
      spanLimit: 5,
      noShowProb: 0.12,
      payAccruedCents: 4_200,
    });
    expect(readiness.hoursToday).toBe(6.5);
    expect(readiness.shiftHours).toBe(10);
    expect(readiness.specialty).toBe('stockperson');
    expect(readiness.qualifiedOperations).toEqual(['harvest', 'haul']);
    expect(readiness.spanUsed).toBe(3);
    expect(readiness.spanLimit).toBe(5);
    expect(readiness.noShowProb).toBe(0.12);
    expect(readiness.payAccruedCents).toBe(4_200);
    expect(readiness.fatigueBand).toBe('Tired');
    expect(readiness.owner).toBe(false);
  });

  test('keeps absent fields absent and flags the owner', () => {
    const readiness = workerReadiness({ owner: true, fatigue: 0 });
    expect(readiness.owner).toBe(true);
    expect(readiness.hoursToday).toBeUndefined();
    expect(readiness.specialty).toBeUndefined();
    expect(readiness.qualifiedOperations).toEqual([]);
    expect(readiness.stockChoresQualified).toEqual([]);
    expect(readiness.overdueDutyIds).toEqual([]);
    expect(readiness.blockedCapabilities).toEqual([]);
    expect(readiness.alternatives).toEqual([]);
  });

  test('reads the qualification and duty fields the engine publishes', () => {
    const readiness = workerReadiness({
      workerId: 'W-2',
      fatigue: 30,
      certAttempts: 2,
      nextAttemptDay: 14,
      spendLimitCents: 30_000,
      stockChoresQualified: ['night_check', 'feeding_assist', 4],
      specialtyNote: 'stockperson authority is live',
      dutyCount: 2,
      overdueDutyIds: ['D-1'],
      blockedCapabilities: ['parlour milking'],
      alternatives: ['hire a milker'],
      parlorQualified: true,
      cdlExemptMiles: 25,
      payrollOverdueDays: 3,
      rampDaysRemaining: 5,
      nightExposureCount: 1,
    });
    expect(readiness.certAttempts).toBe(2);
    expect(readiness.nextAttemptDay).toBe(14);
    expect(readiness.spendLimitCents).toBe(30_000);
    expect(readiness.stockChoresQualified).toEqual([
      'night_check',
      'feeding_assist',
    ]);
    expect(readiness.specialtyNote).toBe('stockperson authority is live');
    expect(readiness.dutyCount).toBe(2);
    expect(readiness.overdueDutyIds).toEqual(['D-1']);
    expect(readiness.blockedCapabilities).toEqual(['parlour milking']);
    expect(readiness.alternatives).toEqual(['hire a milker']);
    expect(readiness.parlorQualified).toBe(true);
    expect(readiness.cdlExemptMiles).toBe(25);
    expect(readiness.payrollOverdueDays).toBe(3);
    expect(readiness.rampDaysRemaining).toBe(5);
    expect(readiness.nightExposureCount).toBe(1);
  });

  test('bands fatigue at the card thresholds', () => {
    expect(fatigueBand(0)).toBe('Rested');
    expect(fatigueBand(49)).toBe('Rested');
    expect(fatigueBand(50)).toBe('Tired');
    expect(fatigueBand(79)).toBe('Tired');
    expect(fatigueBand(80)).toBe('Overloaded');
  });
});

describe('owner certification exemption', () => {
  test('reads the published exemption flag and leaves it absent otherwise', () => {
    expect(
      workerReadiness({ owner: true, certificationExempt: true })
        .certificationExempt,
    ).toBe(true);
    expect(workerReadiness({}).certificationExempt).toBeUndefined();
  });
});
