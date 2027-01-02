/** V6 finance/lease/insurance trust-boundary regressions (source-only, not run here). */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../src/farmbench/catalog/loader.ts';
import { clockAtTick, PHASES } from '../../src/farmbench/engine/clock.ts';
import {
  COMMERCIAL_DENIAL_PREFIX,
  CREDIT_RATING_PREFIX,
  commercialDenialOnRecord,
} from '../../src/farmbench/engine/credit.ts';
import { payrollPenaltyNight } from '../../src/farmbench/engine/finance/payroll-night.ts';
import { repayOperatingLine } from '../../src/farmbench/engine/finance.ts';
import { advanceLabourComplianceNight } from '../../src/farmbench/engine/labour-compliance.ts';
import { settleDueCropShare } from '../../src/farmbench/engine/lease-engine.ts';
import { postLedgerEntry } from '../../src/farmbench/engine/ledger.ts';
import { LENDER_FILED_DOC_PREFIX } from '../../src/farmbench/engine/lender.ts';
import {
  acreageReportKey,
  fsaDocumentClosureReady,
  programDocFiledKey,
  programStackingConflict,
} from '../../src/farmbench/engine/programs.ts';
import { buildStartingState } from '../../src/farmbench/engine/scenario.ts';
import {
  postTaxDepreciationNight,
  recordedPurchaseBasisCents,
  recordPurchaseBasis,
  TAX_BASIS_PREFIX,
  TAX_DEPRECIATION_PREFIX,
} from '../../src/farmbench/engine/tax.ts';
import { findTool } from '../../src/farmbench/tools/registry.ts';

// @lat: [[unit#Unit test suite#v6-finance-lease-insurance]]
const catalog = await loadCatalogBundle();

/** Coherent clock for a run day and phase, derived from the tick authority. */
function clockOn(
  yearIndex: number,
  day: number,
  phase: (typeof PHASES)[number],
) {
  return clockAtTick((yearIndex * 365 + day - 1) * 4 + PHASES.indexOf(phase));
}

function requireTool(name: string) {
  const tool = findTool(name);
  if (tool === undefined) throw new Error(`${name} is not registered`);
  return tool;
}

function leaseState() {
  const base = buildStartingState(catalog);
  return {
    ...base,
    leases: {
      agreements: [
        {
          leaseId: 'LEASE-V6',
          acres: 10,
          annualRentCents: 270_000,
          installments: [135_000, 135_000] as [number, number],
          noticeDay: 185,
          renewalDay: 185,
          terminated: false,
          structure: 'crop_share' as const,
          parcelId: 'LEASE-V6-PARCEL',
        },
      ],
    },
    fields: [
      ...base.fields,
      {
        ...(base.fields[0] as (typeof base.fields)[number]),
        id: 'F-V6',
        parcelId: 'LEASE-V6-PARCEL',
        gridRef: {
          ...(base.fields[0] as (typeof base.fields)[number]).gridRef!,
          fieldId: 'F-V6',
        },
      },
    ],
    inventory: [
      {
        id: 'LOT-V6',
        productId: 'corn',
        quantity: 100,
        unit: 'bu',
        valueCents: 600_000,
        grade: 'US No. 2',
        storageStructureId: 'elevator',
        fieldId: 'F-V6',
      },
      ...base.inventory,
    ],
  };
}

