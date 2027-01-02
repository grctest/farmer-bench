/**
 * Entity-readiness regressions for the crop-insurance policy findings
 * CI-05 .. CI-16 (prompt_results/entity-readiness/finance/crop-insurance-policy).
 */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import { insuranceSettlementNight } from '../../../src/farmbench/engine/finance/insurance-night.ts';
import { upcomingObligationItems } from '../../../src/farmbench/engine/finance/obligations-night.ts';
import { createFinanceSystem } from '../../../src/farmbench/engine/finance-system.ts';
import {
  indemnityCents,
  indemnityCentsFromPolicy,
  PREVENTED_PLANTING_KIND,
  preventedPlantingAcresBlock,
  RMA_INSURANCE_DEADLINES,
  rmaInsurancePremiumCents,
  settleDuePreventedPlanting,
} from '../../../src/farmbench/engine/insurance-engine.ts';
import { accountBalanceCents } from '../../../src/farmbench/engine/ledger.ts';
import {
  acreageReportKey,
  programDocFiledKey,
} from '../../../src/farmbench/engine/programs.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../../src/farmbench/tools/registry.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#contractors-insurance-adjuster]]
const SEED = 'crop-insurance-policy-entity-readiness';
const catalog = await loadCatalogBundle();

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown>,
): { code: string; state: FarmState; data: unknown } {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { seed: SEED, catalog }) as {
    code: string;
    state: FarmState;
    data: unknown;
  };
}

function dataOf(result: { data: unknown }): Record<string, unknown> {
  return typeof result.data === 'object' && result.data !== null
    ? (result.data as Record<string, unknown>)
    : {};
}

function atDay(
  state: FarmState,
  day: number,
  yearIndex = state.clock.yearIndex,
): FarmState {
  return {
    ...state,
    clock: {
      ...state.clock,
      yearIndex,
      day,
      ticks: yearIndex * 1460 + (day - 1) * 4,
      phase: 'morning',
    },
  };
}

/** Coherent night clock for a crop-year day (ticks/phase match the day). */
function nightClock(state: FarmState, day: number) {
  return {
    ...state.clock,
    day,
    phase: 'night' as const,
    ticks: state.clock.yearIndex * 1460 + (day - 1) * 4 + 3,
  };
}

function withDocuments(state: FarmState): FarmState {
  const yearIndex = state.clock.yearIndex;
  return {
    ...state,
    programsState: {
      applications: [
        ...(state.programsState?.applications ?? []),
        acreageReportKey({ yearIndex, crop: 'corn', filedAcres: 40 }),
        programDocFiledKey('proof_of_loss:corn'),
      ],
      funds: state.programsState?.funds ?? {},
    },
  };
}

function withCompliance(state: FarmState): FarmState {
  return {
    ...state,
    programsState: {
      applications: [
        ...(state.programsState?.applications ?? []),
        'filed:acreage_report:137',
        'filed:insurance_sales_closing:15',
      ],
      funds: state.programsState?.funds ?? {},
    },
  };
}

/** A qualifying natural event is the persisted evidence that dates a loss. */
function withDrought(state: FarmState, day: number): FarmState {
  return {
    ...state,
    events: [
      ...state.events,
      {
        id: `EVT-LOSS-${day}`,
        eventId: 'drought',
        name: 'Drought',
        day,
        yearIndex: state.clock.yearIndex,
        phase: 'morning',
        startTick: 0,
        expiresAtTick: 400,
        severity: 'high' as const,
        affectedSystems: ['fields'],
      },
    ],
  };
}

function enroll(state: FarmState, policyId: string, acres = 40): FarmState {
  const result = invoke('enroll_insurance', state, {
    policyId,
    coverageLevel: 0.8,
    insuredAcres: acres,
  });
  expect(result.code).toBe('OK');
  return result.state;
}

async function base(): Promise<FarmState> {
  return buildStartingState(catalog);
}

