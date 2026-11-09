/** Defines agent tools for creating and managing crop and asset insurance. */
import { createInsurancePolicy } from '../../engine/insurance-engine.ts';
import {
  claimNoticeMet,
  claimPayoutCents,
  coinsurancePayoutCents,
  nonCropPremiumCents,
  policyActive,
  renewalPremiumCents,
} from '../../engine/non-crop-insurance.ts';
import {
  asRecord,
  numberArg,
  type OrderedToolDefinition,
  stringArg,
} from '../registry-types.ts';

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
          fields: Array.isArray(input.fields) ? (input.fields as string[]) : [],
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
];
