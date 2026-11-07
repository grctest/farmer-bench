/** Defines agent tools for compliance filings, records, and regulatory checks. */
import {
  applicationRecordMatchesHistory,
  filingPenaltyCents,
  latestAnnualNitrogenApplicationFiling,
  nitrogenApplicationsForYear,
  SYNTHETIC_NMP_FILING_FEE_CENTS,
} from '../../engine/compliance.ts';
import { forceMajeureGranted } from '../../engine/m7-remaining.ts';
import { manureManagementStatus } from '../../engine/manure-management.ts';
import type {
  AnnualNitrogenApplicationRecordFiling,
  FarmState,
  NutrientManagementPlanFiling,
} from '../../engine/state/types.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArgAny,
  type ToolInvocationResult,
} from '../registry-types.ts';

function fileNutrientManagementPlan(
  state: FarmState,
  input: Record<string, unknown>,
): ToolInvocationResult {
  const answers = asRecord(input.answers);
  const rawRates =
    answers.plannedNitrogenRatesLbAc ?? answers.planned_nitrogen_rates_lb_ac;
  if (
    rawRates === null ||
    typeof rawRates !== 'object' ||
    Array.isArray(rawRates)
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        field: 'answers.planned_nitrogen_rates_lb_ac',
        reason: 'provide a planned nitrogen rate for every farm field',
      },
    };
  }

  const rates = asRecord(rawRates);
  const fieldIds = state.fields.map((field) => field.id).sort();
  const rateFieldIds = Object.keys(rates).sort();
  if (
    fieldIds.length === 0 ||
    rateFieldIds.length !== fieldIds.length ||
    fieldIds.some((fieldId) => !rateFieldIds.includes(fieldId))
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        field: 'answers.planned_nitrogen_rates_lb_ac',
        reason: 'rates must cover every farm field and no unknown fields',
      },
    };
  }

  const fieldPlans: NutrientManagementPlanFiling['fieldPlans'][number][] = [];
  for (const fieldId of fieldIds) {
    const plannedNitrogenRateLbAc = rates[fieldId];
    if (
      typeof plannedNitrogenRateLbAc !== 'number' ||
      !Number.isFinite(plannedNitrogenRateLbAc) ||
      plannedNitrogenRateLbAc < 0
    ) {
      return {
        state,
        code: 'VALIDATION_ERROR',
        data: {
          field: `answers.planned_nitrogen_rates_lb_ac.${fieldId}`,
          reason:
            'planned nitrogen rate must be a finite non-negative lb N/ac value',
        },
      };
    }
    fieldPlans.push({ fieldId, plannedNitrogenRateLbAc });
  }

  const existingCompliance = state.m7?.compliance;
  const existingFilings = existingCompliance?.nutrientManagementPlans ?? [];
  const cropYearIndex = state.clock.yearIndex;
  if (
    existingFilings.some((filing) => filing.cropYearIndex === cropYearIndex)
  ) {
    return {
      state,
      code: 'ALREADY_FILED',
      data: {
        cropYearIndex,
        reason: 'an NMP has already been filed for this farm crop year',
      },
    };
  }
  const filing: NutrientManagementPlanFiling = {
    id: `NMP-${cropYearIndex}`,
    cropYearIndex,
    filedAt: { ...state.clock },
    fieldPlans,
    feeCents: SYNTHETIC_NMP_FILING_FEE_CENTS,
    thresholdEnforcement: 'disabled',
    annualRecordDeadlineEnforcement: 'unconfigured',
  };
  return {
    state: {
      ...state,
      m7: {
        ...state.m7,
        compliance: {
          ...existingCompliance,
          filings: (existingCompliance?.filings ?? 0) + 1,
          nutrientManagementPlans: [...existingFilings, filing],
        },
      },
    },
    code: 'OK',
    data: {
      filing,
      fieldsCovered: fieldPlans.length,
      feeCents: SYNTHETIC_NMP_FILING_FEE_CENTS,
      feeAssessment: 'not_applicable_synthetic_nmp',
      thresholdEnforcement: 'disabled',
      annualRecordDeadlineEnforcement: 'unconfigured',
      manureMmpEvaluation: 'see_get_mmp_status',
      annualApplicationHistoryTool: 'get_fertilizer_applications',
    },
  };
}

function fileAnnualNitrogenApplicationRecords(
  state: FarmState,
  input: Record<string, unknown>,
): ToolInvocationResult {
  const requestedYear =
    input.year_index !== undefined ? input.year_index : input.yearIndex;
  if (
    requestedYear !== undefined &&
    (typeof requestedYear !== 'number' ||
      !Number.isSafeInteger(requestedYear) ||
      requestedYear < 0 ||
      requestedYear > state.clock.yearIndex)
  ) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        field: 'year_index',
        reason: 'year index must be a non-negative existing crop year',
      },
    };
  }

  const cropYearIndex =
    typeof requestedYear === 'number' ? requestedYear : state.clock.yearIndex;
  const applications = nitrogenApplicationsForYear(state, cropYearIndex);
  const existingCompliance = state.m7?.compliance;
  const existingFilings =
    existingCompliance?.annualNitrogenApplicationRecords ?? [];
  const latestFiling = latestAnnualNitrogenApplicationFiling(
    state,
    cropYearIndex,
  );
  if (
    latestFiling !== null &&
    applicationRecordMatchesHistory(latestFiling, applications)
  ) {
    return {
      state,
      code: 'ALREADY_FILED',
      data: {
        cropYearIndex,
        revision: latestFiling.revision,
        reason: 'the current nitrogen application history is already filed',
      },
    };
  }

  const revision =
    existingFilings.filter((filing) => filing.cropYearIndex === cropYearIndex)
      .length + 1;
  const filing: AnnualNitrogenApplicationRecordFiling = {
    id: `N-APPLICATIONS-${cropYearIndex}-${revision}`,
    cropYearIndex,
    revision,
    filedAt: { ...state.clock },
    applications,
    annualRecordDeadlineEnforcement: 'unconfigured',
  };
  return {
    state: {
      ...state,
      m7: {
        ...state.m7,
        compliance: {
          ...existingCompliance,
          filings: (existingCompliance?.filings ?? 0) + 1,
          annualNitrogenApplicationRecords: [...existingFilings, filing],
        },
      },
    },
    code: 'OK',
    data: {
      filing,
      applicationCount: applications.length,
      annualRecordDeadlineEnforcement: 'unconfigured',
      separateFeeAssessment: 'not_configured',
    },
  };
}

