# Stage 3 — Pricing and settlement math — crop insurance policy

Verdict: **Functional**. Indemnity and prevented-planting are computed from persisted policy and harvest state with integer cents; a caller label cannot price the claim. Evidence: source-verified.

## Evidence matrix

| Claim | Evidence class | Source symbol | Status |
|---|---|---|---|
| `indemnityCents` live at settlement | source-verified | `insurance-engine.ts#indemnityCents:228`, called at `insurance-night.ts:233-238` | present |
| Prevented-planting factor 0.55 | source-verified | `insurance-engine.ts#preventedPlantingCents:239-248` | present |
| Settlement dedupe by year | source-verified | `settledYear` stamp in `insurance-night.ts` | present |
| Bounded guarantee and acres | source-verified | engine validation in `createInsurancePolicy` | present |

## Complete trace

| Gate | Trace |
|---|---|
| Public tool/action | `report_crop_loss`, `settle_insurance` (engine-driven at year end) |
| Exact schema | caller supplies loss facts only; no indemnity amount argument is admitted |
| Registration / availability | insurance domain; loss reporting gated by notice window |
| Handler | `report_crop_loss` records notice; Night computes indemnity |
| Engine mutation | `indemnityCents(guarantee, actual, price, acres)` plus prevented-planting branch |
| Scheduler/Night caller | `engine/finance/insurance-night.ts` at year-end settlement |
| Persisted state / invariants | `settledYear`, `settledCents`, `claimStatus`; `assertInsuranceState` |
| Observation / alert | claim notices, denial codes, `get_insurance_status` |
| Ledger / NAV settlement | one balanced cash/crop_sales posting for a paid claim |
| Exact source symbols | `indemnityCents`, `preventedPlantingCents`, `insurance-night.ts` |
| Evidence class | source-verified |

## Findings raised here
None. Note CI-02 (fraud fine) touches the denial branch but not the indemnity formula.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. CI-01 stale prompt deadlines; CI-02 fraud fine skipped when cash short; CI-03 economics; CI-04 standing-neutral. Post-remediation context:  Current authoritative symbols: `src/farmbench/engine/insurance-engine.ts#indemnityCentsFromPolicy`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