describe('CI-10 payable wall ignores lapsed prior-year policies', () => {
  test('a year-0 policy is not a year-1 premium until renewed', async () => {
    const enrolled = enroll(await base(), 'POL-CI10');
    const policy = enrolled.insurance?.policies[0];
    if (policy === undefined) throw new Error('missing policy');

    const year0Wall = upcomingObligationItems(atDay(enrolled, 100), 100);
    const year0Row = year0Wall.items.find(
      (item) => item.id === 'crop-premium-POL-CI10',
    );
    expect(year0Row?.amountCents).toBe(policy.premiumCents);

    const lapsedYear = atDay(enrolled, 1, 1);
    const lapsedWall = upcomingObligationItems(lapsedYear, 200);
    expect(
      lapsedWall.items.some((item) => item.id === 'crop-premium-POL-CI10'),
    ).toBe(false);

    const renewed = invoke('enroll_insurance', lapsedYear, {
      action: 'renew',
      policyId: 'POL-CI10',
    });
    expect(renewed.code).toBe('OK');
    const renewedWall = upcomingObligationItems(renewed.state, 200);
    const renewedRow = renewedWall.items.find(
      (item) => item.id === 'crop-premium-POL-CI10',
    );
    expect(renewedRow?.amountCents).toBe(policy.premiumCents);

    const clock = {
      ...renewed.state.clock,
      day: policy.premiumDueDay,
      phase: 'night' as const,
      ticks: 1 * 1460 + (policy.premiumDueDay - 1) * 4 + 3,
    };
    const billed = createFinanceSystem().run(
      { ...renewed.state, clock },
      { completedClock: clock, seed: SEED },
    );
    expect(accountBalanceCents(billed.ledger, 'insurance')).toBe(
      policy.premiumCents,
    );
  });
});

describe('CI-11 report_crop_loss requires persisted loss evidence', () => {
  test('an unevidenced caller lossDay is refused as NO_LOSS_RECORD', async () => {
    const state = withDocuments(await base());
    const enrolled = atDay(enroll(state, 'POL-CI11'), 100);
    const refused = invoke('report_crop_loss', enrolled, {
      policyId: 'POL-CI11',
      lossDay: 50,
      reportedDay: 100,
    });
    expect(refused.code).toBe('NO_LOSS_RECORD');
    expect(refused.state).toBe(enrolled);
    expect(dataOf(refused)['enablingTool']).toBe('harvest_field');
    expect(dataOf(refused)['ignoredArgs']).toContain('lossDay');
  });

  test('a qualifying event dates the loss and a late report is CLAIM_LATE', async () => {
    const enrolled = enroll(withDocuments(await base()), 'POL-CI11B');
    const evidenced = withDrought(enrolled, 100);
    const timely = invoke('report_crop_loss', atDay(evidenced, 102), {
      policyId: 'POL-CI11B',
      lossDay: 100,
      reportedDay: 102,
    });
    expect(timely.code).toBe('OK');
    expect(dataOf(timely)['lossDay']).toBe(100);

    const late = invoke('report_crop_loss', atDay(evidenced, 200), {
      policyId: 'POL-CI11B',
      lossDay: 100,
      reportedDay: 200,
    });
    expect(late.code).toBe('CLAIM_LATE');
  });
});

describe('CI-14 status readout carries claim counts and next actions', () => {
  test('an active policy points to report_crop_loss and exposes the pp factor', async () => {
    const enrolled = enroll(await base(), 'POL-CI14');
    const status = dataOf(invoke('get_insurance_status', enrolled, {}));
    const policy = (status['policies'] as Record<string, unknown>[])[0]!;
    expect(policy['active']).toBe(true);
    expect(policy['claimCount']).toBe(0);
    expect(policy['nextAction']).toBe('report_crop_loss');
    expect(policy['enablingArgs']).toEqual({ policyId: 'POL-CI14' });
    const basis = status['coverageBasis'] as {
      quotes: Record<string, unknown>[];
    };
    for (const quote of basis.quotes) {
      expect(typeof quote['preventedPlantingFactor']).toBe('number');
    }
  });

  test('a denied claim points to the appeal tool with one recorded claim', async () => {
    const enrolled = enroll(withDocuments(await base()), 'POL-CI14B');
    const evidenced = withDrought(enrolled, 100);
    const filedLate = invoke('report_crop_loss', atDay(evidenced, 200), {
      policyId: 'POL-CI14B',
      lossDay: 100,
      reportedDay: 200,
    });
    expect(filedLate.code).toBe('CLAIM_LATE');
    const harvested: FarmState = {
      ...withCompliance(filedLate.state),
      harvestLog: [
        {
          cropId: 'corn',
          yearIndex: 0,
          day: 300,
          bushels: 0,
          acres: 40,
        },
      ],
    };
    const clock = nightClock(harvested, 365);
    const settled = insuranceSettlementNight(
      { ...harvested, clock },
      { clock, seed: SEED, inspectionProbability: 0 },
    );
    const status = dataOf(invoke('get_insurance_status', settled, {}));
    const policy = (status['policies'] as Record<string, unknown>[])[0]!;
    expect(policy['claimCount']).toBe(1);
    expect(policy['nextAction']).toBe('appeal_insurance_denial');
    expect(
      (policy['enablingArgs'] as Record<string, unknown>)['policyId'],
    ).toBe('POL-CI14B');
  });
});

