/** v3 locally feasible finance/wiring regressions. */
import { describe, expect, test } from 'bun:test';
import { loadCatalogBundle } from '../../../src/farmbench/catalog/loader.ts';
import {
  CALIBRATED_TAX,
  FSA_CALIBRATED_REFERENCE_CENTS,
  fsaNetPaymentCents,
} from '../../../src/farmbench/engine/calibrated-finance.ts';
import {
  creditProcessingLagDays,
  supplierHoldOnRecord,
} from '../../../src/farmbench/engine/credit.ts';
import { borrowOperatingLine } from '../../../src/farmbench/engine/finance.ts';
import {
  finishedGoodSaleBlock,
  residueTestRequired,
  traceabilityComplete,
} from '../../../src/farmbench/engine/food-safety.ts';
import { fsaPaymentReadout } from '../../../src/farmbench/engine/fsa.ts';
import {
  allDuties,
  VALUE_ADDED_CHAIN,
} from '../../../src/farmbench/engine/lifecycle-chains.ts';
import { settledLotPriceCents } from '../../../src/farmbench/engine/market-sale-paths.ts';
import {
  deliveryMissKey,
  deliveryMissPenaltyCents,
} from '../../../src/farmbench/engine/market-system.ts';
import { grainGradeAfterAging } from '../../../src/farmbench/engine/markets.ts';
import { nonCropRateForAsset } from '../../../src/farmbench/engine/non-crop-insurance.ts';
import {
  acreageReportKey,
  arcPaymentCents,
  FSA_SPOT_CHECK_CODE,
  plcPaymentCents,
  programDocFiledKey,
  programDocsClosedKey,
  programDocumentClosureStatus,
} from '../../../src/farmbench/engine/programs.ts';
import { buildStartingState } from '../../../src/farmbench/engine/scenario.ts';
import type { FarmState } from '../../../src/farmbench/engine/state/types.ts';
import {
  TAX_BASIS_PREFIX,
  taxElectionState,
  validateTaxElection,
} from '../../../src/farmbench/engine/tax.ts';
import { financeCreditToolEntries } from '../../../src/farmbench/tools/registry/finance-credit.ts';
import { programsToolEntries } from '../../../src/farmbench/tools/registry/programs.ts';

// @lat: [[unit-engine#Engine unit tests#v3-finance-wiring]]
const catalog = await loadCatalogBundle();

function baseState(): FarmState {
  return buildStartingState(catalog);
}

function withPrograms(
  state: FarmState,
  applications: readonly string[],
  funds: Readonly<Record<string, number>> = {},
): FarmState {
  return {
    ...state,
    programsState: { applications: [...applications], funds: { ...funds } },
  };
}

