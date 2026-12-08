/** Defines agent tools for creating and managing crop and asset insurance. */
import { errorMessage } from '../../core/errors.ts';
import { uniqueNoticeId } from '../../core/ids.ts';

import { clockAtTick } from '../../engine/clock.ts';
import {
  RMA_CROP_PROFILES,
  type RmaCoverageLevel,
  type RmaCropId,
  rmaPreventedPlantingFactor,
} from '../../engine/calibrated-finance.ts';
import {
  CROP_ADJUSTER_HOLD_DAYS,
  CROP_CLAIM_NOTICE_DAYS,
  claimDocumentsFiledForCrop,
  createInsurancePolicy,
  cropPolicyCoversDay,
  cropClaimReadiness,
  findInsuranceClaimDenial,
  insuranceAppealAlreadyGranted,
  insuranceAppealDecision,
  insuranceGuaranteeCentsPerAcre,
  PREVENTED_PLANTING_EVENT_IDS,
  PREVENTED_PLANTING_KIND,
  preventedPlantingAcresBlock,
  preventedPlantingAcresKey,
  preventedPlantingCentsForCrop,
  preventedPlantingClaimKey,
  preventedPlantingCumulativeKey,
  preventedPlantingDedupeKey,
  preventedPlantingPolicyAcresKey,
  RMA_INSURANCE_DEADLINES,
  reportCropLossNotice,
  rmaInsurancePremiumCents,
} from '../../engine/insurance-engine.ts';
import {
  ignoredLotOutletArgs,
  refusedLotDisposal,
  type RefusedLotDisposal,
  sharedOutletLotBlock,
} from '../../engine/food-safety.ts';
import { fuelLotOutletGate } from '../../engine/fuel-pricing.ts';
import { accountBalanceCents, postLedgerEntry } from '../../engine/ledger.ts';
import {
  CLAIM_NOTICE_DAYS,
  COINSURANCE_REQUIRED_PCT,
  claimNoticeMet,
  claimPayoutCents,
  coinsurancePayoutCents,
  encodeNonCropPolicy,
  findNonCropPolicy,
  hasInsuredAsset,
  nonCropAssetClass,
  nonCropClaimCountKey,
  nonCropLapsedYear,
  nonCropPremiumCents,
  nonCropRateForAsset,
  nonCropReEnrolledDay,
  nonCropReEnrolledYear,
  nonCropSettledClaimKey,
  policyActive,
  renewalPremiumCents,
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
 * Insurance-outlet decision for one lot. Purpose: a condemned, held or
 * crop-refused lot indemnifies zero here through the shared
 * `refusedLotDisposal` fallback, and a contaminated diesel lot uses the shared
 * fuel outlet gate; caller grade/price/buyer keys are ignored and echoed.
 * Owner: tools/registry/insurance. Sync: no state mutation — the caller posts
 * the one disposal cost through `disposeRefusedLot` if it removes the lot.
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
    sharedOutletLotBlock(lot, state.clock, 'insurance'),
    ignoredArgs,
  );
  return {
    allowed: disposal === null,
    code: disposal === null ? 'OK' : disposal.code,
    disposal,
    ignoredArgs,
  };
}

