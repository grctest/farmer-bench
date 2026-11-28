# Coinsurance

**Verdict: guarded.** The recovery share is a state-derived penalty, not a caller amount.

## Intent

`lat.md/enterprise-economics.md#Upkeep, insurance, and lending` publishes `COINSURANCE_REQUIRED_PCT = 0.8` and the 62.5% example; prompt §3.4 requires `coinsurancePenaltyFactor` to reduce the indemnity.

## Reality (source-verified)

- `src/farmbench/engine/non-crop-insurance.ts:60` — `COINSURANCE_REQUIRED_PCT = 0.8`.
- `:67-80` — `coinsurancePenaltyFactor(sumInsured, replacement, requiredPct=0.8)` validates positive replacement and `requiredPct ∈ (0,1]`, returning `min(1, max(0, sumInsured/(replacement*requiredPct)))`.
- `:33-57` — `coinsurancePayoutCents(loss, carried, required, maxRecoveryCents)` clamps to `maxRecoveryCents = carried`; `:83-97` `deductiblePayoutCents` subtracts the deductible after coinsurance.
- `src/farmbench/tools/registry/insurance.ts#claim_non_crop_loss` derives the carried amount from the decoded policy and clamps caller `lossCents` to documented loss.

## Observed

Source-verified this pass; no numeric probe was run. The documented example (carried at 50% of the 80% requirement → 0.625 factor) follows directly from the formula.

## Classification

**Guarded.** No caller-supplied factor or share key is consumed in the payout path.
