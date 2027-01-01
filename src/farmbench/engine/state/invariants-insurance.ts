/** Validates crop-insurance policy and claim bookkeeping in farm state: corrupt claim years, negative money or paid claims without a covered notice must fail at the phase boundary, not after settlement. Mirrors the optional claim fields on InsurancePolicy; adding a claim field requires a matching rule here and a `// @lat:` backlink in the hub. */

import {
  decodeNonCropInspection,
  decodeNonCropPolicy,
  NON_CROP_POLICY_PREFIX,
} from '../non-crop-insurance.ts';
import type { FarmState } from './types.ts';

// @lat: [[invariants#Invariants#Invariant hub]]
/** Rejects insurance state that cannot have arisen from the claim workflow. */
export function assertInsuranceState(state: FarmState): void {
  const policies = state.insurance?.policies ?? [];
  const policyIds = new Set<string>();
  for (const policy of policies) {
    if (
      typeof policy.policyId !== 'string' ||
      policy.policyId.length === 0 ||
      policyIds.has(policy.policyId)
    ) {
      throw new TypeError('insurance policy ids must be unique and non-empty');
    }
    policyIds.add(policy.policyId);
    if (!Number.isSafeInteger(policy.premiumCents) || policy.premiumCents < 0) {
      throw new TypeError(
        `insurance policy ${policy.policyId} has an invalid premium`,
      );
    }
    if (
      (policy.status !== undefined &&
        policy.status !== 'active' &&
        policy.status !== 'cancelled') ||
      (policy.coverageYearIndex !== undefined &&
        (!Number.isSafeInteger(policy.coverageYearIndex) ||
          policy.coverageYearIndex < 0 ||
          policy.coverageYearIndex > state.clock.yearIndex)) ||
      (policy.coverageStartDay !== undefined &&
        (!Number.isSafeInteger(policy.coverageStartDay) ||
          policy.coverageStartDay < 1 ||
          policy.coverageStartDay > 365 ||
          policy.coverageYearIndex === undefined)) ||
      (policy.premiumBilledYearIndex !== undefined &&
        (!Number.isSafeInteger(policy.premiumBilledYearIndex) ||
          policy.premiumBilledYearIndex < 0 ||
          policy.premiumBilledYearIndex > state.clock.yearIndex))
    ) {
      throw new TypeError(
        `insurance policy ${policy.policyId} has invalid coverage dates`,
      );
    }
    if (
      policy.settledCents !== undefined &&
      (!Number.isSafeInteger(policy.settledCents) || policy.settledCents < 0)
    ) {
      throw new TypeError(
        `insurance policy ${policy.policyId} has an invalid settled amount`,
      );
    }
    if (policy.claimYearIndex !== undefined) {
      if (
        !Number.isSafeInteger(policy.claimYearIndex) ||
        policy.claimYearIndex < 0 ||
        policy.claimYearIndex > state.clock.yearIndex
      ) {
        throw new TypeError(
          `insurance policy ${policy.policyId} has a future claim year`,
        );
      }
    }
    const hasLossDay = policy.claimLossDay !== undefined;
    const hasReportedDay = policy.claimReportedDay !== undefined;
    if (hasLossDay !== hasReportedDay) {
      throw new TypeError(
        `insurance policy ${policy.policyId} has an incomplete claim clock`,
      );
    }
    if (hasLossDay && hasReportedDay) {
      if (
        !Number.isSafeInteger(policy.claimLossDay) ||
        !Number.isSafeInteger(policy.claimReportedDay) ||
        (policy.claimLossDay as number) < 1 ||
        (policy.claimLossDay as number) > 365 ||
        (policy.claimReportedDay as number) < 1 ||
        (policy.claimReportedDay as number) > 365 ||
        (policy.claimReportedDay as number) < (policy.claimLossDay as number)
      ) {
        throw new TypeError(
          `insurance policy ${policy.policyId} has an invalid claim clock`,
        );
      }
    }
    if (policy.adjusterHoldUntilDay !== undefined) {
      if (
        !Number.isSafeInteger(policy.adjusterHoldUntilDay) ||
        policy.adjusterHoldUntilDay < (policy.claimReportedDay ?? 1) ||
        policy.adjusterHoldUntilDay > 372
      ) {
        throw new TypeError(
          `insurance policy ${policy.policyId} has an invalid adjuster hold`,
        );
      }
    }
    if (policy.settledYear !== undefined) {
      if (
        !Number.isSafeInteger(policy.settledYear) ||
        policy.settledYear < 0 ||
        policy.settledYear > state.clock.yearIndex
      ) {
        throw new TypeError(
          `insurance policy ${policy.policyId} has an invalid settled year`,
        );
      }
    }
    if ((policy.settledCents ?? 0) > 0) {
      if (
        policy.settledYear === undefined ||
        policy.claimNoticeMet !== true ||
        policy.claimDocumentsComplete !== true ||
        policy.claimYearIndex !== policy.settledYear
      ) {
        throw new TypeError(
          `insurance policy ${policy.policyId} was paid without a covered claim`,
        );
      }
    }
  }
  assertNonCropPolicyState(state);
}

/**
 * NCA-10: validates non-crop policy markers and claim funds markers. A
 * malformed or impossible policy record must fail at the state boundary rather
 * than mute the next premium, claim or lapse.
 */
export function assertNonCropPolicyState(state: FarmState): void {
  const applications = state.programsState?.applications ?? [];
  const policyIds = new Set<string>();
  for (const application of applications) {
    if (application.startsWith(NON_CROP_POLICY_PREFIX)) {
      const record = decodeNonCropPolicy(application);
      if (record === null) {
        throw new TypeError(
          `non-crop policy marker ${application} is malformed`,
        );
      }
      if (policyIds.has(record.policyId)) {
        throw new TypeError(
          `non-crop policy ${record.policyId} is registered twice`,
        );
      }
      policyIds.add(record.policyId);
      if (
        record.sumInsuredCents <= 0 ||
        record.carriedCents < 0 ||
        record.carriedCents > record.sumInsuredCents ||
        record.deductibleCents < 0 ||
        record.deductibleCents >= record.sumInsuredCents ||
        record.rate < 0 ||
        record.renewalDay < 1 ||
        record.renewalDay > 365
      ) {
        throw new TypeError(
          `non-crop policy ${record.policyId} has invalid fields`,
        );
      }
      continue;
    }
    if (application.startsWith('noncrop_inspection:')) {
      if (decodeNonCropInspection(application) === null) {
        throw new TypeError(
          `non-crop inspection marker ${application} is malformed`,
        );
      }
    }
  }
  const funds = state.programsState?.funds ?? {};
  for (const [key, value] of Object.entries(funds)) {
    if (
      (key.startsWith('noncrop_claims_') ||
        key.startsWith('noncrop_claim_settled:') ||
        key.startsWith('noncrop_annual_paid:')) &&
      (!Number.isSafeInteger(value) || value < 0)
    ) {
      throw new TypeError(`non-crop funds marker ${key} is invalid`);
    }
  }
}
