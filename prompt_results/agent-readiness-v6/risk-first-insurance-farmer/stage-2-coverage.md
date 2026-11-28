# Stage 2 — Coverage

Stage verdict: **Fully functional by source**. Evidence: **source-verified** (F16-01 fixed and re-verified).

## Scope

`enroll_insurance`, `enroll_non_crop_policy`, `renew_non_crop_policy`, `file_acreage_report`; crop profile/APH derivation, sales-closing and acreage deadlines, asset-backed non-crop policies, premiums/subsidies and lapse/re-enrollment.

## Evidence matrix

| Gate | Evidence in current source | Class |
|---|---|---|
| Exposed | coverage tools registered once with exact actions. | source-verified |
| Reachable | Sales-closing/acreage deadlines; asset-backed policy gates. | source-verified |
| Executed | `createInsurancePolicy` and `encodeNonCropPolicy` mutate policy state. | source-verified |
| Effective | APH/price and policy limits derived from state, not caller labels. | source-verified |
| Observable/recoverable | Deadlines and lapse notices with enabling tools. | source-verified |
| Settled/durable | Premiums/postings once; policies persist across ticks. | source-verified |
| Repeatable/economical | Late acreage report withholds payment; renewal lapses correctly. | source-verified |

## Complete trace

- **Public tool / action and schema:** `enroll_insurance`, `enroll_non_crop_policy`, `renew_non_crop_policy`, `file_acreage_report`.
- **Registration and availability predicate:** `insuranceToolEntries`; policy/crop prerequisites.
- **Handler:** `createInsurancePolicy`, `encodeNonCropPolicy`/`decodeNonCropPolicy` write policy state.
- **Engine mutation:** Policies, premiums and subsidies persist.
- **Scheduler / Night caller:** `insuranceBillingNight` debits premiums; `postFsaArcPlc` checks acreage deadline.
- **Persisted state and invariants:** `assertStateInvariants` bounds policies.
- **Observation / alert:** Deadline/lapse notices with enabling tools.
- **Ledger / NAV / settlement:** Premiums post once to cash/payable.

Exact source symbols: src/farmbench/engine/insurance-engine.ts#createInsurancePolicy; src/farmbench/engine/non-crop-insurance.ts#encodeNonCropPolicy / #decodeNonCropPolicy; src/farmbench/engine/finance/insurance-night.ts#insuranceBillingNight; src/farmbench/engine/programs.ts#postFsaArcPlc.

## Positive path

Enroll a crop policy and an asset-backed non-crop policy, file acreage by the deadline and confirm premiums post once.

## Negative / guard path

File acreage late; assert payment withheld with unchanged cash.

## Findings raised in this stage

None. See `findings-and-fixes.md`.

## Evidence caveat

Source-only audit at commit `b22a8a34` (re-verified after `d65e9624`). No dispatcher, `bun test`, CLI or live provider run; runtime **not re-probed**. Persona: `--seed 1` (recorded, not executed); `standard` ruleset; `herd` detail; default opening; 365 days (1460 ticks).
