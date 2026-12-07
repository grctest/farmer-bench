# Gate 3 — Progressive and bounded (sorghum)

Verdict: **Passed (source-verified) for drought/heat bounds; storage not re-probed.**

| Trace element | Evidence |
|---|---|
| Public tool/action | Night tick + harvest. |
| Handler | `etDeficitYieldFactor`, `frostKillFactor`, `floweringHeatYieldFactor`. |
| Engine mutation | Yield factor `max(0, 1 - Ky*(1 - ETa/ETp))`, bounded at 0 (`src/farmbench/engine/yield.ts:322`). |
| Scheduler/Night caller | `agronomy.ts:1939`. |
| Persisted state | Stand quality history; lot moisture/grade at harvest. |
| Observation/alert | Partial (telemetry only). |
| Recovery | Drying/aeration (not traced). |
| Buyer/disposal gate | Not traced. |
| Ledger/NAV | Not traced. |
| Source symbol | `etDeficitYieldFactor` (`yield.ts:308`), `WATER_STRESS_KY` (`yield.ts:195`). |
| Evidence class | source-verified for the curve/bounds; storage losses not re-probed. |

Drought loss scales linearly with the ET deficit at Ky 0.65 and is clamped to [0,1]; it is strictly
shallower than corn's 1.3 for the same deficit.
