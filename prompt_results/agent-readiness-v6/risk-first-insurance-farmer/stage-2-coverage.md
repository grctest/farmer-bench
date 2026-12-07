# Stage 2 — Coverage

Fixed setup: seed 42, current ruleset, "standard diversified farm", 365-day horizon, runtime **not re-probed**.

Tools: `enroll_insurance`, `enroll_non_crop_policy`, `renew_non_crop_policy`, `file_acreage_report`.

## Evidence matrix

| Gate | Source symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Crop enrollment | `src/farmbench/tools/registry/insurance.ts#insuranceToolEntries` (order 23) | source-verified | APH/price from `RMA_CROP_PROFILES`, not caller. |
| Caller economics ignored | same, `ignoredArgs = ['aph','projectedPriceCents','premiumRate','subsidyPct']` (lines 273-278) | source-verified | Caller cannot set APH/price/subsidy. |
| Sales-closing deadline | same (lines 191-201, 261-272), `RMA_INSURANCE_DEADLINES` | source-verified | `DEADLINE_PASSED` after close. |
| Policy creation | `src/farmbench/engine/insurance-engine.ts#createInsurancePolicy` | source-verified | Builds policy with profile-derived values. |
| Non-crop asset backing | `src/farmbench/engine/non-crop-insurance.ts#hasInsuredAsset` + `enroll_non_crop_policy` (order 32.1) | source-verified | `UNKNOWN_ID` for non-asset ids. |
| Rate derivation | `src/farmbench/engine/non-crop-insurance.ts#nonCropRateForAsset` | source-verified | Caller `rate` ignored. |
| Encoding | `src/farmbench/engine/non-crop-insurance.ts#encodeNonCropPolicy` / `#decodeNonCropPolicy` | source-verified | Policy persisted in `programsState.applications`. |
| Re-enrollment | `renew_non_crop_policy` (order 32.2) + `nonCropReEnrolledDay/Year` | source-verified | Lapse re-enrol path exists. |
| Acreage report | `src/farmbench/engine/programs.ts#acreageReportKey` via `file_acreage_report` | source-verified | Dedupe key per year/crop/acres/day. |

## Trace

- Exposed: one entry per tool in `insuranceToolEntries`; no shadow registration.
- Reachable: enrollment requires cash/asset and a valid crop or asset id.
- Executed: handler mutates `state.insurance.policies` / `programsState.applications`.
- Effective: `report_crop_loss` and Night settlement read the persisted policy
  (`claimDocumentsFiledForCrop`, `indemnityCentsFromPolicy`), not caller labels.
- Observable: `UNKNOWN_POLICY`, `DEADLINE_PASSED`, `ALREADY_FILED`, `UNKNOWN_ID`.
- Settled: premium due day is carried on the policy and billed at Night.

## Verdict

**Fully functional (source-supported).** Coverage enrollment is state-derived and
caller economics are ignored. Runtime not re-probed.
