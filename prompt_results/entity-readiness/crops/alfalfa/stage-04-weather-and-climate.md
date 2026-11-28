# Stage 4 — Weather and climate: good and bad

## Claim under audit

Confirm Celsius GDD, rain-to-moisture gate and flowering heat are real gates.

## End-to-end trace (direct source read; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `get_forecast` / `get_field_status` |
| Registration + availability predicate | info registry, phase * |
| Handler | phenology.ts#gddForDay; timing-curves.ts#floweringHeatYieldFactor:656; harvest-moisture.ts |
| Engine mutation | Stand and cut quality mutate |
| Scheduler / Night caller | Night tick + harvest work order |
| Persisted state + invariants | Weather/stand state |
| Observation / alert | Forecast alerts publish rain windows |
| Ledger / NAV settlement | No direct ledger |
| Exact source symbols | weather.ts; timing-curves.ts:656; harvest-moisture.ts; yield.ts:88-94 |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim checked against current source | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | Celsius GDD basis | alfalfa.json:4-9 | source-verified | PASS |
| 2 | Flowering heat helper exists and is crop-aware | timing-curves.ts:656-664 | source-verified | PASS |
| 3 | Rain/humidity reach cut quality overlay | crop-quality.ts:857-879 rainDamagePct | source-verified | PASS |

## Gate assessment

| Gate | Assessment | Note |
| --- | --- | --- |
| Exposed | PASS | pass |
| Reachable | PASS | pass |
| Executed | PASS | pass |
| Effective | PARTIAL | partial |
| Observable and recoverable | PASS | pass |
| Settled and durable | PASS | (n/a) |
| Repeatable and economical | NOT VERIFIED | No runtime probe or complete source trace in this pass |

## Findings pinned to this stage

No finding ID is pinned to this stage's evidence matrix. Entity-level findings are listed in `findings-and-fixes.md`.

## Stage verdict

Stage 4 verdict: weather effects reach cut grade; no seed-level outcome probed.
