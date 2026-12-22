/** T11 hiring-market crunch, payroll deadlines and workers-comp. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  rngPhaseCoordinate,
  uniform,
} from '../../../src/farmbench/core/rng.ts';
import { bookContractor } from '../../../src/farmbench/engine/contractor-capacity.ts';
import { createFinanceSystem } from '../../../src/farmbench/engine/finance-system.ts';
import { createLaborSystem } from '../../../src/farmbench/engine/labor-system.ts';
import {
  HIRE_MARKET_BASE_COST_CENTS,
  hireMarketCandidate,
  hireMarketPoolSize,
  hireMarketWageAskCents,
  hireSurgeMultiplier,
  hiringCostCents,
  isPeakHirePhase,
  PAYROLL_DEADLINE_DAYS,
  payrollPenaltyCents,
  workersCompClaimCents,
  workersCompFarmCostCents,
  workersCompPremiumCents,
} from '../../../src/farmbench/engine/labour-management.ts';
import { accountBalanceCents } from '../../../src/farmbench/engine/ledger.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import type { TickSystemContext } from '../../../src/farmbench/engine/tick.ts';
import { laborToolEntries } from '../../../src/farmbench/tools/registry/labor.ts';
import { laborPayrollToolEntries } from '../../../src/farmbench/tools/registry/labor-payroll.ts';

const catalog = await loadCatalogBundle();

const SEED = 'chunk-t11-market';

/** Base state. */
function baseState(): FarmState {
  return buildStartingState(catalog);
}

/** Invoke a labor tool (hire/pay/comp share the labor domain). */
function invokeLabor(state: FarmState, name: string, args: unknown) {
  const entry = [...laborToolEntries, ...laborPayrollToolEntries].find(
    (candidate) => candidate.tool.name === name,
  );
  if (!entry) throw new Error(`missing labor tool ${name}`);
  return entry.tool.invoke(state, args, { catalog });
}

/** Hire one hand through the tool. */
function hire(
  state: FarmState,
  workerId: string,
  extra: Record<string, unknown> = {},
) {
  const hired = invokeLabor(state, 'hire_worker', {
    workerId,
    role: 'field',
    skill: 1,
    hourlyWageCents: 2000,
    shiftHours: 8,
    reliabilityScore: 0.85,
    ...extra,
  });
  expect(hired.code).toBe('OK');
  return hired.state;
}

/** Run one Night tick through a single system. */
function nightTick(
  run: (state: FarmState, context: TickSystemContext) => FarmState,
  state: FarmState,
  day: number,
  seed?: string,
): FarmState {
  return run(state, {
    completedClock: { ...state.clock, yearIndex: 0, day, phase: 'night' },
    ...(seed === undefined ? {} : { seed }),
  });
}

/**
 * Deterministic injury-night search: scans a fixed (seed, day) grid for a
 * draw below the injury rate, so the hook test never depends on luck.
 */
