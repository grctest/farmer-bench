/** CRP entity-readiness implementation regressions (CR-01..CR-12). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  crpPaymentDay,
  FSA_CALIBRATED_RULES,
} from '../../../src/farmbench/engine/calibrated-finance.ts';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  inspectionLotteryNight,
  statusNoticesNight,
} from '../../../src/farmbench/engine/finance/compliance-night.ts';
import { crpRentalNight } from '../../../src/farmbench/engine/finance/transfers-night.ts';
import { namedDeadlines } from '../../../src/farmbench/engine/observe-alerts.ts';
import {
  crpContractKey,
  crpEnrollmentEffects,
  crpPaidForYear,
} from '../../../src/farmbench/engine/programs.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import type { ToolInvocationResult } from '../../../src/farmbench/tools/registry-types.ts';

const catalog = await loadCatalogBundle();

function base(): FarmState {
  return buildStartingState(catalog);
}

/** Runs one dispatcher call against a fresh session holding the given state. */
async function invoke(
  state: FarmState,
  name: string,
  args: Record<string, unknown>,
): Promise<ToolInvocationResult & { readonly state: FarmState }> {
  const run = await createRun({ seed: 'crp-implementation' });
  const session = createSession({ ...run, state });
  const result = await invokeTool(session, name, args);
  return { ...result, state: session.run.state };
}

/** Dispatcher read of get_programs on the given state. */
async function getPrograms(state: FarmState): Promise<ToolInvocationResult> {
  const run = await createRun({ seed: 'crp-implementation' });
  const session = createSession({ ...run, state });
  return invokeTool(session, 'get_programs', {});
}

/** Applies a clock day to a state through the canonical tick clock. */
function atDay(state: FarmState, day: number, yearIndex = 0): FarmState {
  return {
    ...state,
    clock: clockAtTick((yearIndex * 365 + day - 1) * 4),
  };
}

/** Opening state plus a current-year cover_mix acreage report for 40 acres. */
function withCoverReport(state: FarmState, acres = 40): FarmState {
  return {
    ...state,
    programsState: {
      applications: [
        `acreage_report:${state.clock.yearIndex}:cover_mix:${acres}:1`,
      ],
      funds: state.programsState?.funds ?? {},
    },
  };
}

function nightContext(state: FarmState) {
  return {
    clock: state.clock,
    seed: 'crp-implementation',
    inspectionProbability: 0,
  };
}

describe('CR-01 enrolment deadline and signup window', () => {
  test('day 31 (deadline passed, window closed) returns MISSED_ENROLMENT and mutates nothing', async () => {
    const state = atDay(withCoverReport(base()), 31);
    const result = await invoke(state, 'enroll_crp', {
      parcelId: 'home_place_40',
      leaseId: 'home_place_40',
    });
    expect(result.code).toBe('MISSED_ENROLMENT');
    expect(result.state.programsState?.applications ?? []).not.toContain(
      'crp:home_place_40',
    );
  });

  test('day 20 inside the day-30 window with a timely cover report enrols', async () => {
    const state = atDay(withCoverReport(base()), 20);
    const result = await invoke(state, 'enroll_crp', {
      parcelId: 'home_place_40',
      leaseId: 'home_place_40',
    });
    expect(result.code).toBe('OK');
    expect(result.state.programsState?.applications).toContain(
      'crp:home_place_40',
    );
  });

  test('the fall signup window still accepts an enrolment', async () => {
    const state = atDay(
      withCoverReport(base()),
      FSA_CALIBRATED_RULES.signupStartDay + 1,
    );
    const result = await invoke(state, 'enroll_crp', {
      parcelId: 'home_place_40',
      leaseId: 'home_place_40',
    });
    expect(result.code).toBe('OK');
  });

  test('after the signup window closes returns SIGNUP_WINDOW_CLOSED', async () => {
    const state = atDay(
      withCoverReport(base()),
      FSA_CALIBRATED_RULES.signupEndDay + 1,
    );
    const result = await invoke(state, 'enroll_crp', {
      parcelId: 'home_place_40',
      leaseId: 'home_place_40',
    });
    expect(result.code).toBe('SIGNUP_WINDOW_CLOSED');
    expect(result.state.programsState?.applications ?? []).not.toContain(
      'crp:home_place_40',
    );
  });
});

