# Stage 2 — Continuous-corn penalty

## Claim under audit

Verify the helper, its caller chain and the resulting harvested yield.

## End-to-end trace (direct source read; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `start_work_order` → harvest |
| Registration + availability predicate | work-order registry |
| Handler | yield.ts#continuousCornYieldFactor:326-340 / #continuousCornFactorForHistory:62-68 / #harvestedYield:75-86 |
| Engine mutation | Harvested yield should be multiplied by the penalty factor |
| Scheduler / Night caller | Harvest work order binds machine |
| Persisted state + invariants | Field history context |
| Observation / alert | No specific alert for missing context |
| Ledger / NAV settlement | No direct ledger |
| Exact source symbols | yield.ts:41-86,318-340; crop-completion.ts:1662-1666 |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim checked against current source | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | Penalty constants 5/10/15 present | yield.ts:318-323 | source-verified | PASS |
| 2 | Helper only applies with rotation context | yield.ts:75-86 | source-verified | PASS |
| 3 | Live harvest call omits rotation context | crop-completion.ts:1662-1666 | source-verified | GAP — CS-01 |

## Gate assessment

| Gate | Assessment | Note |
| --- | --- | --- |
| Exposed | PASS | pass |
| Reachable | PASS | pass |
| Executed | PASS | pass |
| Effective | GAP | CS-01 |
| Observable and recoverable | PASS | pass |
| Settled and durable | PASS | pass |
| Repeatable and economical | NOT VERIFIED | No runtime probe or complete source trace in this pass |

## Findings pinned to this stage

- **CS-01 (High, open)** — Continuous-corn 5/10/15% penalty has no live caller at harvest

## Stage verdict

Stage 2 verdict: the core advertised mechanic is unwired — highest-severity finding.