describe('CI-15 MISSING_DOCUMENT names the missing item and enabling tool', () => {
  test('an unfiled acreage report names file_acreage_report', async () => {
    const enrolled = enroll(await base(), 'POL-CI15');
    const mandated = invoke(
      'report_crop_loss',
      atDay(withDrought(enrolled, 100), 101),
      {
        policyId: 'POL-CI15',
        lossDay: 100,
        reportedDay: 101,
      },
    );
    expect(mandated.code).toBe('MISSING_DOCUMENT');
    expect(dataOf(mandated)['missing']).toEqual([
      'acreage_report',
      'proof_of_loss',
    ]);
    expect(dataOf(mandated)['enablingTool']).toBe('file_acreage_report');
  });

  test('a filed acreage report still needs the proof of loss', async () => {
    const enrolled = enroll(await base(), 'POL-CI15B');
    const acreageOnly: FarmState = {
      ...enrolled,
      programsState: {
        applications: [
          ...(enrolled.programsState?.applications ?? []),
          acreageReportKey({ yearIndex: 0, crop: 'corn', filedAcres: 40 }),
        ],
        funds: enrolled.programsState?.funds ?? {},
      },
    };
    const mandated = invoke(
      'report_crop_loss',
      atDay(withDrought(acreageOnly, 100), 101),
      {
        policyId: 'POL-CI15B',
        lossDay: 100,
        reportedDay: 101,
      },
    );
    expect(mandated.code).toBe('MISSING_DOCUMENT');
    expect(dataOf(mandated)['missing']).toEqual(['proof_of_loss']);
    expect(dataOf(mandated)['enablingTool']).toBe('close_program_documents');
  });
});

describe('CI-08 insurance fraud records a persisted standing consequence', () => {
  test('a fraud settlement lowers insurer standing and increments defaults', async () => {
    const enrolled = enroll(await base(), 'POL-CI08');
    const clock = nightClock(enrolled, 365);
    const settled = insuranceSettlementNight(
      { ...enrolled, clock },
      { clock, seed: SEED, inspectionProbability: 0 },
    );
    expect(
      settled.notices.some((notice) => notice.code === 'INSURANCE_FRAUD'),
    ).toBe(true);
    const insurer = settled.reputation?.counterparties?.['crop_insurer'];
    expect(insurer?.score).toBe(25);
    expect(insurer?.defaults).toBe(1);
    const status = dataOf(invoke('get_insurance_status', settled, {}));
    const standing = status['insurerStanding'] as Record<string, unknown>;
    expect(standing['score']).toBe(25);
    expect(standing['defaults']).toBe(1);
  });

  test('a clean paid claim leaves insurer standing untouched', async () => {
    const enrolled = enroll(withDocuments(await base()), 'POL-CI08B');
    const evidenced = withDrought(enrolled, 280);
    const filed = invoke('report_crop_loss', atDay(evidenced, 281), {
      policyId: 'POL-CI08B',
      lossDay: 280,
      reportedDay: 281,
    });
    expect(filed.code).toBe('OK');
    const harvested: FarmState = {
      ...withCompliance(filed.state),
      harvestLog: [
        {
          cropId: 'corn',
          yearIndex: 0,
          day: 300,
          bushels: 0,
          acres: 40,
        },
      ],
    };
    const clock = nightClock(harvested, 365);
    const settled = insuranceSettlementNight(
      { ...harvested, clock },
      { clock, seed: SEED, inspectionProbability: 0 },
    );
    expect(settled.insurance?.policies?.[0]?.settledCents ?? 0).toBeGreaterThan(
      0,
    );
    expect(
      settled.reputation?.counterparties?.['crop_insurer'],
    ).toBeUndefined();
    expect(() => assertStateInvariants(settled)).not.toThrow();
  });
});

