/** Defines agent tools for compliance filings, records, and regulatory checks. */

import { PHASES_PER_DAY } from '../../core/calendar.ts';
import { errorMessage } from '../../core/errors.ts';
import {
  type CertificationDefinition,
  certificationDaysUntilReinstatement,
  certificationRecordsComplete,
  certificationReinstatementFeeCents,
  certificationStatus,
  certificationsWithTransitional,
  reinstateCertification,
} from '../../engine/certifications.ts';
import {
  applicationRecordMatchesHistory,
  type ComplianceRequirement,
  complianceAppliedDay,
  complianceFiledDay,
  complianceFiledKey,
  complianceRequirements,
  firstLivestockMovementDay,
  latestAnnualNitrogenApplicationFiling,
  nitrogenApplicationsForYear,
  recordConstructionReview,
  SYNTHETIC_NMP_FILING_FEE_CENTS,
  sprayStopComplianceSummary,
} from '../../engine/compliance.ts';
import {
  COMPLIANCE_FILING_REQUIREMENTS,
  evaluateComplianceFiling,
  scheduledComplianceDueDay,
} from '../../engine/compliance-system.ts';
import {
  buyPPE,
  fileLabourFiling,
  isLabourFilingId,
  LABOUR_FILING_REQUIREMENTS,
  labourFilingAnnualLiabilityCents,
  labourFollowUpPenaltyCents,
  ppeHazardFactor,
  ppeStatus,
} from '../../engine/labour-compliance.ts';
import { accountBalanceCents, postLedgerEntry } from '../../engine/ledger.ts';
import {
  calendarMonthForCropYearDay,
  MMP_INITIAL_FILING_FEE_CENTS,
  MMP_RECORD_RETENTION_YEARS,
  manureManagementStatus,
  mmpCadenceWindow,
  SYNTHETIC_NMP_THRESHOLD_ENFORCEMENT,
  syntheticNmpNitrogenThreshold,
} from '../../engine/manure-management.ts';
import {
  FORCE_MAJEURE_WINDOW_TICKS,
  fileForceMajeureRecord,
  forceMajeureClaimStatus,
  forceMajeureRecordExpired,
} from '../../engine/marketing-contracts.ts';
import { forceMajeureGranted } from '../../engine/operational-rule-helpers.ts';
import type {
  AnnualNitrogenApplicationRecordFiling,
  FarmState,
  ManureManagementPlanFiling,
  NutrientManagementPlanFiling,
} from '../../engine/state/types.ts';
import {
  noticeToComplyComplyKey,
  wasteDutySummary,
} from '../../engine/waste-system.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArgAny,
  type ToolInvocationContext,
  type ToolInvocationResult,
} from '../registry-types.ts';

