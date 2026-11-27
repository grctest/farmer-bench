# Stage 2 — Coverage

Stage verdict: **Fully functional by source**.

## Scope

`enroll_insurance`, `enroll_non_crop_policy`, `renew_non_crop_policy`, `file_acreage_report`; APH, sales-closing/acreage deadlines, asset-backed policies.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | `enroll_insurance`, `enroll_non_crop_policy`, `renew_non_crop_policy`, `file_acreage_report`; APH, sales-closing/acreage deadlines, asset-backed policies. | source-verified |
| Reachable | Insurance tools (insurance.ts), programs acreage report (programs.ts). | source-verified |
| Executed | Registered once; `enroll_insurance` ignores caller `premiumCents` and derives from catalog/state. | source-verified |
| Effective | `createInsurancePolicy` derives APH/price from state; `encodeNonCropPolicy` requires a real machine/equipment/structure (`hasInsuredAsset`). | source-verified |
| Observable/recoverable | Deadlines appear in `namedDeadlines`/`get_insurance_status`. | source-verified |
| Settled/durable | Premiums and subsidies post to the ledger once; lapsed policies are refused. | source-verified |
| Repeatable/economical | Enroll crop and non-crop policies before their deadlines; assert state-derived premiums and active coverage. / Enroll a non-crop policy on a nonexistent asset or past sales closing; assert `VALIDATION_ERROR` with no cash effect. | source-verified |

## Complete trace

- **Public tool / action and schema:** `enroll_insurance`, `enroll_non_crop_policy`, `renew_non_crop_policy`, `file_acreage_report`; APH, sales-closing/acreage deadlines, asset-backed policies.
- **Registration and availability predicate:** Insurance tools (insurance.ts), programs acreage report (programs.ts).
- **Handler:** Registered once; `enroll_insurance` ignores caller `premiumCents` and derives from catalog/state.
- **Engine mutation:** `createInsurancePolicy` derives APH/price from state; `encodeNonCropPolicy` requires a real machine/equipment/structure (`hasInsuredAsset`).
- **Scheduler / Night caller:** Lapse/re-enrollment is evaluated from stamped application markers at claim time.
- **Persisted state and invariants:** Policies and applications persist and pass insurance invariants.
- **Observation / alert:** Deadlines appear in `namedDeadlines`/`get_insurance_status`.
- **Ledger / NAV / settlement:** Premiums and subsidies post to the ledger once; lapsed policies are refused.

Exact source symbols: src/farmbench/engine/insurance-engine.ts#createInsurancePolicy; src/farmbench/engine/non-crop-insurance.ts#encodeNonCropPolicy; src/farmbench/engine/non-crop-insurance.ts#policyActive; src/farmbench/engine/programs.ts#acreageReportKey.

## Positive path

Enroll crop and non-crop policies before their deadlines; assert state-derived premiums and active coverage.

## Negative / guard path

Enroll a non-crop policy on a nonexistent asset or past sales closing; assert `VALIDATION_ERROR` with no cash effect.

## Findings raised in this stage

none. See `findings-and-fixes.md` for the ranked fix and proposed regression scenarios.

## Evidence caveat

Source-only audit. No dispatcher call, `bun test`, CLI run or live provider was executed; runtime behavior is **not re-probed**. Persona parameters: --seed 1 (persona parameter recorded; dispatcher run NOT executed); ruleset standard; livestock detail herd; opening scenario default/base opening state; horizon 365 days (1460 ticks).