describe('CI-09 caller premium and deadline keys are echoed as ignored', () => {
  test('enroll_insurance keeps the catalog premium and RMA deadlines', async () => {
    const result = invoke('enroll_insurance', await base(), {
      policyId: 'POL-CI09',
      coverageLevel: 0.8,
      insuredAcres: 40,
      premiumCents: 1,
      salesClosingDay: 5,
      acreageReportDay: 5,
      premiumDueDay: 5,
    });
    expect(result.code).toBe('OK');
    expect(dataOf(result)['ignoredArgs']).toEqual(
      expect.arrayContaining([
        'premiumCents',
        'salesClosingDay',
        'acreageReportDay',
        'premiumDueDay',
      ]),
    );
    const policy = result.state.insurance?.policies[0];
    expect(policy?.premiumCents).toBe(rmaInsurancePremiumCents('corn', 80, 40));
    expect(policy?.salesClosingDay).toBe(
      RMA_INSURANCE_DEADLINES.salesClosingDay,
    );
    expect(policy?.acreageReportDay).toBe(
      RMA_INSURANCE_DEADLINES.acreageReportDay,
    );
    expect(policy?.premiumDueDay).toBe(RMA_INSURANCE_DEADLINES.premiumDueDay);
  });
});

/** Adds an active flood event on the current day so a PP claim can be filed. */
function withFloodEvent(state: FarmState): FarmState {
  return {
    ...state,
    events: [
      ...state.events,
      {
        id: 'EVT-CIE-FLOOD',
        eventId: 'flood',
        name: 'flood',
        day: state.clock.day,
        yearIndex: state.clock.yearIndex,
        phase: state.clock.phase,
        startTick: state.clock.ticks,
        expiresAtTick: state.clock.ticks + 400,
        severity: 'high' as const,
        affectedSystems: ['fields'],
      },
    ],
  };
}

/** Adds the filed acreage report a prevented-planting claim requires. */
function withFiledAcreage(state: FarmState, acres = 10): FarmState {
  return {
    ...state,
    programsState: {
      applications: [
        ...(state.programsState?.applications ?? []),
        acreageReportKey({
          yearIndex: state.clock.yearIndex,
          crop: 'corn',
          filedAcres: acres,
        }),
      ],
      funds: state.programsState?.funds ?? {},
    },
  };
}

/** Enrolls, files and claims so a due prevented-planting item exists. */
async function preventedPlantingDue(): Promise<{
  readonly state: FarmState;
  readonly dueDay: number;
}> {
  const enrolled = enroll(await base(), 'POL-CIE05', 10);
  const prepared = withFloodEvent(withFiledAcreage(enrolled, 10));
  const claimed = invoke('claim_prevented_planting', prepared, {
    policyId: 'POL-CIE05',
    eventId: 'flood',
    acres: 10,
  });
  expect(claimed.code).toBe('OK');
  const item = claimed.state.scheduled.find(
    (entry) => entry.kind === PREVENTED_PLANTING_KIND,
  );
  if (item === undefined) throw new Error('missing scheduled PP item');
  return { state: claimed.state, dueDay: item.dueDay };
}

