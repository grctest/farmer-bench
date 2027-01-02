/**
 * Entity-readiness implementation tests for the regulator counterparty
 * (REG-01, REG-03, REG-05..REG-14 fixes).
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  auditComplianceFilings,
  complianceFiledDay,
  complianceFiledKey,
  recordViolation,
  sweepComplianceFilings,
  sweepMmpDeadlines,
} from '../../../src/farmbench/engine/compliance.ts';
import {
  RMA_DEADLINES,
  rmaDeadlineRunDay,
} from '../../../src/farmbench/engine/calibrated-finance.ts';
import {
  openIncident,
  respondToIncident,
} from '../../../src/farmbench/engine/emergency-response.ts';
import { environmentalReadinessAlerts, namedDeadlines } from '../../../src/farmbench/engine/observe-alerts.ts';
import {
  adjustReputation,
  COUNTERPARTY,
  getCounterpartyReputation,
  recordRegulatorCleanYearCredit,
  recordViolationReputation,
  REGULATOR_AWAITING_INSPECTION_STATUS,
  REGULATOR_CLEAN_YEAR_CREDIT,
  regulatorStandingView,
} from '../../../src/farmbench/engine/reputation.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { SimClock } from '../../../src/farmbench/engine/clock.ts';
import { assertReputation } from '../../../src/farmbench/engine/state/invariants-community.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { applyIrrigateCompletion } from '../../../src/farmbench/engine/water-rights.ts';
import { advanceWasteNightTick } from '../../../src/farmbench/engine/waste-system.ts';
import { findTool, providerVisibleTools } from '../../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();

function base(): FarmState {
  return buildStartingState(catalog);
}

function clockAt(yearIndex: number, day: number): SimClock {
  return {
    yearIndex,
    day,
    phase: 'evening',
    ticks: yearIndex * 1460 + day * 4,
  };
}

function invoke(
  name: string,
  state: FarmState,
  args: unknown,
  seed = 'ent-regulator',
) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`${name} is missing`);
  return tool.invoke(state, args, { catalog, seed });
}

function scoreOf(state: FarmState): number {
  return getCounterpartyReputation(state, COUNTERPARTY.regulator).score;
}

function withClock(state: FarmState, clock: SimClock): FarmState {
  return { ...state, clock };
}

describe('REG-07 durable, validated violationMarks', () => {
  test('positive: three regulator writes in one tick keep all three marks', () => {
    const clock = clockAt(0, 10);
    let state = recordViolationReputation(base(), 'inspection', false, clock);
    state = recordViolationReputation(state, 'acreage_report', false, clock);
    state = adjustReputation(
      state,
      COUNTERPARTY.regulator,
      -2,
      'mmp annual update late',
      clock,
    );
    const marks = state.reputation?.violationMarks ?? {};
    expect(marks['inspection']).toBeDefined();
    expect(marks['acreage_report']).toBeDefined();
    expect(scoreOf(state)).toBe(50 - 4 - 4 - 2);
  });

  test('negative: replay of the same violation on the same day hits once', () => {
    const clock = clockAt(0, 10);
    const once = recordViolationReputation(
      base(),
      'acreage_report',
      false,
      clock,
    );
    const twice = recordViolationReputation(
      once,
      'acreage_report',
      false,
      clock,
    );
    expect(scoreOf(twice)).toBe(46);
    expect(
      getCounterpartyReputation(twice, COUNTERPARTY.regulator).violations,
    ).toBe(1);
  });

  test('invariant rejects an invalid violationMarks hit', () => {
    const state = base();
    const broken = {
      ...state,
      reputation: {
        ...state.reputation,
        counterparties: state.reputation?.counterparties ?? {},
        violationMarks: { spray_drift: { day: 1, hit: 5 } },
      },
    } as FarmState;
    expect(() => assertReputation(broken)).toThrow();
  });
});

describe('REG-06 bounded clean-year credit', () => {
  test('positive: a clean year credits exactly once', () => {
    const clock = clockAt(1, 330);
    const credited = recordRegulatorCleanYearCredit(base(), clock);
    expect(scoreOf(credited)).toBe(50 + REGULATOR_CLEAN_YEAR_CREDIT);
    const replayed = recordRegulatorCleanYearCredit(credited, clock);
    expect(scoreOf(replayed)).toBe(50 + REGULATOR_CLEAN_YEAR_CREDIT);
  });

  test('negative: any violation blocks the credit', () => {
    const clock = clockAt(1, 330);
    const dirty = recordViolation(base(), {
      kind: 'spray_drift',
      yearIndex: 1,
      day: 5,
    });
    expect(scoreOf(recordRegulatorCleanYearCredit(dirty, clock))).toBe(50);
  });

  test('positive: audit window awards the clean-year credit', () => {
    const state = withClock(base(), clockAt(0, 331));
    const audited = auditComplianceFilings(state, state.clock);
    expect(scoreOf(audited)).toBe(50 + REGULATOR_CLEAN_YEAR_CREDIT);
  });

  test('negative: a year with a violation gets no audit credit', () => {
    const dirty = recordViolation(withClock(base(), clockAt(0, 331)), {
      kind: 'spray_drift',
    });
    const audited = auditComplianceFilings(dirty, dirty.clock);
    expect(scoreOf(audited)).toBe(50);
  });
});

describe('REG-01 honest next-enabling-tool hint', () => {
  test('positive: an open violation names an honest non-tool status', () => {
    const withViolation = recordViolation(base(), { kind: 'spray_drift' });
    const view = regulatorStandingView(withViolation);
    expect(view.openViolations).toBe(1);
    expect(view.nextEnablingTool).toBe(REGULATOR_AWAITING_INSPECTION_STATUS);
    const visible = new Set(providerVisibleTools().map((tool) => tool.name));
    expect(visible.has(view.nextEnablingTool)).toBe(false);
  });

  test('negative: clean view names a read-only tool with readOnlyHint', () => {
    const view = regulatorStandingView(base());
    expect(view.openViolations).toBe(0);
    expect(view.nextEnablingTool).toBe('get_nmp_status');
    expect(view.readOnlyHint).toBe(true);
  });
});

describe('REG-05 zero-penalty obligations still apply the hit', () => {
  test('positive: missed lease_notice applies one regulator hit', () => {
    const state = base();
    const applications = [
      complianceFiledKey('acreage_report', 0, 100),
      complianceFiledKey('insurance_sales_closing', 0, 1),
    ];
    const seeded = withClock(
      {
        ...state,
        programsState: {
          applications,
          funds: state.programsState?.funds ?? {},
        },
      },
      clockAt(0, 186),
    );
    expect(scoreOf(seeded)).toBe(50);
    const swept = sweepComplianceFilings(seeded, seeded.clock, false);
    expect(scoreOf(swept)).toBe(46);
    // Replaying the same night must not double-charge.
    const replayed = sweepComplianceFilings(swept, swept.clock, false);
    expect(scoreOf(replayed)).toBe(46);
  });

  test('negative: an on-time requirement never touches the score', () => {
    const state = base();
    const applications = [
      complianceFiledKey('acreage_report', 0, 100),
      complianceFiledKey('insurance_sales_closing', 0, 1),
      complianceFiledKey('lease_notice', 0, 150),
    ];
    const seeded = withClock(
      {
        ...state,
        programsState: {
          applications,
          funds: state.programsState?.funds ?? {},
        },
      },
      clockAt(0, 186),
    );
    const swept = sweepComplianceFilings(seeded, seeded.clock, false);
    expect(scoreOf(swept)).toBe(50);
  });
});

describe('REG-09 re-filing cannot move the filed day', () => {
  test('positive: second file_report returns ALREADY_FILED', () => {
    const day100 = withClock(base(), clockAt(0, 100));
    const first = invoke('file_report', day100, {
      report_type: 'acreage_report',
    });
    expect(first.code).toBe('OK');
    const day300 = withClock(first.state, clockAt(0, 300));
    const second = invoke('file_report', day300, {
      report_type: 'acreage_report',
    });
    expect(second.code).toBe('ALREADY_FILED');
    expect(
      complianceFiledDay(
        second.state.programsState?.applications ?? [],
        'acreage_report',
        0,
      ),
    ).toBe(100);
  });
});

describe('REG-08 standing view filings count', () => {
  test('positive: a named filing increments regulatorStanding.filings', () => {
    const before = regulatorStandingView(base()).filings;
    const filed = invoke('file_report', withClock(base(), clockAt(0, 100)), {
      report_type: 'acreage_report',
    });
    expect(filed.code).toBe('OK');
    expect(regulatorStandingView(filed.state).filings).toBe(before + 1);
  });
});

describe('REG-03 MMP late path uses the single violation writer', () => {
  function mmpState(): FarmState {
    const state = base();
    const plan = {
      initialFiledAt: clockAt(0, 10),
      initialFeePaid: true,
      anniversaryMonth: null,
      anniversaryDayOfCropYear: 100,
      filings: [
        {
          id: 'MMP-0',
          kind: 'initial' as const,
          filedAt: clockAt(0, 10),
          coveredCropYearIndices: [0],
          animalUnitCapacity: 100,
          facilityInstanceIds: [],
          manureApplicationRecordIds: [],
          feeCents: 0,
          recordsRetainedThroughYearIndex: 0,
          submissionStatus: 'simulation_recorded_unverified' as const,
        },
      ],
    };
    return withClock(
      {
        ...state,
        extendedSystems: {
          ...state.extendedSystems,
          compliance: {
            filings: 0,
            ...(state.extendedSystems?.compliance ?? {}),
            manureManagementPlan: plan,
          },
        },
      },
      clockAt(1, 200),
    );
  }

  test('positive: a late MMP update increments violations and marks', () => {
    const state = mmpState();
    const swept = sweepMmpDeadlines(state, state.clock);
    expect(
      getCounterpartyReputation(swept, COUNTERPARTY.regulator).violations,
    ).toBe(1);
    expect(swept.reputation?.violationMarks?.['mmp_annual_update']).toBeDefined();
  });
});

describe('REG-10 water-setback third breach escalates', () => {
  function withBreachedField(state: FarmState): FarmState {
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    return {
      ...state,
      fields: [{ ...field, distanceToWaterM: 8 }],
      water: {
        rights: [
          {
            id: `WR-${field.id}`,
            sourceType: 'well' as const,
            acres: field.acres,
            annualLimitMl: 80,
            usedMl: 0,
          },
        ],
        wells: [
          {
            id: `WELL-${field.id}`,
            capacityLpm: 3_000,
            condition: 100,
          },
        ],
        irrigationEvents: [],
      },
    };
  }

  function order(state: FarmState, id: string, mm: number) {
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    return {
      id,
      operation: 'irrigate_run',
      fieldId: field.id,
      acres: field.acres,
      machineId: null,
      operatorId: null,
      priority: 0,
      createdTick: state.clock.ticks,
      dueDay: null,
      status: 'complete',
      progressPct: 100,
      totalDistanceKm: 0,
      remainingDistanceKm: 0,
      areaRateAcH: 0,
      startedTick: state.clock.ticks,
      lastProgressTick: state.clock.ticks,
      pausedReason: null,
      pausedDay: null,
      pausedYearIndex: null,
      effectData: { kind: 'irrigate_field' as const, mm },
    };
  }

  function pass(state: FarmState, id: string): FarmState {
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    // Each pass is a separate crop day so the well's daily capacity refills;
    // the setback counter is year-scoped, not day-scoped.
    const nextClock: SimClock = {
      ...state.clock,
      day: state.clock.day + 1,
      ticks: state.clock.ticks + 4,
    };
    const prepared: FarmState = {
      ...state,
      clock: nextClock,
      fields: [
        {
          ...field,
          soil: {
            ...field.soil,
            waterMm: field.soil.fieldCapacityMm * 0.5,
          },
        },
      ],
    };
    const wo = order(prepared, id, 25);
    return applyIrrigateCompletion(
      prepared,
      wo as never,
      wo.effectData,
      prepared.clock,
    );
  }

  function setbackViolations(state: FarmState): number {
    return (state.extendedSystems?.compliance?.violations ?? []).filter(
      (violation) => violation.reason?.startsWith('third water-setback') === true,
    ).length;
  }

  test('positive: the third breach records exactly one violation', () => {
    let state = withBreachedField(base());
    state = pass(state, 'WO-SB-1');
    expect(setbackViolations(state)).toBe(0);
    state = pass(state, 'WO-SB-2');
    expect(setbackViolations(state)).toBe(0);
    state = pass(state, 'WO-SB-3');
    expect(setbackViolations(state)).toBe(1);
    state = pass(state, 'WO-SB-4');
    expect(setbackViolations(state)).toBe(1);
  });
});

describe('REG-13 uninspected violations surface in deadlines/alerts', () => {
  test('positive: open violation appears in deadlines and alerts', () => {
    const withViolation = recordViolation(base(), {
      kind: 'spray_drift',
      day: 10,
    });
    const deadlines = namedDeadlines(withViolation, 0, 10);
    const row = deadlines.find(
      (deadline) => deadline.kind === 'compliance_violation',
    );
    expect(row).toBeDefined();
    expect(row?.enablingTool).toBe(REGULATOR_AWAITING_INSPECTION_STATUS);
    const alerts = environmentalReadinessAlerts(withViolation, undefined);
    expect(
      alerts.some((alert) => alert.id.startsWith('compliance_violation:')),
    ).toBe(true);
  });

  test('negative: an inspected violation is not re-alerted', () => {
    const withViolation = recordViolation(base(), {
      kind: 'spray_drift',
      day: 10,
    });
    const inspected: FarmState = {
      ...withViolation,
      extendedSystems: {
        ...withViolation.extendedSystems,
        compliance: {
          ...(withViolation.extendedSystems?.compliance ?? { filings: 0 }),
          filings: withViolation.extendedSystems?.compliance?.filings ?? 0,
          violations: (
            withViolation.extendedSystems?.compliance?.violations ?? []
          ).map((violation) => ({ ...violation, inspected: true })),
        },
      },
    };
    expect(
      namedDeadlines(inspected, 0, 10).some(
        (deadline) => deadline.kind === 'compliance_violation',
      ),
    ).toBe(false);
  });
});

describe('REG-11 spill notify is a real regulator interaction', () => {
  test('positive: notify records the spill report and credits standing', () => {
    const opened = openIncident(base(), 'chemical_spill', base().clock, 'ent-reg-11');
    if (!opened.ok) throw new Error('open incident failed');
    const before = scoreOf(opened.state);
    const result = respondToIncident(
      opened.state,
      opened.data.incidentId,
      'notify',
      opened.state.clock,
    );
    expect(result.ok).toBe(true);
    if (!result.ok) throw new Error('notify failed');
    expect(result.state.programsState?.applications).toContain(
      `spill_reported:${opened.data.incidentId}`,
    );
    expect(scoreOf(result.state)).toBe(before + 1);
    expect(result.state.notices.some((n) => n.code === 'SPILL_REPORTED')).toBe(
      true,
    );
    const replay = respondToIncident(
      result.state,
      opened.data.incidentId,
      'notify',
      result.state.clock,
    );
    expect(replay.ok).toBe(false);
  });
});

describe('REG-12 notice-to-comply producer and acknowledgment', () => {
  test('positive: an uncontained spill issues a notice that file_report clears', () => {
    const state = base();
    const seeded: FarmState = {
      ...state,
      clock: clockAt(0, 5),
      extendedSystems: {
        ...state.extendedSystems,
        waste: {
          spills: [
            {
              id: 'SP-ENT-12',
              material: 'fuel',
              quantity: 100,
              unit: 'L',
              recordedAt: clockAt(0, 1),
              reportingThresholdStatus: 'unconfigured' as const,
            },
          ],
        },
      },
    };
    const swept = advanceWasteNightTick(seeded, seeded.clock);
    const notice = swept.notices.find((n) => n.code === 'NOTICE_TO_COMPLY');
    expect(notice).toBeDefined();
    if (notice === undefined) throw new Error('missing notice');
    const filed = invoke('file_report', swept, {
      report_type: 'notice_to_comply',
      noticeId: notice.id,
    });
    expect(filed.code).toBe('OK');
  });
});

describe('REG-14 unknown counterparty id is rejected', () => {
  test('positive: regulator resolves; unknown id returns UNKNOWN_COUNTERPARTY', () => {
    const known = invoke('get_reputation', base(), {
      counterpartyId: 'regulator',
    });
    expect(known.code).toBe('OK');
    const unknown = invoke('get_reputation', base(), {
      counterpartyId: 'regulatorx',
    });
    expect(unknown.code).toBe('UNKNOWN_COUNTERPARTY');
  });
});

describe('REG-02 regulator is a stable abstract-key record', () => {
  test('positive: get_reputation(regulator) returns a stable id and band', () => {
    const result = invoke('get_reputation', base(), {
      counterpartyId: 'regulator',
    });
    expect(result.code).toBe('OK');
    const data = result.data as { id?: string; band?: string };
    expect(data.id).toBe('regulator');
    expect(data.band).toBe('neutral');
  });
});
