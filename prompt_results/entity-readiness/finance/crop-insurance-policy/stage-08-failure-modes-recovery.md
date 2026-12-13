# Stage 8 - Failure modes and recovery

Verdict: **Partial** (source-verified). Rejections are specific and non-destructive, but the acreage-fraud path can post a payable fine while denying coverage, and the indemnity math can over-pay (stage 3).

## Evidence matrix

| Failure | Rejection | Effect | Recovery | Class |
| --- | --- | --- | --- | --- |
| Insufficient cash for premium | Night billing credits cash (can go negative, covered by the line) | debt/negative cash | sales / line | source-verified |
| Ineligible crop/coverage | `UNSUPPORTED_CROP` / `VALIDATION_ERROR` | none | choose allowed values | source-verified |
| Missed sales-closing | `DEADLINE_PASSED` | none | wait for next year | source-verified |
| Missed claim cutoff | `DEADLINE_PASSED` from `report_crop_loss` | none | appeal path within 60 days where allowed | source-verified |
| Late notice / missing docs / adjuster hold | indemnity denied at settlement with claim denial notice | no cash | `appeal_insurance_denial` (restores only recorded denied indemnity) | source-verified |
| Coverage-voiding filing | indemnity denied with `INSURANCE_COVERAGE_VOID` | no cash | file next year | source-verified |
| Insured acres > planted x 1.05 | indemnity denied, 25%-of-premium fine (cash then payable) | fine | terminal; no cure | source-verified (harsh but priced) |
| Caller-forged price/rate | echoed in `ignoredArgs` | none | - | source-verified |
| Duplicate settlement | `settledYear`/`premiumBilledYearIndex` stamps | none | - | source-verified |
| Blocked sale | `SALE_REQUIRES_LIEN_RELEASE` on pledged assets | retained | `pay_off_lien`/`release_lien` | source-verified |

## Trace

`enroll_insurance`, `report_crop_loss`, `claim_prevented_planting`, `appeal_insurance_denial`, plus the Night settlement path; invariants asserted post-invoke in `src/farmbench/runner/dispatcher.ts`.

## Findings

- `CI-1`: the over-payment path is a correctness defect rather than a rejection-path defect.
