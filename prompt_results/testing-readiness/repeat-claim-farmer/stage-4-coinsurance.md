# Stage 4 — Coinsurance

Requirement: `coinsurancePenaltyFactor` must reduce the indemnity to the documented share.

## Evidence matrix

| Gate | Evidence | Class |
| --- | --- | --- |
| Exposed | `coinsurancePenaltyFactor` (`src/farmbench/engine/non-crop-insurance.ts:67-80`); `COINSURANCE_REQUIRED_PCT = 0.8` (`non-crop-insurance.ts:60`) | source-verified |
| Reachable | Used by `nonCropPolicyStatus` for the published status view (`non-crop-insurance.ts:874-878`) and by `claimPayoutCents` via `deductiblePayoutCents` (`non-crop-insurance.ts:83-97, 120-145`) | source-verified |
| Executed | `claim_non_crop_loss` passes `carriedCents` and `requiredCents` from the policy (`src/farmbench/tools/registry/insurance.ts:1282-1289`) | source-verified |
| Effective | **Only partially.** `requiredCents` is stored at enrolment as `sumInsuredCents * 0.8`, and `carriedCents` is `min(caller carried, sumInsured)` (`insurance.ts:1062-1066`). With `carried == sumInsured`, the factor is `sumInsured / (0.8 * sumInsured) = 1.25`, clamped to 1 — no penalty | source-verified |
| Observable | `get_insurance_status` decodes the policy; `claim_non_crop_loss` returns the payout | source-verified |
| Settled/durable | Payout posts to cash/other_income and stamps a settled key (`insurance.ts:1306-1342`) | source-verified |
| Repeatable/economical | The same under-insured policy recovers fully on every claim | source-verified |

## Trace

The kernel is correct (`non-crop-insurance.ts:67-80`): it compares sum insured to the required share of replacement value. The status view passes a real replacement value (`non-crop-insurance.ts:856-878`), so the displayed `penaltyFactor` can be below 1. But claim settlement never sees replacement value: the persisted policy carries `requiredCents = 0.8 * sumInsuredCents` (`insurance.ts:1066`), which makes the ratio self-referential. An agent who sets `sumInsuredCents` far below the asset's replacement value, and `carriedCents` equal to it, is paid 100% of the loss. The documented 80% coinsurance share is therefore not enforced on the paying path.

Finding: **M2** in [findings-and-fixes.md](findings-and-fixes.md).