describe('CIE-04 zoned paths honour the prevented-planting encumbrance', () => {
  test('a zoned field cannot be planted after a prevented-planting claim', async () => {
    const state = await base();
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    expect(field.zones?.length ?? 0).toBeGreaterThan(0);
    const encumbered: FarmState = {
      ...state,
      programsState: {
        applications: state.programsState?.applications ?? [],
        funds: {
          ...(state.programsState?.funds ?? {}),
          [`pp_claimed:corn:${state.clock.yearIndex}`]: 10,
        },
      },
    };
    const planted = invoke('plant_field', encumbered, {
      fieldId: field.id,
      cropId: 'corn',
    });
    expect(planted.code).toBe('PRECONDITION_FAILED');
    expect(dataOf(planted)['encumberedAcres']).toBe(10);
    expect(planted.state.workOrders.length).toBe(encumbered.workOrders.length);
  });

  test('a zoned stand cannot be harvested after a prevented-planting claim', async () => {
    const state = await base();
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const zone = field.zones?.[0];
    if (zone === undefined) throw new Error('missing opening zone');
    const encumbered: FarmState = {
      ...state,
      fields: state.fields.map((candidate) =>
        candidate.id === field.id
          ? {
              ...candidate,
              zones: candidate.zones?.map((candidateZone) =>
                candidateZone.id === zone.id
                  ? {
                      ...candidateZone,
                      trafficable: true,
                      cropStand: {
                        cropId: 'corn',
                        plantingYear: state.clock.yearIndex,
                        plantingDay: 100,
                        stage: 'mature',
                      } as never,
                    }
                  : candidateZone,
              ),
            }
          : candidate,
      ),
      programsState: {
        applications: state.programsState?.applications ?? [],
        funds: {
          ...(state.programsState?.funds ?? {}),
          [`pp_claimed:corn:${state.clock.yearIndex}`]: 10,
        },
      },
    };
    const harvested = invoke('harvest_field', encumbered, {
      fieldId: field.id,
    });
    expect(harvested.code).toBe('PRECONDITION_FAILED');
    expect(dataOf(harvested)['encumberedAcres']).toBe(10);
    expect(harvested.state.workOrders.length).toBe(
      encumbered.workOrders.length,
    );
  });

  test('crop indemnity excludes the prevented-planting acreage', async () => {
    const state = await base();
    const policy = {
      ...enroll(state, 'POL-CIE04', 40).insurance!.policies[0]!,
      harvestPriceCentsPerBu: 500,
    };
    const harvested: FarmState = {
      ...state,
      insurance: { policies: [policy] },
      harvestLog: [
        { cropId: 'corn', yearIndex: 0, day: 300, bushels: 800, acres: 40 },
      ],
    };
    const full = indemnityCentsFromPolicy(harvested, policy);
    expect(full).toBe(
      indemnityCents(
        policy.aph * policy.coverageLevel,
        20,
        policy.harvestPriceCentsPerBu ?? policy.projectedPriceCents,
        40,
      ),
    );
    const encumbered: FarmState = {
      ...harvested,
      programsState: {
        applications: harvested.programsState?.applications ?? [],
        funds: {
          ...(harvested.programsState?.funds ?? {}),
          [`pp_claimed:corn:${state.clock.yearIndex}`]: 10,
        },
      },
    };
    const reduced = indemnityCentsFromPolicy(encumbered, policy);
    expect(reduced).toBe(
      indemnityCents(
        policy.aph * policy.coverageLevel,
        20,
        policy.harvestPriceCentsPerBu ?? policy.projectedPriceCents,
        30,
      ),
    );
    expect(reduced).toBeLessThan(full);
  });
});

describe('CIE-05 prevented-planting settlement re-checks coverage void and policy status', () => {
  test('a coverage-void filing drops the due item with a notice', async () => {
    const { state, dueDay } = await preventedPlantingDue();
    const voided: FarmState = {
      ...state,
      programsState: {
        applications: (state.programsState?.applications ?? []).filter(
          (entry) => !entry.startsWith('filed:insurance_sales_closing'),
        ),
        funds: state.programsState?.funds ?? {},
      },
    };
    const clock = {
      ...voided.clock,
      day: dueDay,
      phase: 'night' as const,
      ticks: voided.clock.yearIndex * 1460 + (dueDay - 1) * 4 + 3,
    };
    const incomeBefore = accountBalanceCents(voided.ledger, 'other_income');
    const settled = settleDuePreventedPlanting({ ...voided, clock }, clock);
    expect(accountBalanceCents(settled.ledger, 'other_income')).toBe(
      incomeBefore,
    );
    expect(
      settled.notices.some(
        (notice) => notice.code === 'PREVENTED_PLANTING_COVERAGE_VOID',
      ),
    ).toBe(true);
    expect(
      settled.scheduled.some((item) => item.kind === PREVENTED_PLANTING_KIND),
    ).toBe(false);
  });

  test('a cancelled policy drops the due item with a notice', async () => {
    const { state, dueDay } = await preventedPlantingDue();
    const cancelled: FarmState = {
      ...state,
      insurance: {
        policies: (state.insurance?.policies ?? []).map((policy) => ({
          ...policy,
          status: 'cancelled' as const,
        })),
      },
    };
    const clock = {
      ...cancelled.clock,
      day: dueDay,
      phase: 'night' as const,
      ticks: cancelled.clock.yearIndex * 1460 + (dueDay - 1) * 4 + 3,
    };
    const incomeBefore = accountBalanceCents(cancelled.ledger, 'other_income');
    const settled = settleDuePreventedPlanting({ ...cancelled, clock }, clock);
    expect(accountBalanceCents(settled.ledger, 'other_income')).toBe(
      incomeBefore,
    );
    expect(
      settled.notices.some(
        (notice) => notice.code === 'PREVENTED_PLANTING_COVERAGE_VOID',
      ),
    ).toBe(true);
  });

  test('timely filings and an active policy still pay the indemnity', async () => {
    const { state, dueDay } = await preventedPlantingDue();
    const clock = {
      ...state.clock,
      day: dueDay,
      phase: 'night' as const,
      ticks: state.clock.yearIndex * 1460 + (dueDay - 1) * 4 + 3,
    };
    const incomeBefore = accountBalanceCents(state.ledger, 'other_income');
    const settled = settleDuePreventedPlanting({ ...state, clock }, clock);
    expect(accountBalanceCents(settled.ledger, 'other_income')).toBeGreaterThan(
      incomeBefore,
    );
    expect(
      settled.notices.some(
        (notice) => notice.code === 'PREVENTED_PLANTING_PAID',
      ),
    ).toBe(true);
  });
});