function findInjuryNight(
  seedPrefix: string,
  workerId: string,
  rate: number,
  fromDay: number,
): { seed: string; day: number } {
  for (let seedIndex = 0; seedIndex < 64; seedIndex += 1) {
    const seed = `${seedPrefix}-${seedIndex}`;
    for (let day = fromDay; day <= 365; day += 1) {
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
  throw new Error('no injury night found in the scan grid');
}

// @lat: [[unit-engine#Engine unit tests#T11 hiring market: surge bands and pool sizes]]
describe('T11 hiring market: surge bands and pool sizes', () => {
  test('surge bands match the published crunch windows', () => {
    expect(hireSurgeMultiplier('planting')).toBe(1.35);
    expect(hireSurgeMultiplier('harvest')).toBe(1.4);
    expect(hireSurgeMultiplier('calving')).toBe(1.25);
    expect(hireSurgeMultiplier('normal')).toBe(1);
    expect(hireSurgeMultiplier('winter')).toBe(1);
    expect(isPeakHirePhase('planting')).toBe(true);
    expect(isPeakHirePhase('harvest')).toBe(true);
    expect(isPeakHirePhase('calving')).toBe(true);
    expect(isPeakHirePhase('normal')).toBe(false);
  });

  test('pools tighten in the crunch: 12–16 off peak, 6–9 in peak', () => {
    for (let week = 0; week < 16; week += 1) {
      const offPeak = hireMarketPoolSize(SEED, 'normal', week);
      expect(offPeak).toBeGreaterThanOrEqual(12);
      expect(offPeak).toBeLessThanOrEqual(16);
      for (const phase of ['planting', 'harvest', 'calving']) {
        const peak = hireMarketPoolSize(SEED, phase, week);
        expect(peak).toBeGreaterThanOrEqual(6);
        expect(peak).toBeLessThanOrEqual(9);
      }
    }
  });

  test('peak hiring costs more for worse hands', () => {
    const base = HIRE_MARKET_BASE_COST_CENTS;
    expect(hiringCostCents('normal', 0.6)).toBe(base);
    expect(hiringCostCents('normal', 0.98)).toBe(base);
    const peakGood = hiringCostCents('harvest', 0.98);
    const peakBad = hiringCostCents('harvest', 0.6);
    expect(peakGood).toBeGreaterThan(base);
    expect(peakBad).toBeGreaterThan(peakGood);
    expect(peakBad).toBe(Math.round(base * 1.4 * (1 + (0.85 - 0.6) * 0.5)));
    // Wage asks follow the same curve.
    expect(hireMarketWageAskCents(2000, 'harvest', 0.6)).toBeGreaterThan(
      hireMarketWageAskCents(2000, 'harvest', 0.98),
    );
    expect(hireMarketWageAskCents(2000, 'harvest', 0.98)).toBeGreaterThan(
      hireMarketWageAskCents(2000, 'normal', 0.98),
    );
  });

  test('candidates are seeded, banded, and worse in the crunch', () => {
    const first = hireMarketCandidate(SEED, 'harvest', 3, 0);
    expect(hireMarketCandidate(SEED, 'harvest', 3, 0)).toEqual(first);
    expect(first.skill).toBeGreaterThanOrEqual(0.3);
    expect(first.skill).toBeLessThanOrEqual(2);
    expect(first.reliabilityScore).toBeGreaterThanOrEqual(0.6);
    expect(first.reliabilityScore).toBeLessThanOrEqual(0.98);
    expect(first.wageAskCents).toBeGreaterThan(0);
    // Crunch pools skew to lower skill while surge pricing lifts asks.
    let peakSkill = 0;
    let offPeakSkill = 0;
    const slots = 8;
    for (let slot = 0; slot < slots; slot += 1) {
      peakSkill += hireMarketCandidate(SEED, 'harvest', 3, slot).skill;
      offPeakSkill += hireMarketCandidate(SEED, 'normal', 3, slot).skill;
    }
    expect(peakSkill / slots).toBeLessThan(offPeakSkill / slots);
  });
});

// @lat: [[unit-engine#Engine unit tests#T11 hire_worker: caps, bands and comp flag preserved]]
describe('T11 hire_worker: caps, bands and comp flag preserved', () => {
  test('default hire keeps the $50 base and covers comp', () => {
    const hired = invokeLabor(baseState(), 'hire_worker', {
      workerId: 'W-1',
      role: 'field',
      skill: 1,
      hourlyWageCents: 2000,
      shiftHours: 8,
      reliabilityScore: 0.85,
      seasonPhase: 'normal',
    });
    expect(hired.code).toBe('OK');
    expect((hired.data as { hiringCostCents: number }).hiringCostCents).toBe(
      5000,
    );
    expect(
      (hired.data as { workersCompCovered: boolean }).workersCompCovered,
    ).toBe(true);
  });

  test('peak season surges the hiring cost by reliability', () => {
    const cheap = invokeLabor(baseState(), 'hire_worker', {
      workerId: 'W-1',
      role: 'field',
      skill: 0.5,
      hourlyWageCents: 1600,
      shiftHours: 8,
      reliabilityScore: 0.6,
      seasonPhase: 'harvest',
    });
    const dear = invokeLabor(baseState(), 'hire_worker', {
      workerId: 'W-1',
      role: 'field',
      skill: 1.5,
      hourlyWageCents: 2600,
      shiftHours: 8,
      reliabilityScore: 0.98,
      seasonPhase: 'harvest',
    });
    expect(cheap.code).toBe('OK');
    expect(dear.code).toBe('OK');
    const cheapCost = (cheap.data as { hiringCostCents: number })
      .hiringCostCents;
    const dearCost = (dear.data as { hiringCostCents: number }).hiringCostCents;
    expect(cheapCost).toBeGreaterThan(dearCost);
    expect(dearCost).toBeGreaterThan(5000);
  });

  test('10-head cap, wage bands and reliability range are untouched', () => {
    let state = baseState();
    for (let workerIndex = 1; workerIndex <= 10; workerIndex += 1) {
      state = hire(state, `W-${workerIndex}`);
    }
    const over = invokeLabor(state, 'hire_worker', {
      workerId: 'W-11',
      role: 'field',
      skill: 1,
      hourlyWageCents: 2000,
      reliabilityScore: 0.85,
    });
    expect(over.code).toBe('HEADCOUNT_EXCEEDED');
    const band = invokeLabor(baseState(), 'hire_worker', {
      workerId: 'W-1',
      role: 'field',
      skill: 1,
      hourlyWageCents: 99999,
      reliabilityScore: 0.85,
    });
    expect(band.code).toBe('WAGE_OUT_OF_BAND');
    const flaky = invokeLabor(baseState(), 'hire_worker', {
      workerId: 'W-1',
      role: 'field',
      skill: 1,
      hourlyWageCents: 2000,
      reliabilityScore: 0.4,
    });
    expect(flaky.code).toBe('VALIDATION_ERROR');
  });

  test('comp flag toggles per hand; contractors never touch it', () => {
    let state = hire(baseState(), 'W-1');
    const off = invokeLabor(state, 'set_workers_comp', {
      workerId: 'W-1',
      covered: false,
    });
    expect(off.code).toBe('OK');
    state = off.state;
    const seam = state.workerSeams?.find((entry) => entry.workerId === 'W-1');
    expect(seam?.workersCompCovered).toBe(false);
    const contractor = invokeLabor(state, 'set_workers_comp', {
      workerId: 'CONTRACTOR',
      covered: false,
    });
    expect(contractor.code).toBe('VALIDATION_ERROR');
    const unknown = invokeLabor(state, 'set_workers_comp', {
      workerId: 'W-zzz',
      covered: true,
    });
    expect(unknown.code).toBe('UNKNOWN_WORKER');
  });

  test('contractor bookings do not entangle the hired-labour pool', () => {
    const state = hire(baseState(), 'W-1');
    const before = {
      workers: state.labour?.workers.length,
      payable: state.labour?.wagesPayableCents,
      seams: state.workerSeams?.length,
    };
    const booking = bookContractor({
      seed: SEED,
      service: 'spraying',
      weekIndex: 16,
      crewDays: 1,
    });
    expect(typeof booking.ok).toBe('boolean');
    expect(state.labour?.workers.length).toBe(before.workers);
    expect(state.labour?.wagesPayableCents).toBe(before.payable);
    expect(state.workerSeams?.length).toBe(before.seams);
  });
});

// @lat: [[unit-engine#Engine unit tests#T11 payroll deadline: late payroll compounds at Night]]
describe('T11 payroll deadline: late payroll compounds at Night', () => {
  test('penalty is zero on time and convex once overdue', () => {
    expect(PAYROLL_DEADLINE_DAYS).toBe(7);
    expect(payrollPenaltyCents(10000, 0)).toBe(0);
    expect(payrollPenaltyCents(0, 30)).toBe(0);
    const bill = 24000;
    const increments: number[] = [];
    let prior = 0;
    for (let day = 1; day <= 5; day += 1) {
      const cumulative = payrollPenaltyCents(bill, day);
      expect(cumulative).toBeGreaterThan(prior);
      increments.push(cumulative - prior);
      prior = cumulative;
    }
    for (
      let incrementIndex = 1;
      incrementIndex < increments.length;
      incrementIndex += 1
    ) {
      expect(increments[incrementIndex]).toBeGreaterThan(
        increments[incrementIndex - 1] ?? 0,
      );
    }
  });

  test('wage bill ages past the deadline and finance compounds the fine', () => {
    const laborSystem = createLaborSystem();
    const financeSystem = createFinanceSystem();
    let state = hire(baseState(), 'W-1');
    const reserve = invokeLabor(state, 'set_labour_reserve', {
      onCallHead: 2,
      bondCents: 50000,
    });
    expect(reserve.code).toBe('OK');
    state = reserve.state;
    // A real worked wage bill is the precondition for the deadline path; idle
    // hands no longer accrue phantom pay.
    const labour = state.labour;
    if (labour === undefined) throw new Error('missing labour');
    state = { ...state, labour: { ...labour, wagesPayableCents: 24_000 } };

    const fines: number[] = [];
    for (let day = 1; day <= 12; day += 1) {
      // Day-phase accrual (~1h), then the Night settle ages the bill.
      state = laborSystem.run(state, {
        completedClock: { ...state.clock, yearIndex: 0, day, phase: 'morning' },
      });
      state = nightTick(laborSystem.run.bind(laborSystem), state, day);
      state = nightTick(financeSystem.run.bind(financeSystem), state, day);
      fines.push(accountBalanceCents(state.ledger, 'fines'));
    }
    // $20/day × 12 days of 1h accrual.
    expect(state.labour?.wagesPayableCents).toBe(24000);
    expect(state.labour?.payrollOverdueDays).toBe(12 - 1 - 7);
    const expected = payrollPenaltyCents(24000, 4);
    expect(expected).toBeGreaterThan(0);
    expect(accountBalanceCents(state.ledger, 'fines')).toBe(expected);
    // Compounding: the last nightly increments keep growing.
    const last = fines[fines.length - 1] ?? 0;
    const prev = fines[fines.length - 2] ?? 0;
    const older = fines[fines.length - 3] ?? 0;
    expect(last - prev).toBeGreaterThan(prev - older);
    expect(
      state.notices.some((notice) => notice.code === 'PAYROLL_LATE_PENALTY'),
    ).toBe(true);
    // Reserve bond untouched by the penalty path.
    expect(state.labourReserve?.bondCents).toBe(50000);
    expect(state.extendedSystems?.labourManagement?.payrollOverdueDays).toBe(4);
    assertStateInvariants(state);

    // Paying the bill clears the deadline without touching the fine line.
    const paid = invokeLabor(state, 'pay_payroll', {});
    expect(paid.code).toBe('OK');
    state = paid.state;
    expect(state.labour?.wagesPayableCents).toBe(0);
    expect(state.labour?.payrollDueDay).toBeUndefined();
    expect(accountBalanceCents(state.ledger, 'fines')).toBe(expected);
    const wagePostings = state.ledger.postings.filter((posting) =>
      posting.memo.startsWith('Payroll wages paid'),
    );
    expect(wagePostings).toHaveLength(1);
    expect(wagePostings[0]?.entries[0]).toMatchObject({
      accountId: 'labor',
      direction: 'debit',
      amountCents: 24000,
    });
    // Covered premium rides its own insurance line, not the wage line.
    const premiumPostings = state.ledger.postings.filter((posting) =>
      posting.memo.startsWith('Workers-comp premium'),
    );
    expect(premiumPostings).toHaveLength(1);
    expect(premiumPostings[0]?.entries[0]).toMatchObject({
      accountId: 'insurance',
      direction: 'debit',
      amountCents: workersCompPremiumCents(24000),
    });
    assertStateInvariants(state);
  });
});

// @lat: [[unit-engine#Engine unit tests#T11 workers-comp: uncovered claims exceed premium on average]]
describe('T11 workers-comp: uncovered claims exceed premium on average', () => {
  test('claim schedule prices above a week of premium at every band', () => {
    const dailyWages = [12000, 16000, 20000, 25600];
    let claimTotal = 0;
    let premiumTotal = 0;
    for (const daily of dailyWages) {
      const premium = workersCompPremiumCents(daily * 7);
      premiumTotal += premium;
      for (const severity of ['minor', 'major'] as const) {
        const daysLost = severity === 'minor' ? 2 : 4;
        const claim = workersCompClaimCents(severity, daily, daysLost);
        const uncovered = workersCompFarmCostCents(claim, false);
        const covered = workersCompFarmCostCents(claim, true);
        expect(uncovered).toBe(claim);
        expect(uncovered).toBeGreaterThan(premium);
        expect(covered).toBeLessThan(uncovered);
        expect(covered).toBeLessThanOrEqual(5000);
        claimTotal += uncovered;
      }
    }
    expect(claimTotal / premiumTotal).toBeGreaterThan(1);
  });

  test('Night injury hook posts the claim line; bond and wages intact', () => {
    const workerId = 'W-T11';
    const wageCentsPerHour = 2000;
    const fatigue = 60;
    const rate = 0.0002 * (1 + fatigue / 100);
    const injuryNight = findInjuryNight(`${SEED}-injury`, workerId, rate, 1);
    expect(injuryNight.day).toBeGreaterThan(0);

    const runInjuryNight = (covered: boolean) => {
      let state = hire(baseState(), workerId);
      const reserve = invokeLabor(state, 'set_labour_reserve', {
        onCallHead: 2,
        bondCents: 50000,
      });
      state = reserve.state;
      if (!covered) {
        const uncovered = invokeLabor(state, 'set_workers_comp', {
          workerId,
          covered: false,
        });
        expect(uncovered.code).toBe('OK');
        state = uncovered.state;
      }
      const dailyWage = wageCentsPerHour * 8;
      state = {
        ...state,
        labour: {
          workers: (state.labour?.workers ?? []).map((worker) =>
            worker.id === workerId
              ? {
                  ...worker,
                  fatigue,
                  morale: 75,
                  payAccruedCents: dailyWage,
                }
              : worker,
          ),
          wagesPayableCents: state.labour?.wagesPayableCents ?? 0,
        },
      };
      const before = state.ledger.postings.length;
      const laborSystem = createLaborSystem();
      state = nightTick(
        laborSystem.run.bind(laborSystem),
        state,
        injuryNight.day,
        injuryNight.seed,
      );
      return { state, before, dailyWage };
    };

    // Covered: deductible on the insurance line, wages still payable.
    const coveredRun = runInjuryNight(true);
    expect(
      coveredRun.state.notices.some(
        (notice) => notice.code === 'WORKER_INJURY',
      ),
    ).toBe(true);
    const coveredClaim = coveredRun.state.notices.find(
      (notice) => notice.code === 'WORKER_COMP_CLAIM',
    );
    expect(coveredClaim?.message).toContain('(covered)');
    const coveredPosting = coveredRun.state.ledger.postings[coveredRun.before];
    expect(coveredPosting?.memo).toContain('Workers-comp claim');
    expect(coveredPosting?.entries[0]).toMatchObject({
      accountId: 'insurance',
      direction: 'debit',
      amountCents: 5000,
    });
    expect(coveredRun.state.labour?.wagesPayableCents).toBe(
      coveredRun.dailyWage,
    );
    expect(coveredRun.state.labourReserve?.bondCents).toBe(50000);
    expect(
      coveredRun.state.extendedSystems?.labourManagement?.compClaimsCents,
    ).toBe(5000);
    assertStateInvariants(coveredRun.state);

    // Uncovered: the full schedule bills the farm, still off the bond.
    const uncoveredRun = runInjuryNight(false);
    const fullClaim = workersCompClaimCents('minor', uncoveredRun.dailyWage, 2);
    expect(fullClaim).toBeGreaterThan(5000);
    const uncoveredPosting =
      uncoveredRun.state.ledger.postings[uncoveredRun.before];
    expect(uncoveredPosting?.entries[0]).toMatchObject({
      accountId: 'insurance',
      direction: 'debit',
      amountCents: fullClaim,
    });
    expect(uncoveredRun.state.labourReserve?.bondCents).toBe(50000);

    // Day-phase ticks never roll or post the hook.
    const laborSystem = createLaborSystem();
    let dayState = hire(baseState(), workerId);
    dayState = {
      ...dayState,
      labour: {
        workers: (dayState.labour?.workers ?? []).map((worker) =>
          worker.id === workerId
            ? { ...worker, fatigue, payAccruedCents: 8 * wageCentsPerHour }
            : worker,
        ),
        wagesPayableCents: 0,
      },
    };
    const postingsBefore = dayState.ledger.postings.length;
    dayState = laborSystem.run(dayState, {
      completedClock: {
        ...dayState.clock,
        yearIndex: 0,
        day: injuryNight.day,
        phase: 'morning',
      },
    });
    expect(dayState.ledger.postings.length).toBe(postingsBefore);
    expect(
      dayState.notices.some((notice) => notice.code === 'WORKER_COMP_CLAIM'),
    ).toBe(false);
  });
});

// @lat: [[unit-engine#Engine unit tests#T11 four-posting separation with the reserve overtime line]]
describe('T11 four-posting separation with the reserve overtime line', () => {
  test('wages, penalties, comp claims and overtime are distinct lines', () => {
    const workerId = 'W-1';
    const fatigue = 60;
    const rate = 0.0002 * (1 + fatigue / 100);
    const laborSystem = createLaborSystem();
    const financeSystem = createFinanceSystem();
    let state = hire(baseState(), workerId);
    const reserve = invokeLabor(state, 'set_labour_reserve', {
      onCallHead: 2,
      bondCents: 50000,
    });
    expect(reserve.code).toBe('OK');
    state = reserve.state;
    for (let day = 1; day <= 10; day += 1) {
      state = laborSystem.run(state, {
        completedClock: { ...state.clock, yearIndex: 0, day, phase: 'morning' },
      });
      state = nightTick(laborSystem.run.bind(laborSystem), state, day);
      state = nightTick(financeSystem.run.bind(financeSystem), state, day);
    }
    const injuryNight = findInjuryNight(`${SEED}-four`, workerId, rate, 11);
    expect(injuryNight.day).toBeGreaterThan(0);
    state = {
      ...state,
      labour: {
        workers: (state.labour?.workers ?? []).map((worker) =>
          worker.id === workerId
            ? { ...worker, fatigue, payAccruedCents: 16000 }
            : worker,
        ),
        wagesPayableCents: 16_000,
        payrollDueDay: 1,
        payrollDueYearIndex: 0,
        payrollOverdueDays: 3,
      },
    };
    state = nightTick(
      laborSystem.run.bind(laborSystem),
      state,
      injuryNight.day,
      injuryNight.seed,
    );
    expect(
      state.notices.some((notice) => notice.code === 'WORKER_COMP_CLAIM'),
    ).toBe(true);
    state = nightTick(
      financeSystem.run.bind(financeSystem),
      state,
      injuryNight.day,
    );
    const emergency = invokeLabor(state, 'resolve_night_emergency', {
      kind: 'night_calving',
      wageCentsPerHour: 2000,
      hoursNeeded: 0,
    });
    expect(emergency.code).toBe('OK');
    // Caller pricing never buys cover: both are echoed as ignored.
    expect(
      (emergency.data as { ignoredArgs?: Record<string, unknown> })
        .ignoredArgs,
    ).toMatchObject({ wageCentsPerHour: 2000, hoursNeeded: 0 });
    state = emergency.state;
    const memos = state.ledger.postings.map((posting) => posting.memo);
    for (const family of [
      'Hire worker',
      'Payroll late penalty',
      'Workers-comp claim',
      'Night emergency night_calving covered by reserve',
    ]) {
      expect(memos.some((memo) => memo.startsWith(family))).toBe(true);
    }
    const byFamily = (family: string) =>
      state.ledger.postings.filter((posting) =>
        posting.memo.startsWith(family),
      );
    // Four distinct ledger lines, four distinct postings.
    expect(byFamily('Hire worker')).toHaveLength(1);
    expect(byFamily('Payroll late penalty').length).toBeGreaterThan(0);
    expect(byFamily('Workers-comp claim')).toHaveLength(1);
    expect(byFamily('Night emergency night_calving')).toHaveLength(1);
    expect(byFamily('Workers-comp claim')[0]?.entries[0]?.accountId).toBe(
      'insurance',
    );
    expect(byFamily('Payroll late penalty')[0]?.entries[0]?.accountId).toBe(
      'fines',
    );
    const overtime = byFamily('Night emergency night_calving')[0];
    expect(overtime?.entries[0]).toMatchObject({
      accountId: 'labor',
      direction: 'debit',
      amountCents: 9000,
    });
    // The bond moved only by the overtime draw (3h × $20 × 1.5).
    expect(state.labourReserve?.bondCents).toBe(50000 - 9000);
    assertStateInvariants(state);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(HIRE_MARKET_BASE_COST_CENTS).not.toBeAny();
expectTypeOf(PAYROLL_DEADLINE_DAYS).not.toBeAny();
expectTypeOf(accountBalanceCents).not.toBeAny();
expectTypeOf(assertStateInvariants).not.toBeAny();
expectTypeOf(bookContractor).not.toBeAny();
expectTypeOf(buildStartingState).not.toBeAny();
expectTypeOf(createFinanceSystem).not.toBeAny();
expectTypeOf(createLaborSystem).not.toBeAny();
expectTypeOf(hireMarketCandidate).not.toBeAny();
expectTypeOf(hireMarketPoolSize).not.toBeAny();
expectTypeOf(hireMarketWageAskCents).not.toBeAny();
expectTypeOf(hireSurgeMultiplier).not.toBeAny();
expectTypeOf(hiringCostCents).not.toBeAny();
expectTypeOf(isPeakHirePhase).not.toBeAny();
expectTypeOf(laborPayrollToolEntries).not.toBeAny();
expectTypeOf(laborToolEntries).not.toBeAny();
expectTypeOf(loadCatalogBundle).not.toBeAny();
expectTypeOf(payrollPenaltyCents).not.toBeAny();
expectTypeOf(rngPhaseCoordinate).not.toBeAny();
expectTypeOf(uniform).not.toBeAny();
expectTypeOf(workersCompClaimCents).not.toBeAny();
expectTypeOf(workersCompFarmCostCents).not.toBeAny();
expectTypeOf(workersCompPremiumCents).not.toBeAny();
