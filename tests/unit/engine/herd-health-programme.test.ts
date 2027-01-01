/** Preventive herd-health programmes: schedules, diagnostics and due work. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  dueHealthTasks,
  healthProgrammeCoverage,
  herdHealthAlerts,
  isHealthTaskKind,
  runHealthDiagnostic,
  scheduleHealthProgramme,
} from '../../../src/farmbench/engine/herd-health-programme.ts';
import { buildObservation } from '../../../src/farmbench/engine/observe.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

const catalog = await loadCatalogBundle();
const HERD = 'H-001';

function base(): FarmState {
  return buildStartingState(catalog);
}

// @lat: [[unit-engine#Preventive herd health]]
describe('preventive herd health', () => {
  test('task ids are a closed vocabulary', () => {
    expect(isHealthTaskKind('vaccinate')).toBe(true);
    expect(isHealthTaskKind('fec')).toBe(true);
    expect(isHealthTaskKind('dragon')).toBe(false);
  });

  test('scheduling adds a task once and rescheduling keeps the result', () => {
    const first = scheduleHealthProgramme(
      base(),
      HERD,
      'preg_check',
      base().clock,
    );
    expect(first.ok).toBe(true);
    if (!first.ok) throw new TypeError('schedule failed');
    const tasks =
      first.state.livestock.find((herd) => herd.id === HERD)?.healthProgramme
        ?.tasks ?? [];
    expect(tasks).toHaveLength(1);
    expect(tasks[0]?.status).toBe('scheduled');
    const again = scheduleHealthProgramme(
      first.state,
      HERD,
      'preg_check',
      first.state.clock,
    );
    expect(again.ok).toBe(true);
    if (!again.ok) throw new TypeError('reschedule failed');
    const next =
      again.state.livestock.find((herd) => herd.id === HERD)?.healthProgramme
        ?.tasks ?? [];
    expect(next).toHaveLength(1);
  });

  test('diagnostics require skill, charge the ledger and record a result', () => {
    const state = scheduleHealthProgramme(base(), HERD, 'fec', base().clock);
    expect(state.ok).toBe(true);
    if (!state.ok) throw new TypeError('schedule failed');
    const refused = runHealthDiagnostic(
      state.state,
      HERD,
      'fec',
      0.1,
      state.state.clock,
      'health-seed',
    );
    expect(refused).toEqual({ ok: false, code: 'SKILL_TOO_LOW' });
    const cashBefore = state.state.finance.cashCents;
    const result = runHealthDiagnostic(
      state.state,
      HERD,
      'fec',
      1,
      state.state.clock,
      'health-seed',
    );
    expect(result.ok).toBe(true);
    if (!result.ok) throw new TypeError('diagnostic failed');
    expect(result.data.result).toBeGreaterThanOrEqual(0);
    expect(result.data.result).toBeLessThanOrEqual(1);
    expect(result.state.finance.cashCents).toBeLessThan(cashBefore);
    const task = result.state.livestock
      .find((herd) => herd.id === HERD)
      ?.healthProgramme?.tasks.find((entry) => entry.kind === 'fec');
    expect(task?.status).toBe('complete');
    expect(task?.result).toBe(result.data.result);
    expect(
      result.state.notices.some(
        (notice) => notice.code === 'HEALTH_DIAGNOSTIC',
      ),
    ).toBe(true);
  });

  test('vaccination adds a herd vaccination record', () => {
    const scheduled = scheduleHealthProgramme(
      base(),
      HERD,
      'vaccinate',
      base().clock,
    );
    expect(scheduled.ok).toBe(true);
    if (!scheduled.ok) throw new TypeError('schedule failed');
    const done = runHealthDiagnostic(
      scheduled.state,
      HERD,
      'vaccinate',
      1,
      scheduled.state.clock,
      'vaccine-seed',
    );
    expect(done.ok).toBe(true);
    if (!done.ok) throw new TypeError('vaccination failed');
    expect(
      done.state.livestock.find((herd) => herd.id === HERD)?.vaccinations
        ?.length,
    ).toBe(1);
  });

  test('a failed cold-chain vaccination leaves no record or coverage and stays due', () => {
    const scheduled = scheduleHealthProgramme(
      base(),
      HERD,
      'vaccinate',
      base().clock,
    );
    expect(scheduled.ok).toBe(true);
    if (!scheduled.ok) throw new TypeError('schedule failed');
    const warmed: FarmState = {
      ...scheduled.state,
      extendedSystems: {
        ...scheduled.state.extendedSystems,
        herdWork: {
          sessions: [],
          drenchResistance: {},
          fridgeTempC: 20,
          fridgeExcursions: 10,
        },
      },
    };
    const failed = runHealthDiagnostic(
      warmed,
      HERD,
      'vaccinate',
      1,
      warmed.clock,
      'cold-chain-fail',
    );
    expect(failed.ok).toBe(true);
    if (!failed.ok) throw new TypeError('diagnostic failed');
    expect(failed.data.vaccineEfficacy).toBe(0);
    expect(failed.data.vaccineEffective).toBe(false);
    expect(failed.data.result).toBe(0);
    const herd = failed.state.livestock.find((entry) => entry.id === HERD);
    expect(herd?.vaccinations ?? []).toHaveLength(0);
    const task = herd?.healthProgramme?.tasks.find(
      (entry) => entry.kind === 'vaccinate',
    );
    expect(task?.status).toBe('scheduled');
    expect(task?.lastDoneDay).toBeUndefined();
    expect(task?.result).toBe(0);
    expect(healthProgrammeCoverage(failed.state)).toBe(0);
    expect(
      dueHealthTasks(failed.state).some((entry) => entry.kind === 'vaccinate'),
    ).toBe(true);
    expect(() => assertStateInvariants(failed.state)).not.toThrow();
    // The paid attempt does not lock retries out for a year.
    const retry = runHealthDiagnostic(
      failed.state,
      HERD,
      'vaccinate',
      1,
      failed.state.clock,
      'cold-chain-fail',
    );
    expect(retry.ok).toBe(true);
  });

  test('invariants reject completed vaccination coverage without a live record', () => {
    const scheduled = scheduleHealthProgramme(
      base(),
      HERD,
      'vaccinate',
      base().clock,
    );
    expect(scheduled.ok).toBe(true);
    if (!scheduled.ok) throw new TypeError('schedule failed');
    const clock = scheduled.state.clock;
    const forged: FarmState = {
      ...scheduled.state,
      livestock: scheduled.state.livestock.map((herd) =>
        herd.id === HERD
          ? {
              ...herd,
              healthProgramme: {
                tasks: (herd.healthProgramme?.tasks ?? []).map((task) =>
                  task.kind === 'vaccinate'
                    ? {
                        ...task,
                        status: 'complete' as const,
                        lastDoneYearIndex: clock.yearIndex,
                        lastDoneDay: clock.day,
                      }
                    : task,
                ),
              },
            }
          : herd,
      ),
    };
    expect(() => assertStateInvariants(forged)).toThrow();
  });

  test('overdue work is reported and completion raises species-applicable coverage', () => {
    const state = buildStartingState(catalog);
    const clock = { ...state.clock, yearIndex: 2, day: 100 };
    const scheduled = scheduleHealthProgramme(state, HERD, 'fec', clock);
    expect(scheduled.ok).toBe(true);
    if (!scheduled.ok) throw new TypeError('schedule failed');
    const baseState = { ...scheduled.state, clock: { ...clock, day: 200 } };
    expect(
      dueHealthTasks(baseState).some((task) => task.kind === 'fec'),
    ).toBe(true);
    expect(
      herdHealthAlerts(baseState).some(
        (alert) => alert.id === `health:${HERD}:fec`,
      ),
    ).toBe(true);
    expect(
      buildObservation(baseState).alerts.some((alert) =>
        alert.id.startsWith(`health:${HERD}:`),
      ),
    ).toBe(true);
    const done = runHealthDiagnostic(
      baseState,
      HERD,
      'fec',
      1,
      baseState.clock,
      'lameness-seed',
    );
    expect(done.ok).toBe(true);
    if (!done.ok) throw new TypeError('diagnostic failed');
    expect(dueHealthTasks(done.state)).toHaveLength(0);
    expect(healthProgrammeCoverage(done.state)).toBe(50);
  });

  test('invariants reject malformed health tasks', () => {
    const scheduled = scheduleHealthProgramme(
      base(),
      HERD,
      'fec',
      base().clock,
    );
    expect(scheduled.ok).toBe(true);
    if (!scheduled.ok) throw new TypeError('schedule failed');
    expect(() => assertStateInvariants(scheduled.state)).not.toThrow();
    const invalid = {
      ...scheduled.state,
      livestock: scheduled.state.livestock.map((herd) =>
        herd.id === HERD
          ? {
              ...herd,
              healthProgramme: {
                tasks: [{ ...herd.healthProgramme?.tasks[0], kind: 'dragon' }],
              },
            }
          : herd,
      ),
    } as unknown as FarmState;
    expect(() => assertStateInvariants(invalid)).toThrow();
  });

  test('health tools are reachable through the dispatcher', async () => {
    const run = await createRun({ seed: 'herd-health-tools' });
    const session = createSession(run);

    const status = await invokeTool(session, 'get_herd_health_status', {
      herdId: HERD,
    });
    expect(status.code).toBe('OK');
    const scheduled = await invokeTool(session, 'schedule_health_programme', {
      herdId: HERD,
      kind: 'fec',
    });
    expect(scheduled.code).toBe('OK');
    const diagnostic = await invokeTool(session, 'run_herd_diagnostic', {
      herdId: HERD,
      kind: 'fec',
      operatorSkill: 1,
    });
    expect(diagnostic.code).toBe('OK');
    const bad = await invokeTool(session, 'schedule_health_programme', {
      herdId: HERD,
      kind: 'dragon',
    });
    expect(bad.code).toBe('UNKNOWN_TASK');
  });

  test('get_herd_health_status exposes cold-chain efficacy and the last outcome', async () => {
    const run = await createRun({ seed: 'herd-health-cold-chain' });
    const session = createSession(run);
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        extendedSystems: {
          ...session.run.state.extendedSystems,
          herdWork: {
            sessions: [],
            drenchResistance: {},
            fridgeTempC: 20,
            fridgeExcursions: 10,
          },
        },
      },
    };
    await invokeTool(session, 'schedule_health_programme', {
      herdId: HERD,
      kind: 'vaccinate',
    });
    const diagnostic = await invokeTool(session, 'run_herd_diagnostic', {
      herdId: HERD,
      kind: 'vaccinate',
    });
    expect(diagnostic.code).toBe('OK');
    expect(
      (diagnostic.data as { vaccineEffective?: boolean }).vaccineEffective,
    ).toBe(false);
    const status = await invokeTool(session, 'get_herd_health_status', {
      herdId: HERD,
    });
    expect(status.code).toBe('OK');
    expect(status.data).toMatchObject({
      vaccineEfficacy: 0,
      vaccineEffective: false,
    });
  });

  test('an unnamed herd read discloses the default when several exist', async () => {
    const run = await createRun({ seed: 'herd-health-default' });
    const session = createSession(run);
    const first = session.run.state.livestock[0];
    if (first === undefined) throw new Error('missing herd');
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        livestock: [first, { ...first, id: 'H-SECOND' }],
      },
    };
    const status = await invokeTool(session, 'get_herd_health_status', {});
    expect(status.code).toBe('OK');
    expect(status.data).toMatchObject({
      herdId: first.id,
      defaultedToFirstHerd: true,
      herdIds: [first.id, 'H-SECOND'],
    });
    const named = await invokeTool(session, 'get_herd_health_status', {
      herdId: 'H-SECOND',
    });
    expect(
      (named.data as { defaultedToFirstHerd?: boolean }).defaultedToFirstHerd,
    ).toBeUndefined();
  });
});

test('diagnostics are reproducible and recur after their interval', () => {
  const scheduled = scheduleHealthProgramme(base(), HERD, 'fec', base().clock);
  expect(scheduled.ok).toBe(true);
  if (!scheduled.ok) throw new TypeError('schedule failed');
  const first = runHealthDiagnostic(
    scheduled.state,
    HERD,
    'fec',
    1,
    scheduled.state.clock,
    'fec-seed',
  );
  const replay = runHealthDiagnostic(
    scheduled.state,
    HERD,
    'fec',
    1,
    scheduled.state.clock,
    'fec-seed',
  );
  expect(first.ok && replay.ok && first.data.result).toBe(
    replay.ok ? replay.data.result : undefined,
  );
  if (!first.ok) throw new TypeError('diagnostic failed');
  const later = {
    ...first.state,
    clock: { ...first.state.clock, yearIndex: 1, day: 1 },
  };
  expect(dueHealthTasks(later).some((task) => task.kind === 'fec')).toBe(true);
  expect(healthProgrammeCoverage(later)).toBe(0);
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(scheduleHealthProgramme).not.toBeAny();
expectTypeOf(runHealthDiagnostic).not.toBeAny();
expectTypeOf(dueHealthTasks).not.toBeAny();
expectTypeOf(herdHealthAlerts).not.toBeAny();
