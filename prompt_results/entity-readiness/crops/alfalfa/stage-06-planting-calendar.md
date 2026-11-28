# Stage 6 — Planting calendar: right, too early, too late

## Claim under audit

Check per-cut crop uses one slope, establishment penalty is live, and coverage is non-RMA.

## End-to-end trace (direct source read; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `plant_crop` / `start_work_order` |
| Registration + availability predicate | planting registry |
| Handler | timing-curves.ts#plantingDateYieldFactor:165 / #finalPlantingCoverage:969; crop-quality.ts#alfalfaEstablishmentFactor:513 |
| Engine mutation | Stand plantedDay and initialQuality mutate |
| Scheduler / Night caller | Planting work order binds planter |
| Persisted state + invariants | FINAL_PLANTING_DAYS alfalfa 250 (:915) |
| Observation / alert | get_field_status publishes gate result |
| Ledger / NAV settlement | Seed cost posts |
| Exact source symbols | timing-curves.ts:128-133,915; crop-completion.ts:961 |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim checked against current source | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | Single per-crop slope entry for a per-cut crop | timing-curves.ts:128-133 | source-verified | PASS |
| 2 | alfalfaEstablishmentFactor has a live caller | crop-completion.ts:961 | source-verified | PASS |
| 3 | Day 250 is non-RMA | calibrated-finance.ts RMA profiles | source-verified | GAP — AF-03 |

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

- **AF-03 (Low, open)** — Published day-250 deadline is non-RMA; no alfalfa prevented-planting policy

## Stage verdict

Stage 6 verdict: calendar mechanics live; insurance framing stale (AF-03).