describe('CR-02 the opening lease is a reachable CRP-eligible parcel', () => {
  test('home_place_40 is program eligible and enrols on day 1 with its lease', async () => {
    const state = withCoverReport(base());
    const result = await invoke(state, 'enroll_crp', {
      parcelId: 'home_place_40',
      leaseId: 'home_place_40',
    });
    expect(result.code).toBe('OK');
  });

  test('a non-eligible held parcel is still refused', async () => {
    const starting = base();
    const state: FarmState = {
      ...starting,
      land: {
        parcels: [
          ...starting.land.parcels,
          {
            parcelId: 'river_bottom_80',
            acres: 80,
            soilClass: 'A',
            tenure: 'owned',
            annualRentCents: null,
            marketValueCents: 1_000_000,
          },
        ],
      },
    };
    const result = await invoke(withCoverReport(state, 80), 'enroll_crp', {
      parcelId: 'river_bottom_80',
    });
    expect(result.code).toBe('VALIDATION_ERROR');
    expect((result.data as { rejectionCode?: string }).rejectionCode).toBe(
      'PARCEL_NOT_PROGRAM_ELIGIBLE',
    );
  });
});

describe('CR-03 enroll_crp provider schema and leased-parcel requirement', () => {
  test('exported schema advertises leaseId beside parcelId', async () => {
    const { exportToolSchemas } = await import(
      '../../../src/farmbench/tools/registry.ts'
    );
    const schema = exportToolSchemas().find(
      (entry) => entry.name === 'enroll_crp',
    );
    const properties = schema?.inputSchema?.properties as
      | Record<string, unknown>
      | undefined;
    expect(properties?.['parcelId']).toBeDefined();
    expect(properties?.['leaseId']).toBeDefined();
  });

  test('a leased parcel without leaseId is refused with LEASE_REQUIRED and no change', async () => {
    const state = withCoverReport(base());
    const result = await invoke(state, 'enroll_crp', {
      parcelId: 'home_place_40',
    });
    expect(result.code).toBe('LEASE_REQUIRED');
    expect(
      (result.data as { enablingTool?: string }).enablingTool,
    ).toBeDefined();
    expect(result.state.programsState?.applications ?? []).not.toContain(
      'crp:home_place_40',
    );
  });

  test('a leased parcel with the active leaseId returns OK and echoes leaseId', async () => {
    const state = withCoverReport(base());
    const result = await invoke(state, 'enroll_crp', {
      parcelId: 'home_place_40',
      leaseId: 'home_place_40',
    });
    expect(result.code).toBe('OK');
    expect((result.data as { leaseId?: string }).leaseId).toBe('home_place_40');
  });
});

describe('CR-04 breach is detected from the persisted violation', () => {
  test('a recorded crp_planting violation withholds the rental after harvest', async () => {
    const baseState = base();
    const state: FarmState = {
      ...baseState,
      clock: { ...baseState.clock, day: crpPaymentDay() },
      programsState: {
        applications: ['crp:crp_ready_strip_35'],
        funds: {},
      },
      land: {
        parcels: [
          ...baseState.land.parcels,
          {
            parcelId: 'crp_ready_strip_35',
            acres: 35,
            soilClass: 'C',
            tenure: 'owned' as const,
            annualRentCents: null,
            marketValueCents: 6_300_000,
          },
        ],
      },
      fields: [
        ...baseState.fields,
        {
          ...baseState.fields[0]!,
          id: 'F-CRP',
          parcelId: 'crp_ready_strip_35',
          acres: 35,
          cropStand: undefined,
        },
      ],
      extendedSystems: {
        ...baseState.extendedSystems,
        compliance: {
          filings: 0,
          violations: [
            {
              id: 'VIOL-CRP-1',
              kind: 'crp_planting',
              fieldId: 'F-CRP',
              yearIndex: 0,
              day: 100,
              inspected: false,
            },
          ],
        },
      },
    };
    const next = crpRentalNight(state, nightContext(state));
    expect(next.programsState?.applications ?? []).not.toContain(
      'crp:crp_ready_strip_35',
    );
    expect(next.notices.some((notice) => notice.code === 'CRP_BREACH')).toBe(
      true,
    );
  });
});

