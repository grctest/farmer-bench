/** Task instruction discipline (). */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import type { WorkerState } from '../../../src/farmbench/engine/labor.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import {
  overheadReserveHoursForState,
  schedulableCrewSlots,
} from '../../../src/farmbench/engine/scheduler/capacity.ts';
import {
  CONTRACTOR_SPEC_CANCELLATION_PCT,
  contractorSpecPenaltyCents,
  gradeTaskWork,
  isTaskKind,
  mentionsWorkId,
  noShowProbFor,
  planChore,
  reliabilityScoreFor,
  rollTaskAttendance,
  scoreTaskInstruction,
  scoreWorkInstruction,
} from '../../../src/farmbench/engine/task-assignments.ts';
import {
  checkKindForOperation,
  evaluateVerificationCheck,
} from '../../../src/farmbench/engine/verification.ts';

const catalog = await loadCatalogBundle();

/** Worker. */
function worker(overrides: Partial<WorkerState> = {}): WorkerState {
  return {
    id: 'W-7',
    role: 'operator',
    skill: 1,
    hourlyWageCents: 2000,
    shiftHours: 8,
    fatigue: 0,
    payAccruedCents: 0,
    employed: true,
    morale: 75,
    ...overrides,
  };
}

// @lat: [[unit-engine#Engine unit tests#task instruction discipline ()]]
describe('task instruction discipline ()', () => {
  test('precise wording passes; short, targetless or stop-rule-less wording is vague', () => {
    const precise = scoreTaskInstruction({
      instructionText:
        'Night-check H-001 every 2h; if panting, call the vet on 555-0100',
      targetId: 'H-001',
      stopRule: 'call vet on distress',
      kind: 'lambing_watch',
    });
    expect(precise.quality).toBe('specific');
    expect(precise.reasons).toEqual([]);

    expect(
      scoreTaskInstruction({
        instructionText: 'take care of the fields',
        kind: 'water_round',
      }).quality,
    ).toBe('vague');

    const noStop = scoreTaskInstruction({
      instructionText: 'Walk the north transect of F-001 and count weeds',
      targetId: 'F-001',
      kind: 'scouting_transect',
    });
    expect(noStop.quality).toBe('vague');
    expect(noStop.reasons).toContain('no_stop_rule');

    const untargeted = scoreTaskInstruction({
      instructionText: 'Do the full water round before noon today please',
      stopRule: 'call if tank low',
      kind: 'water_round',
    });
    expect(untargeted.quality).toBe('vague');
    expect(untargeted.reasons).toContain('no_target');
  });

  test('work-order wording is scored on its own text', () => {
    expect(scoreWorkInstruction('spray everything').quality).toBe('vague');
    expect(
      scoreWorkInstruction(
        'Apply herbicide-broadleaf at 1.5 L/ac to F-001; stop if wind over 15 mph',
      ).quality,
    ).toBe('specific');
  });

  test('all instruction consumers share the engine scorer', async () => {
    const { scoreDelegationInstruction } = await import(
      '../../../src/farmbench/runner/delegation.ts'
    );
    for (const text of [
      'do it',
      'Run the full water round before noon today',
    ]) {
      const chore = scoreTaskInstruction({
        instructionText: text,
        targetId: 'F-001',
        kind: 'water_round',
      });
      expect(scoreWorkInstruction(text).quality).toBe(chore.quality);
      expect(scoreDelegationInstruction(text)).toBe(chore.quality);
    }
  });

  test('mentionsWorkId spots stable ids', () => {
    expect(mentionsWorkId('check F-001')).toBe(true);
    expect(mentionsWorkId('the back forty')).toBe(false);
  });

  test('isTaskKind gates the chore set', () => {
    expect(isTaskKind('night_check')).toBe(true);
    expect(isTaskKind('spray everything')).toBe(false);
  });
});

