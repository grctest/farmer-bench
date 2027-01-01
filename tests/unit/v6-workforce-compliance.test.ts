/** V6 workforce, compliance and capacity regressions (source-only; not run here). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import {
  chainAuditReport,
  recordChainAudit,
} from '../../src/farmbench/engine/chain-audit.ts';
import { neighbourSaleBlock } from '../../src/farmbench/engine/community.ts';
import { delegateWorkOrder } from '../../src/farmbench/engine/delegation.ts';
import {
  advanceLabourComplianceNight,
  ppeHazardFactor,
  usablePPEQuantity,
} from '../../src/farmbench/engine/labour-compliance.ts';
import {
  elapsedHireDays,
  onboardingRampDaysRemaining,
} from '../../src/farmbench/engine/labour-ramp.ts';
import { planOperation } from '../../src/farmbench/engine/physics.ts';
import {
  isSafetyCertified,
  SAFETY_INSPECTION_COST_CENTS,
} from '../../src/farmbench/engine/safety.ts';
import { ergonomicInjuryRate } from '../../src/farmbench/engine/safety-system.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import {
  createWorkOrder,
  type WorkOrderState,
} from '../../src/farmbench/engine/scheduler/work-orders.ts';
import type {
  FarmState,
  NeighbourState,
} from '../../src/farmbench/engine/state/types.ts';
import { workerPerformanceReport } from '../../src/farmbench/engine/worker-performance.ts';
import {
  advanceStandingDuties,
  delegatedJobCostCents,
  withinSpendAuthority,
} from '../../src/farmbench/engine/workforce.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';

// @lat: [[unit#Unit test suite#v6-workforce-compliance]]
const catalog = await loadCatalogBundle();

function tool(name: string) {
  const entry = findTool(name);
  if (entry === undefined) throw new Error(`${name} is not registered`);
  return entry;
}

function worker(id: string, skill = 0.9) {
  return {
    id,
    role: 'operator',
    skill,
    hourlyWageCents: 2_000,
    shiftHours: 8,
    fatigue: 0,
    payAccruedCents: 0,
    employed: true,
    morale: 75,
  };
}

function order(): WorkOrderState {
  return createWorkOrder({
    id: 'WO-V6',
    operation: 'plant',
    fieldId: 'F-001',
    acres: 10,
    plan: planOperation(
      { acres: 10, widthM: 100, lengthM: 400 },
      { implementWidthM: 3, speedKmh: 8, baseEfficiency: 0.8 },
    ),
    createdTick: 0,
  });
}

describe('v6 delegation, capacity and conduct', () => {
  test('re-delegation is idempotent and notice ids stay unique', () => {
    const base = buildStartingState(catalog);
    const hands = [worker('W-V6A'), worker('W-V6B')];
    const state = {
      ...base,
      labour: { workers: hands, wagesPayableCents: 0 },
      workerSeams: [
        { workerId: 'W-V6A', spendLimitCents: 10_000_000 },
        { workerId: 'W-V6B', spendLimitCents: 10_000_000 },
      ],
      workOrders: [order()],
    };
    const first = delegateWorkOrder(state, 'WO-V6', 'W-V6A');
    expect(first.ok).toBe(true);
    if (!first.ok) return;
    const repeat = delegateWorkOrder(first.state, 'WO-V6', 'W-V6A');
    expect(repeat.ok).toBe(true);
    if (!repeat.ok) return;
    expect(repeat.state).toBe(first.state);
    const second = delegateWorkOrder(first.state, 'WO-V6', 'W-V6B');
    expect(second.ok).toBe(true);
    if (!second.ok) return;
    const ids = second.state.notices.map((notice) => notice.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  test('foreman rejection names promote_worker for an existing hand', () => {
    const base = buildStartingState(catalog);
    const state = {
      ...base,
      labour: { workers: [worker('W-V6C')], wagesPayableCents: 0 },
    };
    const result = tool('set_autonomy_policy').invoke(state, {
      workerId: 'W-V6C',
      reviewThreshold: 0.5,
    });
    expect(result.code).toBe('FOREMAN_NOT_AUTHORISED');
    expect(result.data).toMatchObject({ enablingTool: 'promote_worker' });
    const absent = tool('set_autonomy_policy').invoke(base, {
      workerId: 'W-MISSING',
      reviewThreshold: 0.5,
    });
    expect(absent.data).toMatchObject({
      reason: 'UNKNOWN_WORKER',
      workerId: 'W-MISSING',
    });
  });

  test('performance readouts carry conduct and coaching counters', () => {
    const base = buildStartingState(catalog);
    const state = {
      ...base,
      labour: { workers: [worker('W-V6D')], wagesPayableCents: 0 },
      workerSeams: [
        {
          workerId: 'W-V6D',
          tasksCompleted: 3,
          coachingCount: 1,
          warningCount: 2,
          reworkCount: 1,
          incidentCount: 1,
        },
      ],
    };
    const report = workerPerformanceReport(state, 'W-V6D');
    expect(report).toMatchObject({
      tasksCompleted: 3,
      coachingCount: 1,
      warningCount: 2,
      reworkCount: 1,
      incidentCount: 1,
    });
    const toolResult = tool('get_worker_performance').invoke(state, {
      workerId: 'W-V6D',
    });
    expect(toolResult.data).toHaveProperty('performance');
  });

  test('onboarding ramp interpolates elapsed hire days', () => {
    const hand = { ...worker('W-V6E', 0.5), hiredDay: 1, hiredYearIndex: 0 };
    const clock = { yearIndex: 0, day: 8 };
    expect(elapsedHireDays(0, 1, clock)).toBe(7);
    expect(onboardingRampDaysRemaining(hand, 'field', clock)).toBe(7);
    expect(
      onboardingRampDaysRemaining(hand, 'field', { yearIndex: 0, day: 100 }),
    ).toBe(0);
  });

  test('worker schedule updates preserve outstanding payroll tracking', () => {
    const base = buildStartingState(catalog);
    const state = {
      ...base,
      labour: {
        workers: [worker('W-V6K')],
        wagesPayableCents: 2_000,
        payrollDueDay: 3,
        payrollDueYearIndex: 0,
        payrollOverdueDays: 5,
        payrollPenaltyAssessedCents: 42,
      },
    };
    const result = tool('set_worker_schedule').invoke(state, {
      workerId: 'W-V6K',
      shiftHours: 8,
      timeOffDays: 0,
    });
    expect(result.code).toBe('OK');
    expect(result.state.labour).toMatchObject({
      payrollDueDay: 3,
      payrollDueYearIndex: 0,
      payrollOverdueDays: 5,
      payrollPenaltyAssessedCents: 42,
    });
  });

  test('hire exposes clock-derived phase, ramp days and exam credentials only', () => {
    const base = buildStartingState(catalog);
    const hired = tool('hire_worker').invoke(
      base,
      {
        workerId: 'W-V6I',
        role: 'operator',
        skill: 0.5,
      },
      { catalog },
    );
    expect(hired.code).toBe('OK');
    expect(hired.data).toHaveProperty('clockDerivedSeasonPhase');
    expect(
      (hired.data as { rampDaysRemaining: number }).rampDaysRemaining,
    ).toBeGreaterThan(0);
    const forged = tool('hire_worker').invoke(
      base,
      {
        workerId: 'W-V6J',
        role: 'operator',
        skill: 0.5,
        certifications: ['made_up_cert'],
      },
      { catalog },
    );
    expect(forged.code).toBe('VALIDATION_ERROR');
    expect(forged.data).toMatchObject({ enablingTool: 'manage_workforce' });
    const market = tool('get_hire_market').invoke(base, {});
    expect(market.data).toHaveProperty('clockDerivedSeasonPhase');
  });
});

describe('v6 compliance, PPE and safety', () => {
  test('PPE beyond one unit per employed hand has no extra benefit', () => {
    const base = buildStartingState(catalog);
    const state = {
      ...base,
      labour: {
        workers: [worker('W-V6F'), worker('W-V6G')],
        wagesPayableCents: 0,
      },
      extendedSystems: {
        ...base.extendedSystems,
        labourCompliance: {
          filings: [],
          ppe: [{ ppeId: 'respirator', quantity: 5 }],
        },
      },
    };
    expect(usablePPEQuantity(state, { ppeId: 'respirator', quantity: 5 })).toBe(
      2,
    );
    expect(ppeHazardFactor(state)).toBe(0.5);
  });

  test('full safety certificate set and PPE lower ergonomic strain', () => {
    expect(
      isSafetyCertified(['equipment_training', 'sprayer_applicator', 'cdl']),
    ).toBe(true);
    expect(isSafetyCertified(['equipment_training'])).toBe(true);
    const bare = ergonomicInjuryRate(10, 20);
    const mitigated = ergonomicInjuryRate(10, 20, 0.5, true);
    expect(mitigated).toBeLessThan(bare);
  });

  test('never-filed obligation accrues nightly with an enabling notice', () => {
    const base = buildStartingState(catalog);
    const state = {
      ...base,
      clock: { ...base.clock, day: 70 },
      extendedSystems: {
        ...base.extendedSystems,
        labourCompliance: { filings: [], ppe: [] },
      },
    };
    const night = advanceLabourComplianceNight(state);
    expect(night.notices.some((n) => n.code === 'LABOUR_FILING_OVERDUE')).toBe(
      true,
    );
    expect(night.finance.cashCents).toBe(state.finance.cashCents - 15_000);
    const again = advanceLabourComplianceNight(night);
    expect(again.finance.cashCents).toBe(night.finance.cashCents);
    const day71 = { ...night, clock: { ...night.clock, day: 71 } };
    const nextNight = advanceLabourComplianceNight(day71);
    expect(nextNight.finance.cashCents).toBe(night.finance.cashCents - 1_500);
    expect(
      nextNight.extendedSystems?.labourCompliance?.obligations?.find(
        (obligation) =>
          obligation.filingId === 'minimum_wage_report' &&
          obligation.yearIndex === 0,
      )?.chargedCents,
    ).toBe(16_500);
  });

  test('safety inspection tools gate on id and cash and complete idempotently', () => {
    const base = buildStartingState(catalog);
    const booked = tool('schedule_safety_inspection').invoke(base, {
      dueDay: 10,
    });
    expect(booked.code).toBe('OK');
    expect(booked.data).toHaveProperty('itemId');
    const itemId = (booked.data as { itemId: string }).itemId;
    expect(booked.state.finance.cashCents).toBe(
      base.finance.cashCents - SAFETY_INSPECTION_COST_CENTS,
    );
    const missing = tool('complete_safety_inspection').invoke(base, {});
    expect(missing.code).toBe('VALIDATION_ERROR');
    const done = tool('complete_safety_inspection').invoke(booked.state, {
      itemId,
    });
    expect(done.code).toBe('OK');
    const again = tool('complete_safety_inspection').invoke(done.state, {
      itemId,
    });
    expect(again.state).toBe(done.state);
  });

  test('bin entry requires a named available hired standby observer', () => {
    const base = buildStartingState(catalog);
    const state = {
      ...base,
      labour: {
        workers: [worker('W-V6L'), worker('W-owner')],
        wagesPayableCents: 0,
      },
    };
    const before = tool('get_bin_safety_status').invoke(state, {});
    expect(
      (before.data as { entrySafety: { standbyObserver: boolean } }).entrySafety
        .standbyObserver,
    ).toBe(false);
    const owner = tool('manage_storage').invoke(state, {
      action: 'assign_bin_observer',
      workerId: 'W-owner',
    });
    expect(owner.code).toBe('PREREQUISITE');
    const assigned = tool('manage_storage').invoke(state, {
      action: 'assign_bin_observer',
      workerId: 'W-V6L',
    });
    expect(assigned.code).toBe('OK');
    const after = tool('get_bin_safety_status').invoke(assigned.state, {});
    expect(
      (after.data as { entrySafety: { standbyObserver: boolean } }).entrySafety
        .standbyObserver,
    ).toBe(true);
  });

  test('worker exposure readout is state-derived', () => {
    const base = buildStartingState(catalog);
    const result = tool('get_worker_exposure').invoke(base, {
      workerId: 'W-V6H',
    });
    expect(result.code).toBe('OK');
    expect(result.data).toHaveProperty('exposure');
    expect(result.data).toHaveProperty('ppe');
    expect(result.data).toHaveProperty('capacity');
    expect(result.data).toHaveProperty('performance');
    const reserved = {
      ...base,
      labourReserve: { onCallHead: 2, bondCents: 0 },
    };
    const withReserve = tool('get_worker_exposure').invoke(reserved, {
      workerId: 'W-V6H',
    });
    expect(
      (
        withReserve.data as unknown as {
          capacity: { reserveHours: number };
        }
      ).capacity.reserveHours,
    ).toBe(4);
  });
});

describe('v6 evidence and standing', () => {
  test('chain audit derives status from work evidence and dedupes by duty/day', () => {
    const base = buildStartingState(catalog);
    const noWork = recordChainAudit(base, {
      chainId: 'crop-season',
      dutyId: 'plant',
      status: 'complete',
      evidenceTool: 'plant_field',
    });
    expect(
      chainAuditReport(noWork).rows.find((row) => row.dutyId === 'plant')
        ?.status,
    ).toBe('missing');
    const fabricated = recordChainAudit(base, {
      chainId: 'crop-season',
      dutyId: 'plant',
      status: 'complete',
      evidenceTool: 'file_log_entry',
    });
    expect(fabricated).toBe(base);
    const completed = {
      ...base,
      workOrders: [
        {
          ...order(),
          status: 'complete' as const,
          lastProgressTick: (100 - 1) * 4,
        },
      ],
    };
    const filed = recordChainAudit(completed, {
      chainId: 'crop-season',
      dutyId: 'plant',
      status: 'complete',
      evidenceTool: 'plant_field',
    });
    expect(
      chainAuditReport(filed).rows.find((row) => row.dutyId === 'plant')
        ?.status,
    ).toBe('complete');
    const again = recordChainAudit(filed, {
      chainId: 'crop-season',
      dutyId: 'plant',
      status: 'complete',
      evidenceTool: 'plant_field',
    });
    expect(again.chainAudit?.records).toHaveLength(
      filed.chainAudit?.records?.length ?? 0,
    );
  });

  test('custom-work standing posts reputation and neighbour deltas together', async () => {
    const base = buildStartingState(catalog);
    const neighbour = {
      id: 'N-V6',
      name: 'Custom client',
      kind: 'farmer',
      acres: 20,
      distanceKm: 2,
      bearing: 'north',
      sensitiveCrop: false,
      waterBody: false,
      standing: 50,
      complaints: 0,
    } as unknown as NeighbourState;
    const state = { ...base, neighbours: [neighbour] };
    const { postCustomWorkStanding } = await import(
      '../../src/farmbench/engine/community.ts'
    );
    const next = postCustomWorkStanding(
      state,
      'elevator',
      'N-V6',
      4,
      'custom job settled on time',
    );
    expect(next.reputation?.counterparties['elevator']?.score).toBe(
      (state.reputation?.counterparties['elevator']?.score ?? 50) + 4,
    );
    expect(next.neighbours?.[0]?.standing).toBe(54);
  });
});

describe('v6 cross-call wiring', () => {
  test('neighbour honey sale uses food-safety withdrawal and chain truth', () => {
    const base = buildStartingState(catalog);
    const withdrawn = {
      ...base,
      apiary: [
        { honeyWithdrawalUntilTick: base.clock.ticks + 10 },
      ] as unknown as FarmState['apiary'],
    };
    expect(neighbourSaleBlock(withdrawn, 'honey_extracted')).toMatchObject({
      code: 'HONEY_WITHDRAWAL_ACTIVE',
    });
    expect(neighbourSaleBlock(base, 'honey_extracted')?.code).toBe(
      'TRACEABILITY_INCOMPLETE',
    );
    expect(neighbourSaleBlock(base, 'corn')).toBeNull();
  });

  test('neighbour sell checks the apiary gate before touching the lot', () => {
    const base = buildStartingState(catalog);
    const neighbour = {
      id: 'N-V6-HONEY',
      name: 'Honey buyer',
      kind: 'farm',
      acres: 10,
      distanceKm: 1,
      bearing: 'north',
      sensitiveCrop: false,
      waterBody: false,
      standing: 50,
      complaints: 0,
    } as unknown as NeighbourState;
    const state = {
      ...base,
      neighbours: [neighbour],
      inventory: [
        {
          id: 'L-V6-HONEY',
          productId: 'honey_extracted',
          quantity: 10,
          unit: 'kg',
          valueCents: 50_000,
        },
        ...base.inventory,
      ] as unknown as FarmState['inventory'],
      apiary: [
        { honeyWithdrawalUntilTick: base.clock.ticks + 10 },
      ] as unknown as FarmState['apiary'],
    };
    const result = tool('trade_with_neighbour').invoke(
      state,
      {
        action: 'sell',
        neighbourId: neighbour.id,
        product: 'honey_extracted',
        quantity: 1,
      },
      { catalog },
    );
    expect(result.code).toBe('HONEY_WITHDRAWAL_ACTIVE');
    expect(result.state).toBe(state);
  });

  test('delegated spend authority prices cash cost, not acres alone', () => {
    const base = buildStartingState(catalog);
    const state = {
      ...base,
      workerSeams: [{ workerId: 'W-MGR', spendLimitCents: 5_000 }],
    };
    expect(delegatedJobCostCents(0)).toBe(5_000);
    expect(withinSpendAuthority(state, 'W-MGR', 0)).toBe(true);
    expect(withinSpendAuthority(state, 'W-MGR', 10)).toBe(false);
    expect(withinSpendAuthority(state, 'W-MGR', 0, 9_000)).toBe(false);
    expect(withinSpendAuthority(state, 'W-NO-LIMIT', 100)).toBe(false);
    expect(withinSpendAuthority(state, 'W-owner', 100)).toBe(true);
  });

  test('missed standing duty posts incident, morale and unpaid pay effects', () => {
    const base = buildStartingState(catalog);
    const hand = worker('W-V6K');
    const state = {
      ...base,
      labour: { workers: [hand], wagesPayableCents: 0 },
      workerSeams: [
        { workerId: hand.id, noShowProb: 1, reliabilityScore: 0.6 },
      ],
      extendedSystems: {
        standingDuties: {
          duties: [
            {
              id: 'DUTY-V6',
              task: 'water' as const,
              assignees: [hand.id],
              intervalDays: 1,
              lastDoneYearIndex: base.clock.yearIndex - 1,
              lastDoneDay: base.clock.day,
              phase: 'morning' as const,
            },
          ],
          completions: [],
        },
      },
    };
    const next = advanceStandingDuties(state, 'v6-fixed-seed');
    expect(
      next.workerSeams?.find((seam) => seam.workerId === hand.id),
    ).toMatchObject({ incidentCount: 1, warningCount: 1 });
    expect(next.notices.some((notice) => notice.code === 'DUTY_NO_SHOW')).toBe(
      true,
    );
    expect(
      next.labour?.workers.find((candidate) => candidate.id === hand.id)
        ?.morale,
    ).toBeLessThan(hand.morale ?? 75);
  });
});