/** File manure management plan. */
function fileManureManagementPlan(
  state: FarmState,
  kind: 'auto' | ManureManagementPlanFiling['kind'],
  context?: ToolInvocationContext,
): ToolInvocationResult {
  const animalCatalog = context?.catalog?.animals;
  if (animalCatalog === undefined) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: { reason: 'animal facility catalog is unavailable' },
    };
  }
  const status = manureManagementStatus(state, animalCatalog);
  if (!status.mmpRequired) {
    return {
      state,
      code: 'PREREQUISITE',
      data: {
        reason:
          'MMP filing is not applicable below the provisional AU threshold',
        statusTool: 'get_mmp_status',
      },
    };
  }

  const compliance = state.extendedSystems?.compliance;
  const currentPlan = compliance?.manureManagementPlan;
  const isInitial = currentPlan?.initialFiledAt === undefined;
  if (isInitial && kind === 'annual_update') {
    return {
      state,
      code: 'PREREQUISITE',
      data: {
        reason: 'an initial MMP filing is required before an annual update',
        statusTool: 'get_mmp_status',
      },
    };
  }
  if (!isInitial && kind === 'initial') {
    return {
      state,
      code: 'ALREADY_FILED',
      data: {
        reason: 'an initial MMP filing has already been recorded',
        statusTool: 'get_mmp_status',
      },
    };
  }

  const filingKind: ManureManagementPlanFiling['kind'] = isInitial
    ? 'initial'
    : 'annual_update';
  const dueYearIndices = status.annualFeeDueYearIndices;
  if (filingKind === 'annual_update' && dueYearIndices.length === 0) {
    return {
      state,
      code: 'PREREQUISITE',
      data: {
        reason:
          currentPlan?.anniversaryDayOfCropYear === undefined
            ? 'annual MMP fee due date is unavailable for this legacy filing'
            : 'no annual MMP fee is currently due',
        statusTool: 'get_mmp_status',
      },
    };
  }

  const feeCents = isInitial
    ? MMP_INITIAL_FILING_FEE_CENTS + status.constructionPermitFeeQuoteCents
    : status.annualFeeDueCents;
  if (!Number.isSafeInteger(feeCents) || feeCents <= 0) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        reason: 'MMP filing fee must be a positive safe integer',
        feeCents,
        filingKind,
      },
    };
  }
  if (state.finance.cashCents < feeCents) {
    return {
      state,
      code: 'INSUFFICIENT_FUNDS',
      data: {
        enablingTool: 'borrow_operating_line',
        requiredCents: feeCents,
        cashCents: state.finance.cashCents,
        filingKind,
      },
    };
  }
  const recordsRetainedThroughYearIndex =
    state.clock.yearIndex + MMP_RECORD_RETENTION_YEARS;
  if (!Number.isSafeInteger(recordsRetainedThroughYearIndex)) {
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        reason: 'MMP record-retention year exceeds safe integer bounds',
        recordsRetainedThroughYearIndex,
        yearIndex: state.clock.yearIndex,
      },
    };
  }

  const manureApplications = compliance?.manureApplicationRecords ?? [];
  const coveredCropYearIndices = isInitial
    ? [
        ...new Set([
          state.clock.yearIndex,
          ...manureApplications.map(
            (application) => application.appliedAt.yearIndex,
          ),
        ]),
      ].sort((left, right) => left - right)
    : dueYearIndices;
  const coveredYears = new Set(coveredCropYearIndices);
  const filingIndex = (currentPlan?.filings ?? []).length + 1;
  const filing: ManureManagementPlanFiling = {
    id: `MMP-${filingKind === 'initial' ? 'INITIAL' : 'ANNUAL'}-${state.clock.yearIndex}-${filingIndex}`,
    kind: filingKind,
    filedAt: { ...state.clock },
    coveredCropYearIndices,
    animalUnitCapacity: status.effectiveAnimalUnits,
    facilityInstanceIds: [
      ...new Set([
        ...status.facilities.map((facility) => facility.instanceId),
        ...(state.extendedSystems?.manureStorage?.facilities ?? []).map(
          (facility) => facility.id,
        ),
      ]),
    ],
    manureApplicationRecordIds: manureApplications
      .filter((application) =>
        coveredYears.has(application.appliedAt.yearIndex),
      )
      .map((application) => application.id),
    feeCents,
    recordsRetainedThroughYearIndex,
    submissionStatus: 'simulation_recorded_unverified',
  };
  const ledger = postLedgerEntry(state.ledger, state.clock, 'MMP filing fee', [
    {
      accountId: 'professional_fees',
      direction: 'debit',
      amountCents: feeCents,
    },
    { accountId: 'cash', direction: 'credit', amountCents: feeCents },
  ]);
  const manureManagementPlan: NonNullable<
    typeof compliance
  >['manureManagementPlan'] = {
    ...(currentPlan?.initialFiledAt === undefined
      ? {}
      : { initialFiledAt: currentPlan.initialFiledAt }),
    initialFeePaid: isInitial ? true : (currentPlan?.initialFeePaid ?? false),
    anniversaryMonth: isInitial
      ? calendarMonthForCropYearDay(state.clock.day)
      : (currentPlan?.anniversaryMonth ?? null),
    filings: [...(currentPlan?.filings ?? []), filing],
    ...(isInitial
      ? {
          initialFiledAt: { ...state.clock },
          anniversaryDayOfCropYear: state.clock.day,
        }
      : currentPlan?.anniversaryDayOfCropYear === undefined
        ? {}
        : { anniversaryDayOfCropYear: currentPlan.anniversaryDayOfCropYear }),
    ...(filingKind === 'annual_update'
      ? { lastAnnualFeePaidYearIndex: Math.max(...dueYearIndices) }
      : currentPlan?.lastAnnualFeePaidYearIndex === undefined
        ? {}
        : {
            lastAnnualFeePaidYearIndex: currentPlan.lastAnnualFeePaidYearIndex,
          }),
  };

  return {
    state: {
      ...state,
      finance: {
        ...state.finance,
        cashCents: state.finance.cashCents - feeCents,
      },
      ledger,
      extendedSystems: {
        ...state.extendedSystems,
        compliance: {
          ...compliance,
          filings: (compliance?.filings ?? 0) + 1,
          manureManagementPlan,
        },
      },
    },
    code: 'OK',
    data: {
      filing,
      feeCents,
      feeAssessment: 'provisional_unverified',
      externalSubmission: 'not_performed',
      annualUpdateEnforcement: mmpCadenceWindow(
        currentPlan,
        state.clock,
        0,
        status.mmpRequired,
      ).annualUpdateEnforcement,
      statusTool: 'get_mmp_status',
    },
  };
}