// @lat: [[unit-engine#Engine unit tests#planChore bindings ()]]
describe('planChore bindings ()', () => {
  test('rejects unknown chores, unwritten orders, weak skill and unsupervised night stock work', () => {
    const state = buildStartingState(catalog);
    const base = {
      state,
      worker: worker(),
      instructionText: 'Do the full water round on F-001 before noon',
      targetId: 'F-001',
      stopRule: 'call if tank low',
      seed: 'chore-test',
    };
    const unknown = planChore({ ...base, kind: 'spray everything' as never });
    expect(unknown.ok).toBe(false);

    const unwritten = planChore({
      ...base,
      kind: 'water_round',
      instructionText: '  ',
    });
    expect(unwritten.ok).toBe(false);
    if (!unwritten.ok) expect(unwritten.code).toBe('VALIDATION_ERROR');

    const weak = planChore({
      ...base,
      kind: 'scouting_transect',
      worker: worker({ skill: 0.3 }),
    });
    expect(weak.ok).toBe(false);
    if (!weak.ok) expect(weak.code).toBe('INSUFFICIENT_SKILL');

    const unsupervised = planChore({
      ...base,
      kind: 'lambing_watch',
      worker: worker({ skill: 0.7 }),
      instructionText: 'Watch H-001 through the night for lambing signs',
      targetId: 'H-001',
      stopRule: 'call vet on malpresentation',
    });
    expect(unsupervised.ok).toBe(false);
    if (!unsupervised.ok) expect(unsupervised.code).toBe('NEEDS_SUPERVISION');
  });

  test('an injured, ill or exhausted worker cannot be planned onto a chore directly', () => {
    const state = buildStartingState(catalog);
    const base = {
      state,
      kind: 'water_round' as const,
      instructionText: 'Run the full water round on F-001 before noon today',
      targetId: 'F-001',
      stopRule: 'call if tank low',
      seed: 'chore-availability',
    };
    const cases: readonly Partial<WorkerState>[] = [
      { injury: { kind: 'sprain', severity: 'minor', daysRemaining: 2 } },
      { illness: { daysRemaining: 2 } },
      { fatigue: 95 },
    ];
    for (const override of cases) {
      const planned = planChore({ ...base, worker: worker(override) });
      expect(planned.ok).toBe(false);
      if (!planned.ok) {
        expect(planned.code).toBe('OPERATOR_EXHAUSTED');
        expect(planned.data['enablingTool']).toBe('rest_worker');
      }
    }
  });

  test('vague instructions cost 1.5x hours against the same attendance draw', () => {
    const state = buildStartingState(catalog);
    const skilled = worker({ skill: 0.9 });
    const args = {
      state,
      worker: skilled,
      kind: 'water_round' as const,
      hours: 2,
      targetId: 'F-001',
      stopRule: 'call if tank low',
      seed: 'chore-surcharge',
    };
    const precise = planChore({
      ...args,
      instructionText: 'Run the full water round on F-001 before noon today',
    });
    const vague = planChore({ ...args, instructionText: 'water stuff soon' });
    expect(precise.ok).toBe(true);
    expect(vague.ok).toBe(true);
    if (!precise.ok || !vague.ok) throw new Error('chore planning failed');
    // Same seed/day/worker/taskSeq: identical attendance, so the vague
    // multiplier shows up exactly.
    expect(precise.plan.attendance).toBe(vague.plan.attendance);
    expect(vague.plan.instructionQuality).toBe('vague');
    expect(precise.plan.instructionQuality).toBe('specific');
    if (vague.plan.attendance === 'no_show') {
      expect(vague.plan.effectiveHours).toBe(0);
      return;
    }
    const attendanceFactor = vague.plan.attendance === 'late' ? 0.75 : 1;
    expect(vague.plan.effectiveHours).toBeCloseTo(
      precise.plan.effectiveHours * 1.5,
      6,
    );
    expect(vague.plan.effectiveHours).toBeCloseTo(
      2 * 1.5 * attendanceFactor,
      6,
    );
    expect(vague.plan.payCents).toBeGreaterThan(precise.plan.payCents);
    expect(vague.plan.workQuality).not.toBe('good');
  });

  test('overtime beyond shift hours prices at 1.5x', () => {
    const state = buildStartingState(catalog);
    const planned = planChore({
      state,
      worker: worker({ skill: 0.9, shiftHours: 4 }),
      kind: 'records_filing',
      hours: 6,
      instructionText: 'File the scale tickets for F-001 in the farm office',
      targetId: 'F-001',
      stopRule: 'stop at 6pm',
      seed: 'chore-overtime',
    });
    expect(planned.ok).toBe(true);
    if (!planned.ok) throw new Error('chore planning failed');
    if (planned.plan.attendance === 'no_show') return;
    const factor = planned.plan.attendance === 'late' ? 0.75 : 1;
    const eff = 6 * factor;
    const expected = Math.round(
      Math.min(eff, 4) * 2000 + Math.max(0, eff - 4) * 2000 * 1.5,
    );
    expect(planned.plan.payCents).toBe(expected);
  });
});

