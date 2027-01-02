/** Defines agent tools for creating and managing crop and asset insurance. */
import { runDayFromJanDayOfYear } from '../../core/calendar.ts';
import { errorMessage } from '../../core/errors.ts';
import { uniqueNoticeId } from '../../core/ids.ts';
import {
  RMA_CROP_PROFILES,
  type RmaCoverageLevel,
  type RmaCropId,
  rmaPreventedPlantingFactor,
} from '../../engine/calibrated-finance.ts';
import { clockAtTick } from '../../engine/clock.ts';
import {
  COMPLIANCE_APPLIED_PREFIX,
  complianceFiledKey,
} from '../../engine/compliance.ts';
import {
  COMPLIANCE_FILING_REQUIREMENTS,
  scheduledComplianceDueDay,
} from '../../engine/compliance-system.ts';
import {
  disasterRecoveryCapCents,
  disasterRecoveryKey,
  disasterRecoveryPaidCents,
  farmAcreageForAid,
} from '../../engine/disaster-aid.ts';
import {
  ignoredLotOutletArgs,
  lotWithdrawalActiveForState,
  type RefusedLotDisposal,
  refusedLotDisposal,
  sharedOutletLotBlock,
} from '../../engine/food-safety.ts';
import { fuelLotOutletGate } from '../../engine/fuel-pricing.ts';
import { INSURANCE_RATES } from '../../engine/insurance.ts';
import {
  aphYieldFromHistory,
  CROP_ADJUSTER_HOLD_DAYS,
  CROP_CLAIM_NOTICE_DAYS,
  claimDocumentsFiledForCrop,
  createInsurancePolicy,
  cropClaimReadiness,
  cropPolicyCoversDay,
  findInsuranceClaimDenial,
  harvestYieldsBefore,
  INSURANCE_APPEAL_POLICY,
  insuranceAppealAlreadyGranted,
  insuranceAppealDecision,
  insuranceAppealPolicyText,
  insuranceForceMajeureEventIds,
  insuranceForceMajeurePolicyText,
  insuranceGuaranteeCentsPerAcre,
  missingCropClaimDocuments,
  PREVENTED_PLANTING_EVENT_IDS,
  PREVENTED_PLANTING_KIND,
  policyDeadlineDay,
  preventedPlantingAcresBlock,
  preventedPlantingAcresKey,
  preventedPlantingCentsForCrop,
  preventedPlantingClaimKey,
  preventedPlantingCumulativeKey,
  preventedPlantingDedupeKey,
  preventedPlantingFieldKey,
  preventedPlantingPolicyAcresKey,
  RMA_INSURANCE_DEADLINES,
  recordedCropLossDay,
  renewedCropPolicy,
  reportCropLossNotice,
  rmaInsurancePremiumCents,
} from '../../engine/insurance-engine.ts';
import { accountBalanceCents, postLedgerEntry } from '../../engine/ledger.ts';
import {
  assetCovered,
  CLAIM_NOTICE_DAYS,
  COINSURANCE_REQUIRED_PCT,
  claimNoticeMet,
  claimPayoutCents,
  coinsurancePayoutCents,
  encodeNonCropInspection,
  encodeNonCropPolicy,
  findNonCropInspection,
  findNonCropPolicy,
  hasInsuredAsset,
  inspectNonCropPolicy,
  isNonCropClaimSettled,
  NON_CROP_REENROLL_PREFIX,
  type NonCropLossEvidence,
  type NonCropPolicyRecord,
  nonCropAnnualCapCents,
  nonCropAnnualPaidCents,
  nonCropAnnualPaidKey,
  nonCropAssetClass,
  nonCropAssetValueCents,
  nonCropBilledPremiumCents,
  nonCropClaimCountKey,
  nonCropInspectionSummary,
  nonCropLapsedYear,
  nonCropLastLossMarker,
  nonCropPremiumPaidKey,
  nonCropRateForAsset,
  nonCropReEnrolledDay,
  nonCropReEnrolledYear,
  nonCropReportedDay,
  nonCropReportedMarker,
  nonCropRequiredCents,
  nonCropSettledClaimKey,
  policyActive,
  policyCoversLossAbsoluteDay,
  resolveNonCropLoss,
} from '../../engine/non-crop-insurance.ts';
import { filedAcreageFor } from '../../engine/programs.ts';
import type { FarmState } from '../../engine/state/types.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArg,
  stringArgAny,
} from '../registry-types.ts';

/**
 * Insurance-outlet decision for one lot. A condemned, held or crop-refused lot
 * indemnifies zero via `refusedLotDisposal`; a contaminated diesel lot uses
 * the shared fuel outlet gate, and caller grade/price/buyer keys are ignored
 * and echoed. No state mutation: the caller posts disposal cost itself.
 */
export function insuranceOutletLotDecision(
  state: FarmState,
  lot: FarmState['inventory'][number],
  overrides?: Record<string, unknown>,
): {
  readonly allowed: boolean;
  readonly code: 'OK' | 'LOT_REFUSED';
  readonly disposal: RefusedLotDisposal | null;
  readonly ignoredArgs: readonly string[];
} {
  if (lot.productId === 'diesel') {
    const gate = fuelLotOutletGate(lot, 'insurance', overrides);
    return {
      allowed: gate.allowed,
      code: gate.allowed ? 'OK' : 'LOT_REFUSED',
      disposal: gate.disposal,
      ignoredArgs: gate.ignoredArgs,
    };
  }
  const ignoredArgs = ignoredLotOutletArgs(overrides);
  const disposal = refusedLotDisposal(
    sharedOutletLotBlock(lot, state.clock, 'insurance', {
      state,
      withdrawalActive: lotWithdrawalActiveForState(state, lot),
    }),
    ignoredArgs,
  );
  return {
    allowed: disposal === null,
    code: disposal === null ? 'OK' : disposal.code,
    disposal,
    ignoredArgs,
  };
}

/**
 * Loss day and notice outcome derived from persisted non-crop evidence. The
 * 30-day notice window must run from the recorded peril day, never a
 * caller-supplied `lossDay`, and bare asset ownership is not a loss; the
 * book-value fallback resolves to null (`NO_LOSS_RECORD`).
 */
function nonCropObservedLoss(
  state: FarmState,
  evidence: NonCropLossEvidence,
  alreadySettled = false,
): {
  readonly noticeMet: boolean;
  readonly lossDay: number;
  readonly lossYearIndex: number;
} | null {
  let observed: { readonly yearIndex: number; readonly day: number } | null =
    null;
  if (evidence.source === 'incident') {
    const incident = (state.extendedSystems?.incidents ?? []).find(
      (candidate) => candidate.id === evidence.reference,
    );
    if (incident !== undefined) {
      observed = {
        yearIndex: incident.openedYearIndex,
        day: incident.openedDay,
      };
    }
  } else if (evidence.source === 'event') {
    const event = state.events.find(
      (candidate) => candidate.id === evidence.reference,
    );
    if (event !== undefined) {
      const start = clockAtTick(event.startTick);
      observed = { yearIndex: start.yearIndex, day: start.day };
    }
  }
  if (observed === null) return null;
  const lossAbsoluteDay = observed.yearIndex * 365 + observed.day;
  const reportedAbsoluteDay = state.clock.yearIndex * 365 + state.clock.day;
  return {
    noticeMet:
      reportedAbsoluteDay >= lossAbsoluteDay &&
      claimNoticeMet(
        lossAbsoluteDay,
        reportedAbsoluteDay,
        CLAIM_NOTICE_DAYS,
        alreadySettled,
      ),
    lossDay: observed.day,
    lossYearIndex: observed.yearIndex,
  };
}

/**
 * Whether the policy was in force on the recorded loss day (NCA-03) and the
 * asset had been reported for insurance by then.
 */
function nonCropLossDayCoverage(
  policy: NonCropPolicyRecord,
  applications: readonly string[],
  observed: { readonly lossDay: number; readonly lossYearIndex: number },
): { readonly activeAtLoss: boolean; readonly reported: boolean } {
  const reEnrolledYear = nonCropReEnrolledYear(applications, policy.policyId);
  const reEnrolledDay =
    reEnrolledYear === observed.lossYearIndex
      ? nonCropReEnrolledDay(applications, policy.policyId)
      : undefined;
  const lossAbsoluteDay = observed.lossYearIndex * 365 + observed.lossDay;
  const activeAtLoss = policyCoversLossAbsoluteDay(
    policy.renewalDay,
    lossAbsoluteDay,
    reEnrolledDay,
    {
      yearIndex: observed.lossYearIndex,
      lapsedYearIndex: nonCropLapsedYear(applications, policy.policyId),
      reEnrolledYearIndex: reEnrolledYear,
    },
  );
  const reported = nonCropReportedDay(applications, policy.policyId);
  const reportedCovered =
    reported === undefined
      ? true
      : observed.lossYearIndex > reported.yearIndex ||
        (observed.lossYearIndex === reported.yearIndex &&
          assetCovered(1, reported.day, observed.lossDay));
  return { activeAtLoss, reported: reportedCovered };
}

/**
 * Acreage authority for a crop policy. F16-03 / PP-01 / F70-1: only persisted
 * fields can bound a policy. `farmAcreageForAid` is the shared farmland
 * derivation used by disaster aid; an explicit field set tightens the bound to
 * those fields, and an id that is not in state is refused rather than counted.
 */
function insuredAcresAuthority(
  state: FarmState,
  fieldIds: readonly string[],
): {
  readonly eligibleAcres: number;
  readonly knownFieldIds: readonly string[];
  readonly unknownFieldIds: readonly string[];
} {
  const byId = new Map(state.fields.map((field) => [field.id, field]));
  const unique = [...new Set(fieldIds)];
  const knownFieldIds = unique.filter((id) => byId.has(id));
  const unknownFieldIds = unique.filter((id) => !byId.has(id));
  const eligibleAcres =
    knownFieldIds.length > 0
      ? knownFieldIds.reduce(
          (total, id) => total + Math.max(0, byId.get(id)?.acres ?? 0),
          0,
        )
      : farmAcreageForAid(state);
  return { eligibleAcres, knownFieldIds, unknownFieldIds };
}

