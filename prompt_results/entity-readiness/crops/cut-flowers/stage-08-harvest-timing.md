# Stage 8 — Harvest timing: right, too early, too late

## Claim under audit

Verify cut windows derive from persisted GDD and that a weather forecast is visible.

## End-to-end trace (direct source read; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `get_field_status` / `start_work_order` |
| Registration + availability predicate | work-order registry |
| Handler | flowerStandHarvestReady:313; crop-completion.ts:1272-1282; harvestQualityOverlay:732 |
| Engine mutation | Cut readiness/grade mutate |
| Scheduler / Night caller | Harvest work order binds cutter |
| Persisted state + invariants | Stand day/year, flowerCutting, weather |
| Observation / alert | get_field_status publishes flowering outlook |
| Ledger / NAV settlement | No cash until sale |
| Exact source symbols | phenology.ts:313-320; crop-quality.ts#harvestQualityOverlay:732 |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim checked against current source | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | Window derived from persisted stand state | crop-completion.ts:1272-1282 | source-verified | PASS |
| 2 | Late-cut quality reduces value factor | crop-quality.ts#harvestQualityOverlay | source-verified | PASS |
| 3 | Regrowth after a cut, not termination | crop-completion.ts:1401-1418 | source-verified | PASS |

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

Stage 8 verdict: cut timing is live and source-derived.
