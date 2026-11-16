/** Equipment, labour, input market, compliance, safety and owner wellbeing integration. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  compliancePenaltyCents,
  filingDeadlineMet,
} from '../../../src/farmbench/engine/compliance-system.ts';
import {
  buyMachine,
  sellMachine,
} from '../../../src/farmbench/engine/equipment-acquisition.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  bulkDiscountCents,
  inputAvailability,
} from '../../../src/farmbench/engine/input-market.ts';
import { createLaborSystem } from '../../../src/farmbench/engine/labor-system.ts';
import {
  hireWorker,
  resignationRisk,
  setWorkerSchedule,
} from '../../../src/farmbench/engine/labour-management.ts';
import {
  roadWidthAllowed,
  safetyIncidentRate,
} from '../../../src/farmbench/engine/safety-system.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  slipRate,
  wellbeingScore,
} from '../../../src/farmbench/engine/wellbeing-system.ts';

const catalog = await loadCatalogBundle();

// @lat: [[unit-engine#Engine unit tests#extended-systems remaining systems]]
describe('extended-systems remaining systems', () => {
  test('equipment, labour, input market, compliance, safety, wellbeing', async () => {
    const run = await createRun({ seed: 'extended-remaining' });
    const machine = {
      machineId: 'M-9',
      condition: 80,
      engineHours: 0,
      resaleValueCents: 1000,
    };
    const bought = buyMachine(run.state, machine, 1000);
    expect(bought.machinery.machines).toHaveLength(
      run.state.machinery.machines.length + 1,
    );
    const sold = sellMachine(bought, 'M-9', 900);
    expect(sold.machinery.machines).toHaveLength(
      run.state.machinery.machines.length,
    );

    const worker = {
      id: 'W-9',
      role: 'operator',
      skill: 1,
      hourlyWageCents: 2000,
      shiftHours: 8,
      fatigue: 10,
      payAccruedCents: 0,
      employed: true,
    };
    const hired = hireWorker([], worker);
    expect(hired).toHaveLength(1);
    const scheduled = setWorkerSchedule(hired, 'W-9', 10);
    expect(scheduled[0]?.shiftHours).toBe(10);
    expect(resignationRisk(80, true)).toBeGreaterThan(0.8);

    expect(inputAvailability(10, 4, 0.9)).toBe(4);
    expect(bulkDiscountCents(100, 10, 5, 0.1)).toBe(100);
    expect(compliancePenaltyCents(2, 50, 500)).toBe(100);
    expect(filingDeadlineMet(10, 12)).toBe(true);
    expect(safetyIncidentRate(true, 0.1, 20)).toBe(0.06);
    expect(roadWidthAllowed(2.4, 2.5)).toBe(true);
    expect(wellbeingScore(20, 10, 5)).toBeGreaterThan(80);
    expect(slipRate(40, 20)).toBeGreaterThan(0);
  });

  test('finance distress lands on the owner seam at night', () => {
    const labor = createLaborSystem();
    const base = buildStartingState(catalog);
    const stressed = {
      ...base,
      finance: { ...base.finance, cashCents: -100 },
      clock: { ...base.clock, phase: 'night' as const },
    };
    const next = labor.run(stressed, {
      completedClock: stressed.clock,
      seed: 'distress-night',
    });
    expect(next.extendedSystems?.wellbeing?.distress).toBe(50);
    const calm = labor.run(
      { ...base, clock: { ...base.clock, phase: 'night' as const } },
      {
        completedClock: { ...base.clock, phase: 'night' as const },
        seed: 'distress-night',
      },
    );
    expect(calm.extendedSystems?.wellbeing?.distress ?? 0).toBe(0);
  });

  test('an unavailable owner waits out the injury and draws sick pay when covered', () => {
    const labor = createLaborSystem();
    const base = buildStartingState(catalog);
    const injured = {
      ...base,
      clock: { ...base.clock, phase: 'night' as const, day: 10 },
      extendedSystems: {
        ...base.extendedSystems,
        ownerInjury: {
          unavailable: true,
          sinceDay: 3,
          sinceYearIndex: 0,
          waitingDays: 7,
          disabilityEnrolled: true,
          waitingPeriodDays: 7,
          sickPayCentsPerDay: 15000,
        },
      },
    };
    const cashBefore = injured.finance.cashCents;
    const next = labor.run(injured, {
      completedClock: injured.clock,
      seed: 'injury-night',
    });
    expect(next.extendedSystems?.ownerInjury?.unavailable).toBe(true);
    expect(next.extendedSystems?.ownerInjury?.waitingDays).toBe(8);
    expect(next.finance.cashCents - cashBefore).toBe(15000);
    expect(
      next.notices.some((notice) => notice.code === 'OWNER_SICK_PAY'),
    ).toBe(true);
    // Without cover there is no payout, but the wait still accrues.
    const uncovered = {
      ...injured,
      extendedSystems: {
        ...injured.extendedSystems,
        ownerInjury: {
          ...injured.extendedSystems.ownerInjury,
          disabilityEnrolled: false,
        },
      },
    };
    const cashUncovered = uncovered.finance.cashCents;
    const nextUncovered = labor.run(uncovered, {
      completedClock: uncovered.clock,
      seed: 'injury-night',
    });
    expect(nextUncovered.finance.cashCents).toBe(cashUncovered);
    expect(nextUncovered.extendedSystems?.ownerInjury?.waitingDays).toBe(8);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(buildStartingState).not.toBeAny();
expectTypeOf(bulkDiscountCents).not.toBeAny();
expectTypeOf(buyMachine).not.toBeAny();
expectTypeOf(compliancePenaltyCents).not.toBeAny();
expectTypeOf(createLaborSystem).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(filingDeadlineMet).not.toBeAny();
expectTypeOf(hireWorker).not.toBeAny();
expectTypeOf(inputAvailability).not.toBeAny();
expectTypeOf(loadCatalogBundle).not.toBeAny();
expectTypeOf(resignationRisk).not.toBeAny();
expectTypeOf(roadWidthAllowed).not.toBeAny();
expectTypeOf(safetyIncidentRate).not.toBeAny();
expectTypeOf(sellMachine).not.toBeAny();
expectTypeOf(setWorkerSchedule).not.toBeAny();
expectTypeOf(slipRate).not.toBeAny();
expectTypeOf(wellbeingScore).not.toBeAny();
