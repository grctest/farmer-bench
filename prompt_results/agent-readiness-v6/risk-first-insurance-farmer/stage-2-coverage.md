# Stage 2 — Coverage

Audit frame: `--seed 1` (recorded, not executed) · `standard` · default opening · 365 days. Evidence **source-verified** unless labelled; runtime not re-probed.

Stage verdict: **Fully functional by source** (F16-01 re-verified fixed).

## Scope

`enroll_insurance`, `enroll_non_crop_policy`, `renew_non_crop_policy`, `file_acreage_report`; crop profile/APH derivation, sales-closing and acreage deadlines, asset-backed non-crop policies, premiums/subsidies, lapse/re-enrollment.

## Evidence matrix

| Gate | Current-source evidence | Exact source symbol | Class | Verdict |
|---|---|---|---|---|
| Exposed | Insurance/non-crop/program tools registered once with exact actions and aliases. | `src/farmbench/tools/registry/insurance.ts#insuranceToolEntries`; `registry/programs.ts#programsToolEntries` | source-verified | Pass |
| Reachable | Enrollment gated on sales-closing/acreage deadlines and policy prerequisites. | `src/farmbench/engine/insurance-engine.ts#createInsurancePolicy`; `non-crop-insurance.ts#encodeNonCropPolicy` | source-verified | Pass |
| Executed | Handlers persist policy records with state-derived APH/prices and asset basis. | `insurance-engine.ts#createInsurancePolicy`; `non-crop-insurance.ts#encodeNonCropPolicy` / `#decodeNonCropPolicy` | source-verified | Pass |
| Effective | Premium/subsidy and coverage change persisted insurance state; caller loss labels cannot override limits. | `insurance-engine.ts#indemnityCents`; `non-crop-insurance.ts#claimPayoutCents` | source-verified | Pass |
| Observable / recoverable | Lapse/re-enrollment notices with enabling tools; claim documents state-derived (F16-01). | `insurance.ts:295-297,371`; `insurance-engine.ts:641` | source-verified | Pass |
| Settled / durable | Premium postings balanced once; policy records survive ticks. | `src/farmbench/engine/finance/insurance-night.ts#insuranceBillingNight` | source-verified | Pass |
| Repeatable / economical | Renewal structurally available; premium economics not probed. | README.md | committed-artifact | Not verifiable |

## Complete trace

- **Public tool / action and schema:** four named tools; non-crop policy fields.
- **Registration / availability predicate:** deadlines/asset basis enforced.
- **Handler:** policy records created/renewed with state-derived basis.
- **Engine mutation:** insurance state and premium postings persisted.
- **Scheduler / Night caller:** `insuranceBillingNight` charges premiums.
- **Persisted state / invariants:** policy records valid after mutation.
- **Observation / alert:** deadline/lapse notices with enabling tools.
- **Ledger / NAV / settlement:** premium/subsidy balanced; policy value in NAV where applicable.

## Positive path

Enroll crop and asset-backed non-crop policies within deadlines; assert coverage and premium postings.

## Negative / guard path

Miss the sales-closing deadline or name an unowned asset; assert typed rejection with no policy created.

## Findings raised in this stage

None (F16-01 re-verified fixed). See [findings-and-fixes.md](findings-and-fixes.md).

## Evidence caveat

Source-only at `b170effb`; runtime **not re-probed**.

## Renewal (current source)

Renewed 2026-11-30 against current `src/`. Fully functional in current source (no open finding maps to this stage). Current relevant symbols: `src/farmbench/engine/emergency-response.ts#MAX_UNMITIGATED_LOSSES`, `src/farmbench/engine/emergency-response.ts#REPLANT_SEED_UNITS`, `src/farmbench/engine/emergency-response.ts#REPLANT_YIELD_FACTOR`, `src/farmbench/engine/insurance-engine.ts#indemnityCentsFromPolicy`. Historical stage analysis above is retained; no runtime probe was run.
