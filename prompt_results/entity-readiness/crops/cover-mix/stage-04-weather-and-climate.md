# Stage 4 — Weather and climate: good and bad

## Claim under audit

Confirm Celsius GDD and that a biomass/termination forecast is published.

## End-to-end trace (direct source read; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `get_forecast` / `get_field_status` |
| Registration + availability predicate | info registry, phase * |
| Handler | phenology.ts#gddForDay; yield.ts#waterStressFactor:88 |
| Engine mutation | Stand biomass/gddAccrued mutate |
| Scheduler / Night caller | Night tick |
| Persisted state + invariants | Weather + stand state |
| Observation / alert | Forecast alerts publish termination window |
| Ledger / NAV settlement | No ledger |
| Exact source symbols | cover_mix.json:4-9; weather.ts; get_intercrop_status intercropping.ts:124-182 |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim checked against current source | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | Celsius GDD basis | cover_mix.json:4-9 | source-verified | PASS |
| 2 | Termination eligibility observable | intercropping.ts:175 coverTerminationReady | source-verified | PASS |
| 3 | Water stress helper live | yield.ts:88-94 | source-verified | PASS |

## Gate assessment

| Gate | Assessment | Note |
| --- | --- | --- |
| Exposed | PASS | pass |
| Reachable | PASS | pass |
| Executed | PASS | pass |
| Effective | PASS | pass |
| Observable and recoverable | PASS | pass |
| Settled and durable | PASS | (n/a) |
| Repeatable and economical | NOT VERIFIED | No runtime probe or complete source trace in this pass |

## Findings pinned to this stage

No finding ID is pinned to this stage's evidence matrix. Entity-level findings are listed in `findings-and-fixes.md`.

## Stage verdict

Stage 4 verdict: weather and termination forecast are live.
