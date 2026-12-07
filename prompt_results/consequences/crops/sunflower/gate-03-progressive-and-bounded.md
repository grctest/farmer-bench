# Gate 3 — Progressive and bounded (sunflower)

Verdict: **Partial (source-verified bounds, not re-probed).**

| Trace element | Evidence |
|---|---|
| Public tool/action | Night tick + harvest. |
| Handler | `etDeficitYieldFactor`, `grainNightShrinkLoss`, `dryBeanPodShatterLb`-analogue, `birdDamagePctForExposure`. |
| Engine mutation | Yield factor clamped [0,1] (`src/farmbench/engine/yield.ts:322`); oilseed shrink converts lb↔bu (`drying.ts:392`). |
| Scheduler/Night caller | Market Night pass (not traced). |
| Persisted state | Lot moisture, grade, quantity. |
| Observation/alert | Not traced. |
| Recovery | Drying/aeration. |
| Buyer/disposal gate | Severe moisture gate 15% (`grain-handling.json:235`). |
| Ledger/NAV | Not traced. |
| Source symbol | `etDeficitYieldFactor`, `grainNightShrinkLoss`. |
| Evidence class | source-verified for the curve; exposure not re-probed. |

Sunflower's Ky is a two-key table; the flowering stage is the only stage mapped to the higher 1.15
band.