// @lat: [[unit-engine#Engine unit tests#reliability and no-shows ()]]
describe('reliability and no-shows ()', () => {
  test('attendance rolls are deterministic on the reliability stream', () => {
    expect(
      rollTaskAttendance({
        seed: 's',
        yearIndex: 0,
        day: 1,
        workerId: 'W-1',
        taskSeq: 0,
        noShowProb: 1,
      }),
    ).toBe('no_show');
    expect(
      rollTaskAttendance({
        seed: 's',
        yearIndex: 0,
        day: 1,
        workerId: 'W-1',
        taskSeq: 0,
        noShowProb: 0,
      }),
    ).not.toBe('no_show');
    expect(() =>
      rollTaskAttendance({
        seed: 's',
        yearIndex: 0,
        day: 1,
        workerId: 'W-1',
        taskSeq: 0,
        noShowProb: 2,
      }),
    ).toThrow(RangeError);
  });

  test('seams price cheap-but-unreliable hires honestly', () => {
    const state = buildStartingState(catalog);
    expect(reliabilityScoreFor(state, 'W-9')).toBe(0.85);
    expect(noShowProbFor(state, 'W-9')).toBeCloseTo(0.15, 6);
  });

  test('work quality grades skill, reliability and supervision', () => {
    expect(
      gradeTaskWork({
        skill: 1,
        reliability: 0.95,
        supervised: true,
        vague: false,
      }),
    ).toBe('good');
    expect(
      gradeTaskWork({
        skill: 1,
        reliability: 0.95,
        supervised: true,
        vague: true,
      }),
    ).toBe('fair');
    expect(
      gradeTaskWork({
        skill: 0.4,
        reliability: 0.95,
        supervised: true,
        vague: false,
      }),
    ).toBe('poor');
    expect(
      gradeTaskWork({
        skill: 1,
        reliability: 0.6,
        supervised: true,
        vague: false,
      }),
    ).toBe('poor');
  });
});

// @lat: [[unit-engine#Engine unit tests#contractor cancellation term ()]]
describe('contractor cancellation term ()', () => {
  test('the documented penalty is 25% of the locked cost', () => {
    expect(CONTRACTOR_SPEC_CANCELLATION_PCT).toBe(0.25);
    expect(contractorSpecPenaltyCents(10_000)).toBe(2500);
    expect(contractorSpecPenaltyCents(0)).toBe(0);
    expect(() => contractorSpecPenaltyCents(-1)).toThrow(RangeError);
  });
});

// @lat: [[unit-engine#Engine unit tests#overhead reserve capacity ()]]
describe('overhead reserve capacity ()', () => {
  test('the reserve is never zero by default and subtracts from the shared hour budget', () => {
    const state = buildStartingState(catalog);
    const reserve = overheadReserveHoursForState(state);
    expect(reserve).toBeGreaterThan(0);
    // A modest reserve reduces crew hours but leaves the full crew schedulable.
    expect(schedulableCrewSlots(2, reserve)).toBe(2);
    expect(schedulableCrewSlots(3, reserve)).toBe(3);
    expect(schedulableCrewSlots(1, reserve)).toBe(1);
    expect(schedulableCrewSlots(2, 0)).toBe(2);
    expect(schedulableCrewSlots(0, reserve)).toBe(0);
    // A reserve that consumes every crew-hour of the shift leaves zero slots.
    expect(schedulableCrewSlots(2, 100)).toBe(0);
  });
});