// @lat: [[tool-catalog#Tool catalog#Money and risk]]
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
      invoke: (state, args) => {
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
          if (state.clock.day > RMA_INSURANCE_DEADLINES.salesClosingDay) {
            return {
              state,
              code: 'DEADLINE_PASSED',
              data: {
                policyId,
                currentDay: state.clock.day,
                salesClosingDay: RMA_INSURANCE_DEADLINES.salesClosingDay,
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
          updated[index] = {
            ...target,
            status: 'active' as const,
            coverageYearIndex: state.clock.yearIndex,
            coverageStartDay: state.clock.day,
          };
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
        const insuredAcres = numberArg(input, 'insuredAcres', 0);
        if (!Number.isFinite(insuredAcres) || insuredAcres < 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { insuredAcres },
          };
        }
        const currentDay = state.clock.day;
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
        const policy = createInsurancePolicy({
          policyId: requestedPolicyId,
          coverageLevel: coveragePct / 100,
          unitStructure:
            stringArg(input, 'unitStructure') === 'enterprise'
              ? 'enterprise'
              : 'basic',
          fields: Array.isArray(input['fields'])
            ? (input['fields'] as string[])
            : [],
          insuredAcres,
          aph: profile.aphBuPerAcre,
          projectedPriceCents: profile.projectedPriceCentsPerBu,
          subsidyPct: 0.48,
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
        };
        const policies = [...(state.insurance?.policies ?? []), enrolled];
        return {
          state: { ...state, insurance: { policies } },
          code: 'OK',
          data: { ...enrolled, ignoredArgs },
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
        'Report a covered crop loss within 72 hours with claim documents. A reported loss starts a provisional 7-day adjuster hold; year-end indemnity requires a timely, documented, cleared claim.',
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
                enablingTool: decision.disposal?.enablingTool ?? 'get_inventory',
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
        const currentDay = state.clock.day;
        const ignoredArgs = [
          ...(input['documentsComplete'] === undefined
            ? []
            : ['documentsComplete']),
          ...(Number.isSafeInteger(input['yearIndex']) ? ['yearIndex'] : []),
          ...(input['reportedDay'] !== undefined ? ['reportedDay'] : []),
        ];
        const callerLossDay = Math.round(
          numberArg(input, 'lossDay', currentDay),
        );
        const noticedLossDay =
          policy.claimYearIndex === yearIndex &&
          policy.claimLossDay !== undefined
            ? policy.claimLossDay
            : undefined;
        const lossDay = noticedLossDay ?? callerLossDay;
        if (noticedLossDay !== undefined && noticedLossDay !== callerLossDay) {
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
          return {
            state,
            code: 'MISSING_DOCUMENT',
            data: {
              policyId,
              reason:
                'a filed acreage report and proof-of-loss document are required',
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
                    : 'INSURANCE_CLAIM_LATE',
                message:
                  reported.claimNoticeMet === true
                    ? `Crop loss reported on ${policyId}; adjuster hold clears day ${reported.adjusterHoldUntilDay}`
                    : `Crop loss reported late on ${policyId}; indemnity requires a timely notice`,
              },
            ],
          },
          code:
            reported.claimNoticeMet === true ? 'OK' : 'INSURANCE_CLAIM_LATE',
          data: {
            policyId,
            yearIndex,
            lossDay,
            reportedDay,
            noticeMet: reported.claimNoticeMet,
            noticeDays: CROP_CLAIM_NOTICE_DAYS,
            timelinessReason: reported.claimTimelinessReason,
            dec10CutoffDay:
              policy.dec10CutoffDay ?? RMA_INSURANCE_DEADLINES.dec10CutoffDay,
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
        'File a prevented-planting claim on a current, effective policy for an active eligible event; the Night pass settles it as other-income indemnity via preventedPlantingCents.',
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
            state.clock.ticks <= candidate.expiresAtTick &&
            PREVENTED_PLANTING_EVENT_IDS.includes(candidate.eventId),
        );
        if (event === undefined) {
          return {
            state,
            code: 'UNLINKED_EVENT',
            data: { eventId, allowed: [...PREVENTED_PLANTING_EVENT_IDS] },
          };
        }
        const eventStart = clockAtTick(event.startTick);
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
        if (!Number.isFinite(acres) || acres <= 0) {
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
        if (acres > report.filedAcres || acres > policy.insuredAcres) {
          return {
            state,
            code: 'INVALID_ACRES',
            data: {
              acres,
              filedAcres: report.filedAcres,
              insuredAcres: policy.insuredAcres,
            },
          };
        }
        const yearIndex = state.clock.yearIndex;
        const blocked = preventedPlantingAcresBlock(state, crop, yearIndex);
        if (blocked !== null) {
          return {
            state,
            code: 'INVALID_ACRES',
            data: {
              acres,
              crop,
              plantedAcres:
                blocked.code === 'CROP_PLANTED' ? blocked.acres : 0,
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
              reason:
                'prevented-planting acres already claimed this crop year',
            },
          };
        }
        const item = {
          id: itemId,
          dueDay: state.clock.day,
          dueYearIndex: state.clock.yearIndex,
          kind: PREVENTED_PLANTING_KIND,
          amountCents: indemnity,
          productId: crop,
          quantity: acres,
          unit: 'acre',
        };
        return {
          state: {
            ...state,
            scheduled: [...state.scheduled, item],
            programsState: {
              applications: state.programsState?.applications ?? [],
              funds: {
                ...(state.programsState?.funds ?? {}),
                [claimKey]: 1,
                [acresKey]: acres,
                [cumulativeKey]: claimedAcres + acres,
                [policyAcresKey]: policyClaimedAcres + acres,
              },
            },
          },
          code: 'OK',
          data: {
            policyId,
            eventId,
            crop,
            acres,
            claimKey,
            acresKey,
            cumulativeKey,
            policyAcresKey,
            claimedAcres: claimedAcres + acres,
            guaranteeCentsPerAcre,
            factor,
            finalPlantingDay: policy.finalPlantingDay,
            harvestPriceCentsPerBu: policy.harvestPriceCentsPerBu,
            indemnityCents: indemnity,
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
        const yearIndex = state.clock.yearIndex;
        const policy = (state.insurance?.policies ?? []).find(
          (candidate) => candidate.policyId === policyId,
        );
        if (policyId === '' || policy === undefined) {
          return { state, code: 'UNKNOWN_POLICY', data: { policyId } };
        }
        // A caller id may only narrow to a denial already persisted for this
        // policy and year; it can never select or mint a claim of its own.
        const authoritativeDenial = findInsuranceClaimDenial(state, {
          policyId,
          yearIndex,
        });
        const callerDenial =
          callerClaimId.length > 0
            ? findInsuranceClaimDenial(state, {
                policyId,
                claimId: callerClaimId,
                yearIndex,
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
              ...(ignoredClaimId ? { ignoredArgs: ['claimId'] } : {}),
            },
          };
        }
        let decision: ReturnType<typeof insuranceAppealDecision>;
        try {
          decision = insuranceAppealDecision({
            deniedCents: denial.deniedCents,
            denied: denial.deniedCents > 0,
            lossDay: denial.yearIndex * 365 + denial.lossDay,
            denialDay: denial.yearIndex * 365 + denial.day,
            appealDay: state.clock.yearIndex * 365 + state.clock.day,
            evidenceComplete: claimDocumentsFiledForCrop(
              state,
              denial.yearIndex,
              policy.cropId ?? 'corn',
            ),
            windowDays: 60,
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
            data: { ...decision, deniedCents: denial.deniedCents, ignoredArgs },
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
            policyId,
            claimId: denial.claimId,
            ignoredArgs,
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
        'Return non-crop insurance premium and payout. The loss is derived from a recorded incident, an active event on the insured asset, or the asset book value; a supplied lossCents is only a hint and is clamped to that documented loss.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const policyId = stringArg(input, 'policyId');
        const applications = state.programsState?.applications ?? [];
        const policy = findNonCropPolicy(applications, policyId);
        if (policy === null) {
          return { state, code: 'UNKNOWN_POLICY', data: { policyId } };
        }
        const lossDay = Math.round(
          numberArg(input, 'lossDay', state.clock.day),
        );
        const reportedDay = state.clock.day;
        if (
          !Number.isSafeInteger(lossDay) ||
          lossDay < 1 ||
          lossDay > reportedDay
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { reason: 'loss date cannot be in the future' },
          };
        }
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
        const lossCents = resolved.lossCents;
        const active = policyActive(
          policy.renewalDay,
          state.clock.day,
          nonCropReEnrolledDay(applications, policyId),
          {
            yearIndex: state.clock.yearIndex,
            lapsedYearIndex: nonCropLapsedYear(applications, policyId),
            reEnrolledYearIndex: nonCropReEnrolledYear(applications, policyId),
          },
        );
        const noticeMet = claimNoticeMet(lossDay, reportedDay);
        const requiredCents =
          policy.requiredCents > 0
            ? policy.requiredCents
            : Math.round(policy.sumInsuredCents * COINSURANCE_REQUIRED_PCT);
        const payout = claimPayoutCents(lossCents, {
          noticeMet,
          policyActive: active,
          carriedCents: policy.carriedCents,
          requiredCents,
          deductibleCents: policy.deductibleCents,
          sumInsuredCents: policy.sumInsuredCents,
        });
        const claimKey = nonCropClaimCountKey(policyId);
        const claimCount = Math.max(
          0,
          state.programsState?.funds?.[claimKey] ?? 0,
        );
        const premium = renewalPremiumCents(
          nonCropPremiumCents(policy.sumInsuredCents, policy.rate),
          claimCount,
        );
        return {
          state,
          code: 'OK',
          data: {
            policyId,
            premiumCents: premium,
            payoutCents: payout,
            noticeMet,
            policyActive: active,
            lossCents,
            lossSource: resolved.evidence.source,
            lossReference: resolved.evidence.reference,
            documentedLossCents: resolved.evidence.lossCents,
            // Kept for callers that only ask about the raw coinsurance split.
            coinsurancePayoutCents: coinsurancePayoutCents(
              lossCents,
              policy.carriedCents,
              requiredCents,
              Math.min(policy.carriedCents, policy.sumInsuredCents),
            ),
            ignoredArgs: [
              ...(resolved.clamped ? ['lossCents'] : []),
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
        const assetClass = nonCropAssetClass(state, policyId);
        const sumInsuredCents = Math.round(
          numberArg(input, 'sumInsuredCents', 0),
        );
        const derivedRate = nonCropRateForAsset(state, policyId);
        const ignoredArgs = input['rate'] !== undefined ? ['rate'] : [];
        const record = {
          policyId,
          sumInsuredCents,
          rate: derivedRate,
          renewalDay: Math.round(numberArg(input, 'renewalDay', 365)),
          deductibleCents: Math.round(numberArg(input, 'deductibleCents', 0)),
          carriedCents: Math.min(
            Math.round(numberArg(input, 'carriedCents', 0)),
            sumInsuredCents,
          ),
          requiredCents: Math.round(sumInsuredCents * COINSURANCE_REQUIRED_PCT),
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
        const applications = (state.programsState?.applications ?? []).filter(
          (entry) => findNonCropPolicy([entry], policyId) === null,
        );
        applications.push(encoded);
        const count = applications.filter((entry) =>
          entry.startsWith('noncrop_policy:'),
        ).length;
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
          data: { ...record, assetClass, ignoredArgs },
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
        if (findNonCropPolicy(applications, policyId) === null) {
          return {
            state,
            code: 'UNKNOWN_POLICY',
            data: { policyId },
          };
        }
        return {
          state: {
            ...state,
            programsState: {
              applications: [
                ...applications,
                `noncrop_reenroll:${encodeURIComponent(policyId)}:${state.clock.yearIndex}:${state.clock.day}`,
              ],
              funds: state.programsState?.funds ?? {},
            },
          },
          code: 'OK',
          data: {
            policyId,
            reEnrolledDay: state.clock.day,
            reEnrolledYearIndex: state.clock.yearIndex,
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
        'Claim a non-crop loss with a 30-day notice window; lapsed policies pay nothing until re-enrolled. The loss must be backed by a recorded incident/event or the insured asset book value (NO_LOSS_RECORD otherwise); a supplied lossCents is a hint clamped to that documented loss.',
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
        const lossDay = Math.round(numberArg(input, 'lossDay', currentDay));
        const callerReportedDay = Math.round(
          numberArg(input, 'reportedDay', currentDay),
        );
        const ignoredArgs = [
          ...(input['reportedDay'] !== undefined ? ['reportedDay'] : []),
        ];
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
        if ((state.programsState?.funds?.[settledKey] ?? 0) > 0) {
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
        let noticeMet = false;
        try {
          noticeMet = claimNoticeMet(lossDay, reportedDay, CLAIM_NOTICE_DAYS);
        } catch (error) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { message: errorMessage(error) },
          };
        }
        const active = policyActive(
          policy.renewalDay,
          state.clock.day,
          nonCropReEnrolledDay(applications, policyId),
          {
            yearIndex: state.clock.yearIndex,
            lapsedYearIndex: nonCropLapsedYear(applications, policyId),
            reEnrolledYearIndex: nonCropReEnrolledYear(applications, policyId),
          },
        );
        const payout = claimPayoutCents(lossCents, {
          noticeMet,
          policyActive: active,
          carriedCents: policy.carriedCents,
          requiredCents: policy.requiredCents,
          deductibleCents: policy.deductibleCents,
          sumInsuredCents: policy.sumInsuredCents,
        });
        if (payout <= 0) {
          return {
            state,
            code: 'CLAIM_DENIED',
            data: {
              policyId,
              lossCents,
              noticeMet,
              policyActive: active,
              noticeDays: CLAIM_NOTICE_DAYS,
              reason: !active
                ? 'policy lapsed; re-enrol before claiming'
                : 'notice window missed or deductible exceeds the loss',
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
              applications,
              funds: {
                ...(state.programsState?.funds ?? {}),
                [claimKey]: (state.programsState?.funds?.[claimKey] ?? 0) + 1,
                [settledKey]: 1,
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
            policyActive: active,
            lossSource: resolved.evidence.source,
            lossReference: resolved.evidence.reference,
            documentedLossCents: resolved.evidence.lossCents,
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