describe('CR-05 cover acreage report and 5% spot check', () => {
  test('a matching cover_mix report is accepted', async () => {
    const state = atDay(withCoverReport(base(), 40), 20);
    const result = await invoke(state, 'enroll_crp', {
      parcelId: 'home_place_40',
      leaseId: 'home_place_40',
    });
    expect(result.code).toBe('OK');
  });

  test('a cover_mix report far from the parcel acres fails the spot check', async () => {
    const state = atDay(withCoverReport(base(), 10), 20);
    const result = await invoke(state, 'enroll_crp', {
      parcelId: 'home_place_40',
      leaseId: 'home_place_40',
    });
    expect(result.code).toBe('ACREAGE_SPOT_CHECK_FAILED');
    expect(
      (result.data as { acreageSpotCheck?: { passed: boolean } })
        .acreageSpotCheck?.passed,
    ).toBe(false);
    expect(result.state.programsState?.applications ?? []).not.toContain(
      'crp:home_place_40',
    );
  });

  test('a corn report does not satisfy the CRP cover report gate', async () => {
    const state = atDay(base(), 20);
    const withCorn: FarmState = {
      ...state,
      programsState: {
        applications: ['acreage_report:0:corn:40:1'],
        funds: {},
      },
    };
    const result = await invoke(withCorn, 'enroll_crp', {
      parcelId: 'home_place_40',
      leaseId: 'home_place_40',
    });
    expect(result.code).toBe('MISSING_ACREAGE_REPORT');
  });
});

describe('CR-06 the inspection lottery does not fine a crp_planting breach twice', () => {
  test('a crp_planting violation is skipped by the lottery', async () => {
    const state: FarmState = {
      ...base(),
      extendedSystems: {
        ...base().extendedSystems,
        compliance: {
          filings: 0,
          violations: [
            {
              id: 'VIOL-CRP-2',
              kind: 'crp_planting',
              fieldId: 'F-001',
              yearIndex: 0,
              day: 100,
              inspected: false,
            },
          ],
        },
      },
    };
    const next = inspectionLotteryNight(state, {
      clock: state.clock,
      seed: 'crp-implementation',
      inspectionProbability: 1,
    });
    expect(
      next.notices.some((notice) => notice.code === 'INSPECTION_FINE'),
    ).toBe(false);
    expect(next.finance.cashCents).toBe(state.finance.cashCents);
  });
});

describe('CR-07 get_programs publishes the CRP terms before enrolment', () => {
  test('a fresh state still sees CRP eligibility, deadlines and rate', async () => {
    const state = base();
    const result = await getPrograms(state);
    expect(result.code).toBe('OK');
    const programs = (result.data as { programs: Record<string, unknown>[] })
      .programs;
    const crp = programs.find((entry) => entry['programId'] === 'crp');
    expect(crp).toBeDefined();
    expect(crp?.['eligibleParcels']).toContain('home_place_40');
    expect(crp?.['rentalCentsPerAcre']).toBe(26750);
    expect(crp?.['enrolmentDeadlineDay']).toBe(30);
    expect(crp?.['acreageReportDeadlineDay']).toBe(137);
    const deadlines = crp?.['deadlines'] as readonly Record<string, unknown>[];
    expect(
      deadlines.some(
        (deadline) =>
          deadline['id'] === 'crp_enrollment' &&
          deadline['enablingTool'] === 'enroll_crp',
      ),
    ).toBe(true);
  });

  test('enrolled state reports enrolled acres and the contract term', async () => {
    const state = atDay(withCoverReport(base()), 20);
    const enrolled = await invoke(state, 'enroll_crp', {
      parcelId: 'home_place_40',
      leaseId: 'home_place_40',
    });
    const result = await getPrograms(enrolled.state);
    const programs = (result.data as { programs: Record<string, unknown>[] })
      .programs;
    const crp = programs.find((entry) => entry['programId'] === 'crp');
    expect(crp?.['enrolledParcels']).toEqual(['home_place_40']);
    expect(crp?.['enrolledAcres']).toBe(40);
    expect(crp?.['contracts']).toBeDefined();
  });
});

describe('CR-08 contract term is persisted and prices early exit', () => {
  test('enrolment persists the contract marker and early exit is refused', async () => {
    const state = atDay(withCoverReport(base()), 20);
    const enrolled = await invoke(state, 'enroll_crp', {
      parcelId: 'home_place_40',
      leaseId: 'home_place_40',
    });
    expect(enrolled.state.programsState?.applications).toContain(
      crpContractKey('home_place_40', 0),
    );
    const yearOne = atDay(enrolled.state, 20, 1);
    const refused = await invoke(yearOne, 'unenroll_crp', {
      parcelId: 'home_place_40',
    });
    expect(refused.code).toBe('CRP_CONTRACT_ACTIVE');
    expect((refused.data as { remainingYears?: number }).remainingYears).toBe(
      9,
    );
    expect(refused.state).toBe(yearOne);
  });

  test('acceptClawback exits early and posts the clawback', async () => {
    const state = atDay(withCoverReport(base()), 20);
    const enrolled = await invoke(state, 'enroll_crp', {
      parcelId: 'home_place_40',
      leaseId: 'home_place_40',
    });
    const yearOne = atDay(enrolled.state, 20, 1);
    const exit = await invoke(yearOne, 'unenroll_crp', {
      parcelId: 'home_place_40',
      acceptClawback: true,
    });
    expect(exit.code).toBe('OK');
    expect(
      (exit.data as { earlyExitClawbackCents?: number }).earlyExitClawbackCents,
    ).toBeGreaterThan(0);
    expect(exit.state.programsState?.applications ?? []).not.toContain(
      'crp:home_place_40',
    );
  });

  test('after the contract term expires unenrolment is free', async () => {
    const state = atDay(withCoverReport(base()), 20);
    const enrolled = await invoke(state, 'enroll_crp', {
      parcelId: 'home_place_40',
      leaseId: 'home_place_40',
    });
    const expired = atDay(enrolled.state, 20, 13);
    const exit = await invoke(expired, 'unenroll_crp', {
      parcelId: 'home_place_40',
    });
    expect(exit.code).toBe('OK');
    expect(
      (exit.data as { earlyExitClawbackCents?: number }).earlyExitClawbackCents,
    ).toBe(0);
  });
});

