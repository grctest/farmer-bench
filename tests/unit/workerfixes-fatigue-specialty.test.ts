/** Deduped fatigue/specialty acceptance regressions (field, livestock, spray, milker, machine). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import {
  fatigueGainForHours,
  NIGHT_FATIGUE_RECOVERY_POINTS,
  type WorkerState,
} from '../../src/farmbench/engine/labor.ts';
import { createLaborSystem } from '../../src/farmbench/engine/labor-system.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import { operatorQualifiedForOperation } from '../../src/farmbench/engine/scheduler/index.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import {
  attemptCertification,
  CERT_RETRY_COOLDOWN_DAYS,
  SKILL_REQUIRED_FOR_CARE_TASK,
  setSprayStandingDuty,
  setStandingDuty,
  WORKER_SPECIALTIES,
} from '../../src/farmbench/engine/workforce.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';
import type { ToolInvocationResult } from '../../src/farmbench/tools/registry-types.ts';

// @lat: [[unit#Unit test suite#workerfixes-fatigue-specialty]]
const catalog = await loadCatalogBundle();

function base(): FarmState {
  return buildStartingState(catalog);
}

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
): ToolInvocationResult {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, {
    catalog,
    seed: 'workerfixes-specialty',
  });
}

function hire(
  state: FarmState,
  workerId: string,
  role = 'field',
  skill = 1,
): FarmState {
  const result = invoke('hire_worker', state, { workerId, role, skill });
  expect(result.code).toBe('OK');
  return result.state;
}

function workerWith(
  state: FarmState,
  workerId: string,
  patch: Partial<WorkerState>,
): FarmState {
  return {
    ...state,
    labour: {
      workers: (state.labour?.workers ?? []).map((worker) =>
        worker.id === workerId ? { ...worker, ...patch } : worker,
      ),
      wagesPayableCents: state.labour?.wagesPayableCents ?? 0,
    },
  };
}

function assignSpecialty(
  state: FarmState,
  workerId: string,
  specialty: string,
): FarmState {
  const result = invoke('manage_workforce', state, {
    action: 'specialty',
    workerId,
    specialty,
  });
  expect(result.code).toBe('OK');
  return result.state;
}

/** Installs a working lighting control so night stock chores are gated open. */
function withLighting(state: FarmState): FarmState {
  return {
    ...state,
    extendedSystems: {
      ...state.extendedSystems,
      security: {
        controls: [
          {
            id: 'SEC-yard-lighting',
            siteId: 'yard',
            controlId: 'lighting',
            installedYearIndex: state.clock.yearIndex,
            installedDay: state.clock.day,
            conditionPct: 100,
          },
        ],
        alarms: [],
      },
    },
  };
}

describe('deduped fatigue cycle (FW-02 field, FW-07, FW-09)', () => {
  test('chore fatigue uses the published 8-hour threshold', () => {
    expect(fatigueGainForHours(0)).toBe(0);
    expect(fatigueGainForHours(6)).toBe(0);
    expect(fatigueGainForHours(8)).toBe(0);
    expect(fatigueGainForHours(10)).toBe(10);
    expect(() => fatigueGainForHours(-1)).toThrow(RangeError);
  });

  test('an idle rested night sheds the published fatigue points', () => {
    const baseState = workerWith(hire(base(), 'W-F'), 'W-F', {
      fatigue: 80,
    });
    const night = {
      ...baseState,
      clock: { ...baseState.clock, phase: 'night' as const },
    };
    const next = createLaborSystem().run(night, {
      completedClock: night.clock,
      seed: 'workerfixes-night-recovery',
    });
    expect(
      next.labour?.workers.find((worker) => worker.id === 'W-F')?.fatigue,
    ).toBe(80 - NIGHT_FATIGUE_RECOVERY_POINTS);
  });

  test('a night chore charges the worker, not the owner capability seam', () => {
    const state = withLighting(
      assignSpecialty(
        hire(base(), 'W-N', 'livestock', 1),
        'W-N',
        'stockperson',
      ),
    );
    const result = invoke('assign_task', state, {
      kind: 'night_check',
      workerId: 'W-N',
      targetId: 'H-001',
      hours: 2,
      instructionText: 'Check the stock at dusk and note any lame animal',
      stopRule: 'call the owner if a ewe is down',
    });
    expect(result.code).toBe('OK');
    expect(
      result.state.labour?.workers.find((worker) => worker.id === 'W-N')
        ?.nightWorkExposure,
    ).toBe(1);
    expect(
      result.state.workerSeams?.find((seam) => seam.workerId === 'W-N')
        ?.nightExposureCount,
    ).toBe(1);
  });
});

describe('deduped night-work gate (E06)', () => {
  function nightFatigue(lightningWindow: boolean): number | undefined {
    const hired = withLighting(
      workerWith(hire(base(), 'W-G'), 'W-G', {
        fatigue: 80,
        nightWorkExposure: 1,
      }),
    );
    const night = {
      ...hired,
      clock: { ...hired.clock, phase: 'night' as const },
      extendedSystems: {
        ...hired.extendedSystems,
        workWindow: {
          today: {
            yearIndex: hired.clock.yearIndex,
            day: hired.clock.day,
            smokeIndex: 0,
            lightningWindow,
            restartDelayHours: lightningWindow ? 2 : 0,
          },
        },
      },
    };
    const next = createLaborSystem().run(night, {
      completedClock: night.clock,
      seed: 'workerfixes-night-gate',
    });
    return next.labour?.workers.find((worker) => worker.id === 'W-G')?.fatigue;
  }

  test('an open night-work window still charges the chore fatigue debit', () => {
    expect(nightFatigue(false)).toBe(80 + 5 - NIGHT_FATIGUE_RECOVERY_POINTS);
  });

  test('a closed night-work window withholds the chore fatigue debit', () => {
    expect(nightFatigue(true)).toBe(80 - NIGHT_FATIGUE_RECOVERY_POINTS);
  });
});