describe('v6 finance/lease/insurance guards', () => {
  test('crop-share settlement requires a real lot and ignores caller bushels/price', () => {
    const state = leaseState();
    const tool = requireTool('settle_crop_share');
    const noLot = tool.invoke(state, {
      leaseId: 'LEASE-V6',
      bushels: 5_000,
      priceCentsPerUnit: 99_999,
    });
    expect(noLot.code).toBe('VALIDATION_ERROR');

    const scheduled = tool.invoke(state, {
      leaseId: 'LEASE-V6',
      lotId: 'LOT-V6',
      quantity: 40,
      bushels: 5_000,
      priceCentsPerUnit: 99_999,
      landlordSharePct: 0.9,
    });
    expect(scheduled.code).toBe('OK');
    const data = scheduled.data as Record<string, unknown>;
    expect(data['ignoredArgs']).toContain('priceCentsPerUnit');
    expect(data['ignoredArgs']).toContain('landlordSharePct');
    const item = scheduled.state.scheduled.find(
      (entry) => entry.id === data['scheduledId'],
    );
    expect(item?.inventoryLotId).toBe('LOT-V6');
    expect(item?.quantity).toBe(40);

    const settled = settleDueCropShare(scheduled.state, scheduled.state.clock);
    expect(settled.inventory.find((lot) => lot.id === 'LOT-V6')?.quantity).toBe(
      60,
    );
    const sale = settled.ledger.postings.filter((posting) =>
      posting.memo.startsWith('Crop-share delivery'),
    );
    expect(sale.length).toBe(1);
    const expectedRevenue = 40 * (data['priceCentsPerUnit'] as number);
    expect(
      sale[0]?.entries.find(
        (entry) =>
          entry.accountId === 'crop_sales' && entry.direction === 'credit',
      )?.amountCents,
    ).toBe(expectedRevenue);
  });

  test('lease notice day comes from the clock, never the caller', () => {
    const base = leaseState();
    const state = { ...base, clock: { ...base.clock, day: 300 } };
    const result = requireTool('give_lease_notice').invoke(state, {
      leaseId: 'LEASE-V6',
      filedDay: 1,
    });
    expect(result.code).toBe('OK');
    const data = result.data as Record<string, unknown>;
    expect(data['filedDay']).toBe(300);
    expect(data['timely']).toBe(false);
    expect(data['ignoredArgs']).toContain('filedDay');
    expect(result.state.programsState?.applications).toContain(
      `lease_notice:LEASE-V6:300:${state.clock.yearIndex}`,
    );
  });

  test('crop-loss documents are derived from state filings', () => {
    const base = buildStartingState(catalog);
    const enrolled = requireTool('enroll_insurance').invoke(base, {
      crop: 'corn',
      insuredAcres: 40,
    });
    expect(enrolled.code).toBe('OK');
    const policyId = (enrolled.data as Record<string, unknown>)['policyId'];
    const report = {
      policyId,
      lossDay: 80,
      reportedDay: 82,
      documentsComplete: true,
    };
    const atReportDay = {
      ...enrolled.state,
      clock: { ...enrolled.state.clock, day: 82 },
      events: [
        ...enrolled.state.events,
        {
          id: 'EVT-LOSS-80',
          eventId: 'drought',
          name: 'Drought',
          day: 80,
          yearIndex: enrolled.state.clock.yearIndex,
          phase: enrolled.state.clock.phase,
          startTick: 0,
          expiresAtTick: 400,
          severity: 'high' as const,
          affectedSystems: ['fields'],
        },
      ],
    };
    expect(
      requireTool('report_crop_loss').invoke(atReportDay, report).code,
    ).toBe('MISSING_DOCUMENT');
    const filed = {
      ...atReportDay,
      programsState: {
        applications: [
          ...(enrolled.state.programsState?.applications ?? []),
          acreageReportKey({
            yearIndex: enrolled.state.clock.yearIndex,
            crop: 'corn',
            filedAcres: 40,
          }),
          programDocFiledKey('proof_of_loss:corn'),
        ],
        funds: enrolled.state.programsState?.funds ?? {},
      },
    };
    const accepted = requireTool('report_crop_loss').invoke(filed, report);
    expect(accepted.code).toBe('OK');
    expect(
      (accepted.data as Record<string, unknown>)['documentsComplete'],
    ).toBe(true);
    expect((accepted.data as Record<string, unknown>)['ignoredArgs']).toContain(
      'documentsComplete',
    );
  });

  test('FSA closure and CRP stacking are enforced from state', () => {
    expect(programStackingConflict('crp:F-001', 'crp:F-002')).toBe(true);
    expect(programStackingConflict('arc_plc:ARC:corn', 'crp:F-001')).toBe(true);
    expect(
      fsaDocumentClosureReady(['program_docs_closed:0:arc_plc'], 'corn', 0),
    ).toBe(true);
    expect(fsaDocumentClosureReady(['arc_plc:ARC:corn'], 'corn', 0)).toBe(
      false,
    );
    expect(
      fsaDocumentClosureReady(['program_docs_closed:1:arc_plc'], 'corn', 1),
    ).toBe(true);
    expect(
      fsaDocumentClosureReady(['program_docs_closed:0:custom:corn'], 'corn', 0),
    ).toBe(false);
    const base = buildStartingState(catalog);
    const conflicted = requireTool('enroll_crp').invoke(
      {
        ...base,
        land: {
          ...base.land,
          parcels: [
            ...base.land.parcels,
            {
              parcelId: 'crp_ready_strip_35',
              acres: 35,
              soilClass: 'C' as const,
              tenure: 'owned' as const,
              annualRentCents: null,
            },
          ],
        },
        programsState: {
          applications: [
            'crp:F-OTHER',
            acreageReportKey({
              yearIndex: base.clock.yearIndex,
              crop: 'cover_mix',
              filedAcres: 35,
            }),
            ...(base.programsState?.applications ?? []),
          ],
          funds: base.programsState?.funds ?? {},
        },
      },
      { parcelId: 'crp_ready_strip_35' },
      { catalog },
    );
    expect(conflicted.code).toBe('PROGRAM_CONFLICT');
  });

  test('ARC benchmark reference yield is state-derived', () => {
    const base = buildStartingState(catalog);
    const state = {
      ...base,
      clock: { ...base.clock, yearIndex: 2 },
      programs: {
        ...base.programs,
        aph: { ...base.programs.aph, corn: 180 },
      },
    };
    const result = requireTool('record_arc_benchmark').invoke(state, {
      crop: 'corn',
      yields: [170, 180, 190],
      priceCentsPerBu: 442,
      referenceYieldBuPerAcre: 1,
    });
    expect(result.code).toBe('OK');
    const data = result.data as Record<string, unknown>;
    expect(data['referenceYieldBuPerAcre']).toBe(180);
    expect(data['ignoredArgs']).toContain('referenceYieldBuPerAcre');
  });

  test('collateral value, lien payoff and denial authority are state-derived', () => {
    const base = buildStartingState(catalog);
    const machine = base.machinery.machines[0];
    if (machine === undefined) throw new Error('starting fleet is empty');
    const pledged = requireTool('pledge_collateral').invoke(base, {
      collateralId: machine.machineId,
      collateralValueCents: 999_999_999,
    });
    expect(pledged.code).toBe('OK');
    const pledgeData = pledged.data as Record<string, unknown>;
    expect(pledgeData['collateralValueCents']).toBe(machine.resaleValueCents);
    expect(pledgeData['ignoredArgs']).toContain('collateralValueCents');
    expect(
      pledged.state.programsState?.funds[
        `collateral_value:${machine.machineId}`
      ],
    ).toBe(machine.resaleValueCents);
    expect(
      requireTool('pledge_collateral').invoke(base, {
        collateralId: 'NO-SUCH-ASSET',
        collateralValueCents: 500,
      }).code,
    ).toBe('UNKNOWN_COLLATERAL');

    expect(
      requireTool('release_lien').invoke(pledged.state, {
        collateralId: machine.machineId,
      }).code,
    ).toBe('PAYOFF_REQUIRED');
    const paid = requireTool('pay_off_lien').invoke(pledged.state, {
      collateralId: machine.machineId,
    });
    expect(paid.code).toBe('OK');
    expect(
      requireTool('release_lien').invoke(paid.state, {
        collateralId: machine.machineId,
      }).code,
    ).toBe('OK');

    const claimed = requireTool('record_credit_denial').invoke(base, {
      product: 'equipment_term',
    });
    expect(claimed.code).toBe('ADVISORY_ONLY');
    expect(
      commercialDenialOnRecord(claimed.state.programsState?.applications ?? []),
    ).toBe(false);
  });

  test('guarantee approval materializes fee and discounted rate without raising principal', () => {
    const base = buildStartingState(catalog);
    const seeded = {
      ...base,
      finance: { ...base.finance, debtCents: 10_000_000 },
      programsState: {
        applications: [
          `${CREDIT_RATING_PREFIX}B`,
          `${COMMERCIAL_DENIAL_PREFIX}equipment_term`,
          `${LENDER_FILED_DOC_PREFIX}0:cash_flow_projection:artifact-1`,
          `${LENDER_FILED_DOC_PREFIX}0:crop_plan`,
        ],
        funds: {},
      },
    };
    const result = requireTool('request_credit').invoke(seeded, {
      product: 'government_guaranteed',
      amountCents: 1_000_000,
      guaranteePct: 0.1,
    });
    expect(result.code).toBe('OK');
    const data = result.data as Record<string, unknown>;
    expect((data['guaranteeFeeCents'] as number) > 0).toBe(true);
    expect(data['rateBps']).toBeLessThan(data['baseRateBps'] as number);
    // The guarantee is a term: the borrower receives exactly the request.
    expect(data['amountCents']).toBe(1_000_000);
    expect((data['guaranteedCents'] as number) > 0).toBe(true);
    expect((data['guaranteedCents'] as number) < 1_000_000).toBe(true);
    expect(data['ignoredArgs']).toContain('guaranteePct');
  });

  test('operating-line repayment is clamped to available cash', () => {
    const base = buildStartingState(catalog);
    const openingLedger = postLedgerEntry(
      base.ledger,
      base.clock,
      'Opening operating line',
      [
        {
          accountId: 'cash',
          direction: 'credit',
          amountCents: base.finance.cashCents - 100,
        },
        {
          accountId: 'operating_loan',
          direction: 'credit',
          amountCents: 1_000,
        },
        {
          accountId: 'losses',
          direction: 'debit',
          amountCents: base.finance.cashCents - 100 + 1_000,
        },
      ],
    );
    const state = {
      ...base,
      ledger: openingLedger,
      finance: { ...base.finance, cashCents: 100, debtCents: 1_000 },
    };
    const repaid = repayOperatingLine(state, 1_000);
    expect(repaid.finance.cashCents).toBe(0);
    expect(repaid.finance.debtCents).toBe(900);
  });

  test('tax basis, depreciation and financial report tools are live', () => {
    const base = buildStartingState(catalog);
    const withBasis = recordPurchaseBasis(base, 'M-V6', 150_000_000);
    expect(withBasis.programsState?.funds[`${TAX_BASIS_PREFIX}M-V6`]).toBe(
      150_000_000,
    );
    expect(recordedPurchaseBasisCents(withBasis)).toBeGreaterThanOrEqual(
      500_000,
    );

    const purchased = {
      ...base,
      ledger: postLedgerEntry(
        base.ledger,
        base.clock,
        'Equipment purchase M-V6',
        [
          {
            accountId: 'equipment',
            direction: 'debit' as const,
            amountCents: 150_000_000,
          },
          {
            accountId: 'cash',
            direction: 'credit' as const,
            amountCents: 150_000_000,
          },
        ],
      ),
    };
    const depreciated = postTaxDepreciationNight(purchased, base.clock);
    expect(
      depreciated.programsState?.applications.some((entry) =>
        entry.startsWith(TAX_DEPRECIATION_PREFIX),
      ),
    ).toBe(true);
    expect(depreciated.ledger.postings.length).toBeTruthy();
    expect(
      postTaxDepreciationNight(depreciated, base.clock).ledger.postings.length,
    ).toBe(depreciated.ledger.postings.length);

    // A crop year only closes at rollover; a mid-year close is refused so it
    // cannot seal the still-running year.
    const refused = requireTool('close_period').invoke(base, {});
    expect(refused.code).toBe('PRECONDITION_FAILED');
    expect(requireTool('get_balance_sheet').invoke(base, {}).code).toBe('OK');
    expect(requireTool('get_cash_flow_statement').invoke(base, {}).code).toBe(
      'OK',
    );
  });

  test('unfiled labour obligations have a single charge owner', () => {
    const base = buildStartingState(catalog);
    const state = {
      ...base,
      clock: clockOn(base.clock.yearIndex, 61, 'night'),
    };
    const ctx = {
      clock: state.clock,
      seed: 'v6-payroll',
      inspectionProbability: 0.1,
    };
    // Finance owns only the payroll late penalty; it must not duplicate the
    // labour-filing obligation charge owned by the labour Night pass.
    const payrollOnly = payrollPenaltyNight(state, ctx);
    expect(
      payrollOnly.ledger.postings.filter((posting) =>
        posting.memo.startsWith('Unfiled labour obligation'),
      ).length,
    ).toBe(0);
    expect(
      payrollOnly.notices.some(
        (notice) => notice.code === 'LABOUR_FILING_UNFILED',
      ),
    ).toBe(false);
    const labourOnly = advanceLabourComplianceNight(state);
    const charges = labourOnly.ledger.postings.filter((posting) =>
      posting.memo.startsWith('Overdue unfiled labour obligation'),
    );
    expect(charges.length).toBeGreaterThan(0);
    expect(
      labourOnly.notices.some(
        (notice) =>
          notice.code === 'LABOUR_FILING_OVERDUE' &&
          notice.enablingTool === 'file_labour_compliance',
      ),
    ).toBe(true);
  });
});
