# Stage 2 - Coinsurance

- Status: **works**.
- Probe: no dispatcher probe executed (static trace only); seed convention `--seed 1`; observed ledger delta: none measured.
- Symbols inspected: `non-crop-insurance.ts#COINSURANCE_REQUIRED_PCT` (58), `#coinsurancePenaltyFactor` (65), `#coinsurancePayoutCents` (32), `#deductiblePayoutCents`, `#claimPayoutCents` (118), `src/farmbench/tools/registry/insurance.ts:1178-1200`, `:1577-1586`.

## What works

- The required cover is 80% of replacement value. A bin carried at 50% of the requirement recovers `0.5/0.8 = 62.5%` of the loss: `coinsurancePenaltyFactor(sumInsured, replacementValue, 0.8)` and `coinsurancePayoutCents` both implement `min(1, carried/required)`.
- `claimPayoutCents` combines coinsurance, the per-occurrence deductible and the max-recovery cap, returning zero when the notice or policy status fails.
- The live claim tools pass `requiredCents` from `nonCropRequiredCents(state, policy, ...)` - a value derived from persisted asset/peril state - not from the caller.

## What is broken

No defect: under-insurance is enforced proportionally, not just displayed.

## Fix

None.
