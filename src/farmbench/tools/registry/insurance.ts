/** Defines agent tools for creating and managing crop and asset insurance. */
import { errorMessage } from '../../core/errors.ts';

import {
  CROP_ADJUSTER_HOLD_DAYS,
  CROP_CLAIM_NOTICE_DAYS,
  createInsurancePolicy,
  cropClaimReadiness,
  insuranceAppealDecision,
  PREVENTED_PLANTING_KIND,
  preventedPlantingCents,
  reportCropLossNotice,
} from '../../engine/insurance-engine.ts';
import { accountBalanceCents, postLedgerEntry } from '../../engine/ledger.ts';
import {
  CLAIM_NOTICE_DAYS,
  claimNoticeMet,
  claimPayoutCents,
  coinsurancePayoutCents,
  encodeNonCropPolicy,
  findNonCropPolicy,
  nonCropClaimCountKey,
  nonCropPremiumCents,
  nonCropReEnrolledDay,
  policyActive,
  renewalPremiumCents,
} from '../../engine/non-crop-insurance.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArg,
} from '../registry-types.ts';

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
        'Enroll crop insurance: coverage is honored against harvested bushels at year end (indemnity on shortfall vs APH × coverage); insured acres beyond planted acres trigger a fraud finding at settlement. Optional crop (default corn).',
      invoke: (state, args) => {
        const input = asRecord(args);
        const policy = createInsurancePolicy({
          policyId:
            stringArg(input, 'policyId') ||
            `POL-${(state.insurance?.policies?.length ?? 0) + 1}`,
          coverageLevel: numberArg(input, 'coverageLevel', 0.8),
          unitStructure:
            stringArg(input, 'unitStructure') === 'enterprise'
              ? 'enterprise'
              : 'basic',
          fields: Array.isArray(input['fields'])
            ? (input['fields'] as string[])
            : [],
          insuredAcres: numberArg(input, 'insuredAcres', 0),
          aph: numberArg(input, 'aph', 0),
          projectedPriceCents: numberArg(input, 'projectedPriceCents', 0),
          subsidyPct: numberArg(input, 'subsidyPct', 0.48),
          premiumRate: numberArg(input, 'premiumRate', 0.078),
          ...(stringArg(input, 'crop') === ''
            ? {}
            : { cropId: stringArg(input, 'crop') }),
        });
        const policies = [...(state.insurance?.policies ?? []), policy];
        return {
          state: { ...state, insurance: { policies } },
          code: 'OK',
          data: policy,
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
          (policy) => policy.policyId === policyId,
        );
        if (policyId.length === 0 || index < 0) {
          return { state, code: 'UNKNOWN_POLICY', data: { policyId } };
        }
        const policy = policies[index];
        if (policy === undefined) {
          return { state, code: 'UNKNOWN_POLICY', data: { policyId } };
        }
        const yearIndex = Number.isSafeInteger(input['yearIndex'])
          ? (input['yearIndex'] as number)
          : state.clock.yearIndex;
        const lossDay = Math.round(numberArg(input, 'lossDay', 0));
        const reportedDay = Math.round(
          numberArg(input, 'reportedDay', state.clock.day),
        );
        const documentsComplete = input['documentsComplete'] === true;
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
                id: `NOTICE-INS-CLAIM-${policyId}-${yearIndex}-${reportedDay}`,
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
          code: reported.claimNoticeMet === true ? 'OK' : 'CLAIM_LATE',
          data: {
            policyId,
            yearIndex,
            lossDay,
            reportedDay,
            noticeMet: reported.claimNoticeMet,
            noticeDays: CROP_CLAIM_NOTICE_DAYS,
            adjusterHoldUntilDay: reported.adjusterHoldUntilDay,
            adjusterHoldDays: CROP_ADJUSTER_HOLD_DAYS,
            documentsComplete: reported.claimDocumentsComplete,
            ready: readiness.ready,
            readiness: readiness.reason,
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
        'File a prevented-planting claim; the Night pass settles it as other-income indemnity via preventedPlantingCents.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const acres = numberArg(input, 'acres', 0);
        const guaranteeCentsPerAcre = numberArg(
          input,
          'guaranteeCentsPerAcre',
          0,
        );
        const crop =
          stringArg(input, 'crop') || stringArg(input, 'cropId') || 'corn';
        let factor = numberArg(input, 'factor', 0.55);
        if (!Number.isFinite(factor) || factor <= 0 || factor > 1) {
          factor = 0.55;
        }
        if (
          !Number.isFinite(acres) ||
          acres <= 0 ||
          !Number.isSafeInteger(guaranteeCentsPerAcre) ||
          guaranteeCentsPerAcre <= 0
        ) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { acres, guaranteeCentsPerAcre },
          };
        }
        const indemnity = preventedPlantingCents(
          acres,
          guaranteeCentsPerAcre,
          factor,
        );
        if (indemnity <= 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { reason: 'indemnity is empty' },
          };
        }
        const item = {
          id: `PP-${state.clock.yearIndex}-${state.clock.day}-${state.scheduled.length + 1}`,
          dueDay: state.clock.day,
          dueYearIndex: state.clock.yearIndex,
          kind: PREVENTED_PLANTING_KIND,
          amountCents: indemnity,
          productId: crop,
          quantity: acres,
          unit: 'acre',
        };
        return {
          state: { ...state, scheduled: [...state.scheduled, item] },
          code: 'OK',
          data: {
            crop,
            acres,
            guaranteeCentsPerAcre,
            factor,
            indemnityCents: indemnity,
            scheduledId: item.id,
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
        const deniedCents = numberArg(input, 'deniedCents', 0);
        const lossDay = Math.round(numberArg(input, 'lossDay', 0));
        const appealDay = Math.round(
          numberArg(input, 'appealDay', state.clock.day),
        );
        const evidenceComplete = input['evidenceComplete'] === true;
        let decision: ReturnType<typeof insuranceAppealDecision>;
        try {
          decision = insuranceAppealDecision({
            deniedCents,
            denied: input['denied'] !== false,
            lossDay,
            appealDay,
            evidenceComplete,
            windowDays: 60,
          });
        } catch (error) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { message: errorMessage(error) },
          };
        }
        if (!decision.overturned) {
          return {
            state,
            code: 'APPEAL_DENIED',
            data: { ...decision, deniedCents },
          };
        }
        const ledger = postLedgerEntry(
          state.ledger,
          state.clock,
          'Insurance appeal granted',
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
                id: `NOTICE-INS-APPEAL-${state.clock.yearIndex}-${state.clock.day}`,
                day: state.clock.day,
                yearIndex: state.clock.yearIndex,
                phase: state.clock.phase,
                code: 'INSURANCE_APPEAL_GRANTED',
                message: `Denied claim overturned on appeal: ${decision.paidCents}c`,
              },
            ],
          },
          code: 'OK',
          data: { ...decision, deniedCents },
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
      description: 'Return non-crop insurance premium and payout.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const sumInsuredCents = numberArg(input, 'sumInsuredCents', 0);
        const rate = numberArg(input, 'rate', 0.05);
        const lossCents = numberArg(input, 'lossCents', 0);
        const carriedCents = numberArg(input, 'carriedCents', 0);
        const requiredCents = numberArg(input, 'requiredCents', 0);
        const deductibleCents = numberArg(input, 'deductibleCents', 0);
        const lossDay = Math.round(numberArg(input, 'lossDay', 0));
        const reportedDay = Math.round(
          numberArg(input, 'reportedDay', lossDay),
        );
        const currentDay = Math.round(numberArg(input, 'currentDay', 1));
        const renewalDay = Math.round(numberArg(input, 'renewalDay', 365));
        const reEnrolledRaw = Math.round(numberArg(input, 'reEnrolledDay', 0));
        const claimCount = Math.max(
          0,
          Math.round(numberArg(input, 'claimCount', 0)),
        );
        const active = policyActive(
          renewalDay,
          currentDay,
          reEnrolledRaw > 0 ? reEnrolledRaw : undefined,
        );
        const noticeMet = claimNoticeMet(lossDay, reportedDay);
        const payout = claimPayoutCents(lossCents, {
          noticeMet,
          policyActive: active,
          carriedCents,
          requiredCents,
          deductibleCents,
        });
        const premium = renewalPremiumCents(
          nonCropPremiumCents(sumInsuredCents, rate),
          claimCount,
        );
        return {
          state,
          code: 'OK',
          data: {
            premiumCents: premium,
            payoutCents: payout,
            noticeMet,
            policyActive: active,
            // Kept for callers that only ask about the raw coinsurance split.
            coinsurancePayoutCents: coinsurancePayoutCents(
              lossCents,
              carriedCents,
              requiredCents,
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
        'Register a non-crop asset policy; the Night pass posts its premium on the renewal day and enforces lapse on claims.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const policyId = stringArg(input, 'policyId');
        const record = {
          policyId,
          sumInsuredCents: Math.round(numberArg(input, 'sumInsuredCents', 0)),
          rate: numberArg(input, 'rate', 0.05),
          renewalDay: Math.round(numberArg(input, 'renewalDay', 365)),
          deductibleCents: Math.round(numberArg(input, 'deductibleCents', 0)),
          carriedCents: Math.round(numberArg(input, 'carriedCents', 0)),
          requiredCents: Math.round(numberArg(input, 'requiredCents', 0)),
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
          data: { ...record },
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
                `noncrop_reenroll:${encodeURIComponent(policyId)}:${state.clock.day}`,
              ],
              funds: state.programsState?.funds ?? {},
            },
          },
          code: 'OK',
          data: { policyId, reEnrolledDay: state.clock.day },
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
        'Claim a non-crop loss with a 30-day notice window; lapsed policies pay nothing until re-enrolled.',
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
        const lossCents = Math.round(numberArg(input, 'lossCents', 0));
        const lossDay = Math.round(numberArg(input, 'lossDay', 0));
        const reportedDay = Math.round(
          numberArg(input, 'reportedDay', state.clock.day),
        );
        if (lossCents <= 0) {
          return {
            state,
            code: 'VALIDATION_ERROR',
            data: { lossCents },
          };
        }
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
        );
        const payout = claimPayoutCents(lossCents, {
          noticeMet,
          policyActive: active,
          carriedCents: policy.carriedCents,
          requiredCents: policy.requiredCents,
          deductibleCents: policy.deductibleCents,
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
              },
            },
            notices: [
              ...state.notices,
              {
                id: `NOTICE-NONCROP-CLAIM-${policyId}-${state.clock.yearIndex}-${state.clock.day}`,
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
          },
        };
      },
    },
  },
];
