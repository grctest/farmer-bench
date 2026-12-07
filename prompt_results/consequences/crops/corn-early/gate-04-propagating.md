# Gate 4 — Propagating (`corn_early`)

Gate verdict: **Partial**

| Trace | Value |
|---|---|
| Public tool/action and schema | Next planting, shared bin/buyer |
| Registration / availability | Rotation reads `fieldHistory` (`field-history.ts:644-663`) |
| Handler | `applyPlantCompletion` |
| Engine mutation | Rotation quality + continuous-corn ceiling (`crop-completion.ts:826-833`; `yield.ts:46-86`) |
| Scheduler/Night caller | `refinedRotationQualityFactor` (`agronomy.ts:2031`) |
| Persisted state / invariants | `fieldHistory` (4 seasons), seedbank |
| Observation / alert | Rotation warnings |
| Recovery action | Rotate |
| Buyer / disposal gate | n/a |
| Ledger / NAV settlement | Yield factor |
| Source symbol | `yield.ts#consecutiveCornSeasons` |
| Evidence class | source-verified |

## Assessment

`consecutiveCornSeasons` deliberately counts both `corn` and `corn_early`
(`yield.ts:50-56`), so the hybrid shares the continuous-corn penalty. Propagation is weakened for
the same reason as full-season corn: unharvested seasons leave no history row.
