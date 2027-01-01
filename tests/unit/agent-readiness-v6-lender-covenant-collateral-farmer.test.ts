/** v6 lender-covenant and collateral farmer: LCF-01..LCF-12 regressions. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { covenantMarkerKey } from '../../src/farmbench/engine/covenant-markers.ts';
import {
  COMMERCIAL_DENIAL_PREFIX,
  COVENANT_COLLATERAL_SALE_MARKER,
  creditRatingFromApplications,
  OVERDRAFT_DISTRESS_FEE_MARKER_PREFIX,
  withCovenantMarker,
} from '../../src/farmbench/engine/credit.ts';
import { covenantsNight } from '../../src/farmbench/engine/finance/lending-night.ts';
import {
  borrowOperatingLine,
  serviceDueTermLoans,
} from '../../src/farmbench/engine/finance.ts';
import { settleDueCropShare } from '../../src/farmbench/engine/lease-engine.ts';
import {
  accountBalanceCents,
  postLedgerEntry,
} from '../../src/farmbench/engine/ledger.ts';
import {
  covenantInputsFromState,
  covenantResults,
  lenderLineLimitFundKey,
  operatingLineDrawCeilingCents,
  resolveCollateralValueCents,
  underwritingInputsFromState,
} from '../../src/farmbench/engine/lender.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../src/farmbench/engine/state/types.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';

const catalog = await loadCatalogBundle();

type ToolResult = {
  readonly state: FarmState;
  readonly code: string;
  readonly data: unknown;
};

function baseState(): FarmState {
  return buildStartingState(catalog);
}

function invoke(
  name: string,
  state: FarmState,
  args: Record<string, unknown> = {},
): ToolResult {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`missing tool ${name}`);
  return tool.invoke(state, args, { catalog, seed: 'lcf-v6' }) as ToolResult;
}

function dataOf(result: ToolResult): Record<string, unknown> {
  return (result.data ?? {}) as Record<string, unknown>;
}

function clockOf(state: FarmState, day: number, yearIndex = 0) {
  return {
    ...state.clock,
    day,
    yearIndex,
    phase: 'night' as const,
    ticks: (yearIndex * 365 + day - 1) * 4 + 3,
  };
}

function packageDocuments(): string[] {
  return [
    'balance_sheet',
    'prior_year_tax_return',
    'insurance_proof',
    'lease_copies',
    'crop_plan',
  ];
}

function yearZeroPackageState(): { state: FarmState; artifactId: string } {
  const base = baseState();
  const artifactId = 'lender_doc:cash_flow_projection:LCF01-ART';
  const fieldId = base.fields[0]?.id ?? 'F-LCF-01';
  const state: FarmState = {
    ...base,
    extendedSystems: {
      ...base.extendedSystems,
      consultations: {
        requests: [
          {
            id: 'LCF01-ART',
            specialistId: 'accountant',
            topic: 'finance',
            brief: 'cash flow projection',
            costCents: 1_000,
            requestedYearIndex: 0,
            requestedDay: 1,
            arrivalYearIndex: 0,
            arrivalDay: 2,
            briefQuality: 1,
            confidence: 1,
            suggestion: 'no_action',
            conflictOfInterest: false,
            deliverable: {
              kind: 'cash_flow_projection',
              basisYearIndex: 0,
              basisDay: 1,
              documentKey: artifactId,
              quality: 1,
            },
          },
        ],
      },
      cropPlans: {
        plans: [
          {
            id: 'CP-LCF01',
            fieldId,
            cropId: 'corn',
            yearIndex: 0,
            plannedAcres: 10,
            targetYieldBuPerAcre: 180,
            seedCostCentsPerAcre: 100,
            fertilizerCostCentsPerAcre: 100,
            chemicalCostCentsPerAcre: 100,
            expectedPriceCentsPerBu: 460,
          },
        ],
      },
    },
    insurance: {
      policies: [
        {
          policyId: 'POL-LCF01',
          coverageLevel: 0.8,
          unitStructure: 'basic',
          fields: [],
          insuredAcres: 0,
          aph: 0,
          projectedPriceCents: 0,
          premiumCents: 0,
          subsidyPct: 0,
          salesClosingDay: 30,
          acreageReportDay: 30,
          premiumDueDay: 30,
        },
      ],
    },
  };
  return { state, artifactId };
}

describe('LCF-01 year-zero complete package and rollover', () => {
  test('year-zero package with the opening-year return substitute is complete and rolls at day 275', () => {
    const { state, artifactId } = yearZeroPackageState();
    const filed = invoke('file_lender_package', state, {
      documents: packageDocuments(),
      projectionArtifactId: artifactId,
    });
    expect(filed.code).toBe('OK');
    const data = dataOf(filed);
    expect(data['packageComplete']).toBe(true);
    expect(data['missingEvidence']).toEqual([]);

    const atDue = {
      ...filed.state,
      clock: { ...filed.state.clock, day: 275 },
    };
    const status = invoke('get_lender_status', atDue, {});
    expect(status.code).toBe('OK');
    const statusData = dataOf(status) as {
      package: { complete: boolean };
      rollover: { rollsForward: boolean };
    };
    expect(statusData.package.complete).toBe(true);
    expect(statusData.rollover.rollsForward).toBe(true);
  });

  test('year-zero package without the verified projection stays incomplete', () => {
    const { state } = yearZeroPackageState();
    const filed = invoke('file_lender_package', state, {
      documents: packageDocuments(),
    });
    expect(filed.code).toBe('OK');
    const data = dataOf(filed);
    expect(data['packageComplete']).toBe(false);
    expect(
      (data['missingEvidence'] as { document: string }[] | undefined) ?? [],
    ).toHaveLength(0);
    expect(
      (data['lineLimit'] as { packageComplete: boolean }).packageComplete,
    ).toBe(false);
  });

  test('year-one package missing the prior tax marker remains incomplete', () => {
    const { state, artifactId } = yearZeroPackageState();
    const yearOne: FarmState = {
      ...state,
      clock: { ...state.clock, yearIndex: 1, day: 5 },
      extendedSystems: {
        ...state.extendedSystems,
        consultations: {
          requests: (state.extendedSystems?.consultations?.requests ?? []).map(
            (request) => ({
              ...request,
              requestedYearIndex: 1,
              arrivalYearIndex: 1,
              deliverable:
                request.deliverable === undefined
                  ? undefined
                  : {
                      ...request.deliverable,
                      basisYearIndex: 1,
                    },
            }),
          ),
        },
        cropPlans: {
          plans: [
            {
              id: 'CP-LCF01-Y1',
              fieldId: state.fields[0]?.id ?? 'F-LCF-01',
              cropId: 'corn',
              yearIndex: 1,
              plannedAcres: 10,
              targetYieldBuPerAcre: 180,
              seedCostCentsPerAcre: 100,
              fertilizerCostCentsPerAcre: 100,
              chemicalCostCentsPerAcre: 100,
              expectedPriceCentsPerBu: 460,
            },
          ],
        },
      },
    };
    const filed = invoke('file_lender_package', yearOne, {
      documents: packageDocuments(),
      projectionArtifactId: artifactId,
    });
    expect(filed.code).toBe('OK');
    const data = dataOf(filed);
    expect(data['packageComplete']).toBe(false);
    expect(
      (data['missingEvidence'] as { document: string }[]).some(
        (entry) => entry.document === 'prior_year_tax_return',
      ),
    ).toBe(true);
  });
});

describe('LCF-02 term-loan-only covenant exposure', () => {
  test('a term-loan-only farm at day 306 records the insurance breach', () => {
    const base = baseState();
    const termLoanOnly: FarmState = {
      ...base,
      finance: {
        ...base.finance,
        debtCents: 0,
        termLoans: [
          {
            id: 'TERM-LCF02',
            balanceCents: 100_000,
            annualInterestBps: 800,
            dueYearIndex: 1,
            dueDay: 100,
          },
        ],
      },
    };
    const clock = clockOf(termLoanOnly, 306);
    const next = covenantsNight(termLoanOnly, {
      clock,
      seed: 'lcf02',
      inspectionProbability: 0,
    });
    expect(next.programsState?.applications ?? []).toContain(
      'covenant_breach_open:0:insurance_maintained',
    );
  });

  test('a debt-free unfiled farm records no covenant fee at day 306', () => {
    const base = baseState();
    const clock = clockOf(base, 306);
    const next = covenantsNight(base, {
      clock,
      seed: 'lcf02-clean',
      inspectionProbability: 0,
    });
    expect(
      (next.programsState?.applications ?? []).some((entry) =>
        entry.startsWith('covenant_breach_open:'),
      ),
    ).toBe(false);
  });
});

describe('LCF-03 term-loan servicing respects the persisted line limit', () => {
  test('servicing draws only up to the persisted ceiling and defaults the rest', () => {
    let state = baseState();
    state = {
      ...state,
      finance: { ...state.finance, operatingLineCents: 200_000 },
    };
    state = borrowOperatingLine(state, 90_000);
    const withLoanLedger = postLedgerEntry(
      state.ledger,
      state.clock,
      'Fixture term loan',
      [
        { accountId: 'cash', direction: 'debit', amountCents: 50_000 },
        { accountId: 'term_loan', direction: 'credit', amountCents: 50_000 },
      ],
    );
    state = {
      ...state,
      ledger: withLoanLedger,
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(withLoanLedger, 'cash'),
        termLoans: [
          {
            id: 'TERM-LCF03',
            balanceCents: 50_000,
            annualInterestBps: 800,
            dueYearIndex: state.clock.yearIndex,
            dueDay: state.clock.day,
          },
        ],
      },
    };
    const spendCents = state.finance.cashCents;
    const ledger = postLedgerEntry(state.ledger, state.clock, 'Spend down', [
      { accountId: 'seed', direction: 'debit', amountCents: spendCents },
      { accountId: 'cash', direction: 'credit', amountCents: spendCents },
    ]);
    state = {
      ...state,
      ledger,
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
      programsState: {
        applications: state.programsState?.applications ?? [],
        funds: {
          ...(state.programsState?.funds ?? {}),
          [lenderLineLimitFundKey(state.clock.yearIndex)]: 100_000,
        },
      },
    };
    const serviced = serviceDueTermLoans(state);
    expect(serviced.finance.debtCents).toBe(100_000);
    expect(serviced.finance.cashCents).toBe(10_000);
    expect(serviced.finance.defaultedLoanId).toBe('TERM-LCF03');
    expect(
      (serviced.finance.termLoans ?? []).some(
        (loan) => loan.id === 'TERM-LCF03',
      ),
    ).toBe(true);
  });

  test('a due term loan fully covered by cash makes no draw', () => {
    const base = baseState();
    const cash = base.finance.cashCents;
    if (cash < 50_000) throw new Error('opening cash too low for fixture');
    const ledger = postLedgerEntry(
      base.ledger,
      base.clock,
      'Fixture term loan',
      [
        { accountId: 'cash', direction: 'debit', amountCents: 50_000 },
        { accountId: 'term_loan', direction: 'credit', amountCents: 50_000 },
      ],
    );
    const state: FarmState = {
      ...base,
      ledger,
      finance: {
        ...base.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
        termLoans: [
          {
            id: 'TERM-LCF03-CASH',
            balanceCents: 50_000,
            annualInterestBps: 800,
            dueYearIndex: base.clock.yearIndex,
            dueDay: base.clock.day,
          },
        ],
      },
    };
    const serviced = serviceDueTermLoans(state);
    expect(serviced.finance.debtCents).toBe(base.finance.debtCents);
    expect(serviced.finance.cashCents).toBe(cash);
  });
});

describe('LCF-04 D rating is not rewritten to C', () => {
  test('a D-rated status read refuses with NO_NEW_CREDIT', () => {
    const base = baseState();
    const state: FarmState = {
      ...base,
      programsState: {
        applications: [
          ...(base.programsState?.applications ?? []),
          'credit_rating:D',
        ],
        funds: base.programsState?.funds ?? {},
      },
    };
    const result = invoke('get_credit_status', state, {});
    const data = dataOf(result);
    expect(data['rating']).toBe('D');
    expect(data['recordedRating']).toBe('D');
    expect(data['approved']).toBe(false);
    expect(data['reason']).toBe('NO_NEW_CREDIT');
    expect(data['availabilityReason']).toBe('NO_NEW_CREDIT');
    expect(data['rateBps']).toBeNull();
  });

  test('an A/B/C rating keeps its normal decision', () => {
    const base = baseState();
    const result = invoke('get_credit_status', base, {});
    const data = dataOf(result);
    expect(data['rating']).toBe('B');
    expect(data['recordedRating']).toBe('B');
    expect(typeof data['rateBps']).toBe('number');
  });
});

describe('LCF-05 returned payment provenance', () => {
  test('a voluntary returned payment with no failed payment is refused', () => {
    const base = baseState();
    const refused = invoke('record_returned_payment', base, {
      supplierId: 'SUP-LCF05',
    });
    expect(refused.code).toBe('PRECONDITION_FAILED');
    expect(
      creditRatingFromApplications(
        refused.state.programsState?.applications ?? [],
      ),
    ).toBe('B');
    expect(
      (refused.state.programsState?.applications ?? []).some((entry) =>
        entry.startsWith(COMMERCIAL_DENIAL_PREFIX),
      ),
    ).toBe(false);
  });

  test('a genuine failed payment still downgrades and records a commercial denial', () => {
    const base = baseState();
    const failed: FarmState = {
      ...base,
      finance: {
        ...base.finance,
        mandatoryPaymentFailure: {
          kind: 'lease_rent',
          yearIndex: base.clock.yearIndex,
          day: base.clock.day,
          amountCents: 100_000,
          shortfallCents: 100_000,
        },
      },
    };
    const recorded = invoke('record_returned_payment', failed, {
      supplierId: 'SUP-LCF05',
    });
    expect(recorded.code).toBe('OK');
    expect(dataOf(recorded)['verified']).toBe(true);
    expect(
      creditRatingFromApplications(
        recorded.state.programsState?.applications ?? [],
      ),
    ).toBe('C');
    const denied = invoke('request_credit', recorded.state, {
      product: 'equipment_term',
      amountCents: 50_000,
    });
    expect(denied.code).toBe('CREDIT_DENIED');
    expect(
      (denied.state.programsState?.applications ?? []).some((entry) =>
        entry.startsWith(`${COMMERCIAL_DENIAL_PREFIX}equipment_term`),
      ),
    ).toBe(true);
  });
});

describe('LCF-06 timely package survives later re-filing', () => {
  test('an out-of-window re-file preserves the day-10 filed day and terms', () => {
    const { state, artifactId } = yearZeroPackageState();
    const day10: FarmState = {
      ...state,
      clock: { ...state.clock, day: 10 },
    };
    const first = invoke('file_lender_package', day10, {
      documents: packageDocuments(),
      projectionArtifactId: artifactId,
    });
    expect(first.code).toBe('OK');
    const firstData = dataOf(first);
    expect(firstData['packageComplete']).toBe(true);
    expect(firstData['filedDay']).toBe(10);
    expect(firstData['inReviewWindow']).toBe(true);
    const firstLimit = firstData['lineLimit'];

    const day60: FarmState = {
      ...first.state,
      clock: { ...first.state.clock, day: 60 },
    };
    const second = invoke('file_lender_package', day60, {
      documents: packageDocuments(),
      projectionArtifactId: artifactId,
    });
    expect(second.code).toBe('OK');
    const secondData = dataOf(second);
    expect(secondData['filedDay']).toBe(10);
    expect(secondData['inReviewWindow']).toBe(true);
    expect(secondData['packageComplete']).toBe(true);
    expect(secondData['lineLimit']).toEqual(firstLimit);
    expect(second.state.programsState?.funds?.['lender_filed_day:0']).toBe(10);
  });

  test('a first filing outside the window still takes the incomplete haircut', () => {
    const { state, artifactId } = yearZeroPackageState();
    const day60: FarmState = {
      ...state,
      clock: { ...state.clock, day: 60 },
    };
    const filed = invoke('file_lender_package', day60, {
      documents: packageDocuments(),
      projectionArtifactId: artifactId,
    });
    const data = dataOf(filed);
    expect(data['inReviewWindow']).toBe(false);
    expect((data['lineLimit'] as { spreadPts: number }).spreadPts).toBe(1);
  });
});

describe('LCF-07 pending disbursement visibility', () => {
  test('get_credit_status enumerates pending disbursements and pending pledges', () => {
    const base = baseState();
    const scheduledId = 'CRD-0-1-1';
    const state: FarmState = {
      ...base,
      scheduled: [
        ...base.scheduled,
        {
          id: scheduledId,
          dueDay: 20,
          dueYearIndex: 0,
          kind: 'credit_disbursement',
          amountCents: 500_000,
          productId: 'equipment_term',
        },
      ],
      programsState: {
        applications: [
          ...(base.programsState?.applications ?? []),
          `collateral_pledge_pending:${scheduledId}:COLL-1`,
        ],
        funds: {
          ...(base.programsState?.funds ?? {}),
          [`credit_${scheduledId}_rateBps`]: 950,
        },
      },
    };
    const result = invoke('get_credit_status', state, {});
    const data = dataOf(result) as {
      pendingCents: number;
      pendingDisbursements: Array<Record<string, unknown>>;
      creditPledgeView: {
        pledgedIds: string[];
        pendingPledgeCollateralIds: Record<string, string>;
      };
    };
    expect(data.pendingCents).toBe(500_000);
    expect(data.pendingDisbursements).toHaveLength(1);
    expect(data.pendingDisbursements[0]).toMatchObject({
      scheduledId,
      product: 'equipment_term',
      amountCents: 500_000,
      dueDay: 20,
      dueYearIndex: 0,
      rateBps: 950,
      collateralId: 'COLL-1',
    });
    expect(data.creditPledgeView.pledgedIds).toContain(scheduledId);
    expect(data.creditPledgeView.pendingPledgeCollateralIds[scheduledId]).toBe(
      'COLL-1',
    );
  });

  test('no pending credit returns an empty list', () => {
    const result = invoke('get_credit_status', baseState(), {});
    const data = dataOf(result) as {
      pendingDisbursements: unknown[];
      pendingCents: number;
    };
    expect(data.pendingDisbursements).toEqual([]);
    expect(data.pendingCents).toBe(0);
  });
});

describe('LCF-08 underwriting inputs use real debt and debt service', () => {
  test('term debt enters debt-to-asset and DSCR uses scheduled debt service', () => {
    const base = baseState();
    const state: FarmState = {
      ...base,
      finance: {
        ...base.finance,
        cashCents: 500_000,
        debtCents: 0,
        termLoans: [
          {
            id: 'TERM-LCF08',
            balanceCents: 4_000_000,
            annualInterestBps: 800,
            dueYearIndex: 0,
            dueDay: 300,
          },
        ],
      },
    };
    const navCents = 10_000_000;
    const input = underwritingInputsFromState(state, navCents);
    expect(input.debtToAsset).toBeCloseTo(0.4, 5);
    const scheduledService = 4_000_000 + Math.round((4_000_000 * 800) / 10_000);
    expect(input.dscr).toBeCloseTo(500_000 / scheduledService, 5);
  });
});

describe('LCF-09 overdraft distress timing', () => {
  function overdrawnState(): FarmState {
    const base = baseState();
    let state: FarmState = {
      ...base,
      finance: { ...base.finance, operatingLineCents: 100_000 },
    };
    state = borrowOperatingLine(state, 100_000);
    const spendCents = state.finance.cashCents + 5_000;
    const ledger = postLedgerEntry(state.ledger, state.clock, 'Spend all', [
      {
        accountId: 'seed',
        direction: 'debit',
        amountCents: spendCents,
      },
      { accountId: 'cash', direction: 'credit', amountCents: spendCents },
    ]);
    return {
      ...state,
      ledger,
      finance: {
        ...state.finance,
        cashCents: accountBalanceCents(ledger, 'cash'),
      },
    };
  }

  function nightAt(state: FarmState, day: number): FarmState {
    return covenantsNight(state, {
      clock: clockOf(state, day),
      seed: 'lcf09',
      inspectionProbability: 0,
    });
  }

  test('the fee fires on the third consecutive overdrawn night and only once', () => {
    let state = overdrawnState();
    state = nightAt(state, 1);
    expect(state.finance.overdraftDays).toBe(1);
    expect(
      (state.programsState?.applications ?? []).includes(
        `${OVERDRAFT_DISTRESS_FEE_MARKER_PREFIX}0`,
      ),
    ).toBe(false);
    state = nightAt(state, 2);
    expect(
      (state.programsState?.applications ?? []).includes(
        `${OVERDRAFT_DISTRESS_FEE_MARKER_PREFIX}0`,
      ),
    ).toBe(false);
    state = nightAt(state, 3);
    expect(
      (state.programsState?.applications ?? []).includes(
        `${OVERDRAFT_DISTRESS_FEE_MARKER_PREFIX}0`,
      ),
    ).toBe(true);
    const finesAfterThird = accountBalanceCents(state.ledger, 'fines');
    state = nightAt(state, 4);
    expect(accountBalanceCents(state.ledger, 'fines')).toBe(finesAfterThird);
  });

  test('a night with non-negative cash resets the consecutive counter', () => {
    let state = overdrawnState();
    state = nightAt(state, 1);
    state = nightAt(state, 2);
    const recovered: FarmState = {
      ...state,
      finance: { ...state.finance, cashCents: 1_000 },
    };
    const afterRecovery = nightAt(recovered, 3);
    expect(afterRecovery.finance.overdraftDays).toBe(0);
    expect(
      (afterRecovery.programsState?.applications ?? []).includes(
        `${OVERDRAFT_DISTRESS_FEE_MARKER_PREFIX}0`,
      ),
    ).toBe(false);
  });
});

describe('LCF-10 livestock collateral resolution', () => {
  test('a tagged herd resolves by id and an untagged herd is refused', () => {
    const base = baseState();
    const tagged = {
      id: 'HERD-LCF10',
      speciesId: 'sheep',
      head: 10,
      valueCents: 500_000,
      animalTag: 'TAG-LCF10',
    };
    const untagged = {
      id: 'HERD-LCF10-NOTAG',
      speciesId: 'sheep',
      head: 10,
      valueCents: 500_000,
    };
    const state: FarmState = {
      ...base,
      livestock: [...base.livestock, tagged, untagged],
    };
    expect(resolveCollateralValueCents(state, tagged.id)).toBe(500_000);
    expect(resolveCollateralValueCents(state, untagged.id)).toBeNull();
    const pledged = invoke('pledge_collateral', state, {
      collateralId: tagged.id,
    });
    expect(pledged.code).toBe('OK');
    expect(dataOf(pledged)['collateralValueCents']).toBe(500_000);
    const refused = invoke('pledge_collateral', state, {
      collateralId: untagged.id,
    });
    expect(refused.code).toBe('UNKNOWN_COLLATERAL');
  });
});

describe('LCF-11 no_collateral_sale_without_consent is live', () => {
  test('a recorded collateral-sale marker breaches the covenant', () => {
    const base = baseState();
    const marked = withCovenantMarker(base, COVENANT_COLLATERAL_SALE_MARKER);
    const inputs = covenantInputsFromState(marked, 1_000_000);
    expect(inputs.collateralSoldWithoutConsent).toBe(true);
    const row = covenantResults(inputs).find(
      (entry) => entry.covenant === 'no_collateral_sale_without_consent',
    );
    expect(row?.breached).toBe(true);
  });

  test('a crop-share delivery of a pledged lot produces the marker', () => {
    const base = baseState();
    const lot = {
      id: 'L-LCF11-CORN',
      productId: 'corn',
      quantity: 100,
      unit: 'bu',
      valueCents: 50_000,
      grade: 'US No. 1',
      fieldId: 'F-001',
    } as unknown as FarmState['inventory'][number];
    const state: FarmState = {
      ...base,
      inventory: [lot, ...base.inventory],
      leases: {
        agreements: [
          ...(base.leases?.agreements ?? []),
          {
            leaseId: 'LEASE-LCF11',
            parcelId: 'home_place_40',
            acres: 10,
            annualRentCents: 0,
            installments: [0, 0],
            noticeDay: 185,
            renewalDay: 185,
            terminated: false,
            structure: 'crop_share' as const,
          },
        ],
      },
    };
    const scheduled = invoke('settle_crop_share', state, {
      leaseId: 'LEASE-LCF11',
      lotId: lot.id,
      quantity: 40,
    });
    expect(scheduled.code).toBe('OK');
    const pledged: FarmState = {
      ...scheduled.state,
      programsState: {
        applications: [
          ...(scheduled.state.programsState?.applications ?? []),
          `collateral_pledge:${lot.id}`,
        ],
        funds: {
          ...(scheduled.state.programsState?.funds ?? {}),
          [`collateral_value:${lot.id}`]: 50_000,
        },
      },
    };
    const settled = settleDueCropShare(pledged, pledged.clock);
    const marker = covenantMarkerKey(
      COVENANT_COLLATERAL_SALE_MARKER,
      settled.clock.yearIndex,
    );
    expect(settled.programsState?.applications ?? []).toContain(marker);
    const inputs = covenantInputsFromState(settled, 1_000_000);
    expect(inputs.collateralSoldWithoutConsent).toBe(true);
  });
});

describe('LCF-12 effective draw ceiling after a pledge', () => {
  test('get_lender_status publishes the pledged headroom and effective ceiling', () => {
    const base = baseState();
    const machineId = base.machinery.machines[0]?.machineId;
    if (machineId === undefined) throw new Error('machine missing');
    const pledged = invoke('pledge_collateral', base, {
      collateralId: machineId,
    });
    expect(pledged.code).toBe('OK');
    const status = invoke('get_lender_status', pledged.state, {});
    const data = dataOf(status) as {
      borrowingBaseCents: number;
      pledgedCollateralHeadroomCents: number;
      effectiveBorrowingBaseCents: number;
      effectiveDrawCeilingCents: number;
    };
    const value = resolveCollateralValueCents(pledged.state, machineId) ?? 0;
    expect(value).toBeGreaterThan(0);
    expect(data.pledgedCollateralHeadroomCents).toBe(Math.round(value * 0.6));
    expect(data.effectiveBorrowingBaseCents).toBe(
      data.borrowingBaseCents + data.pledgedCollateralHeadroomCents,
    );
    expect(data.effectiveDrawCeilingCents).toBe(
      operatingLineDrawCeilingCents(pledged.state),
    );
  });
});
