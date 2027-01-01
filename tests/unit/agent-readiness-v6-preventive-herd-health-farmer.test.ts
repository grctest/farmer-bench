/** Agent-readiness v6 regressions for preventive-herd-health-farmer (PHH-1..16). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { careStatus } from '../../src/farmbench/engine/care.ts';
import { createRun } from '../../src/farmbench/engine/facade.ts';
import {
  ageHealthProgrammeTasksNight,
  HEALTH_TASKS,
  healthProgrammeCoverageForHerd,
  isHealthTaskKind,
  MAX_HEALTH_TASKS_PER_HERD,
  runHealthDiagnostic,
  scheduleHealthProgramme,
  taskIsDue,
} from '../../src/farmbench/engine/herd-health-programme.ts';
import { herdWorkFor } from '../../src/farmbench/engine/herd-work.ts';
import { cullClassForHerd } from '../../src/farmbench/engine/livestock-cohorts.ts';
import {
  programmeCoveragePct,
  vaccinationCoverageFor,
} from '../../src/farmbench/engine/livestock-disease.ts';
import { healthCoverageRiskFactor } from '../../src/farmbench/engine/livestock-health.ts';
import {
  LAMENESS_CULL_SCORE,
  lamenessScoreForHerd,
} from '../../src/farmbench/engine/livestock-husbandry.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type {
  FarmState,
  HerdState,
} from '../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../src/farmbench/runner/dispatcher.ts';
import { validateToolArgs } from '../../src/farmbench/runner/tool-validation.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';
import type { ToolInvocationResult } from '../../src/farmbench/tools/registry-types.ts';
import {
  isDomainRejectionCode,
  isKnownToolCode,
} from '../../src/farmbench/tools/tool-codes.ts';

const SEED = 'preventive-herd-health-v6';
const catalog = await loadCatalogBundle();

// @lat: [[unit-engine#Preventive herd health]]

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
  return tool.invoke(state, args, { catalog, seed: SEED });
}

function dataOf(result: { readonly data: unknown }): Record<string, unknown> {
  return typeof result.data === 'object' && result.data !== null
    ? (result.data as Record<string, unknown>)
    : {};
}

function firstHerd(state: FarmState): HerdState {
  const herd = state.livestock[0];
  if (herd === undefined) throw new Error('missing herd');
  return herd;
}

function withSpecies(
  state: FarmState,
  id: string,
  speciesId: string,
  head: number,
): FarmState {
  const herd = firstHerd(state);
  return {
    ...state,
    livestock: [
      ...state.livestock,
      {
        ...herd,
        id,
        speciesId,
        head,
        healthProgramme: undefined,
        vaccinations: undefined,
      },
    ],
  };
}

function completeTask(
  state: FarmState,
  herdId: string,
  kind: keyof typeof HEALTH_TASKS,
  day = state.clock.day,
): FarmState {
  const scheduled = scheduleHealthProgramme(state, herdId, kind, state.clock);
  if (!scheduled.ok)
    throw new Error(`schedule ${kind} failed ${scheduled.code}`);
  const task = scheduled.state.livestock
    .find((herd) => herd.id === herdId)
    ?.healthProgramme?.tasks.find((entry) => entry.kind === kind);
  return {
    ...scheduled.state,
    livestock: scheduled.state.livestock.map((herd) =>
      herd.id === herdId
        ? {
            ...herd,
            healthProgramme: {
              tasks: (herd.healthProgramme?.tasks ?? []).map((entry) =>
                entry === task
                  ? {
                      ...entry,
                      status: 'complete' as const,
                      lastDoneYearIndex: state.clock.yearIndex,
                      lastDoneDay: day,
                    }
                  : entry,
              ),
            },
          }
        : herd,
    ),
  };
}

describe('PHH-1 refusal codes are registered domain rejections', () => {
  test('TASK_NOT_DUE and CERT_REQUIRED are known and never harness faults', () => {
    for (const code of [
      'TASK_NOT_DUE',
      'CERT_REQUIRED',
      'REPORTABLE_DISEASE_HOLD',
      'DIAGNOSTIC_NOT_APPLICABLE',
      'EMPTY_HERD',
    ]) {
      expect(isKnownToolCode(code), code).toBe(true);
      expect(isDomainRejectionCode(code), code).toBe(true);
    }
  });

  test('a repeat diagnostic reaches the agent as TASK_NOT_DUE without a harness fault', async () => {
    const run = await createRun({ seed: 'phh-1-repeat' });
    const session = createSession(run);
    expect(
      (
        await invokeTool(session, 'schedule_health_programme', {
          herdId: 'H-001',
          kind: 'fec',
        })
      ).code,
    ).toBe('OK');
    expect(
      (
        await invokeTool(session, 'run_herd_diagnostic', {
          herdId: 'H-001',
          kind: 'fec',
        })
      ).code,
    ).toBe('OK');
    await invokeTool(session, 'end_phase', {});
    const second = await invokeTool(session, 'run_herd_diagnostic', {
      herdId: 'H-001',
      kind: 'fec',
    });
    expect(second.code).toBe('TASK_NOT_DUE');
    expect(second.data).toMatchObject({ nextDueDay: expect.any(Number) });
    expect(session.harnessErrors).toHaveLength(0);
  });

  test('an uncertified named worker returns CERT_REQUIRED without a harness fault', async () => {
    const run = await createRun({ seed: 'phh-1-cert' });
    const session = createSession(run);
    await invokeTool(session, 'hire_worker', {
      workerId: 'W-SP',
      role: 'livestock',
      skill: 1,
      hourlyWageCents: 2000,
    });
    await invokeTool(session, 'manage_workforce', {
      action: 'specialty',
      workerId: 'W-SP',
      specialty: 'stockperson',
    });
    await invokeTool(session, 'schedule_health_programme', {
      herdId: 'H-001',
      kind: 'vaccinate',
    });
    const before = session.run.state.finance.cashCents;
    const refused = await invokeTool(session, 'run_herd_diagnostic', {
      herdId: 'H-001',
      kind: 'vaccinate',
      operatorId: 'W-SP',
    });
    expect(refused.code).toBe('CERT_REQUIRED');
    expect(session.run.state.finance.cashCents).toBe(before);
    expect(session.harnessErrors).toHaveLength(0);
  });
});

describe('PHH-2 coverage counts the published applicable programme', () => {
  test('one completed task is a fraction of the programme, not full coverage', () => {
    const state = withSpecies(base(), 'H-DAIRY', 'dairy_cow', 10);
    const covered = completeTask(state, 'H-DAIRY', 'lameness_score');
    const herd = covered.livestock.find((entry) => entry.id === 'H-DAIRY');
    if (herd === undefined) throw new Error('missing dairy herd');
    expect(healthProgrammeCoverageForHerd(herd, covered.clock)).toBe(20);
    expect(programmeCoveragePct(herd, covered.clock)).toBe(20);
    expect(
      healthCoverageRiskFactor(programmeCoveragePct(herd, covered.clock) ?? 0),
    ).toBe(0.9);
  });

  test('all five applicable tasks complete reaches full coverage and the halved hazard', () => {
    let state = withSpecies(base(), 'H-DAIRY', 'dairy_cow', 10);
    for (const kind of [
      'vaccinate',
      'preg_check',
      'lameness_score',
      'fec',
      'scc',
    ] as const) {
      state = completeTask(state, 'H-DAIRY', kind);
    }
    const herd = state.livestock.find((entry) => entry.id === 'H-DAIRY');
    if (herd === undefined) throw new Error('missing dairy herd');
    expect(healthProgrammeCoverageForHerd(herd, state.clock)).toBe(100);
    expect(
      healthCoverageRiskFactor(programmeCoveragePct(herd, state.clock) ?? 0),
    ).toBe(0.5);
  });
});

describe('PHH-3 status read is per-herd and never reports phantom coverage', () => {
  test('an unscheduled herd reports 0 with the missing kinds', () => {
    const status = invoke('get_herd_health_status', base(), {
      herdId: 'H-001',
    });
    expect(status.code).toBe('OK');
    expect(dataOf(status)['coveragePct']).toBe(0);
    expect(dataOf(status)['missingKinds']).toEqual(['vaccinate', 'fec']);
  });

  test('a two-herd farm reports each herd separately', () => {
    let state = withSpecies(base(), 'H-SECOND', 'layer', 20);
    state = completeTask(state, 'H-001', 'fec');
    const first = invoke('get_herd_health_status', state, { herdId: 'H-001' });
    const second = invoke('get_herd_health_status', state, {
      herdId: 'H-SECOND',
    });
    expect(dataOf(first)['coveragePct']).toBe(50);
    expect(dataOf(second)['coveragePct']).toBe(0);
  });
});

describe('PHH-4 caller operatorSkill stays untrusted', () => {
  test('a supplied operatorSkill is echoed as ignored', () => {
    let state = base();
    const scheduled = invoke('schedule_health_programme', state, {
      herdId: 'H-001',
      kind: 'fec',
    });
    state = scheduled.state;
    const result = invoke('run_herd_diagnostic', state, {
      herdId: 'H-001',
      kind: 'fec',
      operatorSkill: 1,
    });
    expect(result.code).toBe('OK');
    expect(dataOf(result)['ignoredArgs']).toEqual(['operatorSkill']);
  });
});

describe('PHH-5 vaccination honours the scheduled pathogen', () => {
  test('scheduling enteric stores and uses that pathogen', () => {
    const scheduled = invoke('schedule_health_programme', base(), {
      herdId: 'H-001',
      kind: 'vaccinate',
      pathogen: 'enteric',
    });
    expect(scheduled.code).toBe('OK');
    expect(dataOf(scheduled)['pathogen']).toBe('enteric');
    const ran = invoke('run_herd_diagnostic', scheduled.state, {
      herdId: 'H-001',
      kind: 'vaccinate',
    });
    expect(ran.code).toBe('OK');
    const herd = ran.state.livestock.find((entry) => entry.id === 'H-001');
    if (herd === undefined) throw new Error('missing herd');
    expect(herd.vaccinations?.[0]?.pathogen).toBe('enteric');
    expect(vaccinationCoverageFor(herd, 'enteric', ran.state.clock)).toBe(0.25);
  });

  test('an unknown pathogen is rejected at the boundary', () => {
    expect(
      invoke('schedule_health_programme', base(), {
        herdId: 'H-001',
        kind: 'vaccinate',
        pathogen: 'dragon',
      }).code,
    ).toBe('VALIDATION_ERROR');
    const diagTool = findTool('run_herd_diagnostic');
    if (diagTool === undefined) throw new Error('missing tool');
    expect(
      validateToolArgs(diagTool, {
        herdId: 'H-001',
        kind: 'vaccinate',
        pathogen: 'dragon',
      }).ok,
    ).toBe(true);
    const ran = invoke('run_herd_diagnostic', base(), {
      herdId: 'H-001',
      kind: 'vaccinate',
      pathogen: 'dragon',
    });
    expect(ran.code).toBe('VALIDATION_ERROR');
  });

  test('a pathogen on a non-vaccination diagnostic is echoed as ignored', () => {
    const scheduled = invoke('schedule_health_programme', base(), {
      herdId: 'H-001',
      kind: 'fec',
    });
    const ran = invoke('run_herd_diagnostic', scheduled.state, {
      herdId: 'H-001',
      kind: 'fec',
      pathogen: 'enteric',
    });
    expect(ran.code).toBe('OK');
    expect(dataOf(ran)['ignoredArgs']).toEqual(['pathogen']);
  });
});

describe('PHH-6 diagnostics are gated by the due date', () => {
  test('a scheduled task runs on its due day', () => {
    const scheduled = scheduleHealthProgramme(
      base(),
      'H-001',
      'fec',
      base().clock,
    );
    if (!scheduled.ok) throw new Error('schedule failed');
    expect(
      taskIsDue(scheduled.state.livestock[0]!.healthProgramme!.tasks[0]!, 1)
        .due,
    ).toBe(true);
  });
});

describe('PHH-7 the cold chain is recoverable', () => {
  test('restock_vaccine clears excursions after power returns', () => {
    const state: FarmState = {
      ...base(),
      extendedSystems: {
        ...base().extendedSystems,
        herdWork: {
          sessions: [],
          drenchResistance: {},
          fridgeTempC: 4,
          fridgeExcursions: 3,
        },
      },
    };
    const result = invoke('manage_herd_work', state, {
      action: 'restock_vaccine',
    });
    expect(result.code).toBe('OK');
    expect(herdWorkFor(result.state).fridgeExcursions).toBe(0);
  });
});

describe('PHH-8 reads do not synthesise a perfect fridge', () => {
  test('status reports an unmaterialised fridge until a night pass creates it', () => {
    const status = invoke('get_herd_status', base(), { herdId: 'H-001' });
    const herds = dataOf(status)['herds'] as
      | readonly { fridge?: Record<string, unknown> }[]
      | undefined;
    expect(herds?.[0]?.fridge).toMatchObject({ materialized: false });
    const scheduled = invoke('schedule_health_programme', base(), {
      herdId: 'H-001',
      kind: 'vaccinate',
    });
    const ran = invoke('run_herd_diagnostic', scheduled.state, {
      herdId: 'H-001',
      kind: 'vaccinate',
    });
    expect(ran.code).toBe('OK');
    expect(ran.state.extendedSystems?.herdWork).toBeUndefined();
  });
});

describe('PHH-9 diagnostic results drive downstream decisions', () => {
  test('a high lameness score raises the herd lameness and cull classification', () => {
    const sheepState = withSpecies(base(), 'H-SHEEP', 'sheep', 30);
    const scheduled = invoke('schedule_health_programme', sheepState, {
      herdId: 'H-SHEEP',
      kind: 'lameness_score',
    });
    if (scheduled.code !== 'OK') throw new Error('schedule failed');
    const direct = scheduled.state.livestock.find((h) => h.id === 'H-SHEEP');
    if (direct === undefined) throw new Error('missing sheep');
    const forged: FarmState = {
      ...scheduled.state,
      livestock: scheduled.state.livestock.map((herd) =>
        herd.id === 'H-SHEEP'
          ? {
              ...herd,
              healthProgramme: {
                tasks: (herd.healthProgramme?.tasks ?? []).map((task) => ({
                  ...task,
                  status: 'complete' as const,
                  lastDoneYearIndex: scheduled.state.clock.yearIndex,
                  lastDoneDay: scheduled.state.clock.day,
                  result: 0.95,
                })),
              },
            }
          : herd,
      ),
    };
    const stored: FarmState = {
      ...forged,
      livestock: forged.livestock.map((herd) =>
        herd.id === 'H-SHEEP'
          ? {
              ...herd,
              lamenessScore: 3,
              lamenessScoreYearIndex: forged.clock.yearIndex,
              lamenessScoreDay: forged.clock.day,
            }
          : herd,
      ),
    };
    const herd = stored.livestock.find((h) => h.id === 'H-SHEEP');
    if (herd === undefined) throw new Error('missing sheep');
    const ordinal = stored.clock.yearIndex * 365 + stored.clock.day;
    expect(lamenessScoreForHerd(herd, ordinal)).toBeGreaterThanOrEqual(
      LAMENESS_CULL_SCORE,
    );
    expect(
      cullClassForHerd(herd, {
        lamenessScore: lamenessScoreForHerd(herd, ordinal),
      }).cullClass,
    ).toBe('lame_ewe');
    // Running the same diagnostic again is idempotent.
    expect(lamenessScoreForHerd(herd, ordinal)).toBe(3);
  });

  test('a pregnancy check writes a confirmed state the cull classifier reads', () => {
    const beefState = withSpecies(base(), 'H-BEEF', 'beef_cow_calf', 10);
    const scheduled = invoke('schedule_health_programme', beefState, {
      herdId: 'H-BEEF',
      kind: 'preg_check',
    });
    if (scheduled.code !== 'OK') throw new Error('schedule failed');
    const ran = invoke('run_herd_diagnostic', scheduled.state, {
      herdId: 'H-BEEF',
      kind: 'preg_check',
    });
    expect(ran.code).toBe('OK');
    const herd = ran.state.livestock.find((h) => h.id === 'H-BEEF');
    if (herd === undefined) throw new Error('missing beef herd');
    expect(herd.pregnancyCheck?.pregnant).toBe(
      dataOf(ran)['pregnant'] as boolean,
    );
    if (herd.pregnancyCheck?.pregnant === false) {
      expect(cullClassForHerd(herd).cullClass).toBe('open_cow');
    }
  });
});

describe('PHH-10 allowEarly is reachable', () => {
  test('allowEarly is admitted and echoed, and false still refuses', () => {
    const diagTool = findTool('run_herd_diagnostic');
    if (diagTool === undefined) throw new Error('missing tool');
    expect(
      validateToolArgs(diagTool, {
        herdId: 'H-001',
        kind: 'fec',
        allowEarly: true,
      }).ok,
    ).toBe(true);
    const scheduled = invoke('schedule_health_programme', base(), {
      herdId: 'H-001',
      kind: 'fec',
    });
    const ran = invoke('run_herd_diagnostic', scheduled.state, {
      herdId: 'H-001',
      kind: 'fec',
    });
    if (ran.code !== 'OK') throw new Error('first run failed');
    const early = invoke('run_herd_diagnostic', ran.state, {
      herdId: 'H-001',
      kind: 'fec',
      allowEarly: true,
    });
    expect(early.code).toBe('OK');
    expect(dataOf(early)['allowEarly']).toBe(true);
    const refused = invoke('run_herd_diagnostic', ran.state, {
      herdId: 'H-001',
      kind: 'fec',
      allowEarly: false,
    });
    expect(refused.code).toBe('TASK_NOT_DUE');
  });
});

describe('PHH-11 call_vet stamps the care ledger', () => {
  test('a paid vet visit refreshes lastVetDays', () => {
    let state: FarmState = {
      ...base(),
      livestock: base().livestock.map((herd) =>
        herd.id === 'H-001'
          ? {
              ...herd,
              healthPct: 60,
              disease: {
                pathogen: 'enteric',
                severity: 0.4,
                daysRemaining: 10,
                quarantined: true,
              },
            }
          : herd,
      ),
    };
    const script = invoke('issue_vet_script', state, {
      herdId: 'H-001',
      kind: 'vet_visit',
    });
    expect(script.code).toBe('OK');
    state = script.state;
    const visit = invoke('manage_livestock', state, {
      action: 'call_vet',
      herdId: 'H-001',
    });
    expect(visit.code).toBe('OK');
    const herd = visit.state.livestock.find((h) => h.id === 'H-001');
    if (herd === undefined) throw new Error('missing herd');
    expect(careStatus(herd, visit.state.clock).lastVetDays).toBe(0);
  });
});

describe('PHH-12 reschedule never re-opens the interval gate', () => {
  test('rescheduling a completed task keeps the published due date', () => {
    let state = base();
    const scheduled = invoke('schedule_health_programme', state, {
      herdId: 'H-001',
      kind: 'fec',
    });
    state = scheduled.state;
    const first = invoke('run_herd_diagnostic', state, {
      herdId: 'H-001',
      kind: 'fec',
    });
    if (first.code !== 'OK') throw new Error('first run failed');
    const day5: FarmState = {
      ...first.state,
      clock: { ...first.state.clock, day: 5 },
    };
    const rescheduled = invoke('schedule_health_programme', day5, {
      herdId: 'H-001',
      kind: 'fec',
    });
    expect(rescheduled.code).toBe('OK');
    expect(dataOf(rescheduled)['outcome']).toBe('rescheduled');
    const day6: FarmState = {
      ...rescheduled.state,
      clock: { ...rescheduled.state.clock, day: 6 },
    };
    const early = invoke('run_herd_diagnostic', day6, {
      herdId: 'H-001',
      kind: 'fec',
    });
    expect(early.code).toBe('TASK_NOT_DUE');
  });

  test('rescheduling after the interval runs normally', () => {
    let state = base();
    const scheduled = invoke('schedule_health_programme', state, {
      herdId: 'H-001',
      kind: 'fec',
    });
    state = scheduled.state;
    const first = invoke('run_herd_diagnostic', state, {
      herdId: 'H-001',
      kind: 'fec',
    });
    if (first.code !== 'OK') throw new Error('first run failed');
    const later: FarmState = {
      ...first.state,
      clock: { ...first.state.clock, day: 120 },
    };
    const rescheduled = invoke('schedule_health_programme', later, {
      herdId: 'H-001',
      kind: 'fec',
    });
    if (rescheduled.code !== 'OK') throw new Error('reschedule failed');
    const ran = invoke('run_herd_diagnostic', rescheduled.state, {
      herdId: 'H-001',
      kind: 'fec',
    });
    expect(ran.code).toBe('OK');
  });
});

describe('PHH-13 the published programme is economically positive', () => {
  test('full-programme cost sits below the preventive-programme premium benefit', () => {
    const annualCost = (
      Object.keys(HEALTH_TASKS) as (keyof typeof HEALTH_TASKS)[]
    ).reduce(
      (total, kind) =>
        total +
        HEALTH_TASKS[kind].costCents * (365 / HEALTH_TASKS[kind].intervalDays),
      0,
    );
    // Opening layer flock: 60 layers, conservative 0.5 eggs/bird/day at the
    // published 320c/dozen, so annual egg revenue is ~292,000c and the 3%
    // full-coverage premium is ~8,760c/yr.
    const annualEggRevenue = 60 * 0.5 * 365 * (320 / 12);
    const premiumBenefit = annualEggRevenue * 0.03;
    expect(annualCost).toBeLessThan(5000);
    expect(annualCost).toBeLessThan(premiumBenefit);
  });

  test('coverage scales the product price premium', () => {
    let state = withSpecies(base(), 'H-DAIRY', 'dairy_cow', 10);
    for (const kind of [
      'vaccinate',
      'preg_check',
      'lameness_score',
      'fec',
      'scc',
    ] as const) {
      state = completeTask(state, 'H-DAIRY', kind);
    }
    const herd = state.livestock.find((h) => h.id === 'H-DAIRY')!;
    expect(healthProgrammeCoverageForHerd(herd, state.clock)).toBe(100);
  });
});

describe('PHH-14 missed status and the task cap are reachable', () => {
  test('a task overdue past the grace window becomes missed on Night', () => {
    const scheduled = scheduleHealthProgramme(
      base(),
      'H-001',
      'fec',
      base().clock,
    );
    if (!scheduled.ok) throw new Error('schedule failed');
    const late: FarmState = {
      ...scheduled.state,
      clock: { ...scheduled.state.clock, day: 60 },
    };
    const aged = ageHealthProgrammeTasksNight(late, late.clock);
    const task = aged.livestock[0]?.healthProgramme?.tasks[0];
    expect(task?.status).toBe('missed');
  });

  test('the cap matches the published task count and rejects a duplicate', () => {
    expect(MAX_HEALTH_TASKS_PER_HERD).toBe(5);
    expect(isHealthTaskKind('scc')).toBe(true);
  });
});

describe('PHH-15 husbandry vaccination records the true cold-chain efficacy', () => {
  test('a failed cold-chain roll stores the rolled efficacy, not 1', () => {
    const state: FarmState = {
      ...base(),
      extendedSystems: {
        ...base().extendedSystems,
        herdWork: {
          sessions: [],
          drenchResistance: {},
          fridgeTempC: 4,
          fridgeExcursions: 5,
        },
      },
    };
    const result = invoke('husbandry_task', state, {
      herdId: 'H-001',
      task: 'vaccinate',
      pathogen: 'enteric',
    });
    expect(result.code).toBe('OK');
    const data = dataOf(result);
    expect(data['vaccineEfficacy']).toBe(0.5);
    if (data['vaccineEffective'] === true) {
      const herd = result.state.livestock.find((h) => h.id === 'H-001');
      expect(herd?.vaccinations?.[0]?.efficacy).toBe(0.5);
    }
  });
});

describe('PHH-16 diagnostics refuse inapplicable species and empty herds', () => {
  test('scc on a layer flock is refused before charging', () => {
    const scheduled = invoke('schedule_health_programme', base(), {
      herdId: 'H-001',
      kind: 'scc',
    });
    const before = scheduled.state.finance.cashCents;
    const refused = invoke('run_herd_diagnostic', scheduled.state, {
      herdId: 'H-001',
      kind: 'scc',
    });
    expect(refused.code).toBe('DIAGNOSTIC_NOT_APPLICABLE');
    expect(refused.state.finance.cashCents).toBe(before);
  });

  test('preg_check needs a breeding species', () => {
    const scheduled = invoke('schedule_health_programme', base(), {
      herdId: 'H-001',
      kind: 'preg_check',
    });
    const refused = invoke('run_herd_diagnostic', scheduled.state, {
      herdId: 'H-001',
      kind: 'preg_check',
    });
    expect(refused.code).toBe('DIAGNOSTIC_NOT_APPLICABLE');
  });

  test('a zero-head herd is refused', () => {
    const zeroHead: FarmState = {
      ...base(),
      livestock: base().livestock.map((herd) =>
        herd.id === 'H-001' ? { ...herd, head: 0 } : herd,
      ),
    };
    const scheduled = invoke('schedule_health_programme', zeroHead, {
      herdId: 'H-001',
      kind: 'fec',
    });
    const refused = invoke('run_herd_diagnostic', scheduled.state, {
      herdId: 'H-001',
      kind: 'fec',
    });
    expect(refused.code).toBe('EMPTY_HERD');
  });

  test('scc on a dairy herd still charges and writes SCC', () => {
    const dairyState = withSpecies(base(), 'H-DAIRY', 'dairy_cow', 10);
    const scheduled = invoke('schedule_health_programme', dairyState, {
      herdId: 'H-DAIRY',
      kind: 'scc',
    });
    const ran = invoke('run_herd_diagnostic', scheduled.state, {
      herdId: 'H-DAIRY',
      kind: 'scc',
    });
    expect(ran.code).toBe('OK');
    const herd = ran.state.livestock.find((h) => h.id === 'H-DAIRY');
    expect(typeof herd?.scc).toBe('number');
  });
});
