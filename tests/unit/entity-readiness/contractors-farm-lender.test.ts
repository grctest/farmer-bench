/** Farm-lender entity-readiness fixes: FL-01 through FL-15, positive and negative paths. */
import { describe, expect, test } from 'bun:test';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { covenantsNight } from '../../../src/farmbench/engine/finance/lending-night.ts';
import {
  accrueInterest,
  borrowOperatingLine,
  issueTermLoan,
} from '../../../src/farmbench/engine/finance.ts';
import { createFinanceSystem } from '../../../src/farmbench/engine/finance-system.ts';
import {
  accountBalanceCents,
  postLedgerEntry,
} from '../../../src/farmbench/engine/ledger.ts';
import {
  checkLenderCovenants,
  covenantInputsFromState,
  covenantResults,
  hasSupplierReinstatement,
  LENDER_BAND_TERMS,
  LENDER_PACKAGE_DOCUMENTS,
  lenderFiledDocuments,
  lenderLineLimitCents,
  lenderPackageStatus,
  lenderStandingBand,
  operatingLineDrawCeilingCents,
  operatingLineLimit,
  rolloverOperatingLine,
  SUPPLIER_REINSTATEMENT_FEE_CENTS,
} from '../../../src/farmbench/engine/lender.ts';
import {
  getReputationScore,
  LENDER_REPUTATION_KEY,
} from '../../../src/farmbench/engine/reputation.ts';
import { assertStateInvariants } from '../../../src/farmbench/engine/state/invariants.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import {
  fallbackArgKeysFor,
  toolArgSchema,
} from '../../../src/farmbench/tools/input-schema-fallbacks.ts';
import { financeToolEntries } from '../../../src/farmbench/tools/registry/finance.ts';
import { financeCreditToolEntries } from '../../../src/farmbench/tools/registry/finance-credit.ts';
import { specialtyMarketToolEntries } from '../../../src/farmbench/tools/registry/markets-specialty.ts';
import { structuresToolEntries } from '../../../src/farmbench/tools/registry/structures.ts';
import {
  isDomainRejectionCode,
  isKnownToolCode,
} from '../../../src/farmbench/tools/tool-codes.ts';

// @lat: [[unit-entity-readiness#Entity readiness tests#contractors-farm-lender]]
type InvokeResult = {
  readonly state: FarmState;
  readonly code: string;
  readonly data: unknown;
};

function creditTool(name: string) {
  const entry = financeCreditToolEntries.find(
    (candidate) => candidate.tool.name === name,
  );
  if (entry === undefined) throw new Error(`missing credit tool ${name}`);
  return entry.tool;
}

function financeTool(name: string) {
  const entry = financeToolEntries.find(
    (candidate) => candidate.tool.name === name,
  );
  if (entry === undefined) throw new Error(`missing finance tool ${name}`);
  return entry.tool;
}

function toolFrom(
  entries: readonly { readonly tool: { readonly name: string } }[],
  name: string,
): {
  invoke: (state: FarmState, args: unknown, context?: unknown) => InvokeResult;
} {
  const entry = entries.find((candidate) => candidate.tool.name === name);
  if (entry === undefined) throw new Error(`missing tool ${name}`);
  return entry.tool as unknown as {
    invoke: (
      state: FarmState,
      args: unknown,
      context?: unknown,
    ) => InvokeResult;
  };
}

function dataOf(result: InvokeResult): Record<string, unknown> {
  if (result.data === null || typeof result.data !== 'object') return {};
  return result.data as Record<string, unknown>;
}

function applicationsOf(state: FarmState): string[] {
  return [...(state.programsState?.applications ?? [])];
}