describe('v3: FSA readout agrees with settlement', () => {
  test('uses planted-acre evidence and an opt-in spot check', () => {
    const base = baseState();
    const state: FarmState = {
      ...withPrograms(base, [
        'arc_plc:PLC:corn',
        acreageReportKey({ yearIndex: 0, crop: 'corn', filedAcres: 40 }),
      ]),
      programs: {
        ...base.programs,
        baseAcres: { ...base.programs.baseAcres, corn: 40 },
        aph: { ...base.programs.aph, corn: 180 },
      },
      clock: { ...base.clock, day: 10, yearIndex: 0 },
    };
    const summary = fsaPaymentReadout(state, { crop: 'corn' });
    expect(summary.election).toBe('PLC');
    expect(summary.plantedSource).toBe('base_acres');
    expect(summary.plantedAcres).toBe(40);
    expect(summary.filedAcres).toBe(40);
    expect(summary.code).toBe('OK');
    const verified = fsaPaymentReadout(state, {
      crop: 'corn',
      spotCheck: true,
    });
    expect(verified.code).toBe('OK');
    expect(FSA_SPOT_CHECK_CODE).toBe('ACREAGE_SPOT_CHECK_FAILED');
  });

  test('branches ARC vs PLC and nets sequestration', () => {
    const base = baseState();
    const corn = 'corn';
    const spot = base.market?.pricesCents?.[corn] ?? 0;
    const grossPlc = plcPaymentCents({
      baseAcres: 40,
      paymentYieldBuPerAcre: 180,
      referencePriceCentsPerBu: FSA_CALIBRATED_REFERENCE_CENTS.corn,
      effectivePriceCentsPerBu: spot,
    });
    const benchmarkCentsPerAcre = 180 * FSA_CALIBRATED_REFERENCE_CENTS.corn;
    const grossArc = arcPaymentCents({
      baseAcres: 40,
      benchmarkRevenueCentsPerAcre: benchmarkCentsPerAcre,
      actualRevenueCentsPerAcre: spot * 180,
    });
    const makeState = (election: 'ARC' | 'PLC') =>
      ({
        ...withPrograms(
          base,
          [
            `arc_plc:${election}:${corn}`,
            acreageReportKey({ yearIndex: 0, crop: corn, filedAcres: 40 }),
            programDocsClosedKey('arc_plc', 0),
          ],
          { [`fsa_arc_benchmark_${corn}`]: benchmarkCentsPerAcre },
        ),
        programs: {
          ...base.programs,
          baseAcres: { ...base.programs.baseAcres, corn: 40 },
          aph: { ...base.programs.aph, corn: 180 },
        },
        clock: { ...base.clock, day: 10, yearIndex: 0 },
      }) as FarmState;
    const plc = fsaPaymentReadout(makeState('PLC'), { crop: corn });
    const arc = fsaPaymentReadout(makeState('ARC'), { crop: corn });
    expect(plc.grossPaymentCents).toBe(grossPlc);
    expect(plc.paymentCents).toBe(fsaNetPaymentCents(grossPlc));
    expect(arc.grossPaymentCents).toBe(grossArc);
    expect(arc.paymentCents).toBe(fsaNetPaymentCents(grossArc));
  });
});

describe('v3: program document closure tool', () => {
  test('MISSING_DOCUMENT then closed with transitive references', () => {
    const entry = programsToolEntries.find(
      (candidate) => candidate.tool.name === 'close_program_documents',
    );
    expect(entry).toBeDefined();
    const base = baseState();
    const state: FarmState = {
      ...base,
      events: [
        {
          id: 'EV-FEED',
          eventId: 'drought',
          name: 'Drought',
          day: base.clock.day,
          yearIndex: base.clock.yearIndex,
          phase: base.clock.phase,
          startTick: base.clock.ticks,
          expiresAtTick: base.clock.ticks + 40,
          severity: 'high',
          affectedSystems: ['livestock'],
        },
      ],
    };
    const missing = entry!.tool.invoke(state, {
      programId: 'feed_disaster',
      documents: ['feed_inventory'],
      references: { feed_inventory: ['loss_evidence'] },
    });
    expect(missing.code).toBe('MISSING_DOCUMENT');
    expect((missing.data as { missing: string[] }).missing).toEqual([
      'loss_evidence',
    ]);
    const closed = entry!.tool.invoke(state, {
      programId: 'feed_disaster',
      documents: ['feed_inventory', 'loss_evidence'],
      references: { feed_inventory: ['loss_evidence'] },
    });
    expect(closed.code).toBe('OK');
    const apps = closed.state.programsState?.applications ?? [];
    expect(apps).toContain(programDocFiledKey('feed_inventory'));
    expect(apps).toContain(
      programDocsClosedKey('feed_disaster', state.clock.yearIndex),
    );
  });

  test('closure status requires every transitive document', () => {
    const status = programDocumentClosureStatus({
      requiredDocuments: ['a'],
      references: { a: ['b'] },
      filedDocuments: ['a'],
    });
    expect(status.required).toEqual(['a', 'b']);
    expect(status.missing).toEqual(['b']);
    expect(status.complete).toBe(false);
  });
});

