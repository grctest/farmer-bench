# Gate 2 — Immediate and stateful (sorghum)

Verdict: **Passed (source-verified) for stand/stress; partial for lot state.**

| Trace element | Evidence |
|---|---|
| Public tool/action | Plant / Night tick. |
| Handler | `advanceFieldCrop` call in the Night agronomy pass. |
| Engine mutation | Water-quality channel written into stand quality history; telemetry `etDeficitFactor` and `waterStressKyStage` at `src/farmbench/engine/agronomy.ts:1976`. |
| Scheduler/Night caller | `agronomy.ts:1939`. |
| Persisted state | `cropStand.qualityHistory`, `cumulativeQuality`, `stage`, `deathCause`. |
| Observation/alert | Telemetry exposes `waterStressKyStage` and `etDeficitFactor`. |
| Recovery | n/a. |
| Buyer/disposal gate | n/a. |
| Ledger/NAV | n/a. |
| Source symbol | `etWaterQualityFactor` (`agronomy.ts:166`), `etDeficitYieldFactor` (`yield.ts:308`). |
| Evidence class | source-verified. |

The first persisted effect of drought is the stand's water-quality history and cumulative quality,
which later feed yield. `waterStressStageFor` returns `'overall'` for every sorghum stage
(`yield.ts:278`), so the stage telemetry is always `overall`.
