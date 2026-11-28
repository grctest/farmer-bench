# Stage 6 — Planting calendar: right, too early, too late

## Claim under audit

Verify slopes, soil gate and deadline are live for the flower crop.

## End-to-end trace (direct source read; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `plant_crop` / `start_work_order` |
| Registration + availability predicate | planting registry |
| Handler | timing-curves.ts#PLANTING_SLOPES cut_flowers:146-151 / #plantingDateYieldFactor:165 / #finalPlantingCoverage:969 |
| Engine mutation | Stand plantedDay/initialQuality mutate |
| Scheduler / Night caller | Planting work order binds planter |
| Persisted state + invariants | No final-planting entry for flowers |
| Observation / alert | get_field_status publishes gate |
| Ledger / NAV settlement | Seed/plug cost posts |
| Exact source symbols | timing-curves.ts:146-151; cut_flowers.json:23-35 |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim checked against current source | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | Slopes and 5 °C gate published | timing-curves.ts:146-151 | source-verified | PASS |
| 2 | Planting window leaves four cuts inside horizon | cut_flowers.json:23-35 vs :6-15 | source-verified | PASS — arithmetic |
| 3 | No flower final-planting/insurance deadline | FINAL_PLANTING_DAYS timing-curves.ts:906-921 | source-verified | PARTIAL — no deadline priced for flowers |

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

Stage 6 verdict: planting mechanics live; flower-specific insurance deadline absent but not claimed by source.
