# Stage 4 — Weather dependence

## Claim under audit

Verify weather signal reaches generation and observation.

## End-to-end trace (direct source read; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `get_enterprise_status` / `get_forecast` |
| Registration + availability predicate | diversification.ts:527-539 |
| Handler | energySeasonSolarMjTotal :732-723; weather.ts clear-sky :299-314; calibrated-weather.ts#AMES_ANCHOR:18-28 |
| Engine mutation | Meter totals persist from season weather |
| Scheduler / Night caller | Tool recomputes season total from state weather |
| Persisted state + invariants | energyWeather readout in status |
| Observation / alert | solarMjToday published |
| Ledger / NAV settlement | No ledger effect |
| Exact source symbols | diversified-enterprises.ts:711-723,732; calibrated-weather.ts:18-28; observe-views.ts:1889; diversification.ts:527-539 |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim checked against current source | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | AMES anchor 15.3 | calibrated-weather.ts:28 | source-verified | PASS |
| 2 | Clear-sky scaling uses anchor | diversified-enterprises.ts:723 | source-verified | PASS |
| 3 | solarMjToday location | observe-views.ts:1889 | source-verified | GAP — SO-03 |
| 4 | Regime solar multipliers live | weather.ts:1626-1637 | source-verified | PASS |

## Gate assessment

| Gate | Assessment | Note |
| --- | --- | --- |
| Exposed | PASS | pass |
| Reachable | PASS | pass |
| Executed | PASS | pass |
| Effective | PASS | pass |
| Observable and recoverable | PARTIAL | SO-03 symbol drift |
| Settled and durable | PASS | pass |
| Repeatable and economical | NOT VERIFIED | No runtime probe or complete source trace in this pass |

## Findings pinned to this stage

- **SO-03 (Low, open)** — Cited symbol paths are stale

## Stage verdict

Stage 4 verdict: weather→generation path is live; cited symbol is stale.