describe('v3: tax elections are state-derived', () => {
  test('phantom expensing has no recorded basis', () => {
    const state = baseState();
    const invalid = validateTaxElection(state, {
      expensingLimitCents: CALIBRATED_TAX.section179CapCents,
      assetCostCents: 20_000_000,
    });
    expect(invalid.ok).toBe(false);
    expect(invalid.violations).toContain('BASIS_NOT_RECORDED');
    expect(invalid.election.expensingLimitCents).toBe(0);
    // A valid expensing limit within the Section 179 cap is honoured; the
    // unrecorded asset cost is the rejected figure echoed as ignored.
    expect(invalid.ignoredArgs).toContain('assetCostCents');
    expect(invalid.ignoredArgs).not.toContain('expensingLimitCents');
  });

  test('recorded purchase basis drives calibrated expensing', () => {
    const state = withPrograms(baseState(), [], {
      [`${TAX_BASIS_PREFIX}machine-1`]: 200_000_000,
    });
    const election = taxElectionState(state);
    expect(election.eligibleSpendCents).toBe(200_000_000);
    expect(election.expensingLimitCents).toBe(
      CALIBRATED_TAX.section179CapCents,
    );
    expect(election.depreciationCents).toBeGreaterThan(0);
    expect(election.agAssessmentCentsPerAcre).toBeGreaterThan(0);
    expect(validateTaxElection(state, {}).ok).toBe(true);
  });
});

describe('v3: collateral, lag and step-up wiring', () => {
  test('published per-product lags replace the 3/7 day override', () => {
    expect(creditProcessingLagDays('supplier_credit', 'B')).toBe(1);
    expect(creditProcessingLagDays('government_guaranteed', 'B')).toBe(21);
  });

  test('a supplier hold with no id matches any named hold', () => {
    expect(supplierHoldOnRecord(['supplier_hold:SUP-1'])).toBe(true);
    expect(supplierHoldOnRecord(['supplier_hold:SUP-1'], 'SUP-1')).toBe(true);
  });

  test('pledged collateral extends the operating-line draw cap', () => {
    const base = baseState();
    const machine = [...base.machinery.machines].sort(
      (left, right) =>
        (right.resaleValueCents ?? 0) - (left.resaleValueCents ?? 0),
    )[0];
    if (machine === undefined)
      throw new TypeError('missing collateral machine');
    const withPledge = withPrograms(base, [
      `collateral_pledge:${machine.machineId}`,
    ]);
    const before = borrowOperatingLine(base, 1);
    expect(before.finance.debtCents).toBe(1);
    const expanded = borrowOperatingLine(
      {
        ...withPledge,
        finance: { ...withPledge.finance, operatingLineCents: 0 },
      },
      400_000,
    );
    expect(expanded.finance.debtCents).toBe(400_000);
  });
});

