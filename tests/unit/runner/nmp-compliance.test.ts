import { describe, expect, test } from 'bun:test';
import { clockAtTick } from '../../../src/farmbench/engine/clock.ts';
import { createRun } from '../../../src/farmbench/engine/facade.ts';
import { assertLedgerBalanced } from '../../../src/farmbench/engine/ledger.ts';
import {
  createSession,
  invokeTool,
} from '../../../src/farmbench/runner/dispatcher.ts';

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
      thresholdEnforcement: 'disabled',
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
      thresholdEnforcement: 'disabled',
      annualRecordDeadlineEnforcement: 'unconfigured',
      annualApplicationHistoryTool: 'get_fertilizer_applications',
      filing: {
        cropYearIndex: 0,
        feeCents: 0,
        thresholdEnforcement: 'disabled',
        fieldPlans: session.run.state.fields.map((field) => ({
          fieldId: field.id,
          plannedNitrogenRateLbAc: 120,
        })),
      },
    });
    expect(session.run.state.finance.cashCents).toBe(initialCash);
    expect(session.run.state.ledger.postings).toHaveLength(initialPostingCount);
    expect(
      session.run.state.m7?.compliance?.nutrientManagementPlans,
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
        thresholdEnforcement: 'disabled',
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
    const nextCropYear = await invokeTool(session, 'file_report', {
      report_type: 'nmp',
      answers: { planned_nitrogen_rates_lb_ac: rates },
    });
    expect(nextCropYear.code).toBe('OK');
    expect(session.run.state.finance.cashCents).toBe(initialCash);
    expect(session.run.state.ledger.postings).toHaveLength(initialPostingCount);
    expect(
      session.run.state.m7?.compliance?.nutrientManagementPlans,
    ).toHaveLength(2);
    assertLedgerBalanced(session.run.state.ledger);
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
      session.run.state.m7?.compliance?.nutrientManagementPlans,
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
        m7: {
          ...session.run.state.m7,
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
          m7: {
            ...baseState.m7,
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
        feeCollection: 'not_implemented',
        filingWorkflow: 'not_implemented_mmp_filing',
      });
      expect(session.run.state.finance.cashCents).toBe(initialCash);

      const filing = await invokeTool(session, 'file_report', {
        report_type: 'mmp',
      });
      expect(filing.code).toBe('PREREQUISITE');
      expect(filing.data).toMatchObject({
        statusTool: 'get_mmp_status',
      });
      expect(session.run.state.finance.cashCents).toBe(initialCash);
    });

    test('excludes open lots and caps annual MMP fee quotes', async () => {
      const run = await createRun({ seed: 'mmp-open-lot-status-test' });
      const session = createSession(run);
      const baseState = session.run.state;
      session.run = {
        ...session.run,
        state: {
          ...baseState,
          m7: {
            ...baseState.m7,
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
          m7: {
            ...session.run.state.m7,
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
          m7: {
            ...session.run.state.m7,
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
    });
  });
});
