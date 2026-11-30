# Stage 1 — Identity and terms — crop insurance policy

Verdict: **Partial**. Catalog/state-derived terms are live; the prompt-cited 15/137/200 literals are legacy fallbacks in the engine while the public tool publishes calibrated 74/196/227. Evidence: source-verified.

## Evidence matrix

| Claim | Evidence class | Source symbol | Status |
|---|---|---|---|
| `createInsurancePolicy` accepts explicit deadlines with 15/137/200 fallback | source-verified | `src/farmbench/engine/insurance-engine.ts#createInsurancePolicy:171-175` | reproduces CI-01 |
| Public enrollment passes calibrated deadlines | source-verified | `tools/registry/insurance.ts:207-229`, `RMA_INSURANCE_DEADLINES` (`insurance-engine.ts:50-54`) | present |
| Calibrated values are 74/196/227 | source-verified | `engine/calibrated-finance.ts#RMA_DEADLINES:216-219` | present |
| `preventedPlantingCents` factor 0.55 | source-verified | `insurance-engine.ts#preventedPlantingCents:239` | present |
| Status tool publishes state-derived terms | source-verified | `tools/registry/insurance.ts#get_insurance_status` | present |

## Complete trace

| Gate | Trace |
|---|---|
| Public tool/action | `enroll_insurance`, `get_insurance_status` |
| Exact schema | `enroll_insurance` admits `crop`, `insuredAcres`, `coverageLevel`, `policyId`, `premiumRate`, `projectedPriceCents`, `subsidyPct`, `unitStructure`, `aph`, `fields`, `crop_id` (fallback JSON tool map) |
| Registration / availability | finance/insurance domain; `phase:'*'` for status; provider-visible single entry each |
| Handler | `tools/registry/insurance.ts` resolves catalog crop and passes `deadlines: RMA_INSURANCE_DEADLINES` |
| Engine mutation | `createInsurancePolicy` stores deadlines, coverage and premium basis on the policy |
| Scheduler/Night caller | `engine/finance/insurance-night.ts` bills premium on due day and settles indemnity at year end |
| Persisted state / invariants | `state.insurance.policies[]`; `assertInsuranceState` guards payout shape |
| Observation / alert | `get_insurance_status`; RMA deadline notices via `observe-alerts.ts#namedDeadlines:500-530` |
| Ledger / NAV settlement | premium posted once at enrollment; indemnity posted at settlement |
| Exact source symbols | `createInsurancePolicy`, `RMA_INSURANCE_DEADLINES`, `RMA_DEADLINES`, `preventedPlantingCents` |
| Evidence class | source-verified |

## Findings raised here
CI-01 (Medium, source-verified, open): the two deadline tables coexist; the prompt's "terms" citation is stale and an internal caller that omits `deadlines` would silently get 15/137/200.

## Renewal (current source, 2026-11-30)

Renewed against current `src/farmbench` on 2026-11-30: this stage is **partially functional** in current source. CI-01 stale prompt deadlines; CI-02 fraud fine skipped when cash short; CI-03 economics; CI-04 standing-neutral. Post-remediation context:  Current authoritative symbols: `src/farmbench/engine/insurance-engine.ts#indemnityCentsFromPolicy`. Evidence class: **source-verified** (symbol existence and wiring read directly); no runtime provider or full suite was run. See `findings-and-fixes.md` for the ranked open/resolved set.