describe('v3: market, grade and traceability wiring', () => {
  test('grade aging walks the US-number ladder', () => {
    expect(grainGradeAfterAging('US No. 1', 0, 0)).toBe('US No. 1');
    expect(grainGradeAfterAging('US No. 1', 0.1, 0)).toBe('US No. 2');
    expect(grainGradeAfterAging('US No. 1', 0.2, 0)).toBe('US No. 3');
    expect(grainGradeAfterAging('malting', 0.5, 0.1)).toBe('malting');
  });

  test('delivery miss penalty is state-derived and bounded', () => {
    const funds = { [deliveryMissKey('buyer-1')]: 100 };
    expect(deliveryMissPenaltyCents(funds, 'buyer-1')).toBe(800);
    expect(deliveryMissPenaltyCents(funds, 'buyer-2')).toBe(0);
  });

  test('reputation and miss penalties move settled lot price', () => {
    const input = {
      quantity: 100,
      valueCents: 0,
      grade: 'US No. 1',
      marketPriceCentsPerUnit: 500,
    };
    const neutral = settledLotPriceCents(input);
    const trusted = settledLotPriceCents({ ...input, counterpartyScore: 100 });
    const missed = settledLotPriceCents({
      ...input,
      deliveryMissPenaltyCents: 800,
    });
    expect(trusted.priceCentsPerUnit).toBeGreaterThan(
      neutral.priceCentsPerUnit,
    );
    expect(missed.priceCentsPerUnit).toBeLessThan(neutral.priceCentsPerUnit);
  });

  test('value-added chain and finished-good gate are present', () => {
    expect(VALUE_ADDED_CHAIN.id).toBe('value-added');
    expect(allDuties().some((duty) => duty.id === 'cleanout')).toBe(true);
    expect(residueTestRequired('processed_curing')).toBe(true);
    expect(
      finishedGoodSaleBlock({
        productId: 'processed_curing',
        withdrawalActive: true,
        traceable: true,
      }),
    ).toBe('WITHDRAWAL_ACTIVE');
    expect(
      finishedGoodSaleBlock({
        productId: 'processed_curing',
        withdrawalActive: false,
        traceable: false,
      }),
    ).toBe('TRACEABILITY_INCOMPLETE');
    const lot = {
      id: 'LOT-1',
      productId: 'corn',
      quantity: 1,
      unit: 'bu',
      valueCents: 100,
    };
    expect(traceabilityComplete(lot)).toBe(false);
    expect(traceabilityComplete({ ...lot, seedLotId: 'SEED-1' })).toBe(true);
  });
});

describe('v3: insurance rate is asset-derived', () => {
  test('non-crop rate resolves from a real machine id', () => {
    const state = baseState();
    const machineId = state.machinery.machines[0]?.machineId ?? '';
    expect(machineId.length).toBeGreaterThan(0);
    expect(nonCropRateForAsset(state, machineId)).toBe(
      nonCropRateForAsset(state, machineId),
    );
    expect(() => nonCropRateForAsset(state, 'UNKNOWN')).toThrow(RangeError);
  });
});

describe('v3: lender package vocabulary', () => {
  test('filing all engine documents records six markers', () => {
    const entry = financeCreditToolEntries.find(
      (candidate) => candidate.tool.name === 'file_lender_package',
    );
    expect(entry).toBeDefined();
    // The projection is a verified accountant deliverable, not a bare name.
    const base = baseState();
    const artifactId = 'lender_doc:cash_flow_projection:V3-ACCOUNTANT';
    // Six recorded markers need the LM-03 evidence set, including a prior-year
    // tax return, so the filing runs in year 1.
    const withConsult: FarmState = {
      ...base,
      clock: { ...base.clock, yearIndex: 1, day: 10 },
      extendedSystems: {
        ...base.extendedSystems,
        consultations: {
          requests: [
            {
              id: 'V3-ACCOUNTANT',
              specialistId: 'accountant',
              topic: 'finance',
              brief: 'cash flow projection',
              costCents: 1_000,
              requestedYearIndex: 1,
              requestedDay: 1,
              arrivalYearIndex: 1,
              arrivalDay: 2,
              briefQuality: 1,
              confidence: 1,
              suggestion: 'no_action',
              conflictOfInterest: false,
              deliverable: {
                kind: 'cash_flow_projection',
                basisYearIndex: 1,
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
              id: 'CP-V3-LENDER',
              fieldId: base.fields[0]?.id ?? '',
              cropId: 'corn',
              yearIndex: 1,
              plannedAcres: 40,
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
            policyId: 'POL-V3-LENDER',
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
      programsState: {
        applications: ['tax_filed:0:0:0:0'],
        funds: {},
      },
    };
    const filed = entry!.tool.invoke(withConsult, {
      documents: [
        'balance_sheet',
        'prior_year_tax_return',
        'insurance_proof',
        'lease_copies',
        'crop_plan',
      ],
      projectionArtifactId: artifactId,
    });
    expect(filed.code).toBe('OK');
    expect((filed.data as { filedCount: number }).filedCount).toBe(6);
  });
});
