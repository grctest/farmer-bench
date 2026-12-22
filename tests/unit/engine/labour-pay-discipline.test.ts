/** Pay, reliability and season discipline (split from `labour-verification-apiary.test.ts` for the file-size gate). */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { createLaborSystem } from '../../../src/farmbench/engine/labor-system.ts';
import { expectedSeasonErrors } from '../../../src/farmbench/engine/labour-management.ts';
import { planOperation } from '../../../src/farmbench/engine/physics.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  activateWorkOrder,
  createWorkOrder,
  reserveWorkOrder,
} from '../../../src/farmbench/engine/scheduler/work-orders.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  cdlGateForHaul,
  contractorSpecPenaltyCents,
} from '../../../src/farmbench/engine/task-assignments.ts';
import { laborToolEntries } from '../../../src/farmbench/tools/registry/labor.ts';
import { laborPayrollToolEntries } from '../../../src/farmbench/tools/registry/labor-payroll.ts';

const catalog = await loadCatalogBundle();

/** Base state. */
function baseState(): FarmState {
  return buildStartingState(catalog);
}

/** Invoke labor (mirrors the production registry merge). */
const allLaborTools = [...laborToolEntries, ...laborPayrollToolEntries];
function invokeLabor(state: FarmState, name: string, args: unknown) {
  const entry = allLaborTools.find((candidate) => candidate.tool.name === name);
  if (!entry) throw new Error(`missing labor tool ${name}`);
  return entry.tool.invoke(state, args, { catalog });
}

/** A deterministic hand: no-show probability zero, late arrivals possible. */
function hireSteady(
  state: FarmState,
  workerId: string,
  skill: number,
): FarmState {
  const hired = invokeLabor(state, 'hire_worker', {
    workerId,
    role: 'field',
    skill,
    hourlyWageCents: 2000,
    shiftHours: 8,
    reliabilityScore: 0.95,
    noShowProb: 0,
  });
  expect(hired.code).toBe('OK');
  return hired.state;
}

/** Bind an active order so the day tick accrues real worked hours and pay. */
function withActiveOrder(state: FarmState, workerId: string): FarmState {
  const field = state.fields[0];
  const machine = state.machinery.machines[0];
  if (field === undefined || machine === undefined) {
    throw new Error('missing field or machine');
  }
  const plan = planOperation(
    { acres: field.acres, widthM: field.widthM, lengthM: field.lengthM },
    { implementWidthM: 6, speedKmh: 8, baseEfficiency: 0.75 },
  );
  const order = activateWorkOrder(
    reserveWorkOrder(
      createWorkOrder({
        id: 'WO-PAY',
        operation: 'till',
        fieldId: field.id,
        acres: field.acres,
        plan,
        createdTick: state.clock.ticks,
      }),
      machine.machineId,
      workerId,
    ),
    state.clock.ticks,
  );
  return { ...state, workOrders: [order] };
}

/** Hire unreliable. */
function hireUnreliable(
  state: FarmState,
  workerId: string,
  skill: number,
): FarmState {
  const hired = invokeLabor(state, 'hire_worker', {
    workerId,
    role: 'field',
    skill,
    hourlyWageCents: 1600,
    shiftHours: 8,
    reliabilityScore: 0.62,
    noShowProb: 0,
  });
  expect(hired.code).toBe('OK');
  return hired.state;
}

