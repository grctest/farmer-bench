# Stage 2 — Coinsurance

## Question

Does a bin at half the 80% requirement recover only the documented fraction via
`coinsurancePenaltyFactor`?

## Evidence

- `source-verified` — `COINSURANCE_REQUIRED_PCT = 0.8`
  (`src/farmbench/engine/non-crop-insurance.ts:58`).
- `source-verified` — `coinsurancePenaltyFactor` (line 65) returns
  `min(1, max(0, sumInsuredCents / (replacementValueCents × requiredPct)))`.
  For a carried value of half the replacement the factor is `0.5 / 0.8 = 0.625`.
- `source-verified` — `coinsurancePayoutCents` (line 32) applies the same
  `min(1, carriedCents / requiredCents)` ratio to the loss; `deductiblePayoutCents`
  subtracts the deductible after it; `claimPayoutCents` (line 118) runs that
  payout path.
- `source-verified` — `nonCropRequiredCents` (line 678) derives the per-peril
  requirement from `nonCropAssetValueCents × 0.8` when `perilBacked` is true
  (incident/event sources), and falls back to the persisted `requiredCents` for
  the bare-asset fallback.
- `source-verified` — the live tools call `claimPayoutCents`, which calls
  `coinsurancePayoutCents`. `coinsurancePenaltyFactor` is only called from
  `nonCropPolicyStatus` (line 951), which no tool invokes.

## What works

- The 80% coinsurance requirement is applied: an **event-backed or incident-backed**
  claim on a policy whose carried value is half of 0.8 × replacement pays
  `loss × 0.625`, then subtracts the deductible.
- The `get_non_crop_insurance` quote returns `coinsurancePct` and
  `coinsurancePayoutCents`, so the haircut is observable once a loss is named.
- `nonCropRequiredCents` anchors the requirement to the asset's real value
  rather than to a caller-supplied `requiredCents`.

## What is broken or missing

1. **`coinsurancePenaltyFactor` is not on the live payout path.** The cited
   helper is only used by `nonCropPolicyStatus` (unused from the tool layer) and
   tests. The payout path duplicates the ratio inside `coinsurancePayoutCents`.
   An audit looks at the function and sees a live-looking helper that no agent
   call can reach.
2. **A structure/bin cannot obtain an event-backed required value reliably.**
   `nonCropAssetValueCents` reads `structure.resaleValueCents`; if a structure's
   value is zero or absent, `nonCropRequiredCents` falls back to the persisted
   `requiredCents = sumInsured × 0.8`. That is the documented pitfall the comment
   at line 670 calls out (`requiredCents` "never penalises under-insurance
   against the real asset").
3. **`carriedCents` is caller-supplied at enrolment** and is clamped only to
   `sumInsuredCents`, not to the asset value. A caller can shrink the carried
   value arbitrarily (worse payout) or leave it at the sum insured. This is not
   an exploit (it can only reduce payout), but it makes the persisted record
   diverge from "carried = sum insured" unless `carriedCents` is omitted.
4. **Status does not show the penalty factor.** See Stage 1; only a quote with a
   loss demonstrates the haircut.

## Fixes

- Replace the ratio inside `coinsurancePayoutCents` with a call to
  `coinsurancePenaltyFactor(carriedCents, requiredCents / COINSURANCE_REQUIRED_PCT)`,
  or have `coinsurancePayoutCents` accept a factor so there is one authority.
- Surface `nonCropPolicyStatus().penaltyFactor` from `get_insurance_status`.
- In `enroll_non_crop_policy`, persist `requiredCents` from
  `nonCropAssetValueCents × COINSURANCE_REQUIRED_PCT` when the asset value is
  known, and default `carriedCents` to `sumInsuredCents`.

