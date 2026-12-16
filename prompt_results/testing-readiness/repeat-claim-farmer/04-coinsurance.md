# Path 4 - Coinsurance

Claim under test: `coinsurancePenaltyFactor` must reduce the indemnity to the
documented share (`lat.md/enterprise-economics.md#Upkeep, insurance, and
lending`).

## Source evidence (source-verified)

- `COINSURANCE_REQUIRED_PCT` = 0.8
  (`src/farmbench/engine/non-crop-insurance.ts:58`).
- `coinsurancePenaltyFactor(sumInsured, replacement, requiredPct?)`
  (`non-crop-insurance.ts:68`) = `min(1, max(0, sumInsured / (replacement *
  requiredPct)))`; a non-positive replacement or a required share outside
  `(0, 1]` throws. Carrying 50% of an 80% requirement therefore returns 0.625.
- `coinsurancePayoutCents(loss, carried, required, maxRecovery)`
  (`non-crop-insurance.ts`, after `claimPayoutCents`) applies
  `min(1, carried/required)` to the loss and then caps at max recovery.
- `claimPayoutCents` pays zero when `noticeMet` is false, the policy is
  inactive, or the claim is already settled, and caps recovery at
  `min(carried, sumInsured)`.

## Observed state changes

A non-crop claim posts a bounded indemnity and a settled-claim key.

## Rejection codes

`RangeError` for invalid inputs; zero payout for a missed notice or inactive
policy.

## Score effect

Underinsurance is priced by the penalty factor, never waived.

## Verdict

PASS (source-verified).
