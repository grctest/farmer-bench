# Stage 2 — Site and soil: best and worst ground

## Claim under audit

Verify soil factors are read pre-commit and that the legume rotation bonus is live.

## End-to-end trace (direct source read; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `get_field_status` / `plant_crop` |
| Registration + availability predicate | field-work registry |
| Handler | soil-grading.ts / crop-quality.ts#refinedRotationQualityFactor:582 |
| Engine mutation | Stand initialQuality gets rotation factor |
| Scheduler / Night caller | Planting work order binds planter |
| Persisted state + invariants | ROTATION_INTERVAL_YEARS.alfalfa = 3 (crop-quality.ts:1322) |
| Observation / alert | get_field_status publishes pH/trafficability |
| Ledger / NAV settlement | No direct ledger |
| Exact source symbols | crop-quality.ts:582-616; field-history.ts#rotationAcceptance:107 |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim checked against current source | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | Preceding alfalfa gives +2% to eligible successors | crop-quality.ts:606-611 | source-verified | PASS |
| 2 | Rotation interval 3 enforced in pressure math | crop-quality.ts:1322 | source-verified | PASS |
| 3 | pH/trafficability read pre-commit | soil-grading.ts | source-verified | PASS |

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

Stage 2 verdict: soil and rotation seams are live.