/** State-carried crop id used to derive the NMP nitrogen ceiling for a field. */
function nmpFieldCropId(field: FarmState['fields'][number]): string | null {
  if (field.cropStand !== undefined) return field.cropStand.cropId;
  const history = field.fieldHistory ?? [];
  if (history.length === 0) return null;
  const latest = history.reduce((best, entry) =>
    entry.yearIndex >= best.yearIndex ? entry : best,
  );
  return latest.cropId;
}

/** File nutrient management plan. */
function fileNutrientManagementPlan(
  state: FarmState,
  input: Record<string, unknown>,
  context: ToolInvocationContext | undefined,
): ToolInvocationResult {
  const answers = asRecord(input['answers']);
  const rawRates =
    answers['plannedNitrogenRatesLbAc'] ??
    answers['planned_nitrogen_rates_lb_ac'];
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

  const cropDefinitions = context?.catalog?.crops.crops ?? [];
  const thresholdChecks = fieldPlans.map((plan) => {
    const field = state.fields.find(
      (candidate) => candidate.id === plan.fieldId,
    );
    const cropId = field === undefined ? null : nmpFieldCropId(field);
    const crop =
      cropId === null
        ? undefined
        : cropDefinitions.find((candidate) => candidate.id === cropId);
    return syntheticNmpNitrogenThreshold({
      fieldId: plan.fieldId,
      cropId,
      nitrogenReferenceLbAc: crop?.nitrogen_reference_lb_ac ?? null,
    });
  });
  const thresholdByField = new Map(
    thresholdChecks.map((check) => [check.fieldId, check]),
  );
  const thresholdBreaches = fieldPlans.flatMap((plan) => {
    const limitLbN = thresholdByField.get(plan.fieldId)?.limitLbN ?? null;
    if (limitLbN === null || plan.plannedNitrogenRateLbAc <= limitLbN) {
      return [];
    }
    return [
      {
        fieldId: plan.fieldId,
        plannedNitrogenRateLbAc: plan.plannedNitrogenRateLbAc,
        limitLbN,
      },
    ];
  });
  if (thresholdBreaches.length > 0) {
    const breach = thresholdBreaches[0];
    return {
      state,
      code: 'VALIDATION_ERROR',
      data: {
        field: `answers.planned_nitrogen_rates_lb_ac.${breach?.fieldId ?? ''}`,
        reason: 'planned nitrogen rate exceeds the state-derived NMP threshold',
        thresholdEnforcement: SYNTHETIC_NMP_THRESHOLD_ENFORCEMENT,
        fieldId: breach?.fieldId,
        plannedNitrogenRateLbAc: breach?.plannedNitrogenRateLbAc,
        limitLbN: breach?.limitLbN,
        thresholdBreaches,
        thresholdChecks,
        enablingTool: 'get_nitrogen_guidance',
      },
    };
  }

  const existingCompliance = state.extendedSystems?.compliance;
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
    thresholdEnforcement: SYNTHETIC_NMP_THRESHOLD_ENFORCEMENT,
    annualRecordDeadlineEnforcement: 'unconfigured',
  };
  return {
    state: {
      ...state,
      extendedSystems: {
        ...state.extendedSystems,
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
      thresholdEnforcement: SYNTHETIC_NMP_THRESHOLD_ENFORCEMENT,
      thresholdChecks,
      annualRecordDeadlineEnforcement: 'unconfigured',
      manureMmpEvaluation: 'see_get_mmp_status',
      annualApplicationHistoryTool: 'get_fertilizer_applications',
    },
  };
}

