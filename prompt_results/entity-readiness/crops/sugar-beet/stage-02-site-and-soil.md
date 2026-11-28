# Stage 2 — Site and soil: best and worst ground

## Claim under audit

Check soil multipliers, phQualityFactor, trafficability, compaction/stone penalty and a mandatory next-season plow.

## End-to-end trace (direct source read; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `get_field_status` / `get_crop_guide`; `start_work_order` for plow |
| Registration + availability predicate | field-work registry; work orders phase M/A/E |
| Handler | soil-grading.ts / field-work handlers |
| Engine mutation | Stand yield potential and quality receive soil/compaction/stone factors |
| Scheduler / Night caller | Plow work order binds machine/operator via scheduler capacity |
| Persisted state + invariants | Field soil state; ROTATION_INTERVAL_YEARS.sugar_beet = 3 (crop-quality.ts:1318) |
| Observation / alert | get_field_status publishes soil class and trafficability reasons |
| Ledger / NAV settlement | No direct ledger; input costs via work orders |
| Exact source symbols | engine/soil-grading.ts#phQualityFactor; engine/crop-quality.ts#rotationPathogenPressure:1358; timing-curves.ts:1318 |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim checked against current source | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | PH/trafficability/stone factors are read by crop decision path | soil-grading.ts + crop-quality.ts:615 | source-verified | PASS |
| 2 | Rotation interval 3 present | crop-quality.ts:1318 | source-verified | PASS |
| 3 | root pathogen pressure compounds tight rotations | crop-quality.ts:1358-1385; :614 | source-verified | PASS |
| 4 | Frost-pocket microclimate modelled as decision input | observe-views/zone observation | source-verified | PARTIAL — advisory windrow/zone signal, not a sugar-beet-specific soil gate |

## Gate assessment

| Gate | Assessment | Note |
| --- | --- | --- |
| Exposed | PASS | pass |
| Reachable | PASS | pass |
| Executed | PASS | pass |
| Effective | PARTIAL | soil and rotation penalties reach quality, but no sugar-beet-specific plow obligation was proven to be enforced at completion. |
| Observable and recoverable | PASS | pass |
| Settled and durable | PASS | (n/a) |
| Repeatable and economical | NOT VERIFIED | No runtime probe or complete source trace in this pass |

## Findings pinned to this stage

No finding ID is pinned to this stage's evidence matrix. Entity-level findings are listed in `findings-and-fixes.md`.

## Stage verdict

Stage 2 verdict: soil and rotation memory are live; a next-season plow is a practice recommendation rather than a proven hard gate in the paths read.
