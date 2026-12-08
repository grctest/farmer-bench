# Gate 4 — Propagating (`soybean`)

Gate verdict: **Pass / Partial**

| Trace | Value |
|---|---|
| Public tool/action and schema | Harvest, next planting, shared bins/machines/apiary |
| Registration / availability | Legume credit at harvest (`crop-completion-harvest.ts:616-641`); rotation at planting (`field-history.ts:644-663`) |
| Handler | `applyHarvestCompletion`; `applyPlantCompletion` |
| Engine mutation | Soil N pool credit; `refinedRotationQualityFactor` +2% legume predecessor |
| Scheduler/Night caller | Agronomy (`agronomy.ts:2031`) |
| Persisted state / invariants | Soil nitrate/ammonium pools; `fieldHistory` |
| Observation / alert | Rotation warnings |
| Recovery action | Rotate |
| Buyer / disposal gate | n/a |
| Ledger / NAV settlement | Yield effect |
| Source symbol | `crop-zones.ts#legumeNCreditForCrop` (`:1262-1264`); `field-history.ts#legumePredecessorQualityCredit` |
| Evidence class | source-verified |

## Assessment

The 40 lb/ac credit reaches the following crop through real soil state, not a notice
(`crop-completion-harvest.ts:625-641`). Consecutive soybean does not stack a second credit because
the guard checks the last history row (`:621-624`). Propagation is weakened only where unharvested
years leave no history. [Enhanced: the default zoned harvest path never reaches this credit - see
NEW-01 in findings-and-fixes.md.]
