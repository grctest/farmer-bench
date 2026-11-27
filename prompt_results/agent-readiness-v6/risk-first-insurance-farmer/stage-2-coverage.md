# Stage 2 — Coverage

Stage verdict: Fully supported by source — crop profiles/APH, deadlines, asset-backed non-crop policies, premium/subsidy split, and lapse/re-enrollment are wired with caller price/rate arguments ignored.

## Scope

`enroll_insurance`, `enroll_non_crop_policy`, `renew_non_crop_policy`, `file_acreage_report`; sales-closing and acreage deadlines, non-crop policy encoding, lapse/re-enrollment.

## Evidence chain

| Gate | Evidence | Label |
|---|---|---|
| Registry entry + phase | `src/farmbench/tools/registry/insurance.ts#insuranceToolEntries` (`enroll_insurance`, `enroll_non_crop_policy`, `renew_non_crop_policy`); `src/farmbench/tools/registry/programs.ts#programsToolEntries` (`file_acreage_report`); `src/farmbench/tools/registry/finance-filings.ts#financeFilingsToolEntries` | source-verified |
| Provider schema / fallback / aliases | `crop`/`coverageLevel`/`insuredAcres`/`policyId` aliases via `src/farmbench/tools/input-schema-fallbacks.ts#TOOL_ARG_KEYS_BY_NAME` | source-verified |
| Dispatcher validation | `src/farmbench/runner/dispatcher.ts#invokeToolCore`; `src/farmbench/runner/tool-validation.ts#validateToolArgs` | source-verified |
| Handler | `enroll_insurance` derives APH/price from `RMA_CROP_PROFILES` and records `ignoredArgs: ['aph','projectedPriceCents','premiumRate','subsidyPct']`; coverage levels restricted to 65/75/80/85 | source-verified |
| Engine mutation | `src/farmbench/engine/insurance-engine.ts#createInsurancePolicy`, `#APH` helpers, `#insuranceSubsidyCents`; `src/farmbench/engine/non-crop-insurance.ts#encodeNonCropPolicy`, `#decodeNonCropPolicy`, `#policyActive` | source-verified |
| Scheduler / Night caller | `src/farmbench/engine/finance/insurance-night.ts#insuranceBillingNight` bills; `src/farmbench/engine/finance-system.ts#createFinanceSystem` composes it | source-verified |
| Persisted state / invariants | `state.insurance.policies` and `programsState` policy keys; `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | source-verified |
| Observation | `get_insurance_status`, `get_non_crop_insurance` | source-verified |
| Ledger / NAV / scoring | premium via ledger; `src/farmbench/engine/scoring.ts#computeDetailedNav` | source-verified |

## Positive path

A timely crop policy is created with catalog APH/price and a published premium; a non-crop policy is encoded against a real asset book value with coinsurance; renewal before the deadline keeps coverage active.

## Negative / guard path

`UNSUPPORTED_CROP`, `VALIDATION_ERROR` for invalid coverage/acres, `DEADLINE_PASSED` after sales closing; a lapsed non-crop policy never responds to events before re-enrollment (`policyActive`).

## Source citations

- `src/farmbench/tools/registry/insurance.ts#insuranceToolEntries`
- `src/farmbench/engine/insurance-engine.ts#createInsurancePolicy`, `#aphYieldFromHistory`, `#insuranceSubsidyCents`
- `src/farmbench/engine/non-crop-insurance.ts#encodeNonCropPolicy`, `#decodeNonCropPolicy`
- `src/farmbench/engine/finance/insurance-night.ts#insuranceBillingNight`

## Findings

No stage-specific finding.