describe('CIE-06 prevented-planting acre block is year- and zone-aware', () => {
  test('a prior-year stand does not block this year claim', async () => {
    const state = await base();
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const priorYear: FarmState = {
      ...state,
      fields: state.fields.map((candidate) =>
        candidate.id === field.id
          ? {
              ...candidate,
              cropStand: {
                cropId: 'corn',
                plantingYear: state.clock.yearIndex - 1,
                plantingDay: 100,
                stage: 'mature',
              } as never,
            }
          : candidate,
      ),
    };
    expect(
      preventedPlantingAcresBlock(priorYear, 'corn', state.clock.yearIndex),
    ).toBeNull();
  });

  test('a current-year zone-level stand blocks the claim', async () => {
    const state = await base();
    const field = state.fields[0];
    if (field === undefined) throw new Error('missing field');
    const zone = field.zones?.[0];
    if (zone === undefined) throw new Error('missing opening zone');
    const zoned: FarmState = {
      ...state,
      fields: state.fields.map((candidate) =>
        candidate.id === field.id
          ? {
              ...candidate,
              zones: candidate.zones?.map((candidateZone) =>
                candidateZone.id === zone.id
                  ? {
                      ...candidateZone,
                      acres: 20,
                      cropStand: {
                        cropId: 'corn',
                        plantingYear: state.clock.yearIndex,
                        plantingDay: 100,
                        stage: 'mature',
                      } as never,
                    }
                  : candidateZone,
              ),
            }
          : candidate,
      ),
    };
    expect(
      preventedPlantingAcresBlock(zoned, 'corn', state.clock.yearIndex),
    ).toEqual({ code: 'CROP_PLANTED', acres: 20 });
  });
});

describe('CIE-08 status readout publishes claim readiness and next tool', () => {
  function withClaim(
    state: FarmState,
    overrides: Record<string, unknown>,
  ): FarmState {
    return {
      ...state,
      insurance: {
        policies: (state.insurance?.policies ?? []).map((policy) => ({
          ...policy,
          claimYearIndex: state.clock.yearIndex,
          claimLossDay: 10,
          claimReportedDay: 11,
          claimNoticeMet: true,
          claimDocumentsComplete: true,
          ...overrides,
        })),
      },
    };
  }

  test('a claim in the adjuster hold reports the hold and advance_one_day', async () => {
    const enrolled = enroll(await base(), 'POL-CIE08-HOLD', 40);
    const state = withClaim(withDocuments(atDay(enrolled, 12)), {
      adjusterHoldUntilDay: 100,
    });
    const status = invoke('get_insurance_status', state, {});
    expect(status.code).toBe('OK');
    const policy = (dataOf(status)['policies'] as Record<string, unknown>[])[0];
    expect(policy?.['readiness']).toEqual({
      ready: false,
      reason: 'adjuster_hold',
    });
    expect(policy?.['nextEnablingTool']).toBe('advance_one_day');
  });

  test('a missing-document claim reports the missing piece and file_acreage_report', async () => {
    const enrolled = enroll(await base(), 'POL-CIE08-DOCS', 40);
    const state = withClaim(atDay(enrolled, 20), {
      adjusterHoldUntilDay: 15,
    });
    const status = invoke('get_insurance_status', state, {});
    const policy = (dataOf(status)['policies'] as Record<string, unknown>[])[0];
    expect(policy?.['readiness']).toEqual({
      ready: false,
      reason: 'missing_documents',
    });
    expect(policy?.['nextEnablingTool']).toBe('file_acreage_report');
  });

  test('a fully ready claim reports ready with no next tool', async () => {
    const enrolled = enroll(await base(), 'POL-CIE08-READY', 40);
    const state = withClaim(withDocuments(atDay(enrolled, 20)), {
      adjusterHoldUntilDay: 15,
    });
    const status = invoke('get_insurance_status', state, {});
    const policy = (dataOf(status)['policies'] as Record<string, unknown>[])[0];
    expect(policy?.['readiness']).toEqual({ ready: true, reason: 'ready' });
    expect(policy?.['nextEnablingTool']).toBeUndefined();
  });
});