// @lat: [[unit-engine#Engine unit tests#pay, reliability and season discipline]]
describe('pay, reliability and season discipline', () => {
  test('a trained reliable crew beats day-hire churn on error rate', () => {
    const steady = expectedSeasonErrors(
      {
        skill: 1.2,
        reliability: 0.95,
        supervised: true,
        trainingDaysCompleted: 5,
      },
      90,
    );
    const churn = expectedSeasonErrors(
      { skill: 0.4, reliability: 0.62, supervised: false },
      90,
    );
    expect(steady).toBeLessThan(churn);
    expect(churn - steady).toBeGreaterThan(10);
  });

  test('bonuses and raises lift morale so good hands stay through the peak', () => {
    const state = hireSteady(baseState(), 'W-P1', 1.0);
    const moraleBefore =
      state.labour?.workers.find((worker) => worker.id === 'W-P1')?.morale ??
      75;
    const bonused = invokeLabor(state, 'pay_bonus', {
      workerId: 'W-P1',
      bonusCents: 5000,
      raisePct: 5,
    });
    expect(bonused.code).toBe('OK');
    const data = bonused.data as { moraleGain: number; morale: number };
    expect(data.moraleGain).toBeGreaterThan(0);
    expect(data.morale).toBeGreaterThan(moraleBefore);
  });

  test('reliable hands grade good work while churn grades poor', () => {
    let state = hireSteady(baseState(), 'W-P2', 1.5);
    state = hireUnreliable(state, 'W-P3', 0.35);
    const good = invokeLabor(state, 'assign_task', {
      kind: 'fence_patrol',
      workerId: 'W-P2',
      instructionText:
        'Walk the north fence on field F-001 and report every break found.',
      targetId: 'F-001',
    });
    const poor = invokeLabor(good.state, 'assign_task', {
      kind: 'fence_patrol',
      workerId: 'W-P3',
      instructionText:
        'Walk the north fence on field F-001 and report every break found.',
      targetId: 'F-001',
    });
    expect((good.data as { workQuality: string }).workQuality).toBe('good');
    expect((poor.data as { workQuality: string }).workQuality).toBe('poor');
  });

  test('CDL and contractor terms are priced, not rebuilt', () => {
    const local = cdlGateForHaul({
      distanceKm: 10,
      exemptMiles: 150,
      certifications: [],
    });
    expect(local.code).toBe('OK');
    const far = cdlGateForHaul({
      distanceKm: 500,
      exemptMiles: 150,
      certifications: [],
    });
    expect(far.code).toBe('REGULATORY_BLOCK');
    const licensed = cdlGateForHaul({
      distanceKm: 500,
      exemptMiles: 150,
      certifications: ['cdl'],
    });
    expect(licensed.code).toBe('OK');
    expect(contractorSpecPenaltyCents(10000)).toBe(2500);
  });

  test('the on-call roster cannot exceed employed hands', () => {
    const solo = invokeLabor(baseState(), 'set_labour_reserve', {
      onCallHead: 1,
      bondCents: 0,
    });
    expect(solo.code).toBe('VALIDATION_ERROR');
    expect(solo.state.labourReserve).toBeUndefined();
    expect((solo.data as { enablingTool: string }).enablingTool).toBe(
      'hire_worker',
    );
    const staffed = hireSteady(baseState(), 'W-RESERVE', 1.0);
    const ok = invokeLabor(staffed, 'set_labour_reserve', {
      onCallHead: 1,
      bondCents: 0,
    });
    expect(ok.code).toBe('OK');
    expect(ok.state.labourReserve?.onCallHead).toBe(1);
  });

  test('a caller season phase cannot price a hire', () => {
    const hire = (workerId: string, seasonPhase: string) =>
      invokeLabor(baseState(), 'hire_worker', {
        workerId,
        role: 'field',
        hourlyWageCents: 2000,
        shiftHours: 8,
        seasonPhase,
      });
    const plain = hire('W-PHASE-A', 'off');
    const claimed = hire('W-PHASE-B', 'peak');
    expect(plain.code).toBe('OK');
    expect(claimed.code).toBe('OK');
    const quote = (result: typeof plain) =>
      result.data as {
        seasonPhase: string;
        surgeMultiplier: number;
        hiringCostCents: number;
      };
    // The clock-derived phase is the only pricing authority.
    expect(quote(claimed).seasonPhase).toBe(quote(plain).seasonPhase);
    expect(quote(claimed).surgeMultiplier).toBe(quote(plain).surgeMultiplier);
    expect(quote(claimed).hiringCostCents).toBe(quote(plain).hiringCostCents);
    expect(
      (claimed.data as { ignoredArgs?: Record<string, unknown> }).ignoredArgs,
    ).toMatchObject({ seasonPhase: 'peak' });
  });

  test('a bare hire is bounded by the seeded market skill ceiling', () => {
    const hireAt = (workerId: string, skill?: number) =>
      invokeLabor(baseState(), 'hire_worker', {
        workerId,
        role: 'field',
        hourlyWageCents: 2000,
        shiftHours: 8,
        ...(skill === undefined ? {} : { skill }),
      });
    const bare = hireAt('W-BARE');
    expect(bare.code).toBe('OK');
    const bareSkill =
      bare.state.labour?.workers.find((worker) => worker.id === 'W-BARE')
        ?.skill ?? 0;
    const declared = hireAt('W-CEILING', 2);
    expect(declared.code).toBe('OK');
    const declaredSkill =
      declared.state.labour?.workers.find(
        (worker) => worker.id === 'W-CEILING',
      )?.skill ?? 0;
    // A declared 2.0 is clamped to the same seeded ceiling as the default,
    // and the discarded value is echoed instead of bought.
    expect(declaredSkill).toBe(bareSkill);
    expect(declaredSkill).toBeLessThan(2);
    expect(
      (declared.data as { ignoredArgs?: Record<string, unknown> }).ignoredArgs,
    ).toMatchObject({ skill: 2 });
  });

  test('a no-index hire derives no-show from reliability and echoes the discard', () => {
    const hired = invokeLabor(baseState(), 'hire_worker', {
      workerId: 'W-NOSHOW',
      role: 'field',
      skill: 1,
      hourlyWageCents: 2000,
      shiftHours: 8,
      reliabilityScore: 0.7,
      noShowProb: 0,
    });
    expect(hired.code).toBe('OK');
    const seam = hired.state.workerSeams?.find(
      (entry) => entry.workerId === 'W-NOSHOW',
    );
    expect(seam?.reliabilityScore).toBe(0.7);
    // Attendance risk is derived, never a caller input.
    expect(seam?.noShowProb ?? 0).toBeCloseTo(0.3, 6);
    expect(
      (hired.data as { ignoredArgs?: Record<string, unknown> }).ignoredArgs,
    ).toMatchObject({ noShowProb: 0 });
  });

  test('a weather-paused order pays no standby wages, an active one does', () => {
    const hired = hireSteady(baseState(), 'W-PAY2', 1.0);
    const active = withActiveOrder(hired, 'W-PAY2');
    const labor = createLaborSystem();
    const accruedAfter = (state: FarmState): number => {
      const day = {
        ...state,
        clock: { ...state.clock, phase: 'morning' as const },
      };
      const after = labor.run(day, {
        completedClock: day.clock,
        seed: 'weather-pause',
      });
      return (
        after.labour?.workers.find((worker) => worker.id === 'W-PAY2')
          ?.payAccruedCents ?? 0
      );
    };
    expect(accruedAfter(active)).toBeGreaterThan(0);
    // A weather pause releases the operator, so no standby wage accrues.
    const paused: FarmState = {
      ...active,
      workOrders: active.workOrders.map((order) => ({
        ...order,
        status: 'paused_weather' as const,
        pausedReason: 'weather',
      })),
    };
    expect(accruedAfter(paused)).toBe(0);
  });

  test('the night tick ages the wage bill without posting; pay_payroll settles it', () => {
    const hired = withActiveOrder(
      hireSteady(baseState(), 'W-PAY', 1.0),
      'W-PAY',
    );
    const labor = createLaborSystem();
    const day = {
      ...hired,
      clock: { ...hired.clock, phase: 'morning' as const },
    };
    const afterDay = labor.run(day, {
      completedClock: day.clock,
      seed: 'pay-day',
    });
    const accrued =
      afterDay.labour?.workers.find((worker) => worker.id === 'W-PAY')
        ?.payAccruedCents ?? 0;
    expect(accrued).toBeGreaterThan(0);
    const night = {
      ...afterDay,
      clock: { ...afterDay.clock, phase: 'night' as const },
    };
    const cashBefore = night.finance.cashCents;
    const afterNight = labor.run(night, {
      completedClock: night.clock,
      seed: 'pay-night',
    });
    // No auto-posting: the bill settles through pay_payroll, so the
    // deadline/fine acceptance stays reachable (T11).
    expect(afterNight.labour?.wagesPayableCents).toBe(accrued);
    expect(afterNight.finance.cashCents).toBe(cashBefore);
    expect(
      afterNight.notices.some((notice) => notice.code === 'PAYROLL_POSTED'),
    ).toBe(false);
    const paid = invokeLabor(afterNight, 'pay_payroll', {});
    expect(paid.code).toBe('OK');
    expect(paid.data).toMatchObject({
      paidCents: accrued,
      remainingPayableCents: 0,
    });
    const premium =
      (paid.data as { premiumCents?: number } | undefined)?.premiumCents ?? 0;
    expect(paid.state.labour?.wagesPayableCents).toBe(0);
    expect(cashBefore - paid.state.finance.cashCents).toBe(accrued + premium);
  });

  test('pay_payroll clears part of the wage bill to cash on demand', () => {
    const hired = hireSteady(baseState(), 'W-PP', 1.0);
    const payable: FarmState = {
      ...hired,
      labour: {
        workers: hired.labour?.workers ?? [],
        wagesPayableCents: 5000,
      },
    };
    const cashBefore = payable.finance.cashCents;
    const paid = invokeLabor(payable, 'pay_payroll', { amountCents: 2000 });
    expect(paid.code).toBe('OK');
    expect(paid.data).toMatchObject({
      paidCents: 2000,
      remainingPayableCents: 3000,
    });
    expect(paid.state.labour?.wagesPayableCents).toBe(3000);
    const premium =
      (paid.data as { premiumCents?: number } | undefined)?.premiumCents ?? 0;
    expect(cashBefore - paid.state.finance.cashCents).toBe(2000 + premium);
    const empty = invokeLabor(baseState(), 'pay_payroll', {});
    expect(empty.code).toBe('VALIDATION_ERROR');
    const over = invokeLabor(payable, 'pay_payroll', { amountCents: 6000 });
    expect(over.code).toBe('VALIDATION_ERROR');
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(buildStartingState).not.toBeAny();
expectTypeOf(cdlGateForHaul).not.toBeAny();
expectTypeOf(contractorSpecPenaltyCents).not.toBeAny();
expectTypeOf(createLaborSystem).not.toBeAny();
expectTypeOf(expectedSeasonErrors).not.toBeAny();
expectTypeOf(laborPayrollToolEntries).not.toBeAny();
expectTypeOf(laborToolEntries).not.toBeAny();
expectTypeOf(loadCatalogBundle).not.toBeAny();