describe('CR-09 the rental sweep fires on the advertised payment day', () => {
  function enrolledState(day: number): FarmState {
    const starting = base();
    const state: FarmState = {
      ...starting,
      clock: { ...starting.clock, day },
      programsState: {
        applications: ['crp:crp_ready_strip_35'],
        funds: {},
      },
      land: {
        parcels: [
          ...starting.land.parcels,
          {
            parcelId: 'crp_ready_strip_35',
            acres: 35,
            soilClass: 'C',
            tenure: 'owned',
            annualRentCents: null,
          },
        ],
      },
    };
    return state;
  }

  test('nothing posts on legacy day 200', async () => {
    const state = enrolledState(200);
    const next = crpRentalNight(state, nightContext(state));
    expect(crpPaidForYear(next.programsState?.funds, 0)).toBe(false);
    expect(next.finance.cashCents).toBe(state.finance.cashCents);
  });

  test('the rental posts on the advertised day', async () => {
    const state = enrolledState(crpPaymentDay());
    const next = crpRentalNight(state, nightContext(state));
    expect(crpPaidForYear(next.programsState?.funds, 0)).toBe(true);
    expect(next.finance.cashCents).toBeGreaterThan(state.finance.cashCents);
  });
});

describe('CR-10 no pending-review notice and actionable enabling tour', () => {
  test('an enrolled CRP key emits no PROGRAM_APPLICATION_PENDING notice', async () => {
    const state: FarmState = {
      ...base(),
      programsState: {
        applications: ['crp:home_place_40', 'arc_plc:ARC:corn'],
        funds: {},
      },
    };
    const next = statusNoticesNight(state, nightContext(state));
    const pending = next.notices.filter(
      (notice) => notice.code === 'PROGRAM_APPLICATION_PENDING',
    );
    expect(
      pending.some((notice) => notice.message.includes('crp:home_place_40')),
    ).toBe(false);
    expect(
      pending.some((notice) => notice.message.includes('arc_plc:ARC:corn')),
    ).toBe(true);
  });

  test('the CRP rental deadline points at an actionable readout tool', async () => {
    const state: FarmState = {
      ...base(),
      programsState: {
        applications: ['crp:home_place_40'],
        funds: {},
      },
    };
    const deadlines = namedDeadlines(
      state,
      state.clock.yearIndex,
      state.clock.day,
    );
    const rental = deadlines.find((deadline) =>
      deadline.id.startsWith('crp:rental'),
    );
    expect(rental?.enablingTool).toBe('get_programs');
  });
});

describe('CR-11 crpEnrollmentEffects reports the right rent obligation', () => {
  test('an owned parcel carries no rent obligation', async () => {
    expect(crpEnrollmentEffects(35, 35, false, false).rentObligationAcres).toBe(
      0,
    );
  });

  test('a rented parcel still carries rent unless the landlord consented', async () => {
    expect(crpEnrollmentEffects(35, 35, true, false).rentObligationAcres).toBe(
      35,
    );
    expect(crpEnrollmentEffects(35, 35, true, true).rentObligationAcres).toBe(
      0,
    );
  });
});

describe('CR-12 enroll_crp description describes the calibrated program', () => {
  test('the description names the calibrated band and does not say provisional', async () => {
    const { leasesToolEntries } = await import(
      '../../../src/farmbench/tools/registry/leases.ts'
    );
    const description = leasesToolEntries.find(
      (candidate) => candidate.tool.name === 'enroll_crp',
    )?.tool.description;
    expect(description).toContain('26,750');
    expect(description.toLowerCase()).not.toContain('provisional');
  });
});
