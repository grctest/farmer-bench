/** Defines agent tools for creating and managing crop and asset insurance. */
import { createInsurancePolicy } from '../../engine/insurance-engine.ts';
import {
  coinsurancePayoutCents,
  nonCropPremiumCents,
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
      description: 'Enroll an insurance policy.',
      invoke: (state, args) => {
        const input = asRecord(args);
        const policy = createInsurancePolicy({
          policyId:
            stringArg(input, 'policyId') ||
            `POL-${(state.insurance?.policies.length ?? 0) + 1}`,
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
        const premium = nonCropPremiumCents(
          numberArg(input, 'sumInsuredCents', 0),
          numberArg(input, 'rate', 0.05),
        );
        const payout = coinsurancePayoutCents(
          numberArg(input, 'lossCents', 0),
          numberArg(input, 'carriedCents', 0),
          numberArg(input, 'requiredCents', 0),
        );
        return {
          state,
          code: 'OK',
          data: { premiumCents: premium, payoutCents: payout },
        };
      },
    },
  },
];
