# Stage 1 - Policy authority

Verdict: **Fully functional**.

Goal: coverage, premium and deductible come from the catalog and state, never a caller rate.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Tools | `enroll_non_crop_policy` (`src/farmbench/tools/registry/insurance.ts:1266`), `renew_non_crop_policy` (1401), `get_non_crop_insurance` (1109) | source-verified |
| Premium | `nonCropPremiumCents` (`src/farmbench/engine/non-crop-insurance.ts:14`) from `NON_CROP_BASE_RATE_PCT` (`:530`) and `nonCropRateForAsset` (`:553`); `renewalPremiumCents` (`:244`) applies bounded uplift (`CLAIM_PREMIUM_UPLIFT_PCT` 0.15, cap 0.6) | source-verified |
| Asset binding | `assetCovered` (`:350`) and `hasInsuredAsset` (`:565`) - a policy must name an asset the farm holds | source-verified |
| Encoding | `encodeNonCropPolicy` (`:411`) / `decodeNonCropPolicy` (`:452`) under `NON_CROP_POLICY_PREFIX` (`:350`) on the applications seam | source-verified |
| Caller authority | no caller premium/coverage rate is read; the tool takes policy intent and asset ids | source-verified (handler argument reads) |
| Ledger | enrollment posts the premium (handler at insurance.ts:1266 branch) | source-verified |

## Gate results

- Exposed: pass - full schemas for enroll/renew/status/claim.
- Reachable: pass - cash + an insurable asset.
- Executed: pass - one policy record with a due day.
- Effective: pass - premium derives from catalog rate and asset class.
- Observable: pass - `get_non_crop_insurance` decodes the policy.
- Settled/durable: pass - encoded on the persisted applications seam; premium settles at Night.
- Repeatable: pass - `nonCropReEnrolledYear`/re-enroll prefix handles a lapsed year.

No findings at this stage.
