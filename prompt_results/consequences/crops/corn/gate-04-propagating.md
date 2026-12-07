# Gate 4 — Propagating (`corn`)

Gate verdict: **Partial**

| Trace | Value |
|---|---|
| Public tool/action and schema | Rotation/planting decisions, shared bins, shared machines |
| Registration / availability | Next planting reads `fieldHistory` (`field-history.ts:644-663`) |
| Handler | `applyPlantCompletion` (`crop-completion.ts:760`) |
| Engine mutation | `plantingFitness` includes rotation quality and continuous-corn ceiling (`crop-completion.ts:826-833`; `yield.ts:62-86`) |
| Scheduler/Night caller | `refinedRotationQualityFactor` in agronomy (`agronomy.ts:2031`) |
| Persisted state / invariants | `fieldHistory` (bounded 4 seasons, `field-history.ts:23-35`), `weedSeedbank` |
| Observation / alert | Rotation warnings (`collectPlantingWarnings`) |
| Recovery action | Rotate away |
| Buyer / disposal gate | n/a |
| Ledger / NAV settlement | Yield effect through `harvestedYield` |
| Source symbol | `field-history.ts#rotationAcceptance`; `yield.ts#continuousCornFactorForHistory` |
| Evidence class | source-verified |

## Assessment

Propagation through rotation and seedbank is real. It is weakened because `fieldHistory` rows are
written at harvest, not planting: a corn season that is never harvested leaves no row and therefore
does not count toward `consecutiveCornSeasons` (`yield.ts:46-58`) or rotation penalties.
