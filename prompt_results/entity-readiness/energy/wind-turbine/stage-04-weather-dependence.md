# Stage 4 — Weather dependence

## Claim under audit

Verify regime constants, applied wind and observation.

## End-to-end trace (direct source read; runtime not re-probed)

| Trace field | Current-source finding |
| --- | --- |
| Public tool / action + schema | `get_enterprise_status` / `get_forecast` |
| Registration + availability predicate | diversification.ts:527-539 |
| Handler | weather.ts#REGIME_SOLAR_WIND:1626-1637 / appliedWind:1540,1566; diversified-enterprises.ts#windSeasonMeanMs / #windResourceMultiplier:140-145 |
| Engine mutation | lastSettledWindMultiplier persists |
| Scheduler / Night caller | Tool recomputes from state weather |
| Persisted state + invariants | energyWeather readout (solarMjToday, windMs) |
| Observation / alert | Status discloses multiplier? no |
| Ledger / NAV settlement | No ledger effect |
| Exact source symbols | weather.ts:1626-1637; diversification.ts:218-227,527-539; diversified-enterprises.ts:868; observe-views.ts:1889 |
| Evidence class | source-verified |

## Evidence matrix

| # | Claim checked against current source | Exact symbol / location | Evidence class | Result |
| --- | --- | --- | --- | --- |
| 1 | Wind multipliers published | weather.ts:1632-1637 | source-verified | PASS |
| 2 | Applied to daily windMs | weather.ts:1540,1566 | source-verified | PASS |
| 3 | Settlement uses mean/reference clamp | diversified-enterprises.ts:140-145,781 | source-verified | PASS |
| 4 | Applied multiplier not in status | diversification.ts:540-563 | source-verified | GAP — WI-02 |
| 5 | solarMjToday location | observe-views.ts:1889 | source-verified | GAP — WI-03 |

## Gate assessment

| Gate | Assessment | Note |
| --- | --- | --- |
| Exposed | PASS | pass |
| Reachable | PASS | pass |
| Executed | PASS | pass |
| Effective | PASS | pass |
| Observable and recoverable | PARTIAL | WI-02 |
| Settled and durable | PASS | pass |
| Repeatable and economical | NOT VERIFIED | No runtime probe or complete source trace in this pass |

## Findings pinned to this stage

- **WI-02 (Medium, open (partially resolved))** — Published wind regime multipliers reach settlement only indirectly
- **WI-03 (Low, open)** — Cited symbol paths are stale; `energyKwhForDay` is correctly solar-only

## Stage verdict

Stage 4 verdict: weather path is live; disclosure of the applied multiplier is partial.
