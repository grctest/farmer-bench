/** Nutrient management plan compliance. */
import { describe, expect, test } from 'bun:test';
import { expectTypeOf } from 'expect-type';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import {
  assertLedgerBalanced,
  postLedgerEntry,
} from '../../../src/farmbench/engine/ledger.ts';
import { manureManagementAnnualFeeCents } from '../../../src/farmbench/engine/manure-management.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';
import { withManureSpreader } from '../../helpers/manure-spreader.ts';

// @lat: [[unit-runner#Runner unit tests#nutrient management plan compliance]]
describe('nutrient management plan compliance', () => {
  test('files a voluntary whole-farm plan once per crop year without a fee', async () => {
    const run = await createRun({ seed: 'nmp-filing-test' });
    const session = createSession(run);
    const initialCash = session.run.state.finance.cashCents;
    const initialPostingCount = session.run.state.ledger.postings.length;
    const rates: Record<string, number> = Object.fromEntries(
      session.run.state.fields.map((field) => [field.id, 120]),
    );

    const notFiled = await invokeTool(session, 'get_nmp_status', {});
    expect(notFiled.data).toMatchObject({
      cropYearIndex: 0,
      filingStatus: 'not_filed',
      filingRequirementEvaluation: 'synthetic_nmp_not_mandated',
      thresholdEnforcement: 'enforced',
      annualRecordDeadlineEnforcement: 'unconfigured',
      manureMmpEvaluation: 'see_get_mmp_status',
      annualApplicationRecordStatus: 'not_submitted',
      annualApplicationRecordNeedsUpdate: null,
      annualApplicationHistory: {
        queryable: true,
        tool: 'get_fertilizer_applications',
        yearIndex: 0,
      },
    });

    const submitted = await invokeTool(session, 'file_report', {
      report_type: 'nmp',
      answers: { planned_nitrogen_rates_lb_ac: rates },
    });
    expect(submitted.code).toBe('OK');
    expect(submitted.data).toMatchObject({
      fieldsCovered: session.run.state.fields.length,
      feeCents: 0,
      feeAssessment: 'not_applicable_synthetic_nmp',
      thresholdEnforcement: 'enforced',
      annualRecordDeadlineEnforcement: 'unconfigured',
      annualApplicationHistoryTool: 'get_fertilizer_applications',
      filing: {
        cropYearIndex: 0,
        feeCents: 0,
        thresholdEnforcement: 'enforced',
        fieldPlans: session.run.state.fields.map((field) => ({
          fieldId: field.id,
          plannedNitrogenRateLbAc: 120,
        })),
      },
    });
    expect(session.run.state.finance.cashCents).toBe(initialCash);
    expect(session.run.state.ledger.postings).toHaveLength(initialPostingCount);
    expect(
      session.run.state.extendedSystems?.compliance?.nutrientManagementPlans,
    ).toHaveLength(1);
    assertLedgerBalanced(session.run.state.ledger);

    const postingCount = session.run.state.ledger.postings.length;
    const duplicate = await invokeTool(session, 'file_report', {
      report_type: 'nutrient_management_plan',
      answers: { planned_nitrogen_rates_lb_ac: rates },
    });
    expect(duplicate.code).toBe('ALREADY_FILED');
    expect(session.run.state.finance.cashCents).toBe(initialCash);
    expect(session.run.state.ledger.postings).toHaveLength(postingCount);

    const filedStatus = await invokeTool(session, 'get_nmp_status', {});
    expect(filedStatus.data).toMatchObject({
      cropYearIndex: 0,
      filingStatus: 'filed',
      filing: {
        feeCents: 0,
        thresholdEnforcement: 'enforced',
        annualRecordDeadlineEnforcement: 'unconfigured',
      },
    });

    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        clock: clockAtTick(1_460),
      },
    };
    // Tolling the clock to the year boundary may run Night systems (e.g. coop
    // bedding); the filing itself must add no postings.
    const nonBeddingPostings = () =>
      session.run.state.ledger.postings.filter(
        (posting) => !posting.memo.startsWith('Coop bedding'),
      ).length;
    const beforeSecondFiling = nonBeddingPostings();
    const nextCropYear = await invokeTool(session, 'file_report', {
      report_type: 'nmp',
      answers: { planned_nitrogen_rates_lb_ac: rates },
    });
    expect(nextCropYear.code).toBe('OK');
    expect(session.run.state.finance.cashCents).toBe(initialCash);
    expect(nonBeddingPostings()).toBe(beforeSecondFiling);
    expect(
      session.run.state.extendedSystems?.compliance?.nutrientManagementPlans,
    ).toHaveLength(2);
    assertLedgerBalanced(session.run.state.ledger);
  });

  test('rejects a planned nitrogen rate above the state-derived crop ceiling', async () => {
    const run = await createRun({ seed: 'nmp-threshold-test' });
    const baseField = run.state.fields[0];
    if (baseField === undefined) throw new Error('missing starting field');
    const session = createSession({
      ...run,
      state: {
        ...run.state,
        fields: [
          {
            ...baseField,
            fieldHistory: [{ cropId: 'corn', yearIndex: 0 }],
          },
        ],
      },
    });
    const highRates: Record<string, number> = Object.fromEntries(
      session.run.state.fields.map((field) => [field.id, 400]),
    );

    const rejected = await invokeTool(session, 'file_report', {
      report_type: 'nmp',
      answers: { planned_nitrogen_rates_lb_ac: highRates },
    });
    expect(rejected.code).toBe('VALIDATION_ERROR');
    expect(rejected.data).toMatchObject({
      fieldId: 'F-001',
      plannedNitrogenRateLbAc: 400,
      limitLbN: 185,
      thresholdEnforcement: 'enforced',
      enablingTool: 'get_nitrogen_guidance',
    });
    expect(
      session.run.state.extendedSystems?.compliance?.nutrientManagementPlans,
    ).toBeUndefined();

    const withinRates: Record<string, number> = Object.fromEntries(
      session.run.state.fields.map((field) => [field.id, 120]),
    );
    const accepted = await invokeTool(session, 'file_report', {
      report_type: 'nmp',
      answers: { planned_nitrogen_rates_lb_ac: withinRates },
    });
    expect(accepted.code).toBe('OK');
    expect(accepted.data).toMatchObject({
      thresholdEnforcement: 'enforced',
      thresholdChecks: [{ fieldId: 'F-001', cropId: 'corn', limitLbN: 185 }],
    });
  });

  test('rejects missing field rates without charging or recording a filing', async () => {
    const run = await createRun({ seed: 'nmp-validation-test' });
    const session = createSession(run);
    const initialCash = session.run.state.finance.cashCents;
    const incompleteRates: Record<string, number> = Object.fromEntries(
      session.run.state.fields.slice(1).map((field) => [field.id, 100]),
    );

    const result = await invokeTool(session, 'file_report', {
      report_type: 'nmp',
      answers: { planned_nitrogen_rates_lb_ac: incompleteRates },
    });
    expect(result.code).toBe('VALIDATION_ERROR');
    expect(session.run.state.finance.cashCents).toBe(initialCash);
    expect(
      session.run.state.extendedSystems?.compliance?.nutrientManagementPlans,
    ).toBeUndefined();
  });

  test('retains compatibility with existing paid NMP filings', async () => {
    const run = await createRun({ seed: 'legacy-nmp-filing-test' });
    const session = createSession(run);
    const fieldPlans = session.run.state.fields.map((field) => ({
      fieldId: field.id,
      plannedNitrogenRateLbAc: 120,
    }));
    session.run = {
      ...session.run,
      state: {
        ...session.run.state,
        extendedSystems: {
          ...session.run.state.extendedSystems,
          compliance: {
            filings: 1,
            nutrientManagementPlans: [
              {
                id: 'NMP-0',
                cropYearIndex: 0,
                filedAt: clockAtTick(0),
                fieldPlans,
                feeCents: 8_000,
                thresholdEnforcement: 'unconfigured',
                annualRecordDeadlineEnforcement: 'unconfigured',
              },
            ],
          },
        },
      },
    };

    const status = await invokeTool(session, 'get_nmp_status', {});

    expect(status.code).toBe('OK');
    expect(status.data).toMatchObject({
      filingStatus: 'filed',
      filing: { feeCents: 8_000 },
    });
  });

  describe('manure management plan applicability', () => {
    test('uses CFO design capacity and quotes MMP fees without charging them', async () => {
      const run = await createRun({ seed: 'mmp-capacity-status-test' });
      const session = createSession(run);
      const initialCash = session.run.state.finance.cashCents;
      const startingStatus = await invokeTool(session, 'get_mmp_status', {});
      expect(startingStatus.data).toMatchObject({
        animalUnitCapacity: 400,
        thresholdAu: 500,
        mmpRequired: false,
        classification: 'safo_exempt',
        initialFilingFeeQuoteCents: 0,
        annualFeeQuoteCents: 0,
      });

      const baseState = session.run.state;
      session.run = {
        ...session.run,
        state: {
          ...baseState,
          extendedSystems: {
            ...baseState.extendedSystems,
            compliance: {
              filings: 0,
              manureFacilities: [
                {
                  instanceId: 'MF-001',
                  facilityId: 'facility_swine_finisher_small',
                },
                {
                  instanceId: 'MF-002',
                  facilityId: 'facility_swine_finisher_small',
                },
              ],
              manureManagementPlan: {
                initialFeePaid: false,
                anniversaryMonth: 1,
              },
            },
          },
        },
      };

      const regulatedStatus = await invokeTool(session, 'get_mmp_status', {});
      expect(regulatedStatus.data).toMatchObject({
        animalUnitCapacity: 800,
        mmpRequired: true,
        classification: 'mmp_required',
        initialFilingStatus: 'required_not_filed',
        initialFilingFeeQuoteCents: 25_000,
        annualFeeQuoteCents: 12_000,
        anniversaryMonth: 1,
        annualFeeDueCents: 0,
        annualFeeDueYearIndices: [],
        annualUpdateStatus: 'initial_filing_required',
        feeCollection: 'implemented_provisional_simulation_only',
        filingWorkflow: 'simulation_recorded_unverified',
        externalSubmission: 'not_performed',
      });
      expect(session.run.state.finance.cashCents).toBe(initialCash);

      const herd = session.run.state.livestock.find(
        (candidate) => candidate.speciesId === 'layer',
      );
      if (herd === undefined) throw new Error('missing starting layer herd');
      session.run = {
        ...session.run,
        state: withManureSpreader({
          ...session.run.state,
          clock: clockAtTick(32 * 4),
          livestock: session.run.state.livestock.map((candidate) =>
            candidate.id === herd.id
              ? { ...candidate, manureKg: 1_000 }
              : candidate,
          ),
        }),
      };
      const manure = await invokeTool(session, 'apply_manure', {
        herd_id: herd.id,
        field_id: 'F-001',
        manure_kg: 100,
        acres: 1,
        application_method: 'surface_broadcast',
      });
      expect(manure.code).toBe('OK');
      const manureRecordId =
        session.run.state.extendedSystems?.compliance
          ?.manureApplicationRecords?.[0]?.id;
      if (manureRecordId === undefined) {
        throw new Error('missing retained manure application record');
      }

      const initialPostingCount = session.run.state.ledger.postings.length;
      const initialFiling = await invokeTool(session, 'file_report', {
        report_type: 'mmp',
      });
      expect(initialFiling.code).toBe('OK');
      expect(initialFiling.data).toMatchObject({
        feeCents: 25_000,
        externalSubmission: 'not_performed',
        filing: {
          kind: 'initial',
          animalUnitCapacity: 800,
          coveredCropYearIndices: [0],
          facilityInstanceIds: ['MF-001', 'MF-002'],
          manureApplicationRecordIds: [manureRecordId],
          feeCents: 25_000,
          recordsRetainedThroughYearIndex: 5,
          submissionStatus: 'simulation_recorded_unverified',
        },
      });
      expect(session.run.state.finance.cashCents).toBe(initialCash - 25_000);
      expect(session.run.state.ledger.postings).toHaveLength(
        initialPostingCount + 1,
      );
      expect(
        session.run.state.extendedSystems?.compliance?.manureManagementPlan,
      ).toMatchObject({
        initialFeePaid: true,
        anniversaryDayOfCropYear: 33,
        anniversaryMonth: 4,
      });
      assertLedgerBalanced(session.run.state.ledger);

      const annualSession = createSession({
        ...session.run,
        state: {
          ...session.run.state,
          clock: clockAtTick(1_588),
        },
      });
      const annualStatus = await invokeTool(
        annualSession,
        'get_mmp_status',
        {},
      );
      expect(annualStatus.data).toMatchObject({
        annualFeeDueCents: 12_000,
        annualFeeDueYearIndices: [1],
        annualUpdateStatus: 'due',
      });
      const annualFiling = await invokeTool(annualSession, 'file_report', {
        report_type: 'mmp',
      });
      expect(annualFiling.code).toBe('OK');
      expect(annualFiling.data).toMatchObject({
        feeCents: 12_000,
        filing: {
          kind: 'annual_update',
          coveredCropYearIndices: [1],
          manureApplicationRecordIds: [],
          feeCents: 12_000,
          recordsRetainedThroughYearIndex: 6,
        },
      });
      expect(annualSession.run.state.finance.cashCents).toBe(
        initialCash - 37_000,
      );
      expect(
        annualSession.run.state.extendedSystems?.compliance
          ?.manureManagementPlan,
      ).toMatchObject({ lastAnnualFeePaidYearIndex: 1 });
      assertLedgerBalanced(annualSession.run.state.ledger);

      const beforeDuplicate = annualSession.run.state;
      const duplicateAnnual = await invokeTool(annualSession, 'file_report', {
        report_type: 'mmp_annual_update',
      });
      expect(duplicateAnnual.code).toBe('PREREQUISITE');
      expect(annualSession.run.state).toBe(beforeDuplicate);
    });

    test('excludes open lots and caps annual MMP fee quotes', async () => {
      const run = await createRun({ seed: 'mmp-open-lot-status-test' });
      const session = createSession(run);
      const baseState = session.run.state;
      session.run = {
        ...session.run,
        state: {
          ...baseState,
          extendedSystems: {
            ...baseState.extendedSystems,
            compliance: {
              filings: 0,
              manureFacilities: [
                { instanceId: 'MF-OPEN', facilityId: 'facility_beef_open_lot' },
              ],
            },
          },
        },
      };

      const openLotStatus = await invokeTool(session, 'get_mmp_status', {});
      expect(openLotStatus.data).toMatchObject({
        animalUnitCapacity: 0,
        mmpRequired: false,
        facilities: [{ potentialAu: 1_000, contributingAu: 0 }],
      });

      session.run = {
        ...session.run,
        state: {
          ...session.run.state,
          extendedSystems: {
            ...session.run.state.extendedSystems,
            compliance: {
              filings: 0,
              manureFacilities: [
                {
                  instanceId: 'MF-BROILER',
                  facilityId: 'facility_broiler_confinement_barn',
                },
              ],
            },
          },
        },
      };
      const broilerStatus = await invokeTool(session, 'get_mmp_status', {});
      expect(broilerStatus.data).toMatchObject({
        animalUnitCapacity: 1_200,
        mmpRequired: true,
        annualFeeQuoteCents: 18_000,
        constructionPermitReviewRequired: true,
        masterMatrixReviewRequired: true,
      });

      session.run = {
        ...session.run,
        state: {
          ...session.run.state,
          extendedSystems: {
            ...session.run.state.extendedSystems,
            compliance: {
              filings: 0,
              manureFacilities: Array.from({ length: 4 }, (_, index) => ({
                instanceId: `MF-COMMERCIAL-${index}`,
                facilityId: 'facility_swine_finisher_commercial',
              })),
            },
          },
        },
      };
      const cappedStatus = await invokeTool(session, 'get_mmp_status', {});
      expect(cappedStatus.data).toMatchObject({
        animalUnitCapacity: 3_840,
        mmpRequired: true,
        annualFeeQuoteCents: 50_000,
      });
      expect(manureManagementAnnualFeeCents(1)).toBe(1_500);
    });

    test('rejects annual updates without a known anniversary date', async () => {
      const run = await createRun({ seed: 'mmp-legacy-anniversary-test' });
      const session = createSession(run);
      const baseState = session.run.state;
      session.run = {
        ...session.run,
        state: {
          ...baseState,
          extendedSystems: {
            ...baseState.extendedSystems,
            compliance: {
              filings: 1,
              manureFacilities: [
                {
                  instanceId: 'MF-001',
                  facilityId: 'facility_swine_finisher_small',
                },
                {
                  instanceId: 'MF-002',
                  facilityId: 'facility_swine_finisher_small',
                },
              ],
              manureManagementPlan: {
                initialFiledAt: clockAtTick(0),
                initialFeePaid: true,
                anniversaryMonth: 3,
              },
            },
          },
        },
      };
      const initialCash = session.run.state.finance.cashCents;
      const initialPostings = session.run.state.ledger.postings.length;
      const status = await invokeTool(session, 'get_mmp_status', {});
      expect(status.data).toMatchObject({
        annualUpdateStatus: 'date_unavailable',
        annualFeeDueYearIndices: [],
      });

      const update = await invokeTool(session, 'file_report', {
        report_type: 'mmp_annual_update',
      });

      expect(update.code).toBe('PREREQUISITE');
      expect(update.data).toMatchObject({
        reason: 'annual MMP fee due date is unavailable for this legacy filing',
      });
      expect(session.run.state.finance.cashCents).toBe(initialCash);
      expect(session.run.state.ledger.postings).toHaveLength(initialPostings);
    });

    test('charges the construction permit fee on initial filings at or above 1,000 AU', async () => {
      const run = await createRun({ seed: 'mmp-construction-fee-test' });
      const cashCents = run.state.finance.cashCents;
      const session = createSession({
        ...run,
        state: {
          ...run.state,
          extendedSystems: {
            ...run.state.extendedSystems,
            compliance: {
              filings: 0,
              manureFacilities: [
                {
                  instanceId: 'MF-001',
                  facilityId: 'facility_broiler_confinement_barn',
                },
              ],
            },
          },
        },
      });
      const status = await invokeTool(session, 'get_mmp_status', {});
      expect(status.code).toBe('OK');
      expect(status.data).toMatchObject({
        animalUnitCapacity: 1_200,
        constructionPermitFeeQuoteCents: 25_000,
      });
      const filing = await invokeTool(session, 'file_report', {
        report_type: 'mmp',
      });
      expect(filing.code).toBe('OK');
      expect(filing.data).toMatchObject({ feeCents: 50_000 });
      expect(session.run.state.finance.cashCents).toBe(cashCents - 50_000);
    });

    test('does not record or charge an initial filing without sufficient cash', async () => {
      const run = await createRun({ seed: 'mmp-insufficient-cash-test' });
      const cashCents = run.state.finance.cashCents;
      const ledger = postLedgerEntry(
        run.state.ledger,
        run.state.clock,
        'Test cash use',
        [
          {
            accountId: 'professional_fees',
            direction: 'debit',
            amountCents: cashCents,
          },
          { accountId: 'cash', direction: 'credit', amountCents: cashCents },
        ],
      );
      const session = createSession({
        ...run,
        state: {
          ...run.state,
          finance: { ...run.state.finance, cashCents: 0 },
          ledger,
          extendedSystems: {
            ...run.state.extendedSystems,
            compliance: {
              filings: 0,
              manureFacilities: [
                {
                  instanceId: 'MF-001',
                  facilityId: 'facility_swine_finisher_small',
                },
                {
                  instanceId: 'MF-002',
                  facilityId: 'facility_swine_finisher_small',
                },
              ],
            },
          },
        },
      });
      const initialState = session.run.state;

      const filing = await invokeTool(session, 'file_report', {
        report_type: 'mmp',
      });

      expect(filing.code).toBe('INSUFFICIENT_CASH');
      expect(filing.data).toMatchObject({
        requiredCents: 25_000,
        cashCents: 0,
        filingKind: 'initial',
      });
      expect(session.run.state).toBe(initialState);
      expect(
        session.run.state.extendedSystems?.compliance?.manureManagementPlan,
      ).toBeUndefined();
      assertLedgerBalanced(session.run.state.ledger);
    });
  });
});

// Compile-time type contracts (checked by `tsc --noEmit`; erased at runtime).
expectTypeOf(assertLedgerBalanced).not.toBeAny();
expectTypeOf(clockAtTick).not.toBeAny();
expectTypeOf(createRun).not.toBeAny();
expectTypeOf(createSession).not.toBeAny();
expectTypeOf(invokeTool).not.toBeAny();
expectTypeOf(manureManagementAnnualFeeCents).not.toBeAny();
expectTypeOf(postLedgerEntry).not.toBeAny();