describe('deduped care-task skill and specialty gates (LW-02, LW-06)', () => {
  test('health chores require the published skill floor and stockperson specialty', () => {
    const hired = hire(base(), 'W-L', 'livestock', 0.4);
    const tooLow = setStandingDuty(
      hired,
      'vaccinate',
      ['W-L'],
      2,
      hired.clock,
      'H-001',
    );
    expect(tooLow.ok).toBe(false);
    if (!tooLow.ok) expect(tooLow.code).toBe('SKILL_TOO_LOW');
    expect(SKILL_REQUIRED_FOR_CARE_TASK.vaccinate).toBe(0.5);

    const skilled = workerWith(hired, 'W-L', {
      skill: SKILL_REQUIRED_FOR_CARE_TASK.vaccinate ?? 0.5,
    });
    const noSpecialty = setStandingDuty(
      skilled,
      'vaccinate',
      ['W-L'],
      2,
      skilled.clock,
      'H-001',
    );
    expect(noSpecialty.ok).toBe(false);
    if (!noSpecialty.ok) expect(noSpecialty.code).toBe('SPECIALTY_REQUIRED');

    const qualified = assignSpecialty(skilled, 'W-L', 'stockperson');
    const noCert = setStandingDuty(
      qualified,
      'vaccinate',
      ['W-L'],
      2,
      qualified.clock,
      'H-001',
    );
    expect(noCert.ok).toBe(false);
    if (!noCert.ok) expect(noCert.code).toBe('CERT_REQUIRED');

    const certified: FarmState = {
      ...qualified,
      labour: {
        ...(qualified.labour ?? { workers: [], wagesPayableCents: 0 }),
        workers: (qualified.labour?.workers ?? []).map((worker) =>
          worker.id === 'W-L'
            ? { ...worker, certifications: ['vet_assistant'] }
            : worker,
        ),
      },
      extendedSystems: {
        ...qualified.extendedSystems,
        labourCompliance: {
          filings: [],
          ppe: [{ ppeId: 'gloves', quantity: 1 }],
        },
      },
    };
    const booked = setStandingDuty(
      certified,
      'vaccinate',
      ['W-L'],
      2,
      certified.clock,
      'H-001',
    );
    expect(booked.ok).toBe(true);
  });
});

describe('deduped certification retry cooldown (SH-03)', () => {
  test('an early retry is refused before a fee is charged', () => {
    const hired = hire(base(), 'W-C');
    const seamState = {
      ...hired,
      workerSeams: (hired.workerSeams ?? []).map((seam) =>
        seam.workerId === 'W-C'
          ? {
              ...seam,
              certAttempts: 1,
              nextAttemptDay: hired.clock.day + CERT_RETRY_COOLDOWN_DAYS,
              nextAttemptYearIndex: hired.clock.yearIndex,
            }
          : seam,
      ),
    };
    const cashBefore = seamState.finance.cashCents;
    const result = attemptCertification(
      seamState,
      'W-C',
      'sprayer_applicator',
      seamState.clock,
      'workerfixes-cooldown',
    );
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.code).toBe('CERT_RETRY_COOLDOWN');
      expect(result.data?.nextAttemptDay).toBe(
        hired.clock.day + CERT_RETRY_COOLDOWN_DAYS,
      );
    }
    expect(result.state.finance.cashCents).toBe(cashBefore);
  });
});

describe('deduped specialty gates at binding (SP-02, SH-04, MK-01, F-01)', () => {
  test('a stock chore rejects a hand without the matching specialty', () => {
    const state = hire(base(), 'W-S', 'livestock', 1);
    const result = invoke('assign_task', state, {
      kind: 'lambing_watch',
      workerId: 'W-S',
      targetId: 'H-001',
      hours: 2,
      instructionText: 'Watch the lambing pen through the night',
      stopRule: 'call the owner if a ewe is down',
    });
    expect(result.code).toBe('OPERATOR_NOT_QUALIFIED');
    expect(result.state).toBe(state);
  });

  test('spray, milking and machine operations fail closed without their specialty', () => {
    const state = hire(base(), 'W-O', 'operator', 0.7);
    for (const operation of ['spray', 'milking', 'harvest'] as const) {
      expect(operatorQualifiedForOperation(state, 'W-O', operation)).toBe(
        false,
      );
    }
    const milker = assignSpecialty(state, 'W-O', 'milker');
    expect(operatorQualifiedForOperation(milker, 'W-O', 'milking')).toBe(true);
    expect(operatorQualifiedForOperation(milker, 'W-O', 'harvest')).toBe(false);
    expect(WORKER_SPECIALTIES.milker.minSkill).toBe(0.5);
  });

  test('a spray standing duty requires an earned spray_hand specialty', () => {
    const state = hire(base(), 'W-SP', 'field', 0.7);
    const unqualified = setSprayStandingDuty(
      state,
      ['W-SP'],
      2,
      state.clock,
      'F-001',
    );
    expect(unqualified.ok).toBe(false);
    if (!unqualified.ok) expect(unqualified.code).toBe('SPECIALTY_REQUIRED');
  });
});
