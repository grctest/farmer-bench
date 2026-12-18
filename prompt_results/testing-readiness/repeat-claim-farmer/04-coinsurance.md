# Coinsurance - indemnity reduced to the documented share

## Intent (lat.md)

`lat.md/enterprise-economics.md#Upkeep, insurance, and lending`:
`COINSURANCE_REQUIRED_PCT` sets the coverage share and
`coinsurancePenaltyFactor` pays `sumInsured / (replacement x 0.8)`, so a bin
carried at 50% of the 80% requirement recovers 62.5%.

## Source

- `src/farmbench/engine/non-crop-insurance.ts#COINSURANCE_REQUIRED_PCT` = 0.8
  (58).
- `#coinsurancePenaltyFactor` (65-78): validates replacement value and required
  share, returns `min(1, max(0, sumInsured / (replacement * requiredPct)))`.
- `#coinsurancePayoutCents` (around 40-54): computes the same share inline and
  applies it to the loss, then clamps to `maxRecoveryCents`.
- `#deductiblePayoutCents` (81-95) composes the payout and the deductible.
- `#nonCropPolicyStatus` (874-911) exposes `coinsurancePct` and
  `penaltyFactor` from the same inputs.

## Observed

Runtime probe:

- `coinsurancePenaltyFactor(50_000, 100_000)` -> `0.625` (matches the documented
  example);
- `(80_000, 100_000)` -> `1` (meets the requirement);
- `(120_000, 100_000)` -> `1` (capped, no over-recovery).

## Findings

**F4 (Info).** `coinsurancePayoutCents` re-implements the share formula instead
of calling `coinsurancePenaltyCents`/`coinsurancePenaltyFactor`; the two agree
today but can drift. Fix: have the payout call the factor.

## Verdict

Holds; the share is enforced in the payout path.