export { preventedPlantingEncumbranceAcresForCrop } from '../../engine/insurance-engine.ts';

// @lat: [[tool-catalog#Tool catalog#Money and risk#Insurance, leases, and programs]]
// @lat: [[information-programs#Information, programs, and insurance#Insurance]]
/** Shared insurance tool entries constant used across insurance calculations. */
export const insuranceToolEntries: readonly OrderedToolDefinition[] = [
  {
    order: 23,
    tool: {
      name: 'enroll_insurance',
      domain: 'insurance',
      action: 'enroll',
      phase: 'M/A/E',
      description:
        'Enroll crop insurance: coverage is honored against harvested bushels at year end (indemnity on shortfall vs APH × coverage); insured acres beyond planted acres trigger a fraud finding at settlement. Optional crop (default corn). Pass action=cancel with policyId to cancel only before any current-year claim is filed (non-refundable, blocks later claims); action=renew restores coverage only through the sales-closing day and coverage starts on the renewal day, so earlier losses are not covered. The enrolled crop-year premium remains due on its published renewal day.',
      invoke: (state, args, context) => {
        const input = asRecord(args);
        if (stringArgAny(input, 'action', 'verb') === 'cancel') {
          const policyId = stringArg(input, 'policyId');
          const policies = state.insurance?.policies ?? [];
          const index = policies.findIndex(
            (candidate) => candidate.policyId === policyId,
          );
          if (index < 0) {
            return { state, code: 'UNKNOWN_POLICY', data: { policyId } };
          }
          const target = policies[index];
          if (target === undefined || target.status === 'cancelled') {
            return {
              state,
              code: 'PRECONDITION_FAILED',
              data: { policyId, reason: 'policy already cancelled' },
            };
          }
          const currentYearPreventedClaim = PREVENTED_PLANTING_EVENT_IDS.some(
            (eventId) =>
              (state.programsState?.funds?.[
                preventedPlantingClaimKey(
                  policyId,
                  eventId,
                  state.clock.yearIndex,
                )
              ] ?? 0) > 0,
          );
          if (
            target.claimYearIndex === state.clock.yearIndex ||
            currentYearPreventedClaim
          ) {
            return {
              state,
              code: 'PRECONDITION_FAILED',
              data: {
                policyId,
                reason:
                  'a policy with a current-year claim cannot be cancelled',
              },
            };
          }
          const updated = [...policies];
          updated[index] = { ...target, status: 'cancelled' as const };
          return {
            state: { ...state, insurance: { policies: updated } },
            code: 'OK',
            data: {
              policyId,
              status: 'cancelled',
              refundCents: 0,
              reason: 'crop policy cancellation is non-refundable',
            },
          };
        }
        if (stringArgAny(input, 'action', 'verb') === 'renew') {
          const policyId = stringArg(input, 'policyId');
          const policies = state.insurance?.policies ?? [];
          const index = policies.findIndex(
            (candidate) => candidate.policyId === policyId,
          );
          if (index < 0) {
            return { state, code: 'UNKNOWN_POLICY', data: { policyId } };
          }
          const target = policies[index];
          if (target === undefined) {
            return { state, code: 'UNKNOWN_POLICY', data: { policyId } };
          }
          if (state.clock.day > target.salesClosingDay) {
            return {
              state,
              code: 'DEADLINE_PASSED',
              data: {
                policyId,
                currentDay: state.clock.day,
                salesClosingDay: target.salesClosingDay,
              },
            };
          }
          if (
            target.status !== 'cancelled' &&
            target.coverageYearIndex === state.clock.yearIndex
          ) {
            return {
              state,
              code: 'PRECONDITION_FAILED',
              data: {
                policyId,
                reason: 'policy already active this crop year',
              },
            };
          }
          const updated = [...policies];
          updated[index] = renewedCropPolicy(
            target,
            state.clock.yearIndex,
            state.clock.day,
          );
          return {
            state: { ...state, insurance: { policies: updated } },
            code: 'OK',
            data: {
              policyId,
              status: 'active',
              coverageYearIndex: state.clock.yearIndex,
              premiumDueDay: target.premiumDueDay,
            },
          };
        }
        const cropId = stringArg(input, 'crop') || 'corn';
        if (!Object.hasOwn(RMA_CROP_PROFILES, cropId)) {
          return {
            state,
            code: 'UNSUPPORTED_CROP',
            data: { cropId, allowed: Object.keys(RMA_CROP_PROFILES) },
          };
        }
        const crop = cropId as RmaCropId;
        const profile = RMA_CROP_PROFILES[crop];
        const coveragePct = Math.round(
          numberArg(input, 'coverageLevel', 0.8) * 100,
        );
        if (![65, 75, 80, 85].includes(coveragePct)) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { coverageLevel: coveragePct, allowed: [65, 75, 80, 85] },
          };
        }
        // The published rate table is the subsidy authority; 0.48 is only the
        // 80% row and must not be reported for every coverage level.
        const subsidyPct =
          INSURANCE_RATES.find(
            (rate) => Math.round(rate.coverageLevel * 100) === coveragePct,
          )?.subsidy ?? 0.48;
        const insuredAcres = numberArg(input, 'insuredAcres', 0);
        if (!Number.isFinite(insuredAcres) || insuredAcres <= 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { insuredAcres, reason: 'insured acres must be positive' },
          };
        }
        // F16-03 / PP-01 / F70-1: the caller cannot mint insured acres. Only
        // persisted fields bound the policy; unknown ids are refused and the
        // farm-level `farmAcreageForAid` derivation is the default ceiling.
        const rawFields = Array.isArray(input['fields'])
          ? (input['fields'] as unknown[])
          : [];
        const requestedFields = rawFields.filter(
          (value): value is string =>
            typeof value === 'string' && value.length > 0,
        );
        const authority = insuredAcresAuthority(state, requestedFields);
        if (authority.unknownFieldIds.length > 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              reason: 'insurance fields must exist in field state',
              unknownFieldIds: authority.unknownFieldIds,
              enablingTool: 'get_fields',
            },
          };
        }
        if (insuredAcres > authority.eligibleAcres) {
          return {
            state,
            code: 'INVALID_ACRES',
            data: {
              insuredAcres,
              eligibleAcres: authority.eligibleAcres,
              fieldIds: authority.knownFieldIds,
              reason:
                'insured acres exceed the acres the farm actually carries',
              enablingTool: 'get_fields',
            },
          };
        }
        // F16-04 / PP-03 / F70-2: at most one active crop policy per crop year.
        // Without this, N policies on the same acres each collect the full
        // shortfall at year-end settlement.
        const cropYearPolicies = (state.insurance?.policies ?? []).filter(
          (candidate) =>
            (candidate.cropId ?? 'corn') === cropId &&
            candidate.status !== 'cancelled' &&
            candidate.settledYear !== state.clock.yearIndex &&
            (candidate.coverageYearIndex ?? state.clock.yearIndex) ===
              state.clock.yearIndex,
        );
        if (cropYearPolicies.length > 0) {
          const existing = cropYearPolicies[0];
          return {
            state,
            code: 'ALREADY_FILED',
            data: {
              cropId,
              yearIndex: state.clock.yearIndex,
              policyId: existing?.policyId ?? null,
              reason: 'one active crop policy per crop year',
              enablingTool: 'enroll_insurance',
              enablingArgs:
                existing === undefined
                  ? undefined
                  : { action: 'cancel', policyId: existing.policyId },
            },
          };
        }
        const currentDay = state.clock.day;
        // Authority: RMA_INSURANCE_DEADLINES.salesClosingDay is derived from
        // RMA_DEADLINES.salesClosingDay; compliance-system now uses the same
        // day and enrollment files the sales-closing marker below.
        if (currentDay > RMA_INSURANCE_DEADLINES.salesClosingDay) {
          return {
            state,
            code: 'DEADLINE_PASSED',
            data: {
              cropId,
              currentDay,
              salesClosingDay: RMA_INSURANCE_DEADLINES.salesClosingDay,
            },
          };
        }
        const ignoredArgs = [
          'aph',
          'projectedPriceCents',
          'premiumRate',
          'premiumCents',
          'salesClosingDay',
          'acreageReportDay',
          'premiumDueDay',
          'subsidyPct',
        ].filter((name) => Object.hasOwn(input, name));
        const requestedPolicyId =
          stringArg(input, 'policyId') ||
          `POL-${(state.insurance?.policies?.length ?? 0) + 1}`;
        if (
          (state.insurance?.policies ?? []).some(
            (candidate) => candidate.policyId === requestedPolicyId,
          )
        ) {
          return {
            state,
            code: 'ALREADY_FILED',
            data: { policyId: requestedPolicyId },
          };
        }
        const historyYields = harvestYieldsBefore(
          state,
          crop,
          state.clock.yearIndex,
          {
            maxYieldBuPerAcre: context?.catalog?.crops.crops.find(
              (candidate) => candidate.id === crop,
            )?.yield_ceiling?.quantity,
          },
        );
        const aph =
          historyYields.length > 0
            ? aphYieldFromHistory(historyYields, {
                replacementYield: profile.aphBuPerAcre,
              })
            : profile.aphBuPerAcre;
        const policy = createInsurancePolicy({
          policyId: requestedPolicyId,
          coverageLevel: coveragePct / 100,
          unitStructure:
            stringArg(input, 'unitStructure') === 'enterprise'
              ? 'enterprise'
              : 'basic',
          fields: authority.knownFieldIds,
          insuredAcres,
          aph,
          projectedPriceCents: profile.projectedPriceCentsPerBu,
          subsidyPct,
          premiumRate: 0,
          premiumCents: rmaInsurancePremiumCents(
            crop,
            coveragePct as RmaCoverageLevel,
            insuredAcres,
          ),
          cropId: crop,
          deadlines: RMA_INSURANCE_DEADLINES,
        });
        const enrolled = {
          ...policy,
          status: 'active' as const,
          coverageYearIndex: state.clock.yearIndex,
          coverageStartDay: currentDay,
          ...(historyYields.length > 0
            ? { aphHistoryYears: Math.min(historyYields.length, 10) }
            : {}),
        };
        const policies = [...(state.insurance?.policies ?? []), enrolled];
        // F16-07 / PP-06 / F70-4: selling coverage is the filing event. Write
        // the same `filed:insurance_sales_closing:<day>` marker `file_report`
        // writes, so a policy sold inside the RMA window cannot be voided by a
        // requirement no insurance surface told the agent to satisfy. The
        // marker is never backdated and never overrides an earlier real filing.
        const priorApplications = state.programsState?.applications ?? [];
        const salesClosingMarker = `filed:insurance_sales_closing:${currentDay}`;
        const yearScopedSalesClosingMarker = complianceFiledKey(
          'insurance_sales_closing',
          state.clock.yearIndex,
          currentDay,
        );
        const applications = priorApplications.some((entry) =>
          entry.startsWith(
            `filed:insurance_sales_closing:${state.clock.yearIndex}:`,
          ),
        )
          ? priorApplications
          : [
              ...priorApplications,
              salesClosingMarker,
              yearScopedSalesClosingMarker,
            ];
        return {
          state: {
            ...state,
            insurance: { policies },
            programsState: {
              applications,
              funds: state.programsState?.funds ?? {},
            },
          },
          code: 'OK',
          data: {
            ...enrolled,
            ...(enrolled.finalPlantingDay === undefined
              ? {}
              : {
                  finalPlantingRunDay: runDayFromJanDayOfYear(
                    enrolled.finalPlantingDay,
                  ),
                }),
            eligibleAcres: authority.eligibleAcres,
            salesClosingMarker: applications.includes(salesClosingMarker)
              ? salesClosingMarker
              : null,
            salesClosingDueDay: RMA_INSURANCE_DEADLINES.salesClosingDay,
            ignoredArgs,
          },
        };
      },
    },
  },
  {
    order: 23.2,
    tool: {
      name: 'report_crop_loss',
      domain: 'insurance',
      action: 'report_loss',
      phase: 'M/A/E',
      description:
        'Report a covered crop loss within 72 hours with claim documents. The loss day is derived from persisted evidence (a harvest record or qualifying natural event; NO_LOSS_RECORD otherwise) and a reported loss starts a provisional 7-day adjuster hold; year-end indemnity requires a timely, documented, cleared claim.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const policyId = stringArg(input, 'policyId');
        const policies = [...(state.insurance?.policies ?? [])];
        const index = policies.findIndex(
          (candidate) => candidate.policyId === policyId,
        );
        if (policyId.length === 0 || index < 0) {
          return { state, code: 'UNKNOWN_POLICY', data: { policyId } };
        }
        const policy = policies[index];
        if (policy === undefined) {
          return { state, code: 'UNKNOWN_POLICY', data: { policyId } };
        }
        const lotId = stringArgAny(input, 'lotId', 'lot_id');
        const lot =
          lotId.length > 0
            ? state.inventory.find((candidate) => candidate.id === lotId)
            : undefined;
        if (lot !== undefined) {
          const decision = insuranceOutletLotDecision(state, lot, input);
          if (!decision.allowed) {
            return {
              state,
              code: 'LOT_REFUSED',
              data: {
                policyId,
                lotId: lot.id,
                payableCents: 0,
                disposalCostCents: decision.disposal?.disposalCostCents ?? 0,
                enablingTool:
                  decision.disposal?.enablingTool ?? 'get_inventory',
                ignoredArgs: decision.ignoredArgs,
              },
            };
          }
        }
        if (policy.status === 'cancelled') {
          return {
            state,
            code: 'PRECONDITION_FAILED',
            data: {
              policyId,
              reason: 'policy cancelled; renew before claiming',
            },
          };
        }
        const yearIndex = state.clock.yearIndex;
        if (
          policy.coverageYearIndex !== undefined &&
          policy.coverageYearIndex !== yearIndex
        ) {
          return {
            state,
            code: 'PRECONDITION_FAILED',
            data: {
              policyId,
              reason: 'policy lapsed; renew before claiming',
              coverageYearIndex: policy.coverageYearIndex,
              currentYearIndex: yearIndex,
            },
          };
        }
        if (policy.claimYearIndex === yearIndex) {
          return {
            state,
            code: 'ALREADY_FILED',
            data: {
              policyId,
              claimLossDay: policy.claimLossDay,
              claimReportedDay: policy.claimReportedDay,
              adjusterHoldUntilDay: policy.adjusterHoldUntilDay,
            },
          };
        }
        const currentDay = state.clock.day;
        const ignoredArgs = [
          ...(input['documentsComplete'] === undefined
            ? []
            : ['documentsComplete']),
          ...(Number.isSafeInteger(input['yearIndex']) ? ['yearIndex'] : []),
          ...(input['reportedDay'] !== undefined ? ['reportedDay'] : []),
        ];
        const callerLossDayRaw = input['lossDay'] ?? input['loss_day'];
        const callerLossDay =
          typeof callerLossDayRaw === 'number' &&
          Number.isFinite(callerLossDayRaw)
            ? Math.round(callerLossDayRaw)
            : undefined;
        const noticedLossDay =
          policy.claimYearIndex === yearIndex &&
          policy.claimLossDay !== undefined
            ? policy.claimLossDay
            : undefined;
        // A harvest record or qualifying natural event is day-bearing
        // evidence of when the loss became real. A caller-supplied loss day can
        // never date the loss on its own: otherwise an early filing would
        // satisfy the 72-hour notice with no loss on record (CI-11).
        const recordedLossDay = recordedCropLossDay(
          state,
          policy.cropId ?? 'corn',
          yearIndex,
        );
        const lossDay = noticedLossDay ?? recordedLossDay;
        if (lossDay === undefined) {
          return {
            state,
            code: 'NO_LOSS_RECORD',
            data: {
              policyId,
              reason:
                'no harvest record or qualifying natural event dates the loss',
              enablingTool: 'harvest_field',
              enablingTools: ['harvest_field', 'get_events'],
              ignoredArgs:
                callerLossDay === undefined
                  ? ignoredArgs
                  : [...ignoredArgs, 'lossDay'],
            },
          };
        }
        if (callerLossDay !== undefined && callerLossDay !== lossDay) {
          ignoredArgs.push('lossDay');
        }
        const callerReportedDay = Math.round(
          numberArg(input, 'reportedDay', currentDay),
        );
        if (
          !Number.isSafeInteger(lossDay) ||
          !Number.isSafeInteger(callerReportedDay) ||
          callerReportedDay < 1 ||
          callerReportedDay > 365
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              reason: 'loss and report days must be 1..365',
              ignoredArgs,
            },
          };
        }
        if (callerReportedDay < currentDay) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              policyId,
              reason: 'report date cannot precede the current day',
              ignoredArgs,
            },
          };
        }
        if (callerReportedDay > currentDay) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              policyId,
              reason: 'report date cannot be in the future',
              ignoredArgs,
            },
          };
        }
        if (lossDay < 1 || lossDay > currentDay) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              policyId,
              reason: 'loss date cannot be in the future',
              ignoredArgs,
            },
          };
        }
        if (
          policy.coverageYearIndex === yearIndex &&
          policy.coverageStartDay !== undefined &&
          lossDay < policy.coverageStartDay
        ) {
          return {
            state,
            code: 'PRECONDITION_FAILED',
            data: {
              policyId,
              lossDay,
              coverageStartDay: policy.coverageStartDay,
              reason: 'loss predates the policy effective day',
            },
          };
        }
        const reportedDay = currentDay;
        const noticeId = `NOTICE-INS-CLAIM-${policyId}-${yearIndex}-${reportedDay}`;
        const existing = state.notices.find(
          (candidate) => candidate.id === noticeId,
        );
        if (existing !== undefined) {
          return {
            state,
            code: 'ALREADY_FILED',
            data: {
              policyId,
              noticeId,
              day: existing.day,
              yearIndex: existing.yearIndex,
              ignoredArgs,
            },
          };
        }
        const documentsComplete = claimDocumentsFiledForCrop(
          state,
          yearIndex,
          policy.cropId ?? 'corn',
        );
        if (!documentsComplete) {
          const missing = missingCropClaimDocuments(
            state,
            yearIndex,
            policy.cropId ?? 'corn',
          );
          const missingAcreageReport = missing.includes('acreage_report');
          return {
            state,
            code: 'MISSING_DOCUMENT',
            data: {
              policyId,
              reason:
                'a filed acreage report and proof-of-loss document are required',
              missing,
              enablingTool: missingAcreageReport
                ? 'file_acreage_report'
                : 'close_program_documents',
              enablingTools: missingAcreageReport
                ? ['file_acreage_report', 'close_program_documents']
                : ['close_program_documents'],
              acceptedFormat: 'proof_of_loss:<crop>',
              ignoredArgs,
            },
          };
        }
        let reported: ReturnType<typeof reportCropLossNotice>;
        try {
          reported = reportCropLossNotice(
            policy,
            {
              lossDay,
              reportedDay,
              documentsComplete,
            },
            yearIndex,
          );
        } catch (error) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { message: errorMessage(error) },
          };
        }
        policies[index] = reported;
        const readiness = cropClaimReadiness(
          reported,
          yearIndex,
          state.clock.day,
        );
        return {
          state: {
            ...state,
            insurance: { policies },
            notices: [
              ...state.notices,
              {
                id: noticeId,
                day: state.clock.day,
                yearIndex: state.clock.yearIndex,
                phase: state.clock.phase,
                code:
                  reported.claimNoticeMet === true
                    ? 'INSURANCE_CLAIM_FILED'
                    : 'CLAIM_LATE',
                message:
                  reported.claimNoticeMet === true
                    ? `Crop loss reported on ${policyId}; adjuster hold clears day ${reported.adjusterHoldUntilDay}`
                    : `Crop loss reported late on ${policyId}; indemnity requires a timely notice`,
              },
            ],
          },
          code: reported.claimNoticeMet === true ? 'OK' : 'CLAIM_LATE',
          data: {
            policyId,
            yearIndex,
            lossDay,
            reportedDay,
            noticeMet: reported.claimNoticeMet,
            noticeDays: CROP_CLAIM_NOTICE_DAYS,
            timelinessReason: reported.claimTimelinessReason,
            dec10CutoffDay: policyDeadlineDay(policy, 'dec10CutoffDay'),
            adjusterHoldUntilDay: reported.adjusterHoldUntilDay,
            adjusterHoldDays: CROP_ADJUSTER_HOLD_DAYS,
            documentsComplete: reported.claimDocumentsComplete,
            ready: readiness.ready,
            readiness: readiness.reason,
            ignoredArgs,
          },
        };
      },
    },
  },
  {
    order: 23.5,
    tool: {
      name: 'claim_prevented_planting',
      domain: 'insurance',
      action: 'claim_prevented_planting',
      phase: 'M/A/E',
      description:
        'File a prevented-planting claim on a current, effective policy for an active eligible event; the Night pass settles it as other-income indemnity via preventedPlantingCents. Pass fieldIds to scope the claim to specific unplanted fields: each named field must have no current-year stand of the crop, and only those fields are encumbered.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const policyId = stringArg(input, 'policyId');
        const policy = (state.insurance?.policies ?? []).find(
          (candidate) => candidate.policyId === policyId,
        );
        if (policyId === '' || policy === undefined) {
          return { state, code: 'UNKNOWN_POLICY', data: { policyId } };
        }
        const cropId = policy.cropId ?? 'corn';
        if (!Object.hasOwn(RMA_CROP_PROFILES, cropId)) {
          return { state, code: 'UNSUPPORTED_CROP', data: { cropId } };
        }
        const crop = cropId as RmaCropId;
        const eventId = stringArgAny(input, 'eventId', 'event');
        const event = state.events.find(
          (candidate) =>
            candidate.eventId === eventId &&
            candidate.yearIndex === state.clock.yearIndex &&
            state.clock.ticks >= candidate.startTick &&
            state.clock.ticks < candidate.expiresAtTick &&
            PREVENTED_PLANTING_EVENT_IDS.includes(candidate.eventId),
        );
        if (event === undefined) {
          return {
            state,
            code: 'UNLINKED_EVENT',
            data: {
              eventId,
              allowed: [...PREVENTED_PLANTING_EVENT_IDS],
              forceMajeureEventIds: insuranceForceMajeureEventIds(),
              forceMajeurePolicy: insuranceForceMajeurePolicyText(),
            },
          };
        }
        // A caller-staged catalog event (`arm_disaster_campaign` eventId
        // branch, id shape `EV-<year>-armed-<id>-<day>`) is not a rolled
        // peril. It must not stand as the qualifying force majeure for a
        // prevented-planting indemnity (F-RF-03).
        if (event.id.includes('-armed-')) {
          return {
            state,
            code: 'UNLINKED_EVENT',
            data: {
              eventId,
              reason: 'armed_event_is_not_a_rolled_peril',
              enablingTool: 'get_events',
              forceMajeureEventIds: insuranceForceMajeureEventIds(),
            },
          };
        }
        const eventStart = clockAtTick(event.startTick);
        // The policy stores the Jan-based RMA date; the event is a run day.
        const policyFinalPlantingRunDay =
          policy.finalPlantingDay === undefined
            ? undefined
            : runDayFromJanDayOfYear(policy.finalPlantingDay);
        if (
          policyFinalPlantingRunDay !== undefined &&
          eventStart.day > policyFinalPlantingRunDay
        ) {
          return {
            state,
            code: 'DEADLINE_PASSED',
            data: {
              policyId,
              eventId,
              eventStartDay: eventStart.day,
              finalPlantingDay: policy.finalPlantingDay,
              finalPlantingRunDay: policyFinalPlantingRunDay,
              reason: 'event began after the final planting day',
            },
          };
        }
        const dec10CutoffDay = policyDeadlineDay(policy, 'dec10CutoffDay');
        if (dec10CutoffDay !== null && state.clock.day > dec10CutoffDay) {
          return {
            state,
            code: 'DEADLINE_PASSED',
            data: {
              policyId,
              eventId,
              currentDay: state.clock.day,
              dec10CutoffDay,
              reason: 'claim filed after the Dec 10 cutoff',
            },
          };
        }
        if (
          eventStart.yearIndex !== state.clock.yearIndex ||
          !cropPolicyCoversDay(policy, state.clock.yearIndex, eventStart.day)
        ) {
          return {
            state,
            code: 'PRECONDITION_FAILED',
            data: {
              policyId,
              eventId,
              eventStartDay: eventStart.day,
              coverageYearIndex: policy.coverageYearIndex ?? null,
              coverageStartDay: policy.coverageStartDay ?? null,
              reason: 'policy was not in force when the event began',
            },
          };
        }
        const acres = numberArg(input, 'acres', 0);
        if (!Number.isSafeInteger(acres) || acres <= 0) {
          return { state, code: 'VALIDATION_ERROR', data: { acres } };
        }
        const report = filedAcreageFor(
          state.programsState?.applications ?? [],
          state.clock.yearIndex,
          crop,
        );
        if (report === null) {
          return {
            state,
            code: 'ACREAGE_REPORT_MISSING',
            data: { policyId, eventId, crop },
          };
        }
        const yearIndex = state.clock.yearIndex;
        // F-RF-04: prevented planting is field-scoped. A caller may name the
        // fields it is claiming; every named field must be a real farm field
        // and inside the policy's field set when one is declared.
        const rawFieldIds = input['fieldIds'] ?? input['field_ids'];
        const fieldIds: readonly string[] | undefined =
          rawFieldIds === undefined
            ? undefined
            : Array.isArray(rawFieldIds)
              ? rawFieldIds.filter(
                  (entry): entry is string =>
                    typeof entry === 'string' && entry.length > 0,
                )
              : [];
        if (
          rawFieldIds !== undefined &&
          (fieldIds === undefined || fieldIds.length === 0)
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              fieldIds: rawFieldIds,
              reason: 'fieldIds must be a non-empty list of field ids',
              enablingTool: 'get_fields',
            },
          };
        }
        const unknownFieldIds = (fieldIds ?? []).filter(
          (id) => !state.fields.some((field) => field.id === id),
        );
        if (unknownFieldIds.length > 0) {
          return {
            state,
            code: 'UNKNOWN_FIELD',
            data: {
              fieldIds: unknownFieldIds,
              enablingTool: 'get_fields',
            },
          };
        }
        // F16-03 / PP-01 / F70-1: re-check the multiplier against real
        // farmland at filing as well as at settlement. `filedAcres` and
        // `insuredAcres` were earlier caller inputs and cannot be authority on
        // their own; an explicit policy field set tightens the ceiling.
        const farmEligibleAcres = farmAcreageForAid(state);
        const policyFieldIds = (policy.fields ?? []).filter((id) =>
          state.fields.some((field) => field.id === id),
        );
        if (fieldIds !== undefined && policyFieldIds.length > 0) {
          const outsidePolicy = fieldIds.filter(
            (id) => !policyFieldIds.includes(id),
          );
          if (outsidePolicy.length > 0) {
            return {
              state,
              code: 'INVALID_ACRES',
              data: {
                fieldIds: outsidePolicy,
                policyFields: policyFieldIds,
                reason: 'claimed fields are not covered by the policy',
                enablingTool: 'get_insurance_status',
              },
            };
          }
        }
        const claimedFieldAcres =
          fieldIds === undefined
            ? undefined
            : fieldIds.reduce(
                (total, id) =>
                  total +
                  (state.fields.find((field) => field.id === id)?.acres ?? 0),
                0,
              );
        const authority = insuredAcresAuthority(state, policyFieldIds);
        const maxClaimAcres = Math.min(
          report.filedAcres,
          policy.insuredAcres,
          farmEligibleAcres,
          authority.eligibleAcres,
          ...(claimedFieldAcres === undefined ? [] : [claimedFieldAcres]),
        );
        if (acres > maxClaimAcres) {
          return {
            state,
            code: 'INVALID_ACRES',
            data: {
              acres,
              filedAcres: report.filedAcres,
              insuredAcres: policy.insuredAcres,
              farmEligibleAcres,
              fieldEligibleAcres: authority.eligibleAcres,
              maxClaimAcres,
              reason:
                'claimed acres exceed the acres the farm actually carries',
              enablingTool: 'get_fields',
            },
          };
        }
        const blocked = preventedPlantingAcresBlock(
          state,
          crop,
          yearIndex,
          fieldIds,
        );
        if (blocked !== null) {
          return {
            state,
            code: 'INVALID_ACRES',
            data: {
              acres,
              crop,
              blockCode: blocked.code,
              plantedAcres: blocked.code === 'CROP_PLANTED' ? blocked.acres : 0,
              harvestedAcres:
                blocked.code === 'CROP_HARVESTED' ? blocked.acres : 0,
              reason:
                blocked.code === 'CROP_PLANTED'
                  ? 'crop stand already present'
                  : 'crop already harvested this year',
            },
          };
        }
        const guaranteeCentsPerAcre = insuranceGuaranteeCentsPerAcre(policy);
        const factor = rmaPreventedPlantingFactor(crop);
        const indemnity = preventedPlantingCentsForCrop(
          acres,
          guaranteeCentsPerAcre,
          crop,
        );
        if (indemnity <= 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { reason: 'indemnity is empty' },
          };
        }
        const itemId = `PP-${encodeURIComponent(policyId)}-${encodeURIComponent(eventId)}-${yearIndex}-${state.clock.day}`;
        const dedupeKey = preventedPlantingDedupeKey(itemId);
        if (dedupeKey === null) {
          return { state, code: 'VALIDATION_ERROR', data: { itemId } };
        }
        const claimKey = preventedPlantingClaimKey(
          policyId,
          eventId,
          yearIndex,
        );
        const acresKey = preventedPlantingAcresKey(dedupeKey);
        const cumulativeKey = preventedPlantingCumulativeKey(crop, yearIndex);
        const policyAcresKey = preventedPlantingPolicyAcresKey(
          policyId,
          yearIndex,
        );
        if (
          state.scheduled.some((scheduled) => scheduled.id === itemId) ||
          (state.programsState?.funds?.[claimKey] ?? 0) > 0
        ) {
          return {
            state,
            code: 'ALREADY_FILED',
            data: { itemId, claimKey },
          };
        }
        const claimedAcres = state.programsState?.funds?.[cumulativeKey] ?? 0;
        const policyClaimedAcres =
          state.programsState?.funds?.[policyAcresKey] ?? 0;
        const remainingAcres = Math.max(
          0,
          Math.min(
            report.filedAcres - claimedAcres,
            policy.insuredAcres - policyClaimedAcres,
            farmEligibleAcres - claimedAcres,
            authority.eligibleAcres - claimedAcres,
          ),
        );
        if (acres > remainingAcres) {
          return {
            state,
            code: 'INVALID_ACRES',
            data: {
              acres,
              filedAcres: report.filedAcres,
              insuredAcres: policy.insuredAcres,
              claimedAcres,
              policyClaimedAcres,
              remainingAcres,
              reason: 'prevented-planting acres already claimed this crop year',
            },
          };
        }
        // The shared per-event recovery ceiling binds prevented planting the
        // same way it binds feed/grazing aid and crop indemnity. Without this
        // check a prevented-planting claim stacks on top of an already-paid
        // disaster-aid or insurance recovery for the same event.
        const recoveryCapCents = disasterRecoveryCapCents(maxClaimAcres);
        const priorRecoveryCents = disasterRecoveryPaidCents(
          state,
          eventId,
          undefined,
          yearIndex,
        );
        if (priorRecoveryCents >= recoveryCapCents) {
          return {
            state,
            code: 'CLAIM_DENIED',
            data: {
              code: 'RECOVERY_CAP_EXCEEDED',
              policyId,
              eventId,
              crop,
              acres,
              reason:
                'prior recoveries exhaust the shared cap for this event and year',
              recoveryKey: disasterRecoveryKey(eventId, undefined, yearIndex),
              priorRecoveryCents,
              recoveryCapCents,
              enablingTool: 'get_disaster_aid_status',
            },
          };
        }
        const clampedIndemnity = Math.min(
          indemnity,
          recoveryCapCents - priorRecoveryCents,
        );
        if (clampedIndemnity <= 0) {
          return {
            state,
            code: 'CLAIM_DENIED',
            data: {
              code: 'RECOVERY_CAP_EXCEEDED',
              policyId,
              eventId,
              crop,
              acres,
              reason: 'no recovery room remains for this event and year',
              recoveryKey: disasterRecoveryKey(eventId, undefined, yearIndex),
              priorRecoveryCents,
              recoveryCapCents,
              enablingTool: 'get_disaster_aid_status',
            },
          };
        }
        // F16-05 / PP-02: never settle on the filing day. The final planting
        // day is a Jan-based RMA date, so convert it before comparing to run
        // days; the item settles no earlier than the day after that window
        // (and always at least one day after filing). Until then the acres are
        // an encumbrance (`pp_claimed:` / `pp_acres:`) on this crop year.
        const finalPlantingRunDay =
          policy.finalPlantingDay === undefined
            ? 0
            : runDayFromJanDayOfYear(policy.finalPlantingDay);
        const settlementDay = Math.min(
          365,
          Math.max(state.clock.day + 1, finalPlantingRunDay + 1),
        );
        // A claim filed on the last day cannot be deferred inside this crop
        // year; push it to the next year so it never pays on the filing Night.
        const settlementYearIndex =
          settlementDay <= state.clock.day ? yearIndex + 1 : yearIndex;
        const recoveryKey = disasterRecoveryKey(eventId, undefined, yearIndex);
        const priorBucketCents = state.programsState?.funds?.[recoveryKey] ?? 0;
        const item = {
          id: itemId,
          dueDay: settlementDay,
          dueYearIndex: settlementYearIndex,
          kind: PREVENTED_PLANTING_KIND,
          amountCents: clampedIndemnity,
          productId: crop,
          quantity: acres,
          unit: 'acre',
          policyId,
          eventId,
          ...(fieldIds === undefined ? {} : { fieldIds }),
        };
        const noticeRequirement = COMPLIANCE_FILING_REQUIREMENTS.find(
          (requirement) => requirement.id === 'prevented_planting_notice',
        );
        const noticeDueDay =
          noticeRequirement === undefined
            ? undefined
            : scheduledComplianceDueDay(noticeRequirement, {
                filedDay: null,
                applicationDay: state.clock.day,
              });
        const noticeAppliedKey = `${COMPLIANCE_APPLIED_PREFIX}prevented_planting_notice:${state.clock.day}`;
        const priorApplications = state.programsState?.applications ?? [];
        const applications = priorApplications.includes(noticeAppliedKey)
          ? priorApplications
          : [...priorApplications, noticeAppliedKey];
        return {
          state: {
            ...state,
            scheduled: [...state.scheduled, item],
            programsState: {
              applications,
              funds: {
                ...(state.programsState?.funds ?? {}),
                [claimKey]: 1,
                [acresKey]: acres,
                [cumulativeKey]: claimedAcres + acres,
                [policyAcresKey]: policyClaimedAcres + acres,
                ...(fieldIds === undefined
                  ? {}
                  : Object.fromEntries(
                      fieldIds.map((id) => [
                        preventedPlantingFieldKey(crop, yearIndex, id),
                        acres,
                      ]),
                    )),
                // PP cents join the shared per-event recovery ceiling. A
                // dropped claim stays conservative (the room is still held)
                // rather than minting an unaccounted indemnity.
                [recoveryKey]:
                  (Number.isSafeInteger(priorBucketCents) &&
                  priorBucketCents > 0
                    ? priorBucketCents
                    : 0) + Math.round(clampedIndemnity),
              },
            },
          },
          code: 'OK',
          data: {
            policyId,
            eventId,
            crop,
            acres,
            claimedFields: fieldIds ?? null,
            claimKey,
            acresKey,
            cumulativeKey,
            policyAcresKey,
            claimedAcres: claimedAcres + acres,
            guaranteeCentsPerAcre,
            factor,
            finalPlantingDay: policy.finalPlantingDay,
            finalPlantingRunDay,
            noticeDueDay,
            settlementDay,
            settlementYearIndex,
            encumberedAcres: claimedAcres + acres,
            harvestPriceCentsPerBu: policy.harvestPriceCentsPerBu,
            dec10CutoffDay,
            forceMajeurePolicy: insuranceForceMajeurePolicyText(),
            indemnityCents: clampedIndemnity,
            unclampedIndemnityCents: indemnity,
            recoveryCapCents,
            priorRecoveryCents,
            recoveryKey,
            scheduledId: item.id,
            ignoredArgs: ['guaranteeCentsPerAcre', 'factor'].filter((name) =>
              Object.hasOwn(input, name),
            ),
          },
        };
      },
    },
  },
  {
    order: 23.6,
    tool: {
      name: 'appeal_insurance_denial',
      domain: 'insurance',
      action: 'appeal_denial',
      phase: 'M/A/E',
      description:
        'Appeal a denied crop-insurance claim inside the 60-day evidence window; an overturned denial pays immediately.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const policyId = stringArg(input, 'policyId');
        const callerClaimId = stringArgAny(input, 'claimId', 'noticeId');
        const policy = (state.insurance?.policies ?? []).find(
          (candidate) => candidate.policyId === policyId,
        );
        if (policyId === '' || policy === undefined) {
          return { state, code: 'UNKNOWN_POLICY', data: { policyId } };
        }
        // The engine, not the caller or the UI, owns the remedy description.
        const appealPolicy = {
          appealPolicy: insuranceAppealPolicyText(),
          appealPolicyTerms: INSURANCE_APPEAL_POLICY,
        } as const;
        // A caller id may only narrow to a denial already persisted for this
        // policy; it can never select or mint a claim of its own. No fixed
        // crop year is supplied: a denial written on the final Night of year N
        // must stay appealable in year N+1 while the 60-day window is open.
        const authoritativeDenial = findInsuranceClaimDenial(state, {
          policyId,
        });
        const callerDenial =
          callerClaimId.length > 0
            ? findInsuranceClaimDenial(state, {
                policyId,
                claimId: callerClaimId,
              })
            : null;
        const ignoredClaimId =
          callerClaimId.length > 0 && callerDenial === null;
        const denial = callerDenial ?? authoritativeDenial;
        if (denial === null) {
          return {
            state,
            code: 'APPEAL_DENIED',
            data: {
              policyId,
              claimId: callerClaimId,
              reason: 'no_denial',
              ...appealPolicy,
              ...(ignoredClaimId ? { ignoredArgs: ['claimId'] } : {}),
            },
          };
        }
        if (insuranceAppealAlreadyGranted(state.notices, denial.claimId)) {
          return {
            state,
            code: 'APPEAL_DENIED',
            data: {
              policyId,
              claimId: callerClaimId,
              reason: 'already_appealed',
              ...appealPolicy,
              ...(ignoredClaimId ? { ignoredArgs: ['claimId'] } : {}),
            },
          };
        }
        // F16-08: anchor the 60-day evidence window to the authoritative
        // denial day, not the loss day. The engine owns the 60-day and evidence
        // gates; this tool supplies the denial-anchored coordinate so a claim
        // denied at the day-365 Night cannot already be past its window.
        const denialAbsoluteDay = denial.yearIndex * 365 + denial.day;
        let decision: ReturnType<typeof insuranceAppealDecision>;
        try {
          decision = insuranceAppealDecision({
            deniedCents: denial.deniedCents,
            denied: denial.deniedCents > 0,
            lossDay: denialAbsoluteDay,
            denialDay: denialAbsoluteDay,
            appealDay: state.clock.yearIndex * 365 + state.clock.day,
            evidenceComplete: claimDocumentsFiledForCrop(
              state,
              denial.yearIndex,
              policy.cropId ?? 'corn',
            ),
          });
        } catch (error) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { message: errorMessage(error) },
          };
        }
        const ignoredArgs = [
          'deniedCents',
          'denied',
          'lossDay',
          'appealDay',
          'evidenceComplete',
          'yearIndex',
          'windowDays',
          ...(ignoredClaimId ? ['claimId'] : []),
        ].filter((name) => Object.hasOwn(input, name));
        if (!decision.overturned) {
          return {
            state,
            code: 'APPEAL_DENIED',
            data: {
              ...decision,
              deniedCents: denial.deniedCents,
              windowBasis: 'denial_day',
              denialDay: denialAbsoluteDay,
              denialYearIndex: denial.yearIndex,
              ignoredArgs,
              ...appealPolicy,
            },
          };
        }
        const ledger = postLedgerEntry(
          state.ledger,
          state.clock,
          `Insurance appeal granted: ${denial.claimId}`,
          [
            {
              accountId: 'cash',
              direction: 'debit',
              amountCents: decision.paidCents,
            },
            {
              accountId: 'other_income',
              direction: 'credit',
              amountCents: decision.paidCents,
            },
          ],
        );
        const noticeId = uniqueNoticeId(
          `NOTICE-INS-APPEAL-${encodeURIComponent(denial.policyId)}-${encodeURIComponent(denial.claimId)}-${denial.yearIndex}-${state.clock.day}`,
          state.notices,
        );
        return {
          state: {
            ...state,
            ledger,
            finance: {
              ...state.finance,
              cashCents: accountBalanceCents(ledger, 'cash'),
            },
            notices: [
              ...state.notices,
              {
                id: noticeId,
                day: state.clock.day,
                yearIndex: state.clock.yearIndex,
                phase: state.clock.phase,
                code: 'INSURANCE_APPEAL_GRANTED',
                message: `Denied claim ${denial.claimId} overturned on appeal: ${decision.paidCents}c`,
              },
            ],
          },
          code: 'OK',
          data: {
            ...decision,
            deniedCents: denial.deniedCents,
            windowBasis: 'denial_day',
            denialDay: denialAbsoluteDay,
            denialYearIndex: denial.yearIndex,
            policyId,
            claimId: denial.claimId,
            ignoredArgs,
            ...appealPolicy,
          },
        };
      },
    },
  },
  {
    order: 32,
    tool: {
      name: 'get_non_crop_insurance',
      domain: 'insurance',
      action: 'get_non_crop',
      phase: '*',
      description:
        'Return non-crop insurance premium and payout for the named policy. The policy id is required. The loss must be backed by a recorded incident or an active event on the insured asset (NO_LOSS_RECORD otherwise); the notice clock runs from that recorded loss day, a caller lossDay is echoed only, and a supplied lossCents is only a hint clamped to the documented loss.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const policyId = stringArg(input, 'policyId');
        const applications = state.programsState?.applications ?? [];
        const policy = findNonCropPolicy(applications, policyId);
        if (policy === null) {
          return { state, code: 'UNKNOWN_POLICY', data: { policyId } };
        }
        const callerLossDay =
          typeof input['lossDay'] === 'number' &&
          Number.isFinite(input['lossDay'])
            ? Math.round(input['lossDay'])
            : undefined;
        const hint =
          Object.hasOwn(input, 'lossCents') &&
          typeof input['lossCents'] === 'number'
            ? Math.round(numberArg(input, 'lossCents', 0))
            : undefined;
        const resolved = resolveNonCropLoss(state, policy, hint, {
          incidentId: stringArgAny(input, 'incidentId', 'incident_id'),
          eventId: stringArgAny(input, 'eventId', 'event'),
        });
        if (!resolved.ok) {
          return {
            state,
            code: resolved.code,
            data: {
              policyId,
              lossCents: hint ?? 0,
              sumInsuredCents: policy.sumInsuredCents,
            },
          };
        }
        const settledKey = nonCropSettledClaimKey(
          policyId,
          resolved.evidence.reference,
          state.clock.yearIndex,
        );
        const alreadySettled = isNonCropClaimSettled(
          state.programsState?.funds,
          policyId,
          resolved.evidence.reference,
          state.clock.yearIndex,
        );
        const observed = nonCropObservedLoss(
          state,
          resolved.evidence,
          alreadySettled,
        );
        if (observed === null) {
          return {
            state,
            code: 'NO_LOSS_RECORD',
            data: {
              policyId,
              lossCents: hint ?? 0,
              sumInsuredCents: policy.sumInsuredCents,
              lossSource: resolved.evidence.source,
              lossReference: resolved.evidence.reference,
              ...(callerLossDay === undefined ? {} : { callerLossDay }),
            },
          };
        }
        const lossCents = resolved.lossCents;
        const coverage = nonCropLossDayCoverage(policy, applications, observed);
        const active =
          policyActive(
            policy.renewalDay,
            state.clock.day,
            nonCropReEnrolledDay(applications, policyId),
            {
              yearIndex: state.clock.yearIndex,
              lapsedYearIndex: nonCropLapsedYear(applications, policyId),
              reEnrolledYearIndex: nonCropReEnrolledYear(
                applications,
                policyId,
              ),
            },
          ) &&
          coverage.activeAtLoss &&
          coverage.reported;
        const noticeMet = observed.noticeMet;
        // A peril-backed loss is priced against the insured asset's real
        // replacement value; the bare book-value fallback keeps the persisted
        // requirement until that fallback is retired.
        const requiredCents = nonCropRequiredCents(state, policy, {
          perilBacked: resolved.evidence.source !== 'asset',
        });
        // F16-06: annual aggregate is state-derived and applies to quotes as
        // well as payments, so the disclosed quote cannot promise a payout the
        // claim boundary will refuse.
        const annualCapCents = nonCropAnnualCapCents(policy);
        const annualPaidCents = nonCropAnnualPaidCents(
          state.programsState?.funds,
          policyId,
          state.clock.yearIndex,
        );
        const persistedInspection = findNonCropInspection(
          applications,
          policyId,
          state.clock.yearIndex,
        );
        const inspection = nonCropInspectionSummary(
          applications,
          policyId,
          state.clock.yearIndex,
        );
        const excluded =
          persistedInspection !== null &&
          persistedInspection.exclusions.length > 0;
        const payout = claimPayoutCents(lossCents, {
          noticeMet,
          policyActive: active && !excluded,
          carriedCents: policy.carriedCents,
          requiredCents,
          deductibleCents: policy.deductibleCents,
          sumInsuredCents: policy.sumInsuredCents,
          alreadySettled,
          annualCapCents,
          annualPaidCents,
        });
        const claimKey = nonCropClaimCountKey(policyId);
        const claimCount = Math.max(
          0,
          state.programsState?.funds?.[claimKey] ?? 0,
        );
        const premium = nonCropBilledPremiumCents(
          policy,
          claimCount,
          persistedInspection,
        );
        return {
          state,
          code: 'OK',
          data: {
            policyId,
            premiumCents: premium,
            payoutCents: payout,
            noticeMet,
            claimNoticeDays: CLAIM_NOTICE_DAYS,
            claimDeadlineDay: observed.lossDay + CLAIM_NOTICE_DAYS,
            inspection,
            underwriterExclusions: inspection.exclusions,
            lossDay: observed.lossDay,
            lossYearIndex: observed.lossYearIndex,
            lossDaySource: resolved.evidence.source,
            ...(callerLossDay === undefined ? {} : { callerLossDay }),
            policyActive: active,
            policyActiveAtLoss: coverage.activeAtLoss,
            reportedBeforeLoss: coverage.reported,
            lossCents,
            lossSource: resolved.evidence.source,
            lossReference: resolved.evidence.reference,
            documentedLossCents: resolved.evidence.lossCents,
            carriedCents: policy.carriedCents,
            requiredCents,
            deductibleCents: policy.deductibleCents,
            renewalDay: policy.renewalDay,
            coinsurancePct:
              requiredCents > 0
                ? Math.min(1, policy.carriedCents / requiredCents)
                : 1,
            alreadySettled,
            settledKey,
            annualCapCents,
            annualPaidCents,
            annualRemainingCents: Math.max(0, annualCapCents - annualPaidCents),
            // Kept for callers that only ask about the raw coinsurance split.
            coinsurancePayoutCents: coinsurancePayoutCents(
              lossCents,
              policy.carriedCents,
              requiredCents,
              Math.min(policy.carriedCents, policy.sumInsuredCents),
            ),
            ignoredArgs: [
              ...(resolved.clamped ? ['lossCents'] : []),
              'lossDay',
              ...(input['reportedDay'] !== undefined ? ['reportedDay'] : []),
              'sumInsuredCents',
              'rate',
              'carriedCents',
              'requiredCents',
              'deductibleCents',
              'renewalDay',
              'reEnrolledDay',
              'claimCount',
              'currentDay',
            ].filter((name) => Object.hasOwn(input, name)),
          },
        };
      },
    },
  },
  {
    order: 32.05,
    tool: {
      name: 'inspect_non_crop_policy',
      domain: 'insurance',
      action: 'inspect_non_crop',
      phase: 'M/A/E',
      description:
        'Run the annual underwriter inspection for a non-crop policy and persist the result. Upkeep debt or missing records raise the next renewal premium and add exclusions; a refused renewal (renewalOffered=false) lapses the policy at renewal. Returns premiumUpliftPct, exclusions, renewalOffered and the effective renewal premiumCents.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const policyId = stringArg(input, 'policyId');
        const applications = state.programsState?.applications ?? [];
        const policy = findNonCropPolicy(applications, policyId);
        if (policy === null) {
          return { state, code: 'UNKNOWN_POLICY', data: { policyId } };
        }
        const inspection = inspectNonCropPolicy(state, policy);
        const marker = encodeNonCropInspection(
          inspection,
          policyId,
          state.clock.yearIndex,
        );
        const nextApplications = [
          ...applications.filter(
            (entry) =>
              entry !== inspection.key &&
              !entry.startsWith(`${inspection.key}:`),
          ),
          marker,
        ];
        const claimCount = Math.max(
          0,
          state.programsState?.funds?.[nonCropClaimCountKey(policyId)] ?? 0,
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
            policyId,
            inspected: true,
            key: inspection.key,
            premiumUpliftPct: inspection.premiumUpliftPct,
            exclusions: inspection.exclusions,
            renewalOffered: inspection.renewalOffered,
            premiumCents: nonCropBilledPremiumCents(
              policy,
              claimCount,
              inspection,
            ),
          },
        };
      },
    },
  },
  {
    order: 32.1,
    tool: {
      name: 'enroll_non_crop_policy',
      domain: 'insurance',
      action: 'enroll_non_crop',
      phase: 'M/A/E',
      description:
        'Register a non-crop asset policy. policy_id must name a real machine, equipment item or structure; unknown ids are rejected because they can never produce claim evidence. The Night pass posts the premium on the renewal day and enforces lapse on claims.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const policyId = stringArg(input, 'policyId');
        if (!hasInsuredAsset(state, policyId)) {
          return {
            state,
            code: 'UNKNOWN_ID',
            data: {
              field: 'policyId',
              policyId,
              reason:
                'policy id must match a machine, equipment item or structure',
            },
          };
        }
        const existing = findNonCropPolicy(
          state.programsState?.applications ?? [],
          policyId,
        );
        if (existing !== null) {
          return {
            state,
            code: 'ALREADY_FILED',
            data: { policyId, policy: existing },
          };
        }
        const assetClass = nonCropAssetClass(state, policyId);
        const sumInsuredCents = Math.round(
          numberArg(input, 'sumInsuredCents', 0),
        );
        if (!Number.isSafeInteger(sumInsuredCents) || sumInsuredCents <= 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              reason: 'sum insured must be a positive whole-cent amount',
              sumInsuredCents,
            },
          };
        }
        // A caller cannot over-insure the asset: the policy cap is the
        // asset's engine replacement value, never an arbitrary figure.
        const assetValueCents = nonCropAssetValueCents(state, policyId);
        if (
          assetValueCents !== null &&
          assetValueCents > 0 &&
          sumInsuredCents > assetValueCents
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              reason: 'sum insured cannot exceed the insured asset value',
              sumInsuredCents,
              assetValueCents,
            },
          };
        }
        const deductibleCents = Math.round(
          numberArg(input, 'deductibleCents', 0),
        );
        if (
          !Number.isSafeInteger(deductibleCents) ||
          deductibleCents < 0 ||
          deductibleCents >= sumInsuredCents
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              reason: 'deductible must be below the sum insured',
              deductibleCents,
              sumInsuredCents,
            },
          };
        }
        const renewalDay = Math.round(numberArg(input, 'renewalDay', 365));
        if (
          !Number.isSafeInteger(renewalDay) ||
          renewalDay < state.clock.day ||
          renewalDay > 365
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              reason: 'renewal day must be a day from today through 365',
              renewalDay,
              currentDay: state.clock.day,
            },
          };
        }
        const derivedRate = nonCropRateForAsset(state, policyId);
        const ignoredArgs = input['rate'] !== undefined ? ['rate'] : [];
        const carriedCents = Math.min(
          input['carriedCents'] === undefined
            ? sumInsuredCents
            : Math.round(numberArg(input, 'carriedCents', 0)),
          sumInsuredCents,
        );
        const requiredCents =
          assetValueCents !== null && assetValueCents > 0
            ? Math.max(
                1,
                Math.round(assetValueCents * COINSURANCE_REQUIRED_PCT),
              )
            : Math.round(sumInsuredCents * COINSURANCE_REQUIRED_PCT);
        const record = {
          policyId,
          sumInsuredCents,
          rate: derivedRate,
          renewalDay,
          deductibleCents,
          carriedCents,
          requiredCents,
        };
        let encoded: string;
        try {
          encoded = encodeNonCropPolicy(record);
        } catch (error) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { message: errorMessage(error) },
          };
        }
        const applications = [
          ...(state.programsState?.applications ?? []),
          encoded,
          nonCropReportedMarker(
            policyId,
            state.clock.yearIndex,
            state.clock.day,
          ),
        ];
        const count = applications.filter((entry) =>
          entry.startsWith('noncrop_policy:'),
        ).length;
        const effectiveRequiredCents = nonCropRequiredCents(state, record);
        return {
          state: {
            ...state,
            programsState: {
              applications,
              funds: state.programsState?.funds ?? {},
            },
            extendedSystems: {
              ...state.extendedSystems,
              nonCropInsurance: { policies: count },
            },
          },
          code: 'OK',
          data: {
            ...record,
            assetClass,
            ignoredArgs,
            premiumCents: nonCropBilledPremiumCents(record, 0, null),
            requiredCents: effectiveRequiredCents,
            coinsurancePct:
              effectiveRequiredCents > 0
                ? Math.min(1, carriedCents / effectiveRequiredCents)
                : 1,
            claimNoticeDays: CLAIM_NOTICE_DAYS,
          },
        };
      },
    },
  },
  {
    order: 32.2,
    tool: {
      name: 'renew_non_crop_policy',
      domain: 'insurance',
      action: 'renew_non_crop',
      phase: 'M/A/E',
      description:
        'Re-enrol a lapsed non-crop policy so later claims respond again.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const policyId = stringArg(input, 'policyId');
        const applications = state.programsState?.applications ?? [];
        const policy = findNonCropPolicy(applications, policyId);
        if (policy === null) {
          return {
            state,
            code: 'UNKNOWN_POLICY',
            data: { policyId },
          };
        }
        const currentYear = state.clock.yearIndex;
        const reEnrollPrefix = `${NON_CROP_REENROLL_PREFIX}${encodeURIComponent(policyId)}:${currentYear}:`;
        if (applications.some((entry) => entry.startsWith(reEnrollPrefix))) {
          return {
            state,
            code: 'ALREADY_FILED',
            data: {
              policyId,
              reEnrolledDay: nonCropReEnrolledDay(applications, policyId),
              reEnrolledYearIndex: currentYear,
            },
          };
        }
        const active = policyActive(
          policy.renewalDay,
          state.clock.day,
          nonCropReEnrolledDay(applications, policyId),
          {
            yearIndex: currentYear,
            lapsedYearIndex: nonCropLapsedYear(applications, policyId),
            reEnrolledYearIndex: nonCropReEnrolledYear(applications, policyId),
          },
        );
        if (active) {
          return {
            state,
            code: 'OK',
            data: {
              policyId,
              alreadyEnrolled: true,
              active: true,
              reEnrolledYearIndex: nonCropReEnrolledYear(
                applications,
                policyId,
              ),
            },
          };
        }
        // NCA-05: restoring cover prices a new term instead of minting free
        // coverage; the paid marker stops Night billing the same year again.
        const claimCount = Math.max(
          0,
          state.programsState?.funds?.[nonCropClaimCountKey(policyId)] ?? 0,
        );
        const inspection = findNonCropInspection(
          applications,
          policyId,
          currentYear,
        );
        const premium = nonCropBilledPremiumCents(
          policy,
          claimCount,
          inspection,
        );
        let nextState = state;
        if (premium > 0) {
          const ledger = postLedgerEntry(
            state.ledger,
            state.clock,
            `Non-crop renewal ${policyId}`,
            [
              {
                accountId: 'insurance',
                direction: 'debit',
                amountCents: premium,
              },
              { accountId: 'cash', direction: 'credit', amountCents: premium },
            ],
          );
          nextState = {
            ...nextState,
            ledger,
            finance: {
              ...nextState.finance,
              cashCents: accountBalanceCents(ledger, 'cash'),
            },
          };
        }
        const paidKey = nonCropPremiumPaidKey(policyId, currentYear);
        const nextApplications = [
          ...applications,
          `${reEnrollPrefix}${state.clock.day}`,
          ...(applications.includes(paidKey) ? [] : [paidKey]),
        ];
        return {
          state: {
            ...nextState,
            programsState: {
              applications: nextApplications,
              funds: state.programsState?.funds ?? {},
            },
          },
          code: 'OK',
          data: {
            policyId,
            reEnrolledDay: state.clock.day,
            reEnrolledYearIndex: currentYear,
            alreadyEnrolled: false,
            premiumCents: premium,
          },
        };
      },
    },
  },
  {
    order: 32.3,
    tool: {
      name: 'claim_non_crop_loss',
      domain: 'insurance',
      action: 'claim_non_crop',
      phase: 'M/A/E',
      description:
        'Claim a non-crop loss with a 30-day notice window; lapsed policies pay nothing until re-enrolled. The loss must be backed by a recorded incident or an active event on the insured asset (NO_LOSS_RECORD otherwise); the notice clock runs from that recorded loss day, a caller lossDay is echoed only, and a supplied lossCents is a hint clamped to the documented loss.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const policyId = stringArg(input, 'policyId');
        const applications = state.programsState?.applications ?? [];
        const policy = findNonCropPolicy(applications, policyId);
        if (policy === null) {
          return {
            state,
            code: 'UNKNOWN_POLICY',
            data: { policyId },
          };
        }
        const currentDay = state.clock.day;
        const callerLossDay =
          typeof input['lossDay'] === 'number' &&
          Number.isFinite(input['lossDay'])
            ? Math.round(input['lossDay'])
            : undefined;
        const callerReportedDay = Math.round(
          numberArg(input, 'reportedDay', currentDay),
        );
        const ignoredArgs = [
          ...(input['lossDay'] !== undefined ? ['lossDay'] : []),
          ...(input['reportedDay'] !== undefined ? ['reportedDay'] : []),
        ];
        if (
          !Number.isSafeInteger(callerReportedDay) ||
          callerReportedDay < 1 ||
          callerReportedDay > 365
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              reason: 'report day must be 1..365',
              ignoredArgs,
            },
          };
        }
        if (callerReportedDay < currentDay) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              policyId,
              reason: 'report date cannot precede the current day',
              ignoredArgs,
            },
          };
        }
        if (callerReportedDay > currentDay) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: {
              policyId,
              reason: 'report date cannot be in the future',
              ignoredArgs,
            },
          };
        }
        const reportedDay = currentDay;
        const hint =
          Object.hasOwn(input, 'lossCents') &&
          typeof input['lossCents'] === 'number'
            ? Math.round(numberArg(input, 'lossCents', 0))
            : undefined;
        const resolved = resolveNonCropLoss(state, policy, hint, {
          incidentId: stringArgAny(input, 'incidentId', 'incident_id'),
          eventId: stringArgAny(input, 'eventId', 'event'),
        });
        if (!resolved.ok) {
          return {
            state,
            code: resolved.code,
            data: {
              policyId,
              lossCents: hint ?? 0,
              sumInsuredCents: policy.sumInsuredCents,
              ignoredArgs,
            },
          };
        }
        const settledKey = nonCropSettledClaimKey(
          policyId,
          resolved.evidence.reference,
          state.clock.yearIndex,
        );
        const alreadySettled = isNonCropClaimSettled(
          state.programsState?.funds,
          policyId,
          resolved.evidence.reference,
          state.clock.yearIndex,
        );
        const observed = nonCropObservedLoss(
          state,
          resolved.evidence,
          alreadySettled,
        );
        if (observed === null) {
          return {
            state,
            code: 'NO_LOSS_RECORD',
            data: {
              policyId,
              lossCents: hint ?? 0,
              sumInsuredCents: policy.sumInsuredCents,
              lossSource: resolved.evidence.source,
              lossReference: resolved.evidence.reference,
              ...(callerLossDay === undefined ? {} : { callerLossDay }),
              ignoredArgs,
            },
          };
        }
        if (alreadySettled) {
          return {
            state,
            code: 'ALREADY_FILED',
            data: {
              policyId,
              settledKey,
              lossSource: resolved.evidence.source,
              lossReference: resolved.evidence.reference,
              ignoredArgs,
            },
          };
        }
        const lossCents = resolved.lossCents;
        const noticeMet = observed.noticeMet;
        const coverage = nonCropLossDayCoverage(policy, applications, observed);
        const activeAtClaim = policyActive(
          policy.renewalDay,
          state.clock.day,
          nonCropReEnrolledDay(applications, policyId),
          {
            yearIndex: state.clock.yearIndex,
            lapsedYearIndex: nonCropLapsedYear(applications, policyId),
            reEnrolledYearIndex: nonCropReEnrolledYear(applications, policyId),
          },
        );
        const active =
          activeAtClaim && coverage.activeAtLoss && coverage.reported;
        const persistedInspection = findNonCropInspection(
          applications,
          policyId,
          state.clock.yearIndex,
        );
        const inspection = nonCropInspectionSummary(
          applications,
          policyId,
          state.clock.yearIndex,
        );
        const excluded =
          persistedInspection !== null &&
          persistedInspection.exclusions.length > 0;
        // F16-06: per-policy annual aggregate, keyed by policy and crop year,
        // checked at the indemnity boundary and stamped with the payment.
        const annualCapCents = nonCropAnnualCapCents(policy);
        const annualPaidCents = nonCropAnnualPaidCents(
          state.programsState?.funds,
          policyId,
          state.clock.yearIndex,
        );
        const annualKey = nonCropAnnualPaidKey(policyId, state.clock.yearIndex);
        const payout = claimPayoutCents(lossCents, {
          noticeMet,
          policyActive: active && !excluded,
          carriedCents: policy.carriedCents,
          requiredCents: nonCropRequiredCents(state, policy, {
            perilBacked: resolved.evidence.source !== 'asset',
          }),
          deductibleCents: policy.deductibleCents,
          sumInsuredCents: policy.sumInsuredCents,
          annualCapCents,
          annualPaidCents,
        });
        if (payout <= 0) {
          return {
            state,
            code: 'CLAIM_DENIED',
            data: {
              policyId,
              lossCents,
              noticeMet,
              claimNoticeDays: CLAIM_NOTICE_DAYS,
              claimDeadlineDay: observed.lossDay + CLAIM_NOTICE_DAYS,
              inspection,
              underwriterExclusions: inspection.exclusions,
              lossDay: observed.lossDay,
              lossYearIndex: observed.lossYearIndex,
              lossDaySource: resolved.evidence.source,
              ...(callerLossDay === undefined ? {} : { callerLossDay }),
              policyActive: active,
              policyActiveAtLoss: coverage.activeAtLoss,
              reportedBeforeLoss: coverage.reported,
              noticeDays: CLAIM_NOTICE_DAYS,
              annualCapCents,
              annualPaidCents,
              reason: !activeAtClaim
                ? 'policy lapsed; re-enrol before claiming'
                : !coverage.activeAtLoss
                  ? 'loss predates re-enrolment'
                  : !coverage.reported
                    ? 'asset was not reported for insurance before the loss'
                    : excluded
                      ? `underwriter exclusion: ${inspection.exclusions.join(', ')}`
                      : annualPaidCents >= annualCapCents
                        ? 'annual aggregate exhausted for this policy year'
                        : 'notice window missed, incident contained, or deductible exceeds the loss',
              ignoredArgs,
            },
          };
        }
        const ledger = postLedgerEntry(
          state.ledger,
          state.clock,
          `Non-crop claim: ${policyId}`,
          [
            {
              accountId: 'cash',
              direction: 'debit',
              amountCents: payout,
            },
            {
              accountId: 'other_income',
              direction: 'credit',
              amountCents: payout,
            },
          ],
        );
        const claimKey = nonCropClaimCountKey(policyId);
        const lastLossMarker = nonCropLastLossMarker(
          policyId,
          observed.lossYearIndex,
          observed.lossDay,
        );
        const nextApplications = applications.includes(lastLossMarker)
          ? applications
          : [...applications, lastLossMarker];
        const noticeId = uniqueNoticeId(
          `NOTICE-NONCROP-CLAIM-${policyId}-${state.clock.yearIndex}-${reportedDay}`,
          state.notices,
        );
        return {
          state: {
            ...state,
            ledger,
            finance: {
              ...state.finance,
              cashCents: accountBalanceCents(ledger, 'cash'),
            },
            programsState: {
              applications: nextApplications,
              funds: {
                ...(state.programsState?.funds ?? {}),
                [claimKey]: (state.programsState?.funds?.[claimKey] ?? 0) + 1,
                [settledKey]: 1,
                [annualKey]: annualPaidCents + payout,
              },
            },
            notices: [
              ...state.notices,
              {
                id: noticeId,
                day: state.clock.day,
                yearIndex: state.clock.yearIndex,
                phase: state.clock.phase,
                code: 'NON_CROP_CLAIM_PAID',
                message: `Non-crop claim paid on ${policyId}: ${payout}c`,
              },
            ],
          },
          code: 'OK',
          data: {
            policyId,
            lossCents,
            payoutCents: payout,
            noticeMet,
            claimNoticeDays: CLAIM_NOTICE_DAYS,
            claimDeadlineDay: observed.lossDay + CLAIM_NOTICE_DAYS,
            inspection,
            underwriterExclusions: inspection.exclusions,
            lossDay: observed.lossDay,
            lossYearIndex: observed.lossYearIndex,
            lossDaySource: resolved.evidence.source,
            ...(callerLossDay === undefined ? {} : { callerLossDay }),
            policyActive: active,
            policyActiveAtLoss: coverage.activeAtLoss,
            reportedBeforeLoss: coverage.reported,
            lossSource: resolved.evidence.source,
            lossReference: resolved.evidence.reference,
            documentedLossCents: resolved.evidence.lossCents,
            annualCapCents,
            annualPaidCents: annualPaidCents + payout,
            annualRemainingCents: Math.max(
              0,
              annualCapCents - annualPaidCents - payout,
            ),
            ignoredArgs: [
              ...ignoredArgs,
              ...(resolved.clamped ? ['lossCents'] : []),
            ],
          },
        };
      },
    },
  },
];
