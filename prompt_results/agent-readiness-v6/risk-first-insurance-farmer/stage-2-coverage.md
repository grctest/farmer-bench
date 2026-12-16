# Stage 2 - Coverage

Verdict: **Partially functional**.

Goal: enroll/renew crop and non-crop policies and file acreage, with APH/profile derivation, deadlines, asset-backed policies, premiums/subsidies and lapse/re-enrollment.

## Trace

| Element | Evidence | Class |
|---|---|---|
| Crop policy | `enroll_insurance` (`src/farmbench/tools/registry/insurance.ts:177`) -> `createInsurancePolicy` (`src/farmbench/engine/insurance-engine.ts:277`) derives APH from history (`aphYieldFromHistory` `:425`), price/premium from calibrated RMA profiles (`rmaInsurancePremiumCents` `:340`, `insuranceSubsidyCents` `:497`), RMA deadlines (`policyDeadlineDay` `:265`) | source-verified |
| Non-crop policy | `enroll_non_crop_policy` (`insurance.ts:1266`) / `renew_non_crop_policy` (1401), asset-backed via `assetCovered`/`hasInsuredAsset` (`src/farmbench/engine/non-crop-insurance.ts:350,565`) | source-verified |
| Lapse/re-enroll | `nonCropLapsedYear` (`:196`), `nonCropReEnrolledYear` (`:215`), `NON_CROP_REENROLL_PREFIX` (`:353`) | source-verified |
| Acreage report | `file_acreage_report` (`financeToolEntries`), `acreageReportKey` (`src/farmbench/engine/programs.ts`), day-137 cutoff in `postFsaArcPlc` | source-verified |
| Premium Night | `insuranceBillingNight` (`src/farmbench/engine/finance/insurance-night.ts`) bills once per coverage year; farmer-paid share only | source-verified |
| Underwriter inspection | `underwriterInspection` (`non-crop-insurance.ts:272`) only via `inspectNonCropPolicy` (`:303`) - **no tool or Night caller** | source-verified |

## Gate results

- Exposed/reachable: pass for enrollment; **fail** for inspection.
- Executed: pass for enrollment; **fail** for `inspectNonCropPolicy`.
- Effective: pass - APH/premium/subsidy state-derived.
- Observable: pass - deadlines and status published.
- Settled/durable: pass - policies persisted and invariant-checked.
- Repeatable: pass - cancel/renew/re-enroll paths.

Finding: F16-03 (Medium).