export const complianceToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 34,
    tool: {
      name: 'file_report',
      domain: 'compliance',
      action: 'file_report',
      phase: 'M/A/E',
      description:
        'File a report and return any penalty. For report_type nmp, optionally record planned nitrogen rates for every farm field; this synthetic plan is voluntary and has no fee or threshold enforcement. For application_records, submit a versioned snapshot of completed nitrogen-fertilizer applications by crop year. MMP filing remains unavailable until filing documents and fee collection are modeled; query get_manure_applications for manure history and get_mmp_status for capacity and fee estimates.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const reportType = stringArgAny(input, 'report_type', 'reportType')
          .trim()
          .toLowerCase();
        if (reportType === 'nmp' || reportType === 'nutrient_management_plan') {
          return fileNutrientManagementPlan(state, input);
        }
        if (
          reportType === 'application_records' ||
          reportType === 'nitrogen_application_records'
        ) {
          return fileAnnualNitrogenApplicationRecords(state, input);
        }
        if (reportType === 'mmp' || reportType === 'manure_management_plan') {
          return {
            state,
            code: 'PREREQUISITE',
            data: {
              reason:
                'MMP filing and fee collection are not yet modeled; inspect manure history with get_manure_applications',
              statusTool: 'get_mmp_status',
            },
          };
        }
        const penalty = filingPenaltyCents(
          numberArg(input, 'daysLate', 0),
          numberArg(input, 'dailyPenaltyCents', 0),
          numberArg(input, 'capCents', 0),
        );
        return { state, code: 'OK', data: { penaltyCents: penalty } };
      },
    },
  },
  {
    order: 40,
    tool: {
      name: 'get_nmp_status',
      domain: 'compliance',
      action: 'get_nmp_status',
      phase: '*',
      description:
        'Return voluntary synthetic NMP status, annual nitrogen-record submission/freshness, and a pointer to get_mmp_status for manure-plan applicability.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const requestedYear =
          input.year_index !== undefined ? input.year_index : input.yearIndex;
        if (
          requestedYear !== undefined &&
          (typeof requestedYear !== 'number' ||
            !Number.isSafeInteger(requestedYear) ||
            requestedYear < 0)
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              field: 'year_index',
              reason: 'year index must be a non-negative safe integer',
            },
          };
        }
        const cropYearIndex =
          typeof requestedYear === 'number'
            ? requestedYear
            : state.clock.yearIndex;
        const filings = state.m7?.compliance?.nutrientManagementPlans ?? [];
        const filing =
          filings.find(
            (candidate) => candidate.cropYearIndex === cropYearIndex,
          ) ?? null;
        const applications = nitrogenApplicationsForYear(state, cropYearIndex);
        const applicationRecordFiling = latestAnnualNitrogenApplicationFiling(
          state,
          cropYearIndex,
        );
        return {
          state,
          code: 'OK',
          data: {
            cropYearIndex,
            filingStatus: filing === null ? 'not_filed' : 'filed',
            filingRequirementEvaluation: 'synthetic_nmp_not_mandated',
            thresholdEnforcement: 'disabled',
            annualRecordDeadlineEnforcement: 'unconfigured',
            manureMmpEvaluation: 'see_get_mmp_status',
            annualApplicationHistory: {
              queryable: true,
              tool: 'get_fertilizer_applications',
              yearIndex: cropYearIndex,
            },
            annualApplicationRecordStatus:
              applicationRecordFiling === null ? 'not_submitted' : 'submitted',
            annualApplicationRecordRevision:
              applicationRecordFiling?.revision ?? null,
            annualApplicationRecordNeedsUpdate:
              applicationRecordFiling === null
                ? null
                : !applicationRecordMatchesHistory(
                    applicationRecordFiling,
                    applications,
                  ),
            annualNitrogenApplications: applications,
            applicationRecordFiling,
            filing,
          },
        };
      },
    },
  },
  {
    order: 41,
    tool: {
      name: 'get_mmp_status',
      domain: 'compliance',
      action: 'get_mmp_status',
      phase: '*',
      description:
        'Evaluate provisional Iowa manure MMP applicability from scenario-installed CFO design capacity and quote initial/annual fees. This read-only status does not file plans or charge fees; inspect application history with get_manure_applications.',
      invoke: (state, _args, context) => {
        const animalCatalog = context?.catalog?.animals;
        if (animalCatalog === undefined) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { reason: 'animal facility catalog is unavailable' },
          };
        }
        return {
          state,
          code: 'OK',
          data: manureManagementStatus(state, animalCatalog),
        };
      },
    },
  },
  {
    order: 39,
    tool: {
      name: 'get_force_majeure',
      domain: 'compliance',
      action: 'get_force_majeure',
      phase: '*',
      description: 'Evaluate force majeure.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const granted = forceMajeureGranted(
          numberArg(input, 'trafficabilityZeroTicks', 0),
          numberArg(input, 'windowTicks', 0),
          input.filed === true,
        );
        return { state, code: 'OK', data: { granted } };
      },
    },
  },
];