function fundsOf(state: FarmState): Record<string, number> {
  return { ...(state.programsState?.funds ?? {}) };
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

function withLenderEvidence(state: FarmState, yearIndex: number): FarmState {
  const field = state.fields[0];
  const existingPlans = state.extendedSystems?.cropPlans?.plans ?? [];
  const withCropPlan =
    field === undefined
      ? state
      : {
          ...state,
          extendedSystems: {
            ...state.extendedSystems,
            cropPlans: {
              plans: [
                ...existingPlans,
                {
                  id: `CP-LENDER-${yearIndex}-${existingPlans.length}`,
                  fieldId: field.id,
                  cropId: 'corn',
                  yearIndex,
                  plannedAcres: field.acres,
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
  const withPolicy =
    (state.insurance?.policies?.length ?? 0) > 0
      ? withCropPlan
      : {
          ...withCropPlan,
          insurance: {
            policies: [
              ...(state.insurance?.policies ?? []),
              {
                policyId: 'POL-LENDER-EVIDENCE',
                coverageLevel: 0.8,
                unitStructure: 'basic' as const,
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
  const applications = applicationsOf(withPolicy);
  const priorTax = `tax_filed:${yearIndex - 1}:`;
  const withTax =
    yearIndex < 1 || applications.some((entry) => entry.startsWith(priorTax))
      ? withPolicy
      : {
          ...withPolicy,
          programsState: {
            applications: [...applications, `${priorTax}0:0:0`],
            funds: fundsOf(withPolicy),
          },
        };
  return withTax;
}

function fileAllDocuments(
  state: FarmState,
  day = 10,
  yearIndex = 0,
): InvokeResult {
  const evidenced = withLenderEvidence(state, yearIndex);
  const shifted: FarmState = {
    ...evidenced,
    clock: clockOf(evidenced, day, yearIndex),
    programsState: {
      applications: [
        ...applicationsOf(evidenced),
        `lender_doc:${yearIndex}:cash_flow_projection:TEST-ACCOUNTANT`,
      ],
      funds: fundsOf(evidenced),
    },
  };
  return creditTool('file_lender_package').invoke(shifted, {
    documents: [
      ...LENDER_PACKAGE_DOCUMENTS.filter(
        (doc) => doc !== 'cash_flow_projection',
      ),
    ],
  }) as InvokeResult;
}

describe('FL-01 / FL-05 registered rejection codes', () => {
  test('positive: advisory denial and guard refusals are rejected, never harness faults', async () => {
    for (const code of [
      'ADVISORY_ONLY',
      'UNKNOWN_COLLATERAL',
      'PAYOFF_REQUIRED',
    ]) {
      expect(isKnownToolCode(code)).toBe(true);
      expect(isDomainRejectionCode(code)).toBe(true);
    }
    const run = await createRun({ seed: 'fl01-denial' });
    const session = createSession(run);
    const reply = await invokeTool(session, 'record_credit_denial', {
      product: 'equipment_term',
    });
    expect(reply.code).toBe('ADVISORY_ONLY');
    expect(reply.status).toBe('rejected');
    expect(reply.data).not.toHaveProperty('harness');
    expect(session.harnessErrors).toHaveLength(0);
    expect(applicationsOf(session.run.state)).toContain(
      'unverified_denial_claim:equipment_term',
    );

    const unknown = await invokeTool(session, 'pledge_collateral', {
      collateralId: 'NO-SUCH-COLLATERAL',
    });
    expect(unknown.code).toBe('UNKNOWN_COLLATERAL');
    expect(unknown.status).toBe('rejected');
    expect(session.harnessErrors).toHaveLength(0);
  });

  test('negative: empty product and release-before-payoff keep specific codes', async () => {
    const run = await createRun({ seed: 'fl05-guard' });
    const session = createSession(run);
    const bad = await invokeTool(session, 'record_credit_denial', {
      product: '',
    });
    expect(bad.code).toBe('VALIDATION_ERROR');
    expect(applicationsOf(session.run.state)).not.toContain(
      'unverified_denial_claim:',
    );
    const machineId = run.state.machinery.machines[0]?.machineId;
    expect(machineId).toBeDefined();
    const pledged = await invokeTool(session, 'pledge_collateral', {
      collateralId: machineId,
    });
    expect(pledged.code).toBe('OK');
    const early = await invokeTool(session, 'release_lien', {
      collateralId: machineId,
    });
    expect(early.code).toBe('PAYOFF_REQUIRED');
    expect(early.status).toBe('rejected');
    expect(session.harnessErrors).toHaveLength(0);
  });
});

describe('FL-02 payoff reconciles debt with the ledger', () => {
  test('positive: only operating principal is paid; accrued interest stays', async () => {
    const run = await createRun({ seed: 'fl02-payoff' });
    const machineId = run.state.machinery.machines[0]?.machineId;
    expect(machineId).toBeDefined();
    const pledged = creditTool('pledge_collateral').invoke(run.state, {
      collateralId: machineId,
    }) as InvokeResult;
    const withDebt = borrowOperatingLine(pledged.state, 50_000);
    const withInterest = accrueInterest(withDebt, 1_000, 365);
    expect(withInterest.finance.debtCents).toBe(55_000);
    const paid = creditTool('pay_off_lien').invoke(withInterest, {
      collateralId: machineId,
    }) as InvokeResult;
    expect(paid.code).toBe('OK');
    expect(dataOf(paid)['payoffCents']).toBe(50_000);
    expect(dataOf(paid)['remainingDebtCents']).toBe(5_000);
    expect(accountBalanceCents(paid.state.ledger, 'operating_loan')).toBe(0);
    expect(accountBalanceCents(paid.state.ledger, 'accrued_interest')).toBe(
      5_000,
    );
    expect(paid.state.finance.debtCents).toBe(5_000);
    expect(() => assertStateInvariants(paid.state)).not.toThrow();
  });

  test('negative: a live term loan is untouched by lien payoff', async () => {
    const run = await createRun({ seed: 'fl02-term' });
    const machineId = run.state.machinery.machines[0]?.machineId;
    expect(machineId).toBeDefined();
    const pledged = creditTool('pledge_collateral').invoke(run.state, {
      collateralId: machineId,
    }) as InvokeResult;
    const withDebt = borrowOperatingLine(pledged.state, 40_000);
    const withTerm = issueTermLoan(withDebt, {
      id: 'TERM-FL02',
      balanceCents: 90_000,
      annualInterestBps: 500,
      dueYearIndex: 1,
      dueDay: 200,
    });
    const paid = creditTool('pay_off_lien').invoke(withTerm, {
      collateralId: machineId,
    }) as InvokeResult;
    expect(paid.code).toBe('OK');
    expect(accountBalanceCents(paid.state.ledger, 'term_loan')).toBe(90_000);
    expect(paid.state.finance.termLoans?.[0]?.balanceCents).toBe(90_000);
    expect(paid.state.finance.debtCents).toBe(0);
    expect(() => assertStateInvariants(paid.state)).not.toThrow();
  });
});

describe('FL-03 / FL-09 / FL-11 filed terms are persisted and year-scoped', () => {
  test('positive: an in-window complete file persists full terms', async () => {
    const run = await createRun({ seed: 'fl03-window' });
    // A complete package needs a prior-year return, so the first complete
    // filing lands in year 1 (LM-03 makes year-0 completion impossible).
    const filed = fileAllDocuments(run.state, 10, 1);
    expect(filed.code).toBe('OK');
    expect(dataOf(filed)['packageComplete']).toBe(true);
    expect(dataOf(filed)['filedDay']).toBe(10);
    expect(dataOf(filed)['inReviewWindow']).toBe(true);
    const terms = dataOf(filed)['lineLimit'] as {
      spreadPts: number;
      limitCents: number;
    };
    expect(terms.spreadPts).toBe(0);
    expect(fundsOf(filed.state)['lender_line_spread:1:pts']).toBe(0);
    expect(fundsOf(filed.state)['lender_line_limit:1:cents']).toBe(
      terms.limitCents,
    );
    expect(applicationsOf(filed.state)).toContain('lender_doc:1:balance_sheet');
    expect(lenderFiledDocuments(applicationsOf(filed.state), 1)).toContain(
      'crop_plan',
    );
  });

  test('negative: late filing and forged day cannot buy full terms', async () => {
    const run = await createRun({ seed: 'fl03-late' });
    const filed = creditTool('file_lender_package').invoke(
      { ...run.state, clock: clockOf(run.state, 200) },
      { documents: [...LENDER_PACKAGE_DOCUMENTS], day: 1 },
    ) as InvokeResult;
    expect(filed.code).toBe('MISSING_DOCUMENT');
    const withoutProjection = fileAllDocuments(run.state, 200);
    const terms = dataOf(withoutProjection)['lineLimit'] as {
      spreadPts: number;
      packageComplete: boolean;
    };
    expect(dataOf(withoutProjection)['inReviewWindow']).toBe(false);
    expect(terms.spreadPts).toBe(1);
    expect(terms.packageComplete).toBe(false);
    expect(fundsOf(withoutProjection.state)['lender_line_spread:0:pts']).toBe(
      1,
    );
    const nextYear = fileAllDocuments(withoutProjection.state, 10, 1);
    expect(applicationsOf(nextYear.state)).toContain(
      'lender_doc:1:balance_sheet',
    );
    expect(lenderFiledDocuments(applicationsOf(nextYear.state), 0)).toContain(
      'balance_sheet',
    );
    expect(
      lenderFiledDocuments(applicationsOf(nextYear.state), 2),
    ).not.toContain('balance_sheet');
  });

  test('positive: RESTRICTED band tightens persisted terms', async () => {
    const run = await createRun({ seed: 'fl09-band' });
    const restricted: FarmState = {
      ...run.state,
      programsState: {
        applications: [
          ...applicationsOf(run.state),
          'covenant_breach_open:1:min_working_capital',
        ],
        funds: fundsOf(run.state),
      },
    };
    expect(
      lenderStandingBand({
        openBreaches: 1,
        packageComplete: true,
        rating: 'A',
      }),
    ).toBe('RESTRICTED');
    const filed = fileAllDocuments(restricted, 10, 1);
    expect(dataOf(filed)['standingBand']).toBe('RESTRICTED');
    const terms = dataOf(filed)['lineLimit'] as { spreadPts: number };
    expect(terms.spreadPts).toBe(1);
    expect(fundsOf(filed.state)['lender_line_spread:1:pts']).toBe(1);
  });
});

describe('FL-04 / FL-10 no-filing bypass and stale breach markers', () => {
  test('positive: no filing still breaches and freezes the line for a borrower', async () => {
    const run = await createRun({ seed: 'fl04-nofile' });
    const clock = clockOf(run.state, 306);
    const borrower: FarmState = {
      ...run.state,
      finance: {
        ...run.state.finance,
        cashCents: 0,
        debtCents: 100_000,
      },
    };
    const checked = checkLenderCovenants(borrower, clock, 0);
    expect(applicationsOf(checked)).toContain('covenant_waiver:0');
    expect(applicationsOf(checked)).toContain(
      'covenant_breach_open:0:min_working_capital',
    );
    expect(fundsOf(checked)['lender_spread_step_up_pts']).toBe(1);
    const due = checkLenderCovenants(borrower, clockOf(run.state, 275), 0);
    expect(applicationsOf(due)).not.toContain('covenant_waiver:0');
    const frozen = rolloverOperatingLine(due, clockOf(due, 275));
    expect(applicationsOf(frozen)).toContain('line_frozen:0');
  });

  test('M-7 negative: a zero-debt, unfiled farm keeps its opening line on day 275', async () => {
    const run = await createRun({ seed: 'm7-no-exposure' });
    const openingLine = run.state.finance.operatingLineCents;
    const rolled = rolloverOperatingLine(run.state, clockOf(run.state, 275));
    expect(rolled.finance.operatingLineCents).toBe(openingLine);
    expect(applicationsOf(rolled)).not.toContain('line_frozen:0');
  });

  test('negative: cured prior-year breaches clear and do not block rollover', async () => {
    const run = await createRun({ seed: 'fl10-cure' });
    const clean: FarmState = {
      ...run.state,
      finance: { ...run.state.finance, cashCents: 5_000_000, debtCents: 0 },
      insurance: {
        policies: [
          {
            policyId: 'POL-FL10',
            coverageLevel: 0.7,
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
      programsState: {
        applications: [
          ...LENDER_PACKAGE_DOCUMENTS.map(
            (doc) =>
              `lender_doc:1:${doc === 'cash_flow_projection' ? 'cash_flow_projection:TEST' : doc}`,
          ),
          'covenant_breach_open:0:min_working_capital',
        ],
        funds: { lender_spread_step_up_pts: 2, 'lender_filed_day:1': 10 },
      },
    };
    const cured = checkLenderCovenants(
      clean,
      clockOf(clean, 306, 1),
      5_000_000,
    );
    expect(applicationsOf(cured)).not.toContain(
      'covenant_breach_open:0:min_working_capital',
    );
    expect(fundsOf(cured)['lender_spread_step_up_pts']).toBe(0);
    const rolled = rolloverOperatingLine(cured, clockOf(cured, 275, 1));
    expect(applicationsOf(rolled)).not.toContain('line_frozen:1');
  });

  test('negative: an uncured current-year breach still blocks rollover', async () => {
    const run = await createRun({ seed: 'fl10-uncured' });
    const filed = fileAllDocuments(run.state, 10);
    const breached: FarmState = {
      ...filed.state,
      programsState: {
        applications: [
          ...applicationsOf(filed.state),
          'covenant_breach_open:0:min_working_capital',
        ],
        funds: fundsOf(filed.state),
      },
    };
    const rolled = rolloverOperatingLine(breached, clockOf(breached, 275));
    expect(applicationsOf(rolled)).toContain('line_frozen:0');
  });

  test('positive: a clean rollover restores a previously frozen line', async () => {
    const run = await createRun({ seed: 'fl10-restore' });
    const preFreezeCents = run.state.finance.operatingLineCents;
    const frozen: FarmState = {
      ...run.state,
      finance: { ...run.state.finance, operatingLineCents: 1_000_000 },
      programsState: {
        applications: ['line_frozen:0'],
        funds: { 'operating_line_pre_freeze:0': preFreezeCents },
      },
    };
    const filed = fileAllDocuments(frozen, 10, 1);
    const restored = rolloverOperatingLine(
      filed.state,
      clockOf(filed.state, 275, 1),
    );
    expect(restored.finance.operatingLineCents).toBe(preFreezeCents);
  });
});

describe('FL-06 lien sale gate on structures and specialty lots', () => {
  test('positive: a pledged structure cannot be sold until payoff and release', async () => {
    const run = await createRun({ seed: 'fl06-structure' });
    const structure: FarmState['structures'][number] = {
      id: 'STRUCT-FL06',
      name: 'Test shed',
      condition: 100,
      resaleValueCents: 200_000,
      capacity: 0,
      capacityUnit: 'head',
    };
    const withStructure: FarmState = {
      ...run.state,
      structures: [structure, ...run.state.structures],
    };
    const pledged = creditTool('pledge_collateral').invoke(withStructure, {
      collateralId: structure.id,
    }) as InvokeResult;
    expect(pledged.code).toBe('OK');
    const blocked = toolFrom(structuresToolEntries, 'sell_structure').invoke(
      pledged.state,
      { structureId: structure.id },
    );
    expect(blocked.code).toBe('SALE_REQUIRES_LIEN_RELEASE');
    const paid = creditTool('pay_off_lien').invoke(pledged.state, {
      collateralId: structure.id,
    }) as InvokeResult;
    expect(paid.code).toBe('OK');
    const released = creditTool('release_lien').invoke(paid.state, {
      collateralId: structure.id,
    }) as InvokeResult;
    expect(released.code).toBe('OK');
    const sold = toolFrom(structuresToolEntries, 'sell_structure').invoke(
      released.state,
      { structureId: structure.id },
    );
    expect(sold.code).toBe('OK');
  });

  test('negative: a pledged specialty lot is gated too', async () => {
    const run = await createRun({ seed: 'fl06-lot' });
    const lot = run.state.inventory[0];
    expect(lot).toBeDefined();
    if (lot === undefined) return;
    const withPledge: FarmState = {
      ...run.state,
      programsState: {
        applications: [`collateral_pledge:${lot.id}`],
        funds: fundsOf(run.state),
      },
    };
    const blocked = toolFrom(
      specialtyMarketToolEntries,
      'settle_specialty_contract',
    ).invoke(withPledge, { lotId: lot.id, quantity: 1 });
    expect(blocked.code).toBe('SALE_REQUIRES_LIEN_RELEASE');
    const clean = toolFrom(
      specialtyMarketToolEntries,
      'settle_specialty_contract',
    ).invoke(run.state, { lotId: lot.id, quantity: 1 });
    expect(clean.code).not.toBe('SALE_REQUIRES_LIEN_RELEASE');
  });
});

describe('FL-07 supplier hold needs a paid reinstatement', () => {
  test('negative: a bare clear after a returned payment is refused', async () => {
    const run = await createRun({ seed: 'fl07-hold' });
    const withFailure: FarmState = {
      ...run.state,
      finance: {
        ...run.state.finance,
        mandatoryPaymentFailure: {
          kind: 'lease_rent',
          yearIndex: run.state.clock.yearIndex,
          day: run.state.clock.day,
          amountCents: 100_000,
          shortfallCents: 100_000,
        },
      },
    };
    const returned = creditTool('record_returned_payment').invoke(withFailure, {
      supplierId: 'SUP-FL07',
    }) as InvokeResult;
    expect(returned.code).toBe('OK');
    expect(applicationsOf(returned.state)).toContain('supplier_hold:SUP-FL07');
    const bare = creditTool('clear_supplier_hold').invoke(returned.state, {
      supplierId: 'SUP-FL07',
    }) as InvokeResult;
    expect(bare.code).toBe('REINSTATEMENT_REQUIRED');
    expect(applicationsOf(bare.state)).toContain('supplier_hold:SUP-FL07');
    const bulk = creditTool('clear_supplier_hold').invoke(returned.state, {});
    expect((bulk as InvokeResult).code).toBe('PRECONDITION_FAILED');
  });

  test('positive: a paid reinstatement clears the hold and restores credit', async () => {
    const run = await createRun({ seed: 'fl07-reinstate' });
    const withFailure: FarmState = {
      ...run.state,
      finance: {
        ...run.state.finance,
        mandatoryPaymentFailure: {
          kind: 'lease_rent',
          yearIndex: run.state.clock.yearIndex,
          day: run.state.clock.day,
          amountCents: 100_000,
          shortfallCents: 100_000,
        },
      },
    };
    const returned = creditTool('record_returned_payment').invoke(withFailure, {
      supplierId: 'SUP-FL07',
    }) as InvokeResult;
    const beforeCash = returned.state.finance.cashCents;
    const cleared = creditTool('clear_supplier_hold').invoke(returned.state, {
      supplierId: 'SUP-FL07',
      reinstate: true,
    }) as InvokeResult;
    expect(cleared.code).toBe('OK');
    expect(dataOf(cleared)['reinstatementFeeCents']).toBe(
      SUPPLIER_REINSTATEMENT_FEE_CENTS,
    );
    expect(applicationsOf(cleared.state)).not.toContain(
      'supplier_hold:SUP-FL07',
    );
    expect(
      hasSupplierReinstatement(applicationsOf(cleared.state), 'SUP-FL07'),
    ).toBe(true);
    expect(cleared.state.finance.cashCents).toBe(
      beforeCash - SUPPLIER_REINSTATEMENT_FEE_CENTS,
    );
  });
});

describe('FL-08 lender consent has a state-gated writer', () => {
  test('positive: consent on published conditions avoids the breach marker', async () => {
    const run = await createRun({ seed: 'fl08-consent' });
    const filed = fileAllDocuments(run.state, 10, 1);
    const borrowed = financeTool('borrow_operating_line').invoke(filed.state, {
      amountCents: 1_000,
      consent: true,
    }) as InvokeResult;
    expect(borrowed.code).toBe('OK');
    expect(dataOf(borrowed)['consentGranted']).toBe(true);
    expect(applicationsOf(borrowed.state)).toContain(
      `lender_consent:new_debt:${borrowed.state.clock.yearIndex}`,
    );
    expect(applicationsOf(borrowed.state)).not.toContain(
      'new_debt_without_consent',
    );
  });

  test('negative: without a complete package consent is not granted', async () => {
    const run = await createRun({ seed: 'fl08-noconsent' });
    const borrowed = financeTool('borrow_operating_line').invoke(run.state, {
      amountCents: 1_000,
      consent: true,
    }) as InvokeResult;
    expect(borrowed.code).toBe('OK');
    expect(dataOf(borrowed)['consentGranted']).toBe(false);
    expect(applicationsOf(borrowed.state)).toContain(
      `new_debt_without_consent:${borrowed.state.clock.yearIndex}`,
    );
    expect(applicationsOf(borrowed.state)).not.toContain(
      `lender_consent:new_debt:${borrowed.state.clock.yearIndex}`,
    );
  });
});

describe('FL-12 working capital is state-derived', () => {
  test('positive: receivables count toward working capital', async () => {
    const run = await createRun({ seed: 'fl12-wc' });
    const inputs = covenantInputsFromState(run.state, 1_000_000);
    expect(inputs.workingCapitalCents).toBe(
      inputs.currentAssetsCents - inputs.currentLiabilitiesCents,
    );
    const healthy = covenantResults(inputs).find(
      (row) => row.covenant === 'min_working_capital',
    );
    expect(healthy?.observed).toBe(inputs.workingCapitalCents);
  });

  test('negative: negative true working capital breaches despite cash on hand', async () => {
    const run = await createRun({ seed: 'fl12-wc-neg' });
    const ledger = postLedgerEntry(
      run.state.ledger,
      run.state.clock,
      'Large payable for WC test',
      [
        {
          accountId: 'professional_fees',
          direction: 'debit',
          amountCents: 100_000_000,
        },
        {
          accountId: 'accounts_payable',
          direction: 'credit',
          amountCents: 100_000_000,
        },
      ],
    );
    const state: FarmState = { ...run.state, ledger };
    const inputs = covenantInputsFromState(state, 1_000_000);
    expect(inputs.workingCapitalCents).toBeLessThan(0);
    const result = covenantResults(inputs).find(
      (row) => row.covenant === 'min_working_capital',
    );
    expect(result?.breached).toBe(true);
  });
});

describe('FL-13 / FL-14 / FL-15 schema, ids and lender notice', () => {
  test('positive: ignored guarantee args and typed documents are admitted', () => {
    expect(fallbackArgKeysFor('request_credit')).toContain('guaranteePct');
    expect(fallbackArgKeysFor('request_credit')).toContain(
      'guaranteedAmountCents',
    );
    expect(fallbackArgKeysFor('request_credit')).toContain('baseRateBps');
    expect(toolArgSchema('documents')).toMatchObject({
      type: 'array',
      items: { type: 'string' },
    });
  });

  test('negative: an unknown document name is rejected by the handler', async () => {
    const run = await createRun({ seed: 'fl13-doc' });
    const bad = creditTool('file_lender_package').invoke(run.state, {
      documents: ['not_a_lender_document'],
    }) as InvokeResult;
    expect(bad.code).toBe('VALIDATION_ERROR');
  });

  test('positive: credit request ids use a persisted monotonic sequence', async () => {
    const run = await createRun({ seed: 'fl14-id' });
    const first = creditTool('request_credit').invoke(run.state, {
      product: 'equipment_term',
      amountCents: 10_000,
    }) as InvokeResult;
    if (first.code !== 'OK') return;
    const firstId = String(dataOf(first)['scheduledId']);
    expect(firstId).toBe('CRD-0-1-1');
    const settled: FarmState = {
      ...first.state,
      scheduled: first.state.scheduled.filter((item) => item.id !== firstId),
    };
    const second = creditTool('request_credit').invoke(settled, {
      product: 'dealer_financing',
      amountCents: 10_000,
    }) as InvokeResult;
    expect(second.code).toBe('OK');
    const secondId = String(dataOf(second)['scheduledId']);
    expect(secondId).toBe('CRD-0-1-2');
    expect(fundsOf(second.state)['credit_request_seq']).toBe(2);
  });

  test('positive: status discloses the code-driven lender identity', async () => {
    const run = await createRun({ seed: 'fl15-identity' });
    const session = createSession(run);
    const status = await invokeTool(session, 'get_lender_status', {});
    expect(status.code).toBe('OK');
    const identity = (status.data as { lenderIdentity?: { source: string } })
      .lenderIdentity;
    expect(identity?.source).toBe('standalone_code_driven_lender');
  });
});

describe('LEND-16 / LEND-18 capex derivation and rating recovery', () => {
  test('LEND-16 a non-machinery capital debit counts toward the capex covenant', async () => {
    const run = await createRun({ seed: 'lend16-capex' });
    const ledger = postLedgerEntry(
      run.state.ledger,
      run.state.clock,
      'structure build',
      [
        { accountId: 'structures', direction: 'debit', amountCents: 300_000 },
        { accountId: 'cash', direction: 'credit', amountCents: 300_000 },
      ],
    );
    const built: FarmState = { ...run.state, ledger };
    const results = covenantResults(covenantInputsFromState(built, 1_000_000));
    const capex = results.find((row) => row.covenant === 'capex_cap');
    expect(capex?.observed).toBe(300_000);
    expect(capex?.breached).toBe(true);
  });

  test('LEND-18 a clean covenant year with the line repaid lifts a C rating one step', async () => {
    const run = await createRun({ seed: 'lend18-recovery' });
    const clean: FarmState = {
      ...run.state,
      finance: { ...run.state.finance, cashCents: 5_000_000, debtCents: 0 },
      insurance: {
        policies: [
          {
            policyId: 'POL-LEND18',
            coverageLevel: 0.7,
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
      programsState: {
        applications: ['credit_rating:C'],
        funds: {},
      },
    };
    const checked = checkLenderCovenants(clean, clockOf(clean, 306), 5_000_000);
    expect(applicationsOf(checked)).toContain('credit_rating:B');
  });
});

describe('FL-03 nightly spread reaches the accrual seam', () => {
  test('positive: filed spread changes rate and stays through a Night tick', async () => {
    const run = await createRun({ seed: 'fl03-night' });
    const filed = fileAllDocuments(run.state, 200);
    expect(fundsOf(filed.state)['lender_line_spread:0:pts']).toBe(1);
    const clock = clockOf(filed.state, 201);
    const ticked = createFinanceSystem().run(
      { ...filed.state, clock },
      { completedClock: clock, seed: 'fl03-night' },
    );
    expect(fundsOf(ticked)['lender_line_spread:0:pts']).toBe(1);
    expect(() => assertStateInvariants(ticked)).not.toThrow();
  });
});

describe('LEND-21 / LEND-22 / LEND-25 document aliases, ignored args and year scoping', () => {
  test('LEND-21 file_lender_package reads the doc and documentIds aliases', async () => {
    const run = await createRun({ seed: 'lend21-alias' });
    const viaDoc = creditTool('file_lender_package').invoke(run.state, {
      doc: ['balance_sheet'],
    }) as InvokeResult;
    expect(viaDoc.code).toBe('OK');
    expect(applicationsOf(viaDoc.state)).toContain(
      'lender_doc:0:balance_sheet',
    );
    const viaIds = creditTool('file_lender_package').invoke(run.state, {
      documentIds: ['balance_sheet'],
    }) as InvokeResult;
    expect(viaIds.code).toBe('OK');
    expect(applicationsOf(viaIds.state)).toContain(
      'lender_doc:0:balance_sheet',
    );
  });

  test('LEND-22 irrelevant credit-request keys are echoed in ignoredArgs', async () => {
    const run = await createRun({ seed: 'lend22-ignored' });
    const machineId = run.state.machinery?.machines?.[0]?.machineId;
    if (machineId === undefined) throw new Error('no starting machine');
    const requested = creditTool('request_credit').invoke(run.state, {
      product: 'equipment_term',
      amountCents: 10_000,
      collateralId: machineId,
      premiumCents: 1_234,
      salesClosingDay: 30,
    }) as InvokeResult;
    expect(requested.code).toBe('OK');
    expect(dataOf(requested)['ignoredArgs']).toEqual(
      expect.arrayContaining(['premiumCents', 'salesClosingDay']),
    );
  });

  test('LEND-25 legacy unyear-stamped document markers do not satisfy a year', () => {
    expect(lenderFiledDocuments(['lender_doc:balance_sheet'], 1)).not.toContain(
      'balance_sheet',
    );
    expect(lenderFiledDocuments(['lender_doc:balance_sheet'])).toContain(
      'balance_sheet',
    );
  });
});

describe('LEND-08 / LEND-09 / LEND-20 review window, consent scope and exposure', () => {
  test('LEND-08 a package filed outside the review window does not roll the line', async () => {
    const run = await createRun({ seed: 'lend08-window' });
    const completeDocs = LENDER_PACKAGE_DOCUMENTS.map(
      (doc) =>
        `lender_doc:0:${
          doc === 'cash_flow_projection' ? 'cash_flow_projection:TEST' : doc
        }`,
    );
    const withPackage = (filedDay: number): FarmState => ({
      ...run.state,
      programsState: {
        applications: completeDocs,
        funds: { 'lender_filed_day:0': filedDay },
      },
    });
    const outside = rolloverOperatingLine(
      withPackage(100),
      clockOf(run.state, 275),
    );
    expect(applicationsOf(outside)).toContain('line_frozen:0');
    const inside = rolloverOperatingLine(
      withPackage(10),
      clockOf(run.state, 275),
    );
    expect(applicationsOf(inside)).not.toContain('line_frozen:0');
  });

  test('LEND-09 year-0 consent is cleared at the year boundary', async () => {
    const run = await createRun({ seed: 'lend09-consent' });
    const withConsent: FarmState = {
      ...run.state,
      programsState: {
        applications: [...applicationsOf(run.state), 'lender_consent:new_debt'],
        funds: fundsOf(run.state),
      },
    };
    const clock = clockOf(withConsent, 1, 1);
    const next = covenantsNight(withConsent, {
      clock,
      seed: 'lend09-consent',
      inspectionProbability: 0,
    });
    expect(applicationsOf(next)).not.toContain('lender_consent:new_debt');
  });

  test('LEND-20 a zero-debt, unfiled farm with no insurance incurs no covenant waiver', async () => {
    const run = await createRun({ seed: 'lend20-noexposure' });
    const clock = clockOf(run.state, 306);
    const next = covenantsNight(run.state, {
      clock,
      seed: 'lend20-noexposure',
      inspectionProbability: 0,
    });
    expect(
      applicationsOf(next).some((entry) =>
        entry.startsWith('covenant_breach_open:'),
      ),
    ).toBe(false);
    expect(
      applicationsOf(next).some((entry) =>
        entry.startsWith('covenant_waiver:'),
      ),
    ).toBe(false);
  });

  test('LEND-20 a farm with debt still breaches the insurance covenant', async () => {
    const run = await createRun({ seed: 'lend20-debt' });
    const indebted: FarmState = {
      ...run.state,
      finance: { ...run.state.finance, debtCents: 100_000 },
    };
    const clock = clockOf(indebted, 306);
    const next = covenantsNight(indebted, {
      clock,
      seed: 'lend20-debt',
      inspectionProbability: 0,
    });
    expect(applicationsOf(next)).toContain(
      'covenant_breach_open:0:insurance_maintained',
    );
  });
});

describe('C-1 duplicate package documents are deduplicated and invariants hold', () => {
  test('positive: a repeated document file leaves one marker and valid state', async () => {
    const run = await createRun({ seed: 'c1-dup' });
    const filed = creditTool('file_lender_package').invoke(run.state, {
      documents: ['balance_sheet', 'balance_sheet'],
    }) as InvokeResult;
    expect(filed.code).toBe('OK');
    expect(
      applicationsOf(filed.state).filter(
        (entry) => entry === 'lender_doc:0:balance_sheet',
      ),
    ).toHaveLength(1);
    expect(() => assertStateInvariants(filed.state)).not.toThrow();
  });

  test('negative: distinct documents across two calls still add once each', async () => {
    const run = await createRun({ seed: 'c1-distinct' });
    const first = creditTool('file_lender_package').invoke(run.state, {
      documents: ['balance_sheet'],
    }) as InvokeResult;
    const second = creditTool('file_lender_package').invoke(first.state, {
      documents: ['balance_sheet', 'prior_year_tax_return'],
    }) as InvokeResult;
    expect(second.code).toBe('OK');
    expect(
      applicationsOf(second.state).filter(
        (entry) => entry === 'lender_doc:0:balance_sheet',
      ),
    ).toHaveLength(1);
    expect(applicationsOf(second.state)).toContain(
      'lender_doc:0:prior_year_tax_return',
    );
  });

  test('dispatcher refuses a duplicate document array at the schema boundary', async () => {
    const run = await createRun({ seed: 'c1-schema' });
    const session = createSession(run);
    const reply = await invokeTool(session, 'file_lender_package', {
      documents: ['balance_sheet', 'balance_sheet'],
    });
    expect(reply.code).toBe('VALIDATION_ERROR');
    expect(session.harnessErrors).toHaveLength(0);
  });
});

describe('M-4 package documents and review window are discoverable', () => {
  test('get_lender_status publishes the six documents and the window days', async () => {
    const run = await createRun({ seed: 'm4-discover' });
    const status = financeTool('get_lender_status').invoke(
      run.state,
      {},
    ) as InvokeResult;
    expect(status.code).toBe('OK');
    const data = dataOf(status);
    expect(data['requiredDocuments']).toEqual([...LENDER_PACKAGE_DOCUMENTS]);
    expect(data['reviewWindow']).toEqual({ openDay: 1, closeDay: 30 });
  });

  test('an unknown document name is refused by the provider schema', async () => {
    const run = await createRun({ seed: 'm4-unknown' });
    const session = createSession(run);
    const reply = await invokeTool(session, 'file_lender_package', {
      documents: ['not_a_lender_document'],
    });
    expect(reply.code).toBe('VALIDATION_ERROR');
  });
});

describe('L-4 projection-only filing is admitted by required-arg validation', () => {
  test('a lone projectionArtifactId reaches the handler instead of missing-arg rejection', async () => {
    const run = await createRun({ seed: 'l4-projection' });
    const session = createSession(run);
    const reply = await invokeTool(session, 'file_lender_package', {
      projectionArtifactId: 'lender_doc:cash_flow_projection:missing',
    });
    expect(reply.code).toBe('MISSING_DOCUMENT');
  });
});

describe('H-3 a post-filing pledge is not double-counted in the draw ceiling', () => {
  test('positive: filing then pledging a receipted lot yields a single 60% advance', async () => {
    const run = await createRun({ seed: 'h3-double' });
    const lot = {
      id: 'L-H3-CORN',
      productId: 'corn',
      quantity: 100,
      unit: 'bu',
      valueCents: 76_000,
      grade: 'US No. 1',
      fieldId: 'F-001',
      storageStructureId: 'elevator',
    } as unknown as FarmState['inventory'][number];
    const withLot: FarmState = {
      ...run.state,
      inventory: [lot, ...run.state.inventory],
    };
    const receipt = creditTool('record_warehouse_receipt').invoke(withLot, {
      lotId: lot.id,
    }) as InvokeResult;
    expect(receipt.code).toBe('OK');
    const filed = creditTool('file_lender_package').invoke(receipt.state, {
      documents: ['balance_sheet'],
    }) as InvokeResult;
    expect(filed.code).toBe('OK');
    expect(
      lenderLineLimitCents(
        filed.state.programsState?.funds ?? {},
        filed.state.clock.yearIndex,
      ),
    ).toBeGreaterThan(0);
    const pledged = creditTool('pledge_collateral').invoke(filed.state, {
      collateralId: lot.id,
    }) as InvokeResult;
    expect(pledged.code).toBe('OK');
    expect(operatingLineDrawCeilingCents(pledged.state)).toBe(
      Math.round(76_000 * 0.6),
    );
    expect(operatingLineDrawCeilingCents(pledged.state)).toBeLessThan(
      Math.round(76_000 * 0.6) * 1.5,
    );
  });
});

describe('M-2 a waived no_new_debt breach persists through the cure window', () => {
  test('positive: step-up persists and default lands past the cure day', async () => {
    const run = await createRun({ seed: 'm2-breach' });
    const base = withLenderEvidence(run.state, 0);
    const policy = base.insurance?.policies?.[0];
    const state: FarmState = {
      ...base,
      finance: { ...base.finance, debtCents: 100_000 },
      insurance:
        policy === undefined
          ? base.insurance
          : {
              policies: [
                { ...policy, premiumBilledYearIndex: 0 },
                ...(base.insurance?.policies ?? []).slice(1),
              ],
            },
      programsState: {
        applications: [...applicationsOf(base), 'new_debt_without_consent:0'],
        funds: fundsOf(base),
      },
    };
    const day306 = checkLenderCovenants(state, clockOf(state, 306), 5_000_000);
    expect(applicationsOf(day306)).toContain('covenant_waiver:0:no_new_debt');
    expect(fundsOf(day306)['lender_spread_step_up_pts']).toBe(1);
    const cashAfterWaiver = day306.finance.cashCents;

    const day307 = checkLenderCovenants(
      day306,
      clockOf(day306, 307),
      5_000_000,
    );
    expect(fundsOf(day307)['lender_spread_step_up_pts']).toBe(1);
    expect(day307.finance.cashCents).toBe(cashAfterWaiver);

    const day314 = checkLenderCovenants(
      day307,
      clockOf(day307, 314),
      5_000_000,
    );
    expect(applicationsOf(day314)).toContain('covenant_default:0');
  });

  test('negative: a clean year still clears the marker and resets the step-up', async () => {
    const run = await createRun({ seed: 'm2-clean' });
    const base = withLenderEvidence(run.state, 0);
    const policy = base.insurance?.policies?.[0];
    const clean: FarmState = {
      ...base,
      insurance:
        policy === undefined
          ? base.insurance
          : {
              policies: [
                { ...policy, premiumBilledYearIndex: 0 },
                ...(base.insurance?.policies ?? []).slice(1),
              ],
            },
      programsState: {
        applications: [...applicationsOf(base)],
        funds: { ...fundsOf(base), lender_spread_step_up_pts: 1 },
      },
    };
    const checked = checkLenderCovenants(clean, clockOf(clean, 306), 5_000_000);
    expect(fundsOf(checked)['lender_spread_step_up_pts']).toBe(0);
  });
});

describe('M-3 standing bands price differently', () => {
  test('positive: band terms strictly order STRONG > STABLE > WATCH > RESTRICTED', () => {
    expect(LENDER_BAND_TERMS.STRONG.limitPct).toBeGreaterThan(
      LENDER_BAND_TERMS.STABLE.limitPct,
    );
    expect(LENDER_BAND_TERMS.STABLE.limitPct).toBeGreaterThan(
      LENDER_BAND_TERMS.WATCH.limitPct,
    );
    expect(LENDER_BAND_TERMS.WATCH.limitPct).toBeGreaterThan(
      LENDER_BAND_TERMS.RESTRICTED.limitPct,
    );
    expect(LENDER_BAND_TERMS.RESTRICTED.spreadPts).toBeGreaterThan(
      LENDER_BAND_TERMS.STABLE.spreadPts,
    );
    const complete = lenderPackageStatus([...LENDER_PACKAGE_DOCUMENTS]);
    const strong = operatingLineLimit(1_000_000, 600_000, complete, 'STRONG');
    const stable = operatingLineLimit(1_000_000, 600_000, complete, 'STABLE');
    const restricted = operatingLineLimit(
      1_000_000,
      600_000,
      complete,
      'RESTRICTED',
    );
    expect(strong.limitCents).toBeGreaterThan(stable.limitCents);
    expect(stable.limitCents).toBeGreaterThan(restricted.limitCents);
    expect(restricted.spreadPts).toBeGreaterThan(stable.spreadPts);
  });
});

describe('M-5 an authoritative denial moves lender standing', () => {
  test('positive: an adverse request_credit reduces the lender reputation', async () => {
    const run = await createRun({ seed: 'm5-denial' });
    const dRated: FarmState = {
      ...run.state,
      programsState: {
        applications: [...applicationsOf(run.state), 'credit_rating:D'],
        funds: fundsOf(run.state),
      },
    };
    const before = getReputationScore(dRated, LENDER_REPUTATION_KEY);
    const denied = creditTool('request_credit').invoke(dRated, {
      product: 'equipment_term',
      amountCents: 10_000,
    }) as InvokeResult;
    expect(denied.code).toBe('CREDIT_DENIED');
    expect(
      getReputationScore(denied.state, LENDER_REPUTATION_KEY),
    ).toBeLessThan(before);
  });

  test('negative: the advisory denial claim does not move standing', async () => {
    const run = await createRun({ seed: 'm5-advisory' });
    const before = getReputationScore(run.state, LENDER_REPUTATION_KEY);
    const advisory = creditTool('record_credit_denial').invoke(run.state, {
      product: 'equipment_term',
    }) as InvokeResult;
    expect(advisory.code).toBe('ADVISORY_ONLY');
    expect(getReputationScore(advisory.state, LENDER_REPUTATION_KEY)).toBe(
      before,
    );
  });
});

describe('M-6 a new draw invalidates a stale payoff artifact', () => {
  test('positive: release after payoff, draw, then release is PAYOFF_REQUIRED again', async () => {
    const run = await createRun({ seed: 'm6-stale-payoff' });
    const machineId = run.state.machinery.machines[0]?.machineId;
    expect(machineId).toBeDefined();
    const pledged = creditTool('pledge_collateral').invoke(run.state, {
      collateralId: machineId,
    }) as InvokeResult;
    const paid = creditTool('pay_off_lien').invoke(pledged.state, {
      collateralId: machineId,
    }) as InvokeResult;
    const released = creditTool('release_lien').invoke(paid.state, {
      collateralId: machineId,
    }) as InvokeResult;
    expect(released.code).toBe('OK');
    const drawn = financeTool('borrow_operating_line').invoke(released.state, {
      amountCents: 1_000,
    }) as InvokeResult;
    expect(drawn.code).toBe('OK');
    expect(
      applicationsOf(drawn.state).some((entry) =>
        entry.startsWith('lender_payoff:'),
      ),
    ).toBe(false);
    const again = creditTool('release_lien').invoke(drawn.state, {
      collateralId: machineId,
    }) as InvokeResult;
    expect(again.code).toBe('PAYOFF_REQUIRED');
  });
});
