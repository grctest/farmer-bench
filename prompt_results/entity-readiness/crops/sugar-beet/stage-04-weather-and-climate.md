# Stage 4 — Weather and climate: good and bad

## Claim under audit

Confirm GDD is Celsius (Fahrenheit scaled ×1.8, never ±32) and that frost/heat affect decisions, not notices.

## End-to-end trace (direct source read; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `get_forecast` / `get_field_status` |
| Registration + availability predicate | info registry, phase * |
| Handler | phenology.ts#gddForDay / #advanceStandDayWithClimate |
| Engine mutation | Stand gddAccrued, cumulativeQuality, floweringHotDays mutate |
| Scheduler / Night caller | Nightly tick advances stand climate daily |
| Persisted state + invariants | Stand and weather state; clock day/yearIndex |
| Observation / alert | Forecast and alerts publish frost/heat/crusting |
| Ledger / NAV settlement | No direct ledger |
| Exact source symbols | engine/weather.ts; engine/phenology.ts#gddForDay / #effectiveGddForDay; engine/timing-curves.ts#CRUSTING_EMERGENCE; engine/yield.ts#WATER_STRESS_KY:89-94 |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim checked against current source | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | GDD base/upper are Celsius in catalog | sugar_beet.json:4-9 | source-verified | PASS |
| 2 | waterStressFactor is a bounded ratio helper | yield.ts:88-94 | source-verified | PASS |
| 3 | Crusting/replant helpers exist with economics | timing-curves.ts#CRUSTING_EMERGENCE / crop-quality.ts#replantEconomics | source-verified | PASS at helper level |
| 4 | Frost before Nov 15 changes harvest decision | harvest.ts frost gate; scheduler/work-orders.ts:162 | source-verified | PARTIAL — gate exists in work-order effectData; not runtime-probed |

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

Stage 4 verdict: weather signals reach stand and harvest gates in source; seed-specific outcomes not probed.