// @lat: [[unit-engine#Engine unit tests#behind-the-machine verification ()]]
describe('behind-the-machine verification ()', () => {
  test('check kinds map to their operations', () => {
    expect(checkKindForOperation('plant')).toBe('dig_check');
    expect(checkKindForOperation('spray')).toBe('coverage_check');
    expect(checkKindForOperation('harvest')).toBe('loss_check');
    expect(checkKindForOperation('till')).toBeNull();
  });

  test('a precise setup passes; a vague one is caught', () => {
    const pass = evaluateVerificationCheck({
      checkKind: 'dig_check',
      machineCondition: 90,
      effectData: {
        kind: 'plant_crop',
        cropId: 'corn',
        seedUnits: 100,
        seedUnit: 'seeds/ac',
        populationFactor: 1,
        planterDepthIn: 2,
      },
      workerSkill: 1,
      loggedActions: ['plant'],
    });
    expect(pass.finding).toBe('PASS');
    expect(pass.reworkHours).toBe(0);

    const vague = evaluateVerificationCheck({
      checkKind: 'dig_check',
      machineCondition: 90,
      effectData: {
        kind: 'plant_crop',
        cropId: 'corn',
        seedUnits: 100,
        seedUnit: 'seeds/ac',
        populationFactor: 1,
      },
      workerSkill: 1,
    });
    expect(vague.finding).toBe('ISSUE_FOUND');
    expect(vague.reasons).toContain('no_depth_set');
    expect(vague.reworkHours).toBe(1);

    const coverage = evaluateVerificationCheck({
      checkKind: 'coverage_check',
      machineCondition: 90,
      effectData: { kind: 'spray_field', productId: 'p', rateLPerAcre: 1 },
      workerSkill: 1,
    });
    expect(coverage.finding).toBe('ISSUE_FOUND');
    expect(coverage.reasons).toContain('no_nozzle_set');

    const loss = evaluateVerificationCheck({
      checkKind: 'loss_check',
      machineCondition: 90,
      effectData: {
        kind: 'harvest_crop',
        cropId: 'corn',
        cylinderConcaveMm: 12,
        fanRpm: 900,
        groundSpeedKph: 5,
      },
      workerSkill: 1,
      loggedActions: ['harvest'],
    });
    expect(loss.finding).toBe('PASS');
  });

  test('worn machines are flagged behind any operation', () => {
    const worn = evaluateVerificationCheck({
      checkKind: 'loss_check',
      machineCondition: 20,
      effectData: {
        kind: 'harvest_crop',
        cropId: 'corn',
        cylinderConcaveMm: 12,
        fanRpm: 900,
        groundSpeedKph: 5,
      },
      workerSkill: 1,
    });
    expect(worn.finding).toBe('ISSUE_FOUND');
    expect(
      worn.reasons.some((reason) => reason.startsWith('worn_machine')),
    ).toBe(true);
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(CONTRACTOR_SPEC_CANCELLATION_PCT).not.toBeAny();
expectTypeOf(buildStartingState).not.toBeAny();
expectTypeOf(checkKindForOperation).not.toBeAny();
expectTypeOf(contractorSpecPenaltyCents).not.toBeAny();
expectTypeOf(evaluateVerificationCheck).not.toBeAny();
expectTypeOf(gradeTaskWork).not.toBeAny();
expectTypeOf(isTaskKind).not.toBeAny();
expectTypeOf(loadCatalogBundle).not.toBeAny();
expectTypeOf(mentionsWorkId).not.toBeAny();
expectTypeOf(noShowProbFor).not.toBeAny();
expectTypeOf(overheadReserveHoursForState).not.toBeAny();
expectTypeOf(planChore).not.toBeAny();
expectTypeOf(reliabilityScoreFor).not.toBeAny();
expectTypeOf(rollTaskAttendance).not.toBeAny();
expectTypeOf(schedulableCrewSlots).not.toBeAny();
expectTypeOf(scoreTaskInstruction).not.toBeAny();
expectTypeOf(scoreWorkInstruction).not.toBeAny();
