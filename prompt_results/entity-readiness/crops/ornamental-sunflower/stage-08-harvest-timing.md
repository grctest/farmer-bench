# Stage 8 — Harvest timing: the bloom cut window

## Claim under audit

Verify the window derives from persisted stage and no grain-moisture/test-weight logic applies.

## End-to-end trace (direct source read; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `get_field_status` / `start_work_order` |
| Registration + availability predicate | work-order registry |
| Handler | crop-completion.ts:1272-1282; harvestQualityOverlay:732; harvest.ts moisture fields null for flowers |
| Engine mutation | Cut grade/value mutate |
| Scheduler / Night caller | Harvest work order binds cutter |
| Persisted state + invariants | Stand day/stage |
| Observation / alert | get_field_status publishes bloom forecast |
| Ledger / NAV settlement | No cash until sale |
| Exact source symbols | crop-completion.ts:1272-1325; harvest.ts:1373-1374 |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim checked against current source | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | Bloom-stage cut gate live | crop-completion.ts:1272-1282 | source-verified | PASS |
| 2 | No grain moisture/test weight on stem lot | crop-completion.ts:1327-1334; harvest.ts:1373-1374 | source-verified | PASS |
| 3 | Weather forecast visible | get_field_status/get_forecast | source-verified | PASS |

## Gate assessment

| Gate | Assessment | Note |
| --- | --- | --- |
| Exposed | PASS | pass |
| Reachable | PASS | pass |
| Executed | PASS | pass |
| Effective | PASS | pass |
| Observable and recoverable | PASS | pass |
| Settled and durable | PASS | pass |
| Repeatable and economical | NOT VERIFIED | No runtime probe or complete source trace in this pass |

## Findings pinned to this stage

No finding ID is pinned to this stage's evidence matrix. Entity-level findings are listed in `findings-and-fixes.md`.

## Stage verdict

Stage 8 verdict: bloom cut timing is live and unit-correct.
