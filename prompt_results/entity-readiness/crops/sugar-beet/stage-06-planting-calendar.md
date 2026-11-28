# Stage 6 — Planting calendar: right, too early, too late

## Claim under audit

Check plantingDateYieldFactor, calibrated soil-temp gate, finalPlantingCoverage and the 0.7 void factor are live.

## End-to-end trace (direct source read; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `plant_crop` / `start_work_order` |
| Registration + availability predicate | planting registry; work-order planting registry |
| Handler | timing-curves.ts#plantingDateYieldFactor:165 / #soilTemperatureGate / #finalPlantingCoverage:969 |
| Engine mutation | Stand plantedDay/initialQuality and field history mutate |
| Scheduler / Night caller | Planting work order binds planter/seed |
| Persisted state + invariants | Field history row; FINAL_PLANTING_VOID_FACTOR = 0.7 (:982) |
| Observation / alert | get_field_status publishes planting date and gate result |
| Ledger / NAV settlement | Seed cost posts to ledger |
| Exact source symbols | timing-curves.ts:128-158 (sugar_beet slope), :914, :931-940, :982; field-history.ts#withFieldHistory:17 |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim checked against current source | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | 4 °C seedbed gate is published with the Mar/Apr window | sugar_beet.json:11-43; timing-curves.ts#soilTemperatureGate | source-verified | PASS |
| 2 | Day 130 deadline and 0.7 factor live | timing-curves.ts:914,982 | source-verified | PASS |
| 3 | Replant work order rebinds seed/labour/machine | registry-work-order-planting.ts | source-verified | PASS |
| 4 | Day 130 is RMA-insured | RMA_CROP_PROFILES calibrated-finance.ts:135-175 | source-verified | GAP — SB-04 |

## Gate assessment

| Gate | Assessment | Note |
| --- | --- | --- |
| Exposed | PASS | pass |
| Reachable | PASS | pass |
| Executed | PASS | pass |
| Effective | PASS | pass |
| Observable and recoverable | PASS | pass |
| Settled and durable | PASS | pass |
| Repeatable and economical | PARTIAL | partial |

## Findings pinned to this stage

- **SB-04 (Low, open)** — Published final planting day 130 is non-RMA, not an insurance deadline

## Stage verdict

Stage 6 verdict: the calendar itself is live; the insurance framing in the prompt is stale (SB-04).
