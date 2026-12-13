# Stage 4 - Coinsurance

Claim path: `claim_non_crop_loss` -> `claimPayoutCents` ->
`coinsurancePayoutCents`; status via `coinsurancePenaltyFactor`.

Design intent: [[lat.md/enterprise-economics.md#Upkeep, insurance, and lending]]
- a structure carried below 80% of replacement value recovers only its share
  of the loss.

## Source verification

- `COINSURANCE_REQUIRED_PCT = 0.8` and `coinsurancePenaltyFactor`
  ([[src/farmbench/engine/non-crop-insurance.ts#coinsurancePenaltyFactor]],
  non-crop-insurance.ts:59-80) return `min(1, max(0, carried / (replacement x
  requiredPct)))`.
- Settlement uses `coinsurancePayoutCents`
  ([[src/farmbench/engine/non-crop-insurance.ts#coinsurancePayoutCents]],
  non-crop-insurance.ts:35-57) through `deductiblePayoutCents` (:82-97) and
  `claimPayoutCents` (:119-151), called by `claim_non_crop_loss`
  (registry/insurance.ts:1581-1590) with `nonCropRequiredCents`
  (:613-629) and the per-occurrence deductible.
- The status tool reports `penaltyFactor` from `nonCropPolicyStatus`
  (non-crop-insurance.ts:879-918).

## State effect (source-derived)

A bin carried at 50% of an 80% requirement recovers 62.5% of the loss before
the deductible; the payout is floored at zero and capped by the carried/sum
insured amount.

## Note (Low)

The share is computed twice - `coinsurancePenaltyFactor` for display and
`coinsurancePayoutCents` for settlement. Both are the same ratio today, but two
authorities can drift. See F-37-3.

## Verdict

Effective. Runtime not re-probed.
