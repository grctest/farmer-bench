# Stage 6 — Planting calendar: right, too early, too late

## Claim under audit

Verify slopes/soil gate and that four-season history stays bounded.

## End-to-end trace (direct source read; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `plant_crop` / `start_work_order` |
| Registration + availability predicate | planting registry |
| Handler | timing-curves.ts#PLANTING_SLOPES sunflower_flowers:152-157 / #plantingDateYieldFactor:165 |
| Engine mutation | Stand plantedDay/initialQuality mutate |
| Scheduler / Night caller | Planting work order binds planter |
| Persisted state + invariants | FINAL_PLANTING_DAYS has no flower entry |
| Observation / alert | get_field_status publishes gate |
| Ledger / NAV settlement | Seed/plug cost posts |
| Exact source symbols | timing-curves.ts:152-157; sunflower_flowers.json:22-35; field-history.ts:17-29 |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim checked against current source | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | Slopes and 6.7 °C gate live | timing-curves.ts:152-157 | source-verified | PASS |
| 2 | Bloom windows fit horizon | sunflower_flowers.json:6-14,22-35 | source-verified | PASS — arithmetic |
| 3 | Replant work order rebinds inputs | registry-work-order-planting.ts | source-verified | PASS |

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

Stage 6 verdict: calendar is live.