/** File annual nitrogen application records. */
function fileAnnualNitrogenApplicationRecords(
  state: FarmState,
  input: Record<string, unknown>,
): ToolInvocationResult {
  const requestedYear =
    input['year_index'] !== undefined
      ? input['year_index']
      : input['yearIndex'];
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
  const existingCompliance = state.extendedSystems?.compliance;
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
      extendedSystems: {
        ...state.extendedSystems,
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

/**
 * Certification obligation rows derived from clock status and record
 * completeness. A healthy certified claim with complete records carries no
 * requirement; a suspended claim names reinstatement, and a certified claim
 * with incomplete records names record filing.
 */
function certificationRequirementRows(
  state: FarmState,
  definitions: readonly CertificationDefinition[],
): readonly ComplianceRequirement[] {
  const rows: ComplianceRequirement[] = [];
  for (const application of state.extendedSystems?.certifications
    ?.applications ?? []) {
    const definition = definitions.find(
      (candidate) => candidate.id === application.certificationId,
    );
    if (definition === undefined) continue;
    const status = certificationStatus(application, definition, state.clock);
    if (status === 'expired') continue;
    const recordsComplete = certificationRecordsComplete(
      application,
      definition,
      state.clock,
    );
    if (status === 'certified' && recordsComplete) continue;
    rows.push({
      kind: `certification:${application.certificationId}`,
      dueDay:
        status === 'suspended'
          ? (application.suspendedUntilDay ?? application.startedAt.day)
          : (application.expiresAt?.day ?? application.startedAt.day),
      status,
      enablingTool:
        status === 'suspended'
          ? 'reinstate_certification'
          : status === 'certified'
            ? 'log_certification_record'
            : 'get_certifications',
      evidenceRequired: `${application.certificationId} records for audit`,
      recordId: application.id,
    });
  }
  return rows;
}

// @lat: [[tool-catalog#Tool catalog#Info, compliance, and systems#Compliance, certification, and documents]]
// @lat: [[tool-catalog#Tool catalog#Info, compliance, and systems]]
/** Shared compliance tool entries constant used across compliance calculations. */
export const complianceToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 34,
    tool: {
      name: 'file_report',
      domain: 'compliance',
      action: 'file_report',
      phase: 'M/A/E',
      description:
        'File a report and return any penalty. For report_type nmp, optionally record planned nitrogen rates for every farm field; this synthetic plan is voluntary, has no fee, and enforces a state-derived per-field nitrogen ceiling that refuses an over-threshold rate. For application_records, submit a versioned snapshot of completed nitrogen-fertilizer applications by crop year. For report_type mmp, record a provisional simulation-only initial filing or due annual update and collect its modeled fee; this does not submit anything externally. For report_type construction_review, record a passed construction review for the given year_index (default the current crop year). Named requirement filings accepted by report_type also include acreage_report, movement_records, insurance_sales_closing, prevented_planting_notice and lease_notice. Query get_mmp_status for applicability and fee status.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const reportType = stringArgAny(input, 'report_type', 'reportType')
          .trim()
          .toLowerCase();
        if (reportType === 'nmp' || reportType === 'nutrient_management_plan') {
          return fileNutrientManagementPlan(state, input, context);
        }
        if (
          reportType === 'application_records' ||
          reportType === 'nitrogen_application_records'
        ) {
          return fileAnnualNitrogenApplicationRecords(state, input);
        }
        if (reportType === 'mmp' || reportType === 'manure_management_plan') {
          return fileManureManagementPlan(state, 'auto', context);
        }
        if (reportType === 'mmp_annual_update') {
          return fileManureManagementPlan(state, 'annual_update', context);
        }
        if (reportType === 'mmp_initial') {
          return fileManureManagementPlan(state, 'initial', context);
        }
        // The construction-review notices advertise `file_report`; record the
        // passed review here so following the notice actually clears the duty.
        if (
          reportType === 'construction_review' ||
          reportType === 'construction_review_passed'
        ) {
          const rawYear = input['year_index'] ?? input['yearIndex'];
          const yearIndex =
            rawYear === undefined
              ? state.clock.yearIndex
              : Math.round(typeof rawYear === 'number' ? rawYear : Number.NaN);
          if (!Number.isSafeInteger(yearIndex) || yearIndex < 0) {
            return {
              state,
              code: 'VALIDATION_ERROR',
              data: { yearIndex: rawYear },
            };
          }
          const applications = state.programsState?.applications ?? [];
          const nextApplications = recordConstructionReview(
            applications,
            yearIndex,
          );
          return {
            state: {
              ...state,
              programsState: {
                applications: nextApplications,
                funds: state.programsState?.funds ?? {},
              },
            },
            code: 'OK',
            data: {
              yearIndex,
              passed: true,
              alreadyRecorded: nextApplications.length === applications.length,
            },
          };
        }
        // A regulator notice-to-comply is filed through the same report tool
        // its notice advertises; marking it complied stops the overdue fine.
        if (
          reportType === 'notice_to_comply' ||
          reportType === 'notice-to-comply'
        ) {
          const applications = state.programsState?.applications ?? [];
          const requestedNoticeId = stringArgAny(
            input,
            'noticeId',
            'notice_id',
          );
          const openNotice = state.notices.find(
            (candidate) =>
              candidate.code === 'NOTICE_TO_COMPLY' &&
              (requestedNoticeId.length === 0 ||
                candidate.id === requestedNoticeId) &&
              !applications.includes(noticeToComplyComplyKey(candidate.id)),
          );
          if (openNotice === undefined) {
            return {
              state,
              code: 'PREREQUISITE',
              data: {
                reportType: 'notice_to_comply',
                reason: 'no open notice-to-comply to file against',
                enablingTool: 'get_waste_status',
              },
            };
          }
          return {
            state: {
              ...state,
              programsState: {
                applications: [
                  ...applications,
                  noticeToComplyComplyKey(openNotice.id),
                ],
                funds: state.programsState?.funds ?? {},
              },
            },
            code: 'OK',
            data: {
              reportType: 'notice_to_comply',
              noticeId: openNotice.id,
              complied: true,
            },
          };
        }
        // Named-requirement filings: one report_type per
        // COMPLIANCE_FILING_REQUIREMENTS id records the filed day; the Night
        // sweeper posts penalties plus a reputation hit for late filings.
        const requirement = COMPLIANCE_FILING_REQUIREMENTS.find(
          (candidate) => candidate.id === reportType,
        );
        if (requirement !== undefined) {
          // The filing day is observed from the clock, never trusted from the
          // caller: a supplied filedDay cannot backdate a late filing.
          const filedDay = state.clock.day;
          let applicationDay: number | undefined;
          if (requirement.dueDaysAfterApplication !== undefined) {
            // A dynamic requirement is anchored by persisted state, never a
            // caller label: the earliest recorded livestock movement of the
            // crop year sets the application day, or the persisted
            // `applied:<filingId>:<day>` marker a tool wrote (the prevented
            // planting claim records its application day this way). A farm
            // with neither has nothing to file.
            const stateApplicationDay =
              requirement.id === 'movement_records'
                ? firstLivestockMovementDay(state, state.clock.yearIndex)
                : complianceAppliedDay(
                    state.programsState?.applications ?? [],
                    requirement.id,
                  );
            if (stateApplicationDay === null) {
              return {
                state,
                code: 'PREREQUISITE',
                data: {
                  reportType: requirement.id,
                  reason:
                    'no persisted state application day anchors the filing',
                  enablingTool:
                    requirement.id === 'movement_records'
                      ? 'manage_livestock'
                      : 'claim_prevented_planting',
                },
              };
            }
            applicationDay = stateApplicationDay;
          }
          let dueDay: number;
          try {
            dueDay = scheduledComplianceDueDay(requirement, {
              filedDay,
              ...(applicationDay === undefined ? {} : { applicationDay }),
            });
          } catch (error) {
            return {
              state,
              code: 'VALIDATION_ERROR',
              data: { message: errorMessage(error) },
            };
          }
          const previousApplications = state.programsState?.applications ?? [];
          // A requirement files once per crop year: a stray re-file must not
          // move the effective filed day or manufacture a late evaluation.
          const alreadyFiledDay = complianceFiledDay(
            previousApplications,
            requirement.id,
            state.clock.yearIndex,
          );
          if (alreadyFiledDay !== null) {
            return {
              state,
              code: 'ALREADY_FILED',
              data: {
                reportType: requirement.id,
                filingId: requirement.id,
                filedDay: alreadyFiledDay,
              },
            };
          }
          // Filing the lease-notice report is the lease termination notice:
          // write the same per-lease markers `give_lease_notice` writes so the
          // renewal engine reads the filing instead of auto-renewing.
          const noticeLeaseIds =
            requirement.id === 'lease_notice'
              ? (state.leases?.agreements ?? [])
                  .filter((agreement) => !agreement.terminated)
                  .map((agreement) => agreement.leaseId)
              : [];
          const leaseNoticeKeys = noticeLeaseIds.map(
            (leaseId) =>
              `lease_notice:${leaseId}:${filedDay}:${state.clock.yearIndex}`,
          );
          const retainedApplications =
            noticeLeaseIds.length === 0
              ? previousApplications
              : previousApplications.filter(
                  (entry) =>
                    !noticeLeaseIds.some((leaseId) =>
                      entry.startsWith(`lease_notice:${leaseId}:`),
                    ),
                );
          const priorAcreageFiledDay =
            requirement.id === 'acreage_report'
              ? complianceFiledDay(
                  previousApplications,
                  requirement.id,
                  state.clock.yearIndex,
                )
              : null;
          // Every filing writes a year-scoped marker so a prior-year filing
          // cannot satisfy this year's requirement (F-RF-10). Acreage keeps
          // the earliest day so a re-file cannot reset the compliance clock.
          const yearScopedFiledKey = complianceFiledKey(
            requirement.id,
            state.clock.yearIndex,
            priorAcreageFiledDay ?? filedDay,
          );
          const applications = [
            ...retainedApplications,
            `filed:${requirement.id}:${filedDay}`,
            ...(previousApplications.includes(yearScopedFiledKey)
              ? []
              : [yearScopedFiledKey]),
            ...leaseNoticeKeys,
            ...(applicationDay === undefined
              ? []
              : [`applied:${requirement.id}:${applicationDay}`]),
          ];
          const evaluation = evaluateComplianceFiling(
            requirement,
            {
              filedDay,
              ...(applicationDay === undefined ? {} : { applicationDay }),
            },
            state.clock.day,
          );
          return {
            state: {
              ...state,
              extendedSystems: {
                ...state.extendedSystems,
                compliance: {
                  ...(state.extendedSystems?.compliance ?? { filings: 0 }),
                  filings:
                    (state.extendedSystems?.compliance?.filings ?? 0) + 1,
                },
              },
              programsState: {
                applications,
                funds: state.programsState?.funds ?? {},
              },
            },
            code: 'OK',
            data: {
              filingId: requirement.id,
              filedDay,
              dueDay,
              evaluation,
              penaltyCents: evaluation.penaltyCents,
            },
          };
        }
        // An unrecognised report_type filed nothing: refuse instead of
        // returning OK with an empty receipt.
        return {
          state,
          code: 'VALIDATION_ERROR',
          data: {
            reportType,
            knownReportTypes: COMPLIANCE_FILING_REQUIREMENTS.map(
              (candidate) => candidate.id,
            ),
          },
        };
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
        'Return voluntary synthetic NMP status, annual nitrogen-record submission/freshness, the active compliance requirement list read from engine records, and a pointer to get_mmp_status for manure-plan applicability.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const requestedYear =
          input['year_index'] !== undefined
            ? input['year_index']
            : input['yearIndex'];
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
        const filings =
          state.extendedSystems?.compliance?.nutrientManagementPlans ?? [];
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
            thresholdEnforcement: SYNTHETIC_NMP_THRESHOLD_ENFORCEMENT,
            annualRecordDeadlineEnforcement: 'unconfigured',
            manureMmpEvaluation: 'see_get_mmp_status',
            requirements: complianceRequirements(
              state,
              certificationRequirementRows(
                state,
                certificationsWithTransitional(
                  context?.catalog?.certifications.certifications ?? [],
                ),
              ),
              context?.catalog?.animals,
            ),
            sprayStopCompliance: sprayStopComplianceSummary(
              state,
              cropYearIndex,
            ),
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
          data: {
            ...manureManagementStatus(state, animalCatalog),
            wasteDuty: wasteDutySummary(state),
          },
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
      // Force-majeure triple, all distinct: forceMajeureEligible (programs.ts)
      // gates the zero-trafficability filing, forceMajeureClaimStatus
      // (marketing-contracts.ts) gates delivery relief on evidence, and
      // forceMajeureGranted (used here) gates the Night extension and waiver.
      description: 'Evaluate force majeure.',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          filed: { type: 'boolean' },
          trafficabilityZeroTicks: { type: 'integer', minimum: 0 },
          windowTicks: { type: 'integer', minimum: 0 },
        },
      },
      invoke: (state, args) => {
        const input = asRecord(args);
        const recorded = state.forceMajeure;
        const expired =
          recorded === undefined
            ? false
            : forceMajeureRecordExpired(recorded, state.clock);
        const filed = recorded?.filed === true && !expired;
        const zeroTicks = recorded?.zeroTicks ?? 0;
        const windowTicks = recorded?.windowTicks ?? 0;
        const inspectorSignoff =
          state.notices.some(
            (notice) => notice.code === 'SAFETY_INSPECTION_DONE',
          ) ||
          (state.programsState?.applications ?? []).some((key) =>
            key.startsWith('safety_inspection_done:'),
          );
        const weatherRecord =
          recorded !== undefined && zeroTicks >= windowTicks;
        const claim = forceMajeureClaimStatus({
          filed,
          inspectorSignoff,
          weatherRecord,
        });
        const ignoredArgs = [
          'trafficabilityZeroTicks',
          'windowTicks',
          'filed',
        ].filter((key) => input[key] !== undefined);
        return {
          state,
          code: 'OK',
          data: {
            granted: claim.granted,
            status: claim.code,
            detail: claim.detail,
            filed,
            zeroTicks,
            windowTicks,
            inspectorSignoff,
            weatherRecord,
            weatherRelief: forceMajeureGranted(zeroTicks, windowTicks, filed),
            appealTool: 'claim_force_majeure',
            filingTool: 'file_force_majeure',
            expired,
            ...(ignoredArgs.length > 0 ? { ignoredArgs } : {}),
          },
        };
      },
    },
  },
  {
    order: 39.5,
    tool: {
      name: 'file_force_majeure',
      domain: 'compliance',
      action: 'file_force_majeure',
      phase: '*',
      description:
        'File a force-majeure record from validated weather evidence. Tick counts are derived from non-trafficable field state; caller tick arguments are ignored and reported in ignoredArgs. The record is the state source read by claim_force_majeure and get_force_majeure.',
      inputSchema: {
        type: 'object',
        additionalProperties: false,
        properties: {
          evidence: { type: 'string' },
          contractId: { type: 'string' },
          contract_id: { type: 'string' },
          zeroTrafficabilityTicks: { type: 'integer', minimum: 0 },
          trafficabilityZeroTicks: { type: 'integer', minimum: 0 },
          zero_ticks: { type: 'integer', minimum: 0 },
          windowTicks: { type: 'integer', minimum: 1 },
          window_ticks: { type: 'integer', minimum: 1 },
        },
        required: ['evidence'],
      },
      invoke: (state, args) => {
        const input = asRecord(args);
        const evidenceAliases = ['evidence', 'evidenceType', 'notes', 'reason'];
        const evidenceValue = evidenceAliases
          .map((alias) => input[alias])
          .find(
            (value) => typeof value === 'string' && value.trim().length > 0,
          );
        const ignoredArgs = [
          'zeroTrafficabilityTicks',
          'trafficabilityZeroTicks',
          'zeroTicks',
          'zero_ticks',
          'windowTicks',
          'window_ticks',
        ].filter((key) => input[key] !== undefined);
        const contractId = stringArgAny(input, 'contractId', 'contract_id');
        if (contractId.length > 0) {
          const contract = (state.market?.contracts ?? []).find(
            (candidate) => candidate.id === contractId,
          );
          if (contract === undefined) {
            return { state, code: 'UNKNOWN_CONTRACT', data: { contractId } };
          }
          if (contract.status !== 'open') {
            return {
              state,
              code: 'PRECONDITION_FAILED',
              data: { contractId, status: contract.status },
            };
          }
        }
        const zeroTicks =
          state.fields.filter((field) => !field.trafficable).length *
          PHASES_PER_DAY;
        const filed = fileForceMajeureRecord(state, {
          evidence: typeof evidenceValue === 'string' ? evidenceValue : '',
          zeroTrafficabilityTicks: zeroTicks,
          windowTicks: FORCE_MAJEURE_WINDOW_TICKS,
          ...(contractId.length > 0 ? { contractId } : {}),
        });
        const result =
          filed.code === 'EVIDENCE_MISSING'
            ? { ...filed, code: 'VALIDATION_ERROR' }
            : filed;
        return {
          ...result,
          data: {
            ...(typeof result.data === 'object' && result.data !== null
              ? result.data
              : {}),
            ...(ignoredArgs.length > 0 ? { ignoredArgs } : {}),
          },
        };
      },
    },
  },
  {
    order: 96,
    tool: {
      name: 'file_labour_compliance',
      domain: 'compliance',
      action: 'file_labour_compliance',
      phase: 'M/A/E',
      description:
        'File an employment record (minimum_wage_report, guest_worker_plan, pesticide_applicator_filing). Late filings are priced immediately. Everyone is assumed of full working age, so there are no child-labour filings.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const filingId = stringArgAny(input, 'filingId', 'filing_id');
        if (!isLabourFilingId(filingId)) {
          return { state, code: 'VALIDATION_ERROR', data: { filingId } };
        }
        const result = fileLabourFiling(state, filingId, state.clock);
        return result.ok
          ? {
              state: result.state,
              code: 'OK',
              data: {
                filingId,
                recordId: result.recordId,
                penaltyCents: result.penaltyCents,
                priorChargedCents: result.priorChargedCents,
                followUpCents: result.followUpCents,
                annualLiabilityCents: result.annualLiabilityCents,
              },
            }
          : { state, code: result.code, data: { filingId } };
      },
    },
  },
  {
    order: 97,
    tool: {
      name: 'buy_ppe',
      domain: 'compliance',
      action: 'buy_ppe',
      phase: 'M/A/E',
      description:
        'Buy PPE stock (respirator, gloves, goggles, hearing, cut_gloves, applicator_respirator, fall_harness) that lowers the hazard rate for dangerous farm work; applicator_respirator is required to bind a spray order, and fall_harness satisfies the confined-space entry harness gate.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const result = buyPPE(
          state,
          stringArgAny(input, 'ppeId', 'ppe_id'),
          numberArg(input, 'quantity', 1),
          state.clock,
        );
        return result.ok
          ? {
              state: result.state,
              code: 'OK',
              data: {
                costCents: result.costCents,
                usefulQuantity: result.usefulQuantity,
              },
            }
          : { state, code: result.code, data: {} };
      },
    },
  },
  {
    order: 98,
    tool: {
      name: 'get_labour_compliance_status',
      domain: 'compliance',
      action: 'get_labour_compliance_status',
      phase: '*',
      description:
        'Report filed employment records, filing deadlines and annual liability previews, PPE allocation and the current hazard multiplier.',
      invoke: (state) => {
        const obligations =
          state.extendedSystems?.labourCompliance?.obligations ?? [];
        return {
          state,
          code: 'OK',
          data: {
            requirements: LABOUR_FILING_REQUIREMENTS,
            filings: state.extendedSystems?.labourCompliance?.filings ?? [],
            ppe: state.extendedSystems?.labourCompliance?.ppe ?? [],
            ppeAllocation: ppeStatus(state),
            ppeHazardFactor: ppeHazardFactor(state),
            // Night-charged unfiled penalties are otherwise invisible to the
            // agent, which can only see them in the alert surface.
            unfiledMarkers: (state.programsState?.applications ?? []).filter(
              (marker) => marker.startsWith('labour_filing_unfiled:'),
            ),
            obligations,
            chargedUnfiledPenaltyCents: obligations.reduce(
              (sum, obligation) => sum + obligation.chargedCents,
              0,
            ),
            liabilityPreviews: LABOUR_FILING_REQUIREMENTS.map((requirement) => {
              const lateDays = Math.max(
                0,
                state.clock.day - requirement.dueDay,
              );
              const priorChargedCents =
                obligations.find(
                  (obligation) =>
                    obligation.filingId === requirement.id &&
                    obligation.yearIndex === state.clock.yearIndex,
                )?.chargedCents ?? 0;
              return {
                filingId: requirement.id,
                lateDays,
                followUpCents: labourFollowUpPenaltyCents(requirement),
                annualLiabilityCents: labourFilingAnnualLiabilityCents(
                  requirement,
                  lateDays,
                  priorChargedCents,
                ),
              };
            }),
          },
        };
      },
    },
  },
  {
    order: 77.5,
    tool: {
      name: 'reinstate_certification',
      domain: 'compliance',
      action: 'reinstate_certification',
      phase: 'M/A/E',
      description:
        "Lift a failed-audit certification suspension in-season for a published reinstatement fee. The application must be suspended; on success the certified status, filed records and premium are restored immediately. Reinstatement does not clear the current crop year's audit outcome: the claim is not re-audited or re-suspended for the same year, and records still have to be filed before the next year's audit.",
      invoke: (state, args, context) => {
        const input = asRecord(args);
        const applicationId = stringArgAny(
          input,
          'applicationId',
          'application_id',
          'id',
        );
        const applications =
          state.extendedSystems?.certifications?.applications ?? [];
        const application = applications.find(
          (candidate) => candidate.id === applicationId,
        );
        if (application === undefined) {
          return {
            state,
            code: 'NOT_FOUND',
            data: { applicationId },
          };
        }
        const definitions = certificationsWithTransitional(
          context?.catalog?.certifications.certifications ?? [],
        );
        const definition = definitions.find(
          (candidate) => candidate.id === application.certificationId,
        );
        if (definition === undefined) {
          return {
            state,
            code: 'UNKNOWN_CERTIFICATION',
            data: {
              applicationId,
              certificationId: application.certificationId,
            },
          };
        }
        const suspendedUntilDay = application.suspendedUntilDay;
        const daysUntilReinstatement = certificationDaysUntilReinstatement(
          application,
          state.clock,
        );
        if (
          certificationStatus(application, definition, state.clock) !==
          'suspended'
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              applicationId,
              status: certificationStatus(application, definition, state.clock),
              reason: 'application is not suspended',
              suspendedUntilDay,
              daysUntilReinstatement,
            },
          };
        }
        let feeCents: number;
        try {
          feeCents = certificationReinstatementFeeCents(
            definition,
            application.acres,
          );
        } catch (error) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { message: errorMessage(error) },
          };
        }
        if (state.finance.cashCents < feeCents) {
          return {
            state,
            code: 'INSUFFICIENT_FUNDS',
            data: {
              enablingTool: 'borrow_operating_line',
              requiredCents: feeCents,
              cashCents: state.finance.cashCents,
            },
          };
        }
        const ledger = postLedgerEntry(
          state.ledger,
          state.clock,
          `Certification reinstatement: ${definition.name}`,
          [
            {
              accountId: 'marketing',
              direction: 'debit',
              amountCents: feeCents,
            },
            {
              accountId: 'cash',
              direction: 'credit',
              amountCents: feeCents,
            },
          ],
        );
        const certifications = reinstateCertification(
          state.extendedSystems?.certifications,
          applicationId,
          state.clock,
          definition,
        );
        const restored = certifications.applications.find(
          (candidate) => candidate.id === applicationId,
        );
        const restoredStatus =
          restored === undefined
            ? 'applying'
            : certificationStatus(restored, definition, state.clock);
        return {
          state: {
            ...state,
            ledger,
            finance: {
              ...state.finance,
              cashCents: accountBalanceCents(ledger, 'cash'),
            },
            extendedSystems: { ...state.extendedSystems, certifications },
          },
          code: 'OK',
          data: {
            applicationId,
            certificationId: definition.id,
            status: restoredStatus,
            feeCents,
            suspendedUntilDay: suspendedUntilDay ?? null,
            daysUntilReinstatement:
              restoredStatus === 'certified'
                ? 0
                : certificationDaysUntilReinstatement(
                    restored ?? application,
                    state.clock,
                  ),
            premiumPct: definition.premium_pct,
            recordCount: application.recordCount,
          },
        };
      },
    },
  },
];
